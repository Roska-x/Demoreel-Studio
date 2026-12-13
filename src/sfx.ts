/**
 * Procedural royalty-free UI Sound Effects (SFX) synthesizer & auto-SFX scheduler.
 * Generates crisp 48kHz stereo PCM WAV clips in pure TypeScript (zero external audio files or licenses)
 * cached on disk, ready to preview in Demoreel Studio and mix into MP4s via `muxAudioTracks()`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ActionRecord, AutoSfxConfig, SfxEvent, SfxPreset, StudioOverlay, ZoomRegion } from "./types.ts";

export interface SfxPresetMeta {
	id: SfxPreset;
	name: string;
	description: string;
	durationMs: number;
}

export const SFX_PRESETS: readonly SfxPresetMeta[] = [
	{ id: "pop", name: "Pop Elástico", description: "Burbuja limpia al aparecer imágenes o tarjetas", durationMs: 180 },
	{ id: "whoosh", name: "Whoosh Suave", description: "Barrido de aire cinematográfico para zooms y transiciones", durationMs: 360 },
	{ id: "chime", name: "Chime Métrica", description: "Acorde cálido brillante al mostrar KPIs o logros", durationMs: 520 },
	{ id: "sparkle", name: "Sparkle Brillo", description: "Arpegio cristalino para IA y momentos destacados", durationMs: 560 },
	{ id: "click", name: "Clic Táctil", description: "Clic suave minimalista sincronizado al cursor", durationMs: 65 },
	{ id: "thud", name: "Drop Card", description: "Aterrizaje grave sutil para banners y modales", durationMs: 220 },
	{ id: "ping", name: "Ping Alerta", description: "Tono nítido para resaltar botones o avisos", durationMs: 320 },
];

export function isSfxPreset(v: string): v is SfxPreset {
	return SFX_PRESETS.some((p) => p.id === v);
}

export function defaultSfxCacheDir(): string {
	const xdg = process.env.XDG_CACHE_HOME;
	const base = xdg && xdg.length > 0 ? xdg : path.join(os.homedir(), ".cache");
	return path.join(base, "demoreel", "sfx-v1");
}

function encodeStereoWav(left: Float32Array, right: Float32Array, sampleRate = 48000): Buffer {
	const frames = left.length;
	const dataBytes = frames * 4; // 2ch * 16-bit PCM
	const buf = Buffer.alloc(44 + dataBytes);
	buf.write("RIFF", 0, "ascii");
	buf.writeUInt32LE(36 + dataBytes, 4);
	buf.write("WAVE", 8, "ascii");
	buf.write("fmt ", 12, "ascii");
	buf.writeUInt32LE(16, 16);
	buf.writeUInt16LE(1, 20); // PCM
	buf.writeUInt16LE(2, 22); // stereo
	buf.writeUInt32LE(sampleRate, 24);
	buf.writeUInt32LE(sampleRate * 4, 28);
	buf.writeUInt16LE(4, 32);
	buf.writeUInt16LE(16, 34);
	buf.write("data", 36, "ascii");
	buf.writeUInt32LE(dataBytes, 40);

	for (let i = 0; i < frames; i++) {
		const l = Math.max(-1, Math.min(1, left[i]));
		const r = Math.max(-1, Math.min(1, right[i]));
		buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
		buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
	}
	return buf;
}

/** Deterministic PRNG for noise-based whoosh synthesis. */
function makeNoise(seed = 1337) {
	let s = seed >>> 0;
	return () => {
		s = (Math.imul(1664525, s) + 1013904223) >>> 0;
		return (s / 0xffffffff) * 2 - 1;
	};
}

