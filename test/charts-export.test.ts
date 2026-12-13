import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildStyledAss, burnCaptionsToVideo, exportVerticalReel, generateYoutubeChapters } from "../src/captions-export.ts";
import {
	formatCountUpValue,
	parseChartDataString,
	renderChartCardBody,
	renderMetricCardBody,
	resolveThemeTokens,
} from "../src/charts.ts";
import { ffmpegBin, run } from "../src/env.ts";
import { startStudio } from "../src/studio.ts";

describe("minimalist animated charts & KPI metrics renderer", () => {
	it("parses human chart data strings and formats count-up values preserving locale separators", () => {
		const parsed = parseChartDataString("Lun:18, Mar:26, Mié:42");
		expect(parsed).toEqual([
			{ label: "Lun", value: 18 },
			{ label: "Mar", value: 26 },
			{ label: "Mié", value: 42 },
		]);

		expect(formatCountUpValue("55.800", 0)).toBe("0");
		expect(formatCountUpValue("55.800", 1)).toBe("55.800");
		expect(formatCountUpValue("98.5", 1)).toBe("98.5");
	});

	it("renders deterministic SVG/HTML for line, bar, donut charts and sparkline KPIs across progress 0..1", () => {
		const metricHtml0 = renderMetricCardBody(
			{
				id: "m1",
				kind: "metric",
				title: "Ventas hoy",
				value: "55.800",
				prefix: "$",
				delta: "+55%",
				sparkline: [12, 20, 34, 52],
				theme: "obsidian-gold",
				countUp: true,
				x: 65,
				y: 8,
				width: 30,
				height: 24,
				startMs: 1000,
				endMs: 5000,
				effect: "pop",
			},
			480,
			240,
			0.5,
		);
		expect(metricHtml0).toContain("<svg");
		expect(metricHtml0).toContain("Ventas hoy");
		expect(metricHtml0).toContain("#E5C17B");

		for (const chartType of ["line", "bar", "donut"] as const) {
			const html = renderChartCardBody(
				{
					id: `c-${chartType}`,
					kind: "chart",
					chartType,
					title: `Chart ${chartType}`,
					badge: "+42%",
					data: [
						{ label: "Ene", value: 20 },
						{ label: "Feb", value: 38 },
						{ label: "Mar", value: 64 },
					],
					unitPrefix: "$",
					unitSuffix: "k",
					theme: "neon",
					x: 60,
					y: 10,
					width: 34,
					height: 30,
					startMs: 500,
					endMs: 4500,
					effect: "slide-up",
				},
				560,
				320,
				0.85,
			);
			expect(html).toContain("<svg");
			expect(html).toContain(`Chart ${chartType}`);
			expect(html).toContain("+42%");
		}
		expect(resolveThemeTokens("minimal-light").text).toBe("#111114");
	});
});

describe("Phase 2 export: styled ASS captions, 9:16 vertical Reel, YouTube chapters & manual zoom", () => {
	const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

	it("generates ASS karaoke subtitles and YouTube chapter timestamps", () => {
		const ass = buildStyledAss({
			style: "neon-karaoke",
			voiceCues: [
				{
					id: "cue-01",
					text: "Bienvenido a Franco Donati",
					startMs: 500,
					endMs: 2500,
					durationMs: 2000,
					audioFile: "voice/cue-01.wav",
					timings: [
						{ text: "Bienvenido", offsetMs: 0, durationMs: 600, estimated: false },
						{ text: "a", offsetMs: 600, durationMs: 200, estimated: false },
						{ text: "Franco", offsetMs: 800, durationMs: 600, estimated: false },
						{ text: "Donati", offsetMs: 1400, durationMs: 600, estimated: false },
					],
				},
			],
		});
		expect(ass).toContain("[V4+ Styles]");
		expect(ass).toContain("&H0000FFB6&");
		expect(ass).toContain("{\\kf60}Bienvenido");

		const chapters = generateYoutubeChapters({
			clips: [
				{ name: "00-intro", durationMs: 15_000 },
				{ name: "01-caja", durationMs: 45_000 },
				{ name: "02-stock", durationMs: 30_000 },
			],
		});
		expect(chapters).toContain("00:00 Intro");
		expect(chapters).toContain("00:15 Caja");
		expect(chapters).toContain("01:00 Stock");
	});

	it.skipIf(!hasFfmpeg)("exports burned-in captions, 9:16 vertical Reel, and handles Studio Phase 2 endpoints", async () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-phase2-"));
		process.env.XDG_CONFIG_HOME = path.join(tmp, "xdg");
		const clipDir = path.join(tmp, "demo-p2");
		fs.mkdirSync(clipDir, { recursive: true });
		const mp4 = path.join(clipDir, "demo-p2.mp4");
		await run(ffmpegBin(), [
			"-y",
			"-loglevel",
			"error",
			"-f",
			"lavfi",
			"-i",
			"color=c=0x101218:s=320x180:d=1.2:r=15",
			"-f",
			"lavfi",
			"-i",
			"anullsrc=r=48000:cl=stereo:d=1.2",
			"-c:v",
			"libx264",
			"-c:a",
			"aac",
			"-shortest",
			mp4,
		]);
		const vtt = path.join(clipDir, "demo-p2.vtt");
		fs.writeFileSync(vtt, "WEBVTT\n\n00:00:00.100 --> 00:00:01.000\nSubtítulo minimalista en vivo.\n");

		const studio = await startStudio({ port: 0, scanDir: tmp });
		try {
			// Direct library burn-in + 9:16 vertical export
			const burned = await burnCaptionsToVideo(mp4, { vttPath: vtt, style: "minimal" });
			expect(fs.existsSync(burned.outputPath)).toBe(true);

			const vert = await exportVerticalReel(mp4, { vttPath: vtt, burnCaptions: true, captionStyle: "neon-karaoke" });
			expect(fs.existsSync(vert.outputPath)).toBe(true);
			expect(vert.width).toBe(1080);
			expect(vert.height).toBe(1920);

			// Studio HTTP endpoints: manual zoom add/delete + chapters/exports listing
			const zAdd = await fetch(`${studio.url}/api/clip-zoom-add`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ outDir: clipDir, startMs: 200, durationMs: 900, depth: 3 }),
			});
			expect(zAdd.status).toBe(200);
			const zData = (await zAdd.json()) as { region: { id: string }; timeline: { zoomRegions: unknown[] } };
			expect(zData.timeline.zoomRegions.length).toBe(1);

			const zDel = await fetch(`${studio.url}/api/clip-zoom-delete`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ outDir: clipDir, zoomId: zData.region.id }),
			});
			expect(zDel.status).toBe(200);
			const zDelData = (await zDel.json()) as { timeline: { zoomRegions: unknown[] } };
			expect(zDelData.timeline.zoomRegions.length).toBe(0);

			const chapRes = await fetch(`${studio.url}/api/clip-chapters?dir=${encodeURIComponent(clipDir)}`);
			expect(chapRes.status).toBe(200);
			const chapData = (await chapRes.json()) as { chapters: string; exports: Array<{ name: string }> };
			expect(chapData.chapters).toContain("00:00");
			expect(chapData.exports.some((e) => e.name.endsWith("-9x16.mp4"))).toBe(true);
			expect(chapData.exports.some((e) => e.name.endsWith("-subbed.mp4"))).toBe(true);
		} finally {
			await studio.close();
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});
});
