/**
 * Phase 2 export utilities:
 * - Stylized ASS burn-in captions (Minimal, Neon Karaoke with word-by-word highlight, Editorial)
 * - 9:16 Vertical Reels / Shorts / TikTok exporter (blurred ambient background + centered crisp demo + optional burn-in subs)
 * - Automatic YouTube timestamp chapter generator
 */
import fs from "node:fs";
import path from "node:path";
import { DemoreelError, ffmpegBin, run } from "./env.ts";
import { probeVideoSize } from "./overlays.ts";
import type { CaptionStyle, VoiceCue } from "./types.ts";

function formatAssTime(sec: number): string {
	const s = Math.max(0, sec);
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const rem = s % 60;
	const whole = Math.floor(rem);
	const cs = Math.min(99, Math.round((rem - whole) * 100));
	return `${h}:${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(text: string): string {
	return text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\r?\n/g, "\\N");
}

function parseVttCues(vttPath: string): Array<{ startSec: number; endSec: number; text: string }> {
	if (!vttPath || !fs.existsSync(vttPath)) return [];
	const raw = fs.readFileSync(vttPath, "utf8");
	const out: Array<{ startSec: number; endSec: number; text: string }> = [];
	const toSec = (t: string) => {
		const p = t.trim().split(":").map(Number);
		return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
	};
	const blocks = raw.replace(/\r/g, "").split(/\n\n+/);
	for (const b of blocks) {
		const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
		const ti = lines.findIndex((l) => l.includes("-->"));
		if (ti === -1) continue;
		const [a, c] = lines[ti].split("-->");
		const startSec = toSec(a);
		const endSec = toSec(c.split(" ")[0]);
		const text = lines.slice(ti + 1).join(" ").trim();
		if (Number.isFinite(startSec) && Number.isFinite(endSec) && endSec > startSec && text) {
			out.push({ startSec, endSec, text });
		}
	}
	return out;
}

/** Splits long narration cues into readable 6-9 word chunks for clean captions. */
function chunkWords<T>(arr: T[], maxPerChunk: number): T[][] {
	const chunks: T[][] = [];
	for (let i = 0; i < arr.length; i += maxPerChunk) {
		chunks.push(arr.slice(i, i + maxPerChunk));
	}
	return chunks;
}

/** Builds a styled `.ass` subtitle document from `voiceCues` (with word-level karaoke if available) or `.vtt`. */
export function buildStyledAss(opts: {
	voiceCues?: VoiceCue[];
	vttPath?: string;
	style?: CaptionStyle;
	playResX?: number;
	playResY?: number;
	marginV?: number;
}): string {
	const style = opts.style ?? "neon-karaoke";
	const W = opts.playResX ?? 1920;
	const H = opts.playResY ?? 1080;
	const isVertical = H > W;
	const marginV = opts.marginV ?? (isVertical ? 360 : 62);
	const fontSize = isVertical ? 54 : 44;

	// ASS colors are &HAABBGGRR& (note BGR order!)
	// Neon #B6FF00 -> BB=00, GG=FF, RR=B6 -> &H0000FFB6&
	let styleLine: string;
	if (style === "neon-karaoke") {
		styleLine = `Style: Default,Inter,${fontSize},&H0000FFB6&,&H00FFFFFF&,&H000A0A0D&,&HB808080A&,-1,0,0,0,100,100,0.5,0,3,10,0,2,80,80,${marginV},1`;
	} else if (style === "editorial") {
		styleLine = `Style: Default,Georgia,${fontSize},&H00F2F5FA&,&H00C8CED6&,&H00121216&,&HC40B0B0E&,0,0,0,0,100,100,0.8,0,3,11,0,2,90,90,${marginV},1`;
	} else {
		// minimal
		styleLine = `Style: Default,Inter,${Math.round(fontSize * 0.92)},&H00FAFAFA&,&H00B0B0B8&,&H0008080A&,&HA608080C&,0,0,0,0,100,100,0.3,0,3,9,0,2,80,80,${marginV},1`;
	}

	const header = [
		"[Script Info]",
		"ScriptType: v4.00+",
		`PlayResX: ${W}`,
		`PlayResY: ${H}`,
		"WrapStyle: 2",
		"ScaledBorderAndShadow: yes",
		"",
		"[V4+ Styles]",
		"Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
		styleLine,
		"",
		"[Events]",
		"Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
	];

	const lines: string[] = [];
	const cues = (opts.voiceCues ?? []).filter((c) => c.text.trim().length > 0);
	const maxWords = isVertical ? 5 : 8;

	if (cues.length > 0) {
		for (const cue of cues) {
			if (cue.timings && cue.timings.length > 0) {
				const groups = chunkWords(cue.timings, maxWords);
				for (const g of groups) {
					const sSec = (cue.startMs + g[0].offsetMs) / 1000;
					const last = g[g.length - 1];
					const eSec = (cue.startMs + last.offsetMs + Math.max(120, last.durationMs)) / 1000;
					let body: string;
					if (style === "neon-karaoke") {
						body = g
							.map((w) => `{\\kf${Math.max(4, Math.round(w.durationMs / 10))}}${escapeAssText(w.text)}`)
							.join(" ");
					} else {
						body = escapeAssText(g.map((w) => w.text).join(" "));
					}
					lines.push(`Dialogue: 0,${formatAssTime(sSec)},${formatAssTime(eSec)},Default,,0,0,0,,${body}`);
				}
			} else {
				const words = cue.text.trim().split(/\s+/);
				const groups = chunkWords(words, maxWords);
				const durSec = Math.max(0.4, (cue.endMs - cue.startMs) / 1000);
				const totalWords = Math.max(1, words.length);
				let cursorSec = cue.startMs / 1000;
				for (const g of groups) {
					const chunkDur = durSec * (g.length / totalWords);
					const endSec = cursorSec + chunkDur;
					const body =
						style === "neon-karaoke"
							? g
									.map((w) => `{\\kf${Math.max(4, Math.round((chunkDur / g.length) * 100))}}${escapeAssText(w)}`)
									.join(" ")
							: escapeAssText(g.join(" "));
					lines.push(`Dialogue: 0,${formatAssTime(cursorSec)},${formatAssTime(endSec)},Default,,0,0,0,,${body}`);
					cursorSec = endSec;
				}
			}
		}
	} else if (opts.vttPath) {
		for (const c of parseVttCues(opts.vttPath)) {
			const words = c.text.split(/\s+/);
			const groups = chunkWords(words, maxWords);
			const dur = Math.max(0.3, c.endSec - c.startSec);
			const totalW = Math.max(1, words.length);
			let cur = c.startSec;
			for (const g of groups) {
				const d = dur * (g.length / totalW);
				const body =
					style === "neon-karaoke"
						? g.map((w) => `{\\kf${Math.max(4, Math.round((d / g.length) * 100))}}${escapeAssText(w)}`).join(" ")
						: escapeAssText(g.join(" "));
				lines.push(`Dialogue: 0,${formatAssTime(cur)},${formatAssTime(cur + d)},Default,,0,0,0,,${body}`);
				cur += d;
			}
		}
	}

	return `${header.join("\n")}\n${lines.join("\n")}\n`;
}

function escapeFfmpegFilterPath(p: string): string {
	return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

/** Burns styled ASS subtitles into an MP4 (saves to `<stem>-subbed.mp4` by default). */
export async function burnCaptionsToVideo(
	videoPath: string,
	opts: {
		voiceCues?: VoiceCue[];
		vttPath?: string;
		style?: CaptionStyle;
		outputPath?: string;
	} = {},
): Promise<{ outputPath: string; assPath: string; durationMs: number }> {
	const t0 = Date.now();
	const absVideo = path.resolve(videoPath);
	if (!fs.existsSync(absVideo)) throw new DemoreelError(`video not found: ${absVideo}`);
	const { width, height } = await probeVideoSize(absVideo);
	const assText = buildStyledAss({
		voiceCues: opts.voiceCues,
		vttPath: opts.vttPath,
		style: opts.style ?? "neon-karaoke",
		playResX: width,
		playResY: height,
	});
	const outPath = opts.outputPath ? path.resolve(opts.outputPath) : absVideo.replace(/\.mp4$/i, "-subbed.mp4");
	const assPath = outPath.replace(/\.mp4$/i, ".ass");
	fs.writeFileSync(assPath, assText, "utf8");

	const vaapiDevice = "/dev/dri/renderD128";
	const useVaapi = fs.existsSync(vaapiDevice);
	const args: string[] = ["-y", "-hide_banner", "-loglevel", "error"];
	if (useVaapi) args.push("-vaapi_device", vaapiDevice);
	args.push("-i", absVideo);
	const assFilter = `ass='${escapeFfmpegFilterPath(assPath)}'`;
	if (useVaapi) {
		args.push("-vf", `${assFilter},format=nv12,hwupload`, "-c:v", "h264_vaapi", "-qp", "17");
	} else {
		args.push("-vf", `${assFilter},format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-threads", "3");
	}
	args.push("-c:a", "copy", "-movflags", "+faststart", outPath);
	await run(ffmpegBin(), args);
	return { outputPath: outPath, assPath, durationMs: Date.now() - t0 };
}

