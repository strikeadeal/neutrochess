// Story mode (DECISIONS §24): the club's ladder. Thirteen rungs in three chapters, from Pip to Neutro, played under club
// rules (no takebacks, no hints, no move feedback). This file is the ladder, its words and its rules: no DOM, no
// engine, no storage. app.js shows it, plays it and saves it.
//
// Progress (the 'story' key, merged by re-reading before every write, like puzzle progress):
//   { beaten: { [rung id]: { at, gid, ladder } }, seen: { [scene key]: at }, last: 'w' | 'b', done: at }
// `beaten` only ever grows, so two tabs can't lose each other's progress. Everything else is derived from it.
// `ladder` is how many rungs the ladder had when the win was settled: 13 since Femi, Margit and Joon joined (DECISIONS.md#added). A win from before (or from an older
// release in another tab) has none: it was won on the ten-rung ladder, and that decides which added rungs it passed.

export const CHAPTERS = [
  { n: 'I', title: 'The front room', text: 'Where everyone starts: by the door, near the coffee.' },
  { n: 'II', title: 'The long tables', text: 'Where the regulars play. Nobody hurries here.' },
  { n: 'III', title: 'The back room', text: 'Three tables, and at the end, a door that’s always closed.' },
];

// Each rung is an opponent (by id, from opponents.js). intro: their first words, the first time you challenge them.
// onward: what they say next when you first beat them (after their usual words on the result card), pointing you up the ladder.
export const RUNGS = [
  { id: 'pip', ch: 0, intro: 'Hi! Are you new too? I learned how the horse moves yesterday!', onward: 'Rosa’s next. She loves swapping pieces! Tell her I said hi.' },
  { id: 'rosa', ch: 0, intro: 'Pip says you’re good. Let’s swap some pieces and find out!', onward: 'Marco’s next. He only goes forwards. Good luck!' },
  { id: 'marco', ch: 0, intro: 'A ladder game? Great. I don’t do slow. Charge!', onward: 'Fine. Priya’s next. She won’t let you off so easily.' },
  { id: 'priya', ch: 0, intro: 'I watched your last game. You left a piece loose. Watch your pieces.', onward: 'The long tables are through there. Tomasz is expecting you.' },
  { id: 'tomasz', ch: 1, intro: 'Welcome to the long tables. No rush here. Let’s build.', onward: 'Femi’s next. He’ll offer you a pawn. Think before you take it.' },
  // Added later (`added`, DECISIONS.md#added): the long climb from Tomasz to Aiko in three steps.
  { id: 'femi', ch: 1, added: true, intro: 'I’m Femi. Tomasz builds; I set fire to it. Here, have a pawn.', onward: 'Margit’s next. Forty years at that table. Bring patience.' },
  { id: 'margit', ch: 1, added: true, intro: 'Margit. I don’t attack. I wait for you to, then I take what you left behind.', onward: 'Joon’s next. He’s read every book in the club library. Twice.' },
  { id: 'joon', ch: 1, added: true, intro: 'Joon. I’ve prepared for you. Let’s see if you’ve prepared for me.', onward: 'Aiko’s next. She sees everything. Take your time.' },
  { id: 'aiko', ch: 1, intro: 'Tomasz says you’re patient. Patience won’t stop a fork.', onward: 'Ines runs the ladder. Go and say hello. She’ll be ready.' },
  { id: 'ines', ch: 1, intro: 'I’m Ines, the captain. I keep the ladder honest. Beat me and you get the key to the back room.', onward: 'Here’s the key to the back room. Dr. Ofori is expecting you.' },
  { id: 'ofori', ch: 2, intro: 'Welcome to the back room. Few get this far. Every pawn matters here.', onward: 'The champion has been watching you. Emil is next.' },
  { id: 'emil', ch: 2, intro: 'Club champion, eleven years running. The only plate above mine is behind that door.', onward: 'Go on, then. The last door is open. It’s waiting for you.' },
  { id: 'neutro', ch: 2, boss: true, intro: 'Engine online. Challenger identified.', onward: 'Ladder updated. New top rung: you.' },
];
export const BOSS = RUNGS.length - 1;
export const rungIndex = (id) => RUNGS.findIndex((r) => r.id === id);

