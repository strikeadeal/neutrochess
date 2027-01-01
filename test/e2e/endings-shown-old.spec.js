// The release before the plan and the example (#122) goes on with an ending closed while they were on the board: the same
// game, without them. What it saves opens here at the same move (DECISIONS.md#endings, Saves).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed, move } from './helpers.js';

const BEFORE_SHOWN = '21fa7b7'; // main, the release before the plan and the example
const PORT = 4197, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-shown-'));
  execSync(`git archive ${BEFORE_SHOWN} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'new', at: 0, data });
const ending = (cs, moves = []) => env(savedGame({ mode: 'course', opp: undefined, fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', moves,
  cs: { course: 'endings', line: 'rook', kind: 'learn', ending: 'mate', queue: [], help: 0, play: null, missed: false, done: false, fb: null, back: 0, ...cs } }), 9);
const DONE = env({ lines: { 'endings/lead': { learnt: 1, box: 1, due: 9e12, done: 2, drills: 1, misses: 0, at: 2 } } });
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), K + key);
const mine = (page) => page.waitForFunction(() => { const c = window.__nc.course(); return c && !c.back && document.body.dataset.state === 'player'; }, null, { timeout: 30000 });
const open = async (browser, url, course) => {
  const page = await (await browser.newContext({ viewport: { width: 393, height: 852 } })).newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await seed(page, null, { [`${K}settings`]: env({ sound: false, mode: 'course', course: 'endings' }), [`${K}course`]: course, [`${K}courses`]: DONE });
  await page.goto(url);
  return page;
};

test('the release before the plan and the example plays on from an ending closed in the middle of them, and this one from what it saves', async ({ browser }) => {
  for (const [cs, moves] of [[{ show: 9 }, []], [{ show: 3, fb: { san: 'Kd1', ok: true, idle: 'Kd1' } }, ['a1a4', 'e5d5', 'e1d1', 'd5e5']]]) {
    const old = await open(browser, OLD, ending(cs, moves));
    await mine(old);
    expect((await old.evaluate(() => window.__nc.course())).moves).toEqual(moves);
    await move(old, ...(moves.length ? ['d1', 'd2'] : ['a1', 'a4']));
    await mine(old);
    const saved = await raw(old, 'course'), n = moves.length + 2;
    expect(JSON.parse(saved).data.moves).toHaveLength(n);
    expect(await raw(old, 'courses')).toBe(DONE);
    expect(old.errors).toEqual([]);

    const now = await open(browser, './', saved);
    await expect(now.locator('#opp-name')).toContainText('King and rook');
    expect((await now.evaluate(() => window.__nc.course())).moves).toHaveLength(n);
    expect(now.errors).toEqual([]);
    await old.context().close(); await now.context().close();
  }
});