/** Synthesizes a studio-quality 48kHz stereo WAV buffer for the given UI SFX preset. */
export function synthesizeSfxWav(preset: SfxPreset, sampleRate = 48000): Buffer {
	const meta = SFX_PRESETS.find((p) => p.id === preset) ?? SFX_PRESETS[0];
	const frames = Math.max(1, Math.round((meta.durationMs / 1000) * sampleRate));
	const L = new Float32Array(frames);
	const R = new Float32Array(frames);

	if (preset === "pop") {
		let phase = 0;
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			const dur = meta.durationMs / 1000;
			const f = 260 + 620 * Math.exp(-t * 28) + 180 * Math.sin(Math.min(1, t / dur) * Math.PI);
			phase += (2 * Math.PI * f) / sampleRate;
			const env = Math.min(1, t / 0.006) * Math.exp(-t * 26);
			const v = (Math.sin(phase) * 0.78 + Math.sin(phase * 2.02) * 0.16) * env * 0.72;
			L[i] = v;
			R[i] = v;
		}
	} else if (preset === "whoosh") {
		const rand = makeNoise(90210);
		let lpL = 0;
		let lpR = 0;
		let prevL = 0;
		let prevR = 0;
		const dur = meta.durationMs / 1000;
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			const norm = t / dur;
			const bell = Math.sin(norm * Math.PI) ** 1.4;
			// Sweeping resonant low-pass + high-pass band for airy cinematic swoosh
			const cutoff = 280 + 2600 * Math.sin(norm * Math.PI) ** 1.2;
			const alpha = Math.min(0.65, (2 * Math.PI * cutoff) / (sampleRate + 2 * Math.PI * cutoff));
			const nL = rand();
			const nR = rand();
			lpL += alpha * (nL - lpL);
			lpR += alpha * (nR - lpR);
			const bpL = lpL - prevL * 0.86;
			const bpR = lpR - prevR * 0.86;
			prevL = lpL;
			prevR = lpR;
			const pan = 0.5 + 0.35 * (norm - 0.5);
			L[i] = bpL * bell * (1 - pan * 0.4) * 0.85;
			R[i] = bpR * bell * (0.6 + pan * 0.4) * 0.85;
		}
	} else if (preset === "chime") {
		// Warm modern SaaS major-9th bell chord (C5, G5, D6, E6)
		const notes = [523.25, 783.99, 1174.66, 1318.51];
		const gains = [0.42, 0.3, 0.2, 0.14];
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			let vL = 0;
			let vR = 0;
			for (let k = 0; k < notes.length; k++) {
				const delay = k * 0.022;
				if (t < delay) continue;
				const lt = t - delay;
				const env = Math.min(1, lt / 0.008) * Math.exp(-lt * (6.2 + k * 1.4));
				const s = Math.sin(2 * Math.PI * notes[k] * lt) * env * gains[k];
				const spread = (k - 1.5) * 0.16;
				vL += s * (1 - spread);
				vR += s * (1 + spread);
			}
			L[i] = vL * 0.65;
			R[i] = vR * 0.65;
		}
	} else if (preset === "sparkle") {
		// Rising crystalline arpeggio (E5 -> B5 -> E6 -> G#6 -> B6)
		const notes = [659.25, 987.77, 1318.51, 1661.22, 1975.53];
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			let vL = 0;
			let vR = 0;
			for (let k = 0; k < notes.length; k++) {
				const start = k * 0.055;
				if (t < start) continue;
				const lt = t - start;
				const env = Math.min(1, lt / 0.005) * Math.exp(-lt * 11);
				const s = (Math.sin(2 * Math.PI * notes[k] * lt) + 0.25 * Math.sin(2 * Math.PI * notes[k] * 2 * lt)) * env * 0.24;
				const pan = k / (notes.length - 1);
				vL += s * (1.15 - pan * 0.45);
				vR += s * (0.7 + pan * 0.45);
			}
			L[i] = vL * 0.68;
			R[i] = vR * 0.68;
		}
	} else if (preset === "click") {
		const rand = makeNoise(4242);
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			const tone = Math.sin(2 * Math.PI * (1450 * Math.exp(-t * 45) + 420) * t);
			const transient = rand() * Math.exp(-t * 240) * 0.35;
			const env = Math.min(1, t / 0.0015) * Math.exp(-t * 95);
			const v = (tone * 0.7 + transient) * env * 0.55;
			L[i] = v;
			R[i] = v;
		}
	} else if (preset === "thud") {
		let phase = 0;
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			const f = 58 + 115 * Math.exp(-t * 28);
			phase += (2 * Math.PI * f) / sampleRate;
			const env = Math.min(1, t / 0.005) * Math.exp(-t * 18);
			const v = Math.tanh(Math.sin(phase) * 1.4) * env * 0.72;
			L[i] = v;
			R[i] = v;
		}
	} else {
		// ping
		for (let i = 0; i < frames; i++) {
			const t = i / sampleRate;
			const env = Math.min(1, t / 0.004) * Math.exp(-t * 14);
			const v = (Math.sin(2 * Math.PI * 1046.5 * t) * 0.72 + Math.sin(2 * Math.PI * 2093 * t) * 0.22) * env * 0.58;
			L[i] = v;
			R[i] = v;
		}
	}

	return encodeStereoWav(L, R, sampleRate);
}

