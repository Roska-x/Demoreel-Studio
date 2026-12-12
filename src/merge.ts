/**
 * Multi-clip unification (Tella-style): concatenates ordered demoreel output clips into a
 * single MP4 (stream-copying when compatible, or normalizing cleanly via ffmpeg filter_complex)
 * and stitches their `.vtt` subtitle files with exact cumulative offsets.
 */
import fs from "node:fs";
import path from "node:path";
import { readTimeline } from "./compose.ts";
import { checkFfmpeg, DemoreelError, ffmpegBin, ffprobeBin, run } from "./env.ts";
import { emitLiveEvent, registerClip, updateLiveStatus } from "./live.ts";
import { probeDuration, reviewSheet } from "./sheet.ts";

export interface MergeClipsOptions {
	/** Ordered list of clip directories (containing timeline.json / *.mp4) or MP4 file paths. */
	clips: string[];
	/** Output file or directory path (default: `out/unified/<name>.mp4`). */
	outPath?: string;
	/** Output stem name when `outPath` is omitted or a directory (default `"unified-demo"`). */
	name?: string;
	/** Build a contact sheet for the merged video (default `true`). */
	sheet?: boolean;
	log?: (msg: string) => void;
}

export interface MergeClipsResult {
	outputPath: string;
	outDir: string;
	vttPath?: string;
	sheetPath?: string;
	clipCount: number;
	durationMs: number;
	bytes: number;
	reencoded: boolean;
}

interface ResolvedClip {
	videoPath: string;
	vttPath?: string;
	name: string;
	durationSec: number;
	hasAudio: boolean;
	width: number;
	height: number;
}

async function probeStreamInfo(videoPath: string): Promise<{ hasAudio: boolean; width: number; height: number; durationSec: number }> {
	const out = await run(ffprobeBin(), [
		"-v",
		"error",
		"-show_entries",
		"stream=codec_type,width,height:format=duration",
		"-of",
		"json",
		videoPath,
	]);
	const json = JSON.parse(out) as {
		streams?: Array<{ codec_type?: string; width?: number; height?: number }>;
		format?: { duration?: string };
	};
	const streams = json.streams ?? [];
	const v = streams.find((s) => s.codec_type === "video");
	const hasAudio = streams.some((s) => s.codec_type === "audio");
	const durationSec = Number(json.format?.duration ?? 0) || (await probeDuration(videoPath));
	return {
		hasAudio,
		width: v?.width ?? 1920,
		height: v?.height ?? 1080,
		durationSec,
	};
}

function resolveSingleClip(input: string): { videoPath: string; vttPath?: string; name: string } {
	const abs = path.resolve(input);
	if (!fs.existsSync(abs)) throw new DemoreelError(`clip not found: ${abs}`);
	if (fs.statSync(abs).isDirectory()) {
		const tlPath = path.join(abs, "timeline.json");
		if (fs.existsSync(tlPath)) {
			const tl = readTimeline(abs);
			const videoPath = path.join(abs, tl.files?.video ?? `${tl.scenario}.mp4`);
			if (!fs.existsSync(videoPath)) throw new DemoreelError(`rendered MP4 not found in ${abs}: ${videoPath}`);
			const vttCandidate = videoPath.replace(/\.mp4$/i, ".vtt");
			return {
				videoPath,
				vttPath: fs.existsSync(vttCandidate) ? vttCandidate : undefined,
				name: tl.scenario,
			};
		}
		const mp4s = fs
			.readdirSync(abs)
			.filter((f) => f.endsWith(".mp4") && f !== "recording.mp4")
			.sort();
		if (mp4s.length === 0) throw new DemoreelError(`no rendered .mp4 found in ${abs}`);
		const videoPath = path.join(abs, mp4s[0]);
		const vttCandidate = videoPath.replace(/\.mp4$/i, ".vtt");
		return {
			videoPath,
			vttPath: fs.existsSync(vttCandidate) ? vttCandidate : undefined,
			name: path.basename(videoPath, ".mp4"),
		};
	}
	const vttCandidate = abs.replace(/\.mp4$/i, ".vtt");
	return {
		videoPath: abs,
		vttPath: fs.existsSync(vttCandidate) ? vttCandidate : undefined,
		name: path.basename(abs, path.extname(abs)),
	};
}

