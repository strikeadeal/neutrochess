// Dev-only (not shipped, not run in CI): play the computer opponents by hand through the real app, several games at once.
// It keeps the pages open and taps the moves it's given; no engine chooses or checks them. Every reply is timed.
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/play-by-hand.mjs <out dir> &                  WebKit by default; BROWSER=chromium
//   curl -s localhost:4190 -d 'new a pip w'                  start game "a" against Pip as White (Ines and Emil: Story)
//   curl -s localhost:4190 -d 'from b femi b start e2e4 e7e5'   a game already under way: FEN (_ for spaces) or start, then its moves
//   curl -s localhost:4190 -d 'a e4 Nf3 Bc4'                 moves in SAN. The rest of a queue is dropped when a reply
//                                                            captures, checks or makes the next move illegal; "Bxf7!!" forces it
//   curl -s localhost:4190 -d 'note a The position stays as I felt it'      a note with the position, before any engine check
//   curl -s localhost:4190 -d 'resign a' | 'show a' | 'shot a name'
// One command per line. Writes <out dir>/games.jsonl (a line per finished game) and notes.jsonl.
import { webkit, chromium } from 'playwright';
import { createServer } from 'node:http';
import { appendFileSync, mkdirSync } from 'node:fs';
import { Position, START_FEN } from '../src/chess.js';
import { OPPONENTS, STORY_CAST } from '../src/opponents.js';
import { RUNGS } from '../src/story.js';

const out = process.argv[2] || '.', base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });
const browser = await (process.env.BROWSER === 'chromium' ? chromium : webkit).launch();
const games = {};
const env = (data) => JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data });

