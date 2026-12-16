import { test, expect } from '@playwright/test';
import { seed, savedGame, sq, waitState, moves } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

const PHONES = [{ name: 'SE', width: 375, height: 667 }, { name: '393', width: 393, height: 852 }, { name: 'Pro Max', width: 430, height: 932 }];
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];

for (const ph of PHONES) {
  test.describe(`${ph.name}`, () => {
    test.use({ viewport: { width: ph.width, height: ph.height } });
    for (const color of ['w', 'b']) {
      test(`every square is hit at its centre and through its piece (${color === 'w' ? 'white' : 'black'})`, async ({ page }) => {
        const start = color === 'b' ? ['e2e4'] : [], mid = color === 'b' ? MID.slice(0, 19) : MID; // the player to move
        await seed(page, savedGame({ color, chose: color, moves: start }));
        await page.goto('./');
        for (const ms of [start, mid]) {
          if (ms === mid) { // same page: write the next position and relaunch
            await page.evaluate((g) => localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 1, rev: 9, tab: 'seed', at: 0, data: g })), savedGame({ color, chose: color, moves: mid }));
            await page.reload();
          }
          await expect(page.locator('#moves .san')).toHaveCount(ms.length);
          const r = await page.evaluate(() => {
            const g = window.__nc.squareGeometry(), bad = [];
            for (const s of g) {
              if (window.__nc.hitName(s.cx, s.cy) !== s.name) bad.push(`${s.name} centre`);
              if (s.aim && window.__nc.hitName(s.aim.x, s.aim.y) !== s.name) bad.push(`${s.name} piece`);
              // the inner part of every square stays its own, whatever stands in front of it
              for (const [dx, dy] of [[-0.3, 0], [0.3, 0], [0, 0.3]]) if (window.__nc.hitName(s.cx + dx * s.w, s.cy + dy * s.h) !== s.name) bad.push(`${s.name} ${dx},${dy}`);
            }
            return { bad, minW: Math.min(...g.map((s) => s.w)), minH: Math.min(...g.map((s) => s.h)) };
          });
          expect(r.bad, 'taps that would land on another square').toEqual([]);
          expect(r.minW).toBeGreaterThan(46);
          expect(r.minH).toBeGreaterThan(46);
        }
        // Real pointer taps through the whole event path: tap each of the player's pieces where it is drawn
        // (selects it), then tap it again (deselects).
        const mine = await page.evaluate((c) => window.__nc.squareGeometry().filter((s) => s.aim && document.querySelector(`#squares .sq[aria-label^="${s.name},"]`).getAttribute('aria-label').includes(c)).map((s) => s.name), color === 'w' ? 'white' : 'black');
        expect(mine.length).toBeGreaterThan(10);
        for (const name of mine) {
          const s = await page.evaluate((n) => window.__nc.squareGeometry().find((x) => x.name === n), name);
          await page.mouse.click(s.aim.x, s.aim.y);
          await expect(sq(page, name)).toHaveAttribute('aria-label', /selected/);
          await page.mouse.click(s.aim.x, s.aim.y);
          await expect(page.locator('#squares .sq.sel')).toHaveCount(0);
        }
      });
    }
  });
}


// In 2D, every piece is drawn inside the square that holds it (the square's label names that piece).
const misplaced2d = (page) => page.evaluate(() => {
  const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const sqs = [...document.querySelectorAll('#squares .sq')].map((e) => ({ r: e.getBoundingClientRect(), label: e.getAttribute('aria-label') }));
  return [...document.querySelectorAll('#pieces .pc')].filter((el) => {
    const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const s = sqs.find((q) => x > q.r.left && x < q.r.right && y > q.r.top && y < q.r.bottom);
    const c = [...el.classList].find((k) => /^p-[wb][pnbrqk]$/.test(k));
    return !s || !s.label.includes(`${c[2] === 'w' ? 'white' : 'black'} ${names[c[3]]}`);
  }).map((el) => el.className);
});

test.describe('2D: the first release\'s design', () => {
  test('flat squares and vector pieces, Sage colours', async ({ page }) => {
    await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }));
    await page.goto('./');
    await expect(page.locator('#moves .san')).toHaveCount(2);
    const r = await page.evaluate(() => ({
      light: getComputedStyle(document.querySelector('#squares .sq:not(.d)')).backgroundColor,
      dark: getComputedStyle(document.querySelector('#squares .sq.d')).backgroundColor,
      piece: getComputedStyle(document.querySelector('#pieces .pc')).backgroundImage,
    }));
    expect(r.light).toBe('rgb(233, 230, 210)'); // Sage, with a deeper green for white coordinates
    expect(r.dark).toBe('rgb(77, 119, 87)');
    expect(r.piece).toContain('data:image/svg+xml');
    expect(await misplaced2d(page)).toEqual([]);
  });

  test('flip puts every piece on its new square', async ({ page }) => {
    // The first release relabelled the squares on a flip but left pieces that hadn't moved where they were.
    await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }));
    await page.goto('./');
    await expect(page.locator('#moves .san')).toHaveCount(2);
    const a1 = await centre(page, 'a1');
    await page.click('#btn-options');
    await page.click('#opt-flip');
    const after = await centre(page, 'a1');
    expect(after[1]).toBeLessThan(a1[1] - 200); // a1 is now at the top
    expect(await misplaced2d(page)).toEqual([]);
    await page.mouse.click(...(await centre(page, 'd2')));
    await page.mouse.click(...(await centre(page, 'd4')));
    await waitState(page, 'player');
    await expect.poll(() => misplaced2d(page)).toEqual([]); // once the reply has slid in
  });

});

