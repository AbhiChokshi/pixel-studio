import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { QUOTES } = require('../src/quotes.js');
const {
  THEMES,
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
} = require('../src/state.js');

test('levelFromXp computes rank, xpToNext, and bounded progress', () => {
  const l1 = levelFromXp(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.rank, 'Pixel Apprentice');
  assert.equal(l1.xpToNext, 40);
  assert.equal(levelFromXp(40).level, 2);
  assert.equal(levelFromXp(160).level, 3);
  const mid = levelFromXp(100);
  assert.equal(mid.level, 2);
  assert.ok(mid.progress > 0 && mid.progress < 1);
});

test('nextTheme cycles through all 5 palettes', () => {
  let curr = THEMES[0];
  const seen = new Set([curr]);
  for (let i = 0; i < THEMES.length; i++) {
    curr = nextTheme(curr);
    seen.add(curr);
  }
  assert.equal(seen.size, 5);
  assert.equal(curr, THEMES[0]);
});

test('computeWpm prunes old keystrokes and caps spikes', () => {
  const now = 30000;
  const stamps = [1000, 2000, ...Array(20).fill(28000)];
  const { wpm, pruned } = computeWpm(stamps, now, 15000);
  assert.equal(pruned.length, 20);
  assert.equal(wpm, 16);
  assert.equal(computeWpm(Array(1000).fill(now), now, 15000).wpm, 250);
});

test('determineMood prioritizes celebration, fire, debug, errors, focus, flow, night', () => {
  assert.equal(determineMood({ celebrating: true, errors: 9 }), 'bugSlayed');
  assert.equal(determineMood({ errors: 6, debugging: true }), 'fire');
  assert.equal(determineMood({ debugging: true, focusActive: true }), 'debug');
  assert.equal(determineMood({ errors: 2, focusActive: true }), 'errors');
  assert.equal(determineMood({ focusActive: true, wpm: 80 }), 'focus');
  assert.equal(determineMood({ justSaved: true, wpm: 80 }), 'saved');
  assert.equal(determineMood({ wpm: 60 }), 'flow');
  assert.equal(determineMood({ wpm: 25 }), 'typing');
  assert.equal(determineMood({ idleSec: 200 }), 'sleepy');
  assert.equal(determineMood({ hour: 3 }), 'night');
  assert.equal(determineMood({ hour: 14 }), 'idle');
});

test('applyDiagnosticsTransition triggers BUG SLAYED celebration only on error -> 0', () => {
  assert.deepEqual(applyDiagnosticsTransition(3, 0), { celebrate: true, xpGain: 60 });
  assert.deepEqual(applyDiagnosticsTransition(3, 1), { celebrate: false, xpGain: 10 });
  assert.deepEqual(applyDiagnosticsTransition(0, 0), { celebrate: false, xpGain: 0 });
  assert.deepEqual(applyDiagnosticsTransition(1, 3), { celebrate: false, xpGain: 0 });
});

test('pickUniqueQuote never repeats recent quotes until pool exhausted', () => {
  let recent = [];
  const drawn = new Set();
  for (let i = 0; i < QUOTES.idle.length; i++) {
    const res = pickUniqueQuote(QUOTES, 'idle', recent, () => 0);
    assert.ok(!drawn.has(res.quote), `Repeated quote too early: ${res.quote}`);
    drawn.add(res.quote);
    recent = res.recent;
  }
  assert.equal(drawn.size, QUOTES.idle.length);
});

test('buildQuests, formatClock, time buckets, and post-it cap behave predictably', () => {
  const quests = buildQuests({ saves: 5, slayed: 0, peakWpm: 50, focusDone: 1, miniBugs: 2 });
  assert.equal(quests.filter((q) => q.done).length, 3);
  assert.equal(formatClock(125), '02:05');
  assert.equal(formatClock(-5), '00:00');
  assert.equal(pickTimeBucket(6), 'dawn');
  assert.equal(pickTimeBucket(12), 'day');
  assert.equal(pickTimeBucket(18), 'sunset');
  assert.equal(pickTimeBucket(23), 'night');
  assert.equal(capPostIts(-2), 0);
  assert.equal(capPostIts(15), 6);
});
