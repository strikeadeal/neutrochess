// Compare two locally served builds in Linux WebKit with the same CPU affinity.
// BASE_URL=http://localhost:4275/neutrochess/ taskset -c 0,1 node tools/polish-perf.mjs
// Use a quiet host. Like tools/perf.mjs this limits parallelism, not clock speed.
// A separate course series follows (#81): each opening's row, its "i" and Close where the build has them, and Back.
import assert from 'node:assert/strict';
import { webkit } from 'playwright';

const browser = await webkit.launch();
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await page.addInitScript(() => {
    localStorage.setItem('neutrochess:v1:settings', JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }));
    const times = window.times = { taps: [], slides: [], moves: [], course: [], courseSlides: [], infoSlides: [] };
    // This listener runs after the controls' own click handlers. Capture frame intervals
    // over a fixed window long enough for the move, pause and automatic handover.
    function sample(group, duration) {
      let previous = performance.now();
      const end = previous + duration;
      function tick() {
        const now = performance.now();
        group.push(now - previous);
        previous = now;
        if (now < end) requestAnimationFrame(tick);
      }
      requestAnimationFrame(() => { previous = performance.now(); requestAnimationFrame(tick); });
    }
    document.addEventListener('click', e => {
      const id = e.target.closest('button')?.id;
      if (/^(tab-|play$|btn-options$|opt-home$|abandon-confirm$)/.test(id)) {
        times.taps.push(performance.now() - e.timeStamp);
        if (!id.startsWith('tab-')) sample(times.slides, 320);
      }
      if (e.target.closest('#squares [aria-label^="e4"]')) sample(times.moves, 760);
      if (e.target.closest('[data-course], #course-info, #info-close, #courses [data-back]')) {
        times.course.push(performance.now() - e.timeStamp);
        sample(e.target.closest('#course-info, #info-close') ? times.infoSlides : times.courseSlides, 320);
      }
    });
  });
  await page.goto((process.env.BASE_URL || 'http://localhost:4275/neutrochess/') + '?debugsafe=59,34');
  const tap = id => page.tap('#' + id);
  const rounds = 6;
  for (let i = 0; i < rounds; i++) {
    for (const tab of ['solo', 'story', 'puzzle', 'courses', 'duo']) await tap('tab-' + tab);
    await tap('play');
    if (i) {
      await page.waitForTimeout(380);
      await tap('abandon-confirm');
    }
    await page.waitForTimeout(400);
    for (const name of ['e2', 'e4']) await page.tap('#squares [aria-label^="' + name + '"]');
    await page.waitForTimeout(880);
    assert.equal(await page.locator('#moves .san').count(), 1);
    await tap('btn-options');
    await page.waitForTimeout(380);
    await tap('opt-home');
    await page.waitForTimeout(420);
  }
  const times = await page.evaluate(() => { const { taps, slides, moves } = window.times; return { taps, slides, moves }; });
  assert.equal(times.taps.length, 9 * rounds - 1);
  await tap('tab-courses');
  for (let i = 0; i < 2; i++) {
    for (const id of await page.locator('#course-list [data-course]').evaluateAll(rows => rows.map(row => row.dataset.course))) {
      await page.tap(`[data-course="${id}"]`);
      await page.waitForTimeout(420);
      if (await page.locator('#course-info').isVisible()) {
        await tap('course-info');
        await page.waitForTimeout(380);
        await tap('info-close');
        await page.waitForTimeout(380);
      }
      await page.tap('#courses [data-back]');
      await page.waitForTimeout(420);
    }
  }
  const more = await page.evaluate(() => window.times); // infoSlides only where the build has the "i"
  Object.assign(times, { course: more.course, courseSlides: more.courseSlides }, more.infoSlides.length && { infoSlides: more.infoSlides });
  for (const [key, series] of Object.entries(times)) {
    assert.ok(series.length);
    series.sort((a, b) => a - b);
    console.log(key, 'n / median / p95 / max (ms)', series.length, ...[.5, .95, 1].map(q => series[Math.ceil(q * series.length) - 1]));
  }
} finally {
  await browser.close();
}
