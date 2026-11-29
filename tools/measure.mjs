// Before/after measurements for the 3D redesign (dev-only). Serve a build first:
//   DIST=dist node tools/serve.mjs 4175 &   node tools/measure.mjs [webkit|chromium] > review/<label>/measure.json
// Measures, per phone size: launch -> first tap that responds; frame intervals during a move and a capture;
// the smallest on-screen square and piece; simulated finger-tap accuracy per square (both colours).
import { webkit, chromium } from '@playwright/test';

const useChromium = process.argv.includes('chromium');
const engine = useChromium ? chromium : webkit;
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
const view = (process.argv.find((a) => a.startsWith('--view=')) || '').slice(7) || null;
// px per mm on each phone (CSS px = pt): SE 326 ppi @2x, the others 460 ppi @3x.
const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0', pxmm: 326 / 2 / 25.4 },
  { name: '393', width: 393, height: 852, safe: '59,34', pxmm: 460 / 3 / 25.4 },
  { name: 'promax', width: 430, height: 932, safe: '59,34', pxmm: 460 / 3 / 25.4 },
];
// Finger touch error: FFitts law (Bi, Li & Zhai, CHI 2013) measured sigma_a ~1.5 mm for index-finger taps.
const SIGMA_MM = 1.5;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
const seed = (g, extra = {}) => `if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded','1'); localStorage.clear();
  ${g ? `localStorage.setItem('neutrochess:v1:game', ${JSON.stringify(env(g))});` : ''}
  localStorage.setItem('neutrochess:v1:settings', ${JSON.stringify(env({ sound: false, ...extra }))});
  ${view ? `localStorage.setItem('neutrochess:v1:view', ${JSON.stringify(env({ view }))});` : ''} }`;
const game = (extra) => ({ id: 'm' + Math.random().toString(36).slice(2, 7), opp: 'pip', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, ...extra });
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];

