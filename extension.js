const vscode = require('vscode');
const { execFile } = require('child_process');
const crypto = require('crypto');
const path = require('path');
const { QUOTES } = require('./src/quotes');
const {
  levelFromXp,
  nextTheme,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  pickUniqueQuote,
  buildQuests,
  formatClock,
} = require('./src/state');

function getActiveWorkspaceRoot() {
  const editor = vscode.window.activeTextEditor;
  if (editor) {
    const f = vscode.workspace.getWorkspaceFolder(editor.document.uri);
    if (f) return f.uri.fsPath;
  }
  const first = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
  return first ? first.uri.fsPath : '';
}

function readGitState(cwd) {
  return new Promise((resolve) => {
    if (!cwd) return resolve({ repo: '', branch: '', dirty: 0 });
    execFile('git', ['status', '--porcelain', '-b'], { cwd, timeout: 2500, maxBuffer: 256 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve({ repo: path.basename(cwd), branch: '', dirty: 0 });
      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      const header = lines[0] || '';
      const branchMatch = header.match(/^##\s+([^\.\s]+)/);
      const dirty = Math.max(0, lines.length - 1);
      resolve({ repo: path.basename(cwd), branch: branchMatch ? branchMatch[1] : '', dirty });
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
    this.views = new Map(); // view -> mode ('compact' | 'full')
    this.keystrokes = [];
    this.prevErrors = 0;
    this.errors = 0;
    this.warnings = 0;
    this.repo = '';
    this.branch = '';
    this.dirty = 0;
    this.debugging = false;
    this.celebrateUntil = 0;
    this.savedUntil = 0;
    this.focusEndAt = 0;
    this.lastActivity = Date.now();
    this.sessionStart = Date.now();
    this.lastQuoteAt = 0;
    this.lastMood = 'idle';
    this.recentQuotes = [];
    this.currentQuote = '';
    this.activity = [];
    this.claimedQuests = new Set();

    // Persistent stats
    this.xp = context.globalState.get('devdiorama.xp', 0);
    this.coffees = context.globalState.get('devdiorama.coffees', 1);
    this.slayed = context.globalState.get('devdiorama.slayed', 0);
    this.totalSaves = context.globalState.get('devdiorama.saves', 0);
    this.miniBugs = context.globalState.get('devdiorama.miniBugs', 0);
    this.focusDone = context.globalState.get('devdiorama.focusDone', 0);

    // Session quest counters
    this.sessionSaves = 0;
    this.sessionSlayed = 0;
    this.peakWpm = 0;
    this.sessionFocusDone = 0;
    this.sessionMiniBugs = 0;

    this.rotateQuote('idle', true);
    this.logEvent('Studio booted — ready to build');
  }

  getConfig() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    return {
      theme: cfg.get('theme', 'tokyo-midnight'),
      reducedMotion: cfg.get('reducedMotion', false),
      showQuotes: cfg.get('showQuotes', true),
    };
  }

  makeProvider(mode) {
    return {
      resolveWebviewView: (view) => this.resolveWebviewView(view, mode),
    };
  }

  resolveWebviewView(view, mode) {
    this.views.set(view, mode);
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'media'))],
    };
    const nonce = crypto.randomBytes(16).toString('hex');
    const scriptUri = view.webview.asWebviewUri(vscode.Uri.file(path.join(this.context.extensionPath, 'media', 'webview.js')));
    view.webview.html = this.buildHtml(nonce, scriptUri, mode);

    view.webview.onDidReceiveMessage((msg) => this.handleMessage(msg));
    view.onDidDispose(() => this.views.delete(view));
    this.pushState();
  }

  buildHtml(nonce, scriptUri, mode) {
    const isFull = mode === 'full';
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
  .wrap { padding: ${isFull ? '8px' : '6px'}; display: flex; flex-direction: column; gap: ${isFull ? '8px' : '5px'}; min-height: ${isFull ? '100%' : 'auto'}; }
  .stage {
    position: relative; width: 100%; border-radius: 8px; overflow: hidden;
    border: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.28));
    box-shadow: 0 4px 14px rgba(0,0,0,0.28); cursor: pointer;
  }
  canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; image-rendering: crisp-edges; }
  .mood-chip {
    position: absolute; top: 6px; left: 6px; font-size: 9px; font-family: ui-monospace, monospace;
    font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;
    padding: 2px 6px; border-radius: 4px; background: rgba(11,16,38,0.74); color: #E2E8F0;
    border: 1px solid rgba(255,255,255,0.12); pointer-events: none;
  }
  .toast {
    position: absolute; top: 6px; right: 6px; font-size: 9px; font-family: ui-monospace, monospace;
    font-weight: 700; padding: 2px 6px; border-radius: 4px;
    background: rgba(10,14,26,0.86); color: #00F5D4; border: 1px solid rgba(0,245,212,0.35);
    opacity: 0; transform: translateY(-4px); transition: all 0.25s ease; pointer-events: none;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .game-badge {
    position: absolute; bottom: 6px; left: 6px; right: 6px; display: none;
    justify-content: space-between; font-size: 9px; font-family: ui-monospace, monospace; font-weight: 700;
    padding: 3px 7px; border-radius: 4px; background: rgba(10,14,26,0.84); color: #FFD166;
    border: 1px solid rgba(255,209,102,0.4); pointer-events: none;
  }
  .game-badge.show { display: flex; }
  .card {
    border-radius: 7px; padding: 8px;
    background: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
    border: 1px solid var(--vscode-widget-border, rgba(148,163,184,0.18));
    display: flex; flex-direction: column; gap: 6px;
  }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .rank { font-size: 11px; font-weight: 700; }
  .sub { font-size: 10px; opacity: 0.72; font-family: ui-monospace, monospace; }
  .xpbar { height: 5px; width: 100%; background: rgba(148,163,184,0.22); border-radius: 3px; overflow: hidden; }
  .xpfill { height: 100%; width: 0%; background: linear-gradient(90deg, #00F5D4, #38BDF8, #A78BFA); transition: width 0.4s ease; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .kpi {
    text-align: center; padding: 4px 2px; border-radius: 5px;
    background: rgba(148,163,184,0.09); font-family: ui-monospace, monospace;
  }
  .kpi b { display: block; font-size: 11px; }
  .kpi span { font-size: 9px; opacity: 0.68; }
  .actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .actions-compact { display: flex; gap: 3px; }
  button {
    background: rgba(148,163,184,0.12); color: var(--vscode-foreground);
    border: 1px solid rgba(148,163,184,0.24); border-radius: 5px;
    font-size: 10px; padding: 4px 5px; cursor: pointer; font-family: inherit;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  button:hover { background: rgba(56,189,248,0.18); border-color: rgba(56,189,248,0.45); }
  button.active { background: rgba(0,245,212,0.18); border-color: rgba(0,245,212,0.55); color: #00F5D4; }
  .hud { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-family: ui-monospace, monospace; opacity: 0.9; gap: 4px; }
  .quote-card { cursor: pointer; }
  .quote { font-size: 11px; line-height: 1.4; font-style: italic; opacity: 0.92; }
  .section-title { font-size: 9px; text-transform: uppercase; letter-spacing: 0.7px; opacity: 0.65; font-weight: 700; display: flex; justify-content: space-between; }
  .quest { display: flex; flex-direction: column; gap: 2px; font-size: 10px; }
  .quest-top { display: flex; justify-content: space-between; gap: 4px; }
  .quest.done { opacity: 0.65; text-decoration: line-through; }
  .qbar { height: 3px; border-radius: 2px; background: rgba(148,163,184,0.18); overflow: hidden; }
  .qfill { height: 100%; background: #00F5D4; transition: width 0.35s ease; }
  .quest.done .qfill { background: #34D399; }
  .feed { display: flex; flex-direction: column; gap: 4px; font-size: 10px; font-family: ui-monospace, monospace; }
  .feed-item { display: flex; gap: 6px; opacity: 0.8; line-height: 1.3; }
  .feed-item .ts { opacity: 0.52; flex-shrink: 0; }
  .branch-pill {
    font-size: 9px; font-family: ui-monospace, monospace; padding: 1px 5px;
    border-radius: 4px; background: rgba(56,189,248,0.14); color: #38BDF8;
    border: 1px solid rgba(56,189,248,0.28); max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .hidden { display: none; }
</style>
</head>
<body data-mode="${mode}">
  <div class="wrap">
    <div class="stage" id="stage" title="Click coder, cat, coffee mug, lamp, or wall clock!">
      <canvas id="scene" width="200" height="125"></canvas>
      <div class="mood-chip" id="moodChip">IDLE</div>
      <div class="toast" id="toast"></div>
      <div class="game-badge" id="gameBadge"><span id="gameScore">BUGS 0</span><span id="gameTime">20s</span></div>
    </div>

    ${isFull ? `
    <div class="card">
      <div class="row">
        <div>
          <div class="rank" id="rankTitle">Lv.1 Pixel Apprentice</div>
          <div class="sub" id="xpMeta">0 XP · 40 to next</div>
        </div>
        <span class="branch-pill" id="branchPill">no repo</span>
      </div>
      <div class="xpbar"><div class="xpfill" id="xpfill"></div></div>
      <div class="kpi-grid">
        <div class="kpi"><b id="kWpm">0</b><span>WPM</span></div>
        <div class="kpi"><b id="kErr">0</b><span>ERRORS</span></div>
        <div class="kpi"><b id="kDirty">0</b><span>DIRTY</span></div>
        <div class="kpi"><b id="kCoffee">1</b><span>COFFEE</span></div>
      </div>
    </div>

    <div class="actions">
      <button id="btnFocus" title="25-minute deep work sprint">🎯 Focus</button>
      <button id="btnGame" title="20-second bug zap mini-game">🕹 Bugs</button>
      <button id="btnCoffee" title="Brew steaming refill">☕ Refill</button>
      <button id="btnCat" title="Pet the studio cat">🐾 Pet</button>
      <button id="btnTheme" title="Cycle 5 studio palettes">◐ Theme</button>
      <button id="btnMotion" title="Pause / resume motion">⏸ Still</button>
    </div>

    <div class="card quote-card" id="quoteRow" title="Click for another fresh quote">
      <div class="section-title"><span>Studio Dispatch</span><span id="quoteMood">IDLE</span></div>
      <div class="quote" id="quote"></div>
    </div>

    <div class="card">
      <div class="section-title"><span>Session Quests</span><span id="questCount">0/5</span></div>
      <div id="quests" style="display:flex;flex-direction:column;gap:5px;"></div>
    </div>

    <div class="card" style="flex:1;">
      <div class="section-title"><span>Live Feed</span><span id="slayStat">⚔ 0 slayed</span></div>
      <div class="feed" id="feed"></div>
    </div>
    ` : `
    <div class="xpbar"><div class="xpfill" id="xpfill"></div></div>
    <div class="hud">
      <span id="stats">WPM 0  ✓0  LVL 1</span>
      <div class="actions-compact">
        <button id="btnFocus" title="25m Focus">🎯</button>
        <button id="btnTheme" title="Cycle Theme">◐</button>
        <button id="btnMotion" title="Pause / resume">⏸</button>
      </div>
    </div>
    <div class="quote-row" id="quoteRow">
      <span class="quote" id="quote" title="Click for next quote"></span>
    </div>
    `}
  </div>
  <script nonce="${nonce}" src="${escapeHtml(scriptUri.toString())}"></script>
</body>
</html>`;
  }

  logEvent(text) {
    this.activity.unshift({ ts: shortTime(Date.now()), text });
    if (this.activity.length > 6) this.activity.length = 6;
  }

  rotateQuote(mood, force = false) {
    const now = Date.now();
    if (!force && now - this.lastQuoteAt < 18000) return;
    const picked = pickUniqueQuote(QUOTES, mood, this.recentQuotes);
    this.currentQuote = picked.quote;
    this.recentQuotes = picked.recent;
    this.lastQuoteAt = now;
  }

  checkQuestRewards() {
    const quests = buildQuests({
      saves: this.sessionSaves,
      slayed: this.sessionSlayed,
      peakWpm: this.peakWpm,
      focusDone: this.sessionFocusDone,
      miniBugs: this.sessionMiniBugs,
    });
    for (const q of quests) {
      if (q.done && !this.claimedQuests.has(q.id)) {
        this.claimedQuests.add(q.id);
        this.addXp(q.xp);
        this.logEvent(`Quest done: ${q.label} (+${q.xp} XP)`);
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
    } else if (msg.type === 'toggleMotion') {
      this.toggleMotion();
    } else if (msg.type === 'toggleFocus') {
      this.toggleFocus();
    } else if (msg.type === 'brewCoffee') {
      this.coffees++;
      this.context.globalState.update('devdiorama.coffees', this.coffees);
      this.addXp(2);
      this.logEvent('Refilled studio coffee (+2 XP)');
      this.pushState('☕ Fresh brew!');
    } else if (msg.type === 'petCat') {
      this.addXp(1);
      this.logEvent('Petted Mochi the cat (+1 XP)');
      this.pushState('♥ Purr~');
    } else if (msg.type === 'highFive') {
      this.rotateQuote(this.lastMood, true);
      this.addXp(2);
      this.logEvent('High-fived pixel coder (+2 XP)');
      this.pushState('✋ Nice flow!');
    } else if (msg.type === 'bugHit') {
      this.miniBugs++;
      this.sessionMiniBugs++;
      this.context.globalState.update('devdiorama.miniBugs', this.miniBugs);
      this.addXp(3);
      this.pushState('+3 XP bug zap');
    } else if (msg.type === 'gameDone') {
      const score = Number(msg.score) || 0;
      this.logEvent(`Mini-game: zapped ${score} bug(s)`);
      this.pushState(`🕹 Scored ${score}!`);
    } else if (msg.type === 'ready') {
      this.pushState();
    }
  }

  addXp(delta) {
    if (!delta) return;
    this.xp += delta;
    this.context.globalState.update('devdiorama.xp', this.xp);
  }

  async cycleTheme() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    const updated = nextTheme(cfg.get('theme', 'tokyo-midnight'));
    await cfg.update('theme', updated, vscode.ConfigurationTarget.Global);
    this.logEvent(`Palette -> ${updated}`);
    this.pushState(updated);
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
      this.logEvent('Focus sprint cancelled');
      this.pushState('Focus stopped');
    } else {
      this.focusEndAt = now + 25 * 60 * 1000;
      this.rotateQuote('focus', true);
      this.logEvent('Started 25m Focus sprint');
      this.pushState('🎯 25m Focus!');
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
    if (wpm > this.peakWpm) this.peakWpm = wpm;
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
    this.logEvent(`Saved ${name} (+5 XP)`);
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
      this.logEvent(`BUG SLAYED! 0 errors (+${tr.xpGain} XP)`);
      this.pushState(`⚔ BUG SLAYED +${tr.xpGain} XP`);
      return;
    }
    if (tr.xpGain) this.addXp(tr.xpGain);
    this.pushState();
  }

  async refreshGit() {
    const git = await readGitState(getActiveWorkspaceRoot());
    if (git.branch && this.branch && git.branch !== this.branch) {
      this.logEvent(`Branch -> ${git.branch} (${git.repo})`);
    }
    this.repo = git.repo;
    this.branch = git.branch;
    this.dirty = git.dirty;
    this.pushState();
  }

  buildSnapshot(toast = '') {
    const now = Date.now();
    const d = new Date(now);
    const hour = d.getHours();
    const minute = d.getMinutes();

    if (this.focusEndAt > 0 && now >= this.focusEndAt) {
      this.focusEndAt = 0;
      this.focusDone++;
      this.sessionFocusDone++;
      this.context.globalState.update('devdiorama.focusDone', this.focusDone);
      this.addXp(40);
      this.logEvent('Focus sprint complete! (+40 XP)');
      toast = '🏆 Sprint done +40 XP!';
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

    const cfg = this.getConfig();
    const lvl = levelFromXp(this.xp);
    const quests = this.checkQuestRewards();

    return {
      mood,
      timeBucket: pickTimeBucket(hour),
      hour,
      minute,
      theme: cfg.theme,
      reducedMotion: cfg.reducedMotion,
      showQuotes: cfg.showQuotes,
      wpm,
      errors: this.errors,
      warnings: this.warnings,
      dirty: this.dirty,
      repo: this.repo,
      branch: this.branch,
      coffees: this.coffees,
      slayed: this.slayed,
      level: lvl.level,
      xp: lvl.xp,
      xpToNext: lvl.xpToNext,
      rank: lvl.rank,
      xpProgress: lvl.progress,
      focusLeftSec,
      focusLabel: focusLeftSec > 0 ? formatClock(focusLeftSec) : '',
      quote: this.currentQuote,
      quests,
      feed: this.activity,
      toast,
    };
  }

  pushState(toast = '') {
    if (this.views.size === 0) return;
    const snapshot = this.buildSnapshot(toast);
    for (const view of this.views.keys()) {
      view.webview.postMessage({ type: 'state', payload: snapshot });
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
    vscode.window.registerWebviewViewProvider('devdiorama.scmView', ctrl.makeProvider('compact')),
    vscode.window.registerWebviewViewProvider('devdiorama.sidebarView', ctrl.makeProvider('full')),
    vscode.commands.registerCommand('devdiorama.open', () => vscode.commands.executeCommand('devdiorama.sidebarView.focus')),
    vscode.commands.registerCommand('devdiorama.cycleTheme', () => ctrl.cycleTheme()),
    vscode.commands.registerCommand('devdiorama.nextQuote', () => {
      ctrl.rotateQuote(ctrl.lastMood, true);
      ctrl.pushState('✨ Next quote');
    }),
    vscode.commands.registerCommand('devdiorama.toggleMotion', () => ctrl.toggleMotion()),
    vscode.commands.registerCommand('devdiorama.toggleFocus', () => ctrl.toggleFocus()),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.scheme === 'file') ctrl.onTextChanged(e);
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => ctrl.onSaved(doc)),
    vscode.window.onDidChangeActiveTextEditor(() => ctrl.refreshGit()),
    vscode.languages.onDidChangeDiagnostics(() => ctrl.onDiagnosticsChanged()),
    vscode.debug.onDidStartDebugSession(() => {
      ctrl.debugging = true;
      ctrl.logEvent('Debug session started');
      ctrl.pushState('🔍 Debug mode!');
    }),
    vscode.debug.onDidTerminateDebugSession(() => {
      ctrl.debugging = false;
      ctrl.logEvent('Debug session ended');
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
