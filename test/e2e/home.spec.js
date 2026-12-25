// Home, Records and Settings (DECISIONS §23, §34, §37): what's on the first screen, the bar, the start button naming what
// it starts, saved choices from before the redesign, resuming in one tap, Records and Settings over Home and over the
// game, the keyboard and VoiceOver paths, large text and reduced motion. The dead-button checks after every screen change are in
// responsive.spec.js (they need its throttled-CPU probe).
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, move, waitState, moves, stored, reachable, noClipping } from './helpers.js';

const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
const settingsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings') || 'null')?.data);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => expect(page.errors, 'no errors in the console').toEqual([]));

test('first launch: Home says what you can do, settings and records work before any game, and Play names what it starts', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: true }) });
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#home h1')).toHaveText('NeutroChess');
  await expect(page.locator('#resume')).toBeHidden(); // nothing in progress
  // §37: Home and the five modules are one bar of six at the foot; Home is chosen, and shows what's next and how far you've got.
  await expect(page.locator('#mode-pick')).toHaveAttribute('role', 'tablist');
  await expect(page.locator('#mode-pick [role="tab"]')).toHaveText(['Home', 'Computer', '2 players', 'Story', 'Puzzles', 'Courses']);
  for (const tab of await page.locator('#mode-pick [role="tab"]').all()) await expect(tab).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('tablist', { name: 'Home and the ways to play' }).getByRole('tab')).toHaveCount(6);
  await expect(page.locator('.home-head .tool')).toHaveText(['Records', 'Settings']); // the header holds only the two tools
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#home-hub')).toHaveAttribute('role', 'tabpanel');
  await expect(page.locator('#up-next .next-card:visible .rc-title')).toHaveText(['Story', 'Daily puzzle', 'Course']);
  await expect(page.locator('#up-next .next-card:visible .rc-sub')).toHaveText(['Next: Pip', /./, 'Italian Game']);
  await expect(page.locator('#next-story')).toHaveAttribute('aria-label', 'Story. Challenge Pip. Play Pip as White. Rung 1 of 13.');
  await expect(page.locator('#stats li')).toHaveText(['1,200?Puzzle rating', '0/13Rungs', '0/11Opponents', /^0\/\d+Studied$/]);
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Pip as White. Evaluation and feedback off.'); // Home's button: your last computer set-up
  await expect(page.locator('#play')).toBeInViewport();
  // The Computer module: the eleven opponents a radio group, all visible at once.
  await page.click('#tab-solo');
  await expect(page.locator('#solo-title')).toHaveText('Computer');
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#solo-setup')).toHaveAttribute('role', 'tabpanel');
  await expect(page.locator('#opponents .opp-card')).toHaveCount(11);
  for (const c of await page.locator('#opponents .opp-card').all()) await expect(c).toBeInViewport();
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Pip');
  await expect(page.locator('#plate-name')).toHaveText('Pip');
  await expect(page.locator('#plate-rec')).toHaveText('You haven’t played yet');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Pip as White. Evaluation and feedback off.');
  await expect(page.locator('#play')).toBeInViewport();
  // Choosing changes what Play says, at once.
  await page.locator('.opp-card', { hasText: 'Tomasz' }).click();
  await expect(page.locator('#plate-name')).toHaveText('Tomasz');
  await expect(page.locator('#plate-level')).toHaveText('About 1050 · Chess.com rapid');
  await expect(page.locator('#opp-plate .pips')).toHaveCount(0); // the level once, in words: no meter beside the record (§38)
  await page.locator('#color-pick button', { hasText: 'Random' }).click();
  await page.locator('#home-feedback').check();
  await expect(page.locator('#play-label')).toHaveText('Play Tomasz with a random colour');
  await expect(page.locator('#play-sub')).toHaveText('Evaluation off · Feedback on');
  await expect(page.locator('#tab-solo .seat-art .glyph')).toHaveCount(1); // the bar's glyphs are line drawings (§38)

  // Settings, before any game, from Home's header.
  await page.click('#tab-home');
  await expect(page.locator('#play-label')).toHaveText('Play Tomasz'); // Home's button follows the choice
  // Settings (the old Home had no way to them until a game was on screen).
  await page.click('#go-settings');
  await expect(page.locator('#settings')).toHaveClass(/open/);
  await expect(page.locator('#settings [data-back]')).toHaveText('Home');
  await expect(page.locator('#settings-body #settings-list')).toHaveCount(1); // the one settings list, moved here
  await expect(page.locator('#settings [data-back]')).toBeFocused();
  await expect(page.locator('#home')).toHaveJSProperty('inert', true);
  await page.locator('#opt-sound').uncheck();
  await page.click('#settings .themes [data-theme="walnut"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'walnut');
  await expect(page.locator('#settings .themes [data-theme="walnut"]')).toHaveAttribute('aria-checked', 'true');
  await page.locator('#opt-legal').uncheck();
  const s = await settingsOf(page);
  expect([s.sound, s.theme, s.legal]).toEqual([false, 'walnut', false]);
  await page.click('#opt-about'); // a sheet over Settings
  await expect(page.locator('#sheet-about')).toHaveClass(/open/);
  await expect(page.locator('#settings')).toHaveJSProperty('inert', true);
  await page.click('#sheet-about [data-close]');
  await expect(page.locator('#settings')).toHaveJSProperty('inert', false);
  await page.click('#settings [data-back]');
  await expect(page.locator('#settings')).not.toHaveClass(/open/);
  await expect(page.locator('#go-settings')).toBeFocused();
  await expect(page.locator('#home')).toHaveJSProperty('inert', false);

  // Records, before any game.
  await page.click('#go-records');
  await expect(page.locator('#records-body')).toContainText('No games finished yet.');
  await expect(page.locator('#records section:first-child')).toContainText('Recent gamesYour finished games show here, to review again.'); // DECISIONS.md#history
  await expect(page.locator('#records [aria-labelledby="rec-solo"] tbody tr')).toHaveCount(11); // against the computer: the eleven
  await expect(page.locator('#records [aria-labelledby="rec-story"] tbody tr')).toHaveCount(2); // Story (§24): the captain and the champion
  await expect(page.locator('#records [aria-labelledby="rec-story"] summary') /* rank 11: the line opens its table */).toHaveText('Not started yet. Open Story on Home to begin.');
  await expect(page.locator('#records-body .pz-big b')).toHaveText('1,200?');
  await expect(page.locator('#records-body')).toContainText('Games between two named players show here.');
  await page.keyboard.press('Escape'); // Escape is back, too
  await expect(page.locator('#records')).not.toHaveClass(/open/);

  // Play starts exactly what it said, and the choices are remembered.
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#opp-name')).toHaveText('Tomasz');
  const g = (await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data;
  expect([g.opp, g.chose, g.feedback]).toEqual(['tomasz', 'r', true]);
  const t = await settingsOf(page);
  expect([t.opp, t.color, t.feedback, t.mode]).toEqual(['tomasz', 'r', true, 'solo']);
});

