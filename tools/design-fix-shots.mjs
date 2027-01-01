// Before/after captures for the December 2026 iPhone design review's fixes (REVIEW.md). Playwright WebKit at 393x852
// (iPhone 14 Pro) with its 59/34 pt insets, default and large text (28 px root), scale 2. Dev-only.
//   node tools/build.mjs && DIST=dist node tools/serve.mjs 4275 &      (and the build before, on another port)
//   BASE_URL=http://localhost:4275/neutrochess/ node tools/design-fix-shots.mjs --rank=2 --out=review/2026-12-design/fixes/2/after
import { webkit, chromium } from 'playwright'; // BROWSER=chromium where WebKit isn't installed
import { mkdirSync, readFileSync } from 'node:fs';
import { dateKey, parseSet, inTheme } from '../src/puzzle.js';
import { RUNGS } from '../src/story.js';
import { COURSES, readLine } from '../src/course.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const rank = arg('rank', '2'), out = arg('out', `review/2026-12-design/fixes/${rank}`), only = arg('only', '');
const base = process.env.BASE_URL || 'http://localhost:4275/neutrochess/';
mkdirSync(out, { recursive: true });

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const now = Date.now(), DAY = 864e5;
const game = (extra) => ({ id: 'g-shot', opp: 'femi', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: now, endedAt: null, feedback: false, evalBar: true, ...extra });
const solo = (extra) => env(game(extra), ['femi', 'margit', 'joon'].includes(extra?.opp ?? 'femi') ? 4 : 1); // the three added opponents' games are schema 4
const duo = (extra) => env({ id: 'd-shot', mode: 'duo', players: { w: 'Steve', b: 'Bob' }, chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0], startedAt: now, endedAt: null, ...extra }, 2);
const settings = (extra) => env({ sound: false, oppAdded: 'femi', color: 'w', feedback: false, evalBar: true, names: ['Steve', 'Bob'], ...extra });

