import { open, log, shot, URL, wait, text, visible, playOut, saved, waitState, tapMove, think, overCard, replies, fmtMoves, errors, st } from './h.mjs';
log('## Session 4: Dr. Ofori as White, feedback ON, eval bar ON; bar sampling; full review; Try again; Play here');
const { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 600);
await page.tap('#tab-solo'); await wait(page, 300);
await page.locator('.opp-card', { hasText: 'Ofori' }).tap(); await wait(page, 200);
await page.locator('#color-pick button', { hasText: 'White' }).tap();
await page.tap('#home-feedback'); await page.locator('#home-eval').tap(); await wait(page, 200);
log('play:', (await text(page, '#play')).replace(/\n/g, ' / '));
await page.tap('#play'); await waitState(page, ['player'], 30000);
const samples = [];
const bar = () => page.getAttribute('#evaluation', 'aria-label');
let shotBar = false;
const g = await playOut(page, { level: 6, each: async (i, g) => {
  if (i < 14) { // when it's my turn: what does the bar say at 0, 1, 2.5 s?
    const s = [await bar()]; await wait(page, 1000); s.push(await bar()); await wait(page, 1500); s.push(await bar());
    samples.push(s.map((x) => (x || '').replace('Evaluation: ', '')).join(' -> '));
    if (!shotBar && !/checking/.test(s[2])) { shotBar = true; await shot(page, '30-ofori-bar-score'); }
  }
  if (i === 6) await shot(page, '31-ofori-midgame');
  return null;
} });
log('bar samples at 0 / 1 / 2.5 s into my turn:\n  ' + samples.join('\n  '));
log('game over:', JSON.stringify(g.result), 'plies', g.moves.length, '| replies ms', replies.join(','));
log('card:', await overCard(page));
await shot(page, '32-ofori-result');
// wait for the review to finish
const t0 = Date.now();
await page.tap('#over-review'); await page.waitForSelector('#sheet-report.open');
for (let k = 0; k < 240; k++) { const s = await text(page, '#report-status'); if (!/Checking/.test(s)) break; await wait(page, 500); }
log('review complete after', Date.now() - t0, 'ms from tapping Review (', g.moves.length, 'plies). status:', await text(page, '#report-status'));
log('report:', (await text(page, '#sheet-report')).replace(/\n+/g, ' | ').slice(0, 600));
await shot(page, '33-ofori-report');
await page.tap('#report-start'); await wait(page, 1500);
log('start review at:', await text(page, '#status'), '| bubble:', await text(page, '#opp-bubble'), '| try enabled', await page.isEnabled('#btn-try').catch(() => '?'));
// step through key moments with the lightning button until Try again is enabled
for (let k = 0; k < 12 && !(await page.isEnabled('#btn-try').catch(() => false)); k++) {
  await page.tap('#next-mark'); await wait(page, 1500);
  log('  key moment:', await text(page, '#status'), '|', await text(page, '#opp-bubble'), '| try enabled', await page.isEnabled('#btn-try').catch(() => '?'));
}
if (await page.isEnabled('#btn-try').catch(() => false)) {
  await shot(page, '34-ofori-key-moment');
  await page.tap('#btn-try'); await wait(page, 1500);
  log('Try again: status', await text(page, '#status'), '| feedback', (await text(page, '#feedback')).replace(/\n/g, ' '), '| bubble', await text(page, '#opp-bubble'));
  await shot(page, '35-ofori-try-again');
  const pos = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('neutrochess:v1:game')).data; return g; });
  // Find the try position from the status "Move N" isn't easy; use the hook's PGN-free route: the board's FEN via square labels is heavy, so ask the page.
  const fen = await page.evaluate(() => window.__nc.squareGeometry && null);
  // a wrong attempt first: the move I actually played there is in the move list (the highlighted one); try a different poor move by picking Pip-level
  log('Try again buttons: next?', await visible(page, '#btn-next'), 'undo?', await visible(page, '#btn-undo'));
} else log('Try again never enabled across key moments');
await context.storageState({ path: 'tools/review-play/out/state-after-ofori.json' });
await browser.close();
process.exit(0);
