import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { configFilePath, deleteSavedSite, findSavedSite, listSavedSites, maskSecret, readUserConfig, toPublicSite, upsertSavedSite, writeUserConfig } from "../src/config.ts";
import { ffmpegBin, run } from "../src/env.ts";
import { searchFishVoices } from "../src/fish.ts";
import { mergeClips, mergeVttFiles } from "../src/merge.ts";
import { startStudio } from "../src/studio.ts";

const prevXdg = process.env.XDG_CONFIG_HOME;

afterEach(() => {
	if (prevXdg === undefined) delete process.env.XDG_CONFIG_HOME;
	else process.env.XDG_CONFIG_HOME = prevXdg;
});

describe("user config & Fish voice search", () => {
	it("persists user config with mode 0600 and masks secrets cleanly", () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-cfg-"));
		process.env.XDG_CONFIG_HOME = tmp;
		try {
			const saved = writeUserConfig({
				fishApiKey: "sk-fish-1234567890abcdef",
				fishVoiceId: "voice-ar-01",
				fishVoiceName: "Locutor AR",
				fishModel: "s3-pro",
			});
			expect(saved.fishVoiceId).toBe("voice-ar-01");
			expect(readUserConfig().fishApiKey).toBe("sk-fish-1234567890abcdef");
			expect(maskSecret(saved.fishApiKey)).toBe("sk-fish-••••cdef");
			const mode = fs.statSync(configFilePath()).mode & 0o777;
			expect(mode).toBe(0o600);

			// Saved sites vault: never exposes raw password via toPublicSite()
			const savedSite = upsertSavedSite({
				name: "Franco Donati",
				url: "https://app.francodonati.com",
				loginUrl: "https://app.francodonati.com/login",
				email: "demo@francodonati.com",
				password: "super-secret-password",
				notes: "Saltar tour con Esc",
			});
			expect(savedSite.id).toBe("franco-donati");
			expect(findSavedSite("Franco Donati")?.password).toBe("super-secret-password");
			const pub = toPublicSite(savedSite);
			expect(pub.hasPassword).toBe(true);
			expect("password" in pub).toBe(false);
			expect(listSavedSites()).toHaveLength(1);
			expect(deleteSavedSite(savedSite.id)).toBe(true);
			expect(listSavedSites()).toHaveLength(0);
		} finally {
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});

	it("searchFishVoices calls GET /model with language, title, and self filters", async () => {
		let seenUrl = "";
		let seenAuth = "";
		const mockFetch: typeof fetch = async (input, init) => {
			seenUrl = String(input);
			seenAuth = (init?.headers as Record<string, string>).Authorization;
			return new Response(
				JSON.stringify({
					total: 1,
					items: [
						{
							_id: "ref-ar-99",
							title: "Locutor Rioplatense",
							description: "Voz argentina profesional",
							languages: ["es"],
							tags: ["argentina", "male"],
							author: { nickname: "estudio" },
							samples: [{ audio: "https://cdn.fish.audio/sample.mp3" }],
							task_count: 420,
						},
					],
				}),
				{ status: 200, headers: { "content-type": "application/json" } },
			);
		};
		const res = await searchFishVoices({
			query: "argentino",
			language: "es",
			self: true,
			apiKey: "sk-test-key",
			fetchImpl: mockFetch,
		});
		expect(seenAuth).toBe("Bearer sk-test-key");
		expect(seenUrl).toContain("https://api.fish.audio/model?");
		expect(seenUrl).toContain("title=argentino");
		expect(seenUrl).toContain("language=es");
		expect(seenUrl).toContain("self=true");
		expect(res.total).toBe(1);
		expect(res.items[0].id).toBe("ref-ar-99");
		expect(res.items[0].samples[0].audio).toBe("https://cdn.fish.audio/sample.mp3");
	});
});

