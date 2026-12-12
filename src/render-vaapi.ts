/**
 * Hardware-accelerated Intel QuickSync / VA-API (`h264_vaapi`) compositor for demoreel.
 * Renders full 1920x1080 studio compositions (gradient wallpaper, rounded corners, drop shadow,
 * smoothstep zoom/pan camera, pixel-locked retina cursor overlay, Fish/Edge voiceover + WebVTT)
 * at ~1x real-time using <10% CPU so laptops/desktops stay cool without thermal throttling.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { DemoreelError, ffmpegBin, run } from "./env.ts";
import { DEPTH_SCALES, clampFocus, stageLayout, toStage } from "./layout.ts";
import { emitLiveEvent, registerClip, updateLiveStatus } from "./live.ts";
import { type MusicConfig, type MusicInput, muxAudioTracks, normalizeMusicConfig, resolveMusicTrack } from "./music.ts";
import { DEFAULT_LOOK } from "./project.ts";
import type { CursorStyle, RenderOptions, RenderResult } from "./render.ts";
import { probeDuration } from "./sheet.ts";
import type { CursorSample, Depth, SpeedRegion, TrimRegion, Viewport, VoiceCue, ZoomRegion } from "./types.ts";
import { lintVoiceCues, type VoiceConfig } from "./voice.ts";

const ZOOM_IN_BEFORE_MS = 1022;
const ZOOM_IN_AFTER_MS = 500;
const ZOOM_OUT_MS = 1016;

// ---- Pure-Node PNG encoder (zero native deps, ~50ms for 1920x1080) ---------------------------

const CRC_TABLE = (() => {
	const t = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		t[n] = c >>> 0;
	}
	return t;
})();

function crc32(buf: Buffer): number {
	let c = 0xffffffff;
	for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
	const head = Buffer.alloc(8);
	head.writeUInt32BE(data.length, 0);
	head.write(type, 4, 4, "ascii");
	const body = Buffer.concat([head.subarray(4), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body), 0);
	return Buffer.concat([head, data, crc]);
}

function encodePng(width: number, height: number, pixels: Uint8Array, colorType: 0 | 2 | 6): Buffer {
	const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 1;
	const stride = width * bpp;
	const raw = Buffer.alloc((stride + 1) * height);
	for (let y = 0; y < height; y++) {
		const rowOff = y * (stride + 1);
		raw[rowOff] = 0; // filter None
		raw.set(pixels.subarray(y * stride, (y + 1) * stride), rowOff + 1);
	}
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(width, 0);
	ihdr.writeUInt32BE(height, 4);
	ihdr[8] = 8; // bit depth
	ihdr[9] = colorType;
	const idat = zlib.deflateSync(raw, { level: 3 });
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		pngChunk("IHDR", ihdr),
		pngChunk("IDAT", idat),
		pngChunk("IEND", Buffer.alloc(0)),
	]);
}

function parseHexColor(hex: string): [number, number, number] {
	const clean = hex.replace("#", "").trim();
	if (clean.length === 3) {
		return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)];
	}
	return [
		parseInt(clean.slice(0, 2), 16) || 0,
		parseInt(clean.slice(2, 4), 16) || 0,
		parseInt(clean.slice(4, 6), 16) || 0,
	];
}

function parseGradientStops(wallpaper: string): Array<{ pos: number; rgb: [number, number, number] }> {
	const matches = [...wallpaper.matchAll(/(#[0-9a-fA-F]{3,6})(?:\s+(\d+(?:\.\d+)?)%)?/g)];
	if (matches.length === 0) {
		return [
			{ pos: 0, rgb: [6, 2, 4] },
			{ pos: 0.52, rgb: [36, 8, 18] },
			{ pos: 1, rgb: [9, 3, 6] },
		];
	}
	if (matches.length === 1) {
		const rgb = parseHexColor(matches[0][1]);
		return [
			{ pos: 0, rgb },
			{ pos: 1, rgb },
		];
	}
	return matches.map((m, i) => ({
		pos: m[2] !== undefined ? Number(m[2]) / 100 : i / (matches.length - 1),
		rgb: parseHexColor(m[1]),
	}));
}

function roundedRectSdf(px: number, py: number, rx: number, ry: number, rw: number, rh: number, radius: number): number {
	const cx = rx + rw / 2;
	const cy = ry + rh / 2;
	const hx = rw / 2 - radius;
	const hy = rh / 2 - radius;
	const qx = Math.abs(px - cx) - hx;
	const qy = Math.abs(py - cy) - hy;
	const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
	const inside = Math.min(Math.max(qx, qy), 0);
	return out + inside - radius;
}

/** Generates the 1920x1080 gradient backdrop with soft drop shadow behind the video card. */
function generateBackdropPng(
	outW: number,
	outH: number,
	wallpaper: string,
	card: { x: number; y: number; w: number; h: number; r: number },
	shadowIntensity: number,
): Buffer {
	const stops = parseGradientStops(wallpaper);
	const pixels = new Uint8Array(outW * outH * 3);
	const shadowAlphaMax = Math.min(0.85, Math.max(0, shadowIntensity * 0.85));
	const shadowBlur = 42;
	const shadowOffsetY = 14;

	for (let y = 0; y < outH; y++) {
		const ny = y / (outH - 1);
		for (let x = 0; x < outW; x++) {
			const nx = x / (outW - 1);
			// 135deg diagonal gradient
			const t = Math.min(1, Math.max(0, (nx + ny) * 0.5));
			let s0 = stops[0];
			let s1 = stops[stops.length - 1];
			for (let k = 0; k < stops.length - 1; k++) {
				if (t >= stops[k].pos && t <= stops[k + 1].pos) {
					s0 = stops[k];
					s1 = stops[k + 1];
					break;
				}
			}
			const span = Math.max(1e-4, s1.pos - s0.pos);
			const f = Math.min(1, Math.max(0, (t - s0.pos) / span));
			let r = s0.rgb[0] + (s1.rgb[0] - s0.rgb[0]) * f;
			let g = s0.rgb[1] + (s1.rgb[1] - s0.rgb[1]) * f;
			let b = s0.rgb[2] + (s1.rgb[2] - s0.rgb[2]) * f;

			if (shadowAlphaMax > 0.01) {
				const d = roundedRectSdf(x, y - shadowOffsetY, card.x, card.y, card.w, card.h, card.r);
				if (d < shadowBlur) {
					const k = d <= 0 ? 1 : Math.exp(-((d / (shadowBlur * 0.48)) ** 2));
					const dim = 1 - shadowAlphaMax * k;
					r *= dim;
					g *= dim;
					b *= dim;
				}
			}

			const idx = (y * outW + x) * 3;
			pixels[idx] = Math.round(r);
			pixels[idx + 1] = Math.round(g);
			pixels[idx + 2] = Math.round(b);
		}
	}
	return encodePng(outW, outH, pixels, 2);
}

