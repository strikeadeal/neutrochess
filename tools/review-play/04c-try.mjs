import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st } from './h.mjs';
import { Position } from '../../src/chess.js';
log('## Session 4c: finished Ofori game reopened after relaunch; review re-run; Try again wrong then right; Play here');
const { browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-ofori.json' });
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
await page.tap('#continue-game'); await wait(page, 800);
log('opened last game: state', await st(page), 'sheet-over', await page.locator('#sheet-over.open').count(), 'card:', (await text(page, '#sheet-over')).replace(/\n+/g, ' | ').slice(0, 200));
await shot(page, '37b-last-game-opened');
log('show-result visible', await visible(page, '#show-result'), 'label', await text(page, '#show-result'));
await page.tap('#show-result'); await page.waitForSelector('#sheet-over.open'); await wait(page, 500);
const t0 = Date.now();
for (let k = 0; k < 400; k++) { if (!/Checking/.test(await text(page, '#sheet-over'))) break; await wait(page, 250); }
log('accuracy on the card after relaunch took', Date.now() - t0, 'ms for', (await saved(page)).moves.length, 'plies (unthrottled WebKit, 4 cores)');
await page.tap('#over-review'); await page.waitForSelector('#sheet-report.open'); await wait(page, 500);
await page.tap('#report-start'); await wait(page, 1200);
const g = await saved(page);
log('start review:', await text(page, '#opp-bubble'), '| try enabled', await page.isEnabled('#btn-try'));
const t1 = Date.now();
for (let k = 0; k < 60 && !(await page.isEnabled('#btn-try')); k++) await wait(page, 250);
log('Try again enabled after', Date.now() - t1, 'ms more');
await page.tap('#btn-try'); await wait(page, 1200);
const m = /Move (\d+) of/.exec(await text(page, '#status')); const ply = +m[1];
const p = new Position(g.fen); for (const u of g.moves.slice(0, ply)) p.make(p.moveFromUci(u));
const played = g.moves[ply];
log(`Try again at ply ${ply}: bubble "${await text(page, '#opp-bubble')}", played ${played}; status "${await text(page, '#status')}"`);
await tapMove(page, played); await wait(page, 2500);
log('same move again ->', `bubble "${await text(page, '#opp-bubble')}" toast "${await text(page, '#toast')}" feedback "${(await text(page, '#feedback')).replace(/\n/g, ' ')}"`);
await shot(page, '38-try-again-same-move');
const best = await think(p.fen(), [], 'best');
log('engine best for me:', best);
await tapMove(page, best); await wait(page, 3000);
log('best move ->', `bubble "${await text(page, '#opp-bubble')}" feedback "${(await text(page, '#feedback')).replace(/\n/g, ' ')}" status "${await text(page, '#status')}" next visible ${await visible(page, '#btn-next')}`);
await shot(page, '39-try-again-solved');
// Play here from the review position
const hereEnabled = await page.isEnabled('#btn-here').catch(() => false);
log('Play here enabled', hereEnabled, 'label', await page.getAttribute('#btn-here', 'aria-label'));
if (hereEnabled) {
  await page.tap('#btn-here'); await wait(page, 1200);
  log('after Play here: state', await st(page), '| confirm sheet', await page.locator('.sheet.open').evaluateAll((e) => e.map((x) => x.id + ': ' + x.innerText.replace(/\n+/g, ' / '))));
  await shot(page, '40-play-here');
  if (await page.locator('#sheet-abandon.open').count()) { await page.tap('#abandon-confirm'); await wait(page, 1200); }
  const ng = await saved(page);
  log('new game: id changed', ng.id !== g.id, 'plies', ng.moves.length, 'from', JSON.stringify(ng.from || null).slice(0, 80), 'state', await st(page), 'opp', ng.opp);
  await shot(page, '41-play-here-game');
}
await browser.close();
process.exit(0);
