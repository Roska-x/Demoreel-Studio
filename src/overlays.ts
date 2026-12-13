/**
 * Animated Studio Overlays compositor: renders styled image overlays, animated KPI/Metric
 * cards (real count-up + optional animated sparkline), and minimalist fine-lined animated charts
 * (rising line, staggered bars, thin donut/pie) onto a rendered clip MP4 without degrading the
 * underlying video across re-edits (`.base.mp4`).
 */
import fs from "node:fs";
import path from "node:path";
import { renderChartCardBody, renderMetricCardBody, wrapOverlayHtmlDoc } from "./charts.ts";
import { configDir } from "./config.ts";
import { DemoreelError, ffmpegBin, ffprobeBin, launchChromium, run } from "./env.ts";
import type { OverlayEffect, StudioImageOverlay, StudioOverlay } from "./types.ts";

export function studioAssetsDir(): string {
	const dir = path.join(configDir(), "assets");
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	return dir;
}

export function studioMusicDir(): string {
	const dir = path.join(configDir(), "music");
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	return dir;
}

export function resolveAssetSource(src: string): string {
	if (src.startsWith("data:image/")) return src;
	if (path.isAbsolute(src) && fs.existsSync(src)) {
		const ext = path.extname(src).toLowerCase();
		const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : ext === ".svg" ? "image/svg+xml" : "image/png";
		return `data:${mime};base64,${fs.readFileSync(src).toString("base64")}`;
	}
	const inLib = path.join(studioAssetsDir(), path.basename(src));
	if (fs.existsSync(inLib)) {
		const ext = path.extname(inLib).toLowerCase();
		const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : ext === ".svg" ? "image/svg+xml" : "image/png";
		return `data:${mime};base64,${fs.readFileSync(inLib).toString("base64")}`;
	}
	throw new DemoreelError(`overlay image asset not found: ${src}`);
}

function buildImageCardHtml(ov: StudioImageOverlay, pxW: number, pxH: number): string {
	const dataUrl = resolveAssetSource(ov.src);
	const rad = ov.borderRadius ?? 16;
	const shadow = ov.shadow !== false ? "0 18px 42px rgba(0,0,0,0.65)" : "none";
	return wrapOverlayHtmlDoc(
		`<div style="width:${pxW}px;height:${pxH}px;border-radius:${rad}px;overflow:hidden;box-shadow:${shadow};border:1px solid rgba(255,255,255,0.14);background:rgba(8,8,10,0.5);">
			<img src="${dataUrl}" style="width:100%;height:100%;object-fit:contain;display:block;" />
		</div>`,
	);
}

function overlayMotionExprs(
	effect: OverlayEffect,
	baseX: number,
	baseY: number,
	startSec: number,
	endSec: number,
): { xExpr: string; yExpr: string } {
	const inDur = 0.34;
	const outDur = 0.28;
	const s = startSec.toFixed(3);
	const eOut = Math.max(startSec + inDur, endSec - outDur).toFixed(3);
	const pIn = `clip((t-${s})/${inDur},0,1)`;
	const easeIn = `(1-pow(1-${pIn},3))`;
	const pOut = `clip((t-${eOut})/${outDur},0,1)`;
	const easeOut = `pow(${pOut},2)`;

	if (effect === "slide-up") {
		return {
			xExpr: String(baseX),
			yExpr: `${baseY}+round(52*(1-${easeIn})+30*${easeOut})`,
		};
	}
	if (effect === "slide-left") {
		return {
			xExpr: `${baseX}+round(68*(1-${easeIn})+36*${easeOut})`,
			yExpr: String(baseY),
		};
	}
	if (effect === "slide-right") {
		return {
			xExpr: `${baseX}-round(68*(1-${easeIn})+36*${easeOut})`,
			yExpr: String(baseY),
		};
	}
	if (effect === "float") {
		return {
			xExpr: String(baseX),
			yExpr: `${baseY}+round(26*(1-${easeIn})+6*sin((t-${s})*3.0))`,
		};
	}
	if (effect === "pop" || effect === "zoom") {
		return {
			xExpr: String(baseX),
			yExpr: `${baseY}+round(22*(1-${easeIn})-7*sin(${pIn}*3.14159)*(1-${pIn}))`,
		};
	}
	return { xExpr: String(baseX), yExpr: String(baseY) };
}