export const RULES = 'No takebacks, no hints and no move feedback. You can still plan on the board, look back through the moves, and resign.';

// ---- progress
const beaten = (p, id) => !!(p.beaten && p.beaten[id]);
// An added rung you'd already climbed past is passed, not owed. You've beaten a rung above it, or you beat the
// original rung below it on the ten-rung ladder (no `ladder` on the win), where your next opponent was the one above.
// Nobody is sent back down, and a finished story stays finished. A passed rung counts as climbed and stays open.
function passed(p, i) {
  if (!RUNGS[i].added || beaten(p, RUNGS[i].id)) return false;
  if (RUNGS.slice(i + 1).some((r) => beaten(p, r.id))) return true;
  let j = i;
  while (RUNGS[j].added) j--;
  const below = p.beaten && p.beaten[RUNGS[j].id];
  return !!below && !below.ladder;
}
export const isPassed = (p, id) => { const i = rungIndex(id); return i >= 0 && passed(p, i); };
// The rung you're climbing to: the first one neither beaten nor passed (RUNGS.length once the story is complete).
export function nextRung(p) {
  const i = RUNGS.findIndex((r, k) => !beaten(p, r.id) && !passed(p, k));
  return i < 0 ? RUNGS.length : i;
}
export const isBeaten = beaten;
export const complete = (p) => nextRung(p) === RUNGS.length;
// You can play the rung you're climbing to, or replay one you've beaten or passed. Nothing above.
export const canPlay = (p, id) => { const i = rungIndex(id); return i >= 0 && (beaten(p, id) || passed(p, i) || i === nextRung(p)); };
// Colours alternate from one Story game to the next, as in a tournament; the first is White.
export const colourFor = (p) => (p.last === 'w' ? 'b' : 'w');

// A Story game has ended. Only a win moves you up, and only on the rung you were climbing to (a replay changes
// nothing). A first win on a passed rung fills its plate and moves nothing. Returns { advanced, complete } for the words
// that follow. Idempotent: safe to repeat for the same game.
export function settle(p, { id, gid, outcome, at }) {
  const i = rungIndex(id), up = i === nextRung(p);
  if (outcome !== 'win' || i < 0 || beaten(p, id) || !(up || passed(p, i))) return { advanced: false, complete: complete(p) };
  (p.beaten ||= {})[id] = { at, gid, ladder: RUNGS.length };
  if (up && i === BOSS) p.done ||= at;
  return { advanced: up, complete: complete(p) };
}

// ---- scenes: short runs of beats, each read at the player's pace (Continue) and skippable (Skip).
// A beat: { kind: 'title' | 'line' | 'boss' | 'challenge', who (opponent id, for lines and the challenge), kick, title, text }
// `seen` keys keep a scene from repeating: 'prologue', 'ch:<n>', 'intro:<id>', 'onward:<id>', 'boss', 'finale'.
const said = (p, k) => !!(p.seen && p.seen[k]);

export const PROLOGUE = [
  { kind: 'title', kick: 'Story', title: 'The Ladder', text: 'Every chess club has a ladder. This one hangs by the door: thirteen brass plates, one above the other. The top plate has said Neutro for as long as anyone can remember.' },
  { kind: 'title', kick: 'Your plate', title: 'The bottom rung', text: 'Beat the player one rung above you, and you take their place. Lose, and you simply try again.' },
  { kind: 'title', kick: 'Club rules', title: 'No takebacks. No hints.', text: RULES },
];

