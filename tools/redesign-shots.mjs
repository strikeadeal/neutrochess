// The redesign's captures (DECISIONS.md#look): every screen, sheet and state from the same seeded saves, before and after,
// at 393x852 (iPhone 14 Pro) with its 59/34 pt insets, default and large text (28 px root). Dev-only.
//   node tools/build.mjs && node tools/serve.mjs 4300 &
//   BASE_URL=http://localhost:4300/neutrochess/ BROWSER=webkit node tools/redesign-shots.mjs --out=review/redesign/after
//     [--only=home,duo] [--text=default|large] [--scale=1] [--theme=walnut] [--size=375x667] [--safe=20,0]
import * as playwright from 'playwright';
import { mkdirSync } from 'node:fs';
import { RUNGS } from '../src/story.js';
import { COURSES, readLine } from '../src/course.js';
import { coachHistory } from '../test/fixtures/coached-games.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const out = arg('out', 'review/redesign/after'), only = arg('only', ''), base = process.env.BASE_URL || 'http://localhost:4300/neutrochess/';
const scale = Number(arg('scale', 2)), text = arg('text', 'both'), theme = arg('theme', 'sage'), safe = arg('safe', '59,34'), workers = Number(arg('workers', 3));
const [width, height] = arg('size', '393x852').split('x').map(Number);
mkdirSync(out, { recursive: true });

export const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', now = Date.now(), DAY = 864e5, uci = (s) => s.split(' ');
const game = (x) => ({ id: 'g-shot', opp: 'marco', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: now, endedAt: null, feedback: true, evalBar: false, ...x });
const settings = (x) => env({ sound: false, opp: 'marco', color: 'w', feedback: true, evalBar: false, names: ['Alice', 'Bob'], theme, ...x });
// Two captures each, a check answered, and a last move of yours to rate.
export const LIVE = uci('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 d7d5 e4d5 f6d5 g5f7 e8f7 d1f3 f7e6 b1c3 c6e7 d2d3 c7c6');
const OPERA = uci('e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8');
const LOST = uci('e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4b5 a7a6 b5c3 f8c5 f1c4 d7d6 a2a3 c6e5 c4b3 f6g4 d1e2 e5d3 c2d3 g4f2 h1f1 c8g4 e2f2 c5f2');
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: uci('b8b6 c1c8 f6d8 c8d8 a4e8 d8e8'), rating: 1218, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const puzzle = (moves = ['b8b6'], x = {}) => env({ id: 'pz-shot', mode: 'puzzle', color: 'w', fen: P.fen, moves, result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
  pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 3, fb: null, ...x } });
