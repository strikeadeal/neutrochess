import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st, overCard } from './h.mjs';
log('## Session 6: two players, Alice v Bob, passed back and forth; hint, undo, mate, rematch');
const { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
await page.tap('#tab-duo'); await wait(page, 300);
await page.tap('#name-1'); await page.keyboard.type('Alice'); await page.tap('#name-2'); await page.keyboard.type('Bob');
await page.tap('#duo-title'); await wait(page, 300);
log('play:', (await text(page, '#play')).replace(/\n/g, ' / '));
await shot(page, '50-duo-setup');
await page.tap('#play'); await waitState(page, ['player'], 20000); await wait(page, 500);
await shot(page, '51-duo-start');
let i = 0, turnSamples = [];
for (; i < 300; i++) {
  await page.waitForFunction(() => window.__nc.facing() !== null || document.body.dataset.state === 'over', null, { timeout: 20000 });
  const g = await saved(page);
  if (g.result) break;
  if (i === 3) { await page.tap('#btn-hint'); await wait(page, 2500); log('hint for', g.moves.length % 2 ? 'Black' : 'White', '| status', await text(page, '#status')); await shot(page, '52-duo-hint'); }
  if (i === 6) { await page.tap('#btn-undo'); await page.waitForFunction(() => window.__nc.facing() !== null); await wait(page, 300); log('undo: plies', (await saved(page)).moves.length, 'status', await text(page, '#status'), 'facing', await page.evaluate(() => window.__nc.facing())); continue; }
  const facing = await page.evaluate(() => window.__nc.facing());
  const side = g.moves.length % 2 === 0 ? 'w' : 'b'; // from the start position
  if (facing !== side) log('!! board facing', facing, 'but', side, 'to move at ply', g.moves.length);
  const mv = await think(g.fen, g.moves, i % 2 ? 4 : 5);
  // tap the next move straight after the previous one lands, during the turn, now and then
  await tapMove(page, mv);
  if (i === 9) { await wait(page, 120); await shot(page, '53-duo-mid-turn'); }
  if (i === 10) { const t = Date.now(); await page.waitForFunction(() => window.__nc.facing() !== null); turnSamples.push(Date.now() - t); }
}
const g = await saved(page);
log('duo over:', JSON.stringify(g.result), 'plies', g.moves.length, 'hintsBy', JSON.stringify(g.hintsBy), 'undosBy', JSON.stringify(g.undosBy));
log('card:', await overCard(page));
await shot(page, '54-duo-result');
await wait(page, 4000);
await page.tap('#over-rematch'); await wait(page, 1200);
log('rematch: status', await text(page, '#status'), '| names bottom/top', await text(page, '#me-name'), '/', await text(page, '#opp-name'));
await shot(page, '55-duo-rematch');
await page.tap('#btn-options'); await wait(page, 500); await page.tap('#opt-home'); await wait(page, 600);
await page.tap('#tab-duo'); await wait(page, 300);
log('duo h2h:', await text(page, '#duo-h2h'));
await browser.close();
process.exit(0);
