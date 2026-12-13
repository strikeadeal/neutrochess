// Review harness (dev-only): Playwright WebKit at 393x852, iPhone 14 Pro insets (59/34 via ?debugsafe), touch taps.
// "My" moves are chosen by the app's own Stockfish wasm in Node (tools/sf-node.mjs) at a chosen level, then made by
// tapping squares on screen. State is read from localStorage (what the app saved) or window.__nc (read-only use).
import { webkit, chromium } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { nodeEngine } from '../sf-node.mjs';

export const BASE = process.env.BASE_URL || 'http://localhost:4173/neutrochess/';
export const URL = BASE + '?debugsafe=59,34';
export const SHOTS = 'review/2026-12-play';
const LOG = process.env.LOG || 'tools/review-play/out/log.md';
mkdirSync(SHOTS, { recursive: true }); mkdirSync('tools/review-play/out', { recursive: true });
export const log = (...a) => { const l = `${new Date().toISOString().slice(11, 19)} ${a.join(' ')}`; console.log(l); appendFileSync(LOG, l + '\n'); };

export async function open({ engine = 'webkit', reduced = false, large = false, scale = 2, storage, offline = false, sw = 'allow' } = {}) {
  const browser = await (engine === 'webkit' ? webkit : chromium).launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: scale, isMobile: engine === 'webkit', hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference', serviceWorkers: sw, storageState: storage });
  if (large) await context.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }); });
  const page = await context.newPage();
  watch(page);
  return { browser, context, page };
}
export const errors = [];
export function watch(page) { page.on('pageerror', (e) => { errors.push(e.message); log('PAGEERROR', e.message); }); page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); log('CONSOLE', m.text().slice(0, 200)); } }); }

let n = 0;
export async function shot(page, name, full = false) { const f = `${SHOTS}/${name}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 78, fullPage: full }); log(`  [shot] ${f}`); return f; }

export const sq = (name) => `#squares .sq[aria-label="${name}"], #squares .sq[aria-label^="${name},"]`;
export const st = (page) => page.evaluate(() => document.body.dataset.state);
export async function waitState(page, s, timeout = 90000) { await page.waitForFunction((w) => [].concat(w).includes(document.body.dataset.state), s, { timeout }); }
export const saved = (page, key = 'game') => page.evaluate((k) => { const e = JSON.parse(localStorage.getItem('neutrochess:v1:' + k) || 'null'); return e && e.data; }, key);
export const wait = (page, ms = 400) => page.waitForTimeout(ms);
export const text = (page, sel) => page.locator(sel).innerText().catch(() => '');
export const visible = (page, sel) => page.locator(sel).isVisible().catch(() => false);

export async function tapMove(page, uci) {
  await page.tap(sq(uci.slice(0, 2)));
  await page.tap(sq(uci.slice(2, 4)));
  if (uci[4]) { await page.waitForSelector('#promo.open', { timeout: 5000 }); await page.tap(`#promo button[data-pr="${{ n: 2, b: 3, r: 4, q: 5 }[uci[4]]}"]`); }
}

let brainEng;
export function brain() { if (!brainEng) brainEng = nodeEngine(); return brainEng; }
let bg = 0;
// level: a number/opponent level for a human-ish pick, or 'best' (hint budget)
export async function think(fen, moves, level = 'best') {
  const e = brain();
  const r = await e.request({ game: 'me-' + (bg++ % 1), fen, moves, opts: level === 'best' ? { hint: true } : { level } });
  return r.move;
}

// Plays my side until the game ends (or `limit` of my moves). each(i, g) may return 'stop' or a uci to play instead.
export const replies = [];
export async function playOut(page, { key = 'game', level = 4, limit = 400, each, quiet = false } = {}) {
  for (let i = 0; i < limit; i++) {
    await waitState(page, ['player', 'over']);
    let g = await saved(page, key);
    if (!g || g.result) return g;
    let mv = each ? await each(i, g) : null;
    if (mv === 'stop') return g;
    g = await saved(page, key);
    if (!mv) mv = await think(g.fen, g.moves, level);
    const n = g.moves.length, t = Date.now();
    await tapMove(page, mv);
    try { await page.waitForFunction(([k, n]) => { const d = JSON.parse(localStorage.getItem('neutrochess:v1:' + k) || 'null')?.data; return d && (d.result || d.moves.length >= n + 2); }, [key, n], { timeout: 90000 }); }
    catch (e) { const d = await saved(page, key); log('STUCK after', mv, 'state', await st(page), 'saved plies', d && d.moves.length, 'was', n, 'toast', await text(page, '#toast'), 'status', await text(page, '#status')); await shot(page, 'zz-stuck-' + Date.now()); throw e; }
    replies.push(Date.now() - t);
  }
  return saved(page, key);
}
export const fmtMoves = async (page) => (await page.locator('#moves').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
export async function overCard(page) { await page.waitForSelector('#sheet-over.open', { timeout: 30000 }); await wait(page, 600); return (await text(page, '#sheet-over')).replace(/\n+/g, ' | '); }