test('choices saved before the redesign carry over: the tab, names, colour, opponent, feedback and puzzle choices', async ({ page }) => {
  // Settings exactly as the previous release wrote them (every field it knew), and a head-to-head to show.
  const old = { sound: false, legal: true, theme: 'slate', flip: false, opp: 'aiko', color: 'b', feedback: true, mode: 'duo', names: ['Alice', 'Bob'], turn: false, pdiff: 'harder', ptheme: 'fork' };
  await seed(page, null, {
    'neutrochess:v1:settings': env(old),
    'neutrochess:v1:duo-records': env({ games: { a: { w: 'Bob', b: 'Alice', res: '0-1', reason: 'checkmate', plies: 20, at: 1 } } }),
  });
  await page.goto('./');
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true'); // §37: launch opens Home, whatever was played last
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Evaluation off · Feedback on.');
  await page.click('#tab-duo');
  await expect(page.locator('#name-1')).toHaveValue('Alice');
  await expect(page.locator('#name-2')).toHaveValue('Bob');
  await expect(page.locator('#duo-setup #color-pick [aria-checked="true"]')).toHaveText('Black');
  await expect(page.locator('#color-label')).toHaveText('Alice plays');
  await expect(page.locator('#home-turn')).not.toBeChecked();
  await expect(page.locator('#duo-h2h')).toHaveText('Alice 1 · Bob 0 · 0 draws');
  await expect(page.locator('#home-fb-row')).toBeHidden(); // no move feedback between two people
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Alice v Bob. Bob moves first as White.');
  await page.click('#tab-solo');
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Aiko');
  await expect(page.locator('#solo-setup #color-pick [aria-checked="true"]')).toHaveText('Black'); // one colour choice, as before
  await expect(page.locator('#home-feedback')).toBeChecked();
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Evaluation off · Feedback on.');
  await page.click('#tab-puzzle');
  await expect(page.locator('#diff-pick [aria-checked="true"]')).toHaveText('Harder');
  await expect(page.locator('#pz-theme')).toHaveValue('fork');
  await expect(page.locator('#play-sub')).toHaveText('Harder · Fork');
  // Choosing modules saves nothing (§37): the settings are exactly what the old release wrote, every field and its shape.
  const s = await settingsOf(page);
  expect(s).toEqual(old);
  // Reload only once launch has settled: reloading while the engine worker's modules still load cancels them, and WebKit
  // reports a cancelled load as an access-control error (seen on a slow CI runner).
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await page.reload();
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  // Typing a name updates the head-to-head, the colour label and the start button together.
  await page.click('#tab-duo');
  await page.fill('#name-1', 'Carol');
  await expect(page.locator('#duo-h2h')).toBeHidden(); // no games between Carol and Bob
  await expect(page.locator('#color-label')).toHaveText('Carol plays');
  await expect(page.locator('#play-label')).toHaveText('Play Carol v Bob');
});

