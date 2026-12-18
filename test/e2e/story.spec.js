// Story mode (DECISIONS §24): the club ladder. Club rules on every route into a Story game (no takebacks, no hints, no
// move feedback), moving up, resuming, a second tab, the boss's strength, and normal games keeping their help.
// Results the tests don't need to play out are set with the test hook (__nc.endStory); everything else is by tap.
import { test, expect } from '@playwright/test';
import { seed, savedGame, move, waitState, START, reachable, noClipping } from './helpers.js';
import { RUNGS } from '../../src/story.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const SETTINGS = (extra = {}) => ({ 'neutrochess:v1:settings': env({ sound: false, ...extra }) });
// Progress with the first n rungs beaten and their scenes seen (the prologue too).
function progress(n, extra = {}) {
  const seen = { prologue: 1 }, beaten = {};
  RUNGS.forEach((r, i) => {
    if (i <= n) { seen[`intro:${r.id}`] = 1; seen[`ch:${r.ch}`] = 1; }
    if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}` }; seen[`onward:${r.id}`] = 1; }
  });
  if (n >= RUNGS.length - 1) seen.boss = 1;
  return { 'neutrochess:v1:story': env({ beaten, seen, last: 'b', ...extra }) };
}
const storyGame = (extra = {}) => ({
  id: 's-' + Math.random().toString(36).slice(2), mode: 'story', opp: 'pip', color: 'w', chose: 'w', fen: START, moves: [], result: null,
  hints: 0, undos: 0, startedAt: Date.now(), endedAt: null, feedback: false, ...extra,
});
const STORY_SAVE = (g) => ({ 'neutrochess:v1:story-game': env(g, 3) });
const hook = (page) => page.evaluate(() => window.__nc.story());
const records = (page) => page.evaluate(() => Object.values((JSON.parse(localStorage.getItem('neutrochess:v1:records')) || { data: { games: {} } }).data.games));

// Every engine request the app makes (logged by the app under webdriver): the opponent's searches ({ level }), hints
// and the review's analysis.
function watchWorkers() { window.__asks = []; }
const posts = (page) => page.evaluate(() => window.__asks);
// The whole ladder, from Home (§34, §37): the Story module, then The Ladder.
async function ladder(page) { await page.click('#tab-story'); await page.click('#go-ladder'); }

async function clubRules(page) {
  await expect(page.locator("#evaluation")).toBeHidden();
  await expect(page.locator('#btn-hint')).toBeHidden();
  await expect(page.locator('#btn-undo')).toBeHidden();
  await expect(page.locator('#btn-resign')).toBeVisible();
  await expect(page.locator('#btn-plan')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/\bfb\b/); // no room kept for move feedback
  await expect(page.locator('#feedback')).toBeEmpty();
  expect((await hook(page)).game.feedback).toBe(false);
  // The rules are the game's, not the buttons': even a hidden button reached some other way does nothing.
  const before = (await hook(page)).game.moves;
  await page.evaluate(() => { document.getElementById('btn-undo').click(); document.getElementById('btn-hint').click(); });
  await page.waitForTimeout(300);
  expect((await hook(page)).game.moves, 'no takeback').toBe(before);
  const help = (await posts(page)).filter((p) => p.opts.hint || p.opts.analyse);
  expect(help, 'no hint search and no move analysis during a Story game').toEqual([]);
}

test('Story from Home: the prologue at your own pace, the first challenge, then a Story game under club rules', async ({ page }) => {
  await page.addInitScript(watchWorkers);
  await seed(page, null, SETTINGS({ feedback: true })); // move feedback on elsewhere: Story ignores it
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  // Home's Story row (§37) names the first rung; the Story module: where you are, the climb, your room, the start button.
  await expect(page.locator('#next-story .rc-title')).toHaveText('Challenge Pip');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('Thirteen rungs. Beat the player above you to climb.');
  await expect(page.locator('#story-room-title')).toHaveText('I. The front room');
  await expect(page.locator('#story-room button[data-rung]')).toHaveCount(1); // only Pip can be played
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/); // choosing the tab plays nothing
  await expect(page.locator('#play-label')).toHaveText('Play Pip as White');
  await page.click('#play');
  await expect(page.locator('#story-scene')).toHaveClass(/open/);
  await expect(page.locator('#beat-title')).toHaveText('The Ladder');
  await expect(page.locator('#beat-title')).toBeFocused(); // VoiceOver reads each card from its heading
  await page.waitForTimeout(1500);
  await expect(page.locator('#beat-title')).toHaveText('The Ladder'); // nothing moves on by itself
  for (const t of ['The bottom rung', 'Pip']) { // the rules wait for the challenge (18 December review rank 7)
    await page.click('#beat-next');
    await expect(page.locator('#beat-title')).toHaveText(t);
    await expect(page.locator('#beat-title')).toBeFocused();
  }
  await expect(page.locator('#beat-say')).toContainText('I learned how the horse moves');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 1 of 13 · The front room');
  await expect(page.locator('#beat-facts')).toContainText('Club rules: no takebacks, no hints, no move feedback');
  await expect(page.locator('#beat-next')).toHaveText('Play as White');
  await page.click('#beat-next');
  for (const id of ['#story-scene', '#story', '#home']) await expect(page.locator(id)).not.toHaveClass(/open/);
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'pip', color: 'w', feedback: false, moves: 0 });
  await expect(page.locator('#opp-rating')).toHaveText('Rung 1 of 13 · 200');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await page.waitForTimeout(600);
  await clubRules(page);
  expect((await posts(page)).every((p) => p.opts.level === 1)).toBe(true);
  expect(await page.evaluate(() => window.__nc.pgn())).toContain('{Story: rung 1 of 13, club rules (no takebacks, no hints)}');

  // Resign by tap: it asks first, and a loss costs nothing but a retry.
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await expect(page.locator('#sheet-over')).toHaveClass(/open/);
  await expect(page.locator('#over-title')).toHaveText('You lost');
  await expect(page.locator('#over-stats')).toContainText('Rung 1 of 13 · club rules');
  await expect(page.locator('#over-rematch')).toHaveText('Try again as Black');
  await expect(page.locator('#over-new')).toHaveText('The ladder');
  expect((await hook(page)).progress.beaten).toBeUndefined();
  expect(await records(page)).toMatchObject([{ opp: 'pip', res: 'loss', color: 'w', story: true }]);
  // The full review is there after the game: the analysis starts only now.
  await page.waitForFunction(() => window.__asks.some((p) => p.opts.analyse), null, { timeout: 10000 });

  // Try again: colours alternate, and it's still club rules.
  await page.click('#over-rematch');
  await page.waitForFunction(() => window.__nc.story().game && window.__nc.story().game.color === 'b');
  await waitState(page, 'player'); // Pip (White) moved first
  await page.evaluate(() => { window.__asks = []; });
  await move(page, 'e7', 'e5');
  await waitState(page, 'player');
  await clubRules(page);

  // Normal games keep their help: a game from Home has Hint, Undo and feedback; the Story game waits beside it.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#continue-story')).toBeVisible();
  await expect(page.locator('#continue-story')).toContainText('You v Pip');
  await page.click('#tab-solo');
  await page.click('#play');
  await waitState(page, 'player');
  expect((await hook(page)).mode).toBe(null);
  await expect(page.locator('#btn-hint')).toBeVisible();
  await expect(page.locator('#btn-undo')).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/\bfb\b/);
  await move(page, 'e2', 'e4');
  await waitState(page, 'player');
  await expect(page.locator('#btn-undo')).toBeEnabled();
  await page.click('#btn-hint');
  await page.waitForFunction(() => window.__asks.some((p) => p.opts.hint), null, { timeout: 10000 });
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#continue-story');
  expect((await hook(page)).game).toMatchObject({ opp: 'pip', color: 'b', moves: 3 });
  await expect(page.locator('#btn-hint')).toBeHidden();
});

test('moving up: a win moves you up and introduces the next opponent; a draw or a replay changes nothing', async ({ page }) => {
  await seed(page, null, { ...SETTINGS(), ...progress(0, { last: 'b' }) });
  await page.goto('./');
  await ladder(page);
  await expect(page.locator('#story')).toHaveClass(/open/);
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/); // the prologue was seen
  await expect(page.locator('#story-body button[data-rung]')).toHaveCount(1); // only Pip can be played
  await expect(page.locator('#story-body .rung.locked')).toHaveCount(12);
  await expect(page.locator('#story-play')).toContainText('Play Pip as White');
  await page.click('#story-play'); // nothing new to read: straight into the game
  await waitState(page, 'player');
  const first = (await hook(page)).game;
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-rematch')).toHaveText('Continue');
  expect((await hook(page)).progress.beaten.pip.gid).toBe(first.id);

  // Continue: Pip's words, Rosa's introduction, then her challenge.
  await page.click('#over-rematch');
  await expect(page.locator('#beat-title')).toHaveText('Pip');
  await expect(page.locator('#beat-text')).toContainText('Rosa’s next');
  await page.click('#beat-next');
  await expect(page.locator('#beat-title')).toHaveText('Rosa');
  await expect(page.locator('#beat-next')).toHaveText('Play as Black');
  await page.click('#beat-next');
  await waitState(page, 'player'); // Rosa (White) moved first
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', color: 'b' });

  // A draw: try again, nothing gained or lost.
  await page.evaluate(() => window.__nc.endStory('draw'));
  await expect(page.locator('#over-rematch')).toHaveText('Try again as White');
  expect(Object.keys((await hook(page)).progress.beaten)).toEqual(['pip']);

  // The ladder: Pip beaten, Rosa next, Marco not yet. A beaten rung can be replayed; a replay changes nothing.
  await page.click('#over-new');
  await expect(page.locator('#story')).toHaveClass(/open/);
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/);
  await expect(page.locator('#story-body button[data-rung]')).toHaveCount(2);
  await expect(page.locator('#story-body [data-rung="rosa"]')).toHaveClass(/next/);
  await expect(page.locator('#story-body [data-rung="pip"]')).toHaveClass(/climbed/);
  await page.click('#story-body [data-rung="pip"]');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 1 of 13 · beaten');
  await page.click('#beat-next');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'pip', color: 'w' });
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-rematch')).toHaveText('Play again as Black');
  const p = (await hook(page)).progress;
  expect(p.beaten.pip.gid).toBe(first.id);
  expect(Object.keys(p.beaten)).toEqual(['pip']);
  expect((await records(page)).map((r) => [r.opp, r.res, r.story])).toEqual([['pip', 'win', true], ['rosa', 'draw', true], ['pip', 'win', true]]);
  // Story games count in the records against the eleven (Home's tick and nameplate).
  await page.click('#over-new');
  await page.click('#story [data-back]');
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('.opp-card[data-opp="pip"]')).toHaveClass(/beaten/);
});

test('leaving mid-game: a Story game resumes on relaunch, from Home and from the ladder, beside the normal game', async ({ page }) => {
  await seed(page, savedGame({ opp: 'tomasz', moves: ['e2e4', 'e7e5'] }), {
    ...SETTINGS({ mode: 'story' }), ...progress(1), ...STORY_SAVE(storyGame({ opp: 'rosa', moves: ['d2d4', 'd7d5'] })),
  });
  await page.goto('./');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', moves: 2 });
  await expect(page.locator('#btn-hint')).toBeHidden();
  await move(page, 'c2', 'c4');
  await waitState(page, 'player');
  await page.reload(); // killed and relaunched
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', moves: 4 });
  await expect(page.locator('#btn-undo')).toBeHidden();
  // Home: both games in progress, the one on screen first.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#resume .resume-card:not([hidden])')).toHaveCount(1);
  await expect(page.locator('#resume .resume-card:not([hidden])').first()).toHaveAttribute('id', 'continue-story');
  await expect(page.locator('#continue-story .rc-kick')).toHaveText('Story · Rung 2');
  await page.click('#continue-game');
  await waitState(page, 'player');
  expect((await hook(page)).mode).toBe(null);
  await expect(page.locator('#opp-name')).toHaveText('Tomasz');
  await expect(page.locator('#btn-hint')).toBeVisible();
  await expect(page.locator('#btn-undo')).toBeEnabled();
  // Home's Story tab continues the Story game, and so does its plate.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-story');
  await expect(page.locator('#play-label')).toHaveText('Continue against Rosa');
  await expect(page.locator('#story-room [data-rung="rosa"] small')).toHaveText('In progress');
  await expect(page.locator('#story-room [data-rung="rosa"] .rung-next')).toHaveCount(0); // one state on a live rung (18 December review rank 7)
  await page.click('#play');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', moves: 4 });
  // Replaying Pip while Rosa's game is in progress asks first.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true'); // Options' Home is Home (§37)
  await expect(page.locator('#next-story')).toBeHidden(); // the Story game is in Continue
  await page.click('#tab-story');
  await page.click('#story-room [data-rung="pip"]');
  await page.click('#beat-next');
  await expect(page.locator('#sheet-abandon')).toHaveClass(/open/);
  await page.click('#sheet-abandon [data-close]');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await page.click('#story-room [data-rung="rosa"]'); // the game in progress: straight back to it
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', moves: 4 });
  // And the whole ladder's foot does the same.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-story');
  await page.click('#go-ladder');
  await expect(page.locator('#story-play')).toContainText('Continue against Rosa');
  await page.click('#story-play');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'rosa', moves: 4 });
});

test('progress is never lost: a game that ended before the ladder moved is settled at the next launch, once; a win in one tab moves the ladder in another', async ({ page, context }) => {
  const won = storyGame({ moves: ['e2e4', 'e7e5'], result: { result: '1-0', reason: 'checkmate' }, endedAt: 5 });
  await seed(page, null, { ...SETTINGS({ mode: 'story' }), ...progress(0), ...STORY_SAVE(won) }); // killed between the two writes
  await page.goto('./');
  await expect(page.locator('#home')).toHaveClass(/open/);
  await page.waitForFunction(() => window.__nc.story().progress.beaten);
  expect((await hook(page)).progress.beaten).toEqual({ pip: { at: 5, gid: won.id, ladder: RUNGS.length } });
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/);
  expect((await hook(page)).progress.beaten).toEqual({ pip: { at: 5, gid: won.id, ladder: RUNGS.length } });
  // Two tabs: a challenge card open in one keeps up with the other's games, and Home's Story tab behind it moves up.
  await page.click('#tab-story');
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/);
  await page.click('#play');
  await expect(page.locator('#story-scene')).toHaveClass(/open/); // Pip's words, not yet seen
  await expect(page.locator('#beat-skip')).toBeHidden(); // only Rosa's challenge follows Pip's words now (18 December review rank 7): nothing to skip
  await page.click('#beat-next'); // to Rosa's challenge
  await expect(page.locator('#beat-next')).toHaveText('Play as White');
  const b = await context.newPage();
  await b.goto('./');
  await b.click('#tab-story');
  await b.click('#play');
  await waitState(b, 'player');
  expect((await hook(b)).game).toMatchObject({ opp: 'rosa', color: 'w' });
  await expect(page.locator('#beat-next')).toHaveText('Play as Black'); // what it would start now: colours alternate
  await expect(page.locator('#beat-facts')).toContainText('You play Black');
  await b.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#beat-kick')).toHaveText('Rung 2 of 13 · beaten');
  await page.click('#beat-skip'); // Not now
  await expect(page.locator('#play-label')).toHaveText('Play Marco as Black'); // colours alternate
  await expect(page.locator('#story-room .rung.next')).toHaveAttribute('data-rung', 'marco');
  await expect(page.locator('#story-status')).toHaveText('2 of 13 rungs climbed.');
  expect(Object.keys((await hook(page)).progress.beaten)).toEqual(['pip', 'rosa']);
});

test('club rules hold in a second tab, and against a save that asks for feedback', async ({ page, context }) => {
  await page.addInitScript(watchWorkers);
  await seed(page, null, { ...SETTINGS({ mode: 'story', evalBar: true, feedback: true }), ...progress(0), ...STORY_SAVE(storyGame({ evalBar: true, feedback: true, moves: ['e2e4', 'e7e5'] })) });
  await page.goto('./');
  await waitState(page, 'player');
  await clubRules(page);
  const b = await context.newPage();
  await b.addInitScript(watchWorkers);
  await b.goto('./');
  await waitState(b, ['player', 'waiting']);
  expect((await hook(b)).game).toMatchObject({ opp: 'pip', moves: 2, feedback: false });
  await clubRules(b);
  // A move in one tab shows in the other, still under club rules.
  await move(page, 'g1', 'f3');
  await waitState(page, 'player');
  await b.waitForFunction(() => window.__nc.story().game.moves >= 3);
  await clubRules(b);
  await clubRules(page);
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('neutrochess:v1:story-game'))).data.feedback).toBe(false);
});

test('the boss is Neutro at full strength: the arrival plays once, every search is level 8, and beating it completes the story', async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(watchWorkers);
  const seeded = progress(RUNGS.length - 1);
  seeded['neutrochess:v1:story'] = env({ ...JSON.parse(seeded['neutrochess:v1:story']).data, seen: { ...JSON.parse(seeded['neutrochess:v1:story']).data.seen, boss: undefined } });
  await seed(page, null, { ...SETTINGS(), ...seeded });
  await page.goto('./');
  await ladder(page);
  await expect(page.locator('#story-body [data-rung="neutro"]')).toHaveClass(/next/);
  await expect(page.locator('#story-play')).toContainText('Play Neutro as White');
  await page.click('#story-play');
  await expect(page.locator('#story-scene')).toHaveClass(/dark/);
  await expect(page.locator('#beat-title')).toHaveText('The last door');
  for (const t of ['Neutro', 'Neutro']) { await page.click('#beat-next'); await expect(page.locator('#beat-title')).toHaveText(t); }
  await page.click('#beat-next');
  await expect(page.locator('#beat-kick')).toHaveText('The final rung');
  await expect(page.locator('#beat-next')).toHaveText('Play as White');
  await page.click('#beat-next');
  await waitState(page, 'player');
  await expect(page.locator('html')).toHaveClass(/\bboss\b/);
  await expect(page.locator('#opp-rating')).toHaveText('Rung 13 of 13 · 2700');
  await move(page, 'e2', 'e4');
  await waitState(page, 'player'); // Neutro has replied
  await clubRules(page);
  const searches = (await posts(page)).filter((p) => 'level' in p.opts);
  expect(searches.length).toBeGreaterThan(0);
  expect(searches.map((p) => p.opts.level)).toEqual(searches.map(() => 8)); // the same Neutro as in normal play
  // Lose, try again as Black: Neutro moves first, at level 8 again; the arrival isn't shown twice.
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await page.click('#over-rematch');
  await waitState(page, 'player');
  expect((await hook(page)).game.color).toBe('b');
  expect((await posts(page)).filter((p) => 'level' in p.opts).every((p) => p.opts.level === 8)).toBe(true);
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-story');
  await expect(page.locator('#story-room-title')).toHaveText('III. The back room');
  await expect(page.locator('#play-label')).toHaveText('Continue against Neutro');
  await page.click('#play'); // continue
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/);
  await waitState(page, 'player');
  // Beat it: Neutro's words, then the finale, card by card, then the completed ladder.
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-rematch')).toHaveText('Continue');
  await page.click('#over-rematch');
  for (const t of ['Neutro', 'Your plate', 'Emil', 'Pip', 'Every rung stays open']) {
    await expect(page.locator('#beat-title')).toHaveText(t);
    await page.click('#beat-next');
  }
  await expect(page.locator('#story')).toHaveClass(/open/);
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/);
  await expect(page.locator('#story-body .ladder-status')).toHaveText('Every rung beaten. The top plate is yours.');
  await expect(page.locator('#story-body .rung.climbed')).toHaveCount(13);
  await expect(page.locator('#story-play')).toContainText('Replay');
  expect((await hook(page)).progress.done).toBeTruthy();
  await page.reload();
  await expect(page.locator('#home')).toHaveClass(/open/); // the Story game is over: launch opens Home
  await expect(page.locator('#tab-home')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#next-story')).toBeHidden(); // nothing left to climb: no Story row in Up next
  await expect(page.locator('#stats li').nth(1)).toHaveText('13/13Rungs');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('Every rung beaten. The top plate is yours.');
  await expect(page.locator('#story-climb li.done')).toHaveCount(13);
  await page.click('#go-ladder');
  await expect(page.locator('#story')).toHaveClass(/open/);
  await expect(page.locator('#story-scene')).not.toHaveClass(/open/); // the finale is shown once
});

test('the captain and the champion play at their own Story settings, and only in Story', async ({ page }) => {
  await page.addInitScript(watchWorkers);
  await seed(page, null, { ...SETTINGS(), ...progress(RUNGS.findIndex((r) => r.id === 'emil'), { last: 'w' }) });
  await page.goto('./');
  await ladder(page);
  await expect(page.locator('#story-play')).toContainText('Play Emil as Black');
  await page.click('#story-play');
  await waitState(page, 'player'); // Emil (White) moved
  expect((await posts(page)).filter((p) => 'level' in p.opts).map((p) => p.opts.level)).toEqual(['champion']);
  await expect(page.locator('#opp-rating')).toHaveText('Rung 12 of 13 · 2250');
  await page.click('#btn-resign');
  await page.click('#resign-confirm');
  await page.click('#over-new');
  await page.click('#story-body [data-rung="ines"]');
  await page.click('#beat-next'); // as White
  await move(page, 'd2', 'd4');
  await waitState(page, 'player');
  expect((await posts(page)).filter((p) => 'level' in p.opts).map((p) => p.opts.level)).toEqual(['champion', 'captain']);
  // Home's line-up is still the eleven, without them.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await expect(page.locator('#opponents .opp-card')).toHaveCount(11);
});

for (const [name, w, h] of [['SE', 375, 667], ['393x852', 393, 852]]) {
  test(`large text (${name}): the ladder and every kind of story card lay out without clipping, controls at least 44 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, null, SETTINGS());
    // iOS body text at the first accessibility size (AX1): 28 pt, as in home.spec.js.
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{font-size:28px!important}'; document.head.append(s); }));
    await page.goto('./');
    await ladder(page);
    for (const kind of ['title', 'title', 'challenge']) { // the prologue, then Pip's challenge (18 December review rank 7)
      await expect(page.locator('#story-scene')).toHaveAttribute('data-kind', kind);
      const sc = page.locator('#story-scene .screen-scroll');
      for (const where of [0, 1e5]) {
        await sc.evaluate((e, y) => { e.scrollTop = y; }, where);
        await noClipping(page, '#story-scene');
        await reachable(page, '#story-scene');
      }
      if (kind !== 'challenge') await page.click('#beat-next');
    }
    await page.click('#beat-skip'); // Not now: the ladder
    await expect(page.locator('#story')).toHaveCSS('transform', 'none');
    const sc = page.locator('#story .screen-scroll');
    for (const where of [0, 1e5]) {
      await sc.evaluate((e, y) => { e.scrollTop = y; }, where);
      await noClipping(page, '#story');
      await reachable(page, '#story');
    }
  });
}

test('reduced motion: story cards change without sliding or fading, and nothing animates while you read', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, null, SETTINGS());
  await page.goto('./');
  await ladder(page);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('story-scene')).transitionDuration)).toBe('0s');
  await page.click('#beat-next');
  await expect(page.locator('#beat-title')).toHaveText('The bottom rung');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
});

test('with motion: a card rises in once, and then nothing runs (no idle animation)', async ({ page }) => {
  await seed(page, null, SETTINGS());
  await page.goto('./');
  await ladder(page);
  await page.click('#beat-next');
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.effect && a.effect.target && a.effect.target.id))).toEqual([]);
});