// IMG_8267.png: Story at rung 11 against Dr. Ofori, a puzzle in progress, a course due, ten rungs climbed.
const beaten = Object.fromEntries(RUNGS.slice(0, 10).map((r, i) => [r.id, { at: i + 1, gid: `seed-${r.id}`, ladder: RUNGS.length }]));
const seen = { prologue: 1, ch0: 1, ch1: 1, ch2: 1, ...Object.fromEntries(RUNGS.flatMap((r) => [[`intro:${r.id}`, 1], [`onward:${r.id}`, 1]])) };
const ofori = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'e8g8', 'h2h3', 'c6a5', 'b3c2', 'c7c5', 'd2d4', 'd8c7', 'b1d2', 'c5d4'];
const P = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 1418, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
const BUSY = {
  story: env({ beaten, seen, last: 'b' }),
  'story-game': env({ id: 's-ofori', mode: 'story', opp: 'ofori', color: 'w', chose: 'w', fen: START, moves: ofori, result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3),
  puzzle: env({ id: 'pz-shot', mode: 'puzzle', color: 'b', fen: P.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
    pz: { id: P.id, line: P.line, rating: P.rating, themes: P.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }),
};
const ITALIAN_IMPORT = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

const it = COURSES.find((c) => c.id === 'italian'), giuoco = readLine(it, it.lines[0]);
const DRILL = env({ id: 'c-shot', mode: 'course', color: 'w', fen: giuoco.fen, moves: giuoco.uci.slice(0, 6), result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
  cs: { course: 'italian', line: it.lines[0].id, kind: 'drill', uci: giuoco.uci, queue: [], help: 0, missed: false, done: false, fb: null } });
const BB4 = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6', 'f1b5', 'f8b4']; // IMG_8273.png and IMG_8274.png: Femi after 4…Bb4

const wait = (p, ms = 450) => p.waitForTimeout(ms);
const toHome = async (p) => { await p.click('#btn-options'); await wait(p); await p.click('#opt-home'); await p.waitForSelector('#home.open'); await wait(p, 600); };
const options = async (p) => { await p.click('#btn-options'); await wait(p, 500); };
const optionsEnd = async (p) => { await options(p); await p.locator('#sheet-options').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 250); };
const finished = async (p) => { await p.click('#continue-game'); await wait(p, 900); if (await p.locator('#sheet-over.open').count()) { await p.click('#over-board'); await wait(p, 400); } await options(p); };
const scrollEnd = async (p) => { await p.locator('#home .screen-scroll:visible').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 300); };
const tab = (id, end) => async (p) => { await p.click(`#tab-${id}`); await wait(p, 400); if (end) await scrollEnd(p); };
// IMG_8268.png: Femi chosen, nine of eleven beaten, two wins and a loss against her. IMG_8272.png: courses with lines due.
const won = {}; ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'margit', 'aiko', 'ofori', 'femi', 'femi'].forEach((opp, i) => { won[`w${i}`] = { opp, res: 'win', color: 'w', plies: 40, at: now - (20 - i) * DAY }; });
won.l0 = { opp: 'femi', res: 'loss', color: 'w', plies: 40, at: now - DAY };
const lines = {};
for (const [c, n] of [['italian', 3], ['london', 1], ['scotch', 3]]) COURSES.find((x) => x.id === c).lines.slice(0, n).forEach((l) => { lines[`${c}/${l.id}`] = { learnt: now - 9 * DAY, box: 2, due: now - DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - 2 * DAY }; });
// The phone's line breaks, which Linux fonts don't make: "Dr. Ofori" on two lines and Femi's blurb on two (IMG_8268.png
// puts Import 31 pt lower than Linux WebKit does; this puts it within 3 pt of the phone).
const phoneBreaks = async (p) => p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#opponents{padding-bottom:13px}#plate-blurb{min-height:2.6em}'; document.head.append(s); }));
const CLUB = { records: env({ games: won }), courses: env({ lines }), story: BUSY.story };
const noSet = async (p) => p.route('**/puzzles.txt', (r) => r.abort()); // W73/W78: the puzzle set can't be fetched
const tapThen = (sel, ms, id = 'puzzle') => async (p) => { if (id) { await p.click(`#tab-${id}`); await wait(p, 400); } await p.click(sel); await wait(p, ms); };
// W62/W70–72: a finished game against Dr. Ofori with a blunder in it, its report checking, failed and complete.
const OFORI = solo({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: now });
// W101–102: a Queen's Gambit Declined played as Black against Margit, matched to the Nimzo-Indian course's 3.Nf3 line.
const QGD = solo({ opp: 'margit', color: 'b', chose: 'b', moves: 'd2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b8d7'.split(' '), result: { result: '1-0', reason: 'resign' }, endedAt: now });
const qgd = (start) => solo({ opp: 'margit', color: 'b', chose: 'b', moves: (start + ' f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b7b6').split(' '), result: { result: '1-0', reason: 'resign' }, endedAt: now });
// W96–98: seven games lost to Priya, a day apart at 10:54 PM local time; W60 with the resigned Ofori game newest.
const HIST = (top) => {
  const games = {};
  for (let i = 0; i < 7; i++) { const d = new Date(now - (i + 1) * DAY); d.setHours(22, 54, 0, 0); const g = game({ id: `h${i}`, opp: 'priya', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: +d }); games[g.id] = { at: g.endedAt, g }; }
  if (top) games[top.id] = { at: now, g: { ...top, endedAt: now } };
  return env({ games });
};
const records = (then) => async (p) => { await p.click('#go-records'); await wait(p, 600); if (then) await then(p); };
const report = (until, end) => async (p) => {
  await p.click('#continue-game'); await wait(p, 900);
  if (await p.locator('#sheet-over.open').count()) await p.click('#over-review'); else { await options(p); await p.click('#opt-report'); }
  if (until) await p.waitForFunction((t) => document.getElementById('report-status').textContent.includes(t), until, { timeout: 60000 });
  await wait(p, 600);
  if (end) { await p.locator('#sheet-report .report-body').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 300); }
};
const finishedOver = async (p) => { await p.click('#continue-game'); await wait(p, 1200); if (!(await p.locator('#sheet-over.open').count())) await p.click('#show-result'); await wait(p, 700); }; // the result card, the opponent's line above it
const stuckEngine = async (p) => p.route('**/stockfish/**', () => {}); // the worker never arrives: the check waits
const noEngine = async (p) => p.route('**/stockfish/**', (r) => r.abort()); // the computer's reply never comes: the board stays untouched