const progress = (n, unseen = [], x = {}) => {
  const beaten = {}, seen = { prologue: 1 };
  RUNGS.forEach((r, i) => { if (i <= n) { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; } if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}`, ladder: RUNGS.length }; seen[`onward:${r.id}`] = 1; } });
  if (n >= RUNGS.length - 1) seen.boss = 1;
  for (const k of unseen) delete seen[k];
  return env({ beaten, seen, last: 'b', ...x });
};
const storyGame = (opp, moves) => env({ ...game({ id: `s-${opp}`, opp, moves, feedback: false }), mode: 'story' }, ['femi', 'margit', 'joon'].includes(opp) ? 5 : 3);
const coachGame = (x = {}) => env({ ...game({ id: 'k-shot', opp: 'bea', moves: uci('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7') }), mode: 'coach', plays: 'marco', hi: 'Good to see you again.', said: {}, slips: [], stop: null, focus: null, eased: null, ...x }, 8);
const duoGame = (x = {}) => env({ ...game({ id: 'd-shot', moves: LIVE, feedback: false }), mode: 'duo', players: { w: 'Alice', b: 'Bob' }, hintsBy: [0, 0], undosBy: [0, 0], ...x }, 2);
const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const recs = {}; uci('pip pip rosa marco priya tomasz').forEach((opp, i) => { recs[`w${i}`] = { opp, res: 'win', color: 'w', plies: 40, at: now - (20 - i) * DAY }; });
recs.l0 = { opp: 'marco', res: 'loss', color: 'w', plies: 40, at: now - DAY }; recs.l1 = { opp: 'aiko', res: 'loss', color: 'b', plies: 50, at: now - 2 * DAY };
recs.d0 = { res: 'win', side: 'w', duo: true, white: 'Alice', black: 'Bob', plies: 61, at: now - 3 * DAY };
const lines = {};
for (const [c, n] of [['italian', 3], ['london', 2]]) COURSES.find((x) => x.id === c).lines.slice(0, n).forEach((l) => { lines[`${c}/${l.id}`] = { learnt: now - 9 * DAY, box: 2, due: now - DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - 2 * DAY }; });
const att = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`x${i}`, [now - (20 - i) * 36e5, i % 5 === 3 ? 0 : 1, 1050 + i * 20]]));
const past = { games: Object.fromEntries([
  game({ id: 'h1', opp: 'marco', moves: OPERA, result: { result: '1-0', reason: 'checkmate' }, endedAt: now - 2 * DAY }),
  game({ id: 'h2', opp: 'aiko', color: 'w', moves: LOST, result: { result: '0-1', reason: 'checkmate' }, endedAt: now - 3 * DAY })].map((g) => [g.id, { at: g.endedAt, g }])) };
const CLUB = { records: env({ games: recs }), courses: env({ lines }), story: progress(6), puzzles: env({ att, daily: {} }), settings: settings(), history: env(past) };
export const BUSY = {
  ...CLUB, game: env(game({ moves: LIVE })), puzzle: puzzle(), 'coach-game': coachGame(),
  'story-game': storyGame('margit', uci('e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5')),
  course: env({ id: 'c-shot', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 6), result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
    cs: { course: 'italian', line: it.lines[0].id, kind: 'learn', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } }),
};
const wait = (p, ms = 450) => p.waitForTimeout(ms);
export const tap = async (p, name) => p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).click();
const move = async (p, a, b) => { await tap(p, a); await tap(p, b); };
const home = async (p) => { if (!await p.locator('#home.open').count()) { await p.click('#btn-options'); await wait(p); await p.click('#opt-home'); await p.waitForSelector('#home.open'); } await wait(p, 900); };
const tab = (t) => async (p) => { await home(p); await p.click(`#tab-${t}`); await wait(p); };
const end = (sel) => async (p) => { await p.locator(sel).evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 250); };
const then = (...f) => async (p) => { for (const x of f) typeof x === 'string' ? (await p.click(x), await wait(p, 600)) : await x(p); };
const verdict = async (p) => { await p.waitForSelector('#feedback .kdot', { timeout: 60000 }); await wait(p, 300); };
const open = async (p) => { if (await p.locator('#home.open').count()) await p.click('#continue-game'); await wait(p, 900); };
const slip = async (p) => { await open(p); await p.waitForSelector('#moves .k-blunder, #moves .k-mistake, #moves .k-miss', { timeout: 30000 }); await wait(p, 900); await p.locator('#moves .san:has(.k-blunder), #moves .san:has(.k-mistake), #moves .san:has(.k-miss)').first().click(); await wait(p, 1200); };
const player = (p) => p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 30000 });
const accuracy = async (p) => { await p.waitForSelector('#sheet-over.open', { timeout: 20000 }); await p.waitForFunction(() => /ccuracy/.test(document.querySelector('#over-marks').textContent + document.querySelector('#over-stats').textContent), null, { timeout: 120000 }).catch(() => {}); await wait(p, 900); };
const win = then((p) => move(p, 'd1', 'd8'), accuracy);
const said = async (p, n) => { await p.waitForFunction((k) => { const g = window.__nc.coach(); return g.said[k] && (g.stopped || g.moves.length > k); }, n, { timeout: 60000 }); await wait(p, 900); };
const cards = (n) => async (p) => { for (let i = 0; i < n; i++) { await p.click('#beat-next'); await wait(p, 420); } };
const course = (id) => async (p) => { await tab('courses')(p); await p.click(`#course-setup [data-course="${id}"]`); await wait(p, 600); };
const lesson = async (p) => { await tab('courses')(p); await p.locator('#middlegame-list button').first().click(); await wait(p, 600); await p.click('#courses-play'); await wait(p, 1300); };
const right = (n) => async (p) => { // your moves from the line, n of them
  for (let i = 0; i < n; i++) {
    await p.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state));
    const c = await p.evaluate(() => window.__nc.course()); if (c.done) return;
    const u = c.uci[c.moves.length]; await move(p, u.slice(0, 2), u.slice(2, 4)); await wait(p, 150);
  }
  await wait(p, 900);
};
const seedGame = (moves, x = {}, more = {}) => ({ ...CLUB, ...more, game: env(game({ moves, ...x })) });
const over = (moves, result, x = {}) => seedGame(moves, { result, endedAt: now - 6e4, ...x });
const story = (opp, n, unseen, x) => ({ ...CLUB, settings: settings({ mode: 'story' }), story: progress(n, unseen, x), 'story-game': storyGame(opp, uci('e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6').slice(0, opp === 'neutro' ? 6 : 10)) });
const won = async (p) => { await player(p); await p.evaluate(() => window.__nc.endStory('win')); await wait(p, 1900); };
const FRIED = { color: 'b', chose: 'b', moves: uci('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5') };
const coached = (x) => ({ ...CLUB, settings: settings({ mode: 'coach', withCoach: true }), 'coach-game': coachGame(x) });
const weak = { ...CLUB, settings: settings({ withCoach: true, oppAdded: 'marco', color: 'b' }), 'coach-history': env(coachHistory('weak')), coach: env({ at: 'marco', last: { id: 'made-up-1', res: 'loss', plays: 'marco', from: 'marco' } }) };
const sheet = (id) => then('#btn-options', `#${id}`);

