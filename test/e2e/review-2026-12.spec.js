// REVIEW.md (December 2026 play review): failing tests for the bugs it reports. These are expected to FAIL on main at
// 3fc43b9 (reproduction branch only; nothing here changes the app). Each test names its REVIEW.md finding.
//   npx playwright test test/e2e/review-2026-12.spec.js            (Chromium)
//   CI=1 npx playwright test test/e2e/review-2026-12.spec.js       (also WebKit)
import { test as base, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { seed, savedGame, startGame, sq, move } from './helpers.js';

// The staged-release fixture from offline.spec.js: rewrite the build's version in dist/, then ask for an update.
const test = base.extend({
  stageRelease: async ({ page }, use) => {
    const files = ['sw.js', 'app.js'].map((name) => {
      const path = new URL('../../dist/' + name, import.meta.url);
      return { path, original: readFileSync(path, 'utf8') };
    });
    try {
      await use(async (from, newVersion) => {
        const old = /const VERSION = '([0-9a-f]+)'/.exec(files[1].original)[1];
        for (const { path, original } of files) writeFileSync(path, original.replaceAll(old, newVersion));
        await from.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
      });
    } finally {
      for (const { path, original } of files) writeFileSync(path, original);
    }
  },
});
const controlled = (page) => page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data);
const atPly = (page, n) => page.waitForFunction((n) => JSON.parse(localStorage.getItem('neutrochess:v1:game'))?.data.moves.length === n && document.body.dataset.state === 'player', n, { timeout: 30000 });

test('Finding 6 (N1): a second tab leaving keeps a hint the first tab counted', async ({ context }) => {
  const A = await context.newPage(), B = await context.newPage();
  await A.goto('./');
  await startGame(A);
  await B.goto('./');
  await B.waitForSelector('#btn-hint');
  await B.evaluate(() => { window.hintSaved = new Promise((r) => addEventListener('storage', (e) => { if (e.key === 'neutrochess:v1:game' && JSON.parse(e.newValue)?.data.hints === 1) r(true); })); });
  await A.click('#btn-hint');
  await B.waitForFunction(() => window.hintSaved);
  expect((await stored(A)).hints).toBe(1);
  await B.goto('about:blank'); // B leaves: its pagehide saves the game it has, with the revision it acknowledged
  expect((await stored(A)).hints, 'the hint A counted is still counted').toBe(1);
});

test('Finding 6 (N1): a stale tab coming back from the background does not replace your moves with its own line', async ({ context }) => {
  const A = await context.newPage(), B = await context.newPage();
  await A.goto('./');
  await startGame(A);
  await move(A, 'e2', 'e4'); await atPly(A, 2);
  // B is suspended, as iOS does with a background tab: it hears no storage events until it comes back.
  // (A listener registered before the app's own, so it runs first and can hold the event back.)
  await B.addInitScript(() => { window.mute = false; addEventListener('storage', (e) => { if (window.mute) e.stopImmediatePropagation(); }, true); });
  await B.goto('./'); await B.waitForSelector('#btn-hint'); await B.waitForTimeout(500);
  await B.evaluate(() => { window.mute = true; });
  await A.click('#btn-undo'); await atPly(A, 0);
  await move(A, 'd2', 'd4'); await atPly(A, 2);
  const mine = (await stored(A)).moves.join(' ');
  await B.evaluate(() => { window.mute = false; document.dispatchEvent(new Event('visibilitychange')); }); // B comes back
  await B.waitForTimeout(800);
  await B.goto('about:blank'); // and is closed
  expect((await stored(A)).moves.join(' '), 'the saved game is still the one A played').toBe(mine);
});