// [file, what is saved, how to get there, before the page loads]
// --rank=home --out=review/open-tables/{before,after} against each build.
// --rank=info --out=review/course-info/after: each opening's course screen with its "i", its page, and the page's end;
// Middlegame Principles' screen, which has none. The build before it has no "i": --only=course for its screens.
const courseScreen = (id) => async (p) => { await tab('courses')(p); await p.click(`button[data-course="${id}"]`); await wait(p, 600); };
const infoPage = (id, end) => async (p) => {
  await courseScreen(id)(p); await p.click('#course-info'); await wait(p, 500);
  if (end) { await p.locator('#info-body').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 300); }
};
const INFO = [...COURSES.filter((c) => c.kind === 'opening').flatMap((c, i) => [
  [`${String(3 * i + 1).padStart(2, '0')}-${c.id}-course`, { settings: settings() }, courseScreen(c.id)],
  [`${String(3 * i + 2).padStart(2, '0')}-${c.id}-page`, { settings: settings() }, infoPage(c.id)],
  [`${String(3 * i + 3).padStart(2, '0')}-${c.id}-page-end`, { settings: settings() }, infoPage(c.id, true)],
]), ['19-plans-course', { settings: settings() }, courseScreen('plans')]];
const open = async () => {};
// A course new to the list (#122): the whole list, both ends of its screen, its page, and the first turn of each colour.
// --only=list on the build before it.
const firstTurn = (id, line) => async p => {
  await courseScreen(id)(p);
  await p.click(`#courses [data-line="${line}"]`);
  await p.waitForFunction(() => document.body.dataset.state === 'player');
};
const newCourse = (id, black, white) => [
  ['01-list', { settings: settings() }, tab('courses')],
  ['02-list-end', { settings: settings() }, async p => { await tab('courses')(p); await p.locator('#course-list li').last().evaluate(e => e.scrollIntoView({ block: 'end' })); await wait(p, 300); }],
  ['03-course', { settings: settings() }, courseScreen(id)],
  ['04-course-end', { settings: settings() }, async p => { await courseScreen(id)(p); await p.locator('#courses .screen-scroll').evaluate(e => { e.scrollTop = e.scrollHeight; }); }],
  ['05-info', { settings: settings() }, infoPage(id)],
  ['06-info-end', { settings: settings() }, infoPage(id, true)],
  ['07-black', { settings: settings() }, firstTurn(id, black)],
  ['08-white', { settings: settings() }, firstTurn(id, white)],
];
// Rank 3, 16 December. One move left in the mate, so each finish uses the same board.
const finish = { settings: settings({ mode: 'puzzle' }), puzzle: env({ ...JSON.parse(BUSY.puzzle).data, color: 'w', moves: P.line.slice(0, 5) }) };
const mate = async p => { for (const square of ['d8', 'e8']) await p.tap(`.sq[aria-label^="${square}"]`); };
// Rank 4. Tap the coordinates even when the control underneath is inert.
const promotion = { game: duo({ fen: 'k7/ppp5/7P/8/8/8/8/4K3 w - - 0 1', moves: ['h6h7', 'c7c6'] }), settings: settings({ mode: 'duo', turn: false }) };
const picker = (target, finish = false) => async p => {
  for (const square of ['h7', 'h8']) await p.tap(`.sq[aria-label^="${square}"]`);
  if (!target) return;
  const r = await p.locator(target).boundingBox();
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  await wait(p);
  if (finish) { await p.tap('#promo [data-pr="5"]'); await p.tap('#over-board'); }
};
const petrov = readLine(it, it.lines.find(l => l.id === 'petrov'));
const lesson = ply => ({ settings: settings({ mode: 'course' }), course: env({ ...JSON.parse(DRILL).data,
  moves: petrov.uci.slice(0, ply), cs: { ...JSON.parse(DRILL).data.cs, line: 'petrov', kind: 'learn', uci: petrov.uci } }) });
