const vscode = require('vscode');
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { QUOTES } = require('./src/quotes');
const {
  levelFromXp,
  nextTheme,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  pickQuote,
} = require('./src/state');

function getWorkspaceRoot() {
  const f = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
  return f ? f.uri.fsPath : '';
}

function readGitState(cwd) {
  return new Promise((resolve) => {
    if (!cwd) return resolve({ branch: '', dirty: 0 });
    execFile('git', ['status', '--porcelain', '-b'], { cwd, timeout: 2500, maxBuffer: 256 * 1024 }, (err, stdout) => {
      if (err || !stdout) return resolve({ branch: '', dirty: 0 });
      const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
      const header = lines[0] || '';
      const branchMatch = header.match(/^##\s+([^\.\s]+)/);
      const dirty = Math.max(0, lines.length - 1);
      resolve({ branch: branchMatch ? branchMatch[1] : '', dirty });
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

class DevDioramaController {
  constructor(context) {
    this.context = context;
    this.views = new Set();
    this.keystrokes = [];
    this.prevErrors = 0;
    this.errors = 0;
    this.warnings = 0;
    this.branch = '';
    this.dirty = 0;
    this.debugging = false;
    this.celebrateUntil = 0;
    this.savedUntil = 0;
    this.lastActivity = Date.now();
    this.sessionStart = Date.now();
    this.quoteSeed = Math.floor(Math.random() * 100);
    this.xp = context.globalState.get('devdiorama.xp', 0);
    this.coffees = context.globalState.get('devdiorama.coffees', 1);
    this.slayed = context.globalState.get('devdiorama.slayed', 0);
    this.lastMood = 'idle';
  }

  getConfig() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    return {
      theme: cfg.get('theme', 'tokyo-midnight'),
      reducedMotion: cfg.get('reducedMotion', false),
      showQuotes: cfg.get('showQuotes', true),
    };
  }

  resolveWebviewView(view) {
    this.views.add(view);
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'media'))],
    };
    const nonce = crypto.randomBytes(16).toString('hex');
    const scriptUri = view.webview.asWebviewUri(vscode.Uri.file(path.join(this.context.extensionPath, 'media', 'webview.js')));
    view.webview.html = this.buildHtml(nonce, scriptUri);

    view.webview.onDidReceiveMessage((msg) => this.handleMessage(msg));
    view.onDidDispose(() => this.views.delete(view));
    this.pushState();
  }

  buildHtml(nonce, scriptUri) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 100%; background: transparent; color: var(--vscode-foreground); font-family: var(--vscode-font-family); overflow: hidden; }
  .wrap { padding: 6px; display: flex; flex-direction: column; gap: 5px; }
  .stage { position: relative; width: 100%; border-radius: 6px; overflow: hidden; border: 1px solid var(--vscode-widget-border, rgba(128,128,128,0.28)); cursor: pointer; }
  canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; image-rendering: crisp-edges; }
  .toast { position: absolute; top: 6px; right: 6px; font-size: 9px; font-family: monospace; font-weight: bold; padding: 2px 6px; border-radius: 3px; background: rgba(10,14,26,0.78); color: #00F5D4; opacity: 0; transform: translateY(-4px); transition: all 0.25s ease; pointer-events: none; }
  .toast.show { opacity: 1; transform: translateY(0); }
  .hud { display: flex; align-items: center; justify-content: space-between; font-size: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; opacity: 0.9; gap: 6px; }
  .stats { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
  .xpbar { height: 3px; width: 100%; background: rgba(128,128,128,0.22); border-radius: 2px; overflow: hidden; }
  .xpfill { height: 100%; width: 0%; background: linear-gradient(90deg, #00F5D4, #38BDF8); transition: width 0.35s ease; }
  .quote-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; font-size: 11px; line-height: 1.3; opacity: 0.85; padding: 2px 1px; }
  .quote { cursor: pointer; flex: 1; font-style: italic; }
  .actions { display: flex; gap: 3px; }
  button { background: transparent; color: var(--vscode-foreground); border: 1px solid rgba(128,128,128,0.3); border-radius: 3px; font-size: 10px; padding: 1px 4px; cursor: pointer; opacity: 0.8; }
  button:hover { opacity: 1; background: rgba(128,128,128,0.18); }
  .hidden { display: none; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="stage" id="stage" title="Click coder, cat, coffee mug, or lamp!">
      <canvas id="scene" width="160" height="96"></canvas>
      <div class="toast" id="toast"></div>
    </div>
    <div class="xpbar"><div class="xpfill" id="xpfill"></div></div>
    <div class="hud">
      <div class="stats" id="stats"></div>
      <div class="actions">
        <button id="btnTheme" title="Cycle theme (Tokyo / Sunset / Sakura / GameBoy)">◐</button>
        <button id="btnMotion" title="Pause / resume animation">⏸</button>
      </div>
    </div>
    <div class="quote-row" id="quoteRow">
      <span class="quote" id="quote" title="Click for next quote"></span>
    </div>
  </div>
  <script nonce="${nonce}" src="${escapeHtml(scriptUri.toString())}"></script>
</body>
</html>`;
  }

  handleMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'nextQuote') {
      this.quoteSeed++;
      this.pushState('✨ Fresh wisdom');
    } else if (msg.type === 'cycleTheme') {
      this.cycleTheme();
    } else if (msg.type === 'toggleMotion') {
      this.toggleMotion();
    } else if (msg.type === 'brewCoffee') {
      this.coffees++;
      this.context.globalState.update('devdiorama.coffees', this.coffees);
      this.addXp(2);
      this.pushState('☕ Fresh refill!');
    } else if (msg.type === 'petCat') {
      this.addXp(1);
      this.pushState('♥ Purr~');
    } else if (msg.type === 'highFive') {
      this.quoteSeed++;
      this.addXp(2);
      this.pushState('✋ High five!');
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
    this.pushState(`Theme: ${updated}`);
  }

  async toggleMotion() {
    const cfg = vscode.workspace.getConfiguration('devdiorama');
    const updated = !cfg.get('reducedMotion', false);
    await cfg.update('reducedMotion', updated, vscode.ConfigurationTarget.Global);
    this.pushState(updated ? 'Motion paused' : 'Motion resumed');
  }

  onTextChanged(ev) {
    const added = ev.contentChanges.reduce((sum, c) => sum + Math.max(0, c.text.length), 0);
    if (added === 0) return;
    const now = Date.now();
    this.lastActivity = now;
    const capped = Math.min(20, added);
    for (let i = 0; i < capped; i++) this.keystrokes.push(now);
    const { pruned } = computeWpm(this.keystrokes, now);
    this.keystrokes = pruned;
    this.pushState();
  }

  onSaved() {
    const now = Date.now();
    this.lastActivity = now;
    this.savedUntil = now + 3500;
    this.addXp(5);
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
      this.context.globalState.update('devdiorama.slayed', this.slayed);
      this.addXp(tr.xpGain);
      this.quoteSeed++;
      this.pushState(`⚔️ BUG SLAYED +${tr.xpGain} XP`);
      return;
    }
    if (tr.xpGain) this.addXp(tr.xpGain);
    this.pushState();
  }

  async refreshGit() {
    const git = await readGitState(getWorkspaceRoot());
    this.branch = git.branch;
    this.dirty = git.dirty;
    this.pushState();
  }

  buildSnapshot(toast = '') {
    const now = Date.now();
    const hour = new Date(now).getHours();
    const { wpm, pruned } = computeWpm(this.keystrokes, now);
    this.keystrokes = pruned;
    const idleSec = Math.floor((now - this.lastActivity) / 1000);
    const mood = determineMood({
      errors: this.errors,
      wpm,
      debugging: this.debugging,
      celebrating: now < this.celebrateUntil,
      justSaved: now < this.savedUntil,
      idleSec,
      hour,
    });
    if (mood !== this.lastMood) {
      this.lastMood = mood;
      this.quoteSeed++;
    }
    const cfg = this.getConfig();
    const lvl = levelFromXp(this.xp);
    const sessionMin = Math.floor((now - this.sessionStart) / 60000);
    const lateBreak = hour >= 1 && hour < 5 && sessionMin >= 45;
    const quote = lateBreak && mood === 'idle'
      ? `It's ${hour}:00 AM — water & stretch break?`
      : pickQuote(QUOTES, mood, this.quoteSeed);

    return {
      mood,
      timeBucket: pickTimeBucket(hour),
      theme: cfg.theme,
      reducedMotion: cfg.reducedMotion,
      showQuotes: cfg.showQuotes,
      wpm,
      errors: this.errors,
      warnings: this.warnings,
      dirty: this.dirty,
      branch: this.branch,
      coffees: this.coffees,
      slayed: this.slayed,
      level: lvl.level,
      xpProgress: lvl.progress,
      sessionMin,
      quote,
      toast,
    };
  }

  pushState(toast = '') {
    if (this.views.size === 0) return;
    const snapshot = this.buildSnapshot(toast);
    for (const view of this.views) {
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
    vscode.window.registerWebviewViewProvider('devdiorama.scmView', ctrl),
    vscode.window.registerWebviewViewProvider('devdiorama.sidebarView', ctrl),
    vscode.commands.registerCommand('devdiorama.open', () => vscode.commands.executeCommand('devdiorama.scmView.focus')),
    vscode.commands.registerCommand('devdiorama.cycleTheme', () => ctrl.cycleTheme()),
    vscode.commands.registerCommand('devdiorama.nextQuote', () => {
      ctrl.quoteSeed++;
      ctrl.pushState('✨ Next quote');
    }),
    vscode.commands.registerCommand('devdiorama.toggleMotion', () => ctrl.toggleMotion()),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.scheme === 'file') ctrl.onTextChanged(e);
    }),
    vscode.workspace.onDidSaveTextDocument(() => ctrl.onSaved()),
    vscode.languages.onDidChangeDiagnostics(() => ctrl.onDiagnosticsChanged()),
    vscode.debug.onDidStartDebugSession(() => {
      ctrl.debugging = true;
      ctrl.pushState('🔍 Debug mode!');
    }),
    vscode.debug.onDidTerminateDebugSession(() => {
      ctrl.debugging = false;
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
  }, 2000);

  context.subscriptions.push({
    dispose: () => {
      clearInterval(gitTimer);
      clearInterval(tickTimer);
    },
  });
}

module.exports = { activate, deactivate: () => {} };
