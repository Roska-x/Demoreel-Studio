/**
 * Minimalist, fine-lined animated data visualization & KPI renderer for Demoreel Studio.
 * Generates deterministic HTML+SVG cards parameterized by `progress` (`0..1`) so live preview
 * and 30fps baked MP4 animations match pixel-for-pixel.
 */
import type { ChartDatum, OverlayTheme, StudioChartOverlay, StudioMetricOverlay } from "./types.ts";

export interface ThemeTokens {
	bg: string;
	border: string;
	accent: string;
	accentSoft: string;
	text: string;
	muted: string;
	grid: string;
	track: string;
	series: string[];
	shadow: string;
}

export function resolveThemeTokens(theme: OverlayTheme = "neon", accentOverride?: string): ThemeTokens {
	if (theme === "minimal-light") {
		const accent = accentOverride?.trim() || "#111114";
		return {
			bg: "rgba(250, 249, 245, 0.94)",
			border: "rgba(17, 17, 20, 0.14)",
			accent,
			accentSoft: "rgba(17, 17, 20, 0.08)",
			text: "#111114",
			muted: "#6b7280",
			grid: "rgba(17, 17, 20, 0.08)",
			track: "rgba(17, 17, 20, 0.09)",
			series: [accent, "#3b82f6", "#10b981", "#f59e0b", "#6366f1", "#ec4899"],
			shadow: "0 20px 48px rgba(0, 0, 0, 0.24), 0 1px 0 rgba(255,255,255,0.6) inset",
		};
	}
	if (theme === "obsidian-gold") {
		const accent = accentOverride?.trim() || "#E5C17B";
		return {
			bg: "linear-gradient(160deg, rgba(16, 15, 13, 0.94), rgba(8, 8, 9, 0.97))",
			border: "rgba(229, 193, 123, 0.28)",
			accent,
			accentSoft: "rgba(229, 193, 123, 0.14)",
			text: "#faf7f0",
			muted: "#a8a29e",
			grid: "rgba(229, 193, 123, 0.09)",
			track: "rgba(255, 255, 255, 0.07)",
			series: [accent, "#c49a52", "#8b7355", "#f3dec0", "#64748b", "#94a3b8"],
			shadow: "0 24px 54px rgba(0, 0, 0, 0.72), 0 0 28px rgba(229, 193, 123, 0.08)",
		};
	}
	if (theme === "crimson") {
		const accent = accentOverride?.trim() || "#E64C62";
		return {
			bg: "linear-gradient(155deg, rgba(22, 9, 14, 0.95), rgba(9, 5, 8, 0.97))",
			border: "rgba(230, 76, 98, 0.30)",
			accent,
			accentSoft: "rgba(230, 76, 98, 0.14)",
			text: "#fff5f7",
			muted: "#a1959b",
			grid: "rgba(255, 255, 255, 0.06)",
			track: "rgba(255, 255, 255, 0.08)",
			series: [accent, "#f59e0b", "#fb7185", "#c084fc", "#38bdf8", "#94a3b8"],
			shadow: "0 24px 54px rgba(0, 0, 0, 0.72), 0 0 28px rgba(230, 76, 98, 0.12)",
		};
	}
	if (theme === "arctic" || theme === "glass") {
		const accent = accentOverride?.trim() || "#38BDF8";
		return {
			bg: "linear-gradient(155deg, rgba(10, 15, 26, 0.86), rgba(6, 10, 18, 0.92))",
			border: "rgba(56, 189, 248, 0.28)",
			accent,
			accentSoft: "rgba(56, 189, 248, 0.14)",
			text: "#f0f9ff",
			muted: "#94a3b8",
			grid: "rgba(148, 163, 184, 0.10)",
			track: "rgba(255, 255, 255, 0.08)",
			series: [accent, "#818cf8", "#2dd4bf", "#a78bfa", "#60a5fa", "#cbd5e1"],
			shadow: "0 24px 54px rgba(0, 0, 0, 0.65), 0 0 28px rgba(56, 189, 248, 0.10)",
		};
	}
	if (theme === "dark") {
		const accent = accentOverride?.trim() || "#F4F4F5";
		return {
			bg: "rgba(11, 11, 14, 0.94)",
			border: "rgba(255, 255, 255, 0.14)",
			accent,
			accentSoft: "rgba(255, 255, 255, 0.09)",
			text: "#fafafa",
			muted: "#a1a1aa",
			grid: "rgba(255, 255, 255, 0.06)",
			track: "rgba(255, 255, 255, 0.08)",
			series: [accent, "#a1a1aa", "#71717a", "#38bdf8", "#B6FF00", "#52525b"],
			shadow: "0 22px 50px rgba(0, 0, 0, 0.72)",
		};
	}
	// Default: neon obsidian
	const accent = accentOverride?.trim() || "#B6FF00";
	return {
		bg: "linear-gradient(155deg, rgba(10, 12, 10, 0.94), rgba(5, 6, 7, 0.97))",
		border: "rgba(182, 255, 0, 0.26)",
		accent,
		accentSoft: "rgba(182, 255, 0, 0.12)",
		text: "#f7f9f5",
		muted: "#9ca3af",
		grid: "rgba(255, 255, 255, 0.06)",
		track: "rgba(255, 255, 255, 0.07)",
		series: [accent, "#38bdf8", "#a78bfa", "#fbbf24", "#fb7185", "#94a3b8"],
		shadow: "0 24px 54px rgba(0, 0, 0, 0.74), 0 0 28px rgba(182, 255, 0, 0.09)",
	};
}