function parseVttTimeMs(ts: string): number {
	const parts = ts.trim().split(":");
	if (parts.length === 3) {
		const [h, m, s] = parts;
		return Math.round((Number(h) * 3600 + Number(m) * 60 + Number(s)) * 1000);
	}
	if (parts.length === 2) {
		const [m, s] = parts;
		return Math.round((Number(m) * 60 + Number(s)) * 1000);
	}
	return 0;
}

function formatVttTimeMs(ms: number): string {
	const clamped = Math.max(0, Math.round(ms));
	const h = Math.floor(clamped / 3_600_000);
	const m = Math.floor((clamped % 3_600_000) / 60_000);
	const s = Math.floor((clamped % 60_000) / 1000);
	const frac = clamped % 1000;
	const p2 = (n: number) => String(n).padStart(2, "0");
	const p3 = (n: number) => String(n).padStart(3, "0");
	return `${p2(h)}:${p2(m)}:${p2(s)}.${p3(frac)}`;
}

/** Shifts and merges multiple `.vtt` files according to each clip's exact duration. */
export function mergeVttFiles(entries: Array<{ vttPath?: string; durationSec: number }>): string | null {
	const blocks: string[] = [];
	let offsetMs = 0;
	for (const entry of entries) {
		if (entry.vttPath && fs.existsSync(entry.vttPath)) {
			const raw = fs.readFileSync(entry.vttPath, "utf8").replace(/\r\n/g, "\n");
			const chunks = raw.split(/\n{2,}/);
			for (const chunk of chunks) {
				const lines = chunk.trim().split("\n");
				const arrowIdx = lines.findIndex((l) => l.includes("-->"));
				if (arrowIdx === -1) continue;
				const [startRaw, endRaw] = lines[arrowIdx].split("-->").map((s) => s.trim().split(/\s+/)[0]);
				const start = parseVttTimeMs(startRaw) + offsetMs;
				const end = parseVttTimeMs(endRaw) + offsetMs;
				const textLines = lines.slice(arrowIdx + 1).filter(Boolean);
				if (textLines.length === 0) continue;
				blocks.push(`${formatVttTimeMs(start)} --> ${formatVttTimeMs(end)}\n${textLines.join("\n")}`);
			}
		}
		offsetMs += Math.round(entry.durationSec * 1000);
	}
	if (blocks.length === 0) return null;
	return `WEBVTT\n\n${blocks.join("\n\n")}\n`;
}

