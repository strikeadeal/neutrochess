// Plays complete games in a real browser (WebKit by default) through the UI only, across opponents, views,
// themes, input methods and motion settings. Dev-only; results are recorded in VERIFICATION.md.
//   (serve a build on 4175)  node tools/playthrough.mjs [chromium] > review/after/playthrough.json
// The player is a greedy mover (mate > biggest capture > check > random), so games end in reasonable time.
// Input "touch" taps where things are drawn (a piece's body, a square's centre); "voiceover" focuses the square
// buttons and activates them with Enter, which is the path VoiceOver's double-tap takes.
import { webkit, chromium } from '@playwright/test';
import { Position } from '../src/chess.js';

const engine = process.argv.includes('chromium') ? chromium : webkit;
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
const ALL = [
  { opp: 'Pip', color: 'White', view: '3d', theme: 'sage', input: 'touch', reduced: false },
  { opp: 'Marco', color: 'Black', view: '3d', theme: 'walnut', input: 'voiceover', reduced: true },
  { opp: 'Aiko', color: 'White', view: '2d', theme: 'slate', input: 'touch', reduced: false },
  { opp: 'Rosa', color: 'Black', view: '3d', theme: 'slate', input: 'touch', reduced: true },
  { opp: 'Tomasz', color: 'White', view: '2d', theme: 'walnut', input: 'voiceover', reduced: false },
  { opp: 'Neutro', color: 'Black', view: '3d', theme: 'sage', input: 'touch', reduced: false },
  { opp: 'Priya', color: 'Black', view: '2d', theme: 'sage', input: 'touch', reduced: true },
];
const GAMES = process.env.GAME ? [ALL[+process.env.GAME]] : ALL;
const VAL = [0, 1, 3, 3, 5, 9, 0];
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });

function choose(pos) {
  const legal = pos.legalMoves();
  let best = null, score = -1e9;
  for (const m of legal) {
    const uci = pos.uci(m), to = (uci.charCodeAt(2) - 97) + 16 * (uci.charCodeAt(3) - 49);
    let s = Math.random();
    const victim = pos.board[to];
    if (victim) s += 10 * VAL[victim & 7];
    pos.make(m);
    const st = pos.status();
    if (st && st.reason === 'checkmate') s += 1000;
    else if (pos.inCheck()) s += 2;
    if (st && st.result === '1/2-1/2') s -= 50;
    pos.unmake();
    if (s > score) { score = s; best = m; }
  }
  return best;
}

const results = [];
const browser = await engine.launch();
for (const g of GAMES) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: g.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(`if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear();
    localStorage.setItem('neutrochess:v1:settings', ${JSON.stringify(env({ sound: false, theme: g.theme }))});
    localStorage.setItem('neutrochess:v1:view', ${JSON.stringify(env({ view: g.view }))}); }`);
  await page.goto(base);
  await page.locator('.opp-card', { hasText: g.opp }).click();
  await page.locator('#color-pick button', { hasText: g.color }).click();
  await page.click('#play');
  const t0 = Date.now();
  const geo = (name) => page.evaluate((n) => window.__nc.squareGeometry().find((s) => s.name === n), name);
  const act = async (name) => {
    if (g.input === 'voiceover') {
      await page.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).focus();
      await page.keyboard.press('Enter');
    } else {
      const s = await geo(name), p = s.aim || { x: s.cx, y: s.cy };
      await page.touchscreen.tap(p.x, p.y);
    }
  };
  let plies = 0, promotions = 0, result = null;
  for (let turn = 0; turn < 160; turn++) {
    await page.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state), null, { timeout: 90000 });
    if (await page.evaluate(() => document.body.dataset.state) === 'over') break;
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).data;
    const pos = new Position(stored.fen);
    for (const u of stored.moves) pos.make(pos.moveFromUci(u));
    const m = choose(pos), uci = pos.uci(m);
    await act(uci.slice(0, 2));
    await page.locator('#squares .sq.sel').waitFor({ timeout: 5000 });
    await act(uci.slice(2, 4));
    if (uci.length > 4) {
      promotions++;
      await page.locator('#promo.open').waitFor({ timeout: 5000 }).catch(async (e) => {
        const s = await geo(uci.slice(2, 4));
        console.error('promotion did not open', uci, JSON.stringify(s), await page.evaluate(([x, y]) => window.__nc.hitName(x, y), [s.aim ? s.aim.x : s.cx, s.aim ? s.aim.y : s.cy]), await page.evaluate(() => [document.querySelector('#squares .sq.sel')?.getAttribute('aria-label'), document.body.dataset.state]));
        throw e;
      });
      const q = page.locator('[aria-label="Promote to queen"]');
      if (g.input === 'voiceover') { await q.focus(); await page.keyboard.press('Enter'); } else { const b = await q.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
    }
    await page.waitForFunction((n) => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length > n, stored.moves.length, { timeout: 10000 });
  }
  if (await page.evaluate(() => document.body.dataset.state) !== 'over') { await page.click('#btn-resign'); await page.click('#resign-confirm'); }
  await page.locator('#sheet-over.open').waitFor({ timeout: 10000 });
  const fin = JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).data;
  plies = fin.moves.length; result = fin.result;
  const title = await page.locator('#over-title').textContent();
  results.push({ ...g, plies, promotions, result, card: title, seconds: Math.round((Date.now() - t0) / 1000), errors });
  console.error(JSON.stringify(results[results.length - 1]));
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify({ engine: engine === webkit ? 'webkit' : 'chromium', games: results }, null, 1));
