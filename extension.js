const vscode = require('vscode');
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { nextCycleQuote } = require('./src/quotes');
const { SPRITE_LIST, SPRITE_CATEGORIES } = require('./src/sprites');
const { spawn } = require('child_process');
const SPONSOR_URL = 'https://github.com/sponsors/AbhiChokshi';
const {
  THEMES,
  WEATHERS,
  DESK_FONTS,
  DESK_STYLES,
  DESK_SIZES,
  DESK_COLORS,
  HAIR_STYLES,
  HAIR_COLORS,
  SKIN_TONES,
  OUTFITS,
  ACCESSORIES,
  DEFAULT_CHARACTER,
  levelFromXp,
  nextTheme,
  nextWeather,
  sanitizeCharacter,
  sanitizeHexColor,
  sanitizeDeskFont,
  sanitizeDeskStyle,
  sanitizeDeskSize,
  shouldIgnoreSave,
  normalizeCursor,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  buildQuests,
  evaluateAchievements,
  dayKey,
  recordDailyXp,
  buildHeatmap,
  computeStreak,
  pushFeedEvent,
  formatClock,
} = require('./src/state');

function discoverGitRoots() {
  const roots = new Set();
  const folders = vscode.workspace.workspaceFolders || [];
  for (const f of folders) {
    const p = f.uri.fsPath;
    if (fs.existsSync(path.join(p, '.git'))) {
      roots.add(p);
      continue;
    }
    try {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        const child = path.join(p, entry.name);
        if (fs.existsSync(path.join(child, '.git'))) roots.add(child);
        if (roots.size >= 8) break;
      }
    } catch {}
  }
  return [...roots].slice(0, 8);
}

