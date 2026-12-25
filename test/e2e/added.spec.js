// Femi, Margit and Joon (DECISIONS.md#added): three opponents between Tomasz and Aiko, in the Computer line-up and on the
// Story ladder. Each is picked, played, survives a kill and is recorded; the ladder takes a new climber through them,
// and someone who had climbed past their place keeps their next opponent, with the three plates open and marked new.
import { test, expect } from '@playwright/test';
import { seed, move, waitState, START } from './helpers.js';
import { RUNGS } from '../../src/story.js';

const env = (data, schema = 1) => JSON.stringify({ schema, rev: 1, tab: 'seed', at: 0, data });
const SET = (extra = {}) => ({ 'neutrochess:v1:settings': env({ sound: false, ...extra }) });
const raw = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
const hook = (page) => page.evaluate(() => window.__nc.story());
const levels = (page) => page.evaluate(() => (window.__asks || []).filter((a) => a.opts && !a.opts.hint && !a.opts.analyse && !a.opts.judge).map((a) => a.opts.level));
// Story progress with the first n rungs beaten and their scenes seen, the next one's introduction not yet. ladder: the
// length of the ladder each was won on (this release writes 13; the release before wrote nothing).
function progress(n, ladder, extra = {}) {
  const seen = { prologue: 1 }, beaten = {};
  RUNGS.forEach((r, i) => {
    if (i <= n) seen[`ch:${r.ch}`] = 1;
    if (i < n) seen[`intro:${r.id}`] = 1;
    if (i < n) { beaten[r.id] = { at: i + 1, gid: `seed-${r.id}`, ...(ladder ? { ladder } : {}) }; seen[`onward:${r.id}`] = 1; }
  });
  return { 'neutrochess:v1:story': env({ beaten, seen, last: 'b', ...extra }) };
}
// The release before's ten: the first five, then Aiko, the captain, Dr. Ofori, the champion and Neutro.
const OLD_TEN = ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ines', 'ofori', 'emil', 'neutro'];
function oldProgress(n, extra = {}) {
  const seen = { prologue: 1, ...(n >= 10 ? { boss: 1 } : {}) }, beaten = {};
  OLD_TEN.forEach((id, i) => {
    const r = RUNGS.find((x) => x.id === id);
    if (i <= n) { seen[`intro:${id}`] = 1; seen[`ch:${r.ch}`] = 1; }
    if (i < n) { beaten[id] = { at: i + 1, gid: `seed-${id}` }; seen[`onward:${id}`] = 1; }
  });
  return { 'neutrochess:v1:story': env({ beaten, seen, last: 'b', ...(n >= 10 ? { done: 10 } : {}), ...extra }) };
}

for (const [id, name, rating, level] of [['femi', 'Femi', 1250, '5a'], ['margit', 'Margit', 1450, '5b'], ['joon', 'Joon', 1700, '5c']]) {
  test(`${name} in Computer: picked from the line-up, played at their own level, resumed after a kill, recorded`, async ({ page }) => {
    await page.addInitScript(() => { window.__asks ||= []; });
    await seed(page, null, SET({ opp: 'tomasz' }));
    await page.goto('./');
    await page.click('#tab-solo');
    await expect(page.locator('#opponents')).toHaveAttribute('role', 'radiogroup');
    await expect(page.locator('#opponents .opp-card')).toHaveCount(11);
    const card = page.locator(`.opp-card[data-opp="${id}"]`);
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect(card).toHaveAttribute('role', 'radio');
    await expect(card).toHaveAttribute('aria-label', new RegExp(`^${name}, rating about ${rating}\\. `));
    await card.click();
    await expect(card).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#plate-name')).toHaveText(name);
    await expect(page.locator('#plate-level')).toHaveText(`About ${rating} · Chess.com rapid`);
    await expect(page.locator('#plate-rec')).toHaveText('You haven’t played yet');
    await page.locator('#color-pick button', { hasText: 'White' }).click();
    await page.click('#play');
    await waitState(page, 'player');
    await expect(page.locator('#opp-name')).toHaveText(name);
    await expect(page.locator('#opp-rating')).toHaveText(`Rated ${rating}`);
    await move(page, 'e2', 'e4');
    await waitState(page, 'player'); // the reply
    expect(new Set(await levels(page))).toEqual(new Set([level]));
    const saved = await raw(page, 'neutrochess:v1:game');
    expect([saved.schema, saved.data.opp, saved.data.moves.length]).toEqual([4, id, 2]); // schema 4: the release before refuses it
    // Remembered in its own field: the release before reads `opp`, and keeps Tomasz.
    expect(await raw(page, 'neutrochess:v1:settings')).toMatchObject({ data: { opp: 'tomasz', oppAdded: id } });

    await page.reload(); // killed and relaunched
    await waitState(page, 'player');
    await expect(page.locator('#opp-name')).toHaveText(name);
    await expect(page.locator('#moves .san span')).toHaveCount(2);
    await move(page, 'd2', 'd4');
    await waitState(page, 'player');
    await expect(page.locator('#moves .san span')).toHaveCount(4);
    await page.click('#btn-resign');
    await page.click('#resign-confirm');
    await expect(page.locator('#over-title')).toHaveText('You lost');
    await page.click('#over-new');
    await expect(card).toHaveAttribute('aria-checked', 'true'); // still the choice
    await expect(page.locator('#plate-rec')).toHaveText('Your record: 1 loss');
    await page.click('#tab-home');
    await page.click('#go-records');
    const row = page.locator('#records [aria-labelledby="rec-solo"] tbody tr', { hasText: name });
    await expect(row.locator('th small')).toHaveText(`Rated ${rating}`);
    await expect(row.locator('td')).toHaveText(['0', '0', '1']);
  });
}

