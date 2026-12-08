// Plan mode (the Plan key): the board draws arrows and marks squares instead of moving, in both views, and Erase
// (the Undo key while planning) removes them. Arrows and marks belong to the position they were drawn on; nothing is saved.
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

for (const view of ['3d', '2d']) {
  test(`Erase removes lines and marks by tap and by swipe, then goes back to drawing (${view})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip' }), VIEW(view));
    await page.goto('./');
    await expect(page.locator('#btn-erase')).toBeHidden();
    await page.click('#btn-plan');
    await expect(page.locator('#btn-undo')).toBeHidden(); // while planning, Undo becomes Erase
    await expect(page.locator('#btn-erase')).toBeDisabled(); // nothing to erase yet
    await drawArrow(page, 'e2', 'e4');
    await drawArrow(page, 'd2', 'd4');
    await drawArrow(page, 'g1', 'f3');
    await tapAt(page, 'f7');
    await page.click('#btn-erase');
    await expect(page.locator('#btn-erase')).toHaveAttribute('aria-pressed', 'true');
    const at = async (n) => { const g = await geo(page, n); return [g.cx, g.cy]; };

    await page.touchscreen.tap(...(await at('e3'))); // on the e2-e4 shaft only
    await expect(arrows(page)).toHaveCount(2);
    // One quick swipe along the third rank (3 pointer events) crosses d2-d4 and the knight's g3-f3 leg.
    const [a, b] = [await at('c3'), await at('h3')];
    await page.mouse.move(...a);
    await page.mouse.down();
    await page.mouse.move(...b, { steps: 3 });
    await page.mouse.up();
    await expect(arrows(page)).toHaveCount(0);
    await expect(page.locator('.sq.mark')).toHaveCount(1); // the swipe didn't pass f7
    await expect(page.locator('#btn-erase')).toHaveAttribute('aria-pressed', 'true');

    await page.touchscreen.tap(...(await at('f7')));
    await expect(page.locator('.sq.mark')).toHaveCount(0);
    await expect(page.locator('#btn-erase')).toHaveAttribute('aria-pressed', 'false'); // nothing left: drawing again
    await expect(page.locator('#btn-erase')).toBeDisabled();
    await drawArrow(page, 'b1', 'c3');
    await expect(arrows(page)).toHaveCount(1);
    expect(await moves(page)).toEqual([]);

    await page.click('#btn-plan');
    await expect(page.locator('#btn-undo')).toBeVisible();
    await expect(page.locator('#btn-erase')).toBeHidden();
  });
}

test('plan mode by keyboard or VoiceOver: start square, then target; the same square twice marks it; Erase by square', async ({ page }) => {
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
  await expect(sq(page, 'd2')).toHaveAttribute('aria-label', /, arrow to d4/);
  await expect(sq(page, 'd4')).toHaveAttribute('aria-label', /, arrow from d2/);
  expect(await moves(page)).toEqual([]);

  await page.click('#btn-erase'); // choosing a square erases its mark and the arrows that start or end there
  for (const name of ['d4', 'b1']) {
    await sq(page, name).focus();
    await page.keyboard.press('Enter');
  }
  await expect(arrows(page)).toHaveCount(0);
  await expect(page.locator('.sq.mark')).toHaveCount(0);
  await expect(page.locator('#btn-erase')).toHaveAttribute('aria-pressed', 'false');
});

// B1 (REVIEW rank 3): a mark shows on a dark square as on a light one, in every board palette. The 2D dark squares' background
// shorthand came later than the mark and erased its image, so d4 said "marked" and looked the same.
const SET = (theme) => ({ 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false, theme } }) });
const colourAt = async (page, name) => { // the colour actually drawn at a square's middle (both squares are empty here)
  const png = (await sq(page, name).screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return [...g.getImageData(img.width >> 1, img.height >> 1, 1, 1).data.slice(0, 3)];
  }, png);
};
for (const theme of ['sage', 'walnut', 'slate']) {
  test(`a mark shows on a dark square as on a light one (2D, ${theme})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip' }), { ...VIEW('2d'), ...SET(theme) });
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const before = { d4: await colourAt(page, 'd4'), e4: await colourAt(page, 'e4') }; // d4 dark, e4 light
    await page.click('#btn-plan');
    for (const name of ['d4', 'e4']) await tapAt(page, name);
    await expect(page.locator('.sq.mark')).toHaveCount(2);
    for (const name of ['d4', 'e4']) {
      const after = await colourAt(page, name), moved = Math.max(...after.map((v, i) => Math.abs(v - before[name][i])));
      expect(moved, `${name} looks marked (${before[name]} -> ${after})`).toBeGreaterThan(24);
    }
  });
}
