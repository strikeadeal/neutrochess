// The five set-ups share the artwork from Home and the same six-way navigation.
// home.spec.js also exercises each tab by keyboard and with large text on SE.
import { test, expect } from '@playwright/test';
import { seed, noClipping } from './helpers.js';

test.use({ viewport: { width: 393, height: 852 } });

for (const size of ['default', 'large']) {
  test(`Open tables across all six tabs, ${size} text`, async ({ page }) => {
    await seed(page, null, { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) });
    if (size === 'large') await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.setProperty('font-size', '28px', 'important');
    }));
    await page.goto('./?debugsafe=59,34');
    const bar = page.getByRole('tablist');
    const start = await bar.boundingBox();
    const saves = () => page.evaluate(() => ({ ...localStorage }));
    const before = await saves();
    for (const [id, scene] of Object.entries({ solo: 'game', duo: 'game', story: 'story', puzzle: 'puzzle', courses: 'course', home: null })) {
      const tab = page.locator('#tab-' + id);
      await tab.tap();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(bar.getByRole('tab', { selected: true })).toHaveCount(1);
      await expect(tab.locator('.seat-art')).not.toHaveCSS('box-shadow', 'none');
      expect(await bar.boundingBox()).toEqual(start);
      const panel = page.getByRole('tabpanel');
      await expect(panel).toHaveAttribute('aria-labelledby', 'tab-' + id);
      await noClipping(page, '#home');
      if (!scene) continue;
      const header = panel.locator('.mode-head');
      await expect(header).toHaveCSS('background-image', new RegExp('table-' + scene + '\\.webp'));
      const title = await header.getByRole('heading', { level: 2 }).boundingBox();
      expect(title.y).toBeGreaterThanOrEqual(59);
      const play = await page.locator('#play').boundingBox();
      expect(play.y + play.height).toBeLessThanOrEqual(start.y);
      const sc = page.locator('#home .screen-scroll');
      await sc.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const last = page.locator('#home .screen-scroll :is(button, summary):visible').last();
      const rect = await last.boundingBox();
      expect(rect.y + rect.height).toBeLessThanOrEqual(play.y);
      expect(rect.height).toBeGreaterThanOrEqual(44);
    }
    expect(await saves()).toEqual(before);
  });
}

// Some runners wrap an extra name in the line-up. Reserve the two phone
// line breaks from IMG_8268 even when the beaten key is also present.
test('Computer at 17 px keeps Import in reach with the beaten key', async ({ page }) => {
  const env = data => JSON.stringify({ schema: 1, rev: 1, data });
  await seed(page, null, {
    'neutrochess:v1:settings': env({ sound: false, oppAdded: 'femi', color: 'w', feedback: false, evalBar: true }),
    'neutrochess:v1:records': env({ games: { win: { opp: 'pip', res: 'win', color: 'w', plies: 40, at: 1 } } }),
  });
  await page.goto('./?debugsafe=59,34');
  await page.addStyleTag({ content: 'html{font-size:17px!important}#opponents{padding-bottom:13px}#plate-blurb{min-height:2.6em}' });
  await page.tap('#tab-solo');
  await expect(page.locator('#lineup-key')).toBeVisible();
  const titleBottom = await page.locator('#go-import span').evaluate(el => {
    const title = document.createRange();
    title.selectNodeContents(el.firstChild);
    return title.getBoundingClientRect().bottom;
  });
  expect(titleBottom).toBeLessThanOrEqual((await page.locator('#home .home-foot').boundingBox()).y + 8);
  await page.tap('#go-import');
  await expect(page.locator('#sheet-import')).toHaveClass(/open/);
});
