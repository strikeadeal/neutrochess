// A game with the coach (DECISIONS.md#coach): she plays, says what she makes of your moves, and waits when one matters.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, tap, sq, waitState, reachable, noClipping } from './helpers.js';

const K = 'neutrochess:v1:';
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const settings = (extra = {}) => ({ [`${K}settings`]: env({ sound: false, mode: 'coach', withCoach: true, ...extra }) });
const coachGame = (extra = {}) => savedGame({ mode: 'coach', opp: 'bea', plays: 'marco', feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null, ...extra });
const load = async (page, extra = {}, more = {}) => { await seed(page, null, { ...settings(), [`${K}coach-game`]: env(coachGame(extra), 8), ...more }); await page.goto('./'); };
const coach = (page) => page.evaluate(() => window.__nc.coach());
const read = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), K + key);
const text = (page) => page.locator('#coach-text').textContent();
const heard = (page) => page.evaluate(() => window.__said.join('\n'));
const waits = (page) => page.waitForFunction(() => window.__nc.coach().stopped, null, { timeout: 30000 });
const box = (page, q) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10); }, q);
// 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5, you play Black: 4...h6?? lets the knight fork queen and rook from f7.
const FRIED = { color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5'] };
const HINT = 'I have a move that attacks two of your pieces at once.';

test.use({ viewport: { width: 393, height: 852 } }); // the iPhone 14 Pro
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  await page.addInitScript(() => { // everything VoiceOver was given, in order
    window.__said = [];
    new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t && t !== window.__said.at(-1)) window.__said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });
  });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

