// A game from a set position (DECISIONS §26): Play here from a finished game, and starting from a pasted FEN or PGN game.
import { test, expect } from '@playwright/test';
import { seed, savedGame, duoGame, move, waitState, stored, moves, START } from './helpers.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const SOUND_OFF = { 'neutrochess:v1:settings': env({ sound: false }) };
const raw = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
const recordIds = async (page, key = 'records') => Object.keys(JSON.parse((await raw(page, `neutrochess:v1:${key}`)) || '{"data":{"games":{}}}').data.games);
const saved = async (page) => (await stored(page)).data;
const san = (page, ply) => page.locator(`#moves .san[data-ply="${ply}"]`);

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.errors = errors;
});
test.afterEach(async ({ page }) => { expect(page.errors, 'no console errors').toEqual([]); });

test('Play here: a new game from where the review stands; Undo stops there, Rematch starts there again, and only the first game is recorded', async ({ page }) => {
  const g = savedGame({ opp: 'rosa', moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'] });
  await seed(page, g, SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await expect(page.locator('#btn-here')).toBeHidden(); // only once the game is over
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#btn-resign')).toBeHidden(); // Play here takes its place
  await expect(page.locator('#btn-here')).toBeEnabled();
  await expect(page.locator('#btn-here')).toHaveAccessibleName('Play here: a new game from this position');
  expect(await recordIds(page)).toEqual([g.id]);

  await san(page, 3).click(); // the review, after 2. Nf3: Black to move
  await page.click('#btn-here');
  await expect(page.locator('#announcer')).toHaveText('New game against Rosa from move 2, black to move. You play white.');
  await waitState(page, 'player'); // Rosa replied from there
  let s = await saved(page);
  expect(s.id).not.toBe(g.id);
  expect(s.from).toEqual({ by: 'review', ply: 3 });
  expect(s.moves.slice(0, 3)).toEqual(['e2e4', 'e7e5', 'g1f3']); // the way here stays: the move list, castling rights, repetitions
  expect(s.moves).toHaveLength(4);
  expect((await moves(page)).slice(0, 3)).toEqual(['e4', 'e5', 'Nf3']);
  await expect(page.locator('#btn-undo')).toBeDisabled(); // nothing of yours to take back yet
  await expect(page.locator('#btn-resign')).toBeVisible();
  await expect(page.locator('#btn-here')).toBeHidden();

  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  await page.click('#btn-undo');
  await expect.poll(async () => (await saved(page)).moves.length).toBe(4); // back to Rosa's first reply, never past the start
  await expect(page.locator('#btn-undo')).toBeDisabled();

  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#over-stats')).toHaveText(/^From a set position, not recorded · /);
  expect(await recordIds(page)).toEqual([g.id]); // the first game's loss, and nothing for this one
  await page.click('#over-rematch');
  await waitState(page, 'player');
  s = await saved(page);
  expect(s.from).toEqual({ by: 'review', ply: 3 });
  expect(s.moves.slice(0, 3)).toEqual(['e2e4', 'e7e5', 'g1f3']); // the same start again
});

test('Play here needs a position that can be played: not at mate, but a move earlier', async ({ page }) => {
  await seed(page, savedGame({ color: 'b', chose: 'b', moves: ['f2f3', 'e7e5', 'g2g4'] }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await move(page, 'd8', 'h4'); // mate
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#btn-here')).toBeDisabled();
  await san(page, 3).click();
  await expect(page.locator('#btn-here')).toBeEnabled();
  await page.click('#btn-here');
  await waitState(page, 'player'); // Black to move, and you play Black
  expect((await saved(page)).moves).toEqual(['f2f3', 'e7e5', 'g2g4']);
});

test('Play here, two players: the same seats and names, from the position on the board', async ({ page }) => {
  await seed(page, duoGame({ players: { w: 'Ann', b: 'Ben' }, moves: ['e2e4', 'c7c5'] }), SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await page.click('#btn-resign');
  await page.click('#end-resign-b');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  const before = await recordIds(page, 'duo-records');
  await page.click('#btn-here');
  await expect(page.locator('#announcer')).toHaveText('New game from move 2, white to move. Ann plays white, Ben plays black. Ann to move.');
  const s = await saved(page);
  expect(s).toMatchObject({ mode: 'duo', players: { w: 'Ann', b: 'Ben' }, moves: ['e2e4', 'c7c5'], from: { by: 'review', ply: 2 }, result: null });
  await move(page, 'g1', 'f3');
  await page.click('#btn-undo');
  await expect.poll(async () => (await saved(page)).moves.length).toBe(2);
  await expect(page.locator('#btn-undo')).toBeDisabled(); // not past the start
  expect(await recordIds(page, 'duo-records')).toEqual(before);
});

test('Play here from a Story game: a casual game against the same opponent, after asking about the one in progress; the Story save is untouched', async ({ page }) => {
  const sg = { id: 's1', mode: 'story', opp: 'pip', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5', 'd1h5', 'b8c6'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, feedback: false };
  const kept = savedGame({ opp: 'marco', moves: ['d2d4', 'd7d5'] });
  await seed(page, kept, {
    'neutrochess:v1:settings': env({ sound: false, mode: 'story' }),
    'neutrochess:v1:story-game': env(sg, 3),
    'neutrochess:v1:story': env({ seen: { prologue: 1 }, last: 'w' }),
  });
  await page.goto('./');
  await waitState(page, 'player');
  await expect(page.locator('#opp-name')).toHaveText('Pip');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await page.keyboard.press('Escape');
  const storyGame = await raw(page, 'neutrochess:v1:story-game'), story = await raw(page, 'neutrochess:v1:story');
  await expect(page.locator('#btn-here')).toBeEnabled();
  await page.click('#btn-here');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/); // Marco's game is in progress
  await page.locator('#sheet-abandon [data-close]').click();
  await expect(page.locator('#btn-here')).toBeFocused();
  expect((await saved(page)).id).toBe(kept.id);
  await page.click('#btn-here');
  await page.click('#abandon-confirm');
  await waitState(page, 'player');
  const s = await saved(page);
  expect(s).toMatchObject({ opp: 'pip', color: 'w', moves: sg.moves, from: { by: 'review', ply: 4 }, result: null });
  expect(s.mode).toBeUndefined(); // casual: Undo and Hint are back
  await expect(page.locator('#btn-hint')).toBeVisible();
  expect(await raw(page, 'neutrochess:v1:story-game')).toBe(storyGame); // the finished Story game and the ladder, as they were
  expect(await raw(page, 'neutrochess:v1:story')).toBe(story);
});

test('Start from a position: a FEN is checked as it\'s typed, and Play starts what Home names, from there', async ({ page }) => {
  await seed(page, null, SOUND_OFF);
  await page.goto('./');
  await page.click('#tab-solo');
  await page.locator('.opp-card', { hasText: 'Marco' }).click();
  await page.locator('#color-pick button', { hasText: 'Black' }).click();
  await page.click('#tab-puzzle');
  await expect(page.locator('#go-import')).toBeHidden(); // puzzles come from the puzzle set
  await page.click('#tab-solo');
  await page.click('#go-import');
  await expect(page.locator('#sheet-import')).toHaveClass(/open/);
  await expect(page.locator('#import-text')).toBeFocused();
  await expect(page.locator('#import-play')).toBeDisabled();
  await expect(page.locator('#import-play')).toHaveText('Play Marco as Black');
  await page.fill('#import-text', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1');
  await expect(page.locator('#import-note')).toHaveText('A FEN position has eight ranks, separated by "/".');
  await expect(page.locator('#import-thumb')).toBeHidden();
  const fen = 'r3k2r/ppp2ppp/2n5/3qp3/8/2N5/PPP2PPP/R2QK2R b KQkq - 3 9';
  await page.fill('#import-text', `  ${fen}\n`);
  await expect(page.locator('#import-note')).toHaveText('Black to move, move 9.');
  await expect(page.locator('#import-thumb')).toBeVisible();
  await expect(page.locator('#import-play')).toBeEnabled();
  await page.click('#import-play');
  await expect(page.locator('#home')).not.toHaveClass(/open/);
  await expect(page.locator('#announcer')).toHaveText('New game against Marco from move 9, black to move. You play black.');
  const s = await saved(page);
  expect(s).toMatchObject({ opp: 'marco', color: 'b', fen, moves: [], from: { by: 'fen', ply: 0 } });
  await waitState(page, 'player');
  await move(page, 'e8', 'c8'); // castling rights came with it
  await expect.poll(async () => (await saved(page)).moves[0]).toBe('e8c8');
});

test('Start from a position: a PGN game comes with its moves, a mistake is named, and a game in progress is kept until you say so', async ({ page }) => {
  const kept = savedGame({ opp: 'rosa', moves: ['d2d4', 'd7d5'] });
  await seed(page, kept, SOUND_OFF);
  await page.goto('./');
  await waitState(page, 'player');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-solo');
  await page.locator('.opp-card', { hasText: 'Pip' }).click();
  await page.locator('#color-pick button', { hasText: 'White' }).click();
  await page.click('#go-import');
  await page.fill('#import-text', '[Event "Casual game"]\n[White "You"]\n[Black "Pip (Level 1)"]\n\n{Hints: 0} 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. Bxf7+ *');
  await expect(page.locator('#import-note')).toHaveText('Move 5 for White, Bxf7+, isn\'t a legal move there.');
  await page.fill('#import-text', '[Event "Casual game"]\n[White "You"]\n[Black "Pip (Level 1)"]\n\n{Hints: 0} 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 *');
  await expect(page.locator('#import-note')).toHaveText('White to move, move 6. The game\'s 10 moves come with it.');
  await page.click('#import-play');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/); // Rosa's game is in progress
  await page.locator('#sheet-abandon [data-close]').click();
  await expect(page.locator('#go-import')).toBeFocused();
  expect((await saved(page)).id).toBe(kept.id);
  await page.click('#go-import');
  await expect(page.locator('#import-play')).toBeEnabled(); // what was pasted is still there
  await page.click('#import-play');
  await page.click('#abandon-confirm');
  await waitState(page, 'player');
  const s = await saved(page);
  expect(s).toMatchObject({ opp: 'pip', color: 'w', fen: START, from: { by: 'pgn', ply: 10 } });
  expect(s.moves).toEqual(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'd7d5', 'e4d5', 'c6a5']);
  expect(await moves(page)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5']);
  await expect(page.locator('#btn-undo')).toBeDisabled();
});
