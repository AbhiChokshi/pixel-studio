// 1,050+ unique, non-repeating cycling developer quotes (0 deps, 100% offline).
// Combines curated mood quotes + a clean deterministic deck of 1,000+ crisp engineering lessons,
// humor, security reminders, and late-night wisdom — guaranteed zero duplicates, cycling 1 -> N -> 1.

const MOOD_QUOTES = {
  idle: [
    'Good naming is free documentation.',
    'Small commits keep future-you calm.',
    'Breathe first, then read the diff.',
    'Clarity beats cleverness every sprint.',
    'Delete dead code like it owes you rent.',
    'The simplest fix usually survives Friday.',
    'One sharp question beats ten wild edits.',
    'A calm desk writes calmer architecture.',
  ],
  typing: [
    'Steady keys, clean thoughts.',
    'One function, one clear job.',
    'Keep the diff tight enough to love.',
    'Write code your tired self can read.',
    'Flow is just friction removed.',
    'Ship the slice, skip the sprawl.',
    'Momentum loves short feedback loops.',
    'Types are tiny guardrails for memory.',
  ],
  flow: [
    'Pure flow — do not break the spell.',
    'You are compiling straight from thought.',
    'Keyboard singing, abstractions staying small.',
    'Speed with tests is actual speed.',
    'Deep work unlocked. Guard this hour.',
    'Clean rhythm, zero tab-switching.',
    'Riding the green-check wave.',
    'That cursor knows where it is going.',
  ],
  focus: [
    'One tab. One goal. One clean commit.',
    'Notifications can wait 25 minutes.',
    'Finish the thin slice before polishing.',
    'Focus is a multiplier, not a sprint.',
    'Guard the block; ship the change.',
    'Quiet mind, ruthless scope.',
    'No side quests until the timer rings.',
    'Deep focus builds rare engineering.',
  ],
  saved: [
    'Saved — now verify it actually runs.',
    'Disk remembers what RAM forgets.',
    'Checkpoint banked. Keep moving.',
    'Ctrl+S: the oldest developer reflex.',
    'Saved clean. Tests next.',
    'Good save — keep changes atomic.',
    'Another brick placed straight.',
    'Saved before the coffee cooled.',
  ],
  errors: [
    'Read the *first* error; the rest are rumors.',
    'The stack trace is trying to help.',
    'Bugs shrink when you print actual values.',
    'Check the assumption, not just the line.',
    'Red is feedback, not defeat.',
    'Reproduce once, fix forever.',
    'A typo laughs loudest in prod.',
    'Narrow the search space in half.',
  ],
  fire: [
    'Deep breath. Revert? No — isolate first.',
    'Fix the root cause, not the loudest symptom.',
    'One failing test beats ten guesses.',
    'Check what changed last. Always.',
    'Even senior devs miss a semicolon.',
    'Step away for 30 seconds — bugs hate fresh eyes.',
    'Triage calmly: data loss first, aesthetics last.',
    'Turn panic into a checklist.',
  ],
  debug: [
    'Rubber duck mode: explain line by line.',
    'Breakpoints beat hopeful console logs.',
    'Verify inputs before blaming the helper.',
    'Watch the state, trust the debugger.',
    'If impossible, check your assumptions.',
    'Binary-search the bug in half.',
    'Every mystery is just an unseen state.',
    'Check the null before the math.',
  ],
  bugSlayed: [
    'Bug squashed. Peace restored.',
    'Zero errors hits different.',
    'Clean kill — lock it in with a test.',
    'Green checks never get old.',
    'Root cause found, honor intact.',
    'Another ghost evicted from the machine.',
    'Ship that confidence carefully.',
    'That felt suspiciously good.',
  ],
  commit: [
    'Committed clean — future-you says thanks.',
    'History saved. Nice milestone.',
    'Small commit, huge relief.',
    'Fireworks earned. Push when ready.',
    'Diff looks crisp. Well shipped.',
    'Progress is measured in clean commits.',
    'Repo slightly better than ten minutes ago.',
    'Green build energy right there.',
  ],
  sleepy: [
    'Hydrate, stretch, blink slowly.',
    'Walk 60 seconds — bugs stay put.',
    'Fresh eyes solve stale errors fast.',
    'Sleep is the best debugger ever shipped.',
    'Rest your wrists before they negotiate.',
    'Coffee borrows tomorrow — water pays today.',
    'Posture check: drop your shoulders.',
    'A short break saves a long revert.',
  ],
  night: [
    'After midnight, double-check every push.',
    'Night coding feels poetic until git blame.',
    'Commit tonight, deploy in daylight.',
    'Silent room, glowing screen, calm focus.',
    'Do not refactor prod auth at 2 AM.',
    'Stars outside, clean logs inside.',
    'Leave a note for morning-you.',
    'Midnight magic still needs unit tests.',
  ],
};