export async function probeVideoSize(videoPath: string): Promise<{ width: number; height: number; fps: number }> {
	const raw = await run(ffprobeBin(), [
		"-v",
		"error",
		"-select_streams",
		"v:0",
		"-show_entries",
		"stream=width,height,r_frame_rate",
		"-of",
		"json",
		videoPath,
	]);
	const json = JSON.parse(raw) as { streams?: Array<{ width?: number; height?: number; r_frame_rate?: string }> };
	const st = json.streams?.[0];
	let fps = 30;
	if (st?.r_frame_rate && st.r_frame_rate.includes("/")) {
		const [n, d] = st.r_frame_rate.split("/").map(Number);
		if (n > 0 && d > 0) fps = Math.round(n / d);
	}
	return { width: st?.width ?? 1920, height: st?.height ?? 1080, fps };
}

interface RenderedOverlayAsset {
	ov: StudioOverlay;
	animated: boolean;
	/** Single PNG path (static) or printf pattern `.../frame_%03d.png` (animated sequence). */
	inputPath: string;
	animFps: number;
	animFrames: number;
	xPx: number;
	yPx: number;
}

/**
 * Bakes all `StudioOverlay`s (animated images, animated count-up KPI metrics, and 30fps animated
 * minimalist charts) onto `videoPath`. Preserves an untouched `.base.mp4` backup before the first
 * bake so repeated edits never lose quality.
 */
