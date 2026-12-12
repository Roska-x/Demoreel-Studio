/**
 * Voiceover synthesis (backed by `@phil65/anyvoice` plus native Fish Audio REST TTS),
 * WebVTT subtitle generation, ffmpeg AAC audio muxing, and automated audio/sync linting for agent review.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { VoiceClient } from "@phil65/anyvoice";
import { readUserConfig } from "./config.ts";
import { DemoreelError, ffmpegBin, run } from "./env.ts";
import { sourceToOutputMs } from "./idle.ts";
import type { Caption, CaptionAnimation, SpeedRegion, TrimRegion, VoiceCue, WordTiming } from "./types.ts";

export type VoiceProviderName = "edge" | "openai" | "elevenlabs" | "gemini" | "cartesia" | "deepgram" | "fish";

export const VOICE_PROVIDERS: readonly VoiceProviderName[] = [
	"edge",
	"openai",
	"elevenlabs",
	"gemini",
	"cartesia",
	"deepgram",
	"fish",
];

export interface VoiceConfig {
	/** TTS provider (default `"edge"` — free, no API key required). */
	provider?: VoiceProviderName;
	/** Provider voice ID (e.g. `"en-US-AndrewMultilingualNeural"`, `"nova"`, `"Kore"`, `"aura-2-thalia-en"`, or a Fish Audio `reference_id`). */
	voice?: string;
	/** Provider model (e.g. `"gpt-4o-mini-tts"`, `"gemini-2.5-flash-preview-tts"`, `"sonic-3"`, `"eleven_flash_v2_5"`, `"s3-pro"` for Fish Audio). */
	model?: string;
	/** API key override (defaults to provider env var: `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `GEMINI_API_KEY`, `CARTESIA_API_KEY`, `DEEPGRAM_API_KEY`, `FISH_API_KEY`). */
	apiKey?: string;
	/** Custom base URL (e.g. local Kokoro/Speaches server for `openai`, or custom Fish Audio endpoint). */
	baseUrl?: string;
	/** Optional language/locale hint (BCP-47 for `gemini` e.g. `"en-US"`, ISO-639-1 for `cartesia` e.g. `"en"`). */
	language?: string;
	/** Default speech speed multiplier (`1.0` = normal). */
	speed?: number;
	/** Default pitch offset in Hz (`0` = neutral). */
	pitch?: number;
	/** Default volume multiplier (`1.0` = normal). */
	volume?: number;
	/** Default natural-language delivery instructions (OpenAI `gpt-4o-mini-tts`). */
	instructions?: string;
	/** Fish Audio latency mode (`"normal"` for highest quality, `"balanced"` for faster generation). */
	latency?: "normal" | "balanced";
	/** Fish Audio sampling temperature (optional). */
	temperature?: number;
	/** Fish Audio nucleus sampling `top_p` (optional). */
	topP?: number;
	/** Optional output sample rate in Hz (supported by Fish Audio). */
	sampleRate?: number;
	/** Minimum silence gap between chained `scene.say()` cues (ms, default `250`). */
	gapMs?: number;
	/** Extra hold after a blocking cue finishes speaking (ms, default `220`). */
	padMs?: number;
	/** Subtitle mode: `"vtt"` (default sidecar `.vtt`), `"burned"` (also draw on-video caption), or `"off"`. */
	captions?: "vtt" | "burned" | "off";
	/** SHA-256 disk cache directory (default `.demoreel/voice-cache`). */
	cacheDir?: string;
	/** Set to `false` to skip TTS synthesis (e.g. `--no-voice`). */
	enabled?: boolean;
}

export interface SayDeliveryOptions {
	voice?: string;
	speed?: number;
	pitch?: number;
	volume?: number;
	instructions?: string;
}

export interface SynthesizedCue {
	wav: Buffer;
	durationMs: number;
	sampleRate: number;
	channels: number;
	timings: WordTiming[];
}

/** Minimal synthesis backend interface (implemented by `@phil65/anyvoice`, mockable in tests). */
export interface VoiceSynthesizer {
	synthesize(text: string, opts?: SayDeliveryOptions): Promise<SynthesizedCue>;
}