test('resuming is one tap from Home: a game, a puzzle, a finished game; Records over the game goes back to it', async ({ page }) => {
  await seed(page, savedGame({ opp: 'priya', moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false, opp: 'priya' }) });
  await page.goto('./');
  await waitState(page, 'player'); // a game in progress opens on the board
  await page.click('#btn-options');
  await expect(page.locator('#sheet-options #settings-list')).toHaveCount(1); // the settings list is back in Options
  const pair = await page.locator('.go span').evaluateAll((s) => s.map((e) => e.getBoundingClientRect().height));
  expect(pair[0]).toBe(pair[1]); // Home and Records: the same number of lines, so their titles line up
  await page.click('#opt-home');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#continue-game')).toBeFocused(); // what's in progress comes first, for VoiceOver too
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue vs Priya. Move 2 · Your move.');
  await expect(page.locator('#continue-game .rc-title')).toHaveText('Continue vs Priya');
  await expect(page.locator('#continue-game .thumb i')).toHaveCount(64);
  await expect(page.locator('#continue-game .thumb b')).toHaveCount(32);
  await expect(page.locator('#continue-puzzle')).toBeHidden();
  await page.click('#continue-game'); // 1 tap
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect(await moves(page)).toEqual(['e4', 'e5']);
  await page.click('#btn-hint'); // the board answers at once
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/);

  // Options -> Records -> back to the game (not to Home).
  await page.click('#btn-options');
  await page.click('#opt-records');
  await expect(page.locator('#records')).toHaveClass(/open/);
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#records [data-back]')).toHaveText('Game');
  await expect(page.locator('#records [data-back]')).toHaveAttribute('aria-label', 'Back to game');
  await expect(page.locator('#game')).toHaveJSProperty('inert', true);
  await page.click('#records [data-back]');
  await expect(page.locator('#game')).toHaveJSProperty('inert', false);
  await expect(page.locator('#btn-options')).toBeFocused();

  // A finished game: Home opens at launch, with the way back to it.
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#over-marks')).toContainText('Accuracy', { timeout: 30000 }); // the review's worker is done: a reload mid-load makes WebKit log cancelled module loads
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#continue-game .rc-title')).toHaveText('Last game');
  await expect(page.locator('#continue-game .rc-sub')).toHaveText('You lost to Priya');
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', /^Last game\. You v Priya\. You lost · 2 moves\.$/);
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Priya'); // a rematch is one tap: Play
  await expect(page.locator('#play-label')).toHaveText('Play Priya');
  await page.click('#continue-game');
  await expect(page.locator('#status')).toHaveText('You lost');
});

test('the resume thumbnail follows a different move played after undo', async ({ page }) => {
  await seed(page, duoGame(), { 'neutrochess:v1:settings': env({ turn: false, sound: false }) });
  await page.goto('./');
  await move(page, 'e2', 'e4');
  await page.click('#btn-options');
  await page.click('#opt-home');

  // White faces the bottom, so rank four starts at the fifth row of thumbnail squares.
  const squares = page.locator('#continue-game .thumb i');
  const d4 = squares.nth(4 * 8 + 3), e4 = squares.nth(4 * 8 + 4);
  await expect(e4.locator('.p-wp')).toHaveCount(1);
  await expect(d4.locator('b')).toHaveCount(0);

  await page.click('#continue-game');
  await page.click('#btn-undo');
  await move(page, 'd2', 'd4');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(d4.locator('.p-wp')).toHaveCount(1);
  await expect(e4.locator('b')).toHaveCount(0);
});

test('an open Home follows its own game: the computer\'s reply that lands while Home is open is on the card', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999; }); // Pip takes the longest pause, 2.5 s: a reply can come in 0.18 s
  await seed(page, savedGame({ moves: ['e2e4'] }), { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await page.click('#btn-options'); // before Pip has replied
  await page.click('#opt-home');
  const card = page.locator('#continue-game');
  await expect(card.locator('.rc-sub')).toHaveText('Move 1 · Pip to move');
  await expect(card.locator('.rc-sub')).toHaveText('Move 2 · Your move');
  expect((await stored(page)).data.moves).toHaveLength(2);
});

