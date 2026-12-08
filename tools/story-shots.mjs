// Review screenshots for Story mode (DECISIONS §24): the ladder, an introduction, the challenge, a game, a loss, a win and
// what follows it, the boss's arrival, the boss game, the finale and the completed ladder, and Home with the Story
// button, at iPhone SE, 393x852 and Pro Max sizes. Chromium stills at device scale 2. Results are set with the test hook where a game would have to be played out.
// Dev-only; output goes to review/story/ (never shipped: the build copies only src/).
//   node tools/build.mjs && node tools/serve.mjs 4175 &
//   node tools/story-shots.mjs [--out=review/story]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { RUNGS } from '../src/story.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const out = arg('out', 'review/story');
const base = process.env.BASE_URL || 'http://localhost:4175/neutrochess/';
mkdirSync(out, { recursive: true });

const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0' },
  { name: '393', width: 393, height: 852, safe: '59,34' },
  { name: 'promax', width: 430, height: 932, safe: '59,34' },
];
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
// Progress: the first n rungs beaten, their scenes seen (unseen: scene keys to leave out).
function progress(n, unseen = [], extra = {}) {
  const seen = { prologue: 1 }, beaten = {};
  RUNGS.forEach((r, i) => {
    if (i <= n) { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; }
    if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; }
  });
  if (n >= RUNGS.length - 1) seen.boss = 1;
  for (const k of unseen) delete seen[k];
  return env({ beaten, seen, last: 'b', ...extra });
}
const storyGame = (opp, moves, color = 'w') => env({ id: `s-${opp}`, mode: 'story', opp, color, chose: color, fen: START, moves, result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, feedback: false }, 3);
const SETTINGS = (extra = {}) => env({ sound: false, opp: 'marco', ...extra });
const OPENING = ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'a7a6'];

const wait = (p, ms = 500) => p.waitForTimeout(ms);
const cards = async (p, n) => { for (let i = 0; i < n; i++) { await p.click('#beat-next'); await wait(p, 420); } };
const ladder = async (p) => { await p.click('#tab-story'); await wait(p, 250); await p.click('#go-ladder'); await wait(p, 700); }; // §34: Home's Story tab, then The Ladder

// [file, seed, action]
const SHOTS = [
  ['01-home-story-button', { settings: SETTINGS(), story: progress(6) }, async () => {}],
  ['02-ladder', { settings: SETTINGS(), story: progress(6) }, ladder],
  ['03-introduction', { settings: SETTINGS(), story: progress(6, ['intro:ines']) }, async (p) => { await ladder(p); await p.click('#story-play'); await wait(p, 600); }],
  ['04-challenge', { settings: SETTINGS(), story: progress(6) }, async (p) => { await ladder(p); await p.click('#story-body [data-rung="ines"]'); await wait(p, 600); }],
  ['05-game', { settings: SETTINGS({ mode: 'story' }), story: progress(6), 'story-game': storyGame('ines', OPENING) }, async (p) => { await wait(p, 1500); }],
  ['06-loss', { settings: SETTINGS({ mode: 'story' }), story: progress(6), 'story-game': storyGame('ines', OPENING) }, async (p) => {
    await wait(p, 1200); await p.click('#btn-resign'); await p.click('#resign-confirm'); await wait(p, 1500);
  }],
  ['07-win', { settings: SETTINGS({ mode: 'story' }), story: progress(6), 'story-game': storyGame('ines', OPENING) }, async (p) => {
    await wait(p, 1200); await p.evaluate(() => window.__nc.endStory('win')); await wait(p, 1800);
  }],
  ['08-onward', { settings: SETTINGS({ mode: 'story' }), story: progress(6, ['intro:ofori']), 'story-game': storyGame('ines', OPENING) }, async (p) => {
    await wait(p, 1200); await p.evaluate(() => window.__nc.endStory('win')); await wait(p, 1500); await p.click('#over-rematch'); await wait(p, 600);
  }],
  ['09-boss-arrival', { settings: SETTINGS(), story: progress(9, ['boss']) }, async (p) => { await ladder(p); await p.click('#story-play'); await wait(p, 600); }],
  ['10-boss-words', { settings: SETTINGS(), story: progress(9, ['boss']) }, async (p) => { await ladder(p); await p.click('#story-play'); await wait(p, 500); await cards(p, 1); }],
  ['11-boss-challenge', { settings: SETTINGS(), story: progress(9) }, async (p) => { await ladder(p); await p.click('#story-body [data-rung="neutro"]'); await wait(p, 600); }],
  ['12-boss-game', { settings: SETTINGS({ mode: 'story' }), story: progress(9), 'story-game': storyGame('neutro', OPENING.slice(0, 6)) }, async (p) => { await p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 30000 }); await wait(p, 800); }],
  ['13-finale', { settings: SETTINGS({ mode: 'story' }), story: progress(9), 'story-game': storyGame('neutro', OPENING.slice(0, 6)) }, async (p) => {
    await p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 30000 });
    await p.evaluate(() => window.__nc.endStory('win')); await wait(p, 1800); await p.click('#over-rematch'); await wait(p, 500); await cards(p, 1);
  }],
  ['14-finale-emil', { settings: SETTINGS({ mode: 'story' }), story: progress(9), 'story-game': storyGame('neutro', OPENING.slice(0, 6)) }, async (p) => {
    await p.waitForFunction(() => document.body.dataset.state === 'player', null, { timeout: 30000 });
    await p.evaluate(() => window.__nc.endStory('win')); await wait(p, 1800); await p.click('#over-rematch'); await wait(p, 500); await cards(p, 2);
  }],
  ['15-ladder-complete', { settings: SETTINGS(), story: progress(10, [], { done: 1 }) }, async (p) => { await ladder(p); await p.locator('#story .screen-scroll').evaluate((e) => { e.scrollTop = 0; }); await wait(p, 200); }],
  ['16-records', { settings: SETTINGS(), story: progress(7), records: env({ games: { a: { opp: 'ines', res: 'loss', color: 'w', plies: 60, at: 1, story: true }, b: { opp: 'ines', res: 'win', color: 'b', plies: 71, at: 2, story: true } } }) }, async (p) => {
    await p.click('#go-records'); await wait(p, 700); await p.locator('#records .screen-scroll').evaluate((e) => { e.scrollTop = e.querySelector('#rec-story').offsetTop - 20; }); await wait(p, 200);
  }],
];

const browser = await chromium.launch();
const only = arg('only', '');
for (const ph of PHONES) {
  for (const [name, seed, act] of SHOTS) {
    if (only && !name.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(`neutrochess:v1:${k}`, v); }, seed);
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await wait(page, 900);
    await act(page);
    await page.screenshot({ path: `${out}/${ph.name}-${name}.jpg`, type: 'jpeg', quality: 82 });
    await ctx.close();
    console.log(ph.name, name);
  }
}
await browser.close();
