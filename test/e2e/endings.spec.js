// Endings (DECISIONS.md#endings): seven endings played out against the engine, and Bea in a win that stands still.
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { seed, savedGame, move, tap, reachable, noClipping } from './helpers.js';
import { endings, method, stepsOf } from '../../src/endings.js';
import { Position } from '../../src/chess.js';

const K = 'neutrochess:v1:';
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const line = (id) => endings.lines.find((l) => l.id === id);
const settings = (mode = 'course') => ({ [`${K}settings`]: env({ sound: false, mode, course: 'endings', withCoach: true }) });
const session = (id, { fen, moves = [], ...cs } = {}) => { // an ending in progress, as the app saves it
  const l = line(id), f = fen || l.fens[0];
  return savedGame({ mode: 'course', opp: undefined, color: f.split(' ')[1], fen: f, moves, cs: { course: 'endings', line: id, kind: 'learn', ending: l.goal, queue: [], help: 0, missed: false, done: false, fb: null, ...cs } });
};
const load = async (page, id, extra = {}, more = {}) => { await seed(page, null, { ...settings(), [`${K}course`]: env(session(id, extra), 9), ...more }); await page.goto('./'); };
const course = (page) => page.evaluate(() => window.__nc.course());
const read = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), K + key);
const note = (page) => page.locator('#course-note');
const heard = (page) => page.evaluate(() => window.__said.join('\n'));
const mine = (page) => page.waitForFunction(() => { const c = window.__nc.course(); return c && (c.done || (!c.back && document.body.dataset.state === 'player')); }, null, { timeout: 30000 });
const turn = (page) => page.click('#btn-turn'); // leave the plan and the example for your own go
const play = (page, uci) => move(page, uci.slice(0, 2), uci.slice(2, 4));
async function hinted(page) { // Hint until the move is drawn, then play it
  await mine(page);
  while (!(await course(page)).play) { await page.click('#btn-hint'); await page.waitForTimeout(60); await expect(page.locator('#btn-hint')).not.toHaveClass(/busy/); }
  const u = (await course(page)).play;
  await play(page, u);
  if (u.length > 4) await page.locator('#promo-pieces button').first().click();
  await mine(page);
}

test.use({ viewport: { width: 393, height: 852 } }); // the iPhone 14 Pro
test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(() => {
    window.__said = [];
    new MutationObserver(() => { const t = document.getElementById('announcer')?.textContent; if (t && t !== window.__said.at(-1)) window.__said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });
  });
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no page errors').toEqual([]); });

test('Endings is on the Courses tab; a move that lets the win go comes back with the reason, and the lesson plays to the end', async ({ page }) => {
  await seed(page, null, settings('solo'));
  await page.goto('./');
  await page.click('#tab-courses');
  const row = page.locator('#ending-list button');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('7 endings · not started');
  await row.click();
  await expect(page.locator('#courses-body .line-item')).toHaveCount(7);
  await page.locator('[data-line="lead"]').click();
  await expect(page.locator('#feedback')).toContainText('1/15'); // the plan first
  await turn(page);
  await expect(note(page)).toContainText('Queen your pawn and keep the queen. This plan takes');
  await expect(note(page)).toContainText('King first.');
  await play(page, 'e2e4');
  await expect(note(page)).toContainText('e4 lets the win go: after …');
  await expect(note(page)).toContainText('it’s a draw.');
  await expect(page.locator('#feedback')).toContainText('Only a draw');
  await mine(page);
  expect((await course(page)).moves).toEqual([]);
  await expect(note(page)).toContainText('King first.'); // the reason stays, with what to do
  await play(page, 'e1d2');
  await mine(page);
  expect((await course(page)).moves).toHaveLength(2);
  await expect(page.locator('#feedback')).toContainText('Still winning');
  while (!(await course(page)).done) await hinted(page);
  await expect(note(page)).toContainText('Remember The king leads');
  const p = (await read(page, 'courses')).data.lines['endings/lead'];
  expect(p.learnt).toBeGreaterThan(0);
  expect(p.misses).toBe(0); // Learn never counts one
  await expect(page.locator('#btn-next')).toHaveAttribute('aria-label', 'Next: drill this ending');
  await page.click('#btn-next');
  const d = await course(page);
  expect([d.kind, d.done, d.ending]).toEqual(['drill', false, 'queen']);
  await expect(note(page)).toContainText('Every move is checked.');
  await expect(note(page)).not.toContainText('King first');
  expect((await read(page, 'course')).schema).toBe(9);
});

