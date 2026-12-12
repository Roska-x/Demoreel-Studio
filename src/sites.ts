/**
 * Saved site login automation & session capture (`~/.config/demoreel/sessions/<id>.json`, mode 0600).
 * Keeps passwords strictly inside local config — never hardcoded in `.scenario.ts` or sent to LLMs.
 */
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { findSavedSite, sessionsDir, type SiteAccess, siteSessionPath, upsertSavedSite } from "./config.ts";
import { DemoreelError, launchChromium } from "./env.ts";
import { emitLiveEvent, updateLiveStatus } from "./live.ts";

export interface LoginFillResult {
	filledEmail: boolean;
	filledPassword: boolean;
	submitted: boolean;
}

export interface SiteLoginResult extends LoginFillResult {
	siteId: string;
	finalUrl: string;
	storageStatePath: string;
}

const USER_SELECTORS = [
	'input[type="email"]',
	'input[autocomplete="username"]',
	'input[autocomplete="email"]',
	'input[name*="email" i]',
	'input[name*="user" i]',
	'input[name*="login" i]',
	'input[id*="email" i]',
	'input[id*="user" i]',
	'input[placeholder*="correo" i]',
	'input[placeholder*="email" i]',
	'input[placeholder*="usuario" i]',
	'input[type="text"]',
];

const SUBMIT_NAME_RE = /iniciar|ingresar|entrar|acceder|login|log\s*in|sign\s*in|continuar|submit/i;

/** Detects standard email/username + password inputs on `page`, fills them, and optionally submits. */
export async function fillLoginForm(
	page: Page,
	creds: { email?: string; password?: string },
	opts: { submit?: boolean; waitAfterMs?: number } = {},
): Promise<LoginFillResult> {
	let filledEmail = false;
	let filledPassword = false;
	let submitted = false;

	if (creds.email) {
		for (const sel of USER_SELECTORS) {
			const loc = page.locator(sel).filter({ visible: true }).first();
			if ((await loc.count().catch(() => 0)) > 0) {
				await loc.fill(creds.email);
				filledEmail = true;
				break;
			}
		}
	}

	const pwdLoc = page.locator('input[type="password"]').filter({ visible: true }).first();
	if (creds.password && (await pwdLoc.count().catch(() => 0)) > 0) {
		await pwdLoc.fill(creds.password);
		filledPassword = true;
	}

	if (opts.submit !== false && (filledEmail || filledPassword)) {
		const submitBtn = page
			.locator('button[type="submit"], input[type="submit"]')
			.filter({ visible: true })
			.first();
		const roleBtn = page.getByRole("button", { name: SUBMIT_NAME_RE }).filter({ visible: true }).first();
		if ((await submitBtn.count().catch(() => 0)) > 0) {
			await submitBtn.click();
			submitted = true;
		} else if ((await roleBtn.count().catch(() => 0)) > 0) {
			await roleBtn.click();
			submitted = true;
		} else if (filledPassword) {
			await pwdLoc.press("Enter");
			submitted = true;
		}
		if (submitted) {
			await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
			await page.waitForTimeout(opts.waitAfterMs ?? 1500);
		}
	}

	return { filledEmail, filledPassword, submitted };
}

function writeSecureStorageState(statePath: string, data: unknown): void {
	fs.mkdirSync(path.dirname(statePath), { recursive: true, mode: 0o700 });
	fs.writeFileSync(statePath, JSON.stringify(data, null, 2), { mode: 0o600 });
	try {
		fs.chmodSync(statePath, 0o600);
	} catch {
		// ignore on non-POSIX filesystems
	}
}

export function resolveSiteSession(siteIdOrName: string): { site: SiteAccess; storageState?: string } {
	const site = findSavedSite(siteIdOrName);
	if (!site) {
		throw new DemoreelError(
			`saved site not found: "${siteIdOrName}"`,
			"add it in `demoreel studio` -> Sitios & Accesos, or check `list_saved_sites`",
		);
	}
	const session = site.storageStatePath ?? siteSessionPath(site.id);
	return { site, storageState: fs.existsSync(session) ? session : undefined };
}

