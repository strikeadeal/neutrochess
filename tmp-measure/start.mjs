// TEMPORARY: choosing Bea and tapping Play with a dozen checked games to look at. Longest task, and tap to the next frame.
import * as playwright from 'playwright';
import { readFileSync } from 'node:fs';
const games = JSON.parse(readFileSync(new URL('./history.json', import.meta.url))), K = 'neutrochess:v1:', env = (d) => JSON.stringify({ schema: 1, rev: 1, tab: 's', at: 0, data: d });
const b = await playwright[process.env.BROWSER || 'webkit'].launch(), out = { choose: [], play: [], playAtOnce: [], whileReading: [], hello: [] };
const med = (v) => { v.sort((x, y) => x - y); return { median: Math.round(v[v.length >> 1]), max: Math.round(v.at(-1)) }; };
for (let i = 0; i < 10; i++) for (const wait of [1500, 0]) {
  const c = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  if (process.env.THROTTLE) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.THROTTLE });
  await p.addInitScript((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, { [K + 'settings']: env({ sound: false }), [K + 'history']: env({ games }) });
  await p.goto(process.env.BASE_URL); await p.click('#tab-solo'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__t = {}; for (const [k, q] of [['choose', '.coach-card'], ['play', '#play'], ['options', '#btn-options']]) document.querySelector(q).addEventListener('click', (e) => requestAnimationFrame(() => setTimeout(() => { window.__t[k] = performance.now() - e.timeStamp; })), { once: true, capture: true }); });
  await p.evaluate(() => { let at; document.querySelector('#play').addEventListener('click', (e) => { at = e.timeStamp; }, { once: true, capture: true }); new MutationObserver((_, o) => { if (at && document.querySelector('#coach-text').textContent.length > 20) { window.__t.hello = performance.now() - at; o.disconnect(); } }).observe(document.querySelector('#coach-text'), { childList: true, characterData: true, subtree: true }); });
  await p.click('.coach-card'); await p.waitForTimeout(wait); await p.click('#play');
  if (!wait) { await p.waitForTimeout(100); await p.click('#btn-options'); await p.waitForFunction(() => window.__t.options != null); out.whileReading.push(await p.evaluate(() => window.__t.options)); await p.waitForTimeout(600); }
  await p.waitForFunction(() => window.__t.play != null && document.querySelector('#coach-text').textContent.length > 20);
  const t = await p.evaluate(() => window.__t); out.choose.push(t.choose); if (wait) out.hello.push(t.hello); out[wait ? 'play' : 'playAtOnce'].push(t.play); await c.close();
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, med(v)]))));
await b.close();
