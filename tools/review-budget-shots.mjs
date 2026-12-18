// Run alone against a served build, e.g. taskset -c 0,1 node tools/review-budget-shots.mjs review/search/after 4173
import { webkit } from 'playwright';
import { seed, savedGame, waitState, sq } from '../test/e2e/helpers.js';
import { Position } from '../src/chess.js';
import fs from 'node:fs';
const dir = process.argv[2];
fs.mkdirSync(dir, { recursive: true });
const browser = await webkit.launch();
async function open(g) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const game = savedGame(g);
  const history = { schema: 1, rev: 1, data: { games: { [game.id]: { g: game } } } };
  await seed(page, game, {
    'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }),
    ...(game.result ? { 'neutrochess:v1:history': JSON.stringify(history) } : {}),
  });
  await page.addInitScript(() => {
    Math.random = () => 0.5;
    window.logs = [];
    // WebKit lacks Long Tasks entries. Record the largest gap between 4 ms timers instead.
    let last = performance.now();
    window.gap = 0;
    setInterval(() => {
      const now = performance.now();
      window.gap = Math.max(window.gap, now - last);
      last = now;
    }, 4);
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          const n = / nodes (\d+)/.exec(data);
          if (n) {
            this.nodes = +n[1];
            this.time = +/ time (\d+)/.exec(data)?.[1];
          }
          if (/^bestmove/.test(data)) logs.push([this.go, this.nodes, performance.now() - this.start, this.time]);
        });
      }
      postMessage(msg, ...rest) {
        if (/^go /.test(msg)) {
          this.nodes = this.time = null;
          this.start = performance.now();
          this.go = msg;
        }
        super.postMessage(msg, ...rest);
      }
    };
  });
  await page.goto(`http://localhost:${process.argv[3]}/neutrochess/?debugsafe=59,34`);
  return page;
}
const uci = (pgn) => {
  const p = new Position();
  return pgn
    .replace(/\d+\.\s*/g, '')
    .trim()
    .split(/\s+/)
    .map((s) => {
      const m = p.moveFromSan(s);
      const u = p.uci(m);
      p.make(m);
      return u;
    });
};
// Use two prefixes of the same game. Extend the 69-move fixture with a fixed legal endgame.
const pgn = fs
  .readFileSync('test/fixtures/blunders/aiko-softmax-bxh3.pgn', 'utf8')
  .split('\n\n')[1]
  .replace(/\{[^}]*\}|\d+\.\.\.|1-0/g, '');
const line = uci(pgn + ' a4 Bg3 Ke2 Bf2 Kd1 Be1 Kc1 Bc3 Kb1 Bb2 Ka2 Ba1 Kb1 Bb2 Ka2 Ba1 Kb1 Bc3 Kc1 Ba1 Kd1 Bb2');
if (line.length !== 160) throw Error('Fixture length changed');
for (const n of [40, 80]) {
  const page = await open({
    moves: line.slice(0, 2 * n),
    result: { result: '0-1', reason: 'resign' },
    endedAt: Date.now(),
  });
  await page.evaluate(() => {
    window.gap = 0;
  });
  const start = Date.now();
  await page.click('#continue-game');
  await page.tap('#btn-options');
  await page.tap('#opt-report');
  await page.waitForFunction(
    () => Object.values(JSON.parse(localStorage.getItem('neutrochess:v1:history')).data.games)[0].s,
    null,
    { timeout: 150000 },
  );
  const ms = Date.now() - start;
  const { logs, gap } = await page.evaluate(() => ({ logs: window.logs, gap: window.gap }));
  fs.writeFileSync(dir + '/' + n + '.json', JSON.stringify({ ms, gap, logs }, null, 2));
  console.log(n, ms, logs.length);
  for (const large of [false, true]) {
    if (large) await page.addStyleTag({ content: ':root{font-size:28px!important}' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: dir + '/393-' + (large ? 'large-' : '') + n + '.jpg' });
  }
  await page.close();
}
const live = [];
for (let i = 0; i < 5; i++) {
  const page = await open({
    opp: 'aiko',
    feedback: true,
    evalBar: true,
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2',
  });
  await waitState(page, 'player');
  await page.waitForTimeout(1500);
  await sq(page, 'g1').tap();
  await page.evaluate(() => {
    const t = {};
    window.gap = 0;
    window.sample = new Promise((resolve) => {
      const obs = new MutationObserver(() => {
        const n = document.querySelectorAll('#moves .san').length;
        if (!n) return;
        t.start ??= performance.now();
        if (n === 2) t.reply ??= performance.now() - t.start;
        if (document.querySelector('#feedback').textContent.trim()) t.rating ??= performance.now() - t.start;
        const bar = document.querySelector('#evaluation').dataset;
        if (bar.ply === '1' && bar.label !== '…') t.bar ??= performance.now() - t.start;
        if (t.reply && t.rating) {
          obs.disconnect();
          resolve({ ...t, gap: window.gap });
        }
      });
      obs.observe(document.body, { childList: true, subtree: true, attributeFilter: ['data-label', 'data-ply'] });
    });
  });
  await sq(page, 'f3').tap();
  live.push(await page.evaluate(() => sample));
  await page.close();
}
fs.writeFileSync(dir + '/live.json', JSON.stringify(live, null, 2));
await browser.close();
