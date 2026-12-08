// The board in both designs (3D, and the first release's 2D): hit-testing on every square, both colours and three
// phone sizes; the view preference and switching mid-game; the camera orbit on flip; reduced motion; promotion by
// touch. Geometry comes from the app itself (window.__nc, exposed only under automation) and is checked against real
// pointer taps.
import { test, expect } from '@playwright/test';
import { seed, savedGame, sq, waitState, moves } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

const VIEW = (v) => ({ 'neutrochess:v1:view': JSON.stringify({ schema: 1, rev: 1, data: { view: v } }) });
const PHONES = [{ name: 'SE', width: 375, height: 667 }, { name: '393', width: 393, height: 852 }, { name: 'Pro Max', width: 430, height: 932 }];
// A middlegame with pieces on every rank, so silhouettes overlap squares behind them.
const MID = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'e4c3', 'b2c3', 'b4c3', 'd1b3', 'c3a1'];

for (const ph of PHONES) {
  for (const view of ['3d', '2d']) {
    test.describe(`${ph.name} ${view}`, () => {
      test.use({ viewport: { width: ph.width, height: ph.height } });
      for (const color of ['w', 'b']) {
        test(`every square is hit at its centre and through its piece (${color === 'w' ? 'white' : 'black'})`, async ({ page }) => {
          const start = color === 'b' ? ['e2e4'] : [], mid = color === 'b' ? MID.slice(0, 19) : MID; // the player to move
          await seed(page, savedGame({ color, chose: color, moves: start }), VIEW(view));
          await page.goto('./');
          for (const ms of [start, mid]) {
            if (ms === mid) { // same page: write the next position and relaunch
              await page.evaluate((g) => localStorage.setItem('neutrochess:v1:game', JSON.stringify({ schema: 1, rev: 9, tab: 'seed', at: 0, data: g })), savedGame({ color, chose: color, moves: mid }));
              await page.reload();
            }
            await expect(page.locator('html')).toHaveClass(/assets-ready/);
            await expect(page.locator('#moves .san')).toHaveCount(ms.length);
            const r = await page.evaluate(() => {
              const g = window.__nc.squareGeometry(), bad = [];
              for (const s of g) {
                if (window.__nc.hitName(s.cx, s.cy) !== s.name) bad.push(`${s.name} centre`);
                if (s.aim && window.__nc.hitName(s.aim.x, s.aim.y) !== s.name) bad.push(`${s.name} piece`);
                // the inner part of every square stays its own, whatever stands in front of it
                for (const [dx, dy] of [[-0.3, 0], [0.3, 0], [0, 0.3]]) if (window.__nc.hitName(s.cx + dx * s.w, s.cy + dy * s.h) !== s.name) bad.push(`${s.name} ${dx},${dy}`);
              }
              return { bad, minW: Math.min(...g.map((s) => s.w)), minH: Math.min(...g.map((s) => s.h)), view: window.__nc.view() };
            });
            expect(r.view).toBe(view);
            expect(r.bad, 'taps that would land on another square').toEqual([]);
            // Floors from DECISIONS.md section 15: no square smaller than this, on the smallest phone too.
            expect(r.minW).toBeGreaterThan(view === '2d' ? 46 : 43);
            expect(r.minH).toBeGreaterThan(view === '2d' ? 46 : 36);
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
}

test('the view is a remembered preference in its own key; settings keep their shape', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  const before = await page.evaluate(() => localStorage.getItem('neutrochess:v1:settings'));
  expect(await page.evaluate(() => window.__nc.view())).toBe('3d');
  await page.click('#btn-options');
  await page.click('.views button[data-view="2d"]');
  await expect(page.locator('.views button[data-view="2d"]')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => window.__nc.view())).toBe('2d');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:view'))).data).toEqual({ view: '2d' });
  expect(await page.evaluate(() => localStorage.getItem('neutrochess:v1:settings'))).toBe(before);
  await page.click('#sheet-options [data-close]');
  // a move works in the 2D view, then the choice survives a relaunch
  await page.mouse.click(...(await centre(page, 'e2')));
  await page.mouse.click(...(await centre(page, 'e4')));
  await waitState(page, 'player');
  expect((await moves(page))[0]).toBe('e4');
  await page.reload();
  expect(await page.evaluate(() => window.__nc.view())).toBe('2d');
  expect(await page.evaluate(() => document.documentElement.dataset.view)).toBe('2d'); // set before the first paint
  const g = await page.evaluate(() => window.__nc.squareGeometry().find((s) => s.name === 'a8'));
  expect(Math.abs(g.w - g.h)).toBeLessThan(0.5); // a flat grid: square squares
});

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
  test('flat squares and vector pieces, nothing from the 3D look loaded', async ({ page }) => {
    await seed(page, savedGame({ moves: ['e2e4', 'e7e5'] }), VIEW('2d'));
    await page.goto('./');
    await expect(page.locator('#moves .san')).toHaveCount(2);
    const r = await page.evaluate(() => ({
      light: getComputedStyle(document.querySelector('#squares .sq:not(.d)')).backgroundColor,
      dark: getComputedStyle(document.querySelector('#squares .sq.d')).backgroundColor,
      piece: getComputedStyle(document.querySelector('#pieces .pc')).backgroundImage,
      sides: [...document.querySelectorAll('#scene .b-side, #b-drop, #shadows')].map((e) => getComputedStyle(e).display),
      webp: performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.endsWith('.webp')),
    }));
    expect(r.light).toBe('rgb(233, 230, 210)'); // the first release's Sage colours
    expect(r.dark).toBe('rgb(90, 138, 87)');
    expect(r.piece).toContain('data:image/svg+xml');
    expect(r.sides.every((d) => d === 'none')).toBe(true);
    expect(r.webp, 'no 3D images requested at launch').toEqual([]);
    expect(await misplaced2d(page)).toEqual([]);
  });

  test('flip puts every piece on its new square', async ({ page }) => {
    // The first release relabelled the squares on a flip but left pieces that hadn't moved where they were.
    await seed(page, savedGame({ opp: 'pip', moves: ['e2e4', 'e7e5'] }), VIEW('2d'));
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

  test('switching 3D -> 2D -> 3D mid-game keeps the position, and moves work in each', async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip' }));
    await page.goto('./');
    await page.mouse.click(...(await centre(page, 'e2')));
    await page.mouse.click(...(await centre(page, 'e4')));
    await waitState(page, 'player');
    for (const v of ['2d', '3d']) {
      await page.click('#btn-options');
      await page.click(`.views button[data-view="${v}"]`);
      await expect.poll(() => page.evaluate(() => window.__nc.view())).toBe(v);
      await page.click('#sheet-options [data-close]');
      await expect(page.locator('#pieces .pc')).toHaveCount(32);
      expect(await page.evaluate(() => document.getElementById('app').scrollTop)).toBe(0); // WebKit scrolled the game off screen here
      if (v === '2d') expect(await misplaced2d(page)).toEqual([]);
      const n = (await moves(page)).length, [from, to] = v === '2d' ? ['d2', 'd4'] : ['g1', 'f3'];
      const s = await page.evaluate((x) => window.__nc.squareGeometry().find((q) => q.name === x), from);
      await page.mouse.click(s.aim.x, s.aim.y);
      await page.mouse.click(...(await centre(page, to)));
      await expect.poll(async () => (await moves(page)).length).toBeGreaterThan(n);
      await waitState(page, 'player');
    }
    expect(await page.locator('#shadows .pcs').count()).toBe(await page.locator('#pieces .pc').count()); // 3D again: a shadow per piece
  });
});

async function centre(page, name) {
  const s = await page.evaluate((n) => window.__nc.squareGeometry().find((x) => x.name === n), name);
  return [s.cx, s.cy];
}

test('flip orbits the camera and lands flipped; a tap during the orbit finishes it at once', async ({ page }) => {
  await seed(page, savedGame({ opp: 'pip' }));
  await page.goto('./');
  const a1 = await centre(page, 'a1');
  await page.click('#btn-options');
  await page.click('#opt-flip');
  await expect(page.locator('#board')).toHaveClass(/spinning/);
  await page.mouse.click(...a1); // mid-orbit: finishes the orbit, then is handled as a normal tap
  await expect(page.locator('#board')).not.toHaveClass(/spinning/);
  const after = await centre(page, 'a1');
  expect(after[1]).toBeLessThan(a1[1] - 100); // a1 is now on the far side
  expect(after[0]).toBeGreaterThan(a1[0] + 200);
  await page.mouse.click(...(await centre(page, 'e2')));
  await expect(sq(page, 'e2')).toHaveAttribute('aria-label', /selected/);
});

for (const view of ['3d', '2d']) {
  test(`captured pieces are drawn whole beside the name (${view})`, async ({ page }) => {
    await seed(page, savedGame({ moves: MID }), VIEW(view)); // White is behind: the row ends with an icon, not "+n"
    await page.goto('./');
    await expect(page.locator('#me-captures .cap')).toHaveCount(2);
    await expect(page.locator('#me-captures > :last-child')).toHaveClass(/cap/);
    for (const id of ['me-captures', 'opp-captures']) {
      const box = await page.evaluate((i) => { const c = document.getElementById(i); return { scroll: c.scrollWidth, client: c.clientWidth }; }, id);
      expect(box.scroll, `${id}: nothing cut off`).toBeLessThanOrEqual(box.client);
    }
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('moves land at once and the mated king is down immediately', async ({ page }) => {
    await seed(page, savedGame({ moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] }));
    await page.goto('./');
    await page.mouse.click(...(await centre(page, 'h5')));
    await page.mouse.click(...(await centre(page, 'f7')));
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#scene')).length);
    expect(running).toBe(0);
    await expect(page.locator('#pieces .pc.fallen')).toHaveCount(1);
    await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  });
});

test.describe('touch', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const view of ['3d', '2d']) test(`a touch tap onto the promotion square opens the picker and it stays open (${view})`, async ({ page }) => {
    await seed(page, savedGame({ fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', opp: 'neutro' }), VIEW(view));
    await page.goto('./');
    await page.touchscreen.tap(...(await centre(page, 'a7')));
    await expect(sq(page, 'a7')).toHaveAttribute('aria-label', /selected/);
    await page.touchscreen.tap(...(await centre(page, 'a8')));
    await page.waitForTimeout(400); // the tap's trailing click has arrived by now
    await expect(page.locator('#promo')).toHaveClass(/open/);
    // each choice shows its piece (the first release's picker drew four blank discs)
    for (const img of await page.locator('#promo button').evaluateAll((bs) => bs.map((b) => getComputedStyle(b).backgroundImage))) expect(img).not.toBe('none');
    const b = await page.locator('[aria-label="Promote to rook"]').boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(sq(page, 'a8')).toHaveAttribute('aria-label', /white rook/);
    expect((await moves(page))[0]).toBe('a8=R');
  });
});

// B5: the panel beside each army belongs to that side, in both views and for both colours, and a flip moves them.
for (const view of ['3d', '2d']) {
  test(`the player panels follow the board's orientation (${view})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip', color: 'b', chose: 'b', moves: ['e2e4'] }), VIEW(view));
    await page.goto('./');
    await expect(page.locator('#moves .san')).toHaveCount(1);
    const layout = () => page.evaluate(() => {
      const mid = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top + r.height / 2; };
      const b = document.getElementById('board').getBoundingClientRect();
      return { me: mid('.player.me'), opp: mid('.player.opp'), boardTop: b.top, boardBottom: b.bottom, boardH: b.height, s0: window.__nc.camera().s0 };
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
      if (view === '3d') expect(Math.abs(b.s0 - a.s0)).toBeLessThan(0.01);
    }
    // A new game as White with the board unflipped: you are below again.
    await page.click('#btn-options');
    await page.click('#opt-flip');
    await expect(page.locator('#board')).not.toHaveClass(/spinning/, { timeout: 5000 });
    expect(await page.evaluate(() => document.documentElement.classList.contains('swap'))).toBe(true);
    await page.click('#btn-options');
    await page.click('#opt-home');
    await page.locator('.opp-card', { hasText: 'Pip' }).click();
    await page.locator('#color-pick button', { hasText: 'White' }).click();
    await page.click('#play');
    await page.click('#abandon-confirm');
    await expect(page.locator('#moves .san')).toHaveCount(0);
    const c = await layout();
    expect(c.me).toBeGreaterThan(c.boardBottom - 1);
    expect(await page.evaluate(() => document.documentElement.classList.contains('swap'))).toBe(false);
  });
}

// B2 (REVIEW rank 3): the 3D promotion tray, beside the promotion square and clamped on screen, keeps all four choices on a
// 393 pt screen on every file, for either side and either way up. Its width left out the three 6 px gaps between the
// buttons, so on the right-hand files the bishop hung 10 px off the edge. Each choice must be where a tap lands on it.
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
        const out = await page.evaluate(() => [...document.querySelectorAll('#promo button')].map((b) => {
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

// B6 (REVIEW rank 3): Flip says which colour is now at the bottom, once, when the board has turned: after the orbit, after a
// tap that finishes it early, and in 2D, where it turns at once. Before, nothing was said and the announcer kept its last
// words ("Plan mode off.").
for (const view of ['3d', '2d']) {
  test(`a flip says which colour is at the bottom, once (${view})`, async ({ page }) => {
    await seed(page, savedGame({ opp: 'pip' }), VIEW(view));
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
    const a1 = await centre(page, 'a1');
    await page.click('#btn-options');
    await page.click('#opt-flip');
    await expect(page.locator('#announcer')).toHaveText('Board flipped. Black is at the bottom.');
    await expect(page.locator('#board')).not.toHaveClass(/spinning/);
    await page.click('#btn-options');
    await page.click('#opt-flip');
    if (view === '3d') {
      await expect(page.locator('#board')).toHaveClass(/spinning/);
      await page.mouse.click(...a1); // mid-orbit: finishes it at once
    }
    await expect(page.locator('#announcer')).toHaveText('Board flipped. White is at the bottom.');
    await page.waitForTimeout(1200); // longer than an orbit: nothing more is said
    expect(await flips()).toEqual(['Board flipped. Black is at the bottom.', 'Board flipped. White is at the bottom.']);
  });
}
