// One colour marks what you've chosen and what starts it, the same in every mode (DECISIONS.md#look).
import { test, expect } from '@playwright/test';
import { seed, duoGame, waitState } from './helpers.js';

test.use({ viewport: { width: 393, height: 852 } });
const url = './?debugsafe=59,34';
const settings = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };
const BRASS = 'rgb(243, 189, 91)', FLOOR = 'rgb(18, 32, 52)';

function luminance(colour) {
  const [r, g, b] = colour.match(/\d+/g).map(n => n / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

test('every mode marks its tab, its choice and its start in brass, on the same floor', async ({ page }) => {
  await seed(page, null, settings);
  await page.goto(url);
  const bar = await page.locator('.tabbar').evaluate(el => getComputedStyle(el).backgroundColor);
  for (const id of ['solo', 'duo', 'story', 'puzzle', 'courses']) {
    const tab = page.locator('#tab-' + id);
    const resting = await tab.locator('.seat-name').evaluate(el => getComputedStyle(el).color);
    await tab.tap();
    await expect(tab.locator('.seat-name')).toHaveCSS('color', BRASS);
    await expect(tab.locator('.glyph')).toHaveCSS('stroke', BRASS);
    await expect(page.locator('#play')).toHaveCSS('background-color', BRASS);
    await expect(page.locator('#home')).toHaveCSS('background-color', FLOOR);
    if (id === 'solo' || id === 'duo') await expect(page.locator('#color-pick [aria-checked="true"]')).toHaveCSS('box-shadow', new RegExp(BRASS.replace(/[()]/g, '\\$&') + '.*inset'));
    const ink = await page.locator('#play').evaluate(el => getComputedStyle(el).color);
    expect(contrast(BRASS, bar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(resting, bar)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(BRASS, FLOOR)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, BRASS)).toBeGreaterThanOrEqual(4.5);
    await page.tap('#tab-home');
  }
});

for (const finished of [false, true]) {
  test((finished ? 'last' : 'live') + ' two-player game keeps its place on Home beside a computer start', async ({ page }) => {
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
    await expect(page.locator(finished ? '#home-feature #play' : '#home-feature #continue-game')).toBeVisible();
    await expect(page.locator(finished ? '#resume #continue-game' : '#next-game')).toBeVisible();
  });
}