/**
 * Exports a 1080×1920 (9:16) vertical video tailored for Instagram Reels, YouTube Shorts, and TikTok:
 * dark ambient blurred backdrop + crisp centered demo + optional styled burn-in captions below the frame.
 */
export async function exportVerticalReel(
	videoPath: string,
	opts: {
		voiceCues?: VoiceCue[];
		vttPath?: string;
		burnCaptions?: boolean;
		captionStyle?: CaptionStyle;
		outputPath?: string;
	} = {},
): Promise<{ outputPath: string; width: number; height: number; durationMs: number }> {
	const t0 = Date.now();
	const absVideo = path.resolve(videoPath);
	if (!fs.existsSync(absVideo)) throw new DemoreelError(`video not found: ${absVideo}`);
	const outPath = opts.outputPath ? path.resolve(opts.outputPath) : absVideo.replace(/\.mp4$/i, "-9x16.mp4");

	let assPath: string | null = null;
	if (opts.burnCaptions !== false && ((opts.voiceCues && opts.voiceCues.length > 0) || (opts.vttPath && fs.existsSync(opts.vttPath)))) {
		const assText = buildStyledAss({
			voiceCues: opts.voiceCues,
			vttPath: opts.vttPath,
			style: opts.captionStyle ?? "neon-karaoke",
			playResX: 1080,
			playResY: 1920,
			marginV: 340,
		});
		assPath = outPath.replace(/\.mp4$/i, ".ass");
		fs.writeFileSync(assPath, assText, "utf8");
	}

	const vaapiDevice = "/dev/dri/renderD128";
	const useVaapi = fs.existsSync(vaapiDevice);
	const args: string[] = ["-y", "-hide_banner", "-loglevel", "error"];
	if (useVaapi) args.push("-vaapi_device", vaapiDevice);
	args.push("-i", absVideo);

	const parts = [
		"[0:v]split=2[bg][fg]",
		"[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=26,eq=brightness=-0.22:saturation=0.75[bgb]",
		"[fg]scale=1040:-2:flags=lanczos[fgs]",
		"[bgb][fgs]overlay=(W-w)/2:(H-h)/2-90[comp]",
	];
	let cur = "comp";
	if (assPath) {
		parts.push(`[${cur}]ass='${escapeFfmpegFilterPath(assPath)}'[subbed]`);
		cur = "subbed";
	}
	if (useVaapi) {
		parts.push(`[${cur}]format=nv12,hwupload[vout]`);
	} else {
		parts.push(`[${cur}]format=yuv420p[vout]`);
	}

	args.push("-filter_complex", parts.join(";"), "-map", "[vout]", "-map", "0:a?");
	if (useVaapi) {
		args.push("-c:v", "h264_vaapi", "-qp", "17");
	} else {
		args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-threads", "3");
	}
	args.push("-c:a", "copy", "-movflags", "+faststart", outPath);
	await run(ffmpegBin(), args);
	return { outputPath: outPath, width: 1080, height: 1920, durationMs: Date.now() - t0 };
}

