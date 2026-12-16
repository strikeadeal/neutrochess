// Fails if engine search, start-up or a screen change blocks input.
// Chromium runs with 4x CPU throttling (DevTools protocol). In CI the whole run is also pinned to one
// core next to a busy loop, so WebKit gets a slower-device squeeze too (see .github/workflows).
import { test, expect } from '@playwright/test';
import { seed, savedGame, waitState, move } from './helpers.js';
import { Position } from '../../src/chess.js';

// Budgets. 100 ms is the "feels instant" limit for a tap's handler and its visible response; the timer
// probe's limit for any main-thread freeze is 250 ms (shared CI machines are noisy). Playwright's headless
// WebKit on GitHub's runners shows intermittent 0.4-0.6 s stalls whenever a search starts that real WebKit
// (WebKitGTK, tools/webkit-check.mjs, harsher CPU squeeze) does not; there the check only fails on a dead
// button (>1 s) and logs the numbers. The strict gate is Chromium with 4x CPU throttling.
const lenient = (browserName) => browserName === 'webkit' && !!process.env.CI;
let BUDGET = 100, GAP_BUDGET = 250;
test.beforeEach(({ browserName }) => {
  BUDGET = lenient(browserName) ? 1000 : 100;
  GAP_BUDGET = lenient(browserName) ? 1000 : 250;
});

// Records input delay (event creation -> handler), the longest main-thread gap, and when sheets open/close.
function probe() {
  window.__m = { input: [], maxGap: 0, changes: [] };
  for (const t of ['pointerdown', 'click']) {
    document.addEventListener(t, (e) => {
      window.__m.input.push({ t, id: (e.target.closest && e.target.closest('[id]') || {}).id, delay: performance.now() - e.timeStamp, at: e.timeStamp, state: document.body.dataset.state });
    }, true);
  }
  let last = performance.now();
  const tick = () => { const now = performance.now(); if (now - last > window.__m.maxGap) window.__m.maxGap = now - last; last = now; setTimeout(tick, 4); };
  setTimeout(tick, 4);
  addEventListener('DOMContentLoaded', () => {
    new MutationObserver((list) => {
      for (const r of list) window.__m.changes.push({ id: r.target.id, open: r.target.classList.contains('open'), at: performance.now() });
    }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
  });
}

async function throttle(page, browserName) {
  if (browserName !== 'chromium') return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

const metrics = (page) => page.evaluate(() => window.__m);
const resetGap = (page) => page.evaluate(() => { window.__m.maxGap = 0; window.__m.input = []; window.__m.changes = []; });

// Time from the click event to the element gaining/losing `open`.
async function responseTime(page, clickId, targetId, open) {
  const m = await metrics(page);
  const click = [...m.input].reverse().find((i) => i.t === 'click' && i.id === clickId);
  const change = m.changes.find((c) => c.id === targetId && c.open === open && click && c.at >= click.at);
  expect(click, `click on #${clickId} was delivered`).toBeTruthy();
  expect(change, `#${targetId} ${open ? 'opened' : 'closed'}`).toBeTruthy();
  return change.at - click.at;
}

async function hitTestActions(page) {
  // An invisible overlay left behind by a transition would swallow these taps.
  const misses = await page.evaluate(() => [...document.querySelectorAll('.actions .action:not([hidden])')].filter((b) => {
    const r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !b.contains(el);
  }).map((b) => b.id));
  expect(misses, 'action buttons receive taps').toEqual([]);
}

// Launch-time background work (worker start, offline install) is covered by the launch test; the other
// tests measure from a settled app so their numbers are about searching and screen changes.
async function settled(page) {
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, null, { timeout: 20000 });
  await page.waitForTimeout(500);
}

// All three run with sound off. On Linux WebKit, starting Web Audio (first tap) makes GStreamer stall the
// main thread for ~0.5-1 s, asynchronously; that measures Linux audio plumbing, not this app, and says
// nothing about iOS (CoreAudio). It is reported separately (tools/webkit-check.mjs, VERIFICATION.md).
const SOUND_OFF = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }) };