const BOSS_ARRIVAL = [
  { kind: 'boss', kick: 'The final rung', title: 'The last door', text: 'At the end of the back room, a door opens. Somewhere in the dark, a fan spins up.' },
  { kind: 'boss', who: 'neutro', title: 'Neutro', text: 'Engine online. Challenger identified.' },
  { kind: 'boss', who: 'neutro', title: 'Neutro', text: 'Full strength. Every move.' },
];

export const FINALE = [
  { kind: 'title', kick: 'The top of the ladder', title: 'Your plate', text: 'For the first time anyone can remember, the top plate doesn’t say Neutro.' },
  { kind: 'line', who: 'emil', text: 'Eleven years as champion, and I never saw anyone do that.' },
  { kind: 'line', who: 'pip', text: 'You beat Neutro?! Will you teach me?' },
  { kind: 'title', kick: 'Story complete', title: 'Every rung stays open', text: 'Replay anyone on the ladder, any time, under club rules.' },
];

// Before a game against rung `id`: the chapter's title and their first words the first time, then the challenge.
export function introScene(p, id) {
  const i = rungIndex(id), r = RUNGS[i], beats = [];
  const firstOfChapter = RUNGS.findIndex((x) => x.ch === r.ch) === i;
  if (firstOfChapter && !said(p, `ch:${r.ch}`) && !beaten(p, id)) beats.push({ kind: 'title', kick: `Chapter ${CHAPTERS[r.ch].n}`, title: CHAPTERS[r.ch].title, text: CHAPTERS[r.ch].text, seen: `ch:${r.ch}` });
  const fresh = !beaten(p, id);
  if (r.boss) { if (fresh && !said(p, 'boss')) beats.push(...BOSS_ARRIVAL.map((b, k) => (k ? b : { ...b, seen: 'boss' }))); }
  else if (fresh && !said(p, `intro:${id}`)) beats.push({ kind: 'line', who: id, text: r.intro, seen: `intro:${id}` });
  beats.push({ kind: 'challenge', who: id });
  return beats;
}

// After your first win on a rung: their words, then the next rung's introduction (or, after Neutro, the finale).
export function onwardScene(p, id) {
  const i = rungIndex(id), r = RUNGS[i], words = { kind: 'line', who: id, text: r.onward, seen: `onward:${id}` };
  if (r.boss) return [words, ...FINALE.map((b, k) => (k ? b : { ...b, seen: 'finale' }))];
  return [words, ...introScene(p, RUNGS[i + 1].id)];
}

// Once, to a player who had climbed past the new rungs: why there are plates below them they haven't beaten.
export const ADDED_NEWS = { kind: 'title', kick: 'New at the club', title: 'Three new plates', text: 'Femi, Margit and Joon have joined the long tables, between Tomasz and Aiko. Your plate stays where it is. Theirs are open whenever you want a game.' };

// What the ladder says as it opens, if anything: the prologue (then the first opponent) the first time; after a first
// win you haven't seen the words for (the result card was closed, or the app was), that opponent's onward scene; then,
// once, the news of the added rungs, if you'd passed them.
export function pendingScene(p) {
  const next = nextRung(p), last = RUNGS[next - 1];
  if (!said(p, 'prologue')) return [{ ...PROLOGUE[0], seen: 'prologue' }, ...PROLOGUE.slice(1), ...(next < RUNGS.length ? introScene(p, RUNGS[next].id) : [])];
  if (last && beaten(p, last.id) && !said(p, `onward:${last.id}`)) return onwardScene(p, last.id);
  if (!said(p, 'added') && RUNGS.some((r, i) => passed(p, i))) return [{ ...ADDED_NEWS, seen: 'added' }, ...introScene(p, RUNGS[next < RUNGS.length ? next : BOSS].id)]; // ending at the next challenge, as the prologue does
  return null;
}

// Marks a beat's scene as seen (when the beat is shown, so Skip and leaving count too).
export function markSeen(p, beat, at) {
  if (beat && beat.seen) (p.seen ||= {})[beat.seen] ||= at;
}
