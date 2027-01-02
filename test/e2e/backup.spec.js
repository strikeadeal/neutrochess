// Home > Settings > Backup: one file of every save, and a restore that adds it to what's here (DECISIONS.md#backup).
import { test, expect } from '@playwright/test';
import { savedGame, seed, reachable, noClipping, moves, waitState } from './helpers.js';

const K = 'neutrochess:v1:', env = (data, schema = 1) => JSON.stringify({ schema, rev: 3, tab: 'seed', at: 5, data });
const won = { result: '1-0', reason: 'checkmate' }, MATE = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7'];
const LIVE = savedGame({ id: 'live1', opp: 'tomasz', moves: ['e2e4', 'e7e5'] }), PAST = savedGame({ id: 'past1', opp: 'rosa', moves: MATE, result: won, endedAt: 1767000000000 });
const SAVES = {
  [`${K}settings`]: env({ sound: false, theme: 'walnut', names: ['Ann', 'B <3'] }),
  [`${K}records`]: env({ games: { past1: { opp: 'rosa', res: 'win', color: 'w', plies: 7, at: 1767000000000 } } }),
  [`${K}history`]: env({ games: { past1: { at: 1767000000000, g: PAST } } }),
  [`${K}duo-records`]: env({ games: { d1: { w: 'Ann', b: 'B <3', res: '1-0', reason: 'resign', plies: 9, at: 1766000000000 } } }),
  [`${K}puzzles`]: env({ att: { a: [10, 1, 900], b: [11, 0, 950] }, daily: {} }),
  [`${K}courses`]: env({ lines: { 'endings/rook': { learnt: 1, box: 1, due: 9e12, done: 2, drills: 1, misses: 0, at: 2 } } }),
  [`${K}story`]: env({ beaten: { pip: { at: 3, gid: 'x', ladder: 13 } }, seen: { prologue: 1, 'ch:1': 1, 'intro:pip': 1, 'onward:pip': 1 }, last: 'w' }),
};
// The share sheet, as iOS answers: what was shared is kept, and the next answer can be set.
const sharing = (page, answer = 'ok') => page.addInitScript((how) => {
  window.shared = []; window.answer = how;
  navigator.canShare = ({ files }) => files.length === 1;
  navigator.share = async ({ files, ...rest }) => { window.shared.push({ name: files[0].name, type: files[0].type, text: await files[0].text(), rest }); if (window.answer !== 'ok') throw new DOMException('no', window.answer); };
}, answer);
const openSettings = async (page) => { await expect(page.locator('#home')).toHaveClass(/open/); await page.click('#go-settings'); await expect(page.locator('#settings')).toHaveClass(/open/); };
const home = async (page) => { if (!await page.locator('#home.open').count()) { await page.click('#btn-options'); await page.click('#opt-home'); } };
const all = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).sort()));
const give = (page, text, name = 'NeutroChess backup.txt') => page.locator('#restore-file').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });
const file = (saves = SAVES, game = LIVE, extra = {}) => JSON.stringify({ app: 'NeutroChess', format: 1, at: Date.UTC(2026, 11, 30, 2), saves: { ...Object.fromEntries(Object.entries(saves).map(([k, v]) => [k.slice(K.length), JSON.parse(v)])), ...(game && { game: JSON.parse(env(game)) }), ...extra } });

test('Save a backup shares one file, and a new phone gets everything back from it', async ({ page, browser }) => {
  await sharing(page);
  await seed(page, LIVE, SAVES);
  await page.goto('./');
  await home(page);
  await openSettings(page);
  await expect(page.locator('#backup-when')).toHaveText('Not saved yet');
  await page.click('#backup-save');
  await expect(page.locator('#toast')).toHaveText('Backup saved');
  await expect(page.locator('#backup-when')).toHaveText(/^Last saved .*\d{4}$/);
  const [{ name, type, text, rest }] = await page.evaluate(() => window.shared);
  expect(name).toMatch(/^NeutroChess-backup-\d{4}-\d\d-\d\d\.txt$/);
  expect([type, rest]).toEqual(['text/plain', {}]); // a title or text would be saved as a second file
  const was = await all(page);

  const now = await (await browser.newContext()).newPage(), errors = [];
  now.on('pageerror', (e) => errors.push(e.message));
  await now.goto('./');
  await openSettings(now);
  await give(now, text);
  await expect(now.locator('#restore-title')).toHaveText('Restore this backup?');
  await expect(now.locator('#restore-adds')).toHaveText('Adds 2 games, 2 puzzles, 1 course lesson and 1 Story win. What you hadn’t finished and your settings come back too.');
  expect(await now.evaluate(() => localStorage.getItem('neutrochess:v1:records'))).toBeNull(); // nothing until you say so
  await now.click('#restore-go');
  await expect(now.locator('#toast')).toHaveText('Backup restored');
  await expect(now.locator('#home')).toHaveClass(/open/);
  await expect(now.locator('html')).toHaveAttribute('data-theme', 'walnut');
  const is = await all(now);
  for (const k of Object.keys(SAVES).filter((x) => !x.endsWith('settings'))) expect(JSON.parse(is[k]).data, k).toEqual(JSON.parse(was[k]).data);
  expect(JSON.parse(is[`${K}settings`]).data.names).toEqual(['Ann', 'B <3']);
  await now.click('#go-records');
  await expect(now.locator('#records-body')).toContainText('B <3');
  await now.click('#records [data-back]');
  await now.click('#continue-game');
  await waitState(now, 'player');
  await expect(now.locator('#opp-name')).toContainText('Tomasz');
  expect(await moves(now)).toEqual(['e4', 'e5']);
  expect(errors).toEqual([]);
  await now.context().close();
});

