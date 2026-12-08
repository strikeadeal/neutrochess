// Review screenshots for Home's reorganisation (DECISIONS §34): every moment the brief lists, at 393x852 (iPhone 14 Pro)
// with its safe-area insets (59/34 pt), normal and large text. Chromium stills at device scale 2.
// Dev-only; output goes to review/nav/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/nav-shots.mjs [--before] [--out=review/nav/after] [--only=name] [--scale=2] [--normal]
// README's docs/home.jpg: --only=12-game --normal --scale=3 --out=<dir>, then moved there.
// --before: the build from before §34 (serve it with DIST=... on BASE_URL), reached through its own controls.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { COURSES, readLine } from '../src/course.js';
import { RUNGS } from '../src/story.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const before = process.argv.includes('--before');
const out = arg('out', before ? 'review/nav/before' : 'review/nav/after');
const only = arg('only', ''), scale = Number(arg('scale', 2)), sizes = process.argv.includes('--normal') ? [false] : [false, true];
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const T0 = Date.UTC(2026, 10, 20), DAY = 864e5, now = Date.now();

// A returning player: records, puzzle progress, six Story rungs climbed, one course line learnt and due.
const recs = {};
const rec = (opp, res, n) => { for (let i = 0; i < n; i++) recs[`${opp}-${res}-${i}`] = { opp, res, color: 'w', plies: 40, at: T0 + Object.keys(recs).length * 3600e3 }; };
rec('pip', 'win', 5); rec('rosa', 'win', 1); rec('marco', 'win', 1); rec('priya', 'win', 1); rec('tomasz', 'win', 6); rec('tomasz', 'loss', 2); rec('aiko', 'win', 1); rec('ofori', 'win', 1);
const duoRecs = { d1: { w: 'Alice', b: 'Bob', res: '1-0', reason: 'checkmate', plies: 41, at: T0 }, d2: { w: 'Bob', b: 'Alice', res: '1-0', reason: 'resign', plies: 30, at: T0 + 1e6 } };
const att = Object.fromEntries(Array.from({ length: 46 }, (_, i) => [`x${i}`, [T0 + i * 3600e3, i % 7 === 3 ? 0 : 1, 1100 + i * 6]]));
const ladder = (() => { const seen = { prologue: 1 }, beaten = {}; RUNGS.forEach((r, i) => { seen[`intro:${r.id}`] = 1; if (i < 6) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; } }); ['ch0', 'ch1', 'ch2'].forEach((k) => { seen[k] = 1; }); return { beaten, seen, last: 'b' }; })();
const courses = { lines: { 'italian/giuoco': { learnt: now - 9 * DAY, box: 2, due: now - DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - 2 * DAY } } };
const RETURNING = { records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env({ att, daily: { [new Date(now - DAY).toISOString().slice(0, 10)]: 1 } }), story: env(ladder), courses: env(courses) };
const settings = (extra) => env({ sound: false, opp: 'tomasz', color: 'w', feedback: true, names: ['Alice', 'Bob'], ...extra });

// Everything in progress at once: a game, a puzzle, a Story game and a course drill.
const game = env({ id: 'g-shot', opp: 'tomasz', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null, feedback: true });
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1401, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = env({ id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } });
const storyGame = env({ id: 's-ines', mode: 'story', opp: 'ines', color: 'w', chose: 'w', fen: START, moves: ['d2d4', 'g8f6', 'c2c4'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3);
const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const course = env({ id: 'c-shot', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 6), result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  cs: { course: 'italian', line: it.lines[0].id, kind: 'drill', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } });
const ALL = { ...RETURNING, game, puzzle, 'story-game': storyGame, course };

const wait = (p, ms = 450) => p.waitForTimeout(ms);
const toHome = async (p) => { await p.click('#btn-options'); await wait(p); await p.click('#opt-home'); await wait(p, 600); };
const scrollEnd = (sel) => async (p) => { await p.locator(sel).evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 250); };
// The old build (before) and the new one (after) reach the same moments through their own controls.
const B = {
  computer: async () => {},
  duo: async (p) => { await p.click('#tab-duo'); await wait(p, 250); },
  puzzles: async (p) => { await p.click('#tab-puzzle'); await wait(p, 250); },
  story: async (p) => { await p.click('#go-story'); await wait(p, 800); },
  courses: async (p) => { await p.click('#tab-puzzle'); await wait(p, 200); await p.click('#go-courses'); await wait(p, 800); },
};
const A = {
  computer: async (p) => { await p.click('#tab-solo'); await wait(p, 250); },
  duo: async (p) => { await p.click('#tab-duo'); await wait(p, 250); },
  puzzles: async (p) => { await p.click('#tab-puzzle'); await wait(p, 250); },
  story: async (p) => { await p.click('#tab-story'); await wait(p, 250); },
  courses: async (p) => { await p.click('#tab-courses'); await wait(p, 250); },
};
const go = before ? B : A;

// [file, what is saved, how to get there]
const SHOTS = [
  ['01-first-launch', {}, async () => {}],
  ['02-no-game', { ...RETURNING, settings: settings() }, async () => {}],
  ['03-everything-in-progress', { ...ALL, settings: settings() }, toHome],
  ['04-everything-in-progress-scrolled', { ...ALL, settings: settings() }, async (p) => { await toHome(p); await scrollEnd('#home .screen-scroll')(p); }],
  ['05-computer', { ...RETURNING, settings: settings() }, go.computer],
  ['06-computer-scrolled', { ...RETURNING, settings: settings() }, async (p) => { await go.computer(p); await scrollEnd('#home .screen-scroll')(p); }],
  ['07-two-players', { ...RETURNING, settings: settings() }, go.duo],
  ['08-puzzles', { ...RETURNING, settings: settings() }, go.puzzles],
  ['09-puzzles-scrolled', { ...RETURNING, settings: settings() }, async (p) => { await go.puzzles(p); await scrollEnd('#home .screen-scroll')(p); }],
  ['10-story', { ...RETURNING, settings: settings() }, go.story],
  ['11-courses', { ...RETURNING, settings: settings() }, go.courses],
  ['12-game-in-progress-home', { ...RETURNING, game, settings: settings() }, toHome],
];

const browser = await chromium.launch();
for (const large of sizes) {
  for (const [name, seed, action] of SHOTS) {
    if (only && !name.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const items = Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
    await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
    // Large text: iOS's body text at the first accessibility size (AX1, 28 pt), which Home follows (§23).
    if (large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
    await page.goto(`${base}?debugsafe=59,34`);
    await wait(page, 1100);
    await action(page);
    const file = `${out}/393${large ? '-large' : ''}-${name}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
    await ctx.close();
    console.log(file);
  }
}
await browser.close();
