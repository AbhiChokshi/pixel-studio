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
  pickQuote,
  capPostIts,
} = require('../src/state.js');

test('levelFromXp increases smoothly and stays bounded', () => {
  assert.equal(levelFromXp(0).level, 1);
  assert.equal(levelFromXp(0).progress, 0);
  assert.equal(levelFromXp(40).level, 2);
  assert.equal(levelFromXp(160).level, 3);
  const mid = levelFromXp(100);
  assert.equal(mid.level, 2);
  assert.ok(mid.progress > 0 && mid.progress < 1);
});

test('nextTheme cycles through all 4 palettes', () => {
  let curr = THEMES[0];
  const seen = new Set([curr]);
  for (let i = 0; i < THEMES.length; i++) {
    curr = nextTheme(curr);
    seen.add(curr);
  }
  assert.equal(seen.size, 4);
  assert.equal(curr, THEMES[0]);
});

test('computeWpm prunes old keystrokes and caps spikes', () => {
  const now = 30000;
  const stamps = [1000, 2000, ...Array(20).fill(28000)];
  const { wpm, pruned } = computeWpm(stamps, now, 15000);
  assert.equal(pruned.length, 20);
  assert.equal(wpm, 16); // (20/5) * (60000/15000) = 16
  assert.equal(computeWpm(Array(1000).fill(now), now, 15000).wpm, 250);
});

test('determineMood prioritizes celebration, fire, debug, errors, flow, night', () => {
  assert.equal(determineMood({ celebrating: true, errors: 9 }), 'bugSlayed');
  assert.equal(determineMood({ errors: 6, debugging: true }), 'fire');
  assert.equal(determineMood({ debugging: true, wpm: 80 }), 'debug');
  assert.equal(determineMood({ errors: 2, wpm: 80 }), 'errors');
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

test('time buckets, quotes, and post-it cap behave predictably', () => {
  assert.equal(pickTimeBucket(6), 'dawn');
  assert.equal(pickTimeBucket(12), 'day');
  assert.equal(pickTimeBucket(18), 'sunset');
  assert.equal(pickTimeBucket(23), 'night');
  assert.equal(capPostIts(-2), 0);
  assert.equal(capPostIts(15), 6);
  for (const mood of Object.keys(QUOTES)) {
    const q = pickQuote(QUOTES, mood, 0);
    assert.ok(typeof q === 'string' && q.length > 0);
  }
});