export interface VoiceFinding {
	severity: "error" | "warning";
	code: string;
	message: string;
	cueId?: string;
}

export const DEFAULT_VOICE_GAP_MS = 250;
export const DEFAULT_VOICE_PAD_MS = 220;

const TRANSIENT_VOICE_RE = /websocket|connection reset|econnreset|etimedout|timed out|os error 104|broken pipe|429|502|503|504/i;

export interface WavMetadata {
	sampleRate: number;
	channels: number;
	bitsPerSample: number;
	durationMs: number;
	/** WAV buffer with RIFF/data chunk sizes normalized when a streaming endpoint emitted `0xFFFFFFFF`. */
	wav: Buffer;
}

/**
 * Parses PCM WAV metadata by walking RIFF chunks (tolerant of `LIST`/`JUNK`/`fact` chunks
 * and streaming `0xFFFFFFFF` chunk sizes emitted by TTS APIs like Fish Audio).
 */
export function parseWavMetadata(input: Buffer): WavMetadata {
	if (input.length < 12 || input.toString("ascii", 0, 4) !== "RIFF" || input.toString("ascii", 8, 12) !== "WAVE") {
		throw new DemoreelError("TTS response is not a valid WAV buffer");
	}
	const wav = Buffer.from(input);
	let sampleRate = 44100;
	let channels = 1;
	let bitsPerSample = 16;
	let byteRate = 0;
	let dataBytes = 0;
	let dataSizeOffset = -1;

	let pos = 12;
	while (pos + 8 <= wav.length) {
		const id = wav.toString("ascii", pos, pos + 4);
		const rawSize = wav.readUInt32LE(pos + 4);
		const dataStart = pos + 8;

		if (id === "fmt " && rawSize >= 16 && dataStart + 16 <= wav.length) {
			channels = wav.readUInt16LE(dataStart + 2);
			sampleRate = wav.readUInt32LE(dataStart + 4);
			byteRate = wav.readUInt32LE(dataStart + 8);
			bitsPerSample = wav.readUInt16LE(dataStart + 14);
		} else if (id === "data") {
			dataSizeOffset = pos + 4;
			const maxAvail = Math.max(0, wav.length - dataStart);
			dataBytes = rawSize === 0xffffffff || rawSize > maxAvail ? maxAvail : rawSize;
			if (rawSize === 0xffffffff || rawSize > maxAvail) {
				wav.writeUInt32LE(dataBytes, dataSizeOffset);
			}
			break;
		}

		if (rawSize === 0xffffffff) break;
		pos = dataStart + rawSize + (rawSize & 1);
	}

	if (wav.readUInt32LE(4) === 0xffffffff || wav.readUInt32LE(4) > wav.length - 8) {
		wav.writeUInt32LE(Math.max(0, wav.length - 8), 4);
	}

	if (byteRate <= 0 && sampleRate > 0 && channels > 0 && bitsPerSample > 0) {
		byteRate = sampleRate * channels * (bitsPerSample / 8);
	}
	const durationMs = byteRate > 0 && dataBytes > 0 ? Math.round((dataBytes / byteRate) * 1000) : 0;
	return { sampleRate, channels, bitsPerSample, durationMs, wav };
}

/**
 * Estimates per-word timings proportionally by character length and punctuation pauses
 * for TTS providers (such as Fish Audio) that return audio without native word timestamps.
 */
export function estimateWordTimings(text: string, durationMs: number): WordTiming[] {
	const cleaned = text.replace(/<\|speaker:\d+\|>/g, " ").trim();
	const words = cleaned.split(/\s+/).filter(Boolean);
	if (words.length === 0 || durationMs <= 0) return [];

	const weights = words.map((w) => {
		const core = w.replace(/[^\p{L}\p{N}]/gu, "");
		let weight = Math.max(2, core.length);
		if (/[.!?…]$/.test(w)) weight += 3.5;
		else if (/[,;:—–]$/.test(w)) weight += 2;
		return weight;
	});
	const totalWeight = weights.reduce((sum, w) => sum + w, 0);
	const out: WordTiming[] = [];
	let cursor = 0;
	for (let i = 0; i < words.length; i++) {
		const share = (weights[i] / totalWeight) * durationMs;
		const start = Math.round(cursor);
		const end = i === words.length - 1 ? Math.round(durationMs) : Math.round(cursor + share);
		out.push({
			text: words[i],
			offsetMs: start,
			durationMs: Math.max(1, end - start),
			estimated: true,
		});
		cursor += share;
	}
	return out;
}

