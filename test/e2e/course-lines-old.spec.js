// Lines added to the courses (DECISIONS §36) against older code: the release before them, built from its commit and
// served beside this one, meets the saves this release writes. Progress names lines it doesn't have, and a drill in
// progress is on one of them. It must resume that drill from the moves the save holds, show its own courses as before,
// and keep every progress entry it doesn't know when it writes. CI checks out the full history (fetch-depth: 0).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { START } from './helpers.js';
import { courseById, lineById, readLine } from '../../src/course.js';

const BEFORE_LINES = 'de67eaa'; // main, the release before the added lines
const PORT = 4176, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-lines-'));
  execSync(`git archive ${BEFORE_LINES} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const env = (data) => JSON.stringify({ schema: 1, rev: 3, tab: 'new', at: 0, data });
const it = courseById('italian'), NA5 = readLine(it, lineById(it, 'na5')).uci; // an added line, as this release saves it
const DAY = 864e5, now = Date.now(), done = (box) => ({ learnt: now - 9 * DAY, box, due: now + 5 * DAY, done: now - 8 * DAY, drills: box, misses: 0, at: now - DAY });
const PROGRESS = { lines: { 'italian/giuoco': done(2), 'italian/d6': done(1), 'italian/two-knights': done(1), 'italian/petrov': done(1), 'scotch/ne4': { learnt: now - DAY, box: 0, due: now - DAY, done: 0, drills: 0, misses: 0, at: now - DAY } } };
// A drill of the added Giuoco line, partway through, with the old Giuoco still to come.
const DRILL = { id: 'cs-new', mode: 'course', color: 'w', fen: START, moves: NA5.slice(0, 18), result: null, hints: 0, undos: 0, startedAt: now - 60000, endedAt: null,
  cs: { course: 'italian', line: 'na5', kind: 'drill', uci: NA5, queue: ['giuoco'], help: 0, missed: false, done: false, fb: null } };

test('the release before the added lines resumes a drill of one, keeps progress it doesn\'t know, and shows its own courses as before', async ({ page }) => {
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    for (const [key, v] of Object.entries(k)) localStorage.setItem(key, v);
  }, { 'neutrochess:v1:courses': env(PROGRESS), 'neutrochess:v1:course': env(DRILL), 'neutrochess:v1:settings': env({ sound: false, mode: 'course', course: 'italian' }) });
  await page.goto(OLD);
  const cs = () => page.evaluate(() => window.__nc.course());
  await expect.poll(async () => (await cs())?.moves.length).toBe(18); // the drill, where it was
  expect(await cs()).toMatchObject({ course: 'italian', line: 'na5', kind: 'drill', queue: ['giuoco'] });
  for (;;) { // play it out from the moves the save holds
    await page.waitForFunction(() => ['player', 'over'].includes(document.body.dataset.state));
    const c = await cs();
    if (c.done) break;
    const u = c.uci[c.moves.length];
    for (const s of [u.slice(0, 2), u.slice(2, 4)]) await page.locator(`#squares .sq[aria-label="${s}"], #squares .sq[aria-label^="${s},"]`).click();
    await expect.poll(async () => (await cs()).moves.length).toBeGreaterThan(c.moves.length);
  }
  const p = JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:courses'))).data.lines;
  expect(p['italian/na5']).toMatchObject({ box: 1, drills: 1, misses: 0 }); // recorded under the line's own key
  for (const k of Object.keys(PROGRESS.lines)) expect(p[k], k).toEqual(PROGRESS.lines[k]); // the rest as they were
  await page.click('#btn-next'); // the old line in the queue is one it has
  await expect.poll(async () => (await cs())?.line).toBe('giuoco');

  await page.click('#btn-options'); await page.click('#opt-home');
  await page.click('#tab-courses');
  await expect(page.locator('[data-course="italian"] .cr-prog')).toHaveText('Complete'); // its own three lines are learnt
  await expect(page.locator('[data-course="scotch"] .cr-prog')).toHaveText('3 lines · not started'); // an added line's entry is ignored
  await page.click('[data-course="italian"]');
  await expect(page.locator('#courses-body .line-item')).toHaveCount(3);
});