describe("mergeClips & WebVTT stitching", () => {
	it("mergeVttFiles offsets timestamps cumulatively across clips", () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-vtt-"));
		try {
			const v1 = path.join(tmp, "a.vtt");
			const v2 = path.join(tmp, "b.vtt");
			fs.writeFileSync(v1, "WEBVTT\n\n00:00:00.500 --> 00:00:02.000\nHola Franco Donati.\n");
			fs.writeFileSync(v2, "WEBVTT\n\n00:00:00.250 --> 00:00:01.750\nAbrimos la caja.\n");
			const merged = mergeVttFiles([
				{ vttPath: v1, durationSec: 3.0 },
				{ vttPath: v2, durationSec: 2.5 },
			]);
			expect(merged).toContain("00:00:00.500 --> 00:00:02.000\nHola Franco Donati.");
			expect(merged).toContain("00:00:03.250 --> 00:00:04.750\nAbrimos la caja.");
		} finally {
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});

	it("mergeClips concatenates two real MP4s + VTTs into one output video", async () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-merge-"));
		process.env.XDG_CONFIG_HOME = path.join(tmp, "xdg");
		try {
			const c1 = path.join(tmp, "clip1.mp4");
			const c2 = path.join(tmp, "clip2.mp4");
			await run(ffmpegBin(), ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=black:s=320x180:d=0.6", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=0.6", "-c:v", "libx264", "-c:a", "aac", "-shortest", c1]);
			await run(ffmpegBin(), ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=green:s=320x180:d=0.6", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=0.6", "-c:v", "libx264", "-c:a", "aac", "-shortest", c2]);
			fs.writeFileSync(c1.replace(".mp4", ".vtt"), "WEBVTT\n\n00:00:00.000 --> 00:00:00.500\nClip uno\n");
			fs.writeFileSync(c2.replace(".mp4", ".vtt"), "WEBVTT\n\n00:00:00.000 --> 00:00:00.500\nClip dos\n");

			const out = await mergeClips({
				clips: [c1, c2],
				name: "combined-test",
				outPath: path.join(tmp, "out"),
				sheet: false,
			});
			expect(fs.existsSync(out.outputPath)).toBe(true);
			expect(out.clipCount).toBe(2);
			expect(out.durationMs).toBeGreaterThanOrEqual(1000);
			expect(out.vttPath && fs.existsSync(out.vttPath)).toBe(true);
		} finally {
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});
});

