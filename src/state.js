// Pure testable logic (no vscode dependency).

const THEMES = ['tokyo-midnight', 'sunset-lofi', 'sakura-dawn', 'matcha-cafe', 'gameboy-retro'];
const AVATARS = ['coder', 'neko', 'ninja'];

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
  AVATARS,
  RANKS,
  ACHIEVEMENT_DEFS,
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
  capPostIts,
  formatClock,
};