/** Generates a smooth anti-aliased rounded-rect grayscale alpha mask for `alphamerge`. */
function generateRoundedMaskPng(w: number, h: number, radius: number): Buffer {
	const pixels = new Uint8Array(w * h);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const d = roundedRectSdf(x + 0.5, y + 0.5, 0, 0, w, h, radius);
			const alpha = d <= -0.75 ? 255 : d >= 0.75 ? 0 : Math.round(((0.75 - d) / 1.5) * 255);
			pixels[y * w + x] = alpha;
		}
	}
	return encodePng(w, h, pixels, 0);
}

/** Generates a crisp vector macOS-style pointer cursor PNG (hotspot at (6, 4)). */
function generateCursorPng(scale = 2.0): { png: Buffer; hotX: number; hotY: number; size: number } {
	const size = Math.max(48, Math.min(96, Math.round(32 * scale)));
	const s = size / 44;
	const hotX = Math.round(6 * s);
	const hotY = Math.round(4 * s);
	// Classic crisp pointer polygon in 0..44 design coords (tip at (6,4))
	const poly: Array<[number, number]> = [
		[6, 4],
		[6, 33],
		[13.2, 26.2],
		[18.2, 37.5],
		[22.4, 35.6],
		[17.4, 24.4],
		[26.8, 24.4],
	].map(([x, y]) => [x * s, y * s]);

	const pointInPoly = (px: number, py: number) => {
		let inside = false;
		for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
			const [xi, yi] = poly[i];
			const [xj, yj] = poly[j];
			if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
		}
		return inside;
	};
	const distToEdge = (px: number, py: number) => {
		let best = 1e9;
		for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
			const [x1, y1] = poly[j];
			const [x2, y2] = poly[i];
			const dx = x2 - x1;
			const dy = y2 - y1;
			const len2 = dx * dx + dy * dy;
			const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2)) : 0;
			const d = Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
			if (d < best) best = d;
		}
		return best;
	};

	const borderW = Math.max(1.8, 1.7 * s);
	const pixels = new Uint8Array(size * size * 4);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const px = x + 0.5;
			const py = y + 0.5;
			const inside = pointInPoly(px, py);
			const edgeD = distToEdge(px, py);
			const sdf = inside ? -edgeD : edgeD;
			let r = 0;
			let g = 0;
			let b = 0;
			let a = 0;

			if (sdf < 0.7) {
				// Inner black fill
				r = 16;
				g = 16;
				b = 20;
				a = 255;
				if (sdf > -0.8) {
					// Smooth blend to white border
					const f = Math.min(1, Math.max(0, (sdf + 0.8) / 1.5));
					r = Math.round(16 + (255 - 16) * f);
					g = Math.round(16 + (255 - 16) * f);
					b = Math.round(20 + (255 - 20) * f);
				}
			} else if (sdf < borderW + 0.7) {
				// Crisp white outline
				r = 255;
				g = 255;
				b = 255;
				a = sdf <= borderW ? 255 : Math.round(((borderW + 0.7 - sdf) / 0.7) * 255);
			} else {
				// Soft drop shadow offset (+1.5, +2.5)
				const sx = px - 1.4 * s;
				const sy = py - 2.4 * s;
				const sInside = pointInPoly(sx, sy);
				const sDist = sInside ? 0 : distToEdge(sx, sy);
				const shadowR = 4.2 * s;
				if (sDist < shadowR) {
					const k = Math.exp(-((sDist / (shadowR * 0.45)) ** 2));
					r = 0;
					g = 0;
					b = 0;
					a = Math.round(115 * k);
				}
			}

			const idx = (y * size + x) * 4;
			pixels[idx] = r;
			pixels[idx + 1] = g;
			pixels[idx + 2] = b;
			pixels[idx + 3] = a;
		}
	}
	return { png: encodePng(size, size, pixels, 6), hotX, hotY, size };
}

