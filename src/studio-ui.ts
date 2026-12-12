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
    background: transparent;
    color: var(--neon);
    border-color: var(--neon-border);
    padding: 6px 11px;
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

  .btn-sm { padding: 5px 10px; font-size: 11.5px; border-radius: 6px; }

  /* Inputs */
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
    grid-template-columns: 286px 1fr 312px;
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
          <span><i class="dot" style="background:var(--danger);"></i>Recortes (Trims)</span>
          <span><i class="dot" style="background:var(--voice);"></i>Voz Fish Audio</span>
          <span><i class="dot" style="background:#fff;border:1px solid var(--neon);"></i>Acciones</span>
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
          <span class="track-label">Recortes</span>
          <div class="track-lane" id="lane-trims"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Voz</span>
          <div class="track-lane" id="lane-voice"></div>
        </div>
        <div class="track-row">
          <span class="track-label">Acciones</span>
          <div class="track-lane" id="lane-actions"></div>
        </div>
      </div>
    </section>

    <!-- Right Inspector & Live Console -->
    <aside class="inspector">
      <div class="panel-header">
        <span class="panel-title">Ajustes de Zoom &amp; Corte</span>
      </div>
      <div class="inspector-section">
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
      </div>

      <div class="panel-header">
        <span class="panel-title">Actividad en vivo <span class="count-pill" id="events-count">0</span></span>
      </div>
      <div class="events-wrap">
        <div class="events-list" id="events-list"></div>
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
    $('btn-rezoom').disabled = !tl;
    if (!tl) return;
    const z = tl.options?.zoom || {};
    $('opt-maxdepth').value = String(z.maxDepth ?? 3);
    $('opt-lead').value = String(z.leadMs ?? 350);
    $('opt-hold').value = String(z.holdMs ?? 800);
    $('opt-autozoom').checked = z.auto !== false;
    $('opt-trimidle').checked = Boolean(tl.options?.trimIdle);
    $('opt-showkeys').checked = Boolean(tl.options?.look?.showKeys);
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
    const laneActions = $('lane-actions');
    const ruler = $('ruler');

    laneZooms.innerHTML = '';
    laneTrims.innerHTML = '';
    laneVoice.innerHTML = '';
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
      el.className = 'block-voice';
      el.style.left = pct(vc.startMs) + '%';
      el.style.width = Math.max(2, pct(vc.durationMs)) + '%';
      el.textContent = vc.text;
      el.title = vc.text + ' (' + (vc.durationMs / 1000).toFixed(1) + 's)';
      el.addEventListener('click', (e) => { e.stopPropagation(); seekMs(vc.startMs); });
      laneVoice.appendChild(el);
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
  ['ruler', 'lane-zooms', 'lane-trims', 'lane-voice', 'lane-actions'].forEach((id) => {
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

  refreshState().then(connectSse);
})();
</script>
</body>
</html>`;
}
