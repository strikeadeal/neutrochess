import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st, playOut, overCard } from './h.mjs';
log('## Session 7: Story from the start to the second room (Pip, Rosa, Marco, Priya), feedback switched ON in Computer first');
const { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
await page.tap('#tab-solo'); await page.tap('#home-feedback'); await wait(page, 200); // club rules should ignore it
await page.tap('#tab-story'); await wait(page, 300);
await page.tap('#play');
async function cards(tag) {
  const seen = [];
  for (let k = 0; k < 14; k++) {
    await page.waitForSelector('#story-scene.open', { timeout: 15000 }); await wait(page, 400);
    seen.push(`${await text(page, '#beat-title')}: ${(await text(page, '#beat-text')).slice(0, 90)}`);
    if (k === 0 && tag) await shot(page, tag);
    const nx = await text(page, '#beat-next');
    if (/^Play/.test(nx)) { log('  cards:', seen.join(' // ')); log('  button:', nx); return; }
    await page.tap('#beat-next');
  }
}
let shotN = 60;
for (const [opp, tag] of [['pip', '60-story-prologue'], ['rosa', null], ['marco', null], ['priya', null]]) {
  await cards(tag);
  if (opp === 'pip') await shot(page, '61-story-challenge-pip');
  await page.tap('#beat-next');
  await page.waitForFunction((o) => window.__nc.story().game && window.__nc.story().game.opp === o, opp, { timeout: 15000 });
  await waitState(page, ['player', 'waiting', 'thinking']);
  const s = await page.evaluate(() => window.__nc.story().game);
  log(`${opp}: colour ${s.color}, feedback ${s.feedback}, hint hidden ${await page.isHidden('#btn-hint')}, undo hidden ${await page.isHidden('#btn-undo')}, eval hidden ${await page.isHidden('#evaluation')}`);
  if (opp === 'pip') await shot(page, '62-story-game-pip');
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    const g = await playOut(page, { key: 'story-game', level: 'best' });
    const won = g.result && (g.result.result === '1-0') === (g.color === 'w');
    log(`  ${opp} game: ${JSON.stringify(g.result)} in ${g.moves.length} plies; won=${won}; feedback line "${await text(page, '#feedback')}"`);
    const card = await overCard(page);
    log('  card:', card);
    if (opp === 'pip') await shot(page, '63-story-win-pip');
    res = won; await page.tap('#over-rematch'); // Continue / Try again
    if (won) break;
  }
}
await cards('64-story-room-two');
await shot(page, '65-story-room-two-challenge');
await page.tap('#beat-skip').catch(() => {});
await wait(page, 800);
log('after skip: scene open', await page.locator('#story-scene.open').count(), 'state', await st(page));
await page.evaluate(() => 0);
// leave to Home, look at Story tab
if (await visible(page, '#btn-options')) { await page.tap('#btn-options'); await wait(page, 400); await page.tap('#opt-home'); await wait(page, 600); }
await page.tap('#tab-story'); await wait(page, 500);
log('Story tab:', (await text(page, '#story-setup')).replace(/\n+/g, ' | ').slice(0, 300));
await shot(page, '66-story-tab-room-two');
await context.storageState({ path: 'tools/review-play/out/state-after-story.json' });
await browser.close();
process.exit(0);
