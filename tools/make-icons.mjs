// Renders the app icons (PNG) from the app's own SVG art. Run after changing the icon: node tools/make-icons.mjs
import { chromium } from '@playwright/test';
import { pieceSvg } from '../src/pieces.js';

export function iconSvg(pad = 0) {
  // pad > 0 shrinks the art into the maskable safe zone
  const s = 1 - pad * 2, o = pad * 512;
  const knight = pieceSvg('w', 'n').replace('<svg ', `<svg x="${o + 76 * s}" y="${o + 76 * s}" width="${360 * s}" height="${360 * s}" `);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34322e"/><stop offset="1" stop-color="#1c1b19"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#bg)"/>
<g transform="translate(${o} ${o}) scale(${s})">
<rect x="0" y="392" width="128" height="120" fill="#e9e6d2"/><rect x="128" y="392" width="128" height="120" fill="#6e9c6b"/>
<rect x="256" y="392" width="128" height="120" fill="#e9e6d2"/><rect x="384" y="392" width="128" height="120" fill="#6e9c6b"/>
<circle cx="256" cy="236" r="168" fill="#f2b84b" opacity=".15"/></g>${knight}</svg>`;
}

const out = new URL('../src/icons/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-180.png', 180, 0], ['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 0.1], ['favicon-32.png', 32, 0]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0">${iconSvg(pad).replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: out + name, omitBackground: false });
}
await browser.close();
console.log('icons written to', out);