// REVIEW.md N3 (DECISIONS §25): an open Home in a second tab follows the games played in the first, by storage event and
// on return to the app, and nothing else on it moves: the opponent being chosen, the scroll position, focus.
async function secondTab(context) {
  const b = await context.newPage();
  b.errors = [];
  b.on('pageerror', (e) => b.errors.push(e.message));
  b.on('console', (m) => { if (m.type() === 'error') b.errors.push(m.text()); });
  // While __asleep is set, this page misses storage events, as a page iOS has suspended does.
  await b.addInitScript(() => addEventListener('storage', (e) => { if (window.__asleep) e.stopImmediatePropagation(); }));
  return b;
}
const focused = (loc) => loc.evaluate((el) => el === document.activeElement); // the DOM's focus, whichever window has the system's
async function wake(b) {
  await b.evaluate(() => {
    window.__asleep = false;
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test('an open Home follows a Story game played in another tab: its card comes, keeps up and goes, and nothing else moves', async ({ page, context }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  const b = await secondTab(context);
  await b.setViewportSize({ width: 390, height: 520 }); // short enough that Home scrolls
  await b.goto('./');
  await expect(b.locator('#home')).toHaveClass(/open/);
  await expect(b.locator('#resume')).toBeHidden(); // first launch: nothing in progress
  // In the second tab: Marco chosen on Computer, then Home scrolled down to your progress, the puzzle row focused.
  const marco = b.locator('.opp-card', { hasText: 'Marco' }), scroller = b.locator('#home .screen-scroll'), stats = b.locator('#stats'), row = b.locator('#next-puzzle');
  await b.click('#tab-solo');
  await marco.click();
  await b.click('#tab-home');
  await scroller.evaluate((el) => { el.scrollTop = 60; });
  await row.evaluate((el) => el.focus({ preventScroll: true }));
  expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  const y0 = (await stats.boundingBox()).y;

  // The first tab starts the Story against Pip and plays 1.e4; Pip replies (N3's recipe).
  await page.click('#tab-story');
  await page.click('#play'); // the prologue first
  await page.click('#beat-skip');
  await page.click('#beat-next'); // Play as White
  await waitState(page, 'player');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  const card = b.locator('#continue-story');
  await expect(card).toBeVisible();
  await expect(b.locator('#resume')).toHaveAccessibleName('In progress');
  await expect(card.locator('.rc-sub')).toHaveText('You v Pip');
  await expect(card.locator('.thumb i').nth(4 * 8 + 4).locator('.p-wp')).toHaveCount(1); // e4
  await expect(card).toHaveAttribute('aria-label', 'Story. Continue your Story game, rung 1 of 13. Move 2 · Your move.');
  await expect(b.locator('#next-story')).toBeHidden(); // the Story is in Continue now, not in Up next
  // Nothing else on that Home moved.
  await expect(marco).toHaveAttribute('aria-checked', 'true');
  await expect(b.locator('#play-label')).toHaveText('Play Marco');
  expect(await focused(row)).toBe(true);
  expect(Math.abs((await stats.boundingBox()).y - y0)).toBeLessThan(1.5);

  // Suspended, it misses the next move; back in the app, it catches up.
  await b.evaluate(() => { window.__asleep = true; });
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await expect(card).toHaveAccessibleName(/Move 2 · Your move\.$/);
  await wake(b);
  await expect(card).toHaveAccessibleName(/Move 3 · Your move\.$/);
  await expect(card.locator('.thumb i').nth(5 * 8 + 5).locator('.p-wn')).toHaveCount(1); // f3

  // The game ends in the first tab: the card goes, and its focus moves on to what opening Home would focus.
  await card.evaluate((el) => el.focus({ preventScroll: true }));
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(card).toBeHidden();
  await expect(b.locator('#resume')).toBeHidden();
  expect(await focused(b.locator('#play'))).toBe(true); // Pip is next again, first in Up next
  await expect(marco).toHaveAttribute('aria-checked', 'true');
  expect(b.errors).toEqual([]);
});

test('an open Home follows the game on screen when another tab moves in it, finishes it, or replaces it', async ({ page, context }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await waitState(page, 'player');
  const b = await secondTab(context);
  await b.goto('./');
  await waitState(b, 'player');
  await b.click('#btn-options');
  await b.click('#opt-home');
  const card = b.locator('#continue-game');
  await expect(card.locator('.rc-sub')).toHaveText('Move 2 · Your move');

  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await expect(card.locator('.rc-sub')).toHaveText('Move 3 · Your move');
  await expect(card.locator('.thumb i').nth(5 * 8 + 5).locator('.p-wn')).toHaveCount(1); // f3
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(card.locator('.rc-title')).toHaveText('Last game');
  await expect(card.locator('.rc-sub')).toHaveText(/^You lost to /);
  // A new game from the other tab replaces it on this Home too.
  await page.click('#over-new');
  await page.locator('.opp-card', { hasText: 'Rosa' }).click();
  await page.click('#play');
  await expect(card.locator('.rc-title')).toHaveText('Play Rosa'); // untouched: an invitation, not a save to continue
  await expect(card.locator('.rc-sub')).toHaveText('White · Your move');
  expect(b.errors).toEqual([]);
});

test('two players: Records lists every named pair\'s head-to-head, and unnamed games aren\'t tallied', async ({ page }) => {
  const r = (w, b, res, at) => ({ w, b, res, reason: 'checkmate', plies: 20, at });
  const games = {
    a: r('Alice', 'Bob', '1-0', 1), b: r('bob', 'ALICE', '1/2-1/2', 2), c: r('Ann', 'Ben', '0-1', 5),
    d: r('', '', '1-0', 9), e: r('Ann', '', '1-0', 9), f: r('Ann', 'ANN', '1-0', 9),
    g: r(' bob ', 'ALICE', '0-1', 6),
  };
  await seed(page, null, { 'neutrochess:v1:duo-records': env({ games }) });
  await page.goto('./');
  await page.click('#tab-duo');
  await page.fill('#name-1', 'BOB');
  await page.fill('#name-2', 'Alice');
  await expect(page.locator('#duo-h2h')).toHaveText('BOB 0 · Alice 2 · 1 draw');
  await page.click('#tab-home'); // Records is on Home (§37)

  await page.evaluate(() => {
    const getItem = Storage.prototype.getItem;
    window.duoRecordReads = 0;
    Storage.prototype.getItem = function (key) {
      if (key === 'neutrochess:v1:duo-records') window.duoRecordReads++;
      return getItem.call(this, key);
    };
  });
  await page.click('#go-records');
  await expect(page.locator('#records .h2h-list li')).toHaveText(['Alice 2 · Bob 0 · 1 draw', 'Ann 0 · Ben 1 · 0 draws']); // most recent first; a pair is one pair in any case or colour
  expect(await page.evaluate(() => window.duoRecordReads)).toBe(1);
});

test('keyboard and VoiceOver paths: tabs and choices by arrow keys, activation by Enter, and focus never looks like a choice', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await page.focus('#tab-home');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-solo')).toBeFocused();
  await expect(page.locator('#solo-setup')).toBeVisible();
  await expect(page.locator('#home-hub')).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-duo')).toBeFocused();
  await expect(page.locator('#tab-duo')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#duo-setup')).toBeVisible();
  for (const [id, panel] of [['story', 'story-setup'], ['puzzle', 'puzzle-setup'], ['courses', 'course-setup']]) {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(`#tab-${id}`)).toBeFocused();
    await expect(page.locator(`#tab-${id}`)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`#${panel}`)).toBeVisible();
    await expect(page.locator('#story-scene')).not.toHaveClass(/open/); // a tab never opens anything over Home
  }
  await page.keyboard.press('ArrowRight'); // wraps
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft'); // and back
  await expect(page.locator('#tab-courses')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  // Only the chosen tab and the chosen opponent are in the Tab order; arrows move within the group.
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#tab-duo')).toHaveAttribute('tabindex', '-1');
  // Each module is named by its heading, and its panel by its item in the bar.
  for (const [tab, panel, title] of [['home', 'home-hub', 'NeutroChess'], ['solo', 'solo-setup', 'Computer'], ['duo', 'duo-setup', 'Two players'], ['story', 'story-setup', 'Story'], ['puzzle', 'puzzle-setup', 'Puzzles'], ['courses', 'course-setup', 'Courses']]) {
    await page.click(`#tab-${tab}`);
    await expect(page.locator(`#${panel} :is(h1, h2.mod-title)`)).toHaveText(title);
    await expect(page.locator(`#${panel}`)).toHaveAttribute('aria-labelledby', `tab-${tab}`);
  }
  await page.click('#tab-solo');
  await page.focus('.opp-card[aria-checked="true"]');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.opp-card', { hasText: 'Rosa' })).toBeFocused();
  await expect(page.locator('#plate-name')).toHaveText('Rosa');
  for (const who of ['Pip', 'Bea']) { await page.keyboard.press('ArrowLeft'); await expect(page.locator('#plate-name')).toHaveText(who); } await page.keyboard.press('ArrowLeft'); // past the coach's row, and wraps back to Neutro
  await expect(page.locator('#plate-name')).toHaveText('Neutro');
  // A VoiceOver double-tap is a click on the focused element.
  await page.focus('#color-pick [data-color="b"]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#color-pick [data-color="b"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#play-label')).toHaveText('Play Neutro as Black');
  // The focus ring is ivory; a choice has a brass inset ring. A focused option that isn't chosen has no fill.
  await page.keyboard.press('Shift+Tab'); // keyboard focus: :focus-visible
  const look = await page.evaluate(() => {
    const f = document.activeElement, cs = getComputedStyle(f), chosen = getComputedStyle(document.querySelector('#color-pick [aria-checked="true"]'));
    return { focusOutline: cs.outlineColor, focusWidth: cs.outlineWidth, focusFill: cs.backgroundColor, chosenFill: chosen.backgroundColor, edge: chosen.boxShadow, chosenOutline: chosen.outlineStyle, focused: f.dataset.color };
  });
  expect(look.focused).toBe('r');
  expect(look.focusOutline).toBe('rgb(244, 241, 232)');
  expect(look.focusWidth).toBe('3px');
  expect(look.focusFill).toBe('rgba(0, 0, 0, 0)');
  expect(look.chosenFill).toBe('rgb(42, 62, 89)');
  expect(look.edge).toContain('inset');
  expect(look.chosenOutline).toBe('none');
  // Headings and landmarks: the screen is a labelled dialog with a heading; Records and Settings have their own.
  await expect(page.locator('#home')).toHaveAttribute('aria-labelledby', 'home-title');
  await page.click('#tab-home');
  await page.click('#go-records');
  await expect(page.locator('#records')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#records h2')).toHaveText('Records');
  await expect(page.locator('#records h3')).toHaveText(['Recent games', 'Against the computer', 'Story', 'Puzzles', 'Two players']);
  await expect(page.locator('#records th[scope="col"]')).toHaveCount(8); // two tables, four columns each
  await expect(page.locator('#records th[scope="row"]')).toHaveCount(13); // the eleven, then Ines and Emil
});

for (const [name, w, h] of [['SE', 375, 667], ['393x852', 393, 852]]) {
  test(`large text (${name}): every Home screen lays out without clipping, and every control is at least 44 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, savedGame({ opp: 'ofori', moves: ['e2e4'] }), {
      'neutrochess:v1:settings': env({ sound: false, names: ['Maximiliana', 'Bartholomew'] }),
      'neutrochess:v1:records': env({ games: { a: { opp: 'ofori', res: 'win', color: 'w', plies: 40, at: 1 } } }),
    });
    // iOS body text at the first accessibility size (AX1): 28 pt. The page follows it through font: -apple-system-body.
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
    await page.goto('./');
    await waitState(page, ['player', 'thinking', 'waiting']);
    await page.click('#btn-options');
    await expect(page.locator('#opt-home')).toBeVisible();
    await noClipping(page, '#sheet-options');
    await page.click('#opt-home');
    for (const tab of ['solo', 'duo', 'story', 'puzzle', 'courses', 'home']) {
      await page.click(`#tab-${tab}`);
      const sc = page.locator('#home .screen-scroll');
      for (const where of [0, 1e5]) { // the top, then the bottom
        await sc.evaluate((e, y) => { e.scrollTop = y; }, where);
        await noClipping(page, '#home');
        await reachable(page, '#home');
      }
    }
    for (const id of ['records', 'settings']) {
      await page.click(`#go-${id}`);
      await expect(page.locator(`#${id}`)).toHaveCSS('transform', 'none'); // slid in
      await noClipping(page, `#${id}`);
      await reachable(page, `#${id}`);
      await page.click(`#${id} [data-back]`);
    }
  });
}