test('you start a game with her from Computer; it has its own save and leaves the game in progress alone', async ({ page }) => {
  const casual = savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5'] });
  await seed(page, casual, { [`${K}settings`]: env({ sound: false, opp: 'rosa' }) });
  await page.goto('./');
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await page.click('#tab-solo');
  await expect(page.locator('#coach-level')).toBeHidden();
  await page.locator('.coach-card').click();
  await expect(page.locator('.coach-card')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#opponents [aria-checked="true"]')).toHaveCount(1);
  await expect(page.locator('#plate-name')).toHaveText('Bea');
  await expect(page.locator('#coach-level')).toBeVisible();
  await expect(page.locator('.computer-options')).toBeHidden(); // feedback, evaluation and takebacks are hers
  await expect(page.locator('#go-import')).toBeHidden();
  await reachable(page, '#home');
  await noClipping(page, '#home');
  await page.locator('#coach-pick button', { hasText: 'Harder' }).click();
  await expect(page.locator('#play')).toContainText('Plays like Priya · 850');
  await page.locator('#coach-pick button', { hasText: 'My level' }).click();
  await expect(page.locator('#play')).toContainText('Plays like Marco · 550');
  await page.locator('#color-pick button', { hasText: 'White' }).click();
  await page.click('#play');
  await expect(page.locator('#home')).not.toHaveClass(/open/); // the game in progress isn't replaced, so there's no question
  await expect(page.locator('#coach-text')).toHaveText('Hi, I’m Bea. I’ll play like Marco today, about 550. Play your moves, and I’ll stop you when something matters.');
  expect((await read(page, 'coach-game')).schema).toBe(8);
  expect((await read(page, 'game')).data.id).toBe(casual.id);
  expect((await read(page, 'settings')).data.opp).toBe('rosa'); // an older release would play an opponent it doesn't know as Pip
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await expect(page.locator('#continue-coach')).toContainText('You v Bea');
  await expect(page.locator('#continue-game')).toContainText('Rosa');
});

test('she stops at a blunder with a hint, waits, and a relaunch brings back the same move and words', async ({ page }) => {
  await load(page, FRIED);
  await waitState(page, 'player');
  const board = await box(page, '#board');
  await move(page, 'h7', 'h6');
  await waits(page);
  await expect(page.locator('#coach-head')).toHaveText('h6 Blunder');
  await expect(page.locator('#coach-text')).toHaveText(HINT); // the idea, before the answer
  await expect(page.locator('#coach-more')).toBeHidden();
  await expect(page.locator('#arrows line')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText('Bea is waiting');
  await reachable(page, '#opp-panel');
  await expect.poll(() => heard(page)).toContain(`Blunder. ${HINT} Bea is waiting. Take back, show me, or play on.`);
  await page.waitForTimeout(1500);
  expect((await coach(page)).moves).toHaveLength(8); // she hasn't replied
  await page.reload();
  await waits(page);
  await expect(page.locator('#coach-head')).toHaveText('h6 Blunder');
  await expect(page.locator('#coach-text')).toHaveText(HINT);
  await page.waitForTimeout(800);
  expect((await coach(page)).moves).toHaveLength(8);
  expect(await box(page, '#board')).toEqual(board);
  // Play on: the reason, and she takes it
  await page.click('#coach-go');
  await expect(page.locator('#coach-text')).toHaveText(/^That doesn’t stop Nxf7: my knight attacks your queen on d8 and your rook on h8 at once, and nothing can take it\./);
  await expect(page.locator('#coach-more')).toBeFocused();
  await page.waitForFunction(() => window.__nc.coach().moves.length === 9, null, { timeout: 30000 });
  await expect(page.locator('#coach-head')).toHaveText('h6 Blunder'); // still what she thinks of your last move
  await expect.poll(() => heard(page)).toMatch(/knight takes f7: my knight attacks .+ Bea played /s); // the reason, then her move, in one go
  await page.click('#coach-more');
  await expect(page.locator('#sheet-coach')).toContainText('To practise: ');
  await expect(page.locator('#sheet-coach')).toContainText(/was better/);
  expect(await box(page, '#board')).toEqual(board);
});

test('Show me plays her line on the board and leaves the game as it was', async ({ page }) => {
  await load(page, FRIED);
  await waitState(page, 'player');
  await move(page, 'h7', 'h6');
  await waits(page);
  await page.click('#coach-show');
  await expect(page.locator('#coach-head')).toHaveText(/^After h6: Nxf7 \S+ Nx[dh]8$/, { timeout: 10000 });
  await expect(sq(page, 'f7')).not.toHaveAttribute('aria-label', /black pawn/i);
  expect((await coach(page)).moves).toHaveLength(8);
  await expect(page.locator('#coach-show')).toHaveText('Again');
  await expect.poll(() => heard(page)).toMatch(/After pawn to h6: knight takes f7, .+\. That doesn’t stop knight takes f7/);
  await tap(page, 'a4'); // a tap on the board goes back
  await expect(page.locator('#coach-head')).toHaveText('h6 Blunder');
  await expect(sq(page, 'f7')).toHaveAttribute('aria-label', /black pawn/i);
  await expect(page.locator('#arrows line')).toHaveCount(1); // her move, as the words say it
  await page.click('#coach-more'); // nothing is hidden once you've asked
  await expect(page.locator('#sheet-coach')).toContainText('nothing can take it');
  await page.keyboard.press('Escape');
  await waits(page);
});

test('Take back gives you another go; a better move is told so and the slip is kept for the end', async ({ page }) => {
  await load(page, FRIED);
  await waitState(page, 'player');
  await move(page, 'h7', 'h6');
  await waits(page);
  await page.click('#coach-back');
  await waitState(page, 'player');
  await expect(page.locator('#coach-head')).toHaveText('Have another look');
  await expect(page.locator('#coach-text')).toHaveText(HINT);
  await expect(sq(page, 'h7')).toBeFocused();
  let g = await coach(page);
  expect([g.moves.length, g.undos, g.slips.length, g.stop]).toEqual([7, 1, 1, null]);
  await page.reload();
  await expect(page.locator('#coach-head')).toHaveText('Have another look');
  await move(page, 'd7', 'd5');
  await expect(page.locator('#coach-text')).toHaveText(/^Better than h6\./, { timeout: 30000 });
  await waitState(page, 'player');
  await page.click('#btn-undo');
  await waitState(page, 'player');
  g = await coach(page);
  expect(g.slips).toHaveLength(1); // a good move taken back isn't a slip
  await move(page, 'h7', 'h6'); // the same slip again: said, but she doesn't stop you twice
  await page.waitForFunction(() => window.__nc.coach().moves.length === 9, null, { timeout: 30000 });
  await expect(page.locator('#coach-head')).toHaveText('h6 Blunder');
});

test('the verdict comes before her reply, and a quiet good move stays quiet', async ({ page }) => {
  await page.addInitScript(() => {
    window.__order = [];
    addEventListener('load', () => new MutationObserver(() => { const g = window.__nc?.coach(); if (g) window.__order.push([g.moves.length, Object.keys(g.said).map(Number)]); })
      .observe(document.getElementById('moves'), { childList: true, subtree: true, characterData: true, attributes: true }));
  });
  await load(page);
  await waitState(page, 'player');
  await expect(page.locator('#coach-text')).toHaveText('Hello.');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await expect(page.locator('#coach-head')).toHaveText('e4 Book move');
  expect(await text(page)).toBe('');
  const order = await page.evaluate(() => window.__order);
  expect(order.filter(([n, said]) => n === 2 && !said.includes(1))).toEqual([]);
});

test('she doesn’t praise a plain recapture as the only move that works (29 December rank 1)', async ({ page }) => {
  // 6…Bxc3+: the king is in check and 7.bxc3 takes the bishop back
  await load(page, { color: 'w', chose: 'w', moves: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'g1f3', 'd5c4', 'e2e4', 'f8b4', 'c1g5', 'b4c3'] });
  await page.waitForFunction(() => window.__nc.coach().scored === 13, null, { timeout: 60000 }); // checked before you move, as when you think
  await move(page, 'b2', 'c3');
  await expect(page.locator('#coach-head')).toHaveText('bxc3 Best move', { timeout: 30000 }); // main: Great move
  expect(await text(page)).not.toContain('You found the one that works');
});

test('if your move can’t be checked, she says so and plays on', async ({ page }) => {
  await page.addInitScript(() => { // the analyst's searches never start; her own do
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (line, ...args) { if (!/^go .*nodes 100000\b/.test(line)) post.call(this, line, ...args); };
  });
  await load(page);
  await waitState(page, 'player');
  await move(page, 'e2', 'e4');
  await page.waitForFunction(() => window.__nc.coach().moves.length === 2, null, { timeout: 20000 });
  await waitState(page, 'player');
  expect((await coach(page)).said).toEqual({});
});

test('leaving for Home before the verdict keeps her waiting; coming back brings the verdict, then her reply', async ({ page }) => {
  await page.addInitScript(() => { // the verdict takes longer than the walk to Home
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (line, ...args) { if (/^go .*nodes 100000\b/.test(line) && window.__hold) { window.__held = true; return; } post.call(this, line, ...args); };
  });
  await load(page, FRIED);
  await waitState(page, 'player');
  await page.evaluate(() => { window.__hold = true; });
  await move(page, 'h7', 'h6');
  await page.waitForFunction(() => window.__held);
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await page.waitForTimeout(7000); // past her patience
  expect((await coach(page)).moves).toHaveLength(8);
  await page.evaluate(() => { window.__hold = false; });
  await page.click('#continue-coach');
  await waits(page);
  await expect(page.locator('#coach-text')).toHaveText(HINT);
});

// 1.e4 e5 2.Nf3 Nc6 3.d4 exd4 ... 13.Qxf2?? Bxf2+: White has dropped the queen for a knight
const LOST = { moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'd4b5', 'a7a6', 'b5c3', 'f8c5', 'f1c4', 'd7d6', 'a2a3', 'c6e5', 'c4b3', 'f6g4', 'd1e2', 'e5d3', 'c2d3', 'g4f2', 'h1f1', 'c8g4', 'e2f2', 'c5f2'] };
async function resign(page) {
  await page.waitForFunction(() => Object.keys(window.__nc.coach().said).length === 13, null, { timeout: 60000 });
  await page.click('#btn-resign');
  await page.locator('.sheet.open button', { hasText: /^Resign/ }).first().click();
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
}

