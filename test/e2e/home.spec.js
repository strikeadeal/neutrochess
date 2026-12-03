// Home (DECISIONS §24): the tab bar (Play, Puzzles, Records, Settings), the Play hub and the pushed set-up screens,
// what each start button says it starts, saved choices from before the redesign, resuming in one tap, every navigation
// path, the keyboard and VoiceOver paths, large text and reduced motion. The dead-button checks after every screen
// change are in responsive.spec.js (they need its throttled-CPU probe).
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, moves, openSetup, colourButton } from './helpers.js';

const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
const settingsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings') || 'null')?.data);
// Whether the set-up screen is pushed over the hub (an assertion, so it waits for Home to boot).
const pushed = (page, yes = true) => (yes ? expect(page.locator('#page-play')).toHaveClass(/pushed/) : expect(page.locator('#page-play')).not.toHaveClass(/pushed/));

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => expect(page.errors, 'no errors in the console').toEqual([]));

// Every control in the given element that's on screen: a tap at its centre lands on it (nothing invisible covers it),
// and it's at least 44 x 44 px. A control scrolled under the dock or the tab bar is not a fault (it scrolls out).
async function reachable(page, root) {
  const bad = await page.evaluate((sel) => [...document.querySelector(sel).querySelectorAll('button, input, select, summary, [role="tab"]')].filter((b) => {
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height || b.closest('[hidden], [inert]') || getComputedStyle(b).visibility === 'hidden' || r.top + r.height / 2 < 0 || r.top > innerHeight) return false;
    if (b.matches('input[type="checkbox"]')) return false; // a switch: its whole row is the target (checked below)
    const cx = r.left + r.width / 2, cy = Math.min(r.top + r.height / 2, innerHeight - 1);
    const sc = b.closest('.page-scroll'), v = sc && sc.getBoundingClientRect();
    if (v && (cy < v.top || cy > v.bottom)) return false; // scrolled out of its page (under the header or the dock)
    const hit = document.elementFromPoint(cx, cy), covered = !(b.contains(hit) || (b.labels && [...b.labels].some((l) => l.contains(hit))));
    const bar = hit && hit.closest('.dock, .tabbar, .pz-dock'), under = !!bar && !bar.contains(b);
    return (covered && !under) || r.height < 43.5 || r.width < 43.5;
  }).map((b) => { const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1)); return `${b.id || b.textContent.trim().slice(0, 20)} (${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)}; under the finger: ${h ? h.id || h.className || h.tagName : 'nothing'})`; }), root);
  expect(bad, `controls in ${root} are reachable and at least 44 px`).toEqual([]);
}
// Home's slides (opening over the game, a pushed screen) have finished: measure the screen at rest.
const settled = (page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || !a.effect?.target?.closest?.('#home')));
// Nothing scrolls sideways or clips its text (what's off screen behind the pushed set-up screen doesn't count).
async function noClipping(page, root) {
  const bad = await page.evaluate((sel) => {
    const el = document.querySelector(sel), out = [];
    for (const n of [el, ...el.querySelectorAll('*')]) {
      if (!n.getClientRects().length || n.closest('[hidden]') || n.closest('svg') || n.closest('.thumb') || n.closest('.sr-only')) continue;
      const cs = getComputedStyle(n);
      if (cs.visibility === 'hidden') continue;
      if (n.scrollWidth > n.clientWidth + 1 && cs.overflowX !== 'visible' && !n.matches('.moves, select, .stage, .pages')) out.push(`${n.id || n.className || n.tagName} ${n.scrollWidth}>${n.clientWidth}`);
      if (n.children.length === 0 && n.textContent.trim()) { // text stays inside the screen, and inside its own control
        const r = n.getBoundingClientRect(), p = el.getBoundingClientRect(), c = n.closest('button, label, [role="tab"], select, summary');
        if (r.right > p.right + 1 || r.left < p.left - 1) out.push(`${n.textContent.trim().slice(0, 20)} outside`);
        else if (c && c !== n) { const q = c.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) out.push(`${n.textContent.trim().slice(0, 20)} spills out of its control`); }
      }
    }
    return out;
  }, root);
  expect(bad, `nothing in ${root} clips or overflows sideways`).toEqual([]);
}

