// Pure testable logic (no vscode dependency).

const THEMES = ['tokyo-midnight', 'sunset-lofi', 'sakura-dawn', 'matcha-cafe', 'gameboy-retro'];

const RANKS = [
  'Pixel Apprentice',
  'Syntax Scout',
  'Bug Hunter',
  'Commit Ronin',
  'Stack Architect',
  'Midnight Sensei',
  'Zero-Error Legend',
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

function nextTheme(current) {
  const idx = THEMES.indexOf(current);
  return THEMES[(idx + 1) % THEMES.length];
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
    justSaved = false,
    focusActive = false,
    idleSec = 0,
    hour = 12,
  } = stats;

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

// Non-repeating quote picker backed by a rolling history of recently shown lines.
function pickUniqueQuote(quotesByMood, mood, recent = [], rng = Math.random) {
  const pool = quotesByMood[mood] || quotesByMood.idle || ['Keep shipping.'];
  const allOther = Object.values(quotesByMood).flat();
  let candidates = pool.filter((q) => !recent.includes(q));
  if (candidates.length === 0) {
    candidates = allOther.filter((q) => !recent.includes(q));
  }
  if (candidates.length === 0) candidates = pool;
  const choice = candidates[Math.floor(Math.max(0, Math.min(0.999999, rng())) * candidates.length)];
  const nextRecent = [...recent.filter((q) => q !== choice), choice].slice(-20);
  return { quote: choice, recent: nextRecent };
}

function buildQuests(counters) {
  const defs = [
    { id: 'save5', label: 'Save 5 files', current: Math.min(5, counters.saves || 0), target: 5, xp: 20 },
    { id: 'slay1', label: 'Squash 1 error to zero', current: Math.min(1, counters.slayed || 0), target: 1, xp: 30 },
    { id: 'wpm45', label: 'Reach 45 WPM flow', current: Math.min(45, counters.peakWpm || 0), target: 45, xp: 25 },
    { id: 'focus1', label: 'Finish a Focus sprint', current: Math.min(1, counters.focusDone || 0), target: 1, xp: 40 },
    { id: 'bug3', label: 'Tap 5 bugs in mini-game', current: Math.min(5, counters.miniBugs || 0), target: 5, xp: 20 },
  ];
  return defs.map((q) => ({ ...q, done: q.current >= q.target }));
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
  RANKS,
  levelFromXp,
  nextTheme,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  pickUniqueQuote,
  buildQuests,
  capPostIts,
  formatClock,
};