function resolveFishTtsUrl(baseUrl?: string): string {
	const raw = (baseUrl?.trim() || "https://api.fish.audio").replace(/\/+$/, "");
	if (/\/v1\/tts$/i.test(raw)) return raw;
	if (/\/v1$/i.test(raw)) return `${raw}/tts`;
	return `${raw}/v1/tts`;
}

export interface FishSynthesizerOptions {
	defaultCacheDir?: string;
	fetchImpl?: typeof fetch;
}

/**
 * Native Fish Audio REST TTS synthesizer (`POST https://api.fish.audio/v1/tts`) with
 * SHA-256 disk caching, transient retry, WAV metadata parsing, and estimated word timings.
 */
export function createFishVoiceSynthesizer(
	config: VoiceConfig = {},
	opts: FishSynthesizerOptions = {},
): VoiceSynthesizer {
	const userCfg = readUserConfig();
	const apiKey = config.apiKey ?? process.env.FISH_API_KEY ?? process.env.FISH_AUDIO_API_KEY ?? userCfg.fishApiKey;
	if (!apiKey) {
		throw new DemoreelError(
			'failed to initialise voice provider "fish": missing API key',
			"set FISH_API_KEY (or save it in `demoreel studio` -> ~/.config/demoreel/config.json) or switch to provider: 'edge' (free)",
		);
	}
	const endpoint = resolveFishTtsUrl(config.baseUrl ?? process.env.FISH_BASE_URL ?? userCfg.fishBaseUrl);
	const defaultModel = config.model ?? process.env.FISH_MODEL ?? userCfg.fishModel ?? "s3-pro";
	const defaultVoice = config.voice ?? process.env.FISH_VOICE_ID ?? process.env.FISH_REFERENCE_ID ?? userCfg.fishVoiceId;
	const defaultSpeed = config.speed ?? userCfg.fishSpeed;
	const defaultLatency = config.latency ?? userCfg.fishLatency ?? "normal";
	const cacheDir = path.resolve(config.cacheDir ?? opts.defaultCacheDir ?? ".demoreel/voice-cache");
	const fetchFn = opts.fetchImpl ?? globalThis.fetch;

	return {
		async synthesize(text: string, callOpts: SayDeliveryOptions = {}): Promise<SynthesizedCue> {
			const voice = callOpts.voice ?? defaultVoice;
			const speed = callOpts.speed ?? defaultSpeed;
			const volume = callOpts.volume ?? config.volume;
			const latency = defaultLatency;

			const prosody: Record<string, number> = {};
			if (speed !== undefined && Number.isFinite(speed) && speed > 0) prosody.speed = speed;
			if (volume !== undefined && Number.isFinite(volume) && volume > 0 && Math.abs(volume - 1) > 1e-4) {
				prosody.volume = Math.round(Math.max(-20, Math.min(20, 20 * Math.log10(volume))) * 100) / 100;
			}

			const payload: Record<string, unknown> = {
				text,
				format: "wav",
				latency,
			};
			if (voice) payload.reference_id = voice;
			if (Object.keys(prosody).length > 0) payload.prosody = prosody;
			if (config.sampleRate !== undefined && Number.isFinite(config.sampleRate)) payload.sample_rate = config.sampleRate;
			if (config.temperature !== undefined && Number.isFinite(config.temperature)) payload.temperature = config.temperature;
			if (config.topP !== undefined && Number.isFinite(config.topP)) payload.top_p = config.topP;

			const cacheKey = crypto
				.createHash("sha256")
				.update(JSON.stringify({ provider: "fish", endpoint, model: defaultModel, payload }))
				.digest("hex")
				.slice(0, 32);
			const cachedWavPath = path.join(cacheDir, `fish-${cacheKey}.wav`);

			let rawWav: Buffer | undefined;
			if (fs.existsSync(cachedWavPath)) {
				rawWav = fs.readFileSync(cachedWavPath);
			} else {
				const delays = [400, 1000];
				let lastErr: unknown;
				for (let attempt = 0; attempt <= delays.length; attempt++) {
					try {
						const res = await fetchFn(endpoint, {
							method: "POST",
							headers: {
								Authorization: `Bearer ${apiKey}`,
								"Content-Type": "application/json",
								model: defaultModel,
							},
							body: JSON.stringify(payload),
						});
						if (!res.ok) {
							const body = await res.text().catch(() => "");
							throw new DemoreelError(`Fish Audio TTS API error (${res.status}): ${body.slice(0, 300)}`);
						}
						rawWav = Buffer.from(await res.arrayBuffer());
						break;
					} catch (e) {
						lastErr = e;
						const msg = e instanceof Error ? e.message : String(e);
						if (attempt === delays.length || !TRANSIENT_VOICE_RE.test(msg)) throw e;
						await new Promise((r) => setTimeout(r, delays[attempt]));
					}
				}
				if (!rawWav) throw lastErr;
				const parsedBeforeCache = parseWavMetadata(rawWav);
				fs.mkdirSync(cacheDir, { recursive: true });
				fs.writeFileSync(cachedWavPath, parsedBeforeCache.wav);
				rawWav = parsedBeforeCache.wav;
			}

			const parsed = parseWavMetadata(rawWav);
			return {
				wav: parsed.wav,
				durationMs: parsed.durationMs,
				sampleRate: parsed.sampleRate,
				channels: parsed.channels,
				timings: estimateWordTimings(text, parsed.durationMs),
			};
		},
	};
}