async function centre(page, name) {
  const s = await page.evaluate((n) => window.__nc.squareGeometry().find((x) => x.name === n), name);
  return [s.cx, s.cy];
}


test(`captured pieces are drawn whole beside the name`, async ({ page }) => {
  await seed(page, savedGame({ moves: MID })); // White is behind: the row ends with an icon, not "+n"
  await page.goto('./');
  await expect(page.locator('#me-captures .cap')).toHaveCount(2);
  await expect(page.locator('#me-captures > :last-child')).toHaveClass(/cap/);
  for (const id of ['me-captures', 'opp-captures']) {
    const box = await page.evaluate((i) => { const c = document.getElementById(i); return { scroll: c.scrollWidth, client: c.clientWidth }; }, id);
    expect(box.scroll, `${id}: nothing cut off`).toBeLessThanOrEqual(box.client);
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('moves land at once', async ({ page }) => {
    await seed(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }));
    await page.goto('./');
    await page.mouse.click(...(await centre(page, 'h5')));
    await page.mouse.click(...(await centre(page, 'f7')));
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#scene')).length);
    expect(running).toBe(0);
    await expect(page.locator("#sheet-over")).toHaveClass(/open/);
  });
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true });
  test(`a touch tap onto the promotion square opens the picker and it stays open`, async ({ page }) => {
    await seed(page, savedGame({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', opp: 'neutro' }));
    await page.goto('./');
    await page.touchscreen.tap(...(await centre(page, 'a7')));
    await expect(sq(page, 'a7')).toHaveAttribute('aria-label', /selected/);
    await page.touchscreen.tap(...(await centre(page, 'a8')));
    await page.waitForTimeout(400); // the tap's trailing click has arrived by now
    await expect(page.locator('#promo')).toHaveClass(/open/);
    // each choice shows its piece (the first release's picker drew four blank discs)
    for (const img of await page.locator('#promo-pieces button').evaluateAll((bs) => bs.map((b) => getComputedStyle(b).backgroundImage))) expect(img).not.toBe('none');
    const b = await page.locator('[aria-label="Promote to rook"]').boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(sq(page, 'a8')).toHaveAttribute('aria-label', /white rook/);
    expect((await moves(page))[0]).toBe('a8=R');
  });
});

// B5: the panel beside each army belongs to that side, for both colours, and a flip moves them.
test(`the player panels follow the board's orientation`, async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip', color: 'b', chose: 'b', moves: ['e2e4'] }));
  await page.goto('./');
  await expect(page.locator('#moves .san')).toHaveCount(1);
  const layout = () => page.evaluate(() => {
    const mid = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top + r.height / 2; };
    const b = document.getElementById('board').getBoundingClientRect();
    return { me: mid('.player.me'), opp: mid('.player.opp'), boardTop: b.top, boardBottom: b.bottom, boardH: b.height };
  });
  // Playing Black: Black is at the bottom, so you are below the board and the opponent above.
  const a = await layout(), e8 = await centre(page, 'e8'), e1 = await centre(page, 'e1');
  expect(e8[1]).toBeGreaterThan(e1[1]);
  expect(a.me).toBeGreaterThan(a.boardBottom - 1);
  expect(a.opp).toBeLessThan(a.boardTop + 1);
  for (const flips of [1, 2]) {
    await page.click('#btn-options');
    await page.click('#opt-flip');
    await expect(page.locator('#board')).not.toHaveClass(/spinning/, { timeout: 5000 });
    const b = await layout(), [w, k] = [await centre(page, 'e1'), await centre(page, 'e8')];
    const whiteBelow = w[1] > k[1];
    expect(whiteBelow).toBe(flips === 1);
    // after one flip your army (Black) is at the top, and so is your panel
    if (flips === 1) { expect(b.me).toBeLessThan(b.boardTop + 1); expect(b.opp).toBeGreaterThan(b.boardBottom - 1); }
    else { expect(b.me).toBeGreaterThan(b.boardBottom - 1); expect(b.opp).toBeLessThan(b.boardTop + 1); }
    expect(Math.abs(b.boardH - a.boardH)).toBeLessThan(1); // only the order changes: the board keeps its size
  }
  // A new game as White with the board unflipped: you are below again.
  await page.click('#btn-options');
  await page.click('#opt-flip');
  await expect(page.locator('#board')).not.toHaveClass(/spinning/, { timeout: 5000 });
  expect(await page.evaluate(() => document.documentElement.classList.contains('swap'))).toBe(true);
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-solo');
  await page.locator('.opp-card', { hasText: 'Pip' }).click();
  await page.locator('#color-pick button', { hasText: 'White' }).click();
  await page.click('#play');
  await page.click('#abandon-confirm');
  await expect(page.locator('#moves .san')).toHaveCount(0);
  const c = await layout();
  expect(c.me).toBeGreaterThan(c.boardBottom - 1);
  expect(await page.evaluate(() => document.documentElement.classList.contains('swap'))).toBe(false);
});