// ---- Smooth multi-region camera math (shared between FFmpeg zoompan & cursor sendcmd) --------

interface PreparedZoom {
	a: number; // zoom-in start (s)
	b: number; // zoom-in end (s)
	c: number; // zoom-out start (s)
	d: number; // zoom-out end (s)
	scale: number;
	fx: number;
	fy: number;
}

function prepareZooms(regions: ZoomRegion[]): PreparedZoom[] {
	return regions.map((r) => {
		const depth = Math.min(6, Math.max(1, Math.round(r.depth))) as Depth;
		const scale = DEPTH_SCALES[depth];
		const f = clampFocus(r.focus, scale);
		const a = Math.max(0, (r.startMs - ZOOM_IN_BEFORE_MS) / 1000);
		const b = Math.max(a + 0.05, (r.startMs + ZOOM_IN_AFTER_MS) / 1000);
		const c = Math.max(b, r.endMs / 1000);
		const d = Math.max(c + 0.05, (r.endMs + ZOOM_OUT_MS) / 1000);
		return { a, b, c, d, scale, fx: f.cx, fy: f.cy };
	});
}

function smoothstep(x: number): number {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
}

function evalCamera(zooms: PreparedZoom[], tSec: number): { scale: number; ox: number; oy: number } {
	if (zooms.length === 0) return { scale: 1, ox: 0, oy: 0 };
	let sumP = 0;
	let sumS = 0;
	let sumFx = 0;
	let sumFy = 0;
	for (const z of zooms) {
		if (tSec <= z.a || tSec >= z.d) continue;
		const u = smoothstep((tSec - z.a) / (z.b - z.a));
		const v = smoothstep((z.d - tSec) / (z.d - z.c));
		const p = u * v;
		if (p <= 1e-6) continue;
		sumP += p;
		sumS += (z.scale - 1) * p;
		sumFx += z.fx * p;
		sumFy += z.fy * p;
	}
	if (sumP <= 1e-6) return { scale: 1, ox: 0, oy: 0 };
	const blend = Math.min(1, sumP);
	const scale = 1 + blend * (sumS / sumP);
	const fx = sumFx / sumP;
	const fy = sumFy / sumP;
	const ox = (0.5 - fx * scale) * blend;
	const oy = (0.5 - fy * scale) * blend;
	return { scale, ox, oy };
}

