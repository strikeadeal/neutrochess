import { open, log, shot, URL, wait, text, visible } from './h.mjs';
log('## Session 1: first launch, tour (WebKit 393x852, insets 59/34, touch)');
const { browser, context, page } = await open();
const t0 = Date.now();
await page.goto(URL);
await page.waitForSelector('#home.open');
log('Home open after', Date.now() - t0, 'ms (wall, local server, unthrottled)');
await wait(page, 800);
await shot(page, '01-first-launch');
log('Home text:', (await text(page, '#home-hub')).replace(/\n+/g, ' | ').slice(0, 600));
const snap = await page.locator('#home').ariaSnapshot().catch((e) => 'ERR ' + e.message);
log('Home aria (first 1500):\n' + snap.slice(0, 1500));
for (const t of ['solo', 'duo', 'story', 'puzzle', 'courses']) {
  await page.tap('#tab-' + t); await wait(page, 500);
  await shot(page, `02-tab-${t}`);
  log(`tab ${t}: play button = "${(await text(page, '#play')).replace(/\n/g, ' / ')}"`);
}
await page.tap('#tab-home'); await wait(page, 400);
await page.tap('#go-records'); await wait(page, 600); await shot(page, '03-records-empty');
log('Records:', (await text(page, '#records')).replace(/\n+/g, ' | ').slice(0, 300));
await page.goBack().catch(() => {});
const recBack = await page.locator('#records button').first();
await page.locator('#records .back, #records [aria-label*="Back"], #records button').first().tap(); await wait(page, 500);
await page.tap('#go-settings'); await wait(page, 600); await shot(page, '04-settings');
log('Settings:', (await text(page, '#settings')).replace(/\n+/g, ' | ').slice(0, 500));
const sw = await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 4000)); const r = await navigator.serviceWorker?.getRegistration(); return { sw: !!navigator.serviceWorker, reg: !!r, ctrl: !!navigator.serviceWorker?.controller, active: r?.active?.state }; });
log('Service worker in WebKit:', JSON.stringify(sw));
await browser.close();
