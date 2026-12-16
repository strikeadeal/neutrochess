// Serve main and this build separately. Run with BASE_URL pointing to each /neutrochess/ and --before for main.
import { webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { courseById } from '../src/course.js';

const before = process.argv.includes('--before');
const dir = 'review/both-colours/' + (before ? 'before' : 'after');
mkdirSync(dir, { recursive: true });
const browser = await webkit.launch();
try {
  for (const large of [false, true]) {
    const newPage = () => browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    let page;
    const shot = async name => {
      await page.waitForTimeout(650);
      await page.screenshot({ path: `${dir}/393-${large ? 'large-' : ''}${name}.jpg`, quality: 91 });
    };
    const open = async (lines, course) => {
      if (page) await page.close();
      page = await newPage();
      await page.goto((process.env.BASE_URL || 'http://localhost:4173/neutrochess/') + '?debugsafe=59,34');
      await page.evaluate(({ lines, course }) => {
        localStorage.clear();
        const save = (k, data) => localStorage.setItem('neutrochess:v1:' + k, JSON.stringify({ schema: 1, rev: 1, tab: 'shot', data }));
        save('settings', { sound: false, course });
        save('courses', { lines });
      }, { lines, course });
      await page.reload();
      if (large) await page.evaluate(() => { document.documentElement.style.fontSize = '28px'; });
      await page.waitForSelector('#next-course');
    };
    const learnt = { learnt: 1, due: Date.now() + 864e5, done: 2, box: 1, at: 2, misses: 0, drills: 1 };
    await open(Object.fromEntries(courseById('kid').lines.slice(0, 6).map(l => ['kid/' + l.id, learnt])), 'kid');
    await page.locator('#next-course').scrollIntoViewIfNeeded();
    await shot('01-home');
    await page.click('#tab-courses');
    await page.locator('[data-course="kid"]').scrollIntoViewIfNeeded();
    await shot('02-list');
    await page.click('[data-course="kid"]');
    await page.waitForSelector('#courses-body .line-item');
    await shot('03-course');
    await page.locator('#courses .screen-scroll').evaluate(e => { e.scrollTop = e.scrollHeight; });
    await shot('04-lines');
    // The old build has no White King's Indian drill. Show its White Italian drill for comparison.
    for (const [name, key] of [['05-black', 'kid/classical'], ['06-white', before ? 'italian/giuoco' : 'kid/bayonet']]) {
      await open({ [key]: { ...learnt, due: 1 } }, key.split('/')[0]);
      await page.click('#next-course');
      await page.waitForFunction(() => document.body.dataset.state === 'player' && window.__nc.course()?.kind === 'drill');
      await shot(name);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
