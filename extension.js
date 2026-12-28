const vscode = require('vscode');
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { QUOTES } = require('./src/quotes');
const {
  levelFromXp,
  nextTheme,
  nextAvatar,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  pickUniqueQuote,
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
    // Discover immediate child repos (e.g., k:\GIT\rulelock, k:\GIT\devdiorama).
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

class DevDioramaController {
  constructor(context) {
    this.context = context;
    this.views = new Map(); // webviewHost -> mode ('compact' | 'full' | 'tab')
    this.statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 95);
    this.statusBar.command = 'devdiorama.open';
    this.statusBar.tooltip = 'Open DevDiorama — Pixel Studio';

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
    this.recentQuotes = [];
    this.currentQuote = '';
    this.activity = [];
    this.claimedQuests = new Set();

    // Persistent state
    const gs = context.globalState;
    this.xp = gs.get('devdiorama.xp', 0);
    this.coffees = gs.get('devdiorama.coffees', 1);
    this.pets = gs.get('devdiorama.pets', 0);
    this.slayed = gs.get('devdiorama.slayed', 0);
    this.totalSaves = gs.get('devdiorama.saves', 0);
    this.miniBugs = gs.get('devdiorama.miniBugs', 0);
    this.focusDone = gs.get('devdiorama.focusDone', 0);
    this.commits = gs.get('devdiorama.commits', 0);
    this.nightActions = gs.get('devdiorama.nightActions', 0);
    this.peakWpmEver = gs.get('devdiorama.peakWpmEver', 0);
    this.dailyXp = gs.get('devdiorama.dailyXp', {});
    this.dailyGoalDate = gs.get('devdiorama.dailyGoalDate', '');
    this.dailyGoal = this.dailyGoalDate === dayKey(Date.now()) ? gs.get('devdiorama.dailyGoal', '') : '';

    // Session counters for quests
    this.sessionSaves = 0;
    this.sessionSlayed = 0;
    this.sessionPeakWpm = 0;
    this.sessionFocusDone = 0;
    this.sessionMiniBugs = 0;
    this.sessionCommits = 0;

    this.rotateQuote('idle', true);
    this.logEvent('Pixel Studio v0.3.0 ready', 0);
    this.updateStatusBar();
  }

  getConfig() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    return {
      theme: cfg.get('theme', 'tokyo-midnight'),
      avatar: cfg.get('avatar', 'coder'),
      reducedMotion: cfg.get('reducedMotion', false),
      showQuotes: cfg.get('showQuotes', true),
      showStatusBar: cfg.get('showStatusBar', true),
      eyeCareMinutes: cfg.get('eyeCareMinutes', 20),
      customQuotes: cfg.get('customQuotes', []),
    };
  }

  makeProvider(mode) {
    return {
      resolveWebviewView: (view) => {
        // Override any cached IDE view title cleanly.
        view.title = 'Pixel Studio';
        this.attachWebview(view, mode, () => view.onDidDispose(() => this.views.delete(view)));
      },
    };
  }

  openEditorTab() {
    const panel = vscode.window.createWebviewPanel(
      'devdiorama.tab',
      'DevDiorama — Pixel Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'media'))],
      },
    );
    this.attachWebview(panel, 'tab', () => panel.onDidDispose(() => this.views.delete(panel)));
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
  }

  buildHtml(nonce, audioUri, scriptUri, mode) {
    const isFull = mode === 'full' || mode === 'tab';
    const isTab = mode === 'tab';
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: transparent; color: var(--vscode-foreground);
    font-family: var(--vscode-font-family);
    overflow-x: hidden; overflow-y: ${isFull ? 'auto' : 'hidden'};
  }
  .wrap {
    padding: ${isTab ? '16px' : '0'};
    max-width: ${isTab ? '760px' : 'none'};
    margin: ${isTab ? '0 auto' : '0'};
    display: flex; flex-direction: column; gap: ${isTab ? '8px' : '2px'};
  }
  .stage {
    position: relative; width: 100%; border-radius: ${isTab ? '8px' : '0'}; overflow: hidden;
    border: ${isTab ? '1px solid var(--vscode-widget-border, rgba(148,163,184,0.28))' : 'none'};
    box-shadow: ${isTab ? '0 4px 14px rgba(0,0,0,0.3)' : 'none'}; cursor: pointer;
  }
  canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; image-rendering: crisp-edges; }
  .chip {
    position: absolute; top: 6px; font-size: 9px; font-family: ui-monospace, monospace;
    font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;
    padding: 2px 6px; border-radius: 4px; background: rgba(11,16,38,0.78); color: #E2E8F0;
    border: 1px solid rgba(255,255,255,0.14); pointer-events: none;
  }
  .mood-chip { left: 6px; }
  .toast {
    right: 6px; color: #00F5D4; border-color: rgba(0,245,212,0.4);
    opacity: 0; transform: translateY(-4px); transition: all 0.25s ease;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .game-badge {
    position: absolute; bottom: 6px; left: 6px; right: 6px; display: none;
    justify-content: space-between; font-size: 9px; font-family: ui-monospace, monospace; font-weight: 700;
    padding: 3px 7px; border-radius: 4px; background: rgba(10,14,26,0.86); color: #FFD166;
    border: 1px solid rgba(255,209,102,0.42); pointer-events: none;
  }
  .game-badge.show { display: flex; }
  .card {
    border-radius: 7px; padding: 8px;
    background: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
    border: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.18));
    display: flex; flex-direction: column; gap: 6px;
  }
  .nudge {
    display: none; align-items: center; justify-content: space-between; gap: 6px;
    background: rgba(56,189,248,0.14); border: 1px solid rgba(56,189,248,0.4);
    border-radius: 6px; padding: 6px 8px; font-size: 10px;
  }
  .nudge.show { display: flex; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .rank { font-size: 11px; font-weight: 700; }
  .sub { font-size: 10px; opacity: 0.72; font-family: ui-monospace, monospace; }
  .xpbar { height: 5px; width: 100%; background: rgba(148,163,184,0.22); border-radius: 3px; overflow: hidden; }
  .xpfill { height: 100%; width: 0%; background: linear-gradient(90deg, #00F5D4, #38BDF8, #A78BFA); transition: width 0.4s ease; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .kpi { text-align: center; padding: 4px 2px; border-radius: 5px; background: rgba(148,163,184,0.09); font-family: ui-monospace, monospace; }
  .kpi b { display: block; font-size: 11px; }
  .kpi span { font-size: 8.5px; opacity: 0.68; }
  .actions { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .actions-compact { display: flex; gap: 3px; }
  button {
    background: rgba(148,163,184,0.12); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.24); border-radius: 5px;
    font-size: 10px; padding: 4px 4px; cursor: pointer; font-family: inherit;
    transition: background 0.15s ease, border-color 0.15s ease; white-space: nowrap;
  }
  button:hover { background: rgba(56,189,248,0.18); border-color: rgba(56,189,248,0.45); }
  button.active { background: rgba(0,245,212,0.18); border-color: rgba(0,245,212,0.55); color: #00F5D4; }
  .goal-input {
    width: 100%; background: rgba(148,163,184,0.1); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.25); border-radius: 5px; padding: 4px 6px;
    font-size: 11px; font-family: inherit; outline: none;
  }
  .goal-input:focus { border-color: #38BDF8; }
  .repos { display: flex; flex-wrap: wrap; gap: 4px; }
  .repo-pill {
    font-size: 9px; font-family: ui-monospace, monospace; padding: 2px 6px; border-radius: 4px;
    background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.28); color: #7DD3FC;
  }
  .repo-pill.dirty { background: rgba(251,191,36,0.14); border-color: rgba(251,191,36,0.4); color: #FDE68A; }
  .heatmap { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; align-items: end; }
  .hm-col { display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 8.5px; font-family: ui-monospace, monospace; opacity: 0.78; }
  .hm-cell { width: 100%; height: 14px; border-radius: 3px; background: rgba(148,163,184,0.15); }
  .hm-cell.l1 { background: rgba(0,245,212,0.28); }
  .hm-cell.l2 { background: rgba(0,245,212,0.5); }
  .hm-cell.l3 { background: rgba(56,189,248,0.75); }
  .hm-cell.l4 { background: #00F5D4; }
  .badges { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .badge-item {
    text-align: center; padding: 4px 2px; border-radius: 5px; font-size: 8.5px;
    background: rgba(148,163,184,0.08); opacity: 0.38; filter: grayscale(1);
    border: 1px solid transparent;
  }
  .badge-item.unlocked { opacity: 1; filter: none; border-color: rgba(0,245,212,0.35); background: rgba(0,245,212,0.08); }
  .badge-item b { display: block; font-size: 13px; margin-bottom: 1px; }
  .hud { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-family: ui-monospace, monospace; opacity: 0.9; gap: 4px; }
  .quote-card { cursor: pointer; }
  .quote { font-size: 11px; line-height: 1.4; font-style: italic; opacity: 0.92; }
  .section-title { font-size: 9px; text-transform: uppercase; letter-spacing: 0.7px; opacity: 0.65; font-weight: 700; display: flex; justify-content: space-between; align-items: center; }
  .quest { display: flex; flex-direction: column; gap: 2px; font-size: 10px; }
  .quest-top { display: flex; justify-content: space-between; gap: 4px; }
  .quest.done { opacity: 0.6; text-decoration: line-through; }
  .qbar { height: 3px; border-radius: 2px; background: rgba(148,163,184,0.18); overflow: hidden; }
  .qfill { height: 100%; background: #00F5D4; transition: width 0.35s ease; }
  .quest.done .qfill { background: #34D399; }
  .feed { display: flex; flex-direction: column; gap: 3px; font-size: 9.5px; font-family: ui-monospace, monospace; }
  .feed-item { display: flex; gap: 6px; opacity: 0.84; line-height: 1.3; }
  .feed-item .ts { opacity: 0.5; flex-shrink: 0; }
  .two-col { display: ${isTab ? 'grid' : 'flex'}; ${isTab ? 'grid-template-columns: 1fr 1fr; gap: 8px;' : 'flex-direction: column; gap: 8px;'} }
  .hidden { display: none; }
</style>
</head>
<body data-mode="${mode}">
  <div class="wrap">
    <div class="stage" id="stage" title="Click avatar (high-five), Mochi (pet), mug (refill), or lamp (palette)">
      <canvas id="scene" width="200" height="125"></canvas>
      <div class="chip mood-chip" id="moodChip">IDLE</div>
      <div class="chip toast" id="toast"></div>
      <div class="game-badge" id="gameBadge"><span id="gameScore">BUGS 0</span><span id="gameTime">20s</span></div>
    </div>

    ${isTab ? `
    <div class="nudge" id="eyeNudge">
      <span>20-20-20 eye break — look far away 20s</span>
      <button id="btnEyeDone">Done +10 XP</button>
    </div>

    <div class="card">
      <div class="row">
        <div>
          <div class="rank" id="rankTitle">Lv.1 Pixel Apprentice</div>
          <div class="sub" id="xpMeta">0 XP · 40 to next · 0d streak</div>
        </div>
      </div>
      <div class="xpbar"><div class="xpfill" id="xpfill"></div></div>
      <div class="kpi-grid">
        <div class="kpi"><b id="kWpm">0</b><span>WPM</span></div>
        <div class="kpi"><b id="kErr">0</b><span>ERRORS</span></div>
        <div class="kpi"><b id="kDirty">0</b><span>DIRTY</span></div>
        <div class="kpi"><b id="kCoffee">1</b><span>COFFEE</span></div>
      </div>
      <input class="goal-input" id="goalInput" type="text" maxlength="80" placeholder="Today's #1 ship goal..." />
    </div>

    <div class="card quote-card" id="quoteRow" title="Click for another fresh quote">
      <div class="section-title"><span>Dispatch</span><span id="quoteMood">IDLE</span></div>
      <div class="quote" id="quote"></div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="section-title"><span>Git Radar</span><span id="repoCount">0 repos</span></div>
        <div class="repos" id="repos"><span class="sub">Scanning workspace...</span></div>
      </div>
      <div class="card">
        <div class="section-title"><span>7-Day XP</span><span id="streakLabel">0d streak</span></div>
        <div class="heatmap" id="heatmap"></div>
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="section-title"><span>Session Quests</span><span id="questCount">0/6</span></div>
        <div id="quests" style="display:flex;flex-direction:column;gap:5px;"></div>
      </div>
      <div class="card">
        <div class="section-title"><span>Trophies</span><span id="badgeCount">0/8</span></div>
        <div class="badges" id="badges"></div>
      </div>
    </div>

    <div class="card">
      <div class="section-title"><span>Activity</span><span id="slayStat">0 fixed · 0 commits</span></div>
      <div class="feed" id="feed"></div>
    </div>
    ` : `
    <div class="xpbar" style="height:2px;border-radius:0;"><div class="xpfill" id="xpfill"></div></div>
    <div class="hud" style="padding:2px 2px 0;">
      <span id="stats" style="font-size:9.5px;opacity:0.78;">WPM 0 · LV 1</span>
      <span id="quote" title="Click for next quote" style="font-size:9.5px;font-style:italic;opacity:0.65;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;max-width:58%;text-align:right;"></span>
    </div>
    `}
  </div>
  <script nonce="${nonce}" src="${escapeHtml(audioUri.toString())}"></script>
  <script nonce="${nonce}" src="${escapeHtml(scriptUri.toString())}"></script>
</body>
</html>`;
  }

  logEvent(text, xp = 0) {
    this.activity = pushFeedEvent(this.activity, shortTime(Date.now()), text, xp, 7);
  }

  rotateQuote(mood, force = false) {
    const now = Date.now();
    if (!force && now - this.lastQuoteAt < 18000) return;
    const cfg = this.getConfig();
    const picked = pickUniqueQuote(QUOTES, mood, this.recentQuotes, cfg.customQuotes);
    this.currentQuote = picked.quote;
    this.recentQuotes = picked.recent;
    this.lastQuoteAt = now;
  }

  addXp(delta) {
    if (!delta) return;
    const now = Date.now();
    this.xp += delta;
    this.dailyXp = recordDailyXp(this.dailyXp, now, delta);
    this.context.globalState.update('devdiorama.xp', this.xp);
    this.context.globalState.update('devdiorama.dailyXp', this.dailyXp);
    const h = new Date(now).getHours();
    if (h >= 1 && h < 5) {
      this.nightActions++;
      this.context.globalState.update('devdiorama.nightActions', this.nightActions);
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

  handleMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'nextQuote') {
      this.rotateQuote(this.lastMood, true);
      this.pushState('✨ New dispatch');
    } else if (msg.type === 'cycleTheme') {
      this.cycleTheme();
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
      this.context.globalState.update('devdiorama.dailyGoal', val);
      this.context.globalState.update('devdiorama.dailyGoalDate', this.dailyGoalDate);
      if (val) this.logEvent('Updated ship goal', 0);
      this.pushState(val ? '🎯 Goal pinned!' : '');
    } else if (msg.type === 'eyeDone') {
      this.eyeReminder = false;
      this.lastEyeNudge = Date.now();
      this.addXp(10);
      this.logEvent('20-20-20 eye break', 10);
      this.pushState('👀 Eyes refreshed +10 XP');
    } else if (msg.type === 'brewCoffee') {
      this.coffees++;
      this.context.globalState.update('devdiorama.coffees', this.coffees);
      this.addXp(2);
      this.logEvent('Brewed coffee', 2);
      this.pushState('☕ Fresh brew!');
    } else if (msg.type === 'petCat') {
      this.pets++;
      this.context.globalState.update('devdiorama.pets', this.pets);
      this.addXp(1);
      this.logEvent('Petted Mochi', 1);
      this.pushState('♥ Purr~');
    } else if (msg.type === 'highFive') {
      this.rotateQuote(this.lastMood, true);
      this.addXp(2);
      this.logEvent('High-fived avatar', 2);
      this.pushState('✋ Nice flow!');
    } else if (msg.type === 'bugHit') {
      this.miniBugs++;
      this.sessionMiniBugs++;
      this.context.globalState.update('devdiorama.miniBugs', this.miniBugs);
      this.addXp(3);
      this.pushState('+3 XP zap!');
    } else if (msg.type === 'gameDone') {
      const score = Number(msg.score) || 0;
      this.logEvent(`Mini-game: ${score} zapped`, 0);
      this.pushState(`🕹 Scored ${score}!`);
    } else if (msg.type === 'ready') {
      this.pushState();
    }
  }

  async cycleTheme() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    const updated = nextTheme(cfg.get('theme', 'tokyo-midnight'));
    await cfg.update('theme', updated, vscode.ConfigurationTarget.Global);
    this.logEvent(`Theme -> ${updated}`, 0);
    this.pushState(updated);
  }

  async cycleAvatar() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    const updated = nextAvatar(cfg.get('avatar', 'coder'));
    await cfg.update('avatar', updated, vscode.ConfigurationTarget.Global);
    this.logEvent(`Avatar -> ${updated}`, 0);
    this.pushState(`Avatar: ${updated}`);
  }

  async toggleMotion() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    const updated = !cfg.get('reducedMotion', false);
    await cfg.update('reducedMotion', updated, vscode.ConfigurationTarget.Global);
    this.pushState(updated ? 'Motion paused' : 'Motion resumed');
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
      this.pushState('🎯 25m Focus!');
    }
    this.updateStatusBar();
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
      this.context.globalState.update('devdiorama.peakWpmEver', this.peakWpmEver);
    }
    this.pushState();
  }

  onSaved(doc) {
    const now = Date.now();
    this.lastActivity = now;
    this.savedUntil = now + 3500;
    this.totalSaves++;
    this.sessionSaves++;
    this.context.globalState.update('devdiorama.saves', this.totalSaves);
    this.addXp(5);
    const name = doc && doc.fileName ? path.basename(doc.fileName) : 'file';
    this.logEvent(`Saved ${name}`, 5);
    this.pushState('💾 Saved +5 XP');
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
      this.context.globalState.update('devdiorama.slayed', this.slayed);
      this.addXp(tr.xpGain);
      this.rotateQuote('bugSlayed', true);
      this.logEvent('BUG SLAYED!', tr.xpGain);
      this.pushState(`⚔ BUG SLAYED +${tr.xpGain} XP`);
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
      if (prevSha && info.sha && prevSha !== info.sha) {
        committedRepo = info.name;
      }
      if (info.sha) this.repoShas.set(info.path, info.sha);
    }
    this.repos = infos;
    if (committedRepo) {
      this.commits++;
      this.sessionCommits++;
      this.context.globalState.update('devdiorama.commits', this.commits);
      this.commitUntil = Date.now() + 5500;
      this.addXp(30);
      this.rotateQuote('commit', true);
      this.logEvent(`Committed in ${committedRepo}`, 30);
      this.pushState(`🚀 COMMIT +30 XP`);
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
      this.context.globalState.update('devdiorama.focusDone', this.focusDone);
      this.addXp(40);
      this.logEvent('Focus sprint done!', 40);
      toast = '🏆 Sprint done +40 XP!';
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
      theme: cfg.theme,
      avatar: cfg.avatar,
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
      quests,
      achievements,
      feed: this.activity,
      toast,
    };
  }

  pushState(toast = '') {
    this.updateStatusBar();
    if (this.views.size === 0) return;
    const snapshot = this.buildSnapshot(toast);
    for (const host of this.views.keys()) {
      host.webview.postMessage({ type: 'state', payload: snapshot });
    }
  }
}

function activate(context) {
  const ctrl = new DevDioramaController(context);
  const initialDiag = countDiagnostics();
  ctrl.prevErrors = initialDiag.errors;
  ctrl.errors = initialDiag.errors;
  ctrl.warnings = initialDiag.warnings;

  context.subscriptions.push(
    ctrl.statusBar,
    vscode.window.registerWebviewViewProvider('devdiorama.explorerView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('devdiorama.scmView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('devdiorama.panelView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('devdiorama.sidebarView', ctrl.makeProvider('compact')),
    vscode.commands.registerCommand('devdiorama.open', () => {
      const pos = vscode.workspace.getConfiguration('devdiorama').get('position', 'explorer');
      const map = { explorer: 'devdiorama.explorerView.focus', scm: 'devdiorama.scmView.focus', panel: 'devdiorama.panelView.focus', activitybar: 'devdiorama.sidebarView.focus' };
      return vscode.commands.executeCommand(map[pos] || 'devdiorama.explorerView.focus');
    }),
    vscode.commands.registerCommand('devdiorama.movePosition', async () => {
      const current = vscode.workspace.getConfiguration('devdiorama').get('position', 'explorer');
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
      await vscode.workspace.getConfiguration('devdiorama').update('position', picked.id, vscode.ConfigurationTarget.Global);
      const map = { explorer: 'devdiorama.explorerView.focus', scm: 'devdiorama.scmView.focus', panel: 'devdiorama.panelView.focus', activitybar: 'devdiorama.sidebarView.focus' };
      setTimeout(() => vscode.commands.executeCommand(map[picked.id]), 150);
    }),
    vscode.commands.registerCommand('devdiorama.openTab', () => ctrl.openEditorTab()),
    vscode.commands.registerCommand('devdiorama.cycleTheme', () => ctrl.cycleTheme()),
    vscode.commands.registerCommand('devdiorama.cycleAvatar', () => ctrl.cycleAvatar()),
    vscode.commands.registerCommand('devdiorama.nextQuote', () => {
      ctrl.rotateQuote(ctrl.lastMood, true);
      ctrl.pushState('Next quote');
    }),
    vscode.commands.registerCommand('devdiorama.toggleMotion', () => ctrl.toggleMotion()),
    vscode.commands.registerCommand('devdiorama.toggleFocus', () => ctrl.toggleFocus()),
    vscode.commands.registerCommand('devdiorama.startGame', () => {
      for (const host of ctrl.views.keys()) host.webview.postMessage({ type: 'startGame' });
    }),
    vscode.commands.registerCommand('devdiorama.cycleAudio', () => {
      for (const host of ctrl.views.keys()) host.webview.postMessage({ type: 'cycleAudio' });
    }),
    vscode.commands.registerCommand('devdiorama.refillCoffee', () => {
      ctrl.coffees++;
      ctrl.context.globalState.update('devdiorama.coffees', ctrl.coffees);
      ctrl.addXp(2);
      ctrl.logEvent('Brewed coffee', 2);
      ctrl.pushState('Fresh brew');
    }),
    vscode.commands.registerCommand('devdiorama.petCat', () => {
      ctrl.pets++;
      ctrl.context.globalState.update('devdiorama.pets', ctrl.pets);
      ctrl.addXp(1);
      ctrl.logEvent('Petted Mochi', 1);
      ctrl.pushState('Purr');
    }),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.scheme === 'file') ctrl.onTextChanged(e);
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => ctrl.onSaved(doc)),
    vscode.workspace.onDidChangeWorkspaceFolders(() => ctrl.refreshGit()),
    vscode.languages.onDidChangeDiagnostics(() => ctrl.onDiagnosticsChanged()),
    vscode.debug.onDidStartDebugSession(() => {
      ctrl.debugging = true;
      ctrl.logEvent('Debug started', 0);
      ctrl.pushState('🔍 Debug mode!');
    }),
    vscode.debug.onDidTerminateDebugSession(() => {
      ctrl.debugging = false;
      ctrl.logEvent('Debug ended', 0);
      ctrl.pushState();
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('devdiorama')) ctrl.pushState();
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
    },
  });
}

module.exports = { activate, deactivate: () => {} };
