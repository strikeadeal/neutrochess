// Screenshots at iPhone SE / standard / Pro Max sizes, as an installed (standalone) app with
// simulated safe-area insets. Needs a build being served: node tools/serve.mjs
//   node tools/screenshots.mjs [outDir] [scale]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'screenshots';
const scale = Number(process.argv[3] || 2);
const base = process.env.BASE_URL || 'http://localhost:4173/neutrochess/';
mkdirSync(out, { recursive: true });

// Full-screen sizes in CSS px and their safe-area insets (portrait).
const PHONES = [
  { name: 'se', width: 375, height: 667, safe: '20,0' },
  { name: '15', width: 393, height: 852, safe: '59,34' },
  { name: '15promax', width: 430, height: 932, safe: '59,34' },
];

// A middlegame with captures, check-free, white to move (player = white vs Priya).
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];
const game = (extra) => ({ id: 'shot', opp: 'priya', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: MID, result: null, hints: 1, undos: 0, startedAt: Date.UTC(2026, 10, 28), endedAt: null, ...extra });
const seed = (g) => `localStorage.setItem('neutrochess:v1:game', ${JSON.stringify(JSON.stringify({ schema: 1, rev: 1, tab: 'seed', at: 0, data: g }))});`;

const browser = await chromium.launch();
for (const ph of PHONES) {
  const ctx = await browser.newContext({ viewport: { width: ph.width, height: ph.height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
  const shoot = async (name, g, act) => {
    const page = await ctx.newPage();
    await page.addInitScript(g ? seed(g) : 'localStorage.clear()');
    await page.goto(`${base}?debugsafe=${ph.safe}`);
    await page.waitForTimeout(500);
    if (act) await act(page);
    await page.screenshot({ path: `${out}/${ph.name}-${name}.png` });
    await page.close();
  };
  await shoot('home', null);
  await shoot('game', game({}), async (p) => {
    const box = await p.locator('#board').boundingBox(), s = box.width / 8;
    await p.mouse.click(box.x + 1.5 * s, box.y + 5.5 * s); // select the queen on b3 to show legal moves
    await p.waitForTimeout(250);
  });
  await shoot('options', game({}), async (p) => { await p.click('#btn-options'); await p.waitForTimeout(450); });
  await shoot('over', game({ opp: 'pip', moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'], hints: 0 }), async (p) => {
    const box = await p.locator('#board').boundingBox(), s = box.width / 8;
    await p.mouse.click(box.x + 7.5 * s, box.y + 3.5 * s); // Qh5
    await p.mouse.click(box.x + 5.5 * s, box.y + 1.5 * s); // xf7#
    await p.waitForTimeout(1400);
  });
  await ctx.close();
}
await browser.close();
console.log('screenshots in', out);
