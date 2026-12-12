import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deriveIdleRegions } from "../src/idle.ts";
import { buildMarks } from "../src/marks.ts";
import { stageLayout } from "../src/layout.ts";
import { DEFAULT_LOOK } from "../src/project.ts";
import { Scene } from "../src/scene.ts";
import type { VoiceCue } from "../src/types.ts";
import {
	buildVoiceVtt,
	chunkVoiceCaptions,
	createFishVoiceSynthesizer,
	createVoiceSynthesizer,
	estimateWordTimings,
	findWordTiming,
	formatVoiceSummary,
	lintVoiceCues,
	parseWavMetadata,
	type SynthesizedCue,
	VOICE_PROVIDERS,
	type VoiceSynthesizer,
} from "../src/voice.ts";

function makePcmWav(
	durationMs: number,
	opts: { sampleRate?: number; channels?: number; extraListChunk?: boolean; streamingSize?: boolean } = {},
): Buffer {
	const sampleRate = opts.sampleRate ?? 24000;
	const channels = opts.channels ?? 1;
	const bitsPerSample = 16;
	const byteRate = sampleRate * channels * (bitsPerSample / 8);
	const dataBytes = Math.round((durationMs / 1000) * byteRate) & ~1;

	const fmt = Buffer.alloc(24);
	fmt.write("fmt ", 0, "ascii");
	fmt.writeUInt32LE(16, 4);
	fmt.writeUInt16LE(1, 8); // PCM
	fmt.writeUInt16LE(channels, 10);
	fmt.writeUInt32LE(sampleRate, 12);
	fmt.writeUInt32LE(byteRate, 16);
	fmt.writeUInt16LE(channels * (bitsPerSample / 8), 20);
	fmt.writeUInt16LE(bitsPerSample, 22);

	const extra = opts.extraListChunk ? Buffer.concat([Buffer.from("LIST"), Buffer.from([4, 0, 0, 0]), Buffer.from("INFO")]) : Buffer.alloc(0);

	const dataHeader = Buffer.alloc(8);
	dataHeader.write("data", 0, "ascii");
	dataHeader.writeUInt32LE(opts.streamingSize ? 0xffffffff : dataBytes, 4);
	const pcm = Buffer.alloc(dataBytes);

	const body = Buffer.concat([fmt, extra, dataHeader, pcm]);
	const riff = Buffer.alloc(12);
	riff.write("RIFF", 0, "ascii");
	riff.writeUInt32LE(opts.streamingSize ? 0xffffffff : 4 + body.length, 4);
	riff.write("WAVE", 8, "ascii");
	return Buffer.concat([riff, body]);
}

function fakeSynthesizer(durationMs = 1500): VoiceSynthesizer {
	return {
		async synthesize(text): Promise<SynthesizedCue> {
			const words = text.trim().split(/\s+/).filter(Boolean);
			const step = words.length ? Math.floor(durationMs / words.length) : durationMs;
			return {
				wav: Buffer.from("RIFF0000WAVE"),
				durationMs,
				sampleRate: 24000,
				channels: 1,
				timings: words.map((w, i) => ({
					text: w,
					offsetMs: i * step,
					durationMs: step,
					estimated: false,
				})),
			};
		},
	};
}