export async function bakeStudioOverlays(
	videoPath: string,
	overlays: StudioOverlay[],
): Promise<{ width: number; height: number; overlayCount: number; durationMs: number }> {
	const t0 = Date.now();
	const absVideo = path.resolve(videoPath);
	if (!fs.existsSync(absVideo)) throw new DemoreelError(`video not found: ${absVideo}`);

	const baseBackup = absVideo.replace(/\.mp4$/i, ".base.mp4");
	if (!fs.existsSync(baseBackup)) {
		fs.copyFileSync(absVideo, baseBackup);
	}

	if (overlays.length === 0) {
		fs.copyFileSync(baseBackup, absVideo);
		const size = await probeVideoSize(absVideo);
		return { width: size.width, height: size.height, overlayCount: 0, durationMs: Date.now() - t0 };
	}

	const { width, height } = await probeVideoSize(baseBackup);
	const tmpDir = path.join(path.dirname(absVideo), `.overlays-${Date.now()}`);
	fs.mkdirSync(tmpDir, { recursive: true });

	const rendered: RenderedOverlayAsset[] = [];
	const browser = await launchChromium({ headless: true });
	try {
		const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
		for (let i = 0; i < overlays.length; i++) {
			const ov = overlays[i];
			const pxW = Math.max(100, Math.round((ov.width / 100) * width));
			const pxH = Math.max(70, Math.round((ov.height / 100) * height));
			const xPx = Math.round((ov.x / 100) * width) - 24;
			const yPx = Math.round((ov.y / 100) * height) - 24;
			await page.setViewportSize({ width: pxW + 48, height: pxH + 48 });

			const isAnimatedData = ov.kind === "chart" || (ov.kind === "metric" && ov.countUp !== false);
			if (isAnimatedData) {
				// Render true 30fps entrance/count-up/chart-draw animation sequence (~1.1s = 33 frames)
				// FFmpeg's `tpad=stop_mode=clone` holds the completed frame for the remainder of the overlay!
				const animFps = 30;
				const animSec = Math.min(1.15, Math.max(0.45, (ov.endMs - ov.startMs) / 1000 * 0.45));
				const animFrames = Math.max(12, Math.round(animSec * animFps));
				const seqDir = path.join(tmpDir, `seq-${i}`);
				fs.mkdirSync(seqDir, { recursive: true });

				// Load shell once and swap innerHTML per frame for ultra-fast deterministic capture
				await page.setContent(wrapOverlayHtmlDoc(`<div id="root"></div>`), { waitUntil: "load" });
				for (let f = 0; f < animFrames; f++) {
					const progress = animFrames <= 1 ? 1 : f / (animFrames - 1);
					const body =
						ov.kind === "chart"
							? renderChartCardBody(ov, pxW, pxH, progress)
							: renderMetricCardBody(ov, pxW, pxH, progress);
					await page.evaluate((html) => {
						const el = document.getElementById("root");
						if (el) el.innerHTML = html;
					}, body);
					const framePath = path.join(seqDir, `frame_${String(f).padStart(3, "0")}.png`);
					await page.screenshot({ path: framePath, omitBackground: true });
				}
				rendered.push({
					ov,
					animated: true,
					inputPath: path.join(seqDir, "frame_%03d.png"),
					animFps,
					animFrames,
					xPx,
					yPx,
				});
			} else {
				const html =
					ov.kind === "metric"
						? wrapOverlayHtmlDoc(renderMetricCardBody(ov, pxW, pxH, 1))
						: buildImageCardHtml(ov, pxW, pxH);
				await page.setContent(html, { waitUntil: "load" });
				const pngPath = path.join(tmpDir, `ov-${i}.png`);
				await page.screenshot({ path: pngPath, omitBackground: true });
				rendered.push({
					ov,
					animated: false,
					inputPath: pngPath,
					animFps: 30,
					animFrames: 1,
					xPx,
					yPx,
				});
			}
		}
	} finally {
		await browser.close().catch(() => {});
	}

	try {
		const vaapiDevice = "/dev/dri/renderD128";
		const useVaapi = fs.existsSync(vaapiDevice);
		const args: string[] = ["-y", "-hide_banner", "-loglevel", "error"];
		if (useVaapi) args.push("-vaapi_device", vaapiDevice);
		args.push("-i", baseBackup);
		for (const item of rendered) {
			if (item.animated) {
				args.push("-framerate", String(item.animFps), "-start_number", "0", "-i", item.inputPath);
			} else {
				args.push("-loop", "1", "-i", item.inputPath);
			}
		}

		const filterParts: string[] = [];
		let cur = "0:v";
		for (let i = 0; i < rendered.length; i++) {
			const item = rendered[i];
			const startSec = Math.max(0, item.ov.startMs / 1000);
			const endSec = Math.max(startSec + 0.5, item.ov.endMs / 1000);
			const durSec = endSec - startSec;
			const inDur = Math.min(0.28, durSec / 3);
			const outDur = Math.min(0.28, durSec / 3);
			const outStart = Math.max(startSec + inDur, endSec - outDur);
			const { xExpr, yExpr } = overlayMotionExprs(item.ov.effect, item.xPx, item.yPx, startSec, endSec);
			const ovLbl = `ov${i}`;
			const nextLbl = i === rendered.length - 1 ? "comp" : `st${i}`;

			if (item.animated) {
				const animDur = item.animFrames / item.animFps;
				const holdSec = Math.max(0.2, durSec - animDur + 0.5);
				// Pad final completed chart/KPI frame, shift timestamps to `startSec`, fade alpha in/out
				filterParts.push(
					`[${i + 1}:v]format=rgba,tpad=stop_mode=clone:stop_duration=${holdSec.toFixed(3)},setpts=PTS-STARTPTS+${startSec.toFixed(3)}/TB,fade=t=in:st=${startSec.toFixed(3)}:d=${inDur.toFixed(3)}:alpha=1,fade=t=out:st=${outStart.toFixed(3)}:d=${outDur.toFixed(3)}:alpha=1[${ovLbl}]`,
					`[${cur}][${ovLbl}]overlay=x='${xExpr}':y='${yExpr}':enable='between(t,${startSec.toFixed(3)},${endSec.toFixed(3)})':eof_action=pass[${nextLbl}]`,
				);
			} else {
				filterParts.push(
					`[${i + 1}:v]format=rgba,fade=t=in:st=${startSec.toFixed(3)}:d=${inDur.toFixed(3)}:alpha=1,fade=t=out:st=${outStart.toFixed(3)}:d=${outDur.toFixed(3)}:alpha=1[${ovLbl}]`,
					`[${cur}][${ovLbl}]overlay=x='${xExpr}':y='${yExpr}':enable='between(t,${startSec.toFixed(3)},${endSec.toFixed(3)})':shortest=1[${nextLbl}]`,
				);
			}
			cur = nextLbl;
		}
		if (useVaapi) {
			filterParts.push(`[${cur}]format=nv12,hwupload[vout]`);
		} else {
			filterParts.push(`[${cur}]format=yuv420p[vout]`);
		}

		const filterFile = path.join(tmpDir, "overlays.filter.txt");
		fs.writeFileSync(filterFile, filterParts.join(";\n"));
		const tmpOut = absVideo.replace(/\.mp4$/i, ".ov.tmp.mp4");
		args.push("-filter_complex_script", filterFile, "-map", "[vout]", "-map", "0:a?");
		if (useVaapi) {
			args.push("-c:v", "h264_vaapi", "-qp", "16");
		} else {
			args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "15", "-threads", "3");
		}
		args.push("-c:a", "copy", "-movflags", "+faststart", tmpOut);
		await run(ffmpegBin(), args);
		fs.renameSync(tmpOut, absVideo);
		return { width, height, overlayCount: rendered.length, durationMs: Date.now() - t0 };
	} finally {
		fs.rmSync(tmpDir, { recursive: true, force: true });
	}
}