test.describe('promotion tray on a 393 x 852 screen', () => {
  test.use({ viewport: { width: 393, height: 852 } });
  const WHITE = '8/PPPPPPPP/8/k7/8/8/8/K7 w - - 0 1', BLACK = 'K7/8/8/7k/8/8/pppppppp/8 b - - 0 1';
  for (const [color, flip] of [['w', false], ['w', true], ['b', false], ['b', true]]) {
    test(`every choice fits and takes a tap, on every file (${color === 'w' ? 'White' : 'Black'}${flip ? ', flipped' : ''})`, async ({ page }) => {
      await seed(page, savedGame({ fen: color === 'w' ? WHITE : BLACK, color, chose: color, opp: 'neutro' }),
        { 'neutrochess:v1:settings': JSON.stringify({ schema: 1, rev: 1, data: { sound: false, flip } }) });
      await page.goto('./');
      const [from, to] = color === 'w' ? ['7', '8'] : ['2', '1'];
      for (const f of 'abcdefgh') {
        await page.mouse.click(...(await centre(page, f + from)));
        await page.mouse.click(...(await centre(page, f + to)));
        await expect(page.locator('#promo')).toHaveClass(/open/);
        const out = await page.evaluate(() => [...document.querySelectorAll('#promo-pieces button')].map((b) => {
          const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return `${b.getAttribute('aria-label')}: ${r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && hit === b ? 'ok' : `off (${Math.round(r.left)}-${Math.round(r.right)} x ${Math.round(r.top)}-${Math.round(r.bottom)})`}`;
        }));
        expect(out, `${f}${to}`).toEqual(['queen', 'knight', 'rook', 'bishop'].map((p) => `Promote to ${p}: ok`));
        if (f !== 'h') { await page.keyboard.press('Escape'); await expect(page.locator('#promo')).not.toHaveClass(/open/); continue; }
        const b = await page.locator('#promo [aria-label="Promote to bishop"]').boundingBox(); // the right-hand choice on the right-hand file
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await expect(sq(page, 'h' + to)).toHaveAttribute('aria-label', new RegExp(`${color === 'w' ? 'white' : 'black'} bishop`));
      }
    });
  }
});

test(`a flip says which colour is at the bottom, once`, async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  await page.evaluate(() => {
    const el = document.getElementById('announcer');
    window.__said = [];
    new MutationObserver(() => { if (el.textContent) window.__said.push(el.textContent); }).observe(el, { childList: true, characterData: true, subtree: true });
  });
  await page.click('#btn-plan');
  await page.click('#btn-plan');
  await expect(page.locator('#announcer')).toHaveText('Plan mode off.');
  const flips = () => page.evaluate(() => window.__said.filter((t) => /flipped/i.test(t)));
  await page.click('#btn-options');
  await page.click('#opt-flip');
  await expect(page.locator('#announcer')).toHaveText('Board flipped. Black is at the bottom.');
  await expect(page.locator('#board')).not.toHaveClass(/spinning/);
  await page.click('#btn-options');
  await page.click('#opt-flip');
  await expect(page.locator('#announcer')).toHaveText('Board flipped. White is at the bottom.');
  expect(await flips()).toEqual(['Board flipped. Black is at the bottom.', 'Board flipped. White is at the bottom.']);
});

for (const legacy of ['3d', 'flat']) {
  test(`resume a game with a saved ${legacy} preference`, async ({ page }) => {
    const game = savedGame({ moves: ['e2e4', 'e7e5'] });
    await seed(page, game, { 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: legacy } }) });
    await page.goto('./');
    await expect(sq(page, 'e4')).toHaveAttribute('aria-label', /white pawn/);
    expect(await moves(page)).toEqual(['e4', 'e5']);
    expect(await misplaced2d(page)).toEqual([]);
    await expect(page.locator('#pieces .pc').first()).toHaveCSS('background-image', /data:image\/svg/);
    await page.mouse.click(...await centre(page, 'g1'));
    await page.mouse.click(...await centre(page, 'f3'));
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.moves[2])).toBe('g1f3');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:game')).data.id)).toBe(game.id);
  });
}
