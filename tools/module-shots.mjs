// Review screenshots for Home as five modules (DECISIONS §37): first launch, Home with everything in progress, each of the
// five modules, at 393x852 (iPhone 14 Pro) with its safe-area insets (59/34 pt), normal and large text (AX1, 28 px root).
// Chromium stills at device scale 2. Dev-only; output goes to review/modules/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/module-shots.mjs [--before] [--out=review/modules/after] [--only=name] [--scale=2] [--normal]
// Shots 12-19 are the three opponents added later (DECISIONS.md#added): --only=-added --out=review/opponents.
// README home image: --polish --only=02-home-everything-in-progress --normal --out=<dir>.
// --before: the build from before §37 (serve it with DIST=... on BASE_URL). Both builds are driven by the same ids.
// --polish --tables --out=review/table-modes/after captures all six tabs and the ends of their scrolls.
// --polish adds board, sheet and Story states in WebKit. See review/polish/README.md.
import { savedGame, move, tap } from '../test/e2e/helpers.js';
import { chromium, webkit } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { COURSES, readLine } from '../src/course.js';
import { RUNGS } from '../src/story.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const polish = process.argv.includes('--polish');
const tables = process.argv.includes('--tables');
const before = process.argv.includes('--before');
const out = arg('out', polish ? 'review/polish-raw' : before ? 'review/modules/before' : 'review/modules/after');
const only = arg('only', ''), scale = Number(arg('scale', 2)), sizes = process.argv.includes('--normal') ? [false] : [false, true];
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const T0 = Date.UTC(2026, 10, 20), DAY = 864e5, now = Date.now();

