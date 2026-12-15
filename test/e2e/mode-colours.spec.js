// The same five colours run from Home through the bar to the set-up and its action.
import { test, expect } from '@playwright/test';
import { seed, duoGame, waitState } from './helpers.js';

test.use({ viewport: { width: 393, height: 852 } });
const url = './?debugsafe=59,34';
const settings = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
const modes = {
  solo:    ['#ff9279', '#512619', '#play'],
  duo:     ['#c5a5ff', '#382552', null],
  story:   ['#6cdaa2', '#183d30', '#next-story'],
  puzzle:  ['#ffd15a', '#493115', '#next-puzzle'],
  courses: ['#76c5ff', '#192e47', '#next-course'],
};
const rgb = hex => 'rgb(' + hex.slice(1).match(/../g).map(c => parseInt(c, 16)).join(', ') + ')';

function luminance(colour) {
  const [r, g, b] = colour.match(/\d+/g).map(n => n / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

test('each mode keeps its colour on the table, tab, header and pinned action', async ({ page }) => {
  await seed(page, null, settings);
  await page.goto(url);
  const bar = await page.locator('.tabbar').evaluate(el => getComputedStyle(el).backgroundColor);
  for (const [id, [accent, shade, table]] of Object.entries(modes)) {
    const tab = page.locator('#tab-' + id);
    if (table) await expect(page.locator(table)).toHaveCSS('background-color', rgb(shade));
    await expect(tab.locator('.glyph')).toHaveCSS('stroke', rgb(accent));
    await tab.tap();
    await expect(tab.locator('.seat-name')).toHaveCSS('color', rgb(accent));
    await expect(tab.locator('.seat-art')).toHaveCSS('background-color', rgb(shade));
    await expect(page.getByRole('tabpanel').locator('.mode-head')).toHaveCSS('background-color', rgb(shade));
    await expect(page.locator('#play')).toHaveCSS('background-color', rgb(accent));
    if (id === 'solo' || id === 'duo') {
      await expect(page.locator('#go-import .glyph')).toHaveCSS('stroke', rgb(accent));
      await expect(page.locator('#color-pick [aria-checked="true"]')).toHaveCSS('color', rgb(accent));
    }
    const ink = await page.locator('#play').evaluate(el => getComputedStyle(el).color);
    expect(contrast(rgb(accent), bar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(rgb(accent), rgb(shade))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, rgb(accent))).toBeGreaterThanOrEqual(4.5);
    await page.tap('#tab-home');
    await expect(page.locator('#play')).toHaveCSS('background-color', rgb(modes.solo[1]));
  }
});

for (const finished of [false, true]) {
  test((finished ? 'last' : 'live') + ' two-player game stays violet beside a coral computer start', async ({ page }) => {
    const game = duoGame(finished ? { moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
      result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() } : { moves: ['e2e4'] });
    await seed(page, game, settings);
    await page.goto(url);
    if (!finished) {
      await waitState(page, 'player');
      await page.tap('#btn-options');
      await page.tap('#opt-home');
    }
    await page.tap('#tab-solo');
    await page.tap('#tab-home');
    await expect(page.locator('#continue-game')).toHaveCSS('background-color', rgb(modes.duo[1]));
    const start = page.locator(finished ? '#play' : '#next-game');
    await expect(start).toBeVisible();
    await expect(start).toHaveCSS('background-color', rgb(modes.solo[1]));
  });
}