describe("demoreel studio server", () => {
	it("serves the Studio HTML and /api/state on 127.0.0.1", async () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-studio-"));
		process.env.XDG_CONFIG_HOME = tmp;
		const studio = await startStudio({ port: 0, scanDir: tmp });
		try {
			const htmlRes = await fetch(studio.url);
			expect(htmlRes.status).toBe(200);
			const html = await htmlRes.text();
			expect(html).toContain("Demoreel Studio");
			expect(html).toContain("#b6ff00");
			// Verify inline Studio <script> compiles with zero JS syntax errors
			const inlineJs = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
			expect(() => new Function(inlineJs)).not.toThrow();

			const stateRes = await fetch(`${studio.url}/api/state`);
			expect(stateRes.status).toBe(200);
			const state = (await stateRes.json()) as { status: { phase: string }; clips: unknown[]; sites: unknown[] };
			expect(state.status.phase).toBe("idle");
			expect(Array.isArray(state.clips)).toBe(true);
			expect(Array.isArray(state.sites)).toBe(true);

			const createRes = await fetch(`${studio.url}/api/sites`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					name: "RedactorApp",
					url: "http://localhost:8080/dashboard/",
					email: "admin@redactor.local",
					password: "secret",
				}),
			});
			expect(createRes.status).toBe(200);
			const created = (await createRes.json()) as { site: { id: string; hasPassword: boolean; password?: string } };
			expect(created.site.id).toBe("redactorapp");
			expect(created.site.hasPassword).toBe(true);
			expect(created.site.password).toBeUndefined();
		} finally {
			await studio.close();
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});

	it("enforces access token via Bearer header or one-time ?token= cookie when configured", async () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-studio-auth-"));
		process.env.XDG_CONFIG_HOME = tmp;
		const token = "secret-colab-token-123";
		const studio = await startStudio({ port: 0, scanDir: tmp, token });
		try {
			const unauth = await fetch(`${studio.url}/api/state`);
			expect(unauth.status).toBe(401);

			const wrong = await fetch(`${studio.url}/api/state`, {
				headers: { Authorization: "Bearer wrong-token" },
			});
			expect(wrong.status).toBe(401);

			const bearer = await fetch(`${studio.url}/api/state`, {
				headers: { Authorization: `Bearer ${token}` },
			});
			expect(bearer.status).toBe(200);

			const login = await fetch(`${studio.url}/?token=${encodeURIComponent(token)}`, {
				redirect: "manual",
			});
			expect(login.status).toBe(302);
			expect(login.headers.get("location")).toBe("/");
			const cookie = login.headers.get("set-cookie") ?? "";
			expect(cookie).toContain("demoreel_token=");
			expect(cookie).toContain("HttpOnly");

			const withCookie = await fetch(`${studio.url}/api/state`, {
				headers: { Cookie: cookie.split(";")[0] },
			});
			expect(withCookie.status).toBe(200);
		} finally {
			await studio.close();
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});

	it("serves SFX presets/preview, music & asset libraries, overlays save, and instant audio remux", async () => {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "demoreel-studio-v2-"));
		process.env.XDG_CONFIG_HOME = path.join(tmp, "xdg");
		const clipDir = path.join(tmp, "demo-clip");
		fs.mkdirSync(clipDir, { recursive: true });
		const mp4 = path.join(clipDir, "demo-clip.mp4");
		await run(ffmpegBin(), [
			"-y",
			"-loglevel",
			"error",
			"-f",
			"lavfi",
			"-i",
			"color=c=0x111114:s=320x180:d=2.0:r=15",
			"-f",
			"lavfi",
			"-i",
			"anullsrc=r=48000:cl=stereo:d=2.0",
			"-c:v",
			"libx264",
			"-c:a",
			"aac",
			"-shortest",
			mp4,
		]);
		fs.writeFileSync(path.join(clipDir, "demo-clip.vtt"), "WEBVTT\n\n00:00:00.200 --> 00:00:01.000\nHola estudio.\n");

		const studio = await startStudio({ port: 0, scanDir: tmp });
		try {
			// 1. SFX presets & preview WAV
			const presetsRes = await fetch(`${studio.url}/api/sfx/presets`);
			expect(presetsRes.status).toBe(200);
			const presetsData = (await presetsRes.json()) as { presets: Array<{ id: string }> };
			expect(presetsData.presets.length).toBe(7);

			const wavRes = await fetch(`${studio.url}/api/sfx/preview?preset=chime`);
			expect(wavRes.status).toBe(200);
			expect(wavRes.headers.get("content-type")).toBe("audio/wav");
			const wavBuf = Buffer.from(await wavRes.arrayBuffer());
			expect(wavBuf.subarray(0, 4).toString("ascii")).toBe("RIFF");

			// 2. Upload WAV track into persistent music library
			const upMusic = await fetch(`${studio.url}/api/music/upload`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ filename: "ambient-loop.wav", dataBase64: wavBuf.toString("base64") }),
			});
			expect(upMusic.status).toBe(200);
			const libRes = await fetch(`${studio.url}/api/music/library`);
			const libData = (await libRes.json()) as { tracks: Array<{ name: string }> };
			expect(libData.tracks.some((t) => t.name === "ambient-loop.wav")).toBe(true);

			// 3. Upload 1x1 PNG image asset into persistent asset library
			const tinyPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
			const upAsset = await fetch(`${studio.url}/api/assets/upload`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ filename: "badge.png", dataBase64: tinyPng }),
			});
			expect(upAsset.status).toBe(200);
			const assetRes = await fetch(`${studio.url}/api/assets/file?name=badge.png`);
			expect(assetRes.status).toBe(200);

			// 4. Save animated KPI metric + image overlays on clip timeline
			const saveOv = await fetch(`${studio.url}/api/clip-overlays-save`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					outDir: clipDir,
					overlays: [
						{
							id: "ov-1",
							kind: "metric",
							title: "Ahorro mensual",
							value: "35",
							prefix: "+",
							suffix: "%",
							delta: "+12% este mes",
							startMs: 300,
							endMs: 1800,
							x: 72,
							y: 10,
							width: 24,
							height: 16,
							effect: "pop",
							theme: "neon",
							sfx: "chime",
						},
					],
				}),
			});
			expect(saveOv.status).toBe(200);

			// 5. Apply multi-track looped ducked music + auto-SFX onto clip via -c:v copy
			const applyAudio = await fetch(`${studio.url}/api/clip-audio-apply`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					outDir: clipDir,
					music: { enabled: true, tracks: ["ambient-loop.wav"], volume: 0.2, duck: 0.25, loop: true },
					autoSfx: { onZoom: true, onImage: true, onMetric: true, onClick: false, volume: 0.55 },
					sfxEvents: [{ id: "sfx-manual-1", preset: "sparkle", timeMs: 800, volume: 0.6 }],
				}),
			});
			expect(applyAudio.status).toBe(200);
			const audioRes = (await applyAudio.json()) as { ok: boolean; musicMuxed: boolean; sfxMuxed: number };
			expect(audioRes.ok).toBe(true);
			expect(audioRes.musicMuxed).toBe(true);
			expect(audioRes.sfxMuxed).toBe(2); // 1 auto-metric chime + 1 manual sparkle
			expect(fs.existsSync(path.join(clipDir, "demo-clip.voice-orig.m4a"))).toBe(true);
		} finally {
			await studio.close();
			fs.rmSync(tmp, { recursive: true, force: true });
		}
	});
});