// [file, saves, what to do once it's open]
const SHOTS = [
  ['01-home-first', {}, async (p) => wait(p, 900)],
  ['02-home-busy', BUSY, home],
  ['03-home-busy-end', BUSY, then(home, end('#home .screen-scroll'))],
  ['04-computer', CLUB, tab('solo')],
  ['05-computer-end', CLUB, then(tab('solo'), end('#home .screen-scroll'))],
  ['06-computer-bea', weak, then(tab('solo'), '.coach-card')],
  ['07-duo', CLUB, tab('duo')],
  ['08-story', CLUB, tab('story')],
  ['09-puzzles', { ...CLUB, puzzle: puzzle(), settings: settings({ theme }) }, tab('puzzle')],
  ['10-courses', CLUB, tab('courses')],
  ['11-records', CLUB, then(home, '#go-records')],
  ['12-records-end', CLUB, then(home, '#go-records', end('#records-body'))],
  ['13-settings', CLUB, then(home, '#go-settings')],
  ['14-ladder', CLUB, then(tab('story'), '#go-ladder')],
  ['15-ladder-top', { ...CLUB, story: progress(13, [], { done: 1 }) }, then(tab('story'), '#go-ladder', async (p) => { await p.evaluate(() => { document.getElementById('story-body').scrollTop = 0; }); await wait(p, 250); })],
  ['16-course', CLUB, course('italian')],
  ['17-course-info', CLUB, then(course('italian'), '#course-info')],
  ['18-plans', CLUB, then(tab('courses'), async (p) => { await p.locator('#middlegame-list button').first().click(); await wait(p, 600); })],
  ['20-game-start', { ...CLUB, settings: settings({ feedback: false }) }, then(tab('solo'), '#play', async (p) => wait(p, 1000))],
  ['21-game', seedGame(LIVE), verdict],
  ['22-game-selected', seedGame(LIVE), then(verdict, (p) => tap(p, 'f3'))],
  ['23-game-eval', seedGame(LIVE, { evalBar: true }), then(verdict, (p) => wait(p, 2500))],
  ['24-game-check', seedGame(uci('e2e4 e7e5 f1c4 d7d6 d1h5 g8f6 h5f7'), { color: 'b', chose: 'b' }), async (p) => wait(p, 1500)],
  ['25-promotion', seedGame([], { fen: '7k/P7/8/8/8/8/6K1/8 w - - 0 1', feedback: false }), async (p) => { await wait(p); await move(p, 'a7', 'a8'); await wait(p); }],
  ['26-plan', seedGame(LIVE), async (p) => { await verdict(p); await p.click('#btn-plan'); await wait(p); await tap(p, 'e6'); await wait(p, 300); await move(p, 'f3', 'f7'); await wait(p); }],
  ['27-hint', seedGame(LIVE), async (p) => { await verdict(p); await p.click('#btn-hint'); await wait(p, 2500); }],
  ['28-takeback-off', seedGame(LIVE, { takebacks: false, feedback: false }), async (p) => wait(p, 900)],
  ['30-options', seedGame(LIVE), then(verdict, '#btn-options')],
  ['31-options-end', seedGame(LIVE), then(verdict, '#btn-options', end('#sheet-options'))],
  ['32-resign', seedGame(LIVE), then(verdict, '#btn-resign')],
  ['33-new-game', seedGame(LIVE), then(tab('solo'), '#play')],
  ['34-about', seedGame(LIVE), then(verdict, sheet('opt-about'))],
  ['35-import', CLUB, then(tab('solo'), end('#home .screen-scroll'), '#go-import')],
  ['36-import-read', CLUB, then(tab('solo'), end('#home .screen-scroll'), '#go-import', async (p) => { await p.fill('#import-text', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4'); await wait(p, 900); })],
  ['40-win', seedGame(OPERA.slice(0, -1).concat('d7b8')), win],
  ['41-loss', seedGame(LOST.slice(0, 24)), async (p) => { await wait(p); await p.click('#btn-resign'); await wait(p); await p.click('#resign-confirm'); await accuracy(p); }],
  ['42-result-board', seedGame(OPERA), then(win, '#over-board')],
  ['43-report', seedGame(OPERA), then(win, '#over-board', sheet('opt-report'))],
  ['44-review', seedGame(OPERA), then(win, '#over-review', async (p) => wait(p, 900))],
  ['45-review-move', over(LOST, { result: '0-1', reason: 'checkmate' }), slip],
  ['46-try-again', over(LOST, { result: '0-1', reason: 'checkmate' }), then(slip, '#btn-try', async (p) => wait(p, 900))],
  ['50-duo-game', { ...CLUB, settings: settings({ mode: 'duo' }), 'game': duoGame() }, async (p) => wait(p, 900)],
  ['51-duo-end', { ...CLUB, settings: settings({ mode: 'duo' }), 'game': duoGame() }, async (p) => { await wait(p, 900); await p.click('#btn-resign'); await wait(p); }],
  ['52-duo-result', { ...CLUB, settings: settings({ mode: 'duo' }), 'game': duoGame() }, async (p) => { await wait(p, 900); await p.click('#btn-resign'); await wait(p); await p.click('#end-resign-b'); await accuracy(p); }],
  ['60-puzzle', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => wait(p, 600)],
  ['61-puzzle-solving', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 600); await move(p, 'c1', 'c8'); await wait(p, 1400); }],
  ['62-puzzle-miss', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 600); await move(p, 'a6', 'b7'); await wait(p, 350); }],
  ['63-puzzle-solved', { ...CLUB, puzzle: puzzle(), settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 600); await move(p, 'c1', 'c8'); await wait(p, 1400); await move(p, 'c8', 'd8'); await wait(p, 1400); await move(p, 'd8', 'e8'); await wait(p, 1200); }],
  ['64-puzzle-skip', { ...CLUB, puzzle: puzzle(['b8b6'], { help: 1 }), settings: settings({ mode: 'puzzle' }) }, async (p) => { await wait(p, 600); await p.click('#btn-next'); await wait(p); }],
  ['70-learn', CLUB, then(course('caro'), async (p) => { await p.click('#courses-play'); await wait(p, 900); await right(3)(p); })],
  ['71-learn-note', CLUB, then(course('caro'), async (p) => { await p.click('#courses-play'); await wait(p, 900); await right(3)(p); await p.click('#read-note'); await wait(p, 600); })],
  ['72-drill-miss', CLUB, then(course('italian'), async (p) => { await p.click('#courses-play'); await wait(p, 900); await right(4)(p); await move(p, 'd2', 'd3'); await wait(p, 350); })],
  ['73-line-done', CLUB, then(course('italian'), async (p) => { await p.click('#courses-play'); await wait(p, 900); await right(30)(p); await wait(p, 900); })],
  ['74-plan', CLUB, lesson],
  ['75-plan-choose', CLUB, then(lesson, (p) => move(p, 'g2', 'g3'), '#btn-next', '[data-option="1"]')], // one wrong choice made
  ['76-plan-solved', CLUB, then(lesson, (p) => move(p, 'g2', 'g3'), '#btn-next', '[data-option="0"]')],
  ['80-story-game', story('ines', 9), async (p) => wait(p, 1500)],
  ['81-story-intro', { ...CLUB, story: progress(9, ['intro:ines']) }, then(tab('story'), '#go-ladder', '#story-play')],
  ['82-story-challenge', { ...CLUB, story: progress(9) }, then(tab('story'), '#go-ladder', '#story-body [data-rung="ines"]')],
  ['83-story-win', story('ines', 9), won],
  ['84-story-onward', story('ines', 9, ['intro:ofori']), then(won, '#over-rematch')],
  ['85-story-boss', { ...CLUB, story: progress(12, ['boss']) }, then(tab('story'), '#go-ladder', '#story-play')],
  ['86-story-boss-game', story('neutro', 12), async (p) => { await player(p); await wait(p, 900); }],
  ['87-story-finale', story('neutro', 12), then(won, '#over-rematch', cards(1))],
  ['88-story-first', {}, then(tab('story'), async (p) => { await p.click('#play'); await wait(p, 900); })],
  ['90-coach', coached(FRIED), async (p) => { await wait(p, 900); await move(p, 'h7', 'h6'); await said(p, 8); }],
  ['91-coach-show', coached(FRIED), async (p) => { await wait(p, 900); await move(p, 'h7', 'h6'); await said(p, 8); await p.click('#coach-show'); await wait(p, 3600); await tap(p, 'a4'); await wait(p, 400); }],
  ['92-coach-more', coached({ fen: '3r1r2/ppp3k1/6np/2b2p2/2P2N2/2P2P2/PP1B3P/RN1K4 w - - 2 23', moves: [], from: { by: 'fen', ply: 0 } }), async (p) => { await wait(p, 900); await move(p, 'b2', 'b4'); await said(p, 1); await p.click('#coach-show'); await wait(p, 2700); await p.click('#coach-more'); await wait(p, 600); }],
  ['93-coach-over', coached({ moves: LOST.slice(0, 24) }), async (p) => { await wait(p, 900); await p.click('#btn-resign'); await wait(p); await p.locator('.sheet.open button', { hasText: /^Resign/ }).first().click(); await p.waitForSelector('#sheet-over.open'); await wait(p, 6000); }],
  ['94-habits', weak, then(tab('solo'), '.coach-card', '#plate-habits')],
];

