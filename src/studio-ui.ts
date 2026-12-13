/**
 * Self-contained HTML/CSS/JS frontend for `demoreel studio`.
 * Obsidian black (#000000 / #0A0A0D) with electric fluor-green (#B6FF00) primary buttons and pure black text.
 */
export function renderStudioHtml(): string {
	return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Demoreel Studio — Live Monitor, Timeline & Fish Audio</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23b6ff00'/%3E%3Cpolygon points='11 8 24 16 11 24' fill='%23000000'/%3E%3C/svg%3E" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  :root {
    --bg: #000000;
    --surface: #09090c;
    --surface-2: #111116;
    --surface-3: #18181f;
    --border: #202029;
    --border-strong: #2e2e3b;
    --text: #f5f5f7;
    --text-dim: #9b9ba8;
    --text-muted: #646473;
    --neon: #b6ff00;
    --neon-hover: #cbff47;
    --neon-dim: rgba(182, 255, 0, 0.12);
    --neon-border: rgba(182, 255, 0, 0.42);
    --neon-glow: 0 0 24px rgba(182, 255, 0, 0.22);
    --ink: #000000;
    --live: #00ff66;
    --danger: #ff3b5c;
    --danger-dim: rgba(255, 59, 92, 0.16);
    --voice: #22d3ee;
    --voice-dim: rgba(34, 211, 238, 0.16);
    --amber: #facc15;
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --font-ui: 'Space Grotesk', system-ui, -apple-system, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  }

  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-ui);
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }

  /* Custom scrollbars */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #262630; border-radius: 999px; }
  ::-webkit-scrollbar-thumb:hover { background: #3b3b4a; }

  .mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

  /* Buttons — tactile press feedback per design-eng rules */
  button {
    font-family: var(--font-ui);
    cursor: pointer;
    border: 1px solid transparent;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: transform 150ms var(--ease-out), background-color 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 180ms ease;
    user-select: none;
  }
  button:active:not(:disabled) { transform: scale(0.97); }
  button:disabled { opacity: 0.42; cursor: not-allowed; }
  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--neon);
    outline-offset: 2px;
  }

  .btn-neon {
    background: var(--neon);
    color: var(--ink);
    font-weight: 700;
    padding: 8px 14px;
    letter-spacing: -0.01em;
    box-shadow: var(--neon-glow);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-neon:hover:not(:disabled) { background: var(--neon-hover); box-shadow: 0 0 28px rgba(182, 255, 0, 0.34); }
  }

  .btn-ghost {
    background: var(--surface-2);
    color: var(--text);
    border-color: var(--border);
    padding: 7px 12px;
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-ghost:hover:not(:disabled) { background: var(--surface-3); border-color: var(--border-strong); }
  }

  .btn-outline-neon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    font-weight: 600;
    border-radius: 8px;
    background: transparent;
    color: var(--neon);
    border: 1px solid var(--neon-border);
    padding: 6px 11px;
    white-space: nowrap;
    flex-shrink: 0;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-outline-neon:hover:not(:disabled) { background: var(--neon); color: var(--ink); }
  }

  .btn-icon {
    width: 30px;
    height: 30px;
    padding: 0;
    background: var(--surface-2);
    color: var(--text-dim);
    border-color: var(--border);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-icon:hover:not(:disabled) { color: var(--neon); border-color: var(--neon-border); }
  }

  .btn-sm { padding: 5px 10px; font-size: 11.5px; border-radius: 6px; white-space: nowrap; flex-shrink: 0; }

  /* Inputs */
  input[type="range"] { accent-color: var(--neon); width: 100%; cursor: pointer; }
  input[type="text"], input[type="password"], input[type="number"], select, textarea {
    background: #050507;
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 11px;
    font-family: var(--font-ui);
    font-size: 13px;
    transition: border-color 140ms ease, background-color 140ms ease;
  }
  input:hover, select:hover, textarea:hover { border-color: var(--border-strong); }
  input:focus, select:focus, textarea:focus { border-color: var(--neon); background: #000000; outline: none; }

  /* App shell */
  .app {
    display: grid;
    grid-template-rows: 56px 1fr;
    height: 100vh;
    width: 100vw;
  }

  /* Topbar */
  .topbar {
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    gap: 14px;
    z-index: 20;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 14px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .brand-mark {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: var(--neon);
    color: var(--ink);
    display: grid;
    place-items: center;
    box-shadow: var(--neon-glow);
  }
  .brand small {
    font-size: 10px;
    color: var(--neon);
    font-family: var(--font-mono);
    letter-spacing: 0.08em;
    padding: 2px 6px;
    border: 1px solid var(--neon-border);
    border-radius: 4px;
    background: var(--neon-dim);
  }

  .nav-tabs {
    display: flex;
    background: var(--surface);
    border: 1px solid var(--border);
    padding: 3px;
    border-radius: 10px;
    gap: 3px;
  }
  .nav-tab {
    background: transparent;
    color: var(--text-dim);
    border: none;
    padding: 6px 14px;
    border-radius: 7px;
    font-size: 12.5px;
    font-weight: 600;
  }
  .nav-tab.active {
    background: var(--neon);
    color: var(--ink);
    font-weight: 700;
  }
  @media (hover: hover) and (pointer: fine) {
    .nav-tab:not(.active):hover { color: var(--text); background: var(--surface-2); }
  }

  .status-strip {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .live-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 11px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font-size: 11.5px;
    font-family: var(--font-mono);
    color: var(--text-dim);
    max-width: 340px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .live-pill.busy {
    border-color: var(--neon-border);
    background: var(--neon-dim);
    color: var(--neon);
  }
  .live-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--text-muted);
    flex-shrink: 0;
  }
  .live-pill.busy .live-dot {
    background: var(--neon);
    box-shadow: 0 0 10px var(--neon);
    animation: pulse 1.1s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.8); }
  }

  .chip-voice {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 8px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font-size: 11.5px;
    color: var(--text-dim);
    max-width: 210px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip-voice strong { color: var(--neon); font-weight: 600; }

  .api-badge {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-dim);
  }
  .api-badge.ok {
    background: var(--neon);
    color: var(--ink);
    border-color: var(--neon);
  }
  .api-badge.warn {
    background: rgba(250, 204, 21, 0.14);
    color: var(--amber);
    border-color: rgba(250, 204, 21, 0.4);
  }

  /* Views */
  .view { display: none; height: 100%; overflow: hidden; }
  .view.active { display: grid; }

  /* STUDIO VIEW */
  #view-studio {
    grid-template-columns: 276px 1fr 332px;
    grid-template-rows: 1fr 224px;
    background: var(--bg);
  }

  /* Left Clips Rail */
  .clips-rail {
    grid-row: 1 / 3;
    background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .panel-header {
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }
  .panel-title {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--text-dim);
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .count-pill {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--neon);
    color: var(--ink);
  }

  .clips-list {
    flex: 1;
    overflow-y: auto;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .clip-card {
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 9px;
    cursor: pointer;
    transition: border-color 140ms ease, background-color 140ms ease, transform 140ms var(--ease-out);
  }
  .clip-card:hover { border-color: var(--border-strong); background: var(--surface-3); }
  .clip-card.selected {
    border-color: var(--neon);
    background: rgba(182, 255, 0, 0.06);
    box-shadow: inset 0 0 0 1px rgba(182, 255, 0, 0.25);
  }
  .clip-top {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .clip-check {
    width: 16px;
    height: 16px;
    accent-color: var(--neon);
    cursor: pointer;
    flex-shrink: 0;
  }
  .clip-name {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  .clip-badge-merged {
    font-family: var(--font-mono);
    font-size: 9.5px;
    font-weight: 700;
    padding: 2px 5px;
    border-radius: 4px;
    background: var(--neon);
    color: var(--ink);
    flex-shrink: 0;
  }
  .clip-thumb {
    width: 100%;
    height: 74px;
    border-radius: 6px;
    background: #040406;
    border: 1px solid #1b1b22;
    overflow: hidden;
    position: relative;
    margin-bottom: 7px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    font-size: 11px;
    font-family: var(--font-mono);
  }
  .clip-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .clip-dur {
    position: absolute;
    right: 6px;
    bottom: 5px;
    background: rgba(0, 0, 0, 0.85);
    color: var(--neon);
    border: 1px solid var(--neon-border);
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 10px;
    font-family: var(--font-mono);
    font-weight: 700;
  }
  .clip-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 10.5px;
    font-family: var(--font-mono);
    color: var(--text-dim);
  }
  .clip-actions {
    display: flex;
    gap: 3px;
  }
  .clip-mini-btn {
    width: 22px;
    height: 22px;
    padding: 0;
    font-size: 11px;
    border-radius: 5px;
    background: #08080b;
    color: var(--text-dim);
    border: 1px solid var(--border);
  }
  .clip-mini-btn:hover { color: var(--neon); border-color: var(--neon-border); }

  .merge-dock {
    padding: 11px 12px;
    border-top: 1px solid var(--border);
    background: #050507;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }
  .merge-row { display: flex; gap: 6px; }
  .merge-row input { flex: 1; min-width: 0; padding: 6px 9px; font-size: 12px; }

  /* Center Cinema Stage */
  .stage-wrap {
    grid-column: 2;
    grid-row: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: radial-gradient(circle at 50% 0%, rgba(182, 255, 0, 0.055), transparent 55%), #000000;
  }
  .stage-toolbar {
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid var(--border);
    background: rgba(9, 9, 12, 0.9);
  }
  .mode-pills {
    display: flex;
    gap: 4px;
    background: #050507;
    padding: 3px;
    border-radius: 8px;
    border: 1px solid var(--border);
  }
  .mode-pill {
    padding: 5px 10px;
    font-size: 11.5px;
    border-radius: 6px;
    background: transparent;
    color: var(--text-dim);
  }
  .mode-pill.active {
    background: var(--neon);
    color: var(--ink);
    font-weight: 700;
  }
  .stage-canvas {
    flex: 1;
    min-height: 0;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
  }
  .player-frame {
    position: relative;
    width: 100%;
    height: 100%;
    max-width: 1120px;
    background: #040406;
    border: 1px solid var(--border);
    border-radius: 14px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
  }
  .player-frame.live-active {
    border-color: var(--neon);
    box-shadow: 0 0 0 1px rgba(182, 255, 0, 0.35), 0 24px 60px rgba(0, 0, 0, 0.85);
  }
  .player-frame video, .player-frame img.stage-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #000;
  }

  /* Live HUD overlay inside stage */
  .live-hud {
    position: absolute;
    inset: 14px 14px auto 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
    gap: 10px;
  }
  .hud-tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: rgba(0, 0, 0, 0.84);
    border: 1px solid var(--neon-border);
    color: var(--neon);
    padding: 6px 11px;
    border-radius: 8px;
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 600;
    backdrop-filter: blur(8px);
  }
  .hud-progress-bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 4px;
    background: rgba(255, 255, 255, 0.08);
  }
  .hud-progress-fill {
    height: 100%;
    background: var(--neon);
    box-shadow: 0 0 14px var(--neon);
    width: 0%;
    transition: width 220ms var(--ease-out);
  }

  .subtitle-overlay {
    position: absolute;
    left: 50%;
    bottom: 22px;
    transform: translateX(-50%);
    max-width: 82%;
    padding: 7px 14px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.86);
    border: 1px solid rgba(182, 255, 0, 0.35);
    color: #ffffff;
    font-size: 14px;
    font-weight: 500;
    text-align: center;
    line-height: 1.35;
    pointer-events: none;
    display: none;
  }

  .empty-stage {
    text-align: center;
    max-width: 440px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .empty-stage h2 { margin: 0; font-size: 18px; letter-spacing: -0.02em; }
  .empty-stage p { margin: 0; font-size: 13px; color: var(--text-dim); line-height: 1.55; }
  .empty-badge {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background: var(--neon-dim);
    border: 1px solid var(--neon-border);
    color: var(--neon);
    display: grid;
    place-items: center;
  }

  /* Playback transport bar */
  .transport {
    padding: 8px 16px;
    border-top: 1px solid var(--border);
    background: var(--surface);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .transport-left, .transport-right { display: flex; align-items: center; gap: 8px; }
  .timecode {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--neon);
    background: #050507;
    border: 1px solid var(--border);
    padding: 4px 9px;
    border-radius: 6px;
  }

  /* Right Inspector + Live Log */
  .inspector {
    grid-column: 3;
    grid-row: 1 / 3;
    background: var(--surface);
    border-left: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .inspector-section {
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .field-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
  }
  .field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .field label {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--text-dim);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .field input, .field select { padding: 6px 8px; font-size: 12px; width: 100%; min-width: 0; }
  .toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: var(--text-dim);
    padding: 3px 0;
  }
  .toggle-row input { accent-color: var(--neon); width: 15px; height: 15px; cursor: pointer; }

  .events-wrap {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .events-list {
    flex: 1;
    overflow-y: auto;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 11px;
  }
  .ev-item {
    padding: 7px 9px;
    border-radius: 7px;
    background: #060609;
    border: 1px solid #1a1a22;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .ev-item.phase-recording { border-left: 2px solid var(--live); }
  .ev-item.phase-rendering, .ev-item.phase-composing { border-left: 2px solid var(--neon); }
  .ev-item.phase-merging { border-left: 2px solid var(--voice); }
  .ev-item.phase-error { border-left: 2px solid var(--danger); }
  .ev-top {
    display: flex;
    justify-content: space-between;
    color: var(--text-muted);
    font-size: 10px;
  }
  .ev-kind { color: var(--neon); font-weight: 700; text-transform: uppercase; }
  .ev-msg { color: var(--text); word-break: break-word; line-height: 1.35; }

  /* Inspector Sub-Tabs (Voz / Audio / Overlays / Zoom) */
  .insp-tabs {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 3px;
    padding: 8px 8px;
    border-bottom: 1px solid var(--border);
    background: #07070b;
    flex-shrink: 0;
  }
  .insp-tab {
    background: transparent;
    border: 1px solid #1e1e26;
    color: var(--text-dim);
    border-radius: 7px;
    padding: 6px 2px;
    font-size: 10.5px;
    font-weight: 700;
    cursor: pointer;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .insp-tab:hover { border-color: #343442; color: var(--text); }
  .insp-tab.active {
    background: var(--neon);
    color: #050507;
    border-color: var(--neon);
  }
  .insp-pane {
    display: none;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 12px 14px;
    flex-direction: column;
    gap: 10px;
  }
  .insp-pane.active { display: flex; }
  .insp-pane textarea {
    width: 100%;
    min-height: 82px;
    resize: vertical;
    background: #060609;
    border: 1px solid #242430;
    color: var(--text);
    border-radius: 8px;
    padding: 8px 10px;
    font-family: inherit;
    font-size: 12.5px;
    line-height: 1.45;
  }
  .insp-pane textarea:focus { outline: none; border-color: var(--neon); }
  .mini-card {
    background: #07070b;
    border: 1px solid #1d1d26;
    border-radius: 9px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .mini-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 11.5px;
  }
  .pill-list {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .sfx-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 999px;
    background: #0b0b10;
    border: 1px solid #242432;
    color: var(--text);
    font-size: 11px;
    cursor: pointer;
  }
  .sfx-pill:hover { border-color: var(--neon); color: var(--neon); }
  .warn-banner {
    padding: 7px 9px;
    border-radius: 7px;
    background: rgba(245, 158, 11, 0.14);
    border: 1px solid rgba(245, 158, 11, 0.45);
    color: #fcd34d;
    font-size: 11px;
    line-height: 1.4;
  }
  .block-voice { cursor: pointer; }
  .block-voice.selected {
    outline: 2px solid var(--neon);
    outline-offset: 1px;
    background: rgba(182, 255, 0, 0.25) !important;
    color: #fff !important;
  }
  .block-overlay {
    position: absolute;
    top: 3px;
    bottom: 3px;
    border-radius: 5px;
    background: rgba(236, 72, 153, 0.26);
    border: 1px solid rgba(244, 114, 182, 0.8);
    color: #fbcfe8;
    font-size: 10px;
    font-weight: 700;
    padding: 0 6px;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: nowrap;
    cursor: pointer;
  }
  .block-overlay.kind-metric {
    background: rgba(182, 255, 0, 0.22);
    border-color: var(--neon);
    color: var(--neon);
  }
  .block-overlay.kind-chart {
    background: rgba(56, 189, 248, 0.22);
    border-color: #38bdf8;
    color: #bae6fd;
  }
  .block-music {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 0;
    right: 0;
    border-radius: 4px;
    background: repeating-linear-gradient(90deg, rgba(16,185,129,0.22) 0 18px, rgba(16,185,129,0.09) 18px 24px);
    border: 1px solid rgba(16, 185, 129, 0.55);
    color: #6ee7b7;
    font-size: 10px;
    font-weight: 600;
    padding: 0 8px;
    display: flex;
    align-items: center;
    pointer-events: none;
  }
  .pin-sfx {
    position: absolute;
    top: 2px;
    bottom: 2px;
    width: 8px;
    margin-left: -4px;
    border-radius: 4px;
    background: #fbbf24;
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.7);
    cursor: pointer;
  }

  /* Live Overlay Preview Stage above <video> */
  .overlay-preview-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 6;
  }
  .ov-live-item {
    position: absolute;
    box-sizing: border-box;
    will-change: transform, opacity;
    pointer-events: auto;
    cursor: grab;
    user-select: none;
  }
  .ov-live-item:hover {
    outline: 1.5px dashed rgba(182, 255, 0, 0.72);
    outline-offset: 2px;
  }
  .ov-live-item.dragging {
    cursor: grabbing;
    outline: 2px solid var(--neon);
    outline-offset: 2px;
  }
  .ov-drag-badge {
    position: absolute;
    top: -22px;
    left: 0;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--neon);
    color: #050507;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    pointer-events: none;
    white-space: nowrap;
  }
  @keyframes ovPop { 0% { opacity: 0; transform: scale(0.76) translateY(14px); } 70% { opacity: 1; transform: scale(1.03) translateY(-2px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }
  @keyframes ovSlideUp { 0% { opacity: 0; transform: translateY(36px); } 100% { opacity: 1; transform: translateY(0); } }
  @keyframes ovSlideLeft { 0% { opacity: 0; transform: translateX(48px); } 100% { opacity: 1; transform: translateX(0); } }
  @keyframes ovSlideRight { 0% { opacity: 0; transform: translateX(-48px); } 100% { opacity: 1; transform: translateX(0); } }
  @keyframes ovFade { 0% { opacity: 0; } 100% { opacity: 1; } }
  @keyframes ovFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
  .ov-fx-pop, .ov-fx-zoom { animation: ovPop 0.36s cubic-bezier(0.22,1,0.36,1) both; }
  .ov-fx-slide-up { animation: ovSlideUp 0.35s cubic-bezier(0.22,1,0.36,1) both; }
  .ov-fx-slide-left { animation: ovSlideLeft 0.35s cubic-bezier(0.22,1,0.36,1) both; }
  .ov-fx-slide-right { animation: ovSlideRight 0.35s cubic-bezier(0.22,1,0.36,1) both; }
  .ov-fx-fade { animation: ovFade 0.32s ease both; }
  .ov-fx-float { animation: ovSlideUp 0.34s ease both, ovFloat 2.4s ease-in-out 0.34s infinite; }

  /* Bottom Multi-Track Timeline (Tella-style) */
  .timeline-dock {
    grid-column: 2;
    grid-row: 2;
    background: #060608;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .timeline-head {
    padding: 7px 14px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: var(--surface);
  }
  .legend {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 11px;
    color: var(--text-dim);
  }
  .legend span { display: inline-flex; align-items: center; gap: 5px; }
  .dot { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }

  .tracks-area {
    flex: 1;
    position: relative;
    overflow-y: auto;
    padding: 8px 14px 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .ruler {
    height: 18px;
    position: relative;
    border-bottom: 1px solid #1b1b22;
    cursor: pointer;
    margin-left: 78px;
  }
  .ruler-tick {
    position: absolute;
    top: 0;
    font-family: var(--font-mono);
    font-size: 9.5px;
    color: var(--text-muted);
    transform: translateX(-50%);
    pointer-events: none;
  }
  .track-row {
    display: grid;
    grid-template-columns: 78px 1fr;
    align-items: center;
    gap: 8px;
    height: 28px;
  }
  .track-label {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .track-lane {
    position: relative;
    height: 26px;
    background: #0d0d12;
    border: 1px solid #1a1a23;
    border-radius: 6px;
    overflow: hidden;
    cursor: pointer;
  }
  .block-zoom {
    position: absolute;
    top: 3px;
    bottom: 3px;
    background: var(--neon);
    color: var(--ink);
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    padding: 0 5px;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: nowrap;
    cursor: pointer;
  }
  .block-trim {
    position: absolute;
    top: 3px;
    bottom: 3px;
    background: repeating-linear-gradient(
      -45deg,
      rgba(255, 59, 92, 0.35),
      rgba(255, 59, 92, 0.35) 5px,
      rgba(255, 59, 92, 0.14) 5px,
      rgba(255, 59, 92, 0.14) 10px
    );
    border: 1px solid rgba(255, 59, 92, 0.7);
    color: #ffd0d9;
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 9.5px;
    padding: 0 5px;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: nowrap;
  }
  .block-voice {
    position: absolute;
    top: 3px;
    bottom: 3px;
    background: var(--voice-dim);
    border: 1px solid rgba(34, 211, 238, 0.6);
    color: #a5f3fc;
    border-radius: 4px;
    font-size: 10px;
    padding: 0 6px;
    display: flex;
    align-items: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pin-action {
    position: absolute;
    top: 50%;
    width: 8px;
    height: 8px;
    margin-top: -4px;
    margin-left: -4px;
    border-radius: 50%;
    background: #ffffff;
    border: 1.5px solid var(--neon);
    cursor: pointer;
  }
  .playhead {
    position: absolute;
    top: 8px;
    bottom: 8px;
    width: 2px;
    background: var(--neon);
    box-shadow: 0 0 10px var(--neon);
    pointer-events: none;
    z-index: 5;
    left: 92px;
  }

  /* FISH AUDIO VOICES VIEW */
  #view-voices {
    grid-template-rows: auto 1fr;
    background: var(--bg);
    overflow: hidden;
  }
  .voices-toolbar {
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .voices-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .search-input {
    flex: 1;
    min-width: 240px;
    padding: 10px 14px;
    font-size: 13.5px;
  }
  .filter-pills { display: flex; gap: 6px; flex-wrap: wrap; }
  .filter-pill {
    padding: 7px 12px;
    border-radius: 999px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-dim);
    font-size: 12px;
  }
  .filter-pill.active {
    background: var(--neon);
    color: var(--ink);
    border-color: var(--neon);
    font-weight: 700;
  }
  .preview-phrase-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #050507;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 8px 12px;
  }
  .preview-phrase-bar span {
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--neon);
    font-weight: 700;
    white-space: nowrap;
  }
  .preview-phrase-bar input {
    flex: 1;
    border: none;
    background: transparent;
    padding: 4px;
    font-size: 13px;
  }

  .voices-grid-wrap {
    overflow-y: auto;
    padding: 20px 24px 36px;
  }
  .voices-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
    gap: 14px;
    max-width: 1480px;
    margin: 0 auto;
  }
  .voice-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    transition: border-color 150ms ease, transform 160ms var(--ease-out);
  }
  @media (hover: hover) and (pointer: fine) {
    .voice-card:hover { border-color: var(--border-strong); transform: translateY(-1px); }
  }
  .voice-card.active-voice {
    border-color: var(--neon);
    box-shadow: 0 0 0 1px rgba(182, 255, 0, 0.28);
    background: rgba(182, 255, 0, 0.04);
  }
  .voice-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .voice-title { font-size: 14.5px; font-weight: 700; color: var(--text); margin: 0; }
  .voice-author { font-size: 11.5px; color: var(--text-muted); margin-top: 2px; }
  .voice-desc {
    font-size: 12px;
    color: var(--text-dim);
    line-height: 1.45;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-height: 34px;
  }
  .voice-tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .v-tag {
    font-family: var(--font-mono);
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-dim);
  }
  .v-tag.lang { color: var(--neon); border-color: var(--neon-border); background: var(--neon-dim); }
  .voice-id {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--text-muted);
    background: #050507;
    padding: 4px 7px;
    border-radius: 5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .voice-actions {
    display: flex;
    gap: 7px;
    margin-top: auto;
    padding-top: 4px;
  }
  .voice-actions .btn-neon { flex: 1; padding: 7px 10px; font-size: 12px; }

  /* SITES & CREDENTIALS VAULT VIEW */
  #view-sites {
    grid-template-columns: 380px 1fr;
    background: var(--bg);
    overflow: hidden;
  }
  .sites-form-panel {
    background: var(--surface);
    border-right: 1px solid var(--border);
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .sites-form-panel h2 { margin: 0; font-size: 16.5px; letter-spacing: -0.02em; }
  .sites-form-panel p { margin: 3px 0 0; font-size: 12.5px; color: var(--text-dim); line-height: 1.5; }
  .sites-list-panel {
    overflow-y: auto;
    padding: 20px 24px 36px;
  }
  .sites-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 14px;
    max-width: 1200px;
  }
  .site-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    transition: border-color 150ms ease;
  }
  .site-card.has-session { border-color: var(--neon-border); }
  .site-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .site-name { margin: 0; font-size: 15px; font-weight: 700; color: var(--text); }
  .site-url {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--neon);
    text-decoration: none;
    word-break: break-all;
  }
  .site-url:hover { text-decoration: underline; }
  .site-creds {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-dim);
  }
  .site-notes {
    font-size: 12px;
    color: var(--text-dim);
    background: #060609;
    border: 1px solid #1b1b22;
    border-radius: 7px;
    padding: 7px 9px;
    line-height: 1.4;
  }
  .site-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: auto; padding-top: 4px; }
  .badge-session {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: 5px;
    white-space: nowrap;
  }
  .badge-session.ok { background: var(--neon); color: var(--ink); }
  .badge-session.no { background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--border); }

  /* SETTINGS VIEW */
  #view-settings {
    place-items: start center;
    overflow-y: auto;
    padding: 28px 24px;
    background: var(--bg);
  }
  .settings-card {
    width: 100%;
    max-width: 720px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .settings-card h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
  .settings-card p { margin: 4px 0 0; font-size: 13px; color: var(--text-dim); line-height: 1.5; }
  .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .settings-full { grid-column: 1 / -1; }
  .key-row { display: flex; gap: 8px; }
  .key-row input { flex: 1; font-family: var(--font-mono); }
  .info-box {
    background: #050507;
    border: 1px solid var(--border);
    border-left: 3px solid var(--neon);
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 12px;
    color: var(--text-dim);
    line-height: 1.55;
  }
  .info-box code {
    font-family: var(--font-mono);
    color: var(--neon);
    background: var(--neon-dim);
    padding: 1px 5px;
    border-radius: 4px;
  }

  /* Toast */
  .toast {
    position: fixed;
    right: 18px;
    bottom: 18px;
    background: var(--neon);
    color: var(--ink);
    font-weight: 700;
    font-size: 12.5px;
    padding: 10px 16px;
    border-radius: 10px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65), var(--neon-glow);
    transform: translateY(16px) scale(0.96);
    opacity: 0;
    pointer-events: none;
    transition: transform 200ms var(--ease-out), opacity 180ms ease;
    z-index: 999;
  }
  .toast.show { transform: translateY(0) scale(1); opacity: 1; }
  .toast.error { background: var(--danger); color: #ffffff; box-shadow: 0 12px 32px rgba(255, 59, 92, 0.35); }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
  }
