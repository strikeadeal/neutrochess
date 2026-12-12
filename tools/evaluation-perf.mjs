// Run alone against a served build: taskset -c 0,1 node tools/evaluation-perf.mjs
import { webkit } from 'playwright';
import { seed, savedGame, waitState, sq } from '../test/e2e/helpers.js';

const url = process.env.BASE_URL || 'http://localhost:4173/neutrochess/';
const browser = await webkit.launch();
async function open(game) {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
  await seed(page, game, { 'neutrochess:v1:settings': JSON.stringify({schema: 1, rev: 1, data: { sound: false }}) });
  await page.addInitScript(() => { Math.random = () => .5; }); // fixed opponent pacing
  await page.goto(url);
  await page.addStyleTag({ content: ':root { --sat:59px; --sab:34px }' });
  return page;
}
function stats(samples) {
  samples.sort((a,b) => a-b);
  const at = p => samples[Math.ceil(samples.length*p)-1];
  return { n:samples.length, median:at(.5), p95:at(.95), max:at(1) };
}
const runs = [{ replies: [], frames: [], slide: [] }, { replies: [], frames: [], slide: [] }];
for (const on of [0,1,1,0,0,1,1,0,0,1,1,0]) {
  // No repertoire, Aiko from a normal e4 e5 position.
  const page = await open(savedGame({ opp:'aiko', evalBar:!!on,
    fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2' }));
  await waitState(page, 'player');
  await page.waitForTimeout(1500);
  await sq(page,'g1').tap();
  await page.evaluate(() => {
    const moves = document.querySelector('#moves');
    window.sample = new Promise(resolve => {
      const frames = [], slide = [];
      const duration = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--move-ms"));
      let start, last;
      function tick(t) {
        if (last) {
          frames.push(t-last);
          if (last-start < duration) slide.push(t-last);
        }
        last = t;
        if (t-start < 350) requestAnimationFrame(tick);
      }
      const observer = new MutationObserver(() => {
        if (!start) { start = performance.now(); requestAnimationFrame(tick); }
        if (moves.querySelectorAll('.san').length === 2) {
          observer.disconnect();
          resolve({reply:performance.now()-start, frames, slide});
        }
      });
      observer.observe(moves,{childList:true});
    });
  });
  await sq(page,'f3').tap();
  const {reply,frames,slide} = await page.evaluate(() => window.sample);
  runs[on].replies.push(reply);
  runs[on].frames.push(...frames);
  runs[on].slide.push(...slide);
  await page.close();
}
for (const { replies, frames, slide } of runs) console.log({ replies:stats(replies),frames:stats(frames),slide:stats(slide) });
const page = await open(savedGame({moves:['f2f3','e7e5','g2g4','d8h4'],result:{result:'0-1',reason:'checkmate'},endedAt:Date.now()}));
await page.click('#continue-game');
const taps = [];
for (let i = 0; i < 10; i++) {
  await page.tap('#btn-options');
  await page.tap('#opt-report');
  await page.evaluate(() => document.querySelector('#graph').addEventListener('click', e => {
    window.latency = performance.now() - e.timeStamp;
  }, {once:true}));
  await page.tap('#graph');
  await page.waitForSelector('#moves [aria-current=true][data-ply="2"]');
  taps.push(await page.evaluate(() => window.latency));
}
console.log({taps:stats(taps)});
await browser.close();
