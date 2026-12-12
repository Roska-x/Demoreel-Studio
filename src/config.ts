/**
 * Persistent user configuration (`~/.config/demoreel/config.json`, mode 0600).
 * Shared automatically between `demoreel studio`, CLI runs, and MCP servers across all agents
 * (Antigravity, OpenCode, Claude Code, Grok).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface SiteAccess {
	id: string;
	name: string;
	url: string;
	loginUrl?: string;
	email?: string;
	password?: string;
	notes?: string;
	storageStatePath?: string;
	updatedAt: number;
}

export interface PublicSiteAccess {
	id: string;
	name: string;
	url: string;
	loginUrl?: string;
	email?: string;
	hasPassword: boolean;
	notes?: string;
	storageStatePath?: string;
	hasSession: boolean;
	updatedAt: number;
}

export interface UserConfig {
	fishApiKey?: string;
	fishVoiceId?: string;
	fishVoiceName?: string;
	fishModel?: string;
	fishSpeed?: number;
	fishLatency?: "normal" | "balanced";
	fishBaseUrl?: string;
	sites?: SiteAccess[];
}

export function configDir(): string {
	const xdg = process.env.XDG_CONFIG_HOME;
	const base = xdg && xdg.length > 0 ? xdg : path.join(os.homedir(), ".config");
	return path.join(base, "demoreel");
}

export function configFilePath(): string {
	return path.join(configDir(), "config.json");
}

export function readUserConfig(): UserConfig {
	const file = configFilePath();
	if (!fs.existsSync(file)) return {};
	try {
		const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
		return parsed as UserConfig;
	} catch {
		return {};
	}
}

export function writeUserConfig(patch: Partial<UserConfig>): UserConfig {
	const dir = configDir();
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	const current = readUserConfig();
	const next: UserConfig = { ...current };
	for (const [key, val] of Object.entries(patch) as Array<[keyof UserConfig, UserConfig[keyof UserConfig]]>) {
		if (val === undefined || val === "") {
			delete next[key];
		} else {
			(next as Record<string, unknown>)[key] = val;
		}
	}
	const file = configFilePath();
	fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
	try {
		fs.chmodSync(file, 0o600);
	} catch {
		// ignore chmod errors on non-POSIX filesystems
	}
	return next;
}

export function maskSecret(value?: string): string {
	if (!value) return "";
	if (value.length <= 10) return "••••••••";
	return `${value.slice(0, 8)}••••${value.slice(-4)}`;
}

export function sessionsDir(): string {
	return path.join(configDir(), "sessions");
}

export function siteSessionPath(siteId: string): string {
	const safe = siteId.replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase();
	return path.join(sessionsDir(), `${safe}.json`);
}

function slugifySiteId(name: string, url: string): string {
	const base = (name || url)
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/^https?:\/\//, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 40);
	return base || `site-${Date.now()}`;
}

export function listSavedSites(): SiteAccess[] {
	const sites = readUserConfig().sites;
	return Array.isArray(sites) ? sites : [];
}

export function toPublicSite(site: SiteAccess): PublicSiteAccess {
	const sessionFile = site.storageStatePath ?? siteSessionPath(site.id);
	const hasSession = fs.existsSync(sessionFile);
	return {
		id: site.id,
		name: site.name,
		url: site.url,
		...(site.loginUrl ? { loginUrl: site.loginUrl } : {}),
		...(site.email ? { email: site.email } : {}),
		hasPassword: Boolean(site.password),
		...(site.notes ? { notes: site.notes } : {}),
		...(hasSession ? { storageStatePath: sessionFile } : {}),
		hasSession,
		updatedAt: site.updatedAt,
	};
}

export function findSavedSite(idOrNameOrUrl: string): SiteAccess | undefined {
	const needle = idOrNameOrUrl.trim().toLowerCase();
	if (!needle) return undefined;
	const sites = listSavedSites();
	return (
		sites.find((s) => s.id.toLowerCase() === needle) ??
		sites.find((s) => s.name.toLowerCase() === needle) ??
		sites.find((s) => s.url.toLowerCase() === needle || needle.startsWith(s.url.toLowerCase()))
	);
}

export function upsertSavedSite(input: {
	id?: string;
	name: string;
	url: string;
	loginUrl?: string;
	email?: string;
	password?: string;
	notes?: string;
	storageStatePath?: string;
}): SiteAccess {
	const current = listSavedSites();
	const id = input.id?.trim() || slugifySiteId(input.name, input.url);
	const existing = current.find((s) => s.id === id);
	const nextEntry: SiteAccess = {
		id,
		name: input.name.trim() || id,
		url: input.url.trim(),
		...(input.loginUrl?.trim() ? { loginUrl: input.loginUrl.trim() } : {}),
		...(input.email?.trim() ? { email: input.email.trim() } : {}),
		...(input.password !== undefined
			? input.password
				? { password: input.password }
				: existing?.password
					? { password: existing.password }
					: {}
			: existing?.password
				? { password: existing.password }
				: {}),
		...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
		...(input.storageStatePath
			? { storageStatePath: input.storageStatePath }
			: existing?.storageStatePath
				? { storageStatePath: existing.storageStatePath }
				: {}),
		updatedAt: Date.now(),
	};
	const others = current.filter((s) => s.id !== id);
	writeUserConfig({ sites: [nextEntry, ...others] });
	return nextEntry;
}

export function deleteSavedSite(id: string): boolean {
	const current = listSavedSites();
	const next = current.filter((s) => s.id !== id);
	if (next.length === current.length) return false;
	const session = siteSessionPath(id);
	if (fs.existsSync(session)) {
		try {
			fs.rmSync(session, { force: true });
		} catch {
			// ignore
		}
	}
	writeUserConfig({ sites: next });
	return true;
}
