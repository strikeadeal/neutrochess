// Draws the app icons from the app's own knight: `node tools/make-icons.mjs`. Needs Playwright's Chromium.
import { createRequire } from 'node:module';
import { pieceSvg } from '../src/pieces.js';
const { chromium } = createRequire(import.meta.url)('playwright');

// Four squares of the Sage board with the white knight across the middle: the one board every install starts on.
// size: how much of the icon the knight fills. Android crops a maskable icon to its middle 80 %, so its knight is smaller.
const art = (size) => `<style>*{margin:0}body{width:100vw;height:100vh;background:conic-gradient(#4b7555 25%,#e8e5cf 0 50%,#4b7555 0 75%,#e8e5cf 0);display:grid;place-items:center}
svg{width:${size}vw;height:${size}vw}</style>${pieceSvg('w', 'n')}`;
const ICONS = [['icon-180', 180, 98], ['icon-192', 192, 98], ['icon-512', 512, 98], ['icon-maskable-512', 512, 72], ['favicon-32', 32, 108]];

const b = await chromium.launch();
for (const [name, px, size] of ICONS) {
  const p = await b.newPage({ viewport: { width: px, height: px } });
  await p.setContent(art(size));
  await p.screenshot({ path: new URL(`../src/icons/${name}.png`, import.meta.url).pathname });
}
await b.close();
