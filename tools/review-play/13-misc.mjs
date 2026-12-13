import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st, playOut, overCard, sq } from './h.mjs';
log('## Session 13: Home with a finished game (VoiceOver names); solo Rematch colour with Random; Import a position; Records after Story');
let { browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-ofori.json' });
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
log('Home aria with a finished game:\n' + (await page.locator('#home-hub').ariaSnapshot()).split('\n').slice(0, 14).join('\n'));
await browser.close();
({ browser, context, page } = await open());
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 400);
await page.tap('#tab-solo'); await page.locator('#color-pick button', { hasText: 'Random' }).tap(); await page.tap('#play'); await waitState(page, ['player', 'waiting', 'thinking']);
const colours = [(await saved(page))?.color];
for (let k = 0; k < 4; k++) {
  await waitState(page, ['player']); await page.tap('#btn-resign'); await page.tap('#resign-confirm'); await overCard(page);
  await page.tap('#over-rematch'); await wait(page, 800); await waitState(page, ['player', 'waiting', 'thinking']);
  colours.push((await saved(page)).color);
}
log('Random then Rematch x4: my colours', colours.join(' '));
// Import a FEN
await page.tap('#btn-options'); await wait(page, 300); await page.tap('#opt-home'); await wait(page, 500);
await page.tap('#tab-solo'); await page.tap('#go-import'); await wait(page, 500);
await page.tap('#import-text'); await page.keyboard.type('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1'); await wait(page, 500);
log('import note:', await text(page, '#import-note'), '| play:', await text(page, '#import-play'));
await shot(page, '104-import-fen');
await page.tap('#import-play'); await wait(page, 800);
log('import: open sheets', JSON.stringify(await page.locator('.sheet.open').evaluateAll((e) => e.map((x) => x.id + ': ' + x.innerText.replace(/\n+/g, ' / ')))));
if (await page.locator('#sheet-abandon.open').count()) { await page.tap('#abandon-confirm'); await wait(page, 800); }
log('imported game: fen', (await saved(page))?.fen, 'state', await st(page));
await browser.close();
({ browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-story.json' }));
await page.goto(URL); await wait(page, 1200);
if (!(await page.locator('#home.open').count())) { await page.tap('#btn-options'); await wait(page, 300); await page.tap('#opt-home'); await wait(page, 500); }
await page.tap('#tab-home'); await wait(page, 300);
await page.tap('#go-records'); await wait(page, 600);
log('Records after 4 Story wins:', (await text(page, '#records-body')).replace(/\n+/g, ' | ').slice(0, 260), '...', (await text(page, '#records-body')).replace(/\n+/g, ' | ').match(/Story.{0,200}/)?.[0]);
await shot(page, '105-records-after-story', true);
await browser.close();
process.exit(0);