export function escHtml(s: string): string {
	return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function clamp01(v: number): number {
	return Math.max(0, Math.min(1, v));
}

export function easeOutCubic(t: number): number {
	const x = clamp01(t);
	return 1 - (1 - x) ** 3;
}

export function easeOutExpo(t: number): number {
	const x = clamp01(t);
	return x >= 1 ? 1 : 1 - 2 ** (-10 * x);
}

/** Parses human-friendly `"Ene:12, Feb:21, Mar:34"` or `"12, 21, 34"` into ChartDatum[]. */
export function parseChartDataString(raw: string): ChartDatum[] {
	const parts = String(raw || "")
		.split(/[\n,;]+/)
		.map((s) => s.trim())
		.filter(Boolean);
	const out: ChartDatum[] = [];
	for (let i = 0; i < parts.length; i++) {
		const p = parts[i];
		const sepIdx = p.lastIndexOf(":");
		if (sepIdx > 0) {
			const label = p.slice(0, sepIdx).trim();
			const num = Number(p.slice(sepIdx + 1).replace(/[^0-9.-]/g, ""));
			if (Number.isFinite(num)) out.push({ label: label || `#${i + 1}`, value: num });
		} else {
			const num = Number(p.replace(/[^0-9.-]/g, ""));
			if (Number.isFinite(num)) out.push({ label: `#${i + 1}`, value: num });
		}
	}
	return out.length > 0 ? out : [{ label: "A", value: 35 }, { label: "B", value: 65 }];
}

/** Formats a numeric KPI value while preserving thousands separator style (`.`, `,`, decimals). */
export function formatCountUpValue(raw: string, progress: number): string {
	const str = String(raw ?? "");
	const match = str.match(/-?\d[\d.,]*/);
	if (!match) return str;
	const token = match[0];
	// Detect Rioplatense/EU thousands dots ("55.800") vs decimals ("98.5")
	const isThousandsDot = /^\d{1,3}(\.\d{3})+$/.test(token);
	const isThousandsComma = /^\d{1,3}(,\d{3})+$/.test(token);
	let numeric: number;
	let decimals = 0;
	if (isThousandsDot) {
		numeric = Number(token.replace(/\./g, ""));
	} else if (isThousandsComma) {
		numeric = Number(token.replace(/,/g, ""));
	} else {
		const norm = token.replace(/,/g, ".");
		numeric = Number(norm);
		const decPart = norm.split(".")[1];
		decimals = decPart ? decPart.length : 0;
	}
	if (!Number.isFinite(numeric)) return str;

	const eased = easeOutExpo(progress);
	const cur = numeric * eased;
	let formatted: string;
	if (isThousandsDot) {
		formatted = Math.round(cur)
			.toString()
			.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	} else if (isThousandsComma) {
		formatted = Math.round(cur)
			.toString()
			.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	} else if (decimals > 0) {
		formatted = cur.toFixed(decimals);
		if (token.includes(",")) formatted = formatted.replace(".", ",");
	} else {
		formatted = String(Math.round(cur));
	}
	return str.slice(0, match.index) + formatted + str.slice((match.index ?? 0) + token.length);
}

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
	if (pts.length === 0) return "";
	if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
	let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		const cp1x = p1.x + (p2.x - p0.x) / 6;
		const cp1y = p1.y + (p2.y - p0.y) / 6;
		const cp2x = p2.x - (p3.x - p1.x) / 6;
		const cp2y = p2.y - (p3.y - p1.y) / 6;
		d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
	}
	return d;
}

