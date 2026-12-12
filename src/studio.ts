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
import { readTimeline, rezoom } from "./compose.ts";
import { deleteSavedSite, listSavedSites, maskSecret, readUserConfig, toPublicSite, type UserConfig, upsertSavedSite, writeUserConfig } from "./config.ts";
import { resolveFishApiKey, searchFishVoices } from "./fish.ts";
import {
	type ClipRegistryEntry,
	liveEventsPath,
	liveFramePath,
	liveStatusPath,
	readClipRegistry,
	readLiveStatus,
	readRecentLiveEvents,
} from "./live.ts";
import { mergeClips } from "./merge.ts";
import { renderProject } from "./render.ts";
import { resolveInRoot, sendFile } from "./server.ts";
import { reviewSheet } from "./sheet.ts";
import { autoLoginSite, manualLoginSite } from "./sites.ts";
import { renderStudioHtml } from "./studio-ui.ts";
import type { Depth } from "./types.ts";
import { createFishVoiceSynthesizer } from "./voice.ts";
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

function readBodyJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		let size = 0;
		req.on("data", (c: Buffer) => {
			size += c.length;
			if (size > 2 * 1024 * 1024) {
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
				if (!allowed || !allowed.timelinePath) return sendJson(res, 404, { error: "timeline not found" });
				sendJson(res, 200, readTimeline(allowed.outDir));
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
