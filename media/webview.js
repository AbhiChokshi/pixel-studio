// Crisp 200x125 time-based 8-bit anime rooftop studio renderer (0 deps, 100% offline).
(function () {
  const vscode = acquireVsCodeApi();
  const mode = document.body.dataset.mode || 'compact';
  const isFull = mode === 'full' || mode === 'tab';
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const W = 200;
  const H = 125;

  const $ = (id) => document.getElementById(id);
  const toastEl = $('toast');
  const moodChipEl = $('moodChip');
  const gameBadgeEl = $('gameBadge');
  const gameScoreEl = $('gameScore');
  const gameTimeEl = $('gameTime');
  const xpFillEl = $('xpfill');
  const quoteRowEl = $('quoteRow');
  const quoteEl = $('quote');
  const quoteMoodEl = $('quoteMood');
  const statsEl = $('stats');
  const rankTitleEl = $('rankTitle');
  const xpMetaEl = $('xpMeta');
  const kWpmEl = $('kWpm');
  const kErrEl = $('kErr');
  const kDirtyEl = $('kDirty');
  const kCoffeeEl = $('kCoffee');
  const goalInputEl = $('goalInput');
  const eyeNudgeEl = $('eyeNudge');
  const btnEyeDone = $('btnEyeDone');
  const btnTab = $('btnTab');
  const reposEl = $('repos');
  const repoCountEl = $('repoCount');
  const heatmapEl = $('heatmap');
  const streakLabelEl = $('streakLabel');
  const questsEl = $('quests');
  const questCountEl = $('questCount');
  const badgesEl = $('badges');
  const badgeCountEl = $('badgeCount');
  const feedEl = $('feed');
  const slayStatEl = $('slayStat');
  const btnTheme = $('btnTheme');
  const btnAvatar = $('btnAvatar');
  const btnAudio = $('btnAudio');
  const btnMotion = $('btnMotion');
  const btnFocus = $('btnFocus');
  const btnGame = $('btnGame');
  const btnCoffee = $('btnCoffee');
  const btnCat = $('btnCat');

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
    mood: 'idle', timeBucket: 'night', hour: 4, minute: 45, theme: 'tokyo-midnight', avatar: 'coder',
    reducedMotion: false, showQuotes: true, wpm: 0, errors: 0, warnings: 0, dirty: 0, repos: [],
    coffees: 1, slayed: 0, commits: 0, level: 1, xp: 0, xpToNext: 40, rank: 'Pixel Apprentice',
    xpProgress: 0, streak: 0, heatmap: [], dailyGoal: '', eyeReminder: false,
    focusLeftSec: 0, focusLabel: '', quote: 'Booting pixel studio...', quests: [], achievements: [], feed: [],
  };

  let animTime = 0;
  let lastTs = performance.now();
  let lastDt = 1 / 60;
  let toastTimer = null;
  let coderAction = { kind: '', start: 0, dur: 0.72 };
  let catAction = { start: 0, dur: 1.1 };
  let mugRefillAt = 0;
  let goalDirty = false;
  let shooter = { active: false, x: 0, y: 0, nextAt: 4 };
  let game = { active: false, endAt: 0, score: 0, bugs: [], nextSpawn: 0 };

  const stars = Array.from({ length: 28 }, (_, i) => ({ x: 24 + ((i * 37) % 150), y: 12 + ((i * 19) % 42), phase: i * 1.1, big: i % 9 === 0 }));
  const raindrops = Array.from({ length: 30 }, (_, i) => ({ x: 22 + ((i * 23) % 152), y: 10 + ((i * 13) % 56), speed: 36 + (i % 4) * 11 }));
  const petals = Array.from({ length: 14 }, (_, i) => ({ x: 20 + ((i * 29) % 156), y: 8 + ((i * 11) % 56), speed: 7 + (i % 3) * 3 }));
  const dust = Array.from({ length: 8 }, (_, i) => ({ x: 142 + ((i * 11) % 34), y: 50 + ((i * 7) % 28), phase: i * 1.5 }));
  const confetti = Array.from({ length: 28 }, (_, i) => ({ x: 34 + ((i * 17) % 132), y: 12 + ((i * 13) % 50), speed: 18 + (i % 4) * 6, color: ['#00F5D4', '#FF5E7E', '#FFD166', '#38BDF8', '#A78BFA', '#34D399'][i % 6] }));
  const fireworks = Array.from({ length: 3 }, (_, i) => ({ cx: 56 + i * 44, cy: 24 + (i % 2) * 10, phase: i * 0.7, color: ['#FFD166', '#FF4D94', '#00F5D4'][i] }));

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
    moodChipEl.textContent = state.focusLeftSec > 0 ? `FOCUS ${state.focusLabel}` : state.mood.toUpperCase();
    xpFillEl.style.width = `${Math.round((state.xpProgress || 0) * 100)}%`;
    if (quoteEl) quoteEl.textContent = `"${state.quote}"`;
    if (quoteMoodEl) quoteMoodEl.textContent = state.mood.toUpperCase();
    if (quoteRowEl) quoteRowEl.classList.toggle('hidden', !state.showQuotes);
    if (btnMotion) btnMotion.textContent = isFull ? (state.reducedMotion ? '▶ Play' : '⏸ Still') : (state.reducedMotion ? '▶' : '⏸');
    if (btnFocus) {
      btnFocus.classList.toggle('active', state.focusLeftSec > 0);
      btnFocus.textContent = isFull ? (state.focusLeftSec > 0 ? `⏱ ${state.focusLabel}` : '🎯 Focus') : (state.focusLeftSec > 0 ? '⏱' : '🎯');
    }
    if (btnAvatar) {
      const avLabel = { coder: '🧑 Coder', neko: '🐱 Neko', ninja: '🥷 Ninja' }[state.avatar] || '🧑 Avatar';
      btnAvatar.textContent = avLabel;
    }
    if (statsEl) {
      const errIcon = state.errors > 0 ? `❌${state.errors}` : '✓0';
      const dirty = state.dirty > 0 ? ` ●${state.dirty}` : '';
      statsEl.textContent = `WPM ${state.wpm} ${errIcon}${dirty} LV${state.level}`;
    }
    if (rankTitleEl) rankTitleEl.textContent = `Lv.${state.level} ${state.rank}`;
    if (xpMetaEl) xpMetaEl.textContent = `${state.xp} XP · ${state.xpToNext} to next · ${state.streak || 0}d streak`;
    if (kWpmEl) kWpmEl.textContent = String(state.wpm);
    if (kErrEl) kErrEl.textContent = String(state.errors);
    if (kDirtyEl) kDirtyEl.textContent = String(state.dirty);
    if (kCoffeeEl) kCoffeeEl.textContent = String(state.coffees);
    if (slayStatEl) slayStatEl.textContent = `⚔ ${state.slayed} · 🚀 ${state.commits || 0}`;
    if (eyeNudgeEl) eyeNudgeEl.classList.toggle('show', Boolean(state.eyeReminder));
    if (goalInputEl && !goalDirty && document.activeElement !== goalInputEl) {
      goalInputEl.value = state.dailyGoal || '';
    }

    if (reposEl) {
      const list = state.repos || [];
      if (repoCountEl) repoCountEl.textContent = `${list.length} repo${list.length === 1 ? '' : 's'}`;
      reposEl.innerHTML = '';
      if (list.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'sub';
        empty.textContent = 'No git repos detected in workspace';
        reposEl.appendChild(empty);
      } else {
        for (const r of list) {
          const pill = document.createElement('span');
          pill.className = `repo-pill${r.dirty > 0 ? ' dirty' : ''}`;
          pill.textContent = `${r.name}:${r.branch}${r.dirty > 0 ? ` ●${r.dirty}` : ' ✓'}`;
          reposEl.appendChild(pill);
        }
      }
    }

    if (heatmapEl) {
      if (streakLabelEl) streakLabelEl.textContent = `${state.streak || 0}d streak`;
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
      for (const q of list) {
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
        el.title = `${a.label}${a.unlocked ? ' (Unlocked!)' : ' (Locked)'}`;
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
  }

  function drawWindowSky(p, t) {
    const wx = 26, wy = 12, ww = 148, wh = 56;
    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    grad.addColorStop(0, p.skyTop);
    grad.addColorStop(0.55, p.skyMid);
    grad.addColorStop(1, p.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);

    const mx = 146, my = 20;
    px(mx, my, 12, 12, p.moon);
    px(mx + 2, my - 2, 8, 16, p.moon);
    px(mx - 1, my + 2, 14, 8, p.moon);
    if (state.timeBucket === 'night') {
      px(mx + 4, my - 1, 9, 10, p.skyTop);
      ctx.fillStyle = 'rgba(255,243,176,0.08)';
      ctx.fillRect(mx - 6, my - 6, 24, 24);
    }

    if (state.timeBucket === 'night' || state.theme === 'tokyo-midnight') {
      for (const s of stars) {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.phase));
        px(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1, p.star);
      }
      ctx.globalAlpha = 1;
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
      px(wx + (((drift * 0.6) + 90) % (ww + 30)) - 15, 28, 16, 4, p.star);
    }

    // Commit fireworks bursting over Tokyo!
    if (state.mood === 'commit') {
      for (const fw of fireworks) {
        const r = ((t * 18 + fw.phase * 14) % 16) + 2;
        ctx.globalAlpha = Math.max(0, 1 - r / 18);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          px(fw.cx + Math.cos(a) * r, fw.cy + Math.sin(a) * r, 2, 2, fw.color);
        }
      }
      ctx.globalAlpha = 1;
    }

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
    px(124, 24, 2, 24, p.city2);
    px(122, 34, 6, 2, p.city2);
    px(120, 44, 10, 4, p.city2);
    if (Math.sin(t * 2.8) > 0) px(124, 22, 2, 2, '#FF4D6D');

    px(26, 52, 26, 16, p.city2);
    px(30, 48, 12, 5, p.neon1);
    px(32, 50, 8, 1, '#FFFFFF');
    px(142, 46, 32, 22, p.city2);
    px(148, 40, 14, 6, p.neon2);
    px(150, 42, 10, 2, '#070B1E');

    if (state.theme === 'sakura-dawn' && state.errors === 0) {
      for (const pt of petals) {
        px(wx + ((pt.x + t * 5 + Math.sin(t * 1.6 + pt.y) * 5) % ww), wy + ((pt.y + t * pt.speed) % wh), 2, 2, '#FFD6E8');
      }
    }
    if (state.errors > 0 || (window.StudioAudio && window.StudioAudio.mode() === 'rain')) {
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

    ctx.strokeStyle = p.frame;
    ctx.lineWidth = 2;
    ctx.strokeRect(wx - 1, wy - 1, ww + 2, wh + 2);
    px(76, wy, 2, wh, p.frame);
    px(126, wy, 2, wh, p.frame);
    for (let x = 28; x <= 172; x += 12) {
      const sag = Math.round(Math.sin(((x - 28) / 144) * Math.PI) * 5);
      px(x, 12 + sag, 12, 1, '#334155');
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2.1 + x * 0.2);
      px(x + 2, 13 + sag, 2, 2, x % 24 === 0 ? p.lamp : p.accent);
      ctx.globalAlpha = 1;
    }
  }

  function drawRoom(p) {
    px(0, 0, W, 12, p.wallDark);
    px(0, 12, 26, 70, p.wall);
    px(174, 12, 26, 70, p.wall);
    px(0, 68, W, 57, p.wall);
    px(22, 68, 156, 3, p.sill);

    // Shelf + books + rubber duck
    px(3, 24, 19, 3, p.shelf);
    px(4, 17, 3, 7, '#FF5E7E');
    px(8, 15, 3, 9, '#38BDF8');
    px(12, 18, 3, 6, '#FFD166');
    px(16, 16, 4, 8, '#A78BFA');
    px(3, 42, 19, 3, p.shelf);
    px(6, 37, 5, 5, '#FFD166');
    px(10, 35, 3, 3, '#FFD166');
    px(13, 36, 2, 1, '#F97316');

    // Real-time wall clock
    const clx = 186, cly = 26;
    px(clx - 8, cly - 8, 16, 16, '#0F172A');
    px(clx - 7, cly - 7, 14, 14, '#E2E8F0');
    px(clx - 1, cly - 1, 2, 2, '#0F172A');
    const hrAng = (((state.hour % 12) + state.minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAng = (state.minute / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(clx, cly); ctx.lineTo(clx + Math.cos(hrAng) * 4, cly + Math.sin(hrAng) * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(clx, cly); ctx.lineTo(clx + Math.cos(minAng) * 5.5, cly + Math.sin(minAng) * 5.5); ctx.stroke();

    // Corkboard (shifted cleanly right of lamp!)
    px(178, 42, 17, 16, '#8D6E63');
    px(180, 44, 5, 5, state.dailyGoal ? '#00F5D4' : '#FFE066');
    px(187, 46, 6, 5, '#A8F9FF');
    px(181, 51, 5, 4, '#FF9F1C');
    px(191, 54, 2, 2, state.errors > 0 ? '#FF5E7E' : '#34D399');
  }

  function drawDeskAndGear(p, t) {
    px(10, 82, 180, 5, p.deskTop);
    px(10, 87, 180, 38, p.desk);
    px(10, 96, 180, 1, 'rgba(0,0,0,0.22)');

    // Dirty git post-its OR growing level bonsai
    const noteCount = Math.max(0, Math.min(6, state.dirty || 0));
    const noteColors = ['#FFE066', '#FF9F1C', '#FF5E7E', '#A8F9FF', '#C4B5FD', '#86EFAC'];
    if (noteCount > 0) {
      for (let i = 0; i < noteCount; i++) px(16 + (i % 3) * 8, 66 + Math.floor(i / 3) * 7, 6, 6, noteColors[i]);
    } else {
      const stages = Math.min(3, Math.floor((state.level - 1) / 2));
      px(18, 76, 12, 6, '#B45309');
      px(20, 75, 8, 2, '#D97706');
      px(23, 66 - stages * 2, 2, 10 + stages * 2, '#5C4033');
      px(16, 60 - stages * 2, 16, 7, state.theme === 'gameboy-retro' ? '#9BBC0F' : '#2EC4B6');
      px(19, 56 - stages * 2, 10, 5, state.theme === 'sakura-dawn' ? '#FF85A1' : '#80ED99');
      if (stages >= 2) px(28, 58 - stages * 2, 2, 2, '#FFD166');
    }

    // Dual monitors
    const isErr = state.errors > 0;
    const screenMain = isErr ? p.monWarn : p.monGlow;
    px(36, 52, 16, 26, p.monFrame);
    px(38, 54, 12, 22, p.monBg);
    px(42, 78, 4, 4, p.monFrame);
    const vShift = Math.floor(t * (state.wpm >= 15 ? 4 : 0.8)) % 14;
    for (let i = 0; i < 6; i++) px(40, 56 + ((i * 3 + vShift) % 18), 4 + ((i * 5) % 5), 1.5, i % 2 === 0 ? p.monAlt : screenMain);

    px(54, 56, 38, 22, p.monFrame);
    px(56, 58, 34, 18, p.monBg);
    px(70, 78, 6, 4, p.monFrame);
    px(64, 81, 18, 2, p.monFrame);
    const hShift = Math.floor(t * (state.wpm >= 15 ? 6 : 1)) % 14;
    for (let i = 0; i < 5; i++) px(58, 60 + ((i * 3 + hShift) % 14), 10 + ((i * 7 + state.wpm) % 20), 1.5, i === 0 && isErr ? '#FFFFFF' : i % 2 === 0 ? screenMain : p.monAlt);
    if (state.mood === 'fire') {
      const f1 = Math.sin(t * 7) * 2;
      px(58, 50 + f1, 5, 6, '#FF5E7E'); px(66, 47 - f1, 6, 9, '#FFB703'); px(76, 51 + f1, 5, 5, '#FF5E7E');
    }

    // RGB mechanical keyboard
    px(58, 80, 28, 3, '#334155');
    for (let i = 0; i < 6; i++) px(60 + i * 4, 83, 3, 1, state.theme === 'gameboy-retro' ? '#9BBC0F' : `hsl(${(t * 60 + i * 45) % 360},85%,65%)`);

    // Coffee mug + steam
    px(124, 74, 10, 8, '#F8FAFC'); px(134, 76, 2, 4, '#F8FAFC'); px(125, 76, 8, 2, p.accent);
    const extraSteam = performance.now() - mugRefillAt < 2500 ? 1.8 : 1;
    for (let i = 0; i < 3; i++) {
      const pOff = (t * 10 * extraSteam + i * 3.8) % 10;
      ctx.globalAlpha = Math.max(0, 0.7 - pOff / 12);
      px(126 + i * 2 + Math.sin(t * 2 + i), 72 - pOff, 1.5, 2, '#FFFFFF');
    }
    ctx.globalAlpha = 1;

    // Mochi the calico cat
    const catElapsed = (performance.now() - catAction.start) / 1000;
    const catPop = catElapsed < catAction.dur ? Math.sin((catElapsed / catAction.dur) * Math.PI) * -3 : 0;
    const cx = 140, cy = 74 + catPop + Math.sin(t * 1.6) * 0.4;
    px(cx, cy, 18, 8, p.cat); px(cx + 9, cy + 1, 6, 4, p.catPatch);
    px(cx - 2, cy - 3, 8, 7, p.cat); px(cx - 2, cy - 5, 2, 2, p.cat); px(cx + 3, cy - 5, 2, 2, p.catPatch);
    px(cx + 18, cy + 3 + Math.round(Math.sin(t * 2.4) * 2) * 0.5, 5, 2, p.catPatch);
    if (isErr) { px(cx, cy, 1.5, 2, '#0B1026'); px(cx + 3, cy, 1.5, 2, '#0B1026'); }
    else { px(cx, cy + 1, 2, 1, '#0B1026'); px(cx + 3, cy + 1, 2, 1, '#0B1026'); }
    if (catElapsed < catAction.dur) {
      const hy = cy - 9 - catElapsed * 6;
      ctx.globalAlpha = Math.max(0, 1 - catElapsed / catAction.dur);
      px(cx + 3, hy, 2, 2, '#FF5E7E'); px(cx + 7, hy, 2, 2, '#FF5E7E'); px(cx + 4, hy + 2, 4, 2, '#FF5E7E'); px(cx + 5, hy + 4, 2, 1, '#FF5E7E');
      ctx.globalAlpha = 1;
    }

    // Lamp cleanly left of corkboard + floating dust motes in cone
    px(164, 79, 10, 3, '#475569');
    px(169, 60, 2, 19, '#64748B');
    px(161, 48, 9, 2, '#64748B');
    px(157, 46, 12, 6, p.lamp);
    ctx.save();
    ctx.globalAlpha = state.focusLeftSec > 0 ? 0.22 : 0.13;
    ctx.fillStyle = p.lamp;
    ctx.beginPath(); ctx.moveTo(157, 52); ctx.lineTo(169, 52); ctx.lineTo(182, 86); ctx.lineTo(136, 86); ctx.closePath(); ctx.fill();
    ctx.restore();
    for (const m of dust) {
      ctx.globalAlpha = 0.2 + 0.25 * Math.sin(t * 1.4 + m.phase);
      px(m.x + Math.sin(t * 0.8 + m.phase) * 2, m.y + Math.cos(t * 0.6 + m.phase) * 1.5, 1, 1, '#FFF8DC');
    }
    ctx.globalAlpha = 1;
  }

  function drawAvatar(p, t) {
    if (state.mood === 'flow') {
      ctx.globalAlpha = 0.24;
      for (let i = 0; i < 7; i++) px(((t * 140) + i * 33) % W, 12 + i * 10, 26, 1, p.accent);
      ctx.globalAlpha = 1;
    }
    if (state.focusLeftSec > 0) {
      ctx.fillStyle = 'rgba(0,245,212,0.08)';
      ctx.fillRect(88, 36, 36, 46);
    }

    const actElapsed = (performance.now() - coderAction.start) / 1000;
    const isHighFive = coderAction.kind === 'highFive' && actElapsed < coderAction.dur;
    const celebrate = state.mood === 'bugSlayed' || state.mood === 'commit';
    const typing = state.mood === 'typing' || state.mood === 'flow' || state.mood === 'fire';
    let bob = Math.sin(t * 2.2) * 0.7;
    if (isHighFive) bob = -Math.sin((actElapsed / coderAction.dur) * Math.PI) * 4.5;
    else if (celebrate) bob = -Math.abs(Math.sin(t * 3.5)) * 4;
    else if (typing) bob = Math.sin(t * 5.2) * 0.9;

    const cx = 96, cy = 53 + bob;
    px(cx - 2, 59, 20, 24, '#1E293B'); px(cx, 61, 16, 20, '#334155'); px(cx + 1, 56, 14, 4, '#0F172A');

    // Torso
    const isNinja = state.avatar === 'ninja';
    const isNeko = state.avatar === 'neko';
    px(cx, cy + 15, 18, 16, isNinja ? '#1E293B' : p.hoodie);
    px(cx + 12, cy + 15, 6, 16, isNinja ? '#0F172A' : p.hoodieDk);
    if (isNinja) {
      // Flowing neon scarf
      const flutter = Math.sin(t * 5) * 1.5;
      px(cx, cy + 14, 18, 3, p.accent);
      px(cx + 16, cy + 15 + flutter * 0.4, 7, 2.5, p.accent);
    } else {
      px(cx + 6, cy + 16, 1.5, 6, '#F8FAFC'); px(cx + 10, cy + 16, 1.5, 6, '#F8FAFC');
    }

    // Face
    px(cx + 7, cy + 12, 4, 4, p.skinDk);
    px(cx + 2, cy, 14, 13, isNinja ? '#1E293B' : p.skin);
    if (isNinja) px(cx + 3, cy + 4, 12, 5, p.skin); // mask opening
    else { px(cx + 12, cy + 2, 4, 11, p.skinDk); px(cx + 3, cy + 9, 3, 2, 'rgba(255,110,140,0.35)'); px(cx + 12, cy + 9, 3, 2, 'rgba(255,110,140,0.35)'); }

    // Hair / ears / hood
    px(cx - 1, cy - 4, 20, 7, isNinja ? '#0F172A' : p.hair);
    px(cx - 2, cy + 1, 4, 10, isNinja ? '#0F172A' : p.hair);
    px(cx + 16, cy + 1, 3, 8, isNinja ? '#0F172A' : p.hairDk);
    if (isNeko) {
      // Cute neko ears!
      px(cx, cy - 8, 4, 5, p.hoodie); px(cx + 1, cy - 7, 2, 3, '#FF85A1');
      px(cx + 13, cy - 8, 4, 5, p.hoodie); px(cx + 14, cy - 7, 2, 3, '#FF85A1');
    } else if (!isNinja) {
      px(cx + 2, cy - 7, 5, 3, p.hair); px(cx + 9, cy - 6, 5, 3, p.hairDk); px(cx + 3, cy - 2, 7, 2, p.hairHi);
    } else {
      // Headband emblem
      px(cx, cy - 1, 18, 2, p.accent);
    }

    // Headphones (non-ninja)
    if (!isNinja) {
      px(cx, cy - 4, 18, 2, '#0F172A');
      px(cx - 3, cy + 3, 4, 7, '#1E293B'); px(cx - 2, cy + 5, 2, 3, p.accent);
      px(cx + 17, cy + 3, 4, 7, '#1E293B'); px(cx + 18, cy + 5, 2, 3, p.accent);
    }

    // Eyes
    if (state.mood === 'sleepy') {
      px(cx + 4, cy + 7, 3, 1, '#0F172A'); px(cx + 10, cy + 7, 3, 1, '#0F172A');
      const zy = 42 - ((t * 7) % 10);
      ctx.fillStyle = p.star; ctx.font = 'bold 7px monospace'; ctx.fillText('z', cx + 18, zy); ctx.fillText('Z', cx + 23, zy - 4);
    } else if (celebrate || isHighFive) {
      px(cx + 4, cy + 6, 3, 1.5, '#0F172A'); px(cx + 10, cy + 6, 3, 1.5, '#0F172A');
      if (!isNinja) px(cx + 7, cy + 10, 4, 1.5, '#B91C1C');
      px(cx - 6, cy + 5, 6, 10, isNinja ? '#1E293B' : p.hoodie); px(cx - 7, cy + 1, 5, 5, p.skin);
      if (isHighFive) {
        ctx.strokeStyle = p.accent; ctx.globalAlpha = Math.max(0, 1 - actElapsed / coderAction.dur); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx - 5, cy + 2, 3 + actElapsed * 14, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      if (celebrate) { px(cx + 18, cy + 5, 6, 10, isNinja ? '#0F172A' : p.hoodieDk); px(cx + 19, cy + 1, 5, 5, p.skin); }
    } else if (state.mood === 'debug' || isNinja) {
      px(cx + 2, cy + 5, 13, 3.2, isNinja ? p.accent : '#FFB703'); px(cx + 4, cy + 6, 4, 1, '#FFFFFF');
    } else {
      const blink = Math.sin(t * 0.9) > 0.985;
      px(cx + 4, cy + 6, 3, blink ? 1 : 3, '#0F172A'); px(cx + 10, cy + 6, 3, blink ? 1 : 3, '#0F172A');
      if (!blink) { px(cx + 4.5, cy + 6.3, 1.2, 1.2, '#FFFFFF'); px(cx + 10.5, cy + 6.3, 1.2, 1.2, '#FFFFFF'); }
    }

    if (!celebrate && !isHighFive) {
      const h1 = typing ? Math.sin(t * 14) * 1.4 : 0;
      px(cx - 10, cy + 24 + h1, 8, 3, p.skin); px(cx - 16, cy + 25 - h1, 7, 3, p.skin);
      if (typing && Math.sin(t * 19) > 0.4) px(62 + Math.floor((t * 37) % 20), 77, 2, 2, p.accent);
    }
    if (state.errors > 0) px(cx + 16, cy + 2 + ((t * 6) % 4), 2, 4, '#60A5FA');
    if (celebrate) {
      for (const c of confetti) px((c.x + Math.sin(t * 2.5 + c.y) * 5 + W) % W, 12 + ((c.y + t * c.speed) % 72), 2, 2, c.color);
    }
    if (state.mood === 'debug') {
      const ang = t * 2.2;
      ctx.save(); ctx.strokeStyle = '#FFB703'; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(100, 48); ctx.lineTo(100 + Math.cos(ang) * 46, 48 + Math.sin(ang) * 28); ctx.stroke(); ctx.restore();
    }
  }

  function drawMiniGame(nowMs, dt) {
    if (!game.active) return;
    gameScoreEl.textContent = `BUGS ${game.score}`;
    gameTimeEl.textContent = `${Math.max(0, Math.ceil((game.endAt - nowMs) / 1000))}s`;
    if (nowMs >= game.endAt) {
      game.active = false; game.bugs = []; gameBadgeEl.classList.remove('show');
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
      px(b.x - 4, b.y - 3, 8, 6, '#FF4D6D'); px(b.x - 5, b.y - 1, 10, 2, '#FFE066'); px(b.x - 2, b.y - 4, 4, 2, '#0F172A');
      if (b.y > 90) game.bugs.splice(i, 1);
    }
  }

  function render(nowMs) {
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastTs) / 1000));
    lastTs = nowMs; lastDt = dt;
    if (!state.reducedMotion) animTime += dt;
    const p = PALETTES[state.theme] || PALETTES['tokyo-midnight'];
    ctx.clearRect(0, 0, W, H);
    drawWindowSky(p, animTime);
    drawRoom(p);
    drawDeskAndGear(p, animTime);
    drawAvatar(p, animTime);
    drawMiniGame(nowMs, dt);
    requestAnimationFrame(render);
  }

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    if (game.active) {
      for (let i = game.bugs.length - 1; i >= 0; i--) {
        if (Math.hypot(x - game.bugs[i].x, y - game.bugs[i].y) <= 12) {
          game.bugs.splice(i, 1); game.score++; vscode.postMessage({ type: 'bugHit' }); return;
        }
      }
      return;
    }
    if (x >= 156 && x <= 176 && y >= 44 && y <= 84) vscode.postMessage({ type: 'cycleTheme' });
    else if (x >= 122 && x <= 138 && y >= 68 && y <= 84) { mugRefillAt = performance.now(); vscode.postMessage({ type: 'brewCoffee' }); }
    else if (x >= 138 && x <= 162 && y >= 66 && y <= 86) { catAction = { start: performance.now(), dur: 1.1 }; vscode.postMessage({ type: 'petCat' }); }
    else { coderAction = { kind: 'highFive', start: performance.now(), dur: 0.72 }; vscode.postMessage({ type: 'highFive' }); }
  });

  function startMiniGame() {
    const now = performance.now();
    game = { active: true, endAt: now + 20000, score: 0, bugs: [], nextSpawn: now + 150 };
    if (gameBadgeEl) gameBadgeEl.classList.add('show');
    showToast('Tap the bugs!');
  }

  function cycleStudioAudio() {
    if (!window.StudioAudio) return;
    const m = window.StudioAudio.cycle();
    if (btnAudio) {
      const labels = { off: isFull ? '🔇 Sound' : '🔇', rain: isFull ? '🌧 Rain' : '🌧', lofi: isFull ? '🎵 Lo-Fi' : '🎵' };
      btnAudio.textContent = labels[m] || '🔇';
      btnAudio.classList.toggle('active', m !== 'off');
    }
    showToast(m === 'off' ? 'Sound off' : m === 'rain' ? 'Rain ambience' : 'Lo-Fi synth');
  }

  if (quoteRowEl) quoteRowEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  else if (quoteEl) quoteEl.addEventListener('click', () => vscode.postMessage({ type: 'nextQuote' }));
  if (btnTheme) btnTheme.addEventListener('click', () => vscode.postMessage({ type: 'cycleTheme' }));
  if (btnAvatar) btnAvatar.addEventListener('click', () => vscode.postMessage({ type: 'cycleAvatar' }));
  if (btnMotion) btnMotion.addEventListener('click', () => vscode.postMessage({ type: 'toggleMotion' }));
  if (btnFocus) btnFocus.addEventListener('click', () => vscode.postMessage({ type: 'toggleFocus' }));
  if (btnTab) btnTab.addEventListener('click', () => vscode.postMessage({ type: 'openTab' }));
  if (btnEyeDone) btnEyeDone.addEventListener('click', () => vscode.postMessage({ type: 'eyeDone' }));
  if (btnCoffee) btnCoffee.addEventListener('click', () => { mugRefillAt = performance.now(); vscode.postMessage({ type: 'brewCoffee' }); });
  if (btnCat) btnCat.addEventListener('click', () => { catAction = { start: performance.now(), dur: 1.1 }; vscode.postMessage({ type: 'petCat' }); });
  if (btnAudio && window.StudioAudio) btnAudio.addEventListener('click', cycleStudioAudio);
  if (btnGame) btnGame.addEventListener('click', startMiniGame);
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
