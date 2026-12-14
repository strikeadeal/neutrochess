// BASE_URL points at a built version, served as in tools/polish-perf.mjs.
// taskset -c 0,1 node tools/direction-perf.mjs
import { webkit } from 'playwright';
import assert from 'node:assert/strict';

const browser = await webkit.launch();
const results = { ready: [], first: [], back: [] };
try {
  for (let i = 0; i < 9; i++) {
    const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await page.addInitScript(() => {
      localStorage.setItem('neutrochess:v1:settings', JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }));
      // First animation frame where Records is exposed to touch at its centre.
      function probe(t) {
        const target = document.getElementById('go-records');
        const r = target?.getBoundingClientRect();
        if (r && r.top >= 59 && r.bottom < 818 && target.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
          window.ready = performance.now();
        } else requestAnimationFrame(probe);
      }
      requestAnimationFrame(probe);
      window.answers = [];
      document.addEventListener('click', e => {
        if (e.target.closest('#go-records') && document.getElementById('records').classList.contains('open')) {
          window.answers.push(performance.now() - e.timeStamp);
        }
      });
    });
    await page.goto(process.env.BASE_URL + '?debugsafe=59,34', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.ready);
    await page.tap('#go-records');
    await page.tap('#records [data-back]');
    await page.tap('#play');
    await page.tap('#btn-options');
    await page.tap('#opt-home');
    await page.tap('#go-records');
    const { ready, answers } = await page.evaluate(() => ({ ready: window.ready, answers: window.answers }));
    assert.equal(answers.length, 2);
    results.ready.push(ready);
    results.first.push(answers[0]);
    results.back.push(answers[1]);
    await page.close();
  }
  for (const [key, values] of Object.entries(results)) console.log(key, values.sort((a, b) => a - b).join(' '));
} finally {
  await browser.close();
}