const browser = await playwright[process.env.BROWSER || 'chromium'].launch();
const jobs = [false, true].filter((l) => text === 'both' || (text === 'large') === l)
  .flatMap((large) => SHOTS.filter(([n]) => !only || only.split(',').some((o) => n.includes(o))).map((s) => [large, ...s]));
const worker = async () => {
  for (let j; (j = jobs.shift());) {
    const [large, name, seed, act] = j;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), page = await ctx.newPage();
    page.on('pageerror', (e) => { if (!/waiting/.test(e.message)) { console.log('ERROR', name, e.message); process.exitCode = 1; } }); // the update check has no service worker here
    const items = Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
    await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
    // Large text is in the page from the start, as on the phone: Chromium doesn't re-run container queries for a style added later.
    if (large) await page.route((u) => u.pathname.endsWith('/neutrochess/'), async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('</head>', '<style>html{font-size:28px!important}</style></head>') }); });
    page.setDefaultTimeout(20000);
    await page.goto(`${base}?debugsafe=${safe}`);
    await wait(page, 1000);
    try { await act(page); } catch (e) { console.log('FAILED', large ? 'large' : '', name, e.message.split('\n').slice(0, 2).join(' ').slice(0, 160)); process.exitCode = 1; }
    await wait(page, 250);
    await page.waitForFunction(() => !document.getAnimations().some((a) => a instanceof CSSTransition), null, { timeout: 5000 }).catch(() => {}); // a busy engine can hold a screen's slide back
    await page.screenshot({ path: `${out}/${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: scale > 1 ? 72 : 85 });
    await ctx.close();
  }
};
await Promise.all(Array.from({ length: workers }, worker));
await browser.close();
