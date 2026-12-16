// An opening's "i" page (DECISIONS → Courses): from each opening course's screen, the "i" (named "About the" and the
// course) opens a sheet with the opening's overview, three numbered principles, purpose and middlegame themes; Close,
// Escape or the scrim come back to the course exactly where it was, including with a drill in progress; nothing is saved.
import { test, expect } from '@playwright/test';
import { seed, reachable, noClipping } from './helpers.js';
import { COURSES } from '../../src/course.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const settings = (data) => ({ 'neutrochess:v1:settings': env({ sound: false, ...data }) });
const OPENINGS = COURSES.filter((c) => c.kind === 'opening');
const all = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const scrollTop = (page) => page.locator('#courses .screen-scroll').evaluate((e) => e.scrollTop);
const focused = (page) => page.evaluate(() => document.activeElement.id);
async function toCourse(page, id) {
  await page.click('#tab-courses');
  await page.click(`[data-course="${id}"]`);
  await expect(page.locator('#courses')).toHaveCSS('transform', 'none');
}

test('every opening course has an "i" named for it; its page has the four parts in order and comes back to the course where it was', async ({ page }) => {
  await seed(page, null, settings({ mode: 'puzzle' }));
  await page.goto('./');
  for (const c of OPENINGS) {
    await toCourse(page, c.id);
    await expect(page.locator('#courses-title')).toHaveText(c.name);
    const info = page.getByRole('button', { name: `About the ${c.name}`, exact: true });
    await expect(info).toBeVisible();
    await page.locator('#courses .screen-scroll').evaluate((e) => { e.scrollTop = 150; }); // partway down the lines
    const at = await scrollTop(page);
    expect(at).toBeGreaterThan(0);
    await info.click();
    const sheet = page.locator('#sheet-info');
    await expect(sheet).toHaveClass(/open/);
    await expect(page.getByRole('dialog', { name: `About the ${c.name}`, exact: true })).toBeVisible();
    await expect.poll(() => focused(page)).toBe('info-title'); // VoiceOver starts on the page's heading
    await expect(sheet.getByRole('heading', { level: 2 })).toHaveText(c.name);
    await expect(sheet.getByRole('heading', { level: 3 })).toHaveText(['Overview', 'Three principles', 'Purpose', 'Middlegame themes']);
    const principles = sheet.locator('#info-body ol > li');
    await expect(principles).toHaveCount(3);
    await expect(principles.locator('b')).toHaveText(c.info.principles.map(([lead]) => lead));
    await expect(sheet.locator('#info-body ul > li')).toHaveCount(c.info.themes.length);
    await expect(sheet.locator('#info-body')).toContainText(c.info.purpose);
    await expect(page.locator('#courses')).toHaveAttribute('inert', ''); // the course waits underneath
    await page.click('#info-close');
    await expect(sheet).not.toHaveClass(/open/);
    await expect.poll(() => focused(page)).toBe('course-info'); // back on the "i"
    expect(await scrollTop(page)).toBe(at);
    await expect(page.locator('#courses-title')).toHaveText(c.name);
    await page.click('#courses [data-back]');
  }
  // Middlegame Principles has no "i" page.
  await toCourse(page, 'plans');
  await expect(page.locator('#course-info')).toBeHidden();
  await expect(page.getByRole('button', { name: /^About the/ })).toHaveCount(0);
});

test('with a drill in progress: the page opens and closes over the course, and Continue goes back to the drill as it was', async ({ page }) => {
  const ADV = ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'g1f3', 'e7e6', 'f1e2', 'c6c5', 'e1g1', 'b8c6', 'c2c3', 'c5d4', 'c3d4', 'g8e7'];
  const DRILL = env({ id: 'cs-info', mode: 'course', color: 'b', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ADV.slice(0, 5), result: null, hints: 0, undos: 0, startedAt: Date.now() - 60000, endedAt: null,
    cs: { course: 'caro', line: 'advance', kind: 'drill', uci: ADV, queue: ['classical'], help: 0, missed: false, done: false, fb: null } });
  await seed(page, null, { ...settings({ mode: 'course', course: 'caro' }), 'neutrochess:v1:course': DRILL });
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => window.__nc.course()?.moves.length)).toBe(5); // the drill, resumed
  await page.click('#btn-options'); await page.click('#opt-home');
  await toCourse(page, 'caro');
  await expect(page.locator('#courses-play-label')).toHaveText('Continue · Advance: 3.e5');
  const before = await all(page);
  await page.locator('#courses .screen-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  const at = await scrollTop(page);

  await page.click('#course-info'); // closed by Escape
  await expect(page.locator('#sheet-info')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet-info')).not.toHaveClass(/open/);
  await expect.poll(() => focused(page)).toBe('course-info');
  await page.click('#course-info'); // and by a tap on the course showing above the sheet
  await expect(page.locator('#sheet-info')).toHaveClass(/open/);
  await page.mouse.click(200, 30);
  await expect(page.locator('#sheet-info')).not.toHaveClass(/open/);

  expect(await scrollTop(page)).toBe(at);
  await expect(page.locator('#courses-play-label')).toHaveText('Continue · Advance: 3.e5');
  expect(await all(page)).toEqual(before); // the page saves nothing
  await page.click('#courses-play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect.poll(() => page.evaluate(() => window.__nc.course()?.moves.length)).toBe(5);
  expect(await page.evaluate(() => window.__nc.course())).toMatchObject({ course: 'caro', line: 'advance', kind: 'drill', queue: ['classical'], help: 0, missed: false, done: false });
});

// The iPhone 14 Pro (393×852, its 59/34 pt insets) at iOS's first accessibility text size (28 px root, as home.spec.js).
test('large text: every page reflows with nothing clipped, Close clear of the home indicator; reduced motion opens it without a slide', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, null, settings({ mode: 'puzzle' }));
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
  await page.goto('./?debugsafe=59,34');
  for (const c of OPENINGS) {
    await toCourse(page, c.id);
    await page.click('#course-info');
    const sheet = page.locator('#sheet-info');
    await expect(sheet).toHaveCSS('transform', 'none'); // no slide to wait for
    expect(await sheet.evaluate((e) => getComputedStyle(e).transitionDuration.split(',').every((d) => parseFloat(d) === 0))).toBe(true);
    const body = page.locator('#info-body');
    expect(await body.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true); // it scrolls at this size, under a pinned Close
    for (const y of [0, 1e5]) {
      await body.evaluate((e, to) => { e.scrollTop = to; }, y);
      await noClipping(page, '#sheet-info');
      await reachable(page, '#sheet-info');
    }
    const close = await page.locator('#info-close').boundingBox();
    expect(close.y + close.height).toBeLessThanOrEqual(852 - 34); // above the home indicator
    expect(await body.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
    await page.click('#info-close');
    await page.click('#courses [data-back]');
  }
});
