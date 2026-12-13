import { open, log, shot, URL, wait, text, visible, playOut, saved, waitState, tapMove, think, overCard, replies, fmtMoves, errors } from './h.mjs';
log('## Session 2: Pip as White, Move feedback ON, Evaluation bar ON, hints and undo');
const { browser, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 600);
await page.tap('#tab-solo'); await wait(page, 300);
await page.tap('#home-feedback').catch(async () => page.tap('#home-fb-row'));
await page.locator('#home-eval').tap().catch(async (e) => log('eval tap failed', e.message));
await wait(page, 300);
log('feedback checked', await page.isChecked('#home-feedback').catch(() => '?'), 'eval checked', await page.isChecked('#home-eval').catch(() => '?'));
log('play button:', (await text(page, '#play')).replace(/\n/g, ' / '));
await shot(page, '10-pip-setup-fb-eval');
await page.tap('#play'); await waitState(page, ['player']); await wait(page, 800);
await shot(page, '11-pip-start');
let hinted = 0, undone = 0, blundered = false;
const g = await playOut(page, { level: 4, each: async (i, g) => {
  if (i === 2) { // a hint, as a learner would
    await page.tap('#btn-hint'); await wait(page, 2500);
    log(`move ${i + 1}: hint tapped; status "${await text(page, '#status')}" feedback "${await text(page, '#feedback')}"`);
    await shot(page, '12-pip-hint'); hinted++;
  }
  if (i === 4 && !blundered) { // a natural beginner move, chosen at Pip's own level, to see feedback
    blundered = true;
    const mv = await think(g.fen, g.moves, 1);
    return mv;
  }
  if (i === 5) {
    log(`after a Pip-level move: feedback line "${(await text(page, '#feedback')).replace(/\n/g, ' ')}" eval "${(await text(page, '#evaluation')).replace(/\n/g, ' ')}"`);
    await shot(page, '13-pip-feedback-after-weak-move');
    await page.tap('#btn-undo'); await wait(page, 800); undone++;
    log('undo tapped; moves now', (await saved(page)).moves.length, '; feedback line:', (await text(page, '#feedback')).replace(/\n/g, ' '));
    await shot(page, '14-pip-after-undo');
    const g2 = await saved(page); return think(g2.fen, g2.moves, 4);
  }
  if (i === 12) log(`mid-game eval bar: "${(await text(page, '#evaluation')).replace(/\n/g, ' ')}", aria "${await page.getAttribute('#evaluation', 'aria-label').catch(() => '')}"`);
  return null;
} });
log('game over:', JSON.stringify(g.result), 'plies', g.moves.length, 'hints', g.hints, 'undos', g.undos);
log('reply times (ms, tap to reply saved):', replies.join(','));
log('card:', await overCard(page));
await shot(page, '15-pip-result');
await wait(page, 6000);
log('card after analysis:', (await text(page, '#sheet-over')).replace(/\n+/g, ' | '));
await shot(page, '16-pip-result-analysed');
// Review
await page.tap('#over-review'); await page.waitForSelector('#sheet-report.open'); await wait(page, 1200);
log('report:', (await text(page, '#sheet-report')).replace(/\n+/g, ' | ').slice(0, 700));
await shot(page, '17-pip-report');
const gb = await page.locator('#graph').boundingBox();
log('graph box', JSON.stringify(gb));
if (gb) { await page.tap('#graph', { position: { x: gb.width * 0.6, y: gb.height / 2 } }); await wait(page, 800); }
log('after graph tap: report open?', await page.locator('#sheet-report.open').count(), 'status', await text(page, '#status'));
await shot(page, '18-pip-after-graph-tap');
log('moves list:', (await fmtMoves(page)).slice(0, 400));
log('btn-try visible', await visible(page, '#btn-try'), 'btn-here visible', await visible(page, '#btn-here'));
log('errors so far', errors.length);
await page.context().storageState({ path: 'tools/review-play/out/state-after-pip.json' });
await browser.close();
process.exit(0);
