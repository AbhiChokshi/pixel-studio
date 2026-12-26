// Crisp 160x96 8-bit anime rooftop desk renderer (zero external assets, 100% offline).
(function () {
  const vscode = acquireVsCodeApi();
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const toastEl = document.getElementById('toast');
  const statsEl = document.getElementById('stats');
  const xpFillEl = document.getElementById('xpfill');
  const quoteRowEl = document.getElementById('quoteRow');
  const quoteEl = document.getElementById('quote');
  const btnTheme = document.getElementById('btnTheme');
  const btnMotion = document.getElementById('btnMotion');

  const W = 160;
  const H = 96;

  const PALETTES = {
    'tokyo-midnight': {
      skyTop: '#0B1026', skyBot: '#1E254D', moon: '#FFF3B0',
      city1: '#141B38', city2: '#0D132B', win: '#FFD166', neon: '#FF4D94',
      wall: '#19223B', desk: '#3D2C3A', deskTop: '#5E4250',
      monFrame: '#2A334F', monGlow: '#00F5D4', monWarn: '#FF5E7E',
      hair: '#38BDF8', skin: '#FFD7BA', hoodie: '#6366F1',
      lamp: '#FFB703', cat: '#E2E8F0', accent: '#00F5D4', star: '#E0F2FE',
    },
    'sunset-lofi': {
      skyTop: '#2E1437', skyBot: '#E86F51', moon: '#FFE082',
      city1: '#512349', city2: '#331531', win: '#FFD166', neon: '#F4A261',
      wall: '#2D1B2E', desk: '#4A2C2A', deskTop: '#774936',
      monFrame: '#2A1E2E', monGlow: '#FFE66D', monWarn: '#FF4D6D',
      hair: '#F72585', skin: '#FFDAC1', hoodie: '#2A9D8F',
      lamp: '#FFD166', cat: '#F4A261', accent: '#FFE66D', star: '#FFF3B0',
    },
    'sakura-dawn': {
      skyTop: '#6B7FD7', skyBot: '#FBC2EB', moon: '#FFFFFF',
      city1: '#8D7FB8', city2: '#645A8E', win: '#FFF5BA', neon: '#FF85A1',
      wall: '#3E3654', desk: '#6E4C5E', deskTop: '#9A6E7A',
      monFrame: '#3C324A', monGlow: '#A8F9FF', monWarn: '#FF477E',
      hair: '#FF85A1', skin: '#FFE0CC', hoodie: '#4EA8DE',
      lamp: '#FFD670', cat: '#FFF8F0', accent: '#FF85A1', star: '#FFFFFF',
    },
    'gameboy-retro': {
      skyTop: '#0F380F', skyBot: '#306230', moon: '#9BBC0F',
      city1: '#1E4D1E', city2: '#0F380F', win: '#8BAC0F', neon: '#9BBC0F',
      wall: '#1A401A', desk: '#306230', deskTop: '#8BAC0F',
      monFrame: '#0F380F', monGlow: '#9BBC0F', monWarn: '#0F380F',
      hair: '#9BBC0F', skin: '#8BAC0F', hoodie: '#306230',
      lamp: '#9BBC0F', cat: '#9BBC0F', accent: '#9BBC0F', star: '#9BBC0F',
    },
  };

  let state = {
    mood: 'idle', timeBucket: 'night', theme: 'tokyo-midnight',
    reducedMotion: false, showQuotes: true,
    wpm: 0, errors: 0, warnings: 0, dirty: 0, branch: '',
    coffees: 1, slayed: 0, level: 1, xpProgress: 0, quote: 'Loading pixel desk...',
  };

  let frame = 0;
  let toastTimer = null;
  let actionPop = { kind: '', until: 0 };

  const stars = Array.from({ length: 22 }, (_, i) => ({
    x: (i * 37 + 11) % W,
    y: (i * 19 + 5) % 40,
    phase: i * 1.3,
  }));
  const raindrops = Array.from({ length: 26 }, (_, i) => ({
    x: (i * 23) % W,
    y: (i * 17) % 62,
    speed: 1.8 + (i % 3) * 0.6,
  }));
  const confetti = Array.from({ length: 24 }, (_, i) => ({
    x: 40 + ((i * 13) % 80),
    y: 12 + ((i * 9) % 35),
    vx: ((i % 5) - 2) * 0.35,
    vy: 0.4 + (i % 3) * 0.2,
    color: ['#00F5D4', '#FF5E7E', '#FFD166', '#38BDF8', '#A78BFA'][i % 5],
  }));
  const petals = Array.from({ length: 12 }, (_, i) => ({
    x: (i * 29) % W,
    y: (i * 13) % 58,
    drift: 0.25 + (i % 3) * 0.12,
  }));

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function showToast(text) {
    if (!text) return;
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function renderUI() {
    const errIcon = state.errors > 0 ? `❌${state.errors}` : '✓0';
    const warnIcon = state.warnings > 0 ? ` ⚠${state.warnings}` : '';
    const dirtyIcon = state.dirty > 0 ? ` ●${state.dirty}` : '';
    statsEl.textContent = `WPM ${state.wpm}  ${errIcon}${warnIcon}${dirtyIcon}  ☕${state.coffees}  LVL ${state.level}`;
    xpFillEl.style.width = `${Math.round((state.xpProgress || 0) * 100)}%`;
    quoteEl.textContent = `"${state.quote}"`;
    quoteRowEl.classList.toggle('hidden', !state.showQuotes);
    btnMotion.textContent = state.reducedMotion ? '▶' : '⏸';
  }

  function drawSky(p, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, 62);
    grad.addColorStop(0, p.skyTop);
    grad.addColorStop(1, p.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 62);

    // Sun / moon
    px(122, 10, 12, 12, p.moon);
    px(124, 8, 8, 16, p.moon);
    if (state.timeBucket === 'night') px(127, 9, 7, 10, p.skyTop);

    // Stars (night/dawn) or clouds (day/sunset)
    if (state.timeBucket === 'night' || state.theme === 'tokyo-midnight') {
      for (const s of stars) {
        const blink = Math.sin(t * 0.08 + s.phase) > -0.25;
        if (blink) px(s.x, s.y, 1, 1, p.star);
      }
    } else {
      const drift = Math.floor(t * 0.08) % (W + 40);
      px((drift + 15) % (W + 40) - 20, 14, 18, 4, p.star);
      px((drift + 19) % (W + 40) - 20, 11, 10, 3, p.star);
    }

    // Parallax skyline buildings
    const b1 = [[0, 38, 16], [14, 28, 14], [28, 42, 18], [46, 32, 16], [62, 44, 14], [78, 30, 18], [98, 40, 20], [118, 34, 16], [134, 26, 14], [148, 38, 14]];
    for (const [bx, by, bw] of b1) {
      px(bx, by, bw, 62 - by, p.city1);
      for (let wy = by + 4; wy < 56; wy += 6) {
        for (let wx = bx + 3; wx < bx + bw - 3; wx += 5) {
          if ((wx + wy + Math.floor(t / 120)) % 7 === 0) px(wx, wy, 2, 2, p.win);
        }
      }
    }
    // Foreground neon tower & sign
    px(8, 44, 22, 18, p.city2);
    px(110, 40, 30, 22, p.city2);
    px(114, 34, 14, 6, p.neon);
    px(116, 36, 10, 2, '#FFFFFF');

    // Sakura petals or rain / fire storm
    if (state.theme === 'sakura-dawn' && state.errors === 0) {
      for (const pt of petals) {
        const y = (pt.y + t * pt.drift) % 60;
        const x = (pt.x + t * 0.22 + Math.sin(t * 0.05 + pt.y) * 3) % W;
        px(x, y, 2, 1, '#FFD6E8');
      }
    }
    if (state.errors > 0) {
      for (const r of raindrops) {
        const y = (r.y + t * r.speed) % 62;
        const x = (r.x - y * 0.2 + W) % W;
        px(x, y, 1, 4, state.mood === 'fire' ? '#FF8FA3' : '#93C5FD');
      }
      if (state.mood === 'fire' && t % 90 < 4) {
        px(0, 0, W, 62, 'rgba(255,255,255,0.22)');
      }
    }
  }

  function drawDebugRadar(p, t) {
    if (state.mood !== 'debug') return;
    const angle = (t * 0.06) % (Math.PI * 2);
    ctx.save();
    ctx.strokeStyle = '#FFB703';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(80, 42);
    ctx.lineTo(80 + Math.cos(angle) * 44, 42 + Math.sin(angle) * 28);
    ctx.stroke();
    ctx.restore();
  }

  function drawDesk(p, t) {
    // Window sill + room edge
    px(0, 60, W, 36, p.wall);
    px(0, 58, W, 3, p.deskTop);

    // Desk surface
    px(12, 66, 136, 4, p.deskTop);
    px(12, 70, 136, 26, p.desk);

    // Post-it notes matching dirty git files (0..6)
    const noteCount = Math.max(0, Math.min(6, state.dirty || 0));
    const noteColors = ['#FFE066', '#FF9F1C', '#FF5E7E', '#A8F9FF', '#C4B5FD', '#86EFAC'];
    for (let i = 0; i < noteCount; i++) {
      const nx = 18 + (i % 3) * 7;
      const ny = 52 + Math.floor(i / 3) * 6;
      px(nx, ny, 5, 5, noteColors[i]);
    }
    // Clean-desk blooming bonsai!
    if (noteCount === 0) {
      px(18, 61, 8, 5, '#A0522D');
      px(21, 56, 2, 5, '#5C4033');
      px(17, 52, 10, 5, state.theme === 'gameboy-retro' ? '#9BBC0F' : '#2EC4B6');
      px(19, 50, 6, 3, state.theme === 'sakura-dawn' ? '#FF85A1' : '#80ED99');
    }

    // Desk lamp (hotspot: x 128..146, y 38..66)
    px(136, 63, 8, 3, '#475569');
    px(139, 46, 2, 17, '#64748B');
    px(131, 42, 12, 5, p.lamp);
    // Warm lamp cone glow
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = p.lamp;
    ctx.beginPath();
    ctx.moveTo(131, 47);
    ctx.lineTo(143, 47);
    ctx.lineTo(154, 72);
    ctx.lineTo(116, 72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dual monitors
    const isErr = state.errors > 0;
    const screenColor = isErr ? p.monWarn : p.monGlow;
    px(38, 44, 34, 20, p.monFrame);
    px(40, 46, 30, 16, '#0D1321');
    px(53, 64, 4, 3, p.monFrame);

    // Code lines scrolling faster with WPM!
    const scrollShift = Math.floor(t * (state.wpm >= 15 ? 0.25 : 0.04)) % 12;
    for (let i = 0; i < 4; i++) {
      const ly = 48 + ((i * 3 + scrollShift) % 12);
      const lw = 8 + ((i * 7 + state.wpm) % 18);
      px(42, ly, lw, 1.5, i === 0 && isErr ? '#FFFFFF' : screenColor);
    }
    if (state.mood === 'fire') {
      // Tiny pixel flames on top of monitor
      const fl = Math.sin(t * 0.4) * 2;
      px(44, 39 + fl, 4, 5, '#FF5E7E');
      px(50, 37 - fl, 5, 7, '#FFB703');
      px(57, 40 + fl, 4, 4, '#FF5E7E');
    }

    // Coffee mug + steam (hotspot: x 98..112, y 54..66)
    px(101, 59, 8, 7, '#F8FAFC');
    px(109, 61, 2, 4, '#F8FAFC');
    px(102, 61, 6, 1, p.accent);
    const steamOff = Math.floor(t * 0.12) % 6;
    px(103, 56 - steamOff, 1, 2, 'rgba(255,255,255,0.6)');
    px(106, 54 - ((steamOff + 3) % 6), 1, 2, 'rgba(255,255,255,0.5)');

    // Sleeping / reacting pixel cat (hotspot: x 114..134, y 54..68)
    const catBounce = Date.now() < actionPop.until && actionPop.kind === 'cat' ? -2 : 0;
    const catY = 60 + catBounce;
    px(116, catY, 12, 6, p.cat);
    px(116, catY - 2, 3, 2, p.cat); // ears
    px(121, catY - 2, 3, 2, p.cat);
    px(128, catY + 2, 4, 2, p.cat); // tail
    if (isErr) {
      // Arched startled cat eyes
      px(118, catY + 1, 1, 2, '#0B1026');
      px(122, catY + 1, 1, 2, '#0B1026');
    } else {
      px(118, catY + 2, 2, 1, '#0B1026');
    }
    if (Date.now() < actionPop.until && actionPop.kind === 'cat') {
      px(121, catY - 8 - ((t % 8) * 0.5), 3, 3, '#FF5E7E');
    }
  }

  function drawCoder(p, t) {
    // Anime speed-lines during flow overdrive!
    if (state.mood === 'flow') {
      ctx.save();
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 6; i++) {
        const lx = (t * 9 + i * 29) % W;
        px(lx, 8 + i * 8, 22, 1, p.accent);
      }
      ctx.restore();
    }

    const typing = state.mood === 'typing' || state.mood === 'flow' || state.mood === 'fire';
    const celebrate = state.mood === 'bugSlayed' || (Date.now() < actionPop.until && actionPop.kind === 'coder');
    const bob = celebrate ? -3 + Math.sin(t * 0.6) * 2 : typing ? Math.sin(t * 0.5) * 1.5 : Math.sin(t * 0.08) * 0.6;
    const cx = 78;
    const cy = 47 + bob;

    // Chair back
    px(cx - 2, 54, 16, 16, '#1E293B');
    // Hoodie torso
    px(cx, cy + 12, 14, 14, p.hoodie);
    // Head
    px(cx + 1, cy, 12, 12, p.skin);
    // Spiky anime hair!
    px(cx - 1, cy - 3, 16, 6, p.hair);
    px(cx - 2, cy + 1, 3, 7, p.hair);
    px(cx + 12, cy + 1, 3, 5, p.hair);
    px(cx + 3, cy - 5, 4, 2, p.hair);
    px(cx + 8, cy - 4, 3, 2, p.hair);

    // Headphones
    px(cx - 2, cy + 2, 3, 5, p.accent);
    px(cx + 13, cy + 2, 3, 5, p.accent);

    // Eyes by mood
    if (state.mood === 'sleepy') {
      px(cx + 3, cy + 6, 3, 1, '#0B1026');
      px(cx + 8, cy + 6, 3, 1, '#0B1026');
      // Floating Zzz
      const zy = 36 - ((t * 0.15) % 10);
      ctx.fillStyle = p.star;
      ctx.font = 'bold 7px monospace';
      ctx.fillText('z', cx + 16, zy);
      ctx.fillText('Z', cx + 21, zy - 4);
    } else if (celebrate) {
      // Happy ^ ^ eyes + victory arms!
      px(cx + 3, cy + 5, 3, 1, '#0B1026');
      px(cx + 8, cy + 5, 3, 1, '#0B1026');
      px(cx - 4, cy + 4, 4, 8, p.hoodie);
      px(cx + 14, cy + 4, 4, 8, p.hoodie);
      px(cx - 4, cy + 1, 3, 3, p.skin);
      px(cx + 15, cy + 1, 3, 3, p.skin);
    } else if (state.mood === 'debug') {
      // Detective visor
      px(cx + 2, cy + 4, 10, 3, '#FFB703');
    } else {
      const blink = t % 95 < 4;
      px(cx + 3, cy + 6, 2, blink ? 1 : 2, '#0B1026');
      px(cx + 8, cy + 6, 2, blink ? 1 : 2, '#0B1026');
    }

    // Anime sweat drop on errors!
    if (state.errors > 0) {
      px(cx + 13, cy + 1 + ((t * 0.1) % 3), 2, 3, '#60A5FA');
    }

    // Typing arms + keyboard sparks
    if (!celebrate) {
      const keyHit = typing ? Math.sin(t * 0.9) * 2 : 0;
      px(cx - 4, cy + 17 + keyHit, 6, 3, p.skin);
      px(cx - 8, cy + 18 - keyHit, 5, 3, p.skin);
      px(56, 65, 18, 2, '#94A3B8');
      if (typing && t % 6 < 3) {
        px(58 + (t % 12), 62, 2, 2, p.accent);
      }
    }

    // Confetti on BUG SLAYED!
    if (state.mood === 'bugSlayed') {
      for (const c of confetti) {
        const y = (c.y + t * c.vy) % 66;
        const x = (c.x + Math.sin(t * 0.08 + c.x) * 4 + W) % W;
        px(x, y, 2, 2, c.color);
      }
    }
  }

  function render() {
    if (!state.reducedMotion) frame++;
    const p = PALETTES[state.theme] || PALETTES['tokyo-midnight'];
    ctx.clearRect(0, 0, W, H);
    drawSky(p, frame);
    drawDebugRadar(p, frame);
    drawDesk(p, frame);
    drawCoder(p, frame);
    requestAnimationFrame(render);
  }

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    if (x >= 126 && x <= 148 && y >= 36 && y <= 68) {
      vscode.postMessage({ type: 'cycleTheme' });
    } else if (x >= 98 && x <= 113 && y >= 52 && y <= 68) {
      vscode.postMessage({ type: 'brewCoffee' });
    } else if (x >= 114 && x <= 134 && y >= 54 && y <= 69) {
      actionPop = { kind: 'cat', until: Date.now() + 900 };
      vscode.postMessage({ type: 'petCat' });
    } else {
      actionPop = { kind: 'coder', until: Date.now() + 900 };
      vscode.postMessage({ type: 'highFive' });
    }
  });

  quoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  btnTheme.addEventListener('click', () => vscode.postMessage({ type: 'cycleTheme' }));
  btnMotion.addEventListener('click', () => vscode.postMessage({ type: 'toggleMotion' }));

  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'state') {
      state = ev.data.payload;
      renderUI();
      if (state.toast) showToast(state.toast);
    }
  });

  vscode.postMessage({ type: 'ready' });
  renderUI();
  render();
})();
