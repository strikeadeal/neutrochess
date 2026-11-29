// Renders the app icons (PNG): the ray-traced white knight (tools/icon-knight.png, from
// `node tools/render-assets.mjs --only=icon`) standing on the Sage board, in the warm charcoal room.
//   node tools/make-icons.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const b64 = (p) => readFileSync(new URL(p, import.meta.url)).toString('base64');
const knight = `data:image/png;base64,${b64('./icon-knight.png')}`, board = `data:image/webp;base64,${b64('../src/assets/board-sage.webp')}`;

export function iconHtml(size, pad = 0) {
  // pad > 0 shrinks the art into the maskable safe zone
  const s = size * (1 - pad * 2), o = size * pad;
  return `<body style="margin:0;width:${size}px;height:${size}px;overflow:hidden;background:radial-gradient(ellipse 80% 70% at 50% 38%, #3b3730, #1c1b19 75%)">
  <div style="position:absolute;left:${o}px;top:${o}px;width:${s}px;height:${s}px">
    <div style="position:absolute;left:-12%;right:-12%;top:72%;height:60%;background:url(${board}) 30% 40% / 260% auto;transform:perspective(${s * 2}px) rotateX(58deg);transform-origin:50% 0;box-shadow:0 -1px 0 rgba(255,255,255,.15)"></div>
    <div style="position:absolute;left:0;right:0;top:68%;height:40%;background:linear-gradient(#1c1b19 0%,rgba(28,27,25,0) 40%)"></div>
    <div style="position:absolute;left:50%;top:44%;width:${s * 0.62}px;height:${s * 0.62}px;margin:-${s * 0.31}px;border-radius:50%;background:radial-gradient(closest-side,rgba(242,184,75,.28),rgba(242,184,75,0))"></div>
    <img src="${knight}" style="position:absolute;left:${s * 0.5 - s * 0.5}px;top:${s * 0.8 - s * 1.0 * 0.654}px;width:${s * 1.0}px;height:${s * 1.0}px">
  </div></body>`;
}

const out = new URL('../src/icons/', import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-180.png', 180, 0], ['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 0.1], ['favicon-32.png', 32, 0]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(iconHtml(size, pad));
  await page.waitForTimeout(100);
  await page.screenshot({ path: out + name });
}
await browser.close();
console.log('icons written to', out);
