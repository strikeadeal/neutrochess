// Finding 5 (N1). Two same-origin clients, including a simulated suspension that misses storage events.
import { test, expect } from '@playwright/test';
import { START, seed, savedGame, move, stored, waitState, sq } from './helpers.js';

const pgn = page => page.evaluate(() => window.__nc.pgn());
async function sleepingTab(context) {
  const b = await context.newPage();
  await b.addInitScript(() => addEventListener('storage', e => {
    if (!window.awake) e.stopImmediatePropagation();
  }, true));
  await b.goto('./');
  await waitState(b, 'player');
  return b;
}
const wake = page => page.evaluate(() => {
  window.awake = true;
  Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
});

test('Finding 5: a second tab leaving keeps a hint the first tab counted', async ({ page, context }) => {
  await seed(page, savedGame());
  await page.goto('./');
  const b = await context.newPage();
  await b.goto('./');
  await waitState(b, 'player');
  await b.evaluate(() => {
    window.hintSaved = new Promise(resolve => addEventListener('storage', e => {
      if (e.key === 'neutrochess:v1:game' && JSON.parse(e.newValue)?.data.hints === 1) resolve(true);
    }));
  });
  await page.tap('#btn-hint');
  await b.waitForFunction(() => window.hintSaved);
  expect((await stored(page)).data.hints).toBe(1);
  const seen = await pgn(b);
  await b.goto('about:blank');
  expect((await stored(page)).data.hints).toBe(1);
  expect(seen).toContain('Hints: 1');
  await page.reload();
  expect(await pgn(page)).toContain('Hints: 1');
});

test('Finding 5: a suspended tab adopts an equal-length replacement and its takeback', async ({ page, context }) => {
  await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }));
  await page.goto('./');
  const b = await sleepingTab(context);
  await page.tap('#btn-undo');
  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  const current = (await stored(page)).data;
  expect(current.moves).toHaveLength(2);
  expect(current.moves[0]).toBe('d2d4');
  expect(current.undos).toBe(1);
  expect(await pgn(b)).toContain('1. e4 e5');
  await wake(b);
  const seen = await pgn(b);
  await b.goto('about:blank');
  expect((await stored(page)).data).toEqual(current);
  await page.reload();
  expect(await pgn(page)).toEqual(seen);
  expect(seen).toContain('takebacks: 1} 1. d4');
});

test('a stale Undo cannot delete another finish of the same game from history or records', async ({ page, context }) => {
  const g = savedGame({ moves: ['e2e4', 'e7e5'] });
  await seed(page, g);
  await page.goto('./');
  await page.tap('#btn-resign');
  await page.tap('#resign-confirm');
  const b = await context.newPage();
  await b.addInitScript(() => addEventListener('storage', e => e.stopImmediatePropagation(), true));
  await b.goto('./');
  await b.tap('#continue-game');
  await page.tap('#over-board');
  await page.tap('#btn-undo');
  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  await page.tap('#btn-resign');
  await page.tap('#resign-confirm');
  const current = (await stored(page)).data;
  expect(current.moves[0]).toBe('d2d4');
  expect(current.result.reason).toBe('resign');
  await b.tap('#btn-undo');
  expect(await pgn(b)).toContain('1. d4');
  await b.goto('about:blank');
  const records = await page.evaluate(id => ['records', 'history'].map(k =>
    JSON.parse(localStorage.getItem('neutrochess:v1:' + k)).data.games[id]), g.id);
  expect(records[0]?.res).toBe('loss');
  expect(records[1]?.g).toEqual(current);
  await page.reload();
  expect((await stored(page)).data).toEqual(current);
});

test('only the replacement position receives a reply when a stale search finishes', async ({ page, context }) => {
  // Start outside the opening book, against Aiko: she never has tunnel vision, whose replies skip Stockfish. Hold the first real reply at the worker boundary.
  await seed(page, savedGame({ opp: 'aiko', fen: START.replace('0 1', '1 1'), moves: ['e2e4'] }));
  await page.addInitScript(() => {
    window.positions = [];
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (line, ...args) {
      if (typeof line === 'string' && line.startsWith('position fen')) {
        window.positions.push(line);
        if (window.positions.length === 1) this.addEventListener('message', function hold(e) {
          if (!e.data?.startsWith?.('bestmove')) return;
          e.stopImmediatePropagation();
          this.removeEventListener('message', hold, true);
          window.releaseReply = () => this.dispatchEvent(new MessageEvent('message', { data: e.data }));
        }, true);
      }
      post.call(this, line, ...args);
    };
  });
  await page.goto('./');
  await page.waitForFunction(() => !!window.releaseReply, null, { timeout: 15000 });
  const other = await context.newPage();
  await other.goto('./styles.css');
  await other.evaluate(() => {
    const key = 'neutrochess:v1:game', env = JSON.parse(localStorage.getItem(key));
    env.data.moves = ['d2d4'];
    env.data.undos++;
    env.rev++;
    env.tab = 'other';
    localStorage.setItem(key, JSON.stringify(env));
  });
  await expect(sq(page, 'd4')).toHaveAttribute('aria-label', /white pawn/);
  await page.evaluate(() => window.releaseReply());
  await waitState(page, 'player');
  expect(await page.evaluate(() => window.positions.map(s => s.split(' moves ')[1]))).toEqual(['e2e4', 'd2d4']);
  const { data } = await stored(page);
  expect(data.moves).toHaveLength(2);
  expect(data.moves[0]).toBe('d2d4');
  expect(data.undos).toBe(1);
});
