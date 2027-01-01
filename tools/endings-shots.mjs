// Endings as they are shown and played (DECISIONS.md#endings), at 393×852, scale 2, with the iPhone 14 Pro's insets, at default
// and 28 px text, in real WebKit (WebKitGTK through WebKitWebDriver, as in tools/webkit-check.mjs). Dev-only (Linux):
//   sudo apt-get install webkit2gtk-driver xvfb
//   BASE_URL=http://localhost:4173/neutrochess/ node tools/endings-shots.mjs --out=review/endings-shown/after
// For a build without the plan and the example add --before, which leaves their screens out.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { endings, stepsOf } from '../src/endings.js';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}`))?.split('=')[1] ?? (process.argv.includes(`--${n}`) || undefined);
const APP = process.env.BASE_URL || 'http://localhost:4173/neutrochess/', OUT = arg('out') || 'review/endings-shown/after', WD = 'http://localhost:4446';
mkdirSync(OUT, { recursive: true });
const driver = spawn('xvfb-run', ['-a', '-s', '-screen 0 1600x2400x24', 'WebKitWebDriver', '--port=4446'], { stdio: 'ignore', detached: true, env: { ...process.env, GDK_SCALE: '2', GTK_THEME: 'Adwaita' } });
process.on('exit', () => { try { process.kill(-driver.pid); } catch { /* gone */ } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wd(method, path, body) {
  const r = await fetch(WD + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }), { value } = await r.json();
  if (value?.error) throw new Error(`${path}: ${value.error} ${value.message}`);
  return value;
}
await sleep(2500);
const { sessionId } = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { args: ['--automation'] } } } }), S = `/session/${sessionId}`;
const js = (script, ...args) => wd('POST', `${S}/execute/sync`, { script, args });
const until = async (script) => { for (let i = 0; i < 150; i++) { if (await js(`return ${script}`)) return; await sleep(100); } throw new Error(`waited for ${script}`); };
await wd('POST', `${S}/url`, { url: APP });
await wd('POST', `${S}/window/rect`, { width: 600, height: 1000 });
console.log(await js('return `${navigator.userAgent} @${devicePixelRatio}`'));

const line = (id) => endings.lines.find((l) => l.id === id), step = (id, t, demo = false) => stepsOf(line(id)).findIndex((s) => !!s.demo === demo && s.t.includes(t));
const last = (id) => stepsOf(line(id)).length - 1, open = (id, cs = {}, fen, moves = []) => ({ id, cs, fen, moves }), hint = `document.getElementById('btn-hint').click()`;
const SHOWN = [
  ['01-rook-plan-goal', open('rook', { show: 0 })], ['02-rook-plan-fence', open('rook', { show: step('rook', 'fence') })],
  ['03-rook-plan-push-back', open('rook', { show: step('rook', 'Push') })], ['04-rook-example-start', open('rook', { show: step('rook', 'fence', true) })],
  ['05-rook-example-middle', open('rook', { show: step('rook', 'Push', true) })], ['06-rook-example-mate', open('rook', { show: last('rook') })],
  ['07-queen-plan-box', open('queen', { show: 1 })], ['08-pawn-plan', open('lead', { show: 0 })], ['09-pawn-example', open('lead', { show: step('lead', 'Face', true) })],
  ['10-hold-example', open('hold', { show: step('hold', 'Straight', true) })], ['11-bridge-example', open('bridge', { show: step('bridge', 'bridge', true) })],
];
const PLAYED = [
  ['12-rook-your-turn', open('rook')], ['13-rook-hint', open('rook', {}, '8/8/8/3k4/8/3K4/R7/8 w - - 0 1'), hint],
  ['14-rook-no-closer', open('rook', { fb: { san: 'Kd1', ok: true, idle: 'Kd1' } }, '8/4k3/R7/8/8/8/8/4K3 w - - 0 1', ['e1d1', 'e7d7'])],
  ['15-pawn-your-turn', open('lead')], ['16-rook-read', open('rook'), `document.getElementById('read-note').click()`],
];
const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'shots', at: 0, data });
for (const large of [false, true]) for (const [name, { id, cs, fen, moves }, after] of arg('before') ? PLAYED : [...SHOWN, ...PLAYED]) {
  const l = line(id), f = fen || l.fens[0];
  const game = { id: 'shots', mode: 'course', color: f.split(' ')[1], fen: f, moves, result: null, hints: 0, undos: 0, startedAt: 0, endedAt: null, cs: { course: 'endings', line: id, kind: 'learn', ending: l.goal, queue: [], help: 0, missed: false, done: false, fb: null, ...cs } };
  // The browser's window can't be as narrow as the phone, so the app runs in a frame of its size on a page of the same origin.
  await wd('POST', `${S}/url`, { url: `${APP}icons/` });
  await js('localStorage.clear(); localStorage.setItem("neutrochess:v1:settings", arguments[0]); localStorage.setItem("neutrochess:v1:course", arguments[1]);', env({ sound: false, mode: 'course', course: 'endings' }), env(game, 9));
  await js('document.documentElement.innerHTML = `<body style="margin:0"><iframe style="border:0;width:393px;height:852px;display:block" src="${arguments[0]}"></iframe>`;', `${APP}?debugsafe=59,34`);
  const frame = await wd('POST', `${S}/element`, { using: 'css selector', value: 'iframe' });
  await sleep(600);
  await wd('POST', `${S}/frame`, { id: frame });
  if (large) await js(`document.documentElement.style.setProperty('font-size', '28px', 'important')`);
  await until('!!document.getElementById("course-note")?.textContent && !!document.getElementById("board")');
  await sleep(900);
  if (after) { await js(after); await sleep(name.includes('hint') ? 400 : 700); if (name.includes('hint')) for (let i = 0; i < 100 && !(await js('return window.__nc.course().play')); i++) { await js(hint); await sleep(300); } await sleep(500); }
  await wd('POST', `${S}/frame/parent`, {});
  const png = await wd('GET', `${S}/screenshot`);
  await js(`window.__jpg = ''; const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = 786; c.height = 1704; c.getContext('2d').drawImage(i, 0, 0); window.__jpg = c.toDataURL('image/jpeg', 0.85); }; i.src = 'data:image/png;base64,' + arguments[0];`, png);
  await until('window.__jpg');
  writeFileSync(`${OUT}/393-${large ? 'large-' : ''}${name}.jpg`, Buffer.from((await js('return window.__jpg')).split(',')[1], 'base64'));
}
await wd('DELETE', S);
process.exit(0);
