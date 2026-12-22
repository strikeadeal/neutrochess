// Captures of a game with the coach (DECISIONS.md#coach) at 393x852 (iPhone 14 Pro) with its 59/34 pt insets, default and
// large text (28 px root), scale 2. Real positions, and what the app itself says about them. Dev-only.
//   node tools/build.mjs && node tools/serve.mjs 4275 &      (and the build before, on another port, with --before)
//   BASE_URL=http://localhost:4275/neutrochess/ node tools/coach-shots.mjs --out=review/coach/after
import * as playwright from 'playwright';
import { mkdirSync } from 'node:fs';
import { coachHistory } from '../test/fixtures/coached-games.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const before = process.argv.includes('--before'), out = arg('out', `review/coach/${before ? 'before' : 'after'}`), only = arg('only', '');
const base = process.env.BASE_URL || 'http://localhost:4275/neutrochess/';
mkdirSync(out, { recursive: true });

const K = 'neutrochess:v1:', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const settings = (extra = {}) => ({ [`${K}settings`]: env({ sound: false, ...extra }) });
// A game in progress: with the coach, or before her the same game against Marco with Move feedback on.
const game = (extra) => {
  const g = { id: 'c-shot', color: 'w', chose: 'w', fen: START, moves: [], result: null, hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, feedback: true, ...extra };
  return before ? { ...settings(), [`${K}game`]: env({ ...g, opp: 'marco' }) }
    : { ...settings({ mode: 'coach', withCoach: true }), [`${K}coach-game`]: env({ ...g, mode: 'coach', opp: 'bea', plays: 'marco', hi: 'Good to see you again.', said: {}, slips: [], stop: null }, 8) };
};
const FRIED = { color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5'] };
const LOST = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'd4b5', 'a7a6', 'b5c3', 'f8c5', 'f1c4', 'd7d6', 'a2a3', 'c6e5', 'c4b3', 'f6g4', 'd1e2', 'e5d3', 'c2d3', 'g4f2', 'h1f1', 'c8g4', 'e2f2', 'c5f2'];
const LONG = { fen: '3r1r2/ppp3k1/6np/2b2p2/2P2N2/2P2P2/PP1B3P/RN1K4 w - - 2 23', from: { by: 'fen', ply: 0 } }; // the longest comment of 4,452 (277 characters): Lichess 9orZzr8T, 23.b4

const FOCUS = { group: 'loose', habit: 'loose', in: 4, of: 10 };
const past = (name) => ({ ...settings({ withCoach: !before, oppAdded: 'marco', color: 'b' }), [`${K}coach-history`]: env(coachHistory(name)), [`${K}coach`]: env({ at: 'marco', last: { id: 'made-up-1', res: 'loss', plays: 'marco', from: 'marco' } }) });