/** Ensures the cached WAV file for `preset` exists on disk and returns its absolute path. */
export function ensureSfxWavFile(preset: SfxPreset, cacheDir = defaultSfxCacheDir()): string {
	fs.mkdirSync(cacheDir, { recursive: true });
	const out = path.join(cacheDir, `${preset}.wav`);
	if (!fs.existsSync(out)) {
		fs.writeFileSync(out, synthesizeSfxWav(preset));
	}
	return out;
}

/** Derives automatic SFX events from zoom regions, clicks, and Studio image/metric overlays. */
export function deriveAutoSfxEvents(input: {
	autoSfx?: AutoSfxConfig;
	zoomRegions?: ZoomRegion[];
	actions?: ActionRecord[];
	overlays?: StudioOverlay[];
}): SfxEvent[] {
	const cfg = input.autoSfx;
	const out: SfxEvent[] = [];
	const baseVol = cfg?.volume ?? 0.55;

	// Per-overlay SFX (respects explicit per-overlay sfx choice OR global autoSfx toggles)
	for (const ov of input.overlays ?? []) {
		if (ov.sfx === "none") continue;
		const isDataViz = ov.kind === "metric" || ov.kind === "chart";
		const wantsAuto = isDataViz ? cfg?.onMetric !== false : cfg?.onImage !== false;
		const preset: SfxPreset | null = ov.sfx ? ov.sfx : wantsAuto ? (isDataViz ? "chime" : "pop") : null;
		if (!preset) continue;
		out.push({
			id: `auto-${ov.kind}-${ov.id}`,
			preset,
			timeMs: Math.max(0, Math.round(ov.startMs)),
			volume: baseVol,
			label: ov.kind === "image" ? (ov.label ?? "Imagen") : ov.title,
			source: isDataViz ? "auto-metric" : "auto-image",
		});
	}

	if (cfg?.onZoom) {
		for (const z of input.zoomRegions ?? []) {
			out.push({
				id: `auto-zoom-${z.id}`,
				preset: "whoosh",
				timeMs: Math.max(0, Math.round(z.startMs - 300)),
				volume: baseVol * 0.65,
				label: `Zoom ${z.depth}x`,
				source: "auto-zoom",
			});
		}
	}

	if (cfg?.onClick) {
		let idx = 0;
		for (const a of input.actions ?? []) {
			if (a.kind !== "click") continue;
			idx++;
			out.push({
				id: `auto-click-${idx}`,
				preset: "click",
				timeMs: Math.max(0, Math.round(a.arriveMs)),
				volume: baseVol * 0.55,
				label: a.label ?? "Click",
				source: "auto-click",
			});
		}
	}

	return out.sort((a, b) => a.timeMs - b.timeMs);
}
