// One of the training games, with the analyst's scores. No rating in the save.
import { readFileSync } from 'node:fs';
import { savedGame, seed } from './helpers.js';

export async function openResult(page, url, extra = {}) {
  const { moves, evals, best, second, book } = JSON.parse(readFileSync(new URL('../../review/game-rating/example.json', import.meta.url)));
  const g = savedGame({ opp: 'aiko', moves, color: 'b', chose: 'b', endedAt: Date.now(),
    result: { result: '0-1', reason: 'checkmate' }, ...extra });
  const s = { evals, best, second, book, checked: {} };
  const history = JSON.stringify({ schema: 1, rev: 1, data: { games: { [g.id]: { at: g.endedAt, g, s } } } });
  await seed(page, null, { 'neutrochess:v1:history': history });
  await page.goto(url);
  await page.click('#go-records');
  await page.locator('#records-body .past').first().click();
  await page.locator('#sheet-over.open').waitFor();
  return history;
}
