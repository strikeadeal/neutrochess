// Dev-only (not shipped, not run in CI): plays Story mode through by touch, offline, under /neutrochess/ (DECISIONS §24).
//   node tools/build.mjs && node tools/story-run.mjs
// Needs Stockfish (`stockfish` on PATH, or STOCKFISH=/path): it chooses your moves, which are then made by tapping the
// squares. The first two games and the boss game are played out on the board. The rungs between are started from
// their challenge cards and given a result with the test hook (__nc.endStory), which is said each time. Covers a loss by
// resignation and a retry, a draw, leaving mid-game (the page is closed and relaunched) and resuming, finishing the
// story, and replaying a beaten opponent. Stockfish is only a measuring stick here; nothing from it is bundled.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4181, URL = `http://localhost:${PORT}/neutrochess/`, SHOTS = process.env.SHOTS || '';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 500));

class Stockfish {
  constructor() { this.p = spawn(process.env.STOCKFISH || 'stockfish'); this.buf = ''; this.wait = null; this.p.stdout.on('data', (d) => { this.buf += d; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); if (this.wait && this.wait.test(l)) { const w = this.wait; this.wait = null; w.resolve(l); } } }); }
  ask(cmd, test) { return new Promise((resolve) => { this.wait = { test, resolve }; this.p.stdin.write(cmd + '\n'); }); }
  async best(fen, ms) { this.p.stdin.write(`position fen ${fen}\n`); return (await this.ask(`go movetime ${ms}`, (l) => l.startsWith('bestmove'))).split(' ')[1]; }
}
const sf = new Stockfish();
await sf.ask('uci', (l) => l === 'uciok');

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
let page = await context.newPage();
const errors = [];
const watch = (p) => p.on('pageerror', (e) => errors.push(e.message));
watch(page);
const hook = () => page.evaluate(() => window.__nc.story());
const state = () => page.evaluate(() => document.body.dataset.state);
const sq = (name) => `#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`;
let shot = 0;
const snap = async (name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${String(++shot).padStart(2, '0')}-${name}.png` }); } };
const expectText = async (sel, re) => { const t = await page.textContent(sel); if (!re.test(t)) throw new Error(`${sel}: "${t}" doesn't match ${re}`); return t; };

// Reads cards (Continue) until a challenge; returns the titles read.
async function readCards() {
  const seen = [];
  for (let i = 0; i < 12; i++) {
    await page.waitForSelector('#story-scene.open');
    await page.waitForTimeout(350);
    seen.push(await page.textContent('#beat-title'));
    if ((await page.textContent('#beat-next')).startsWith('Play')) return seen;
    await page.tap('#beat-next');
  }
  throw new Error('no challenge after the cards');
}
// One move of yours, by tapping squares; with a promotion, the piece in the picker.
async function tapMove(uci) {
  await page.tap(sq(uci.slice(0, 2)));
  await page.tap(sq(uci.slice(2, 4)));
  if (uci[4]) { await page.waitForSelector('#promo.open'); await page.tap(`#promo button[data-pr="${{ n: 2, b: 3, r: 4, q: 5 }[uci[4]]}"]`); }
}
// Plays the Story game on screen to its end (or for `limit` of your moves), Stockfish choosing, every move a tap.
async function play(ms, limit = Infinity) {
  for (let n = 0; n < limit; n++) {
    await page.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state), null, { timeout: 60000 });
    const g = (await hook()).game;
    if (g.result) return g.result;
    await tapMove(await sf.best(g.fen, ms));
    await page.waitForFunction((k) => { const s = window.__nc.story().game; return !!s.result || (s.moves >= k + 2 && document.body.dataset.state === 'player'); }, g.moves, { timeout: 60000 });
  }
  return null;
}
const outcome = (g) => (!g.result ? null : g.result.result === '1/2-1/2' ? 'draw' : (g.result.result === '1-0') === (g.color === 'w') ? 'win' : 'loss');
async function cardShows(re) { await page.waitForSelector('#sheet-over.open'); await page.waitForTimeout(400); return expectText('#over-rematch', re); }