function readRepoInfo(cwd) {
  return new Promise((resolve) => {
    execFile('git', ['status', '--porcelain', '-b'], { cwd, timeout: 2500, maxBuffer: 256 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      const header = lines[0] || '';
      const branchMatch = header.match(/^##\s+([^\.\s]+)/);
      const dirty = Math.max(0, lines.length - 1);
      execFile('git', ['rev-parse', 'HEAD'], { cwd, timeout: 2000 }, (err2, shaOut) => {
        resolve({
          name: path.basename(cwd),
          path: cwd,
          branch: branchMatch ? branchMatch[1] : 'HEAD',
          dirty,
          sha: err2 ? '' : shaOut.trim(),
        });
      });
    });
  });
}

function countDiagnostics() {
  let errors = 0;
  let warnings = 0;
  for (const [, list] of vscode.languages.getDiagnostics()) {
    for (const d of list) {
      if (d.severity === vscode.DiagnosticSeverity.Error) errors++;
      else if (d.severity === vscode.DiagnosticSeverity.Warning) warnings++;
    }
  }
  return { errors, warnings };
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function shortTime(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

class PixelStudioController {
  constructor(context) {
    this.context = context;
    this.views = new Map();
    this.statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
    this.statusBar.command = 'pixelStudio.open';
    this.statusBar.tooltip = 'Open Pixel Studio';

    this.keystrokes = [];
    this.prevErrors = 0;
    this.errors = 0;
    this.warnings = 0;
    this.repos = [];
    this.repoShas = new Map();
    this.debugging = false;
    this.celebrateUntil = 0;
    this.commitUntil = 0;
    this.savedUntil = 0;
    this.focusEndAt = 0;
    this.lastActivity = Date.now();
    this.lastEyeNudge = Date.now();
    this.eyeReminder = false;
    this.lastQuoteAt = 0;
    this.lastMood = 'idle';
    this.currentQuote = '';
    this.quoteIndex = 1;
    this.quoteTotal = 1;
    this.activity = [];
    this.claimedQuests = new Set();
    this.lastCursorPostAt = 0;
    this.cursorTimer = null;
    this.pendingCursor = null;
    this.mouseProc = null;
    this.mouseBuf = '';

    // Persistent state (decoupled roomTheme, weather, lampOn, character & desk plaque!)
    const gs = context.globalState;
    const legacyTheme = vscode.workspace.getConfiguration('pixelStudio').get('theme', 'tokyo-midnight');
    this.roomTheme = gs.get('pixelStudio.roomTheme', THEMES.includes(legacyTheme) ? legacyTheme : 'tokyo-midnight');
    this.weather = gs.get('pixelStudio.weather', 'starry');
    if (!WEATHERS.includes(this.weather)) this.weather = 'starry';
    this.lampOn = gs.get('pixelStudio.lampOn', true);
    this.reducedMotion = gs.get('pixelStudio.reducedMotion', vscode.workspace.getConfiguration('pixelStudio').get('reducedMotion', false));
    this.ignoreSettingsSaveUntil = 0;
    this.character = sanitizeCharacter(gs.get('pixelStudio.character', DEFAULT_CHARACTER));
    this.quoteCursor = Number(gs.get('pixelStudio.quoteCursor', 0)) || 0;
    this.deskText = String(gs.get('pixelStudio.deskText', '') || '').trim().slice(0, 32);
    this.deskTextColor = sanitizeHexColor(gs.get('pixelStudio.deskTextColor', '#00F5D4'));
    this.deskTextFont = sanitizeDeskFont(gs.get('pixelStudio.deskTextFont', 'pixel'));
    this.deskTextStyle = sanitizeDeskStyle(gs.get('pixelStudio.deskTextStyle', 'clean'));
    this.deskTextSize = sanitizeDeskSize(gs.get('pixelStudio.deskTextSize', 'wide'));

    this.xp = gs.get('pixelStudio.xp', 0);
    this.coffees = gs.get('pixelStudio.coffees', 1);
    this.pets = gs.get('pixelStudio.pets', 0);
    this.slayed = gs.get('pixelStudio.slayed', 0);
    this.totalSaves = gs.get('pixelStudio.saves', 0);
    this.miniBugs = gs.get('pixelStudio.miniBugs', 0);
    this.focusDone = gs.get('pixelStudio.focusDone', 0);
    this.commits = gs.get('pixelStudio.commits', 0);
    this.nightActions = gs.get('pixelStudio.nightActions', 0);
    this.peakWpmEver = gs.get('pixelStudio.peakWpmEver', 0);
    this.dailyXp = gs.get('pixelStudio.dailyXp', {});
    this.dailyGoalDate = gs.get('pixelStudio.dailyGoalDate', '');
    this.dailyGoal = this.dailyGoalDate === dayKey(Date.now()) ? gs.get('pixelStudio.dailyGoal', '') : '';

    this.sessionSaves = 0;
    this.sessionSlayed = 0;
    this.sessionPeakWpm = 0;
    this.sessionFocusDone = 0;
    this.sessionMiniBugs = 0;
    this.sessionCommits = 0;

    this.rotateQuote('idle', true);
    this.logEvent('Pixel Studio v0.13.0 ready', 0);
    this.updateStatusBar();
  }

  getConfig() {
    const cfg = vscode.workspace.getConfiguration('pixelStudio');
    return {
      reducedMotion: this.reducedMotion,
      showQuotes: cfg.get('showQuotes', true),
      showStatusBar: cfg.get('showStatusBar', true),
      eyeCareMinutes: cfg.get('eyeCareMinutes', 20),
      customQuotes: cfg.get('customQuotes', []),
    };
  }

  makeProvider(mode) {
    return {
      resolveWebviewView: (view) => {
        view.title = 'Pixel Studio';
        this.attachWebview(view, mode, () => view.onDidDispose(() => {
          this.views.delete(view);
          this.syncGlobalMouseTracker();
        }));
      },
    };
  }

  openEditorTab() {
    const panel = vscode.window.createWebviewPanel(
      'pixelStudio.tab',
      'Pixel Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'media'))],
      },
    );
    this.attachWebview(panel, 'tab', () => panel.onDidDispose(() => {
      this.views.delete(panel);
      this.syncGlobalMouseTracker();
    }));
  }

  attachWebview(host, mode, registerDispose) {
    this.views.set(host, mode);
    host.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'media'))],
    };
    const nonce = crypto.randomBytes(16).toString('hex');
    const mediaDir = path.join(this.context.extensionPath, 'media');
    const scriptUri = host.webview.asWebviewUri(vscode.Uri.file(path.join(mediaDir, 'webview.js')));
    const audioUri = host.webview.asWebviewUri(vscode.Uri.file(path.join(mediaDir, 'audio.js')));
    host.webview.html = this.buildHtml(nonce, audioUri, scriptUri, mode);

    host.webview.onDidReceiveMessage((msg) => this.handleMessage(msg));
    registerDispose();
    this.pushState();
    this.syncGlobalMouseTracker();
  }

  buildHtml(nonce, audioUri, scriptUri, mode) {
    const isTab = mode === 'tab';
    const hairStyleOpts = HAIR_STYLES.map((h) => `<button type="button" class="w-pill" data-hair-style="${h}">${h}</button>`).join('');
    const hairColorOpts = HAIR_COLORS.map((c) => `<button type="button" class="w-swatch" data-hair-color="${c}" style="background:${c}" title="${c}" aria-label="Hair color ${c}"></button>`).join('');
    const skinOpts = SKIN_TONES.map((c) => `<button type="button" class="w-swatch" data-skin="${c}" style="background:${c}" title="${c}" aria-label="Skin tone ${c}"></button>`).join('');
    const outfitOpts = OUTFITS.map((o) => `<button type="button" class="w-pill" data-outfit="${o}">${o}</button>`).join('');
    const accOpts = ACCESSORIES.map((a) => `<button type="button" class="w-pill" data-acc="${a}">${a}</button>`).join('');
    const themeOpts = THEMES.map((t) => `<button type="button" class="w-pill" data-room-theme="${t}">${t.split('-')[0]}</button>`).join('');
    const weatherOpts = WEATHERS.map((w) => `<button type="button" class="w-pill" data-weather="${w}">${w}</button>`).join('');
    const deskColorOpts = DESK_COLORS.map((c) => `<button type="button" class="w-swatch" data-desk-color="${c}" style="background:${c}" title="${c}" aria-label="Desk text color ${c}"></button>`).join('');
    const deskFontOpts = DESK_FONTS.map((f) => `<button type="button" class="w-pill" data-desk-font="${f}">${f}</button>`).join('');
    const deskStyleOpts = DESK_STYLES.map((s) => `<button type="button" class="w-pill" data-desk-style="${s}">${s}</button>`).join('');
    const deskSizeOpts = DESK_SIZES.map((s) => `<button type="button" class="w-pill" data-desk-size="${s}">${s === 'sm' ? 'Small' : s === 'md' ? 'Med' : s === 'wide' ? 'Wide' : 'Full'}</button>`).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: transparent; color: var(--vscode-foreground);
    font-family: var(--vscode-font-family);
    overflow: hidden;
  }
  .shell {
    container-type: size;
    container-name: studio;
    width: 100%; height: 100%;
    overflow-x: hidden; overflow-y: auto;
    display: flex; flex-direction: column;
  }
  .layout {
    display: flex; flex-direction: column; gap: 6px;
    width: 100%; min-height: 100%;
    padding: 0;
  }
  .stage-col {
    position: sticky; top: 0; z-index: 15; flex-shrink: 0;
    background: var(--vscode-sideBar-background, #0b1020);
  }
  .stage {
    position: relative; width: 100%;
    aspect-ratio: 16 / 10;
    background: #070B1E;
    overflow: hidden;
    display: flex; align-items: center; justify-content: center;
  }
  canvas#scene {
    display: block; width: 100%; height: 100%;
    object-fit: contain;
    image-rendering: -moz-crisp-edges;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
  }
  .chip {
    position: absolute; top: 6px; font-size: 9px; font-family: ui-monospace, monospace;
    font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;
    padding: 2px 6px; border-radius: 3px; background: rgba(7,11,30,0.78); color: #E2E8F0;
    border: 1px solid rgba(255,255,255,0.14); pointer-events: none;
  }
  .mood-chip { left: 6px; }
  .toast {
    right: 6px; color: #00F5D4; border-color: rgba(0,245,212,0.4);
    opacity: 0; transform: translateY(-4px); transition: opacity 0.2s ease, transform 0.2s ease;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .game-badge {
    position: absolute; bottom: 6px; left: 6px; right: 6px; display: none;
    justify-content: space-between; font-size: 9px; font-family: ui-monospace, monospace; font-weight: 700;
    padding: 3px 7px; border-radius: 3px; background: rgba(10,14,26,0.88); color: #FFD166;
    border: 1px solid rgba(255,209,102,0.42); pointer-events: none;
  }
  .game-badge.show { display: flex; }

  .xpbar { height: 2px; width: 100%; background: rgba(148,163,184,0.2); overflow: hidden; flex-shrink: 0; }
  .xpfill { height: 100%; width: 0%; background: linear-gradient(90deg, #00F5D4, #38BDF8, #A78BFA); transition: width 0.35s ease; }

  .min-status {
    display: flex; flex-direction: column; align-items: stretch; gap: 2px;
    padding: 3px 6px 5px; font-size: 9.5px; font-family: ui-monospace, monospace; opacity: 0.88;
  }
  .min-status .min-top { display: flex; justify-content: space-between; align-items: center; }
  .min-status .mini-q {
    white-space: normal; word-break: break-word; line-height: 1.3;
    font-style: italic; opacity: 0.78; cursor: pointer; font-family: var(--vscode-font-family);
    font-size: 10px;
  }

  .hud-zone { display: flex; flex-direction: column; gap: 8px; padding: 6px 8px 10px; }
  .hud-block {
    border-top: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.18));
    padding-top: 7px; display: flex; flex-direction: column; gap: 5px;
  }
  .hud-block:first-child { border-top: none; padding-top: 0; }
  .sec-head {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 9px; text-transform: uppercase; letter-spacing: 0.7px; opacity: 0.65; font-weight: 700;
  }
  .rank-line { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font-size: 11px; }
  .rank-line b { font-weight: 700; }
  .sub { font-size: 10px; opacity: 0.72; font-family: ui-monospace, monospace; }
  .quote-full { font-size: 11px; line-height: 1.45; font-style: italic; opacity: 0.9; cursor: pointer; }
  .meta-row { display: flex; flex-wrap: wrap; gap: 10px; font-size: 10px; font-family: ui-monospace, monospace; opacity: 0.85; }
  .meta-row b { color: var(--vscode-foreground); }

  .goal-input {
    width: 100%; background: rgba(148,163,184,0.08); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.22); border-radius: 3px; padding: 4px 6px;
    font-size: 11px; font-family: inherit; outline: none;
  }
  .goal-input:focus { border-color: #38BDF8; }
  .repos { display: flex; flex-wrap: wrap; gap: 4px; }
  .repo-pill {
    font-size: 9px; font-family: ui-monospace, monospace; padding: 2px 5px; border-radius: 2px;
    background: rgba(56,189,248,0.1); border: 1px solid rgba(56,189,248,0.25); color: #7DD3FC;
  }
  .repo-pill.dirty { background: rgba(251,191,36,0.12); border-color: rgba(251,191,36,0.35); color: #FDE68A; }
  .heatmap { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }
  .hm-col { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 8.5px; font-family: ui-monospace, monospace; opacity: 0.72; }
  .hm-cell { width: 100%; height: 10px; border-radius: 2px; background: rgba(148,163,184,0.14); }
  .hm-cell.l1 { background: rgba(0,245,212,0.28); }
  .hm-cell.l2 { background: rgba(0,245,212,0.5); }
  .hm-cell.l3 { background: rgba(56,189,248,0.75); }
  .hm-cell.l4 { background: #00F5D4; }
  .quest { display: flex; flex-direction: column; gap: 2px; font-size: 10px; }
  .quest-top { display: flex; justify-content: space-between; gap: 4px; }
  .quest.done { opacity: 0.55; text-decoration: line-through; }
  .qbar { height: 2px; background: rgba(148,163,184,0.18); overflow: hidden; }
  .qfill { height: 100%; background: #00F5D4; transition: width 0.3s ease; }
  .badges { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .badge-item { text-align: center; padding: 4px 2px; border-radius: 3px; font-size: 8.5px; opacity: 0.34; filter: grayscale(1); border: 1px solid transparent; }
  .badge-item.unlocked { opacity: 1; filter: none; border-color: rgba(0,245,212,0.35); background: rgba(0,245,212,0.06); }
  .badge-item b { display: block; font-size: 12px; }
  .feed { display: flex; flex-direction: column; gap: 2px; font-size: 9.5px; font-family: ui-monospace, monospace; }
  .feed-item { display: flex; gap: 6px; opacity: 0.82; }
  .feed-item .ts { opacity: 0.48; flex-shrink: 0; }
  .nudge {
    display: none; align-items: center; justify-content: space-between; gap: 6px;
    background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.35);
    border-radius: 3px; padding: 5px 8px; font-size: 10px;
  }
  .nudge.show { display: flex; }
  button.flat-btn {
    background: rgba(148,163,184,0.12); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.25); border-radius: 3px;
    font-size: 10px; padding: 3px 8px; cursor: pointer; font-family: inherit;
  }
  button.flat-btn:hover { background: rgba(56,189,248,0.18); }

  /* 4-Mode Auto-Adapting Container Layout (driven by ResizeObserver data-layout + @container CSS) */
  body[data-layout="compact"] .hud-zone,
  body[data-layout="compact"] .only-full { display: none; }
  body[data-layout="compact"] .min-status { display: flex; }

  body[data-layout="tall"] .min-status,
  body[data-layout="tall"] .only-full { display: none; }
  body[data-layout="tall"] .hud-zone { display: flex; }

  body[data-layout="wide"] .layout {
    flex-direction: row; align-items: stretch; gap: 10px; padding: 6px 8px; height: 100%; overflow: hidden;
  }
  body[data-layout="wide"] .stage-col {
    flex: 0 0 auto; height: 100%; max-height: calc(100vh - 14px);
    aspect-ratio: 16 / 10; display: flex; flex-direction: column;
  }
  body[data-layout="wide"] .stage { flex: 1; aspect-ratio: 16 / 10; border-radius: 4px; }
  body[data-layout="wide"] .min-status,
  body[data-layout="wide"] .only-full { display: none; }
  body[data-layout="wide"] .hud-zone {
    flex: 1; min-width: 0; overflow-y: auto; padding: 0;
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-content: start;
  }
  body[data-layout="wide"] .hud-block { border-top: none; padding-top: 0; }
  body[data-layout="wide"] .wide-span { grid-column: 1 / -1; }

  body[data-layout="full"] .layout { max-width: 820px; margin: 0 auto; padding: 14px 16px; gap: 10px; }
  body[data-layout="full"] .stage { border-radius: 6px; border: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.24)); }
  body[data-layout="full"] .min-status { display: none; }
  body[data-layout="full"] .hud-zone { padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  body[data-layout="full"] .hud-block { border-top: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.18)); padding-top: 8px; }
  body[data-layout="full"] .full-span { grid-column: 1 / -1; }

  /* CSS @container fallback for smooth progressive sizing */
  @container studio (max-width: 379px) and (max-height: 259px) {
    .hud-zone, .only-full { display: none !important; }
    .min-status { display: flex !important; }
  }
  @container studio (min-width: 380px) and (max-height: 360px) {
    .layout { flex-direction: row !important; align-items: stretch; gap: 10px; padding: 6px 8px; height: 100%; }
    .stage-col { flex: 0 0 auto; height: 100%; aspect-ratio: 16 / 10; }
    .hud-zone { flex: 1; display: grid !important; grid-template-columns: 1fr 1fr; gap: 10px; align-content: start; overflow-y: auto; padding: 0; }
  }

  /* Inline Non-Blocking Wardrobe & Desk Plaque Drawer (never covers the canvas!) */
  .wardrobe-drawer {
    display: none; flex-direction: column; gap: 8px;
    background: var(--vscode-editorWidget-background, rgba(17,24,39,0.92));
    border: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.28));
    border-radius: 5px; padding: 9px; margin: 0 6px 8px;
    font-size: 10px;
  }
  .wardrobe-drawer.open { display: flex; }
  body.wardrobe-open .hud-zone { display: none !important; }
  body[data-layout="wide"] .wardrobe-drawer {
    flex: 1; min-width: 0; margin: 0; overflow-y: auto; max-height: calc(100vh - 14px);
  }
  body[data-layout="full"] .stage-col { max-width: 680px; margin: 0 auto; width: 100%; }
  body[data-layout="full"] .wardrobe-drawer { margin: 0; }
  .wardrobe-head { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 700; letter-spacing: 0.4px; }
  .w-group { display: flex; flex-direction: column; gap: 4px; }
  .w-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.6px; opacity: 0.65; }
  .w-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
  .w-pill {
    background: rgba(148,163,184,0.1); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.22); border-radius: 3px;
    padding: 3px 7px; font-size: 9.5px; cursor: pointer; font-family: ui-monospace, monospace;
    text-transform: capitalize;
  }
  .w-pill:hover { border-color: #38BDF8; }
  .w-pill.active { background: rgba(0,245,212,0.18); border-color: #00F5D4; color: #00F5D4; }
  .w-swatch {
    width: 18px; height: 18px; border-radius: 3px; border: 2px solid transparent; cursor: pointer; padding: 0;
  }
  .w-swatch.active { border-color: #00F5D4; transform: scale(1.08); }
  .w-color-input {
    width: 24px; height: 18px; padding: 0; border: 1px solid rgba(148,163,184,0.35);
    border-radius: 3px; background: transparent; cursor: pointer;
  }
  /* Distinct master filter tab bar vs character results grid */
  .w-filter-bar {
    display: flex; flex-wrap: wrap; gap: 2px;
    background: rgba(9, 13, 24, 0.72);
    border: 1px solid rgba(148,163,184,0.18);
    border-radius: 5px; padding: 3px;
  }
  .w-tab {
    background: transparent; color: rgba(226,232,240,0.68);
    border: none; border-bottom: 2px solid transparent; border-radius: 3px 3px 0 0;
    padding: 3px 6px; font-size: 9px; font-weight: 700; letter-spacing: 0.3px;
    text-transform: uppercase; cursor: pointer; font-family: inherit;
  }
  .w-tab:hover { color: #F8FAFC; background: rgba(148,163,184,0.12); }
  .w-tab.active {
    color: #00F5D4; background: rgba(0,245,212,0.1); border-bottom-color: #00F5D4;
  }
  .w-results-meta {
    font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.6px;
    opacity: 0.55; margin-top: 2px; padding-left: 2px;
  }
  .w-results-grid {
    display: flex; flex-wrap: wrap; gap: 4px; max-height: 145px; overflow-y: auto;
    background: rgba(148,163,184,0.04); border: 1px solid rgba(148,163,184,0.14);
    border-radius: 5px; padding: 6px;
  }
  .w-vol-row { display: flex; align-items: center; gap: 6px; font-size: 9.5px; opacity: 0.85; }
  .w-vol-row input[type="range"] { flex: 1; accent-color: #00F5D4; height: 14px; }
  .w-divider { height: 1px; background: rgba(148,163,184,0.18); margin: 2px 0; }
  .w-gap6 { gap: 6px; }
  .w-flex-gap4 { display: flex; gap: 4px; }
  .w-mt2 { margin-top: 2px; }
  .w-m0 { margin: 0; }
  .w-between { justify-content: space-between; }
  .w-no-caps { text-transform: none; }
  .w-quests { display: flex; flex-direction: column; gap: 5px; }
  .w-op60 { opacity: 0.6; }
  .hidden { display: none !important; }
</style>
</head>
<body data-mode="${mode}" data-layout="${isTab ? 'full' : 'compact'}">
  <div class="shell" id="shell">
    <div class="layout">
      <div class="stage-col">
        <div class="stage" id="stage">
          <canvas id="scene" width="320" height="200"></canvas>
          <div class="chip mood-chip" id="moodChip">IDLE</div>
          <div class="chip toast" id="toast"></div>
          <div class="game-badge" id="gameBadge"><span id="gameScore">BUGS 0</span><span id="gameTime">20s</span></div>
        </div>
        <div class="xpbar"><div class="xpfill" id="xpfill"></div></div>
        <div class="min-status">
          <div class="min-top"><span id="stats">LV 1 · WPM 0</span><span id="minThemeHint" class="w-op60"></span></div>
          <span class="mini-q" id="miniQuote" title="Click for next quote"></span>
        </div>
      </div>

      <div class="wardrobe-drawer" id="wardrobeDrawer" role="region" aria-label="Wardrobe">
        <div class="wardrobe-head">
          <span>WARDROBE</span>
          <button class="flat-btn" id="btnCloseWardrobe" type="button">Done</button>
        </div>
        <div class="w-group">
          <div class="w-label">Characters</div>
          <input class="goal-input" id="charSearch" type="search" placeholder="Search character..." />
          <div class="w-filter-bar" id="charCats" role="tablist" aria-label="Character categories"></div>
          <div class="w-results-meta" id="charResultCount"></div>
          <div class="w-results-grid" id="charGrid"></div>
        </div>
        <div id="customFields" class="w-group w-gap6">
          <div class="w-group"><div class="w-label">Hair Style</div><div class="w-row">${hairStyleOpts}</div></div>
          <div class="w-group"><div class="w-label">Hair Color</div><div class="w-row">${hairColorOpts}</div></div>
          <div class="w-group"><div class="w-label">Skin Tone</div><div class="w-row">${skinOpts}</div></div>
          <div class="w-group"><div class="w-label">Outfit</div><div class="w-row">${outfitOpts}</div></div>
          <div class="w-group"><div class="w-label">Accessory</div><div class="w-row">${accOpts}</div></div>
        </div>
        <div class="w-divider"></div>
        <div class="w-group">
          <div class="w-label">Desk Nameplate</div>
          <div class="w-flex-gap4">
            <input class="goal-input" id="deskTextInput" type="text" maxlength="32" placeholder="Name or text..." />
            <button class="flat-btn" id="btnClearDesk" type="button">Clear</button>
          </div>
          <div class="w-label w-mt2">Style</div>
          <div class="w-row">${deskStyleOpts}</div>
          <div class="w-label w-mt2">Size</div>
          <div class="w-row">${deskSizeOpts}</div>
          <div class="w-label w-mt2">Font</div>
          <div class="w-row">${deskFontOpts}</div>
          <div class="w-label w-mt2">Color</div>
          <div class="w-row">${deskColorOpts}<input type="color" id="deskColorPicker" class="w-color-input" title="Custom color" aria-label="Custom desk color" /></div>
        </div>
        <div class="w-divider"></div>
        <div class="w-group">
          <div class="w-label">Room Theme</div>
          <div class="w-row">${themeOpts}</div>
        </div>
        <div class="w-group">
          <div class="w-label">Weather</div>
          <div class="w-row">${weatherOpts}</div>
        </div>
        <div class="w-divider"></div>
        <div class="w-group">
          <div class="w-label">Music &amp; Ambience</div>
          <div class="w-row" id="audioModes"></div>
          <div class="w-vol-row"><span>Vol</span><input type="range" id="audioVol" min="0" max="100" value="22" aria-label="Music volume" /><span id="audioVolPct">22%</span></div>
        </div>
        <div class="w-divider"></div>
        <div class="w-row w-between">
          <span class="w-label w-m0">Free &amp; offline</span>
          <button class="w-pill w-no-caps" id="btnSponsor" type="button" title="Support on GitHub Sponsors">♥ Sponsor</button>
        </div>
      </div>

      <div class="hud-zone">
        <div class="nudge full-span wide-span" id="eyeNudge">
          <span>20-20-20 eye break — look far away 20s</span>
          <button class="flat-btn" id="btnEyeDone" type="button">Done +10 XP</button>
        </div>

        <div class="hud-block">
          <div class="sec-head"><span>Status</span><span id="streakLabel">0d streak</span></div>
          <div class="rank-line"><b id="rankTitle">Lv.1 Pixel Apprentice</b><span class="sub" id="xpMeta">0 XP</span></div>
          <div class="meta-row">
            <span><b id="kWpm">0</b> WPM</span>
            <span><b id="kErr">0</b> ERR</span>
            <span><b id="kDirty">0</b> DIRTY</span>
            <span><b id="kCoffee">1</b> ☕</span>
          </div>
          <input class="goal-input" id="goalInput" type="text" maxlength="80" placeholder="Today's #1 ship goal..." />
        </div>

        <div class="hud-block">
          <div class="sec-head"><span>Dispatch</span><span id="quoteMood">IDLE</span></div>
          <div class="quote-full" id="quote" title="Click for another quote"></div>
        </div>

        <div class="hud-block">
          <div class="sec-head"><span>Session Quests</span><span id="questCount">0/6</span></div>
          <div id="quests" class="w-quests"></div>
        </div>

        <div class="hud-block">
          <div class="sec-head"><span>7-Day XP</span><span id="repoCount">0 repos</span></div>
          <div class="heatmap" id="heatmap"></div>
          <div class="repos" id="repos"></div>
        </div>

        <div class="hud-block only-full">
          <div class="sec-head"><span>Trophies</span><span id="badgeCount">0/8</span></div>
          <div class="badges" id="badges"></div>
        </div>

        <div class="hud-block only-full">
          <div class="sec-head"><span>Activity</span><span id="slayStat">0 fixed · 0 commits</span></div>
          <div class="feed" id="feed"></div>
        </div>
      </div>
    </div>
  </div>

  <script nonce="${nonce}" src="${escapeHtml(audioUri.toString())}"></script>
  <script nonce="${nonce}" src="${escapeHtml(scriptUri.toString())}"></script>
</body>
</html>`;
  }

  logEvent(text, xp = 0) {
    this.activity = pushFeedEvent(this.activity, shortTime(Date.now()), text, xp, 7);
  }

  rotateQuote(_mood, force = false) {
    const now = Date.now();
    if (!force && now - this.lastQuoteAt < 18000) return;
    const cfg = this.getConfig();
    const picked = nextCycleQuote(this.quoteCursor, cfg.customQuotes);
    this.currentQuote = picked.quote;
    this.quoteIndex = picked.index;
    this.quoteTotal = picked.total;
    this.quoteCursor = picked.nextCursor;
    this.context.globalState.update('pixelStudio.quoteCursor', this.quoteCursor);
    this.lastQuoteAt = now;
  }

  addXp(delta) {
    if (!delta) return;
    const now = Date.now();
    this.xp += delta;
    this.dailyXp = recordDailyXp(this.dailyXp, now, delta);
    this.context.globalState.update('pixelStudio.xp', this.xp);
    this.context.globalState.update('pixelStudio.dailyXp', this.dailyXp);
    const h = new Date(now).getHours();
    if (h >= 1 && h < 5) {
      this.nightActions++;
      this.context.globalState.update('pixelStudio.nightActions', this.nightActions);
    }
    this.updateStatusBar();
  }

  updateStatusBar() {
    const cfg = this.getConfig();
    if (!cfg.showStatusBar) {
      this.statusBar.hide();
      return;
    }
    const lvl = levelFromXp(this.xp);
    const streak = computeStreak(this.dailyXp, Date.now());
    const dirtyTotal = this.repos.reduce((s, r) => s + r.dirty, 0);
    const focusPart = this.focusEndAt > Date.now() ? ` · ⏱${formatClock((this.focusEndAt - Date.now()) / 1000)}` : '';
    this.statusBar.text = `$(device-desktop) Lv.${lvl.level} · ${streak}d${dirtyTotal > 0 ? ` · ●${dirtyTotal}` : ''}${focusPart}`;
    this.statusBar.show();
  }

  checkQuestRewards() {
    const quests = buildQuests({
      saves: this.sessionSaves,
      slayed: this.sessionSlayed,
      peakWpm: this.sessionPeakWpm,
      focusDone: this.sessionFocusDone,
      miniBugs: this.sessionMiniBugs,
      commits: this.sessionCommits,
    });
    for (const q of quests) {
      if (q.done && !this.claimedQuests.has(q.id)) {
        this.claimedQuests.add(q.id);
        this.addXp(q.xp);
        this.logEvent(`Quest: ${q.label}`, q.xp);
      }
    }
    return quests;
  }

  broadcast(message) {
    for (const host of this.views.keys()) {
      host.webview.postMessage(message);
    }
  }

  onCursorSelection(ev) {
    if (!ev || !ev.textEditor || !ev.selections || !ev.selections[0] || this.views.size === 0) return;
    const editor = ev.textEditor;
    const pos = ev.selections[0].active;
    const vr = editor.visibleRanges && editor.visibleRanges[0];
    const startLine = vr ? vr.start.line : Math.max(0, pos.line - 20);
    const endLine = vr ? Math.max(startLine + 1, vr.end.line) : startLine + 40;
    const position = vscode.workspace.getConfiguration('pixelStudio').get('position', 'explorer');
    const norm = normalizeCursor(pos.line, pos.character, startLine, endLine, 100, position);
    this.pendingCursor = norm;
    const now = Date.now();
    const elapsed = now - this.lastCursorPostAt;
    if (elapsed >= 30) {
      this.lastCursorPostAt = now;
      this.broadcast({ type: 'cursorMove', nx: norm.nx, ny: norm.ny });
      this.pendingCursor = null;
    } else if (!this.cursorTimer) {
      this.cursorTimer = setTimeout(() => {
        this.cursorTimer = null;
        if (this.pendingCursor) {
          this.lastCursorPostAt = Date.now();
          this.broadcast({ type: 'cursorMove', nx: this.pendingCursor.nx, ny: this.pendingCursor.ny });
          this.pendingCursor = null;
        }
      }, 30 - elapsed);
    }
  }

  startGlobalMouseTracker() {
    if (this.mouseProc) return;
    if (process.platform === 'linux' && (process.env.DISPLAY || process.env.WAYLAND_DISPLAY)) {
      const py = [
        'import ctypes, os, re, subprocess, sys, time',
        '# 1. Preferred on native GNOME Wayland: optional read-only D-Bus helper (no unsafe mode, no root).',
        'try:',
        '  from gi.repository import Gio, GLib',
        '  bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)',
        '  def read_dbus():',
        '    res = bus.call_sync("org.gnome.Shell", "/io/github/abofficial/DevDioramaPointer", "io.github.abofficial.DevDioramaPointer", "GetPointer", None, GLib.VariantType("(dd)"), Gio.DBusCallFlags.NONE, 250, None)',
        '    nx, ny = res.unpack()',
        '    return (round(float(nx), 3), round(float(ny), 3))',
        '  cur0 = read_dbus()',
        '  last = cur0',
        '  sys.stdout.write(f"{cur0[0]},{cur0[1]}\\n"); sys.stdout.flush()',
        '  while True:',
        '    time.sleep(0.04)',
        '    cur = read_dbus()',
        '    if cur != last:',
        '      last = cur',
        '      sys.stdout.write(f"{cur[0]},{cur[1]}\\n"); sys.stdout.flush()',
        'except Exception:',
        '  pass',
        '# 2. Fallback: X11 / XWayland (skips stale Wayland-only XQueryPointer when IDE runs natively).',
        'if not os.environ.get("DISPLAY"):',
        '  sys.exit(0)',
        'if os.environ.get("XDG_SESSION_TYPE") == "wayland":',
        '  try:',
        '    tree = subprocess.check_output(["xwininfo", "-root", "-tree"], text=True, stderr=subprocess.DEVNULL)',
        '    if not re.search(r"antigravity|visual studio code|cursor|windsurf|kiro|codium", tree, re.I):',
        '      sys.exit(0)',
        '  except Exception:',
        '    sys.exit(0)',
        'x11 = ctypes.cdll.LoadLibrary("libX11.so.6")',
        'x11.XOpenDisplay.restype = ctypes.c_void_p',
        'x11.XDefaultRootWindow.argtypes = [ctypes.c_void_p]',
        'x11.XDefaultRootWindow.restype = ctypes.c_ulong',
        'x11.XDisplayWidth.argtypes = [ctypes.c_void_p, ctypes.c_int]',
        'x11.XDisplayHeight.argtypes = [ctypes.c_void_p, ctypes.c_int]',
        'dpy = x11.XOpenDisplay(None)',
        'if not dpy: sys.exit(0)',
        'root = x11.XDefaultRootWindow(dpy)',
        'rw = max(1, x11.XDisplayWidth(dpy, 0))',
        'rh = max(1, x11.XDisplayHeight(dpy, 0))',
        'mons = []',
        'try:',
        '  out = subprocess.check_output(["xrandr", "--listmonitors"], text=True, stderr=subprocess.DEVNULL)',
        '  for mw, mh, mx, my in re.findall(r"(\\d+)/\\d+x(\\d+)/\\d+\\+(\\d+)\\+(\\d+)", out):',
        '    mons.append((int(mx), int(my), max(1, int(mw)), max(1, int(mh))))',
        'except Exception:',
        '  pass',
        'rr, cr = ctypes.c_ulong(), ctypes.c_ulong()',
        'rx, ry, wx, wy = ctypes.c_int(), ctypes.c_int(), ctypes.c_int(), ctypes.c_int()',
        'mask = ctypes.c_uint()',
        'last = None',
        'while True:',
        '  if x11.XQueryPointer(ctypes.c_void_p(dpy), ctypes.c_ulong(root), ctypes.byref(rr), ctypes.byref(cr), ctypes.byref(rx), ctypes.byref(ry), ctypes.byref(wx), ctypes.byref(wy), ctypes.byref(mask)):',
        '    px, py_ = rx.value, ry.value',
        '    bx, by, bw, bh = 0, 0, rw, rh',
        '    for mx, my, mw, mh in mons:',
        '      if mx <= px < mx + mw and my <= py_ < my + mh:',
        '        bx, by, bw, bh = mx, my, mw, mh',
        '        break',
        '    cur = (round(max(0.0, min(1.0, (px - bx) / bw)), 3), round(max(0.0, min(1.0, (py_ - by) / bh)), 3))',
        '    if cur != last:',
        '      last = cur',
        '      sys.stdout.write(f"{cur[0]},{cur[1]}\\n"); sys.stdout.flush()',
        '  time.sleep(0.04)',
      ].join('\n');
      try {
        const proc = spawn('python3', ['-c', py], { stdio: ['ignore', 'pipe', 'ignore'] });
        this.mouseProc = proc;
        proc.stdout.on('data', (chunk) => {
          this.mouseBuf += chunk.toString('utf8');
          const lines = this.mouseBuf.split(/\r?\n/);
          this.mouseBuf = lines.pop() || '';
          const last = lines[lines.length - 1];
          if (!last) return;
          const [sx, sy] = last.split(',').map(Number);
          if (Number.isFinite(sx) && Number.isFinite(sy)) {
            this.broadcast({ type: 'globalMouse', nx: sx, ny: sy });
          }
        });
        proc.on('exit', () => { if (this.mouseProc === proc) this.mouseProc = null; });
        proc.on('error', () => { if (this.mouseProc === proc) this.mouseProc = null; });
      } catch {}
    } else if (process.platform === 'win32') {
      // Multi-monitor aware per-screen bounds (matches dev-darshan's FromPoint tracker).
      const ps = [
        'Add-Type -AssemblyName System.Windows.Forms',
        '$last = ""',
        'while ($true) {',
        '  $p = [System.Windows.Forms.Cursor]::Position',
        '  $b = [System.Windows.Forms.Screen]::FromPoint($p).Bounds',
        '  $nx = [math]::Round([math]::Max(0, [math]::Min(1, ($p.X - $b.X) / [math]::Max(1, $b.Width))), 3)',
        '  $ny = [math]::Round([math]::Max(0, [math]::Min(1, ($p.Y - $b.Y) / [math]::Max(1, $b.Height))), 3)',
        '  $line = "$nx,$ny"',
        '  if ($line -ne $last) { [Console]::WriteLine($line); $last = $line }',
        '  Start-Sleep -Milliseconds 45',
        '}',
      ].join('\n');
      try {
        const encoded = Buffer.from(ps, 'utf16le').toString('base64');
        const proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded], {
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        this.mouseProc = proc;
        proc.stdout.on('data', (chunk) => {
          this.mouseBuf += chunk.toString('utf8');
          const lines = this.mouseBuf.split(/\r?\n/);
          this.mouseBuf = lines.pop() || '';
          const last = lines[lines.length - 1];
          if (!last) return;
          const [sx, sy] = last.split(',').map(Number);
          if (Number.isFinite(sx) && Number.isFinite(sy)) {
            this.broadcast({ type: 'globalMouse', nx: sx, ny: sy });
          }
        });
        proc.on('exit', () => { if (this.mouseProc === proc) this.mouseProc = null; });
        proc.on('error', () => { if (this.mouseProc === proc) this.mouseProc = null; });
      } catch {}
    }
  }

  stopGlobalMouseTracker() {
    if (this.mouseProc) {
      try { this.mouseProc.kill(); } catch {}
      this.mouseProc = null;
      this.mouseBuf = '';
    }
  }

  syncGlobalMouseTracker() {
    if (this.views.size > 0 && vscode.window.state.focused && !this.getConfig().reducedMotion) {
      this.startGlobalMouseTracker();
    } else {
      this.stopGlobalMouseTracker();
    }
  }

  setRoomTheme(theme) {
    if (!THEMES.includes(theme)) return;
    this.roomTheme = theme;
    this.context.globalState.update('pixelStudio.roomTheme', theme);
    this.logEvent(`Room -> ${theme}`, 0);
    this.pushState(theme);
  }

  setWeather(weather) {
    if (!WEATHERS.includes(weather)) return;
    this.weather = weather;
    this.context.globalState.update('pixelStudio.weather', weather);
    this.logEvent(`Weather -> ${weather}`, 0);
    this.pushState(`Weather: ${weather}`);
  }

  setCharacter(charRaw) {
    this.character = sanitizeCharacter(charRaw);
    this.context.globalState.update('pixelStudio.character', this.character);
    this.pushState(`Style: ${this.character.preset}`);
  }

  setDeskStyle(raw = {}) {
    if (typeof raw.text === 'string') {
      this.deskText = raw.text.trim().slice(0, 32);
      this.context.globalState.update('pixelStudio.deskText', this.deskText);
    }
    if (typeof raw.color === 'string') {
      this.deskTextColor = sanitizeHexColor(raw.color, this.deskTextColor);
      this.context.globalState.update('pixelStudio.deskTextColor', this.deskTextColor);
    }
    if (typeof raw.font === 'string') {
      this.deskTextFont = sanitizeDeskFont(raw.font);
      this.context.globalState.update('pixelStudio.deskTextFont', this.deskTextFont);
    }
    if (typeof raw.style === 'string') {
      this.deskTextStyle = sanitizeDeskStyle(raw.style);
      this.context.globalState.update('pixelStudio.deskTextStyle', this.deskTextStyle);
    }
    if (typeof raw.size === 'string') {
      this.deskTextSize = sanitizeDeskSize(raw.size);
      this.context.globalState.update('pixelStudio.deskTextSize', this.deskTextSize);
    }
    this.pushState(raw.toast ? 'Desk nameplate saved' : '');
  }

  cycleTheme() {
    this.setRoomTheme(nextTheme(this.roomTheme));
  }

  cycleWeather() {
    this.setWeather(nextWeather(this.weather));
  }

  toggleLamp() {
    this.lampOn = !this.lampOn;
    this.context.globalState.update('pixelStudio.lampOn', this.lampOn);
    this.pushState(this.lampOn ? 'Lamp on' : 'Lamp dim');
  }

  cycleAvatar() {
    const order = SPRITE_LIST.map((s) => s.id);
    const idx = order.indexOf(this.character.preset);
    const nextPreset = order[(idx + 1) % order.length];
    this.setCharacter({ preset: nextPreset });
  }

  toggleMotion() {
    this.reducedMotion = !this.reducedMotion;
    this.context.globalState.update('pixelStudio.reducedMotion', this.reducedMotion);
    this.syncGlobalMouseTracker();
    this.pushState(this.reducedMotion ? 'Motion paused' : 'Motion resumed');
  }

  toggleFocus() {
    const now = Date.now();
    if (this.focusEndAt > now) {
      this.focusEndAt = 0;
      this.logEvent('Focus cancelled', 0);
      this.pushState('Focus stopped');
    } else {
      this.focusEndAt = now + 25 * 60 * 1000;
      this.rotateQuote('focus', true);
      this.logEvent('Started 25m Focus', 0);
      this.pushState('25m Focus');
    }
    this.updateStatusBar();
  }

  handleMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'nextQuote') {
      this.rotateQuote(this.lastMood, true);
      this.pushState('New dispatch');
    } else if (msg.type === 'cycleTheme') {
      this.cycleTheme();
    } else if (msg.type === 'setRoomTheme') {
      this.setRoomTheme(msg.theme);
    } else if (msg.type === 'cycleWeather') {
      this.cycleWeather();
    } else if (msg.type === 'setWeather') {
      this.setWeather(msg.weather);
    } else if (msg.type === 'toggleLamp') {
      this.toggleLamp();
    } else if (msg.type === 'setCharacter') {
      this.setCharacter(msg.character);
    } else if (msg.type === 'setDeskStyle') {
      this.setDeskStyle(msg);
    } else if (msg.type === 'cycleAvatar') {
      this.cycleAvatar();
    } else if (msg.type === 'toggleMotion') {
      this.toggleMotion();
    } else if (msg.type === 'toggleFocus') {
      this.toggleFocus();
    } else if (msg.type === 'openTab') {
      this.openEditorTab();
    } else if (msg.type === 'setGoal') {
      const val = String(msg.value || '').trim().slice(0, 80);
      this.dailyGoal = val;
      this.dailyGoalDate = dayKey(Date.now());
      this.context.globalState.update('pixelStudio.dailyGoal', val);
      this.context.globalState.update('pixelStudio.dailyGoalDate', this.dailyGoalDate);
      if (val) this.logEvent('Updated ship goal', 0);
      this.pushState(val ? 'Goal pinned' : '');
    } else if (msg.type === 'eyeDone') {
      this.eyeReminder = false;
      this.lastEyeNudge = Date.now();
      this.addXp(10);
      this.logEvent('20-20-20 eye break', 10);
      this.pushState('Eyes refreshed +10 XP');
    } else if (msg.type === 'brewCoffee' || msg.type === 'sipCoffee') {
      this.coffees++;
      this.context.globalState.update('pixelStudio.coffees', this.coffees);
      this.addXp(2);
      this.logEvent(msg.type === 'sipCoffee' ? 'Coffee sip' : 'Brewed coffee', 2);
      this.pushState('+2 XP sip');
    } else if (msg.type === 'petCat') {
      this.pets++;
      this.context.globalState.update('pixelStudio.pets', this.pets);
      this.addXp(1);
      this.logEvent('Petted Mochi', 1);
      this.pushState('Purr');
    } else if (msg.type === 'highFive') {
      this.rotateQuote(this.lastMood, true);
      this.addXp(2);
      this.logEvent('High-fived avatar', 2);
      this.pushState('Nice flow');
    } else if (msg.type === 'bugHit') {
      this.miniBugs++;
      this.sessionMiniBugs++;
      this.context.globalState.update('pixelStudio.miniBugs', this.miniBugs);
      this.addXp(3);
      this.pushState('+3 XP zap');
    } else if (msg.type === 'gameDone') {
      const score = Number(msg.score) || 0;
      this.logEvent(`Mini-game: ${score} zapped`, 0);
      this.pushState(`Scored ${score}`);
    } else if (msg.type === 'openSponsor') {
      vscode.env.openExternal(vscode.Uri.parse(SPONSOR_URL));
    } else if (msg.type === 'ready') {
      this.broadcast({ type: 'catalog', sprites: SPRITE_LIST, categories: SPRITE_CATEGORIES });
      this.syncGlobalMouseTracker();
      this.pushState();
    }
  }

  onTextChanged(ev) {
    const added = ev.contentChanges.reduce((sum, c) => sum + Math.max(0, c.text.length), 0);
    if (added === 0) return;
    const now = Date.now();
    this.lastActivity = now;
    const capped = Math.min(20, added);
    for (let i = 0; i < capped; i++) this.keystrokes.push(now);
    const { wpm, pruned } = computeWpm(this.keystrokes, now);
    this.keystrokes = pruned;
    if (wpm > this.sessionPeakWpm) this.sessionPeakWpm = wpm;
    if (wpm > this.peakWpmEver) {
      this.peakWpmEver = wpm;
      this.context.globalState.update('pixelStudio.peakWpmEver', this.peakWpmEver);
    }
    this.pushState();
  }

  onSaved(doc) {
    if (!doc || (doc.uri && doc.uri.scheme !== 'file')) return;
    const now = Date.now();
    if (shouldIgnoreSave(doc.fileName, this.ignoreSettingsSaveUntil, now)) return;
    this.lastActivity = now;
    this.savedUntil = now + 3500;
    this.totalSaves++;
    this.sessionSaves++;
    this.context.globalState.update('pixelStudio.saves', this.totalSaves);
    this.addXp(5);
    const name = doc && doc.fileName ? path.basename(doc.fileName) : 'file';
    this.logEvent(`Saved ${name}`, 5);
    this.pushState('Saved +5 XP');
  }

  onDiagnosticsChanged() {
    const { errors, warnings } = countDiagnostics();
    const tr = applyDiagnosticsTransition(this.prevErrors, errors);
    this.prevErrors = errors;
    this.errors = errors;
    this.warnings = warnings;
    if (tr.celebrate) {
      this.celebrateUntil = Date.now() + 5000;
      this.slayed++;
      this.sessionSlayed++;
      this.context.globalState.update('pixelStudio.slayed', this.slayed);
      this.addXp(tr.xpGain);
      this.rotateQuote('bugSlayed', true);
      this.logEvent('BUG SLAYED!', tr.xpGain);
      this.pushState(`BUG SLAYED +${tr.xpGain} XP`);
      return;
    }
    if (tr.xpGain) this.addXp(tr.xpGain);
    this.pushState();
  }

  async refreshGit() {
    const roots = discoverGitRoots();
    const infos = (await Promise.all(roots.map((r) => readRepoInfo(r)))).filter(Boolean);
    let committedRepo = '';
    for (const info of infos) {
      const prevSha = this.repoShas.get(info.path);
      if (prevSha && info.sha && prevSha !== info.sha) committedRepo = info.name;
      if (info.sha) this.repoShas.set(info.path, info.sha);
    }
    this.repos = infos;
    if (committedRepo) {
      this.commits++;
      this.sessionCommits++;
      this.context.globalState.update('pixelStudio.commits', this.commits);
      this.commitUntil = Date.now() + 5500;
      this.addXp(30);
      this.rotateQuote('commit', true);
      this.logEvent(`Committed in ${committedRepo}`, 30);
      this.pushState('COMMIT +30 XP');
      return;
    }
    this.updateStatusBar();
    this.pushState();
  }

  buildSnapshot(toast = '') {
    const now = Date.now();
    const d = new Date(now);
    const hour = d.getHours();
    const minute = d.getMinutes();
    const cfg = this.getConfig();

    if (this.focusEndAt > 0 && now >= this.focusEndAt) {
      this.focusEndAt = 0;
      this.focusDone++;
      this.sessionFocusDone++;
      this.context.globalState.update('pixelStudio.focusDone', this.focusDone);
      this.addXp(40);
      this.logEvent('Focus sprint done', 40);
      toast = 'Sprint done +40 XP';
    }

    if (cfg.eyeCareMinutes > 0 && now - this.lastEyeNudge >= cfg.eyeCareMinutes * 60000) {
      this.eyeReminder = true;
    }

    const focusLeftSec = this.focusEndAt > now ? Math.ceil((this.focusEndAt - now) / 1000) : 0;
    const { wpm, pruned } = computeWpm(this.keystrokes, now);
    this.keystrokes = pruned;
    const idleSec = Math.floor((now - this.lastActivity) / 1000);
    const mood = determineMood({
      errors: this.errors,
      wpm,
      debugging: this.debugging,
      celebrating: now < this.celebrateUntil,
      commitBurst: now < this.commitUntil,
      justSaved: now < this.savedUntil,
      focusActive: focusLeftSec > 0,
      idleSec,
      hour,
    });
    if (mood !== this.lastMood) {
      this.lastMood = mood;
      this.rotateQuote(mood, true);
    } else if (now - this.lastQuoteAt >= 45000) {
      this.rotateQuote(mood, true);
    }

    const lvl = levelFromXp(this.xp);
    const quests = this.checkQuestRewards();
    const dirtyTotal = this.repos.reduce((s, r) => s + r.dirty, 0);
    const achievements = evaluateAchievements({
      totalSaves: this.totalSaves,
      slayed: this.slayed,
      peakWpm: this.peakWpmEver,
      nightActions: this.nightActions,
      pets: this.pets,
      coffees: this.coffees,
      focusDone: this.focusDone,
      commits: this.commits,
    });

    return {
      mood,
      timeBucket: pickTimeBucket(hour),
      hour,
      minute,
      roomTheme: this.roomTheme,
      weather: this.weather,
      lampOn: this.lampOn,
      character: this.character,
      reducedMotion: cfg.reducedMotion,
      showQuotes: cfg.showQuotes,
      wpm,
      errors: this.errors,
      warnings: this.warnings,
      dirty: dirtyTotal,
      repos: this.repos.map((r) => ({ name: r.name, branch: r.branch, dirty: r.dirty })),
      coffees: this.coffees,
      slayed: this.slayed,
      commits: this.commits,
      level: lvl.level,
      xp: lvl.xp,
      xpToNext: lvl.xpToNext,
      rank: lvl.rank,
      xpProgress: lvl.progress,
      streak: computeStreak(this.dailyXp, now),
      heatmap: buildHeatmap(this.dailyXp, now, 7),
      dailyGoal: this.dailyGoal,
      eyeReminder: this.eyeReminder,
      focusLeftSec,
      focusLabel: focusLeftSec > 0 ? formatClock(focusLeftSec) : '',
      quote: this.currentQuote,
      quoteIndex: this.quoteIndex,
      quoteTotal: this.quoteTotal,
      deskText: this.deskText,
      deskTextColor: this.deskTextColor,
      deskTextFont: this.deskTextFont,
      deskTextStyle: this.deskTextStyle,
      deskTextSize: this.deskTextSize,
      quests,
      achievements,
      feed: this.activity,
      toast,
    };
  }

  pushState(toast = '') {
    this.updateStatusBar();
    if (this.views.size === 0) return;
    this.broadcast({ type: 'state', payload: this.buildSnapshot(toast) });
  }
}

function activate(context) {
  const ctrl = new PixelStudioController(context);
  const initialDiag = countDiagnostics();
  ctrl.prevErrors = initialDiag.errors;
  ctrl.errors = initialDiag.errors;
  ctrl.warnings = initialDiag.warnings;

  context.subscriptions.push(
    ctrl.statusBar,
    vscode.window.registerWebviewViewProvider('pixelStudio.explorerView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('pixelStudio.scmView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('pixelStudio.panelView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('pixelStudio.sidebarView', ctrl.makeProvider('compact')),
    vscode.commands.registerCommand('pixelStudio.open', () => {
      const pos = vscode.workspace.getConfiguration('pixelStudio').get('position', 'explorer');
      const map = { explorer: 'pixelStudio.explorerView.focus', scm: 'pixelStudio.scmView.focus', panel: 'pixelStudio.panelView.focus', activitybar: 'pixelStudio.sidebarView.focus' };
      return vscode.commands.executeCommand(map[pos] || 'pixelStudio.explorerView.focus');
    }),
    vscode.commands.registerCommand('pixelStudio.movePosition', async () => {
      const current = vscode.workspace.getConfiguration('pixelStudio').get('position', 'explorer');
      const picked = await vscode.window.showQuickPick([
        { label: 'Explorer Sidebar', description: 'Alongside files & VS Code Pets (default)', id: 'explorer' },
        { label: 'Source Control', description: 'Inside the Git/SCM sidebar', id: 'scm' },
        { label: 'Bottom Panel (Terminal Area)', description: 'Next to Terminal, Output & Problems', id: 'panel' },
        { label: 'Dedicated Activity Bar Tab', description: 'Own icon on the far-left sidebar', id: 'activitybar' },
        { label: 'Open Full Editor Tab', description: 'Expand into a wide editor tab now', id: 'tab' },
      ], { placeHolder: `Move Pixel Studio (currently: ${current})` });
      if (!picked) return;
      if (picked.id === 'tab') {
        ctrl.openEditorTab();
        return;
      }
      ctrl.ignoreSettingsSaveUntil = Date.now() + 3000;
      await vscode.workspace.getConfiguration('pixelStudio').update('position', picked.id, vscode.ConfigurationTarget.Global);
      const map = { explorer: 'pixelStudio.explorerView.focus', scm: 'pixelStudio.scmView.focus', panel: 'pixelStudio.panelView.focus', activitybar: 'pixelStudio.sidebarView.focus' };
      setTimeout(() => vscode.commands.executeCommand(map[picked.id]), 150);
    }),
    vscode.commands.registerCommand('pixelStudio.openTab', () => ctrl.openEditorTab()),
    vscode.commands.registerCommand('pixelStudio.openWardrobe', () => ctrl.broadcast({ type: 'openWardrobe' })),
    vscode.commands.registerCommand('pixelStudio.cycleTheme', () => ctrl.cycleTheme()),
    vscode.commands.registerCommand('pixelStudio.cycleWeather', () => ctrl.cycleWeather()),
    vscode.commands.registerCommand('pixelStudio.cycleAvatar', () => ctrl.cycleAvatar()),
    vscode.commands.registerCommand('pixelStudio.nextQuote', () => {
      ctrl.rotateQuote(ctrl.lastMood, true);
      ctrl.pushState('Next quote');
    }),
    vscode.commands.registerCommand('pixelStudio.toggleMotion', () => ctrl.toggleMotion()),
    vscode.commands.registerCommand('pixelStudio.toggleFocus', () => ctrl.toggleFocus()),
    vscode.commands.registerCommand('pixelStudio.startGame', () => ctrl.broadcast({ type: 'startGame' })),
    vscode.commands.registerCommand('pixelStudio.cycleAudio', () => ctrl.broadcast({ type: 'cycleAudio' })),
    vscode.commands.registerCommand('pixelStudio.refillCoffee', () => {
      ctrl.coffees++;
      ctrl.context.globalState.update('pixelStudio.coffees', ctrl.coffees);
      ctrl.addXp(2);
      ctrl.logEvent('Brewed coffee', 2);
      ctrl.broadcast({ type: 'sipCoffee' });
      ctrl.pushState('+2 XP sip');
    }),
    vscode.commands.registerCommand('pixelStudio.petCat', () => {
      ctrl.pets++;
      ctrl.context.globalState.update('pixelStudio.pets', ctrl.pets);
      ctrl.addXp(1);
      ctrl.logEvent('Petted Mochi', 1);
      ctrl.pushState('Purr');
    }),
    vscode.commands.registerCommand('pixelStudio.sponsor', () => vscode.env.openExternal(vscode.Uri.parse(SPONSOR_URL))),
    vscode.window.onDidChangeWindowState(() => ctrl.syncGlobalMouseTracker()),
    vscode.window.onDidChangeTextEditorSelection((e) => ctrl.onCursorSelection(e)),
    vscode.window.onDidChangeTextEditorVisibleRanges((e) => {
      if (!e || !e.textEditor || !e.visibleRanges || !e.visibleRanges[0] || ctrl.views.size === 0) return;
      const vr = e.visibleRanges[0];
      const total = Math.max(1, e.textEditor.document.lineCount || 1);
      const midLine = (vr.start.line + vr.end.line) / 2;
      const pos = vscode.workspace.getConfiguration('pixelStudio').get('position', 'explorer');
      const nx = pos === 'explorer' || pos === 'scm' || pos === 'activitybar' ? 0.65 : 0.5;
      const ny = Math.max(0, Math.min(1, midLine / total));
      ctrl.broadcast({ type: 'cursorMove', nx, ny });
    }),
    vscode.window.onDidChangeActiveTextEditor((e) => {
      if (e && e.selection) ctrl.onCursorSelection({ textEditor: e, selections: [e.selection] });
    }),
    vscode.window.onDidChangeActiveTerminal(() => {
      if (ctrl.views.size > 0) ctrl.broadcast({ type: 'cursorMove', nx: 0.55, ny: 0.96 });
    }),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.scheme === 'file' && !shouldIgnoreSave(e.document.fileName, ctrl.ignoreSettingsSaveUntil, Date.now())) {
        ctrl.onTextChanged(e);
      }
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => ctrl.onSaved(doc)),
    vscode.workspace.onDidChangeWorkspaceFolders(() => ctrl.refreshGit()),
    vscode.languages.onDidChangeDiagnostics(() => ctrl.onDiagnosticsChanged()),
    vscode.debug.onDidStartDebugSession(() => {
      ctrl.debugging = true;
      ctrl.logEvent('Debug started', 0);
      ctrl.pushState('Debug mode');
    }),
    vscode.debug.onDidTerminateDebugSession(() => {
      ctrl.debugging = false;
      ctrl.logEvent('Debug ended', 0);
      ctrl.pushState();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('pixelStudio.reducedMotion')) {
        ctrl.reducedMotion = vscode.workspace.getConfiguration('pixelStudio').get('reducedMotion', false);
        ctrl.context.globalState.update('pixelStudio.reducedMotion', ctrl.reducedMotion);
        ctrl.syncGlobalMouseTracker();
      }
      if (e.affectsConfiguration('pixelStudio')) ctrl.pushState();
    }),
  );

  ctrl.refreshGit();
  const gitTimer = setInterval(() => {
    if (vscode.window.state.focused) ctrl.refreshGit();
  }, 8000);
  const tickTimer = setInterval(() => {
    if (vscode.window.state.focused) ctrl.pushState();
  }, 1000);

  context.subscriptions.push({
    dispose: () => {
      clearInterval(gitTimer);
      clearInterval(tickTimer);
      if (ctrl.cursorTimer) clearTimeout(ctrl.cursorTimer);
      ctrl.stopGlobalMouseTracker();
    },
  });
}

module.exports = { activate, deactivate: () => {} };
