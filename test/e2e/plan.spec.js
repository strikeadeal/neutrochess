// Plan mode (the Plan key): the board draws arrows and marks squares instead of moving, in both views. Arrows and
// marks belong to the position they were drawn on, and nothing is saved.
import { test, expect } from '@playwright/test';
import { seed, savedGame, sq, waitState, moves, stored } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

const VIEW = (v) => ({ 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: v } }) });
const geo = (page, name) => page.evaluate((n) => window.__nc.squareGeometry().find((q) => q.name === n), name);
const arrows = (page) => page.locator('#arrows g.plan path[fill="none"]'); // one shaft per arrow
async function drawArrow(page, from, to) {
  const a = (await geo(page, from)).aim, b = await geo(page, to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.cx) / 2, (a.y + b.cy) / 2, { steps: 4 });
  await page.mouse.move(b.cx, b.cy, { steps: 4 });
  await page.mouse.up();
}
const tapAt = async (page, name) => { const g = await geo(page, name), p = g.aim || { x: g.cx, y: g.cy }; await page.touchscreen.tap(p.x, p.y); }; // a piece where it's drawn

for (const view of ['3d', '2d']) {
  test(`plan mode draws arrows and marks squares instead of moving; drawing again removes them (${view})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip' }), VIEW(view));
    await page.goto('./');
    await page.click('#btn-plan');
    await expect(page.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true');

    await drawArrow(page, 'e2', 'e4');
    await expect(arrows(page)).toHaveCount(1);
    // Centre to centre, in square units (white at the bottom: e2 is column 4, row 6); the tip is on e4's centre.
    await expect(arrows(page).first()).toHaveAttribute('d', /^M4\.5 6\.5L4\.5 /);
    await expect(page.locator('#arrows g.plan path[stroke="none"]').first()).toHaveAttribute('d', /^M4\.5 4\.5L/);
    await drawArrow(page, 'g1', 'f3'); // a knight's arrow is an L, long leg first: g1 -> g3 -> f3
    await expect(arrows(page).nth(1)).toHaveAttribute('d', /^M6\.5 7\.5L6\.5 5\.5L/);
    await tapAt(page, 'f7');
    await expect(page.locator('.sq.mark')).toHaveCount(1);
    await expect(sq(page, 'f7')).toHaveAttribute('aria-label', /, marked/);
    expect(await moves(page)).toEqual([]); // nothing moved
    expect((await stored(page)).data.moves).toEqual([]);

    await drawArrow(page, 'e2', 'e4'); // again: removed
    await tapAt(page, 'f7');
    await expect(arrows(page)).toHaveCount(1);
    await expect(page.locator('.sq.mark')).toHaveCount(0);

    await page.click('#btn-plan'); // leaving plan mode keeps the plan on the board...
    await expect(page.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'false');
    await expect(arrows(page)).toHaveCount(1);
    await tapAt(page, 'e2'); // ...and the board moves pieces again
    await tapAt(page, 'e4');
    await expect.poll(() => moves(page)).toEqual(['e4']);
    await expect(arrows(page)).toHaveCount(0); // a new position starts a clean plan
    await waitState(page, 'player');
  });
}

test('plan mode by keyboard or VoiceOver: start square, then target; the same square twice marks it', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  await page.click('#btn-plan');
  for (const name of ['d2', 'd4', 'b1', 'b1']) {
    await sq(page, name).focus();
    await page.keyboard.press('Enter');
    if (name === 'd2') await expect(sq(page, 'd2')).toHaveAttribute('aria-label', /arrow starts here/);
  }
  await expect(arrows(page)).toHaveCount(1);
  await expect(sq(page, 'b1')).toHaveAttribute('aria-label', /, marked/);
  expect(await moves(page)).toEqual([]);
});