describe("voice utilities", () => {
	it("findWordTiming matches case-insensitively and ignores outer punctuation", () => {
		const timings = [
			{ text: "Click", offsetMs: 0, durationMs: 250, estimated: false },
			{ text: "Bracket,", offsetMs: 300, durationMs: 400, estimated: false },
			{ text: "then", offsetMs: 750, durationMs: 200, estimated: false },
			{ text: "drag", offsetMs: 1000, durationMs: 300, estimated: false },
			{ text: "radius.", offsetMs: 1350, durationMs: 350, estimated: false },
		];
		expect(findWordTiming(timings, "bracket")?.timing.offsetMs).toBe(300);
		expect(findWordTiming(timings, "RADIUS")?.timing.offsetMs).toBe(1350);
		expect(findWordTiming(timings, /drag/i)?.timing.offsetMs).toBe(1000);
		expect(findWordTiming(timings, "missing")).toBeNull();
	});

	it("findWordTiming preserves Spanish accents/ñ, supports diacritic-insensitive matches, and prefers exact tokens", () => {
		const timings = [
			{ text: "¡Sí!", offsetMs: 0, durationMs: 200, estimated: false },
			{ text: "Volver", offsetMs: 250, durationMs: 300, estimated: false },
			{ text: "al", offsetMs: 600, durationMs: 150, estimated: false },
			{ text: "Salón,", offsetMs: 800, durationMs: 350, estimated: false },
			{ text: "ver", offsetMs: 1200, durationMs: 200, estimated: false },
			{ text: "el", offsetMs: 1450, durationMs: 150, estimated: false },
			{ text: "Menú", offsetMs: 1650, durationMs: 300, estimated: false },
			{ text: "único", offsetMs: 2000, durationMs: 300, estimated: false },
			{ text: "del", offsetMs: 2350, durationMs: 150, estimated: false },
			{ text: "año.", offsetMs: 2550, durationMs: 300, estimated: false },
		];
		expect(findWordTiming(timings, "Sí")?.timing.offsetMs).toBe(0);
		expect(findWordTiming(timings, "si")?.timing.offsetMs).toBe(0);
		expect(findWordTiming(timings, "Salón")?.timing.offsetMs).toBe(800);
		expect(findWordTiming(timings, "salon")?.timing.offsetMs).toBe(800);
		// Exact match "ver" wins over substring match inside "Volver".
		expect(findWordTiming(timings, "ver")?.timing.offsetMs).toBe(1200);
		expect(findWordTiming(timings, "Menú")?.timing.offsetMs).toBe(1650);
		expect(findWordTiming(timings, "menu")?.timing.offsetMs).toBe(1650);
		expect(findWordTiming(timings, "único")?.timing.offsetMs).toBe(2000);
		expect(findWordTiming(timings, "unico")?.timing.offsetMs).toBe(2000);
		expect(findWordTiming(timings, "año")?.timing.offsetMs).toBe(2550);
		expect(findWordTiming(timings, "...")).toBeNull();
	});

	it("parseWavMetadata handles extra chunks and streaming 0xFFFFFFFF sizes", () => {
		const wav = makePcmWav(1250, { sampleRate: 44100, channels: 2, extraListChunk: true, streamingSize: true });
		const parsed = parseWavMetadata(wav);
		expect(parsed.sampleRate).toBe(44100);
		expect(parsed.channels).toBe(2);
		expect(parsed.durationMs).toBe(1250);
		expect(parsed.wav.readUInt32LE(4)).toBe(parsed.wav.length - 8);
	});

	it("estimateWordTimings produces proportional Spanish timings and strips speaker tags", () => {
		const timings = estimateWordTimings("<|speaker:0|> Abrí administración, rápido.", 2000);
		expect(timings.map((t) => t.text)).toEqual(["Abrí", "administración,", "rápido."]);
		expect(timings[0].offsetMs).toBe(0);
		expect(timings[1].durationMs).toBeGreaterThan(timings[0].durationMs);
		expect(timings.every((t) => t.estimated)).toBe(true);
		const last = timings[timings.length - 1];
		expect(last.offsetMs + last.durationMs).toBe(2000);
	});

	it("buildVoiceVtt shifts timestamps through trim regions", () => {
		const cues: VoiceCue[] = [
			{
				id: "cue-01",
				text: "Hello world",
				startMs: 3000,
				endMs: 4200,
				durationMs: 1200,
				audioFile: "voice/cue-01.wav",
				timings: [
					{ text: "Hello", offsetMs: 0, durationMs: 500, estimated: false },
					{ text: "world", offsetMs: 600, durationMs: 600, estimated: false },
				],
			},
		];
		// Trim 0..2000ms shifts startMs from 3000ms -> 1000ms.
		const vtt = buildVoiceVtt(cues, [{ id: "trim-1", startMs: 0, endMs: 2000 }]);
		expect(vtt).toContain("WEBVTT");
		expect(vtt).toContain("00:00:01.000 --> 00:00:02.200");
		expect(vtt).toContain("Hello world");
	});

	it("deriveIdleRegions never cuts inside a voice cue", () => {
		const voiceCues: VoiceCue[] = [
			{
				id: "cue-01",
				text: "Narrating while holding the hero view.",
				startMs: 500,
				endMs: 4500,
				durationMs: 4000,
				audioFile: "voice/cue-01.wav",
				timings: [],
			},
		];
		const { trimRegions } = deriveIdleRegions({
			durationMs: 9000,
			actions: [],
			captions: [],
			voiceCues,
			samples: [],
			zoomRegions: [],
		});
		for (const t of trimRegions) {
			expect(t.startMs >= 4500 || t.endMs <= 500).toBe(true);
		}
		expect(trimRegions.length).toBeGreaterThan(0); // still trims the silent tail 4750..9000ms
	});

	it("buildMarks emits voice regions on output timestamps", () => {
		const vp = { width: 1280, height: 720 };
		const layout = stageLayout(vp, DEFAULT_LOOK);
		const marks = buildMarks({
			viewport: vp,
			durationMs: 5000,
			actions: [],
			captions: [],
			voiceCues: [
				{
					id: "cue-01",
					text: "Welcome!",
					startMs: 1000,
					endMs: 2500,
					durationMs: 1500,
					audioFile: "voice/cue-01.wav",
					timings: [],
				},
			],
			zoomRegions: [],
			layout,
			look: DEFAULT_LOOK,
		});
		const voiceMark = marks.regions.find((r) => r.kind === "voice");
		expect(voiceMark).toMatchObject({ start: 1, end: 2.5, label: "cue-01: Welcome!", kind: "voice" });
	});

	it("lintVoiceCues catches overlaps, end-clipping, and speech/action mismatches", () => {
		const cues: VoiceCue[] = [
			{
				id: "cue-01",
				text: "First beat",
				startMs: 0,
				endMs: 5000,
				durationMs: 5000,
				audioFile: "voice/cue-01.wav",
				timings: [],
				actionDurationMs: 800,
			},
			{
				id: "cue-02",
				text: "Second overlapping beat",
				startMs: 4500,
				endMs: 7000,
				durationMs: 2500,
				audioFile: "voice/cue-02.wav",
				timings: [],
			},
		];
		const findings = lintVoiceCues(cues, 6500);
		const codes = findings.map((f) => f.code);
		expect(codes).toContain("voice-overlap");
		expect(codes).toContain("voice-clipped-end");
		expect(codes).toContain("voice-longer-than-action");
		const summary = formatVoiceSummary(cues, 6500);
		expect(summary).toContain("Voiceover: 2 cues");
		expect(summary).toContain("voice-overlap");
	});

	it("chunkVoiceCaptions splits long cues into balanced word-timed captions and leaves short ones whole", () => {
		const shortCue: VoiceCue = {
			id: "cue-01",
			text: "Click deploy now.",
			startMs: 1000,
			endMs: 2200,
			durationMs: 1200,
			audioFile: "voice/cue-01.wav",
			timings: [
				{ text: "Click", offsetMs: 0, durationMs: 300, estimated: false },
				{ text: "deploy", offsetMs: 350, durationMs: 400, estimated: false },
				{ text: "now.", offsetMs: 800, durationMs: 350, estimated: false },
			],
		};
		expect(chunkVoiceCaptions(shortCue)).toEqual([{ text: "Click deploy now.", startMs: 1000, endMs: 2200 }]);

		const words = ["Open", "the", "settings", "drawer,", "paste", "your", "API", "key,", "and", "click", "Save", "now."];
		const longCue: VoiceCue = {
			id: "cue-02",
			text: words.join(" "),
			startMs: 2000,
			endMs: 6800,
			durationMs: 4800,
			audioFile: "voice/cue-02.wav",
			timings: words.map((text, idx) => ({ text, offsetMs: idx * 380, durationMs: 320, estimated: false })),
		};
		const chunks = chunkVoiceCaptions(longCue, { maxWords: 7 });
		// 12 words -> 2 balanced chunks of 6 words each (no awkward 7 + 5 or orphan 1-word tail)
		expect(chunks).toHaveLength(2);
		expect(chunks[0]).toEqual({ text: "Open the settings drawer, paste your", startMs: 2000, endMs: 4280 });
		expect(chunks[1]).toEqual({ text: "API key, and click Save now.", startMs: 4280, endMs: 6800 });
	});
});