// With move feedback the coach worker rates every position of the game alongside the opponent's search.
for (const feedback of [false, true]) test(`engine search never blocks taps (full strength, throttled CPU${feedback ? ', move feedback on' : ''})`, async ({ page, browserName }) => {
  await page.addInitScript(probe);
  // No sheet slide: each tap would otherwise wait for it to finish. WebKit can't throttle the CPU and the search is capped
  // by nodes, so on a fast runner it ended before the fourth tap. What's measured (taps answered while the engine works
  // in its worker) doesn't depend on the slide.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A busy middlegame against Neutro (level 8): after our move it thinks for seconds.
  await seed(page, savedGame({ opp: 'neutro', color: 'w', feedback, moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'e8g8', 'h2h3', 'c6a5', 'b3c2', 'c7c5'] }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await move(page, 'd2', 'd4');
  await waitState(page, 'thinking');
  await resetGap(page);
  const times = [];
  for (let i = 0; i < 4; i++) {
    await page.click('#btn-options', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).not.toHaveClass(/open/, { timeout: 3000 });
  }
  await page.click('#moves .san >> nth=3'); // review an earlier move while it thinks
  await expect(page.locator('#return-live')).toBeVisible({ timeout: 3000 });
  await page.click('#return-live');
  const m = await metrics(page);
  const during = m.input.filter((i) => i.t === 'click' && i.state === 'thinking').length;
  expect(during, 'taps landed while the engine was searching').toBeGreaterThanOrEqual(4);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  if (feedback) await expect(page.locator('#moves .san[data-ply="21"]')).toHaveAttribute('aria-label', /^Move 11, white: pawn to d4, \w/, { timeout: 30000 }); // d4 was rated
  console.log(`[${browserName}${feedback ? ' feedback' : ''}] during search: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

test('post-game analysis never blocks taps (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  // A finished 39-move game (Game 3 in REVIEW.md); closing Home starts the analysis of all 79 positions.
  const p = new Position(), moves = [];
  for (const s of 'e4 Nc6 Nf3 e6 d4 Nf6 Nc3 Bb4 Bd3 d5 e5 Bxc3+ bxc3 Ne4 Bxe4 dxe4 Ng5 Qd5 Qh5 g6 Qh4 Qd8 Qxe4 Qd5 Qf3 Qxf3 Nxf3 a5 Ba3 b6 O-O h5 Nd2 a4 Ne4 Ba6 Nf6+ Kd8 Rfd1 Kc8 d5 Nxe5 dxe6 fxe6 Re1 Nc4 Bb4 c5 Rxe6 cxb4 cxb4 Rd8 Ne4 Bb7 Nc3 g5 Rh6 h4 Rh5 Rg8 Rd1 Kc7 Rd4 Na3 Rd2 Rad8 Re2 Rd7 f3 Rgg7 Ne4 Bxe4 fxe4 Rd1+ Kf2 Rf7+ Ke3 Nc4#'.split(' ')) {
    const m = p.moveFromSan(s); moves.push(p.uci(m)); p.make(m);
  }
  await seed(page, savedGame({ opp: 'ofori', moves, result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await settled(page);
  await page.click('#continue-game');
  await expect(page.locator('#moves .mk').first()).toBeAttached({ timeout: 60000 });
  const t0 = Date.now();
  await resetGap(page);
  const times = [];
  for (let i = 0; i < 4; i++) {
    await page.click('#btn-options', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).not.toHaveClass(/open/, { timeout: 3000 });
  }
  await page.click('#moves .san >> nth=20'); // review while marks are still arriving
  await expect(page.locator('#return-live')).toBeVisible({ timeout: 3000 });
  await page.click('#prev-move');
  await page.click('#return-live');
  const m = await metrics(page), busy = Date.now() - t0;
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] during analysis (${busy} ms of taps): worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
  // Analysis was still running for these taps (the last marks come later).
  await expect(page.locator('#moves .san[data-ply="75"] .mk')).toBeAttached({ timeout: 120000 });
  console.log(`[${browserName}] all 79 positions analysed ${((Date.now() - t0) / 1000).toFixed(1)} s after the first mark`);
});

test('buttons work immediately after every screen change', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [];
  // Sheet open -> immediate close -> immediate reopen, with no waiting for animations.
  for (let i = 0; i < 3; i++) {
    await page.click('#btn-options', { timeout: 5000 });
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await hitTestActions(page);
  }
  // Options -> Home (screen change) -> Computer and an opponent at once -> Home -> back to game -> Hint at once
  await page.click('#btn-options');
  await page.click('#opt-home');
  times.push(await responseTime(page, 'opt-home', 'home', true));
  await page.click('#tab-solo', { timeout: 5000 });
  await page.locator('.opp-card', { hasText: 'Aiko' }).click({ timeout: 5000 });
  await expect(page.locator('.opp-card', { hasText: 'Aiko' })).toHaveAttribute('aria-checked', 'true', { timeout: 3000 });
  await page.click('#tab-home', { timeout: 5000 });
  await page.click('#continue-game', { timeout: 5000 });
  times.push(await responseTime(page, 'continue-game', 'home', false));
  await page.click('#btn-hint', { timeout: 5000 });
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/, { timeout: 3000 });
  await hitTestActions(page);
  // Resign sheet -> cancel -> Undo works straight away
  await page.click('#btn-resign');
  await page.click('#sheet-resign [data-close]');
  await page.click('#btn-undo', { timeout: 5000 });
  await expect(page.locator('#moves .san')).toHaveCount(0, { timeout: 3000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] screen changes: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// Home (DECISIONS §23): every move between Home's tabs, Records, Settings, a sheet over them and the game. After each, the
// next tap is made at once, answers within the budget, and lands on what's under the finger (no screen or overlay left
// behind, invisible, over the controls).
async function hitTest(page, root) {
  const misses = await page.evaluate((sel) => [...document.querySelectorAll(`${sel} button, ${sel} [role="tab"]`)].filter((b) => {
    const r = b.getBoundingClientRect();
    if (!r.width || b.closest('[hidden]') || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) return false; // on screen now (a screen may still be sliding in)
    const y = r.top + r.height / 2, view = b.closest('.screen-scroll') && b.closest('.screen-scroll').getBoundingClientRect();
    if (view && (y < view.top || y > view.bottom)) return false; // scrolled out of its view (under the bars)
    const el = document.elementFromPoint(r.left + r.width / 2, y);
    const foot = document.querySelector(`${sel} .home-foot .primary`) || document.querySelector('.home-foot .primary');
    return !b.contains(el) && !(foot && foot !== b && foot.contains(el)); // scrolled under the start button is fine
  }).map((b) => b.id || b.textContent.trim()), root);
  expect(misses, `${root} receives taps`).toEqual([]);
}
test('buttons work immediately after every Home screen change', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [], steps = [];
  const open = async (click, target, isOpen = true) => {
    await page.click(`#${click}`, { timeout: 5000 });
    if (isOpen) await expect(page.locator(`#${target}`)).toHaveClass(/open/, { timeout: 3000 });
    else await expect(page.locator(`#${target}`)).not.toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, click, target, isOpen)); steps.push(`${click} ${times.at(-1).toFixed(0)}`);
  };
  await page.click('#btn-options');
  await open('opt-home', 'home');
  await hitTest(page, '#home');
  for (const tab of ['tab-duo', 'tab-story', 'tab-puzzle', 'tab-courses', 'tab-home', 'tab-solo']) { // a module change, then a tap in it at once
    await page.click(`#${tab}`, { timeout: 5000 });
    await expect(page.locator(`#${tab}`)).toHaveAttribute('aria-selected', 'true', { timeout: 3000 });
    await hitTest(page, '#home');
  }
  await page.locator('.opp-card', { hasText: 'Aiko' }).click({ timeout: 5000 });
  await expect(page.locator('#play-label')).toHaveText('Play Aiko as White', { timeout: 3000 });
  await page.click('#tab-home', { timeout: 5000 });
  await open('go-records', 'records');
  await hitTest(page, '#records');
  await page.click('#records [data-back]', { timeout: 5000 });
  await open('go-settings', 'settings'); // straight after a back
  await hitTest(page, '#settings');
  await open('opt-about', 'sheet-about');
  await page.click('#sheet-about [data-close]', { timeout: 5000 });
  await page.locator('#opt-legal').click({ timeout: 5000 }); // the screen under the sheet answers at once
  await expect(page.locator('#opt-legal')).not.toBeChecked({ timeout: 3000 });
  await page.click('#settings [data-back]', { timeout: 5000 });
  await hitTest(page, '#home');
  await open('continue-game', 'home', false);
  await page.click('#btn-hint', { timeout: 5000 });
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/, { timeout: 3000 });
  await hitTestActions(page);
  // Options -> Records over the game -> back -> Undo at once.
  await page.click('#btn-options');
  await open('opt-records', 'records');
  await page.click('#records [data-back]', { timeout: 5000 });
  await hitTestActions(page);
  await page.click('#btn-undo', { timeout: 5000 });
  await expect(page.locator('#moves .san')).toHaveCount(0, { timeout: 3000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] Home screen changes (ms): ${steps.join(', ')}`);
  console.log(`[${browserName}] Home screen changes: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// Story (DECISIONS §24): the ladder, the story cards and the result card's ways back into the story.
test('buttons work immediately after every Story screen change', async ({ page, browserName }) => {
  const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
  await page.addInitScript(probe);
  await seed(page, null, {
    'neutrochess:v1:settings': env({ sound: false, mode: 'story' }),
    'neutrochess:v1:story': env({ beaten: { pip: { at: 1, gid: 'x' } }, seen: { prologue: 1, 'ch:0': 1, 'intro:pip': 1, 'onward:pip': 1 }, last: 'b' }),
    'neutrochess:v1:story-game': env({ id: 's-resp', mode: 'story', opp: 'pip', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3),
  });
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [], steps = [];
  const open = async (click, target, isOpen = true) => {
    await page.click(click.startsWith('#') || click.includes('[') ? click : `#${click}`, { timeout: 5000 });
    const id = click.replace(/^#/, '');
    if (isOpen) await expect(page.locator(`#${target}`)).toHaveClass(/open/, { timeout: 3000 });
    else await expect(page.locator(`#${target}`)).not.toHaveClass(/open/, { timeout: 3000 });
    if (/^[\w-]+$/.test(id)) { times.push(await responseTime(page, id, target, isOpen)); steps.push(`${id} ${times.at(-1).toFixed(0)}`); }
  };
  await page.click('#btn-options');
  await open('opt-home', 'home'); // Home (§37), then the Story module at once
  await hitTest(page, '#home');
  await page.click('#tab-story', { timeout: 5000 });
  await hitTest(page, '#home');
  await open('#story-room [data-rung="rosa"]', 'story-scene'); // her introduction, a card at a time
  await hitTest(page, '#story-scene');
  await page.click('#beat-next', { timeout: 5000 }); // straight on: the challenge
  await expect(page.locator('#beat-next')).toHaveText('Play as White', { timeout: 3000 });
  await hitTest(page, '#story-scene');
  await open('beat-skip', 'story-scene', false); // Not now: the Story module again
  await hitTest(page, '#home');
  await open('go-ladder', 'story');
  await hitTest(page, '#story');
  await page.click('#story [data-back]', { timeout: 5000 });
  await hitTest(page, '#home');
  await page.click('#tab-home', { timeout: 5000 });
  await open('continue-story', 'home', false);
  await hitTestActions(page);
  // The result card: The ladder, then its foot starts the next Story game, then the game's keys answer at once.
  await page.click('#btn-resign', { timeout: 5000 });
  await page.click('#resign-confirm', { timeout: 5000 });
  await expect(page.locator('#sheet-over')).toHaveClass(/open/, { timeout: 5000 });
  await open('over-new', 'story');
  await hitTest(page, '#story');
  await page.click('#story-play', { timeout: 5000 }); // Play Rosa: her introduction was read, so straight in
  await expect(page.locator('#story')).not.toHaveClass(/open/, { timeout: 3000 });
  await hitTestActions(page);
  await page.click('#btn-plan', { timeout: 5000 });
  await expect(page.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true', { timeout: 3000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] Story screen changes (ms): ${steps.join(', ')}`);
  console.log(`[${browserName}] Story screen changes: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// N3 (DECISIONS §25): an open Home redraws its cards on every save another tab makes. The redraw must stay small: each
// storage event's handling is timed in the Home tab (throttled), with taps on Home landing straight after each one.
// Courses (DECISIONS §32, §34): Home's Courses tab, a course, back, another, a line started from its foot, and back to it from Home.
test('buttons work immediately after every Courses screen change', async ({ page, browserName }) => {
  const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
  await page.addInitScript(probe);
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false, mode: 'puzzle' }) });
  await throttle(page, browserName);
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await settled(page);
  await resetGap(page);
  const times = [], steps = [];
  const open = async (click, target, isOpen = true) => {
    await page.click(`#${click}`, { timeout: 5000 });
    if (isOpen) await expect(page.locator(`#${target}`)).toHaveClass(/open/, { timeout: 3000 });
    else await expect(page.locator(`#${target}`)).not.toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, click, target, isOpen)); steps.push(`${click} ${times.at(-1).toFixed(0)}`);
  };
  await page.click('#tab-courses', { timeout: 5000 });
  await expect(page.locator('#tab-courses')).toHaveAttribute('aria-selected', 'true', { timeout: 3000 });
  await hitTest(page, '#home');
  await page.click('#course-list [data-course="italian"]', { timeout: 5000 }); // the course, on its own screen
  await expect(page.locator('#courses')).toHaveClass(/open/, { timeout: 3000 });
  await expect(page.locator('#courses-title')).toHaveText('Italian Game', { timeout: 3000 });
  await hitTest(page, '#courses');
  await open('course-info', 'sheet-info'); // the opening's "i" page, over the course
  await hitTest(page, '#sheet-info');
  await open('info-close', 'sheet-info', false); // and back, with the course answering at once
  await hitTest(page, '#courses');
  await page.click('#courses [data-back]', { timeout: 5000 }); // Home, on the Courses module
  await expect(page.locator('#courses')).not.toHaveClass(/open/, { timeout: 3000 });
  await hitTest(page, '#home');
  await page.click('#course-list [data-course="caro"]', { timeout: 5000 });
  await expect(page.locator('#courses-title')).toHaveText('Caro-Kann Defence', { timeout: 3000 });
  await open('courses-play', 'courses', false); // Learn: the board, with White's first move on its way
  await hitTestActions(page);
  await page.click('#btn-plan', { timeout: 5000 });
  await expect(page.locator('#btn-plan')).toHaveAttribute('aria-pressed', 'true', { timeout: 3000 });
  await page.click('#btn-plan', { timeout: 5000 });
  await page.click('#btn-options', { timeout: 5000 });
  await open('opt-home', 'home');
  await hitTest(page, '#home');
  await open('continue-course', 'home', false);
  await hitTestActions(page);
  await page.click('#btn-retry', { timeout: 5000 }); // the line again, at once
  await expect.poll(() => page.evaluate(() => window.__nc.course().moves.length), { timeout: 5000 }).toBe(0);
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] Courses screen changes (ms): ${steps.join(', ')}`);
  console.log(`[${browserName}] Courses screen changes: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// Modules (DECISIONS §37): Home opened from a game, then each of the six bar items in turn. After each switch the
// first tap is made at once, inside the module just opened, and both the switch and that tap must answer within the
// budget. "Answer" is the attribute or class the tap changes (a selected tab, a checked radio, a screen opening).
// Nothing runs while Home sits idle: no animation or frame loop.
function probeAttrs() {
  window.__a = []; window.__c = [];
  // The next frame after a click: a rAF's task runs after that frame's style, layout and paint.
  document.addEventListener('click', (e) => { const c = { el: e.target, at: e.timeStamp }; window.__c.push(c); requestAnimationFrame(() => setTimeout(() => { c.frame = performance.now(); })); }, true);
  addEventListener('DOMContentLoaded', () => {
    new MutationObserver((list) => {
      for (const r of list) window.__a.push({ el: r.target, attr: r.attributeName, at: performance.now() });
    }).observe(document.body, { attributes: true, attributeFilter: ['aria-selected', 'aria-checked', 'class'], subtree: true });
  });
}
test('the first tap after opening Home or switching modules answers at once, and Home idles (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await page.addInitScript(probeAttrs);
  const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
  await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), { ...SOUND_OFF, 'neutrochess:v1:story': env({ beaten: {}, seen: { prologue: 1, 'ch:0': 1 } }) }); // the ladder opens without its story card
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const steps = [], answers = [], frames = [];
  // ms from the click on `sel` to the first change of `attr` on `target` after it, and to the frame that shows it.
  const tap = async (label, sel, target, attr) => {
    await page.click(sel, { timeout: 5000 });
    const { ms, frame } = await (await page.waitForFunction(([sel, target, attr]) => {
      const b = document.querySelector(sel), t = document.querySelector(target);
      const click = [...window.__c].reverse().find((c) => b.contains(c.el));
      const change = click && window.__a.find((c) => c.el === t && c.attr === attr && c.at >= click.at);
      return change && click.frame && { ms: change.at - click.at, frame: click.frame - click.at };
    }, [sel, target, attr], { timeout: 3000 })).jsonValue();
    answers.push(ms); frames.push(frame); steps.push(`${label} ${ms.toFixed(0)}/${frame.toFixed(0)}`);
  };
  await page.click('#btn-options');
  await tap('Home', '#opt-home', '#home', 'class');
  await tap('Records (first tap on Home)', '#go-records', '#records', 'class');
  await page.click('#records [data-back]', { timeout: 5000 });
  await expect(page.locator('#records')).not.toHaveClass(/open/, { timeout: 3000 });
  const firsts = {
    solo: ['an opponent', '.opp-card[data-opp="aiko"]', '.opp-card[data-opp="aiko"]', 'aria-checked'],
    duo: ['a colour', '#color-pick [data-color="b"]', '#color-pick [data-color="b"]', 'aria-checked'],
    story: ['The Ladder', '#go-ladder', '#story', 'class'],
    puzzle: ['a difficulty', '#diff-pick [data-diff="harder"]', '#diff-pick [data-diff="harder"]', 'aria-checked'],
    course: ['a course', '#course-list [data-course="italian"]', '#courses', 'class'],
    home: ['Settings', '#go-settings', '#settings', 'class'],
  };
  for (const mode of ['solo', 'duo', 'story', 'puzzle', 'course', 'home']) {
    const id = mode === 'course' ? 'tab-courses' : `tab-${mode}`;
    await tap(id, `#${id}`, `#${id}`, 'aria-selected');
    const [label, sel, target, attr] = firsts[mode];
    await tap(`then ${label}`, sel, target, attr);
    const back = { story: '#story [data-back]', course: '#courses [data-back]', home: '#settings [data-back]' }[mode];
    if (back) { await page.click(back, { timeout: 5000 }); await expect(page.locator(target)).not.toHaveClass(/open/, { timeout: 3000 }); }
    await hitTest(page, '#home');
  }
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] module switches (ms, answered/next frame): ${steps.join(', ')}`);
  console.log(`[${browserName}] module switches: worst input delay ${worstDelay.toFixed(1)}ms, worst answer ${Math.max(...answers).toFixed(1)}ms, worst next frame ${Math.max(...frames).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...answers)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
  // Idle Home: after a second with no input, nothing is animating and no frame is requested.
  await page.click('#tab-home');
  await page.waitForTimeout(1000);
  const idle = await page.evaluate(() => new Promise((done) => {
    const raf = window.requestAnimationFrame; let frames = 0;
    window.requestAnimationFrame = (f) => { frames++; return raf(f); };
    setTimeout(() => { window.requestAnimationFrame = raf; done({ frames, running: document.getAnimations().filter((a) => a.playState === 'running').length }); }, 1000);
  }));
  expect(idle).toEqual({ frames: 0, running: 0 });
});

