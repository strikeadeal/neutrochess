// The 3D board: hit-testing on every square in both views, both colours and three phone sizes; the view
// preference; the camera orbit on flip; reduced motion. Geometry comes from the app's own camera (window.__nc,
// exposed only under automation) and is checked against real pointer taps.
import { test, expect } from '@playwright/test';
import { seed, savedGame, sq, waitState, moves } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

const VIEW = (v) => ({ 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: v } }) });
const PHONES = [{ name: 'SE', width: 375, height: 667 }, { name: '393', width: 393, height: 852 }, { name: 'Pro Max', width: 430, height: 932 }];
// A middlegame with pieces on every rank, so silhouettes overlap squares behind them.
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];

for (const ph of PHONES) {
  for (const view of ['3d', 'flat']) {
    test.describe(`${ph.name} ${view}`, () => {
      test.use({ viewport: { width: ph.width, height: ph.height } });
      for (const color of ['w', 'b']) {
        test(`every square is hit at its centre and through its piece (${color === 'w' ? 'white' : 'black'})`, async ({ page }) => {
          const start = color === 'b' ? ['e2e4'] : [], mid = color === 'b' ? MID.slice(0, 19) : MID; // the player to move
          await seed(page, savedGame({ color, chose: color, moves: start }), VIEW(view));
          await page.goto('./');
          for (const ms of [start, mid]) {
            if (ms === mid) { // same page: write the next position and relaunch
              await page.evaluate((g) => localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 1, rev: 9, tab: 'seed', at: 0, data: g })), savedGame({ color, chose: color, moves: mid }));
              await page.reload();
            }
            await expect(page.locator('html')).toHaveClass(/assets-ready/);
            await expect(page.locator('#moves .san')).toHaveCount(ms.length);
            const r = await page.evaluate(() => {
              const g = window.__nc.squareGeometry(), bad = [];
              for (const s of g) {
                if (window.__nc.hitName(s.cx, s.cy) !== s.name) bad.push(`${s.name} centre`);
                if (s.aim && window.__nc.hitName(s.aim.x, s.aim.y) !== s.name) bad.push(`${s.name} piece`);
                // the inner part of every square stays its own, whatever stands in front of it
                for (const [dx, dy] of [[-0.3, 0], [0.3, 0], [0, 0.3]]) if (window.__nc.hitName(s.cx + dx * s.w, s.cy + dy * s.h) !== s.name) bad.push(`${s.name} ${dx},${dy}`);
              }
              return { bad, minW: Math.min(...g.map((s) => s.w)), minH: Math.min(...g.map((s) => s.h)), view: window.__nc.view() };
            });
            expect(r.view).toBe(view);
            expect(r.bad, 'taps that would land on another square').toEqual([]);
            // Floors from DECISIONS.md section 15: no square smaller than this, on the smallest phone too.
            expect(r.minW).toBeGreaterThan(view === 'flat' ? 46 : 43);
            expect(r.minH).toBeGreaterThan(view === 'flat' ? 46 : 36);
          }
          // Real pointer taps through the whole event path: tap each of the player's pieces where it is drawn
          // (selects it), then tap it again (deselects).
          const mine = await page.evaluate((c) => window.__nc.squareGeometry().filter((s) => s.aim && document.querySelector(`#squares .sq[aria-label^="${s.name},"]`).getAttribute('aria-label').includes(c)).map((s) => s.name), color === 'w' ? 'white' : 'black');
          expect(mine.length).toBeGreaterThan(10);
          for (const name of mine) {
            const s = await page.evaluate((n) => window.__nc.squareGeometry().find((x) => x.name === n), name);
            await page.mouse.click(s.aim.x, s.aim.y);
            await expect(sq(page, name)).toHaveAttribute('aria-label', /selected/);
            await page.mouse.click(s.aim.x, s.aim.y);
            await expect(page.locator('#squares .sq.sel')).toHaveCount(0);
          }
        });
      }
    });
  }
}

test('the view is a remembered preference in its own key; settings keep their shape', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  const before = await page.evaluate(() => localStorage.getItem('neutrochess:v1:settings'));
  expect(await page.evaluate(() => window.__nc.view())).toBe('3d');
  await page.click('#btn-options');
  await page.click('.views button[data-view="flat"]');
  await expect(page.locator('.views button[data-view="flat"]')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => window.__nc.view())).toBe('flat');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:view'))).data).toEqual({ view: 'flat' });
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:settings'))).toBe(before);
  await page.click('#sheet-options [data-close]');
  // a move works in the flat view, then the choice survives a relaunch
  await page.mouse.click(...(await centre(page, 'e2')));
  await page.mouse.click(...(await centre(page, 'e4')));
  await waitState(page, 'player');
  expect((await moves(page))[0]).toBe('e4');
  await page.reload();
  expect(await page.evaluate(() => window.__nc.view())).toBe('flat');
  const g = await page.evaluate(() => window.__nc.squareGeometry().find((s) => s.name === 'a8'));
  expect(Math.abs(g.w - g.h)).toBeLessThan(0.5); // straight down: square squares
});

async function centre(page, name) {
  const s = await page.evaluate((n) => window.__nc.squareGeometry().find((x) => x.name === n), name);
  return [s.cx, s.cy];
}

test('flip orbits the camera and lands flipped; a tap during the orbit finishes it at once', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  const a1 = await centre(page, 'a1');
  await page.click('#btn-options');
  await page.click('#opt-flip');
  await expect(page.locator('#board')).toHaveClass(/spinning/);
  await page.mouse.click(...a1); // mid-orbit: finishes the orbit, then is handled as a normal tap
  await expect(page.locator('#board')).not.toHaveClass(/spinning/);
  const after = await centre(page, 'a1');
  expect(after[1]).toBeLessThan(a1[1] - 100); // a1 is now on the far side
  expect(after[0]).toBeGreaterThan(a1[0] + 200);
  await page.mouse.click(...(await centre(page, 'e2')));
  await expect(sq(page, 'e2')).toHaveAttribute('aria-label', /selected/);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('moves land at once and the mated king is down immediately', async ({ page }) => {
    await seed(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }));
    await page.goto('./');
    await page.mouse.click(...(await centre(page, 'h5')));
    await page.mouse.click(...(await centre(page, 'f7')));
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#scene')).length);
    expect(running).toBe(0);
    await expect(page.locator('#pieces .pc.fallen')).toHaveCount(1);
    await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  });
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('a touch tap onto the promotion square opens the picker and it stays open', async ({ page }) => {
    await seed(page, savedGame({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', opp: 'neutro' }));
    await page.goto('./');
    await page.touchscreen.tap(...(await centre(page, 'a7')));
    await expect(sq(page, 'a7')).toHaveAttribute('aria-label', /selected/);
    await page.touchscreen.tap(...(await centre(page, 'a8')));
    await page.waitForTimeout(400); // the tap's trailing click has arrived by now
    await expect(page.locator('#promo')).toHaveClass(/open/);
    const b = await page.locator('[aria-label="Promote to rook"]').boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(sq(page, 'a8')).toHaveAttribute('aria-label', /white rook/);
    expect((await moves(page))[0]).toBe('a8=R');
  });
});
