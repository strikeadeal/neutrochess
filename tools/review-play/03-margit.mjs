import { open, log, shot, URL, wait, text, visible, playOut, saved, waitState, tapMove, think, overCard, replies, fmtMoves, errors, watch, st } from './h.mjs';
import { webkit } from '@playwright/test';
log('## Session 3: Margit as Black, feedback OFF, eval OFF; kill + relaunch; second tab; Try again; Play here');
let { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 600);
await page.tap('#tab-solo'); await wait(page, 300);
await page.locator('.opp-card', { hasText: 'Margit' }).tap(); await wait(page, 300);
await page.locator('#color-pick button', { hasText: 'Black' }).tap(); await wait(page, 200);
log('plate:', (await text(page, '#opp-plate')).replace(/\n/g, ' / '), '| play:', (await text(page, '#play')).replace(/\n/g, ' / '));
await page.tap('#play'); await waitState(page, ['player'], 30000); await wait(page, 500);
await shot(page, '20-margit-start-black');
// play 8 of my moves as a ~1300 player (Margit's own level)
await playOut(page, { level: '5b', limit: 8 });
let g = await saved(page);
log('after 8 moves:', g.moves.length, 'plies;', (await fmtMoves(page)).slice(0, 200));
// KILL: save storage, close the whole browser, relaunch with that storage
const state = await context.storageState();
await browser.close();
({ browser, context, page } = await open({ storage: state }));
const t0 = Date.now();
await page.goto(URL);
await page.waitForFunction(() => document.body.dataset.state && document.body.dataset.state !== 'none', null, { timeout: 20000 });
log('relaunch after kill: state', await st(page), 'home open?', await page.locator('#home.open').count(), 'in', Date.now() - t0, 'ms');
await wait(page, 800);
await shot(page, '21-margit-relaunch');
const g2 = await saved(page);
log('resumed same game?', g2.id === g.id, 'plies', g2.moves.length, 'vs', g.moves.length);
// SECOND TAB: open B alongside A
const pageB = await context.newPage(); watch(pageB);
await pageB.goto(URL); await wait(pageB, 1500);
log('tab B opened: state', await st(pageB), 'home open?', await pageB.locator('#home.open').count(), 'status', await text(pageB, '#status'));
await shot(pageB, '22-margit-tab-b');
await page.bringToFront();
// play two moves in A, look at B
await playOut(page, { level: '5b', limit: 2 });
await wait(pageB, 1500);
const gb = await pageB.evaluate(() => document.querySelectorAll('#moves .san span').length);
log('after 2 moves in A: A plies', (await saved(page)).moves.length, '| B move-list spans', gb, '| B status', await text(pageB, '#status'), '| B readonly toast?', await text(pageB, '#toast'));
await shot(pageB, '23-margit-tab-b-after-a-moves');
// make a move in B (it is the same game), then back to A
await pageB.bringToFront();
const gB = await saved(pageB);
if (await st(pageB) === 'player') { const mv = await think(gB.fen, gB.moves, '5b'); await tapMove(pageB, mv); await wait(pageB, 2500); log('moved in B:', mv, 'B plies saved', (await saved(pageB)).moves.length); }
else log('B not in player state:', await st(pageB));
await page.bringToFront(); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(page, 2500);
log('A after B moved: state', await st(page), 'A list spans', await page.evaluate(() => document.querySelectorAll('#moves .san span').length), 'saved', (await saved(page)).moves.length);
await shot(page, '24-margit-tab-a-after-b-moved');
await pageB.close();
// play on to the end
g = await playOut(page, { level: '5b' });
log('game over:', JSON.stringify(g.result), 'plies', g.moves.length);
log('card:', await overCard(page));
await shot(page, '25-margit-result');
await wait(page, 8000);
log('card analysed:', (await text(page, '#sheet-over')).replace(/\n+/g, ' | '));
await page.tap('#over-review'); await page.waitForSelector('#sheet-report.open'); await wait(page, 800);
log('report:', (await text(page, '#sheet-report')).replace(/\n+/g, ' | ').slice(0, 600));
await page.tap('#report-start'); await wait(page, 1200);
log('start review: status', await text(page, '#status'), '| bubble', await text(page, '#opp-bubble'), '| try visible', await visible(page, '#btn-try'), 'try enabled', await page.isEnabled('#btn-try').catch(() => '?'));
await shot(page, '26-margit-start-review');
if (await visible(page, '#btn-try') && await page.isEnabled('#btn-try')) {
  await page.tap('#btn-try'); await wait(page, 1500);
  log('Try again: status', await text(page, '#status'), '| toast', await text(page, '#toast'), '| feedback', (await text(page, '#feedback')).replace(/\n/g, ' '));
  await shot(page, '27-margit-try-again');
  // a wrong attempt: Margit-level pick; then the engine's move
  const tg = await page.evaluate(() => window.__nc.pgn());
  log('pgn len', tg && tg.length);
}
await browser.close();
log('replies (ms):', replies.join(','));
process.exit(0);
