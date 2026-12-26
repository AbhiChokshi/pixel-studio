// Shared pure logic (no vscode import) so it runs in both the extension and node --test.

const THEMES = ['tokyo-midnight', 'sunset-lofi', 'sakura-dawn', 'gameboy-retro'];

function levelFromXp(xp) {
  const safe = Math.max(0, Math.floor(xp || 0));
  const level = Math.floor(Math.sqrt(safe / 40)) + 1;
  const floorXp = 40 * (level - 1) * (level - 1);
  const nextXp = 40 * level * level;
  return {
    level,
    xp: safe,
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
  // Standard 5 chars/word scaled to 60s.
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
    idleSec = 0,
    hour = 12,
  } = stats;

  if (celebrating) return 'bugSlayed';
  if (errors >= 6) return 'fire';
  if (debugging) return 'debug';
  if (errors > 0) return 'errors';
  if (justSaved) return 'saved';
  if (wpm >= 55) return 'flow';
  if (wpm >= 15) return 'typing';
  if (idleSec >= 180) return 'sleepy';
  if (hour >= 1 && hour < 5) return 'night';
  return 'idle';
}

function applyDiagnosticsTransition(prevErrors, nextErrors) {
  // Celebrate when clearing at least one real error all the way down to zero!
  if (prevErrors > 0 && nextErrors === 0) {
    return { celebrate: true, xpGain: Math.min(100, prevErrors * 15 + 15) };
  }
  if (nextErrors < prevErrors) {
    return { celebrate: false, xpGain: (prevErrors - nextErrors) * 5 };
  }
  return { celebrate: false, xpGain: 0 };
}

function pickQuote(quotesByMood, mood, seed = 0) {
  const pool = quotesByMood[mood] || quotesByMood.idle || ['Keep shipping.'];
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  return pool[idx];
}

function capPostIts(dirtyFiles) {
  return Math.max(0, Math.min(6, Math.floor(dirtyFiles || 0)));
}

module.exports = {
  THEMES,
  levelFromXp,
  nextTheme,
  computeWpm,
  pickTimeBucket,
  determineMood,
  applyDiagnosticsTransition,
  pickQuote,
  capPostIts,
};