test('first launch: the Play hub and the tab bar; Settings and Records work before any game; set-up says what Play starts', async ({ page }) => {
  await seed(page, null);
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#home')).toHaveAttribute('aria-label', 'NeutroChess');
  await expect(page.locator('#tabbar')).toHaveAttribute('role', 'tablist');
  await expect(page.locator('#tabbar [role="tab"]')).toHaveText(['Play', 'Puzzles', 'Records', 'Settings']);
  await expect(page.locator('#tab-play')).toHaveAttribute('aria-selected', 'true');
  for (const id of ['puzzles', 'records', 'settings']) await expect(page.locator(`#page-${id}`)).toBeHidden();
  // The hub: one main button that names what it starts, then the ways to play.
  await pushed(page, false);
  await expect(page.locator('#hub-title')).toHaveText('Play');
  await expect(page.locator('#hub-go')).toHaveAttribute('aria-label', 'Play Pip. Level 1 · you play White.');
  await expect(page.locator('#hub-go')).toHaveClass(/primary/);
  await expect(page.locator('#continue-puzzle')).toBeHidden(); // nothing in progress
  await expect(page.locator('#hub .way:visible b')).toHaveText(['Computer', 'Two players']);
  await expect(page.locator('#hub-stage .stage-opp img')).toHaveCount(1); // Pip at the board
  await expect(page.locator('#setup')).toHaveJSProperty('inert', true);

  // Computer: the set-up screen comes in with its title, a back button and the chosen opponent large.
  await page.click('#go-solo');
  await expect(page.locator('#setup-title')).toHaveText('Computer');
  await expect(page.locator('#setup-title')).toBeFocused();
  await expect(page.locator('#hub')).toHaveJSProperty('inert', true);
  await expect(page.locator('#setup-back')).toHaveAttribute('aria-label', 'Back to Play');
  await expect(page.locator('#opponents')).toHaveAttribute('role', 'radiogroup');
  await expect(page.locator('#opponents .opp-card')).toHaveCount(8);
  await expect(page.locator('#opponents .group')).toHaveText(['Getting started', 'Club level', 'Strong']);
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Pip');
  await expect(page.locator('#plate-name')).toHaveText('Pip');
  await expect(page.locator('#pick-say')).not.toBeEmpty(); // in Pip's voice
  await expect(page.locator('#plate-rec')).toHaveText('Not played yet');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Pip as White. Move feedback off.');
  await expect(page.locator('#play')).toBeInViewport();
  await expect(page.locator('#tabbar')).toBeInViewport(); // the tab bar stays on the set-up screen
  // Choosing changes what Play says, at once. Feedback is on the Options sheet, named on its button.
  await page.locator('.opp-card', { hasText: 'Tomasz' }).click();
  await expect(page.locator('#plate-name')).toHaveText('Tomasz');
  await expect(page.locator('#plate-level')).toHaveText('Level 5 · 1100');
  await colourButton(page, 'Random').click();
  await expect(colourButton(page, 'Random')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#opts-sub')).toHaveText('Feedback off');
  await page.click('#solo-options');
  await expect(page.locator('#sheet-setup')).toHaveClass(/open/);
  await expect(page.locator('#home')).toHaveJSProperty('inert', true);
  await expect(page.locator('#setup-play-label')).toHaveText('Play Tomasz');
  await page.locator('#home-feedback').check();
  await page.click('#sheet-setup [data-close]');
  await expect(page.locator('#home')).toHaveJSProperty('inert', false);
  await expect(page.locator('#opts-sub')).toHaveText('Feedback on');
  await expect(page.locator('#play-label')).toHaveText('Play Tomasz');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Tomasz with a random colour. Move feedback on.');
  // Back: the hub, with focus on the row you came from, now offering Tomasz.
  await page.click('#setup-back');
  await expect(page.locator('#go-solo')).toBeFocused();
  await expect(page.locator('#hub-go-label')).toHaveText('Play Tomasz');
  await expect(page.locator('#hub-go-sub')).toHaveText('Level 5 · you play a random colour');

  // Settings, before any game.
  await page.click('#tab-settings');
  await expect(page.locator('#tab-settings')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#page-play')).toBeHidden();
  await expect(page.locator('#settings-body #settings-list')).toHaveCount(1); // the one settings list, moved here
  await page.locator('#opt-sound').setChecked(false);
  await page.click('#page-settings .themes [data-theme="walnut"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'walnut');
  await expect(page.locator('#page-settings .themes [data-theme="walnut"]')).toHaveAttribute('aria-checked', 'true');
  await page.click('#page-settings .views [data-view="2d"]');
  await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
  await page.locator('#opt-legal').uncheck();
  const s = await settingsOf(page);
  expect([s.sound, s.theme, s.legal]).toEqual([false, 'walnut', false]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:view')).data.view)).toBe('2d');
  await page.click('#opt-about'); // a sheet over Settings
  await expect(page.locator('#sheet-about')).toHaveClass(/open/);
  await expect(page.locator('#home')).toHaveJSProperty('inert', true);
  await page.click('#sheet-about [data-close]');
  await expect(page.locator('#home')).toHaveJSProperty('inert', false);

  // Records, before any game: Pip says what will show here.
  await page.click('#tab-records');
  await expect(page.locator('#records-body .records-empty')).toBeVisible();
  await expect(page.locator('#records-body')).toContainText('No games finished yet.');
  await expect(page.locator('#records-body .rec-table tbody tr')).toHaveCount(8);
  await expect(page.locator('#records-body .pz-big b')).toHaveText('1,200?');
  await expect(page.locator('#records-body')).toContainText('Games between two named players show here.');
  await expect(page.locator('#records-body details summary')).toHaveText('How your rating changes');

  // Play: back where it was (the hub); its button starts exactly what it said, and the choices are remembered.
  await page.click('#tab-play');
  await pushed(page, false);
  await page.click('#hub-go');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#opp-name')).toHaveText('Tomasz');
  const g = (await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')))).data;
  expect([g.opp, g.chose, g.feedback]).toEqual(['tomasz', 'r', true]);
  const t = await settingsOf(page);
  expect([t.opp, t.color, t.feedback, t.mode]).toEqual(['tomasz', 'r', true, 'solo']);
});

test('choices saved before the redesign carry over: the way to play, names, colour, opponent, feedback and puzzle choices', async ({ page }) => {
  // Settings exactly as the previous release wrote them (every field it knew), and a head-to-head to show.
  const old = { sound: false, legal: true, theme: 'slate', flip: false, opp: 'aiko', color: 'b', feedback: true, mode: 'duo', names: ['Alice', 'Bob'], turn: false, pdiff: 'harder', ptheme: 'fork' };
  await seed(page, null, {
    'neutrochess:v1:settings': env(old),
    'neutrochess:v1:duo-records': env({ games: { a: { w: 'Bob', b: 'Alice', res: '0-1', reason: 'checkmate', plies: 20, at: 1 } } }),
  });
  await page.goto('./');
  await pushed(page); // the remembered way to play: its set-up screen
  await expect(page.locator('#setup-title')).toHaveText('Two players');
  await expect(page.locator('#name-1')).toHaveValue('Alice');
  await expect(page.locator('#name-2')).toHaveValue('Bob');
  await expect(page.locator('#color-pick [aria-checked="true"]')).toHaveAttribute('aria-label', 'Black');
  await expect(page.locator('#color-label')).toHaveText('Alice plays');
  await expect(page.locator('#home-turn')).not.toBeChecked();
  await expect(page.locator('#duo-h2h')).toHaveText('Alice 1 · Bob 0 · 0 draws');
  await expect(page.locator('#solo-options')).toBeHidden(); // no move feedback between two people
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Alice v Bob. Alice plays Black, the board stays put.');
  await page.click('#to-solo');
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Aiko');
  await expect(page.locator('#color-pick [aria-checked="true"]')).toHaveAttribute('aria-label', 'Black'); // one colour choice, as before
  await expect(page.locator('#opts-sub')).toHaveText('Feedback on');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Move feedback on.');
  await page.click('#solo-options');
  await expect(page.locator('#home-feedback')).toBeChecked();
  await expect(page.locator('#setup-legal')).toBeChecked();
  await expect(page.locator('#setup-sound')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet-setup')).not.toHaveClass(/open/);
  await page.click('#tab-puzzles');
  await expect(page.locator('#pz-diff')).toHaveValue('harder');
  await expect(page.locator('#pz-theme')).toHaveValue('fork');
  await expect(page.locator('#pz-go')).toHaveAttribute('aria-label', 'Solve puzzles. Harder, Fork.');
  // The way to play is remembered as before (settings.mode), and every field the old release knew is kept, with its shape.
  const s = await settingsOf(page);
  expect(s.mode).toBe('puzzle');
  expect(Object.keys(s).sort()).toEqual(Object.keys(old).sort());
  expect({ ...s, mode: 'duo' }).toEqual(old);
  await page.reload();
  await expect(page.locator('#tab-puzzles')).toHaveAttribute('aria-selected', 'true');
  // Typing a name updates the head-to-head, the colour label and the start button together.
  await openSetup(page, 'duo');
  await page.fill('#name-1', 'Carol');
  await expect(page.locator('#duo-h2h')).toBeHidden(); // no games between Carol and Bob
  await expect(page.locator('#color-label')).toHaveText('Carol plays');
  await expect(page.locator('#play-label')).toHaveText('Play Carol v Bob');
});

test('resuming is one tap: a game from its set-up screen or the hub, a finished game, and the way back from Records', async ({ page }) => {
  await seed(page, savedGame({ opp: 'priya', moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false, opp: 'priya' }) });
  await page.goto('./');
  await waitState(page, 'player'); // a game in progress opens on the board
  await page.click('#btn-options');
  await expect(page.locator('#sheet-options #settings-list')).toHaveCount(1); // the settings list is back in Options
  const pair = await page.locator('.go-pair .go > span').evaluateAll((s) => s.map((e) => e.getBoundingClientRect().top));
  expect(pair[0]).toBe(pair[1]); // Home and Records: their titles line up, even if one sub-line wraps
  await page.click('#opt-home');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#setup-title')).toBeFocused(); // Home opens on the set-up screen of the game on screen
  // In progress: Continue is the main button, a new game the quieter one beside it.
  await expect(page.locator('#continue-game')).toHaveClass(/primary/);
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue your game against Priya. Move 2 · Your move.');
  await expect(page.locator('#play')).not.toHaveClass(/primary/);
  await expect(page.locator('#play-label')).toHaveText('New game');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'New game. Play Priya as White. Move feedback off.');
  await page.click('#continue-game'); // 1 tap
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect(await moves(page)).toEqual(['e4', 'e5']);
  await page.click('#btn-hint'); // the board answers at once
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/);

  // The hub's main button is Continue too.
  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-play'); // Play again: back to the hub
  await pushed(page, false);
  await expect(page.locator('#hub-go-label')).toHaveText('Continue game');
  await expect(page.locator('#hub-go-sub')).toHaveText('You v Priya · Move 2 · Your move');
  await expect(page.locator('#hub-go')).toHaveAttribute('aria-label', 'Continue your game against Priya. Move 2 · Your move.');
  await expect(page.locator('#hub-stage .stage-opp')).toHaveCount(1);
  await page.click('#hub-go');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect(await moves(page)).toEqual(['e4', 'e5']);

  // Options -> Records: Home on its Records tab, with one tap back to the game.
  await page.click('#btn-options');
  await page.click('#opt-records');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#tab-records')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#records-title')).toBeFocused();
  await expect(page.locator('#game')).toHaveJSProperty('inert', true);
  await expect(page.locator('#records-back')).toHaveAttribute('aria-label', 'Back to game');
  await page.click('#records-back');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#game')).toHaveJSProperty('inert', false);
  expect(await moves(page)).toEqual(['e4', 'e5']);
  // That back button belongs to the visit from Options: reached by its tab, Records has none, and the game is Play, then Continue.
  await page.click('#btn-options');
  await page.click('#opt-records');
  await page.click('#tab-play'); // the hub, where it was
  await page.click('#tab-records');
  await expect(page.locator('#records-back')).toBeHidden();
  await page.click('#tab-play');
  await page.click('#hub-go');
  await expect(page.locator('#game')).toHaveJSProperty('inert', false);
  expect(await moves(page)).toEqual(['e4', 'e5']);

  // A finished game: Home opens at launch with Play (a rematch) as the main button, and the last game beside it.
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await page.click('#btn-resign'); await page.click('#resign-confirm');
  await expect(page.locator('#over-marks')).toContainText('Accuracy', { timeout: 30000 }); // the review's worker is done: a reload mid-load makes WebKit log cancelled module loads
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveText('Priya');
  await expect(page.locator('#play')).toHaveClass(/primary/);
  await expect(page.locator('#play-label')).toHaveText('Play Priya'); // a rematch is one tap
  await expect(page.locator('#continue-label')).toHaveText('Last game');
  await expect(page.locator('#continue-game')).not.toHaveClass(/primary/);
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Back to your last game, against Priya. You lost.');
  await page.click('#continue-game');
  await expect(page.locator('#status')).toHaveText('You lost');
});

test('two players: Records lists every named pair\'s head-to-head, and unnamed games aren\'t tallied', async ({ page }) => {
  const r = (w, b, res, at) => ({ w, b, res, reason: 'checkmate', plies: 20, at });
  await seed(page, null, { 'neutrochess:v1:duo-records': env({ games: { a: r('Alice', 'Bob', '1-0', 1), b: r('bob', 'ALICE', '1/2-1/2', 2), c: r('Ann', 'Ben', '0-1', 5), d: r('', '', '1-0', 9), e: r('Ann', '', '1-0', 9) } }) });
  await page.goto('./');
  await page.click('#tab-records');
  await expect(page.locator('#records-body .h2h-list li')).toHaveText(['Ann 0 · Ben 1 · 0 draws', 'Alice 1 · Bob 0 · 1 draw']); // most recent first; a pair is one pair in any case or colour
  await expect(page.locator('#records-body .records-empty')).toHaveCount(0); // there is something to show
});

test('the tab bar: four sections, always on Home, above the home indicator; each tab shows its page and only it', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./?debugsafe=59,34');
  const bar = await page.locator('#tabbar').boundingBox(), vh = page.viewportSize().height;
  expect(bar.y + bar.height).toBeCloseTo(vh, 0); // at the bottom of the screen...
  await expect(page.locator('#tabbar')).toHaveCSS('padding-bottom', '34px'); // ...with its buttons above the home indicator
  for (const b of await page.locator('#tabbar [role="tab"]').all()) { const r = await b.boundingBox(); expect(r.y + r.height).toBeLessThanOrEqual(vh - 34 + 0.5); expect(r.height).toBeGreaterThanOrEqual(44); }
  await expect(page.locator('#tab-settings .badge')).toBeHidden(); // no update waiting
  for (const [tab, title] of [['puzzles', 'Puzzles'], ['records', 'Records'], ['settings', 'Settings'], ['play', 'Computer']]) {
    await page.click(`#tab-${tab}`);
    for (const t of ['play', 'puzzles', 'records', 'settings']) {
      await expect(page.locator(`#tab-${t}`)).toHaveAttribute('aria-selected', String(t === tab));
      await expect(page.locator(`#tab-${t}`)).toHaveAttribute('tabindex', t === tab ? '0' : '-1');
      await expect(page.locator(`#page-${t}`)).toBeVisible({ visible: t === tab });
      await expect(page.locator(`#tab-${t}`)).toHaveAttribute('aria-controls', `page-${t}`);
    }
    await expect(page.locator(`#page-${tab} h1:visible`)).toHaveText(title);
  }
  // Play while on a set-up screen goes back to the hub; again does nothing.
  await pushed(page);
  await page.click('#tab-play');
  await pushed(page, false);
  await page.click('#tab-play');
  await pushed(page, false);
  // The game has no tab bar: Home slides away with it.
  await page.click('#hub-go');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#tabbar')).not.toBeInViewport();
});

test('every way through Home: hub, set-up screens and their cross-links, Back and Escape, tabs, and what launch comes back to', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await pushed(page); // a returning player: the set-up screen they used
  await expect(page.locator('#setup-title')).toHaveText('Computer');
  // The set-up screens link to each other, and the choice is what launch comes back to.
  await page.click('#to-duo'); // at the end of the Computer list: the page is scrolled to reach it
  await expect(page.locator('#setup-title')).toHaveText('Two players');
  await expect(page.locator('#duo-setup')).toBeVisible();
  await expect(page.locator('#setup-scroll')).toHaveJSProperty('scrollTop', 0); // Two players opens at its top, names in view
  await expect(page.locator('#name-1')).toBeInViewport();
  expect((await settingsOf(page)).mode).toBe('duo');
  await page.reload();
  await expect(page.locator('#duo-setup')).toBeVisible();
  await page.click('#to-solo');
  await expect(page.locator('#solo-setup')).toBeVisible();
  expect((await settingsOf(page)).mode).toBe('solo');
  // Back and Escape go to the hub, focus on the row you came from; the hub's rows push the set-up screens.
  await expect(page.locator('#setup')).toHaveCSS('transition-duration', /0\.3s/); // it slides (no reduced motion here)
  await page.click('#setup-back');
  await expect(page.locator('#go-solo')).toBeFocused();
  await expect(page.locator('#setup')).toHaveJSProperty('inert', true);
  await page.click('#go-duo');
  await expect(page.locator('#setup-title')).toBeFocused();
  await expect(page.locator('#duo-setup')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#go-duo')).toBeFocused();
  await expect(page.locator('#home')).toHaveClass(/open/); // Escape with nothing to go back to stays on Home
  await page.keyboard.press('Escape');
  await expect(page.locator('#home')).toHaveClass(/open/);
  // Puzzles is remembered; Records and Settings are places to look, not ways to play, so they aren't.
  await page.click('#tab-puzzles');
  expect((await settingsOf(page)).mode).toBe('puzzle');
  await page.click('#tab-records'); await page.click('#tab-settings');
  expect((await settingsOf(page)).mode).toBe('puzzle');
  await page.reload();
  await expect(page.locator('#tab-puzzles')).toHaveAttribute('aria-selected', 'true');
  await page.click('#tab-play');
  await page.click('#go-solo');
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  // From a game: Home on the game's set-up screen, Escape to the hub, Escape again back to the game.
  await waitState(page, 'player');
  await page.click('#btn-options'); await page.click('#opt-home');
  await pushed(page);
  await page.keyboard.press('Escape');
  await pushed(page, false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#game')).toHaveJSProperty('inert', false);
});

test('keyboard and VoiceOver paths: the tab bar and choices by arrow keys, activation by Enter, and focus never looks like a choice', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await page.focus('#tab-play');
  for (const t of ['puzzles', 'records', 'settings', 'play']) { // wraps
    await page.keyboard.press('ArrowRight');
    await expect(page.locator(`#tab-${t}`)).toBeFocused();
    await expect(page.locator(`#tab-${t}`)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`#page-${t}`)).toBeVisible();
  }
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#tab-settings')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  // Only the chosen opponent is in the Tab order; arrows move within the group and choose.
  await expect(page.locator('.opp-card[tabindex="0"]')).toHaveCount(1);
  await page.focus('.opp-card[aria-checked="true"]');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.opp-card[data-opp="rosa"]')).toBeFocused();
  await expect(page.locator('#plate-name')).toHaveText('Rosa');
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); // wraps back to Neutro
  await expect(page.locator('#plate-name')).toHaveText('Neutro');
  // What VoiceOver reads for a portrait: name, level, group, strength, style, and whether you've beaten them.
  await expect(page.locator('.opp-card[data-opp="rosa"]')).toHaveAttribute('aria-label', /^Rosa, level 2 of 8, getting started, rating about 400\. .+$/);
  await expect(page.locator('#color-pick')).toHaveAttribute('aria-labelledby', 'color-label');
  // A VoiceOver double-tap is a click on the focused element.
  await page.focus('#color-pick [data-color="b"]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#color-pick [data-color="b"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Neutro as Black. Move feedback off.');
  // The focus ring is an ivory outline; a choice is a brass ring around the tile. A focused option that isn't chosen
  // has no brass, and the chosen one has no outline.
  await page.keyboard.press('Shift+Tab'); // keyboard focus: :focus-visible
  const look = await page.evaluate(() => {
    const f = document.activeElement, cs = getComputedStyle(f), chosen = getComputedStyle(document.querySelector('#color-pick [aria-checked="true"]'));
    return { focused: f.dataset.color, focusOutline: cs.outlineColor, focusWidth: cs.outlineWidth, focusShadow: cs.boxShadow, chosenShadow: chosen.boxShadow, chosenOutline: chosen.outlineStyle };
  });
  expect(look.focused).toBe('r');
  expect(look.focusOutline).toBe('rgb(243, 241, 234)');
  expect(look.focusWidth).toBe('3px');
  expect(look.focusShadow).not.toContain('rgb(242, 181, 69)');
  expect(look.chosenShadow).toContain('rgb(242, 181, 69)');
  expect(look.chosenOutline).toBe('none');
  // The chosen opponent: brass ring and a filled name plate, not colour alone.
  const tile = await page.locator('.opp-card[aria-checked="true"] .tile').evaluate((e) => getComputedStyle(e).boxShadow);
  expect(tile).toContain('rgb(242, 181, 69)');
  await expect(page.locator('.opp-card[aria-checked="true"] .nm')).toHaveCSS('background-image', /linear-gradient/);
  await expect(page.locator('.opp-card[aria-checked="false"] .nm').first()).toHaveCSS('background-image', 'none');
  // Headings: every page has one title; Records has its sections and a table with headers.
  await expect(page.locator('#home')).toHaveAttribute('aria-modal', 'true');
  await page.click('#tab-records');
  await expect(page.locator('#page-records h1')).toHaveText('Records');
  await expect(page.locator('#records-body h3')).toHaveText(['Against the computer', 'Puzzles', 'Two players']);
  await expect(page.locator('#records-body th[scope="col"]')).toHaveCount(4);
  await expect(page.locator('#records-body th[scope="row"]')).toHaveCount(8);
  await page.click('#tab-puzzles');
  await expect(page.locator('#pz-bar')).toHaveAttribute('role', 'progressbar');
  await expect(page.locator('#pz-bar')).toHaveAttribute('aria-label', /^Next flag: \d+ of 10 solved$/);
  await expect(page.locator('#pz-theme')).toHaveAccessibleName(/^Theme/);
  await expect(page.locator('#pz-diff')).toHaveAccessibleName(/^Difficulty/);
  await expect(page.locator('#pz-daily')).toHaveAttribute('aria-label', /^Puzzle of the day\./);
});