async function start(id, opp, color, from) {
  const o = [...OPPONENTS, ...STORY_CAST].find((x) => x.id === opp), story = STORY_CAST.includes(o);
  if (!o) return `no opponent ${opp}`;
  await games[id]?.ctx.close();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(), i = RUNGS.findIndex((r) => r.id === opp);
  const seed = { settings: { sound: false, mode: story ? 'story' : 'solo' } };
  if (story) seed.story = { beaten: Object.fromEntries(RUNGS.slice(0, i).map((r) => [r.id, { at: 1, gid: 'seed', ladder: RUNGS.length }])), seen: { prologue: 1, [`onward:${RUNGS[i - 1].id}`]: 1, [`ch:${RUNGS[i].ch}`]: 1 }, last: color === 'w' ? 'b' : 'w' };
  if (from) seed.game = { id: `seed-${id}-${Date.now()}`, opp, color, chose: color, fen: from.fen, moves: from.moves, result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false, evalBar: false, takebacks: true };
  await page.addInitScript(`if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); ${Object.entries(seed).map(([k, v]) => `localStorage.setItem('neutrochess:v1:${k}', ${JSON.stringify(env(v))});`).join('')} }`);
  await page.goto(base);
  if (!from) await page.waitForSelector('#home.open');
  if (from) { /* the app opens straight back into the game */ }
  else if (story) {
    await page.click('#tab-story'); await page.click('#play');
    for (;;) { await page.waitForSelector('#story-scene.open'); await page.waitForTimeout(350); const go = (await page.textContent('#beat-next')).startsWith('Play'); await page.click('#beat-next'); if (go) break; }
  } else {
    await page.click('#tab-solo');
    await page.click(`.opp-card[data-opp="${opp}"]`);
    await page.locator('#color-pick button', { hasText: color === 'w' ? 'White' : 'Black' }).click();
    await page.click('#play');
  }
  const g = games[id] = { id, opp, color, story, ctx, page, times: {}, key: `neutrochess:v1:${story ? 'story-game' : 'game'}` };
  await page.waitForFunction((k) => localStorage.getItem(k), g.key);
  await settle(g);
  return `${show(g)}`;
}
const stored = async (g) => JSON.parse(await g.page.evaluate((k) => localStorage.getItem(k), g.key)).data;
// Wait for your turn (or the end); note how long the reply took from the moment your move was on the board.
async function settle(g) {
  const t = await g.page.evaluate((key) => new Promise((done) => {
    const n = () => JSON.parse(localStorage.getItem(key)).data.moves.length, n0 = n(), t0 = performance.now();
    let t1 = null;
    const tick = () => {
      if (t1 === null && n() > n0) t1 = performance.now() - t0;
      if (['player', 'over'].includes(document.body.dataset.state)) done(t1); else setTimeout(tick, 8);
    };
    tick();
  }), g.key);
  g.data = await stored(g);
  if (t !== null) g.times[g.data.moves.length - 1] = Math.round(t);
  g.pos = new Position(g.data.fen); g.sans = [];
  for (const u of g.data.moves) { const m = g.pos.moveFromUci(u); g.sans.push(g.pos.san(m)); g.pos.make(m); }
  g.bubble = await g.page.evaluate(() => (document.querySelector('#bubble') || document.querySelector('.bubble'))?.textContent || '');
}
async function tap(g, name) {
  const p = await g.page.evaluate((n) => { const s = window.__nc.squareGeometry().find((x) => x.name === n); return s.aim || { x: s.cx, y: s.cy }; }, name);
  await g.page.touchscreen.tap(p.x, p.y);
}
async function move(g, san) {
  const m = g.pos.moveFromSan(san) || g.pos.moveFromUci(san);
  if (!m) return false;
  const uci = g.pos.uci(m), n = g.data.moves.length;
  await tap(g, uci.slice(0, 2)); await g.page.waitForTimeout(30); await tap(g, uci.slice(2, 4));
  if (uci[4]) { await g.page.waitForSelector('#promo.open'); await g.page.click(`#promo button[data-pr="${{ n: 2, b: 3, r: 4, q: 5 }[uci[4]]}"]`); }
  await g.page.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k)).data.moves.length > n, [g.key, n], { timeout: 8000, polling: 5 });
  await settle(g);
  return true;
}
function board(pos) {
  const rows = [];
  for (let r = 7; r >= 0; r--) { let s = `${r + 1} `; for (let f = 0; f < 8; f++) { const p = pos.board[r * 16 + f]; s += (p ? (p >> 3 ? '.pnbrqk' : '.PNBRQK')[p & 7] : '·') + ' '; } rows.push(s); }
  return [...rows, '  a b c d e f g h'].join('\n');
}
function show(g, from = Math.max(0, g.sans.length - 2)) {
  const list = g.sans.slice(from).map((s, i) => { const k = from + i; return `${k % 2 ? (i ? '' : `${(k >> 1) + 1}…`) : `${(k >> 1) + 1}.`}${s}${g.times[k] ? `(${g.times[k]}ms)` : ''}`; }).join(' ');
  const r = g.data.result;
  return `== ${g.id} ${g.opp}, I'm ${g.color === 'w' ? 'White' : 'black'}: ${list}${r ? `  *** ${r.result} ${r.reason} "${g.bubble}"` : ''}\n${board(g.pos)}`;
}
function finish(g) {
  if (g.saved || !g.data.result) return;
  g.saved = true;
  appendFileSync(`${out}/games.jsonl`, JSON.stringify({ id: g.id, opp: g.opp, color: g.color, story: g.story, moves: g.data.moves, sans: g.sans, times: g.times, result: g.data.result, said: g.bubble }) + '\n');
}
async function run(line) {
  const [a, b, ...rest] = line.trim().split(/\s+/);
  if (a === 'new') return start(b, rest[0], rest[1] || 'w');
  if (a === 'from') return start(b, rest[0], rest[1], { fen: rest[2] === 'start' ? START_FEN : rest[2].replace(/_/g, ' '), moves: rest.slice(3) });
  const g = games[['show', 'note', 'resign', 'shot'].includes(a) ? b : a];
  if (!g) return `no game in "${line}"`;
  if (a === 'show') return show(g, 0);
  if (a === 'shot') { await g.page.screenshot({ path: `${out}/${rest[0]}.jpg`, type: 'jpeg', quality: 85 }); return `shot ${rest[0]}`; }
  if (a === 'note') { appendFileSync(`${out}/notes.jsonl`, JSON.stringify({ game: g.id, opp: g.opp, color: g.color, ply: g.data.moves.length, last: g.sans.slice(-4), fen: g.pos.fen(), note: rest.join(' ') }) + '\n'); return 'noted'; }
  if (a === 'resign') { await g.page.click('#btn-resign'); await g.page.click('#resign-confirm'); await g.page.waitForTimeout(400); await settle(g); finish(g); return show(g); }
  const from = g.sans.length;
  let dropped = '';
  const queue = [b, ...rest].filter(Boolean);
  for (let i = 0; i < queue.length; i++) {
    const force = queue[i].endsWith('!!');
    if (i && !force && /[x+]/.test(g.sans.at(-1))) { dropped = ` [stopped before ${queue.slice(i).join(' ')}]`; break; }
    if (g.data.result) break;
    if (!await move(g, queue[i].replace(/!!$/, ''))) { dropped = ` [illegal: ${queue.slice(i).join(' ')}]`; break; }
  }
  finish(g);
  return show(g, Math.min(from, g.sans.length)) + dropped;
}
// Lines for the same game run in order, different games side by side.
createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d)).on('end', async () => {
    const lines = body.split('\n').filter((l) => l.trim()), by = {};
    lines.forEach((l, i) => { const w = l.trim().split(/\s+/); (by[['new', 'from', 'show', 'note', 'resign', 'shot'].includes(w[0]) ? w[1] : w[0]] ||= []).push(i); });
    const r = [];
    await Promise.all(Object.values(by).map(async (ix) => { for (const i of ix) r[i] = await run(lines[i]).catch((e) => `ERROR ${lines[i]}: ${e.message.split('\n')[0]}`); }));
    res.end(r.filter((x) => x !== 'noted').join('\n') + '\n');
  });
}).listen(+process.env.PORT || 4190, () => console.log('ready'));