/** Creates a cached voice synthesizer (`@phil65/anyvoice` or native Fish Audio) from a `VoiceConfig`. */
export function createVoiceSynthesizer(
	config: VoiceConfig = {},
	defaultCacheDir = path.resolve(".demoreel/voice-cache"),
	opts: { fetchImpl?: typeof fetch } = {},
): VoiceSynthesizer {
	const provider: VoiceProviderName = config.provider ?? "edge";
	if (provider === "fish") {
		return createFishVoiceSynthesizer(config, { defaultCacheDir, fetchImpl: opts.fetchImpl });
	}
	let client: VoiceClient;
	try {
		if (provider === "edge") {
			client = VoiceClient.edge(config.voice);
		} else if (provider === "openai") {
			client = VoiceClient.openai({
				apiKey: config.apiKey,
				baseUrl: config.baseUrl,
				model: config.model,
				voice: config.voice,
			});
		} else if (provider === "elevenlabs") {
			client = VoiceClient.elevenlabs({
				apiKey: config.apiKey,
				baseUrl: config.baseUrl,
				model: config.model,
				voice: config.voice,
			});
		} else if (provider === "gemini") {
			client = VoiceClient.gemini({
				apiKey: config.apiKey,
				baseUrl: config.baseUrl,
				model: config.model,
				voice: config.voice,
				languageCode: config.language,
			});
		} else if (provider === "cartesia") {
			client = VoiceClient.cartesia({
				apiKey: config.apiKey,
				baseUrl: config.baseUrl,
				model: config.model,
				voice: config.voice,
				language: config.language,
			});
		} else if (provider === "deepgram") {
			client = VoiceClient.deepgram({
				apiKey: config.apiKey,
				baseUrl: config.baseUrl,
				voice: config.voice,
			});
		} else {
			throw new DemoreelError(`unknown voice provider: ${String(provider)}`, `use ${VOICE_PROVIDERS.join(", ")}`);
		}
	} catch (e) {
		if (e instanceof DemoreelError) throw e;
		const envHint: Partial<Record<VoiceProviderName, string>> = {
			openai: "OPENAI_API_KEY",
			elevenlabs: "ELEVENLABS_API_KEY",
			gemini: "GEMINI_API_KEY",
			cartesia: "CARTESIA_API_KEY",
			deepgram: "DEEPGRAM_API_KEY",
			fish: "FISH_API_KEY",
		};
		const envVar = envHint[provider];
		throw new DemoreelError(
			`failed to initialise voice provider "${provider}": ${(e as Error).message}`,
			envVar ? `set ${envVar} or switch to provider: 'edge' (free)` : undefined,
		);
	}

	const cacheDir = path.resolve(config.cacheDir ?? defaultCacheDir);
	const cached = client.withCache(cacheDir);

	return {
		async synthesize(text: string, callOpts: SayDeliveryOptions = {}): Promise<SynthesizedCue> {
			const mergedOpts = {
				voice: callOpts.voice ?? config.voice,
				speed: callOpts.speed ?? config.speed,
				pitch: callOpts.pitch ?? config.pitch,
				volume: callOpts.volume ?? config.volume,
				instructions: callOpts.instructions ?? config.instructions,
			};
			const delays = [400, 1000];
			let lastErr: unknown;
			let res: Awaited<ReturnType<typeof cached.synthesize>> | undefined;
			for (let attempt = 0; attempt <= delays.length; attempt++) {
				try {
					res = await cached.synthesize(text, mergedOpts);
					break;
				} catch (e) {
					lastErr = e;
					const msg = e instanceof Error ? e.message : String(e);
					if (attempt === delays.length || !TRANSIENT_VOICE_RE.test(msg)) throw e;
					await new Promise((r) => setTimeout(r, delays[attempt]));
				}
			}
			if (!res) throw lastErr;
			return {
				wav: Buffer.from(res.wav),
				durationMs: Math.round(res.durationMs),
				sampleRate: res.sampleRate,
				channels: res.channels,
				timings: res.timings.map((t) => ({
					text: t.text,
					offsetMs: Math.round(t.offsetMs),
					durationMs: Math.round(t.durationMs),
					estimated: Boolean(t.estimated),
				})),
			};
		},
	};
}

