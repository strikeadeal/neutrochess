// Real-WebKit check (WebKitGTK via WebKitWebDriver), with the browser pinned to ONE CPU core that it
// shares with a busy loop, to approximate a slow phone. Dev-only (Linux):
//   sudo apt-get install webkit2gtk-driver xvfb && node tools/build.mjs && node tools/webkit-check.mjs
// Measures input delay and main-thread gaps while the strongest level searches and across screen
// changes, then kills the web server and relaunches to prove the service worker serves everything offline.
import { spawn, execSync } from 'node:child_process';

const CORE = process.env.CORE || '3', WD = 'http://localhost:4444', APP = 'http://localhost:4174/neutrochess/';
const procs = [];
const run = (cmd, args, env = {}) => { const p = spawn(cmd, args, { stdio: 'ignore', env: { ...process.env, ...env } }); procs.push(p); return p; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanup = () => { for (const p of procs) try { p.kill('SIGKILL'); } catch { /* gone */ } try { execSync('pkill -f WebKitWebDriver; pkill -f MiniBrowser', { stdio: 'ignore' }); } catch { /* none */ } };
process.on('exit', cleanup);

async function wd(method, path, body) {
  const r = await fetch(WD + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(`${path}: ${j.value.error} ${j.value.message}`);
  return j.value;
}

let server = run('node', ['tools/serve.mjs', '4174']);
const hog = run('taskset', ['-c', CORE, 'node', '-e', 'for(;;){}']);
run('taskset', ['-c', CORE, 'xvfb-run', '-a', 'WebKitWebDriver', '--port=4444']);
await sleep(2500);

const { sessionId: S } = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { args: ['--automation'] } } } });
const js = (script, args = []) => wd('POST', `/session/${S}/execute/sync`, { script, args });
const jsAsync = (script, args = []) => wd('POST', `/session/${S}/execute/async`, { script, args });
const click = async (css) => { const el = await wd('POST', `/session/${S}/element`, { using: 'css selector', value: css }); await wd('POST', `/session/${S}/element/${Object.values(el)[0]}/click`, {}); };
const waitFor = async (fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(`return (${fn})()`)) return true; await sleep(100); } throw new Error('timeout waiting for ' + fn); };
await wd('POST', `/session/${S}/window/rect`, { width: 390, height: 844 });

const PROBE = `window.__m = { input: [], maxGap: 0, opened: [] };
for (const t of ['pointerdown','mousedown','click']) document.addEventListener(t, (e) => window.__m.input.push({ t, delay: performance.now() - e.timeStamp }), true);
let last = performance.now(); (function tick(){ const n = performance.now(); window.__m.maxGap = Math.max(window.__m.maxGap, n - last); last = n; setTimeout(tick, 4); })();
new MutationObserver((l) => { for (const r of l) if (r.target.classList.contains('open')) window.__m.opened.push({ id: r.target.id, at: performance.now() }); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
document.addEventListener('click', (e) => { window.__m.lastClick = e.timeStamp; }, true);`;

const report = {};
await wd('POST', `/session/${S}/url`, { url: APP });
console.log('UA:', await js('return navigator.userAgent'));
// Computer (Neutro, level 8) to move in a busy middlegame.
const game = { id: 'wk', opp: 'neutro', color: 'b', chose: 'b', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'c2c3', 'e8g8', 'h2h3', 'c6a5', 'b3c2', 'c7c5'], result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null };
await js('localStorage.clear(); localStorage.setItem("neutrochess:v1:game", JSON.stringify({ schema: 1, rev: 1, tab: "seed", at: 0, data: arguments[0] }))', [game]);
await wd('POST', `/session/${S}/refresh`, {});
await js(PROBE);
await waitFor(`() => document.body.dataset.state === 'thinking'`);
// The first tap starts Web Audio; on WebKitGTK the GStreamer backend start stalls the main thread.
// Report it separately (it is a one-time, platform-specific cost), then measure the app itself.
await click('#status');
await sleep(1000);
report.firstTapAudioStart = await js('return Math.max(...window.__m.input.map((x) => x.delay))');
await js('window.__m.maxGap = 0; window.__m.input = []');
const responses = [];
for (let i = 0; i < 4; i++) {
  await click('#btn-options');
  await waitFor(`() => document.getElementById('sheet-options').classList.contains('open')`, 2000);
  responses.push(await js(`const o = window.__m.opened.filter(x => x.id === 'sheet-options').pop(); return o.at - window.__m.lastClick;`));
  await click('#sheet-options [data-close]');
  await waitFor(`() => !document.getElementById('sheet-options').classList.contains('open')`, 2000);
}
const m = await js('return window.__m');
report.search = { stillThinking: await js('return document.body.dataset.state') === 'thinking', worstInputDelay: Math.max(...m.input.map((x) => x.delay)), worstResponse: Math.max(...responses), longestMainThreadGap: m.maxGap };

// Screen changes: options -> home -> pick opponent -> back, without waiting for animations.
await js('window.__m.maxGap = 0; window.__m.input = []; window.__m.opened = []');
await click('#btn-options'); await click('#opt-new');
await sleep(350); // let the slide-in finish (WebDriver aims at a moving target otherwise)
await click('.opp-card[data-opp="aiko"]');
const picked = await js('return document.querySelector(\'.opp-card[data-opp="aiko"]\').getAttribute("aria-checked")');
await click('#home-close'); await click('#btn-options');
const reopened = await js('return document.getElementById("sheet-options").classList.contains("open")');
const m2 = await js('return window.__m');
report.screens = { pickedImmediately: picked === 'true', optionsAfterHome: reopened, worstInputDelay: Math.max(...m2.input.map((x) => x.delay)), longestMainThreadGap: m2.maxGap };
await click('#sheet-options [data-close]');

// Offline relaunch: wait for the service worker, kill the server, reload, let the engine move.
await waitFor('() => navigator.serviceWorker && navigator.serviceWorker.controller !== null', 20000);
server.kill('SIGKILL');
await sleep(500);
await wd('POST', `/session/${S}/refresh`, {});
await waitFor(`() => ['player','thinking'].includes(document.body.dataset.state)`, 20000);
await waitFor(`() => document.body.dataset.state === 'player'`, 60000);
report.offline = { relaunched: true, moves: await js('return document.querySelectorAll("#moves .san").length') };
const errs = await js('return window.__errors || []');
console.log(JSON.stringify(report, null, 2), errs.length ? errs : '');
await wd('DELETE', `/session/${S}`);
hog.kill();
cleanup();
process.exit(0);
