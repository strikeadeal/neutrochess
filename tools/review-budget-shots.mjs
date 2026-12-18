// Captures for the review's budget (DECISIONS.md#review-budget): G2 (REVIEW.md, Tomasz) reviewed to the end, its report,
// and the two moves whose labels the budget changes there, 19.Nxe4 and 20.c4. WebKit, 393x852 at scale 2, iPhone 14
// Pro safe areas, default and 28 px text. Serve each build and run with BASE_URL at it, --before for main:
//   DIST=/path/to/main/dist node tools/serve.mjs 4174 & node tools/review-budget-shots.mjs --before   (BASE_URL=...:4174)
//   node tools/serve.mjs 4173 & node tools/review-budget-shots.mjs
import { webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
import { Position } from '../src/chess.js';

const before = process.argv.includes('--before'), dir = 'review/review-budget/' + (before ? 'before' : 'after');
const base = process.env.BASE_URL || 'http://localhost:4173/neutrochess/';
mkdirSync(dir, { recursive: true });
const p = new Position(), G2 = 'Nc3 d5 e3 Nf6 Be2 e5 Nf3 Nc6 Bb5 Bd6 d4 e4 Bxc6+ bxc6 Ne5 Bxe5 dxe5 Ng4 Qd4 Qh4 g3 Qh3 Qc5 Bd7 Qa5 Qg2 Rf1 Nxe5 Qxc7 Nf3+ Ke2 Ng1+ Ke1 Qxh2 Qe5+ Be6 Nxe4 dxe4 c4 Nf3+ Ke2 Nxe5 Rb1 Bg4+ Ke1 O-O-O Bd2 Nf3+ Kd1 Nxd2+ Ke1 Nf3+ Ke2 Nd4+ Ke1 Nc2#'
  .split(' ').map((s) => { const m = p.moveFromSan(s), u = p.uci(m); p.make(m); return u; });
const game = { id: 'shot-g2', opp: 'tomasz', color: 'w', chose: 'w', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: G2, result: { result: '0-1', reason: 'checkmate' }, hints: 0, undos: 0, startedAt: Date.UTC(2026, 11, 17), endedAt: Date.UTC(2026, 11, 17, 0, 20) };
const browser = await webkit.launch();
try {
  for (const large of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const shot = async (name) => { await page.waitForTimeout(650); await page.screenshot({ path: `${dir}/393-${large ? 'large-' : ''}${name}.jpg`, quality: 91 }); };
    await page.goto(base + '?debugsafe=59,34');
    await page.evaluate((g) => {
      localStorage.clear();
      localStorage.setItem('neutrochess:v1:settings', JSON.stringify({ schema: 1, rev: 1, data: { sound: false } }));
      localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 1, rev: 1, tab: 'shot', at: 0, data: g }));
    }, game);
    await page.reload();
    if (large) await page.evaluate(() => { document.documentElement.style.fontSize = '28px'; });
    await page.click('#continue-game');
    await page.waitForFunction(() => /^Accuracy: you/.test(document.getElementById('over-marks')?.textContent || ''), null, { timeout: 300000 });
    await page.click('#over-review');
    await shot('01-report');
    await page.keyboard.press('Escape');
    for (const [name, ply] of [['02-nxe4', 37], ['03-c4', 39]]) {
      await page.locator(`#moves .san[data-ply="${ply}"]`).click();
      await shot(name);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
