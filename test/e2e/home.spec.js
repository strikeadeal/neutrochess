// Home, Records and Settings (DECISIONS §23): what's on the first screen, the start button naming what it starts, saved
// choices from before the redesign, resuming in one tap, Records and Settings over Home and over the game, the keyboard
// and VoiceOver paths, large text and reduced motion. The dead-button checks after every screen change are in
// responsive.spec.js (they need its throttled-CPU probe).
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, move, waitState, moves } from './helpers.js';

const env = (data) => JSON.stringify({ schema: 1, rev: 1, data });
const settingsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:settings') || 'null')?.data);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => expect(page.errors, 'no errors in the console').toEqual([]));

// Every control in the given screen that's on screen: taps at its centre land on it (nothing invisible covers it), and
// it's at least 44 x 44 px.
async function reachable(page, root) {
  const bad = await page.evaluate((sel) => [...document.querySelector(sel).querySelectorAll('button, input, select, summary, [role="tab"]')].filter((b) => {
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height || b.closest('[hidden]') || r.top + r.height / 2 < 0 || r.top > innerHeight) return false; // scrolled out of view
    if (b.matches('input[type="checkbox"]')) return false; // a switch: its whole row is the target (checked below)
    const cx = r.left + r.width / 2, cy = Math.min(r.top + r.height / 2, innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy), covered = !(b.contains(hit) || (b.labels && [...b.labels].some((l) => l.contains(hit))));
    const f = document.querySelector('.home-foot'), fr = f && f.getBoundingClientRect(), under = !!f && !f.contains(b) && cy >= fr.top && f.closest('.open'); // scrolled under the start bar: not a fault
    return (covered && !under) || r.height < 43.5 || r.width < 43.5;
  }).map((b) => { const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 1)); return `${b.id || b.textContent.trim().slice(0, 20)} (${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)}; under the finger: ${h ? h.id || h.className || h.tagName : 'nothing'})`; }), root);
  expect(bad, `controls in ${root} are reachable and at least 44 px`).toEqual([]);
}
// Nothing scrolls sideways or clips its text.
async function noClipping(page, root) {
  const bad = await page.evaluate((sel) => {
    const el = document.querySelector(sel), out = [];
    for (const n of [el, ...el.querySelectorAll('*')]) {
      if (!n.getClientRects().length || n.closest('[hidden]') || n.closest('svg') || n.closest('.thumb') || n.closest('.sr-only')) continue;
      const cs = getComputedStyle(n);
      if (n.scrollWidth > n.clientWidth + 1 && cs.overflowX !== 'visible' && !n.matches('.moves, select')) out.push(`${n.id || n.className || n.tagName} ${n.scrollWidth}>${n.clientWidth}`);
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

test('first launch: Home says what you can do, settings and records work before any game, and Play names what it starts', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: true }) });
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await expect(page.locator('#home h1')).toHaveText('NeutroChess');
  await expect(page.locator('#resume')).toBeHidden(); // nothing in progress
  // The three ways to play are tabs, the computer's eight opponents a radio group, all visible at once.
  await expect(page.locator('#mode-pick')).toHaveAttribute('role', 'tablist');
  await expect(page.locator('#mode-pick [role="tab"]')).toHaveText(['Computer', 'Two players', 'Puzzles']);
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#solo-setup')).toHaveAttribute('role', 'tabpanel');
  await expect(page.locator('#opponents .opp-card')).toHaveCount(8);
  for (const c of await page.locator('#opponents .opp-card').all()) await expect(c).toBeInViewport();
  await expect(page.locator('.opp-card[aria-checked="true"]')).toHaveText('Pip');
  await expect(page.locator('#plate-name')).toHaveText('Pip');
  await expect(page.locator('#plate-rec')).toHaveText('Not played yet');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Pip as White. Move feedback off.');
  await expect(page.locator('#play')).toBeInViewport();
  // Choosing changes what Play says, at once.
  await page.locator('.opp-card', { hasText: 'Tomasz' }).click();
  await expect(page.locator('#plate-name')).toHaveText('Tomasz');
  await expect(page.locator('#plate-level')).toHaveText('Level 5 · 1100');
  await expect(page.locator('#plate-pips i.on')).toHaveCount(5);
  await page.locator('#color-pick button', { hasText: 'Random' }).click();
  await page.locator('#home-feedback').check();
  await expect(page.locator('#play-label')).toHaveText('Play Tomasz with a random colour');
  await expect(page.locator('#play-sub')).toHaveText('Move feedback on');
  await expect(page.locator('#tab-solo .seat-art svg')).toHaveCount(1); // the Computer seat shows who you picked

  // Settings, before any game (the old Home had no way to them until a game was on screen).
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
  await page.click('#settings .views [data-view="2d"]');
  await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
  await page.locator('#opt-legal').uncheck();
  const s = await settingsOf(page);
  expect([s.sound, s.theme, s.legal]).toEqual([false, 'walnut', false]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:view')).data.view)).toBe('2d');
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
  await expect(page.locator('#records tbody tr')).toHaveCount(8);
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
  await expect(page.locator('#tab-duo')).toHaveAttribute('aria-selected', 'true'); // the remembered tab
  await expect(page.locator('#name-1')).toHaveValue('Alice');
  await expect(page.locator('#name-2')).toHaveValue('Bob');
  await expect(page.locator('#duo-setup #color-pick [aria-checked="true"]')).toHaveText('Black');
  await expect(page.locator('#color-label')).toHaveText('Alice plays');
  await expect(page.locator('#home-turn')).not.toBeChecked();
  await expect(page.locator('#duo-h2h')).toHaveText('Alice 1 · Bob 0 · 0 draws');
  await expect(page.locator('#home-fb-row')).toBeHidden(); // no move feedback between two people
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Alice v Bob. Alice plays Black · the board stays put.');
  await page.click('#tab-solo');
  await expect(page.locator('.opp-card[aria-checked="true"]')).toHaveText('Aiko');
  await expect(page.locator('#solo-setup #color-pick [aria-checked="true"]')).toHaveText('Black'); // one colour choice, as before
  await expect(page.locator('#home-feedback')).toBeChecked();
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Aiko as Black. Move feedback on.');
  await page.click('#tab-puzzle');
  await expect(page.locator('#diff-pick [aria-checked="true"]')).toHaveText('Harder');
  await expect(page.locator('#pz-theme')).toHaveValue('fork');
  await expect(page.locator('#play-sub')).toHaveText('Harder · Fork');
  // The tab is remembered as before (settings.mode), and every field the old release knew is kept, with its shape.
  const s = await settingsOf(page);
  expect(s.mode).toBe('puzzle');
  expect(Object.keys(s).sort()).toEqual(Object.keys(old).sort());
  expect({ ...s, mode: 'duo' }).toEqual(old);
  // Reload only once launch has settled: reloading while the engine worker's modules still load cancels them, and WebKit
  // reports a cancelled load as an access-control error (seen on a slow CI runner).
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  await page.reload();
  await expect(page.locator('#tab-puzzle')).toHaveAttribute('aria-selected', 'true');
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
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', 'Continue your game against Priya. Move 2 · Your move.');
  await expect(page.locator('#continue-game .rc-title')).toHaveText('You v Priya');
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
  await expect(page.locator('#continue-game .rc-kick')).toHaveText('Last game');
  await expect(page.locator('#continue-game')).toHaveAttribute('aria-label', /^Back to your last game, against Priya\. You lost\.$/);
  await expect(page.locator('.opp-card[aria-checked="true"]')).toHaveText('Priya'); // a rematch is one tap: Play
  await expect(page.locator('#play-label')).toHaveText('Play Priya as White');
  await page.click('#continue-game');
  await expect(page.locator('#status')).toHaveText('You lost');
});

