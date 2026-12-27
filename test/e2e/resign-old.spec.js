// The release before opponents could resign (#116) opens a game won by resignation, and shows it as a win: the result was
// already one it knew, from your own resignations (DECISIONS.md#resigns, Saves).
import { test, expect } from '@playwright/test';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { savedGame, seed, waitState } from './helpers.js';

const BEFORE = '35c5552'; // main, the release before
const PORT = 4194, OLD = `http://localhost:${PORT}/neutrochess/`;
let dir, server;
test.beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'nc-before-resign-'));
  execSync(`git archive ${BEFORE} src tools | tar -x -C ${dir}`);
  execSync(`node ${join(dir, 'tools/build.mjs')}`);
  server = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { env: { ...process.env, DIST: join(dir, 'dist') }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(OLD)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  throw new Error('the older build did not start');
});
test.afterAll(() => { server?.kill(); if (dir) rmSync(dir, { recursive: true, force: true }); });

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'new', at: 0, data });
const won = (extra) => savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5', 'd1h5'], result: { result: '1-0', reason: 'resign' }, endedAt: 2, ...extra }); // as this release saves it
const live = won({ id: 'live' }), before = won({ id: 'before' }), rec = { opp: 'tomasz', res: 'win', color: 'w', plies: 3, at: 1 };
const saves = {
  [`${K}settings`]: env({ sound: false, opp: 'tomasz' }),
  [`${K}records`]: env({ games: { live: { ...rec, at: 2 }, before: rec } }),
  [`${K}history`]: env({ games: { before: { at: 1, g: before }, live: { at: 2, g: live } } }),
};

for (const [name, url] of [['the previous app', () => OLD], ['this one', () => './']]) {
  test(`${name} shows a game Tomasz resigned as your win, on the board, in Records and from the archive`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, live, saves);
    await page.goto(url());
    await waitState(page, 'over');
    if (await page.locator('#home.open').count()) await page.click('#go-records');
    else { await page.click('.actions button >> nth=0'); await page.click('#opt-records'); }
    await expect(page.locator('#records-body')).toContainText('You won · 2 moves');
    await page.locator('#records-body .past').last().click();
    await expect(page.locator('#over-title')).toHaveText('You won');
    await expect(page.locator('#over-reason')).toContainText(/resign(ed|ation)/);
    expect(errors).toEqual([]);
  });
}
