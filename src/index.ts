/** demoreel: scripted product demo videos (videos as code), rendered by OpenScreen's exporter. */
export {
	type DryRunError,
	type DryRunOptions,
	type DryRunResult,
	type RecordOptions,
	type RecordResult,
	type Scenario,
	type ScenarioContext,
	defineScenario,
	dryRunScenario,
	recordScenario,
	resolveStorageState,
} from "./record.ts";
export {
	type ActionOptions,
	applyZoomAnchor,
	type ArrowOptions,
	type BlurOptions,
	type ClickRippleOptions,
	DEFAULT_PACING,
	describeTarget,
	type HighlightOptions,
	type ImageOptions,
	type PacingOptions,
	type PressOptions,
	resolveTarget,
	type SayOptions,
	Scene,
	type SceneClock,
	type Target,
	type TargetSpec,
	type VoiceCueHandle,
	ZOOM_ATTRIBUTE,
	type ZoomOptions as SceneZoomOptions,
} from "./scene.ts";
export {
	buildVoiceVtt,
	chunkVoiceCaptions,
	createFishVoiceSynthesizer,
	createVoiceSynthesizer,
	DEFAULT_VOICE_GAP_MS,
	DEFAULT_VOICE_PAD_MS,
	estimateWordTimings,
	findWordTiming,
	type FishSynthesizerOptions,
	formatDryRunVoiceSummary,
	formatVoiceSummary,
	lintVoiceCues,
	muxVoiceTrack,
	parseWavMetadata,
	type SayDeliveryOptions,
	type SynthesizedCue,
	type VoiceConfig,
	type VoiceFinding,
	VOICE_PROVIDERS,
	type VoiceProviderName,
	type VoiceSynthesizer,
	type WavMetadata,
} from "./voice.ts";
export {
	buildDuckingVolumeExpr,
	buildPlaylistBed,
	MUSIC_PROVIDERS,
	type MusicConfig,
	type MusicInput,
	type MusicProviderName,
	muxAudioTracks,
	type MuxAudioOptions,
	normalizeMusicConfig,
	type ResolvedMusicTrack,
	resolveMusicTrack,
} from "./music.ts";
export {
	defaultSfxCacheDir,
	deriveAutoSfxEvents,
	ensureSfxWavFile,
	isSfxPreset,
	SFX_PRESETS,
	type SfxPresetMeta,
	synthesizeSfxWav,
} from "./sfx.ts";
export { bakeStudioOverlays, probeVideoSize, studioAssetsDir, studioMusicDir } from "./overlays.ts";
export {
	formatCountUpValue,
	parseChartDataString,
	renderChartCardBody,
	renderChartSvg,
	renderMetricCardBody,
	resolveThemeTokens,
	type ThemeTokens,
	wrapOverlayHtmlDoc,
} from "./charts.ts";
export { buildStyledAss, burnCaptionsToVideo, exportVerticalReel, generateYoutubeChapters } from "./captions-export.ts";
export { DEFAULT_ZOOM_OPTIONS, DEPTH_SCALES, deriveZoomRegions, depthForBox, normalizeDepth, type ZoomOptions } from "./zoom.ts";
export { DEFAULT_IDLE_OPTIONS, deriveIdleRegions, idleIntervals, type IdleOptions, sourceToOutputMs } from "./idle.ts";
export {
	arrowAnnotations,
	blurAnnotations,
	buildCursorData,
	buildProject,
	type BuildProjectOptions,
	captionAnnotations,
	DEFAULT_LOOK,
	imageAnnotations,
	keycapAnnotations,
	type KeyHudOptions,
	type KeyHudPosition,
	type LookOptions,
	normalizeSamples,
	type OpenScreenProject,
	type WatermarkOptions,
	type WatermarkPosition,
	writeProject,
} from "./project.ts";
export { exportGif, type GifOptions, type GifResult } from "./gif.ts";
export { buildMarks, type Marks, type MarkPoint, type MarkRegion, type MarkSpan, type MarksInput } from "./marks.ts";
export { stageLayout, type StageLayout } from "./layout.ts";
export { compose, rezoom, readTimeline, type Timeline, TIMELINE_VERSION } from "./compose.ts";
export { type CursorStyle, type RenderOptions, type RenderResult, renderProject, type ValidationResult, validateProject } from "./render.ts";
export { renderProjectVaapi } from "./render-vaapi.ts";
export { contactSheet, extractFrame, findFramesheet, reviewSheet, type SheetOptions, type SheetResult } from "./sheet.ts";
export { createMcpServer, runMcpServer } from "./mcp.ts";
export {
	configDir,
	configFilePath,
	deleteSavedSite,
	findSavedSite,
	listSavedSites,
	maskSecret,
	type PublicSiteAccess,
	readUserConfig,
	sessionsDir,
	type SiteAccess,
	siteSessionPath,
	toPublicSite,
	upsertSavedSite,
	type UserConfig,
	writeUserConfig,
} from "./config.ts";
export { autoLoginSite, fillLoginForm, type LoginFillResult, manualLoginSite, resolveSiteSession, type SiteLoginResult } from "./sites.ts";
export { type FishVoiceModel, type FishVoiceSample, searchFishVoices, type SearchFishVoicesOptions, type SearchFishVoicesResult } from "./fish.ts";
export { type ClipRegistryEntry, emitLiveEvent, type LiveEvent, type LivePhase, type LiveStatus, publishLiveFrame, readClipRegistry, readLiveStatus, readRecentLiveEvents, registerClip, updateLiveStatus } from "./live.ts";
export { mergeClips, type MergeClipsOptions, type MergeClipsResult, mergeVttFiles } from "./merge.ts";
export { startStudio, type StudioOptions, type StudioServer } from "./studio.ts";
export { DemoreelError, detectGpu, type GpuMode, type GpuProbe } from "./env.ts";
export { loadScenario } from "./load.ts";
export type * from "./types.ts";
