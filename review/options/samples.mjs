// Asset sample sheets for review/options/OPTIONS.md: each option's characters, board and pieces, and type, taken from
// its prototype branch (git show), at final quality. Dev-only: nothing here ships.
//   node review/options/samples.mjs   ->  review/options/samples/{a,b,c}-assets.jpg
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const OUT = 'review/options/samples', TMP = `${OUT}/.tmp`;
mkdirSync(TMP, { recursive: true });
const show = (br, p) => execFileSync('git', ['show', `${br}:${p}`], { maxBuffer: 1 << 26 });
const grab = (br, p, as) => { const f = `${TMP}/${as}`; writeFileSync(f, show(br, p)); return pathToFileURL(f).href; };
const PIECES = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'];

const OPTS = {
  a: {
    br: 'claude/redesign-option-a', mod: 'src/portraits.js', name: 'A · Club Room',
    fonts: [['NC Display', 'src/fonts/newsreader-display.woff2'], ['NC Caps', 'src/fonts/newsreader-caps.woff2'], ['NC Quote', 'src/fonts/newsreader-italic.woff2', 'italic']],
    textures: [['Walnut panel (rendered)', 'src/assets/panel-walnut.webp']],
    bg: '#171411', ink: '#f2ebdc', dim: '#b0a690',
    type: `<p style="font:56px/1 'NC Display'">Dr. Ofori</p><p style="font:20px/1.3 'NC Caps';letter-spacing:.16em;text-transform:uppercase;color:#d8b161">III. The back room</p><p style="font:italic 26px/1.3 'NC Quote'">“Beat me and you get the key to the back room.”</p><p style="font:44px/1 'NC Display'">1,405 · 94.6</p>`,
  },
  b: {
    br: 'claude/redesign-option-b', mod: 'src/portraits.js', name: 'B · Park Table',
    fonts: [['NC Sign', 'src/fonts/overpass.woff2']],
    textures: [['Leaf shade (generated)', 'src/assets/leaf-shade.webp']],
    bg: '#DDE0DA', ink: '#16201B', dim: '#4E5A53',
    type: `<p style="font:800 56px/1 'NC Sign';color:#1E5A40">Dr. Ofori</p><p style="font:800 18px/1.3 'NC Sign';letter-spacing:.08em;text-transform:uppercase;color:#1E5A40">III. The back room</p><p style="font:600 24px/1.3 'NC Sign'">“Beat me and you get the key to the back room.”</p><p style="display:inline-block;padding:12px 22px;border-radius:12px;background:#1E5A40;color:#fff;box-shadow:inset 0 0 0 2px #1E5A40,inset 0 0 0 3.5px rgba(255,255,255,.55);font:800 22px/1 'NC Sign'">Play Ines as White</p>`,
  },
  c: {
    br: 'claude/redesign-option-c', mod: 'src/tiles.js', name: 'C · Poster',
    fonts: [['NC Display', 'src/fonts/archivo-display.woff2'], ['NC Text', 'src/fonts/archivo-text.woff2']],
    textures: [],
    bg: '#2337C6', ink: '#FBFAF7', dim: '#C3C9F0',
    type: `<p style="font:900 56px/1 'NC Display';font-stretch:125%;text-transform:uppercase">Dr. Ofori</p><p style="font:900 18px/1.3 'NC Display';font-stretch:125%;letter-spacing:.06em;text-transform:uppercase;color:#FFD84A">III. The back room</p><p style="font:600 24px/1.3 'NC Text'">“Beat me and you get the key to the back room.”</p><p style="font:900 96px/.9 'NC Display';font-stretch:125%;letter-spacing:-.03em;color:#FFD84A">7</p>`,
  },
};

const { OPPONENTS, STORY_CAST } = await import('../../src/opponents.js');
const people = [...OPPONENTS, ...STORY_CAST];
const browser = await chromium.launch();
for (const [k, o] of Object.entries(OPTS)) {
  const { avatarSvg } = await import(grab(o.br, o.mod, `${k}-avatars.mjs`));
  const fonts = o.fonts.map(([fam, p, style]) => `@font-face{font-family:'${fam}';src:url(${grab(o.br, p, `${k}-${p.split('/').pop()}`)});font-style:${style || 'normal'};font-weight:100 900;font-stretch:75% 125%}`).join('');
  const pcs = PIECES.map((p) => `<img src="${grab(o.br, `src/assets/${p}.webp`, `${k}-${p}.webp`)}">`).join('');
  const board = grab(o.br, 'src/assets/board-sage.webp', `${k}-board.webp`);
  const tex = o.textures.map(([label, p]) => `<figure><img class="tex" src="${grab(o.br, p, `${k}-${p.split('/').pop()}`)}" style="background:${o.bg}"><figcaption>${label}</figcaption></figure>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>${fonts}
    body{margin:0;padding:36px 40px;width:1520px;background:${o.bg};color:${o.ink};font:16px/1.3 ${o.fonts.at(-1)[0] === 'NC Sign' ? "'NC Sign'," : ''}system-ui,sans-serif}
    h1{margin:0 0 20px;font:600 15px/1 system-ui;letter-spacing:.12em;text-transform:uppercase;color:${o.dim}}
    h2{margin:28px 0 12px;font:600 13px/1 system-ui;letter-spacing:.1em;text-transform:uppercase;color:${o.dim}}
    .faces{display:flex;flex-wrap:wrap;gap:22px}.faces figure{margin:0;text-align:center}.faces .av{width:124px;height:124px;border-radius:${k === 'c' ? '6px' : '50%'};overflow:hidden}
    .faces .sm{width:44px;height:44px;margin:8px auto 0;border-radius:${k === 'c' ? '3px' : '50%'};overflow:hidden}
    figcaption{margin-top:6px;font:600 13px system-ui;color:${o.dim}}
    .row{display:flex;gap:28px;align-items:flex-start}.board{width:420px;height:420px;background:url(${board}) 0 0/cover}
    .pcs{display:grid;grid-template-columns:repeat(6,96px);gap:2px;padding:10px;background:${k === 'c' ? '#EDEEF2' : k === 'b' ? '#DADCD6' : '#e9e6d2'}}.pcs img{width:96px;height:96px}
    .tex{width:300px;height:420px;object-fit:cover}.type p{margin:0 0 14px}
    .tile-num{font:700 13px/1 'NC Text'}.tile-sym{font:900 44px/1 'NC Display';font-stretch:125%;letter-spacing:-.03em}
  </style><h1>Option ${o.name}: assets at final quality</h1>
  <h2>Characters (SVG, drawn in code: 124 px and 44 px)</h2><div class="faces">${people.map((p) => `<figure><div class="av">${avatarSvg(p)}</div><div class="sm">${avatarSvg(p)}</div><figcaption>${p.name}</figcaption></figure>`).join('')}</div>
  <h2>Board and pieces (ray-traced, tools/render-assets.mjs)${k === 'a' ? ': unchanged from today' : ''}</h2>
  <div class="row"><div class="board"></div><div class="pcs">${pcs}</div>${tex}</div>
  <h2>Type</h2><div class="type">${o.type}</div>`;
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  writeFileSync(`${TMP}/${k}.html`, html); // a file page, so it may load the fonts and textures beside it
  await page.goto(pathToFileURL(`${TMP}/${k}.html`).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${k}-assets.jpg`, fullPage: true, type: 'jpeg', quality: 82 });
  await page.close();
  console.log(`${OUT}/${k}-assets.jpg`);
}
await browser.close();
rmSync(TMP, { recursive: true, force: true });
