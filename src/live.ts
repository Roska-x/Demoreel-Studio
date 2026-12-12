/**
 * Cross-process live telemetry bus (`~/.config/demoreel/live/`).
 * Lets `demoreel studio` watch recordings, actions, zooms, trims, renders, and clip merges
 * happening in real time from any agent (Antigravity, OpenCode, Claude Code, Grok) or CLI.
 */
import fs from "node:fs";
import path from "node:path";
import { configDir } from "./config.ts";

export type LivePhase =
	| "idle"
	| "inspecting"
	| "dry-run"
	| "recording"
	| "encoding"
	| "composing"
	| "rendering"
	| "muxing"
	| "merging"
	| "done"
	| "error";

export interface LiveEvent {
	ts: number;
	phase: LivePhase;
	scenario?: string;
	kind: string;
	message: string;
	detail?: Record<string, unknown>;
}

export interface LiveStatus {
	phase: LivePhase;
	scenario?: string;
	outDir?: string;
	progress?: number;
	message?: string;
	actionKind?: string;
	actionLabel?: string;
	zoomDepth?: number;
	startedAt?: number;
	updatedAt: number;
	frameSeq: number;
	pid: number;
}

export interface ClipRegistryEntry {
	id: string;
	name: string;
	outDir: string;
	videoPath?: string;
	vttPath?: string;
	sheetPath?: string;
	projectPath?: string;
	timelinePath?: string;
	durationMs?: number;
	zoomCount?: number;
	trimCount?: number;
	voiceCount?: number;
	actionCount?: number;
	updatedAt: number;
	merged?: boolean;
}

export function liveDir(): string {
	return path.join(configDir(), "live");
}

export function liveStatusPath(): string {
	return path.join(liveDir(), "status.json");
}

export function liveEventsPath(): string {
	return path.join(liveDir(), "events.jsonl");
}

export function liveFramePath(): string {
	return path.join(liveDir(), "live-frame.jpg");
}

export function clipRegistryPath(): string {
	return path.join(liveDir(), "clips.json");
}

function ensureLiveDir(): void {
	fs.mkdirSync(liveDir(), { recursive: true });
}

function atomicWriteJson(filePath: string, data: unknown): void {
	ensureLiveDir();
	const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
	fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
	fs.renameSync(tmp, filePath);
}

let frameCounter = 0;
let lastFrameWriteAt = 0;

export function readLiveStatus(): LiveStatus {
	const file = liveStatusPath();
	if (!fs.existsSync(file)) {
		return { phase: "idle", updatedAt: Date.now(), frameSeq: 0, pid: process.pid };
	}
	try {
		return JSON.parse(fs.readFileSync(file, "utf8")) as LiveStatus;
	} catch {
		return { phase: "idle", updatedAt: Date.now(), frameSeq: 0, pid: process.pid };
	}
}

export function updateLiveStatus(patch: Partial<LiveStatus>): LiveStatus {
	try {
		const prev = readLiveStatus();
		const next: LiveStatus = {
			...prev,
			...patch,
			updatedAt: Date.now(),
			pid: process.pid,
		};
		atomicWriteJson(liveStatusPath(), next);
		return next;
	} catch {
		return { phase: patch.phase ?? "idle", updatedAt: Date.now(), frameSeq: frameCounter, pid: process.pid };
	}
}

export function emitLiveEvent(event: Omit<LiveEvent, "ts">): void {
	try {
		ensureLiveDir();
		const line: LiveEvent = { ts: Date.now(), ...event };
		const file = liveEventsPath();
		fs.appendFileSync(file, `${JSON.stringify(line)}\n`);
		// Keep event log bounded (~250 lines).
		const stat = fs.statSync(file);
		if (stat.size > 128 * 1024) {
			const lines = fs.readFileSync(file, "utf8").trim().split("\n").slice(-200);
			fs.writeFileSync(file, `${lines.join("\n")}\n`);
		}
	} catch {
		// Never break recordings because of telemetry IO.
	}
}

export function readRecentLiveEvents(limit = 80): LiveEvent[] {
	const file = liveEventsPath();
	if (!fs.existsSync(file)) return [];
	try {
		const lines = fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean);
		return lines.slice(-limit).flatMap((l) => {
			try {
				return [JSON.parse(l) as LiveEvent];
			} catch {
				return [];
			}
		});
	} catch {
		return [];
	}
}

/** Publishes a live preview JPEG frame (throttled to ~4 fps to avoid disk pressure). */
export function publishLiveFrame(jpeg: Buffer, minIntervalMs = 240): boolean {
	const now = Date.now();
	if (now - lastFrameWriteAt < minIntervalMs) return false;
	lastFrameWriteAt = now;
	try {
		ensureLiveDir();
		const dest = liveFramePath();
		const tmp = `${dest}.${process.pid}.tmp`;
		fs.writeFileSync(tmp, jpeg);
		fs.renameSync(tmp, dest);
		frameCounter++;
		updateLiveStatus({ frameSeq: frameCounter });
		return true;
	} catch {
		return false;
	}
}

export function readClipRegistry(): ClipRegistryEntry[] {
	const file = clipRegistryPath();
	if (!fs.existsSync(file)) return [];
	try {
		const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
		return Array.isArray(parsed) ? (parsed as ClipRegistryEntry[]) : [];
	} catch {
		return [];
	}
}

export function registerClip(entry: Omit<ClipRegistryEntry, "id" | "updatedAt">): ClipRegistryEntry {
	const absOutDir = path.resolve(entry.outDir);
	const full: ClipRegistryEntry = {
		...entry,
		id: Buffer.from(absOutDir).toString("base64url").slice(0, 32),
		outDir: absOutDir,
		updatedAt: Date.now(),
	};
	try {
		const list = readClipRegistry().filter((c) => path.resolve(c.outDir) !== absOutDir);
		list.unshift(full);
		atomicWriteJson(clipRegistryPath(), list.slice(0, 100));
	} catch {
		// ignore
	}
	return full;
}

export function removeClipFromRegistry(outDir: string): void {
	try {
		const abs = path.resolve(outDir);
		const list = readClipRegistry().filter((c) => path.resolve(c.outDir) !== abs);
		atomicWriteJson(clipRegistryPath(), list);
	} catch {
		// ignore
	}
}