test('normal text, SE: Home\'s board and button, Records and Settings, and Computer\'s opponents are on the first screen; Home\'s tiles start on it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./?debugsafe=20,0');
  // Above the start button, not just on the screen: the button and its fade sit over the end of the page.
  const above = (sel) => page.evaluate((q) => document.querySelector(q).getBoundingClientRect().bottom <= document.querySelector('#home .screen-scroll').getBoundingClientRect().bottom + 1, sel);
  for (const id of ['#play', '#go-records', '#go-settings']) expect(await above(id), id).toBe(true);
  // The full-width board leaves an SE room for the top of the tiles: enough to tap, and to show there is more below.
  const edge = (await page.locator('.tabbar').boundingBox()).y;
  for (const id of ['#next-story', '#next-puzzle', '#next-course']) expect(edge - (await page.locator(id).boundingBox()).y, id).toBeGreaterThanOrEqual(44);
  for (const id of ['#play', '#tab-home', '#tab-courses']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  const [a, b] = await page.locator('.tool span').evaluateAll((s) => s.map((e) => e.getBoundingClientRect()));
  expect(b.left - a.right).toBeGreaterThanOrEqual(12); // "Records" and "Settings" read as two labels, not one phrase
  const head = await page.locator('.home-head').boundingBox(), brand = await page.locator('.brand').boundingBox(), tools = await page.locator('.tools').boundingBox();
  expect(tools.y).toBeLessThan(brand.y + brand.height);
  expect(head.height).toBe(64); // one line, as tall as the strip over a game's board: the two boards share a top edge
  await reachable(page, '#home');
  await page.click('#tab-solo');
  for (const id of ['#opponents', '#opp-plate']) expect(await above(id), id).toBe(true);
  await reachable(page, '#home');
});

