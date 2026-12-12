/**
 * Fish Audio model discovery (`GET https://api.fish.audio/model`) + sample/preview helpers
 * for both `demoreel studio` and the `list_fish_voices` MCP tool.
 */
import { readUserConfig } from "./config.ts";
import { DemoreelError } from "./env.ts";

export interface FishVoiceSample {
	title?: string;
	text?: string;
	audio?: string;
}

export interface FishVoiceModel {
	id: string;
	title: string;
	description: string;
	languages: string[];
	tags: string[];
	author?: string;
	coverImage?: string;
	samples: FishVoiceSample[];
	likeCount?: number;
	taskCount?: number;
	visibility?: string;
}

export interface SearchFishVoicesOptions {
	query?: string;
	language?: string;
	tag?: string;
	self?: boolean;
	pageSize?: number;
	pageNumber?: number;
	apiKey?: string;
	baseUrl?: string;
	fetchImpl?: typeof fetch;
}

export interface SearchFishVoicesResult {
	total: number;
	items: FishVoiceModel[];
}

export function resolveFishApiKey(explicit?: string): string | undefined {
	const cfg = readUserConfig();
	return explicit || process.env.FISH_API_KEY || process.env.FISH_AUDIO_API_KEY || cfg.fishApiKey;
}

export function resolveFishBaseOrigin(explicit?: string): string {
	const cfg = readUserConfig();
	const raw = (explicit || process.env.FISH_BASE_URL || cfg.fishBaseUrl || "https://api.fish.audio").trim().replace(/\/+$/, "");
	return raw.replace(/\/v1(\/tts)?$/i, "");
}

export async function searchFishVoices(opts: SearchFishVoicesOptions = {}): Promise<SearchFishVoicesResult> {
	const apiKey = resolveFishApiKey(opts.apiKey);
	if (!apiKey) {
		throw new DemoreelError(
			"Fish Audio API key is not configured",
			"set FISH_API_KEY or save it in `demoreel studio` (~/.config/demoreel/config.json)",
		);
	}
	const origin = resolveFishBaseOrigin(opts.baseUrl);
	const params = new URLSearchParams();
	params.set("page_size", String(Math.max(1, Math.min(100, opts.pageSize ?? 24))));
	params.set("page_number", String(Math.max(1, opts.pageNumber ?? 1)));
	if (opts.query?.trim()) params.set("title", opts.query.trim());
	if (opts.language?.trim() && opts.language !== "all") params.set("language", opts.language.trim());
	if (opts.tag?.trim()) params.set("tag", opts.tag.trim());
	if (opts.self) params.set("self", "true");

	const fetchFn = opts.fetchImpl ?? globalThis.fetch;
	const res = await fetchFn(`${origin}/model?${params.toString()}`, {
		method: "GET",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			Accept: "application/json",
		},
	});
	if (!res.ok) {
		const body = await res.text().catch(() => "");
		throw new DemoreelError(`Fish Audio /model error (${res.status}): ${body.slice(0, 300)}`);
	}
	const json = (await res.json()) as {
		total?: number;
		items?: Array<Record<string, unknown>>;
	};
	const rawItems = Array.isArray(json.items) ? json.items : [];
	const items: FishVoiceModel[] = rawItems.map((m) => {
		const authorObj = m.author as Record<string, unknown> | undefined;
		const rawSamples = Array.isArray(m.samples) ? (m.samples as Array<Record<string, unknown>>) : [];
		return {
			id: String(m._id ?? m.id ?? ""),
			title: String(m.title ?? "Sin título"),
			description: String(m.description ?? ""),
			languages: Array.isArray(m.languages) ? m.languages.map(String) : [],
			tags: Array.isArray(m.tags) ? m.tags.map(String) : [],
			author: authorObj?.nickname ? String(authorObj.nickname) : authorObj?.name ? String(authorObj.name) : undefined,
			coverImage: typeof m.cover_image === "string" ? m.cover_image : undefined,
			samples: rawSamples.map((s) => ({
				title: typeof s.title === "string" ? s.title : undefined,
				text: typeof s.text === "string" ? s.text : undefined,
				audio: typeof s.audio === "string" ? s.audio : undefined,
			})),
			likeCount: typeof m.like_count === "number" ? m.like_count : undefined,
			taskCount: typeof m.task_count === "number" ? m.task_count : undefined,
			visibility: typeof m.visibility === "string" ? m.visibility : undefined,
		};
	});
	return {
		total: typeof json.total === "number" ? json.total : items.length,
		items: items.filter((i) => i.id.length > 0),
	};
}