test('after the game: one thing to work on, one done well, one next step; and her strength follows', async ({ page }) => {
  await load(page, LOST);
  await resign(page);
  await expect(page.locator('#over-work')).toHaveText(/^Work on: Before a trade, add it up: .+13\.Qxf2/);
  await expect(page.locator('#over-well')).toHaveText(/^Done well: .+/);
  await expect(page.locator('#over-next')).toContainText('Look at 13.Qxf2 again');
  await reachable(page, '#sheet-over');
  await noClipping(page, '#sheet-over');
  expect((await read(page, 'coach')).data).toMatchObject({ at: 'rosa', last: { res: 'loss', plays: 'marco' } });
  expect(await read(page, 'records')).toBeNull(); // she helps, so it isn't a result against an opponent
  expect(await read(page, 'history')).toBeNull();
  expect(Object.keys((await read(page, 'coach-history')).data.games)).toHaveLength(1);
  await page.click('#over-next');
  await expect(page.locator('#coach-head')).toHaveText('Qxf2 Blunder');
  await expect(page.locator('#coach-text')).toHaveText(/^You take a knight, but then my bishop takes your queen\./);
  await expect(page.locator('#btn-try')).toBeEnabled();
  // relaunched: the finished game is still there, and isn't counted twice
  await page.reload();
  expect((await read(page, 'coach')).data.at).toBe('rosa');
  await page.click('#continue-coach');
  await expect(page.locator('#coach-head')).toHaveText('Qxf2 Blunder');
  await page.click('.actions button >> nth=0');
  await page.click('#opt-records');
  await expect(page.locator('.past-list, [aria-labelledby="rec-past"]').first()).toContainText('With the coach');
  await page.locator('[aria-labelledby="rec-past"] button', { hasText: 'Bea' }).first().click();
  await expect(page.locator('#coach-head')).toHaveText('Qxf2 Blunder'); // reopened with what she said
});

