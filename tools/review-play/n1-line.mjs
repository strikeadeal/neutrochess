// N1 variant: a stale second tab overwrites a different line of the same length (moves, not just a counter).
import assert from 'node:assert/strict';
import { webkit } from '@playwright/test';
import { startGame } from '../../test/e2e/helpers.js';
import { sq } from './h.mjs';
const url = 'http://localhost:4173/neutrochess/?debugsafe=59,34';
const browser = await webkit.launch();
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
const A = await context.newPage(), B = await context.newPage();
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.join(' '));
const ply = (p, n) => p.waitForFunction((n) => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves.length === n && document.body.dataset.state === 'player', n, { timeout: 30000 });
await A.goto(url); await startGame(A);
await A.tap(sq('e2')); await A.tap(sq('e4')); await ply(A, 2);
await B.goto(url); await B.waitForSelector('#btn-hint'); await B.waitForTimeout(800);
const before = await stored(A);
// B is suspended (as iOS does with a background tab): it hears no storage events until it comes back.
await B.evaluate(() => { window.__mute = true; addEventListener('storage', (e) => { if (window.__mute) e.stopImmediatePropagation(); }, true); });
await A.bringToFront();
await A.tap('#btn-undo'); await ply(A, 0);
await A.tap(sq('d2')); await A.tap(sq('d4')); await ply(A, 2);
const mine = await stored(A);
await B.waitForTimeout(500);
// B comes back to the foreground: the app resyncs on visibilitychange
await B.evaluate(() => { window.__mute = false; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('pageshow')); });
await B.waitForTimeout(1000);
const bShows = await B.evaluate(() => [...document.querySelectorAll('#moves .san span')].map((s) => s.textContent).join(' '));
console.log('A played', mine, '| B still shows', bShows, '| (line before undo:', before + ')');
await B.goto('about:blank');
const after = await stored(A);
console.log('stored after B leaves:', after);
await A.reload(); await A.waitForTimeout(1500);
console.log('A after reload shows:', await A.evaluate(() => [...document.querySelectorAll('#moves .san span')].map((s) => s.textContent).join(' ')));
await browser.close();
assert.equal(after, mine, 'a stale tab must not replace the game you just played with its own line');