/**
 * Matches a word in `timings` (Unicode/Spanish-safe, case- and diacritic-tolerant,
 * stripping only outer non-letter/non-number punctuation) starting at `fromIndex`.
 */
export function findWordTiming(
	timings: WordTiming[],
	query: string | RegExp,
	fromIndex = 0,
): { timing: WordTiming; index: number } | null {
	const normUnicode = (s: string) =>
		s
			.normalize("NFC")
			.toLowerCase()
			.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
	const foldAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "");

	if (query instanceof RegExp) {
		const searchRegex = (start: number) => {
			for (let i = start; i < timings.length; i++) {
				if (query.test(timings[i].text)) return { timing: timings[i], index: i };
			}
			return null;
		};
		return searchRegex(fromIndex) ?? (fromIndex > 0 ? searchRegex(0) : null);
	}

	const needle = normUnicode(query);
	if (!needle) return null;
	const needleFolded = foldAccents(needle);

	const searchExact = (start: number) => {
		for (let i = start; i < timings.length; i++) {
			const token = normUnicode(timings[i].text);
			if (token === needle || foldAccents(token) === needleFolded) {
				return { timing: timings[i], index: i };
			}
		}
		return null;
	};
	const searchPartial = (start: number) => {
		for (let i = start; i < timings.length; i++) {
			const token = normUnicode(timings[i].text);
			if (token.includes(needle) || foldAccents(token).includes(needleFolded)) {
				return { timing: timings[i], index: i };
			}
		}
		return null;
	};
	return (
		searchExact(fromIndex) ??
		searchPartial(fromIndex) ??
		(fromIndex > 0 ? (searchExact(0) ?? searchPartial(0)) : null)
	);
}