test('a clean drill counts, played out to the draw; a hint in one is a miss', async ({ page }) => {
  await load(page, 'hold', { kind: 'drill', fen: line('hold').fens[1] });
  for (let i = 0; i < 25 && !(await course(page)).done; i++) { // the truth: straight back, then face to face
    await mine(page);
    const { fen } = await course(page), p = new Position(fen), ks = [p.board.indexOf(6), p.board.indexOf(14)], pawn = p.board.indexOf(9);
    const safe = p.legalMoves().map((m) => p.uci(m)).filter((u) => { p.make(p.moveFromUci(u)); const k = p.board.indexOf(6), front = pawn - 16; const ok = p.count[9] === 0 || k === front || (k === pawn - 32) || ((k & 7) === (ks[1] & 7) && Math.abs((k >> 4) - (ks[1] >> 4)) === 2); p.unmake(); return ok; });
    const u = safe[0] || p.uci(p.legalMoves()[0]);
    await play(page, u);
    await page.waitForTimeout(100);
  }
  await expect(note(page)).toContainText('Remember Stay in front of the pawn');
  const e = (await read(page, 'courses')).data.lines['endings/hold'], c = await course(page);
  expect(c.missed ? e.misses : e.done).toBeGreaterThan(0);

  await page.click('#btn-retry');
  await mine(page);
  await page.click('#btn-hint');
  await expect(note(page)).toContainText('Step opposite their king, face to face.'); // the method first
  expect((await course(page)).hint).toBeNull();
  expect((await course(page)).missed).toBe(true);
  await page.click('#btn-hint');
  await expect.poll(async () => (await course(page)).hint).not.toBeNull(); // then the move
  await expect(note(page)).toContainText(/Play K\w+\./);
  await expect(page.locator('#btn-hint')).toBeDisabled();
});

test('mate, played to the end with Hint; Play here isn’t offered on a finished board', async ({ page }) => {
  test.setTimeout(90000);
  await load(page, 'rooks');
  while (!(await course(page)).done) await hinted(page);
  await expect(note(page)).toContainText('Remember One rook guards');
  await expect(page.locator('#feedback')).toContainText('Done');
  await expect(page.locator('#btn-here')).toBeDisabled();
  await expect(page.locator('#btn-next')).toBeEnabled();
});

test('stalemate and a third repeat are draws that go back; fifty moves ends it, and only Retry goes on', async ({ page, browser }) => {
  await load(page, 'queen', { fen: 'k7/8/1K6/8/8/8/2Q5/8 w - - 0 1' });
  await play(page, 'c2c7');
  await expect(note(page)).toContainText('Qc7 is stalemate: they aren’t in check and have no move, so it’s a draw.');
  await mine(page);
  expect((await course(page)).moves).toEqual([]);
  await play(page, 'c2c8');
  await expect(note(page)).toContainText('Remember');

  const two = await (await browser.newContext()).newPage();
  await load(two, 'rook', { fen: '4k3/8/8/8/8/R7/8/4K3 w - - 0 1', moves: ['a3a2', 'e8e7', 'a2a1', 'e7e8', 'a1a2', 'e8e7', 'a2a1', 'e7e8'] });
  await play(two, 'a1a2');
  await expect(note(two)).toContainText('Ra2 brings the same position back a third time, so it’s a draw.');
  await mine(two);
  expect((await course(two)).moves).toHaveLength(8);
  await two.context().close();

  const late = await (await browser.newContext()).newPage();
  await load(late, 'rook', { fen: '8/8/8/4k3/8/8/8/R3K3 w - - 98 80' });
  await expect(late.locator('#feedback')).toContainText('1 move left');
  await play(late, 'a1a2');
  await expect(note(late)).toContainText('Fifty moves went by', { timeout: 15000 });
  await expect(late.locator('#btn-next')).toBeDisabled();
  expect((await read(late, 'courses'))?.data.lines?.['endings/rook']).toBeUndefined(); // not learnt
  await late.click('#btn-retry');
  await mine(late);
  expect((await course(late)).fen).toBe(line('rook').fens[0]);
  await late.context().close();
});

