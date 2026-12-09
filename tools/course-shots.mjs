// Review screenshots for Courses (DECISIONS §32), at 393x852 (iPhone 14 Pro) with its safe-area insets: Home's card, the
// course list, a course, a learn screen, a drill, a mistake (and the help it earns), and a completed line with the
// progress it made. Chromium stills at device scale 2, played through the UI. Since §36: the longest course screen, top
// and bottom, and a course finished before its lines were added, in the list and on its own screen.
// Dev-only; output goes to review/courses/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/course-shots.mjs [--out=review/courses]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const out = arg('out', 'review/courses');
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });
const DAY = 864e5, now = Date.now();
// Some progress, so the list shows it: the Italian's main line learnt, its …d6 line due; a Caro-Kann line learnt.
const PROGRESS = env({ lines: {
  'italian/giuoco': { learnt: now - 9 * DAY, box: 2, due: now + 2 * DAY, done: now - 8 * DAY, drills: 3, misses: 1, at: now - DAY },
  'italian/d6': { learnt: now - 3 * DAY, box: 1, due: now - DAY, done: now - 3 * DAY, drills: 1, misses: 0, at: now - 2 * DAY },
  'caro/advance': { learnt: now - 5 * DAY, box: 1, due: now + DAY, done: now - 4 * DAY, drills: 1, misses: 0, at: now - 4 * DAY },
} });

// The Italian finished before §36 added three lines: its first three learnt, none due.
const FINISHED = env({ lines: Object.fromEntries(['giuoco', 'd6', 'two-knights'].map((l) => [`italian/${l}`, { learnt: now - 20 * DAY, box: 3, due: now + 6 * DAY, done: now - 20 * DAY, drills: 4, misses: 0, at: now - 2 * DAY }])) });

const wait = (p, ms = 500) => p.waitForTimeout(ms);
const tap = (p, n) => p.locator(`#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`).click();
const cs = (p) => p.evaluate(() => window.__nc.course());
async function playRight(p, n = Infinity) { // your moves from the line, n of them
  for (let i = 0; i < n; i++) {
    await p.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state));
    const c = await cs(p);
    if (c.done) return;
    const u = c.uci[c.moves.length];
    await tap(p, u.slice(0, 2)); await tap(p, u.slice(2, 4));
    await wait(p, 120);
  }
}
const toCourse = async (p, id) => { await p.click('#tab-courses'); await wait(p, 300); await p.click(`[data-course="${id}"]`); await wait(p, 200); };

// [file, action]
const SHOTS = [
  ['01-home-card', async () => {}],
  ['02-course-list', async (p) => { await p.click('#tab-courses'); await wait(p, 400); }], // §34: the list is Home's Courses tab
  ['03-course', async (p) => { await toCourse(p, 'italian'); }],
  ['04-learn', async (p) => { await toCourse(p, 'caro'); await p.click('#courses [data-line="classical"]'); await wait(p, 900); await playRight(p, 3); await wait(p, 900); }],
  ['05-drill', async (p) => { await toCourse(p, 'italian'); await p.click('#courses-play'); await wait(p, 600); await playRight(p, 4); await wait(p, 900); }],
  ['06-mistake', async (p) => {
    await toCourse(p, 'italian'); await p.click('#courses-play'); await wait(p, 600); await playRight(p, 4); await wait(p, 700);
    await tap(p, 'd2'); await tap(p, 'd3'); await wait(p, 350); // d3, not the line's d4
  }],
  ['07-mistake-help', async (p) => {
    await toCourse(p, 'italian'); await p.click('#courses-play'); await wait(p, 600); await playRight(p, 4); await wait(p, 700);
    await tap(p, 'd2'); await tap(p, 'd3'); await wait(p, 1500); await tap(p, 'b1'); await tap(p, 'a3'); await wait(p, 1500); // a second miss: the move is drawn
  }],
  ['08-complete', async (p) => { await toCourse(p, 'italian'); await p.click('#courses-play'); await wait(p, 600); await playRight(p); await wait(p, 900); }],
  // The two courses added later (§35): each course, and a moment of Learn.
  ['10-scotch', async (p) => { await toCourse(p, 'scotch'); }],
  ['11-scotch-learn', async (p) => { await toCourse(p, 'scotch'); await p.click('#courses [data-line="dxc3"]'); await wait(p, 900); await playRight(p, 5); await wait(p, 900); }], // before 6.Bxf7+
  ['12-kid', async (p) => { await toCourse(p, 'kid'); }],
  ['13-kid-learn', async (p) => { await toCourse(p, 'kid'); await p.click('#courses [data-line="classical"]'); await wait(p, 900); await playRight(p, 9); await wait(p, 900); }], // before 10…f5
  // §36: the longest course screen (the Nimzo-Indian's, six lines and the longest description), top and bottom; and the
  // Italian finished before its three new lines, in the list and on its screen. [file, action, progress]
  ['14-longest', async (p) => { await toCourse(p, 'nimzo'); }],
  ['15-longest-end', async (p) => { await toCourse(p, 'nimzo'); await p.evaluate(() => { const b = document.getElementById('courses-body'); b.scrollTop = b.scrollHeight; }); await wait(p, 300); }],
  ['16-finished-list', async (p) => { await p.click('#tab-courses'); await wait(p, 400); }, FINISHED],
  ['17-finished-course', async (p) => { await toCourse(p, 'italian'); }, FINISHED],
  ['09-progress', async (p) => { await toCourse(p, 'italian'); await p.click('#courses-play'); await wait(p, 600); await playRight(p); await wait(p, 700); await p.click('#btn-next'); await wait(p, 900); }],
];

const browser = await chromium.launch();
const only = arg('only', '');
for (const [name, act, progress = PROGRESS] of SHOTS) {
  if (only && !name.includes(only)) continue;
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(([s, pr]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem('neutrochess:v1:settings', s); localStorage.setItem('neutrochess:v1:courses', pr); }, [env({ sound: false, mode: 'puzzle' }), progress]);
  await page.goto(`${base}?debugsafe=59,34`);
  await wait(page, 900);
  await act(page);
  await page.screenshot({ path: `${out}/393-${name}.jpg`, type: 'jpeg', quality: 82 });
  await ctx.close();
  console.log(name);
}
await browser.close();