// §37: the bar holds six in one row at every size (its text grows only from 11 to 12 px), above the home indicator; the start button is
// above the bar, and the page ends at the button: only the fade overlaps it, nothing scrolls out of reach behind either.
for (const [name, w, h, safe, big] of [['SE', 375, 667, [20, 0], false], ['393x852', 393, 852, [59, 34], false], ['393x852, large text', 393, 852, [59, 34], true]]) {
  test(`the bar (${name}): six in one row above the home indicator, the start button above it, nothing cut`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, savedGame({ moves: ['e2e4'] }), { 'neutrochess:v1:settings': env({ sound: false, names: ['Maximiliana', 'Bartholomew'] }) });
    if (big) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
    await page.goto(`./?debugsafe=${safe}`);
    await waitState(page, ['player', 'thinking', 'waiting']);
    await page.click('#btn-options'); await page.click('#opt-home');
    for (const tab of ['home', 'solo', 'duo', 'story', 'puzzle', 'courses']) {
      await page.click(`#tab-${tab}`);
      const m = await page.evaluate(() => {
        const r = (q) => document.querySelector(q).getBoundingClientRect();
        const tabs = [...document.querySelectorAll('#mode-pick [role="tab"]')].map((e) => { const b = e.getBoundingClientRect(), l = e.querySelector('.seat-name'); return { top: Math.round(b.top), w: b.width, h: b.height, fits: l.scrollWidth <= l.clientWidth + 1, size: getComputedStyle(l).fontSize }; });
        return { tabs, bar: r('#mode-pick'), nav: r('.tabbar'), play: r('#play'), scroll: r('#home .screen-scroll') };
      });
      expect(new Set(m.tabs.map((t) => t.top)).size, tab).toBe(1);
      for (const t of m.tabs) { expect(t.w).toBeGreaterThanOrEqual(44); expect(t.h).toBeGreaterThanOrEqual(44); expect(t.fits).toBe(true); expect(parseFloat(t.size)).toBeGreaterThanOrEqual(11); expect(parseFloat(t.size)).toBeLessThanOrEqual(12); }
      expect(Math.abs(m.nav.bottom - h)).toBeLessThan(1); // the bar's material runs to the bottom edge
      expect(Math.abs(m.bar.bottom - (h - safe[1]))).toBeLessThan(1); // its items stop at the home indicator
      expect(m.play.bottom).toBeLessThanOrEqual(m.bar.top);
      expect(m.scroll.bottom).toBeLessThanOrEqual((tab === 'home' ? m.bar.top : m.play.top) + 1);
      await noClipping(page, '.tabbar');
    }
  });
}