test('Story, a new climber: Tomasz, then Femi, then Margit; only a win moves you up', async ({ page }) => {
  await page.addInitScript(() => { window.__asks ||= []; });
  await seed(page, null, { ...SET(), ...progress(5, 13) }); // Tomasz beaten on this ladder: Femi is next
  await page.goto('./');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('5 of 13 rungs climbed.');
  await expect(page.locator('#story-room-title')).toHaveText('II. The long tables');
  await expect(page.locator('#story-room [data-rung="femi"]')).toHaveClass(/next/);
  await expect(page.locator('#story-room [data-rung="femi"]')).toHaveAttribute('aria-label', 'Rung 6, Femi, rated about 1250: next.');
  await expect(page.locator('#story-room [data-rung="margit"]')).toHaveCount(0); // not a button yet
  await expect(page.locator('#play-label')).toHaveText(/^Play Femi as /);
  await page.click('#play'); // Femi's challenge, with his first words on it (18 December review rank 7)
  await expect(page.locator('#beat-say')).toHaveText('“I’m Femi. Tomasz builds; I set fire to it. Here, have a pawn.”');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 6 of 13');
  await expect(page.locator('#beat-title')).toHaveText('Femi');
  await expect(page.locator('#beat-text')).toHaveText('Gambit player. Gives a pawn to get at your king.');
  await expect(page.locator('#beat-next')).toHaveText(/^Play as /);
  await page.click('#beat-next');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'femi' });
  await expect(page.locator('#opp-rating')).toHaveText('Rung 6 of 13 · 1250');
  await expect(page.locator('#btn-hint')).toBeHidden(); // club rules
  await expect(page.locator('#btn-undo')).toBeHidden();
  expect((await raw(page, 'neutrochess:v1:story-game')).schema).toBe(5);
  // A draw moves nothing.
  await page.evaluate(() => window.__nc.endStory('draw'));
  await expect(page.locator('#over-rematch')).toHaveText(/^Try again as /);
  expect((await hook(page)).progress.beaten.femi).toBeUndefined();
  await page.click('#over-rematch');
  await waitState(page, 'player');
  const g = (await hook(page)).game;
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-rematch')).toHaveText('Continue');
  expect((await hook(page)).progress.beaten.femi).toMatchObject({ gid: g.id, ladder: 13 });
  await page.click('#over-rematch');
  await expect(page.locator('#beat-title')).toHaveText('Femi');
  await expect(page.locator('#beat-text')).toContainText('Margit’s next');
  await page.click('#beat-next');
  await expect(page.locator('#beat-title')).toHaveText('Margit');
  await expect(page.locator('#beat-say')).toContainText('I wait for you to');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 7 of 13');
  await page.click('#beat-next');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'margit' });
  const asked = await levels(page);
  if (asked.length) expect(asked.every((l) => l === '5a' || l === '5b')).toBe(true);
  // The ladder: thirteen plates, Femi climbed, Margit next.
  await page.click('#btn-options');
  await page.click('#opt-home');
  await page.click('#tab-story');
  await page.click('#go-ladder');
  await expect(page.locator('#story-body .rung')).toHaveCount(13);
  await expect(page.locator('#story-body [data-rung="femi"]')).toHaveClass(/climbed/);
  await expect(page.locator('#story-body [data-rung="margit"]')).toHaveAttribute('aria-label', 'Rung 7, Margit, rated about 1450: game in progress.');
  await expect(page.locator('#story-body .rung.locked')).toHaveCount(6); // Joon to Neutro
});

