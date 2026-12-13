/**
 * Local web Studio server (`demoreel studio`, binds strictly to 127.0.0.1).
 * Provides live SSE telemetry + live capture frame preview, multi-track clip inspection,
 * quick rezoom/render, multi-clip unification, Fish Audio voice browser/tester, and global config UI.
 */
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { burnCaptionsToVideo, exportVerticalReel, generateYoutubeChapters } from "./captions-export.ts";
import { readTimeline, rezoom, type Timeline } from "./compose.ts";
import { deleteSavedSite, listSavedSites, maskSecret, readUserConfig, toPublicSite, type UserConfig, upsertSavedSite, writeUserConfig } from "./config.ts";
import { ffmpegBin, run } from "./env.ts";
import { resolveFishApiKey, searchFishVoices } from "./fish.ts";
import {
	type ClipRegistryEntry,
	emitLiveEvent,
	liveEventsPath,
	liveFramePath,
	liveStatusPath,
	readClipRegistry,
	readLiveStatus,
	readRecentLiveEvents,
	registerClip,
	updateLiveStatus,
} from "./live.ts";
import { mergeClips } from "./merge.ts";
import { type MusicConfig, muxAudioTracks } from "./music.ts";
import { bakeStudioOverlays, studioAssetsDir, studioMusicDir } from "./overlays.ts";
import { renderProject } from "./render.ts";
import { resolveInRoot, sendFile } from "./server.ts";
import { deriveAutoSfxEvents, isSfxPreset, SFX_PRESETS, synthesizeSfxWav } from "./sfx.ts";
import { probeDuration, reviewSheet } from "./sheet.ts";
import { autoLoginSite, manualLoginSite } from "./sites.ts";
import { renderStudioHtml } from "./studio-ui.ts";
import type { AutoSfxConfig, CaptionStyle, Depth, SfxEvent, StudioOverlay, VoiceCue } from "./types.ts";
import { createFishVoiceSynthesizer, createVoiceSynthesizer } from "./voice.ts";
import type { ZoomOptions } from "./zoom.ts";

export interface StudioOptions {
	port?: number;
	/** Optional extra root directory to scan for clip subdirectories (default `./out`). */
	scanDir?: string;
	openBrowser?: boolean;
	/**
	 * Access token. When set (or `DEMOREEL_STUDIO_TOKEN` is in the environment) every request must
	 * present it as `Authorization: Bearer <token>`, an HttpOnly cookie, or a one-time `?token=` query.
	 * Required whenever the Studio is exposed through a tunnel (ngrok, cloudflared).
	 */
	token?: string;
}

const TOKEN_COOKIE = "demoreel_token";

function sha256(s: string): Buffer {
	return crypto.createHash("sha256").update(s).digest();
}

/** Constant-time string comparison (hashes first so lengths never leak). */
export function tokensMatch(expected: string, presented: string | undefined | null): boolean {
	if (!presented) return false;
	return crypto.timingSafeEqual(sha256(expected), sha256(presented));
}

function readCookie(req: http.IncomingMessage, name: string): string | undefined {
	for (const part of (req.headers.cookie ?? "").split(";")) {
		const i = part.indexOf("=");
		if (i > 0 && part.slice(0, i).trim() === name) {
			try {
				return decodeURIComponent(part.slice(i + 1).trim());
			} catch {
				return undefined;
			}
		}
	}
	return undefined;
}

export interface StudioServer {
	url: string;
	port: number;
	close(): Promise<void>;
}

export interface StudioClipSummary extends ClipRegistryEntry {
	videoRel?: string;
	recordingRel?: string;
	vttRel?: string;
	sheetRel?: string;
}

function readBodyJson(req: http.IncomingMessage, maxBytes = 2 * 1024 * 1024): Promise<Record<string, unknown>> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		let size = 0;
		req.on("data", (c: Buffer) => {
			size += c.length;
			if (size > maxBytes) {
				reject(new Error("request body too large"));
				req.destroy();
				return;
			}
			chunks.push(c);
		});
		req.on("end", () => {
			try {
				const raw = Buffer.concat(chunks).toString("utf8").trim();
				resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
			} catch (e) {
				reject(e);
			}
		});
		req.on("error", reject);
	});
}

function sendJson(res: http.ServerResponse, status: number, data: unknown): void {
	const body = JSON.stringify(data);
	res.writeHead(status, {
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": "no-store",
	});
	res.end(body);
}

function inspectClipDir(outDir: string, base?: Partial<ClipRegistryEntry>): StudioClipSummary | null {
	const abs = path.resolve(outDir);
	if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) return null;

	let name = base?.name ?? path.basename(abs);
	let durationMs = base?.durationMs;
	let zoomCount = base?.zoomCount;
	let trimCount = base?.trimCount;
	let voiceCount = base?.voiceCount;
	let actionCount = base?.actionCount;
	let videoRel: string | undefined;
	let recordingRel: string | undefined;
	let vttRel: string | undefined;

	const tlPath = path.join(abs, "timeline.json");
	if (fs.existsSync(tlPath)) {
		try {
			const tl = readTimeline(abs);
			name = tl.scenario || name;
			durationMs = tl.outputDurationMs || tl.durationMs || durationMs;
			zoomCount = tl.zoomRegions?.length ?? zoomCount;
			trimCount = tl.trimRegions?.length ?? trimCount;
			voiceCount = tl.voiceCues?.length ?? voiceCount;
			actionCount = tl.actions?.length ?? actionCount;
			const vFile = tl.files?.video ?? `${tl.scenario}.mp4`;
			if (fs.existsSync(path.join(abs, vFile))) videoRel = vFile;
			const rFile = tl.files?.recording ?? "recording.mp4";
			if (fs.existsSync(path.join(abs, rFile))) recordingRel = rFile;
			const vttFile = tl.files?.vtt ?? vFile.replace(/\.mp4$/i, ".vtt");
			if (fs.existsSync(path.join(abs, vttFile))) vttRel = vttFile;
		} catch {
			// ignore broken timeline.json during write
		}
	}

	if (!videoRel) {
		const mp4 = fs.readdirSync(abs).find((f) => f.endsWith(".mp4") && f !== "recording.mp4");
		if (mp4) {
			videoRel = mp4;
			const vtt = mp4.replace(/\.mp4$/i, ".vtt");
			if (fs.existsSync(path.join(abs, vtt))) vttRel = vtt;
		}
	}
	if (!recordingRel && fs.existsSync(path.join(abs, "recording.mp4"))) {
		recordingRel = "recording.mp4";
	}

	let sheetRel: string | undefined;
	if (fs.existsSync(path.join(abs, "framesheet", "sheet.png"))) {
		sheetRel = "framesheet/sheet.png";
	} else {
		const sheetFile = fs.readdirSync(abs).find((f) => f.endsWith(".sheet.png"));
		if (sheetFile) sheetRel = sheetFile;
	}

	if (!videoRel && !recordingRel && !fs.existsSync(tlPath)) return null;

	const stat = fs.statSync(abs);
	return {
		id: base?.id ?? Buffer.from(abs).toString("base64url").slice(0, 32),
		name,
		outDir: abs,
		videoPath: videoRel ? path.join(abs, videoRel) : undefined,
		vttPath: vttRel ? path.join(abs, vttRel) : undefined,
		sheetPath: sheetRel ? path.join(abs, sheetRel) : undefined,
		timelinePath: fs.existsSync(tlPath) ? tlPath : undefined,
		videoRel,
		recordingRel,
		vttRel,
		sheetRel,
		durationMs,
		zoomCount,
		trimCount,
		voiceCount,
		actionCount,
		updatedAt: base?.updatedAt ?? stat.mtimeMs,
		merged: base?.merged ?? (!fs.existsSync(tlPath) && Boolean(videoRel)),
	};
}