test('an open Home following another tab\'s Story game never blocks its taps (throttled CPU)', async ({ page, context, browserName }) => {
  await seed(page, null, SOUND_OFF);
  await page.goto('./');
  const b = await context.newPage();
  await b.addInitScript(probe);
  await b.addInitScript(() => { // the app's storage handler, timed: one listener before it, one after it
    window.__handled = [];
    let t0 = 0;
    addEventListener('storage', () => { t0 = performance.now(); });
    addEventListener('DOMContentLoaded', () => addEventListener('storage', (e) => window.__handled.push({ key: e.key, ms: performance.now() - t0 })));
  });
  await throttle(b, browserName);
  await b.goto('./');
  await settled(b);
  await resetGap(b);
  await page.click('#tab-story');
  await page.click('#play'); // the prologue first
  await page.click('#beat-skip');
  await page.click('#beat-next'); // Play as White against Pip
  const prefer = ['e2e4', 'g1f3', 'f1c4', 'b1c3', 'd2d3', 'h2h3', 'a2a3', 'c2c3'];
  for (let i = 0; i < 4; i++) {
    await waitState(page, 'player');
    const { fen } = (await page.evaluate(() => window.__nc.story())).game, pos = new Position(fen);
    const u = prefer.find((x) => pos.moveFromUci(x));
    await move(page, u.slice(0, 2), u.slice(2));
    await b.click(i % 2 ? '#tab-home' : '#tab-solo', { timeout: 5000 }); // a tap on the Home as the save arrives; Home last
  }
  await waitState(page, 'player');
  await expect(b.locator('#continue-story .rc-meta')).toHaveText('Move 5 · Your move');
  const m = await metrics(b), handled = await b.evaluate(() => window.__handled.filter((h) => h.key.endsWith('story-game')).map((h) => h.ms));
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] Home following another tab: ${handled.length} saves handled in ${handled.map((t) => t.toFixed(1)).join(', ')} ms; worst input delay ${worstDelay.toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(handled.length).toBeGreaterThanOrEqual(8); // each move and each reply
  expect(Math.max(...handled)).toBeLessThan(50); // never a long task
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

test('first tap after launch responds immediately', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, null, SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.click('#play', { timeout: 5000 }); // as soon as it's there
  await expect(page.locator('#home')).not.toHaveClass(/open/, { timeout: 3000 });
  const t = await responseTime(page, 'play', 'home', false);
  await page.waitForTimeout(1500); // worker start + service worker install happen here
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] launch: first tap response ${t.toFixed(1)}ms, input delay ${worstDelay.toFixed(1)}ms, longest gap incl. boot ${m.maxGap.toFixed(1)}ms`);
  expect(t).toBeLessThan(BUDGET);
  expect(worstDelay).toBeLessThan(BUDGET);
});

// Pass-and-play (DECISIONS §21): at every handover the board turns to the next player. The action keys must work at
// once, a tap during the turn must finish it and be handled, the turn must keep to the frame budget, and it must add
// no long tasks (Chromium's PerformanceObserver; WebKit has no long-task API, so there only the gaps are checked).
test(`every handover: keys and the board answer at once, and the turn adds no long tasks (two players, throttled CPU)`, async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await page.addInitScript(() => {
    window.__long = []; window.__turns = []; window.__frames = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push({ at: e.startTime, ms: e.duration }); }).observe({ type: 'longtask' }); } catch { /* WebKit */ }
    addEventListener('DOMContentLoaded', () => {
      const b = document.getElementById('board');
      let t0 = 0;
      const frame = (now) => { window.__frames.push(now); if (b.classList.contains('spinning')) requestAnimationFrame(frame); };
      new MutationObserver(() => {
        const on = b.classList.contains('spinning');
        if (on && !t0) { t0 = performance.now(); requestAnimationFrame(frame); } else if (!on && t0) { window.__turns.push([t0, performance.now()]); t0 = 0; }
      }).observe(b, { attributes: true, attributeFilter: ['class'] });
    });
  });
  const g = { id: 'd-resp', mode: 'duo', players: { w: 'Alice', b: 'Bob' }, chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: [], result: null, hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0], startedAt: 0, endedAt: null };
  await seed(page, g, SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  await page.evaluate(() => { window.__long = []; window.__turns = []; window.__frames = []; });
  const times = [], game = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'd2d3', 'g8f6'];
  for (let i = 0; i < game.length; i++) {
    await page.waitForFunction((c) => window.__nc.facing() === c, 'wb'[i % 2], { timeout: 10000 });
    await move(page, game[i].slice(0, 2), game[i].slice(2));
    // Straight after the move (the piece is landing, the turn is about to start): Options opens and closes at once.
    await page.click('#btn-options', { timeout: 5000 });
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await hitTestActions(page);
    if (i % 2) { // and every other time, a tap on the board while it turns finishes the turn and is handled
      await expect(page.locator('#board')).toHaveClass(/spinning/, { timeout: 3000 });
      const box = await page.locator('#board').boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator('#board')).not.toHaveClass(/spinning/, { timeout: 500 });
    }
  }
  await page.waitForFunction(() => window.__nc.facing() === 'w', null, { timeout: 10000 });
  const m = await metrics(page), r = await page.evaluate(() => ({ long: window.__long, turns: window.__turns, frames: window.__frames }));
  const inTurn = r.long.filter((t) => r.turns.some(([a, b]) => t.at + t.ms > a && t.at < b));
  const gaps = r.frames.slice(1).map((t, k) => t - r.frames[k]).filter((d) => d < 200).sort((a, b) => a - b); // < 200: not across turns
  const p95 = gaps[Math.floor(gaps.length * 0.95)] || 0;
  const worstDelay = Math.max(...m.input.map((x) => x.delay));
  console.log(`[${browserName}] ${r.turns.length} handovers: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest gap ${m.maxGap.toFixed(1)}ms; turn frames p95 ${p95.toFixed(1)}ms over ${gaps.length}; long tasks during turns: ${inTurn.map((t) => t.ms.toFixed(0)).join(', ') || 'none'}`);
  expect(r.turns.length).toBe(game.length);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
  expect(inTurn, 'long tasks while the board turns').toEqual([]);
  if (browserName === 'chromium') expect(p95).toBeLessThanOrEqual(17.5); // DECISIONS §15's frame budget, throttled Chromium
});

// Puzzles (DECISIONS §22). A crafted middlegame position (Black's queen drops on g3): every wrong move is judged by the
// engine in the worker; taps must land at once meanwhile, and the keys must answer straight after every change of
// puzzle (Next, Solution, Retry).
const PZ_ENV = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
const PZ_HANG = { id: 'pz-resp', mode: 'puzzle', color: 'w', fen: 'r1b2rk1/pp3ppp/2nq1n2/3p4/3P4/2NB1N2/PPQ2PPP/R4RK1 b - - 0 12', moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
  pz: { id: 'RESP1', line: ['d6g3', 'h2g3'], rating: 900, themes: ['crushing', 'hangingPiece'], open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } };
const PZ_SETTINGS = { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false, mode: 'puzzle' } }) };

test(`solving puzzles never blocks taps: the engine judging moves, and every change of puzzle (throttled CPU)`, async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, null, { ...PZ_SETTINGS, 'neutrochess:v1:puzzle': PZ_ENV(PZ_HANG) });
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [], judged = [];
  // Wrong moves: each is judged in the worker while Options opens and closes.
  for (const [from, to] of [['a2', 'a3'], ['b2', 'b3'], ['a2', 'a4'], ['f3', 'e5']]) {
    await waitState(page, 'player');
    await move(page, from, to);
    const t0 = Date.now();
    await page.click('#btn-options', { timeout: 5000 });
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await expect(page.locator('#status')).toHaveText('Try again', { timeout: 8000 });
    judged.push(Date.now() - t0);
    await hitTestActions(page);
  }
  // Every change of puzzle: the keys answer at once, and nothing invisible covers them.
  for (const key of ['#btn-next', '#btn-solution', '#btn-retry', '#btn-next']) {
    await waitState(page, ['player', 'over', 'waiting']);
    await page.click(key, { timeout: 5000 });
    await page.click('#btn-options', { timeout: 5000 });
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await hitTestActions(page);
  }
  await waitState(page, 'player');
  await page.click('#btn-hint', { timeout: 5000 }); // the nudge appears at once
  await expect(page.locator('#opp-say')).not.toHaveText('', { timeout: 1000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] puzzles: verdicts ${judged.join(', ')} ms after the move (incl. a sheet open/close); worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

test('the first puzzle: Start answers at once, and the puzzle is ready to solve soon after (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, null, PZ_SETTINGS);
  await throttle(page, browserName);
  await page.goto('./');
  await settled(page);
  await resetGap(page);
  const t0 = await page.evaluate(() => performance.now());
  await page.click('#play'); // Start
  await expect(page.locator('#home')).not.toHaveClass(/open/, { timeout: 3000 });
  const shown = await responseTime(page, 'play', 'home', false);
  await waitState(page, 'player', 10000);
  const ready = await page.evaluate((t) => performance.now() - t, t0);
  const m = await metrics(page);
  console.log(`[${browserName}] first puzzle: Home closed ${shown.toFixed(1)}ms after Start; ready to solve after ${ready.toFixed(0)}ms (incl. the ${500} ms pause and the opponent's move); longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(shown).toBeLessThan(BUDGET);
  expect(ready).toBeLessThan(2000);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// DECISIONS §26: reading a pasted game runs on every input event, and Play here starts a game in the tap's handler.
// A long game (120 plies, with tags and comments), a mistake in it and a FEN, read as typed; then Play here.
test('Start from a position reads a long game as it\'s typed, and Play here answers at once (throttled CPU)', async ({ page, browserName }) => {
  const p = new Position();
  let text = '[Event "Long"]\n[White "A"]\n[Black "B"]\n\n';
  for (let i = 0; i < 120; i++) {
    const ms = p.legalMoves().filter((m) => { const q = new Position(p.fen()); q.make(m); return !q.status(); });
    const m = ms[(i * 7) % ms.length];
    text += `${i % 2 ? '' : `${p.full}. `}${p.san(m)} ${i % 10 === 0 ? '{a comment} ' : ''}`;
    p.make(m);
  }
  await page.addInitScript(probe);
  await page.addInitScript(() => { // the app's handlers, timed: one listener before them (capture), one after (bubbling)
    window.__handled = [];
    let t0 = 0;
    for (const t of ['input', 'click']) {
      addEventListener(t, () => { t0 = performance.now(); }, true);
      addEventListener(t, (e) => window.__handled.push({ t, id: e.target.closest('[id]')?.id, ms: performance.now() - t0 }));
    }
  });
  await seed(page, savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], result: { result: '0-1', reason: 'resign' } }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await settled(page);
  await resetGap(page);
  await page.click('#tab-solo');
  await page.click('#go-import');
  await page.fill('#import-text', text + '*');
  await expect(page.locator('#import-note')).toHaveText(/ to move, move 61\. The game's 120 moves come with it\.$/);
  await page.fill('#import-text', text + 'Ke9 *');
  await expect(page.locator('#import-note')).toHaveText(/isn't a legal move there\.$/);
  await page.fill('#import-text', '');
  await page.locator('#import-text').pressSequentially('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1', { delay: 10 });
  await expect(page.locator('#import-note')).toHaveText('White to move, move 1.');
  await page.keyboard.press('Escape');
  await page.click('#tab-home'); // Continue is on Home (§37)
  await page.click('#continue-game');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await page.click('#btn-here');
  await expect(page.locator('#announcer')).toHaveText(/^New game against Rosa from move 3/);
  const m = await metrics(page), handled = await page.evaluate(() => window.__handled);
  const reads = handled.filter((h) => h.t === 'input').map((h) => h.ms), here = handled.find((h) => h.t === 'click' && h.id === 'btn-here').ms;
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] import: ${reads.length} input events, the long game read in ${reads.slice(0, 2).map((t) => t.toFixed(1)).join(' and ')} ms, worst ${Math.max(...reads).toFixed(1)} ms; Play here handled in ${here.toFixed(1)} ms; worst input delay ${worstDelay.toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(Math.max(...reads)).toBeLessThan(50); // never a long task, even for a long game
  expect(here).toBeLessThan(BUDGET);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// DECISIONS §27: See the board and Result, at the mate, while the game is being analysed.
test('See the board and Result answer at once, during post-game analysis (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, savedGame({ opp: 'ofori', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await move(page, 'h5', 'f7');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/, { timeout: 5000 });
  await resetGap(page);
  const times = [];
  for (let i = 0; i < 3; i++) {
    await page.click('#over-board', { timeout: 5000 });
    times.push(await responseTime(page, 'over-board', 'sheet-over', false));
    await page.click('#show-result', { timeout: 5000 });
    times.push(await responseTime(page, 'show-result', 'sheet-over', true));
  }
  await page.click('#over-board', { timeout: 5000 });
  await page.click('#btn-options', { timeout: 5000 }); // the screen under the card answers at once
  await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] See the board / Result (ms): ${times.map((t) => t.toFixed(0)).join(', ')}; worst input delay ${worstDelay.toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// DECISIONS §28: Try again. The first check can overlap scoring. An attempt gets the opponent worker to itself.
// meanwhile taps answer at once, and the attempt's own tap is handled without a long task.
test('Try again: the checks and an attempt\'s judging never block taps (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await seed(page, savedGame({ opp: 'ofori', moves: ['d2d3', 'e7e5', 'g1f3', 'd8g5', 'a2a3', 'g5g6'], result: { result: '0-1', reason: 'resign' }, endedAt: Date.now() }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await settled(page);
  await page.click('#continue-game');
  await page.click('#moves .san[data-ply="5"]', { timeout: 60000 });
  await resetGap(page);
  const times = [];
  for (let i = 0; i < 3; i++) { // while the review and its checks run
    await page.click('#btn-options', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await page.click('#sheet-options [data-close]', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).not.toHaveClass(/open/, { timeout: 3000 });
  }
  await expect(page.locator('#btn-try')).toBeEnabled({ timeout: 60000 });
  await page.click('#btn-try', { timeout: 5000 });
  await move(page, 'h2', 'h3'); // judged in the worker
  await expect(page.locator('#opp-say')).toHaveText('Checking h3…', { timeout: 3000 });
  await page.click('#btn-options', { timeout: 5000 });
  await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
  times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
  await page.click('#sheet-options [data-close]', { timeout: 5000 });
  await expect(page.locator('#opp-say')).toHaveText('Not h3. Try again.', { timeout: 15000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] Try again: worst input delay ${worstDelay.toFixed(1)}ms, worst response ${Math.max(...times).toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

// DECISIONS §29: saying why. A refused tap asks the rules core about the moves from one square, in the tap's handler;
// the line shows at once, and nothing else waits.
test('saying why a move isn\'t allowed answers at once (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    window.__toasts = [];
    new MutationObserver(() => { if (document.getElementById('toast').classList.contains('show')) window.__toasts.push(performance.now()); })
      .observe(document.getElementById('toast'), { attributes: true, attributeFilter: ['class'] });
  }));
  await seed(page, savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5', 'f2f3', 'd8h4'], feedback: true }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [];
  for (const [from, to] of [['b1', 'c3'], ['b1', 'a3'], ['g1', 'e2']]) { // none of them answers Qh4+
    await page.evaluate(() => { window.__toasts = []; document.getElementById('toast').classList.remove('show'); });
    await move(page, from, to);
    await expect(page.locator('#toast')).toHaveText('Your king would still be in check.', { timeout: 3000 });
    const [m, shown] = await Promise.all([metrics(page), page.evaluate(() => window.__toasts[0])]);
    const tap = [...m.input].reverse().find((i) => i.t === 'pointerdown' || i.t === 'click');
    times.push(shown - tap.at);
  }
  await move(page, 'g2', 'g3'); // and the answer is played at once
  await expect(page.locator('#moves .san')).toHaveCount(5, { timeout: 3000 });
  const m = await metrics(page);
  const worstDelay = Math.max(...m.input.map((i) => i.delay));
  console.log(`[${browserName}] saying why: tap to line ${times.map((t) => t.toFixed(1)).join(', ')} ms; worst input delay ${worstDelay.toFixed(1)}ms, longest main-thread gap ${m.maxGap.toFixed(1)}ms`);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
});

test('Flip and the promotion picker answer at once (throttled CPU)', async ({ page, browserName }) => {
  await page.addInitScript(probe);
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const promo = document.getElementById('promo');
      new MutationObserver(() => { if (promo.classList.contains('open')) window.__promo = performance.now(); }).observe(promo, { attributes: true, attributeFilter: ['class'] });
    });
  });
  await seed(page, savedGame({ fen: 'k7/7P/8/8/8/8/8/K7 w - - 0 1', opp: 'neutro' }), SOUND_OFF);
  await throttle(page, browserName);
  await page.goto('./');
  await waitState(page, 'player');
  await settled(page);
  await resetGap(page);
  const times = [];
  for (let i = 0; i < 3; i++) {
    await page.click('#btn-options', { timeout: 5000 });
    await expect(page.locator('#sheet-options')).toHaveClass(/open/, { timeout: 3000 });
    times.push(await responseTime(page, 'btn-options', 'sheet-options', true));
    await page.click('#opt-flip', { timeout: 5000 });
    await hitTestActions(page);
  }
  await move(page, 'h7', 'h8');
  await expect(page.locator('#promo')).toHaveClass(/open/, { timeout: 3000 });
  const m = await metrics(page), r = await page.evaluate(() => ({ promo: window.__promo }));
  const tap = [...m.input].reverse().find((x) => x.t === 'pointerdown' || x.t === 'click'), promo = r.promo - tap.at;
  const worstDelay = Math.max(...m.input.map((x) => x.delay));
  expect(worstDelay).toBeLessThan(BUDGET);
  expect(Math.max(...times)).toBeLessThan(BUDGET);
  expect(promo).toBeLessThan(BUDGET);
  expect(m.maxGap).toBeLessThan(GAP_BUDGET);
  await expect(page.locator('#announcer')).toHaveText('Choose a piece to promote to: queen, knight, rook or bishop.');
});
