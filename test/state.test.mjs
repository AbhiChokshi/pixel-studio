import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { QUOTES, QUOTE_DECK, nextCycleQuote } = require('../src/quotes.js');
const { SPRITE_LIST } = require('../src/sprites.js');
const {
  THEMES,
  WEATHERS,
  AVATARS,
  CHARACTER_PRESETS,
  DESK_FONTS,
  DESK_STYLES,
  DESK_SIZES,
  DESK_COLORS,
  DEFAULT_CHARACTER,
  levelFromXp,
  nextTheme,
  nextWeather,
  nextAvatar,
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

test('nextTheme cycles 5 palettes and nextAvatar cycles 3 avatars', () => {
  let curr = THEMES[0];
  const seenT = new Set([curr]);
  for (let i = 0; i < THEMES.length; i++) seenT.add((curr = nextTheme(curr)));
  assert.equal(seenT.size, 5);
  assert.equal(curr, THEMES[0]);

  let av = AVATARS[0];
  const seenA = new Set([av]);
  for (let i = 0; i < AVATARS.length; i++) seenA.add((av = nextAvatar(av)));
  assert.equal(seenA.size, 3);
  assert.equal(av, AVATARS[0]);
});

test('computeWpm prunes old keystrokes and caps spikes', () => {
  const now = 30000;
  const stamps = [1000, 2000, ...Array(20).fill(28000)];
  const { wpm, pruned } = computeWpm(stamps, now, 15000);
  assert.equal(pruned.length, 20);
  assert.equal(wpm, 16);
  assert.equal(computeWpm(Array(1000).fill(now), now, 15000).wpm, 250);
});

test('determineMood prioritizes commitBurst, celebrating, fire, debug, errors, focus, flow, night', () => {
  assert.equal(determineMood({ commitBurst: true, celebrating: true, errors: 9 }), 'commit');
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

test('applyDiagnosticsTransition triggers celebration only on error -> 0', () => {
  assert.deepEqual(applyDiagnosticsTransition(3, 0), { celebrate: true, xpGain: 60 });
  assert.deepEqual(applyDiagnosticsTransition(3, 1), { celebrate: false, xpGain: 10 });
  assert.deepEqual(applyDiagnosticsTransition(0, 0), { celebrate: false, xpGain: 0 });
  assert.deepEqual(applyDiagnosticsTransition(1, 3), { celebrate: false, xpGain: 0 });
});

test('pickUniqueQuote never repeats recent quotes and mixes customQuotes', () => {
  let recent = [];
  const drawn = new Set();
  const custom = ['Ship it cleanly!'];
  const total = QUOTES.idle.length + custom.length;
  for (let i = 0; i < total; i++) {
    const res = pickUniqueQuote(QUOTES, 'idle', recent, custom, () => 0);
    assert.ok(!drawn.has(res.quote), `Repeated quote too early: ${res.quote}`);
    drawn.add(res.quote);
    recent = res.recent;
  }
  assert.ok(drawn.has('Ship it cleanly!'));
  assert.equal(drawn.size, total);
});

test('daily XP heatmap, streak, and 14-day retention work accurately', () => {
  const now = Date.UTC(2026, 11, 27, 10, 0, 0);
  let map = {};
  map = recordDailyXp(map, now - 2 * 86400000, 30);
  map = recordDailyXp(map, now - 1 * 86400000, 60);
  map = recordDailyXp(map, now, 120);
  assert.equal(computeStreak(map, now), 3);
  const hm = buildHeatmap(map, now, 7);
  assert.equal(hm.length, 7);
  assert.equal(hm[6].level, 4);
  assert.equal(hm[0].level, 0);

  // Older than 14 days gets pruned automatically.
  for (let i = 0; i < 20; i++) map = recordDailyXp(map, now + i * 86400000, 10);
  assert.ok(Object.keys(map).length <= 14);
  assert.ok(dayKey(now).match(/^\d{4}-\d{2}-\d{2}$/));
});

test('pushFeedEvent collapses consecutive duplicates and caps length', () => {
  let feed = [];
  feed = pushFeedEvent(feed, '04:42', 'High-fived avatar', 2, 3);
  feed = pushFeedEvent(feed, '04:42', 'High-fived avatar', 2, 3);
  feed = pushFeedEvent(feed, '04:43', 'High-fived avatar', 2, 3);
  assert.equal(feed.length, 1);
  assert.equal(feed[0].text, 'High-fived avatar ×3 (+6 XP)');

  feed = pushFeedEvent(feed, '04:44', 'Saved a.js', 5, 2);
  feed = pushFeedEvent(feed, '04:45', 'Saved b.js', 5, 2);
  assert.equal(feed.length, 2);
});

test('buildQuests, evaluateAchievements, formatClock, time buckets, and post-it cap', () => {
  const quests = buildQuests({ saves: 5, slayed: 0, peakWpm: 50, focusDone: 1, miniBugs: 2, commits: 1 });
  assert.equal(quests.filter((q) => q.done).length, 4);
  const badges = evaluateAchievements({ totalSaves: 1, slayed: 1, peakWpm: 60, nightActions: 0, pets: 10, coffees: 2, focusDone: 0, commits: 1 });
  assert.equal(badges.filter((b) => b.unlocked).length, 5);
  assert.equal(formatClock(125), '02:05');
  assert.equal(formatClock(-5), '00:00');
  assert.equal(pickTimeBucket(6), 'dawn');
  assert.equal(pickTimeBucket(12), 'day');
  assert.equal(pickTimeBucket(18), 'sunset');
  assert.equal(pickTimeBucket(23), 'night');
  assert.equal(capPostIts(-2), 0);
  assert.equal(capPostIts(15), 6);
});

test('decoupled weather, character presets, cursor normalization, and container layout modes', () => {
  let w = WEATHERS[0];
  const seenW = new Set([w]);
  for (let i = 0; i < WEATHERS.length; i++) seenW.add((w = nextWeather(w)));
  assert.equal(seenW.size, 5);

  // All 36 handcrafted pixel-matrix sprites have valid dimensions & palette keys
  assert.equal(SPRITE_LIST.length, 36);
  for (const s of SPRITE_LIST) {
    assert.equal(s.rows.length, s.h, `${s.id} row count mismatch`);
    for (const row of s.rows) {
      assert.equal(row.length, s.w, `${s.id} row width mismatch`);
      for (const ch of row) {
        assert.ok(ch === '.' || Boolean(s.palette[ch]), `${s.id} missing palette key '${ch}'`);
      }
    }
  }
  for (const mustHave of ['cap', 'pikachu', 'doraemon', 'hulk', 'ironman', 'groot', 'thor', 'spiderman', 'superman', 'batman', 'tanjiro', 'itachi', 'naruto', 'modi', 'motabhai', 'baburao']) {
    assert.ok(CHARACTER_PRESETS.includes(mustHave), `Missing sprite: ${mustHave}`);
  }
  assert.equal(sanitizeCharacter({ preset: 'spiderman', outfit: 'hoodie' }).preset, 'spiderman');
  assert.equal(sanitizeCharacter({ preset: 'batman' }).preset, 'batman');
  assert.equal(sanitizeCharacter({ preset: 'modi' }).preset, 'modi');
  const custom = sanitizeCharacter({ preset: 'custom', hairStyle: 'bob', hairColor: '#EC4899', skinTone: '#C68642', outfit: 'jacket', accessory: 'glasses' });
  assert.deepEqual(custom, { preset: 'custom', hairStyle: 'bob', hairColor: '#EC4899', skinTone: '#C68642', outfit: 'jacket', accessory: 'glasses' });
  assert.equal(sanitizeCharacter({ preset: 'custom', hairColor: 'javascript:alert(1)' }).hairColor, DEFAULT_CHARACTER.hairColor);

  // Every handcrafted sprite has dynamic eyeball tracking metadata inside bounds
  for (const s of SPRITE_LIST) {
    assert.ok(s.eyes && Array.isArray(s.eyes.boxes) && s.eyes.boxes.length >= 1, `${s.id} missing eyes spec`);
    for (const b of s.eyes.boxes) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= s.w && b.y + b.h <= s.h, `${s.id} eye box out of bounds`);
    }
  }
  assert.equal(SPRITE_LIST.find((s) => s.id === 'modi')?.name, 'PM Modi Ji');

  // Desk nameplate sanitization
  assert.equal(sanitizeHexColor('#fde047'), '#fde047');
  assert.equal(sanitizeHexColor('javascript:alert(1)'), '#00F5D4');
  assert.equal(sanitizeDeskFont('serif'), 'serif');
  assert.equal(sanitizeDeskFont('comic-xss'), 'pixel');
  assert.equal(sanitizeDeskStyle('brass'), 'brass');
  assert.equal(sanitizeDeskStyle('evil'), 'clean');
  assert.equal(sanitizeDeskSize('full'), 'full');
  assert.equal(sanitizeDeskSize('huge'), 'wide');
  assert.ok(DESK_FONTS.length === 5 && DESK_STYLES.length === 5 && DESK_SIZES.length === 4 && DESK_COLORS.length >= 6);

  // Internal IDE settings.json writes (e.g. toggling motion/position) never grant XP
  assert.equal(shouldIgnoreSave('/home/user/.config/Antigravity/User/settings.json', 0, 1000), true);
  assert.equal(shouldIgnoreSave('C:\\Users\\a\\AppData\\Roaming\\Code\\User\\settings.json', 0, 1000), true);
  assert.equal(shouldIgnoreSave('/repo/.vscode/settings.json', 5000, 1000), true);
  assert.equal(shouldIgnoreSave('/repo/.vscode/settings.json', 500, 1000), false);
  assert.equal(shouldIgnoreSave('/repo/src/app.js', 5000, 1000), false);

  // 1,000+ unique cycling quotes wrapping cleanly back to #1
  assert.ok(QUOTE_DECK.length >= 1000, `Expected 1000+ unique quotes, got ${QUOTE_DECK.length}`);
  assert.equal(new Set(QUOTE_DECK).size, QUOTE_DECK.length, 'QUOTE_DECK must contain zero duplicates');
  const last = nextCycleQuote(QUOTE_DECK.length - 1);
  assert.equal(last.index, QUOTE_DECK.length);
  assert.equal(last.nextCursor, 0);
  const wrapped = nextCycleQuote(last.nextCursor);
  assert.equal(wrapped.index, 1);
  assert.equal(wrapped.quote, QUOTE_DECK[0]);

  // When docked in Explorer/sidebar, cursor always glances RIGHT toward the editor pane!
  assert.equal(normalizeCursor(15, 50, 10, 20, 100, 'panel').nx, 0.5);
  assert.ok(normalizeCursor(15, 15, 10, 20, 100, 'explorer').nx > 0.6);
  assert.deepEqual(normalizeCursor(-5, 999, 10, 20, 100, 'panel'), { nx: 1, ny: 0 });

  assert.equal(classifyContainerMode(240, 180, false), 'compact');
  assert.equal(classifyContainerMode(260, 500, false), 'tall');
  assert.equal(classifyContainerMode(680, 240, false), 'wide');
  assert.equal(classifyContainerMode(900, 700, true), 'full');
});
