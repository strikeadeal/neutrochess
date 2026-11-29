// Dev-only: composes the rendered sprites and shadows on light/dark squares for a quick look.
//   node tools/preview-assets.mjs out.png [scalePxPerSquare]
import { chromium } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
const A = new URL('../src/assets/', import.meta.url).pathname;
const out = process.argv[2] || 'preview.png', S = +(process.argv[3] || 120);
const url = (f) => existsSync(A + f) ? `data:image/webp;base64,${readFileSync(A + f).toString('base64')}` : '';
const types = ['p', 'n', 'b', 'r', 'q', 'k'];
const cell = (c, t, i, theme) => {
  const dark = i % 2 ? (theme === 'walnut' ? '#7a4f30' : theme === 'slate' ? '#4c5d72' : '#3f6b42') : (theme === 'walnut' ? '#dcc29a' : theme === 'slate' ? '#d3d7db' : '#dcd7bf');
  return `<div style="position:relative;width:${S}px;height:${S * 0.866}px;background:${dark};overflow:visible">
    <div style="position:absolute;left:${-0.15 * S}px;top:${(0.433 - 0.8) * S}px;width:${1.3 * S}px;height:${1.3 * S}px;background:url(${url('sh-' + t + '.webp')}) 0 0/100% 100%;opacity:.75"></div>
    <div style="position:absolute;left:${-0.15 * S}px;top:${(0.433 - 0.8) * S}px;width:${1.3 * S}px;height:${1.3 * S}px;background:url(${url(c + t + '.webp')}) 0 0/100% 100%"></div></div>`;
};
const row = (c, theme, off) => `<div style="display:flex;margin-top:${0.45 * S}px">${types.map((t, i) => cell(c, t, i + off, theme)).join('')}</div>`;
const fallen = (c) => `<div style="position:relative;width:${2 * S}px;height:${S}px;display:inline-block;margin:${0.5*S}px 0 0 ${0.4*S}px;background:#3f6b42">
  <div style="position:absolute;left:${-0.15*S}px;top:${(0.5-0.8)*S}px;width:${2*S}px;height:${1.3*S}px;background:url(${url('sh-k-fallen.webp')}) 0 0/100% 100%;opacity:.75"></div>
  <div style="position:absolute;left:${-0.15*S}px;top:${(0.5-0.8)*S}px;width:${2*S}px;height:${1.3*S}px;background:url(${url(c + 'k-fallen.webp')}) 0 0/100% 100%"></div></div>`;
const html = `<body style="margin:0;padding:${0.3*S}px;background:#1f1e1b;width:max-content">${['sage', 'walnut', 'slate'].map((th, k) => row('w', th, k) + row('b', th, k + 1)).join('')}${fallen('w')}${fallen('b')}</body>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Math.round(6.6 * S), height: Math.round(7.4 * S) } });
await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: out, fullPage: true }); await b.close();