/** Logs into a saved site headlessly using stored credentials and persists Playwright storageState (0600). */
export async function autoLoginSite(siteIdOrName: string): Promise<SiteLoginResult> {
	const site = findSavedSite(siteIdOrName);
	if (!site) throw new DemoreelError(`saved site not found: "${siteIdOrName}"`);
	const targetUrl = site.loginUrl || site.url;
	const statePath = siteSessionPath(site.id);

	updateLiveStatus({ phase: "inspecting", scenario: site.name, message: `Auto-login en ${site.name}...` });
	emitLiveEvent({ phase: "inspecting", scenario: site.name, kind: "site-login", message: `Iniciando sesión en ${targetUrl}` });

	const browser = await launchChromium({ headless: true });
	try {
		const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
		const page = await ctx.newPage();
		await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 25_000 });
		await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
		const fillRes = await fillLoginForm(page, { email: site.email, password: site.password }, { submit: true });
		if (site.url && site.loginUrl && page.url() === site.loginUrl) {
			await page.goto(site.url, { waitUntil: "domcontentloaded", timeout: 15_000 }).catch(() => {});
		}
		const state = await ctx.storageState();
		writeSecureStorageState(statePath, state);
		upsertSavedSite({ ...site, storageStatePath: statePath });
		const finalUrl = page.url();
		updateLiveStatus({ phase: "done", scenario: site.name, message: `Sesión guardada para ${site.name}` });
		emitLiveEvent({ phase: "done", scenario: site.name, kind: "site-session", message: `Sesión lista (${finalUrl})` });
		return { siteId: site.id, finalUrl, storageStatePath: statePath, ...fillRes };
	} catch (e) {
		updateLiveStatus({ phase: "error", scenario: site.name, message: `Error en login: ${(e as Error).message}` });
		throw e;
	} finally {
		await browser.close().catch(() => {});
	}
}

/** Opens a visible Chromium window for interactive login (supports 2FA / OAuth / CAPTCHA), pre-filling saved fields. */
export async function manualLoginSite(siteIdOrName: string): Promise<SiteLoginResult> {
	const site = findSavedSite(siteIdOrName);
	if (!site) throw new DemoreelError(`saved site not found: "${siteIdOrName}"`);
	const targetUrl = site.loginUrl || site.url;
	const statePath = siteSessionPath(site.id);
	fs.mkdirSync(sessionsDir(), { recursive: true, mode: 0o700 });

	const browser = await launchChromium({ headless: false });
	let timer: ReturnType<typeof setInterval> | null = null;
	try {
		const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 } });
		const page = await ctx.newPage();
		await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 25_000 }).catch(() => {});
		const fillRes = await fillLoginForm(page, { email: site.email, password: site.password }, { submit: false }).catch(
			() => ({ filledEmail: false, filledPassword: false, submitted: false }),
		);

		let lastState: Awaited<ReturnType<typeof ctx.storageState>> | null = null;
		let lastUrl = page.url();
		let inFlight = false;
		const capture = () => {
			if (inFlight) return;
			inFlight = true;
			try {
				if (!page.isClosed()) lastUrl = page.url();
			} catch {
				// ignore
			}
			ctx
				.storageState()
				.then((s) => {
					lastState = s;
				})
				.catch(() => {})
				.finally(() => {
					inFlight = false;
				});
		};

		const closed = new Promise<void>((resolve) => {
			const finish = () => resolve();
			const watchPage = (p: Page) => {
				p.on("load", capture);
				p.on("framenavigated", capture);
				p.on("close", () => {
					if (ctx.pages().every((other) => other.isClosed())) finish();
				});
			};
			watchPage(page);
			ctx.on("page", watchPage);
			ctx.on("close", finish);
			browser.on("disconnected", finish);
		});

		capture();
		timer = setInterval(capture, 1500);
		timer.unref?.();
		await closed;
		if (timer) clearInterval(timer);
		timer = null;

		try {
			const finalState = await ctx.storageState();
			writeSecureStorageState(statePath, finalState);
		} catch {
			if (!lastState) throw new DemoreelError("could not capture login session before browser closed");
			writeSecureStorageState(statePath, lastState);
		}
		upsertSavedSite({ ...site, storageStatePath: statePath });
		emitLiveEvent({ phase: "done", scenario: site.name, kind: "site-session", message: `Sesión manual guardada (${site.name})` });
		return { siteId: site.id, finalUrl: lastUrl, storageStatePath: statePath, ...fillRes };
	} finally {
		if (timer) clearInterval(timer);
		await browser.close().catch(() => {});
	}
}
