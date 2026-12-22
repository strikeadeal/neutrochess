// The coach's first release (#109) opens a game that carries what you're working on: it plays on, shows the same words and
// keeps the two fields it doesn't know, so this release picks them up again (DECISIONS.md#habits, Saves).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed } from './helpers.js';

const BEFORE_HABITS = '4911206'; // main, the release before habits
const PORT = 4194, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-habits-'));
  execSync(`git archive ${BEFORE_HABITS} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'new', at: 0, data });
const FOCUS = { group: 'loose', habit: 'loose', in: 4, of: 10 }, HINT = 'This is what we’re working on. Look at what can take your queen on h4.';
const note = { ply: 4, fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', uci: 'd8h4', san: 'Qh4', kind: 'blunder', before: -30, now: 1000, sort: 'reason', how: 'take', habit: 'loose', why: 'My knight can take your queen on h4 for nothing.', better: '', hint: HINT, line: { after: true, moves: ['f3h4'] }, arrows: [] };
const settings = { [`${K}settings`]: env({ sound: false, mode: 'coach', withCoach: true }) };
const game = savedGame({ mode: 'coach', opp: 'bea', plays: 'marco', color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3', 'd8h4'], feedback: true, hi: 'Hello.', said: { 4: note }, slips: [], stop: 4, focus: FOCUS, eased: 'trade' });
const stored = (page) => page.evaluate((k) => localStorage.getItem(k), `${K}coach-game`);

test('the release before plays on with a game that has a focus, and keeps it for this one', async ({ page, browser }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page, null, { ...settings, [`${K}coach-game`]: env(game, 8) });
  await page.goto(OLD);
  await expect(page.locator('#coach-text')).toHaveText(HINT);
  await page.click('#coach-go');
  await expect.poll(async () => JSON.parse(await stored(page)).data.moves.length, { timeout: 30000 }).toBeGreaterThan(4); // she has replied
  const raw = await stored(page), { focus, eased } = JSON.parse(raw).data;
  expect([focus, eased]).toEqual([FOCUS, 'trade']);
  expect(errors).toEqual([]);

  const now = await (await browser.newContext()).newPage();
  await seed(now, null, { ...settings, [`${K}coach-game`]: raw });
  await now.goto('./');
  await now.click('#coach-more');
  await expect(now.locator('#coach-body')).toContainText('In 4 of the 10 games before this one, you left something that could be won.');
  await now.context().close();
});