test('Story, climbed past before they came: the next opponent is unchanged, the three plates are open and new, winning one fills it', async ({ page }) => {
  await seed(page, null, { ...SET(), ...oldProgress(5) }); // the release before: Tomasz beaten, Aiko next
  await page.goto('./');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('8 of 13 rungs climbed.');
  await expect(page.locator('#play-label')).toHaveText(/^Play Aiko as /); // the same next opponent as before
  await expect(page.locator('#story-room .rung')).toHaveCount(6); // every plate in your room, yours among them
  await expect(page.locator('#story-room .rung.passed')).toHaveCount(3);
  await expect(page.locator('#story-room [data-rung="aiko"]')).toHaveClass(/next/);
  await expect(page.locator('#story-room [data-rung="joon"]')).toHaveClass(/passed/);
  // The news, once, wherever the ladder is opened first (here, The Ladder), then the next challenge, unchanged.
  await page.click('#go-ladder');
  await expect(page.locator('#beat-title')).toHaveText('Three new plates');
  await expect(page.locator('#beat-text')).toContainText('Your plate stays where it is');
  await page.click('#beat-next');
  await expect(page.locator('#beat-kick')).toHaveText('Rung 9 of 13');
  await expect(page.locator('#beat-title')).toHaveText('Aiko');
  await page.click('#beat-skip'); // Not now: the ladder
  for (const [id, n, r] of [['femi', 6, 1250], ['margit', 7, 1450], ['joon', 8, 1700]]) {
    const plate = page.locator(`#story-body [data-rung="${id}"]`);
    await expect(plate).toHaveClass(/passed/);
    await expect(plate.locator('.rung-new')).toHaveText('New');
    await expect(plate).toHaveAttribute('aria-label', `Rung ${n}, ${id[0].toUpperCase() + id.slice(1)}, rated about ${r}: new since you climbed past, open to play.`);
  }
  // Femi's plate, after a relaunch: a game that fills it and moves nothing.
  await page.reload();
  await page.click('#tab-story');
  await page.click('#go-ladder');
  await page.click('#story-body [data-rung="femi"]');
  await expect(page.locator('#beat-title')).toHaveText('Femi');
  await expect(page.locator('#beat-say')).toContainText('I’m Femi'); // his first words on his challenge: they haven't met (18 December review rank 7)
  await expect(page.locator('#beat-kick')).toHaveText('Rung 6 of 13 · new');
  await page.click('#beat-next');
  await waitState(page, 'player');
  expect((await hook(page)).game).toMatchObject({ opp: 'femi' });
  await page.evaluate(() => window.__nc.endStory('win'));
  await expect(page.locator('#over-title')).toHaveText('You won');
  await expect(page.locator('#over-rematch')).not.toHaveText('Continue'); // a plate filled, not a step up
  const p = (await hook(page)).progress;
  expect(p.beaten.femi).toMatchObject({ ladder: 13 });
  expect(p.beaten.aiko).toBeUndefined();
  await page.click('#over-new');
  await expect(page.locator('#story-body [data-rung="femi"]')).toHaveClass(/climbed/);
  await expect(page.locator('#story-body [data-rung="aiko"]')).toHaveClass(/next/);
  await expect(page.locator('#story-play')).toContainText('Play Aiko');
  // The news isn't told twice.
  await page.click('#story-play');
  await expect(page.locator('#beat-title')).not.toHaveText('Three new plates');
});

test('Story, finished before they came: still finished, Neutro is still the button, the three plates are open', async ({ page }) => {
  await seed(page, null, { ...SET(), ...oldProgress(10) });
  await page.goto('./');
  await page.click('#tab-story');
  await expect(page.locator('#story-status')).toHaveText('The top plate is yours. 3 new plates open below.');
  await expect(page.locator('#play-label')).toHaveText(/Neutro/);
  expect((await hook(page)).progress.done).toBe(10);
  await page.click('#go-ladder'); // the news of the three first
  await page.click('#beat-next');
  if (await page.locator('#story-scene.open').count()) await page.click('#beat-skip');
  await expect(page.locator('#story-body .rung.climbed')).toHaveCount(10);
  await expect(page.locator('#story-body .rung.passed')).toHaveCount(3);
  await page.click('#story [data-back]');
  await page.click('#tab-home');
  await expect(page.locator('#stats li').first()).toBeVisible();
  await expect(page.locator('#stats li', { hasText: 'Rungs' })).toHaveText('13/13Rungs');
});
