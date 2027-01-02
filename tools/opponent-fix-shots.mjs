// Dev-only (not shipped, not run in CI): the 21 December review's fixes in the app, before and after (VERIFICATION).
//   BASE_URL=http://localhost:4275/neutrochess/ node tools/opponent-fix-shots.mjs shots <out dir>
//     Ranks 1, 2, 3, 7 and 8 (all, or RANK=2): the review's positions with the opponent to move, 12 replies each. Prints the count of each reply
//     and captures the commonest, 393x852 at scale 2 with the iPhone's insets, at the default and 28 px text.
//   BASE_URL=... node tools/opponent-fix-shots.mjs times [plies] [opponent...]
//     Rank 4: a game in the app against each, the other side played by an engine at the same level, every reply timed
//     from your move landing. Prints the median and the spread (sd over average) once out of the repertoire.
//   BASE_URL=... node tools/opponent-fix-shots.mjs labels <out dir>
//     24 December review, rank 3: where a rating shows, for a player with an old win over Tomasz, at both text sizes.
//   BASE_URL=... node tools/opponent-fix-shots.mjs plates <out dir>
//     Rank 7: two nameplates in Computer whose words changed.
//   BASE_URL=... node tools/opponent-fix-shots.mjs resign <out dir>
//     Rank 5: Tomasz a rook and a queen down, the moment he answers and 1.5 s later.
//   BASE_URL=... node tools/opponent-fix-shots.mjs praise <out dir>
//     29 December review, rank 1: a plain recapture with Move feedback and with Bea, and a sacrifice that works, each
//     played once the position before it is checked.
//   BASE_URL=... node tools/opponent-fix-shots.mjs why <out dir>
//     29 December review, rank 2: a hung bishop, a missed mate, its line and Try again, in the review of its Priya game.
//   BASE_URL=... node tools/opponent-fix-shots.mjs endings <out dir>
//     29 December review, rank 4: Bea against a bare king (the plan, then a win that stands still), the Courses tab and an
//     ending: its first screen, a move that lets the win go, and the end. A build without endings gets the first three.
//   BASE_URL=... node tools/opponent-fix-shots.mjs backup <out dir>
//     29 December review, rank 5: Settings with Backup, the question on a new phone and on one in use, a newer file, and
//     Home after restoring. A build without it gets Settings alone.
// Chromium by default; BROWSER=webkit.
import { webkit, chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { Position, START_FEN } from '../src/chess.js';
import { OPPONENTS } from '../src/opponents.js';
import { nodeEngine } from './sf-node.mjs';

const [mode, ...args] = process.argv.slice(2), base = process.env.BASE_URL || 'http://localhost:4275/neutrochess/';
const browser = await (process.env.BROWSER === 'webkit' ? webkit : chromium).launch();
const KEY = 'neutrochess:v1:game';
async function open(opp, color, fen, large, moves = [], id = `s-${opp}-${Math.random()}`, extra = {}, more = {}) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(), env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
  const game = { id, opp, color, chose: color, fen, moves, result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false, evalBar: false, ...extra }, coach = extra.mode === 'coach';
  await page.addInitScript(([k, g, s, m]) => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem(k, g); localStorage.setItem('neutrochess:v1:settings', s); for (const [x, v] of m) localStorage.setItem(x, v); } },
    [coach ? 'neutrochess:v1:coach-game' : KEY, env(game, coach ? 8 : ['femi', 'margit', 'joon'].includes(opp) ? 4 : 1), env({ sound: false, oppAdded: 'femi', ...(coach && { mode: 'coach', withCoach: true }) }), Object.entries(more).map(([x, v]) => [x, env(v)])]);
  if (large) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
  await page.goto(`${base}?debugsafe=59,34`);
  return page;
}
const played = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data.moves, KEY);
const yours = (page) => page.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state), null, { timeout: 30000, polling: 8 });

