// Crisp 320x200 (2x pixel density) time-based Pixel Studio renderer — 0 deps, 100% offline.
// Decoupled roomTheme / weather / lampOn / paper-doll character compositor + IDE cursor eye tracking.
(function () {
  const vscode = acquireVsCodeApi();
  const mode = document.body.dataset.mode || 'compact';
  const isTab = mode === 'tab';
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = 320;
  const H = 200;

  const $ = (id) => document.getElementById(id);
  const shellEl = $('shell');
  const toastEl = $('toast');
  const moodChipEl = $('moodChip');
  const gameBadgeEl = $('gameBadge');
  const gameScoreEl = $('gameScore');
  const gameTimeEl = $('gameTime');
  const xpFillEl = $('xpfill');
  const statsEl = $('stats');
  const miniQuoteEl = $('miniQuote');
  const quoteEl = $('quote');
  const quoteMoodEl = $('quoteMood');
  const rankTitleEl = $('rankTitle');
  const xpMetaEl = $('xpMeta');
  const streakLabelEl = $('streakLabel');
  const kWpmEl = $('kWpm');
  const kErrEl = $('kErr');
  const kDirtyEl = $('kDirty');
  const kCoffeeEl = $('kCoffee');
  const goalInputEl = $('goalInput');
  const eyeNudgeEl = $('eyeNudge');
  const btnEyeDone = $('btnEyeDone');
  const reposEl = $('repos');
  const repoCountEl = $('repoCount');
  const heatmapEl = $('heatmap');
  const questsEl = $('quests');
  const questCountEl = $('questCount');
  const badgesEl = $('badges');
  const badgeCountEl = $('badgeCount');
  const feedEl = $('feed');
  const slayStatEl = $('slayStat');
  const wardrobeModal = $('wardrobeModal');
  const customFields = $('customFields');
  const btnCloseWardrobe = $('btnCloseWardrobe');

  // Room palettes control ONLY room architecture, ambient lighting tint, desk, lamp & monitor chrome.
  // Never touches character hair, skin, or outfit!
  const ROOM_PALETTES = {
    'tokyo-midnight': {
      skyTop: '#060A1B', skyMid: '#12193A', skyBot: '#252E60',
      city1: '#151C3D', city2: '#0D132B', winLit: '#FFD166', neon1: '#FF4D94', neon2: '#00F5D4',
      wall: '#192038', wallDark: '#111629', sill: '#334155', frame: '#29324D',
      desk: '#382636', deskTop: '#5E4051', shelf: '#2A2032',
      monFrame: '#242F4B', monBg: '#080E1C', monGlow: '#00F5D4', monAlt: '#38BDF8', monWarn: '#FF5E7E',
      lamp: '#FFB703', cat: '#F1F5F9', catPatch: '#F4A261', accent: '#00F5D4',
      ambientTint: 'rgba(18, 25, 58, 0.08)',
    },
    'sunset-lofi': {
      skyTop: '#2B1336', skyMid: '#8E3B59', skyBot: '#F2845C',
      city1: '#4C234A', city2: '#2D1432', winLit: '#FFE082', neon1: '#FFD166', neon2: '#F72585',
      wall: '#2B192E', wallDark: '#1E1122', sill: '#4E3046', frame: '#3B213A',
      desk: '#4A2B2A', deskTop: '#7D4E3B', shelf: '#3B212A',
      monFrame: '#2A1D2D', monBg: '#120C18', monGlow: '#FFE66D', monAlt: '#FF9F1C', monWarn: '#FF4D6D',
      lamp: '#FFD166', cat: '#FDE68A', catPatch: '#EA580C', accent: '#FFE66D',
      ambientTint: 'rgba(242, 132, 92, 0.08)',
    },
    'sakura-dawn': {
      skyTop: '#5B72D6', skyMid: '#B9A3E3', skyBot: '#FCD2E4',
      city1: '#8678B8', city2: '#5D528A', winLit: '#FFF5BA', neon1: '#FF85A1', neon2: '#72EFDD',
      wall: '#393252', wallDark: '#2A253F', sill: '#5B4D70', frame: '#4C4161',
      desk: '#634454', deskTop: '#9B6F82', shelf: '#4E364A',
      monFrame: '#3C324A', monBg: '#141122', monGlow: '#A8F9FF', monAlt: '#FF85A1', monWarn: '#FF477E',
      lamp: '#FFD670', cat: '#FFF8F0', catPatch: '#FFB5C2', accent: '#FF85A1',
      ambientTint: 'rgba(255, 133, 161, 0.08)',
    },
    'matcha-cafe': {
      skyTop: '#1E3A34', skyMid: '#37665A', skyBot: '#8CBFA4',
      city1: '#284C44', city2: '#1C3530', winLit: '#FDE68A', neon1: '#D9ED92', neon2: '#B5E48C',
      wall: '#24352F', wallDark: '#1A2622', sill: '#476253', frame: '#364C42',
      desk: '#4A3628', deskTop: '#7D5C45', shelf: '#3B2C20',
      monFrame: '#2A3832', monBg: '#0E1714', monGlow: '#B5E48C', monAlt: '#FDE68A', monWarn: '#F87171',
      lamp: '#FDE68A', cat: '#FEF3C7', catPatch: '#8D6E63', accent: '#B5E48C',
      ambientTint: 'rgba(181, 228, 140, 0.07)',
    },
    'gameboy-retro': {
      skyTop: '#0F380F', skyMid: '#306230', skyBot: '#8BAC0F',
      city1: '#306230', city2: '#0F380F', winLit: '#9BBC0F', neon1: '#9BBC0F', neon2: '#8BAC0F',
      wall: '#1B441B', wallDark: '#0F380F', sill: '#306230', frame: '#214E21',
      desk: '#306230', deskTop: '#8BAC0F', shelf: '#214E21',
      monFrame: '#0F380F', monBg: '#0A250A', monGlow: '#9BBC0F', monAlt: '#8BAC0F', monWarn: '#9BBC0F',
      lamp: '#9BBC0F', cat: '#9BBC0F', catPatch: '#306230', accent: '#9BBC0F',
      ambientTint: 'rgba(155, 188, 15, 0.08)',
    },
  };

  // Interactive hitboxes in logical 320x200 space
  const HITBOXES = [
    { id: 'lamp', x: 248, y: 74, w: 36, h: 66, tip: 'Click to toggle room lamp' },
    { id: 'mug', x: 204, y: 112, w: 26, h: 26, tip: 'Click for a coffee sip (+2 XP)' },
    { id: 'cat', x: 230, y: 112, w: 46, h: 28, tip: 'Click to pet Mochi (+1 XP)' },
    { id: 'character', x: 146, y: 66, w: 56, h: 72, tip: 'Click to open Character Wardrobe' },
    { id: 'window', x: 44, y: 18, w: 232, h: 90, tip: 'Click to cycle window weather' },
  ];

  const DEFAULT_CHAR = {
    preset: 'default',
    hairStyle: 'spiky',
    hairColor: '#38BDF8',
    skinTone: '#FFD7BA',
    outfit: 'hoodie',
    accessory: 'headphones',
  };

  let state = {
    mood: 'idle',
    timeBucket: 'night',
    hour: 22,
    minute: 0,
    roomTheme: 'tokyo-midnight',
    weather: 'starry',
    lampOn: true,
    character: { ...DEFAULT_CHAR },
    reducedMotion: false,
    showQuotes: true,
    wpm: 0,
    errors: 0,
    dirty: 0,
    repos: [],
    coffees: 1,
    slayed: 0,
    commits: 0,
    level: 1,
    xp: 0,
    xpToNext: 40,
    rank: 'Pixel Apprentice',
    xpProgress: 0,
    streak: 0,
    heatmap: [],
    dailyGoal: '',
    eyeReminder: false,
    focusLeftSec: 0,
    focusLabel: '',
    quote: '',
    quests: [],
    achievements: [],
    feed: [],
  };

  let animTime = 0;
  let lastTs = performance.now();
  let lastDt = 0.016;
  let toastTimer = null;
  let goalDirty = false;
  let sipStart = -99;
  let catPetStart = -99;
  let highFiveStart = -99;
  let blinkUntil = 0;
  let nextBlinkAt = performance.now() + 3600;
  let lightningUntil = 0;
  let nextLightningAt = performance.now() + 6500;
  let game = { active: false, endAt: 0, score: 0, bugs: [], nextSpawn: 0 };

  // Smooth IDE-wide eye gaze (pointer inside panel wins when recently moved, otherwise editor cursor)
  let gazeTarget = { x: 0, y: 0 };
  let gazeCurr = { x: 0, y: 0 };
  let lastPointerMs = 0;

  // Particle pools
  const stars = Array.from({ length: 42 }, (_, i) => ({
    x: 48 + ((i * 53) % 224),
    y: 22 + ((i * 29) % 52),
    phase: i * 1.13,
    big: i % 9 === 0,
  }));
  const raindrops = Array.from({ length: 46 }, (_, i) => ({
    x: 44 + ((i * 41) % 232),
    y: 18 + ((i * 31) % 88),
    speed: 115 + (i % 6) * 20,
    len: 7 + (i % 3) * 2,
  }));
  const snowflakes = Array.from({ length: 40 }, (_, i) => ({
    x: 44 + ((i * 47) % 232),
    y: 18 + ((i * 37) % 88),
    speed: 16 + (i % 5) * 6,
    drift: 0.8 + (i % 4) * 0.4,
    phase: i * 0.9,
  }));
  const clouds = Array.from({ length: 4 }, (_, i) => ({
    x: 50 + i * 64,
    y: 26 + (i % 2) * 16,
    w: 28 + (i % 3) * 10,
    speed: 6 + (i % 3) * 2,
  }));
  const fireworks = Array.from({ length: 18 }, (_, i) => ({
    ox: 76 + (i % 3) * 84,
    oy: 34 + (i % 2) * 18,
    ang: (i / 18) * Math.PI * 2,
    color: ['#00F5D4', '#FF4D94', '#FFD166', '#38BDF8', '#A78BFA'][i % 5],
  }));

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function showToast(msg) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // Auto-Adapting 4-Mode Layout via ResizeObserver (works alongside @container CSS!)
  function updateLayoutMode() {
    if (isTab) {
      document.body.dataset.layout = 'full';
      return;
    }
    const w = shellEl ? shellEl.clientWidth : window.innerWidth;
    const h = shellEl ? shellEl.clientHeight : window.innerHeight;
    let layout = 'compact';
    if (w >= 380 && h <= 360) layout = 'wide';
    else if (h >= 260) layout = 'tall';
    document.body.dataset.layout = layout;
  }
  if (typeof ResizeObserver !== 'undefined' && shellEl) {
    new ResizeObserver(updateLayoutMode).observe(shellEl);
  }
  window.addEventListener('resize', updateLayoutMode);
  updateLayoutMode();

  function renderUI() {
    if (xpFillEl) xpFillEl.style.width = `${Math.round((state.xpProgress || 0) * 100)}%`;
    if (moodChipEl) moodChipEl.textContent = state.focusLeftSec > 0 ? `FOCUS ${state.focusLabel}` : (state.mood || 'idle').toUpperCase();
    if (statsEl) {
      const errBadge = state.errors > 0 ? `!${state.errors}` : '✓0';
      statsEl.textContent = `LV${state.level} · ${state.wpm} WPM · ${errBadge}`;
    }
    if (miniQuoteEl) miniQuoteEl.textContent = state.showQuotes ? (state.quote || '') : '';
    if (quoteEl) quoteEl.textContent = state.showQuotes ? (state.quote ? `"${state.quote}"` : '') : '';
    if (quoteMoodEl) quoteMoodEl.textContent = (state.mood || 'idle').toUpperCase();
    if (rankTitleEl) rankTitleEl.textContent = `Lv.${state.level} ${state.rank}`;
    if (xpMetaEl) xpMetaEl.textContent = `${state.xp} XP · ${state.xpToNext} to next`;
    if (streakLabelEl) streakLabelEl.textContent = `${state.streak || 0}d streak`;
    if (kWpmEl) kWpmEl.textContent = String(state.wpm || 0);
    if (kErrEl) kErrEl.textContent = String(state.errors || 0);
    if (kDirtyEl) kDirtyEl.textContent = String(state.dirty || 0);
    if (kCoffeeEl) kCoffeeEl.textContent = String(state.coffees || 0);
    if (slayStatEl) slayStatEl.textContent = `${state.slayed || 0} fixed · ${state.commits || 0} commits`;
    if (eyeNudgeEl) eyeNudgeEl.classList.toggle('show', Boolean(state.eyeReminder));
    if (goalInputEl && !goalDirty && document.activeElement !== goalInputEl) {
      goalInputEl.value = state.dailyGoal || '';
    }

    if (reposEl) {
      const list = state.repos || [];
      if (repoCountEl) repoCountEl.textContent = `${list.length} repo${list.length === 1 ? '' : 's'}`;
      reposEl.innerHTML = '';
      for (const r of list.slice(0, 6)) {
        const pill = document.createElement('span');
        pill.className = `repo-pill${r.dirty > 0 ? ' dirty' : ''}`;
        pill.textContent = `${r.name}:${r.branch}${r.dirty > 0 ? ` ●${r.dirty}` : ' ✓'}`;
        reposEl.appendChild(pill);
      }
    }

    if (heatmapEl) {
      heatmapEl.innerHTML = '';
      for (const h of state.heatmap || []) {
        const col = document.createElement('div');
        col.className = 'hm-col';
        col.title = `${h.key}: ${h.xp} XP`;
        col.innerHTML = `<div class="hm-cell${h.level > 0 ? ` l${h.level}` : ''}"></div><span>${h.label}</span>`;
        heatmapEl.appendChild(col);
      }
    }

    if (questsEl) {
      const list = state.quests || [];
      if (questCountEl) questCountEl.textContent = `${list.filter((q) => q.done).length}/${list.length}`;
      questsEl.innerHTML = '';
      for (const q of list.slice(0, 4)) {
        const pct = Math.round((q.current / Math.max(1, q.target)) * 100);
        const w = document.createElement('div');
        w.className = `quest${q.done ? ' done' : ''}`;
        w.innerHTML = `<div class="quest-top"><span>${q.done ? '✓ ' : '○ '}${q.label}</span><span>${q.current}/${q.target}</span></div><div class="qbar"><div class="qfill" style="width:${pct}%"></div></div>`;
        questsEl.appendChild(w);
      }
    }

    if (badgesEl) {
      const list = state.achievements || [];
      if (badgeCountEl) badgeCountEl.textContent = `${list.filter((a) => a.unlocked).length}/${list.length}`;
      badgesEl.innerHTML = '';
      for (const a of list) {
        const el = document.createElement('div');
        el.className = `badge-item${a.unlocked ? ' unlocked' : ''}`;
        el.title = a.label;
        el.innerHTML = `<b>${a.icon}</b><span>${a.label.split(' ')[0]}</span>`;
        badgesEl.appendChild(el);
      }
    }

    if (feedEl) {
      feedEl.innerHTML = '';
      for (const item of state.feed || []) {
        const div = document.createElement('div');
        div.className = 'feed-item';
        const ts = document.createElement('span');
        ts.className = 'ts';
        ts.textContent = item.ts;
        const txt = document.createElement('span');
        txt.textContent = item.text;
        div.appendChild(ts);
        div.appendChild(txt);
        feedEl.appendChild(div);
      }
    }

    syncWardrobeUI();
  }

  function syncWardrobeUI() {
    if (!wardrobeModal) return;
    const ch = state.character || DEFAULT_CHAR;
    wardrobeModal.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === ch.preset));
    wardrobeModal.querySelectorAll('[data-hair-style]').forEach((b) => b.classList.toggle('active', b.dataset.hairStyle === ch.hairStyle));
    wardrobeModal.querySelectorAll('[data-hair-color]').forEach((b) => b.classList.toggle('active', b.dataset.hairColor === ch.hairColor));
    wardrobeModal.querySelectorAll('[data-skin]').forEach((b) => b.classList.toggle('active', b.dataset.skin === ch.skinTone));
    wardrobeModal.querySelectorAll('[data-outfit]').forEach((b) => b.classList.toggle('active', b.dataset.outfit === ch.outfit));
    wardrobeModal.querySelectorAll('[data-acc]').forEach((b) => b.classList.toggle('active', b.dataset.acc === ch.accessory));
    wardrobeModal.querySelectorAll('[data-room-theme]').forEach((b) => b.classList.toggle('active', b.dataset.roomTheme === state.roomTheme));
    wardrobeModal.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b.dataset.weather === state.weather));
    if (customFields) customFields.classList.toggle('hidden', ch.preset !== 'custom');
  }

  // ==================== WINDOW WEATHER (decoupled from roomTheme!) ====================
  function drawWindowWeather(p, t, nowMs) {
    const wx = 44, wy = 18, ww = 232, wh = 90;
    const weather = state.weather || 'starry';

    let top = p.skyTop, mid = p.skyMid, bot = p.skyBot;
    if (weather === 'sunny') {
      top = '#2563EB'; mid = '#38BDF8'; bot = '#BAE6FD';
    } else if (weather === 'sunset') {
      top = '#2E1065'; mid = '#BE185D'; bot = '#FB923C';
    } else if (weather === 'snow') {
      top = '#1E293B'; mid = '#475569'; bot = '#94A3B8';
    } else if (weather === 'rain') {
      top = '#0B1120'; mid = '#1E293B'; bot = '#334155';
    }

    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    grad.addColorStop(0, top);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1, bot);
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);

    // Occasional soft lightning flash during rain!
    if (weather === 'rain' && !state.reducedMotion && nowMs >= nextLightningAt) {
      lightningUntil = nowMs + 140;
      nextLightningAt = nowMs + 6500 + Math.random() * 8000;
    }
    if (weather === 'rain' && nowMs < lightningUntil) {
      ctx.fillStyle = 'rgba(224,242,254,0.34)';
      ctx.fillRect(wx, wy, ww, wh);
    }

    // Celestial body
    if (weather === 'starry' || weather === 'rain') {
      const mx = 236, my = 28;
      px(mx, my, 16, 16, '#FFF3B0');
      px(mx + 2, my - 2, 12, 20, '#FFF3B0');
      px(mx + 6, my - 1, 11, 13, top);
    } else if (weather === 'sunny') {
      const sx = 232, sy = 26;
      px(sx - 4, sy - 4, 28, 28, 'rgba(253,224,71,0.22)');
      px(sx, sy, 20, 20, '#FDE047');
      px(sx + 4, sy - 2, 12, 24, '#FDE047');
      px(sx - 2, sy + 4, 24, 12, '#FDE047');
    } else if (weather === 'sunset') {
      // Cyber-sunset striped horizon sun
      const sx = 136, sy = 50;
      for (let row = 0; row < 28; row += 2) {
        if (row > 14 && row % 4 === 0) continue;
        const half = Math.round(Math.sqrt(Math.max(0, 14 * 14 - (row - 14) * (row - 14))));
        px(sx + 14 - half, sy + row, half * 2, 2, row < 14 ? '#FDE047' : '#FB7185');
      }
    }

    // Twinkling stars
    if (weather === 'starry') {
      for (const s of stars) {
        const tw = Math.sin(t * 2.4 + s.phase);
        if (tw > -0.3) {
          px(s.x, s.y, s.big ? 3 : 2, s.big ? 3 : 2, tw > 0.6 ? '#FFFFFF' : '#BAE6FD');
        }
      }
      // Periodic subtle shooting star
      const shootPhase = (t * 0.22) % 1;
      if (shootPhase < 0.12) {
        const sx = 64 + shootPhase * 1200;
        const sy = 24 + shootPhase * 220;
        px(sx, sy, 8, 1, '#E0F2FE');
        px(sx + 6, sy + 1, 5, 1, '#FFFFFF');
      }
    }

    // Drifting clouds (sunny & sunset)
    if (weather === 'sunny' || weather === 'sunset') {
      const col = weather === 'sunny' ? '#FFFFFF' : 'rgba(255,214,224,0.82)';
      const shade = weather === 'sunny' ? '#E0F2FE' : 'rgba(244,114,182,0.5)';
      for (const c of clouds) {
        const cx = wx + ((c.x + t * c.speed) % (ww + 36)) - 36;
        px(cx + 4, c.y - 4, c.w - 8, 6, col);
        px(cx, c.y, c.w, 8, col);
        px(cx, c.y + 6, c.w, 2, shade);
      }
    }

    // Skyline silhouettes (2 parallax depth layers)
    const b1 = [
      [44, 62, 26], [70, 52, 20], [90, 68, 22], [112, 46, 26],
      [138, 60, 22], [160, 50, 28], [188, 66, 24], [212, 54, 26], [238, 62, 38],
    ];
    for (const [bx, by, bw] of b1) {
      px(bx, by, bw, wy + wh - by, p.city1);
      for (let rx = bx + 4; rx < bx + bw - 4; rx += 6) {
        for (let ry = by + 6; ry < wy + wh - 10; ry += 8) {
          if (((rx + ry) * 7) % 11 < 4) px(rx, ry, 2, 3, weather === 'sunny' ? '#E0F2FE' : p.winLit);
        }
      }
    }
    const b2 = [[54, 72, 28], [98, 76, 36], [150, 74, 30], [198, 70, 34], [244, 76, 32]];
    for (const [bx, by, bw] of b2) {
      px(bx, by, bw, wy + wh - by, p.city2);
    }
    // Neon rooftop signs
    px(96, 63, 12, 3, p.neon1);
    px(184, 59, 14, 3, p.neon2);

    // Commit fireworks burst in the sky!
    if (state.mood === 'commit') {
      const f = (t * 1.4) % 1;
      for (const fw of fireworks) {
        px(fw.ox + Math.cos(fw.ang) * f * 24, fw.oy + Math.sin(fw.ang) * f * 18, 2, 2, fw.color);
      }
    }

    // Rain overlay
    if (weather === 'rain') {
      ctx.fillStyle = 'rgba(186,230,253,0.58)';
      for (const d of raindrops) {
        const rx = wx + ((d.x - t * 28) % ww + ww) % ww;
        const ry = wy + ((d.y + t * d.speed) % wh);
        ctx.fillRect(Math.round(rx), Math.round(ry), 1, d.len);
      }
    }
    // Snow overlay + frosted sill
    if (weather === 'snow') {
      for (const s of snowflakes) {
        const sx = wx + ((s.x + Math.sin(t * s.drift + s.phase) * 8) % ww + ww) % ww;
        const sy = wy + ((s.y + t * s.speed) % wh);
        px(sx, sy, 2, 2, '#F8FAFC');
      }
      px(wx, wy + wh - 4, ww, 4, '#E2E8F0');
    }

    // Window mullions + sill
    px(wx + 76, wy, 3, wh, p.frame);
    px(wx + 154, wy, 3, wh, p.frame);
    px(wx, wy + 52, ww, 2, p.frame);
    // Outer frame
    px(wx - 4, wy - 4, ww + 8, 4, p.frame);
    px(wx - 4, wy, 4, wh, p.frame);
    px(wx + ww, wy, 4, wh, p.frame);
    px(wx - 8, wy + wh, ww + 16, 6, p.sill);

    // Subtle hanging fairy lights across window top
    px(wx, wy + 4, ww, 1, 'rgba(255,255,255,0.2)');
    for (let lx = wx + 12; lx < wx + ww - 8; lx += 22) {
      const sag = Math.round(Math.sin((lx / ww) * Math.PI) * 5);
      const glow = Math.sin(t * 2.2 + lx) > 0 ? p.lamp : p.neon2;
      px(lx, wy + 4 + sag, 3, 3, glow);
    }
  }

  // ==================== ROOM PROPS ====================
  function drawRoom(p) {
    // Left, right, top, bottom wall panels
    px(0, 0, 44, H, p.wall);
    px(276, 0, 44, H, p.wall);
    px(0, 0, W, 18, p.wall);
    px(0, 114, W, 86, p.wallDark);

    // Subtle left bookshelf
    px(6, 36, 32, 4, p.shelf);
    px(8, 22, 5, 14, '#FF5E7E');
    px(14, 24, 5, 12, '#38BDF8');
    px(20, 20, 6, 16, '#FFD166');
    px(27, 25, 5, 11, '#A78BFA');
    // Pixel duck / trophy on lower shelf
    px(6, 66, 32, 4, p.shelf);
    px(14, 56, 10, 8, '#FFD166');
    px(22, 58, 4, 3, '#F97316');

    // Right wall corkboard + dynamic sticky notes (dirty Git files!)
    px(282, 26, 32, 42, '#5C3D2E');
    px(284, 28, 28, 38, '#9C6B4E');
    const noteCount = Math.min(6, Math.max(state.dailyGoal ? 1 : 0, state.dirty || 0));
    const noteColors = ['#00F5D4', '#FDE68A', '#FCA5A5', '#93C5FD', '#C4B5FD', '#86EFAC'];
    for (let i = 0; i < noteCount; i++) {
      const nx = 287 + (i % 2) * 12;
      const ny = 31 + Math.floor(i / 2) * 11;
      px(nx, ny, 9, 9, noteColors[i % noteColors.length]);
    }

    // Small pixel wall clock above right desk
    px(288, 76, 18, 18, p.frame);
    px(290, 78, 14, 14, '#E2E8F0');
    const ang = ((state.minute || 0) / 60) * Math.PI * 2 - Math.PI / 2;
    px(296, 84, 2, 2, '#0F172A');
    px(296 + Math.cos(ang) * 4, 84 + Math.sin(ang) * 4, 2, 2, '#EF4444');
  }

  function drawDeskAndProps(p, t) {
    // Desk body & top
    px(24, 134, 272, 10, p.deskTop);
    px(30, 144, 260, 56, p.desk);
    // Subtle desk drawer trim
    px(42, 154, 70, 32, p.wallDark);
    px(208, 154, 70, 32, p.wallDark);
    px(74, 166, 6, 3, p.sill);
    px(240, 166, 6, 3, p.sill);

    // Desk plant (left)
    px(38, 118, 16, 16, '#C2410C');
    px(40, 120, 12, 4, '#EA580C');
    px(36, 108, 20, 10, '#22C55E');
    px(40, 102, 12, 8, '#4ADE80');

    // Tall PC tower + LED status bars
    px(64, 92, 24, 42, p.monFrame);
    px(68, 96, 16, 34, '#0B1220');
    for (let i = 0; i < 6; i++) {
      const lit = Math.sin(t * 4 + i * 0.9) > -0.2;
      px(72, 100 + i * 5, 8, 2, state.mood === 'fire' ? '#FF5E7E' : lit ? p.monGlow : p.monAlt);
    }

    // Dual-look main monitor (left-center)
    px(96, 86, 56, 38, p.monFrame);
    px(100, 90, 48, 30, p.monBg);
    px(118, 124, 12, 10, p.monFrame);
    px(110, 130, 28, 4, p.monFrame);
    // Scrolling code lines inside monitor
    const codeColor = state.mood === 'errors' || state.mood === 'fire' ? p.monWarn : p.monGlow;
    for (let r = 0; r < 5; r++) {
      const len = 10 + ((r * 13 + Math.floor(t * (state.wpm > 20 ? 3 : 0.6))) % 30);
      px(104, 94 + r * 5, len, 2, r === 1 ? p.monAlt : codeColor);
    }
    // Mechanical keyboard with glowing keys
    px(118, 129, 44, 5, '#1E293B');
    for (let k = 0; k < 10; k++) {
      px(120 + k * 4, 130, 3, 2, k % 3 === 0 ? p.monGlow : k % 3 === 1 ? p.monAlt : p.neon1);
    }

    // Interactive Coffee Mug (sip lifts it up to mouth!)
    const sipAge = (performance.now() - sipStart) / 1000;
    const isSipping = sipAge >= 0 && sipAge < 1.2;
    if (!isSipping) {
      px(208, 120, 14, 14, '#F8FAFC');
      px(222, 123, 4, 7, '#CBD5E1');
      px(210, 122, 10, 3, '#78350F');
      // Rising steam
      for (let i = 0; i < 2; i++) {
        const sy = 116 - ((t * 14 + i * 7) % 14);
        px(212 + i * 4 + Math.sin(t * 4 + i) * 2, sy, 2, 3, 'rgba(226,232,240,0.65)');
      }
    }

    // Mochi the sleeping/purring pixel cat!
    const petAge = (performance.now() - catPetStart) / 1000;
    const petBounce = petAge >= 0 && petAge < 1.1 ? Math.round(Math.sin(petAge * 10) * 2) : 0;
    const cy = 120 - petBounce;
    px(236, cy, 28, 14, p.cat);
    px(244, cy + 2, 8, 8, p.catPatch);
    px(236, cy - 5, 5, 5, p.cat);
    px(245, cy - 5, 5, 5, p.cat);
    px(239, cy + 4, 2, 2, '#0F172A');
    px(245, cy + 4, 2, 2, '#0F172A');
    // Wagging tail
    px(264, cy + 4 + Math.round(Math.sin(t * 3) * 2), 8, 3, p.catPatch);
    if (petAge >= 0 && petAge < 1.2) {
      px(246, cy - 12, 4, 4, '#FF4D94');
      px(244, cy - 10, 8, 2, '#FF4D94');
    }

    // Interactive Desk Lamp + Warm Light Cone
    px(264, 126, 20, 8, p.sill);
    px(272, 92, 4, 34, p.frame);
    px(258, 82, 24, 12, state.lampOn ? p.lamp : '#475569');
    if (state.lampOn) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 215, 102, 0.14)';
      ctx.beginPath();
      ctx.moveTo(258, 94);
      ctx.lineTo(282, 94);
      ctx.lineTo(304, 136);
      ctx.lineTo(228, 136);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Cozy dim ambient overlay when lamp is toggled off
      ctx.fillStyle = 'rgba(5, 8, 20, 0.28)';
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle room lighting tint (from roomTheme — never alters character palette!)
    ctx.fillStyle = p.ambientTint;
    ctx.fillRect(0, 0, W, H);
  }

  // ==================== LAYERED PAPER-DOLL CHARACTER COMPOSITOR ====================
  // Order: Back Cape -> Body/Head Base -> Dynamic Eyes/Lenses -> Outfit/Suit -> Hair/Mask/Cowl -> Accessory -> Hands/Mug
  function drawCharacter(t, nowMs) {
    const ch = state.character || DEFAULT_CHAR;
    const isSpider = ch.outfit === 'spider';
    const isSuper = ch.outfit === 'super';
    const isBat = ch.outfit === 'bat';

    const typing = state.wpm > 12 && !state.reducedMotion;
    const highFiveAge = (nowMs - highFiveStart) / 1000;
    const sipAge = (nowMs - sipStart) / 1000;
    const isSipping = sipAge >= 0 && sipAge < 1.2;
    const bob = typing ? Math.round(Math.sin(t * 14) * 1.5) : Math.round(Math.sin(t * 2.2) * 1);

    const cx = 158;
    const cy = 70 + bob;

    // Periodic natural blink
    if (!state.reducedMotion && nowMs >= nextBlinkAt) {
      blinkUntil = nowMs + 160;
      nextBlinkAt = nowMs + 3400 + Math.random() * 3200;
    }
    const isBlinking = nowMs < blinkUntil || state.mood === 'sleepy';

    // Smooth pupil interpolation (mouse when hovering, otherwise active editor cursor)
    gazeCurr.x += (gazeTarget.x - gazeCurr.x) * Math.min(1, lastDt * 12);
    gazeCurr.y += (gazeTarget.y - gazeCurr.y) * Math.min(1, lastDt * 12);
    const gx = Math.round(Math.max(-2, Math.min(2, gazeCurr.x * 2)));
    const gy = Math.round(Math.max(-1, Math.min(1, gazeCurr.y * 1.4)));

    // --- 1. Back Cape Layer ---
    if (isSuper) {
      const sway = Math.round(Math.sin(t * 3.2) * 2);
      px(cx - 4 + sway, cy + 32, 40, 32, '#DC2626');
      px(cx - 2 + sway, cy + 34, 36, 28, '#B91C1C');
    } else if (isBat) {
      const sway = Math.round(Math.sin(t * 2.4) * 2);
      px(cx - 6 + sway, cy + 30, 44, 34, '#0F172A');
      px(cx - 8 + sway, cy + 44, 48, 20, '#111827');
    }

    // --- 2. Chair Back ---
    px(cx - 4, cy + 24, 40, 38, '#1E293B');
    px(cx, cy + 28, 32, 30, '#334155');

    // --- 3. Head & Neck Base (independent skinTone) ---
    px(cx + 12, cy + 26, 8, 8, ch.skinTone);
    px(cx + 4, cy + 4, 24, 24, isSpider ? '#DC2626' : ch.skinTone);
    // Ear hints (hidden under cowl/mask)
    if (!isSpider && !isBat) {
      px(cx + 2, cy + 14, 2, 6, ch.skinTone);
      px(cx + 28, cy + 14, 2, 6, ch.skinTone);
    }

    // --- 4. Outfit / Suit Layer ---
    if (isSpider) {
      px(cx + 2, cy + 32, 28, 30, '#2563EB'); // blue sides
      px(cx + 6, cy + 32, 20, 30, '#DC2626'); // red torso
      // Web lines
      px(cx + 6, cy + 40, 20, 1, '#991B1B');
      px(cx + 6, cy + 48, 20, 1, '#991B1B');
      px(cx + 16, cy + 32, 1, 24, '#991B1B');
      // Tiny chest spider emblem
      px(cx + 14, cy + 40, 4, 5, '#0F172A');
      px(cx + 12, cy + 39, 2, 2, '#0F172A');
      px(cx + 18, cy + 39, 2, 2, '#0F172A');
    } else if (isSuper) {
      px(cx + 2, cy + 32, 28, 30, '#2563EB');
      // Gold belt
      px(cx + 2, cy + 56, 28, 4, '#FACC15');
      // 'S' Diamond Shield Emblem
      px(cx + 10, cy + 36, 12, 10, '#FACC15');
      px(cx + 12, cy + 38, 8, 6, '#DC2626');
      px(cx + 14, cy + 39, 4, 2, '#FACC15');
      px(cx + 14, cy + 42, 4, 1, '#FACC15');
    } else if (isBat) {
      px(cx + 2, cy + 32, 28, 30, '#334155');
      px(cx + 4, cy + 34, 24, 20, '#1E293B');
      // Yellow utility belt
      px(cx + 2, cy + 54, 28, 5, '#FACC15');
      px(cx + 12, cy + 54, 8, 5, '#EAB308');
      // Bat oval emblem
      px(cx + 10, cy + 38, 12, 6, '#FACC15');
      px(cx + 12, cy + 40, 8, 2, '#0F172A');
      px(cx + 15, cy + 39, 2, 4, '#0F172A');
    } else if (ch.outfit === 'sweater') {
      px(cx + 2, cy + 32, 28, 30, '#0D9488');
      px(cx + 2, cy + 44, 28, 4, '#99F6E4');
    } else if (ch.outfit === 'jacket') {
      px(cx + 2, cy + 32, 28, 30, '#1E293B');
      px(cx + 12, cy + 32, 8, 30, '#F8FAFC');
      px(cx + 10, cy + 32, 2, 30, '#F43F5E');
      px(cx + 20, cy + 32, 2, 30, '#F43F5E');
    } else if (ch.outfit === 'suit') {
      px(cx + 2, cy + 32, 28, 30, '#0F172A');
      px(cx + 12, cy + 32, 8, 18, '#F8FAFC');
      px(cx + 15, cy + 34, 2, 16, '#DC2626');
    } else {
      // Classic cozy dev hoodie
      px(cx + 2, cy + 32, 28, 30, '#4F46E5');
      px(cx + 8, cy + 32, 16, 4, '#3730A3');
      px(cx + 13, cy + 36, 2, 10, '#E0E7FF');
      px(cx + 17, cy + 36, 2, 10, '#E0E7FF');
    }

    // --- 5. Hair / Mask / Cowl Layer ---
    if (isSpider) {
      // Red mask webbing lines
      px(cx + 4, cy + 10, 24, 1, '#991B1B');
      px(cx + 4, cy + 22, 24, 1, '#991B1B');
      px(cx + 16, cy + 4, 1, 24, '#991B1B');
    } else if (isBat) {
      // Batman cowl + pointed ears + exposed jawline
      px(cx + 4, cy - 6, 5, 12, '#0F172A');
      px(cx + 23, cy - 6, 5, 12, '#0F172A');
      px(cx + 4, cy + 2, 24, 18, '#0F172A');
      px(cx + 6, cy + 20, 20, 8, ch.skinTone);
    } else {
      const hc = ch.hairColor || '#38BDF8';
      if (ch.hairStyle === 'spiky') {
        px(cx + 2, cy - 2, 28, 10, hc);
        px(cx + 4, cy - 6, 6, 6, hc);
        px(cx + 14, cy - 7, 6, 7, hc);
        px(cx + 23, cy - 5, 5, 5, hc);
        px(cx + 2, cy + 6, 4, 10, hc);
        px(cx + 26, cy + 6, 4, 10, hc);
      } else if (ch.hairStyle === 'bob') {
        px(cx + 1, cy, 30, 10, hc);
        px(cx + 1, cy + 8, 5, 20, hc);
        px(cx + 26, cy + 8, 5, 20, hc);
      } else if (ch.hairStyle === 'hood') {
        px(cx, cy - 2, 32, 30, '#3730A3');
        px(cx + 4, cy + 4, 24, 24, ch.skinTone);
      } else if (ch.hairStyle === 'curl') {
        // Classic Superman hair + iconic forehead curl!
        px(cx + 2, cy, 28, 8, hc);
        px(cx + 2, cy + 6, 4, 8, hc);
        px(cx + 26, cy + 6, 4, 8, hc);
        px(cx + 14, cy + 8, 4, 4, hc);
        px(cx + 12, cy + 10, 3, 2, hc);
      } else {
        // Buzz cut
        px(cx + 4, cy + 2, 24, 6, hc);
      }
    }

    // --- 6. Dynamic Eyes / Spider-Man Lenses Layer ---
    const eyeY = cy + 14;
    if (isSpider) {
      // Expressive Spider-Man mask lenses (narrow slightly in focus/errors!)
      const squint = state.mood === 'focus' || state.mood === 'errors' || state.mood === 'fire' ? 1 : 0;
      px(cx + 6, eyeY - 1 + squint, 8, 7 - squint, '#0F172A');
      px(cx + 18, eyeY - 1 + squint, 8, 7 - squint, '#0F172A');
      px(cx + 7 + (gx > 0 ? 1 : 0), eyeY + squint, 6, 5 - squint, '#FFFFFF');
      px(cx + 19 + (gx < 0 ? 0 : 1), eyeY + squint, 6, 5 - squint, '#FFFFFF');
    } else if (isBat) {
      // Crisp glowing white cowl slits
      px(cx + 8, eyeY + 1, 5, 3, isBlinking ? '#0F172A' : '#F8FAFC');
      px(cx + 19, eyeY + 1, 5, 3, isBlinking ? '#0F172A' : '#F8FAFC');
    } else if (isBlinking) {
      px(cx + 8, eyeY + 2, 5, 2, '#0F172A');
      px(cx + 19, eyeY + 2, 5, 2, '#0F172A');
    } else if (state.mood === 'bugSlayed' || state.mood === 'commit') {
      // Happy celebration arcs
      px(cx + 8, eyeY + 1, 5, 2, '#0F172A');
      px(cx + 7, eyeY + 3, 2, 2, '#0F172A');
      px(cx + 19, eyeY + 1, 5, 2, '#0F172A');
      px(cx + 23, eyeY + 3, 2, 2, '#0F172A');
    } else {
      // White sclera + smoothly tracking pupils!
      px(cx + 7, eyeY, 6, 6, '#FFFFFF');
      px(cx + 19, eyeY, 6, 6, '#FFFFFF');
      px(cx + 9 + gx, eyeY + 2 + gy, 3, 3, '#0F172A');
      px(cx + 21 + gx, eyeY + 2 + gy, 3, 3, '#0F172A');
      px(cx + 9 + gx, eyeY + 2 + gy, 1, 1, '#FFFFFF');
      px(cx + 21 + gx, eyeY + 2 + gy, 1, 1, '#FFFFFF');
    }

    // Subtle smile (when not masked)
    if (!isSpider) {
      px(cx + 13, cy + 23, 6, 2, state.mood === 'errors' || state.mood === 'fire' ? '#7F1D1D' : '#B45309');
    }

    // --- 7. Accessories Layer ---
    if (!isSpider && !isBat) {
      if (ch.accessory === 'glasses') {
        px(cx + 6, eyeY - 1, 8, 8, 'rgba(15,23,42,0.2)');
        px(cx + 18, eyeY - 1, 8, 8, 'rgba(15,23,42,0.2)');
        px(cx + 6, eyeY - 1, 8, 1, '#0F172A');
        px(cx + 18, eyeY - 1, 8, 1, '#0F172A');
        px(cx + 14, eyeY + 2, 4, 1, '#0F172A');
      } else if (ch.accessory === 'headphones') {
        px(cx + 2, cy + 2, 28, 3, '#00F5D4');
        px(cx - 1, cy + 10, 5, 10, '#00F5D4');
        px(cx + 28, cy + 10, 5, 10, '#00F5D4');
      } else if (ch.accessory === 'mask') {
        px(cx + 5, cy + 19, 22, 9, '#1E293B');
        px(cx + 9, cy + 22, 14, 2, '#00F5D4');
      } else if (ch.accessory === 'visor') {
        px(cx + 5, eyeY, 22, 5, 'rgba(0,245,212,0.55)');
        px(cx + 5, eyeY, 22, 1, '#00F5D4');
      }
    }

    // --- 8. Typing Hands / High-Five / Coffee Sip Animation ---
    const handColor = isSpider ? '#DC2626' : isBat ? '#1E293B' : ch.skinTone;
    if (isSipping) {
      px(cx + 10, cy + 20, 12, 12, '#F8FAFC');
      px(cx + 22, cy + 22, 6, 8, handColor);
      for (let i = 0; i < 2; i++) {
        px(cx + 12 + i * 4, cy + 14 - ((t * 14 + i * 6) % 10), 2, 3, 'rgba(226,232,240,0.75)');
      }
    } else if (highFiveAge >= 0 && highFiveAge < 0.7) {
      px(cx + 30, cy + 10 - Math.round(Math.sin(highFiveAge * Math.PI) * 10), 10, 10, handColor);
    } else {
      const ly = typing ? Math.round(Math.sin(t * 20) * 2) : 0;
      const ry = typing ? Math.round(Math.sin(t * 20 + Math.PI) * 2) : 0;
      px(cx - 10, cy + 52 + ly, 10, 6, handColor);
      px(cx + 6, cy + 54 + ry, 10, 6, handColor);
    }
  }

  function drawMiniGame(nowMs, dt) {
    if (!game.active) return;
    if (gameScoreEl) gameScoreEl.textContent = `BUGS ${game.score}`;
    if (gameTimeEl) gameTimeEl.textContent = `${Math.max(0, Math.ceil((game.endAt - nowMs) / 1000))}s`;
    if (nowMs >= game.endAt) {
      game.active = false;
      game.bugs = [];
      if (gameBadgeEl) gameBadgeEl.classList.remove('show');
      vscode.postMessage({ type: 'gameDone', score: game.score });
      return;
    }
    if (nowMs >= game.nextSpawn) {
      game.bugs.push({ x: 50 + Math.random() * 220, y: 22, vy: 28 + Math.random() * 20 });
      game.nextSpawn = nowMs + 850;
    }
    for (let i = game.bugs.length - 1; i >= 0; i--) {
      const b = game.bugs[i];
      b.y += b.vy * dt;
      px(b.x - 6, b.y - 4, 12, 8, '#FF4D6D');
      px(b.x - 8, b.y - 1, 16, 2, '#FFE066');
      px(b.x - 3, b.y - 6, 6, 2, '#0F172A');
      if (b.y > 148) game.bugs.splice(i, 1);
    }
  }

  function render(nowMs) {
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastTs) / 1000));
    lastTs = nowMs;
    lastDt = dt;
    if (!state.reducedMotion) animTime += dt;
    const p = ROOM_PALETTES[state.roomTheme] || ROOM_PALETTES['tokyo-midnight'];
    ctx.clearRect(0, 0, W, H);
    drawWindowWeather(p, animTime, nowMs);
    drawRoom(p);
    drawDeskAndProps(p, animTime);
    drawCharacter(animTime, nowMs);
    drawMiniGame(nowMs, dt);
    requestAnimationFrame(render);
  }

  // ==================== INTERACTIVE HITBOXES & EYE TRACKING ====================
  function canvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * H,
    };
  }

  function hitTest(x, y) {
    for (const h of HITBOXES) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const { x, y } = canvasCoords(ev);
    const hit = hitTest(x, y);
    canvas.style.cursor = game.active || hit ? 'pointer' : 'default';
    canvas.title = game.active ? 'Click bugs to zap!' : (hit ? hit.tip : '');
    // Update mouse eye gaze (relative to character head center around 174, 86)
    gazeTarget = {
      x: Math.max(-1, Math.min(1, (x - 174) / 90)),
      y: Math.max(-1, Math.min(1, (y - 86) / 60)),
    };
    lastPointerMs = Date.now();
  });

  canvas.addEventListener('click', (ev) => {
    const { x, y } = canvasCoords(ev);
    if (game.active) {
      for (let i = game.bugs.length - 1; i >= 0; i--) {
        if (Math.hypot(x - game.bugs[i].x, y - game.bugs[i].y) <= 18) {
          game.bugs.splice(i, 1);
          game.score++;
          vscode.postMessage({ type: 'bugHit' });
          return;
        }
      }
      return;
    }
    const hit = hitTest(x, y);
    if (!hit) return;
    if (hit.id === 'window') vscode.postMessage({ type: 'cycleWeather' });
    else if (hit.id === 'lamp') vscode.postMessage({ type: 'toggleLamp' });
    else if (hit.id === 'mug') { sipStart = performance.now(); vscode.postMessage({ type: 'sipCoffee' }); }
    else if (hit.id === 'cat') { catPetStart = performance.now(); vscode.postMessage({ type: 'petCat' }); }
    else if (hit.id === 'character') openWardrobe();
  });

  // ==================== WARDROBE MODAL ====================
  function openWardrobe() {
    if (!wardrobeModal) return;
    syncWardrobeUI();
    wardrobeModal.classList.add('open');
  }
  function closeWardrobe() {
    if (wardrobeModal) wardrobeModal.classList.remove('open');
  }
  function updateCharacter(patch) {
    const curr = state.character || DEFAULT_CHAR;
    const next = { ...curr, ...patch };
    vscode.postMessage({ type: 'setCharacter', character: next });
  }

  if (btnCloseWardrobe) btnCloseWardrobe.addEventListener('click', closeWardrobe);
  if (wardrobeModal) {
    wardrobeModal.addEventListener('click', (ev) => {
      if (ev.target === wardrobeModal) closeWardrobe();
    });
    wardrobeModal.querySelectorAll('[data-preset]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: b.dataset.preset })),
    );
    wardrobeModal.querySelectorAll('[data-hair-style]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', hairStyle: b.dataset.hairStyle })),
    );
    wardrobeModal.querySelectorAll('[data-hair-color]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', hairColor: b.dataset.hairColor })),
    );
    wardrobeModal.querySelectorAll('[data-skin]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', skinTone: b.dataset.skin })),
    );
    wardrobeModal.querySelectorAll('[data-outfit]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', outfit: b.dataset.outfit })),
    );
    wardrobeModal.querySelectorAll('[data-acc]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', accessory: b.dataset.acc })),
    );
    wardrobeModal.querySelectorAll('[data-room-theme]').forEach((b) =>
      b.addEventListener('click', () => vscode.postMessage({ type: 'setRoomTheme', theme: b.dataset.roomTheme })),
    );
    wardrobeModal.querySelectorAll('[data-weather]').forEach((b) =>
      b.addEventListener('click', () => vscode.postMessage({ type: 'setWeather', weather: b.dataset.weather })),
    );
  }

  // ==================== COMMANDS & MESSAGES ====================
  function startMiniGame() {
    const now = performance.now();
    game = { active: true, endAt: now + 20000, score: 0, bugs: [], nextSpawn: now + 150 };
    if (gameBadgeEl) gameBadgeEl.classList.add('show');
    showToast('Tap the bugs!');
  }

  function cycleStudioAudio() {
    if (!window.StudioAudio) return;
    const m = window.StudioAudio.cycle();
    showToast(m === 'off' ? 'Sound off' : m === 'rain' ? 'Rain ambience' : 'Lo-Fi synth');
  }

  if (quoteEl) quoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (miniQuoteEl) miniQuoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (btnEyeDone) btnEyeDone.addEventListener('click', () => vscode.postMessage({ type: 'eyeDone' }));
  if (goalInputEl) {
    goalInputEl.addEventListener('input', () => { goalDirty = true; });
    const commitGoal = () => {
      goalDirty = false;
      vscode.postMessage({ type: 'setGoal', value: goalInputEl.value });
    };
    goalInputEl.addEventListener('change', commitGoal);
    goalInputEl.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { commitGoal(); goalInputEl.blur(); } });
  }

  window.addEventListener('message', (ev) => {
    if (!ev.data) return;
    if (ev.data.type === 'state') {
      state = ev.data.payload;
      renderUI();
      if (state.toast) showToast(state.toast);
    } else if (ev.data.type === 'cursorMove') {
      // Editor cursor drives eyes whenever mouse isn't actively hovering inside the webview!
      if (Date.now() - lastPointerMs > 1200) {
        const nx = Number(ev.data.nx);
        const ny = Number(ev.data.ny);
        if (Number.isFinite(nx) && Number.isFinite(ny)) {
          gazeTarget = { x: (nx - 0.5) * 2, y: (ny - 0.5) * 2 };
        }
      }
    } else if (ev.data.type === 'openWardrobe') {
      openWardrobe();
    } else if (ev.data.type === 'sipCoffee') {
      sipStart = performance.now();
    } else if (ev.data.type === 'startGame') {
      startMiniGame();
    } else if (ev.data.type === 'cycleAudio') {
      cycleStudioAudio();
    }
  });

  vscode.postMessage({ type: 'ready' });
  renderUI();
  requestAnimationFrame(render);
})();