/** Unifies multiple rendered clips into one continuous MP4 + merged WebVTT + contact sheet. */
export async function mergeClips(opts: MergeClipsOptions): Promise<MergeClipsResult> {
	if (!opts.clips || opts.clips.length < 2) {
		throw new DemoreelError("mergeClips requires at least 2 clips");
	}
	checkFfmpeg();
	const name = (opts.name?.trim() || "unified-demo").replace(/[^a-zA-Z0-9._-]+/g, "-");
	let outputPath: string;
	if (opts.outPath) {
		const abs = path.resolve(opts.outPath);
		outputPath = abs.endsWith(".mp4") ? abs : path.join(abs, `${name}.mp4`);
	} else {
		outputPath = path.resolve("out", name, `${name}.mp4`);
	}
	const outDir = path.dirname(outputPath);
	fs.mkdirSync(outDir, { recursive: true });

	updateLiveStatus({
		phase: "merging",
		scenario: name,
		outDir,
		progress: 10,
		message: `Unificando ${opts.clips.length} clips...`,
		startedAt: Date.now(),
	});
	emitLiveEvent({
		phase: "merging",
		scenario: name,
		kind: "merge-start",
		message: `Unificando ${opts.clips.length} clips en ${path.basename(outputPath)}`,
	});

	const resolved: ResolvedClip[] = [];
	for (const c of opts.clips) {
		const base = resolveSingleClip(c);
		const info = await probeStreamInfo(base.videoPath);
		resolved.push({ ...base, ...info });
	}

	const allHaveAudio = resolved.every((r) => r.hasAudio);
	const noneHaveAudio = resolved.every((r) => !r.hasAudio);
	const sameSize = resolved.every((r) => r.width === resolved[0].width && r.height === resolved[0].height);
	const canStreamCopy = sameSize && (allHaveAudio || noneHaveAudio);

	let reencoded = false;
	if (canStreamCopy) {
		const listFile = path.join(outDir, `.concat-${Date.now()}.txt`);
		const lines = resolved.map((r) => `file '${r.videoPath.replace(/'/g, "'\\''")}'`);
		fs.writeFileSync(listFile, `${lines.join("\n")}\n`);
		try {
			updateLiveStatus({ phase: "merging", scenario: name, progress: 50, message: "Concatenando streams sin re-encodear..." });
			await run(ffmpegBin(), [
				"-y",
				"-loglevel",
				"error",
				"-f",
				"concat",
				"-safe",
				"0",
				"-i",
				listFile,
				"-c",
				"copy",
				"-movflags",
				"+faststart",
				outputPath,
			]);
		} catch {
			reencoded = true;
		} finally {
			if (fs.existsSync(listFile)) fs.rmSync(listFile, { force: true });
		}
	} else {
		reencoded = true;
	}

	if (reencoded) {
		updateLiveStatus({ phase: "merging", scenario: name, progress: 45, message: "Normalizando resolución y audio de clips..." });
		const targetW = resolved[0].width;
		const targetH = resolved[0].height;
		const args: string[] = ["-y", "-loglevel", "error"];
		const filterParts: string[] = [];
		const concatInputs: string[] = [];
		const anyAudio = resolved.some((r) => r.hasAudio);

		for (let i = 0; i < resolved.length; i++) {
			args.push("-i", resolved[i].videoPath);
			filterParts.push(
				`[${i}:v]scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease,pad=${targetW}:${targetH}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=30,format=yuv420p[v${i}]`,
			);
			if (anyAudio) {
				if (resolved[i].hasAudio) {
					filterParts.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}]`);
				} else {
					filterParts.push(`anullsrc=r=48000:cl=stereo:d=${resolved[i].durationSec.toFixed(3)}[a${i}]`);
				}
				concatInputs.push(`[v${i}][a${i}]`);
			} else {
				concatInputs.push(`[v${i}]`);
			}
		}
		filterParts.push(
			`${concatInputs.join("")}concat=n=${resolved.length}:v=1:a=${anyAudio ? 1 : 0}[vout]${anyAudio ? "[aout]" : ""}`,
		);
		args.push(
			"-filter_complex",
			filterParts.join(";"),
			"-map",
			"[vout]",
			...(anyAudio ? ["-map", "[aout]", "-c:a", "aac", "-b:a", "192k"] : []),
			"-c:v",
			"libx264",
			"-preset",
			"fast",
			"-crf",
			"18",
			"-movflags",
			"+faststart",
			outputPath,
		);
		await run(ffmpegBin(), args);
	}

	const mergedVtt = mergeVttFiles(resolved);
	let vttPath: string | undefined;
	if (mergedVtt) {
		vttPath = outputPath.replace(/\.mp4$/i, ".vtt");
		fs.writeFileSync(vttPath, mergedVtt);
	}

	let sheetPath: string | undefined;
	if (opts.sheet !== false) {
		updateLiveStatus({ phase: "merging", scenario: name, progress: 85, message: "Generando contact sheet del video unificado..." });
		const s = await reviewSheet(outputPath, { outDir, frames: 12, framesheet: "off", log: opts.log });
		sheetPath = s.sheet;
	}

	const durationSec = await probeDuration(outputPath);
	const durationMs = Math.round(durationSec * 1000);
	const bytes = fs.statSync(outputPath).size;

	registerClip({
		name,
		outDir,
		videoPath: outputPath,
		vttPath,
		sheetPath,
		durationMs,
		merged: true,
	});
	updateLiveStatus({ phase: "done", scenario: name, outDir, progress: 100, message: `Video unificado listo (${resolved.length} clips)` });
	emitLiveEvent({
		phase: "done",
		scenario: name,
		kind: "merge-done",
		message: `${resolved.length} clips unificados → ${path.basename(outputPath)} (${(durationMs / 1000).toFixed(1)}s)`,
		detail: { outputPath, durationMs, clipCount: resolved.length },
	});

	return {
		outputPath,
		outDir,
		vttPath,
		sheetPath,
		clipCount: resolved.length,
		durationMs,
		bytes,
		reencoded,
	};
}