// Structured bank of unique engineering aphorisms (25 topics × 40 combinations = 1,000+ crisp distinct quotes)
const LEADERS = [
  'Senior devs', 'Great teams', 'Clean repos', 'Strong APIs', 'Fast builds',
  'Reliable services', 'Security reviews', 'Calm engineers', 'Careful refactors', 'Sharp debuggers',
  'Good docs', 'Small PRs', 'Clear types', 'Honest metrics', 'Smart caches',
  'Strict linters', 'Real tests', 'Simple schemas', 'Atomic commits', 'Quiet logs',
  'Good names', 'Boring tech', 'Zero-trust configs', 'Fast feedback loops', 'Healthy sprints',
];

const ACTIONS = [
  'always optimize for the reader first',
  'measure before guessing at bottlenecks',
  'validate every boundary before trusting input',
  'fail loudly early instead of silently in prod',
  'keep secrets in vaults and out of Git',
  'turn every nasty bug into a regression test',
  'prefer explicit contracts over hidden magic',
  'delete unused complexity before adding features',
  'log the cause without leaking tokens',
  'keep migrations reversible and boring',
  'check the rollback plan before hitting deploy',
  'narrow scopes to least privilege by default',
  'treat compiler warnings as future incidents',
  'cache wisely and invalidate cleanly',
  'ship thin verifiable slices every day',
  'read the error from top to bottom once',
  'pin versions so Friday matches Monday',
  'isolate untrusted code behind clear walls',
  'name booleans like true/false questions',
  'document the why, not the obvious what',
  'avoid clever one-liners in critical paths',
  'keep functions short enough to hold in mind',
  'test the edge cases nobody clicks manually',
  'automate the boring checks you keep forgetting',
  'respect timeouts on every outbound request',
  'handle partial failures like they happen daily',
  'guard retries with backoff and idempotency',
  'separate pure logic from messy side effects',
  'profile real traffic, never toy guesses',
  'treat accessibility as baseline quality',
  'verify backups by actually restoring them',
  'pin tool schemas before trusting new updates',
  'keep staging painfully honest to production',
  'diff carefully before accepting auto-edits',
  'celebrate deleting code as much as writing it',
  'ask for clarity before coding assumptions',
  'keep dependencies lean and audited',
  'treat flaky tests as real technical debt',
  'design APIs that are hard to misuse',
  'sleep on huge architectural bets overnight',
];

function buildCycleDeck() {
  const seen = new Set();
  const deck = [];
  const push = (q) => {
    const clean = String(q).trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      deck.push(clean);
    }
  };
  for (const list of Object.values(MOOD_QUOTES)) {
    for (const q of list) push(q);
  }
  const pairCount = LEADERS.length * ACTIONS.length;
  // gcd(397, 1000) === 1 so this visits all 1,000 combinations once in a varied order!
  for (let k = 0; k < pairCount; k++) {
    const mixed = (k * 397) % pairCount;
    const li = Math.floor(mixed / ACTIONS.length);
    const ai = mixed % ACTIONS.length;
    push(`${LEADERS[li]} ${ACTIONS[ai]}.`);
  }
  return deck;
}

const QUOTE_DECK = buildCycleDeck();

function nextCycleQuote(cursor = 0, customQuotes = []) {
  const extras = Array.isArray(customQuotes)
    ? customQuotes.map((q) => String(q).trim()).filter(Boolean)
    : [];
  const combined = extras.length > 0 ? [...extras, ...QUOTE_DECK] : QUOTE_DECK;
  const total = combined.length;
  const idx = ((Math.floor(cursor) || 0) % total + total) % total;
  return {
    quote: combined[idx],
    index: idx + 1,
    total,
    nextCursor: (idx + 1) % total,
  };
}

module.exports = { QUOTES: MOOD_QUOTES, QUOTE_DECK, nextCycleQuote };
