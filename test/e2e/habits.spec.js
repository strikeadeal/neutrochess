// What keeps coming up in your games (DECISIONS.md#habits): four made-up histories get four different coaches, and every
// claim opens the game it came from.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, reachable, noClipping } from './helpers.js';
import { coachHistory } from '../fixtures/coached-games.js';

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const PLAYED = { at: 'marco', last: { id: 'made-up-1', res: 'loss', plays: 'marco', from: 'marco' } };
const FOCUS = { group: 'loose', habit: 'loose', in: 4, of: 10 };
const history = (name, more = {}) => ({ [`${K}settings`]: env({ sound: false, withCoach: true, color: 'b' }), [`${K}coach-history`]: env(coachHistory(name)), ...(name === 'none' ? {} : { [`${K}coach`]: env(PLAYED) }), ...more });
const inGame = (extra) => ({ [`${K}settings`]: env({ sound: false, mode: 'coach', withCoach: true }), [`${K}coach-game`]: env(savedGame({ mode: 'coach', opp: 'bea', plays: 'marco', feedback: true, hi: 'Hello.', said: {}, slips: [], stop: null, ...extra }), 8) });
const read = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), K + key);
const start = async (page) => { await page.goto('./'); await page.click('#tab-solo'); await page.click('#play'); await expect(page.locator('#home')).not.toHaveClass(/open/); };

test.use({ viewport: { width: 393, height: 852 } }); // the iPhone 14 Pro
test.beforeEach(async ({ page }) => { page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message)); });
test.afterEach(async ({ page }) => { expect(page.errors).toEqual([]); });

for (const [name, words, focus, eased] of [
  ['none', 'Hi, I’m Bea. I’ll play like Marco today, about 1050. Play your moves, and I’ll stop you when something matters.', null, null],
  ['few', 'I’ve seen 2 games of yours, too few to know your habits. Let’s take it move by move.', null, null],
  ['weak', 'In 4 of your last 10 games, you left something that could be won. Before you let go of a piece, ask what could take it on its new square.', FOCUS, null],
  ['eased', 'In 4 of 6 earlier games with me, you left something that could be won. In the last 5, not once.', null, 'loose'],
]) {
  test(`a history with ${name}: what she says as you sit down`, async ({ page }) => {
    await seed(page, null, history(name));
    await start(page);
    await expect(page.locator('#coach-text')).toHaveText(words);
    const g = (await read(page, 'coach-game')).data;
    expect([g.focus, g.eased]).toEqual([focus, eased]);
    await expect(page.locator('#coach-games')).toBeVisible({ visible: !!(focus || eased) });
  });
}

test('the game opens before she has read your past games, and her words follow', async ({ page }) => {
  await seed(page, null, history('weak'));
  await page.goto('./');
  await page.click('#tab-solo');
  const at = await page.evaluate(() => { document.querySelector('#play').click(); const g = window.__nc.coach(); return { focus: g.focus, open: document.querySelector('#home').classList.contains('open') }; });
  expect(at).toEqual({ focus: null, open: false }); // the same task as the tap: a dozen games took 160 ms (DECISIONS.md#habits)
  await expect(page.locator('#coach-text')).toHaveText(/^In 4 of your last 10 games, /);
  expect((await read(page, 'coach-game')).data.focus).toEqual(FOCUS);
});

test('closed before she has read your past games: her words and the focus are there when it reopens', async ({ page }) => {
  await seed(page, null, history('weak'));
  await page.goto('./');
  await page.click('#tab-solo');
  await page.evaluate(() => { document.querySelector('#play').click(); location.reload(); });
  await expect(page.locator('#coach-text')).toHaveText(/^In 4 of your last 10 games, /);
  expect((await read(page, 'coach-game')).data.focus).toEqual(FOCUS);
});