function formatYtTimestamp(sec: number): string {
	const s = Math.max(0, Math.floor(sec));
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const r = s % 60;
	if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
	return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/** Generates YouTube-ready chapter timestamps (`00:00 Intro`, etc.) from clips or voice cues. */
export function generateYoutubeChapters(input: {
	clips?: Array<{ name: string; durationMs: number }>;
	voiceCues?: VoiceCue[];
}): string {
	const rows: string[] = [];
	if (input.clips && input.clips.length >= 2) {
		let curSec = 0;
		for (const c of input.clips) {
			const clean = c.name
				.replace(/^\d+[-_\s]*/, "")
				.replace(/[-_]+/g, " ")
				.replace(/\b\w/g, (m) => m.toUpperCase());
			rows.push(`${formatYtTimestamp(curSec)} ${clean || c.name}`);
			curSec += Math.max(1, c.durationMs / 1000);
		}
		return rows.join("\n");
	}
	if (input.voiceCues && input.voiceCues.length > 0) {
		rows.push("00:00 Inicio");
		let lastSec = 0;
		for (const cue of input.voiceCues) {
			const sec = Math.floor(cue.startMs / 1000);
			if (sec < 3 || sec - lastSec < 8) continue;
			const title = cue.text.replace(/[.!?].*$/, "").trim().slice(0, 52);
			if (title) {
				rows.push(`${formatYtTimestamp(sec)} ${title}`);
				lastSec = sec;
			}
		}
		return rows.join("\n");
	}
	return "00:00 Inicio";
}
