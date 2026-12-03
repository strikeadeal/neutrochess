// Side-by-side review sheets for the Home redesign (DECISIONS §24): §23's Home, this one, and the matching reference
// screenshot. The references are another company's app, and this repository is public, so they aren't committed:
// without --refs the third panel says which reference it is; with --refs=DIR (files named 1…, 2…, … 5… in the brief's
// order) it shows them, written to review/home-v2/compare-refs/ (git-ignored). Dev-only.
//   node tools/home-compare.mjs [--refs=DIR] [--out=DIR] [--height=760] [--only=393-]   (--only: a file-name prefix)
import { chromium } from '@playwright/test';
import { readdirSync, readFileSync, mkdirSync, existsSync } from 'node:fs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const refs = arg('refs', '');
const out = arg('out', refs ? 'review/home-v2/compare-refs' : 'review/home-v2/compare');
const H = +arg('height', 760);
const only = arg('only', '');
const dir = 'review/home-v2';
mkdirSync(out, { recursive: true });

const REF_NAMES = { 1: 'Puzzles home', 2: 'Bot options sheet', 3: 'Bot choice', 4: 'Bot choice, game in progress', 5: 'Play hub' };
const refOf = (name) => (/^0[12]-|^18-|^20-/.test(name) ? 5 : /^0[345]-|^22-/.test(name) ? 3 : /^06-/.test(name) ? 4 : /^07-/.test(name) ? 2 : /^(09|10)-/.test(name) ? 1 : 0);
// After states §23 didn't have: the closest state it did.
const CLOSEST = { '02-hub-returning': '03-computer', '07-options-sheet': '03-computer', '18-hub-game-in-progress': '06-computer-game-in-progress', '22-2d-computer': '20-2d-home-both-in-progress' };
const refFile = (n) => refs && readdirSync(refs).filter((f) => f.startsWith(String(n)) && /\.(png|jpe?g)$/i.test(f)).map((f) => `${refs}/${f}`)[0];
const uri = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,${readFileSync(f).toString('base64')}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const panel = (title, f, note = '') => `<figure><figcaption><b>${esc(title)}</b>${note ? `<span>${esc(note)}</span>` : ''}</figcaption>${f ? `<img src="${uri(f)}">` : '<div class="none"></div>'}</figure>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: H + 80 } });
for (const file of readdirSync(`${dir}/after`).filter((f) => f.endsWith('.jpg')).sort()) {
  if (!file.startsWith(only)) continue;
  const [, phone, name, engine] = file.match(/^(se|393|promax)(?:-large)?-(.+?)(-chromium)?\.jpg$/) || [];
  if (!name) continue;
  const prefix = file.slice(0, file.indexOf(name));
  const sub = CLOSEST[name];
  const bf = [name, sub].filter(Boolean).map((n) => `${dir}/before/${prefix}${n}${engine || ''}.jpg`).find(existsSync);
  const r = refOf(name), rf = r && refFile(r);
  const panels = [
    panel('Before (§23)', bf, !bf ? 'no such state' : bf.includes(name) ? '' : `closest state: ${sub}`),
    panel('After (§24)', `${dir}/after/${file}`, `${prefix.replace(/-$/, '')}${engine ? ' · Chromium (3D board)' : ' · WebKit'}`),
  ];
  if (r) panels.push(panel(`Reference ${r}: ${REF_NAMES[r]}`, rf, rf ? '' : 'not in the repository (another company’s app); run with --refs=DIR'));
  await page.setContent(`<style>
    body { margin: 0; padding: 16px; background: #fff; font: 15px/1.3 system-ui, sans-serif; color: #222; display: flex; gap: 20px; width: max-content; }
    figure { margin: 0; display: flex; flex-direction: column; gap: 8px; }
    figcaption { display: flex; flex-direction: column; } figcaption span { color: #777; font-size: 13px; }
    img, .none { height: ${H}px; border-radius: 12px; box-shadow: 0 0 0 1px #ddd; }
    .none { width: ${Math.round(H * 0.46)}px; background: repeating-linear-gradient(45deg, #f4f4f4 0 12px, #eaeaea 12px 24px); }
  </style>${panels.join('')}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.locator('body').screenshot({ path: `${out}/${file}`, type: 'jpeg', quality: 70 });
  console.log(`${out}/${file}`);
}
await browser.close();