const sizes = async (page, check) => {
  for (const [w, h] of [[393, 852], [375, 667], [320, 568]]) for (const px of [16, 22, 28, 34]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((v) => { document.documentElement.style.setProperty('font-size', `${v}px`, 'important'); dispatchEvent(new Event('resize')); }, px);
    const t = await page.evaluate(() => { const e = document.getElementById('coach-text'); return { said: e.textContent, over: e.scrollHeight - e.clientHeight }; });
    expect(t.over, `${w}x${h} at ${px} px: ${t.said}`).toBeLessThanOrEqual(1);
    check(t.said);
  }
};
for (const [name, extra, whole] of [
  ['what keeps coming up', { focus: { group: 'double', habit: 'lined', in: 4, of: 10 }, hi: 'Hi, I’m Bea. In 4 of your last 10 games, you let in a double attack, a pin, a skewer or a discovered attack. Watch for pieces lined up with your king or queen. That’s where pins and skewers come from.' }, /a discovered attack\.|^Tactics allowed: 4 of your last 10 games\.$/],
  ['what has eased', { eased: 'loose', hi: 'In 4 of 6 earlier games with me, you left something that could be won. In the last 5, not once.' }, /not once/], // never only the half that went wrong
  ['the habit coming up', { color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3', 'd8h4'], stop: 4, focus: FOCUS, said: { 4: { ply: 4, fen: 'x', uci: 'd8h4', san: 'Qh4', kind: 'blunder', before: -30, now: 1000, sort: 'reason', how: 'take', habit: 'loose', why: 'My knight can take your queen on h4 for nothing.', better: '', hint: 'Look at what can take your queen on h4.', line: { after: true, moves: ['f3h4'] }, arrows: [] } } }, /Look at what can take your queen on h4\.$/],
]) {
  test(`${name}: her words fit at any size, and always say the whole of it`, async ({ page }) => {
    await seed(page, null, inGame(extra));
    await page.goto('./?debugsafe=59,34');
    await expect(page.locator('#coach-text')).not.toBeEmpty();
    await sizes(page, (said) => expect(said).toMatch(whole));
  });
}

test('each claim opens its game at the move, and the game in progress stays', async ({ page }) => {
  await seed(page, null, history('weak'));
  await start(page);
  await page.waitForFunction(() => document.body.dataset.state === 'player');
  const playing = (await read(page, 'coach-game')).data.id;
  await page.click('#coach-games');
  await expect(page.locator('#habits-body h3')).toHaveText(['Pieces left open']);
  await expect(page.locator('#habits-body')).toContainText('From your last 10 games of ten moves or more, all with me.');
  const rows = page.locator('#habits-body .past');
  await expect(rows).toHaveCount(4); // as many as she claimed
  await expect(rows.first()).toContainText('2…Qh4 · Blunder');
  await expect(rows.first()).toContainText('My knight can take your queen on h4 for nothing.');
  await reachable(page, '#sheet-habits');
  await noClipping(page, '#sheet-habits');
  await rows.nth(1).click();
  await expect(page.locator('#sheet-habits')).not.toHaveClass(/open/);
  await expect(page.locator('#coach-head')).toContainText('Qh4');
  await expect(page.locator('#coach-text')).toContainText('My knight can take your queen on h4 for nothing.');
  expect((await read(page, 'coach-game')).data.id).toBe(playing);
  await page.click('.actions button >> nth=0');
  await page.click('#opt-home');
  await page.click('#tab-home');
  await expect(page.locator('#continue-coach')).toBeVisible();
});

test('from Computer: the list is there before you play, and says so when there’s nothing yet', async ({ page }) => {
  await seed(page, null, history('none'));
  await page.goto('./');
  await page.click('#tab-solo');
  await page.click('#plate-habits');
  await expect(page.locator('#habits-body')).toHaveText('I haven’t seen a finished game of yours yet. I call it a habit once the same thing comes up in 3 different games.');
  await page.click('#sheet-habits [data-close]');
  await page.locator('.opp-card', { hasText: 'Pip' }).click();
  await expect(page.locator('#plate-habits')).toBeHidden(); // hers alone
});

test('games against others count once checked, by what one move proves, and without her words', async ({ page }) => {
  const h = coachHistory('weak').games, marco = Object.fromEntries(Object.entries(h).map(([id, { at, g }]) => {
    const own = Object.values(g.said), slip = own.find((n) => n.kind === 'blunder'), evals = Array.from({ length: g.moves.length + 1 }, () => 0), best = evals.map(() => null);
    if (slip) for (let i = 0; i <= g.moves.length; i++) evals[i] = i < slip.ply - 1 ? 0 : i === slip.ply - 1 ? slip.before : i % 2 ? -slip.now : slip.now;
    if (slip) { best[slip.ply - 1] = 'b8c6'; best[slip.ply] = slip.line.moves[0]; }
    return [id, { at, g: { ...g, id, mode: undefined, opp: 'marco', said: undefined, slips: undefined, focus: undefined }, s: { evals, best, second: [], book: [], checked: {} } }];
  }));
  await seed(page, null, { [`${K}settings`]: env({ sound: false, withCoach: true, color: 'b' }), [`${K}history`]: env({ games: marco }) });
  await start(page);
  await expect(page.locator('#coach-text')).toHaveText(/^Hi, I’m Bea\. In 4 of your last 10 games, you left something that could be won\./);
  await page.click('#coach-games');
  await expect(page.locator('#habits-body .past').first()).toContainText('Against Marco');
  await expect(page.locator('#habits-body .past').first()).not.toContainText('My knight');
  await expect(page.locator('#habits-body .note')).toContainText('there may be more');
});

test('the habit you’re working on: she says so when it comes up, and again in the full explanation and at the end', async ({ page }) => {
  await seed(page, null, inGame({ color: 'b', chose: 'b', moves: ['e2e4', 'e7e5', 'g1f3'], focus: FOCUS }));
  await page.goto('./');
  await move(page, 'd8', 'h4');
  await page.waitForFunction(() => window.__nc.coach().stopped, null, { timeout: 30000 });
  await expect(page.locator('#coach-text')).toHaveText(/^This is what we’re working on\. /);
  await page.click('#coach-go');
  await page.click('#coach-more');
  await expect(page.locator('#coach-body')).toContainText('In 4 of the 10 games before this one, you left something that could be won.');
  await page.click('#sheet-coach [data-close]');
  await page.click('#btn-resign');
  await page.locator('.sheet.open button', { hasText: /^Resign/ }).first().click();
  await expect(page.locator('#over-focus')).toHaveText('Our focus: pieces left open, once this game.');
});

test('a good move that answers it is praised for that, and a clean game says so', async ({ page }) => {
  const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'd4b5', 'a7a6'];
  await seed(page, null, inGame({ moves, focus: FOCUS }));
  await page.goto('./');
  await move(page, 'b5', 'c3');
  await expect(page.locator('#coach-text')).toHaveText('Good: my pawn was attacking your knight, and now it’s safe. That’s what we’re working on.', { timeout: 30000 });
  await page.waitForFunction(() => document.body.dataset.state === 'player' && Object.keys(window.__nc.coach().said).length === 6);
  await page.click('#btn-resign');
  await page.locator('.sheet.open button', { hasText: /^Resign/ }).first().click();
  await expect(page.locator('#over-focus')).toHaveText('Our focus: pieces left open, not once this game.');
});
