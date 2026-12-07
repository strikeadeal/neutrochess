// A game from a set position (DECISIONS §26) against the release before it, built from its commit and served beside this
// one, as story-old.spec.js does for Story. Its saves carry one new field, `from`, which older code doesn't know: it must
// load and play the game (a FEN start has been supported since the first schema), and keep `from` when it saves.
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, move, waitState, moves } from './helpers.js';

const BEFORE_FROM = '0e41679'; // main, the release before Play here and import
const PORT = 4175, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;

test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-from-'));
  execSync(`git archive ${BEFORE_FROM} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });

for (const [by, fen, history] of [
  ['pgn', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']],
  ['fen', 'r3k2r/ppp2ppp/2n5/3qp3/8/2N5/PPP2PPP/R2QK2R w KQkq - 3 9', []],
]) {
  test(`the release before plays a game from a set position (${by}) and keeps where it started`, async ({ page }) => {
    const g = savedGame({ opp: 'rosa', fen, moves: history, from: { by, ply: history.length } });
    await page.addInitScript((keys) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v);
    }, { 'neutrochess:v1:game': env(g), 'neutrochess:v1:settings': env({ sound: false }) });
    await page.goto(OLD);
    await waitState(page, 'player');
    await expect(page.locator('#opp-name')).toHaveText('Rosa');
    expect(await moves(page)).toHaveLength(history.length);
    await move(page, 'e1', 'g1'); // castles: the rights came with the position
    await waitState(page, 'player');
    const s = JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:game'))).data;
    expect(s.id).toBe(g.id);
    expect(s.fen).toBe(fen);
    expect(s.moves.slice(0, history.length + 1)).toEqual([...history, 'e1g1']);
    expect(s.from).toEqual({ by, ply: history.length }); // kept for the release after: Undo still stops there, and it isn't recorded
  });
}
