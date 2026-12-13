// N2 re-test and "accept an update mid-game": real service worker, staged release on a mutable copy of dist.
import { webkit } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { sq, log, shot, wait, text } from './h.mjs';
const ROOT = 'http://localhost:4291/neutrochess/', url = ROOT + '?debugsafe=59,34';
const files = ['sw.js', 'app.js'].map((n) => ({ path: `tools/review-play/out/dist-upd/${n}`, orig: readFileSync(`tools/review-play/out/dist-upd/${n}`, 'utf8') }));
const OLD = /const VERSION = '([0-9a-f]+)'/.exec(files[1].orig)[1];
const stage = (v) => { for (const f of files) writeFileSync(f.path, f.orig.replaceAll(OLD, v)); };
const restore = () => { for (const f of files) writeFileSync(f.path, f.orig); };
const mark = (p) => p.evaluate(() => { window.__alive = 1; });
const alive = (p) => p.evaluate(() => window.__alive === 1).catch(() => 'gone');
const ver = (p) => p.locator('#about-version').textContent();
const controlled = (p) => p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 });
restore();
const browser = await webkit.launch();
try {
  // --- Scenario U: one client, a game in progress, an update arrives, then the player accepts it from Options.
  log('## Session 10a: one client, update arrives mid-game; then accepted from Options');
  let ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  let A = await ctx.newPage();
  await A.goto(url); await controlled(A); await A.waitForTimeout(3500);
  await A.tap('#tab-solo'); await A.tap('#play'); await A.waitForFunction(() => document.body.dataset.state === 'player');
  await A.tap(sq('e2')); await A.tap(sq('e4')); await A.waitForFunction(() => document.body.dataset.state === 'player' && JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length === 2, null, { timeout: 30000 });
  await A.tap('#btn-plan'); await A.tap(sq('d4')); await A.tap(sq('f7'));
  await mark(A);
  stage('feedc0de01');
  await A.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await A.waitForTimeout(6000);
  log('update staged mid-game: A still the same document?', await alive(A), '| version', await ver(A), '| update dot shown', await A.locator('#update-dot').isVisible(), '| plan pressed', await A.getAttribute('#btn-plan', 'aria-pressed'));
  await A.tap('#btn-options'); await A.waitForTimeout(500);
  log('Options update row:', (await text(A, '#opt-update')).replace(/\n/g, ' / '));
  await shot(A, '90-update-ready-in-options');
  const t = Date.now();
  await A.tap('#opt-update');
  await A.waitForFunction(() => !window.__alive, null, { timeout: 20000 }).catch(() => {});
  await A.waitForSelector('#squares .sq', { timeout: 20000 }); await A.waitForTimeout(1500);
  log('accepted: reloaded in', Date.now() - t, 'ms; version', await ver(A), '| state', await A.evaluate(() => document.body.dataset.state), '| plies', await A.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length), '| plan pressed', await A.getAttribute('#btn-plan', 'aria-pressed'), '| marks', await A.locator('#squares .sq.marked, #squares [class*=mark]').count());
  await shot(A, '91-after-accepting-update');
  await ctx.close(); restore();

  // --- Scenario N2: two clients. B idles at Home; A is in a Story game with Plan on. Then B checks for the update.
  log('## Session 10b: N2: an idle Home tab lets a waiting update reload a live Story game in another tab');
  ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  A = await ctx.newPage();
  await A.goto(url); await controlled(A); await A.waitForTimeout(3500);
  const B = await ctx.newPage(); await B.goto(url); await controlled(B); await B.waitForSelector('#home.open');
  await A.bringToFront();
  await A.tap('#tab-story'); await A.tap('#play');
  for (let k = 0; k < 10; k++) { await A.waitForSelector('#story-scene.open'); await A.waitForTimeout(350); const nx = await A.textContent('#beat-next'); await A.tap('#beat-next'); if (/^Play/.test(nx)) break; }
  await A.waitForFunction(() => window.__nc.story().game && document.body.dataset.state === 'player', null, { timeout: 20000 });
  await A.tap(sq('e2')); await A.tap(sq('e4'));
  await A.waitForFunction(() => window.__nc.story().game.moves === 2 && document.body.dataset.state === 'player', null, { timeout: 30000 });
  await A.tap('#btn-plan'); await A.tap(sq('d4'));
  await mark(A);
  const before = { ver: await ver(A), plan: await A.getAttribute('#btn-plan', 'aria-pressed') };
  await shot(A, '92-n2-before');
  stage('feedc0de02');
  await B.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await A.waitForTimeout(8000);
  const after = { alive: await alive(A), ver: await ver(A), plan: await A.getAttribute('#btn-plan', 'aria-pressed'), plies: await A.evaluate(() => window.__nc.story().game?.moves) };
  log('N2 before', JSON.stringify(before), '| after', JSON.stringify(after));
  await shot(A, '93-n2-after');
} finally { restore(); await browser.close(); }