const scholar = { game: solo({ opp: 'pip', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], evalBar: false }), settings: settings() };
// 18 December review (REVIEW.md, review/2026-12-flagship). Rank 1: Sam v Jo, 3…Nf6?? 4.Qxf7#, Try again at Nf6.
const SAMJO = { game: duo({ players: { w: 'Sam', b: 'Jo' }, moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], result: { result: '1-0', reason: 'checkmate' }, endedAt: now }), settings: settings({ mode: 'duo', turn: false }) };
const atNf6 = async (p) => {
  if (await p.locator('#home.open').count()) { await p.click('#continue-game'); await wait(p, 900); }
  if (await p.locator('#sheet-over.open').count()) { await p.click('#over-board'); await wait(p, 400); }
  await p.click('#moves [data-ply="6"]'); await p.waitForSelector('#btn-try:not([disabled])', { timeout: 60000 }); await wait(p, 300);
};
const tryNf6 = async (p) => { await atNf6(p); await p.click('#btn-try'); await wait(p, 500); };
const play = (from, to, ms = 900) => async (p) => { await p.tap(`.sq[aria-label^="${from}"]`); await p.tap(`.sq[aria-label^="${to}"]`); await wait(p, ms); };
// 18 December review (REVIEW.md, review/2026-12-flagship), rank 2: Femi after 1.e4 e5, feedback and bar on, White plays
// 2.Nf3. The review's search can be held back (window.__slowReview) so Femi's reply lands first, as 393-live.jpg found.
const FEMI_E5 = { game: solo({ fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2', feedback: true, evalBar: true }), settings: settings({ feedback: true }) };
const slowReview = (ms) => async (p) => p.addInitScript((t) => { window.__slowReview = t; }, ms);
const nf3 = (then) => async (p) => {
  await p.tap('.sq[aria-label^="g1"]'); await p.tap('.sq[aria-label^="f3"]');
  await p.waitForFunction(() => document.querySelectorAll('#moves .san').length === 2, null, { timeout: 30000 }); await wait(p, 300);
  if (then) await then(p);
};
// Rank 3: Dr. Ofori's resigned game (OFORI) in Recent games, checked once on screen, then Puzzles → From your games.
const MINE3 = { game: OFORI, history: env({ games: { 'g-shot': { at: now, g: JSON.parse(OFORI).data } } }), settings: settings() };
const checked3 = async (p) => {
  await p.click('#continue-game'); await wait(p, 900);
  if (await p.locator('#sheet-over.open').count()) await p.click('#over-board');
  await p.waitForFunction(() => !!JSON.parse(localStorage.getItem('neutrochess:v1:history')).data.games['g-shot'].s, null, { timeout: 60000 });
  await toHome(p); await tab('puzzle')(p);
};
// 18 December review, rank 4: five Mate in 1 first tries as the review's five (one clean, one helped, two missed) plus a
// missed fork, then Puzzles on Mate in 1 and its latest miss again.
const SET4 = parseSet(readFileSync(new URL('../src/puzzles.txt', import.meta.url), 'utf8'));
const M1 = SET4.filter((p) => inTheme(p, 'mateIn1')).slice(0, 4), FORK = SET4.find((p) => inTheme(p, 'fork') && !inTheme(p, 'mateIn1'));
const T4 = Date.now() - 864e5;
const TRIES4 = { settings: settings({ mode: 'puzzle', ptheme: 'mateIn1' }), puzzles: env({ daily: {}, att: Object.fromEntries([[M1[0], 1], [M1[1], 0.5], [M1[2], 0], [M1[3], 0], [FORK, 0]].map(([p, sc], i) => [p.id, [T4 + i, sc, p.rating]])) }) };
// 18 December review, rank 5: Learn's off-line move, as 393-other.jpg (1.d4 in the Giuoco Piano) and 393-line.jpg (then
// 1.e4), and a move that starts another line of the course (5.Nf3 in the King's Indian Makogonov: the Bayonet's move).
const courseAt = (cid, lid, ply, kind = 'learn') => { const c = COURSES.find((x) => x.id === cid), r = readLine(c, c.lines.find((l) => l.id === lid));
  return { settings: settings({ mode: 'course' }), course: env({ id: 'c-five', mode: 'course', color: 'w', fen: r.fen, moves: r.uci.slice(0, ply), result: null, hints: 0, undos: 0, startedAt: now, endedAt: null,
    cs: { course: cid, line: lid, kind, uci: r.uci, queue: [], help: 0, missed: false, done: false, fb: null } }) }; };
const tapMove = (from, to, ms = 700) => async (p) => { await p.tap(`.sq[aria-label^="${from}"]`); await p.tap(`.sq[aria-label^="${to}"]`); await wait(p, ms); };
// 18 December review, rank 6: a game in progress against Femi with evaluation and feedback on, as 393-return.jpg and
// 393-setup.jpg; then Dr. Ofori, random colour, evaluation off, feedback on and takebacks off, the longest summary.
const FEMI6 = { game: solo({ opp: 'femi', moves: ['e2e4', 'e7e5'], evalBar: true, feedback: true }), settings: settings({ opp: 'femi', feedback: true, evalBar: true }) };
const OFORI6 = { settings: settings({ opp: 'ofori', oppAdded: undefined, color: 'r', feedback: true, evalBar: false, takebacks: false }) };
// 18 December review, rank 7: Play Pip from a fresh ladder (393-story.jpg, 393-pip.jpg), and after beating Pip her
// words then Rosa's challenge (393-promoted.jpg, 393-rosa.jpg). Continue is tapped until the card offers the game.
const toChallenge = (beaten) => async (p) => {
  await tab('story')(p); await p.click('#play'); await wait(p, 500);
  if (beaten) { await wait(p, 300); return; }
  for (let i = 0; i < 8 && !((await p.locator('#beat-next').textContent()) || '').startsWith('Play as'); i++) { await p.click('#beat-next'); await wait(p, 350); }
};
const PIP_WON = { settings: settings(), story: env({ beaten: { pip: { at: 1, gid: 'g', ladder: RUNGS.length } }, seen: { prologue: 1, 'ch:0': 1, 'intro:pip': 1 } }) };
const RANKS = {
  f7: [
    ['01-first', { settings: settings() }, async (p) => { await tab('story')(p); await p.click('#play'); await wait(p, 500); }],
    ['02-pip', { settings: settings() }, toChallenge(false)],
    ['03-won', PIP_WON, toChallenge(true)],
    ['04-rosa', PIP_WON, async (p) => { await toChallenge(true)(p); await p.click('#beat-next'); await wait(p, 500); }],
  ],
  f6: [
    ['01-home', FEMI6, async (p) => { await wait(p, 300); if (!(await p.locator('#home.open').count())) { await p.click('#btn-options'); await p.click('#opt-home'); await wait(p, 600); } }],
    ['02-setup', FEMI6, async (p) => { if (!(await p.locator('#home.open').count())) { await p.click('#btn-options'); await p.click('#opt-home'); await wait(p, 600); } await tab('solo')(p); }],
    ['03-longest', OFORI6, tab('solo')],
  ],
  f5: [
    ['01-other', courseAt('italian', it.lines[0].id, 0), tapMove('d2', 'd4', 250)],
    ['02-line', courseAt('italian', it.lines[0].id, 0), async (p) => { await tapMove('d2', 'd4', 2500)(p); await tapMove('e2', 'e4', 1200)(p); }],
    ['03-branch', courseAt('kid', 'makogonov', 8), tapMove('g1', 'f3', 250)],
    ['04-drill', courseAt('kid', 'makogonov', 8, 'drill'), tapMove('g1', 'f3', 250)],
  ],
  f4: [
    ['01-puzzles', TRIES4, tab('puzzle')],
    ['02-retry', TRIES4, async (p) => { await tab('puzzle')(p); if (await p.locator('#pz-retry:visible').count()) { await p.click('#pz-retry'); await wait(p, 1500); } }],
  ],
  f3: [
    ['01-puzzles', MINE3, checked3],
    ['02-practice', MINE3, async (p) => { await checked3(p); if (await p.locator('#pz-mine:visible').count()) { await p.click('#pz-mine'); await wait(p, 900); } }],
    ['03-solved', MINE3, async (p) => { await checked3(p); if (await p.locator('#pz-mine:visible').count()) { await p.click('#pz-mine'); await wait(p, 900); await p.tap('.sq[aria-label^="f3"]'); await p.tap('.sq[aria-label^="g5"]'); await wait(p, 2500); } }],
  ],
  f1: [
    ['01-error', SAMJO, atNf6],
    ['02-try', SAMJO, tryNf6],
    ['03-wrong', SAMJO, async (p) => { await tryNf6(p); await play('g8', 'f6', 300)(p); }],
    ['04-correct', SAMJO, async (p) => { await tryNf6(p); await play('g7', 'g6', 1200)(p); }],
    ['05-show', SAMJO, async (p) => { await tryNf6(p); await play('g7', 'g6', 1200)(p); if (await p.locator('#show-why:visible').count()) { await p.click('#show-why'); await wait(p, 1500); } }],
    ['06-back', SAMJO, async (p) => { await tryNf6(p); await play('g7', 'g6', 1200)(p); await p.click('#return-live'); await wait(p, 700); }],
  ],
  f2: [
    ['01-live', FEMI_E5, nf3(), slowReview(6000)],
    ['02-verdict', FEMI_E5, nf3(async (p) => p.waitForSelector('#feedback .kdot', { timeout: 30000 }))],
    ['03-next', FEMI_E5, nf3(async (p) => { await p.tap('.sq[aria-label^="f1"]'); await p.tap('.sq[aria-label^="c4"]'); await wait(p, 400); }), slowReview(6000)],
  ],
  scandi: newCourse('scandi', 'qa5', 'vs-qa5'),
  // One Queen's Gambit Declined as Black (#123), by 1…d5 and by 1…Nf6. --only=list and --only=report on the build before it.
  gambit: [
    ...newCourse('gambit', 'bg5', 'exchange'),
    ['09-report-d5', { game: qgd('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 g1f3'), settings: settings() }, report('Accuracy is', true)],
    ['10-report-nf6', { game: qgd('d2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3'), settings: settings() }, report('Accuracy is', true)],
  ],
  // Use --only=list on the build before the Sicilian.
  sicilian: [
    ['01-list', { settings: settings() }, tab('courses', true)],
    ['02-course', { settings: settings() }, courseScreen('sicilian')],
    ['03-lines', { settings: settings() }, async p => {
      await courseScreen('sicilian')(p);
      await p.locator('#courses .screen-scroll').evaluate(e => { e.scrollTop = e.scrollHeight; });
    }],
    ['04-info', { settings: settings() }, infoPage('sicilian')],
    ...['english', 'najdorf'].map((id, i) => [`0${5 + i}-${id}`, { settings: settings() }, async p => {
      await courseScreen('sicilian')(p);
      await p.click(`#courses [data-line="${id}"]`);
      await p.waitForFunction(() => document.body.dataset.state === 'player');
    }]),
  ],
  teaching: [
    ['01-result', scholar, async p => {
      await p.tap('.sq[aria-label^="h5"]'); await p.tap('.sq[aria-label^="f7"]'); await p.waitForSelector('#sheet-over.open');
    }],
    ['02-import', { settings: settings() }, async p => { await tab('solo')(p); await p.tap('#go-import'); await p.fill('#import-text', ITALIAN_IMPORT); }],
    ['03-lesson', lesson(6), async () => {}],
    ['04-read', lesson(6), async p => { if (await p.locator('#read-note').count()) await p.tap('#read-note'); }],
    ['05-reader-end', lesson(12), async p => {
      if (await p.locator('#read-note').count()) {
        await p.tap('#read-note'); await wait(p);
        await p.locator('#lesson-body').evaluate(el => { el.scrollTop = el.scrollHeight; });
      }
    }],
  ],
  promotion: [
    ['01-picker', promotion, picker()],
    ['02-previous', promotion, picker('#prev-move')],
    ['03-notation', promotion, picker('#moves [data-ply="1"]')],
    ['04-after-mate', promotion, picker('#prev-move', true)],
  ],
  scoring: [
    ['01-next', finish, async p => { await p.tap('#btn-hint'); await p.tap('#btn-next'); await wait(p, 1100); }],
    ['02-daily', finish, async p => { await toHome(p); await tab('puzzle')(p); await p.tap('#pz-daily'); await wait(p, 1100); }],
    ['03-assisted', finish, async p => { await p.tap('#btn-hint'); await p.tap('#btn-hint'); await mate(p); }],
    ['04-nudge', finish, async p => { await p.tap('#btn-hint'); await mate(p); }],
    ['05-practice', { ...finish, puzzles: env({ att: { [P.id]: [now, 0, P.rating] } }),
      puzzle: env({ ...JSON.parse(finish.puzzle).data, pz: { ...JSON.parse(finish.puzzle).data.pz, rated: false } }) }, mate],
    ['06-rules', { settings: settings() }, async p => { await tab('puzzle')(p); await p.tap('#puzzle-setup summary'); await wait(p, 300); await scrollEnd(p); }],
    ['07-recovered', finish, async p => {
      await p.tap('.sq[aria-label^="d8"]'); await p.tap('.sq[aria-label^="d7"]');
      await p.waitForSelector('.sq.pz-no'); await p.waitForSelector('.sq.pz-no', { state: 'detached' }); await wait(p, 350);
      await mate(p);
    }],
  ],
  'match': [ // 16 December rank 2. Keep the earlier zero-move review under 2.
    ['01-quiet', { game: solo({ moves: BB4, evalBar: false, takebacks: false }), settings: settings() }, async () => {}],
    ['02-black', { game: solo({ moves: [...BB4, 'd2d3'], color: 'b', chose: 'b', evalBar: false }), settings: settings() }, async () => {}],
    ['03-feedback', { game: solo({ moves: BB4, feedback: true }), settings: settings() }, async () => {}],
    ['04-flip', { game: solo({ moves: BB4 }), settings: settings({ flip: true }) }, async () => {}],
    ['05-captures', { game: solo({ moves: ofori }), settings: settings() }, async () => {}],
    ['05-endgame', { game: solo({ fen: '7k/1PR5/7B/8/P7/4p3/5PKP/8 w - - 0 35', from: { by: 'fen', ply: 0 }, evalBar: false }), settings: settings() }, async () => {}],
    ['06-duo', { game: duo({ players: { w: 'Alexandria', b: 'Christopher' }, moves: ['e2e4'] }), settings: settings({ turn: false }) }, async () => {}],
    ['07-story', { ...BUSY, settings: settings({ mode: 'story' }) }, async () => {}],
    ['08-puzzle', { puzzle: env({ ...JSON.parse(BUSY.puzzle).data, color: 'w', moves: ['b8b6'] }), settings: settings({ mode: 'puzzle' }) }, async () => {}],
    ['09-drill', { course: DRILL, settings: settings({ mode: 'course' }) }, async () => {}],
    ['10-review', { game: solo({ moves: BB4 }), settings: settings() }, tapThen('#prev-move', 500, null)],
    ['11-options', { game: solo({ moves: BB4 }), settings: settings() }, options],
    ['12-settings', { settings: settings() }, tapThen('#go-settings', 500, null)],
    ['13-records', { ...CLUB, history: HIST(), settings: settings() }, records()],
    ['14-detail', { settings: settings() }, async p => { await tab('courses')(p); await p.tap('button[data-course="italian"]'); }],
  ],
  1: ['sage', 'walnut', 'slate'].flatMap((theme, i) => [
    ['rook', 'a1', []],
    ['knight', 'b1', []],
    ['capture', 'h5', ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6']],
    ['flipped', 'h8', ['h2h4'], true],
  ].map(([name, square, moves, flip = false], j) => [
    `${String(4 * i + j + 1).padStart(2, '0')}-${theme}-${name}`,
    { game: duo({ moves }), settings: settings({ theme, turn: false, flip }) },
    p => p.tap(`.sq[aria-label^="${square}"]`),
  ])),
  info: INFO,
  15: [
    ['69-seats', {}, tab('duo')],
    ['69-seats-end', {}, tab('duo', true)],
  ],
  home: [
    ['first', {}, open],
    ['zero', { ...CLUB, ...BUSY, game: solo({}), settings: settings() }, toHome],
    ['single', { game: solo({ moves: BB4 }), settings: settings() }, toHome],
    ['duo', { game: duo({ moves: ['e2e4', 'e7e5'] }), settings: settings() }, toHome],
    ['duo-zero', { game: duo({}), settings: settings() }, toHome],
    ['duo-all', { ...CLUB, ...BUSY, game: duo({ moves: ['e2e4', 'e7e5'] }), course: DRILL, settings: settings() }, toHome],
    ['duo-finished', { game: duo({ moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: now }), settings: settings() }, open],
    ['all', { ...CLUB, ...BUSY, game: solo({ moves: BB4 }), course: DRILL, settings: settings() }, toHome],
    ['finished', { game: OFORI, settings: settings() }, open],
    ['mixed', { ...CLUB, ...BUSY, game: OFORI, settings: settings({ mode: 'story' }) }, toHome],
    ['failure', {}, tapThen('#next-puzzle', 500, null), noSet],
    ['next', { ...CLUB, settings: settings(), puzzles: env({ att: { x: [1, 1, 1200] }, daily: { [dateKey()]: 1 } }) }, open],
    ['import', { game: solo({ fen: ITALIAN_IMPORT, from: { by: 'fen', ply: 0 } }), settings: settings() }, toHome],
    ['story', { ...CLUB, 'story-game': BUSY['story-game'], settings: settings({ mode: 'story' }) }, toHome],
    ['course', { ...CLUB, course: DRILL, settings: settings({ mode: 'course' }) }, toHome],
    ['puzzle', { puzzle: env({ ...JSON.parse(BUSY.puzzle).data, color: 'w', moves: ['b8b6'] }), settings: settings({ mode: 'puzzle' }) }, toHome],
  ],
  2: [
    ['54-zero', { ...BUSY, game: solo({}), settings: settings() }, toHome],
    ['zero-alone', { game: solo({}), settings: settings() }, toHome],
    ['zero-black', { game: solo({ color: 'b', chose: 'b' }), settings: settings({ color: 'b' }) }, toHome, noEngine],
    ['zero-import', { game: solo({ fen: ITALIAN_IMPORT, from: { by: 'fen', ply: 0 } }), settings: settings() }, toHome],
    ['zero-duo', { game: duo({}), settings: settings() }, toHome],
    ['played', { ...BUSY, game: solo({ moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6', 'f1b5', 'f8b4'] }), settings: settings() }, toHome],
    ['lone-result', { game: solo({ moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], result: { result: '0-1', reason: 'resign' }, endedAt: now - DAY }), settings: settings() }, async () => {}],
  ],
  supply: [
    ['01-discovered', { settings: settings({ mode: 'puzzle', ptheme: 'discovered' }), puzzles: env({ att: {
      jylmp: [1, 1, 503], c0T8y: [2, 0, 506], arVyF: [3, 0.5, 549], yMXCf: [4, 0.5, 549], DDBij: [5, 0, 553],
    }, daily: {} }) }, async (p) => { await tab('puzzle')(p); await p.click('#play'); await wait(p, 1200); }],
    ['02-about', { game: solo({ moves: BB4 }), settings: settings() }, async (p) => { await options(p); await p.click('#opt-about'); }],
  ],
  3: [
    ['83-no-moves', { game: solo({}), settings: settings() }, options],
    ['53-live-options', { game: solo({ moves: BB4 }), settings: settings() }, options],
    ['99-options-end', { game: solo({ moves: BB4 }), settings: settings() }, optionsEnd],
    ['37-finished', { game: solo({ moves: BB4, result: { result: '0-1', reason: 'resign' }, endedAt: now }), settings: settings() }, finished],
    ['107-duo-options', { game: duo({}), settings: settings() }, options],
    ['106-practice-options', { puzzle: BUSY.puzzle, settings: settings({ mode: 'puzzle' }) }, options],
    ['drill-options', { course: DRILL, settings: settings({ mode: 'course' }) }, options],
  ],
  4: [
    ['68-computer', { ...CLUB, settings: settings() }, tab('solo')],
    ['68-computer-phone-breaks', { ...CLUB, settings: settings() }, tab('solo'), phoneBreaks],
    ['06-computer-end', { ...CLUB, settings: settings() }, tab('solo', true)],
    ['72-courses', { ...CLUB, settings: settings() }, tab('courses')],
    ['11-courses-end', { ...CLUB, settings: settings() }, tab('courses', true)],
    ['home', { ...CLUB, ...BUSY, settings: settings() }, tab('home')],
    ['duo', { ...CLUB, settings: settings() }, tab('duo')],
    ['story', { ...CLUB, settings: settings() }, tab('story')],
    ['puzzles', { ...CLUB, ...BUSY, settings: settings() }, tab('puzzle')],
    ['ladder', { ...CLUB, settings: settings() }, async (p) => { await tab('story')(p); await p.click('#go-ladder'); await wait(p, 600); }],
    ['course', { ...CLUB, settings: settings() }, async (p) => { await tab('courses')(p); await p.click('button[data-course="scotch"]'); await wait(p, 600); }],
  ],
  5: [
    ['73-start-fail', {}, tapThen('#play', 700), noSet],
    ['78-start-fail-later', {}, tapThen('#play', 3200), noSet],
    ['daily-fail', {}, tapThen('#pz-daily', 3200), noSet],
    ['home-row-fail', {}, tapThen('#next-puzzle', 3200, 'home'), noSet],
  ],
  6: [
    ['71-pending', { game: OFORI, settings: settings() }, report('Checking'), stuckEngine],
    ['72-failed', { game: OFORI, settings: settings() }, report('couldn'), async (p) => p.route('**/stockfish/**', (r) => r.abort())],
    ['62-swing', { game: OFORI, settings: settings() }, report('Accuracy is')],
    ['63-summary', { game: OFORI, settings: settings() }, report('Accuracy is', true)],
  ],
  7: [ // W60–61 and W34: results reopened from Home, the opponent's line above the verdict
    ['61-ofori-resigned', { game: OFORI, settings: settings() }, finishedOver],
    ['femi-resigned', { game: solo({ moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], result: { result: '0-1', reason: 'resign' }, endedAt: now }), settings: settings() }, finishedOver],
    ['34-femi-mated', { game: solo({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], result: { result: '1-0', reason: 'checkmate' }, endedAt: now }), settings: settings() }, finishedOver],
  ],
  8: [ // IMG_8271.png, W56–57: a puzzle saved, the Puzzles tab's next-puzzle settings above its pinned button; W09 with none; W104 continued
    ['56-continue', { ...BUSY, settings: settings({ pdiff: 'harder' }) }, tab('puzzle')],
    ['57-rating', { ...BUSY, settings: settings({ pdiff: 'harder' }) }, async (p) => { await tab('puzzle')(p); await p.click('#puzzle-setup summary'); await wait(p, 300); await scrollEnd(p); }],
    ['09-puzzles', { settings: settings({ pdiff: 'harder' }) }, tab('puzzle')],
    ['104-puzzle-start', { ...BUSY, settings: settings({ pdiff: 'harder' }) }, tapThen('#play', 1500)],
  ],
  11: [ // W21 empty Records; W22/W96 seven losses to Priya at 10:54 PM, five showing; W97 the rest unfolded; W98 the end; W60 a resignation on top
    ['21-empty', {}, records()],
    ['96-recent', { ...CLUB, history: HIST(), settings: settings() }, records()],
    ['97-earlier', { ...CLUB, history: HIST(), settings: settings() }, records(async (p) => { await p.click('.past-more summary'); await wait(p, 300); })],
    ['98-records-end', { ...CLUB, history: HIST(), settings: settings() }, records(async (p) => { await p.locator('#records-body').evaluate((e) => { e.scrollTop = e.scrollHeight; }); await wait(p, 300); })],
    ['60-history', { ...CLUB, history: HIST(OFORI.data), settings: settings() }, records()],
  ],
  9: [ // IMG_8272.png and W10–11: courses finished before their added lines, with lines due; W38–39 a course and a drill; W101–102 a game's course line
    ['72-courses', { ...CLUB, settings: settings() }, tab('courses')],
    ['11-courses-end', { ...CLUB, settings: settings() }, tab('courses', true)],
    ['38-course', { ...CLUB, settings: settings() }, async (p) => { await tab('courses')(p); await p.click('button[data-course="italian"]'); await wait(p, 600); }],
    ['39-drill', { course: DRILL, settings: settings({ mode: 'course' }) }, async () => {}],
    ['101-link', { game: QGD, settings: settings() }, report('Accuracy is', true)],
    ['102-course', { game: QGD, settings: settings() }, async (p) => { await report('Accuracy is', true)(p); await p.click('#report-course'); await wait(p, 700); }],
  ],
  10: [ // IMG_8273.png and W51: Femi after 4…Bb4, live; W65 a missed chance selected in review; W80 the board flipped
    ['51-femi', { game: solo({ moves: BB4 }), settings: settings() }, async () => {}],
    ['65-miss', { game: OFORI, settings: settings() }, async (p) => { await report('Accuracy is')(p); await p.click('#report-start'); await wait(p, 700); await p.click('#moves [data-ply="5"]'); await wait(p, 700); }],
    ['80-flipped', { game: solo({ moves: BB4 }), settings: settings({ flip: true }) }, async () => {}],
    // Linux fonts cut the cited positions only inside the 18 px fade; a longer game shows a visible fragment, live and in review.
    ['long-live', { game: solo({ moves: ofori.slice(0, 22) }), settings: settings() }, async () => {}],
    ['long-review', { game: solo({ moves: ofori.slice(0, 22) }), settings: settings() }, async (p) => { for (let i = 0; i < 7; i++) { await p.click('#prev-move'); await wait(p, 150); } }],
  ],
};

const browser = await (process.env.BROWSER === 'chromium' ? chromium : webkit).launch();
for (const large of [false, true]) {
  for (const [name, seed, action, setup] of RANKS[rank]) {
    if (only && !name.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const items = Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(v)});`).join('');
    await page.addInitScript(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.clear(); ${items} }`);
    if (large) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
    if (setup) await setup(page);
    await page.goto(`${base}?debugsafe=59,34`);
    await wait(page, 1100);
    await action(page);
    await wait(page, 500);
    const file = `${out}/393${large ? '-large' : ''}-${name}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
    if (rank === 'home' && await page.locator('#home .screen-scroll').evaluate(e => e.scrollHeight > e.clientHeight + 1)) {
      const scroll = page.locator('#home .screen-scroll');
      if (await scroll.evaluate(e => e.scrollHeight > 2 * e.clientHeight)) {
        await scroll.evaluate(e => { e.scrollTop = (e.scrollHeight - e.clientHeight) / 2; });
        await wait(page, 300);
        await page.screenshot({ path: file.replace('.jpg', '-middle.jpg'), type: 'jpeg', quality: 90 });
      }
      await scrollEnd(page);
      await page.screenshot({ path: file.replace('.jpg', '-end.jpg'), type: 'jpeg', quality: 90 });
    }
    await ctx.close();
    console.log(file);
  }
}
if (rank === 'match' && (!only || only === 'motion')) {
  const size = { width: 393, height: 852 };
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const ctx = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true, reducedMotion,
      serviceWorkers: 'block', recordVideo: { dir: out, size } });
    const p = await ctx.newPage();
    await p.goto(`${base}?debugsafe=59,34`);
    for (const sel of ['#tab-duo', '#play', '.sq[aria-label^="e2"]', '.sq[aria-label^="e4"]',
      '#btn-options', '#opt-home']) {
      await wait(p, 850);
      await p.tap(sel);
    }
    await wait(p, 900);
    const video = p.video();
    await ctx.close();
    await video.saveAs(`${out}/turn-${reducedMotion}.webm`);
    await video.delete();
  }
}
await browser.close();
