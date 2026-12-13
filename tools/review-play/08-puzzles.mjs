import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st } from './h.mjs';
log('## Session 8: puzzles: daily, a run of 8 with wrong answers, the three hint stages, Solution, Retry, Next');
const { browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-story.json' });
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
const pz = () => page.evaluate(() => window.__nc.puzzle());
const ready = async () => { await page.waitForFunction(() => { const p = window.__nc.puzzle(); return p && (p.done || (!p.judging && document.body.dataset.state === 'player')); }, null, { timeout: 30000 }); await wait(page, 300); };
const rating = () => text(page, '#pz-rating');
async function solve(i, plan) {
  await ready();
  let p = await pz();
  log(`puzzle ${i} [${plan}] id ${p.id} rating ${p.rating} themes ${p.themes.join(',')}; goal "${await text(page, '#status')}"`);
  let first = true, steps = 0;
  while (!p.done && steps++ < 12) {
    if (plan === 'wrong' && first) {
      const bad = await think(p.fen, p.moves, 1); // a beginner's move
      await tapMove(page, bad); await wait(page, 700);
      const verdict = (await text(page, '#feedback')).replace(/\n/g, ' ');
      log(`  wrong try ${bad}: verdict "${verdict}" toast "${await text(page, '#toast')}"`);
      if (i === 1) await shot(page, '71-puzzle-wrong');
      first = false; await ready(); p = await pz(); continue;
    }
    if (plan === 'hints' && first) {
      for (let h = 1; h <= 3; h++) { await page.tap('#btn-hint'); await wait(page, 900); log(`  hint ${h}: "${(await text(page, '#feedback')).replace(/\n/g, ' ')}" status "${await text(page, '#status')}"`); if (h === 3) await shot(page, '72-puzzle-hint-3'); }
      first = false;
    }
    if (plan === 'solution') { await page.tap('#btn-solution'); await wait(page, 3500); log('  solution shown:', (await text(page, '#feedback')).replace(/\n/g, ' ')); break; }
    const mv = p.line[p.moves.length] ? (await think(p.fen, p.moves, 'best')) : await think(p.fen, p.moves, 'best');
    await tapMove(page, mv); await wait(page, 300);
    await ready(); p = await pz(); first = false;
  }
  p = await pz();
  log(`  done=${!!p.done} delta=${p.delta} help=${p.help} failed=${p.failed}; feedback "${(await text(page, '#feedback')).replace(/\n/g, ' ')}"; buttons: retry ${await visible(page, '#btn-retry')} next ${await visible(page, '#btn-next')}`);
}
// daily from Home
await page.tap('#next-puzzle'); await wait(page, 800);
await shot(page, '70-puzzle-daily');
await solve(0, 'solve');
await page.tap('#btn-next'); await wait(page, 800);
const plans = ['wrong', 'hints', 'solve', 'solution', 'solve', 'wrong', 'solve', 'solve'];
for (let i = 1; i <= plans.length; i++) {
  await solve(i, plans[i - 1]);
  if (i === 3) await shot(page, '73-puzzle-solved');
  if (i === 4) { await page.tap('#btn-retry'); await wait(page, 800); log('  retry: status', await text(page, '#status')); await solve('4r', 'solve'); }
  await page.tap('#btn-next'); await wait(page, 800);
}
// leave mid-puzzle and come back
await ready();
const mid = await pz();
await page.tap('#btn-options'); await wait(page, 400); await page.tap('#opt-home'); await wait(page, 600);
log('Home with a puzzle in progress:', (await text(page, '#resume')).replace(/\n+/g, ' | '));
await page.tap('#tab-puzzle'); await wait(page, 400);
log('Puzzles tab:', (await text(page, '#puzzle-setup')).replace(/\n+/g, ' | ').slice(0, 300), '| play:', (await text(page, '#play')).replace(/\n/g, ' / '));
await shot(page, '74-puzzles-tab-after-run');
await page.tap('#play'); await wait(page, 800);
log('resumed same puzzle?', (await pz())?.id === mid.id);
await context.storageState({ path: 'tools/review-play/out/state-after-puzzles.json' });
await browser.close();
process.exit(0);