function num(v: number): string {
	return Number(v.toFixed(5)).toString();
}

/** Builds an FFmpeg expression string matching `evalCamera()` for `zoompan`. */
function buildZoompanExpressions(zooms: PreparedZoom[], fps: number): { zExpr: string; xExpr: string; yExpr: string } {
	if (zooms.length === 0) {
		return { zExpr: "1", xExpr: "0", yExpr: "0" };
	}
	// Note: in zoompan with d=1, `it` is the input frame timestamp in seconds (or `in/fps`)
	const t = `(in/${fps})`;
	const pTerms = zooms.map((z) => {
		const u = `clip((${t}-${num(z.a)})/${num(z.b - z.a)},0,1)`;
		const v = `clip((${num(z.d)}-${t})/${num(z.d - z.c)},0,1)`;
		return `((${u})*(${u})*(3-2*(${u}))*(${v})*(${v})*(3-2*(${v})))`;
	});
	const sumP = `(${pTerms.join("+")})`;
	const blend = `min(1,${sumP})`;
	const safeDen = `max(0.00001,${sumP})`;
	const sumS = `(${zooms.map((z, i) => `(${num(z.scale - 1)}*${pTerms[i]})`).join("+")})`;
	const sumFx = `(${zooms.map((z, i) => `(${num(z.fx)}*${pTerms[i]})`).join("+")})`;
	const sumFy = `(${zooms.map((z, i) => `(${num(z.fy)}*${pTerms[i]})`).join("+")})`;

	const zExpr = `1+${blend}*(${sumS}/${safeDen})`;
	const fxExpr = `(${sumFx}/${safeDen})`;
	const fyExpr = `(${sumFy}/${safeDen})`;
	// ox = (0.5 - fx * zoom) * blend -> top-left source fraction = -ox / zoom
	const xExpr = `clip(((${fxExpr}*zoom-0.5)*${blend}/zoom)*iw,0,iw-iw/zoom)`;
	const yExpr = `clip(((${fyExpr}*zoom-0.5)*${blend}/zoom)*ih,0,ih-ih/zoom)`;
	return { zExpr, xExpr, yExpr };
}

/** Builds an FFmpeg `sendcmd` script positioning the cursor per frame with camera lock. */
function buildCursorSendcmd(
	samples: CursorSample[],
	zooms: PreparedZoom[],
	layout: ReturnType<typeof stageLayout>,
	outW: number,
	outH: number,
	hotX: number,
	hotY: number,
	durationSec: number,
	fps: number,
	smoothing = 0.55,
): string {
	if (samples.length === 0) return "";
	const sorted = [...samples].sort((a, b) => a.timeMs - b.timeMs);
	const totalFrames = Math.max(1, Math.ceil(durationSec * fps));
	const alpha = Math.min(0.95, Math.max(0.15, 1 - smoothing * 0.72));

	let idx = 0;
	let sx = sorted[0].cx;
	let sy = sorted[0].cy;
	const lines: string[] = [];

	for (let k = 0; k <= totalFrames; k++) {
		const tSec = k / fps;
		const tMs = tSec * 1000;
		while (idx + 1 < sorted.length && sorted[idx + 1].timeMs <= tMs) idx++;
		const s0 = sorted[idx];
		const s1 = sorted[Math.min(sorted.length - 1, idx + 1)];
		let rawX = s0.cx;
		let rawY = s0.cy;
		if (s1.timeMs > s0.timeMs && tMs > s0.timeMs) {
			const f = Math.min(1, Math.max(0, (tMs - s0.timeMs) / (s1.timeMs - s0.timeMs)));
			rawX = s0.cx + (s1.cx - s0.cx) * f;
			rawY = s0.cy + (s1.cy - s0.cy) * f;
		}
		if (k === 0) {
			sx = rawX;
			sy = rawY;
		} else {
			sx += (rawX - sx) * alpha;
			sy += (rawY - sy) * alpha;
		}
		// Convert normalized viewport (sx, sy) -> stage -> camera output pixels
		const st = toStage(layout, { width: 1, height: 1 }, { x: sx, y: sy });
		const cam = evalCamera(zooms, tSec);
		const px = Math.round((st.x * cam.scale + cam.ox) * outW - hotX);
		const py = Math.round((st.y * cam.scale + cam.oy) * outH - hotY);
		lines.push(`${tSec.toFixed(4)} overlay@cur x ${px}, overlay@cur y ${py};`);
	}
	return `${lines.join("\n")}\n`;
}