const wait = (p, ms) => p.waitForTimeout(ms);
const sq = (p, n) => p.locator(`#squares .sq[aria-label="${n}"], #squares .sq[aria-label^="${n},"]`);
const play = async (p, a, b) => { await sq(p, a).tap(); await sq(p, b).tap(); };
const judged = async (p, ply) => { // the verdict is in and, unless she waits, so is the reply
  if (before) { await p.waitForFunction((n) => document.querySelector(`#moves .san[data-ply="${n}"] .mk`) || document.querySelectorAll('#moves .san').length > n, ply, { timeout: 60000 }); await wait(p, 2500); return; }
  await p.waitForFunction((n) => { const g = window.__nc.coach(); return g.said[n] && (g.stopped || g.moves.length > n); }, ply, { timeout: 60000 });
  await wait(p, 700);
};
const home = async (p) => { await p.click('#tab-solo'); await wait(p, 400); };
const shots = [
  ['01-choose', settings(), async (p) => { await home(p); if (!before) { await p.click('.coach-card'); await wait(p, 300); } }],
  ['02-new-player', settings(), async (p) => { await home(p); if (!before) await p.click('.coach-card'); await p.click('#play'); await wait(p, 900); }],
  ['03-good-move', game({ moves: LOST.slice(0, 10) }), async (p) => { await play(p, 'b5', 'c3'); await judged(p, 11); }],
  ['04-inaccuracy', game({ moves: ['e2e4', 'c7c5'] }), async (p) => { await play(p, 'd1', 'h5'); await judged(p, 3); }],
  ['05-blunder', game(FRIED), async (p) => { await play(p, 'h7', 'h6'); await judged(p, 8); }],
  !before && ['06-blunder-show-me', game(FRIED), async (p) => { await play(p, 'h7', 'h6'); await judged(p, 8); await p.click('#coach-show'); await wait(p, 3600); }],
  !before && ['07-blunder-why', game(FRIED), async (p) => { await play(p, 'h7', 'h6'); await judged(p, 8); await p.click('#coach-show'); await wait(p, 3600); await sq(p, 'a4').tap(); }],
  !before && ['08-another-look', game(FRIED), async (p) => { await play(p, 'h7', 'h6'); await judged(p, 8); await p.click('#coach-back'); }],
  ['09-longest', game(LONG), async (p) => { await play(p, 'b2', 'b4'); await judged(p, 1); if (!before) { await p.click('#coach-show'); await wait(p, 2700); await sq(p, 'a4').tap(); } }],
  !before && ['10-longest-more', game(LONG), async (p) => { await play(p, 'b2', 'b4'); await judged(p, 1); await p.click('#coach-show'); await wait(p, 2700); await p.click('#coach-more'); }],
  ['11-after-game', game({ moves: LOST }), async (p) => {
    if (!before) await p.waitForFunction(() => Object.keys(window.__nc.coach().said).length === 13, null, { timeout: 60000 });
    await p.click('#btn-resign'); await wait(p, 400);
    await p.locator('.sheet.open button', { hasText: /^Resign/ }).first().click();
    await p.waitForSelector('#sheet-over.open'); await wait(p, before ? 9000 : 1500);
  }],
  // What keeps coming up (DECISIONS.md#habits), on made-up histories: node tools/coach-shots.mjs --only=habits --out=review/coach-habits/after
  ...[['12-habits-computer', 'weak', []], ['13-habits-list', 'weak', ['#plate-habits']], ['14-habits-weak', 'weak', ['#play']], ['15-habits-few', 'few', ['#play']], ['16-habits-eased', 'eased', ['#play']], ['17-habits-eased-list', 'eased', ['#play', '#coach-games']]]
    .map(([name, h, taps]) => [name, past(h), async (p) => { await home(p); for (const t of taps) { if (await p.locator(t).isVisible()) await p.click(t); await wait(p, 900); } }]),
  ['18-habits-stop', { ...past('weak'), ...game({ color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3'], focus: FOCUS }) }, async (p) => { await play(p, 'd8', 'h4'); await judged(p, 4); }],
  ['19-habits-praise', game({ moves: LOST.slice(0, 10), focus: FOCUS }), async (p) => { await play(p, 'b5', 'c3'); await judged(p, 11); }],
].filter(Boolean);

const browser = await playwright[process.env.BROWSER || 'webkit'].launch();
for (const [name, seed, action] of shots) for (const large of [false, true]) {
  if (only && !name.includes(only)) continue;
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { if (/\bwaiting\b/.test(e.message)) return; /* no service worker here, so no registration */ console.log('ERROR', name, e.message); process.exitCode = 1; });
  await page.addInitScript((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, seed);
  if (large) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px !important}'; document.head.append(s); }));
  await page.goto(`${base}?debugsafe=59,34`);
  await wait(page, 1100);
  await action(page);
  await wait(page, 500);
  const file = `${out}/393-${large ? 'large-' : ''}${name}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
  await ctx.close();
  console.log(file);
}
await browser.close();
