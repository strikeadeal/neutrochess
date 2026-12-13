import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st, playOut } from './h.mjs';
import { Position } from '../../src/chess.js';
log('## Session 4b: relaunch after the Ofori game; review re-run time; Try again wrong + right; Play here');
const { browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-ofori.json' });
const t0 = Date.now();
await page.goto(URL); await page.waitForSelector('#home.open');
log('relaunch with a finished game: Home open (', Date.now() - t0, 'ms ). Home:', (await text(page, '#home-hub')).replace(/\n+/g, ' | ').slice(0, 250));
await shot(page, '36-home-after-finished-game');
// The featured card: does it offer the finished game?
await page.tap('#home-feature'); await wait(page, 1000);
log('tapped the featured card: state', await st(page), 'home open?', await page.locator('#home.open').count(), 'sheet-over?', await page.locator('#sheet-over.open').count(), 'confirm sheet?', await page.locator('#sheet-abandon.open').count());
await shot(page, '37-after-featured-tap');
await browser.close();
process.exit(0);
