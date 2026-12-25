// Dev-only: is the setting the engine is asked for always the one named on screen? (lead 8)
//   node tools/build.mjs && node tools/serve.mjs 4175 &     then     node review/2026-12-strength/labels.mjs
// Every opponent in Computer, Story and Bea's games, new or resumed, then again after a reload. Reads the badge at the table and
// the request the app sends its engine. Also Bea's own start screen, for My level, Easier and Harder, and after a win and a loss.
import { chromium } from 'playwright';
import { OPPONENTS, STORY_CAST, ratingText } from '../../src/opponents.js';
import { RUNGS } from '../../src/story.js';

const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/', K = 'neutrochess:v1:', CAST = [...OPPONENTS, ...STORY_CAST];
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const browser = await chromium.launch(), rows = [];
let bad = 0;
async function open(data) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }), page = await ctx.newPage();
  await page.addInitScript((d) => { window.__asks = []; if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, data);
  await page.goto(base);
  return page;
}
// You play Black from the start position, so the opponent is asked for a move at once.
const saved = (extra) => ({ id: 'g1', color: 'b', chose: 'b', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: [], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false, ...extra });
async function look(page, what, o, style) {
  const ask = await page.waitForFunction(() => window.__asks.find((a) => 'level' in a.opts), null, { timeout: 20000 }).then((h) => h.jsonValue());
  const name = await page.textContent('#opp-name'), badge = await page.textContent('#opp-rating');
  const ok = String(ask.opts.level) === String(o.level) && badge.includes(ratingText(o, '')) && JSON.stringify(ask.opts.style ?? null) === JSON.stringify(style ?? null) && (name === o.name || badge.includes(`Plays like ${o.name}`));
  if (!ok) bad++;
  rows.push(`${ok ? 'match' : 'WRONG'}  ${what}: "${name}, ${badge.trim()}", engine asked for level ${ask.opts.level}${ask.opts.style ? ` with style ${ask.opts.style.aggression}` : ''}`);
}
async function twice(data, what, o, style) { const p = await open(data); await look(p, what, o, style); await p.reload(); if (!(await p.evaluate(() => document.body.dataset.state === 'player'))) await look(p, what + ', reopened', o, style).catch(() => rows.push(`-      ${what}, reopened: it had already moved`)); await p.context().close(); }
const settings = (mode) => ({ [K + 'settings']: env({ sound: false, mode, withCoach: mode === 'coach' }) });
for (const o of OPPONENTS) await twice({ ...settings('solo'), [K + 'game']: env(saved({ opp: o.id }), ['femi', 'margit', 'joon'].includes(o.id) ? 4 : 1) }, 'Computer', o, o.style);
for (const [i, r] of RUNGS.entries()) { const o = CAST.find((c) => c.id === r.id); await twice({ ...settings('story'), [K + 'story']: env({ beaten: Object.fromEntries(RUNGS.slice(0, i).map((x) => [x.id, { at: 1, gid: 'x', ladder: 13 }])), seen: { prologue: 1 }, last: 'w' }), [K + 'story-game']: env(saved({ mode: 'story', opp: r.id }), ['femi', 'margit', 'joon'].includes(o.id) ? 5 : 3) }, 'Story', o, o.style); }
for (const o of OPPONENTS.slice(0, 10)) await twice({ ...settings('coach'), [K + 'coach-game']: env(saved({ mode: 'coach', opp: 'bea', plays: o.id, feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null }), 8) }, 'Bea', o);
// Bea from her start screen: what it promises against what she's then asked for.
for (const [what, at, last] of [['no history', null, null], ['after a win as Tomasz', 'femi', { id: 'x', res: 'win', plays: 'tomasz', from: 'tomasz' }], ['after a loss as Tomasz', 'priya', { id: 'x', res: 'loss', plays: 'tomasz', from: 'tomasz' }]])
  for (const pick of ['Easier', 'My level', 'Harder']) {
    const p = await open({ ...settings('solo'), ...(at && { [K + 'coach']: env({ at, last }) }) });
    await p.click('#tab-solo'); await p.click('[data-opp="bea"]'); await p.locator('#coach-pick button', { hasText: pick }).click();
    await p.locator('#color-pick button', { hasText: 'Black' }).click();
    const promised = await p.textContent('#plate-level'); await p.click('#play');
    const o = OPPONENTS.find((x) => promised.includes(`Plays like ${x.name} · ${x.rating}`));
    await look(p, `Bea, ${what}, ${pick}: start screen says "${promised}"`, o); await p.context().close();
  }
console.log(rows.join('\n') + `\n${rows.filter((r) => r.startsWith('match')).length} match, ${bad} wrong`);
await browser.close();
process.exit(bad ? 1 : 0);