describe("Scene.say()", () => {
	it("records cues, writes wav files, supports callback + cue.at(), and honours captions:'burned'", async () => {
		const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-voice-test-"));
		try {
			let clockMs = 100;
			const scene = new Scene(
				{} as never,
				{ width: 1280, height: 720 },
				async () => ({ now: () => clockMs }),
				{
					fast: true,
					voice: { captions: "burned" },
					voiceSynthesizer: fakeSynthesizer(1200),
					voiceOutDir: path.join(tmpDir, "voice"),
				},
			);

			let callbackRan = false;
			const h1 = await scene.say("Click Bracket now.", async (cue) => {
				await cue.at("Bracket");
				clockMs += 400;
				callbackRan = true;
			});
			expect(callbackRan).toBe(true);
			expect(h1.cue.id).toBe("cue-01");
			expect(h1.cue.actionDurationMs).toBe(400);
			expect(fs.existsSync(path.join(tmpDir, h1.cue.audioFile))).toBe(true);
			expect(scene.captions).toHaveLength(1);
			expect(scene.captions[0].text).toBe("Click Bracket now.");

			const h2 = await scene.say("Second line.", { wait: false });
			await h2.done();
			expect(scene.voiceCues).toHaveLength(2);
			expect(scene.actions.filter((a) => a.kind === "say")).toHaveLength(2);
		} finally {
			fs.rmSync(tmpDir, { recursive: true, force: true });
		}
	});

	it("skips synthesis when voice.enabled is false but still runs callbacks", async () => {
		const scene = new Scene(
			{} as never,
			{ width: 1280, height: 720 },
			async () => ({ now: () => 0 }),
			{
				fast: true,
				voice: { enabled: false },
			},
		);
		let ran = false;
		await scene.say("Skipped narration", async () => {
			ran = true;
		});
		expect(ran).toBe(true);
		expect(scene.voiceCues).toHaveLength(0);
	});
});