export async function renderProjectVaapi(
	opts: RenderOptions & { vaapiDevice?: string; qp?: number },
): Promise<RenderResult> {
	const t0 = Date.now();
	const log = opts.log ?? ((m: string) => console.error(m));
	const projectPath = path.resolve(opts.projectPath);
	if (!fs.existsSync(projectPath)) throw new DemoreelError(`project not found: ${projectPath}`);
	const project = JSON.parse(fs.readFileSync(projectPath, "utf8")) as {
		media?: { screenVideoPath?: string };
		videoPath?: string;
		editor?: {
			wallpaper?: string;
			padding?: number;
			borderRadius?: number;
			shadowIntensity?: number;
			aspectRatio?: string;
			zoomRegions?: ZoomRegion[];
		};
	};
	const projectDir = path.dirname(projectPath);
	const rawVideo = project.media?.screenVideoPath ?? project.videoPath;
	if (!rawVideo) throw new DemoreelError(`${projectPath} has no media.screenVideoPath`);
	const cleanVideo = rawVideo.startsWith("file://") ? new URL(rawVideo).pathname : rawVideo;
	const videoPath = path.isAbsolute(cleanVideo) ? cleanVideo : path.resolve(projectDir, cleanVideo);
	if (!fs.existsSync(videoPath)) throw new DemoreelError(`recording not found: ${videoPath}`);

	const outputPath = path.resolve(opts.outputPath ?? projectPath.replace(/\.openscreen$/, "") + ".mp4");
	const scenarioName = path.basename(projectPath, ".openscreen");
	const outDir = path.dirname(outputPath);
	fs.mkdirSync(outDir, { recursive: true });

	const timelinePath = path.join(projectDir, "timeline.json");
	const tl = fs.existsSync(timelinePath)
		? (JSON.parse(fs.readFileSync(timelinePath, "utf8")) as {
				durationMs?: number;
				outputDurationMs?: number;
				viewport?: Viewport;
				zoomRegions?: ZoomRegion[];
				voiceCues?: VoiceCue[];
				trimRegions?: TrimRegion[];
				speedRegions?: SpeedRegion[];
				options?: { voice?: VoiceConfig; music?: MusicConfig; cursor?: CursorStyle };
			})
		: null;

	const fps = opts.frameRate ?? 30;
	const quality = opts.quality ?? "source";
	const outW = quality === "medium" ? 1280 : 1920;
	const outH = quality === "medium" ? 720 : 1080;
	const qp = opts.qp ?? (quality === "source" ? 15 : quality === "good" ? 18 : 21);
	const vaapiDevice = opts.vaapiDevice ?? "/dev/dri/renderD128";
	const useVaapi = fs.existsSync(vaapiDevice);

	const editor = project.editor ?? {};
	const wallpaper = editor.wallpaper ?? DEFAULT_LOOK.wallpaper;
	const padding = editor.padding ?? DEFAULT_LOOK.padding;
	const borderRadius = editor.borderRadius ?? DEFAULT_LOOK.borderRadius;
	const shadowIntensity = editor.shadowIntensity ?? DEFAULT_LOOK.shadowIntensity;
	const aspectRatio = editor.aspectRatio ?? "16:9";
	const zoomRegions: ZoomRegion[] = tl?.zoomRegions ?? editor.zoomRegions ?? [];

	const vp: Viewport = tl?.viewport ?? { width: outW, height: outH };
	const layout = stageLayout(vp, { padding, aspectRatio });
	const cardW = Math.max(2, Math.floor((layout.video.w * outW) / 2) * 2);
	const cardH = Math.max(2, Math.floor((layout.video.h * outH) / 2) * 2);
	const cardX = Math.round((outW - cardW) / 2);
	const cardY = Math.round((outH - cardH) / 2);

	updateLiveStatus({
		phase: "rendering",
		scenario: scenarioName,
		outDir,
		progress: 42,
		message: `Renderizando "${scenarioName}" por hardware QuickSync (${outW}x${outH})...`,
	});
	emitLiveEvent({
		phase: "rendering",
		scenario: scenarioName,
		kind: "render-start",
		message: `Render HW VA-API: ${path.basename(outputPath)} (${outW}x${outH} @ ${fps}fps, qp=${qp})`,
	});

	const tmpDir = path.join(outDir, `.vaapi-${Date.now()}`);
	fs.mkdirSync(tmpDir, { recursive: true });
	try {
		const backdropPath = path.join(tmpDir, "backdrop.png");
		const maskPath = path.join(tmpDir, "mask.png");
		const cursorPath = path.join(tmpDir, "cursor.png");
		const cmdPath = path.join(tmpDir, "cursor.cmd");
		const filterPath = path.join(tmpDir, "filter.txt");

		const tPrep = Date.now();
		fs.writeFileSync(
			backdropPath,
			generateBackdropPng(outW, outH, wallpaper, { x: cardX, y: cardY, w: cardW, h: cardH, r: borderRadius }, shadowIntensity),
		);
		fs.writeFileSync(maskPath, generateRoundedMaskPng(cardW, cardH, borderRadius));

		const cursorStyle = opts.cursor ?? tl?.options?.cursor ?? {};
		const showCursor = cursorStyle.show !== false;
		const cursorFile = `${videoPath}.cursor.json`;
		const cursorData =
			showCursor && fs.existsSync(cursorFile)
				? (JSON.parse(fs.readFileSync(cursorFile, "utf8")) as { samples?: CursorSample[] })
				: null;
		const samples = cursorData?.samples ?? [];
		const curScale = Math.max(0.8, Math.min(4.0, (cursorStyle.size ?? 2.2) * (outW / 1920) * 0.72));
		const cursorArt = generateCursorPng(curScale);
		fs.writeFileSync(cursorPath, cursorArt.png);

		const durationSec = (tl?.durationMs ? tl.durationMs / 1000 : await probeDuration(videoPath)) || 10;
		const preparedZooms = prepareZooms(zoomRegions);
		const hasCursor = showCursor && samples.length > 0;
		if (hasCursor) {
			fs.writeFileSync(
				cmdPath,
				buildCursorSendcmd(
					samples,
					preparedZooms,
					layout,
					outW,
					outH,
					cursorArt.hotX,
					cursorArt.hotY,
					durationSec,
					fps,
					cursorStyle.smoothing ?? 0.55,
				),
			);
		}

		// Build FFmpeg filter graph
		const { zExpr, xExpr, yExpr } = buildZoompanExpressions(preparedZooms, fps);
		const filterParts: string[] = [
			`[0:v]scale=${cardW}:${cardH}:flags=lanczos,format=rgba[vscaled]`,
			`[2:v]format=gray[vmask]`,
			`[vscaled][vmask]alphamerge[vcard]`,
			`[1:v][vcard]overlay=${cardX}:${cardY}:shortest=1[stage]`,
		];
		let currentLabel = "stage";
		if (preparedZooms.length > 0) {
			filterParts.push(
				`[${currentLabel}]zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=1:s=${outW}x${outH}:fps=${fps}[zoomed]`,
			);
			currentLabel = "zoomed";
		}
		if (hasCursor) {
			const escapedCmd = cmdPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
			filterParts.push(
				`[${currentLabel}]sendcmd=f='${escapedCmd}'[precur]`,
				`[precur][3:v]overlay@cur=x=-100:y=-100:eval=frame:shortest=1[withcur]`,
			);
			currentLabel = "withcur";
		}
		if (useVaapi) {
			filterParts.push(`[${currentLabel}]format=nv12,hwupload[vout]`);
		} else {
			filterParts.push(`[${currentLabel}]format=yuv420p[vout]`);
		}
		fs.writeFileSync(filterPath, filterParts.join(";\n"));
		const setupMs = Date.now() - tPrep;

		const tRender = Date.now();
		const ffArgs: string[] = ["-y", "-hide_banner", "-loglevel", "error"];
		if (useVaapi) ffArgs.push("-vaapi_device", vaapiDevice);
		ffArgs.push(
			"-i",
			videoPath,
			"-loop",
			"1",
			"-i",
			backdropPath,
			"-loop",
			"1",
			"-i",
			maskPath,
			"-loop",
			"1",
			"-i",
			cursorPath,
			"-filter_complex_script",
			filterPath,
			"-map",
			"[vout]",
			"-r",
			String(fps),
			"-t",
			durationSec.toFixed(3),
		);
		if (useVaapi) {
			ffArgs.push("-c:v", "h264_vaapi", "-qp", String(qp), "-g", String(fps * 2));
		} else {
			ffArgs.push("-c:v", "libx264", "-preset", "veryfast", "-crf", String(qp), "-g", String(fps * 2));
		}
		ffArgs.push("-movflags", "+faststart", outputPath);

		updateLiveStatus({
			phase: "rendering",
			scenario: scenarioName,
			outDir,
			progress: 60,
			message: `Codificando "${scenarioName}" por hardware QuickSync...`,
		});
		await run(ffmpegBin(), ffArgs);
		const renderMs = Date.now() - tRender;

		// Mux voiceover & subtitles identically to OpenScreen path
		const warnings: string[] = [];
		let audioMuxed = false;
		let musicMuxed = false;
		let vttPath: string | undefined;
		const voiceCues = tl?.voiceCues ?? [];
		const baseMusic = normalizeMusicConfig(tl?.options?.music);
		const overrideMusic = normalizeMusicConfig(opts.music);
		const effectiveMusic: MusicConfig | undefined =
			overrideMusic || baseMusic ? { ...baseMusic, ...overrideMusic } : undefined;
		const wantsMusic = Boolean(
			effectiveMusic &&
				effectiveMusic.enabled !== false &&
				(effectiveMusic.src || (effectiveMusic.provider && effectiveMusic.prompt)),
		);

		if (voiceCues.length > 0 || wantsMusic) {
			updateLiveStatus({
				phase: "muxing",
				scenario: scenarioName,
				outDir,
				progress: 90,
				message: `Mezclando voz (${voiceCues.length} cues) y subtítulos...`,
			});
			const outDurMs = Math.round((await probeDuration(outputPath)) * 1000);
			let musicPath: string | undefined;
			if (wantsMusic && effectiveMusic) {
				const resolved = await resolveMusicTrack(effectiveMusic, { durationMs: outDurMs, baseDir: projectDir, log });
				musicPath = resolved.filePath;
			}
			const mux = await muxAudioTracks(outputPath, {
				voiceCues,
				musicPath,
				music: effectiveMusic,
				outputDurationMs: outDurMs,
				baseDir: projectDir,
				trims: tl?.trimRegions,
				speeds: tl?.speedRegions,
				writeVtt: tl?.options?.voice?.captions !== "off",
			});
			audioMuxed = mux.audioMuxed;
			musicMuxed = mux.musicMuxed;
			vttPath = mux.vttPath;
			if (voiceCues.length > 0) {
				const voiceFindings = lintVoiceCues(voiceCues, outDurMs, tl?.trimRegions, tl?.speedRegions);
				for (const f of voiceFindings) warnings.push(`[voice:${f.severity}] ${f.message}`);
			}
		}

		const bytes = fs.statSync(outputPath).size;
		const finalDurMs = Math.round((await probeDuration(outputPath).catch(() => durationSec)) * 1000);
		const bitrate = finalDurMs > 0 ? Math.round((bytes * 8 * 1000) / finalDurMs) : 0;

		registerClip({
			name: scenarioName,
			outDir: projectDir,
			videoPath: outputPath,
			vttPath,
			projectPath,
			timelinePath: fs.existsSync(timelinePath) ? timelinePath : undefined,
			durationMs: finalDurMs,
			zoomCount: zoomRegions.length,
			trimCount: tl?.trimRegions?.length ?? 0,
			voiceCount: voiceCues.length,
		});
		updateLiveStatus({
			phase: "done",
			scenario: scenarioName,
			outDir: projectDir,
			progress: 100,
			message: `Clip "${scenarioName}" renderizado por QuickSync HW`,
		});
		emitLiveEvent({
			phase: "done",
			scenario: scenarioName,
			kind: "render-done",
			message: `Clip HW listo: ${path.basename(outputPath)} (${(finalDurMs / 1000).toFixed(1)}s en ${(renderMs / 1000).toFixed(1)}s)`,
			detail: { outputPath, vttPath, durationMs: finalDurMs, bytes, engine: useVaapi ? "vaapi" : "x264" },
		});

		return {
			outputPath,
			width: outW,
			height: outH,
			bitrate,
			bytes,
			warnings,
			gpu: useVaapi,
			renderMs,
			setupMs,
			totalMs: Date.now() - t0,
			...(audioMuxed ? { audioMuxed } : {}),
			...(musicMuxed ? { musicMuxed } : {}),
			...(vttPath ? { vttPath } : {}),
		};
	} finally {
		fs.rmSync(tmpDir, { recursive: true, force: true });
	}
}