function formatVttTimestamp(ms: number): string {
	const clamped = Math.max(0, Math.round(ms));
	const h = Math.floor(clamped / 3_600_000);
	const m = Math.floor((clamped % 3_600_000) / 60_000);
	const s = Math.floor((clamped % 60_000) / 1000);
	const frac = clamped % 1000;
	const pad2 = (n: number) => String(n).padStart(2, "0");
	const pad3 = (n: number) => String(n).padStart(3, "0");
	return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad3(frac)}`;
}

/** Builds a WebVTT subtitle file from voice cues, mapped onto rendered output timestamps. */
export function buildVoiceVtt(
	cues: VoiceCue[],
	trims: TrimRegion[] = [],
	speeds: SpeedRegion[] = [],
	wordsPerCue = 8,
): string {
	const lines: string[] = ["WEBVTT", ""];
	const chunkSize = Math.max(1, wordsPerCue);

	for (const cue of cues) {
		const outStart = Math.max(0, Math.round(sourceToOutputMs(cue.startMs, trims, speeds)));
		if (cue.timings.length === 0) {
			lines.push(`${formatVttTimestamp(outStart)} --> ${formatVttTimestamp(outStart + cue.durationMs)}`);
			lines.push(cue.text.trim());
			lines.push("");
			continue;
		}
		for (let i = 0; i < cue.timings.length; i += chunkSize) {
			const group = cue.timings.slice(i, i + chunkSize);
			const first = group[0];
			const last = group[group.length - 1];
			const start = outStart + first.offsetMs;
			const end = Math.max(start + 150, outStart + last.offsetMs + last.durationMs);
			lines.push(`${formatVttTimestamp(start)} --> ${formatVttTimestamp(end)}`);
			lines.push(group.map((w) => w.text).join(" "));
			lines.push("");
		}
	}
	return lines.join("\n");
}

/**
 * Splits a spoken `VoiceCue` into balanced, word-timed burned-in `Caption` chunks
 * so longer narrations never overflow or wrap awkwardly on screen. Short cues
 * (`<= maxWords` words or without word timings) stay as a single caption.
 */
export function chunkVoiceCaptions(
	cue: VoiceCue,
	opts: { maxWords?: number; animation?: CaptionAnimation } = {},
): Caption[] {
	const maxWords = Math.max(1, opts.maxWords ?? 7);
	const anim = opts.animation ? { animation: opts.animation } : {};
	const text = cue.text.trim();
	if (!text) return [];
	if (cue.timings.length <= maxWords || cue.timings.length === 0) {
		return [{ text, startMs: cue.startMs, endMs: cue.endMs, ...anim }];
	}
	const numChunks = Math.ceil(cue.timings.length / maxWords);
	const perChunk = Math.ceil(cue.timings.length / numChunks);
	const out: Caption[] = [];
	for (let i = 0; i < cue.timings.length; i += perChunk) {
		const group = cue.timings.slice(i, i + perChunk);
		const nextGroup = cue.timings[i + perChunk];
		const first = group[0];
		const last = group[group.length - 1];
		const startMs = Math.round(cue.startMs + first.offsetMs);
		const naturalEnd = Math.round(cue.startMs + last.offsetMs + last.durationMs);
		const endMs = nextGroup
			? Math.max(startMs + 200, Math.min(cue.endMs, Math.round(cue.startMs + nextGroup.offsetMs)))
			: Math.max(startMs + 200, cue.endMs, naturalEnd);
		out.push({ text: group.map((w) => w.text).join(" "), startMs, endMs, ...anim });
	}
	return out;
}

/**
 * Mixes all voice cue `.wav` files into an AAC audio track at their post-trim output timestamps
 * and stream-copies the video (`-c:v copy`) so OpenScreen's H.264 output is never re-encoded.
 */
export async function muxVoiceTrack(
	videoPath: string,
	cues: VoiceCue[],
	baseDir: string,
	opts: { trims?: TrimRegion[]; speeds?: SpeedRegion[]; writeVtt?: boolean } = {},
): Promise<{ audioMuxed: boolean; vttPath?: string }> {
	if (cues.length === 0) return { audioMuxed: false };
	const trims = opts.trims ?? [];
	const speeds = opts.speeds ?? [];

	const resolved = cues
		.map((cue) => ({
			cue,
			wavPath: path.isAbsolute(cue.audioFile) ? cue.audioFile : path.resolve(baseDir, cue.audioFile),
			delayMs: Math.max(0, Math.round(sourceToOutputMs(cue.startMs, trims, speeds))),
		}))
		.filter((entry) => fs.existsSync(entry.wavPath));

	if (resolved.length === 0) return { audioMuxed: false };

	const args: string[] = ["-y", "-loglevel", "error", "-i", videoPath];
	for (const entry of resolved) args.push("-i", entry.wavPath);

	const filterParts: string[] = [];
	const labels: string[] = [];
	for (let i = 0; i < resolved.length; i++) {
		const idx = i + 1;
		const delay = resolved[i].delayMs;
		const label = `a${idx}`;
		filterParts.push(`[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delay}|${delay}[${label}]`);
		labels.push(`[${label}]`);
	}
	if (resolved.length === 1) {
		filterParts.push(`${labels[0]}anull[aout]`);
	} else {
		// normalize=0 preserves each voice clip's full loudness instead of dividing by N.
		filterParts.push(`${labels.join("")}amix=inputs=${resolved.length}:duration=longest:dropout_transition=0:normalize=0[aout]`);
	}

	const tmpOut = videoPath.replace(/\.mp4$/i, ".voiced.tmp.mp4");
	args.push(
		"-filter_complex",
		filterParts.join(";"),
		"-map",
		"0:v:0",
		"-map",
		"[aout]",
		"-c:v",
		"copy",
		"-c:a",
		"aac",
		"-b:a",
		"192k",
		"-movflags",
		"+faststart",
		tmpOut,
	);
	await run(ffmpegBin(), args);
	fs.renameSync(tmpOut, videoPath);

	let vttPath: string | undefined;
	if (opts.writeVtt !== false) {
		vttPath = videoPath.replace(/\.mp4$/i, ".vtt");
		fs.writeFileSync(vttPath, buildVoiceVtt(cues, trims, speeds));
	}
	return { audioMuxed: true, vttPath };
}

/**
 * Automated audio/sync checks so an agent (which cannot listen to the MP4) gets deterministic
 * feedback on overlaps, clipping, trim collisions, and speech↔action pacing mismatches.
 */
export function lintVoiceCues(
	cues: VoiceCue[],
	outputDurationMs: number,
	trims: TrimRegion[] = [],
	speeds: SpeedRegion[] = [],
): VoiceFinding[] {
	if (cues.length === 0) return [];
	const findings: VoiceFinding[] = [];
	const mapped = cues
		.map((cue) => {
			const outStart = Math.round(sourceToOutputMs(cue.startMs, trims, speeds));
			return { cue, outStart, outEnd: outStart + cue.durationMs };
		})
		.sort((a, b) => a.outStart - b.outStart);

	for (let i = 0; i < mapped.length; i++) {
		const { cue, outStart, outEnd } = mapped[i];
		if (i > 0) {
			const prev = mapped[i - 1];
			if (outStart < prev.outEnd - 20) {
				findings.push({
					severity: "error",
					code: "voice-overlap",
					cueId: cue.id,
					message: `${cue.id} overlaps ${prev.cue.id} by ${prev.outEnd - outStart}ms`,
				});
			}
		}
		if (outEnd > outputDurationMs + 150) {
			findings.push({
				severity: "error",
				code: "voice-clipped-end",
				cueId: cue.id,
				message: `${cue.id} ends at ${(outEnd / 1000).toFixed(2)}s, past video end ${(outputDurationMs / 1000).toFixed(2)}s`,
			});
		}
		for (const t of trims) {
			if (t.startMs < cue.endMs && t.endMs > cue.startMs) {
				findings.push({
					severity: "error",
					code: "voice-trim-collision",
					cueId: cue.id,
					message: `${cue.id} intersects trim region ${t.id} (${t.startMs}-${t.endMs}ms)`,
				});
			}
		}
		for (const s of speeds) {
			if (s.startMs < cue.endMs && s.endMs > cue.startMs) {
				findings.push({
					severity: "error",
					code: "voice-speed-collision",
					cueId: cue.id,
					message: `${cue.id} intersects speed region ${s.id} (${s.startMs}-${s.endMs}ms)`,
				});
			}
		}
		const words = cue.text.trim().split(/\s+/).filter(Boolean).length;
		if (words > 28) {
			findings.push({
				severity: "warning",
				code: "voice-long-cue",
				cueId: cue.id,
				message: `${cue.id} has ${words} words (${(cue.durationMs / 1000).toFixed(1)}s) — consider splitting into two shorter beats`,
			});
		}
		if (cue.actionDurationMs !== undefined) {
			const excessSpeech = cue.durationMs - cue.actionDurationMs;
			const excessAction = cue.actionDurationMs - cue.durationMs;
			if (excessSpeech > 3000) {
				findings.push({
					severity: "warning",
					code: "voice-longer-than-action",
					cueId: cue.id,
					message: `${cue.id} held static for ${(excessSpeech / 1000).toFixed(1)}s after its UI actions finished — trim the wording or add a highlight`,
				});
			} else if (excessAction > 3500) {
				findings.push({
					severity: "warning",
					code: "action-longer-than-voice",
					cueId: cue.id,
					message: `${cue.id} actions ran ${(excessAction / 1000).toFixed(1)}s after narration ended — consider a follow-up beat`,
				});
			}
		}
	}

	const totalSpokenMs = cues.reduce((sum, c) => sum + c.durationMs, 0);
	if (cues.length >= 3 && outputDurationMs > 0 && totalSpokenMs / outputDurationMs > 0.9) {
		findings.push({
			severity: "warning",
			code: "voice-dense",
			message: `Narration fills ${Math.round((totalSpokenMs / outputDurationMs) * 100)}% of the video — add a short breath between sections`,
		});
	}

	return findings;
}

/** Dry-run voice summary (reports exact synthesized durations & word counts without false wall-clock overlap checks). */
export function formatDryRunVoiceSummary(cues: VoiceCue[]): string {
	if (cues.length === 0) return "";
	const totalSpokenMs = cues.reduce((s, c) => s + c.durationMs, 0);
	const lines: string[] = [
		`Voiceover (dry-run, cache warmed): ${cues.length} cues, ${(totalSpokenMs / 1000).toFixed(1)}s spoken`,
	];
	let longCues = 0;
	for (const cue of cues) {
		const words = cue.text.trim().split(/\s+/).filter(Boolean).length;
		if (words > 28) longCues++;
		lines.push(`  ${cue.id} (${(cue.durationMs / 1000).toFixed(1)}s, ${words} words): "${cue.text}"`);
	}
	if (longCues > 0) {
		lines.push(`  [warning] ${longCues} cue(s) exceed 28 words — consider splitting into shorter beats`);
	}
	return lines.join("\n");
}

/** Human- and agent-readable summary of voice cues and sync lint findings. */
export function formatVoiceSummary(
	cues: VoiceCue[],
	outputDurationMs: number,
	trims: TrimRegion[] = [],
	speeds: SpeedRegion[] = [],
): string {
	if (cues.length === 0) return "";
	const findings = lintVoiceCues(cues, outputDurationMs, trims, speeds);
	const totalSpokenMs = cues.reduce((s, c) => s + c.durationMs, 0);
	const pct = outputDurationMs > 0 ? Math.round((totalSpokenMs / outputDurationMs) * 100) : 0;
	const lines: string[] = [
		`Voiceover: ${cues.length} cues, ${(totalSpokenMs / 1000).toFixed(1)}s spoken / ${(outputDurationMs / 1000).toFixed(1)}s video (${pct}%)`,
	];
	for (const cue of cues) {
		const outStart = Math.max(0, Math.round(sourceToOutputMs(cue.startMs, trims, speeds)));
		const act = cue.actionDurationMs !== undefined ? ` [actions ${(cue.actionDurationMs / 1000).toFixed(1)}s]` : "";
		lines.push(
			`  ${cue.id} ${(outStart / 1000).toFixed(1)}s–${((outStart + cue.durationMs) / 1000).toFixed(1)}s (${(cue.durationMs / 1000).toFixed(1)}s)${act}: "${cue.text}"`,
		);
	}
	if (findings.length === 0) {
		lines.push("  voice lint: 0 errors, 0 warnings");
	} else {
		const errs = findings.filter((f) => f.severity === "error").length;
		const warns = findings.length - errs;
		lines.push(`  voice lint: ${errs} error(s), ${warns} warning(s)`);
		for (const f of findings) lines.push(`    [${f.severity}] ${f.code}: ${f.message}`);
	}
	return lines.join("\n");
}