function collectStudioClips(scanDirs: string[]): StudioClipSummary[] {
	const byDir = new Map<string, StudioClipSummary>();
	for (const reg of readClipRegistry()) {
		const item = inspectClipDir(reg.outDir, reg);
		if (item) byDir.set(item.outDir, item);
	}
	for (const root of scanDirs) {
		const absRoot = path.resolve(root);
		if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) continue;
		const direct = inspectClipDir(absRoot);
		if (direct && !byDir.has(direct.outDir)) byDir.set(direct.outDir, direct);
		for (const entry of fs.readdirSync(absRoot, { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const sub = path.join(absRoot, entry.name);
			if (byDir.has(sub)) continue;
			const item = inspectClipDir(sub);
			if (item) byDir.set(item.outDir, item);
		}
	}
	return [...byDir.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

function publicConfig() {
	const cfg = readUserConfig();
	const effectiveKey = resolveFishApiKey();
	return {
		hasFishApiKey: Boolean(effectiveKey),
		fishApiKeyMasked: maskSecret(effectiveKey),
		fishVoiceId: cfg.fishVoiceId ?? process.env.FISH_VOICE_ID ?? process.env.FISH_REFERENCE_ID ?? "",
		fishVoiceName: cfg.fishVoiceName ?? "",
		fishModel: cfg.fishModel ?? process.env.FISH_MODEL ?? "s3-pro",
		fishSpeed: cfg.fishSpeed ?? 1.05,
		fishLatency: cfg.fishLatency ?? "normal",
	};
}

function openInBrowser(url: string): void {
	const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
	const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
	const child = spawn(cmd, args, { stdio: "ignore", detached: true });
	child.unref();
}

function isAllowedSampleUrl(raw: string): boolean {
	try {
		const u = new URL(raw);
		if (u.protocol !== "https:") return false;
		const h = u.hostname.toLowerCase();
		return (
			h === "fish.audio" ||
			h.endsWith(".fish.audio") ||
			h.endsWith(".r2.cloudflarestorage.com") ||
			h.endsWith(".amazonaws.com") ||
			h.endsWith(".cloudfront.net") ||
			h.endsWith(".fish-audio.com")
		);
	} catch {
		return false;
	}
}

function safeFileName(raw: string, allowedExts: string[]): string {
	const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+/, "");
	const ext = path.extname(base).toLowerCase();
	if (!base || !allowedExts.includes(ext)) {
		throw new Error(`extensión no permitida (${ext || "ninguna"}); permitidas: ${allowedExts.join(", ")}`);
	}
	return base;
}

function parseVttSpansSec(vttPath: string): Array<[number, number]> {
	if (!fs.existsSync(vttPath)) return [];
	const raw = fs.readFileSync(vttPath, "utf8").replace(/\r\n/g, "\n");
	const spans: Array<[number, number]> = [];
	const toSec = (ts: string) => {
		const p = ts.trim().split(":");
		if (p.length === 3) return Number(p[0]) * 3600 + Number(p[1]) * 60 + Number(p[2]);
		if (p.length === 2) return Number(p[0]) * 60 + Number(p[1]);
		return 0;
	};
	for (const line of raw.split("\n")) {
		if (!line.includes("-->")) continue;
		const [a, b] = line.split("-->").map((s) => s.trim().split(/\s+/)[0]);
		const s = toSec(a);
		const e = toSec(b);
		if (e > s) spans.push([s, e]);
	}
	return spans;
}

function resolveClipVideoPath(outDir: string, tl?: Timeline | null): string | null {
	if (tl?.files?.video) {
		const cand = path.join(outDir, tl.files.video);
		if (fs.existsSync(cand)) return cand;
	}
	const mp4s = fs.readdirSync(outDir).filter((f) => f.endsWith(".mp4") && f !== "recording.mp4" && !f.endsWith(".base.mp4")).sort();
	return mp4s.length > 0 ? path.join(outDir, mp4s[0]) : null;
}

async function ensureClipTimeline(outDir: string): Promise<{ tl: Timeline; tlPath: string; videoPath: string }> {
	const tlPath = path.join(outDir, "timeline.json");
	if (fs.existsSync(tlPath)) {
		const tl = readTimeline(outDir);
		const videoPath = resolveClipVideoPath(outDir, tl);
		if (!videoPath) throw new Error("No se encontró el MP4 renderizado del clip");
		return { tl, tlPath, videoPath };
	}
	// Synthesize a lightweight timeline.json for merged videos so audio/music/SFX/overlays work on them too
	const videoPath = resolveClipVideoPath(outDir, null);
	if (!videoPath) throw new Error("No se encontró ningún MP4 en la carpeta del clip");
	const durSec = await probeDuration(videoPath);
	const durMs = Math.round(durSec * 1000);
	const stem = path.basename(videoPath, ".mp4");
	const vttCand = `${stem}.vtt`;
	const tl: Timeline = {
		version: 1,
		scenario: stem,
		createdAt: new Date().toISOString(),
		durationMs: durMs,
		outputDurationMs: durMs,
		frameCount: 0,
		viewport: { width: 1920, height: 1080 },
		frameSize: { width: 1920, height: 1080 },
		options: { zoom: {}, look: {}, trimIdle: false },
		actions: [],
		zoomRegions: [],
		trimRegions: [],
		speedRegions: [],
		captions: [],
		voiceCues: [],
		sfxEvents: [],
		studioOverlays: [],
		timings: {},
		files: {
			recording: path.basename(videoPath),
			cursor: "",
			project: "",
			marks: "",
			video: path.basename(videoPath),
			...(fs.existsSync(path.join(outDir, vttCand)) ? { vtt: vttCand } : {}),
		},
		frameTimes: [],
	};
	fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
	return { tl, tlPath, videoPath };
}

function resolveMusicTrackPaths(music?: MusicConfig): string[] {
	if (!music || music.enabled === false) return [];
	const libDir = studioMusicDir();
	const raw = music.tracks?.length ? music.tracks : music.src ? [music.src] : [];
	const out: string[] = [];
	for (const entry of raw) {
		const trimmed = String(entry ?? "").trim();
		if (!trimmed) continue;
		if (path.isAbsolute(trimmed) && fs.existsSync(trimmed)) {
			out.push(trimmed);
		} else {
			const inLib = path.join(libDir, path.basename(trimmed));
			if (fs.existsSync(inLib)) out.push(inLib);
		}
	}
	return out;
}

/** Re-muxes voice cues (or preserved voice track), multi-track music playlist, and SFX in ~1-2s (`-c:v copy`). */
async function remuxClipAudio(outDir: string): Promise<{
	audioMuxed: boolean;
	musicMuxed: boolean;
	sfxMuxed: number;
	vttPath?: string;
	videoPath: string;
}> {
	const { tl, videoPath } = await ensureClipTimeline(outDir);
	const outDurMs = tl.outputDurationMs > 0 ? tl.outputDurationMs : Math.round((await probeDuration(videoPath)) * 1000);
	const hasCueWavs = (tl.voiceCues ?? []).some((c) => {
		const p = path.isAbsolute(c.audioFile) ? c.audioFile : path.resolve(outDir, c.audioFile);
		return Boolean(c.audioFile) && fs.existsSync(p);
	});

	// For merged videos without per-cue WAVs, preserve clean voice-only track once so music/SFX remixing never compounds
	let voiceAudioPath: string | undefined;
	let voiceSpansSec: Array<[number, number]> | undefined;
	if (!hasCueWavs) {
		const origVoice = videoPath.replace(/\.mp4$/i, ".voice-orig.m4a");
		if (!fs.existsSync(origVoice)) {
			await run(ffmpegBin(), ["-y", "-loglevel", "error", "-i", videoPath, "-vn", "-c:a", "copy", origVoice]).catch(() => {});
		}
		if (fs.existsSync(origVoice)) voiceAudioPath = origVoice;
		const vttFile = videoPath.replace(/\.mp4$/i, ".vtt");
		voiceSpansSec = parseVttSpansSec(vttFile);
	}

	const musicPaths = resolveMusicTrackPaths(tl.options?.music);
	const autoSfxEvents = deriveAutoSfxEvents({
		autoSfx: tl.options?.autoSfx,
		zoomRegions: tl.zoomRegions,
		actions: tl.actions,
		overlays: tl.studioOverlays,
	});
	const manualSfx = (tl.sfxEvents ?? []).filter((e) => e.source !== "auto-zoom" && e.source !== "auto-click" && e.source !== "auto-image" && e.source !== "auto-metric");
	const allSfx: SfxEvent[] = [...manualSfx, ...autoSfxEvents];

	const res = await muxAudioTracks(videoPath, {
		voiceCues: tl.voiceCues,
		voiceAudioPath,
		voiceSpansSec,
		musicPaths,
		music: tl.options?.music,
		sfxEvents: allSfx,
		outputDurationMs: outDurMs,
		baseDir: outDir,
		trims: tl.trimRegions,
		speeds: tl.speedRegions,
		writeVtt: hasCueWavs && tl.options?.voice?.captions !== "off",
	});

	registerClip({
		name: tl.scenario,
		outDir,
		videoPath,
		vttPath: res.vttPath,
		durationMs: outDurMs,
		zoomCount: tl.zoomRegions?.length ?? 0,
		trimCount: tl.trimRegions?.length ?? 0,
		voiceCount: tl.voiceCues?.length ?? 0,
		actionCount: tl.actions?.length ?? 0,
	});
	return { ...res, videoPath };
}

function listLibraryFiles(dir: string, allowedExts: string[]) {
	if (!fs.existsSync(dir)) return [];
	return fs
		.readdirSync(dir)
		.filter((f) => allowedExts.includes(path.extname(f).toLowerCase()))
		.map((name) => {
			const full = path.join(dir, name);
			const st = fs.statSync(full);
			return { name, bytes: st.size, updatedAt: st.mtimeMs };
		})
		.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function startStudio(opts: StudioOptions = {}): Promise<StudioServer> {
	const scanDirs = [path.resolve("out")];
	if (opts.scanDir) scanDirs.unshift(path.resolve(opts.scanDir));
	const html = renderStudioHtml();
	const sseClients = new Set<http.ServerResponse>();

	let lastFingerprint = "";
	const buildSsePayload = () => {
		const status = readLiveStatus();
		const events = readRecentLiveEvents(80);
		const clips = collectStudioClips(scanDirs);
		const fp = JSON.stringify({
			u: status.updatedAt,
			f: status.frameSeq,
			p: status.phase,
			e: events.length ? events[events.length - 1].ts : 0,
			c: clips.map((x) => `${x.outDir}:${x.updatedAt}:${x.videoRel ?? ""}`).join("|"),
		});
		return { fp, payload: { status, events, clips } };
	};

	const pollTimer = setInterval(() => {
		if (sseClients.size === 0) return;
		const { fp, payload } = buildSsePayload();
		if (fp === lastFingerprint) return;
		lastFingerprint = fp;
		const frame = `data: ${JSON.stringify(payload)}\n\n`;
		for (const client of sseClients) {
			try {
				client.write(frame);
			} catch {
				sseClients.delete(client);
			}
		}
	}, 260);
	pollTimer.unref?.();

	const accessToken = (opts.token ?? process.env.DEMOREEL_STUDIO_TOKEN ?? "").trim();

	const server = http.createServer(async (req, res) => {
		try {
			const url = new URL(req.url ?? "/", "http://127.0.0.1");

			if (accessToken) {
				const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.authorization ?? "")?.[1];
				const queryToken = url.searchParams.get("token");
				if (queryToken && tokensMatch(accessToken, queryToken)) {
					// One-time link: store an HttpOnly cookie and strip the token from the URL.
					const secure = String(req.headers["x-forwarded-proto"] ?? "").includes("https") ? "; Secure" : "";
					url.searchParams.delete("token");
					res.writeHead(302, {
						"Set-Cookie": `${TOKEN_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Strict${secure}`,
						Location: `${url.pathname}${url.search}`,
						"Cache-Control": "no-store",
					});
					res.end();
					return;
				}
				if (!tokensMatch(accessToken, bearer) && !tokensMatch(accessToken, readCookie(req, TOKEN_COOKIE))) {
					res.writeHead(401, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
					res.end("Demoreel Studio: acceso protegido. Abrí el enlace con ?token=<TOKEN>.");
					return;
				}
			}

			if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
				res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
				res.end(html);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/state") {
				sendJson(res, 200, {
					status: readLiveStatus(),
					events: readRecentLiveEvents(80),
					clips: collectStudioClips(scanDirs),
					config: publicConfig(),
					sites: listSavedSites().map(toPublicSite),
					scanDirs,
				});
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/events") {
				res.writeHead(200, {
					"Content-Type": "text/event-stream; charset=utf-8",
					"Cache-Control": "no-cache, no-transform",
					Connection: "keep-alive",
				});
				const { payload } = buildSsePayload();
				res.write(`data: ${JSON.stringify(payload)}\n\n`);
				sseClients.add(res);
				req.on("close", () => sseClients.delete(res));
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/live-frame") {
				const f = liveFramePath();
				if (!fs.existsSync(f)) {
					res.writeHead(404).end("no live frame yet");
					return;
				}
				res.writeHead(200, { "Content-Type": "image/jpeg", "Cache-Control": "no-store" });
				fs.createReadStream(f).pipe(res);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/clip-media") {
				const dir = url.searchParams.get("dir");
				const file = url.searchParams.get("file");
				if (!dir || !file) return sendJson(res, 400, { error: "dir and file are required" });
				const clips = collectStudioClips(scanDirs);
				const allowed = clips.find((c) => path.resolve(c.outDir) === path.resolve(dir));
				if (!allowed) return sendJson(res, 403, { error: "clip directory not registered" });
				const target = resolveInRoot(allowed.outDir, file);
				if (!target) return sendJson(res, 404, { error: "file not found" });
				sendFile(req, res, target);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/clip-timeline") {
				const dir = url.searchParams.get("dir");
				if (!dir) return sendJson(res, 400, { error: "dir is required" });
				const clips = collectStudioClips(scanDirs);
				const allowed = clips.find((c) => path.resolve(c.outDir) === path.resolve(dir));
				if (!allowed) return sendJson(res, 404, { error: "clip not found" });
				const { tl } = await ensureClipTimeline(allowed.outDir);
				sendJson(res, 200, tl);
				return;
			}

			// ---- Voice Cue Live Editing & Regeneration (~2s audio remux, no video re-render) ----
			if (req.method === "POST" && url.pathname === "/api/clip-voice-update") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const cueId = String(body.cueId ?? "").trim();
				const text = String(body.text ?? "").trim();
				if (!cueId || !text) return sendJson(res, 400, { error: "cueId and text are required" });

				const { tl, tlPath } = await ensureClipTimeline(outDir);
				const cues = tl.voiceCues ?? [];
				const cue = cues.find((c) => c.id === cueId);
				if (!cue) return sendJson(res, 404, { error: `voice cue not found: ${cueId}` });

				const textChanged = cue.text !== text;
				const nextStartMs = body.startMs !== undefined && Number.isFinite(Number(body.startMs)) ? Math.max(0, Math.round(Number(body.startMs))) : cue.startMs;
				const nextSpeed = body.speed !== undefined && Number.isFinite(Number(body.speed)) ? Math.min(2, Math.max(0.5, Number(body.speed))) : cue.speed;
				const nextVoiceId = typeof body.voiceId === "string" && body.voiceId.trim() ? body.voiceId.trim() : cue.voiceId;
				const shouldRegen = Boolean(body.regenerate) || textChanged || nextSpeed !== cue.speed || nextVoiceId !== cue.voiceId;

				cue.text = text;
				cue.startMs = nextStartMs;
				if (nextSpeed !== undefined) cue.speed = nextSpeed;
				if (nextVoiceId !== undefined) cue.voiceId = nextVoiceId;

				if (shouldRegen) {
					updateLiveStatus({ phase: "muxing", scenario: tl.scenario, outDir, progress: 50, message: `Regenerando voz ${cueId}...` });
					const userCfg = readUserConfig();
					const voiceCfg = {
						provider: (tl.options?.voice?.provider ?? (userCfg.fishApiKey ? "fish" : "edge")) as "fish" | "edge",
						model: typeof body.model === "string" && body.model.trim() ? body.model.trim() : (tl.options?.voice?.model ?? userCfg.fishModel ?? "s2.1-pro-free"),
						voice: nextVoiceId ?? tl.options?.voice?.voice ?? userCfg.fishVoiceId,
						speed: nextSpeed ?? tl.options?.voice?.speed ?? userCfg.fishSpeed ?? 1.08,
					};
					const synth = createVoiceSynthesizer(voiceCfg);
					const audio = await synth.synthesize(text, { voice: voiceCfg.voice, speed: voiceCfg.speed });
					const voiceDir = path.join(outDir, "voice");
					fs.mkdirSync(voiceDir, { recursive: true });
					const relFile = cue.audioFile || path.join("voice", `${cue.id}.wav`);
					const absWav = path.isAbsolute(relFile) ? relFile : path.join(outDir, relFile);
					fs.mkdirSync(path.dirname(absWav), { recursive: true });
					fs.writeFileSync(absWav, audio.wav);
					cue.audioFile = relFile;
					cue.durationMs = Math.round(audio.durationMs);
					cue.timings = audio.timings;
				}
				cue.endMs = cue.startMs + cue.durationMs;
				cues.sort((a, b) => a.startMs - b.startMs);
				tl.voiceCues = cues;
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));

				const mux = await remuxClipAudio(outDir);
				updateLiveStatus({ phase: "done", scenario: tl.scenario, outDir, progress: 100, message: `Voz ${cueId} regenerada y aplicada` });
				emitLiveEvent({ phase: "done", scenario: tl.scenario, kind: "voice-edit", message: `Voz ${cueId} actualizada (${(cue.durationMs / 1000).toFixed(1)}s)` });
				sendJson(res, 200, { ok: true, cue, timeline: tl, ...mux });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/clip-voice-add") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const text = String(body.text ?? "").trim();
				const startMs = Math.max(0, Math.round(Number(body.startMs ?? 0)));
				if (!text) return sendJson(res, 400, { error: "text is required" });

				const { tl, tlPath } = await ensureClipTimeline(outDir);
				const cues = tl.voiceCues ?? [];
				const id = `cue-${String(cues.length + 1).padStart(2, "0")}-${Date.now().toString(36).slice(-3)}`;
				const userCfg = readUserConfig();
				const speed = body.speed !== undefined && Number.isFinite(Number(body.speed)) ? Number(body.speed) : (tl.options?.voice?.speed ?? userCfg.fishSpeed ?? 1.08);
				const voiceId = typeof body.voiceId === "string" && body.voiceId.trim() ? body.voiceId.trim() : (tl.options?.voice?.voice ?? userCfg.fishVoiceId);
				const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : (tl.options?.voice?.model ?? userCfg.fishModel ?? "s2.1-pro-free");
				const synth = createVoiceSynthesizer({
					provider: (tl.options?.voice?.provider ?? (userCfg.fishApiKey ? "fish" : "edge")) as "fish" | "edge",
					model,
					voice: voiceId,
					speed,
				});
				const audio = await synth.synthesize(text, { voice: voiceId, speed });
				const relFile = path.join("voice", `${id}.wav`);
				fs.mkdirSync(path.join(outDir, "voice"), { recursive: true });
				fs.writeFileSync(path.join(outDir, relFile), audio.wav);

				const cue: VoiceCue = {
					id,
					text,
					startMs,
					endMs: startMs + Math.round(audio.durationMs),
					durationMs: Math.round(audio.durationMs),
					audioFile: relFile,
					timings: audio.timings,
					voiceId,
					speed,
				};
				cues.push(cue);
				cues.sort((a, b) => a.startMs - b.startMs);
				tl.voiceCues = cues;
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				const mux = await remuxClipAudio(outDir);
				emitLiveEvent({ phase: "done", scenario: tl.scenario, kind: "voice-add", message: `Nueva voz ${id} agregada` });
				sendJson(res, 200, { ok: true, cue, timeline: tl, ...mux });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/clip-voice-delete") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const cueId = String(body.cueId ?? "").trim();
				const { tl, tlPath } = await ensureClipTimeline(outDir);
				tl.voiceCues = (tl.voiceCues ?? []).filter((c) => c.id !== cueId);
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				const mux = await remuxClipAudio(outDir);
				sendJson(res, 200, { ok: true, timeline: tl, ...mux });
				return;
			}

			// ---- Music Library (upload, list, delete, stream) ----
			if (req.method === "GET" && url.pathname === "/api/music/library") {
				sendJson(res, 200, { tracks: listLibraryFiles(studioMusicDir(), [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"]) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/music/upload") {
				const body = await readBodyJson(req, 40 * 1024 * 1024);
				const filename = safeFileName(String(body.filename ?? ""), [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"]);
				const b64 = String(body.dataBase64 ?? "").replace(/^data:[^;]+;base64,/, "");
				if (!b64) return sendJson(res, 400, { error: "dataBase64 is required" });
				const dest = path.join(studioMusicDir(), filename);
				fs.writeFileSync(dest, Buffer.from(b64, "base64"));
				sendJson(res, 200, { ok: true, name: filename, tracks: listLibraryFiles(studioMusicDir(), [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"]) });
				return;
			}

			if (req.method === "DELETE" && url.pathname === "/api/music/library") {
				const name = path.basename(url.searchParams.get("name") ?? "");
				const target = resolveInRoot(studioMusicDir(), name);
				if (target && fs.existsSync(target)) fs.rmSync(target, { force: true });
				sendJson(res, 200, { ok: true, tracks: listLibraryFiles(studioMusicDir(), [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".opus"]) });
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/music/file") {
				const name = path.basename(url.searchParams.get("name") ?? "");
				const target = resolveInRoot(studioMusicDir(), name);
				if (!target) return sendJson(res, 404, { error: "track not found" });
				sendFile(req, res, target);
				return;
			}

			// ---- Procedural SFX Presets & Preview ----
			if (req.method === "GET" && url.pathname === "/api/sfx/presets") {
				sendJson(res, 200, { presets: SFX_PRESETS });
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/sfx/preview") {
				const preset = String(url.searchParams.get("preset") ?? "pop");
				if (!isSfxPreset(preset)) return sendJson(res, 400, { error: "unknown SFX preset" });
				const wav = synthesizeSfxWav(preset);
				res.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": wav.length, "Cache-Control": "public, max-age=3600" });
				res.end(wav);
				return;
			}

			// ---- Instant Audio Mix Apply (Music Playlist + Auto-Ducking + Loop + SFX via -c:v copy) ----
			if (req.method === "POST" && url.pathname === "/api/clip-audio-apply") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, tlPath } = await ensureClipTimeline(outDir);

				if (body.music !== undefined) {
					const m = (body.music ?? {}) as Record<string, unknown>;
					const tracks = Array.isArray(m.tracks) ? m.tracks.map(String).filter(Boolean) : [];
					tl.options.music = {
						enabled: m.enabled !== false && (tracks.length > 0 || Boolean(m.src)),
						tracks,
						...(typeof m.src === "string" && m.src ? { src: m.src } : {}),
						volume: Number.isFinite(Number(m.volume)) ? Number(m.volume) : 0.2,
						duck: Number.isFinite(Number(m.duck)) ? Number(m.duck) : 0.25,
						loop: m.loop !== false,
						crossfadeMs: Number.isFinite(Number(m.crossfadeMs)) ? Number(m.crossfadeMs) : 1200,
						fadeInMs: Number.isFinite(Number(m.fadeInMs)) ? Number(m.fadeInMs) : 800,
						fadeOutMs: Number.isFinite(Number(m.fadeOutMs)) ? Number(m.fadeOutMs) : 1500,
					};
				}
				if (body.autoSfx !== undefined) {
					const a = (body.autoSfx ?? {}) as Record<string, unknown>;
					const autoSfx: AutoSfxConfig = {
						onZoom: Boolean(a.onZoom),
						onClick: Boolean(a.onClick),
						onImage: a.onImage !== false,
						onMetric: a.onMetric !== false,
						volume: Number.isFinite(Number(a.volume)) ? Number(a.volume) : 0.55,
					};
					tl.options.autoSfx = autoSfx;
				}
				if (Array.isArray(body.sfxEvents)) {
					tl.sfxEvents = body.sfxEvents
						.filter((e): e is SfxEvent => Boolean(e && typeof e === "object" && isSfxPreset(String((e as SfxEvent).preset))))
						.map((e, i) => ({
							id: String(e.id || `sfx-${i + 1}`),
							preset: e.preset,
							timeMs: Math.max(0, Math.round(Number(e.timeMs) || 0)),
							volume: Number.isFinite(Number(e.volume)) ? Number(e.volume) : 0.6,
							label: e.label ? String(e.label) : undefined,
							source: "manual",
						}));
				}
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));

				updateLiveStatus({ phase: "muxing", scenario: tl.scenario, outDir, progress: 65, message: "Mezclando música con ducking y SFX..." });
				const mux = await remuxClipAudio(outDir);
				updateLiveStatus({ phase: "done", scenario: tl.scenario, outDir, progress: 100, message: "Audio actualizado en 2s" });
				emitLiveEvent({
					phase: "done",
					scenario: tl.scenario,
					kind: "audio-remix",
					message: `Audio aplicado (${mux.musicMuxed ? "música + ducking" : "sin música"}, ${mux.sfxMuxed} SFX)`,
				});
				sendJson(res, 200, { ok: true, timeline: tl, ...mux });
				return;
			}

			// ---- Image Assets Library (for animated overlays) ----
			if (req.method === "GET" && url.pathname === "/api/assets/list") {
				sendJson(res, 200, { assets: listLibraryFiles(studioAssetsDir(), [".png", ".jpg", ".jpeg", ".webp", ".svg"]) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/assets/upload") {
				const body = await readBodyJson(req, 16 * 1024 * 1024);
				const filename = safeFileName(String(body.filename ?? ""), [".png", ".jpg", ".jpeg", ".webp", ".svg"]);
				const b64 = String(body.dataBase64 ?? "").replace(/^data:[^;]+;base64,/, "");
				if (!b64) return sendJson(res, 400, { error: "dataBase64 is required" });
				fs.writeFileSync(path.join(studioAssetsDir(), filename), Buffer.from(b64, "base64"));
				sendJson(res, 200, { ok: true, name: filename, assets: listLibraryFiles(studioAssetsDir(), [".png", ".jpg", ".jpeg", ".webp", ".svg"]) });
				return;
			}

			if (req.method === "DELETE" && url.pathname === "/api/assets/file") {
				const name = path.basename(url.searchParams.get("name") ?? "");
				const target = resolveInRoot(studioAssetsDir(), name);
				if (target && fs.existsSync(target)) fs.rmSync(target, { force: true });
				sendJson(res, 200, { ok: true, assets: listLibraryFiles(studioAssetsDir(), [".png", ".jpg", ".jpeg", ".webp", ".svg"]) });
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/assets/file") {
				const name = path.basename(url.searchParams.get("name") ?? "");
				const target = resolveInRoot(studioAssetsDir(), name);
				if (!target) return sendJson(res, 404, { error: "asset not found" });
				sendFile(req, res, target);
				return;
			}

			// ---- Visual Overlays (Animated Images & KPI Metric Cards) ----
			if (req.method === "POST" && url.pathname === "/api/clip-overlays-save") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, tlPath } = await ensureClipTimeline(outDir);
				tl.studioOverlays = Array.isArray(body.overlays) ? (body.overlays as StudioOverlay[]) : [];
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				if (body.syncAudio) {
					await remuxClipAudio(outDir);
				}
				sendJson(res, 200, { ok: true, timeline: tl });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/clip-overlays-bake") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, tlPath, videoPath } = await ensureClipTimeline(outDir);
				if (Array.isArray(body.overlays)) {
					tl.studioOverlays = body.overlays as StudioOverlay[];
					fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				}
				const overlays = tl.studioOverlays ?? [];
				updateLiveStatus({ phase: "rendering", scenario: tl.scenario, outDir, progress: 55, message: `Horneando ${overlays.length} overlays animados...` });
				const baked = await bakeStudioOverlays(videoPath, overlays);
				const mux = await remuxClipAudio(outDir);
				await reviewSheet(videoPath, { outDir, frames: 12, framesheet: "off" }).catch(() => {});
				updateLiveStatus({ phase: "done", scenario: tl.scenario, outDir, progress: 100, message: `Overlays horneados (${baked.overlayCount}) + audio sincronizado` });
				emitLiveEvent({ phase: "done", scenario: tl.scenario, kind: "overlays-baked", message: `${baked.overlayCount} overlays horneados en ${(baked.durationMs / 1000).toFixed(1)}s` });
				sendJson(res, 200, { ok: true, baked, mux, timeline: tl });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/clip-rezoom") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const zoom: Partial<ZoomOptions> = {};
				if (body.maxDepth !== undefined) zoom.maxDepth = Number(body.maxDepth) as Depth;
				if (body.leadMs !== undefined) zoom.leadMs = Number(body.leadMs);
				if (body.holdMs !== undefined) zoom.holdMs = Number(body.holdMs);
				if (body.autoZoom !== undefined) zoom.auto = Boolean(body.autoZoom);
				const trimIdle = body.trimIdle === undefined ? undefined : Boolean(body.trimIdle);
				const look = body.showKeys === undefined ? undefined : { showKeys: Boolean(body.showKeys) };
				const resRezoom = rezoom(outDir, { zoom, trimIdle, look });
				const quality = (["medium", "good", "source"].includes(String(body.quality)) ? String(body.quality) : "good") as
					| "medium"
					| "good"
					| "source";
				const rendered = await renderProject({
					projectPath: resRezoom.projectPath,
					quality,
					frameRate: 30,
					cursor: resRezoom.timeline.options?.cursor,
				});
				await reviewSheet(rendered.outputPath, { outDir, marks: resRezoom.marksPath, frames: 12, framesheet: "off" });
				sendJson(res, 200, { ok: true, outputPath: rendered.outputPath, renderMs: rendered.renderMs });
				return;
			}

			// ---- Phase 2: Manual Zoom Regions on Timeline ----
			if (req.method === "POST" && url.pathname === "/api/clip-zoom-add") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, tlPath } = await ensureClipTimeline(outDir);
				const startMs = Math.max(0, Math.round(Number(body.startMs ?? 0)));
				const durationMs = Math.max(800, Math.round(Number(body.durationMs ?? 2500)));
				const depth = Math.min(6, Math.max(1, Math.round(Number(body.depth ?? 3)))) as Depth;
				const cx = Math.min(0.95, Math.max(0.05, Number(body.cx ?? 0.5)));
				const cy = Math.min(0.95, Math.max(0.05, Number(body.cy ?? 0.5)));
				const region = {
					id: `zoom-manual-${Date.now().toString(36)}`,
					startMs,
					endMs: startMs + durationMs,
					depth,
					focus: { cx, cy },
				};
				tl.zoomRegions = [...(tl.zoomRegions ?? []), region].sort((a, b) => a.startMs - b.startMs);
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				sendJson(res, 200, { ok: true, region, timeline: tl });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/clip-zoom-delete") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const zoomId = String(body.zoomId ?? "").trim();
				const { tl, tlPath } = await ensureClipTimeline(outDir);
				tl.zoomRegions = (tl.zoomRegions ?? []).filter((z) => z.id !== zoomId);
				fs.writeFileSync(tlPath, JSON.stringify(tl, null, 2));
				sendJson(res, 200, { ok: true, timeline: tl });
				return;
			}

			// ---- Phase 2: Burn-in Stylized Captions (ASS Karaoke / Minimal / Editorial) ----
			if (req.method === "POST" && url.pathname === "/api/clip-captions-burn") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, videoPath } = await ensureClipTimeline(outDir);
				const rawStyle = String(body.style ?? "neon-karaoke");
				const style: CaptionStyle =
					rawStyle === "minimal" || rawStyle === "editorial" || rawStyle === "neon-karaoke" ? rawStyle : "neon-karaoke";
				const vttCand = videoPath.replace(/\.mp4$/i, ".vtt");
				updateLiveStatus({ phase: "rendering", scenario: tl.scenario, outDir, progress: 60, message: `Quemando subtítulos (${style})...` });
				const result = await burnCaptionsToVideo(videoPath, {
					voiceCues: tl.voiceCues,
					vttPath: fs.existsSync(vttCand) ? vttCand : undefined,
					style,
				});
				updateLiveStatus({ phase: "done", scenario: tl.scenario, outDir, progress: 100, message: "Subtítulos quemados listos" });
				emitLiveEvent({ phase: "done", scenario: tl.scenario, kind: "captions-burn", message: `Exportado ${path.basename(result.outputPath)} (${style})` });
				sendJson(res, 200, {
					ok: true,
					file: path.basename(result.outputPath),
					url: `/api/clip-file?dir=${encodeURIComponent(outDir)}&file=${encodeURIComponent(path.basename(result.outputPath))}`,
					durationMs: result.durationMs,
				});
				return;
			}

			// ---- Phase 2: 9:16 Vertical Reels / Shorts / TikTok Exporter ----
			if (req.method === "POST" && url.pathname === "/api/clip-export-vertical") {
				const body = await readBodyJson(req);
				const outDir = path.resolve(String(body.outDir ?? ""));
				const clips = collectStudioClips(scanDirs);
				if (!clips.some((c) => c.outDir === outDir)) return sendJson(res, 403, { error: "clip directory not registered" });
				const { tl, videoPath } = await ensureClipTimeline(outDir);
				const rawStyle = String(body.captionStyle ?? "neon-karaoke");
				const captionStyle: CaptionStyle =
					rawStyle === "minimal" || rawStyle === "editorial" || rawStyle === "neon-karaoke" ? rawStyle : "neon-karaoke";
				const vttCand = videoPath.replace(/\.mp4$/i, ".vtt");
				updateLiveStatus({ phase: "rendering", scenario: tl.scenario, outDir, progress: 55, message: "Exportando Vertical 9:16 (Reels/Shorts)..." });
				const result = await exportVerticalReel(videoPath, {
					voiceCues: tl.voiceCues,
					vttPath: fs.existsSync(vttCand) ? vttCand : undefined,
					burnCaptions: body.burnCaptions !== false,
					captionStyle,
				});
				updateLiveStatus({ phase: "done", scenario: tl.scenario, outDir, progress: 100, message: "Reel 9:16 exportado" });
				emitLiveEvent({ phase: "done", scenario: tl.scenario, kind: "export-vertical", message: `Exportado ${path.basename(result.outputPath)} (1080×1920)` });
				sendJson(res, 200, {
					ok: true,
					file: path.basename(result.outputPath),
					width: result.width,
					height: result.height,
					url: `/api/clip-file?dir=${encodeURIComponent(outDir)}&file=${encodeURIComponent(path.basename(result.outputPath))}`,
					durationMs: result.durationMs,
				});
				return;
			}

			// ---- Phase 2: YouTube Chapters + Generated Export Downloads ----
			if (req.method === "GET" && url.pathname === "/api/clip-chapters") {
				const outDir = path.resolve(url.searchParams.get("dir") ?? "");
				const clips = collectStudioClips(scanDirs);
				const clip = clips.find((c) => c.outDir === outDir);
				if (!clip) return sendJson(res, 404, { error: "clip not found" });
				let chapters: string;
				if (clip.merged) {
					// Derive chapters from sibling non-merged clips sorted by name
					const siblings = clips
						.filter((c) => !c.merged && (c.durationMs ?? 0) > 0)
						.sort((a, b) => a.name.localeCompare(b.name));
					chapters = generateYoutubeChapters({ clips: siblings.map((c) => ({ name: c.name, durationMs: c.durationMs ?? 0 })) });
				} else {
					const { tl } = await ensureClipTimeline(outDir);
					chapters = generateYoutubeChapters({ voiceCues: tl.voiceCues });
				}
				const exportsList = fs
					.readdirSync(outDir)
					.filter((f) => /-9x16\.mp4$|-subbed\.mp4$|\.vtt$|\.ass$/i.test(f))
					.sort()
					.map((f) => ({
						name: f,
						bytes: fs.statSync(path.join(outDir, f)).size,
						url: `/api/clip-file?dir=${encodeURIComponent(outDir)}&file=${encodeURIComponent(f)}`,
					}));
				sendJson(res, 200, { chapters, exports: exportsList });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/merge") {
				const body = await readBodyJson(req);
				const clips = Array.isArray(body.clips) ? body.clips.map(String) : [];
				const name = typeof body.name === "string" ? body.name : "unified-demo";
				const result = await mergeClips({ clips, name, sheet: true });
				sendJson(res, 200, result);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/config") {
				sendJson(res, 200, publicConfig());
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/config") {
				const body = await readBodyJson(req);
				const patch: Partial<UserConfig> = {};
				if (typeof body.fishApiKey === "string" && body.fishApiKey.trim()) patch.fishApiKey = body.fishApiKey.trim();
				if (typeof body.fishVoiceId === "string") patch.fishVoiceId = body.fishVoiceId.trim();
				if (typeof body.fishVoiceName === "string") patch.fishVoiceName = body.fishVoiceName.trim();
				if (typeof body.fishModel === "string" && body.fishModel.trim()) patch.fishModel = body.fishModel.trim();
				if (typeof body.fishSpeed === "number" && Number.isFinite(body.fishSpeed)) patch.fishSpeed = body.fishSpeed;
				if (body.fishLatency === "normal" || body.fishLatency === "balanced") patch.fishLatency = body.fishLatency;
				writeUserConfig(patch);
				sendJson(res, 200, publicConfig());
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/fish/voices") {
				const query = url.searchParams.get("query") ?? undefined;
				const language = url.searchParams.get("language") ?? undefined;
				const tag = url.searchParams.get("tag") ?? undefined;
				const self = url.searchParams.get("self") === "true";
				const pageSize = Number(url.searchParams.get("pageSize") ?? 24);
				const pageNumber = Number(url.searchParams.get("page") ?? 1);
				const data = await searchFishVoices({ query, language, tag, self, pageSize, pageNumber });
				sendJson(res, 200, data);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/fish/sample") {
				const sampleUrl = url.searchParams.get("url") ?? "";
				if (!isAllowedSampleUrl(sampleUrl)) {
					return sendJson(res, 400, { error: "invalid sample URL" });
				}
				const upstream = await fetch(sampleUrl);
				if (!upstream.ok) return sendJson(res, upstream.status, { error: "sample download failed" });
				res.writeHead(200, {
					"Content-Type": upstream.headers.get("content-type") ?? "audio/mpeg",
					"Cache-Control": "public, max-age=3600",
				});
				res.end(Buffer.from(await upstream.arrayBuffer()));
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/fish/preview") {
				const body = await readBodyJson(req);
				const text = String(body.text ?? "").trim();
				if (!text) return sendJson(res, 400, { error: "text is required" });
				const synth = createFishVoiceSynthesizer({
					provider: "fish",
					voice: typeof body.voiceId === "string" ? body.voiceId : undefined,
					model: typeof body.model === "string" ? body.model : undefined,
				});
				const cue = await synth.synthesize(text);
				res.writeHead(200, {
					"Content-Type": "audio/wav",
					"Content-Length": cue.wav.length,
					"Cache-Control": "no-store",
				});
				res.end(cue.wav);
				return;
			}

			if (req.method === "GET" && url.pathname === "/api/sites") {
				sendJson(res, 200, { sites: listSavedSites().map(toPublicSite) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/sites") {
				const body = await readBodyJson(req);
				const name = String(body.name ?? "").trim();
				const siteUrl = String(body.url ?? "").trim();
				if (!siteUrl || !/^https?:\/\//i.test(siteUrl)) {
					return sendJson(res, 400, { error: "Ingresá una URL válida (http:// o https://)" });
				}
				const saved = upsertSavedSite({
					id: typeof body.id === "string" && body.id.trim() ? body.id.trim() : undefined,
					name: name || siteUrl,
					url: siteUrl,
					loginUrl: typeof body.loginUrl === "string" ? body.loginUrl : undefined,
					email: typeof body.email === "string" ? body.email : undefined,
					password: typeof body.password === "string" ? body.password : undefined,
					notes: typeof body.notes === "string" ? body.notes : undefined,
				});
				sendJson(res, 200, { site: toPublicSite(saved), sites: listSavedSites().map(toPublicSite) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/sites/delete") {
				const body = await readBodyJson(req);
				const id = String(body.id ?? "").trim();
				if (!id) return sendJson(res, 400, { error: "id is required" });
				deleteSavedSite(id);
				sendJson(res, 200, { ok: true, sites: listSavedSites().map(toPublicSite) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/sites/login-auto") {
				const body = await readBodyJson(req);
				const id = String(body.id ?? "").trim();
				if (!id) return sendJson(res, 400, { error: "id is required" });
				const result = await autoLoginSite(id);
				sendJson(res, 200, { ...result, sites: listSavedSites().map(toPublicSite) });
				return;
			}

			if (req.method === "POST" && url.pathname === "/api/sites/login-manual") {
				const body = await readBodyJson(req);
				const id = String(body.id ?? "").trim();
				if (!id) return sendJson(res, 400, { error: "id is required" });
				const result = await manualLoginSite(id);
				sendJson(res, 200, { ...result, sites: listSavedSites().map(toPublicSite) });
				return;
			}

			// Debug check paths (unused warning guard)
			void liveStatusPath;
			void liveEventsPath;
			res.writeHead(404).end("not found");
		} catch (e) {
			if (!res.headersSent) {
				sendJson(res, 500, { error: e instanceof Error ? e.message : String(e) });
			}
		}
	});

	return new Promise((resolve, reject) => {
		server.once("error", reject);
		const port = opts.port ?? 4321;
		server.listen(port, "127.0.0.1", () => {
			const addr = server.address() as { port: number };
			const url = `http://127.0.0.1:${addr.port}`;
			if (opts.openBrowser) openInBrowser(url);
			resolve({
				url,
				port: addr.port,
				close: () =>
					new Promise<void>((r) => {
						clearInterval(pollTimer);
						for (const c of sseClients) c.end();
						sseClients.clear();
						server.closeAllConnections?.();
						server.close(() => r());
					}),
			});
		});
	});
}