const SHOTS = [
  ['1', '01-priya-takes-back', 'priya', 'w', '8/1b4pk/2nB2np/P5R1/8/8/PP1R1PPP/6K1 w - - 0 28', 'g5g6'], // the capture itself, so she knows it was one
  ['2', '01-priya-castles', 'priya', 'b', 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5'],
  ['3', '01-marco-pushes', 'marco', 'w', '5k2/8/8/3p1p1p/2nP1P1P/p4K1P/8/8 b - - 0 58'],
  ['7', '01-rosa-swaps', 'rosa', 'b', 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4'],
  ['7', '02-marco-pushes-pawns', 'marco', 'b', 'r2q1rk1/pp2bppp/2n1bn2/2pp4/3P1B2/2PBPN2/PP1NQPPP/2KR3R w - - 0 11'],
  ['7', '03-ofori-swaps-ahead', 'ofori', 'b', '3r1rk1/pp3pp1/2n1b2p/2p5/4P3/2N1BN2/PPP2PPP/3R1RK1 w - - 0 16'],
  ['8', '01-femi-promotes', 'femi', 'b', '2k2r2/pp1nP2p/8/2p4p/6p1/6P1/PP4K1/8 w - - 0 39'],
];
if (mode === 'shots') for (const [rank, name, opp, color, fen, last] of SHOTS.filter((s) => !process.env.RANK || s[0] === process.env.RANK)) {
  const at = new Position(fen), dir = args[0].replace('RANK', rank), n = {};
  mkdirSync(dir, { recursive: true });
  if (last) at.make(at.moveFromUci(last));
  const reply = async (page) => at.san(at.moveFromUci((await played(page)).at(-1))), before = last ? [last] : [];
  for (let i = 0; i < 12; i++) {
    const page = await open(opp, color, fen, false, before); await yours(page);
    const san = await reply(page);
    n[san] = (n[san] || 0) + 1;
    await page.context().close();
  }
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  for (const large of [false, true]) for (;;) { // the commonest reply, at both text sizes
    const page = await open(opp, color, fen, large, before); await yours(page);
    const hit = await reply(page) === best;
    if (hit) { await page.waitForTimeout(700); await page.screenshot({ path: `${dir}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 }); }
    await page.context().close();
    if (hit) break;
  }
  console.log(`${opp}, 12 replies: ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
else if (mode === 'backup') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const env = (data, schema = 1) => ({ schema, rev: 1, tab: 'seed', at: 0, data }), many = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => f(i)));
  const game = { id: 'live', opp: 'tomasz', color: 'w', chose: 'w', fen: START_FEN, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null };
  const saves = { game: env(game), settings: env({ theme: 'walnut', sound: false }), records: env({ games: many(42, (i) => [`r${i}`, { opp: OPPONENTS[i % 6].id, res: ['win', 'loss', 'win'][i % 3], color: 'w', plies: 40, at: 1767e9 + i }]) }),
    puzzles: env({ att: many(180, (i) => [`p${i}`, [1767e9 + i, i % 4 ? 1 : 0, 1100 + i]]), daily: {} }), courses: env({ lines: many(5, (i) => [`endings/${['rook', 'queen', 'two', 'lead', 'hold'][i]}`, { learnt: 1, box: 2, due: 9e12, done: 2, drills: 2, misses: 0, at: 2 }]) }),
    story: env({ beaten: many(4, (i) => [OPPONENTS[i].id, { at: 3 + i, gid: `s${i}`, ladder: 13 }]), seen: { prologue: 1 }, last: 'w' }) };
  const file = (extra = {}) => JSON.stringify({ app: 'NeutroChess', format: 1, at: Date.UTC(2026, 11, 30), saves: { ...saves, ...extra } });
  const shot = async (page, name) => { await page.waitForTimeout(700); await page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 }); };
  const start = async (used) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-AU' }), page = await ctx.newPage();
    if (used) await page.addInitScript(([r]) => { if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('neutrochess:v1:records', r); } }, [JSON.stringify(env({ games: { m: { opp: 'pip', res: 'win', color: 'w', plies: 30, at: 1 } } }))]);
    if (large) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
    await page.goto(`${base}?debugsafe=59,34`); await page.click('#go-settings');
    return page;
  };
  const give = (page, text) => page.locator('#restore-file').setInputFiles({ name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  let page = await start(false);
  await shot(page, '01-settings');
  if (await page.locator('#backup-save').count()) {
    await page.locator('#backup-restore').scrollIntoViewIfNeeded(); if (large) await shot(page, '02-backup'); // all of it is in view at the default size
    await give(page, file()); await shot(page, '03-new-phone');
    await page.click('#restore-go'); await page.waitForSelector('#home.open'); await shot(page, '04-restored');
    await page.context().close(); page = await start(true);
    await give(page, file()); await shot(page, '05-phone-in-use');
    await page.click('#sheet-restore [data-close]'); await give(page, file({ next: env({}) })); await shot(page, '06-newer-file');
  }
  await page.context().close();
}
else if (mode === 'endings') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const shot = async (page, name) => { await page.waitForTimeout(700); await page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 }); };
  const tap = async (page, ...names) => { for (const n of names) await page.locator(`#squares .sq[aria-label^="${n}"]`).click(); };
  const bea = { mode: 'coach', plays: 'marco', feedback: true, hi: 'Hello.', slips: [], stop: null }, slip = { ply: 0, uci: 'e1e2', san: 'Ke2', kind: 'mistake', sort: 'reason', habit: 'chance', why: '', hint: '', back: true, before: 900, now: 0, fen: '' };
  for (const [name, half] of [['01-bare-king', 4], ['02-standing-still', 18]]) {
    const page = await open('bea', 'w', `8/8/8/4k3/8/8/8/R3K2Q w - - ${half} 60`, large, [], undefined, { ...bea, said: {}, slips: [slip] });
    await yours(page); await tap(page, 'e1', 'f2');
    await page.waitForFunction(() => window.__nc.coach().moves.length > 1 && document.body.dataset.state === 'player', null, { timeout: 30000 });
    await shot(page, name); await page.context().close();
  }
  const page = await open('pip', 'w', START_FEN, large);
  await page.click('#btn-options'); await page.click('#opt-home'); await page.click('#tab-courses');
  await shot(page, '03-courses');
  if (await page.locator('#ending-list button').count()) {
    const mine = () => page.waitForFunction(() => { const c = window.__nc.course(); return c.done || (!c.back && document.body.dataset.state === 'player'); }, null, { timeout: 30000 });
    await page.locator('#ending-list button').click(); await shot(page, '04-list');
    await page.locator('[data-line="lead"]').click(); await mine(); await shot(page, '05-learn');
    await tap(page, 'e2', 'e4'); await page.waitForFunction(() => window.__nc.course().back); await shot(page, '06-slip');
    for (await mine(); !await page.evaluate(() => window.__nc.course().done); await mine()) {
      await page.click('#btn-hint'); await page.waitForFunction(() => window.__nc.course().play);
      const u = await page.evaluate(() => window.__nc.course().play); await tap(page, u.slice(0, 2), u.slice(2, 4));
      if (u[4]) await page.locator('#promo-pieces button').first().click();
      await page.waitForTimeout(120);
    }
    await shot(page, '07-done');
  }
  await page.context().close();
}
else if (mode === 'why') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const { moves, s } = JSON.parse(readFileSync(new URL('../test/fixtures/priya-review.json', import.meta.url), 'utf8')), over = { result: { result: '1-0', reason: 'checkmate' }, endedAt: 1 };
  const page = await open('priya', 'w', START_FEN, large, moves, 'g-priya', over, { 'neutrochess:v1:history': { games: { 'g-priya': { at: 1, g: { id: 'g-priya', opp: 'priya', color: 'w', chose: 'w', fen: START_FEN, moves, hints: 0, undos: 0, startedAt: 1, ...over }, s } } } });
  const at = (k) => page.click(`#moves .san[data-ply="${k}"]`), shot = async (name) => { await page.waitForTimeout(1500); await page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 }); };
  if (await page.locator('#home.open').count()) await page.click('#continue-game');
  await at(5); await shot('01-hung-bishop');
  await at(27); await shot('02-missed-mate');
  if (await page.locator('#why').count()) { await page.click('#show-why'); await page.waitForTimeout(6000); await shot('03-line'); await page.click('#return-live'); }
  await page.waitForSelector('#btn-try:not(:disabled)'); await page.click('#btn-try');
  await page.click('#squares .sq[aria-label^="f3,"]'); await page.click('#squares .sq[aria-label^="a3"]'); await shot('04-try-solved');
  await page.context().close();
}
else if (mode === 'plates') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const page = await open('tomasz', 'w', START_FEN, large, ['e2e4', 'e7e5']);
  await yours(page);
  await page.click('#btn-options'); await page.click('#opt-home'); await page.waitForSelector('#home.open'); await page.click('#tab-solo');
  for (const [k, who] of ['marco', 'femi'].entries()) {
    await page.click(`.opp-card[data-opp="${who}"]`); await page.locator('#opp-plate').scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
    await page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}0${k + 4}-${who}.jpg`, type: 'jpeg', quality: 80 });
  }
}
else if (mode === 'resign') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const lost = 'e2e4 c7c6 g1f3 d7d5 b1c3 c8g4 h2h3 g4f3 d1f3 e7e6 f1e2 h7h6 g2g4 d8f6 f3e3 f6h4 e4d5 c6d5 c3d5 b8c6 d5c7 e8d8 c7a8 g8f6 e3g3 g7g6 g3h4 g6g5 h4g3 f6d5 c2c4'.split(' ');
  const page = await open('tomasz', 'w', START_FEN, large, lost, 'r7'), shot = (name) => page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 });
  await yours(page); await page.waitForTimeout(350); await shot('01-moment');
  await page.waitForTimeout(1500); await shot('02-after');
}
else if (mode === 'labels') for (const large of [false, true]) {
  mkdirSync(args[0], { recursive: true });
  const page = await open('tomasz', 'w', START_FEN, large, ['e2e4', 'e7e5']), wait = (ms = 700) => page.waitForTimeout(ms);
  const shot = async (name) => { await wait(); await page.screenshot({ path: `${args[0]}/393-${large ? 'large-' : ''}${name}.jpg`, type: 'jpeg', quality: 80 }); };
  await page.addInitScript(() => {
    const put = (k, data) => localStorage.setItem(`neutrochess:v1:${k}`, JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data }));
    put('records', { games: { a: { opp: 'tomasz', res: 'win', color: 'w', plies: 40, at: 5 }, b: { opp: 'tomasz', res: 'loss', color: 'b', plies: 40, at: 6 } } });
    put('settings', { sound: false, opp: 'tomasz' });
    put('story', { beaten: Object.fromEntries(['pip', 'rosa', 'marco', 'priya'].map((id, i) => [id, { at: i + 1, gid: id, ladder: 13 }])), seen: { prologue: 1, 'ch:0': 1, 'ch:1': 1, 'onward:priya': 1, 'intro:tomasz': 1 }, last: 'b' });
  });
  await page.reload(); await yours(page); await shot('01-game');
  await page.click('#btn-options'); await page.click('#opt-home'); await page.waitForSelector('#home.open');
  await page.click('#tab-solo'); await shot('02-computer');
  await page.locator('#opp-plate').scrollIntoViewIfNeeded(); if (large) await shot('03-nameplate');
  await page.click('.opp-card[data-opp="neutro"]'); await shot('04-neutro');
  await page.click('#tab-story'); await shot('05-story');
  await page.click('#tab-home'); await page.click('#go-records'); await shot('06-records');
}
else if (mode === 'praise') {
  const RECAPTURE = ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'g1f3', 'd5c4', 'e2e4', 'f8b4', 'c1g5', 'b4c3'];
  const LEGAL = ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'c8g4', 'b1c3', 'h7h6'], fb = { feedback: true };
  mkdirSync(args[0], { recursive: true });
  for (const [name, opp, moves, from, to, extra] of [
    ['01-feedback-recapture', 'priya', RECAPTURE, 'b2', 'c3', fb],
    ['02-bea-recapture', 'bea', RECAPTURE, 'b2', 'c3', { ...fb, mode: 'coach', plays: 'priya', hi: 'Hello.', said: {}, slips: [], stop: null }],
    ['03-sacrifice', 'priya', LEGAL, 'f3', 'e5', fb],
  ]) for (const large of [false, true]) {
    const page = await open(opp, 'w', START_FEN, large, moves, 'praise', extra), at = (q) => page.locator(`#squares .sq[aria-label="${q}"], #squares .sq[aria-label^="${q},"]`).click();
    await page.waitForTimeout(8000); // everything before the move is checked, as when you think
    await at(from); await at(to);
    const line = page.locator(extra.mode ? '#coach-head' : '#feedback > span').first();
    await line.filter({ hasText: /(move|Brilliant)$/ }).filter({ hasText: to }).waitFor({ timeout: 30000 });
    await yours(page); await page.waitForTimeout(800);
    await page.screenshot({ path: `${args[0]}/393${large ? '-large' : ''}-${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name, large ? 'large' : 'default', await line.textContent());
    await page.context().close();
  }
}
else {
  const [plies = 80, ...who] = args;
  await Promise.all((who.length ? who : ['pip', 'priya', 'aiko', 'ofori']).map(async (opp) => {
    const o = OPPONENTS.find((x) => x.id === opp), e = nodeEngine(), page = await open(opp, 'w', START_FEN), t = [], kinds = { back: [], rest: [] };
    await yours(page);
    for (;;) {
      const mv = await played(page), pos = new Position(START_FEN);
      for (const u of mv) pos.make(pos.moveFromUci(u));
      if (pos.status() || mv.length >= plies) break;
      const { move } = await e.request({ game: opp, fen: START_FEN, moves: mv, opts: { level: o.level, style: o.style } });
      const took = !!pos.board[pos.moveFromUci(move) >> 7 & 127];
      const tap = async (n) => { const p = await page.evaluate((q) => { const s = window.__nc.squareGeometry().find((x) => x.name === q); return s.aim || { x: s.cx, y: s.cy }; }, n); await page.touchscreen.tap(p.x, p.y); };
      const timed = page.evaluate(([k, n]) => new Promise((done) => { let t0 = 0; const tick = () => { const m = JSON.parse(localStorage.getItem(k)).data.moves.length; if (!t0 && m > n) t0 = performance.now(); if (m > n + 1 || document.body.dataset.state === 'over') done(performance.now() - t0); else setTimeout(tick, 4); }; tick(); }), [KEY, mv.length]);
      await tap(move.slice(0, 2)); await page.waitForTimeout(30); await tap(move.slice(2, 4));
      if (move[4]) { await page.waitForSelector('#promo.open'); await page.click('#promo button[data-pr="5"]'); }
      const ms = await timed; await yours(page);
      const now = await played(page);
      if (now.length > mv.length + 1 && now.length > 12) { t.push(ms); (took && now.at(-1).slice(2, 4) === move.slice(2, 4) ? kinds.back : kinds.rest).push(ms); }
    }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, med = (a) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1]), m = mean(t);
    console.log(`${opp}: ${t.length} replies, median ${med(t)} ms, average ${Math.round(m)}, spread ${(Math.sqrt(mean(t.map((x) => (x - m) ** 2))) / m).toFixed(2)}, longest ${Math.round(Math.max(...t))}; taking back ${kinds.back.length ? med(kinds.back) : '-'} (${kinds.back.length}), the rest ${med(kinds.rest)}`);
  }));
}
await browser.close();
process.exit();
