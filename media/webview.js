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
  const btnSponsor = $('btnSponsor');
  const reposEl = $('repos');
  const repoCountEl = $('repoCount');
  const heatmapEl = $('heatmap');
  const questsEl = $('quests');
  const questCountEl = $('questCount');
  const badgesEl = $('badges');
  const badgeCountEl = $('badgeCount');
  const feedEl = $('feed');
  const slayStatEl = $('slayStat');
  const minThemeHintEl = $('minThemeHint');
  const wardrobeDrawer = $('wardrobeDrawer');
  const customFields = $('customFields');
  const btnCloseWardrobe = $('btnCloseWardrobe');
  const charSearch = $('charSearch');
  const charCats = $('charCats');
  const charResultCount = $('charResultCount');
  const charGrid = $('charGrid');
  const audioModesEl = $('audioModes');
  const audioVolEl = $('audioVol');
  const audioVolPctEl = $('audioVolPct');
  const deskTextInput = $('deskTextInput');
  const deskColorPicker = $('deskColorPicker');
  const btnClearDesk = $('btnClearDesk');

  let sprites = [];
  let categories = ['all', 'heroes', 'anime', 'desi', 'movies', 'memes', 'custom'];
  let activeCharCat = 'all';
  let charQuery = '';
  let deskDirty = false;
  let lastGlobalMs = 0;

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
    { id: 'lamp', x: 262, y: 74, w: 30, h: 64, tip: 'Click to toggle room lamp' },
    { id: 'mug', x: 208, y: 112, w: 22, h: 24, tip: 'Click for a coffee sip (+2 XP)' },
    { id: 'cat', x: 232, y: 112, w: 30, h: 26, tip: 'Click to pet Mochi (+1 XP)' },
    { id: 'character', x: 146, y: 74, w: 64, h: 62, tip: 'Click to toggle Wardrobe & Desk Plaque' },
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
    quoteIndex: 1,
    quoteTotal: 1,
    deskText: '',
    deskTextColor: '#00F5D4',
    deskTextFont: 'pixel',
    deskTextStyle: 'clean',
    deskTextSize: 'wide',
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
  let lastLookMs = 0;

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
    if (minThemeHintEl) minThemeHintEl.textContent = '';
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
    if (deskTextInput && !deskDirty && document.activeElement !== deskTextInput) {
      deskTextInput.value = state.deskText || '';
    }
    if (deskColorPicker && /^#[0-9A-Fa-f]{6}$/.test(state.deskTextColor || '')) {
      deskColorPicker.value = state.deskTextColor;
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

  function getActiveRecipe() {
    const ch = state.character || DEFAULT_CHAR;
    if (ch.preset === 'custom') {
      return {
        id: 'custom',
        name: 'Custom',
        skin: ch.skinTone || '#FFD7BA',
        hair: ch.hairStyle || 'spiky',
        hairCol: ch.hairColor || '#38BDF8',
        top: ch.outfit === 'sweater' ? '#0D9488' : ch.outfit === 'jacket' ? '#1E293B' : ch.outfit === 'suit' ? '#0F172A' : ch.outfit === 'spider' ? '#DC2626' : ch.outfit === 'super' ? '#2563EB' : ch.outfit === 'bat' ? '#334155' : '#4F46E5',
        side: ch.outfit === 'spider' ? '#2563EB' : undefined,
        extra: ch.outfit === 'spider' ? 'web' : ch.outfit === 'super' ? 'super' : ch.outfit === 'bat' ? 'bat' : undefined,
        cape: ch.outfit === 'super' ? '#DC2626' : ch.outfit === 'bat' ? '#0F172A' : undefined,
        eyes: ch.outfit === 'spider' ? 'spidey' : ch.outfit === 'bat' ? 'bat' : undefined,
        acc: ch.accessory || 'none',
        accent: '#FACC15',
      };
    }
    return sprites.find((c) => c.id === ch.preset) || sprites[0] || {
      id: 'default', name: 'Default Dev', w: 28, h: 28, palette: {}, rows: [],
    };
  }

  function renderCharCatalogUI() {
    if (!charCats || !charGrid) return;
    const activeId = (state.character && state.character.preset) || 'default';
    if (charCats.children.length === 0) {
      for (const cat of categories) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'w-tab';
        b.setAttribute('role', 'tab');
        b.dataset.charCat = cat;
        b.textContent = cat === 'desi' ? 'Desi' : cat;
        b.addEventListener('click', () => {
          activeCharCat = cat;
          if (cat === 'custom') updateCharacter({ preset: 'custom' });
          renderCharCatalogUI();
        });
        charCats.appendChild(b);
      }
    }
    charCats.querySelectorAll('[data-char-cat]').forEach((b) => {
      const on = b.dataset.charCat === activeCharCat;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const q = charQuery.trim().toLowerCase();
    charGrid.innerHTML = '';
    const filtered = sprites.filter((c) => {
      if (activeCharCat !== 'all' && activeCharCat !== 'custom' && c.cat !== activeCharCat) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.id.includes(q) && !c.cat.includes(q)) return false;
      return true;
    });
    if (charResultCount) {
      const catLabel = activeCharCat === 'desi' ? 'Desi' : activeCharCat;
      charResultCount.textContent = activeCharCat === 'custom' ? 'Custom builder active' : `${filtered.length} in ${catLabel}`;
    }
    for (const c of filtered) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `w-pill${activeId === c.id ? ' active' : ''}`;
      b.textContent = c.name;
      b.addEventListener('click', () => updateCharacter({ preset: c.id }));
      charGrid.appendChild(b);
    }
    if (activeCharCat === 'all' || activeCharCat === 'custom') {
      const customBtn = document.createElement('button');
      customBtn.type = 'button';
      customBtn.className = `w-pill${activeId === 'custom' ? ' active' : ''}`;
      customBtn.textContent = 'Custom Mix';
      customBtn.addEventListener('click', () => { activeCharCat = 'custom'; updateCharacter({ preset: 'custom' }); });
      charGrid.appendChild(customBtn);
    }
  }

  function renderAudioUI() {
    if (!audioModesEl || !window.StudioAudio) return;
    const modes = window.StudioAudio.MODES || [];
    const curr = window.StudioAudio.mode();
    if (audioModesEl.children.length === 0) {
      for (const m of modes) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'w-pill';
        b.dataset.audioMode = m.id;
        b.textContent = m.label;
        b.addEventListener('click', () => {
          const next = window.StudioAudio.setMode(m.id);
          renderAudioUI();
          showToast(AUDIO_LABELS[next] || next);
        });
        audioModesEl.appendChild(b);
      }
    }
    audioModesEl.querySelectorAll('[data-audio-mode]').forEach((b) => b.classList.toggle('active', b.dataset.audioMode === curr));
  }

  function syncWardrobeUI() {
    if (!wardrobeDrawer) return;
    const ch = state.character || DEFAULT_CHAR;
    renderCharCatalogUI();
    wardrobeDrawer.querySelectorAll('[data-hair-style]').forEach((b) => b.classList.toggle('active', b.dataset.hairStyle === ch.hairStyle));
    wardrobeDrawer.querySelectorAll('[data-hair-color]').forEach((b) => b.classList.toggle('active', b.dataset.hairColor === ch.hairColor));
    wardrobeDrawer.querySelectorAll('[data-skin]').forEach((b) => b.classList.toggle('active', b.dataset.skin === ch.skinTone));
    wardrobeDrawer.querySelectorAll('[data-outfit]').forEach((b) => b.classList.toggle('active', b.dataset.outfit === ch.outfit));
    wardrobeDrawer.querySelectorAll('[data-acc]').forEach((b) => b.classList.toggle('active', b.dataset.acc === ch.accessory));
    wardrobeDrawer.querySelectorAll('[data-desk-color]').forEach((b) => b.classList.toggle('active', b.dataset.deskColor.toLowerCase() === (state.deskTextColor || '#00F5D4').toLowerCase()));
    wardrobeDrawer.querySelectorAll('[data-desk-font]').forEach((b) => b.classList.toggle('active', b.dataset.deskFont === (state.deskTextFont || 'pixel')));
    wardrobeDrawer.querySelectorAll('[data-desk-style]').forEach((b) => b.classList.toggle('active', b.dataset.deskStyle === (state.deskTextStyle || 'clean')));
    wardrobeDrawer.querySelectorAll('[data-desk-size]').forEach((b) => b.classList.toggle('active', b.dataset.deskSize === (state.deskTextSize || 'wide')));
    wardrobeDrawer.querySelectorAll('[data-room-theme]').forEach((b) => b.classList.toggle('active', b.dataset.roomTheme === state.roomTheme));
    wardrobeDrawer.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b.dataset.weather === state.weather));
    renderAudioUI();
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
    const deskText = String(state.deskText || '').trim();
    const deskSize = state.deskTextSize || 'wide';
    const deskStyle = state.deskTextStyle || 'clean';
    const wideFascia = Boolean(deskText) && (deskSize === 'wide' || deskSize === 'full');

    // Desk body & top
    px(24, 134, 272, 10, p.deskTop);
    px(30, 144, 260, 56, p.desk);
    // Hide dark drawer boxes behind wide/full signage so text looks native on a real desk!
    if (wideFascia) {
      px(30, 146, 260, 1, 'rgba(255,255,255,0.06)');
      px(30, 195, 260, 5, 'rgba(0,0,0,0.22)');
      px(36, 150, 1, 44, 'rgba(0,0,0,0.16)');
      px(283, 150, 1, 44, 'rgba(0,0,0,0.16)');
    } else {
      px(42, 154, 70, 32, p.wallDark);
      px(208, 154, 70, 32, p.wallDark);
      px(74, 166, 6, 3, p.sill);
      px(240, 166, 6, 3, p.sill);
    }

    // Custom Desk Front Nameplate / Signage (5 real-world styles × 4 coverage sizes)
    if (deskText) {
      const color = /^#[0-9A-Fa-f]{6}$/.test(state.deskTextColor || '') ? state.deskTextColor : '#00F5D4';
      const fontKey = state.deskTextFont || 'pixel';
      const sizeMap = {
        sm: { x: 122, y: 156, w: 76, h: 28, maxSz: 12 },
        md: { x: 96, y: 152, w: 128, h: 36, maxSz: 16 },
        wide: { x: 60, y: 149, w: 200, h: 42, maxSz: 22 },
        full: { x: 34, y: 146, w: 252, h: 48, maxSz: 28 },
      };
      const box = sizeMap[deskSize] || sizeMap.wide;
      const { x: pxX, y: pxY, w: pxW, h: pxH, maxSz } = box;

      ctx.save();
      let textFill = color;
      if (deskStyle === 'wood') {
        // Carved walnut plank with warm top bevel, recessed bottom shadow & tiny brass pins
        px(pxX, pxY, pxW, pxH, '#4A2B1D');
        px(pxX, pxY, pxW, 2, '#7C4A32');
        px(pxX, pxY + pxH - 2, pxW, 2, '#2B170F');
        px(pxX, pxY + 6, pxW, 1, 'rgba(0,0,0,0.16)');
        px(pxX, pxY + pxH - 8, pxW, 1, 'rgba(255,255,255,0.06)');
        px(pxX + 4, pxY + pxH / 2 - 1, 2, 2, '#F59E0B');
        px(pxX + pxW - 6, pxY + pxH / 2 - 1, 2, 2, '#F59E0B');
      } else if (deskStyle === 'brass') {
        // Executive brushed-gold beveled metal bar with dark engraved letters
        const grad = ctx.createLinearGradient(pxX, pxY, pxX, pxY + pxH);
        grad.addColorStop(0, '#FEF08A');
        grad.addColorStop(0.25, '#F59E0B');
        grad.addColorStop(0.75, '#B45309');
        grad.addColorStop(1, '#F59E0B');
        ctx.fillStyle = grad;
        ctx.fillRect(pxX, pxY, pxW, pxH);
        px(pxX, pxY, pxW, 1, '#FEF9C3');
        px(pxX, pxY + pxH - 1, pxW, 1, '#78350F');
        px(pxX + 4, pxY + pxH / 2 - 1, 2, 2, '#78350F');
        px(pxX + pxW - 6, pxY + pxH / 2 - 1, 2, 2, '#78350F');
        textFill = '#1C1008';
      } else if (deskStyle === 'glass') {
        // Frosted dark translucent acrylic bar with single crisp top specular highlight
        ctx.fillStyle = 'rgba(10, 15, 28, 0.52)';
        ctx.fillRect(pxX, pxY, pxW, pxH);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(pxX, pxY, pxW, 1);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(pxX, pxY + pxH - 1, pxW, 1);
      }
      // Note: 'clean' and 'neon' intentionally have NO box / NO number-plate border!

      const fontMap = {
        pixel: (sz) => `700 ${sz}px ui-monospace, "Cascadia Code", monospace`,
        sans: (sz) => `700 ${sz}px system-ui, -apple-system, sans-serif`,
        serif: (sz) => `700 ${sz}px Georgia, "Times New Roman", serif`,
        bold: (sz) => `900 ${sz}px system-ui, Impact, sans-serif`,
        italic: (sz) => `italic 700 ${sz}px Georgia, serif`,
      };
      const mkFont = fontMap[fontKey] || fontMap.pixel;
      const padX = deskStyle === 'wood' || deskStyle === 'brass' ? 16 : 8;
      let lines = [deskText];
      if (deskText.length > 16 && deskText.includes(' ')) {
        const mid = Math.floor(deskText.length / 2);
        let best = deskText.indexOf(' ');
        for (let i = 0; i < deskText.length; i++) {
          if (deskText[i] === ' ' && Math.abs(i - mid) < Math.abs(best - mid)) best = i;
        }
        if (best > 0) lines = [deskText.slice(0, best), deskText.slice(best + 1)];
      }
      let sz = lines.length === 2 ? Math.min(maxSz, Math.floor(pxH * 0.44)) : maxSz;
      while (sz > 6) {
        ctx.font = mkFont(sz);
        const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        if (widest <= pxW - padX) break;
        sz -= 1;
      }
      ctx.font = mkFont(sz);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const drawAt = (dx, dy, fillCol) => {
        ctx.fillStyle = fillCol;
        if (lines.length === 1) {
          ctx.fillText(lines[0], pxX + pxW / 2 + dx, pxY + pxH / 2 + 0.5 + dy, pxW - padX + 2);
        } else {
          ctx.fillText(lines[0], pxX + pxW / 2 + dx, pxY + pxH / 2 - sz * 0.56 + dy, pxW - padX + 2);
          ctx.fillText(lines[1], pxX + pxW / 2 + dx, pxY + pxH / 2 + sz * 0.56 + dy, pxW - padX + 2);
        }
      };
      if (deskStyle === 'neon') {
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        drawAt(0, 0, color);
        ctx.shadowBlur = 4;
        drawAt(0, 0, '#FFFFFF');
      } else if (deskStyle === 'brass') {
        drawAt(0, 1, 'rgba(255,248,200,0.45)');
        drawAt(0, 0, textFill);
      } else {
        drawAt(0, 1, 'rgba(0,0,0,0.52)');
        drawAt(0, 0, textFill);
      }
      ctx.restore();
    }

    // Desk plant (left)
    px(36, 118, 16, 16, '#C2410C');
    px(38, 120, 12, 4, '#EA580C');
    px(34, 108, 20, 10, '#22C55E');
    px(38, 102, 12, 8, '#4ADE80');

    // Tall PC tower + LED status bars
    px(60, 92, 24, 42, p.monFrame);
    px(64, 96, 16, 34, '#0B1220');
    for (let i = 0; i < 6; i++) {
      const lit = Math.sin(t * 4 + i * 0.9) > -0.2;
      px(68, 100 + i * 5, 8, 2, state.mood === 'fire' ? '#FF5E7E' : lit ? p.monGlow : p.monAlt);
    }

    // Dual-look main monitor (left-center, shifted left to give wide 68px character pocket 144..212)
    px(92, 86, 52, 38, p.monFrame);
    px(96, 90, 44, 30, p.monBg);
    px(112, 124, 12, 10, p.monFrame);
    px(104, 130, 28, 4, p.monFrame);
    // Scrolling code lines inside monitor
    const codeColor = state.mood === 'errors' || state.mood === 'fire' ? p.monWarn : p.monGlow;
    for (let r = 0; r < 5; r++) {
      const len = 10 + ((r * 13 + Math.floor(t * (state.wpm > 20 ? 3 : 0.6))) % 28);
      px(100, 94 + r * 5, len, 2, r === 1 ? p.monAlt : codeColor);
    }
    // Mechanical keyboard with glowing keys
    px(112, 129, 44, 5, '#1E293B');
    for (let k = 0; k < 10; k++) {
      px(114 + k * 4, 130, 3, 2, k % 3 === 0 ? p.monGlow : k % 3 === 1 ? p.monAlt : p.neon1);
    }

    // Interactive Coffee Mug (sip lifts it up to mouth!)
    const sipAge = (performance.now() - sipStart) / 1000;
    const isSipping = sipAge >= 0 && sipAge < 1.2;
    if (!isSipping) {
      px(212, 120, 14, 14, '#F8FAFC');
      px(226, 123, 4, 7, '#CBD5E1');
      px(214, 122, 10, 3, '#78350F');
      // Rising steam
      for (let i = 0; i < 2; i++) {
        const sy = 116 - ((t * 14 + i * 7) % 14);
        px(216 + i * 4 + Math.sin(t * 4 + i) * 2, sy, 2, 3, 'rgba(226,232,240,0.65)');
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

  // ==================== 36 HANDCRAFTED PIXEL-MATRIX SPRITES + LIVE EYES ====================
  function drawSpriteEyes(sprite, ox, oy, scale, gazeX, gazeY, isBlinking) {
    const eyes = sprite.eyes;
    if (!eyes || !Array.isArray(eyes.boxes)) return;
    for (const b of eyes.boxes) {
      const ex = ox + b.x * scale;
      const ey = oy + b.y * scale;
      const ew = b.w * scale;
      const eh = b.h * scale;
      if (isBlinking) {
        px(ex, ey, ew, eh, eyes.lid || '#FFD7BA');
        px(ex, ey + Math.max(0, eh - 2), ew, 2, eyes.lash || '#0B1220');
        continue;
      }
      px(ex, ey, ew, eh, eyes.sclera || '#FFFFFF');
      const pw = b.pw || eyes.pw || Math.max(2, Math.round(ew * 0.48));
      const ph = b.ph || eyes.ph || Math.max(2, Math.min(eh, Math.round(eh * 0.78)));
      const maxDx = Math.max(0, ew - pw);
      const maxDy = Math.max(0, eh - ph);
      const px_ = ex + Math.round(((gazeX + 1) / 2) * maxDx);
      const py_ = ey + Math.round(((gazeY + 1) / 2) * maxDy);
      px(px_, py_, pw, ph, b.pupil || eyes.pupil || '#0F172A');
      const core = b.core || eyes.core;
      if (core) px(px_ + Math.floor((pw - 1) / 2), py_ + Math.floor((ph - 1) / 2), 1, 1, core);
      if (eyes.glint) px(px_, py_, 1, 1, '#FFFFFF');
    }
  }

  function drawPixelSprite(sprite, t, nowMs) {
    const typing = state.wpm > 12 && !state.reducedMotion;
    const highFiveAge = (nowMs - highFiveStart) / 1000;
    const sipAge = (nowMs - sipStart) / 1000;
    const isSipping = sipAge >= 0 && sipAge < 1.2;
    const bob = typing ? Math.round(Math.sin(t * 14) * 1.2) : Math.round(Math.sin(t * 2.1) * 0.8);

    // Periodic natural blink — stay awake & tracking whenever the mouse/cursor recently moved!
    if (!state.reducedMotion && nowMs >= nextBlinkAt) {
      blinkUntil = nowMs + 160;
      nextBlinkAt = nowMs + 3400 + Math.random() * 3200;
    }
    const activeLook = Date.now() - lastLookMs < 4000;
    const isBlinking = nowMs < blinkUntil || (state.mood === 'sleepy' && !activeLook);

    // Smooth cursor/IDE-wide eyeball tracking; relax to natural center after 3s idle
    if (Date.now() - lastLookMs > 3000) {
      gazeTarget.x += (0 - gazeTarget.x) * Math.min(1, lastDt * 3);
      gazeTarget.y += (0 - gazeTarget.y) * Math.min(1, lastDt * 3);
    }
    gazeCurr.x += (gazeTarget.x - gazeCurr.x) * Math.min(1, lastDt * 16);
    gazeCurr.y += (gazeTarget.y - gazeCurr.y) * Math.min(1, lastDt * 16);
    const gxNorm = Math.max(-1, Math.min(1, gazeCurr.x));
    const gyNorm = Math.max(-1, Math.min(1, gazeCurr.y));
    const leanX = Math.round(gxNorm * 1.0);
    const leanY = Math.round(gyNorm * 0.5);

    const scale = 2;
    const sw = sprite.w * scale;
    const sh = sprite.h * scale;
    const ox = Math.round(178 - sw / 2) + leanX;
    const oy = Math.round(134 - sh + bob + leanY);

    // Chair back behind sprite
    px(154, 96, 48, 38, '#1E293B');
    px(158, 100, 40, 32, '#334155');

    // Golden aura behind Super Saiyan Goku
    if (sprite.id === 'goku-ssj') {
      ctx.save();
      ctx.fillStyle = 'rgba(253,224,71,0.22)';
      ctx.fillRect(ox - 4, oy - 6, sw + 8, sh + 6);
      ctx.restore();
    }

    // Crisp 2x integer pixel-matrix render
    const pal = sprite.palette || {};
    const rows = sprite.rows || [];
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
      }
    }

    // Live eyeball tracking + blink layer for all 36 handcrafted sprites
    drawSpriteEyes(sprite, ox, oy, scale, gxNorm, gyNorm, isBlinking);

    // Subtle overlays for live actions (sip / high-five / active typing)
    if (isSipping) {
      px(174, oy + Math.round(sh * 0.48), 12, 12, '#F8FAFC');
      px(176, oy + Math.round(sh * 0.52), 8, 3, '#78350F');
      for (let i = 0; i < 2; i++) {
        px(176 + i * 4, oy + Math.round(sh * 0.36) - ((t * 14 + i * 6) % 10), 2, 3, 'rgba(226,232,240,0.8)');
      }
    } else if (highFiveAge >= 0 && highFiveAge < 0.7) {
      px(ox + sw + 2, oy + 18 - Math.round(Math.sin(highFiveAge * Math.PI) * 10), 8, 8, '#FDE047');
    } else if (typing) {
      const ly = Math.round(Math.sin(t * 20) * 1.5);
      const ry = Math.round(Math.sin(t * 20 + Math.PI) * 1.5);
      px(148, 129 + ly, 6, 4, '#E2E8F0');
      px(160, 129 + ry, 6, 4, '#E2E8F0');
    }
  }

  function drawCharacter(t, nowMs) {
    const ch = state.character || DEFAULT_CHAR;
    const r = getActiveRecipe();
    if (ch.preset !== 'custom' && Array.isArray(r.rows) && r.rows.length > 0) {
      drawPixelSprite(r, t, nowMs);
      return;
    }
    const isBig = r.scale === 'big';
    const isSpider = r.extra === 'web';
    const isBat = r.hair === 'cowl' && r.extra === 'bat';

    const typing = state.wpm > 12 && !state.reducedMotion;
    const highFiveAge = (nowMs - highFiveStart) / 1000;
    const sipAge = (nowMs - sipStart) / 1000;
    const isSipping = sipAge >= 0 && sipAge < 1.2;
    const bob = typing ? Math.round(Math.sin(t * 14) * 1.5) : Math.round(Math.sin(t * 2.2) * 1);

    const cx = 158;
    const cy = 70 + bob;
    const padX = isBig ? 5 : 0;

    // Periodic natural blink
    if (!state.reducedMotion && nowMs >= nextBlinkAt) {
      blinkUntil = nowMs + 160;
      nextBlinkAt = nowMs + 3400 + Math.random() * 3200;
    }
    const isBlinking = nowMs < blinkUntil || (state.mood === 'sleepy' && Date.now() - lastLookMs >= 4000);

    // Smooth pupil interpolation; relax to center after 3s idle
    if (Date.now() - lastLookMs > 3000) {
      gazeTarget.x += (0 - gazeTarget.x) * Math.min(1, lastDt * 3);
      gazeTarget.y += (0 - gazeTarget.y) * Math.min(1, lastDt * 3);
    }
    gazeCurr.x += (gazeTarget.x - gazeCurr.x) * Math.min(1, lastDt * 14);
    gazeCurr.y += (gazeTarget.y - gazeCurr.y) * Math.min(1, lastDt * 14);
    const gx = Math.round(Math.max(-2, Math.min(2, gazeCurr.x * 2.4)));
    const gy = Math.round(Math.max(-1, Math.min(1, gazeCurr.y * 1.5)));

    // Super Saiyan / Hero aura glow
    if (r.aura) {
      ctx.save();
      ctx.fillStyle = 'rgba(253,224,71,0.22)';
      ctx.fillRect(cx - 8, cy - 10, 48, 76);
      ctx.restore();
    }

    // 1. Back Cape Layer
    if (r.cape) {
      const sway = Math.round(Math.sin(t * 3.0) * 2);
      px(cx - 6 - padX + sway, cy + 30, 44 + padX * 2, 34, r.cape);
    }

    // 2. Chair Back
    px(cx - 4, cy + 24, 40, 38, '#1E293B');
    px(cx, cy + 28, 32, 30, '#334155');

    // 3. Torso / Outfit Layer (wider for Big Hulk / Thanos / Shrek / Baahubali!)
    const tx = cx + 2 - padX;
    const tw = 28 + padX * 2;
    px(tx, cy + 32, tw, 30, r.top);
    if (r.side && r.extra !== 'vest') {
      px(tx, cy + 32, 5, 30, r.side);
      px(tx + tw - 5, cy + 32, 5, 30, r.side);
    }
    if (r.extra === 'web') {
      px(cx + 6, cy + 32, 20, 30, '#DC2626');
      px(cx + 6, cy + 40, 20, 1, '#991B1B');
      px(cx + 6, cy + 48, 20, 1, '#991B1B');
      px(cx + 16, cy + 32, 1, 24, '#991B1B');
      px(cx + 14, cy + 40, 4, 5, '#0F172A');
    } else if (r.extra === 'arc') {
      // Glowing Iron Man / Cyborg arc reactor
      px(cx + 12, cy + 38, 8, 8, '#38BDF8');
      px(cx + 14, cy + 40, 4, 4, '#E0F2FE');
      px(tx + 4, cy + 34, tw - 8, 2, r.accent || '#FACC15');
    } else if (r.extra === 'super') {
      px(tx, cy + 56, tw, 4, '#FACC15');
      px(cx + 10, cy + 36, 12, 10, '#FACC15');
      px(cx + 12, cy + 38, 8, 6, '#DC2626');
      px(cx + 14, cy + 39, 4, 2, '#FACC15');
    } else if (r.extra === 'bat') {
      px(tx, cy + 54, tw, 5, '#FACC15');
      px(cx + 10, cy + 38, 12, 6, '#FACC15');
      px(cx + 12, cy + 40, 8, 2, '#0F172A');
    } else if (r.extra === 'checkers') {
      // Tanjiro green-black checkered haori
      for (let rx = 0; rx < 6; rx++) {
        for (let ry = 0; ry < 5; ry++) {
          if ((rx + ry) % 2 === 0) px(tx + rx * 5, cy + 32 + ry * 6, 5, 6, '#16A34A');
        }
      }
      px(cx + 12, cy + 32, 8, 30, '#111827');
    } else if (r.extra === 'clouds') {
      // Itachi Akatsuki red clouds!
      px(tx + 4, cy + 38, 8, 4, '#DC2626');
      px(tx + 6, cy + 36, 4, 2, '#DC2626');
      px(tx + 18, cy + 48, 8, 4, '#DC2626');
      px(tx + 20, cy + 46, 4, 2, '#DC2626');
      px(cx + 8, cy + 30, 16, 4, '#DC2626');
    } else if (r.extra === 'vest') {
      // Kurta + sleeveless Nehru jacket (PM Modi / Mota Bhai!)
      px(tx, cy + 32, 9, 30, r.side || '#F97316');
      px(tx + tw - 9, cy + 32, 9, 30, r.side || '#F97316');
      px(cx + 12, cy + 32, 8, 30, r.top || '#F8FAFC');
      px(cx + 15, cy + 36, 2, 2, '#94A3B8');
      px(cx + 15, cy + 42, 2, 2, '#94A3B8');
    } else if (r.extra === 'lightning') {
      px(cx + 13, cy + 36, 6, 4, '#FACC15');
      px(cx + 15, cy + 40, 6, 4, '#FACC15');
    } else if (r.extra === 'star') {
      px(cx + 13, cy + 38, 6, 6, '#FFFFFF');
      px(cx + 15, cy + 36, 2, 10, '#FFFFFF');
    } else if (r.extra === 'groot') {
      px(cx + 6, cy + 36, 3, 24, '#4D7C0F');
      px(cx + 22, cy + 40, 4, 18, '#4D7C0F');
    } else if (r.extra === 'hammer') {
      px(tx + tw, cy + 40, 4, 18, '#78350F');
      px(tx + tw - 3, cy + 34, 10, 7, '#CBD5E1');
    } else if (r.extra === 'vader') {
      px(cx + 11, cy + 38, 10, 10, '#334155');
      px(cx + 13, cy + 40, 3, 3, '#EF4444');
      px(cx + 17, cy + 40, 3, 3, '#38BDF8');
    } else if (r.extra === 'bell') {
      px(tx, cy + 32, tw, 3, '#DC2626');
      px(cx + 13, cy + 34, 6, 6, '#FACC15');
    } else {
      // Classic clean collar/drawstrings
      px(cx + 13, cy + 35, 2, 9, r.accent || '#E0E7FF');
      px(cx + 17, cy + 35, 2, 9, r.accent || '#E0E7FF');
    }

    // 4. Neck & Head Base
    px(cx + 12, cy + 26, 8, 8, r.skin);
    px(cx + 4, cy + 4, 24, 24, r.skin);

    // 5. Hair / Mask / Cowl / Helmet
    const hc = r.hairCol || '#38BDF8';
    if (r.hair === 'spiky') {
      px(cx + 2, cy - 2, 28, 10, hc);
      px(cx + 4, cy - 6, 6, 6, hc);
      px(cx + 14, cy - 7, 6, 7, hc);
      px(cx + 23, cy - 5, 5, 5, hc);
      px(cx + 2, cy + 6, 4, 10, hc);
      px(cx + 26, cy + 6, 4, 10, hc);
    } else if (r.hair === 'split') {
      px(cx + 2, cy - 2, 14, 12, '#F8FAFC');
      px(cx + 16, cy - 2, 14, 12, '#EF4444');
    } else if (r.hair === 'bob') {
      px(cx + 1, cy, 30, 10, hc);
      px(cx + 1, cy + 8, 5, 20, hc);
      px(cx + 26, cy + 8, 5, 20, hc);
    } else if (r.hair === 'long') {
      px(cx + 1, cy - 1, 30, 11, hc);
      px(cx - 1, cy + 6, 6, 26, hc);
      px(cx + 27, cy + 6, 6, 26, hc);
    } else if (r.hair === 'curl') {
      px(cx + 2, cy, 28, 8, hc);
      px(cx + 2, cy + 6, 4, 8, hc);
      px(cx + 26, cy + 6, 4, 8, hc);
      px(cx + 14, cy + 8, 4, 4, hc);
      px(cx + 12, cy + 10, 3, 2, hc);
    } else if (r.hair === 'hood') {
      px(cx, cy - 2, 32, 30, hc);
      px(cx + 4, cy + 6, 24, 22, r.skin);
    } else if (r.hair === 'cowl') {
      px(cx + 4, cy - 6, 5, 12, hc);
      px(cx + 23, cy - 6, 5, 12, hc);
      px(cx + 4, cy + 2, 24, 18, hc);
      px(cx + 6, cy + 20, 20, 8, r.skin);
    } else if (r.hair === 'horns') {
      px(cx + 4, cy + 2, 24, 8, '#15803D');
      px(cx + 6, cy - 8, 4, 12, '#FACC15');
      px(cx + 22, cy - 8, 4, 12, '#FACC15');
    } else if (r.hair === 'helmet') {
      px(cx + 2, cy, 28, 12, r.hairCol || '#DC2626');
      px(cx + 2, cy + 10, 4, 16, r.top);
      px(cx + 26, cy + 10, 4, 16, r.top);
    } else if (r.hair === 'bark') {
      // Groot flat-top jagged wood crown + tiny leaf!
      px(cx + 4, cy - 4, 5, 10, '#78350F');
      px(cx + 11, cy - 7, 6, 12, '#78350F');
      px(cx + 19, cy - 5, 5, 10, '#78350F');
      px(cx + 25, cy - 2, 4, 6, '#22C55E');
    } else if (r.hair === 'cat-ears' || r.hair === 'pika') {
      px(cx + 4, cy - 6, 6, 10, hc);
      px(cx + 22, cy - 6, 6, 10, hc);
      if (r.hair === 'pika') { px(cx + 4, cy - 6, 6, 3, '#0F172A'); px(cx + 22, cy - 6, 6, 3, '#0F172A'); }
      px(cx + 2, cy + 2, 28, 7, hc);
    } else if (r.hair === 'hat' || r.hair === 'cap') {
      px(cx - 2, cy + 2, 36, 4, hc);
      px(cx + 4, cy - 4, 24, 7, hc);
    } else if (r.hair === 'wizard') {
      px(cx - 2, cy + 4, 36, 4, hc);
      px(cx + 6, cy - 8, 20, 12, hc);
      px(cx + 12, cy - 14, 8, 8, hc);
    } else if (r.hair === 'yoda' || r.hair === 'ogre') {
      px(cx - 6, cy + 10, 10, 5, r.skin);
      px(cx + 28, cy + 10, 10, 5, r.skin);
    } else if (r.hair === 'bandana') {
      px(cx + 2, cy, 28, 8, hc);
      px(cx + 26, cy + 6, 6, 10, '#1E293B');
    } else if (r.hair === 'antenna') {
      px(cx + 15, cy - 8, 2, 12, '#64748B');
      px(cx + 13, cy - 10, 6, 4, hc);
    } else if (r.hair === 'boar') {
      px(cx + 2, cy - 2, 28, 20, hc);
      px(cx + 2, cy + 16, 4, 8, '#F8FAFC');
      px(cx + 26, cy + 16, 4, 8, '#F8FAFC');
    } else if (r.hair === 'buzz') {
      px(cx + 4, cy + 2, 24, 6, hc);
    }
    if (isSpider) {
      px(cx + 4, cy + 10, 24, 1, '#991B1B');
      px(cx + 4, cy + 22, 24, 1, '#991B1B');
      px(cx + 16, cy + 4, 1, 24, '#991B1B');
    }
    if (r.headband) {
      px(cx + 3, cy + 6, 26, 4, r.headband);
      px(cx + 11, cy + 6, 10, 4, '#CBD5E1');
    }
    if (r.scar) {
      px(cx + 8, cy + 8, 3, 5, r.scar);
    }
    if (r.earrings) {
      px(cx + 2, cy + 20, 2, 5, '#F8FAFC');
      px(cx + 28, cy + 20, 2, 5, '#F8FAFC');
    }

    // 6. Dynamic Eyes / Lenses Layer
    const eyeY = cy + 14;
    if (r.blindfold) {
      px(cx + 3, eyeY - 1, 26, 7, r.blindfold);
    } else if (r.eyes === 'spidey') {
      const squint = state.mood === 'focus' || state.mood === 'errors' || state.mood === 'fire' ? 1 : 0;
      px(cx + 6, eyeY - 1 + squint, 8, 7 - squint, '#0F172A');
      px(cx + 18, eyeY - 1 + squint, 8, 7 - squint, '#0F172A');
      px(cx + 7 + (gx > 0 ? 1 : 0), eyeY + squint, 6, 5 - squint, '#FFFFFF');
      px(cx + 19 + (gx < 0 ? 0 : 1), eyeY + squint, 6, 5 - squint, '#FFFFFF');
    } else if (r.eyes === 'bat' || r.eyes === 'glow-white') {
      px(cx + 8, eyeY + 1, 5, 3, isBlinking ? '#0F172A' : '#FFFFFF');
      px(cx + 19, eyeY + 1, 5, 3, isBlinking ? '#0F172A' : '#FFFFFF');
    } else if (r.eyes === 'glow-cyan') {
      px(cx + 7, eyeY + 1, 6, 3, isBlinking ? '#0F172A' : '#38BDF8');
      px(cx + 19, eyeY + 1, 6, 3, isBlinking ? '#0F172A' : '#38BDF8');
    } else if (r.eyes === 'glow-red' || r.eyes === 'sharingan') {
      px(cx + 7, eyeY, 6, 5, isBlinking ? '#0F172A' : '#EF4444');
      px(cx + 19, eyeY, 6, 5, isBlinking ? '#0F172A' : '#EF4444');
      if (r.eyes === 'sharingan' && !isBlinking) {
        px(cx + 9 + gx, eyeY + 1 + gy, 2, 2, '#0F172A');
        px(cx + 21 + gx, eyeY + 1 + gy, 2, 2, '#0F172A');
      }
    } else if (r.eyes === 'cyborg') {
      px(cx + 7, eyeY, 6, 6, '#FFFFFF');
      px(cx + 9 + gx, eyeY + 2 + gy, 3, 3, '#0F172A');
      px(cx + 19, eyeY + 1, 6, 4, '#EF4444');
    } else if (r.eyes === 'visor-t') {
      px(cx + 6, eyeY + 1, 20, 3, '#0F172A');
      px(cx + 14, eyeY + 1, 4, 10, '#0F172A');
    } else if (r.eyes === 'tiny-dark') {
      px(cx + 9 + gx, eyeY + 1 + gy, 3, 3, '#0F172A');
      px(cx + 20 + gx, eyeY + 1 + gy, 3, 3, '#0F172A');
    } else if (isBlinking) {
      px(cx + 8, eyeY + 2, 5, 2, '#0F172A');
      px(cx + 19, eyeY + 2, 5, 2, '#0F172A');
    } else {
      px(cx + 7, eyeY, 6, 6, '#FFFFFF');
      px(cx + 19, eyeY, 6, 6, '#FFFFFF');
      px(cx + 9 + gx, eyeY + 2 + gy, 3, 3, '#0F172A');
      px(cx + 21 + gx, eyeY + 2 + gy, 3, 3, '#0F172A');
      px(cx + 9 + gx, eyeY + 2 + gy, 1, 1, '#FFFFFF');
      px(cx + 21 + gx, eyeY + 2 + gy, 1, 1, '#FFFFFF');
    }

    // Whiskers / Beards / Mustaches / Face masks
    if (r.whiskers) {
      px(cx + 5, cy + 20, 4, 1, '#0F172A');
      px(cx + 5, cy + 22, 4, 1, '#0F172A');
      px(cx + 23, cy + 20, 4, 1, '#0F172A');
      px(cx + 23, cy + 22, 4, 1, '#0F172A');
    }
    if (r.facemask) {
      px(cx + 4, cy + 19, 24, 9, r.facemask);
    } else if (r.beard === 'white-beard' || r.beard === 'silver-beard') {
      const bc = r.beard === 'white-beard' ? '#F8FAFC' : '#CBD5E1';
      px(cx + 5, cy + 20, 22, 9, bc);
      px(cx + 9, cy + 28, 14, 4, bc);
      px(cx + 13, cy + 22, 6, 2, '#94A3B8');
    } else if (r.beard === 'full-dark' || r.beard === 'full-brown') {
      const bc = r.beard === 'full-dark' ? '#1E293B' : '#78350F';
      px(cx + 5, cy + 21, 22, 8, bc);
      px(cx + 13, cy + 23, 6, 2, '#0F172A');
    } else if (r.beard === 'goatee') {
      px(cx + 12, cy + 23, 8, 6, '#1E293B');
    } else if (r.mustache) {
      px(cx + 11, cy + 21, 10, 3, r.mustache);
    } else if (r.bamboo) {
      px(cx + 9, cy + 22, 14, 4, '#22C55E');
    } else if (!isSpider && !r.extra?.includes('vader')) {
      px(cx + 13, cy + 23, 6, 2, r.extra === 'joker-smile' ? '#DC2626' : '#B45309');
    }

    // 7. Accessories (glasses, sunglasses, headphones, visor)
    if (r.sunglasses) {
      px(cx + 6, eyeY - 1, 9, 6, '#0F172A');
      px(cx + 17, eyeY - 1, 9, 6, '#0F172A');
      px(cx + 15, eyeY + 1, 2, 1, '#0F172A');
    } else if (r.acc === 'glasses') {
      px(cx + 6, eyeY - 1, 8, 7, 'rgba(15,23,42,0.14)');
      px(cx + 18, eyeY - 1, 8, 7, 'rgba(15,23,42,0.14)');
      px(cx + 6, eyeY - 1, 8, 1, '#0F172A');
      px(cx + 18, eyeY - 1, 8, 1, '#0F172A');
      px(cx + 14, eyeY + 2, 4, 1, '#0F172A');
    } else if (r.acc === 'headphones') {
      px(cx + 2, cy + 2, 28, 3, '#00F5D4');
      px(cx - 1, cy + 10, 5, 10, '#00F5D4');
      px(cx + 28, cy + 10, 5, 10, '#00F5D4');
    } else if (r.acc === 'visor') {
      px(cx + 5, eyeY, 22, 5, 'rgba(0,245,212,0.55)');
      px(cx + 5, eyeY, 22, 1, '#00F5D4');
    }

    // 8. Typing Hands / High-Five / Sip
    const handColor = isSpider ? '#DC2626' : isBat ? '#1E293B' : r.skin;
    if (isSipping) {
      px(cx + 10, cy + 20, 12, 12, '#F8FAFC');
      px(cx + 22, cy + 22, 6, 8, handColor);
      for (let i = 0; i < 2; i++) px(cx + 12 + i * 4, cy + 14 - ((t * 14 + i * 6) % 10), 2, 3, 'rgba(226,232,240,0.75)');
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
      const wiggle = Math.round(Math.sin(nowMs * 0.02 + i * 2) * 2);
      const wingFlap = Math.sin(nowMs * 0.035 + i) > 0;
      const bx = Math.round(b.x + Math.sin(nowMs * 0.004 + i) * 3);
      const by = Math.round(b.y);
      // Translucent buzzing wings
      px(bx - 10, by - (wingFlap ? 4 : 2), 6, 4, 'rgba(186,230,253,0.55)');
      px(bx + 4, by - (wingFlap ? 4 : 2), 6, 4, 'rgba(186,230,253,0.55)');
      // 6 animated wiggling beetle legs
      px(bx - 8, by - 1 + wiggle, 3, 1, '#0F172A');
      px(bx + 5, by - 1 - wiggle, 3, 1, '#0F172A');
      px(bx - 9, by + 2 - wiggle, 4, 1, '#0F172A');
      px(bx + 5, by + 2 + wiggle, 4, 1, '#0F172A');
      px(bx - 8, by + 5 + wiggle, 3, 1, '#0F172A');
      px(bx + 5, by + 5 - wiggle, 3, 1, '#0F172A');
      // Dark iridescent chitin body + wing seam
      px(bx - 5, by - 3, 10, 10, '#1E293B');
      px(bx - 4, by - 4, 8, 12, '#0F172A');
      px(bx - 3, by - 1, 6, 7, '#059669');
      px(bx, by - 1, 1, 7, '#0F172A');
      // Head, glowing red eyes & twitching antennae
      px(bx - 3, by + 6, 6, 3, '#0F172A');
      px(bx - 2, by + 7, 1, 2, '#FF4D6D');
      px(bx + 1, by + 7, 1, 2, '#FF4D6D');
      px(bx - 4 + (wiggle > 0 ? -1 : 0), by + 9, 2, 2, '#34D399');
      px(bx + 2 + (wiggle > 0 ? 1 : 0), by + 9, 2, 2, '#34D399');
      if (b.y > 152) game.bugs.splice(i, 1);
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

  // Track pointer across the ENTIRE Pixel Studio webview (canvas, Wardrobe, HUD, quotes, quests).
  window.addEventListener('pointermove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const eyeScreenX = rect.left + (178 / W) * rect.width;
    const eyeScreenY = rect.top + (96 / H) * rect.height;
    gazeTarget = {
      x: Math.max(-1, Math.min(1, (ev.clientX - eyeScreenX) / Math.max(80, rect.width * 0.45))),
      y: Math.max(-1, Math.min(1, (ev.clientY - eyeScreenY) / Math.max(80, rect.height * 0.75))),
    };
    lastPointerMs = Date.now();
    lastLookMs = lastPointerMs;
  });

  canvas.addEventListener('pointermove', (ev) => {
    const { x, y } = canvasCoords(ev);
    const hit = hitTest(x, y);
    canvas.style.cursor = game.active || hit ? 'pointer' : 'default';
    canvas.title = game.active ? 'Click bugs to zap!' : (hit ? hit.tip : '');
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

  // ==================== INLINE NON-BLOCKING WARDROBE & DESK PLAQUE ====================
  function openWardrobe() {
    if (!wardrobeDrawer) return;
    syncWardrobeUI();
    const isOpen = wardrobeDrawer.classList.toggle('open');
    document.body.classList.toggle('wardrobe-open', isOpen);
  }
  function closeWardrobe() {
    if (wardrobeDrawer) wardrobeDrawer.classList.remove('open');
    document.body.classList.remove('wardrobe-open');
  }
  function updateCharacter(patch) {
    const curr = state.character || DEFAULT_CHAR;
    const next = { ...curr, ...patch };
    state.character = next;
    syncWardrobeUI();
    vscode.postMessage({ type: 'setCharacter', character: next });
  }
  function updateDeskStyle(patch) {
    if (typeof patch.text === 'string') state.deskText = patch.text.slice(0, 32);
    if (typeof patch.color === 'string') state.deskTextColor = patch.color;
    if (typeof patch.font === 'string') state.deskTextFont = patch.font;
    if (typeof patch.style === 'string') state.deskTextStyle = patch.style;
    if (typeof patch.size === 'string') state.deskTextSize = patch.size;
    syncWardrobeUI();
    vscode.postMessage({ type: 'setDeskStyle', ...patch });
  }

  document.addEventListener('pointerleave', () => { lastPointerMs = 0; });

  if (charSearch) {
    charSearch.addEventListener('input', (ev) => {
      charQuery = ev.target.value || '';
      renderCharCatalogUI();
    });
  }
  if (deskTextInput) {
    deskTextInput.addEventListener('input', (ev) => {
      deskDirty = true;
      updateDeskStyle({ text: ev.target.value || '' });
    });
    const commitDesk = () => {
      deskDirty = false;
      updateDeskStyle({ text: deskTextInput.value || '', toast: true });
    };
    deskTextInput.addEventListener('change', commitDesk);
    deskTextInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { commitDesk(); deskTextInput.blur(); }
    });
  }
  if (deskColorPicker) {
    deskColorPicker.addEventListener('input', (ev) => updateDeskStyle({ color: ev.target.value }));
  }
  if (btnClearDesk) {
    btnClearDesk.addEventListener('click', () => {
      deskDirty = false;
      if (deskTextInput) deskTextInput.value = '';
      updateDeskStyle({ text: '', toast: true });
    });
  }
  if (btnCloseWardrobe) btnCloseWardrobe.addEventListener('click', closeWardrobe);
  if (wardrobeDrawer) {
    wardrobeDrawer.querySelectorAll('[data-preset]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: b.dataset.preset })),
    );
    wardrobeDrawer.querySelectorAll('[data-hair-style]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', hairStyle: b.dataset.hairStyle })),
    );
    wardrobeDrawer.querySelectorAll('[data-hair-color]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', hairColor: b.dataset.hairColor })),
    );
    wardrobeDrawer.querySelectorAll('[data-skin]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', skinTone: b.dataset.skin })),
    );
    wardrobeDrawer.querySelectorAll('[data-outfit]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', outfit: b.dataset.outfit })),
    );
    wardrobeDrawer.querySelectorAll('[data-acc]').forEach((b) =>
      b.addEventListener('click', () => updateCharacter({ preset: 'custom', accessory: b.dataset.acc })),
    );
    wardrobeDrawer.querySelectorAll('[data-desk-color]').forEach((b) =>
      b.addEventListener('click', () => updateDeskStyle({ color: b.dataset.deskColor })),
    );
    wardrobeDrawer.querySelectorAll('[data-desk-font]').forEach((b) =>
      b.addEventListener('click', () => updateDeskStyle({ font: b.dataset.deskFont })),
    );
    wardrobeDrawer.querySelectorAll('[data-desk-style]').forEach((b) =>
      b.addEventListener('click', () => updateDeskStyle({ style: b.dataset.deskStyle })),
    );
    wardrobeDrawer.querySelectorAll('[data-desk-size]').forEach((b) =>
      b.addEventListener('click', () => updateDeskStyle({ size: b.dataset.deskSize })),
    );
    wardrobeDrawer.querySelectorAll('[data-room-theme]').forEach((b) =>
      b.addEventListener('click', () => vscode.postMessage({ type: 'setRoomTheme', theme: b.dataset.roomTheme })),
    );
    wardrobeDrawer.querySelectorAll('[data-weather]').forEach((b) =>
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

  const AUDIO_LABELS = {
    off: 'Sound off',
    rain: 'Rain',
    lofi: 'Lo-Fi',
    chillhop: 'Chillhop',
    cafe: 'Cafe',
    ambient: 'Ambient',
    fireplace: 'Fireplace',
    piano: 'Piano',
    ocean: 'Ocean',
    forest: 'Forest',
    synthwave: 'Synthwave',
    beats: 'Beats',
  };

  function cycleStudioAudio() {
    if (!window.StudioAudio) return;
    const m = window.StudioAudio.cycle();
    renderAudioUI();
    showToast(AUDIO_LABELS[m] || m);
  }

  if (audioVolEl) {
    const savedState = (typeof vscode.getState === 'function' && vscode.getState()) || {};
    if (typeof savedState.audioVol === 'number') {
      audioVolEl.value = String(savedState.audioVol);
      if (audioVolPctEl) audioVolPctEl.textContent = `${savedState.audioVol}%`;
      if (window.StudioAudio) window.StudioAudio.setVolume(savedState.audioVol / 100);
    }
    audioVolEl.addEventListener('input', (ev) => {
      const pct = Number(ev.target.value) || 0;
      if (audioVolPctEl) audioVolPctEl.textContent = `${pct}%`;
      if (window.StudioAudio) window.StudioAudio.setVolume(pct / 100);
      if (typeof vscode.setState === 'function') vscode.setState({ ...(vscode.getState() || {}), audioVol: pct });
    });
  }

  if (quoteEl) quoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (miniQuoteEl) miniQuoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (btnEyeDone) btnEyeDone.addEventListener('click', () => vscode.postMessage({ type: 'eyeDone' }));
  if (btnSponsor) btnSponsor.addEventListener('click', () => vscode.postMessage({ type: 'openSponsor' }));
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
    } else if (ev.data.type === 'catalog') {
      sprites = Array.isArray(ev.data.sprites) ? ev.data.sprites : [];
      categories = Array.isArray(ev.data.categories) ? ev.data.categories : categories;
      renderCharCatalogUI();
    } else if (ev.data.type === 'globalMouse') {
      // Whole-IDE monitor-normalized mouse position (0..1) drives eyes smoothly outside the panel!
      if (Date.now() - lastPointerMs > 220) {
        const nx = Number(ev.data.nx);
        const ny = Number(ev.data.ny);
        if (Number.isFinite(nx) && Number.isFinite(ny)) {
          lastGlobalMs = Date.now();
          lastLookMs = lastGlobalMs;
          const isSidebar = !isTab && document.body.dataset.layout !== 'wide';
          const ox = isSidebar ? 0.10 : 0.50;
          const oy = isTab ? 0.35 : isSidebar ? 0.22 : 0.80;
          gazeTarget = {
            x: Math.max(-1, Math.min(1, (nx - ox) * 2.4)),
            y: Math.max(-1, Math.min(1, (ny - oy) * 2.4)),
          };
        }
      }
    } else if (ev.data.type === 'cursorMove') {
      if (Date.now() - lastPointerMs > 220) {
        const nx = Number(ev.data.nx);
        const ny = Number(ev.data.ny);
        if (Number.isFinite(nx) && Number.isFinite(ny)) {
          lastLookMs = Date.now();
          gazeTarget = {
            x: Math.max(-1, Math.min(1, (nx - 0.18) * 2.2)),
            y: Math.max(-1, Math.min(1, (ny - 0.45) * 2.0)),
          };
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
