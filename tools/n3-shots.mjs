// REVIEW.md N3 before/after stills (DECISIONS §25): Home open in one tab while a Story game starts in another.
// Playwright WebKit (Home is flat, so its stills are exact), 393x852 at 3x with the iPhone 14 Pro's 59/34 pt insets.
//   node tools/n3-shots.mjs <site URL> <output.jpg>     e.g. against `npm run serve`, or a build of the release before
import { webkit } from 'playwright';
import { move, waitState } from '../test/e2e/helpers.js';

const [url = 'http://localhost:4173/neutrochess/', out = 'n3.jpg'] = process.argv.slice(2);
const at = url + (url.includes('?') ? '&' : '?') + 'debugsafe=59,34';
const browser = await webkit.launch();
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await context.addInitScript(() => { if (!localStorage.getItem('neutrochess:v1:settings')) localStorage.setItem('neutrochess:v1:settings', JSON.stringify({ schema: 1, rev: 1, data: { sound: false } })); }); // a fresh context: nothing else stored
  const story = await context.newPage(), home = await context.newPage();
  await story.goto(at);
  await home.goto(at); // first launch: Home, nothing in progress
  await home.waitForSelector('#home.open');
  await story.click('#tab-story'); await story.click('#play'); // the prologue (§34: Home's Story tab)
  await story.click('#beat-skip');
  await story.click('#beat-next'); // Play as White against Pip
  await waitState(story, 'player');
  await move(story, 'e2', 'e4');
  await waitState(story, 'player'); // Pip replied: the Story save has two plies
  await home.waitForTimeout(500);
  console.log('Home shows Continue Story?', await home.locator('#continue-story').isVisible(), '· saved plies', await home.evaluate(() => JSON.parse(localStorage.getItem('neutrochess:v1:story-game')).data.moves.length));
  await home.screenshot({ path: out, type: 'jpeg', quality: 85 });
} finally {
  await browser.close();
}