test('reduced motion: Home, Records and Settings appear and go without sliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await waitState(page, 'player');
  const still = (id) => page.evaluate((i) => { const cs = getComputedStyle(document.getElementById(i)); return [cs.transitionDuration, cs.transform]; }, id);
  await page.click('#btn-options'); await page.click('#opt-home');
  expect(await still('home')).toEqual(['0s', 'none']); // in place straight away
  await page.click('#go-settings');
  expect(await still('settings')).toEqual(['0s', 'none']);
  await page.click('#settings [data-back]');
  expect((await still('settings'))[0]).toBe('0s');
  await page.click('#continue-game');
  await page.click('#btn-hint');
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/);
});

// Complete flows through Home, by touch and by the VoiceOver path (focus, then activate: what a double-tap does), with
// and without reduced motion: a game against every computer opponent, a two-player game and a puzzle, each resumed from
// Home; every setting changed from Settings and from Options; back to Home from a game and from a puzzle.
const BACKRANK3 = { id: 'Pkr3J', fen: '1r4k1/r4ppp/BR3b2/8/b4NP1/7P/5P2/2R3K1 b - - 0 28', line: ['b8b6', 'c1c8', 'f6d8', 'c8d8', 'a4e8', 'd8e8'], rating: 451, themes: ['backRankMate', 'mate', 'mateIn3', 'middlegame'] };
for (const how of ['touch', 'voiceover']) for (const reduced of [false, true]) {
  test(`complete flows from Home (${how}${reduced ? ', reduced motion' : ''})`, async ({ page }) => {
    test.setTimeout(240000);
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    const act = async (sel) => {
      const el = page.locator(sel).first();
      if (how === 'touch') await el.tap();
      else { await el.focus(); await page.keyboard.press(await el.evaluate((e) => (e.matches('input') ? 'Space' : 'Enter'))); } // a switch toggles with Space
    };
    const square = (n) => `#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`;
    const play = async (from, to) => { await act(square(from)); await act(square(to)); };
    const home = async () => { await act('#btn-options'); await act('#opt-home'); await expect(page.locator('#home')).toHaveClass(/open/); };
    await seed(page, null, {
      'neutrochess:v1:settings': env({ sound: false }),
      'neutrochess:v1:puzzle': env({ id: 'pz-flow', mode: 'puzzle', color: 'w', fen: BACKRANK3.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
        pz: { id: BACKRANK3.id, line: BACKRANK3.line, rating: 451, themes: BACKRANK3.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }),
    });
    await page.goto('./');
    await expect(page.locator('#home')).toHaveClass(/open/);

    // Every computer opponent: choose, Play (replacing the game in progress after asking), a move each, back to Home, resume.
    const opps = ['Pip', 'Rosa', 'Marco', 'Priya', 'Tomasz', 'Femi', 'Margit', 'Joon', 'Aiko', 'Dr. Ofori', 'Neutro'];
    for (const [i, name] of opps.entries()) {
      await act('#tab-solo');
      await act(`.opp-card[data-opp="${['pip', 'rosa', 'marco', 'priya', 'tomasz', 'femi', 'margit', 'joon', 'aiko', 'ofori', 'neutro'][i]}"]`);
      await expect(page.locator('#plate-name')).toHaveText(name);
      await expect(page.locator('#play-label')).toHaveText(`Play ${name} as White`);
      await act('#play');
      if (i) { await expect(page.locator('#sheet-abandon')).toHaveClass(/open/); await act('#abandon-confirm'); }
      await expect(page.locator('#home')).not.toHaveClass(/open/);
      await expect(page.locator('#opp-name')).toHaveText(name);
      await play('e2', 'e4');
      await waitState(page, 'player', 30000);
      await home();
      await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', `Continue vs ${name}. Move 2 · Your move.`);
      await act('#continue-game');
      await expect(page.locator('#home')).not.toHaveClass(/open/);
      expect((await moves(page)).length).toBe(2);
      await home();
    }

    // The puzzle in progress: one tap from Home, a move, back to Home, and back again; the game waits meanwhile.
    await act('#continue-puzzle');
    await waitState(page, 'player', 10000);
    await play('c1', 'c8');
    await expect(page.locator('#feedback')).toContainText('Best move');
    await waitState(page, 'player', 10000);
    await home();
    await expect(page.locator('#resume .resume-card:not([hidden])').first()).toHaveAttribute('id', 'continue-puzzle');
    await expect(page.locator('#continue-puzzle')).toHaveAttribute('aria-label', /^Puzzle\. Continue your puzzle, rated 451\./);
    await act('#continue-game'); // the game behind the puzzle
    await expect(page.locator('#opp-name')).toHaveText('Neutro');
    await home();
    await act('#continue-puzzle');
    await expect(page.locator('#opp-name')).toHaveText('Puzzle');
    expect((await moves(page)).length).toBe(3);

    // A two-player game, started from Home, resumed from Home.
    await home();
    await act('#tab-duo');
    await page.fill('#name-1', 'Ada');
    await page.fill('#name-2', 'Ben');
    await act('#color-pick [data-color="w"]');
    await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Ada v Ben. Ada moves first as White.');
    await act('#play');
    await act('#abandon-confirm'); // the game against Neutro was in progress
    await play('e2', 'e4');
    await waitState(page, 'player');
    await home();
    await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue Ada v Ben. Move 1 · Ben to move.');
    await act('#continue-game');
    await play('e7', 'e5');
    await expect.poll(() => moves(page)).toEqual(['e4', 'e5']);

    // Every setting, from Settings on Home and from Options in the game.
    await home();
    await act('#go-settings');
    for (const sel of ['#opt-sound', '#opt-legal']) await act(sel);
    for (const t of ['walnut', 'slate', 'sage']) { await act(`#settings [data-theme="${t}"]`); await expect(page.locator('html')).toHaveAttribute('data-theme', t); }
    let s = await settingsOf(page);
    expect([s.sound, s.legal, s.theme]).toEqual([true, false, 'sage']);
    await act('#settings [data-back]');
    await act('#continue-game');
    await act('#btn-options');
    for (const sel of ['#opt-sound', '#opt-legal', '#opt-turn']) await act(sel);
    await act('#sheet-options [data-theme="walnut"]');
    s = await settingsOf(page);
    expect([s.sound, s.legal, s.turn, s.theme]).toEqual([false, true, false, 'walnut']);
    await act('#opt-records');
    await expect(page.locator('#records')).toHaveClass(/open/);
    await act('#records [data-back]');
    await expect(page.locator('#records')).not.toHaveClass(/open/);
    await play('g1', 'f3'); // the board works straight after
    await expect(page.locator('#moves .san')).toHaveCount(3);
  });
}

test('Finding 7: Home does not file a finished game under "In progress" for VoiceOver', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { result: '0-1', reason: 'checkmate' }, endedAt: Date.now() }));
  await page.goto('./');
  await expect(page.locator('#home.open')).toBeVisible();
  const resume = page.getByRole('region', { name: 'In progress' });
  await expect(resume.getByRole('button', { name: /last game/i })).toHaveCount(0);
  const last = page.getByRole('region', { name: 'Last game', exact: true });
  await expect(last.getByRole('heading', { level: 2 })).toHaveText('Last game');
  await expect(last.getByRole('button', { name: /^Last game\. You v Pip\. You lost/ })).toBeVisible();

  // A live Story game joins the result, so the heading must fit both rows.
  const story = savedGame({ mode: 'story', moves: ['e2e4', 'e7e5'] });
  await page.evaluate(g => {
    localStorage.setItem('neutrochess:v1:story-game', JSON.stringify({ schema: 3, rev: 1, data: g }));
    document.dispatchEvent(new Event('visibilitychange'));
  }, story);
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('button')).toHaveCount(2);
});