test('a relaunch comes back to the same ending: the position, the hint, and a move still being checked', async ({ page }) => {
  await load(page, 'lead', { moves: ['e1d2', 'e8d7'], play: 'd2d3', help: 2 });
  await expect(note(page)).toContainText('Play Kd3.');
  await page.reload();
  await expect(note(page)).toContainText('Play Kd3.');
  expect((await course(page)).moves).toEqual(['e1d2', 'e8d7']);
  // Closed the moment a losing move was played: it's judged on the way back.
  await page.evaluate((k) => { const e = JSON.parse(localStorage.getItem(k)); e.data.moves.push('e2e4'); e.data.cs.fb = { san: 'e4' }; e.data.cs.play = null; e.rev++; localStorage.setItem(k, JSON.stringify(e)); }, `${K}course`);
  await page.reload();
  await expect(note(page)).toContainText('e4 lets the win go');
  await mine(page);
  expect((await course(page)).moves).toEqual(['e1d2', 'e8d7']);
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await expect(page.locator('#continue-course')).toContainText('Endings');
  await page.click('#continue-course');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await page.click('.actions button >> nth=0'); // and from its own row on the course, too
  await page.click('#opt-home');
  await page.click('#tab-courses');
  await page.locator('#ending-list button').click();
  await page.locator('[data-line="lead"]').click();
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  expect((await course(page)).moves).toEqual(['e1d2', 'e8d7']);
});

test('no answer from the engine: the move goes back unmissed, and says why', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 393, height: 852 } }), p = await context.newPage(); // the worker's cache would answer
  await p.route('**/stockfish/**', (r) => r.abort());
  await load(p, 'lead', { kind: 'drill' });
  await play(p, 'e1d2');
  await expect(note(p)).toContainText('The engine didn’t answer', { timeout: 60000 });
  await mine(p);
  const c = await course(p);
  expect([c.moves.length, c.missed]).toEqual([0, false]);
  await context.close();
});

