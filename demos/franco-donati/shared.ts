import type { Page } from "playwright";
import type { Scenario, Scene } from "../../src/index.ts";

export const BASE_URL = "https://franco.maxis.ar";
export const SITE_ID = "maxis";

export const SHARED_CONFIG: Omit<Scenario, "name" | "run"> = {
	site: SITE_ID,
	viewport: { width: 1920, height: 1080 },
	colorScheme: "dark",
	seed: 42,
	pacing: {
		speed: 1.12,
		beforeAction: 130,
		afterClick: 320,
		afterType: 340,
		typeDelay: 30,
		aimDwell: 80,
	},
	zoom: {
		auto: true,
		maxDepth: 2,
		leadMs: 320,
		holdMs: 700,
		mergeGapMs: 1400,
		minDurationMs: 350,
		clampToVideo: true,
	},
	look: {
		wallpaper: "linear-gradient(135deg, #060204 0%, #240812 52%, #090306 100%)",
		padding: 20,
		borderRadius: 16,
		shadowIntensity: 0.72,
		motionBlurAmount: 0.16,
		aspectRatio: "16:9",
		captionPosition: "bottom",
		captionFontSize: 32,
	},
	cursor: {
		size: 2.3,
		clickBounce: 0.9,
		smoothing: 0.55,
		motionBlur: 0.15,
		show: true,
	},
	clickRipple: {
		color: "rgba(230, 76, 98, 0.92)",
		size: 38,
		durationMs: 380,
	},
	trimIdle: false,
	voice: {
		provider: "fish",
		model: "s2.1-pro-free",
		speed: 1.08,
		latency: "normal",
		captions: "vtt",
		gapMs: 220,
		padMs: 240,
	},
};

const installedContexts = new WeakSet<object>();

/**
 * Prevents browser print dialogs and auto-closes any ticket / WhatsApp popup tabs
 * so the walkthrough never leaves the main app tab.
 */
export async function setupCleanPage(page: Page): Promise<void> {
	const ctx = page.context();
	if (!installedContexts.has(ctx)) {
		installedContexts.add(ctx);
		await ctx.addInitScript(() => {
			try {
				window.print = () => {};
				const origOpen = window.open;
				window.open = ((url?: string | URL, target?: string, features?: string) => {
					const s = String(url ?? "");
					if (/wa\.me|whatsapp|ticket|precuenta|print/i.test(s) || target === "_blank") {
						return null;
					}
					return origOpen.call(window, url, target, features);
				}) as typeof window.open;
			} catch {
				// ignore
			}
		});
		ctx.on("page", (popup) => {
			if (popup !== page) {
				void popup.close().catch(() => {});
			}
		});
	}
	await page.evaluate(() => {
		window.print = () => {};
	}).catch(() => {});
}

/**
 * Dismisses the PWA install banner ("Ahora no") and any guided tour popup
 * ("Saltar tour" / Escape) immediately so they never cover the UI.
 */
export async function dismissOverlays(page: Page): Promise<void> {
	await page.waitForTimeout(220);
	const pwaLater = page.locator('[data-pwa-later], button:has-text("Ahora no")').filter({ visible: true }).first();
	if (await pwaLater.isVisible().catch(() => false)) {
		await pwaLater.click().catch(() => {});
		await page.waitForTimeout(160);
	}
	const skipTour = page.getByRole("button", { name: /Saltar tour|Omitir tour|Cerrar tour/i }).filter({ visible: true }).first();
	if (await skipTour.isVisible().catch(() => false)) {
		await skipTour.click().catch(() => {});
		await page.waitForTimeout(180);
	}
	const tourOverlay = page.locator('[id*="tour"], [class*="tour-popover"], [class*="driver-popover"]').filter({ visible: true }).first();
	if (await tourOverlay.isVisible().catch(() => false)) {
		await page.keyboard.press("Escape").catch(() => {});
		await page.waitForTimeout(180);
	}
}

/**
 * Loads the chapter's starting route OFF-CAMERA (before Frame 0), dismisses any
 * tour or install banner, and starts recording cleanly on the ready screen.
 */
export async function startCleanChapter(scene: Scene, routePath: string): Promise<void> {
	await setupCleanPage(scene.page);
	await scene.page.goto(`${BASE_URL}${routePath}`, { waitUntil: "networkidle" });
	await dismissOverlays(scene.page);
	await scene.page.waitForTimeout(250);
	await scene.pause(350);
}

/**
 * Clicks a navigation link and cleans up any first-visit guided tour modal
 * immediately after the page loads (handles both URL changes and same-URL reloads).
 */
export async function clickNavAndClean(
	scene: Scene,
	target: Parameters<Scene["click"]>[0],
	label?: string,
): Promise<void> {
	const loadP = scene.page.waitForEvent("load", { timeout: 12_000 }).catch(() => {});
	await scene.click(target, { zoom: false, label });
	await loadP;
	await scene.page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
	await dismissOverlays(scene.page);
}

/**
 * Clicks a form submit button that performs a POST-Redirect-GET (often back to
 * the exact same URL), avoiding Playwright's `waitForURL(u !== urlBefore)` timeout.
 */
export async function submitFormAndWait(
	scene: Scene,
	target: Parameters<Scene["click"]>[0],
	label?: string,
): Promise<void> {
	const loadP = scene.page.waitForEvent("load", { timeout: 12_000 }).catch(() => {});
	await scene.click(target, { label });
	await loadP;
	await scene.page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
	await dismissOverlays(scene.page);
}