for (const [name, w, h] of [['SE', 375, 667], ['393x852', 393, 852]]) {
  test(`large text (${name}): every Home page and sheet lays out without clipping, and every control is at least 44 px`, async ({ page }) => {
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
    const check = async (scroller) => {
      await settled(page);
      for (const where of [0, 1e5]) { // the top, then the bottom
        if (scroller) await page.locator(scroller).evaluate((e, y) => { e.scrollTop = y; }, where);
        await noClipping(page, '#home');
        await reachable(page, '#home');
      }
    };
    await check('#setup-scroll'); // Computer
    // The portraits reflow to two across rather than shrink.
    const lefts = await page.locator('.opp-card').evaluateAll((c) => new Set(c.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    expect(lefts).toBe(2);
    await page.click('#solo-options');
    await expect(page.locator('#sheet-setup')).toHaveClass(/open/);
    await expect(page.locator('#sheet-setup')).toHaveCSS('transform', 'none');
    await noClipping(page, '#sheet-setup');
    await reachable(page, '#sheet-setup');
    await page.click('#sheet-setup [data-close]');
    await page.click('#to-duo');
    await check('#setup-scroll'); // Two players
    await page.click('#setup-back');
    await check('#hub .page-scroll'); // the hub
    for (const tab of ['puzzles', 'records', 'settings']) {
      await page.click(`#tab-${tab}`);
      await check(tab === 'puzzles' ? null : `#page-${tab} .page-scroll`);
    }
  });
}

test('normal text, SE: the hub\'s main button and both ways to play, then the set-up screen\'s start, colours, options and first portraits, fit the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, null);
  await page.goto('./?debugsafe=20,0');
  for (const id of ['#hub-go', '#go-solo', '#go-duo', '#tabbar']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  await reachable(page, '#home');
  await page.click('#go-solo');
  for (const id of ['#play', '#color-pick', '#solo-options', '#pick-art', '#plate-name', '#tabbar']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  for (const n of [0, 1, 2]) await expect(page.locator('.opp-card .tile').nth(n)).toBeInViewport({ ratio: 0.6 });
  await reachable(page, '#home');
  await page.click('#tab-puzzles');
  for (const id of ['#pz-go', '#pz-daily', '#pz-theme', '#pz-rating', '#pz-say']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  await reachable(page, '#home');
});

test('reduced motion: Home, the set-up screens and the tabs appear and go without sliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await waitState(page, 'player');
  const still = (id) => page.evaluate((i) => { const cs = getComputedStyle(document.getElementById(i)); return [cs.transitionDuration.split(', ').every((d) => d === '0s'), cs.transform]; }, id);
  await page.click('#btn-options'); await page.click('#opt-home');
  expect(await still('home')).toEqual([true, 'none']); // in place straight away
  expect(await still('setup')).toEqual([true, 'none']);
  await page.click('#setup-back');
  expect(await still('hub')).toEqual([true, 'none']);
  await page.click('#go-solo');
  expect(await still('setup')).toEqual([true, 'none']);
  await page.click('#continue-game');
  await page.click('#btn-hint');
  await expect(page.locator('#btn-hint')).toHaveClass(/busy/);
});

// Complete flows through Home, by touch and by the VoiceOver path (focus, then activate: what a double-tap does), with
// and without reduced motion: a game against every computer opponent, a two-player game and a puzzle, each resumed from
// Home; switching between the game and the puzzle from Options; every setting changed from Settings and from Options;
// Records from the game and back.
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
      'neutrochess:v1:puzzle': env({ id: 'pz-flow', mode: 'puzzle', color: 'w', fen: BACKRANK3.fen, moves: [], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null,
        pz: { id: BACKRANK3.id, line: BACKRANK3.line, rating: 451, themes: BACKRANK3.themes, open: null, daily: null, rated: true, help: 0, failed: false, done: null, shown: false, delta: null, streak: 0, fb: null } }),
    });
    await page.goto('./');
    await expect(page.locator('#home')).toHaveClass(/open/);
    await expect(page.locator('#continue-puzzle')).toHaveAttribute('aria-label', 'Continue your puzzle, rated 451. Mate in 3 · White to play.'); // on the hub
    await act('#go-solo');

    // Every computer opponent: choose, Play (replacing the game in progress after asking), a move each, back to Home, resume.
    const ids = ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ofori', 'neutro'];
    for (const [i, name] of ['Pip', 'Rosa', 'Marco', 'Priya', 'Tomasz', 'Aiko', 'Dr. Ofori', 'Neutro'].entries()) {
      await act(`.opp-card[data-opp="${ids[i]}"]`);
      await expect(page.locator('#plate-name')).toHaveText(name);
      await expect(page.locator('#play-label')).toHaveText(i ? 'New game' : `Play ${name}`);
      await expect(page.locator('#play')).toHaveAttribute('aria-label', `${i ? 'New game. ' : ''}Play ${name} as White. Move feedback off.`);
      await act('#play');
      if (i) { await expect(page.locator('#sheet-abandon')).toHaveClass(/open/); await act('#abandon-confirm'); }
      await expect(page.locator('#home')).not.toHaveClass(/open/);
      await expect(page.locator('#opp-name')).toHaveText(name);
      await play('e2', 'e4');
      await waitState(page, 'player', 30000);
      await home();
      await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', `Continue your game against ${name}. Move 2 · Your move.`);
      await act('#continue-game');
      await expect(page.locator('#home')).not.toHaveClass(/open/);
      expect((await moves(page)).length).toBe(2);
      await home();
    }

    // The puzzle in progress: from the Puzzles tab, a move, back to Home (its Puzzles tab), and back again; then
    // between the puzzle and the game straight from Options.
    await act('#tab-puzzles');
    await expect(page.locator('#pz-go-label')).toHaveText('Continue puzzle');
    await act('#pz-go');
    await waitState(page, 'player', 10000);
    await play('c1', 'c8');
    await expect(page.locator('#feedback')).toContainText('Best move');
    await waitState(page, 'player', 10000);
    await home();
    await expect(page.locator('#tab-puzzles')).toHaveAttribute('aria-selected', 'true');
    await act('#pz-go');
    await expect(page.locator('#opp-name')).toHaveText('Puzzle');
    await act('#btn-options');
    await expect(page.locator('#opt-switch')).toHaveAttribute('aria-label', /^Back to your game\. You v Neutro · Move 2 · Your move\.$/);
    await act('#opt-switch'); // the game behind the puzzle
    await expect(page.locator('#opp-name')).toHaveText('Neutro');
    await act('#btn-options');
    await expect(page.locator('#opt-switch')).toHaveAttribute('aria-label', /^Back to your puzzle\. /);
    await act('#opt-switch');
    await expect(page.locator('#opp-name')).toHaveText('Puzzle');
    expect((await moves(page)).length).toBe(3);

    // A two-player game, started from Home, resumed from Home.
    await home();
    await act('#tab-play');
    await act('#to-duo');
    await page.fill('#name-1', 'Ada');
    await page.fill('#name-2', 'Ben');
    await act('#color-pick [data-color="w"]');
    await expect(page.locator('#play')).toHaveAttribute('aria-label', 'New game. Play Ada v Ben. Ada plays White, the board turns.');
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
    await act('#tab-settings');
    for (const sel of ['#opt-sound', '#opt-legal']) await act(sel);
    for (const t of ['walnut', 'slate', 'sage']) { await act(`#page-settings [data-theme="${t}"]`); await expect(page.locator('html')).toHaveAttribute('data-theme', t); }
    await act('#page-settings [data-view="2d"]');
    await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
    let s = await settingsOf(page);
    expect([s.sound, s.legal, s.theme]).toEqual([false, false, 'sage']);
    await act('#tab-play');
    await act('#continue-game');
    await act('#btn-options');
    for (const sel of ['#opt-sound', '#opt-legal', '#opt-turn']) await act(sel);
    await act('#sheet-options [data-view="3d"]');
    await expect(page.locator('html')).toHaveAttribute('data-view', '3d');
    await act('#sheet-options [data-theme="walnut"]');
    s = await settingsOf(page);
    expect([s.sound, s.legal, s.turn, s.theme]).toEqual([true, true, false, 'walnut']);
    // Records from the game, and back to it.
    await act('#opt-records');
    await expect(page.locator('#tab-records')).toHaveAttribute('aria-selected', 'true');
    await act('#records-back');
    await expect(page.locator('#home')).not.toHaveClass(/open/);
    await play('g1', 'f3'); // the board works straight after
    await expect(page.locator('#moves .san')).toHaveCount(3);
  });
}