for (const px of [16, 28]) test(`every ending's words can be read at ${px} px, with the board still whole`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // measured once the screen is there
  await page.addInitScript((n) => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${n}px`; const s = document.createElement('style'); s.textContent = '* { font-family: "DejaVu Sans" !important; }'; document.head.append(s); }), px); // CI's font, the wider one
  await seed(page, null, settings('solo'));
  await page.goto('./');
  await page.click('#tab-courses');
  await noClipping(page, '#home');
  await page.locator('#ending-list button').click();
  await noClipping(page, '#courses');
  await reachable(page, '#courses');
  for (const l of endings.lines) {
    await page.locator(`[data-line="${l.id}"]`).click();
    const measure = () => page.evaluate(() => { const q = (s) => document.querySelector(s), b = q('#board').getBoundingClientRect(), n = q('#course-note'), r = q('#read-note').getBoundingClientRect(), g = q('#feedback'); return { board: b.width, inside: b.right <= innerWidth + 0.5 && b.top >= 0, room: n.clientHeight, over: n.scrollHeight - n.clientHeight, read: Math.min(r.width, r.height), head: Math.max(...[g, ...g.querySelectorAll('span, b')].map((e) => (getComputedStyle(e).display === 'inline' ? 0 : e.scrollWidth - e.clientWidth))), tray: [...document.querySelectorAll('.captures')].some((e) => e.getClientRects().length), name: q('#opp-name').scrollWidth - q('#opp-name').clientWidth, foot: Math.max(...[...document.querySelectorAll('.actions button')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().right)) <= innerWidth + 0.5 }; });
    const check = (m, at) => {
      expect(m.board, at).toBeGreaterThan(300);
      expect(m.inside, at).toBe(true);
      expect(m.foot, `${at}: the buttons`).toBe(true);
      expect(m.tray, 'nothing was taken in a set-up position').toBe(false);
      expect(m.read, at).toBeGreaterThanOrEqual(43.5); // Read has it whole when the pane can't
      expect(m.head, `${at}: the line above the words`).toBeLessThanOrEqual(1);
      expect(m.name, `${at}: the name`).toBeLessThanOrEqual(1);
      if (px === 16) expect(m.over, `${at} fits without scrolling`).toBeLessThanOrEqual(1);
      return m.board;
    };
    const wide = new Set(); // the board is one size from the first board of the plan to your own turn
    for (const [i, s] of stepsOf(l).entries()) {
      await expect(page.locator('#feedback')).toContainText(`${i + 1}/${stepsOf(l).length}`);
      wide.add(check(await measure(), `${l.id} ${i + 1}, ${s.t}`));
      if (!s.end) { await page.click('#btn-next'); if (s.reply) await page.click('#btn-next'); } // the second tap doesn't wait
    }
    await turn(page);
    await mine(page);
    wide.add(check(await measure(), `${l.id}, your turn`));
    expect(wide.size, l.id).toBe(1);
    await page.click('#btn-options'); await page.click('#opt-home'); await page.click('#tab-courses'); await page.locator('#ending-list button').click();
  }
  await page.locator('[data-line="lead"]').click();
  await turn(page);
  await play(page, 'e2e4');
  await expect(page.locator('#feedback')).toContainText('Only a draw');
  expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('#feedback span, #feedback b')].map((e) => (getComputedStyle(e).display === 'inline' ? 0 : e.scrollWidth - e.clientWidth)))), 'the verdict isn’t cut').toBeLessThanOrEqual(1);
});

// ---- the plan and the example
const steps = (id) => stepsOf(line(id));
const shown = (page) => page.evaluate(() => window.__nc.course().show);
const step = async (page, id, i) => expect(page.locator('#feedback')).toContainText(`${i + 1}/${steps(id).length}`);

for (const id of ['rook', 'queen', 'rooks']) test(`${id}: opened cold, the plan, the example to checkmate, your own turn, then the drill`, async ({ page }) => {
  test.setTimeout(150000);
  await seed(page, null, settings('solo'));
  await page.goto('./');
  await page.click('#tab-courses');
  await page.locator('#ending-list button').click();
  await page.locator(`[data-line="${id}"]`).click();
  const all = steps(id);
  for (const [i, s] of all.entries()) {
    await step(page, id, i);
    await expect(note(page)).toContainText(s.text);
    await expect.poll(() => page.evaluate(() => document.querySelectorAll('#arrows .idea').length)).toBe(s.marks.length ? 1 : 0);
    await expect.poll(() => heard(page)).toContain(s.text.slice(0, 20).replace(/\b[a-h][1-8].*/, '').trim()); // each step is said
    if (s.marks.length) expect(await heard(page)).toContain('On the board:');
    if (!s.end) await page.click('#btn-next');
  }
  expect(new Position(all.at(-1).fen).status().reason).toBe('checkmate');
  const under = (await read(page, 'course')).data;
  expect([under.fen, under.moves]).toEqual([line(id).fens[0], []]); // the game underneath hasn't moved
  await page.click('#btn-next');
  await mine(page);
  const c = await course(page);
  expect([c.kind, c.moves.length, c.missed]).toEqual(['learn', 0, false]);
  await expect(page.locator('#feedback')).toContainText('to go');
  while (!(await course(page)).done) await hinted(page);
  const p = (await read(page, 'courses')).data.lines[`endings/${id}`];
  expect([p.learnt > 0, p.misses]).toEqual([true, 0]);
  await page.click('#btn-next');
  const d = await course(page);
  expect([d.kind, d.show, d.missed]).toEqual(['drill', undefined, false]);
  await hinted(page);
  while (!(await course(page)).done) await hinted(page);
  await expect(note(page)).toContainText('Remember');
});

test('Hint’s move and the words beside it agree: a move called a check is one', async ({ browser }) => { // main said "Ra6. A check from the side" of a move that isn't a check
  const fens = ['8/8/8/3k4/8/3K4/R7/8 w - - 0 1', line('rook').fens[0], '8/5k2/R7/5K2/8/8/8/8 w - - 0 1', '3k4/R7/4K3/8/8/8/8/8 w - - 0 1'];
  for (const fen of fens) {
    const page = await (await browser.newContext({ viewport: { width: 393, height: 852 } })).newPage();
    await load(page, 'rook', { fen });
    await mine(page);
    while (!(await course(page)).play) { await page.click('#btn-hint'); await page.waitForTimeout(60); await expect(page.locator('#btn-hint')).not.toHaveClass(/busy/); }
    const p = new Position(fen), { play: uci } = await course(page), m = p.moveFromUci(uci), san = p.san(m), words = await note(page).textContent();
    await page.context().close();
    p.make(m);
    expect(words).toContain(`Play ${san}`);
    expect(/\bcheck\b/i.test(words), `${fen} ${san}: ${words}`).toBe(p.inCheck());
  }
});

test('the example at your own pace: back, replay, a move made by hand, leave, and come back from a turn or after a relaunch', async ({ page }) => {
  await load(page, 'rook', { show: 0 });
  await step(page, 'rook', 0);
  await expect(page.locator('#btn-back')).toBeDisabled();
  await expect(page.locator('#btn-hint')).toBeHidden();
  const all = steps('rook'), first = all.findIndex((s) => s.demo);
  for (let i = 0; i < first; i++) await page.click('#btn-next');
  await step(page, 'rook', first);
  await play(page, 'a1b1'); // not the example's move: nothing happens
  await step(page, 'rook', first);
  await play(page, all[first].uci); // its move by hand does what Next does
  await step(page, 'rook', first + 1);
  await page.click('#btn-back');
  await step(page, 'rook', first);
  await page.click('#btn-next');
  await step(page, 'rook', first + 1);
  await page.click('#btn-next'); await page.click('#btn-next'); // the second tap skips the wait
  await step(page, 'rook', first + 2);
  await page.reload();
  await step(page, 'rook', first + 2);
  await expect(note(page)).toContainText(all[first + 2].text);
  await page.click('#btn-retry'); // Replay: the example from its start
  await step(page, 'rook', first);
  await page.click('#btn-retry'); // and from there, the plan
  await step(page, 'rook', 0);
  await turn(page);
  expect(await shown(page)).toBeUndefined();
  await play(page, 'a1a4');
  await mine(page);
  const { moves, missed } = await course(page);
  expect([moves.length, missed]).toEqual([2, false]);
  await page.click('#btn-show'); // from your own turn and back: the game is where it was
  await step(page, 'rook', 0);
  await page.click('#btn-next');
  await turn(page);
  await mine(page);
  expect([(await course(page)).moves, (await course(page)).missed]).toEqual([moves, false]);
  await page.click('#read-note');
  await expect(page.locator('#sheet-lesson')).toContainText('The plan');
  await expect(page.locator('#sheet-lesson')).toContainText(all.at(-1).text);
});

test('a drill with the other colour shows the example in its own colours: free before the first move, then only after help', async ({ page }) => {
  await load(page, 'rook', { kind: 'drill', fen: line('rook').fens[1] });
  await mine(page);
  await expect(page.locator('#me-name')).toHaveText('You · Black');
  await page.click('#btn-show');
  await expect(page.locator('#me-name')).toHaveText('You · White');
  await turn(page);
  await expect(page.locator('#me-name')).toHaveText('You · Black');
  await mine(page);
  expect((await course(page)).missed).toBe(false);
  await play(page, 'a8a5');
  await mine(page);
  await expect(page.locator('#btn-show')).toBeHidden(); // from memory now
  await page.click('#btn-hint');
  await expect(page.locator('#btn-show')).toBeVisible();
  expect((await course(page)).missed).toBe(true); // the hint's miss
});

test('a move that keeps the win and gets no closer is told so', async ({ page }) => {
  await load(page, 'rook', { fen: '8/4k3/R7/8/8/8/8/4K3 w - - 0 1' });
  await mine(page);
  await play(page, 'e1d1');
  await expect(page.locator('#feedback')).toContainText('No closer', { timeout: 15000 });
  await expect(note(page)).toContainText('Kd1 keeps the win, but the plan is no closer to its end.');
  await hinted(page);
  await expect(page.locator('#feedback')).toContainText('Still winning');
});

test('the marks are named square by square, and Reduced Motion plays the example without sliding', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const all = steps('rook'), i = all.findIndex((s) => s.marks.some((m) => m.t === 'line'));
  await load(page, 'rook', { show: i });
  await expect(page.locator('[data-sq][aria-label*="on the marked line"], [aria-label*="on the marked line"]').first()).toBeAttached();
  const at = all.findIndex((s) => s.demo);
  for (let n = i; n <= at; n++) await page.click('#btn-next');
  await step(page, 'rook', at + 1);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
});

test('an ending saved by the release before this one resumes at the same move, and endings learnt stay learnt', async ({ page }) => {
  const done = { learnt: 1, box: 2, due: 9e12, done: 2, drills: 1, misses: 0, at: 2 };
  await load(page, 'rook', { moves: ['a1a4', 'e5d5'], fb: { san: 'Ra4', ok: true }, back: 0, play: null }, { [`${K}courses`]: env({ lines: { 'endings/queen': done } }) });
  await mine(page);
  const c = await course(page);
  expect([c.moves, c.show]).toEqual([['a1a4', 'e5d5'], undefined]); // no plan in the way
  await expect(page.locator('#feedback')).toContainText('Ra4');
  await expect(page.locator('#btn-show')).toBeVisible();
  expect((await read(page, 'courses')).data.lines['endings/queen']).toEqual(done);
  await page.click('#btn-options'); await page.click('#opt-home'); await page.click('#tab-courses'); await page.locator('#ending-list button').click();
  await expect(page.locator('#courses-body')).toContainText(/learnt/i);
  await page.locator('[data-line="queen"]').click(); // learnt already, and the new teaching opens all the same
  expect((await course(page)).kind).toBe('drill');
  await page.click('#btn-show');
  await step(page, 'queen', 0);
  expect((await read(page, 'courses')).data.lines['endings/queen']).toEqual(done);
});

// Its own server, killed: Playwright's offline emulation stops WebKit reloading and starting the engine; a dead server doesn't.
test('an ending reopens and plays on with the server gone', async ({ page }) => {
  const app = 'http://localhost:4196/neutrochess/', server = spawn(process.execPath, ['tools/serve.mjs', '4196'], { stdio: 'ignore' });
  try {
    await expect.poll(() => fetch(app).then((r) => r.ok, () => false)).toBe(true);
    await seed(page, null, { ...settings(), [`${K}course`]: env(session('queen'), 9) });
    await page.goto(app);
    await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 30000 });
    server.kill();
    await expect.poll(() => fetch(app).then(() => true, () => false)).toBe(false);
    await page.reload();
    await hinted(page); // Hint's move, checked and answered
    expect((await course(page)).moves.length).toBe(2);
  } finally { server.kill(); }
});

// ---- Bea
const bea = (fen, extra = {}) => savedGame({ mode: 'coach', opp: 'bea', plays: 'marco', feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null, fen, ...extra });
const meet = async (page, g) => { await seed(page, null, { ...settings('coach'), [`${K}coach-game`]: env(g, 8) }); await page.goto('./'); };
const said = (page) => page.evaluate(() => Object.values(window.__nc.coach().said));
const words = (page) => page.locator('#coach-text');

test('against her bare king Bea says how to finish, not to look for what else can be taken', async ({ page }) => {
  await meet(page, bea('8/8/8/4k3/8/8/8/R3K2Q w - - 4 40'));
  await play(page, 'e1f2');
  await expect(words(page)).toContainText(/Keep in mind: one piece guards a line|follow/, { timeout: 30000 });
  await expect(words(page)).not.toContainText('anything of mine');
  expect(method(new Position('8/8/8/4k3/8/8/8/R3K2Q w - - 4 40'), 0)).toContain('one piece guards a line');
});

test('Bea speaks up when a win stands still, warns before the fifty-move draw, and says each once', async ({ page, browser }) => {
  await meet(page, bea('8/8/8/4k3/8/8/8/R3K2Q w - - 18 60'));
  await play(page, 'e1f2');
  await expect(words(page)).toContainText('You’re winning, but that’s 10 moves with nothing taken and no pawn moved. One piece guards a line', { timeout: 30000 });
  await expect(page.locator('#coach-more')).toBeVisible();
  await expect.poll(() => heard(page), { timeout: 30000 }).toContain('nothing taken and no pawn moved');
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  await page.reload(); // the same words after a relaunch
  await expect(words(page)).toContainText('You’re winning, but');
  await play(page, 'f2g2');
  await expect.poll(async () => (await said(page)).length, { timeout: 30000 }).toBe(2);
  expect((await said(page)).filter((n) => n.still)).toHaveLength(1);
  await expect(words(page)).toContainText('Keep in mind');

  const near = await (await browser.newContext()).newPage();
  await meet(near, bea('8/8/8/4k3/8/8/8/R3K2Q w - - 88 99'));
  await play(near, 'e1f2');
  await expect(words(near)).toContainText('5 moves left: the game is a draw unless something is taken or a pawn moves.', { timeout: 30000 });
  await near.context().close();
});
