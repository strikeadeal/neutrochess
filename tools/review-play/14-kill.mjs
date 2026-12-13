import { open, log, URL, wait, saved, waitState, st, sq } from './h.mjs';
log('## Session 14: kill during the computer\'s reply (Joon), relaunch');
let { browser, context, page } = await open();
await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 400);
await page.tap('#tab-solo'); await page.locator('.opp-card', { hasText: 'Joon' }).tap(); await page.tap('#play'); await waitState(page, ['player']);
for (const [a, b] of [['e2', 'e4'], ['g1', 'f3']]) { await page.tap(sq(a)); await page.tap(sq(b)); await waitState(page, ['player']); }
await page.tap(sq('f1')); await page.tap(sq('c4'));
await wait(page, 60); // killed mid-reply
const mid = await saved(page); const state = await context.storageState(); await browser.close();
log('killed with', mid.moves.length, 'plies saved (my move in, reply pending)');
({ browser, context, page } = await open({ storage: state }));
const t = Date.now(); await page.goto(URL);
await page.waitForFunction((n) => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length === n + 1 && document.body.dataset.state === 'player', mid.moves.length, { timeout: 30000 }).then(() => log('relaunch: Joon replied after', Date.now() - t, 'ms; state', 'player')).catch(async () => log('relaunch: no reply; state', await st(page)));
await browser.close();
process.exit(0);
