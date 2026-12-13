import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st, playOut, overCard } from './h.mjs';
import { sq } from './h.mjs';
log('## Session 11: Settings; large text; VoiceOver names; reduced motion; Play here; background during the reply');
// Settings from Home, before any game
let { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 500);
await page.tap('#go-settings'); await wait(page, 500);
const snapS = await page.locator('#settings').ariaSnapshot();
log('Settings aria:\n' + snapS.slice(0, 900));
const sel = page.locator('#settings select').first();
if (await sel.count()) { await sel.selectOption({ index: 1 }); log('board theme set to', await sel.inputValue()); }
const sw = page.locator('#settings input[type=checkbox]');
log('switches:', await sw.count());
await shot(page, '95-settings-changed');
await page.tap('#settings [data-back]'); await wait(page, 400);
await page.tap('#tab-solo'); await page.tap('#play'); await waitState(page, ['player']);
await shot(page, '96-game-walnut');
// VoiceOver names on the game screen
const snapG = await page.locator('#game').ariaSnapshot();
log('Game aria (start):\n' + snapG.split('\n').filter((l) => !/- button "[a-h][1-8]/.test(l) || /e2|e4|g1/.test(l)).slice(0, 40).join('\n'));
// Background during the computer's reply
await page.tap(sq('e2')); await page.tap(sq('e4'));
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
await wait(page, 3000);
const plHidden = (await saved(page)).moves.length;
await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForFunction(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length === 2, null, { timeout: 20000 }).catch(() => {});
log('backgrounded during the reply: plies while hidden', plHidden, '-> after return', (await saved(page)).moves.length, 'state', await st(page));
// play a few, resign, step back, Play here
await playOut(page, { level: 4, limit: 5 });
await page.tap('#btn-resign'); await page.tap('#resign-confirm'); await overCard(page);
await page.tap('#show-result').catch(() => {});
await page.locator('#sheet-over .see, #sheet-over [aria-label*="See the board"], #sheet-over button:has-text("See the board")').first().tap().catch((e) => log('see-board tap failed', e.message.slice(0, 80)));
await wait(page, 600);
for (let k = 0; k < 4; k++) { await page.tap('#prev-move'); await wait(page, 200); }
log('stepped back: status', await text(page, '#status'), '| Play here enabled', await page.isEnabled('#btn-here'));
await page.tap('#btn-here'); await wait(page, 800);
log('Play here: open sheets', JSON.stringify(await page.locator('.sheet.open').evaluateAll((e) => e.map((x) => x.id + ': ' + x.innerText.replace(/\n+/g, ' / ')))));
const g = await saved(page);
log('Play here game: plies', g.moves.length, 'from', JSON.stringify(g.from || null), 'state', await st(page), 'status', await text(page, '#status'));
await shot(page, '97-play-here-game');
await browser.close();
// Large text: Home, game, result, report
({ browser, context, page } = await open({ large: true, storage: 'tools/review-play/out/state-after-ofori.json' }));
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 600);
await shot(page, '98-large-home');
await page.tap('#continue-game'); await wait(page, 800);
await shot(page, '99-large-game-over-board');
await page.tap('#show-result'); await wait(page, 800);
await shot(page, '100-large-result');
await page.tap('#over-review'); await wait(page, 7000);
await shot(page, '101-large-report');
const rep = await page.evaluate(() => { const s = document.querySelector('#sheet-report'); const b = s.querySelector('#report-start').getBoundingClientRect(); return { btnBottom: b.bottom, vh: innerHeight }; });
log('large report: start button bottom', rep.btnBottom, 'of', rep.vh);
await page.tap('#report-start'); await wait(page, 1000);
await shot(page, '102-large-review');
await browser.close();
// Reduced motion: two players, the board change
({ browser, context, page } = await open({ reduced: true }));
await page.goto(URL); await page.waitForSelector('#home.open');
await page.tap('#tab-duo'); await page.tap('#play'); await waitState(page, ['player']);
await page.tap(sq('e2')); await page.tap(sq('e4')); await wait(page, 150);
await shot(page, '103-reduced-motion-handover');
await page.waitForFunction(() => window.__nc.facing() === 'b', null, { timeout: 5000 }).then(() => log('reduced motion: board turned to Black')).catch(() => log('reduced motion: board did not turn within 5 s'));
await browser.close();
process.exit(0);