// A returning player: records, puzzle progress, six Story rungs climbed, a course line learnt and due.
const recs = {};
const rec = (opp, res, n) => { for (let i = 0; i < n; i++) recs[`${opp}-${res}-${i}`] = { opp, res, color: 'w', plies: 40, at: T0 + Object.keys(recs).length * 3600e3 }; };
rec('pip', 'win', 5); rec('rosa', 'win', 1); rec('marco', 'win', 1); rec('priya', 'win', 1); rec('tomasz', 'win', 6); rec('tomasz', 'loss', 2); rec('aiko', 'win', 7); rec('aiko', 'loss', 38); rec('ofori', 'win', 1);
const duoRecs = { d1: { w: 'Steve', b: 'Bob', res: '1-0', reason: 'checkmate', plies: 41, at: T0 }, d2: { w: 'Bob', b: 'Steve', res: '1-0', reason: 'resign', plies: 30, at: T0 + 1e6 }, d3: { w: 'Steve', b: 'Bob', res: '1-0', reason: 'resign', plies: 30, at: T0 + 2e6 } };
const att = Object.fromEntries(Array.from({ length: 53 }, (_, i) => [`x${i}`, [T0 + i * 3600e3, i % 7 === 3 ? 0 : 1, 1100 + i * 6]]));
const ladder = (() => { const seen = { prologue: 1 }, beaten = {}; RUNGS.forEach((r, i) => { seen[`intro:${r.id}`] = 1; if (i < 6) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}`, ladder: RUNGS.length }; seen[`onward:${r.id}`] = 1; } }); ['ch0', 'ch1', 'ch2'].forEach((k) => { seen[k] = 1; }); return { beaten, seen, last: 'b' }; })();
const lines = {};
for (const [c, n] of [['italian', 3], ['london', 1], ['scotch', 2]]) COURSES.find((x) => x.id === c).lines.slice(0, n).forEach((l, i) => { lines[`${c}/${l.id}`] = { learnt: now - 9 * DAY, box: 2, due: i ? now + 3 * DAY : now - DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - 2 * DAY }; });
// Climbed past the long tables before the three were added: Tomasz beaten on the ten-rung ladder, Aiko next.
const fromBefore = (() => { const seen = { prologue: 1, 'ch:0': 1, 'ch:1': 1 }, beaten = {}; ['pip', 'rosa', 'marco', 'priya', 'tomasz'].forEach((id, i) => { beaten[id] = { at: i + 1, gid: `seed-${id}` }; seen[`intro:${id}`] = 1; seen[`onward:${id}`] = 1; }); seen['intro:aiko'] = 1; return { beaten, seen, last: 'b' }; })();
const RETURNING = { records: env({ games: recs }), 'duo-records': env({ games: duoRecs }), puzzles: env({ att, daily: { [new Date(now - DAY).toISOString().slice(0, 10)]: 1 } }), story: env(ladder), courses: env({ lines }) };
const settings = (extra) => env({ sound: false, opp: 'aiko', color: 'b', feedback: true, names: ['Steve', 'Bob'], pdiff: 'harder', ...extra });

// Everything in progress at once: a game, a puzzle, a Story game and a course drill.
const game = env({ id: 'g-shot', opp: 'aiko', color: 'b', chose: 'b', fen: START, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null, feedback: true });
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1418, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = env({ id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves: ['b8b6'], result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } });
const storyGame = env({ id: 's-ines', mode: 'story', opp: 'ines', color: 'w', chose: 'w', fen: START, moves: ['d2d4', 'g8f6', 'c2c4'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3);
const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const course = env({ id: 'c-shot', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 6), result: null, hints: 0, undos: 0, startedAt: T0, endedAt: null,
  cs: { course: 'italian', line: it.lines[0].id, kind: 'drill', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } });
const ALL = { ...RETURNING, game, puzzle, 'story-game': storyGame, course };

const wait = (p, ms = 450) => p.waitForTimeout(ms);
const toHome = async (p) => { await p.click('#btn-options'); await wait(p); await p.click('#opt-home'); await p.waitForSelector('#home.open'); await wait(p, 600); };
const scrollEnd = async (p) => { await p.locator('#home .screen-scroll:visible').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 250); };
const tab = (id) => async (p) => { await p.click(`#tab-${id}`); await wait(p, 300); };

// [file, what is saved, how to get there]
const SHOTS = [
  // --polish --only=takebacks --out=review/takebacks/{before,after}
  ['takebacks-setup', { ...RETURNING, settings: settings({ takebacks: false }) }, async p => { await tab('solo')(p); await scrollEnd(p); }],
  ['takebacks-game', { settings: settings({ mode: 'solo' }), game: before ? game : env({ ...JSON.parse(game).data, takebacks: false }, 7) }, async () => {}],
  ['01-first-launch', {}, async () => {}],
  ['02-home-everything-in-progress', { ...ALL, settings: settings() }, toHome],
  ['03-home-everything-in-progress-end', { ...ALL, settings: settings() }, async (p) => { await toHome(p); await scrollEnd(p); }],
  ['04-home-returning', { ...RETURNING, settings: settings() }, async () => {}],
  ['05-computer', { ...RETURNING, settings: settings() }, tab('solo')],
  ['06-computer-end', { ...RETURNING, settings: settings() }, async (p) => { await tab('solo')(p); await scrollEnd(p); }],
  ['07-two-players', { ...RETURNING, settings: settings() }, tab('duo')],
  ['08-story', { ...RETURNING, settings: settings() }, tab('story')],
  ['09-puzzles', { ...RETURNING, settings: settings() }, tab('puzzle')],
  ['10-courses', { ...RETURNING, settings: settings() }, tab('courses')],
  ['11-courses-end', { ...RETURNING, settings: settings() }, async (p) => { await tab('courses')(p); await scrollEnd(p); }],
  ...['femi', 'margit', 'joon'].map((id, i) => [`${12 + i}-added-computer-${id}`, { ...RETURNING, settings: settings({ oppAdded: id }) }, tab('solo')]),
  ['15-added-story', { ...RETURNING, settings: settings() }, tab('story')],
  ['16-added-ladder', { ...RETURNING, settings: settings() }, async (p) => { await tab('story')(p); await p.click('#go-ladder'); await wait(p, 700); }],
  ['17-added-ladder-end', { ...RETURNING, settings: settings() }, async (p) => { await tab('story')(p); await p.click('#go-ladder'); await wait(p, 700); await p.locator('#story .screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 250); }],
  ['18-added-story-card', { ...RETURNING, story: env({ ...ladder, seen: { ...ladder.seen, 'intro:margit': undefined } }), settings: settings() }, async (p) => { await tab('story')(p); await p.click('#play'); await wait(p, 900); }],
  ['19-added-story-from-before', { ...RETURNING, story: env(fromBefore), settings: settings() }, tab('story')],
  ['20-added-news-card', { ...RETURNING, story: env(fromBefore), settings: settings() }, async (p) => { await tab('story')(p); await p.click('#play'); await wait(p, 900); }],
];

if (polish) {
  const click = (...ids) => async (p) => {
    for (const id of ids) { await p.click('#' + id); await wait(p); }
  };
  const board = (extra = {}) => ({
    game: env(savedGame({ moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], ...extra })), settings: settings(),
  });
  const mate = async (p) => {
    await move(p, 'h5', 'f7');
    await p.waitForSelector('#sheet-over.open');
    await p.waitForFunction(() => document.getElementById('over-marks').textContent.includes('Accuracy'));
  };
  const win = board({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] });
  const puz = { puzzle, settings: settings({ mode: 'puzzle' }) };
  const solved = async (p) => {
    for (const uci of ['c1c8', 'c8d8', 'd8e8']) {
      await move(p, uci.slice(0, 2), uci.slice(2));
      await wait(p, 950);
    }
    await p.waitForFunction(() => /Solved/.test(document.getElementById('feedback').textContent));
  };
  const allBeaten = Object.fromEntries(RUNGS.map((r, i) => [r.id, { at: i + 1, gid: 'finished-' + i, ladder: RUNGS.length }]));
  const club = { story: env({ ...ladder, beaten: allBeaten, done: 1, seen: { ...ladder.seen, boss: 1, finale: 1, 'onward:neutro': 1 } }) };
  const mistake = board({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'],
    result: { result: '0-1', reason: 'resign' }, endedAt: now });
  SHOTS.push(
    ['21-empty', {}, click('go-records')],
    ['22-records', RETURNING, click('go-records')],
    ['23-settings', {}, click('go-settings')],
    ['24-options', board(), click('btn-options')],
    ['25-about', board(), click('btn-options', 'opt-about')],
    ['26-import', {}, async (p) => { await click('tab-solo', 'go-import')(p); await p.fill('#import-text', '1. e4 e5 2. Nf3 Nc6'); }],
    ['27-resign', board(), click('btn-resign')],
    ['28-end', {}, click('tab-duo', 'play', 'btn-resign')],
    ['29-replace', board(), async (p) => { await toHome(p); await click('next-game')(p); }],
    ['30-game', board(), (p) => tap(p, 'b1')],
    ['31-promotion', board({ moves: [], fen: 'k7/7P/8/8/8/8/8/K7 w - - 0 1' }), (p) => move(p, 'h7', 'h8')],
    ['32-hint', board(), async (p) => { await click('btn-hint')(p); await p.waitForSelector('#arrows line', { state: 'attached' }); }],
    ['33-feedback', board({ feedback: true }), (p) => p.waitForSelector('#feedback b')],
    ['34-result', win, mate],
    ['35-report', win, async (p) => { await mate(p); await click('over-review')(p); }],
    ['36-review', win, async (p) => { await mate(p); await click('over-review', 'report-start')(p); }],
    ['37-final', win, async (p) => { await mate(p); await click('over-board')(p); }],
    ['38-course', RETURNING, click('tab-courses', 'course-list button')],
    ['39-drill', { course, settings: settings({ mode: 'course' }) }, async () => {}],
    ['40-puzzle', puz, click('btn-hint', 'btn-hint', 'btn-hint')],
    ['41-solved', puz, solved],
    ['42-prologue', {}, click('tab-story', 'play')],
    ['43-plan', board(), async (p) => { await click('btn-plan')(p); await move(p, 'b1', 'c3'); }],
    ['44-lesson', {}, click('tab-courses', 'play')],
    ['45-duo', {}, click('tab-duo', 'play')],
    ['46-story-game', { 'story-game': storyGame, settings: settings({ mode: 'story' }) }, async () => {}],
    ['47-challenge', RETURNING, click('tab-story', 'story-room [data-rung="margit"]')],
    ['48-boss', club, click('tab-story', 'go-ladder', 'story-body [data-rung="neutro"]')],
    ['49-finished-ladder', club, async (p) => {
      await click('tab-story', 'go-ladder')(p);
      await p.locator('#story .screen-scroll').evaluate((e) => { e.scrollTop = 0; });
    }],
    ['50-try-again', mistake, async (p) => {
      await p.click('#continue-game');
      await p.waitForSelector('#moves .san[data-ply="5"] .mk');
      await p.click('#moves .san[data-ply="5"]');
      await p.click('#btn-try');
    }],
  );
}

const browser = await (polish ? webkit : chromium).launch();
for (const large of sizes) {
  for (const [name, seed, action] of SHOTS) {
    // Select by name so adding examples cannot remove other tabs from the review.
    if (polish && /-added-(computer|story$)/.test(name)) continue;
    if (tables && !/^(01-|05-|07-|08-|09-|10-|takebacks-setup)/.test(name)) continue;
    if (only && !name.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const items = Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
    await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
    if (large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
    await page.goto(`${base}?debugsafe=59,34`);
    await wait(page, 1100);
    await action(page);
    if (polish) await wait(page, 500);
    const file = `${out}/393${large ? '-large' : ''}-${name}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: polish ? 94 : 82 });
    if (tables && name !== 'takebacks-setup') {
      const sc = page.locator('#home .screen-scroll');
      const distance = await sc.evaluate(el => el.scrollHeight - el.clientHeight);
      if (distance > 1) {
        const stops = Math.ceil(distance / (await sc.evaluate(el => el.clientHeight) - 24));
        for (let i = 1; i <= stops; i++) {
          await sc.evaluate((el, pos) => { el.scrollTop = pos; }, distance * i / stops);
          await wait(page, 250);
          const part = i === stops ? 'end' : 'part-' + (i + 1);
          await page.screenshot({ path: file.replace('.jpg', '-' + part + '.jpg'), type: 'jpeg', quality: 94 });
        }
      }
    }
    await ctx.close();
    console.log(file);
  }
}
await browser.close();
