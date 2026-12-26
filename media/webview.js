// Crisp 200x125 time-based 8-bit anime rooftop studio renderer (0 deps, 100% offline).
(function () {
  const vscode = acquireVsCodeApi();
  const mode = document.body.dataset.mode || 'compact';
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const W = 200;
  const H = 125;

  const toastEl = document.getElementById('toast');
  const moodChipEl = document.getElementById('moodChip');
  const gameBadgeEl = document.getElementById('gameBadge');
  const gameScoreEl = document.getElementById('gameScore');
  const gameTimeEl = document.getElementById('gameTime');
  const xpFillEl = document.getElementById('xpfill');
  const quoteRowEl = document.getElementById('quoteRow');
  const quoteEl = document.getElementById('quote');
  const quoteMoodEl = document.getElementById('quoteMood');
  const statsEl = document.getElementById('stats');
  const rankTitleEl = document.getElementById('rankTitle');
  const xpMetaEl = document.getElementById('xpMeta');
  const branchPillEl = document.getElementById('branchPill');
  const kWpmEl = document.getElementById('kWpm');
  const kErrEl = document.getElementById('kErr');
  const kDirtyEl = document.getElementById('kDirty');
  const kCoffeeEl = document.getElementById('kCoffee');
  const questsEl = document.getElementById('quests');
  const questCountEl = document.getElementById('questCount');
  const feedEl = document.getElementById('feed');
  const slayStatEl = document.getElementById('slayStat');
  const btnTheme = document.getElementById('btnTheme');
  const btnMotion = document.getElementById('btnMotion');
  const btnFocus = document.getElementById('btnFocus');
  const btnGame = document.getElementById('btnGame');
  const btnCoffee = document.getElementById('btnCoffee');
  const btnCat = document.getElementById('btnCat');

  const PALETTES = {
    'tokyo-midnight': {
      skyTop: '#070B1E', skyMid: '#131A3A', skyBot: '#242C5E', moon: '#FFF3B0',
      city1: '#161D3E', city2: '#0E142D', win: '#FFD166', neon1: '#FF4D94', neon2: '#00F5D4',
      wall: '#1B2238', wallDark: '#13182A', sill: '#334155', frame: '#29324D',
      desk: '#3B2838', deskTop: '#604252', shelf: '#2C2233',
      monFrame: '#25304B', monBg: '#090F1E', monGlow: '#00F5D4', monAlt: '#38BDF8', monWarn: '#FF5E7E',
      hair: '#38BDF8', hairHi: '#BAE6FD', hairDk: '#0284C7',
      skin: '#FFD7BA', skinDk: '#E8B496', hoodie: '#5B5FEF', hoodieDk: '#3B3EC2',
      lamp: '#FFB703', cat: '#F1F5F9', catPatch: '#F4A261', accent: '#00F5D4', star: '#E0F2FE',
    },
    'sunset-lofi': {
      skyTop: '#2D1436', skyMid: '#8E3B59', skyBot: '#F2845C', moon: '#FFE082',
      city1: '#4D234A', city2: '#2E1432', win: '#FFD166', neon1: '#FFD166', neon2: '#F72585',
      wall: '#2B192E', wallDark: '#1E1122', sill: '#4E3046', frame: '#3B213A',
      desk: '#4A2B2A', deskTop: '#7D4E3B', shelf: '#3B212A',
      monFrame: '#2A1D2D', monBg: '#120C18', monGlow: '#FFE66D', monAlt: '#FF9F1C', monWarn: '#FF4D6D',
      hair: '#F72585', hairHi: '#FF99C8', hairDk: '#B5179E',
      skin: '#FFDAC1', skinDk: '#E3B091', hoodie: '#2A9D8F', hoodieDk: '#1E7168',
      lamp: '#FFD166', cat: '#FDE68A', catPatch: '#EA580C', accent: '#FFE66D', star: '#FFF3B0',
    },
    'sakura-dawn': {
      skyTop: '#5B72D6', skyMid: '#B9A3E3', skyBot: '#FCD2E4', moon: '#FFF8F0',
      city1: '#8678B8', city2: '#5D528A', win: '#FFF5BA', neon1: '#FF85A1', neon2: '#72EFDD',
      wall: '#393252', wallDark: '#2A253F', sill: '#5B4D70', frame: '#4C4161',
      desk: '#634454', deskTop: '#9B6F82', shelf: '#4E364A',
      monFrame: '#3C324A', monBg: '#141122', monGlow: '#A8F9FF', monAlt: '#FF85A1', monWarn: '#FF477E',
      hair: '#FF85A1', hairHi: '#FFD6E8', hairDk: '#D64F72',
      skin: '#FFE0CC', skinDk: '#E4B8A0', hoodie: '#4EA8DE', hoodieDk: '#2C7AB0',
      lamp: '#FFD670', cat: '#FFF8F0', catPatch: '#FFB5C2', accent: '#FF85A1', star: '#FFFFFF',
    },
    'matcha-cafe': {
      skyTop: '#1E3A34', skyMid: '#37665A', skyBot: '#8CBFA4', moon: '#F6F3DA',
      city1: '#284C44', city2: '#1C3530', win: '#FDE68A', neon1: '#D9ED92', neon2: '#B5E48C',
      wall: '#24352F', wallDark: '#1A2622', sill: '#476253', frame: '#364C42',
      desk: '#4A3628', deskTop: '#7D5C45', shelf: '#3B2C20',
      monFrame: '#2A3832', monBg: '#0E1714', monGlow: '#B5E48C', monAlt: '#FDE68A', monWarn: '#F87171',
      hair: '#74C69D', hairHi: '#D8F3DC', hairDk: '#40916C',
      skin: '#FFE2C8', skinDk: '#E2B79B', hoodie: '#D4A373', hoodieDk: '#A87C50',
      lamp: '#FDE68A', cat: '#FEF3C7', catPatch: '#8D6E63', accent: '#B5E48C', star: '#F6F3DA',
    },
    'gameboy-retro': {
      skyTop: '#0F380F', skyMid: '#1F4B1F', skyBot: '#306230', moon: '#9BBC0F',
      city1: '#1E4D1E', city2: '#0F380F', win: '#8BAC0F', neon1: '#9BBC0F', neon2: '#8BAC0F',
      wall: '#1A401A', wallDark: '#0F380F', sill: '#306230', frame: '#0F380F',
      desk: '#306230', deskTop: '#8BAC0F', shelf: '#1A401A',
      monFrame: '#0F380F', monBg: '#0F380F', monGlow: '#9BBC0F', monAlt: '#8BAC0F', monWarn: '#9BBC0F',
      hair: '#9BBC0F', hairHi: '#9BBC0F', hairDk: '#306230',
      skin: '#8BAC0F', skinDk: '#306230', hoodie: '#306230', hoodieDk: '#0F380F',
      lamp: '#9BBC0F', cat: '#9BBC0F', catPatch: '#306230', accent: '#9BBC0F', star: '#9BBC0F',
    },
  };

  let state = {
    mood: 'idle', timeBucket: 'night', hour: 4, minute: 30, theme: 'tokyo-midnight',
    reducedMotion: false, showQuotes: true,
    wpm: 0, errors: 0, warnings: 0, dirty: 0, repo: '', branch: '',
    coffees: 1, slayed: 0, level: 1, xp: 0, xpToNext: 40, rank: 'Pixel Apprentice', xpProgress: 0,
    focusLeftSec: 0, focusLabel: '', quote: 'Booting pixel studio...', quests: [], feed: [],
  };

  // Real-time animation clock (seconds), independent of monitor refresh rate!
  let animTime = 0;
  let lastTs = performance.now();
  let lastDt = 1 / 60;
  let toastTimer = null;
  let coderAction = { kind: '', start: 0, dur: 0.7 };
  let catAction = { start: 0, dur: 1.1 };
  let mugRefillAt = 0;
  let shooter = { active: false, x: 0, y: 0, nextAt: 4 };

  // Catch-the-bugs mini-game state
  let game = { active: false, endAt: 0, score: 0, bugs: [], nextSpawn: 0 };

  const stars = Array.from({ length: 28 }, (_, i) => ({
    x: 24 + ((i * 37) % 152),
    y: 12 + ((i * 19) % 44),
    phase: i * 1.1,
    big: i % 9 === 0,
  }));
  const raindrops = Array.from({ length: 30 }, (_, i) => ({
    x: 22 + ((i * 23) % 156),
    y: 10 + ((i * 13) % 58),
    speed: 36 + (i % 4) * 11,
  }));
  const petals = Array.from({ length: 14 }, (_, i) => ({
    x: 20 + ((i * 29) % 160),
    y: 8 + ((i * 11) % 58),
    speed: 7 + (i % 3) * 3,
  }));
  const confetti = Array.from({ length: 28 }, (_, i) => ({
    x: 34 + ((i * 17) % 132),
    y: 12 + ((i * 13) % 50),
    speed: 18 + (i % 4) * 6,
    color: ['#00F5D4', '#FF5E7E', '#FFD166', '#38BDF8', '#A78BFA', '#34D399'][i % 6],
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

  function renderQuests(list) {
    if (!questsEl) return;
    const doneCount = list.filter((q) => q.done).length;
    if (questCountEl) questCountEl.textContent = `${doneCount}/${list.length}`;
    questsEl.innerHTML = '';
    for (const q of list) {
      const pct = Math.round((q.current / Math.max(1, q.target)) * 100);
      const wrap = document.createElement('div');
      wrap.className = `quest${q.done ? ' done' : ''}`;
      wrap.innerHTML = `<div class="quest-top"><span>${q.done ? '✓ ' : '○ '}${q.label}</span><span>${q.current}/${q.target}</span></div><div class="qbar"><div class="qfill" style="width:${pct}%"></div></div>`;
      questsEl.appendChild(wrap);
    }
  }

  function renderFeed(items) {
    if (!feedEl) return;
    feedEl.innerHTML = '';
    for (const item of items) {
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

  function renderUI() {
    const moodText = state.focusLeftSec > 0 ? `FOCUS ${state.focusLabel}` : state.mood.toUpperCase();
    moodChipEl.textContent = moodText;
    xpFillEl.style.width = `${Math.round((state.xpProgress || 0) * 100)}%`;
    if (quoteEl) quoteEl.textContent = `"${state.quote}"`;
    if (quoteMoodEl) quoteMoodEl.textContent = state.mood.toUpperCase();
    if (quoteRowEl) quoteRowEl.classList.toggle('hidden', !state.showQuotes);
    if (btnMotion) btnMotion.textContent = mode === 'full' ? (state.reducedMotion ? '▶ Play' : '⏸ Still') : (state.reducedMotion ? '▶' : '⏸');
    if (btnFocus) {
      btnFocus.classList.toggle('active', state.focusLeftSec > 0);
      btnFocus.textContent = mode === 'full'
        ? (state.focusLeftSec > 0 ? `⏱ ${state.focusLabel}` : '🎯 Focus')
        : (state.focusLeftSec > 0 ? '⏱' : '🎯');
    }
    if (statsEl) {
      const errIcon = state.errors > 0 ? `❌${state.errors}` : '✓0';
      const dirty = state.dirty > 0 ? ` ●${state.dirty}` : '';
      statsEl.textContent = `WPM ${state.wpm}  ${errIcon}${dirty}  LV${state.level}`;
    }
    if (rankTitleEl) rankTitleEl.textContent = `Lv.${state.level} ${state.rank}`;
    if (xpMetaEl) xpMetaEl.textContent = `${state.xp} XP · ${state.xpToNext} to next`;
    if (branchPillEl) branchPillEl.textContent = state.branch ? `${state.repo ? state.repo + ':' : ''}${state.branch}` : 'no git repo';
    if (kWpmEl) kWpmEl.textContent = String(state.wpm);
    if (kErrEl) kErrEl.textContent = String(state.errors);
    if (kDirtyEl) kDirtyEl.textContent = String(state.dirty);
    if (kCoffeeEl) kCoffeeEl.textContent = String(state.coffees);
    if (slayStatEl) slayStatEl.textContent = `⚔ ${state.slayed} slayed`;
    renderQuests(state.quests || []);
    renderFeed(state.feed || []);
  }

  function drawWindowSky(p, t) {
    // Window opening: x 26..174, y 12..68
    const wx = 26, wy = 12, ww = 148, wh = 56;
    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    grad.addColorStop(0, p.skyTop);
    grad.addColorStop(0.55, p.skyMid);
    grad.addColorStop(1, p.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);

    // Moon / Sun
    const mx = 146, my = 20;
    px(mx, my, 12, 12, p.moon);
    px(mx + 2, my - 2, 8, 16, p.moon);
    px(mx - 1, my + 2, 14, 8, p.moon);
    if (state.timeBucket === 'night') {
      px(mx + 4, my - 1, 9, 10, p.skyTop);
      // Soft halo
      ctx.fillStyle = 'rgba(255,243,176,0.08)';
      ctx.fillRect(mx - 6, my - 6, 24, 24);
    }

    // Stars (twinkling smoothly at ~1.5 Hz)
    if (state.timeBucket === 'night' || state.theme === 'tokyo-midnight') {
      for (const s of stars) {
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.phase));
        ctx.globalAlpha = alpha;
        px(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1, p.star);
      }
      ctx.globalAlpha = 1;

      // Occasional shooting star
      if (!shooter.active && t > shooter.nextAt) {
        shooter = { active: true, x: 40 + ((t * 19) % 80), y: 16, nextAt: t + 9 + (t % 5) };
      }
      if (shooter.active) {
        shooter.x += 85 * lastDt;
        shooter.y += 33 * lastDt;
        px(shooter.x, shooter.y, 2, 1, '#FFFFFF');
        px(shooter.x - 4, shooter.y - 2, 4, 1, 'rgba(255,255,255,0.65)');
        px(shooter.x - 8, shooter.y - 3, 4, 1, 'rgba(255,255,255,0.28)');
        if (shooter.x > 168 || shooter.y > 54) shooter.active = false;
      }
    } else {
      const drift = (t * 4.5) % (ww + 40);
      const cx1 = wx + ((drift + 10) % (ww + 30)) - 15;
      px(cx1, 20, 22, 5, p.star);
      px(cx1 + 4, 17, 12, 3, p.star);
      const cx2 = wx + (((drift * 0.6) + 90) % (ww + 30)) - 15;
      px(cx2, 28, 16, 4, p.star);
    }

    // Distant skyline + Tokyo Tower silhouette
    const back = [
      [26, 48, 14], [40, 38, 16], [56, 46, 12], [68, 34, 18], [86, 42, 14],
      [100, 36, 18], [118, 44, 14], [132, 32, 18], [150, 42, 14], [164, 46, 10],
    ];
    for (const [bx, by, bw] of back) {
      px(bx, by, bw, wy + wh - by, p.city1);
      for (let y = by + 4; y < wy + wh - 4; y += 5) {
        for (let x = bx + 2; x < bx + bw - 3; x += 4) {
          if (((x * 3 + y * 5 + Math.floor(t / 6)) % 11) === 0) px(x, y, 2, 2, p.win);
        }
      }
    }
    // Tower silhouette + blinking beacon
    px(124, 24, 2, 24, p.city2);
    px(122, 34, 6, 2, p.city2);
    px(120, 44, 10, 4, p.city2);
    if (Math.sin(t * 2.8) > 0) px(124, 22, 2, 2, '#FF4D6D');

    // Foreground rooftop towers & neon signs
    px(26, 52, 26, 16, p.city2);
    px(30, 48, 12, 5, p.neon1);
    px(32, 50, 8, 1, '#FFFFFF');
    px(142, 46, 32, 22, p.city2);
    px(148, 40, 14, 6, p.neon2);
    px(150, 42, 10, 2, '#070B1E');

    // Weather particles inside the window
    if (state.theme === 'sakura-dawn' && state.errors === 0) {
      for (const pt of petals) {
        const y = wy + ((pt.y + t * pt.speed) % wh);
        const x = wx + ((pt.x + t * 5 + Math.sin(t * 1.6 + pt.y) * 5) % ww);
        px(x, y, 2, 2, '#FFD6E8');
      }
    }
    if (state.errors > 0) {
      for (const r of raindrops) {
        const y = wy + ((r.y + t * r.speed) % wh);
        const x = wx + ((r.x - (y - wy) * 0.25 + ww) % ww);
        px(x, y, 1, 5, state.mood === 'fire' ? '#FF8FA3' : '#93C5FD');
      }
      if (state.mood === 'fire' && Math.sin(t * 11) > 0.96) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(wx, wy, ww, wh);
      }
    }

    // Subtle rain streaks on glass pane & mullions
    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 2;
    ctx.strokeRect(wx - 1, wy - 1, ww + 2, wh + 2);
    px(76, wy, 2, wh, p.frame);
    px(126, wy, 2, wh, p.frame);
    px(wx, wy + 28, ww, 1, 'rgba(255,255,255,0.06)');

    // Cozy fairy string lights across top of window!
    for (let x = 28; x <= 172; x += 12) {
      const sag = Math.round(Math.sin(((x - 28) / 144) * Math.PI) * 5);
      px(x, 12 + sag, 12, 1, '#334155');
      const glow = 0.65 + 0.35 * Math.sin(t * 2.1 + x * 0.2);
      ctx.globalAlpha = glow;
      px(x + 2, 13 + sag, 2, 2, x % 24 === 0 ? p.lamp : p.accent);
      ctx.globalAlpha = 1;
    }
  }

  function drawRoom(p, t) {
    // Back studio walls framing the window
    px(0, 0, W, 12, p.wallDark);
    px(0, 12, 26, 70, p.wall);
    px(174, 12, 26, 70, p.wall);
    px(0, 68, W, 57, p.wall);
    px(22, 68, 156, 3, p.sill);

    // Left mini bookshelf + rubber duck!
    px(3, 24, 19, 3, p.shelf);
    px(4, 17, 3, 7, '#FF5E7E');
    px(8, 15, 3, 9, '#38BDF8');
    px(12, 18, 3, 6, '#FFD166');
    px(16, 16, 4, 8, '#A78BFA');
    px(3, 42, 19, 3, p.shelf);
    px(6, 37, 5, 5, '#FFD166'); // rubber duck body
    px(10, 35, 3, 3, '#FFD166'); // duck head
    px(13, 36, 2, 1, '#F97316'); // beak

    // Right wall clock showing REAL system time (hotspot: x 176..196, y 16..36)
    const clx = 186, cly = 26;
    px(clx - 8, cly - 8, 16, 16, '#0F172A');
    px(clx - 7, cly - 7, 14, 14, '#E2E8F0');
    px(clx - 1, cly - 1, 2, 2, '#0F172A');
    const hrAng = (((state.hour % 12) + state.minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAng = (state.minute / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(clx, cly);
    ctx.lineTo(clx + Math.cos(hrAng) * 4, cly + Math.sin(hrAng) * 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(clx, cly);
    ctx.lineTo(clx + Math.cos(minAng) * 5.5, cly + Math.sin(minAng) * 5.5);
    ctx.stroke();

    // Small corkboard below clock
    px(177, 42, 18, 16, '#8D6E63');
    px(179, 44, 5, 5, '#FFE066');
    px(186, 46, 6, 5, '#A8F9FF');
    px(180, 51, 5, 4, '#FF9F1C');
    // Quiet subtle blinking desk status LED
    px(191, 54, 2, 2, state.errors > 0 ? '#FF5E7E' : '#34D399');
  }

  function drawDeskAndGear(p, t) {
    // Desk slab + shaded front
    px(10, 82, 180, 5, p.deskTop);
    px(10, 87, 180, 38, p.desk);
    px(10, 96, 180, 1, 'rgba(0,0,0,0.22)');

    // Dirty git post-it notes OR growing bonsai!
    const noteCount = Math.max(0, Math.min(6, state.dirty || 0));
    const noteColors = ['#FFE066', '#FF9F1C', '#FF5E7E', '#A8F9FF', '#C4B5FD', '#86EFAC'];
    if (noteCount > 0) {
      for (let i = 0; i < noteCount; i++) {
        px(16 + (i % 3) * 8, 66 + Math.floor(i / 3) * 7, 6, 6, noteColors[i]);
      }
    } else {
      const stages = Math.min(3, Math.floor((state.level - 1) / 2));
      px(18, 76, 12, 6, '#B45309');
      px(20, 75, 8, 2, '#D97706');
      px(23, 66 - stages * 2, 2, 10 + stages * 2, '#5C4033');
      px(16, 60 - stages * 2, 16, 7, state.theme === 'gameboy-retro' ? '#9BBC0F' : '#2EC4B6');
      px(19, 56 - stages * 2, 10, 5, state.theme === 'sakura-dawn' ? '#FF85A1' : '#80ED99');
      if (stages >= 2) px(28, 58 - stages * 2, 2, 2, '#FFD166');
    }

    // Dual monitors: vertical side + wide curved main
    const isErr = state.errors > 0;
    const screenMain = isErr ? p.monWarn : p.monGlow;
    // Vertical left monitor
    px(36, 52, 16, 26, p.monFrame);
    px(38, 54, 12, 22, p.monBg);
    px(42, 78, 4, 4, p.monFrame);
    const vShift = Math.floor(t * (state.wpm >= 15 ? 4 : 0.8)) % 14;
    for (let i = 0; i < 6; i++) {
      const ly = 56 + ((i * 3 + vShift) % 18);
      px(40, ly, 4 + ((i * 5) % 5), 1.5, i % 2 === 0 ? p.monAlt : screenMain);
    }
    // Main wide monitor
    px(54, 56, 38, 22, p.monFrame);
    px(56, 58, 34, 18, p.monBg);
    px(70, 78, 6, 4, p.monFrame);
    px(64, 81, 18, 2, p.monFrame);
    const hShift = Math.floor(t * (state.wpm >= 15 ? 6 : 1)) % 14;
    for (let i = 0; i < 5; i++) {
      const ly = 60 + ((i * 3 + hShift) % 14);
      const lw = 10 + ((i * 7 + state.wpm) % 20);
      px(58, ly, lw, 1.5, i === 0 && isErr ? '#FFFFFF' : i % 2 === 0 ? screenMain : p.monAlt);
    }
    // Monitor flames when errors >= 6
    if (state.mood === 'fire') {
      const f1 = Math.sin(t * 7) * 2;
      px(58, 50 + f1, 5, 6, '#FF5E7E');
      px(66, 47 - f1, 6, 9, '#FFB703');
      px(76, 51 + f1, 5, 5, '#FF5E7E');
    }

    // Mechanical keyboard with subtle RGB wave
    px(58, 80, 28, 3, '#334155');
    for (let i = 0; i < 6; i++) {
      const hue = (t * 60 + i * 45) % 360;
      px(60 + i * 4, 83, 3, 1, state.theme === 'gameboy-retro' ? '#9BBC0F' : `hsl(${hue}, 85%, 65%)`);
    }

    // Coffee mug + smooth steam (hotspot: x 122..136, y 68..82)
    px(124, 74, 10, 8, '#F8FAFC');
    px(134, 76, 2, 4, '#F8FAFC');
    px(125, 76, 8, 2, p.accent);
    const extraSteam = performance.now() - mugRefillAt < 2500 ? 1.8 : 1;
    for (let i = 0; i < 3; i++) {
      const pOff = (t * 10 * extraSteam + i * 3.8) % 10;
      ctx.globalAlpha = Math.max(0, 0.7 - pOff / 12);
      px(126 + i * 2 + Math.sin(t * 2 + i), 72 - pOff, 1.5, 2, '#FFFFFF');
    }
    ctx.globalAlpha = 1;

    // Detailed studio cat "Mochi" (hotspot: x 138..162, y 68..84)
    const catElapsed = (performance.now() - catAction.start) / 1000;
    const catPop = catElapsed < catAction.dur ? Math.sin((catElapsed / catAction.dur) * Math.PI) * -3 : 0;
    const breath = Math.sin(t * 1.6) * 0.4;
    const cx = 140;
    const cy = 74 + catPop + breath;
    // Curled body + calico patch
    px(cx, cy, 18, 8, p.cat);
    px(cx + 9, cy + 1, 6, 4, p.catPatch);
    // Head + ears
    px(cx - 2, cy - 3, 8, 7, p.cat);
    px(cx - 2, cy - 5, 2, 2, p.cat);
    px(cx + 3, cy - 5, 2, 2, p.catPatch);
    // Gently swaying tail
    const tailWag = Math.round(Math.sin(t * 2.4) * 2);
    px(cx + 18, cy + 3 + tailWag * 0.5, 5, 2, p.catPatch);
    if (isErr) {
      px(cx, cy, 1.5, 2, '#0B1026');
      px(cx + 3, cy, 1.5, 2, '#0B1026');
    } else if (state.mood === 'sleepy' || catPop === 0) {
      px(cx, cy + 1, 2, 1, '#0B1026');
      px(cx + 3, cy + 1, 2, 1, '#0B1026');
    }
    if (catElapsed < catAction.dur) {
      const hy = cy - 9 - catElapsed * 6;
      ctx.globalAlpha = Math.max(0, 1 - catElapsed / catAction.dur);
      px(cx + 3, hy, 2, 2, '#FF5E7E');
      px(cx + 7, hy, 2, 2, '#FF5E7E');
      px(cx + 4, hy + 2, 4, 2, '#FF5E7E');
      px(cx + 5, hy + 4, 2, 1, '#FF5E7E');
      ctx.globalAlpha = 1;
    }

    // Architect desk lamp (hotspot: x 162..188, y 42..82)
    px(172, 79, 12, 3, '#475569');
    px(178, 60, 2, 19, '#64748B');
    px(169, 48, 11, 2, '#64748B');
    px(164, 46, 13, 6, p.lamp);
    ctx.save();
    ctx.globalAlpha = state.focusLeftSec > 0 ? 0.22 : 0.13;
    ctx.fillStyle = p.lamp;
    ctx.beginPath();
    ctx.moveTo(164, 52);
    ctx.lineTo(177, 52);
    ctx.lineTo(192, 86);
    ctx.lineTo(140, 86);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCoder(p, t) {
    // Anime speed-lines on FLOW OVERDRIVE
    if (state.mood === 'flow') {
      ctx.globalAlpha = 0.24;
      for (let i = 0; i < 7; i++) {
        const lx = ((t * 140) + i * 33) % W;
        px(lx, 12 + i * 10, 26, 1, p.accent);
      }
      ctx.globalAlpha = 1;
    }

    // Focus aura ring
    if (state.focusLeftSec > 0) {
      ctx.fillStyle = 'rgba(0,245,212,0.08)';
      ctx.fillRect(88, 36, 36, 46);
    }

    // Smooth time-based motion (NO frantic frame-rate bouncing!)
    const now = performance.now();
    const actElapsed = (now - coderAction.start) / 1000;
    const isHighFive = coderAction.kind === 'highFive' && actElapsed < coderAction.dur;
    const celebrate = state.mood === 'bugSlayed';
    const typing = state.mood === 'typing' || state.mood === 'flow' || state.mood === 'fire';

    // Single smooth ease-out arc for high-five (~0.7s total, calm 4px lift)
    let bob = Math.sin(t * 2.2) * 0.7;
    if (isHighFive) {
      bob = -Math.sin((actElapsed / coderAction.dur) * Math.PI) * 4.5;
    } else if (celebrate) {
      bob = -Math.abs(Math.sin(t * 3.5)) * 4;
    } else if (typing) {
      bob = Math.sin(t * 5.2) * 0.9;
    }

    const cx = 96;
    const cy = 53 + bob;

    // Ergonomic gaming chair backrest
    px(cx - 2, 59, 20, 24, '#1E293B');
    px(cx, 61, 16, 20, '#334155');
    px(cx + 1, 56, 14, 4, '#0F172A');

    // Hoodie torso + shade + drawstrings
    px(cx, cy + 15, 18, 16, p.hoodie);
    px(cx + 12, cy + 15, 6, 16, p.hoodieDk);
    px(cx + 6, cy + 16, 1.5, 6, '#F8FAFC');
    px(cx + 10, cy + 16, 1.5, 6, '#F8FAFC');

    // Neck + shaded anime face
    px(cx + 7, cy + 12, 4, 4, p.skinDk);
    px(cx + 2, cy, 14, 13, p.skin);
    px(cx + 12, cy + 2, 4, 11, p.skinDk);
    // Warm blush cheek
    px(cx + 3, cy + 9, 3, 2, 'rgba(255,110,140,0.35)');
    px(cx + 12, cy + 9, 3, 2, 'rgba(255,110,140,0.35)');

    // Layered anime hair with highlights & bangs
    px(cx - 1, cy - 4, 20, 7, p.hair);
    px(cx - 2, cy + 1, 4, 10, p.hair);
    px(cx + 16, cy + 1, 3, 8, p.hairDk);
    px(cx + 2, cy - 7, 5, 3, p.hair);
    px(cx + 9, cy - 6, 5, 3, p.hairDk);
    px(cx + 1, cy + 2, 3, 3, p.hair);
    px(cx + 11, cy + 2, 3, 3, p.hair);
    px(cx + 3, cy - 2, 7, 2, p.hairHi); // glossy highlight strand

    // Studio headphones band + glowing earcups
    px(cx, cy - 4, 18, 2, '#0F172A');
    px(cx - 3, cy + 3, 4, 7, '#1E293B');
    px(cx - 2, cy + 5, 2, 3, p.accent);
    px(cx + 17, cy + 3, 4, 7, '#1E293B');
    px(cx + 18, cy + 5, 2, 3, p.accent);

    // Expressive eyes
    if (state.mood === 'sleepy') {
      px(cx + 4, cy + 7, 3, 1, '#0F172A');
      px(cx + 10, cy + 7, 3, 1, '#0F172A');
      const zy = 42 - ((t * 7) % 10);
      ctx.fillStyle = p.star;
      ctx.font = 'bold 7px monospace';
      ctx.fillText('z', cx + 18, zy);
      ctx.fillText('Z', cx + 23, zy - 4);
    } else if (celebrate || isHighFive) {
      // Joyful smiling arcs
      px(cx + 4, cy + 6, 3, 1.5, '#0F172A');
      px(cx + 10, cy + 6, 3, 1.5, '#0F172A');
      px(cx + 7, cy + 10, 4, 1.5, '#B91C1C');
      // High-five raised hand + sparkle ring
      px(cx - 6, cy + 5, 6, 10, p.hoodie);
      px(cx - 7, cy + 1, 5, 5, p.skin);
      if (isHighFive) {
        const ring = 3 + actElapsed * 14;
        ctx.strokeStyle = p.accent;
        ctx.globalAlpha = Math.max(0, 1 - actElapsed / coderAction.dur);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx - 5, cy + 2, ring, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (celebrate) {
        px(cx + 18, cy + 5, 6, 10, p.hoodieDk);
        px(cx + 19, cy + 1, 5, 5, p.skin);
      }
    } else if (state.mood === 'debug') {
      // Glowing amber detective visor
      px(cx + 2, cy + 5, 13, 3.5, '#FFB703');
      px(cx + 4, cy + 6, 4, 1, '#FFFFFF');
    } else {
      const blink = Math.sin(t * 0.9) > 0.985;
      px(cx + 4, cy + 6, 3, blink ? 1 : 3, '#0F172A');
      px(cx + 10, cy + 6, 3, blink ? 1 : 3, '#0F172A');
      if (!blink) {
        px(cx + 4.5, cy + 6.3, 1.2, 1.2, '#FFFFFF'); // anime eye catchlight!
        px(cx + 10.5, cy + 6.3, 1.2, 1.2, '#FFFFFF');
      }
    }

    // Smooth typing hands on keyboard + subtle sparks
    if (!celebrate && !isHighFive) {
      const h1 = typing ? Math.sin(t * 14) * 1.4 : 0;
      const h2 = typing ? -Math.sin(t * 14) * 1.4 : 0;
      px(cx - 10, cy + 24 + h1, 8, 3, p.skin);
      px(cx - 16, cy + 25 + h2, 7, 3, p.skin);
      if (typing && Math.sin(t * 19) > 0.4) {
        px(62 + Math.floor((t * 37) % 20), 77, 2, 2, p.accent);
      }
    }

    // Sweat drop on errors
    if (state.errors > 0) {
      px(cx + 16, cy + 2 + ((t * 6) % 4), 2, 4, '#60A5FA');
    }

    // Confetti shower on BUG SLAYED
    if (celebrate) {
      for (const c of confetti) {
        const y = 12 + ((c.y + t * c.speed) % 72);
        const x = (c.x + Math.sin(t * 2.5 + c.y) * 5 + W) % W;
        px(x, y, 2, 2, c.color);
      }
    }

    // Debug radar sweep
    if (state.mood === 'debug') {
      const ang = t * 2.2;
      ctx.save();
      ctx.strokeStyle = '#FFB703';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(100, 48);
      ctx.lineTo(100 + Math.cos(ang) * 46, 48 + Math.sin(ang) * 28);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMiniGame(nowMs, dt) {
    if (!game.active) return;
    const left = Math.max(0, Math.ceil((game.endAt - nowMs) / 1000));
    gameScoreEl.textContent = `BUGS ${game.score}`;
    gameTimeEl.textContent = `${left}s`;
    if (nowMs >= game.endAt) {
      game.active = false;
      game.bugs = [];
      gameBadgeEl.classList.remove('show');
      vscode.postMessage({ type: 'gameDone', score: game.score });
      return;
    }
    if (nowMs >= game.nextSpawn) {
      game.bugs.push({ x: 30 + Math.random() * 140, y: 14, vy: 18 + Math.random() * 12 });
      game.nextSpawn = nowMs + 850;
    }
    for (let i = game.bugs.length - 1; i >= 0; i--) {
      const b = game.bugs[i];
      b.y += b.vy * dt;
      px(b.x - 4, b.y - 3, 8, 6, '#FF4D6D');
      px(b.x - 5, b.y - 1, 10, 2, '#FFE066');
      px(b.x - 2, b.y - 4, 4, 2, '#0F172A');
      if (b.y > 90) game.bugs.splice(i, 1);
    }
  }

  function render(nowMs) {
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastTs) / 1000));
    lastTs = nowMs;
    lastDt = dt;
    if (!state.reducedMotion) animTime += dt;

    const p = PALETTES[state.theme] || PALETTES['tokyo-midnight'];
    ctx.clearRect(0, 0, W, H);
    drawWindowSky(p, animTime);
    drawRoom(p, animTime);
    drawDeskAndGear(p, animTime);
    drawCoder(p, animTime);
    drawMiniGame(nowMs, dt);
    requestAnimationFrame(render);
  }

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;

    if (game.active) {
      for (let i = game.bugs.length - 1; i >= 0; i--) {
        const b = game.bugs[i];
        if (Math.hypot(x - b.x, y - b.y) <= 12) {
          game.bugs.splice(i, 1);
          game.score++;
          vscode.postMessage({ type: 'bugHit' });
          return;
        }
      }
      return;
    }

    if (x >= 162 && x <= 192 && y >= 42 && y <= 84) {
      vscode.postMessage({ type: 'cycleTheme' });
    } else if (x >= 122 && x <= 138 && y >= 68 && y <= 84) {
      mugRefillAt = performance.now();
      vscode.postMessage({ type: 'brewCoffee' });
    } else if (x >= 138 && x <= 164 && y >= 66 && y <= 86) {
      catAction = { start: performance.now(), dur: 1.1 };
      vscode.postMessage({ type: 'petCat' });
    } else {
      coderAction = { kind: 'highFive', start: performance.now(), dur: 0.72 };
      vscode.postMessage({ type: 'highFive' });
    }
  });

  if (quoteRowEl) quoteRowEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (btnTheme) btnTheme.addEventListener('click', () => vscode.postMessage({ type: 'cycleTheme' }));
  if (btnMotion) btnMotion.addEventListener('click', () => vscode.postMessage({ type: 'toggleMotion' }));
  if (btnFocus) btnFocus.addEventListener('click', () => vscode.postMessage({ type: 'toggleFocus' }));
  if (btnCoffee) btnCoffee.addEventListener('click', () => { mugRefillAt = performance.now(); vscode.postMessage({ type: 'brewCoffee' }); });
  if (btnCat) btnCat.addEventListener('click', () => { catAction = { start: performance.now(), dur: 1.1 }; vscode.postMessage({ type: 'petCat' }); });
  if (btnGame) btnGame.addEventListener('click', () => {
    const now = performance.now();
    game = { active: true, endAt: now + 20000, score: 0, bugs: [], nextSpawn: now + 150 };
    gameBadgeEl.classList.add('show');
    showToast('Tap the bugs!');
  });

  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'state') {
      state = ev.data.payload;
      renderUI();
      if (state.toast) showToast(state.toast);
    }
  });

  vscode.postMessage({ type: 'ready' });
  renderUI();
  requestAnimationFrame(render);
})();