try {
  // Install, then offline for the rest.
  await page.goto(URL);
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#home.open');
  log('offline:', !(await page.evaluate(() => navigator.onLine)), '| version', await page.textContent('#about-version'));

  // The prologue, then Pip.
  await page.tap('#tab-story'); await page.tap('#play'); // Home's Story tab (§34)
  log('cards:', (await readCards()).join(' / '));
  await snap('challenge-pip');
  await page.tap('#beat-next');
  await page.waitForFunction(() => window.__nc.story().game);
  log('game 1:', JSON.stringify((await hook()).game).slice(0, 80), '| hint hidden', await page.isHidden('#btn-hint'), '| undo hidden', await page.isHidden('#btn-undo'));
  await play(150, 3);
  await snap('game-pip');
  await page.tap('#btn-resign'); await page.tap('#resign-confirm');
  log('resigned: card says', await cardShows(/^Try again as Black$/));
  await snap('loss');
  await page.tap('#over-rematch');

  // Game 2: Pip, as Black, played out.
  const r2 = await play(150);
  log('game 2 (Pip, Black):', outcome((await hook()).game), JSON.stringify(r2), (await hook()).game.moves, 'plies');
  await cardShows(/^Continue$/);
  await snap('win-pip');
  await page.tap('#over-rematch');
  log('cards:', (await readCards()).join(' / '));
  await page.tap('#beat-next');

  // Game 3: Rosa, as White, played out.
  await page.waitForFunction(() => window.__nc.story().game && window.__nc.story().game.opp === 'rosa');
  const r3 = await play(150);
  log('game 3 (Rosa, White):', outcome((await hook()).game), JSON.stringify(r3), (await hook()).game.moves, 'plies');
  await cardShows(/^Continue$/);
  await page.tap('#over-rematch');
  log('cards:', (await readCards()).join(' / '));
  await page.tap('#beat-next');

  // Marco: leave mid-game (the app is closed and relaunched, offline), resume, then a draw (hook) and a retry.
  await page.waitForFunction(() => window.__nc.story().game && window.__nc.story().game.opp === 'marco');
  await play(150, 2);
  const before = (await hook()).game;
  await page.close();
  page = await context.newPage(); watch(page);
  await page.goto(URL);
  await page.waitForFunction(() => window.__nc && window.__nc.story().game);
  const after = (await hook()).game;
  log('relaunched mid-game:', after.id === before.id && after.moves === before.moves ? 'resumed exactly' : 'NOT RESUMED', `(${after.moves} plies, ${after.opp})`, '| hint hidden', await page.isHidden('#btn-hint'));
  await page.evaluate(() => window.__nc.endStory('draw'));
  log('Marco, hook: draw; card says', await cardShows(/^Try again as /));
  await page.tap('#over-rematch');
  await page.waitForFunction((id) => window.__nc.story().game && window.__nc.story().game.id !== id, after.id);
  await page.evaluate(() => window.__nc.endStory('win'));
  log('Marco, hook: win; card says', await cardShows(/^Continue$/));

  // Priya to Emil: each started from their challenge card, then a win by the hook.
  for (const id of ['priya', 'tomasz', 'aiko', 'ines', 'ofori', 'emil']) {
    await page.tap('#over-rematch');
    log('cards:', (await readCards()).join(' / '));
    await page.tap('#beat-next');
    await page.waitForFunction((o) => window.__nc.story().game && window.__nc.story().game.opp === o && !window.__nc.story().game.result, id);
    await page.evaluate(() => window.__nc.endStory('win'));
    log(`${id}, hook: win; card says`, await cardShows(/^Continue$/));
  }

  // The boss, played out on the board (up to three tries, colours alternating).
  await page.tap('#over-rematch');
  const boss = await readCards();
  log('cards:', boss.join(' / '));
  await snap('boss-challenge');
  await page.tap('#beat-next');
  let won = false;
  for (let t = 1; t <= 3 && !won; t++) {
    await page.waitForFunction(() => window.__nc.story().game && window.__nc.story().game.opp === 'neutro' && !window.__nc.story().game.result);
    const g0 = (await hook()).game, t0 = Date.now();
    await play(400);
    const g = (await hook()).game;
    log(`boss game ${t} (Neutro, ${g0.color === 'w' ? 'White' : 'Black'}):`, outcome(g), JSON.stringify(g.result), g.moves, 'plies', `${Math.round((Date.now() - t0) / 1000)} s`);
    won = outcome(g) === 'win';
    await snap(`boss-${outcome(g)}`);
    if (!won) { log('card says', await cardShows(/^Try again as /)); await page.tap('#over-rematch'); }
  }
  if (!won) throw new Error('Neutro was not beaten in three tries');
  log('card says', await cardShows(/^Continue$/));
  await page.tap('#over-rematch');
  const fin = [];
  for (let i = 0; i < 8; i++) {
    if (!(await page.evaluate(() => window.__nc.story().beat))) break;
    await page.waitForTimeout(350);
    fin.push(await page.textContent('#beat-title'));
    if (fin.length === 2) await snap('finale');
    await page.tap('#beat-next');
  }
  await page.waitForSelector('#story.open');
  log('finale:', fin.join(' / '), '| ladder:', await page.textContent('.ladder-status'), '| done:', !!(await hook()).progress.done);

  // Replay a beaten opponent: Ines, from her plate. A replay changes nothing.
  const p0 = JSON.stringify((await hook()).progress.beaten);
  await page.tap('#story-body [data-rung="ines"]');
  log('replay card:', await page.textContent('#beat-kick'), '|', await page.textContent('#beat-next'));
  await page.tap('#beat-next');
  await page.waitForFunction(() => window.__nc.story().game && window.__nc.story().game.opp === 'ines');
  await play(150, 2);
  await page.tap('#btn-resign'); await page.tap('#resign-confirm');
  log('replay resigned: card says', await cardShows(/^Play again as /), '| progress unchanged:', JSON.stringify((await hook()).progress.beaten) === p0);
  log('errors:', errors.length ? errors : 'none');
} finally {
  sf.p.kill();
  await browser.close();
  server.kill();
}