test('Finding 7 (N2): an idle Home tab activating an update does not reload a live Story game in another tab', async ({ context, stageRelease }) => {
  const A = await context.newPage();
  await A.goto('./'); await controlled(A);
  const B = await context.newPage();
  await B.goto('./'); await controlled(B); await B.waitForSelector('#home.open');
  await A.bringToFront();
  await A.click('#tab-story'); await A.click('#play');
  for (let i = 0; i < 12; i++) {
    await A.waitForSelector('#story-scene.open'); await A.waitForTimeout(350);
    const next = await A.textContent('#beat-next');
    await A.click('#beat-next');
    if (/^Play/.test(next)) break;
  }
  await A.waitForFunction(() => window.__nc.story().game && document.body.dataset.state === 'player');
  await move(A, 'e2', 'e4');
  await A.waitForFunction(() => window.__nc.story().game.moves === 2 && document.body.dataset.state === 'player', null, { timeout: 30000 });
  await A.click('#btn-plan'); await sq(A, 'd4').click(); // a mark, part of the plan
  await expect(A.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true');
  await A.evaluate(() => { window.sameDocument = true; });
  await stageRelease(B, 'feedc0de99'); // B, idle at Home, finds the update and may activate it
  await A.waitForTimeout(8000);
  expect(await A.evaluate(() => window.sameDocument === true).catch(() => false), 'the Story tab was not reloaded').toBe(true);
  await expect(A.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true');
});

test('Finding 2: while the evaluation bar waits for a score it does not show Black winning outright', async ({ page }) => {
  await page.goto('./');
  await page.click('#tab-solo');
  await page.locator('.opp-card', { hasText: 'Pip' }).click();
  await page.locator('#color-pick button', { hasText: 'White' }).click();
  await page.click('#home-eval');
  await page.click('#play');
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await page.waitForFunction(() => document.getElementById('evaluation').dataset.label !== '…', null, { timeout: 20000 }); // the first score
  await page.evaluate(() => { // record every state the bar passes through from here
    window.barStates = [];
    const el = document.getElementById('evaluation'), note = () => window.barStates.push({ label: el.dataset.label, fill: el.style.getPropertyValue('--fill') });
    new MutationObserver(note).observe(el, { attributes: true });
  });
  for (const [a, b] of [['e2', 'e4'], ['g1', 'f3'], ['f1', 'c4']]) {
    const n = (await stored(page)).moves.length;
    await move(page, a, b);
    await atPly(page, n + 2).catch(() => {});
    await page.waitForFunction(() => document.getElementById('evaluation').dataset.label !== '…', null, { timeout: 20000 });
  }
  const pending = await page.evaluate(() => window.barStates.filter((s) => s.label === '…'));
  expect(pending.length, 'the bar was seen waiting for a score').toBeGreaterThan(0);
  expect(pending.filter((s) => s.fill === '0%'), 'a pending bar keeps a neutral or last fill, not an empty (all-Black) one').toEqual([]);
});

test('Finding 4: the game report names the line you played, not the course as your opening', async ({ page }) => {
  // Seeded (the moves of a game played against Margit in this review, then resigned): a Queen's Gambit Declined that
  // never had …Bb4. The review's course link matches the Nimzo-Indian course's "3.Nf3: a Queen's Gambit Declined" line.
  const moves = 'd2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 f8e7 c1g5 e8g8 e2e3 h7h6 g5h4 b8d7'.split(' ');
  await seed(page, savedGame({ opp: 'margit', color: 'b', chose: 'b', moves, result: { result: '1-0', reason: 'resign' }, endedAt: Date.now() }));
  await page.goto('./');
  await page.click('#continue-game');
  await page.click('#show-result');
  await page.click('#over-review');
  await expect(page.locator('#report-course')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#report-course-name')).not.toHaveText('Opening: Nimzo-Indian Defence');
  await expect(page.locator('#report-course')).toContainText('Queen’s Gambit Declined');
});

test('Finding 9: Home does not file a finished game under "In progress" for VoiceOver', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }));
  await page.goto('./');
  await expect(page.locator('#home.open')).toBeVisible();
  const resume = page.getByRole('region', { name: 'In progress' });
  await expect(resume.getByRole('button', { name: /last game/i })).toHaveCount(0);
});