test('two players: Records lists every named pair\'s head-to-head, and unnamed games aren\'t tallied', async ({ page }) => {
  const r = (w, b, res, at) => ({ w, b, res, reason: 'checkmate', plies: 20, at });
  await seed(page, null, { 'neutrochess:v1:duo-records': env({ games: { a: r('Alice', 'Bob', '1-0', 1), b: r('bob', 'ALICE', '1/2-1/2', 2), c: r('Ann', 'Ben', '0-1', 5), d: r('', '', '1-0', 9), e: r('Ann', '', '1-0', 9) } }) });
  await page.goto('./');
  await page.click('#go-records');
  await expect(page.locator('#records .h2h-list li')).toHaveText(['Ann 0 · Ben 1 · 0 draws', 'Alice 1 · Bob 0 · 1 draw']); // most recent first; a pair is one pair in any case or colour
});

test('keyboard and VoiceOver paths: tabs and choices by arrow keys, activation by Enter, and focus never looks like a choice', async ({ page }) => {
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./');
  await page.focus('#tab-solo');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-duo')).toBeFocused();
  await expect(page.locator('#tab-duo')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#duo-setup')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-puzzle')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight'); // wraps
  await expect(page.locator('#tab-solo')).toHaveAttribute('aria-selected', 'true');
  // Only the chosen tab and the chosen opponent are in the Tab order; arrows move within the group.
  await expect(page.locator('#tab-duo')).toHaveAttribute('tabindex', '-1');
  await page.focus('.opp-card[aria-checked="true"]');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.opp-card', { hasText: 'Rosa' })).toBeFocused();
  await expect(page.locator('#plate-name')).toHaveText('Rosa');
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); // wraps back to Neutro
  await expect(page.locator('#plate-name')).toHaveText('Neutro');
  // A VoiceOver double-tap is a click on the focused element.
  await page.focus('#color-pick [data-color="b"]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#color-pick [data-color="b"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#play-label')).toHaveText('Play Neutro as Black');
  // The focus ring is ivory; a choice is a brass fill. A focused option that isn't chosen has no fill.
  await page.keyboard.press('Shift+Tab'); // keyboard focus: :focus-visible
  const look = await page.evaluate(() => {
    const f = document.activeElement, cs = getComputedStyle(f), chosen = getComputedStyle(document.querySelector('#color-pick [aria-checked="true"]'));
    return { focusOutline: cs.outlineColor, focusWidth: cs.outlineWidth, focusFill: cs.backgroundImage, chosenFill: chosen.backgroundImage, chosenOutline: chosen.outlineStyle, focused: f.dataset.color };
  });
  expect(look.focused).toBe('r');
  expect(look.focusOutline).toBe('rgb(243, 241, 234)');
  expect(look.focusWidth).toBe('3px');
  expect(look.focusFill).toBe('none');
  expect(look.chosenFill).toContain('linear-gradient');
  expect(look.chosenOutline).toBe('none');
  // Headings and landmarks: the screen is a labelled dialog with a heading; Records and Settings have their own.
  await expect(page.locator('#home')).toHaveAttribute('aria-labelledby', 'home-title');
  await page.click('#go-records');
  await expect(page.locator('#records')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#records h2')).toHaveText('Records');
  await expect(page.locator('#records h3')).toHaveText(['Against the computer', 'Puzzles', 'Two players']);
  await expect(page.locator('#records th[scope="col"]')).toHaveCount(4);
  await expect(page.locator('#records th[scope="row"]')).toHaveCount(8);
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
    for (const tab of ['solo', 'duo', 'puzzle']) {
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

test('normal text, SE: the start button, the opponents and the colour are on the first screen with nothing in progress', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await seed(page, null, { 'neutrochess:v1:settings': env({ sound: false }) });
  await page.goto('./?debugsafe=20,0');
  for (const id of ['#play', '#color-pick', '#home-fb-row', '.opp-card >> nth=7', '#go-records', '#go-settings', '#tab-puzzle']) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
  const [a, b] = await page.locator('.tool span').evaluateAll((s) => s.map((e) => e.getBoundingClientRect()));
  expect(b.left - a.right).toBeGreaterThanOrEqual(12); // "Records" and "Settings" read as two labels, not one phrase
  await reachable(page, '#home');
});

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
    const opps = ['Pip', 'Rosa', 'Marco', 'Priya', 'Tomasz', 'Aiko', 'Dr. Ofori', 'Neutro'];
    for (const [i, name] of opps.entries()) {
      await act(`.opp-card[data-opp="${['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ofori', 'neutro'][i]}"]`);
      await expect(page.locator('#plate-name')).toHaveText(name);
      await expect(page.locator('#play-label')).toHaveText(`Play ${name} as White`);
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

    // The puzzle in progress: one tap from Home, a move, back to Home, and back again; the game waits meanwhile.
    await act('#continue-puzzle');
    await waitState(page, 'player', 10000);
    await play('c1', 'c8');
    await expect(page.locator('#feedback')).toContainText('Best move');
    await waitState(page, 'player', 10000);
    await home();
    await expect(page.locator('#resume .resume-card:not([hidden])').first()).toHaveAttribute('id', 'continue-puzzle');
    await expect(page.locator('#continue-puzzle')).toHaveAttribute('aria-label', /^Continue your puzzle, rated 451\./);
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
    await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play Ada v Ben. Ada plays White · the board turns.');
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
    await act('#settings [data-view="2d"]');
    await expect(page.locator('html')).toHaveAttribute('data-view', '2d');
    let s = await settingsOf(page);
    expect([s.sound, s.legal, s.theme]).toEqual([true, false, 'sage']);
    await act('#settings [data-back]');
    await act('#continue-game');
    await act('#btn-options');
    for (const sel of ['#opt-sound', '#opt-legal', '#opt-turn']) await act(sel);
    await act('#sheet-options [data-view="3d"]');
    await expect(page.locator('html')).toHaveAttribute('data-view', '3d');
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