test('a rematch is another game with her, one step easier after a loss', async ({ page }) => {
  await load(page, LOST);
  await resign(page);
  await page.click('#over-rematch');
  await page.waitForFunction(() => window.__nc.coach()?.moves.length < 2);
  const g = await coach(page);
  expect([g.mode, g.plays, g.color]).toEqual(['coach', 'rosa', 'w']);
  await expect(page.locator('#opp-rating')).toHaveText('Plays like Rosa · 400');
});

test('casual games keep their panel, feedback line and result card', async ({ page }) => {
  await seed(page, savedGame({ opp: 'marco', moves: ['e2e4', 'e7e5'], feedback: true }), { [`${K}settings`]: env({ sound: false }) });
  await page.goto('./');
  await waitState(page, 'player');
  await expect(page.locator('.coach-note')).toBeHidden();
  await expect(page.locator('#coach-more')).toBeHidden();
  await expect(page.locator('#feedback')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/coached/);
});

test('her greeting drops a sentence that doesn’t fit, at any size, and is never cut', async ({ page }) => {
  const hi = 'Hi, I’m Bea. I’ll play like Marco today, about 550. Play your moves, and I’ll stop you when something matters.';
  await seed(page, null, { ...settings(), [`${K}coach-game`]: env(coachGame({ ...FRIED, moves: [], hi }), 8) });
  await page.goto('./?debugsafe=59,34');
  await expect(page.locator('#coach-text')).toHaveText(hi);
  for (const [w, h] of [[393, 852], [375, 667], [320, 568]]) for (const px of [16, 22, 28, 34]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((v) => { document.documentElement.style.setProperty('font-size', `${v}px`, 'important'); dispatchEvent(new Event('resize')); }, px);
    const t = await page.evaluate(() => { const e = document.getElementById('coach-text'); return { said: e.textContent, over: e.scrollHeight - e.clientHeight }; });
    expect(t.over, `${w}x${h} at ${px} px`).toBeLessThanOrEqual(1);
    expect(t.said.length > 0 && hi.startsWith(t.said) && t.said.endsWith('.'), t.said).toBe(true);
  }
});

for (const [w, h, safe] of [[393, 852, '59,34'], [430, 932, '59,34'], [375, 812, '50,34'], [390, 664, '0,0'], [375, 667, '20,0'], [320, 568, '20,0'], [852, 393, '0,21']]) for (const big of [false, true]) {
  test(`her panel fits ${w}x${h}${big ? ' with large text' : ''}, at one height, with every control in reach`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const why = 'After my last move, your knight on f4 was open to capture, and it still is: my knight can take it for nothing. Your bishop on d2 looks like a guard, but it’s pinned to your king.'; // the longest reason in 4,452
    const note = { ply: 8, fen: 'x', uci: 'h7h6', san: 'h6', kind: 'blunder', before: 0, now: 300, sort: 'reason', how: 'take', habit: 'loose', why, better: 'Ne6+ was better: your knight attacks my king and my bishop on c5 at once, and nothing can take it.', hint: 'Look at what my last move attacked.', line: { after: true, moves: ['g5f7', 'c6d4', 'f7d8'] }, arrows: [[38, 13]] };
    await seed(page, null, { ...settings(), [`${K}coach-game`]: env(coachGame({ ...FRIED, moves: [...FRIED.moves, 'h7h6'], said: { 8: note }, stop: 8 }), 8) });
    await page.goto(`./?debugsafe=${safe}`);
    if (big) { await page.addStyleTag({ content: 'html{font-size:28px !important}' }); await page.evaluate(() => dispatchEvent(new Event('resize'))); }
    const fits = () => page.evaluate(() => { const t = document.getElementById('coach-text'), h = document.getElementById('coach-head'); return t.scrollHeight <= t.clientHeight + 1 && h.scrollHeight <= h.clientHeight + 1; });
    await expect(page.locator('#coach-text')).toHaveText(note.hint);
    expect(await fits()).toBe(true);
    await reachable(page, '#opp-panel');
    const before = [await box(page, '#board'), await box(page, '#opp-panel')];
    await page.click('#coach-show');
    await tap(page, 'a4');
    await expect(page.locator('#coach-more')).toBeVisible();
    expect(await fits()).toBe(true);
    expect(why.startsWith(await text(page)) || await text(page) === note.hint).toBe(true); // whole sentences of the reason, or the hint, never cut
    await reachable(page, '#opp-panel');
    expect([await box(page, '#board'), await box(page, '#opp-panel')]).toEqual(before);
    if (w >= 375 && w < h && !big) expect(before[0][2]).toBeGreaterThan(w - 2); // the full width of the phone, as in any other game
    await page.click('#coach-more');
    await expect(page.locator('#sheet-coach')).toContainText(why);
    await noClipping(page, '#sheet-coach');
  });
}