</style>
</head>
<body>
<div class="app">
  <!-- TOPBAR -->
  <header class="topbar">
    <div class="brand">
      <div class="brand-mark" aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="5 3 19 12 5 21 5 3" fill="currentColor"></polygon>
        </svg>
      </div>
      <span>Demoreel Studio</span>
      <small>LIVE MCP</small>
    </div>

    <nav class="nav-tabs" role="tablist">
      <button class="nav-tab active" data-tab="studio" role="tab">Studio &amp; Timeline</button>
      <button class="nav-tab" data-tab="sites" role="tab">Sitios &amp; Accesos</button>
      <button class="nav-tab" data-tab="voices" role="tab">Voces Fish Audio</button>
      <button class="nav-tab" data-tab="settings" role="tab">API Key &amp; Config</button>
    </nav>

    <div class="status-strip">
      <div class="live-pill" id="live-pill" title="Estado en vivo del agente MCP">
        <span class="live-dot"></span>
        <span id="live-pill-text">IDLE · Esperando agente</span>
      </div>
      <button class="chip-voice" id="btn-active-voice" title="Cambiar voz de Fish Audio">
        <span>Voz:</span>
        <strong id="header-voice-name">Sin elegir</strong>
      </button>
      <span class="api-badge warn" id="api-badge">FISH KEY?</span>
    </div>
  </header>

  <!-- VIEW 1: STUDIO & LIVE TIMELINE -->
  <main id="view-studio" class="view active">
    <!-- Left Clips Rail -->
    <aside class="clips-rail">
      <div class="panel-header">
        <span class="panel-title">Clips <span class="count-pill" id="clips-count">0</span></span>
        <div style="display:flex;gap:5px;">
          <button class="btn-icon" id="btn-select-all" title="Seleccionar todos">✓</button>
          <button class="btn-icon" id="btn-refresh" title="Actualizar clips">↻</button>
        </div>
      </div>

      <div class="clips-list" id="clips-list"></div>

      <div class="merge-dock">
        <div class="merge-row">
          <input type="text" id="merge-name" placeholder="Nombre final (ej. franco-donati)" value="franco-donati-demo" />
        </div>
        <div class="merge-row">
          <button class="btn-ghost btn-sm" id="btn-play-seq" style="flex:1;">▶ Ver secuencia</button>
          <button class="btn-neon btn-sm" id="btn-merge" style="flex:1.3;">⚡ Unificar clips</button>
        </div>
      </div>
    </aside>

    <!-- Center Stage -->
    <section class="stage-wrap">
      <div class="stage-toolbar">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <strong id="stage-title" style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Monitor en vivo</strong>
          <span class="mono" id="stage-meta" style="font-size:11px;color:var(--text-muted);"></span>
        </div>
        <div class="mode-pills">
          <button class="mode-pill active" data-stage="live">● En Vivo</button>
          <button class="mode-pill" data-stage="final">Video Final</button>
          <button class="mode-pill" data-stage="raw">Captura Cruda</button>
          <button class="mode-pill" data-stage="sheet">Contact Sheet</button>
        </div>
      </div>

      <div class="stage-canvas">
        <div class="player-frame" id="player-frame">
          <div class="empty-stage" id="empty-stage">
            <div class="empty-badge">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <circle cx="12" cy="12" r="9"></circle>
                <circle cx="12" cy="12" r="3" fill="currentColor"></circle>
              </svg>
            </div>
            <h2>Listo para grabar con tu agente</h2>
            <p>Pedile a <strong>Antigravity, OpenCode, Claude Code o Grok</strong> que grabe un módulo con el MCP de <code>demoreel</code>. Vas a ver la pantalla en vivo acá mientras hace clics, zooms, recortes y unifica los clips.</p>
            <div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;justify-content:center;">
              <button class="btn-neon" id="btn-empty-voices">Elegir voz Fish Audio</button>
              <button class="btn-outline-neon" id="btn-empty-sites">Sitios &amp; Accesos</button>
              <button class="btn-ghost" id="btn-empty-settings">Configurar API Key</button>
            </div>
          </div>

          <img id="live-img" class="stage-img" alt="Vista en vivo" style="display:none;" />
          <img id="sheet-img" class="stage-img" alt="Contact sheet" style="display:none;" />
          <video id="video-player" playsinline preload="metadata" style="display:none;"></video>
          <div class="overlay-preview-layer" id="overlay-preview-layer"></div>

          <div class="subtitle-overlay" id="subtitle-overlay"></div>

          <div class="live-hud" id="live-hud" style="display:none;">
            <div class="hud-tag" id="hud-phase">● REC</div>
            <div class="hud-tag" id="hud-action">Esperando acción...</div>
          </div>
          <div class="hud-progress-bar" id="hud-progress-bar" style="display:none;">
            <div class="hud-progress-fill" id="hud-progress-fill"></div>
          </div>
        </div>
      </div>

      <div class="transport">
        <div class="transport-left">
          <button class="btn-neon btn-sm" id="btn-play">▶ Reproducir</button>
          <button class="btn-ghost btn-sm mono" id="btn-back">-5s</button>
          <button class="btn-ghost btn-sm mono" id="btn-fwd">+5s</button>
          <span class="timecode" id="timecode">00:00.0 / 00:00.0</span>
        </div>
        <div class="transport-right">
          <select id="playback-rate" style="padding:4px 8px;font-size:11.5px;" class="mono">
            <option value="0.75">0.75×</option>
            <option value="1" selected>1.0×</option>
            <option value="1.25">1.25×</option>
            <option value="1.5">1.5×</option>
            <option value="2">2.0×</option>
          </select>
          <button class="btn-ghost btn-sm" id="btn-toggle-subs">CC Subtítulos</button>
        </div>
      </div>
    </section>

    <!-- Bottom Multi-Track Timeline -->
    <section class="timeline-dock">
      <div class="timeline-head">
        <span class="panel-title">Timeline interactivo</span>
        <div class="legend">
          <span><i class="dot" style="background:var(--neon);"></i>Zooms</span>
          <span><i class="dot" style="background:var(--voice);"></i>Voz (clic para editar)</span>
          <span><i class="dot" style="background:#f472b6;"></i>Overlays / KPIs</span>
          <span><i class="dot" style="background:#10b981;"></i>Música</span>
          <span><i class="dot" style="background:#fbbf24;"></i>SFX</span>
        </div>
      </div>
      <div class="tracks-area" id="tracks-area">
        <div class="playhead" id="playhead"></div>
        <div class="ruler" id="ruler"></div>
        <div class="track-row">
          <span class="track-label">Zooms</span>
          <div class="track-lane" id="lane-zooms"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Voz</span>
          <div class="track-lane" id="lane-voice"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Overlays</span>
          <div class="track-lane" id="lane-overlays"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Música/SFX</span>
          <div class="track-lane" id="lane-audio"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Acciones</span>
          <div class="track-lane" id="lane-actions"></div>
        </div>
        <div class="track-row" style="display:none;">
          <span class="track-label">Recortes</span>
          <div class="track-lane" id="lane-trims"></div>
        </div>
      </div>
    </section>

    <!-- Right Inspector & Live Console (5 Studio Tabs) -->
    <aside class="inspector">
      <div class="insp-tabs">
        <button class="insp-tab active" data-insp="voice">🎙️ Voz</button>
        <button class="insp-tab" data-insp="audio">🎵 Audio</button>
        <button class="insp-tab" data-insp="overlays">✨ Gráficos</button>
        <button class="insp-tab" data-insp="zoom">🎯 Zoom</button>
        <button class="insp-tab" data-insp="export">📤 Export</button>
      </div>

      <!-- TAB 1: VOICE CUE EDITOR -->
      <div class="insp-pane active" id="insp-voice">
        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:12px;">Editor de Voz en Timeline</strong>
            <button class="btn-outline-neon btn-sm" id="btn-voice-new">+ Nueva voz</button>
          </div>
          <div id="voice-cue-badge" style="font-size:11px;color:var(--text-muted);">Hacé clic en un bloque de Voz en el timeline para editar su texto y regenerarlo al instante.</div>
          <div class="field">
            <label for="vc-text">Texto de la narración</label>
            <textarea id="vc-text" placeholder="Seleccioná un bloque de voz o creá uno nuevo en el playhead..."></textarea>
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="vc-start">Inicio (seg)</label>
              <input type="number" id="vc-start" step="0.1" min="0" value="0" />
            </div>
            <div class="field">
              <label for="vc-speed">Velocidad</label>
              <input type="number" id="vc-speed" step="0.05" min="0.6" max="1.8" value="1.08" />
            </div>
          </div>
          <div id="vc-overlap-warn" class="warn-banner" style="display:none;"></div>
          <div style="display:flex;gap:6px;">
            <button class="btn-neon" id="btn-voice-save" style="flex:1;" disabled>⚡ Regenerar y Aplicar (2s)</button>
            <button class="btn-ghost btn-sm" id="btn-voice-del" title="Eliminar cue" disabled>🗑</button>
          </div>
        </div>
        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:11.5px;color:var(--text-dim);">Cues del clip (<span id="vc-count">0</span>)</strong>
          </div>
          <div id="vc-list" style="display:flex;flex-direction:column;gap:5px;max-height:240px;overflow-y:auto;"></div>
        </div>
      </div>

      <!-- TAB 2: MULTI-TRACK MUSIC + AUTO-DUCKING + SFX -->
      <div class="insp-pane" id="insp-audio">
        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:12px;">Música de fondo (Playlist)</strong>
            <label class="btn-outline-neon btn-sm" style="cursor:pointer;">
              + Subir MP3/WAV
              <input type="file" id="music-upload-input" accept="audio/*" style="display:none;" />
            </label>
          </div>
          <div style="font-size:11px;color:var(--text-muted);">Agregá 1 o varias pistas. Si el video es más largo, toda la playlist se repite en loop automáticamente.</div>
          <div id="music-playlist" style="display:flex;flex-direction:column;gap:5px;"></div>
          <div class="field-grid">
            <div class="field">
              <label for="mus-vol">Volumen base (<span id="mus-vol-val">20%</span>)</label>
              <input type="range" id="mus-vol" min="0.02" max="0.8" step="0.02" value="0.20" />
            </div>
            <div class="field">
              <label for="mus-duck">Al hablar (<span id="mus-duck-val">25%</span>)</label>
              <input type="range" id="mus-duck" min="0.05" max="1" step="0.05" value="0.25" />
            </div>
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="mus-crossfade">Crossfade (ms)</label>
              <input type="number" id="mus-crossfade" step="200" min="0" max="4000" value="1200" />
            </div>
            <label class="toggle-row" style="align-self:end;padding-bottom:6px;">
              <span>Repetir loop</span>
              <input type="checkbox" id="mus-loop" checked />
            </label>
          </div>
          <div style="font-size:10.5px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;margin-top:2px;">Biblioteca guardada</div>
          <div id="music-library-list" style="display:flex;flex-direction:column;gap:4px;max-height:110px;overflow-y:auto;"></div>
        </div>

        <div class="mini-card">
          <strong style="font-size:12px;">Efectos de sonido (SFX)</strong>
          <label class="toggle-row"><span>Whoosh suave en zooms</span><input type="checkbox" id="sfx-auto-zoom" /></label>
          <label class="toggle-row"><span>Pop al aparecer imágenes</span><input type="checkbox" id="sfx-auto-image" checked /></label>
          <label class="toggle-row"><span>Chime al mostrar métricas</span><input type="checkbox" id="sfx-auto-metric" checked /></label>
          <label class="toggle-row"><span>Clic táctil en acciones</span><input type="checkbox" id="sfx-auto-click" /></label>
          <div style="font-size:10.5px;color:var(--text-dim);margin-top:2px;">Escuchar / insertar SFX en playhead:</div>
          <div class="pill-list" id="sfx-preset-pills"></div>
          <div id="sfx-manual-list" style="display:flex;flex-direction:column;gap:4px;max-height:90px;overflow-y:auto;"></div>
        </div>

        <button class="btn-neon" id="btn-audio-apply" disabled>⚡ Aplicar Música &amp; SFX (2s)</button>
      </div>

      <!-- TAB 3: ANIMATED KPI METRICS, MINIMALIST CHARTS & IMAGES -->
      <div class="insp-pane" id="insp-overlays">
        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:12px;">Crear Elemento</strong>
            <div style="display:flex;gap:3px;">
              <button class="btn-neon btn-sm" id="btn-ov-mode-metric">📊 KPI</button>
              <button class="btn-ghost btn-sm" id="btn-ov-mode-chart">📈 Gráfico</button>
              <button class="btn-ghost btn-sm" id="btn-ov-mode-image">🖼️ Img</button>
            </div>
          </div>

          <!-- KPI METRIC FIELDS -->
          <div id="ov-metric-fields" style="display:flex;flex-direction:column;gap:7px;">
            <div class="field">
              <label for="ov-m-title">Título KPI</label>
              <input type="text" id="ov-m-title" placeholder="Ej.: Ventas de hoy" value="Ventas hoy" />
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="ov-m-value">Valor (animado)</label>
                <input type="text" id="ov-m-value" placeholder="55.800" value="55.800" />
              </div>
              <div class="field">
                <label for="ov-m-delta">Badge / Delta</label>
                <input type="text" id="ov-m-delta" placeholder="+55% margen" value="+55% margen" />
              </div>
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="ov-m-prefix">Prefijo</label>
                <input type="text" id="ov-m-prefix" placeholder="$" value="$" />
              </div>
              <div class="field">
                <label for="ov-m-theme">Paleta fina</label>
                <select id="ov-m-theme">
                  <option value="neon" selected>Verde Flúor</option>
                  <option value="obsidian-gold">Obsidian Gold</option>
                  <option value="crimson">Bordó Franco</option>
                  <option value="arctic">Arctic Glass</option>
                  <option value="minimal-light">Papel Minimal</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label for="ov-m-spark">Mini tendencia (opcional, ej. 14,22,28,39,55)</label>
              <input type="text" id="ov-m-spark" placeholder="14, 22, 28, 39, 55" value="14, 22, 27, 38, 49, 64" />
            </div>
          </div>

          <!-- ANIMATED MINIMALIST CHART FIELDS (LINE / BAR / DONUT) -->
          <div id="ov-chart-fields" style="display:none;flex-direction:column;gap:7px;">
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button type="button" class="sfx-pill" data-chart-preset="line">📈 Ventas ↗</button>
              <button type="button" class="sfx-pill" data-chart-preset="bar">▮▮ Mensual</button>
              <button type="button" class="sfx-pill" data-chart-preset="donut">◔ Pagos</button>
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="ov-c-type">Tipo de gráfico</label>
                <select id="ov-c-type">
                  <option value="line" selected>Línea subiendo</option>
                  <option value="bar">Barras finas</option>
                  <option value="donut">Pastel / Donut fino</option>
                </select>
              </div>
              <div class="field">
                <label for="ov-c-theme">Paleta fina</label>
                <select id="ov-c-theme">
                  <option value="neon" selected>Verde Flúor</option>
                  <option value="obsidian-gold">Obsidian Gold</option>
                  <option value="crimson">Bordó Franco</option>
                  <option value="arctic">Arctic Glass</option>
                  <option value="minimal-light">Papel Minimal</option>
                </select>
              </div>
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="ov-c-title">Título</label>
                <input type="text" id="ov-c-title" value="Crecimiento semanal" />
              </div>
              <div class="field">
                <label for="ov-c-badge">Badge</label>
                <input type="text" id="ov-c-badge" value="+42% ↗" />
              </div>
            </div>
            <div class="field">
              <label for="ov-c-data">Datos (Etiqueta:Valor)</label>
              <input type="text" id="ov-c-data" value="Lun:18, Mar:26, Mié:34, Jue:48, Vie:68" />
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="ov-c-prefix">Prefijo</label>
                <input type="text" id="ov-c-prefix" value="$" />
              </div>
              <div class="field">
                <label for="ov-c-suffix">Sufijo</label>
                <input type="text" id="ov-c-suffix" value="k" />
              </div>
            </div>
          </div>

          <div id="ov-image-fields" style="display:none;flex-direction:column;gap:7px;">
            <div class="mini-row">
              <label class="btn-outline-neon btn-sm" style="cursor:pointer;">
                + Subir PNG/JPG/WebP
                <input type="file" id="asset-upload-input" accept="image/*" style="display:none;" />
              </label>
              <span style="font-size:11px;color:var(--text-muted);" id="ov-asset-status">Sin imagen</span>
            </div>
            <div class="field">
              <label for="ov-img-select">Imagen guardada</label>
              <select id="ov-img-select"></select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="ov-effect">Entrada</label>
              <select id="ov-effect">
                <option value="pop" selected>Pop elástico</option>
                <option value="slide-up">Slide arriba</option>
                <option value="slide-left">Slide izquierda</option>
                <option value="slide-right">Slide derecha</option>
                <option value="float">Flotante</option>
                <option value="fade">Fade suave</option>
              </select>
            </div>
            <div class="field">
              <label for="ov-sfx">Sonido al salir</label>
              <select id="ov-sfx">
                <option value="chime" selected>Chime Métrica</option>
                <option value="pop">Pop Elástico</option>
                <option value="sparkle">Sparkle Brillo</option>
                <option value="whoosh">Whoosh</option>
                <option value="ping">Ping Alerta</option>
                <option value="thud">Drop Card</option>
                <option value="none">Sin sonido</option>
              </select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="ov-start">Inicio (seg)</label>
              <input type="number" id="ov-start" step="0.5" min="0" value="2" />
            </div>
            <div class="field">
              <label for="ov-dur">Duración (seg)</label>
              <input type="number" id="ov-dur" step="0.5" min="0.5" value="4.5" />
            </div>
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="ov-pos">Posición (arrastrable en video)</label>
              <select id="ov-pos">
                <option value="65,8,31,26" selected>Arriba derecha</option>
                <option value="4,8,31,26">Arriba izquierda</option>
                <option value="65,64,31,28">Abajo derecha</option>
                <option value="4,64,31,28">Abajo izquierda</option>
                <option value="32,32,36,32">Centro grande</option>
              </select>
            </div>
            <div class="field" style="justify-content:end;">
              <button class="btn-outline-neon btn-sm" id="btn-ov-use-time" style="height:30px;">⏱ Playhead</button>
            </div>
          </div>
          <button class="btn-outline-neon" id="btn-ov-add">+ Agregar al Preview en Vivo</button>
        </div>

        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:11.5px;color:var(--text-dim);">Elementos activos (<span id="ov-count">0</span>)</strong>
            <span style="font-size:10px;color:var(--text-muted);">Arrastrá sobre el video</span>
          </div>
          <div id="ov-list" style="display:flex;flex-direction:column;gap:5px;max-height:130px;overflow-y:auto;"></div>
        </div>

        <button class="btn-neon" id="btn-ov-bake" disabled>⚡ Hornear Gráficos &amp; Overlays (30fps)</button>
      </div>

      <!-- TAB 4: ZOOM & MANUAL ZOOM + LIVE LOG -->
      <div class="insp-pane" id="insp-zoom">
        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:12px;">Zoom manual en playhead</strong>
            <button class="btn-outline-neon btn-sm" id="btn-zoom-add">+ Zoom aquí</button>
          </div>
          <div class="field-grid">
            <div class="field">
              <label for="mz-depth">Profundidad (1–6)</label>
              <input type="number" id="mz-depth" min="1" max="6" value="3" />
            </div>
            <div class="field">
              <label for="mz-dur">Duración (seg)</label>
              <input type="number" id="mz-dur" step="0.5" min="0.8" value="2.5" />
            </div>
          </div>
          <div id="zoom-regions-list" style="display:flex;flex-direction:column;gap:4px;max-height:95px;overflow-y:auto;"></div>
        </div>

        <div class="field-grid">
          <div class="field">
            <label for="opt-maxdepth">Zoom Máx (1–6)</label>
            <input type="number" id="opt-maxdepth" min="1" max="6" value="3" />
          </div>
          <div class="field">
            <label for="opt-lead">Lead (ms)</label>
            <input type="number" id="opt-lead" step="50" value="350" />
          </div>
          <div class="field">
            <label for="opt-hold">Hold (ms)</label>
            <input type="number" id="opt-hold" step="50" value="800" />
          </div>
          <div class="field">
            <label for="opt-quality">Calidad</label>
            <select id="opt-quality">
              <option value="medium">720p (rápido)</option>
              <option value="good">1080p (pro)</option>
              <option value="source" selected>Original / Máxima (source)</option>
            </select>
          </div>
        </div>
        <label class="toggle-row">
          <span>Auto-Zoom en clics y campos</span>
          <input type="checkbox" id="opt-autozoom" checked />
        </label>
        <label class="toggle-row">
          <span>Recortar pausas muertas (trimIdle)</span>
          <input type="checkbox" id="opt-trimidle" />
        </label>
        <label class="toggle-row">
          <span>HUD de atajos de teclado</span>
          <input type="checkbox" id="opt-showkeys" />
        </label>
        <button class="btn-neon" id="btn-rezoom" disabled>⚡ Aplicar Rezoom &amp; Render</button>

        <div class="panel-header" style="margin:6px -14px 0;border-top:1px solid var(--border);">
          <span class="panel-title">Actividad en vivo <span class="count-pill" id="events-count">0</span></span>
        </div>
        <div class="events-wrap" style="min-height:130px;">
          <div class="events-list" id="events-list" style="padding:8px 0;"></div>
        </div>
      </div>

      <!-- TAB 5: PHASE 2 EXPORT (BURN-IN CAPTIONS, 9:16 REELS/SHORTS, YOUTUBE CHAPTERS) -->
      <div class="insp-pane" id="insp-export">
        <div class="mini-card">
          <strong style="font-size:12px;">Subtítulos quemados (Burn-in)</strong>
          <div style="font-size:11px;color:var(--text-muted);">Estampa subtítulos animados directo en el MP4 (ideal para LinkedIn, X y Reels).</div>
          <div class="field">
            <label for="exp-cap-style">Estilo visual</label>
            <select id="exp-cap-style">
              <option value="neon-karaoke" selected>Neon Karaoke (#B6FF00 palabra activa)</option>
              <option value="minimal">Minimalista limpio</option>
              <option value="editorial">Editorial serif</option>
            </select>
          </div>
          <button class="btn-outline-neon" id="btn-burn-subs" disabled>✨ Quemar Subtítulos en MP4</button>
        </div>

        <div class="mini-card">
          <strong style="font-size:12px;">Exportar Vertical 9:16 (Reels / Shorts)</strong>
          <div style="font-size:11px;color:var(--text-muted);">Convierte el clip a 1080×1920 con fondo difuminado elegante y subtítulos abajo.</div>
          <label class="toggle-row">
            <span>Incluir subtítulos quemados</span>
            <input type="checkbox" id="exp-vert-subs" checked />
          </label>
          <button class="btn-neon" id="btn-export-vertical" disabled>📱 Exportar Reel 9:16</button>
        </div>

        <div class="mini-card">
          <div class="mini-row">
            <strong style="font-size:12px;">Capítulos YouTube</strong>
            <button class="btn-outline-neon btn-sm" id="btn-copy-chapters">📋 Copiar</button>
          </div>
          <textarea id="exp-chapters" readonly style="min-height:92px;font-family:var(--font-mono);font-size:11px;" placeholder="Seleccioná un clip para generar capítulos..."></textarea>
        </div>

        <div class="mini-card">
          <strong style="font-size:11.5px;color:var(--text-dim);">Exportaciones generadas</strong>
          <div id="exp-files-list" style="display:flex;flex-direction:column;gap:5px;max-height:110px;overflow-y:auto;"></div>
        </div>
      </div>
    </aside>
  </main>

  <!-- VIEW 2: SITES & CREDENTIALS VAULT -->
  <section id="view-sites" class="view">
    <aside class="sites-form-panel">
      <div>
        <h2 id="site-form-title">Guardar sitio y acceso</h2>
        <p>Guardá URLs (web públicas o Docker local) con correo y contraseña en <code>~/.config/demoreel/config.json</code> (permisos 600). Las contraseñas <strong>nunca</strong> se envían al chat del agente ni al código del escenario.</p>
      </div>
      <input type="hidden" id="site-id" value="" />
      <div class="field">
        <label for="site-name">Nombre del sitio / app</label>
        <input type="text" id="site-name" placeholder="ej. Franco Donati o RedactorApp" />
      </div>
      <div class="field">
        <label for="site-url">URL principal (a grabar)</label>
        <input type="text" id="site-url" placeholder="https://app.tusitio.com o http://localhost:8080/dashboard/" />
      </div>
      <div class="field">
        <label for="site-login-url">URL de login (opcional, si es otra ruta)</label>
        <input type="text" id="site-login-url" placeholder="https://app.tusitio.com/login" />
      </div>
      <div class="field">
        <label for="site-email">Correo o usuario</label>
        <input type="text" id="site-email" placeholder="demo@negocio.com" autocomplete="off" />
      </div>
      <div class="field">
        <label for="site-password">Contraseña</label>
        <div class="key-row">
          <input type="password" id="site-password" placeholder="••••••••" autocomplete="new-password" />
          <button class="btn-ghost btn-sm" id="btn-toggle-site-pwd" type="button">Ver</button>
        </div>
      </div>
      <div class="field">
        <label for="site-notes">Notas para el agente (opcional)</label>
        <textarea id="site-notes" rows="3" placeholder="ej. Saltar tour inicial con Esc. No cerrar turno de caja al principio."></textarea>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn-neon" id="btn-save-site" style="flex:1;">+ Guardar sitio</button>
        <button class="btn-ghost" id="btn-reset-site" type="button">Limpiar</button>
      </div>
      <div class="info-box">
        <strong>Cómo lo usa tu agente:</strong><br/>
        Pedile <code>grabá el sitio "Franco Donati"</code>. El agente llama a <code>list_saved_sites</code>, reutiliza tu sesión o ejecuta <code>login_saved_site</code> sin ver tu clave.
      </div>
    </aside>

    <div class="sites-list-panel">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <span class="panel-title">Sitios guardados <span class="count-pill" id="sites-count">0</span></span>
      </div>
      <div class="sites-grid" id="sites-grid"></div>
    </div>
  </section>

  <!-- VIEW 3: FISH AUDIO VOICES -->
  <section id="view-voices" class="view">
    <div class="voices-toolbar">
      <div class="voices-row">
        <input type="text" id="voice-search" class="search-input" placeholder="Buscar voces en Fish Audio (ej. argentino, rioplatense, locutor, comercial)..." />
        <select id="voice-model-select" title="Modelo de Fish Audio">
          <option value="s2.1-pro-free">s2.1-pro-free (Gratis / Sin crédito)</option>
          <option value="s3-pro">s3-pro (Pro pago)</option>
          <option value="s2.1-pro">s2.1-pro</option>
          <option value="s2-pro">s2-pro</option>
          <option value="s1">s1</option>
        </select>
        <button class="btn-neon" id="btn-search-voices">Buscar voces</button>
      </div>

      <div class="voices-row" style="justify-content:space-between;">
        <div class="filter-pills" id="lang-filters">
          <button class="filter-pill active" data-lang="es" data-self="false" data-q="">Español (es)</button>
          <button class="filter-pill" data-lang="es" data-self="false" data-q="argentin">Argentino</button>
          <button class="filter-pill" data-lang="es" data-self="false" data-q="locutor">Locutor</button>
          <button class="filter-pill" data-lang="all" data-self="false" data-q="">Todos</button>
          <button class="filter-pill" data-lang="en" data-self="false" data-q="">English (en)</button>
          <button class="filter-pill" data-lang="all" data-self="true" data-q="">★ Mis voces</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="mono" id="voices-total" style="font-size:11.5px;color:var(--text-muted);"></span>
          <button class="btn-ghost btn-sm mono" id="btn-voices-prev" disabled>←</button>
          <button class="btn-ghost btn-sm mono" id="btn-voices-next" disabled>→</button>
        </div>
      </div>

      <div class="preview-phrase-bar">
        <span>FRASE DE PRUEBA</span>
        <input type="text" id="preview-text" value="Bienvenido a Franco Donati. Mirá qué fácil abrís caja, cobrás en segundos y controlás todo tu negocio." />
      </div>
    </div>

    <div class="voices-grid-wrap">
      <div class="voices-grid" id="voices-grid"></div>
    </div>
  </section>

  <!-- VIEW 3: API KEY & CONFIG -->
  <section id="view-settings" class="view">
    <div class="settings-card">
      <div>
        <h1>Fish Audio &amp; Configuración Global</h1>
        <p>Guardá tu API Key y voz por defecto una sola vez acá. Se almacena localmente en <code>~/.config/demoreel/config.json</code> (permisos 600) y la leen automáticamente <strong>Antigravity, OpenCode, Claude Code y Grok</strong> vía MCP.</p>
      </div>

      <div class="settings-grid">
        <div class="field settings-full">
          <label for="cfg-apikey">FISH_API_KEY</label>
          <div class="key-row">
            <input type="password" id="cfg-apikey" placeholder="sk-fish-..." autocomplete="off" />
            <button class="btn-ghost" id="btn-toggle-key" type="button">Mostrar</button>
          </div>
          <span class="mono" id="cfg-key-status" style="font-size:11px;color:var(--text-muted);margin-top:3px;"></span>
        </div>

        <div class="field">
          <label for="cfg-voiceid">Voice Reference ID por defecto</label>
          <input type="text" id="cfg-voiceid" class="mono" placeholder="Elegilo en la pestaña Voces Fish Audio" />
        </div>

        <div class="field">
          <label for="cfg-voicename">Nombre de voz</label>
          <input type="text" id="cfg-voicename" placeholder="ej. Locutor Rioplatense" />
        </div>

        <div class="field">
          <label for="cfg-model">Modelo Fish Audio</label>
          <select id="cfg-model">
            <option value="s2.1-pro-free">s2.1-pro-free (Gratis / Sin crédito)</option>
            <option value="s3-pro">s3-pro (default Pro)</option>
            <option value="s2.1-pro">s2.1-pro</option>
            <option value="s2-pro">s2-pro</option>
            <option value="s1">s1</option>
          </select>
        </div>

        <div class="field">
          <label for="cfg-speed">Velocidad de narración</label>
          <input type="number" id="cfg-speed" min="0.5" max="2" step="0.05" value="1.05" />
        </div>

        <div class="field">
          <label for="cfg-latency">Latencia</label>
          <select id="cfg-latency">
            <option value="normal">normal (máxima calidad)</option>
            <option value="balanced">balanced (más rápida)</option>
          </select>
        </div>
      </div>

      <div style="display:flex;gap:10px;align-items:center;">
        <button class="btn-neon" id="btn-save-config">Guardar configuración</button>
        <button class="btn-outline-neon" id="btn-go-voices">Ir al selector de voces →</button>
      </div>

      <div class="info-box">
        <strong>Conectado por MCP global en:</strong> Antigravity · OpenCode · Claude Code · Grok.<br />
        Tools MCP disponibles: <code>inspect_page</code>, <code>dry_run_scenario</code>, <code>run_scenario</code>, <code>rezoom</code>, <code>inspect_frame</code>, <code>export_gif</code>, <code>list_fish_voices</code>, <code>merge_clips</code>, <code>list_saved_sites</code> y <code>login_saved_site</code>.
      </div>
    </div>
  </section>
</div>

<audio id="audio-preview" style="display:none;"></audio>
<div class="toast" id="toast"></div>

<script>
(() => {
  const $ = (id) => document.getElementById(id);
  const state = {
    tab: 'studio',
    stageMode: 'live',
    clips: [],
    selectedClipDir: null,
    checkedDirs: new Set(),
    timeline: null,
    subtitles: [],
    subsEnabled: true,
    liveStatus: { phase: 'idle', frameSeq: 0 },
    events: [],
    config: {},
    sites: [],
    voiceFilter: { language: 'es', self: false, page: 1 },
    voicesLoaded: false,
    seqQueue: [],
    seqIndex: -1,
    inspTab: 'voice',
    selectedCueId: null,
    musicLibrary: [],
    playlist: [],
    sfxPresets: [],
    manualSfx: [],
    assetsLibrary: [],
    overlays: [],
    ovKind: 'metric',
  };

  let toastTimer = null;
  function toast(msg, isError = false) {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const d = Math.floor((sec % 1) * 10);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d;
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  function parseVtt(raw) {
    const out = [];
    const blocks = raw.replace(/\\r\\n/g, '\\n').split(/\\n{2,}/);
    const toSec = (ts) => {
      const p = ts.trim().split(':').map(Number);
      return p.length === 3 ? p[0]*3600 + p[1]*60 + p[2] : p[0]*60 + p[1];
    };
    for (const b of blocks) {
      const lines = b.trim().split('\\n');
      const idx = lines.findIndex((l) => l.includes('-->'));
      if (idx === -1) continue;
      const [a, c] = lines[idx].split('-->').map((s) => s.trim().split(/\\s+/)[0]);
      out.push({ start: toSec(a), end: toSec(c), text: lines.slice(idx + 1).join(' ') });
    }
    return out;
  }

  // Tabs
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + tab));
    if (tab === 'voices' && !state.voicesLoaded) loadFishVoices();
  }
  document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('btn-active-voice').addEventListener('click', () => switchTab('voices'));
  $('btn-empty-voices').addEventListener('click', () => switchTab('voices'));
  $('btn-empty-sites').addEventListener('click', () => switchTab('sites'));
  $('btn-empty-settings').addEventListener('click', () => switchTab('settings'));
  $('btn-go-voices').addEventListener('click', () => switchTab('voices'));

  // Stage mode switcher
  function setStageMode(mode) {
    state.stageMode = mode;
    document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.stage === mode));
    renderStage();
  }
  document.querySelectorAll('.mode-pill').forEach((p) => p.addEventListener('click', () => setStageMode(p.dataset.stage)));

  function currentClip() {
    return state.clips.find((c) => c.outDir === state.selectedClipDir) || null;
  }

  function mediaUrl(dir, file) {
    return '/api/clip-media?dir=' + encodeURIComponent(dir) + '&file=' + encodeURIComponent(file) + '&t=' + Date.now();
  }

  function renderHeader() {
    const cfg = state.config || {};
    $('header-voice-name').textContent = cfg.fishVoiceName || (cfg.fishVoiceId ? cfg.fishVoiceId.slice(0, 10) + '…' : 'Sin elegir');
    const badge = $('api-badge');
    if (cfg.hasFishApiKey) {
      badge.textContent = 'FISH API OK';
      badge.className = 'api-badge ok';
    } else {
      badge.textContent = 'FALTA API KEY';
      badge.className = 'api-badge warn';
    }
    const st = state.liveStatus || { phase: 'idle' };
    const busy = !['idle', 'done', 'error'].includes(st.phase);
    const pill = $('live-pill');
    pill.classList.toggle('busy', busy);
    const label = busy
      ? (st.phase.toUpperCase() + (st.scenario ? ' · ' + st.scenario : '') + (st.progress ? ' ' + st.progress + '%' : ''))
      : st.phase === 'error'
        ? 'ERROR · ' + (st.message || 'Revisar log')
        : st.phase === 'done' && st.scenario
          ? 'LISTO · ' + st.scenario
          : 'IDLE · Esperando agente';
    $('live-pill-text').textContent = label;
  }

  function renderClipsList() {
    const el = $('clips-list');
    $('clips-count').textContent = String(state.clips.length);
    if (state.clips.length === 0) {
      el.innerHTML = '<div style="padding:18px 10px;text-align:center;color:var(--text-muted);font-size:12px;line-height:1.5;">Todavía no hay clips grabados.<br/>Cuando el agente grabe con <code>demoreel</code>, aparecen acá automáticamente.</div>';
      $('btn-merge').disabled = true;
      $('btn-play-seq').disabled = true;
      return;
    }
    el.innerHTML = state.clips.map((c, idx) => {
      const sel = c.outDir === state.selectedClipDir;
      const checked = state.checkedDirs.has(c.outDir);
      const dur = c.durationMs ? fmtTime(c.durationMs / 1000) : '--:--';
      const thumb = c.sheetRel
        ? '<img src="' + mediaUrl(c.outDir, c.sheetRel) + '" alt="" loading="lazy" />'
        : '<span>' + (c.videoRel ? 'MP4 listo' : 'Grabando…') + '</span>';
      return '<div class="clip-card' + (sel ? ' selected' : '') + '" data-dir="' + escHtml(c.outDir) + '">' +
        '<div class="clip-top">' +
          '<input type="checkbox" class="clip-check" data-check="' + escHtml(c.outDir) + '"' + (checked ? ' checked' : '') + ' />' +
          '<span class="clip-name" title="' + escHtml(c.name) + '">' + escHtml(c.name) + '</span>' +
          (c.merged ? '<span class="clip-badge-merged">UNIFICADO</span>' : '') +
        '</div>' +
        '<div class="clip-thumb">' + thumb + '<span class="clip-dur">' + dur + '</span></div>' +
        '<div class="clip-meta">' +
          '<span>' + (c.zoomCount ?? 0) + 'Z · ' + (c.trimCount ?? 0) + 'C · ' + (c.voiceCount ?? 0) + 'V</span>' +
          '<div class="clip-actions">' +
            '<button class="clip-mini-btn" data-move-up="' + idx + '" title="Subir">↑</button>' +
            '<button class="clip-mini-btn" data-move-down="' + idx + '" title="Bajar">↓</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    const checkedCount = state.clips.filter((c) => state.checkedDirs.has(c.outDir) && c.videoRel).length;
    $('btn-merge').disabled = checkedCount < 2;
    $('btn-merge').textContent = checkedCount >= 2 ? '⚡ Unificar (' + checkedCount + ')' : '⚡ Unificar clips';
    $('btn-play-seq').disabled = checkedCount < 1;

    el.querySelectorAll('.clip-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('input') || e.target.closest('button')) return;
        selectClip(card.dataset.dir);
      });
    });
    el.querySelectorAll('.clip-check').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (chk.checked) state.checkedDirs.add(chk.dataset.check);
        else state.checkedDirs.delete(chk.dataset.check);
        renderClipsList();
      });
    });
    el.querySelectorAll('[data-move-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.moveUp);
        if (i > 0) {
          [state.clips[i - 1], state.clips[i]] = [state.clips[i], state.clips[i - 1]];
          renderClipsList();
        }
      });
    });
    el.querySelectorAll('[data-move-down]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.moveDown);
        if (i < state.clips.length - 1) {
          [state.clips[i + 1], state.clips[i]] = [state.clips[i], state.clips[i + 1]];
          renderClipsList();
        }
      });
    });
  }

  async function selectClip(dir, autoSwitchToFinal = true) {
    state.selectedClipDir = dir;
    state.timeline = null;
    state.subtitles = [];
    renderClipsList();
    const clip = currentClip();
    if (!clip) return;
    if (autoSwitchToFinal && clip.videoRel) {
      state.stageMode = 'final';
      document.querySelectorAll('.mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.stage === 'final'));
    }
    try {
      const res = await fetch('/api/clip-timeline?dir=' + encodeURIComponent(dir));
      if (res.ok) {
        state.timeline = await res.json();
        syncInspectorFromTimeline();
      }
    } catch {}
    if (clip.vttRel) {
      try {
        const vttRes = await fetch(mediaUrl(clip.outDir, clip.vttRel));
        if (vttRes.ok) state.subtitles = parseVtt(await vttRes.text());
      } catch {}
    }
    renderStage();
    renderTimeline();
  }

  function syncInspectorFromTimeline() {
    const tl = state.timeline;
    $('btn-rezoom').disabled = !tl || !tl.files?.project;
    $('btn-audio-apply').disabled = !tl;
    $('btn-ov-bake').disabled = !tl;
    $('btn-burn-subs').disabled = !tl;
    $('btn-export-vertical').disabled = !tl;
    if (!tl) return;
    const z = tl.options?.zoom || {};
    $('opt-maxdepth').value = String(z.maxDepth ?? 3);
    $('opt-lead').value = String(z.leadMs ?? 350);
    $('opt-hold').value = String(z.holdMs ?? 800);
    $('opt-autozoom').checked = z.auto !== false;
    $('opt-trimidle').checked = Boolean(tl.options?.trimIdle);
    $('opt-showkeys').checked = Boolean(tl.options?.look?.showKeys);

    // Sync music & SFX state from timeline
    const m = tl.options?.music || {};
    state.playlist = Array.isArray(m.tracks) ? [...m.tracks] : (m.src ? [m.src] : []);
    const vol = Number.isFinite(Number(m.volume)) ? Number(m.volume) : 0.2;
    const duck = Number.isFinite(Number(m.duck)) ? Number(m.duck) : 0.25;
    $('mus-vol').value = String(vol);
    $('mus-vol-val').textContent = Math.round(vol * 100) + '%';
    $('mus-duck').value = String(duck);
    $('mus-duck-val').textContent = Math.round(duck * 100) + '%';
    $('mus-crossfade').value = String(m.crossfadeMs ?? 1200);
    $('mus-loop').checked = m.loop !== false;

    const ax = tl.options?.autoSfx || {};
    $('sfx-auto-zoom').checked = Boolean(ax.onZoom);
    $('sfx-auto-image').checked = ax.onImage !== false;
    $('sfx-auto-metric').checked = ax.onMetric !== false;
    $('sfx-auto-click').checked = Boolean(ax.onClick);
    state.manualSfx = Array.isArray(tl.sfxEvents) ? tl.sfxEvents.map((e) => ({ ...e })) : [];
    state.overlays = Array.isArray(tl.studioOverlays) ? tl.studioOverlays.map((o) => ({ ...o })) : [];
    state.selectedCueId = (tl.voiceCues && tl.voiceCues[0]) ? tl.voiceCues[0].id : null;

    renderVoiceEditor();
    renderMusicPanel();
    renderSfxPanel();
    renderOverlaysPanel();
    renderZoomRegionsList();
    loadClipExports();
  }

  function renderStage() {
    const video = $('video-player');
    const liveImg = $('live-img');
    const sheetImg = $('sheet-img');
    const empty = $('empty-stage');
    const hud = $('live-hud');
    const progBar = $('hud-progress-bar');
    const frame = $('player-frame');
    const clip = currentClip();
    const st = state.liveStatus || { phase: 'idle' };
    const isBusy = !['idle', 'done', 'error'].includes(st.phase);

    video.style.display = 'none';
    liveImg.style.display = 'none';
    sheetImg.style.display = 'none';
    empty.style.display = 'none';
    hud.style.display = 'none';
    progBar.style.display = 'none';
    frame.classList.toggle('live-active', isBusy && state.stageMode === 'live');

    if (state.stageMode === 'live') {
      $('stage-title').textContent = isBusy ? ('EN VIVO · ' + (st.scenario || 'Agente')) : 'Monitor en vivo';
      $('stage-meta').textContent = st.message || '';
      if (st.frameSeq > 0 || isBusy) {
        liveImg.src = '/api/live-frame?seq=' + (st.frameSeq || 0) + '&t=' + Date.now();
        liveImg.style.display = 'block';
        hud.style.display = 'flex';
        $('hud-phase').textContent = (isBusy ? '● ' : '✓ ') + st.phase.toUpperCase() + (st.zoomDepth ? ' · ZOOM ' + st.zoomDepth : '');
        $('hud-action').textContent = st.actionLabel || st.message || 'Esperando...';
        if (typeof st.progress === 'number' && isBusy) {
          progBar.style.display = 'block';
          $('hud-progress-fill').style.width = Math.max(2, Math.min(100, st.progress)) + '%';
        }
      } else if (clip && clip.videoRel) {
        setStageMode('final');
        return;
      } else {
        empty.style.display = 'flex';
      }
      return;
    }

    if (!clip) {
      $('stage-title').textContent = 'Sin clip seleccionado';
      $('stage-meta').textContent = '';
      empty.style.display = 'flex';
      return;
    }

    $('stage-title').textContent = clip.name;
    $('stage-meta').textContent = (clip.durationMs ? fmtTime(clip.durationMs / 1000) : '') + (clip.merged ? ' · Video Unificado' : '');

    if (state.stageMode === 'sheet') {
      if (clip.sheetRel) {
        sheetImg.src = mediaUrl(clip.outDir, clip.sheetRel);
        sheetImg.style.display = 'block';
      } else {
        empty.style.display = 'flex';
      }
      return;
    }

    const rel = state.stageMode === 'raw' ? clip.recordingRel : clip.videoRel;
    if (rel) {
      const nextSrc = mediaUrl(clip.outDir, rel);
      if (video.dataset.clipKey !== clip.outDir + '::' + rel) {
        video.dataset.clipKey = clip.outDir + '::' + rel;
        video.src = nextSrc;
        video.load();
      }
      video.style.display = 'block';
    } else {
      empty.style.display = 'flex';
    }
  }

  function renderTimeline() {
    const tl = state.timeline;
    const laneZooms = $('lane-zooms');
    const laneTrims = $('lane-trims');
    const laneVoice = $('lane-voice');
    const laneOverlays = $('lane-overlays');
    const laneAudio = $('lane-audio');
    const laneActions = $('lane-actions');
    const ruler = $('ruler');

    laneZooms.innerHTML = '';
    laneTrims.innerHTML = '';
    laneVoice.innerHTML = '';
    laneOverlays.innerHTML = '';
    laneAudio.innerHTML = '';
    laneActions.innerHTML = '';
    ruler.innerHTML = '';

    const video = $('video-player');
    const totalMs = Math.max(1000, tl?.durationMs || (video.duration ? video.duration * 1000 : 10000));
    const pct = (ms) => Math.max(0, Math.min(100, (ms / totalMs) * 100));

    // Ruler ticks
    const ticks = 8;
    for (let i = 0; i <= ticks; i++) {
      const sec = (totalMs / 1000) * (i / ticks);
      const t = document.createElement('span');
      t.className = 'ruler-tick';
      t.style.left = (i / ticks * 100) + '%';
      t.textContent = fmtTime(sec);
      ruler.appendChild(t);
    }

    if (!tl) return;
    const depthScales = { 1: '1.25×', 2: '1.5×', 3: '1.8×', 4: '2.2×', 5: '3.0×', 6: '5.0×' };

    for (const z of (tl.zoomRegions || [])) {
      const el = document.createElement('div');
      el.className = 'block-zoom';
      el.style.left = pct(z.startMs) + '%';
      el.style.width = Math.max(1.5, pct(z.endMs - z.startMs)) + '%';
      el.textContent = depthScales[z.depth] || (z.depth + '×');
      el.title = 'Zoom ' + (depthScales[z.depth] || z.depth) + ' (' + fmtTime(z.startMs / 1000) + ' → ' + fmtTime(z.endMs / 1000) + ')';
      el.addEventListener('click', (e) => { e.stopPropagation(); seekMs(z.startMs); });
      laneZooms.appendChild(el);
    }

    for (const tr of (tl.trimRegions || [])) {
      const el = document.createElement('div');
      el.className = 'block-trim';
      el.style.left = pct(tr.startMs) + '%';
      el.style.width = Math.max(1.2, pct(tr.endMs - tr.startMs)) + '%';
      el.textContent = 'CORTE';
      el.title = 'Recorte idle (' + fmtTime(tr.startMs / 1000) + ' → ' + fmtTime(tr.endMs / 1000) + ')';
      laneTrims.appendChild(el);
    }

    for (const vc of (tl.voiceCues || [])) {
      const el = document.createElement('div');
      el.className = 'block-voice' + (state.selectedCueId === vc.id ? ' selected' : '');
      el.style.left = pct(vc.startMs) + '%';
      el.style.width = Math.max(2, pct(vc.durationMs)) + '%';
      el.textContent = vc.text;
      el.title = 'Clic para editar: ' + vc.text + ' (' + (vc.durationMs / 1000).toFixed(1) + 's)';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectVoiceCue(vc.id);
        seekMs(vc.startMs);
      });
      laneVoice.appendChild(el);
    }

    for (const ov of (state.overlays || [])) {
      const el = document.createElement('div');
      el.className = 'block-overlay kind-' + ov.kind;
      el.style.left = pct(ov.startMs) + '%';
      el.style.width = Math.max(2, pct(ov.endMs - ov.startMs)) + '%';
      const icon = ov.kind === 'chart' ? (ov.chartType === 'donut' ? '◔ ' : ov.chartType === 'bar' ? '▮ ' : '📈 ') : ov.kind === 'metric' ? '📊 ' : '🖼️ ';
      el.textContent = icon + (ov.kind === 'image' ? (ov.label || ov.src) : ov.title);
      el.title = el.textContent + ' (' + ov.effect + ')';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        switchInspTab('overlays');
        seekMs(ov.startMs + 350);
      });
      laneOverlays.appendChild(el);
    }

    if (state.playlist.length > 0) {
      const bed = document.createElement('div');
      bed.className = 'block-music';
      bed.textContent = '🎵 ' + state.playlist.join(' → ') + ($('mus-loop').checked ? ' (loop · ducking)' : ' (ducking)');
      laneAudio.appendChild(bed);
    }
    for (const sx of (state.manualSfx || [])) {
      const pin = document.createElement('div');
      pin.className = 'pin-sfx';
      pin.style.left = pct(sx.timeMs) + '%';
      pin.title = 'SFX ' + sx.preset + ' @ ' + fmtTime(sx.timeMs / 1000);
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        switchInspTab('audio');
        seekMs(sx.timeMs);
      });
      laneAudio.appendChild(pin);
    }

    for (const a of (tl.actions || [])) {
      const pin = document.createElement('div');
      pin.className = 'pin-action';
      pin.style.left = pct(a.arriveMs || a.startMs) + '%';
      pin.title = a.kind.toUpperCase() + (a.label ? ': ' + a.label : '') + ' @ ' + fmtTime((a.arriveMs || a.startMs) / 1000);
      pin.addEventListener('click', (e) => { e.stopPropagation(); seekMs(a.arriveMs || a.startMs); });
      laneActions.appendChild(pin);
    }
  }

  function seekMs(ms) {
    const video = $('video-player');
    if (state.stageMode !== 'final' && state.stageMode !== 'raw') setStageMode('final');
    if (video.readyState >= 1) {
      video.currentTime = Math.max(0, Math.min(video.duration || 9999, ms / 1000));
    }
  }

  // Click anywhere on timeline lanes/ruler to seek
  ['ruler', 'lane-zooms', 'lane-trims', 'lane-voice', 'lane-overlays', 'lane-audio', 'lane-actions'].forEach((id) => {
    $(id).addEventListener('click', (e) => {
      const rect = $(id).getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const video = $('video-player');
      const dur = video.duration || (state.timeline?.outputDurationMs ? state.timeline.outputDurationMs / 1000 : 0);
      if (dur > 0) seekMs(frac * dur * 1000);
    });
  });

  // Video player sync
  const video = $('video-player');
  video.addEventListener('timeupdate', () => {
    const cur = video.currentTime || 0;
    const dur = video.duration || 0;
    $('timecode').textContent = fmtTime(cur) + ' / ' + fmtTime(dur);
    const lane = $('lane-zooms');
    const area = $('tracks-area');
    if (lane && area && dur > 0) {
      const laneRect = lane.getBoundingClientRect();
      const areaRect = area.getBoundingClientRect();
      const x = (laneRect.left - areaRect.left) + (cur / dur) * laneRect.width;
      $('playhead').style.left = x + 'px';
    }
    const subEl = $('subtitle-overlay');
    if (state.subsEnabled && state.subtitles.length > 0) {
      const hit = state.subtitles.find((s) => cur >= s.start && cur <= s.end);
      if (hit) { subEl.textContent = hit.text; subEl.style.display = 'block'; }
      else subEl.style.display = 'none';
    } else {
      subEl.style.display = 'none';
    }
    renderLiveOverlays(cur * 1000);
  });
  video.addEventListener('play', () => { $('btn-play').textContent = '⏸ Pausar'; });
  video.addEventListener('pause', () => { $('btn-play').textContent = '▶ Reproducir'; });
  video.addEventListener('ended', () => {
    if (state.seqIndex >= 0 && state.seqIndex + 1 < state.seqQueue.length) {
      state.seqIndex++;
      selectClip(state.seqQueue[state.seqIndex]).then(() => video.play().catch(() => {}));
    } else {
      state.seqIndex = -1;
      state.seqQueue = [];
    }
  });

  $('btn-play').addEventListener('click', () => {
    if (state.stageMode !== 'final' && state.stageMode !== 'raw') setStageMode('final');
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  $('btn-back').addEventListener('click', () => { video.currentTime = Math.max(0, (video.currentTime || 0) - 5); });
  $('btn-fwd').addEventListener('click', () => { video.currentTime = Math.min(video.duration || 0, (video.currentTime || 0) + 5); });
  $('playback-rate').addEventListener('change', (e) => { video.playbackRate = Number(e.target.value) || 1; });
  $('btn-toggle-subs').addEventListener('click', () => {
    state.subsEnabled = !state.subsEnabled;
    $('btn-toggle-subs').classList.toggle('btn-outline-neon', state.subsEnabled);
    if (!state.subsEnabled) $('subtitle-overlay').style.display = 'none';
  });

  // Space to play/pause when not typing
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '') && state.tab === 'studio') {
      e.preventDefault();
      $('btn-play').click();
    }
  });

  function renderEvents() {
    const el = $('events-list');
    $('events-count').textContent = String(state.events.length);
    if (state.events.length === 0) {
      el.innerHTML = '<div style="color:var(--text-muted);padding:12px 4px;">Esperando eventos de Antigravity, OpenCode, Claude Code o Grok...</div>';
      return;
    }
    el.innerHTML = [...state.events].reverse().slice(0, 80).map((ev) => {
      const t = new Date(ev.ts).toLocaleTimeString('es-AR', { hour12: false });
      return '<div class="ev-item phase-' + escHtml(ev.phase) + '">' +
        '<div class="ev-top"><span class="ev-kind">' + escHtml(ev.kind) + '</span><span>' + t + '</span></div>' +
        '<div class="ev-msg">' + escHtml(ev.message) + '</div>' +
      '</div>';
    }).join('');
  }

  // Rezoom & Render
  $('btn-rezoom').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    $('btn-rezoom').disabled = true;
    $('btn-rezoom').textContent = 'Renderizando…';
    try {
      const res = await fetch('/api/clip-rezoom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outDir: clip.outDir,
          maxDepth: Number($('opt-maxdepth').value),
          leadMs: Number($('opt-lead').value),
          holdMs: Number($('opt-hold').value),
          autoZoom: $('opt-autozoom').checked,
          trimIdle: $('opt-trimidle').checked,
          showKeys: $('opt-showkeys').checked,
          quality: $('opt-quality').value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error en rezoom');
      toast('Rezoom & render completado');
      await refreshState();
      await selectClip(clip.outDir);
    } catch (err) {
      toast(err.message, true);
    } finally {
      $('btn-rezoom').disabled = false;
      $('btn-rezoom').textContent = '⚡ Aplicar Rezoom & Render';
    }
  });

  // Select all & Merge clips
  $('btn-select-all').addEventListener('click', () => {
    const valid = state.clips.filter((c) => c.videoRel && !c.merged);
    if (state.checkedDirs.size === valid.length) state.checkedDirs.clear();
    else valid.forEach((c) => state.checkedDirs.add(c.outDir));
    renderClipsList();
  });
  $('btn-refresh').addEventListener('click', () => refreshState(true));

  $('btn-play-seq').addEventListener('click', async () => {
    const queue = state.clips.filter((c) => state.checkedDirs.has(c.outDir) && c.videoRel).map((c) => c.outDir);
    if (!queue.length) return;
    state.seqQueue = queue;
    state.seqIndex = 0;
    await selectClip(queue[0]);
    video.play().catch(() => {});
    toast('Reproduciendo secuencia (' + queue.length + ' clips)');
  });

  $('btn-merge').addEventListener('click', async () => {
    const clips = state.clips.filter((c) => state.checkedDirs.has(c.outDir) && c.videoRel).map((c) => c.outDir);
    if (clips.length < 2) return toast('Seleccioná al menos 2 clips renderizados', true);
    $('btn-merge').disabled = true;
    $('btn-merge').textContent = 'Unificando…';
    try {
      const res = await fetch('/api/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clips, name: $('merge-name').value.trim() || 'unified-demo' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al unificar');
      toast('Unificados ' + data.clipCount + ' clips → ' + (data.durationMs / 1000).toFixed(1) + 's');
      await refreshState();
      await selectClip(data.outDir);
    } catch (err) {
      toast(err.message, true);
    } finally {
      renderClipsList();
    }
  });

  // FISH AUDIO VOICES
  const audioPreview = $('audio-preview');

  async function loadFishVoices() {
    const grid = $('voices-grid');
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-dim);font-family:var(--font-mono);">Buscando voces en Fish Audio...</div>';
    try {
      const params = new URLSearchParams();
      const q = $('voice-search').value.trim();
      if (q) params.set('query', q);
      if (state.voiceFilter.language) params.set('language', state.voiceFilter.language);
      if (state.voiceFilter.self) params.set('self', 'true');
      params.set('pageSize', '24');
      params.set('page', String(state.voiceFilter.page || 1));
      const res = await fetch('/api/fish/voices?' + params.toString());
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudieron cargar voces');
      state.voicesLoaded = true;
      const p = state.voiceFilter.page || 1;
      $('voices-total').textContent = 'Pág ' + p + ' · ' + data.items.length + ' / ' + data.total + ' voces';
      $('btn-voices-prev').disabled = p <= 1;
      $('btn-voices-next').disabled = p * 24 >= data.total;
      renderVoicesGrid(data.items);
    } catch (err) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--danger);">' + escHtml(err.message) + '<br/><br/><button class="btn-neon" id="btn-err-go-settings">Configurar FISH_API_KEY</button></div>';
      const errBtn = $('btn-err-go-settings');
      if (errBtn) errBtn.addEventListener('click', () => switchTab('settings'));
    }
  }

  function renderVoicesGrid(items) {
    const grid = $('voices-grid');
    if (!items.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted);">Sin resultados. Probá otro término o el filtro "Todos los idiomas".</div>';
      return;
    }
    const activeId = state.config?.fishVoiceId;
    grid.innerHTML = items.map((v) => {
      const isActive = v.id === activeId;
      const sampleUrl = v.samples?.[0]?.audio || '';
      const langs = (v.languages || []).slice(0, 3).map((l) => '<span class="v-tag lang">' + escHtml(l) + '</span>').join('');
      const tags = (v.tags || []).slice(0, 4).map((t) => '<span class="v-tag">' + escHtml(t) + '</span>').join('');
      return '<article class="voice-card' + (isActive ? ' active-voice' : '') + '">' +
        '<div class="voice-head">' +
          '<div><h3 class="voice-title">' + escHtml(v.title) + '</h3>' +
          (v.author ? '<div class="voice-author">por ' + escHtml(v.author) + (v.taskCount ? ' · ' + v.taskCount.toLocaleString() + ' usos' : '') + '</div>' : '') +
          '</div>' +
          (isActive ? '<span class="clip-badge-merged">ACTIVA</span>' : '') +
        '</div>' +
        '<div class="voice-desc">' + escHtml(v.description || 'Voz de librería Fish Audio.') + '</div>' +
        '<div class="voice-tags">' + langs + tags + '</div>' +
        '<div class="voice-id" title="Reference ID">' + escHtml(v.id) + '</div>' +
        '<div class="voice-actions">' +
          (sampleUrl ? '<button class="btn-ghost btn-sm" data-sample="' + escHtml(sampleUrl) + '">▶ Sample</button>' : '') +
          '<button class="btn-outline-neon btn-sm" data-test-voice="' + escHtml(v.id) + '">⚡ Probar frase</button>' +
          '<button class="btn-neon btn-sm" data-pick-voice="' + escHtml(v.id) + '" data-pick-name="' + escHtml(v.title) + '">' + (isActive ? '✓ Activa' : 'Usar voz') + '</button>' +
        '</div>' +
      '</article>';
    }).join('');

    grid.querySelectorAll('[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioPreview.src = '/api/fish/sample?url=' + encodeURIComponent(btn.dataset.sample);
        audioPreview.play().catch(() => toast('No se pudo reproducir el sample', true));
      });
    });

    grid.querySelectorAll('[data-test-voice]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Sintetizando…';
        try {
          const res = await fetch('/api/fish/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              voiceId: btn.dataset.testVoice,
              model: $('voice-model-select').value,
              text: $('preview-text').value.trim() || 'Hola, probando esta voz en español rioplatense.',
            }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({ error: 'Error sintetizando' }));
            throw new Error(err.error || 'Error sintetizando');
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          audioPreview.src = url;
          await audioPreview.play();
          toast('Reproduciendo prueba con Fish Audio');
        } catch (err) {
          toast(err.message, true);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    grid.querySelectorAll('[data-pick-voice]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fishVoiceId: btn.dataset.pickVoice,
            fishVoiceName: btn.dataset.pickName,
            fishModel: $('voice-model-select').value,
          }),
        });
        if (res.ok) {
          state.config = await res.json();
          syncSettingsForm();
          renderHeader();
          toast('Voz guardada para Agy, OpenCode, Claude Code y Grok');
          loadFishVoices();
        }
      });
    });
  }

  $('btn-search-voices').addEventListener('click', () => { state.voiceFilter.page = 1; loadFishVoices(); });
  $('voice-search').addEventListener('keydown', (e) => { if (e.key === 'Enter') { state.voiceFilter.page = 1; loadFishVoices(); } });
  $('btn-voices-prev').addEventListener('click', () => {
    if ((state.voiceFilter.page || 1) > 1) { state.voiceFilter.page--; loadFishVoices(); }
  });
  $('btn-voices-next').addEventListener('click', () => {
    state.voiceFilter.page = (state.voiceFilter.page || 1) + 1;
    loadFishVoices();
  });
  $('lang-filters').querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      $('lang-filters').querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      if (pill.dataset.q !== undefined) $('voice-search').value = pill.dataset.q;
      state.voiceFilter = { language: pill.dataset.lang, self: pill.dataset.self === 'true', page: 1 };
      loadFishVoices();
    });
  });

  // SETTINGS
  function syncSettingsForm() {
    const c = state.config || {};
    $('cfg-key-status').textContent = c.hasFishApiKey
      ? 'Guardada: ' + c.fishApiKeyMasked + ' (dejá vacío para mantenerla)'
      : 'No hay FISH_API_KEY guardada todavía';
    $('cfg-voiceid').value = c.fishVoiceId || '';
    $('cfg-voicename').value = c.fishVoiceName || '';
    $('cfg-model').value = c.fishModel || 's3-pro';
    $('voice-model-select').value = c.fishModel || 's3-pro';
    $('cfg-speed').value = String(c.fishSpeed ?? 1.05);
    $('cfg-latency').value = c.fishLatency || 'normal';
  }

  $('btn-toggle-key').addEventListener('click', () => {
    const inp = $('cfg-apikey');
    const hidden = inp.type === 'password';
    inp.type = hidden ? 'text' : 'password';
    $('btn-toggle-key').textContent = hidden ? 'Ocultar' : 'Mostrar';
  });

  $('btn-save-config').addEventListener('click', async () => {
    const patch = {
      fishVoiceId: $('cfg-voiceid').value.trim(),
      fishVoiceName: $('cfg-voicename').value.trim(),
      fishModel: $('cfg-model').value,
      fishSpeed: Number($('cfg-speed').value) || 1.05,
      fishLatency: $('cfg-latency').value,
    };
    const rawKey = $('cfg-apikey').value.trim();
    if (rawKey) patch.fishApiKey = rawKey;
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      state.config = await res.json();
      $('cfg-apikey').value = '';
      syncSettingsForm();
      renderHeader();
      state.voicesLoaded = false;
      toast('Configuración guardada en ~/.config/demoreel/config.json');
    } else {
      toast('Error guardando configuración', true);
    }
  });

  // SITES & CREDENTIALS VAULT
  function resetSiteForm() {
    $('site-id').value = '';
    $('site-name').value = '';
    $('site-url').value = '';
    $('site-login-url').value = '';
    $('site-email').value = '';
    $('site-password').value = '';
    $('site-notes').value = '';
    $('site-form-title').textContent = 'Guardar sitio y acceso';
    $('btn-save-site').textContent = '+ Guardar sitio';
  }

  function renderSites() {
    const grid = $('sites-grid');
    $('sites-count').textContent = String(state.sites.length);
    if (!state.sites.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:36px;text-align:center;color:var(--text-muted);border:1px dashed var(--border);border-radius:12px;">Todavía no guardaste sitios.<br/>Agregá tu app web o Docker local a la izquierda (URL + correo + contraseña) para grabar sin repetir logins.</div>';
      return;
    }
    grid.innerHTML = state.sites.map((s) => {
      return '<article class="site-card' + (s.hasSession ? ' has-session' : '') + '">' +
        '<div class="site-head">' +
          '<div>' +
            '<h3 class="site-name">' + escHtml(s.name) + '</h3>' +
            '<div class="mono" style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">id: ' + escHtml(s.id) + '</div>' +
          '</div>' +
          '<span class="badge-session ' + (s.hasSession ? 'ok' : 'no') + '">' + (s.hasSession ? 'SESIÓN ACTIVA' : 'SIN SESIÓN') + '</span>' +
        '</div>' +
        '<a class="site-url" href="' + escHtml(s.url) + '" target="_blank" rel="noreferrer">' + escHtml(s.url) + '</a>' +
        (s.loginUrl ? '<div class="mono" style="font-size:10.5px;color:var(--text-muted);">login: ' + escHtml(s.loginUrl) + '</div>' : '') +
        '<div class="site-creds">' +
          (s.email ? '<span class="v-tag">' + escHtml(s.email) + '</span>' : '<span class="v-tag">Sin usuario</span>') +
          (s.hasPassword ? '<span class="v-tag lang">Clave guardada</span>' : '') +
        '</div>' +
        (s.notes ? '<div class="site-notes">' + escHtml(s.notes) + '</div>' : '') +
        '<div class="site-actions">' +
          '<button class="btn-neon btn-sm" data-auto-login="' + escHtml(s.id) + '" style="flex:1;">⚡ Auto-Login</button>' +
          '<button class="btn-outline-neon btn-sm" data-manual-login="' + escHtml(s.id) + '">🌐 Login manual</button>' +
          '<button class="btn-ghost btn-sm" data-edit-site="' + escHtml(s.id) + '">Editar</button>' +
          '<button class="btn-ghost btn-sm" data-del-site="' + escHtml(s.id) + '" style="color:var(--danger);">✕</button>' +
        '</div>' +
      '</article>';
    }).join('');

    grid.querySelectorAll('[data-edit-site]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = state.sites.find((x) => x.id === btn.dataset.editSite);
        if (!s) return;
        $('site-id').value = s.id;
        $('site-name').value = s.name;
        $('site-url').value = s.url;
        $('site-login-url').value = s.loginUrl || '';
        $('site-email').value = s.email || '';
        $('site-password').value = '';
        $('site-notes').value = s.notes || '';
        $('site-form-title').textContent = 'Editar: ' + s.name;
        $('btn-save-site').textContent = 'Guardar cambios';
      });
    });

    grid.querySelectorAll('[data-del-site]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const res = await fetch('/api/sites/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: btn.dataset.delSite }),
        });
        if (res.ok) {
          const data = await res.json();
          state.sites = data.sites || [];
          renderSites();
          toast('Sitio eliminado');
        }
      });
    });

    grid.querySelectorAll('[data-auto-login]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Logueando…';
        try {
          const res = await fetch('/api/sites/login-auto', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: btn.dataset.autoLogin }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Error en auto-login');
          state.sites = data.sites || state.sites;
          renderSites();
          toast('Sesión capturada → ' + data.finalUrl);
        } catch (err) {
          toast(err.message, true);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    grid.querySelectorAll('[data-manual-login]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Cerrá el navegador al terminar…';
        toast('Se abrió Chromium. Iniciá sesión y cerrá la ventana.');
        try {
          const res = await fetch('/api/sites/login-manual', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: btn.dataset.manualLogin }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Error en login manual');
          state.sites = data.sites || state.sites;
          renderSites();
          toast('Sesión manual guardada');
        } catch (err) {
          toast(err.message, true);
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });
  }

  $('btn-toggle-site-pwd').addEventListener('click', () => {
    const inp = $('site-password');
    const hidden = inp.type === 'password';
    inp.type = hidden ? 'text' : 'password';
    $('btn-toggle-site-pwd').textContent = hidden ? 'Ocultar' : 'Ver';
  });
  $('btn-reset-site').addEventListener('click', resetSiteForm);
  $('btn-save-site').addEventListener('click', async () => {
    const payload = {
      id: $('site-id').value.trim() || undefined,
      name: $('site-name').value.trim(),
      url: $('site-url').value.trim(),
      loginUrl: $('site-login-url').value.trim(),
      email: $('site-email').value.trim(),
      password: $('site-password').value,
      notes: $('site-notes').value.trim(),
    };
    if (!payload.url) return toast('Ingresá la URL del sitio', true);
    const res = await fetch('/api/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Error guardando sitio', true);
    state.sites = data.sites || [];
    resetSiteForm();
    renderSites();
    toast('Sitio guardado: ' + data.site.name);
  });

  // Initial load + Live SSE stream
  async function refreshState(showToast = false) {
    const res = await fetch('/api/state');
    if (!res.ok) return;
    const data = await res.json();
    state.config = data.config || {};
    state.sites = data.sites || [];
    state.liveStatus = data.status || { phase: 'idle', frameSeq: 0 };
    state.events = data.events || [];
    state.clips = data.clips || [];
    renderHeader();
    syncSettingsForm();
    renderSites();
    renderClipsList();
    renderEvents();
    if (!state.selectedClipDir && state.clips.length > 0 && state.liveStatus.phase === 'idle') {
      await selectClip(state.clips[0].outDir);
    } else {
      renderStage();
    }
    if (showToast) toast('Actualizado (' + state.clips.length + ' clips)');
  }

  function connectSse() {
    const es = new EventSource('/api/events');
    es.onmessage = async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const prevPhase = state.liveStatus?.phase;
        const prevSeq = state.liveStatus?.frameSeq || 0;
        if (msg.status) state.liveStatus = msg.status;
        if (msg.events) state.events = msg.events;
        if (msg.clips) {
          // Preserve manual order while inserting any brand new clips at top
          const incomingByDir = new Map(msg.clips.map((c) => [c.outDir, c]));
          const ordered = [];
          for (const existing of state.clips) {
            if (incomingByDir.has(existing.outDir)) {
              ordered.push(incomingByDir.get(existing.outDir));
              incomingByDir.delete(existing.outDir);
            }
          }
          for (const added of incomingByDir.values()) ordered.unshift(added);
          state.clips = ordered;
        }
        renderHeader();
        renderEvents();
        renderClipsList();

        const isBusy = !['idle', 'done', 'error'].includes(state.liveStatus.phase);
        if (isBusy && (prevPhase === 'idle' || prevPhase === 'done')) {
          setStageMode('live');
        } else if (state.stageMode === 'live' && (state.liveStatus.frameSeq !== prevSeq || isBusy)) {
          renderStage();
        } else if (prevPhase !== 'done' && state.liveStatus.phase === 'done' && state.liveStatus.outDir) {
          await selectClip(state.liveStatus.outDir, true);
        }
      } catch {}
    };
    es.onerror = () => {
      es.close();
      setTimeout(connectSse, 2000);
    };
  }

  // ---- Inspector Tabs + Voice Editor + Multi-track Music + SFX + Animated Overlays ----
  function switchInspTab(tab) {
    state.inspTab = tab;
    document.querySelectorAll('.insp-tab').forEach((b) => b.classList.toggle('active', b.dataset.insp === tab));
    document.querySelectorAll('.insp-pane').forEach((p) => p.classList.toggle('active', p.id === 'insp-' + tab));
  }
  document.querySelectorAll('.insp-tab').forEach((b) => b.addEventListener('click', () => switchInspTab(b.dataset.insp)));

  function reloadCurrentVideoPreserveTime() {
    const clip = currentClip();
    if (!clip || !clip.videoRel) return;
    const t = video.currentTime || 0;
    video.dataset.clipKey = clip.outDir + '::' + clip.videoRel + '::' + Date.now();
    video.src = mediaUrl(clip.outDir, clip.videoRel);
    video.load();
    video.addEventListener('loadedmetadata', () => { video.currentTime = Math.min(video.duration || t, t); }, { once: true });
  }

  function selectVoiceCue(cueId) {
    state.selectedCueId = cueId;
    switchInspTab('voice');
    renderVoiceEditor();
    renderTimeline();
  }

  function renderVoiceEditor() {
    const cues = state.timeline?.voiceCues || [];
    $('vc-count').textContent = String(cues.length);
    const cue = cues.find((c) => c.id === state.selectedCueId) || null;
    if (cue) {
      $('voice-cue-badge').textContent = cue.id + ' · ' + fmtTime(cue.startMs / 1000) + ' (' + (cue.durationMs / 1000).toFixed(1) + 's)';
      $('vc-text').value = cue.text || '';
      $('vc-start').value = (cue.startMs / 1000).toFixed(1);
      $('vc-speed').value = String(cue.speed ?? state.timeline?.options?.voice?.speed ?? 1.08);
      $('btn-voice-save').disabled = false;
      $('btn-voice-del').disabled = false;
      $('btn-voice-save').textContent = '⚡ Regenerar y Aplicar (2s)';
      // Check overlap with next cue
      const idx = cues.findIndex((c) => c.id === cue.id);
      const next = idx >= 0 && idx + 1 < cues.length ? cues[idx + 1] : null;
      const warnEl = $('vc-overlap-warn');
      if (next && cue.endMs > next.startMs) {
        warnEl.textContent = '⚠ Solapa ' + ((cue.endMs - next.startMs) / 1000).toFixed(1) + 's con ' + next.id + '. Subí un poco la velocidad o acortá el texto.';
        warnEl.style.display = 'block';
      } else {
        warnEl.style.display = 'none';
      }
    } else {
      $('voice-cue-badge').textContent = cues.length ? 'Seleccioná un bloque de voz abajo o en el timeline.' : 'Este clip no tiene cues individuales (podés agregar una nueva voz en el playhead).';
      $('vc-text').value = '';
      $('vc-start').value = (video.currentTime || 0).toFixed(1);
      $('btn-voice-save').disabled = !state.timeline;
      $('btn-voice-del').disabled = true;
      $('btn-voice-save').textContent = '⚡ Crear Voz en Playhead (2s)';
      $('vc-overlap-warn').style.display = 'none';
    }
    $('vc-list').innerHTML = cues.map((c) => {
      const sel = c.id === state.selectedCueId;
      return '<div class="ev-item" data-pick-cue="' + escHtml(c.id) + '" style="cursor:pointer;' + (sel ? 'border-color:var(--neon);' : '') + '">' +
        '<div class="ev-top"><span class="ev-kind">' + escHtml(c.id) + '</span><span>' + fmtTime(c.startMs / 1000) + ' · ' + (c.durationMs / 1000).toFixed(1) + 's</span></div>' +
        '<div class="ev-msg">' + escHtml(c.text) + '</div>' +
      '</div>';
    }).join('');
    $('vc-list').querySelectorAll('[data-pick-cue]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.dataset.pickCue;
        selectVoiceCue(id);
        const found = cues.find((c) => c.id === id);
        if (found) seekMs(found.startMs);
      });
    });
  }

  $('btn-voice-new').addEventListener('click', () => {
    state.selectedCueId = null;
    renderVoiceEditor();
    $('vc-start').value = (video.currentTime || 0).toFixed(1);
    $('vc-text').focus();
  });

  $('btn-voice-save').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    const text = $('vc-text').value.trim();
    if (!text) return toast('Escribí el texto de la voz', true);
    const startMs = Math.round((Number($('vc-start').value) || 0) * 1000);
    const speed = Number($('vc-speed').value) || 1.08;
    $('btn-voice-save').disabled = true;
    $('btn-voice-save').textContent = 'Regenerando…';
    try {
      const endpoint = state.selectedCueId ? '/api/clip-voice-update' : '/api/clip-voice-add';
      const payload = state.selectedCueId
        ? { outDir: clip.outDir, cueId: state.selectedCueId, text, startMs, speed, regenerate: true }
        : { outDir: clip.outDir, text, startMs, speed };
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error regenerando voz');
      state.timeline = data.timeline;
      state.selectedCueId = data.cue?.id || state.selectedCueId;
      if (clip.vttRel) {
        const vr = await fetch(mediaUrl(clip.outDir, clip.vttRel));
        if (vr.ok) state.subtitles = parseVtt(await vr.text());
      }
      renderVoiceEditor();
      renderTimeline();
      reloadCurrentVideoPreserveTime();
      toast('Voz regenerada y aplicada al MP4');
    } catch (e) {
      toast(e.message, true);
    } finally {
      renderVoiceEditor();
    }
  });

  $('btn-voice-del').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip || !state.selectedCueId) return;
    try {
      const res = await fetch('/api/clip-voice-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outDir: clip.outDir, cueId: state.selectedCueId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error eliminando cue');
      state.timeline = data.timeline;
      state.selectedCueId = null;
      renderVoiceEditor();
      renderTimeline();
      reloadCurrentVideoPreserveTime();
      toast('Cue eliminado');
    } catch (e) {
      toast(e.message, true);
    }
  });

  // ---- Music Library & Multi-Track Playlist ----
  async function loadStudioLibraries() {
    try {
      const [mRes, sRes, aRes] = await Promise.all([
        fetch('/api/music/library'),
        fetch('/api/sfx/presets'),
        fetch('/api/assets/list'),
      ]);
      if (mRes.ok) state.musicLibrary = (await mRes.json()).tracks || [];
      if (sRes.ok) state.sfxPresets = (await sRes.json()).presets || [];
      if (aRes.ok) state.assetsLibrary = (await aRes.json()).assets || [];
      renderMusicPanel();
      renderSfxPanel();
      renderOverlaysPanel();
    } catch {}
  }

  $('mus-vol').addEventListener('input', (e) => { $('mus-vol-val').textContent = Math.round(Number(e.target.value) * 100) + '%'; });
  $('mus-duck').addEventListener('input', (e) => { $('mus-duck-val').textContent = Math.round(Number(e.target.value) * 100) + '%'; });

  $('music-upload-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/music/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataBase64: String(reader.result || '') }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error subiendo música');
        state.musicLibrary = data.tracks || [];
        if (!state.playlist.includes(data.name)) state.playlist.push(data.name);
        renderMusicPanel();
        renderTimeline();
        toast('Pista "' + data.name + '" agregada a la playlist');
      } catch (err) {
        toast(err.message, true);
      }
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  });

  function renderMusicPanel() {
    const plEl = $('music-playlist');
    if (state.playlist.length === 0) {
      plEl.innerHTML = '<div style="font-size:11px;color:var(--text-muted);padding:4px 0;">Sin pistas activas (subí un MP3/WAV o sumá de la biblioteca).</div>';
    } else {
      plEl.innerHTML = state.playlist.map((name, i) =>
        '<div class="mini-row" style="background:#0c0c12;border:1px solid #1e2a1e;padding:5px 8px;border-radius:6px;">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a7f3d0;">' + (i + 1) + '. ' + escHtml(name) + '</span>' +
          '<div style="display:flex;gap:3px;flex-shrink:0;">' +
            '<button class="clip-mini-btn" data-pl-up="' + i + '">↑</button>' +
            '<button class="clip-mini-btn" data-pl-down="' + i + '">↓</button>' +
            '<button class="clip-mini-btn" data-pl-rm="' + i + '">✕</button>' +
          '</div>' +
        '</div>'
      ).join('');
      plEl.querySelectorAll('[data-pl-up]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.plUp);
        if (i > 0) { [state.playlist[i - 1], state.playlist[i]] = [state.playlist[i], state.playlist[i - 1]]; renderMusicPanel(); renderTimeline(); }
      }));
      plEl.querySelectorAll('[data-pl-down]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.plDown);
        if (i + 1 < state.playlist.length) { [state.playlist[i + 1], state.playlist[i]] = [state.playlist[i], state.playlist[i + 1]]; renderMusicPanel(); renderTimeline(); }
      }));
      plEl.querySelectorAll('[data-pl-rm]').forEach((b) => b.addEventListener('click', () => {
        state.playlist.splice(Number(b.dataset.plRm), 1); renderMusicPanel(); renderTimeline();
      }));
    }

    const libEl = $('music-library-list');
    if (state.musicLibrary.length === 0) {
      libEl.innerHTML = '<div style="font-size:11px;color:var(--text-muted);">Biblioteca vacía.</div>';
    } else {
      libEl.innerHTML = state.musicLibrary.map((t) =>
        '<div class="mini-row" style="padding:3px 4px;">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escHtml(t.name) + '</span>' +
          '<div style="display:flex;gap:4px;flex-shrink:0;">' +
            '<button class="clip-mini-btn" data-lib-play="' + escHtml(t.name) + '" title="Escuchar">▶</button>' +
            '<button class="clip-mini-btn" data-lib-add="' + escHtml(t.name) + '" title="Sumar a playlist">+</button>' +
            '<button class="clip-mini-btn" data-lib-del="' + escHtml(t.name) + '" title="Borrar">✕</button>' +
          '</div>' +
        '</div>'
      ).join('');
      libEl.querySelectorAll('[data-lib-play]').forEach((b) => b.addEventListener('click', () => {
        const a = $('audio-preview');
        a.src = '/api/music/file?name=' + encodeURIComponent(b.dataset.libPlay);
        a.play().catch(() => {});
      }));
      libEl.querySelectorAll('[data-lib-add]').forEach((b) => b.addEventListener('click', () => {
        state.playlist.push(b.dataset.libAdd); renderMusicPanel(); renderTimeline();
      }));
      libEl.querySelectorAll('[data-lib-del]').forEach((b) => b.addEventListener('click', async () => {
        const res = await fetch('/api/music/library?name=' + encodeURIComponent(b.dataset.libDel), { method: 'DELETE' });
        if (res.ok) { state.musicLibrary = (await res.json()).tracks || []; renderMusicPanel(); }
      }));
    }
  }

  function renderSfxPanel() {
    const pills = $('sfx-preset-pills');
    pills.innerHTML = (state.sfxPresets || []).map((p) =>
      '<span class="sfx-pill">' +
        '<span data-sfx-play="' + escHtml(p.id) + '" title="Escuchar ' + escHtml(p.name) + '">🔊 ' + escHtml(p.id) + '</span>' +
        '<strong data-sfx-add="' + escHtml(p.id) + '" style="color:var(--neon);padding-left:3px;" title="Insertar en playhead">+</strong>' +
      '</span>'
    ).join('');
    pills.querySelectorAll('[data-sfx-play]').forEach((el) => el.addEventListener('click', () => {
      const a = $('audio-preview');
      a.src = '/api/sfx/preview?preset=' + encodeURIComponent(el.dataset.sfxPlay);
      a.play().catch(() => {});
    }));
    pills.querySelectorAll('[data-sfx-add]').forEach((el) => el.addEventListener('click', () => {
      const tMs = Math.round((video.currentTime || 0) * 1000);
      state.manualSfx.push({ id: 'sfx-' + Date.now().toString(36), preset: el.dataset.sfxAdd, timeMs: tMs, volume: 0.65, source: 'manual' });
      renderSfxPanel();
      renderTimeline();
      toast('SFX "' + el.dataset.sfxAdd + '" agregado en ' + fmtTime(tMs / 1000));
    }));

    const list = $('sfx-manual-list');
    list.innerHTML = state.manualSfx.map((sx, i) =>
      '<div class="mini-row" style="padding:2px 4px;">' +
        '<span>🔔 ' + escHtml(sx.preset) + ' @ ' + fmtTime(sx.timeMs / 1000) + '</span>' +
        '<button class="clip-mini-btn" data-sfx-rm="' + i + '">✕</button>' +
      '</div>'
    ).join('');
    list.querySelectorAll('[data-sfx-rm]').forEach((b) => b.addEventListener('click', () => {
      state.manualSfx.splice(Number(b.dataset.sfxRm), 1); renderSfxPanel(); renderTimeline();
    }));
  }

  $('btn-audio-apply').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    $('btn-audio-apply').disabled = true;
    $('btn-audio-apply').textContent = 'Mezclando audio…';
    try {
      const res = await fetch('/api/clip-audio-apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outDir: clip.outDir,
          music: {
            enabled: state.playlist.length > 0,
            tracks: state.playlist,
            volume: Number($('mus-vol').value),
            duck: Number($('mus-duck').value),
            loop: $('mus-loop').checked,
            crossfadeMs: Number($('mus-crossfade').value) || 1200,
          },
          autoSfx: {
            onZoom: $('sfx-auto-zoom').checked,
            onImage: $('sfx-auto-image').checked,
            onMetric: $('sfx-auto-metric').checked,
            onClick: $('sfx-auto-click').checked,
          },
          sfxEvents: state.manualSfx,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error aplicando audio');
      state.timeline = data.timeline;
      renderTimeline();
      reloadCurrentVideoPreserveTime();
      toast('Audio aplicado (' + (data.musicMuxed ? 'música + ducking' : 'voz') + ', ' + (data.sfxMuxed || 0) + ' SFX)');
    } catch (err) {
      toast(err.message, true);
    } finally {
      $('btn-audio-apply').disabled = false;
      $('btn-audio-apply').textContent = '⚡ Aplicar Música & SFX (2s)';
    }
  });

  // ---- Visual Overlays (Animated KPI Metrics, Minimalist Fine Charts & Images + Drag-and-Drop) ----
  const CHART_PRESETS = {
    line: {
      chartType: 'line',
      title: 'Crecimiento semanal',
      badge: '+42% ↗',
      data: 'Lun:18, Mar:26, Mié:34, Jue:48, Vie:68',
      prefix: '$',
      suffix: 'k',
    },
    bar: {
      chartType: 'bar',
      title: 'Ventas por mes',
      badge: 'Récord',
      data: 'Ene:32, Feb:41, Mar:38, Abr:54, May:69',
      prefix: '$',
      suffix: 'k',
    },
    donut: {
      chartType: 'donut',
      title: 'Medios de pago',
      badge: 'Hoy',
      data: 'Efectivo:46, Tarjeta:32, Transferencia:22',
      prefix: '',
      suffix: '%',
    },
  };

  function setOvMode(kind) {
    state.ovKind = kind;
    $('ov-metric-fields').style.display = kind === 'metric' ? 'flex' : 'none';
    $('ov-chart-fields').style.display = kind === 'chart' ? 'flex' : 'none';
    $('ov-image-fields').style.display = kind === 'image' ? 'flex' : 'none';
    $('btn-ov-mode-metric').className = kind === 'metric' ? 'btn-neon btn-sm' : 'btn-ghost btn-sm';
    $('btn-ov-mode-chart').className = kind === 'chart' ? 'btn-neon btn-sm' : 'btn-ghost btn-sm';
    $('btn-ov-mode-image').className = kind === 'image' ? 'btn-neon btn-sm' : 'btn-ghost btn-sm';
    $('ov-sfx').value = kind === 'image' ? 'pop' : 'chime';
  }
  $('btn-ov-mode-metric').addEventListener('click', () => setOvMode('metric'));
  $('btn-ov-mode-chart').addEventListener('click', () => setOvMode('chart'));
  $('btn-ov-mode-image').addEventListener('click', () => setOvMode('image'));
  $('btn-ov-use-time').addEventListener('click', () => { $('ov-start').value = (video.currentTime || 0).toFixed(1); });

  document.querySelectorAll('[data-chart-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = CHART_PRESETS[btn.dataset.chartPreset];
      if (!p) return;
      $('ov-c-type').value = p.chartType;
      $('ov-c-title').value = p.title;
      $('ov-c-badge').value = p.badge;
      $('ov-c-data').value = p.data;
      $('ov-c-prefix').value = p.prefix;
      $('ov-c-suffix').value = p.suffix;
    });
  });

  function parseChartDataClient(raw) {
    const parts = String(raw || '').split(/[\\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const idx = p.lastIndexOf(':');
      if (idx > 0) {
        const label = p.slice(0, idx).trim();
        const num = Number(p.slice(idx + 1).replace(/[^0-9.-]/g, ''));
        if (Number.isFinite(num)) out.push({ label: label || ('#' + (i + 1)), value: num });
      } else {
        const num = Number(p.replace(/[^0-9.-]/g, ''));
        if (Number.isFinite(num)) out.push({ label: '#' + (i + 1), value: num });
      }
    }
    return out.length ? out : [{ label: 'A', value: 35 }, { label: 'B', value: 65 }];
  }

  function parseSparklineClient(raw) {
    const nums = String(raw || '').split(/[\\s,;]+/).map((s) => Number(s.replace(/[^0-9.-]/g, ''))).filter((n) => Number.isFinite(n));
    return nums.length >= 2 ? nums : undefined;
  }

  $('asset-upload-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/assets/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataBase64: String(reader.result || '') }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error subiendo imagen');
        state.assetsLibrary = data.assets || [];
        renderOverlaysPanel();
        $('ov-img-select').value = data.name;
        toast('Imagen "' + data.name + '" guardada');
      } catch (err) {
        toast(err.message, true);
      }
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  });

  async function saveOverlaysToServer() {
    const clip = currentClip();
    if (!clip) return;
    await fetch('/api/clip-overlays-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outDir: clip.outDir, overlays: state.overlays }),
    }).catch(() => {});
  }

  $('btn-ov-add').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return toast('Seleccioná un clip primero', true);
    const [x, y, width, height] = $('ov-pos').value.split(',').map(Number);
    const startMs = Math.max(0, Math.round((Number($('ov-start').value) || 0) * 1000));
    const endMs = startMs + Math.max(500, Math.round((Number($('ov-dur').value) || 4.5) * 1000));
    const effect = $('ov-effect').value;
    const sfx = $('ov-sfx').value;
    let ov;
    if (state.ovKind === 'metric') {
      ov = {
        id: 'ov-' + Date.now().toString(36),
        kind: 'metric',
        title: $('ov-m-title').value.trim() || 'Métrica',
        value: $('ov-m-value').value.trim() || '100',
        prefix: $('ov-m-prefix').value,
        delta: $('ov-m-delta').value.trim(),
        sparkline: parseSparklineClient($('ov-m-spark').value),
        theme: $('ov-m-theme').value,
        countUp: true,
        x, y, width, height: Math.min(26, height), startMs, endMs, effect, sfx,
      };
    } else if (state.ovKind === 'chart') {
      ov = {
        id: 'ov-' + Date.now().toString(36),
        kind: 'chart',
        chartType: $('ov-c-type').value,
        title: $('ov-c-title').value.trim() || 'Gráfico',
        badge: $('ov-c-badge').value.trim(),
        data: parseChartDataClient($('ov-c-data').value),
        unitPrefix: $('ov-c-prefix').value,
        unitSuffix: $('ov-c-suffix').value,
        theme: $('ov-c-theme').value,
        showGrid: true,
        x, y, width: Math.max(30, width), height: Math.max(28, height), startMs, endMs, effect, sfx,
      };
    } else {
      const src = $('ov-img-select').value;
      if (!src) return toast('Subí o elegí una imagen primero', true);
      ov = {
        id: 'ov-' + Date.now().toString(36),
        kind: 'image',
        src,
        label: src,
        x, y, width, height, startMs, endMs, effect, sfx, borderRadius: 16, shadow: true,
      };
    }
    state.overlays.push(ov);
    await saveOverlaysToServer();
    renderOverlaysPanel();
    renderTimeline();
    seekMs(startMs + 350);
    renderLiveOverlays(startMs + 350, true);
    if (sfx && sfx !== 'none') {
      const a = $('audio-preview');
      a.src = '/api/sfx/preview?preset=' + encodeURIComponent(sfx);
      a.play().catch(() => {});
    }
    toast('Elemento agregado (arrastralo sobre el video para ubicarlo)');
  });

  function renderOverlaysPanel() {
    const sel = $('ov-img-select');
    const prev = sel.value;
    sel.innerHTML = (state.assetsLibrary || []).map((a) => '<option value="' + escHtml(a.name) + '">' + escHtml(a.name) + '</option>').join('');
    if (prev && state.assetsLibrary.some((a) => a.name === prev)) sel.value = prev;
    $('ov-asset-status').textContent = state.assetsLibrary.length + ' guardadas';

    $('ov-count').textContent = String(state.overlays.length);
    const list = $('ov-list');
    list.innerHTML = state.overlays.map((ov, i) => {
      const lbl = ov.kind === 'chart'
        ? ((ov.chartType === 'donut' ? '◔ ' : ov.chartType === 'bar' ? '▮ ' : '📈 ') + escHtml(ov.title))
        : ov.kind === 'metric'
          ? ('📊 ' + escHtml(ov.title) + ': ' + escHtml((ov.prefix || '') + ov.value))
          : ('🖼️ ' + escHtml(ov.label || ov.src));
      return '<div class="mini-row" style="background:#0c0c12;border:1px solid #20202b;padding:5px 8px;border-radius:6px;">' +
        '<span data-ov-seek="' + ov.startMs + '" style="cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
          lbl + ' · ' + fmtTime(ov.startMs / 1000) +
        '</span>' +
        '<button class="clip-mini-btn" data-ov-rm="' + i + '">✕</button>' +
      '</div>';
    }).join('');
    list.querySelectorAll('[data-ov-seek]').forEach((el) => el.addEventListener('click', () => {
      const ms = Number(el.dataset.ovSeek) + 400;
      seekMs(ms);
      renderLiveOverlays(ms, true);
    }));
    list.querySelectorAll('[data-ov-rm]').forEach((b) => b.addEventListener('click', async () => {
      state.overlays.splice(Number(b.dataset.ovRm), 1);
      await saveOverlaysToServer();
      renderOverlaysPanel();
      renderTimeline();
      renderLiveOverlays((video.currentTime || 0) * 1000, true);
    }));
  }

  // ---- Minimalist Live SVG Chart & KPI Engine (mirrors src/charts.ts) ----
  function getThemeTokensClient(theme) {
    if (theme === 'minimal-light') return { bg: 'rgba(250,249,245,0.94)', border: 'rgba(17,17,20,0.14)', accent: '#111114', accentSoft: 'rgba(17,17,20,0.08)', text: '#111114', muted: '#6b7280', grid: 'rgba(17,17,20,0.08)', track: 'rgba(17,17,20,0.09)', series: ['#111114', '#3b82f6', '#10b981', '#f59e0b', '#6366f1'] };
    if (theme === 'obsidian-gold') return { bg: 'linear-gradient(160deg,rgba(16,15,13,0.94),rgba(8,8,9,0.97))', border: 'rgba(229,193,123,0.28)', accent: '#E5C17B', accentSoft: 'rgba(229,193,123,0.14)', text: '#faf7f0', muted: '#a8a29e', grid: 'rgba(229,193,123,0.09)', track: 'rgba(255,255,255,0.07)', series: ['#E5C17B', '#c49a52', '#8b7355', '#f3dec0', '#64748b'] };
    if (theme === 'crimson') return { bg: 'linear-gradient(155deg,rgba(22,9,14,0.95),rgba(9,5,8,0.97))', border: 'rgba(230,76,98,0.30)', accent: '#E64C62', accentSoft: 'rgba(230,76,98,0.14)', text: '#fff5f7', muted: '#a1959b', grid: 'rgba(255,255,255,0.06)', track: 'rgba(255,255,255,0.08)', series: ['#E64C62', '#f59e0b', '#fb7185', '#c084fc', '#38bdf8'] };
    if (theme === 'arctic' || theme === 'glass') return { bg: 'linear-gradient(155deg,rgba(10,15,26,0.88),rgba(6,10,18,0.94))', border: 'rgba(56,189,248,0.28)', accent: '#38BDF8', accentSoft: 'rgba(56,189,248,0.14)', text: '#f0f9ff', muted: '#94a3b8', grid: 'rgba(148,163,184,0.10)', track: 'rgba(255,255,255,0.08)', series: ['#38BDF8', '#818cf8', '#2dd4bf', '#a78bfa', '#60a5fa'] };
    if (theme === 'dark') return { bg: 'rgba(11,11,14,0.94)', border: 'rgba(255,255,255,0.14)', accent: '#F4F4F5', accentSoft: 'rgba(255,255,255,0.09)', text: '#fafafa', muted: '#a1a1aa', grid: 'rgba(255,255,255,0.06)', track: 'rgba(255,255,255,0.08)', series: ['#F4F4F5', '#a1a1aa', '#71717a', '#38bdf8', '#B6FF00'] };
    return { bg: 'linear-gradient(155deg,rgba(10,12,10,0.94),rgba(5,6,7,0.97))', border: 'rgba(182,255,0,0.26)', accent: '#B6FF00', accentSoft: 'rgba(182,255,0,0.12)', text: '#f7f9f5', muted: '#9ca3af', grid: 'rgba(255,255,255,0.06)', track: 'rgba(255,255,255,0.07)', series: ['#B6FF00', '#38bdf8', '#a78bfa', '#fbbf24', '#fb7185'] };
  }

  function smoothPathClient(pts) {
    if (!pts.length) return '';
    let d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += ' C ' + (p1.x + (p2.x - p0.x) / 6).toFixed(1) + ' ' + (p1.y + (p2.y - p0.y) / 6).toFixed(1) + ', ' +
        (p2.x - (p3.x - p1.x) / 6).toFixed(1) + ' ' + (p2.y - (p3.y - p1.y) / 6).toFixed(1) + ', ' +
        p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
    }
    return d;
  }

  function samplePolyClient(pts, t) {
    if (!pts.length) return { x: 0, y: 0 };
    if (pts.length === 1) return pts[0];
    const cl = Math.max(0, Math.min(1, t)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(cl));
    const f = cl - i;
    return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
  }

  function fmtCompactClient(v, pre, suf) {
    const a = Math.abs(v);
    let s = a >= 1e6 ? (v / 1e6).toFixed(1).replace(/\\.0$/, '') + 'M' : a >= 1e4 ? Math.round(v / 1e3) + 'k' : a >= 1e3 ? (v / 1e3).toFixed(1).replace(/\\.0$/, '') + 'k' : Number.isInteger(v) ? String(v) : v.toFixed(1);
    return (pre || '') + s + (suf || '');
  }

  function buildSparklineClient(vals, accent, p, uid) {
    if (!vals || vals.length < 2) return '';
    const W = 240, H = 36, px = 4, py = 5;
    const mn = Math.min(...vals), mx = Math.max(...vals), sp = Math.max(1e-6, mx - mn);
    const pts = vals.map((v, i) => ({ x: px + (i / (vals.length - 1)) * (W - px * 2), y: H - py - ((v - mn) / sp) * (H - py * 2) }));
    const path = smoothPathClient(pts);
    const area = path + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + H + ' L ' + pts[0].x.toFixed(1) + ' ' + H + ' Z';
    const eased = 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
    const head = samplePolyClient(pts, eased);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible;">' +
      '<defs><linearGradient id="spg-' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + accent + '" stop-opacity="0.25"/><stop offset="100%" stop-color="' + accent + '" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="spc-' + uid + '"><rect x="0" y="-6" width="' + (W * eased).toFixed(1) + '" height="' + (H + 12) + '"/></clipPath></defs>' +
      '<g clip-path="url(#spc-' + uid + ')"><path d="' + area + '" fill="url(#spg-' + uid + ')"/><path d="' + path + '" fill="none" stroke="' + accent + '" stroke-width="1.6" stroke-linecap="round"/></g>' +
      (eased > 0.04 ? '<circle cx="' + head.x.toFixed(1) + '" cy="' + head.y.toFixed(1) + '" r="3" fill="' + accent + '"/><circle cx="' + head.x.toFixed(1) + '" cy="' + head.y.toFixed(1) + '" r="6.5" fill="' + accent + '" opacity="0.22"/>' : '') +
    '</svg>';
  }

  function buildChartSvgClient(ov, tk, p) {
    const data = ov.data && ov.data.length ? ov.data : [{ label: 'A', value: 40 }, { label: 'B', value: 60 }];
    const uid = String(ov.id || 'c').replace(/[^a-zA-Z0-9]/g, '');
    const eased = 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3);
    const pre = ov.unitPrefix || '', suf = ov.unitSuffix || '';

    if (ov.chartType === 'line') {
      const W = 380, H = 170, pL = 10, pR = 14, pT = 20, pB = 24, pW = W - pL - pR, pH = H - pT - pB;
      const vals = data.map((d) => d.value), mn = Math.min(0, ...vals), mx = Math.max(...vals) * 1.12 || 1, sp = Math.max(1e-6, mx - mn);
      const pts = data.map((d, i) => ({ x: pL + (data.length === 1 ? pW / 2 : (i / (data.length - 1)) * pW), y: pT + pH - ((d.value - mn) / sp) * pH, label: d.label, value: d.value }));
      const lp = smoothPathClient(pts);
      const ap = lp + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + (pT + pH) + ' L ' + pts[0].x.toFixed(1) + ' ' + (pT + pH) + ' Z';
      const head = samplePolyClient(pts, eased);
      const grid = [0.25, 0.5, 0.75, 1].map((f) => '<line x1="' + pL + '" y1="' + (pT + pH * (1 - f)).toFixed(1) + '" x2="' + (W - pR) + '" y2="' + (pT + pH * (1 - f)).toFixed(1) + '" stroke="' + tk.grid + '" stroke-width="0.8" stroke-dasharray="2 4"/>').join('');
      const labels = pts.map((pt) => '<text x="' + pt.x.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" fill="' + tk.muted + '" font-size="10" font-weight="500">' + escHtml(pt.label) + '</text>').join('');
      const last = pts[pts.length - 1];
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:100%;display:block;overflow:visible;">' +
        '<defs><linearGradient id="lg-' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + tk.accent + '" stop-opacity="0.24"/><stop offset="100%" stop-color="' + tk.accent + '" stop-opacity="0"/></linearGradient>' +
        '<clipPath id="lc-' + uid + '"><rect x="0" y="0" width="' + (pL + pW * eased + 6).toFixed(1) + '" height="' + H + '"/></clipPath></defs>' +
        grid + '<line x1="' + pL + '" y1="' + (pT + pH) + '" x2="' + (W - pR) + '" y2="' + (pT + pH) + '" stroke="' + tk.grid + '" stroke-width="1"/>' +
        '<g clip-path="url(#lc-' + uid + ')"><path d="' + ap + '" fill="url(#lg-' + uid + ')"/><path d="' + lp + '" fill="none" stroke="' + tk.accent + '" stroke-width="2" stroke-linecap="round"/></g>' +
        (eased > 0.02 ? '<circle cx="' + head.x.toFixed(1) + '" cy="' + head.y.toFixed(1) + '" r="3.5" fill="' + tk.accent + '"/><circle cx="' + head.x.toFixed(1) + '" cy="' + head.y.toFixed(1) + '" r="8" fill="' + tk.accent + '" opacity="0.22"/>' : '') +
        (eased > 0.72 ? '<text x="' + Math.min(W - 8, last.x).toFixed(1) + '" y="' + Math.max(13, last.y - 9).toFixed(1) + '" text-anchor="end" fill="' + tk.text + '" font-size="11.5" font-weight="700">' + escHtml(fmtCompactClient(last.value, pre, suf)) + '</text>' : '') +
        labels + '</svg>';
    }

    if (ov.chartType === 'bar') {
      const W = 380, H = 170, pL = 10, pR = 10, pT = 20, pB = 24, pW = W - pL - pR, pH = H - pT - pB;
      const mx = Math.max(...data.map((d) => Math.max(0, d.value)), 1) * 1.12;
      const peak = Math.max(...data.map((d) => d.value));
      const slotW = pW / data.length, barW = Math.min(30, Math.max(8, slotW * 0.44));
      const bars = data.map((d, i) => {
        const st = data.length > 1 ? (i / (data.length - 1)) * 0.34 : 0;
        const lp = 1 - Math.pow(1 - Math.max(0, Math.min(1, (p - st) / Math.max(0.2, 1 - st))), 3);
        const bh = Math.max(2, (Math.max(0, d.value) / mx) * pH) * lp;
        const bx = pL + i * slotW + (slotW - barW) / 2, by = pT + pH - bh;
        const hi = d.value === peak || i === data.length - 1;
        return '<g><rect x="' + bx.toFixed(1) + '" y="' + pT + '" width="' + barW.toFixed(1) + '" height="' + pH + '" rx="4" fill="' + tk.track + '" opacity="0.35"/>' +
          '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="4" fill="' + (d.color || (hi ? tk.accent : tk.track)) + '"/>' +
          '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + Math.max(12, by - 5).toFixed(1) + '" text-anchor="middle" fill="' + (hi ? tk.accent : tk.muted) + '" opacity="' + Math.max(0, Math.min(1, (lp - 0.5) * 2)).toFixed(2) + '" font-size="10" font-weight="' + (hi ? 700 : 500) + '">' + escHtml(fmtCompactClient(d.value, pre, suf)) + '</text>' +
          '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" fill="' + tk.muted + '" font-size="10">' + escHtml(d.label) + '</text></g>';
      }).join('');
      return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:100%;display:block;overflow:visible;"><line x1="' + pL + '" y1="' + (pT + pH) + '" x2="' + (W - pR) + '" y2="' + (pT + pH) + '" stroke="' + tk.grid + '" stroke-width="1"/>' + bars + '</svg>';
    }

    // Donut thin ring
    const W = 380, H = 170, cx = 86, cy = 85, r = 56, sw = 10.5, circ = 2 * Math.PI * r;
    const total = data.reduce((a, d) => a + Math.max(0, d.value), 0) || 1;
    let acc = 0;
    const gap = data.length > 1 ? 3.5 : 0;
    const arcs = data.map((d, i) => {
      const frac = Math.max(0, d.value) / total;
      const sFrac = acc; acc += frac;
      const vis = Math.max(0, Math.min(1, (eased - sFrac) / Math.max(1e-5, frac)));
      const len = Math.max(0, frac * circ * vis - (vis > 0.08 ? gap : 0));
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + (d.color || tk.series[i % tk.series.length]) + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + len.toFixed(1) + ' ' + circ.toFixed(1) + '" stroke-dashoffset="' + (-(sFrac * circ)).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    }).join('');
    const top = [...data].sort((a, b) => b.value - a.value)[0];
    const topPct = Math.round(((top?.value || 0) / total) * 100 * (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)));
    const legend = data.slice(0, 5).map((d, i) => {
      const pctV = Math.round((Math.max(0, d.value) / total) * 100);
      const ly = 32 + i * 26;
      return '<g><circle cx="178" cy="' + ly + '" r="3.6" fill="' + (d.color || tk.series[i % tk.series.length]) + '"/><text x="190" y="' + (ly + 3.5) + '" fill="' + tk.text + '" font-size="11.5" font-weight="500">' + escHtml(d.label.slice(0, 16)) + '</text><text x="' + (W - 8) + '" y="' + (ly + 3.5) + '" text-anchor="end" fill="' + tk.muted + '" font-size="11" font-weight="600">' + pctV + '%</text></g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:100%;display:block;overflow:visible;"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + tk.track + '" stroke-width="' + sw + '"/>' + arcs +
      '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" fill="' + tk.text + '" font-size="21" font-weight="700">' + topPct + '%</text>' +
      '<text x="' + cx + '" y="' + (cy + 20) + '" text-anchor="middle" fill="' + tk.muted + '" font-size="9" font-weight="600">' + escHtml((top?.label || '').toUpperCase().slice(0, 11)) + '</text>' + legend + '</svg>';
  }

  let activeDrag = null;

  function attachOverlayDrag(el, ov) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const layer = $('overlay-preview-layer');
      const rect = layer.getBoundingClientRect();
      el.classList.add('dragging');
      el.setPointerCapture(e.pointerId);
      const badge = document.createElement('div');
      badge.className = 'ov-drag-badge';
      el.appendChild(badge);
      activeDrag = {
        ov,
        el,
        badge,
        startX: e.clientX,
        startY: e.clientY,
        origX: ov.x,
        origY: ov.y,
        rect,
      };
    });
    el.addEventListener('pointermove', (e) => {
      if (!activeDrag || activeDrag.el !== el) return;
      const dxPct = ((e.clientX - activeDrag.startX) / activeDrag.rect.width) * 100;
      const dyPct = ((e.clientY - activeDrag.startY) / activeDrag.rect.height) * 100;
      let nx = Math.max(1, Math.min(98 - activeDrag.ov.width, activeDrag.origX + dxPct));
      let ny = Math.max(1, Math.min(98 - activeDrag.ov.height, activeDrag.origY + dyPct));
      // Subtle snap to clean grid edges
      if (Math.abs(nx - 4) < 1.5) nx = 4;
      if (Math.abs(ny - 8) < 1.5) ny = 8;
      if (Math.abs((nx + activeDrag.ov.width / 2) - 50) < 1.8) nx = 50 - activeDrag.ov.width / 2;
      activeDrag.ov.x = Math.round(nx * 10) / 10;
      activeDrag.ov.y = Math.round(ny * 10) / 10;
      el.style.left = activeDrag.ov.x + '%';
      el.style.top = activeDrag.ov.y + '%';
      activeDrag.badge.textContent = 'X ' + Math.round(activeDrag.ov.x) + '% · Y ' + Math.round(activeDrag.ov.y) + '%';
    });
    el.addEventListener('pointerup', async () => {
      if (!activeDrag || activeDrag.el !== el) return;
      el.classList.remove('dragging');
      activeDrag.badge.remove();
      activeDrag = null;
      await saveOverlaysToServer();
      toast('Posición guardada');
    });
  }

  function renderLiveOverlays(curMs, forceRebuild = false) {
    const layer = $('overlay-preview-layer');
    if (!layer || (state.stageMode !== 'final' && state.stageMode !== 'raw')) {
      if (layer) { layer.innerHTML = ''; layer.dataset.ovKey = ''; }
      return;
    }
    if (activeDrag) return; // Don't clobber DOM mid-drag
    const active = (state.overlays || []).filter((o) => curMs >= o.startMs && curMs <= o.endMs);
    const key = active.map((o) => o.id).join('|');
    if (forceRebuild || layer.dataset.ovKey !== key) {
      layer.dataset.ovKey = key;
      layer.innerHTML = '';
      for (const ov of active) {
        const el = document.createElement('div');
        el.className = 'ov-live-item ov-fx-' + (ov.effect || 'pop');
        el.dataset.ovId = ov.id;
        el.style.left = ov.x + '%';
        el.style.top = ov.y + '%';
        el.style.width = ov.width + '%';
        el.style.height = ov.height + '%';
        if (ov.kind === 'image') {
          el.style.borderRadius = (ov.borderRadius ?? 14) + 'px';
          el.style.overflow = 'hidden';
          el.style.boxShadow = '0 14px 36px rgba(0,0,0,0.65)';
          el.style.border = '1px solid rgba(255,255,255,0.16)';
          el.style.background = 'rgba(8,8,10,0.45)';
          el.innerHTML = '<img src="/api/assets/file?name=' + encodeURIComponent(ov.src) + '" style="width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;" />';
        } else if (ov.kind === 'chart') {
          const tk = getThemeTokensClient(ov.theme);
          el.style.background = tk.bg;
          el.style.border = '1px solid ' + tk.border;
          el.style.borderRadius = '16px';
          el.style.padding = '12px 14px';
          el.style.display = 'flex';
          el.style.flexDirection = 'column';
          el.style.justifyContent = 'space-between';
          el.style.boxShadow = '0 20px 48px rgba(0,0,0,0.65)';
          el.style.backdropFilter = 'blur(14px)';
          el.style.position = 'absolute';
          el.style.overflow = 'hidden';
          el.innerHTML =
            '<div style="position:absolute;top:0;left:0;right:0;height:1.5px;background:linear-gradient(90deg,' + tk.accent + ',transparent 80%);"></div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0;">' +
              '<span style="font-size:10.5px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:' + tk.text + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(ov.title) + '</span>' +
              (ov.badge ? '<span style="padding:2px 8px;border-radius:99px;background:' + tk.accentSoft + ';border:1px solid ' + tk.border + ';color:' + tk.accent + ';font-size:10px;font-weight:600;">' + escHtml(ov.badge) + '</span>' : '<span style="width:6px;height:6px;border-radius:99px;background:' + tk.accent + ';"></span>') +
            '</div>' +
            '<div class="ov-chart-slot" style="flex:1;min-height:0;margin-top:4px;"></div>';
        } else {
          const tk = getThemeTokensClient(ov.theme);
          el.style.background = tk.bg;
          el.style.border = '1px solid ' + tk.border;
          el.style.borderRadius = '14px';
          el.style.padding = '12px 14px';
          el.style.display = 'flex';
          el.style.flexDirection = 'column';
          el.style.justifyContent = 'space-between';
          el.style.boxShadow = '0 18px 42px rgba(0,0,0,0.65)';
          el.style.backdropFilter = 'blur(14px)';
          el.style.overflow = 'hidden';
          el.innerHTML =
            '<div style="position:absolute;top:0;left:0;right:0;height:1.5px;background:linear-gradient(90deg,' + tk.accent + ',transparent 85%);"></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:10px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:' + tk.muted + ';">' + escHtml(ov.title) + '</span><span style="width:6px;height:6px;border-radius:99px;background:' + tk.accent + ';box-shadow:0 0 8px ' + tk.accent + ';"></span></div>' +
            '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">' +
              '<div class="ov-m-num" style="font-size:clamp(18px,2.2vw,28px);font-weight:700;letter-spacing:-0.03em;color:' + tk.text + ';font-variant-numeric:tabular-nums;">' + escHtml((ov.prefix || '') + ov.value + (ov.suffix || '')) + '</div>' +
              (ov.delta ? '<span style="padding:2px 8px;border-radius:99px;background:' + tk.accentSoft + ';border:1px solid ' + tk.border + ';color:' + tk.accent + ';font-size:10px;font-weight:600;white-space:nowrap;">' + escHtml(ov.delta) + '</span>' : '') +
            '</div>' +
            (ov.sparkline && ov.sparkline.length >= 2 ? '<div class="ov-spark-slot" style="height:30px;margin-top:2px;"></div>' : '');
        }
        attachOverlayDrag(el, ov);
        layer.appendChild(el);
      }
    }

    // Update live animation progress (1.1s draw/count-up window)
    for (const ov of active) {
      const node = layer.querySelector('[data-ov-id="' + ov.id + '"]');
      if (!node) continue;
      const animMs = Math.min(1150, Math.max(450, (ov.endMs - ov.startMs) * 0.45));
      const p = Math.min(1, Math.max(0, (curMs - ov.startMs) / animMs));
      const tk = getThemeTokensClient(ov.theme);
      if (ov.kind === 'chart') {
        const slot = node.querySelector('.ov-chart-slot');
        if (slot) slot.innerHTML = buildChartSvgClient(ov, tk, p);
      } else if (ov.kind === 'metric') {
        if (ov.countUp !== false) {
          const numEl = node.querySelector('.ov-m-num');
          if (numEl) {
            const rawNum = Number(String(ov.value).replace(/\\./g, '').replace(',', '.').replace(/[^0-9.-]/g, ''));
            if (Number.isFinite(rawNum)) {
              const eased = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
              numEl.textContent = (ov.prefix || '') + Math.round(rawNum * eased).toLocaleString('es-AR') + (ov.suffix || '');
            }
          }
        }
        if (ov.sparkline && ov.sparkline.length >= 2) {
          const spSlot = node.querySelector('.ov-spark-slot');
          if (spSlot) spSlot.innerHTML = buildSparklineClient(ov.sparkline, tk.accent, p, String(ov.id).replace(/[^a-zA-Z0-9]/g, ''));
        }
      }
    }
  }

  // Smooth 60fps animation ticker while video is playing
  let animRaf = 0;
  function tickOverlayAnim() {
    if (!video.paused && !video.ended) {
      renderLiveOverlays((video.currentTime || 0) * 1000);
      animRaf = requestAnimationFrame(tickOverlayAnim);
    } else {
      animRaf = 0;
    }
  }
  video.addEventListener('play', () => { if (!animRaf) animRaf = requestAnimationFrame(tickOverlayAnim); });
  video.addEventListener('seeked', () => renderLiveOverlays((video.currentTime || 0) * 1000));

  $('btn-ov-bake').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    $('btn-ov-bake').disabled = true;
    $('btn-ov-bake').textContent = 'Horneando 30fps…';
    try {
      const res = await fetch('/api/clip-overlays-bake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outDir: clip.outDir, overlays: state.overlays }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error horneando overlays');
      state.timeline = data.timeline;
      reloadCurrentVideoPreserveTime();
      toast('Gráficos & overlays horneados en 30fps (' + data.baked.overlayCount + ') + SFX');
    } catch (err) {
      toast(err.message, true);
    } finally {
      $('btn-ov-bake').disabled = false;
      $('btn-ov-bake').textContent = '⚡ Hornear Gráficos & Overlays (30fps)';
    }
  });

  // ---- Phase 2: Manual Zoom Regions ----
  function renderZoomRegionsList() {
    const list = $('zoom-regions-list');
    const zooms = state.timeline?.zoomRegions || [];
    if (!zooms.length) {
      list.innerHTML = '<div style="font-size:11px;color:var(--text-muted);">Sin zooms registrados aún.</div>';
      return;
    }
    list.innerHTML = zooms.map((z) =>
      '<div class="mini-row" style="padding:3px 5px;background:#0b0b10;border:1px solid #1d1d26;border-radius:5px;">' +
        '<span data-z-seek="' + z.startMs + '" style="cursor:pointer;">🎯 ' + z.depth + 'x · ' + fmtTime(z.startMs / 1000) + '–' + fmtTime(z.endMs / 1000) + '</span>' +
        '<button class="clip-mini-btn" data-z-del="' + escHtml(z.id) + '" title="Eliminar">✕</button>' +
      '</div>'
    ).join('');
    list.querySelectorAll('[data-z-seek]').forEach((el) => el.addEventListener('click', () => seekMs(Number(el.dataset.zSeek))));
    list.querySelectorAll('[data-z-del]').forEach((b) => b.addEventListener('click', async () => {
      const clip = currentClip();
      if (!clip) return;
      const res = await fetch('/api/clip-zoom-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outDir: clip.outDir, zoomId: b.dataset.zDel }),
      });
      if (res.ok) {
        state.timeline = (await res.json()).timeline;
        renderZoomRegionsList();
        renderTimeline();
        toast('Zoom eliminado (aplicá Rezoom para renderizar)');
      }
    }));
  }

  $('btn-zoom-add').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return toast('Seleccioná un clip primero', true);
    const startMs = Math.round((video.currentTime || 0) * 1000);
    const durationMs = Math.round((Number($('mz-dur').value) || 2.5) * 1000);
    const depth = Number($('mz-depth').value) || 3;
    const res = await fetch('/api/clip-zoom-add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ outDir: clip.outDir, startMs, durationMs, depth, cx: 0.5, cy: 0.5 }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Error agregando zoom', true);
    state.timeline = data.timeline;
    renderZoomRegionsList();
    renderTimeline();
    toast('Zoom ' + depth + 'x agregado en ' + fmtTime(startMs / 1000));
  });

  // ---- Phase 2: Export Tab (Burn-in Captions, 9:16 Vertical Reels, YouTube Chapters) ----
  async function loadClipExports() {
    const clip = currentClip();
    if (!clip) return;
    try {
      const res = await fetch('/api/clip-chapters?dir=' + encodeURIComponent(clip.outDir));
      if (!res.ok) return;
      const data = await res.json();
      $('exp-chapters').value = data.chapters || '';
      const list = $('exp-files-list');
      const exps = data.exports || [];
      if (!exps.length) {
        list.innerHTML = '<div style="font-size:11px;color:var(--text-muted);">Todavía no generaste exportaciones extra.</div>';
      } else {
        list.innerHTML = exps.map((f) =>
          '<div class="mini-row" style="padding:4px 6px;background:#0c0c12;border:1px solid #1e1e29;border-radius:6px;">' +
            '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escHtml(f.name) + '</span>' +
            '<a href="' + escHtml(f.url) + '" download="' + escHtml(f.name) + '" class="btn-outline-neon btn-sm" style="text-decoration:none;padding:2px 7px;font-size:10.5px;">⬇</a>' +
          '</div>'
        ).join('');
      }
    } catch {}
  }

  $('btn-copy-chapters').addEventListener('click', async () => {
    const txt = $('exp-chapters').value;
    if (!txt) return;
    try { await navigator.clipboard.writeText(txt); toast('Capítulos YouTube copiados'); }
    catch { $('exp-chapters').select(); document.execCommand('copy'); toast('Capítulos copiados'); }
  });

  $('btn-burn-subs').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    $('btn-burn-subs').disabled = true;
    $('btn-burn-subs').textContent = 'Quemando subtítulos…';
    try {
      const res = await fetch('/api/clip-captions-burn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outDir: clip.outDir, style: $('exp-cap-style').value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error quemando subtítulos');
      await loadClipExports();
      toast('Exportado: ' + data.file);
    } catch (e) {
      toast(e.message, true);
    } finally {
      $('btn-burn-subs').disabled = false;
      $('btn-burn-subs').textContent = '✨ Quemar Subtítulos en MP4';
    }
  });

  $('btn-export-vertical').addEventListener('click', async () => {
    const clip = currentClip();
    if (!clip) return;
    $('btn-export-vertical').disabled = true;
    $('btn-export-vertical').textContent = 'Exportando 9:16…';
    try {
      const res = await fetch('/api/clip-export-vertical', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outDir: clip.outDir,
          burnCaptions: $('exp-vert-subs').checked,
          captionStyle: $('exp-cap-style').value,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error exportando 9:16');
      await loadClipExports();
      toast('Reel 9:16 listo: ' + data.file);
    } catch (e) {
      toast(e.message, true);
    } finally {
      $('btn-export-vertical').disabled = false;
      $('btn-export-vertical').textContent = '📱 Exportar Reel 9:16';
    }
  });

  refreshState().then(() => { loadStudioLibraries(); connectSse(); });
})();
</script>
</body>
</html>`;
}