/** Samples point at fractional index `t` (`0..1`) along polyline for the glowing tracer dot. */
function samplePolyline(pts: Array<{ x: number; y: number }>, t: number): { x: number; y: number } {
	if (pts.length === 0) return { x: 0, y: 0 };
	if (pts.length === 1) return pts[0];
	const clamped = clamp01(t);
	const scaled = clamped * (pts.length - 1);
	const idx = Math.min(pts.length - 2, Math.floor(scaled));
	const frac = scaled - idx;
	return {
		x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac,
		y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac,
	};
}

/** Builds a fine-lined minimalist sparkline SVG for KPI metric cards. */
function buildSparklineSvg(values: number[], accent: string, progress: number, uid: string): string {
	if (values.length < 2) return "";
	const W = 240;
	const H = 38;
	const padX = 4;
	const padY = 6;
	const min = Math.min(...values);
	const max = Math.max(...values);
	const span = Math.max(1e-6, max - min);
	const pts = values.map((v, i) => ({
		x: padX + (i / (values.length - 1)) * (W - padX * 2),
		y: H - padY - ((v - min) / span) * (H - padY * 2),
	}));
	const path = buildSmoothPath(pts);
	const area = `${path} L ${pts[pts.length - 1].x.toFixed(1)} ${H} L ${pts[0].x.toFixed(1)} ${H} Z`;
	const eased = easeOutCubic(progress);
	const clipW = (W * eased).toFixed(1);
	const head = samplePolyline(pts, eased);
	return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible;">
		<defs>
			<linearGradient id="spg-${uid}" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stop-color="${accent}" stop-opacity="0.26"/>
				<stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
			</linearGradient>
			<clipPath id="spc-${uid}"><rect x="0" y="-6" width="${clipW}" height="${H + 12}"/></clipPath>
		</defs>
		<g clip-path="url(#spc-${uid})">
			<path d="${area}" fill="url(#spg-${uid})"/>
			<path d="${path}" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>
		</g>
		${eased > 0.04 ? `<circle cx="${head.x.toFixed(1)}" cy="${head.y.toFixed(1)}" r="3.2" fill="${accent}"/><circle cx="${head.x.toFixed(1)}" cy="${head.y.toFixed(1)}" r="7" fill="${accent}" opacity="0.22"/>` : ""}
	</svg>`;
}

/** Renders a minimalist, fine-lined animated KPI Metric card HTML fragment (progress `0..1`). */
export function renderMetricCardBody(ov: StudioMetricOverlay, pxW: number, pxH: number, progress = 1): string {
	const tk = resolveThemeTokens(ov.theme, ov.accentColor);
	const p = clamp01(progress);
	const rawVal = ov.countUp !== false ? formatCountUpValue(ov.value, p) : ov.value;
	const valueText = `${ov.prefix ?? ""}${rawVal}${ov.suffix ?? ""}`;
	const hasSpark = Array.isArray(ov.sparkline) && ov.sparkline.length >= 2;
	const padY = Math.round(pxH * 0.13);
	const padX = Math.round(pxW * 0.075);
	const titleSize = Math.max(11, Math.round(pxH * 0.095));
	const valSize = Math.max(24, Math.round(pxH * (hasSpark ? 0.27 : 0.34)));
	const deltaSize = Math.max(11, Math.round(pxH * 0.095));
	const uid = ov.id.replace(/[^a-zA-Z0-9]/g, "") || "m";

	return `<div style="width:${pxW}px;height:${pxH}px;box-sizing:border-box;background:${tk.bg};border:1px solid ${tk.border};border-radius:16px;box-shadow:${tk.shadow};padding:${padY}px ${padX}px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;backdrop-filter:blur(14px);">
		<div style="position:absolute;top:0;left:0;right:0;height:1.5px;background:linear-gradient(90deg, ${tk.accent}, transparent 85%);opacity:0.9;"></div>
		<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
			<div style="min-width:0;">
				<div style="font-size:${titleSize}px;font-weight:600;letter-spacing:0.11em;text-transform:uppercase;color:${tk.muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(ov.title)}</div>
				${ov.subtitle ? `<div style="font-size:${Math.max(10, titleSize - 1)}px;color:${tk.muted};opacity:0.75;margin-top:2px;">${escHtml(ov.subtitle)}</div>` : ""}
			</div>
			<span style="width:7px;height:7px;border-radius:999px;background:${tk.accent};box-shadow:0 0 10px ${tk.accent};flex-shrink:0;"></span>
		</div>
		<div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:2px;">
			<div style="font-size:${valSize}px;font-weight:700;letter-spacing:-0.035em;color:${tk.text};line-height:1.04;font-variant-numeric:tabular-nums;">${escHtml(valueText)}</div>
			${
				ov.delta
					? `<span style="display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;background:${tk.accentSoft};border:1px solid ${tk.border};color:${tk.accent};font-size:${deltaSize}px;font-weight:600;letter-spacing:-0.01em;white-space:nowrap;">${escHtml(ov.delta)}</span>`
					: ""
			}
		</div>
		${hasSpark ? `<div style="height:${Math.max(24, Math.round(pxH * 0.25))}px;margin-top:4px;">${buildSparklineSvg(ov.sparkline!, tk.accent, p, uid)}</div>` : ""}
	</div>`;
}

function formatCompactNum(v: number, prefix = "", suffix = ""): string {
	const abs = Math.abs(v);
	let s: string;
	if (abs >= 1_000_000) s = `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
	else if (abs >= 10_000) s = `${(v / 1_000).toFixed(0)}k`;
	else if (abs >= 1_000) s = `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
	else s = Number.isInteger(v) ? String(v) : v.toFixed(1);
	return `${prefix}${s}${suffix}`;
}

/** Renders the inner SVG of an animated fine-lined Line, Bar, or Donut chart (`progress: 0..1`). */
export function renderChartSvg(ov: StudioChartOverlay, tk: ThemeTokens, progress = 1): string {
	const data = ov.data && ov.data.length > 0 ? ov.data : [{ label: "A", value: 40 }, { label: "B", value: 60 }];
	const p = clamp01(progress);
	const uid = ov.id.replace(/[^a-zA-Z0-9]/g, "") || "c";
	const prefix = ov.unitPrefix ?? "";
	const suffix = ov.unitSuffix ?? "";

	if (ov.chartType === "line") {
		const W = 380;
		const H = 172;
		const padL = 10;
		const padR = 14;
		const padT = 22;
		const padB = 26;
		const vals = data.map((d) => d.value);
		const minV = Math.min(0, ...vals);
		const maxV = Math.max(...vals) * 1.12 || 1;
		const span = Math.max(1e-6, maxV - minV);
		const plotW = W - padL - padR;
		const plotH = H - padT - padB;
		const pts = data.map((d, i) => ({
			x: padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW),
			y: padT + plotH - ((d.value - minV) / span) * plotH,
			label: d.label,
			value: d.value,
		}));
		const linePath = buildSmoothPath(pts);
		const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
		const eased = easeOutCubic(p);
		const clipW = (padL + plotW * eased + 6).toFixed(1);
		const head = samplePolyline(pts, eased);
		const gridLines =
			ov.showGrid !== false
				? [0.25, 0.5, 0.75, 1]
						.map((f) => {
							const gy = (padT + plotH * (1 - f)).toFixed(1);
							return `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="${tk.grid}" stroke-width="0.8" stroke-dasharray="2 4"/>`;
						})
						.join("")
				: "";
		const baseline = `<line x1="${padL}" y1="${(padT + plotH).toFixed(1)}" x2="${W - padR}" y2="${(padT + plotH).toFixed(1)}" stroke="${tk.grid}" stroke-width="1"/>`;
		const xLabels = pts
			.map(
				(pt) =>
					`<text x="${pt.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="${tk.muted}" font-size="10" font-weight="500" font-family="Inter,system-ui,sans-serif">${escHtml(pt.label)}</text>`,
			)
			.join("");
		const lastPt = pts[pts.length - 1];
		const valueTag =
			eased > 0.72
				? `<g opacity="${clamp01((eased - 0.72) / 0.28).toFixed(2)}">
					<text x="${Math.min(W - 10, lastPt.x).toFixed(1)}" y="${Math.max(13, lastPt.y - 10).toFixed(1)}" text-anchor="end" fill="${tk.text}" font-size="11.5" font-weight="700" font-family="Inter,system-ui,sans-serif">${escHtml(formatCompactNum(lastPt.value, prefix, suffix))}</text>
				</g>`
				: "";
		return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;display:block;overflow:visible;">
			<defs>
				<linearGradient id="lg-${uid}" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stop-color="${tk.accent}" stop-opacity="0.24"/>
					<stop offset="100%" stop-color="${tk.accent}" stop-opacity="0.0"/>
				</linearGradient>
				<clipPath id="lc-${uid}"><rect x="0" y="0" width="${clipW}" height="${H}"/></clipPath>
			</defs>
			${gridLines}
			${baseline}
			<g clip-path="url(#lc-${uid})">
				<path d="${areaPath}" fill="url(#lg-${uid})"/>
				<path d="${linePath}" fill="none" stroke="${tk.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
			</g>
			${eased > 0.02 ? `<circle cx="${head.x.toFixed(1)}" cy="${head.y.toFixed(1)}" r="3.6" fill="${tk.accent}"/><circle cx="${head.x.toFixed(1)}" cy="${head.y.toFixed(1)}" r="8.5" fill="${tk.accent}" opacity="0.22"/>` : ""}
			${valueTag}
			${xLabels}
		</svg>`;
	}

	if (ov.chartType === "bar") {
		const W = 380;
		const H = 172;
		const padL = 10;
		const padR = 10;
		const padT = 22;
		const padB = 26;
		const plotW = W - padL - padR;
		const plotH = H - padT - padB;
		const maxV = Math.max(...data.map((d) => Math.max(0, d.value)), 1) * 1.12;
		const slotW = plotW / data.length;
		const barW = Math.min(30, Math.max(8, slotW * 0.44));
		const peakVal = Math.max(...data.map((d) => d.value));

		const gridLines =
			ov.showGrid !== false
				? [0.33, 0.66, 1]
						.map((f) => {
							const gy = (padT + plotH * (1 - f)).toFixed(1);
							return `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="${tk.grid}" stroke-width="0.8" stroke-dasharray="2 4"/>`;
						})
						.join("")
				: "";

		const bars = data
			.map((d, i) => {
				// Staggered spring-like rise left to right
				const stagger = data.length > 1 ? (i / (data.length - 1)) * 0.34 : 0;
				const localP = easeOutCubic((p - stagger) / Math.max(0.2, 1 - stagger));
				const targetH = Math.max(2, (Math.max(0, d.value) / maxV) * plotH);
				const bh = targetH * localP;
				const bx = padL + i * slotW + (slotW - barW) / 2;
				const by = padT + plotH - bh;
				const isHighlight = d.value === peakVal || i === data.length - 1;
				const fill = d.color || (isHighlight ? tk.accent : tk.track);
				const stroke = isHighlight ? "none" : tk.border;
				const valOpacity = clamp01((localP - 0.55) / 0.45);
				return `<g>
					<rect x="${bx.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${plotH.toFixed(1)}" rx="4" fill="${tk.track}" opacity="0.35"/>
					<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${isHighlight ? 0 : 0.8}"/>
					<text x="${(bx + barW / 2).toFixed(1)}" y="${Math.max(12, by - 6).toFixed(1)}" text-anchor="middle" fill="${isHighlight ? tk.accent : tk.muted}" opacity="${valOpacity.toFixed(2)}" font-size="10" font-weight="${isHighlight ? 700 : 500}" font-family="Inter,system-ui,sans-serif">${escHtml(formatCompactNum(d.value, prefix, suffix))}</text>
					<text x="${(bx + barW / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="${tk.muted}" font-size="10" font-weight="500" font-family="Inter,system-ui,sans-serif">${escHtml(d.label)}</text>
				</g>`;
			})
			.join("");

		return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;display:block;overflow:visible;">
			${gridLines}
			<line x1="${padL}" y1="${(padT + plotH).toFixed(1)}" x2="${W - padR}" y2="${(padT + plotH).toFixed(1)}" stroke="${tk.grid}" stroke-width="1"/>
			${bars}
		</svg>`;
	}

	// Donut / Pie minimalist thin ring
	const W = 380;
	const H = 172;
	const cx = 88;
	const cy = 86;
	const r = 58;
	const strokeW = 11;
	const circ = 2 * Math.PI * r;
	const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0) || 1;
	const eased = easeOutCubic(p);

	let accPct = 0;
	const gap = data.length > 1 ? 3.5 : 0;
	const arcs = data
		.map((d, i) => {
			const frac = Math.max(0, d.value) / total;
			const startFrac = accPct;
			accPct += frac;
			const visibleFrac = clamp01((eased - startFrac) / Math.max(1e-5, frac));
			const arcLen = Math.max(0, frac * circ * visibleFrac - (visibleFrac > 0.08 ? gap : 0));
			const offset = -(startFrac * circ);
			const color = d.color || tk.series[i % tk.series.length];
			return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${arcLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
		})
		.join("");

	const topItem = [...data].sort((a, b) => b.value - a.value)[0];
	const topPct = Math.round(((topItem?.value ?? 0) / total) * 100 * easeOutExpo(p));

	const legendItems = data
		.slice(0, 5)
		.map((d, i) => {
			const pct = Math.round((Math.max(0, d.value) / total) * 100);
			const ly = 34 + i * 26;
			const color = d.color || tk.series[i % tk.series.length];
			const op = clamp01((p - i * 0.08) / 0.35);
			return `<g opacity="${op.toFixed(2)}">
				<circle cx="182" cy="${ly}" r="3.8" fill="${color}"/>
				<text x="194" y="${ly + 3.5}" fill="${tk.text}" font-size="11.5" font-weight="500" font-family="Inter,system-ui,sans-serif">${escHtml(d.label.slice(0, 18))}</text>
				<text x="${W - 8}" y="${ly + 3.5}" text-anchor="end" fill="${tk.muted}" font-size="11" font-weight="600" font-family="JetBrains Mono,monospace">${pct}%</text>
			</g>`;
		})
		.join("");

	return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;display:block;overflow:visible;">
		<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${tk.track}" stroke-width="${strokeW}"/>
		${arcs}
		<text x="${cx}" y="${cy + 3}" text-anchor="middle" fill="${tk.text}" font-size="22" font-weight="700" font-family="Inter,system-ui,sans-serif">${topPct}%</text>
		<text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="${tk.muted}" font-size="9.5" font-weight="600" letter-spacing="0.06em" font-family="Inter,system-ui,sans-serif">${escHtml((topItem?.label ?? "").toUpperCase().slice(0, 12))}</text>
		${legendItems}
	</svg>`;
}

/** Renders a full minimalist animated Chart card HTML fragment (`progress: 0..1`). */
export function renderChartCardBody(ov: StudioChartOverlay, pxW: number, pxH: number, progress = 1): string {
	const tk = resolveThemeTokens(ov.theme, ov.accentColor);
	const padY = Math.round(pxH * 0.09);
	const padX = Math.round(pxW * 0.065);
	const titleSize = Math.max(12, Math.round(pxH * 0.065));
	const badgeSize = Math.max(10.5, Math.round(pxH * 0.055));

	return `<div style="width:${pxW}px;height:${pxH}px;box-sizing:border-box;background:${tk.bg};border:1px solid ${tk.border};border-radius:18px;box-shadow:${tk.shadow};padding:${padY}px ${padX}px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;backdrop-filter:blur(14px);">
		<div style="position:absolute;top:0;left:0;right:0;height:1.5px;background:linear-gradient(90deg, ${tk.accent}, transparent 80%);opacity:0.9;"></div>
		<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-shrink:0;">
			<div style="min-width:0;">
				<div style="font-size:${titleSize}px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:${tk.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(ov.title)}</div>
				${ov.subtitle ? `<div style="font-size:${Math.max(10, titleSize - 2)}px;color:${tk.muted};margin-top:2px;">${escHtml(ov.subtitle)}</div>` : ""}
			</div>
			${
				ov.badge
					? `<span style="padding:3px 9px;border-radius:999px;background:${tk.accentSoft};border:1px solid ${tk.border};color:${tk.accent};font-size:${badgeSize}px;font-weight:600;white-space:nowrap;flex-shrink:0;">${escHtml(ov.badge)}</span>`
					: `<span style="width:7px;height:7px;border-radius:999px;background:${tk.accent};box-shadow:0 0 10px ${tk.accent};margin-top:4px;flex-shrink:0;"></span>`
			}
		</div>
		<div style="flex:1;min-height:0;margin-top:6px;">${renderChartSvg(ov, tk, progress)}</div>
	</div>`;
}

/** Standalone transparent-background HTML wrapper for headless Chromium frame baking. */
export function wrapOverlayHtmlDoc(bodyHtml: string): string {
	return `<!doctype html><html><body style="margin:0;padding:24px;background:transparent;font-family:Inter,system-ui,-apple-system,sans-serif;box-sizing:border-box;">${bodyHtml}</body></html>`;
}
