import { open, log, shot, URL, wait, text, visible, saved, waitState, tapMove, think, st } from './h.mjs';
import { Position } from '../../src/chess.js';
log('## Session 9: Courses: learn Italian line 1 (one deliberate off-book move), then drill it with two misses');
const { browser, context, page } = await open({ storage: 'tools/review-play/out/state-after-puzzles.json' });
await page.goto(URL); await wait(page, 1500);
log('launch with a puzzle in progress: home open?', await page.locator('#home.open').count(), 'puzzle on screen?', !!(await page.evaluate(() => window.__nc.puzzle())));
if (!(await page.locator('#home.open').count())) { await page.tap('#btn-options'); await wait(page, 400); await page.tap('#opt-home'); await page.waitForSelector('#home.open'); await wait(page, 500); }
const cs = () => page.evaluate(() => window.__nc.course());
const ready = async () => { await page.waitForFunction(() => { const c = window.__nc.course(); return c && (c.done || document.body.dataset.state === 'player'); }, null, { timeout: 20000 }); await wait(page, 350); };
await page.tap('#tab-courses'); await wait(page, 400);
log('Courses tab:', (await text(page, '#course-setup')).replace(/\n+/g, ' | ').slice(0, 300));
await shot(page, '80-courses-tab');
await page.tap('#play'); await wait(page, 1000);
let c = await cs();
log('learn started:', c.course, c.line, c.kind, 'uci', c.uci.length, 'plies; note:', c.note.slice(0, 120));
await shot(page, '81-course-learn');
let off = false, n = 0;
while (!(c = await cs()).done && n++ < 40) {
  await ready(); c = await cs(); if (c.done) break;
  const want = c.uci[c.moves.length];
  if (!off && c.moves.length >= 4) { // a sensible but different move
    off = true; const p = new Position(c.fen); for (const u of c.moves) p.make(p.moveFromUci(u));
    const alt = p.legalMoves().map((m) => p.uci(m)).find((u) => u !== want && /^[a-h][27]/.test(u) === false) || p.legalMoves().map((m) => p.uci(m)).find((u) => u !== want);
    await tapMove(page, alt); await wait(page, 600);
    log(`  learn: played ${alt} instead of ${want}: note "${(await text(page, '#course-note')).slice(0, 140)}" feedback "${(await text(page, '#feedback')).replace(/\n/g, ' ')}"`);
    await shot(page, '82-course-learn-off-book'); await wait(page, 900); continue;
  }
  await tapMove(page, want); await wait(page, 250);
}
log('learn done:', JSON.stringify({ done: c.done }), 'note:', (await text(page, '#course-note')).slice(0, 160), '| buttons next', await visible(page, '#btn-next'), 'here', await visible(page, '#btn-here'));
await shot(page, '83-course-learn-done');
await page.tap('#btn-next'); await wait(page, 1000);
c = await cs();
log('after Next:', c.kind, c.line, 'status', await text(page, '#status'));
let misses = 0; n = 0;
while (!(c = await cs()).done && n++ < 40) {
  await ready(); c = await cs(); if (c.done) break;
  const want = c.uci[c.moves.length];
  if (misses < 2 && c.moves.length >= 6) {
    const p = new Position(c.fen); for (const u of c.moves) p.make(p.moveFromUci(u));
    const alt = p.legalMoves().map((m) => p.uci(m)).filter((u) => u !== want)[misses * 3];
    await tapMove(page, alt); await wait(page, 700); misses++;
    log(`  drill miss ${misses} (${alt} for ${want}): note "${(await text(page, '#course-note')).slice(0, 140)}" feedback "${(await text(page, '#feedback')).replace(/\n/g, ' ')}"`);
    await shot(page, `84-course-drill-miss-${misses}`); await wait(page, 900); continue;
  }
  await tapMove(page, want); await wait(page, 250);
}
log('drill done: note', (await text(page, '#course-note')).slice(0, 200));
await shot(page, '85-course-drill-done');
log('progress:', JSON.stringify(await page.evaluate(() => window.__nc.courses())).slice(0, 300));
await page.tap('#btn-options'); await wait(page, 400); await page.tap('#opt-home'); await wait(page, 600);
await page.tap('#tab-courses'); await wait(page, 400);
log('Courses tab after:', (await text(page, '#course-setup')).replace(/\n+/g, ' | ').slice(0, 300), '| play', (await text(page, '#play')).replace(/\n/g, ' / '));
await context.storageState({ path: 'tools/review-play/out/state-after-course.json' });
await browser.close();
process.exit(0);
