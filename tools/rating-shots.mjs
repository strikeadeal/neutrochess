// taskset -c 0,1 node tools/rating-shots.mjs before 4275  (then after 4276)
import { webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { openResult } from '../test/e2e/rating-game.js';

const [, , build, port] = process.argv;
const folder = 'review/game-rating/' + build;
mkdirSync(folder, { recursive: true });
const browser = await webkit.launch();
try {
  for (const large of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await openResult(page, 'http://localhost:' + port + '/neutrochess/?debugsafe=59,34');
    if (large) await page.evaluate(() => document.documentElement.style.fontSize = '28px');
    await page.click('#over-review');
    await page.waitForTimeout(500);
    if (build === 'after') {
      const elapsed = await page.evaluate(async () => {
        const { gameRating } = await import('./rating.js');
        const { g, s } = Object.values(JSON.parse(localStorage.getItem('neutrochess:v1:history')).data.games)[0];
        const start = performance.now();
        let total = 0;
        for (let i = 0; i < 10000; i++) total += gameRating(g, s).ranges[i % 2][0];
        if (!total) throw Error('No estimates');
        return (performance.now() - start) / 10000;
      });
      console.log('ms per pair of ranges', elapsed);
    }
    const prefix = folder + '/393-' + (large ? 'large-' : '');
    const shot = name => page.screenshot({ path: prefix + name + '.jpg', quality: 90 });
    await shot('01-report');
    await page.locator('#sheet-report .report-body').evaluate(el => el.scrollTop = el.scrollHeight);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await shot('02-counts');
    // Same checked game, alternate the two sheets. Measure synchronous handlers
    // including layout, in batches for WebKit's clock resolution.
    const times = await page.evaluate(() => {
      const tap = id => {
        document.getElementById(id).click();
        return document.querySelector('.sheet.open').offsetHeight;
      };
      const out = [];
      for (let i = 0; i < 21; i++) {
        let result = 0, report = 0;
        for (let j = 0; j < 10; j++) {
          const t = performance.now();
          tap('show-result');
          const u = performance.now();
          tap('over-review');
          result += u - t;
          report += performance.now() - u;
        }
        if (i) out.push([result / 10, report / 10]);
      }
      return out;
    });
    for (const [i, name] of ['result', 'report'].entries()) {
      const sorted = times.map(row => row[i]).sort((a, b) => a - b);
      console.log(build, large ? 'large' : 'default', name, 'ms median', (sorted[9] + sorted[10]) / 2, 'p95', sorted[18]);
    }
    await page.close();
  }
} finally { await browser.close(); }
