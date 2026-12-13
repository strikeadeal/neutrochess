// Timings, WebKit pinned to 2 cores (run under taskset). Approximate; see REVIEW.md for the caveats.
import { open, log, URL, wait, text, saved, waitState, tapMove, think, st, playOut, replies, overCard, sq } from './h.mjs';
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const p95 = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };
const sum = (a) => `n=${a.length} median ${med(a)} p95 ${p95(a)} max ${Math.max(...a)}`;
log('## Session 12: timings, WebKit pinned to 2 cores (taskset), sound on, no service worker interference');
const out = { launch: [], firstTap: [], hint: [] };
for (let k = 0; k < 3; k++) {
  const { browser, page } = await open({ scale: 1 });
  const t0 = Date.now(); await page.goto(URL); await page.waitForSelector('#home.open'); out.launch.push(Date.now() - t0);
  const t1 = Date.now(); await page.tap('#tab-solo'); await page.waitForSelector('#solo-setup:not([hidden])', { state: 'visible' }).catch(() => {}); out.firstTap.push(Date.now() - t1);
  await browser.close();
}
log('cold launch to Home (navigation start to #home.open):', sum(out.launch));
log('first tap after launch (Computer tab, tap to visible):', sum(out.firstTap));
async function game(opp, color, level, limit, tag) {
  const { browser, page } = await open({ scale: 1 });
  await page.goto(URL); await page.waitForSelector('#home.open'); await wait(page, 1500);
  await page.tap('#tab-solo'); await page.locator('.opp-card', { hasText: opp }).tap(); await page.locator('#color-pick button', { hasText: color }).tap();
  await page.tap('#play'); await waitState(page, ['player'], 60000);
  replies.length = 0;
  const g = await playOut(page, { level, limit, each: async (i, g) => {
    if (tag === 'hint' && i >= 10 && i < 13) { const t = Date.now(); await page.tap('#btn-hint'); await page.waitForFunction(() => document.querySelector('#arrows') && document.querySelector('#arrows').children.length > 0, null, { timeout: 15000 }); out.hint.push(Date.now() - t); }
    return null;
  } });
  const r = [...replies];
  log(`${opp} replies (tap to reply saved, includes the app's pacing):`, sum(r.slice(4)), '| opening-book replies', r.slice(0, 4).join(','));
  let review = null;
  if (g.result) {
    const t = Date.now(); await page.waitForSelector('#sheet-over.open', { timeout: 30000 });
    for (let k = 0; k < 1200; k++) { if (!/Checking/.test(await text(page, '#sheet-over'))) break; await wait(page, 250); }
    review = Date.now() - t;
    log(`${opp}: game over ${JSON.stringify(g.result)} after ${g.moves.length} plies; result card to accuracy shown: ${review} ms`);
  } else log(`${opp}: stopped after ${g.moves.length} plies`);
  await browser.close();
}
await game('Margit', 'White', '5b', 400, 'hint');
log('hint (tap to arrow drawn):', sum(out.hint));
await game('Neutro', 'White', 7, 14, null);
await game('Pip', 'White', 3, 400, null);
process.exit(0);
