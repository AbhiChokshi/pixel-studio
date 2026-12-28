// Pure testable logic (no vscode dependency).

const { SPRITE_LIST, SPRITE_CATEGORIES, getSprite } = require('./sprites');
const THEMES = ['tokyo-midnight', 'sunset-lofi', 'sakura-dawn', 'matcha-cafe', 'gameboy-retro'];
const WEATHERS = ['starry', 'rain', 'snow', 'sunny', 'sunset'];
const AVATARS = ['coder', 'neko', 'ninja'];
const CHARACTER_PRESETS = [...SPRITE_LIST.map((s) => s.id), 'custom'];
const DESK_FONTS = ['pixel', 'sans', 'serif', 'bold', 'italic'];
const DESK_STYLES = ['clean', 'neon', 'wood', 'brass', 'glass'];
const DESK_SIZES = ['sm', 'md', 'wide', 'full'];
const DESK_COLORS = ['#00F5D4', '#FDE047', '#FF4D94', '#FFFFFF', '#38BDF8', '#F97316', '#A78BFA', '#4ADE80', '#F43F5E'];

function sanitizeHexColor(val, fallback = '#00F5D4') {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

function sanitizeDeskFont(val) {
  return DESK_FONTS.includes(val) ? val : 'pixel';
}

function sanitizeDeskStyle(val) {
  return DESK_STYLES.includes(val) ? val : 'clean';
}

function sanitizeDeskSize(val) {
  return DESK_SIZES.includes(val) ? val : 'wide';
}

function shouldIgnoreSave(docPath, ignoreUntil = 0, nowMs = Date.now()) {
  if (!docPath) return true;
  const normalized = String(docPath).replace(/\\/g, '/');
  if (/\/User\/settings\.json$/i.test(normalized)) return true;
  if (nowMs < ignoreUntil && /(?:^|\/)settings\.json$/i.test(normalized)) return true;
  return false;
}
const HAIR_STYLES = ['spiky', 'bob', 'hood', 'curl', 'buzz'];
const HAIR_COLORS = ['#38BDF8', '#1E293B', '#92400E', '#F59E0B', '#EC4899', '#EF4444', '#A855F7', '#F8FAFC'];
const SKIN_TONES = ['#FFD7BA', '#F1C27D', '#E0AC69', '#C68642', '#8D5524'];
const OUTFITS = ['hoodie', 'sweater', 'jacket', 'suit', 'spider', 'super', 'bat'];
const ACCESSORIES = ['none', 'glasses', 'headphones', 'mask', 'visor'];

const DEFAULT_CHARACTER = {
  preset: 'default',
  hairStyle: 'spiky',
  hairColor: '#38BDF8',
  skinTone: '#FFD7BA',
  outfit: 'hoodie',
  accessory: 'headphones',
};

const PRESET_DEFINITIONS = {
  default: { ...DEFAULT_CHARACTER },
  spiderman: {
    preset: 'spiderman',
    hairStyle: 'spiky',
    hairColor: '#1E293B',
    skinTone: '#FFD7BA',
    outfit: 'spider',
    accessory: 'none',
  },
  superman: {
    preset: 'superman',
    hairStyle: 'curl',
    hairColor: '#1E293B',
    skinTone: '#FFD7BA',
    outfit: 'super',
    accessory: 'none',
  },
  batman: {
    preset: 'batman',
    hairStyle: 'spiky',
    hairColor: '#1E293B',
    skinTone: '#FFD7BA',
    outfit: 'bat',
    accessory: 'none',
  },
};

function sanitizeCharacter(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const preset = typeof obj.preset === 'string' && CHARACTER_PRESETS.includes(obj.preset) ? obj.preset : 'default';
  if (preset !== 'custom') {
    const entry = getSprite(preset);
    return { preset: entry.id };
  }
  return {
    preset: 'custom',
    hairStyle: HAIR_STYLES.includes(obj.hairStyle) ? obj.hairStyle : DEFAULT_CHARACTER.hairStyle,
    hairColor: HAIR_COLORS.includes(obj.hairColor) ? obj.hairColor : DEFAULT_CHARACTER.hairColor,
    skinTone: SKIN_TONES.includes(obj.skinTone) ? obj.skinTone : DEFAULT_CHARACTER.skinTone,
    outfit: OUTFITS.includes(obj.outfit) ? obj.outfit : DEFAULT_CHARACTER.outfit,
    accessory: ACCESSORIES.includes(obj.accessory) ? obj.accessory : DEFAULT_CHARACTER.accessory,
  };
}

function nextWeather(current) {
  return nextInList(WEATHERS, current);
}

function nextCharacterPreset(current) {
  return nextInList(CHARACTER_PRESETS, current);
}

function normalizeCursor(line, character, startLine, endLine, maxChars = 100, position = 'explorer') {
  const span = Math.max(1, endLine - startLine);
  const ny = Math.max(0, Math.min(1, (line - startLine) / span));
  const rawNx = Math.max(0, Math.min(1, character / Math.max(1, maxChars)));
  // When docked on the left sidebar (explorer/scm/activitybar), the editor pane sits to the RIGHT!
  const nx = position === 'panel' ? rawNx : Math.min(1, 0.58 + rawNx * 0.42);
  return { nx, ny };
}

function classifyContainerMode(width, height, isTab = false) {
  if (isTab) return 'full';
  if (width >= 380 && height <= 360) return 'wide';
  if (height >= 260) return 'tall';
  return 'compact';
}

const RANKS = [
  'Pixel Apprentice',
  'Syntax Scout',
  'Bug Hunter',
  'Commit Ronin',
  'Stack Architect',
  'Midnight Sensei',
  'Zero-Error Legend',
];

const ACHIEVEMENT_DEFS = [
  { id: 'firstSave', icon: '💾', label: 'First Save', check: (s) => (s.totalSaves || 0) >= 1 },
  { id: 'bugSlayer', icon: '⚔', label: 'Bug Slayer', check: (s) => (s.slayed || 0) >= 1 },
  { id: 'flow55', icon: '⚡', label: 'Speed Demon', check: (s) => (s.peakWpm || 0) >= 55 },
  { id: 'nightOwl', icon: '🦉', label: 'Night Owl', check: (s) => (s.nightActions || 0) >= 1 },
  { id: 'catPal', icon: '🐾', label: 'Cat Whisperer', check: (s) => (s.pets || 0) >= 10 },
  { id: 'caffeine', icon: '☕', label: 'Coffee Legend', check: (s) => (s.coffees || 0) >= 10 },
  { id: 'focusPro', icon: '🎯', label: 'Focus Master', check: (s) => (s.focusDone || 0) >= 1 },
  { id: 'shipper', icon: '🚀', label: 'Shipper', check: (s) => (s.commits || 0) >= 1 },
];

function levelFromXp(xp) {
  const safe = Math.max(0, Math.floor(xp || 0));
  const level = Math.floor(Math.sqrt(safe / 40)) + 1;
  const floorXp = 40 * (level - 1) * (level - 1);
  const nextXp = 40 * level * level;
  return {
    level,
    xp: safe,
    xpToNext: Math.max(0, nextXp - safe),
    rank: RANKS[Math.min(RANKS.length - 1, level - 1)],
    progress: Math.max(0, Math.min(1, (safe - floorXp) / Math.max(1, nextXp - floorXp))),
  };
}

function nextInList(list, current) {
  const idx = list.indexOf(current);
  return list[(idx + 1) % list.length];
}

function nextTheme(current) {
  return nextInList(THEMES, current);
}

function nextAvatar(current) {
  return nextInList(AVATARS, current);
}

function computeWpm(keystrokeTimestamps, nowMs, windowMs = 15000) {
  const cutoff = nowMs - windowMs;
  const recent = keystrokeTimestamps.filter((t) => t >= cutoff && t <= nowMs);
  const wpm = Math.round((recent.length / 5) * (60000 / windowMs));
  return { wpm: Math.min(250, wpm), pruned: recent };
}

function pickTimeBucket(hour) {
  if (hour >= 5 && hour < 9) return 'dawn';
  if (hour >= 9 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

function determineMood(stats) {
  const {
    errors = 0,
    wpm = 0,
    debugging = false,
    celebrating = false,
    commitBurst = false,
    justSaved = false,
    focusActive = false,
    idleSec = 0,
    hour = 12,
  } = stats;

  if (commitBurst) return 'commit';
  if (celebrating) return 'bugSlayed';
  if (errors >= 6) return 'fire';
  if (debugging) return 'debug';
  if (errors > 0) return 'errors';
  if (focusActive) return 'focus';
  if (justSaved) return 'saved';
  if (wpm >= 55) return 'flow';
  if (wpm >= 15) return 'typing';
  if (idleSec >= 180) return 'sleepy';
  if (hour >= 1 && hour < 5) return 'night';
  return 'idle';
}

function applyDiagnosticsTransition(prevErrors, nextErrors) {
  if (prevErrors > 0 && nextErrors === 0) {
    return { celebrate: true, xpGain: Math.min(100, prevErrors * 15 + 15) };
  }
  if (nextErrors < prevErrors) {
    return { celebrate: false, xpGain: (prevErrors - nextErrors) * 5 };
  }
  return { celebrate: false, xpGain: 0 };
}

function pickUniqueQuote(quotesByMood, mood, recent = [], customQuotes = [], rng = Math.random) {
  const basePool = quotesByMood[mood] || quotesByMood.idle || ['Keep shipping.'];
  const extras = Array.isArray(customQuotes)
    ? customQuotes.map((q) => String(q).trim()).filter(Boolean)
    : [];
  const pool = extras.length > 0 ? [...basePool, ...extras] : basePool;
  const allOther = [...Object.values(quotesByMood).flat(), ...extras];
  let candidates = pool.filter((q) => !recent.includes(q));
  if (candidates.length === 0) {
    candidates = allOther.filter((q) => !recent.includes(q));
  }
  if (candidates.length === 0) candidates = pool;
  const choice = candidates[Math.floor(Math.max(0, Math.min(0.999999, rng())) * candidates.length)];
  const nextRecent = [...recent.filter((q) => q !== choice), choice].slice(-25);
  return { quote: choice, recent: nextRecent };
}

function buildQuests(counters) {
  const defs = [
    { id: 'save5', label: 'Save 5 files', current: Math.min(5, counters.saves || 0), target: 5, xp: 20 },
    { id: 'slay1', label: 'Squash 1 error to zero', current: Math.min(1, counters.slayed || 0), target: 1, xp: 30 },
    { id: 'wpm45', label: 'Reach 45 WPM flow', current: Math.min(45, counters.peakWpm || 0), target: 45, xp: 25 },
    { id: 'focus1', label: 'Finish a Focus sprint', current: Math.min(1, counters.focusDone || 0), target: 1, xp: 40 },
    { id: 'bug3', label: 'Zap 5 bugs in mini-game', current: Math.min(5, counters.miniBugs || 0), target: 5, xp: 20 },
    { id: 'commit1', label: 'Ship 1 Git commit', current: Math.min(1, counters.commits || 0), target: 1, xp: 35 },
  ];
  return defs.map((q) => ({ ...q, done: q.current >= q.target }));
}

function evaluateAchievements(stats) {
  return ACHIEVEMENT_DEFS.map((a) => ({
    id: a.id,
    icon: a.icon,
    label: a.label,
    unlocked: Boolean(a.check(stats)),
  }));
}

function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function recordDailyXp(dailyMap, ms, delta) {
  const next = { ...(dailyMap || {}) };
  const k = dayKey(ms);
  next[k] = Math.max(0, (next[k] || 0) + Math.max(0, delta || 0));
  // Keep last 14 days only so globalState stays tiny.
  const keys = Object.keys(next).sort();
  while (keys.length > 14) {
    delete next[keys.shift()];
  }
  return next;
}

function buildHeatmap(dailyMap, nowMs, days = 7) {
  const map = dailyMap || {};
  const result = [];
  let maxXp = 10;
  for (let i = days - 1; i >= 0; i--) {
    const ms = nowMs - i * 86400000;
    const key = dayKey(ms);
    const d = new Date(ms);
    const val = map[key] || 0;
    if (val > maxXp) maxXp = val;
    result.push({
      key,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()],
      xp: val,
    });
  }
  return result.map((entry) => ({
    ...entry,
    level: entry.xp === 0 ? 0 : Math.min(4, Math.ceil((entry.xp / maxXp) * 4)),
  }));
}

function computeStreak(dailyMap, nowMs) {
  const map = dailyMap || {};
  let streak = 0;
  for (let i = 0; i < 14; i++) {
    const val = map[dayKey(nowMs - i * 86400000)] || 0;
    if (val > 0) streak++;
    else if (i > 0) break;
  }
  return streak;
}

function pushFeedEvent(feed, ts, text, xp = 0, maxItems = 7) {
  const list = Array.isArray(feed) ? [...feed] : [];
  const head = list[0];
  if (head && head.base === text) {
    const count = (head.count || 1) + 1;
    const totalXp = (head.totalXp || 0) + xp;
    list[0] = {
      ts,
      base: text,
      count,
      totalXp,
      text: `${text} ×${count}${totalXp > 0 ? ` (+${totalXp} XP)` : ''}`,
    };
    return list;
  }
  list.unshift({
    ts,
    base: text,
    count: 1,
    totalXp: xp,
    text: `${text}${xp > 0 ? ` (+${xp} XP)` : ''}`,
  });
  return list.slice(0, maxItems);
}

function capPostIts(dirtyFiles) {
  return Math.max(0, Math.min(6, Math.floor(dirtyFiles || 0)));
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

module.exports = {
  THEMES,
  WEATHERS,
  AVATARS,
  CHARACTER_PRESETS,
  SPRITE_CATEGORIES,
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
  PRESET_DEFINITIONS,
  RANKS,
  ACHIEVEMENT_DEFS,
  levelFromXp,
  nextTheme,
  nextWeather,
  nextAvatar,
  nextCharacterPreset,
  sanitizeCharacter,
  sanitizeHexColor,
  sanitizeDeskFont,
  sanitizeDeskStyle,
  sanitizeDeskSize,
  shouldIgnoreSave,
  normalizeCursor,
  classifyContainerMode,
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
  capPostIts,
  formatClock,
};