const sqCenter = async (p, name) => {
  const b = await p.locator(`#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

async function throttle(page) {
  if (!useChromium) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

// Frame intervals from rAF for `ms` after `act` (the page's own animation work, as the compositor sees it).
async function frames(page, act, ms = 1200) {
  await page.evaluate(() => { window.__f = []; let last = performance.now(); const tick = (t) => { window.__f.push(t - last); last = t; if (window.__f.length < 400) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await act();
  await page.waitForTimeout(ms);
  const f = (await page.evaluate(() => window.__f)).slice(2).sort((a, b) => a - b);
  const q = (x) => +f[Math.min(f.length - 1, Math.floor(x * f.length))].toFixed(1);
  return { frames: f.length, p50: q(0.5), p95: q(0.95), max: +f[f.length - 1].toFixed(1), over25ms: f.filter((x) => x > 25).length };
}

const browser = await engine.launch();
const report = { engine: useChromium ? 'chromium (4x CPU throttle)' : 'webkit', view: view || 'default', phones: {} };
for (const ph of PHONES) {
  const r = (report.phones[ph.name] = {});
  const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  // 1. Launch -> first responsive tap: a game in progress; tap e2 from DOMContentLoaded until it is selected.
  {
    const page = await ctx.newPage();
    await page.addInitScript(seed(game()));
    await throttle(page);
    await page.goto(`${base}?debugsafe=${ph.safe}`, { waitUntil: 'domcontentloaded' });
    let selected = false, tries = 0;
    while (!selected && tries++ < 100) {
      const c = await sqCenter(page, 'e2');
      await page.mouse.click(c.x, c.y);
      selected = await page.evaluate(() => !!document.querySelector('#squares .sq[aria-label^="e2,"][aria-label*="selected"]'));
    }
    r.launchToFirstTapMs = +(await page.evaluate(() => performance.now())).toFixed(0);
    r.launchTries = tries;
    await page.close();
  }

  // 2. Frame intervals during a move (with the computer's reply) and during a capture.
  {
    const page = await ctx.newPage();
    await page.addInitScript(seed(game()));
    await throttle(page);
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(2000);
    const a = await sqCenter(page, 'e2'), b = await sqCenter(page, 'e4');
    await page.mouse.click(a.x, a.y);
    await page.waitForTimeout(300);
    r.moveFrames = await frames(page, () => page.mouse.click(b.x, b.y), 2200);
    await page.close();
  }
  {
    const page = await ctx.newPage();
    await page.addInitScript(seed(game({ opp: 'priya', moves: MID })));
    await throttle(page);
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(2000);
    const a = await sqCenter(page, 'b3'), b = await sqCenter(page, 'b7');
    await page.mouse.click(a.x, a.y);
    await page.waitForTimeout(300);
    r.captureFrames = await frames(page, () => page.mouse.click(b.x, b.y), 1200);
    await page.close();
  }

  // 3/4. Square and piece sizes, and simulated tap accuracy, for both colours.
  for (const color of ['w', 'b']) {
    const page = await ctx.newPage();
    await page.addInitScript(seed(game({ color, chose: color, opp: 'pip', moves: color === 'b' ? ['e2e4'] : [] })));
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(1500);
    r[color] = await page.evaluate(({ sigma }) => {
      // The app's own hit-test if it exposes one; otherwise (the first release) the flat grid's, identical to its sqFromPoint.
      const api = window.__nc;
      const board = document.getElementById('board').getBoundingClientRect();
      const names = [...document.querySelectorAll('#squares .sq')].map((b) => b.getAttribute('aria-label').split(',')[0]);
      const flatHit = (x, y) => {
        const s = board.width / 8, vx = Math.floor((x - board.left) / s), vy = Math.floor((y - board.top) / s);
        return vx < 0 || vx > 7 || vy < 0 || vy > 7 ? null : names[vy * 8 + vx];
      };
      const hit = api ? (x, y) => api.hitName(x, y) : flatHit;
      // Target point and size of each square: the app's projected geometry, else the flat grid.
      const geo = api ? api.squareGeometry() : names.map((n, v) => {
        const s = board.width / 8;
        return { name: n, cx: board.left + (v % 8 + 0.5) * s, cy: board.top + (Math.floor(v / 8) + 0.5) * s, w: s, h: s, aim: null };
      });
      let seedr = 12345; const rnd = () => ((seedr = (seedr * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      // Aim where a player would: the centre of the region on screen that actually selects this square (its
      // visible piece, or its visible floor). Its area is the effective target size.
      const region = (g) => {
        let sx = 0, sy = 0, n = 0;
        for (let y = g.cy - 1.6 * g.h; y <= g.cy + 1.0 * g.h; y += 1.5) for (let x = g.cx - 1.0 * g.w; x <= g.cx + 1.0 * g.w; x += 1.5) {
          if (hit(x, y) === g.name) { sx += x; sy += y; n++; }
        }
        return n ? { x: sx / n, y: sy / n, area: n * 2.25 } : { x: g.cx, y: g.cy, area: 0 };
      };
      const N = 600, out = [];
      for (const g of geo) {
        const rg = region(g), ax = rg.x, ay = rg.y;
        let ok = 0;
        for (let i = 0; i < N; i++) if (hit(Math.min(innerWidth - 0.5, Math.max(0.5, ax + gauss() * sigma)), ay + gauss() * sigma) === g.name) ok++; // a finger can't land beyond the screen edge
        out.push({ name: g.name, w: +g.w.toFixed(1), h: +g.h.toFixed(1), rate: ok / N, centreOk: hit(g.cx, g.cy) === g.name, area: Math.round(rg.area) });
      }
      const far = out.slice(0, 8), near = out.slice(56);
      const minBy = (k) => out.reduce((a, b) => (b[k] < a[k] ? b : a));
      const pc = [...document.querySelectorAll('#pieces .pc')].map((e) => e.getBoundingClientRect());
      const pieceInfo = api && api.view() === '3d' ? api.pieceSizes() : { minW: Math.min(...pc.map((b) => b.width * 0.56)), minH: Math.min(...pc.filter((b, i) => true).map((b) => b.height * 0.5)) };
      return {
        smallestSquare: { name: minBy('h').name, w: minBy('h').w, h: minBy('h').h, narrowest: minBy('w').w },
        largestSquare: { w: Math.max(...out.map((o) => o.w)), h: Math.max(...out.map((o) => o.h)) },
        allCentresHit: out.every((o) => o.centreOk),
        tapRate: { farRank: +(far.reduce((a, b) => a + b.rate, 0) / 8).toFixed(3), nearRank: +(near.reduce((a, b) => a + b.rate, 0) / 8).toFixed(3), worstSquare: minBy('rate').name, worst: +minBy('rate').rate.toFixed(3), smallestTarget: minBy('area').name, smallestTargetArea: minBy('area').area, mean: +(out.reduce((a, b) => a + b.rate, 0) / 64).toFixed(3) },
        piece: pieceInfo,
      };
    }, { sigma: SIGMA_MM * ph.pxmm });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