test('closing the share sheet saves nothing and says nothing; where files can’t be shared it downloads', async ({ page }) => {
  await sharing(page, 'AbortError');
  await seed(page, null, SAVES);
  await page.goto('./');
  await openSettings(page);
  await page.click('#backup-save');
  await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
  await page.waitForTimeout(150);
  await expect(page.locator('#backup-when')).toHaveText('Not saved yet');
  await expect(page.locator('#toast')).not.toHaveClass(/show/);
  await page.evaluate(() => { navigator.canShare = () => false; });
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#backup-save')]);
  expect(d.suggestedFilename()).toMatch(/^NeutroChess-backup-\d{4}-\d\d-\d\d\.txt$/);
  await expect(page.locator('#backup-when')).toHaveText(/^Last saved/);
});

test('a phone in use keeps its game on the board and its settings, and gains the rest; twice adds nothing', async ({ page }) => {
  await seed(page, savedGame({ id: 'mine', opp: 'marco', moves: ['d2d4', 'd7d5'] }), { [`${K}settings`]: env({ sound: false, theme: 'slate' }), [`${K}records`]: env({ games: { m1: { opp: 'pip', res: 'win', color: 'w', plies: 20, at: 9 } } }) });
  await page.goto('./');
  await home(page);
  await openSettings(page);
  await give(page, file());
  await expect(page.locator('#restore-adds')).toHaveText('Adds 2 games, 2 puzzles, 1 course lesson and 1 Story win. What’s already here stays.');
  await page.click('#restore-go');
  await expect(page.locator('#toast')).toHaveText('Backup restored');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'slate');
  const is = await all(page);
  expect(JSON.parse(is[`${K}game`]).data.id).toBe('mine');
  expect(Object.keys(JSON.parse(is[`${K}records`]).data.games).sort()).toEqual(['m1', 'past1']);
  await openSettings(page);
  await give(page, file());
  await expect(page.locator('#restore-title')).toHaveText('Nothing to restore');
  await expect(page.locator('#restore-adds')).toHaveText('Everything in this backup is already here.');
  await expect(page.locator('#restore-go')).toBeHidden();
});

test('what was unfinished comes back to a phone in use when nothing is in its place', async ({ page }) => {
  await seed(page, null, { [`${K}settings`]: env({ sound: false }), [`${K}records`]: SAVES[`${K}records`] });
  await page.goto('./');
  await openSettings(page);
  await give(page, file({}));
  await expect(page.locator('#restore-adds')).toHaveText('What you hadn’t finished comes back. What’s already here stays.');
});

test('a game on the board gives way only if it hasn’t started, and the page leaving can’t write over what came back', async ({ page }) => {
  await seed(page, savedGame({ id: 'mine', opp: 'marco' }), { [`${K}settings`]: env({ sound: false }) });
  await page.goto('./');
  await home(page);
  await openSettings(page);
  await give(page, file());
  await page.click('#restore-go');
  await expect(page.locator('#toast')).toHaveText('Backup restored');
  expect(JSON.parse((await all(page))[`${K}game`]).data.id).toBe('live1');
});

test('a newer, damaged or unrelated file is refused, says why, and changes nothing; so does Cancel', async ({ page }) => {
  await seed(page, null, SAVES);
  await page.goto('./');
  await openSettings(page);
  const before = await all(page);
  for (const [text, why] of [
    [file(SAVES, LIVE, { studies: { schema: 1, data: {} } }), /from a newer version of NeutroChess\. Update the app/],
    [file(SAVES, LIVE, { game: { schema: 1, data: { id: 'x', fen: 'no', moves: [] } } }), /damaged, so nothing was changed/],
    [file().slice(0, -30), /isn’t a complete NeutroChess backup/],
    ['[Event "?"]\n\n1.e4 e5 *', /isn’t a complete NeutroChess backup/],
  ]) {
    await give(page, text);
    await expect(page.locator('#restore-title')).toHaveText('This can’t be restored');
    await expect(page.locator('#restore-adds')).toHaveText(why);
    await expect(page.locator('#restore-go')).toBeHidden();
    await page.locator('#sheet-restore [data-close]').click();
    await expect(page.locator('#backup-restore')).toBeFocused();
  }
  await give(page, file({}, savedGame({ id: 'other', moves: ['e2e4', 'c7c5'] })));
  await expect(page.locator('#restore-go')).toBeVisible();
  await page.locator('#sheet-restore [data-close]').click();
  expect(await all(page)).toEqual(before);
});

test('no room for it: the question stays up, says so, and nothing has changed', async ({ page }) => {
  await seed(page, null, { [`${K}settings`]: env({ sound: false }) });
  await page.goto('./');
  await openSettings(page);
  const before = await all(page);
  await page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.endsWith('story')) throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v); }; });
  await give(page, file());
  await page.click('#restore-go');
  await expect(page.locator('#restore-adds')).toHaveText('There isn’t enough room on this device, so nothing was changed.');
  await expect(page.locator('#restore-go')).toBeHidden();
  expect(await all(page)).toEqual(before);
});

for (const px of [16, 28]) test(`the Backup rows and the question fit at ${px} px`, async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.addInitScript((n) => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${n}px`; }), px);
  await seed(page, null, SAVES);
  await page.goto('./?debugsafe=59,34');
  await openSettings(page);
  await page.locator('#backup-restore').scrollIntoViewIfNeeded();
  await reachable(page, '#settings');
  await noClipping(page, '#settings');
  await give(page, file({}, LIVE));
  await expect(page.locator('#sheet-restore')).toHaveClass(/open/);
  await page.waitForTimeout(400);
  await reachable(page, '#sheet-restore');
  await noClipping(page, '#sheet-restore');
});