describe("Fish Audio native provider", () => {
	it("is listed in VOICE_PROVIDERS and validates missing API key", () => {
		expect(VOICE_PROVIDERS).toContain("fish");
		const prevFish = process.env.FISH_API_KEY;
		const prevFishAudio = process.env.FISH_AUDIO_API_KEY;
		const prevXdg = process.env.XDG_CONFIG_HOME;
		const emptyCfgDir = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-nocfg-"));
		delete process.env.FISH_API_KEY;
		delete process.env.FISH_AUDIO_API_KEY;
		process.env.XDG_CONFIG_HOME = emptyCfgDir;
		try {
			expect(() => createVoiceSynthesizer({ provider: "fish" })).toThrow(/FISH_API_KEY/);
		} finally {
			if (prevFish !== undefined) process.env.FISH_API_KEY = prevFish;
			if (prevFishAudio !== undefined) process.env.FISH_AUDIO_API_KEY = prevFishAudio;
			if (prevXdg !== undefined) process.env.XDG_CONFIG_HOME = prevXdg;
			else delete process.env.XDG_CONFIG_HOME;
			fs.rmSync(emptyCfgDir, { recursive: true, force: true });
		}
	});

	it("calls POST /v1/tts with Fish headers/body, caches by SHA-256, and retries transient 503", async () => {
		const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-fish-test-"));
		try {
			const sampleWav = makePcmWav(1500, { sampleRate: 44100, channels: 1, streamingSize: true });
			const calls: Array<{ url: string; init?: RequestInit }> = [];
			let attempts = 0;
			const mockFetch: typeof fetch = async (input, init) => {
				calls.push({ url: String(input), init });
				attempts++;
				if (attempts === 1) {
					return new Response("upstream busy", { status: 503 });
				}
				return new Response(new Uint8Array(sampleWav), { status: 200, headers: { "content-type": "audio/wav" } });
			};

			const synth = createFishVoiceSynthesizer(
				{
					provider: "fish",
					apiKey: "fish-secret-key",
					model: "s3-pro",
					voice: "ref-rioplatense-123",
					speed: 1.05,
					latency: "normal",
					cacheDir,
				},
				{ fetchImpl: mockFetch },
			);

			const first = await synth.synthesize("Mirá cómo cobrás en el Salón.");
			expect(attempts).toBe(2); // 1 transient 503 + 1 success
			expect(calls[1].url).toBe("https://api.fish.audio/v1/tts");
			const headers = calls[1].init?.headers as Record<string, string>;
			expect(headers.Authorization).toBe("Bearer fish-secret-key");
			expect(headers.model).toBe("s3-pro");
			const body = JSON.parse(String(calls[1].init?.body));
			expect(body).toEqual({
				text: "Mirá cómo cobrás en el Salón.",
				format: "wav",
				latency: "normal",
				reference_id: "ref-rioplatense-123",
				prosody: { speed: 1.05 },
			});
			expect(first.durationMs).toBe(1500);
			expect(first.sampleRate).toBe(44100);
			expect(findWordTiming(first.timings, "salon")?.timing.text).toBe("Salón.");

			// Second call with same text hits SHA-256 disk cache (no extra fetch).
			const second = await synth.synthesize("Mirá cómo cobrás en el Salón.");
			expect(attempts).toBe(2);
			expect(second.durationMs).toBe(1500);
			expect(second.wav.equals(first.wav)).toBe(true);
		} finally {
			fs.rmSync(cacheDir, { recursive: true, force: true });
		}
	});
});
