// Story mode (DECISIONS §24): the ladder, advancing, colours, the scenes, the boss's strength, and that normal play's
// levels are untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUNGS, BOSS, CHAPTERS, nextRung, canPlay, colourFor, settle, complete, introScene, onwardScene, pendingScene, markSeen, PROLOGUE, isPassed, isBeaten, ADDED_NEWS } from '../src/story.js';
import { OPPONENTS, STORY_CAST, ADDED, opponentById, ratingText } from '../src/opponents.js';
import { LEVELS, STORY_LEVELS, MID_LEVELS, levelOf } from '../src/engine.js';
import { profiles } from '../src/repertoire.js';
import { createStore } from '../src/store.js';

const fakeLS = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m }; };

test('the ladder: the eleven in order of strength, the captain and the champion between them, Neutro at the top', () => {
  assert.deepEqual(RUNGS.map((r) => r.id), ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'femi', 'margit', 'joon', 'aiko', 'ines', 'ofori', 'emil', 'neutro']);
  for (const r of RUNGS) assert.equal(opponentById(r.id).id, r.id, `${r.id} is a character`);
  assert.equal(BOSS, RUNGS.length - 1);
  assert.ok(RUNGS[BOSS].boss);
  assert.deepEqual(RUNGS.map((r) => r.ch), [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2]);
  assert.deepEqual(RUNGS.filter((r) => r.added).map((r) => r.id), [...ADDED]);
  assert.equal(CHAPTERS.length, 3);
  // Story-only characters never join normal play's line-up; the line-up is the ladder without them.
  assert.equal(OPPONENTS.length, 11);
  assert.deepEqual(OPPONENTS.map((o) => o.id), RUNGS.map((r) => r.id).filter((id) => !STORY_CAST.some((o) => o.id === id)));
  for (const o of STORY_CAST) assert.ok(!OPPONENTS.some((x) => x.id === o.id));
  // Ratings climb with every rung.
  const ratings = RUNGS.map((r) => opponentById(r.id).rating);
  for (let i = 1; i < ratings.length; i++) assert.ok(ratings[i] > ratings[i - 1], `${RUNGS[i].id} is rated above ${RUNGS[i - 1].id}`);
});

test('normal play\'s levels are exactly as calibrated (§33, §39, 21 December review rank 1, 24 December review ranks 1 and 2, 21 December review rank 2)', () => {
  assert.deepEqual(LEVELS, [
    { depth: 1, top: 99, temp: 1500, blunder: 0.4, eye: { cap: 1500, why: 0.2, take: 10 }, won: { temp: 650 } },
    { depth: 1, top: 10, temp: 1500, blunder: 1, eye: { cap: 1500, why: 2.3, piece: -0.3, pawn: 3, even: 0.4, bad: -1.4, take: 3, castle: 1.2, check: 0.8, attack: 0.3, save: -0.4, centre: 2, lost: -2.4 }, won: { temp: 370, eye: { cap: 2000, why: 0.8 } } },
    { depth: 2, top: 7, temp: 305, blunder: 1, eye: { why: 0.7, castle: 6, save: 1 } },
    { depth: 2, top: 5, temp: 185, blunder: 0.48 },
    { depth: 2, top: 5, temp: 120, blunder: 0.26, recapture: true },
    { depth: 4, top: 3, temp: 80, margin: 150, blunder: 0, eye: { why: 1.2 } },
    { nodes: 3500, top: 3, temp: 32, margin: 150, blunder: 0 },
    { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 },
  ]);
  assert.deepEqual(MID_LEVELS, {
    '5a': { depth: 3, top: 4, temp: 90, blunder: 0.2, recapture: true },
    '5b': { depth: 3, top: 4, temp: 85, margin: 150, blunder: 0.12, recapture: true },
    '5c': { depth: 3, top: 4, temp: 85, margin: 150, blunder: 0.02, recapture: true },
  });
  assert.deepEqual(OPPONENTS.map((o) => o.level), [1, 2, 3, 4, 5, '5a', '5b', '5c', 6, 7, 8]);
  assert.deepEqual(STORY_LEVELS, {
    captain: { nodes: 2500, top: 3, temp: 50, margin: 150, blunder: 0 },
    champion: { nodes: 8000, top: 3, temp: 26, margin: 150, blunder: 0 },
  });
});

test('the first ten characters: ids, names and levels as they have always been, habits, ratings on Chess.com rapid (24 December review rank 3)', () => {
  const was = { pip: ['Pip', 1, 200], rosa: ['Rosa', 2, 400], marco: ['Marco', 3, 550], priya: ['Priya', 4, 850], tomasz: ['Tomasz', 5, 1050], aiko: ['Aiko', 6, 1900],
    ofori: ['Dr. Ofori', 7, 2200], neutro: ['Neutro', 8, 2700], ines: ['Ines', 'captain', 2050], emil: ['Emil', 'champion', 2450] };
  for (const [id, [name, level, rating]] of Object.entries(was)) {
    const o = opponentById(id);
    assert.deepEqual([o.id, o.name, o.level, o.rating], [id, name, level, rating]);
  }
  assert.deepEqual(Object.fromEntries([...OPPONENTS, ...STORY_CAST].filter((o) => o.style).map((o) => [o.id, o.style])), { // habits since rank 7 of the 21 December review
    rosa: { even: 2.8 }, marco: { king: 1.5, storm: 3 }, tomasz: { king: -0.7, even: -1 }, femi: { king: 2.5, storm: 1.5 }, margit: { king: -1.5 }, joon: { king: -1.5 }, aiko: { king: 4 }, ofori: { trade: 5, ahead: 80 } });
  assert.equal(opponentById('nobody').id, 'pip', 'an unknown id still falls back to Pip, as before');
});

test('every opponent resolves: its id, its level\'s setting and its opening profile', () => {
  for (const o of [...OPPONENTS, ...STORY_CAST]) {
    assert.equal(opponentById(o.id), o);
    assert.ok(levelOf(o.level), `${o.id}: a setting for level ${o.level}`);
    assert.ok(profiles[o.level], `${o.id}: an opening profile for level ${o.level}`);
    const w = profiles[o.level][3];
    assert.equal(w.reduce((a, b) => a + b, 0), 100, `${o.id}: weights against 1.e4 add up to 100`);
    assert.ok(w.every((x) => x > 0), `${o.id}: every reply to 1.e4 is possible`);
    assert.ok(o.rating >= 200 && o.rating <= 2700 && o.blurb && o.lines.hi && o.lines.win && o.lines.lose && o.lines.draw && (o.look.robot || (o.look.skin && o.look.shirt)));
  }
  for (const o of OPPONENTS.filter((x) => ADDED.has(x.id))) assert.ok(o.rating > opponentById('tomasz').rating && o.rating < opponentById('aiko').rating, `${o.id} is rated between Tomasz and Aiko`);
  assert.deepEqual(Object.keys(MID_LEVELS), ['5a', '5b', '5c']);
  // Only Neutro has no measured rating: his number sorts him last and is never shown.
  for (const o of [...OPPONENTS, ...STORY_CAST]) assert.equal(ratingText(o), o.id === 'neutro' ? 'Full strength' : `Rated ${o.rating}`);
});

test('the boss is Neutro at full strength: the same level as in normal play, and the strongest setting on the ladder', () => {
  const neutro = opponentById(RUNGS[BOSS].id);
  assert.equal(neutro.id, 'neutro');
  assert.equal(neutro.level, 8);
  assert.equal(levelOf(neutro.level), LEVELS[7]);
  assert.deepEqual(levelOf(neutro.level), { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 });
  // From Rosa up, every rung's setting is at least as strong as the one below on every knob, and the boss is strictly the strongest.
  // Pip and Rosa are weak in different ways, so only matches order them (DECISIONS.md#reasons): he wanders, she plays on what she sees.
  // A search limited by depth is the smaller kind: every depth-limited rung sits below every node-limited one.
  const search = (d) => (d.nodes ? [1, d.nodes] : [0, d.depth]);
  const atLeast = ([k1, v1], [k0, v0]) => k1 > k0 || (k1 === k0 && v1 >= v0);
  const defs = RUNGS.map((r) => levelOf(opponentById(r.id).level));
  for (let i = 2; i < defs.length; i++) {
    const [a, b] = [defs[i - 1], defs[i]];
    assert.ok(atLeast(search(b), search(a)) && b.temp <= a.temp && b.top <= a.top && b.blunder <= a.blunder, `${RUNGS[i].id} is stronger than ${RUNGS[i - 1].id}`);
  }
  for (const d of defs.slice(0, -1)) assert.ok(!atLeast(search(d), search(defs[BOSS])) && (d.temp > 0 || d.blunder > 0));
});

test('the named settings resolve by name, and only there', () => {
  assert.equal(levelOf('captain'), STORY_LEVELS.captain);
  assert.equal(levelOf('champion'), STORY_LEVELS.champion);
  for (const k of ['5a', '5b', '5c']) assert.equal(levelOf(k), MID_LEVELS[k]);
  assert.deepEqual(['femi', 'margit', 'joon'].map((id) => opponentById(id).level), ['5a', '5b', '5c']);
  assert.equal(levelOf(9), undefined);
  assert.equal(levelOf('5d'), undefined);
  assert.equal(opponentById('ines').level, 'captain');
  assert.equal(opponentById('emil').level, 'champion');
});

test('advancing: only a win on the rung you are climbing to moves you up', () => {
  const p = {};
  assert.equal(nextRung(p), 0);
  assert.ok(canPlay(p, 'pip') && !canPlay(p, 'rosa') && !canPlay(p, 'neutro'));
  assert.deepEqual(settle(p, { id: 'pip', gid: 'a', outcome: 'loss', at: 1 }), { advanced: false, complete: false });
  assert.deepEqual(settle(p, { id: 'pip', gid: 'b', outcome: 'draw', at: 2 }), { advanced: false, complete: false });
  assert.equal(nextRung(p), 0, 'a loss or a draw costs nothing but a retry');
  assert.deepEqual(settle(p, { id: 'rosa', gid: 'c', outcome: 'win', at: 3 }), { advanced: false, complete: false }, 'no skipping rungs');
  assert.deepEqual(settle(p, { id: 'pip', gid: 'd', outcome: 'win', at: 4 }), { advanced: true, complete: false });
  assert.deepEqual(p.beaten.pip, { at: 4, gid: 'd', ladder: 13 }, 'a win carries the ladder it was won on');
  assert.equal(nextRung(p), 1);
  assert.ok(canPlay(p, 'pip') && canPlay(p, 'rosa') && !canPlay(p, 'marco'));
  // Replaying a beaten rung changes nothing, win or lose; settling the same game twice changes nothing.
  assert.deepEqual(settle(p, { id: 'pip', gid: 'e', outcome: 'win', at: 5 }), { advanced: false, complete: false });
  assert.deepEqual(settle(p, { id: 'pip', gid: 'f', outcome: 'loss', at: 6 }), { advanced: false, complete: false });
  assert.deepEqual(p.beaten.pip, { at: 4, gid: 'd', ladder: 13 });
  assert.deepEqual(settle(p, { id: 'pip', gid: 'd', outcome: 'win', at: 4 }), { advanced: false, complete: false });
  // Up to the boss, then the boss completes the story.
  for (const r of RUNGS.slice(1, BOSS)) assert.ok(settle(p, { id: r.id, gid: r.id, outcome: 'win', at: 10 }).advanced);
  assert.equal(nextRung(p), BOSS);
  assert.equal(p.done, undefined);
  assert.deepEqual(settle(p, { id: 'neutro', gid: 'n1', outcome: 'draw', at: 20 }), { advanced: false, complete: false }, 'a draw with Neutro is not the finale');
  assert.deepEqual(settle(p, { id: 'neutro', gid: 'n2', outcome: 'win', at: 21 }), { advanced: true, complete: true });
  assert.equal(p.done, 21);
  assert.ok(complete(p));
  assert.equal(nextRung(p), RUNGS.length);
  for (const r of RUNGS) assert.ok(canPlay(p, r.id), `${r.id} can be replayed`);
});

test('colours alternate from one Story game to the next, starting with White', () => {
  const p = {};
  assert.equal(colourFor(p), 'w');
  p.last = 'w'; assert.equal(colourFor(p), 'b');
  p.last = 'b'; assert.equal(colourFor(p), 'w');
});

test('scenes: each opponent is introduced once, chapters open with their title, the boss arrives, the finale follows Neutro', () => {
  const p = {};
  const first = introScene(p, 'pip');
  assert.deepEqual(first.map((b) => b.kind), ['challenge'], 'one card: the room, Pip and her first words, then play');
  assert.equal(first[0].room, 0);
  assert.equal(first[0].text, RUNGS[0].intro);
  assert.deepEqual(first[0].seen, ['ch:0', 'intro:pip']);
  for (const b of first) markSeen(p, b, 1);
  assert.deepEqual(introScene(p, 'pip'), [{ kind: 'challenge', who: 'pip' }], 'only the challenge the second time');
  settle(p, { id: 'pip', gid: 'g', outcome: 'win', at: 2 });
  const on = onwardScene(p, 'pip');
  assert.equal(on[0].who, 'pip');
  assert.deepEqual(on.map((b) => b.kind), ['line', 'challenge'], "Pip's words, then Rosa's introduction");
  assert.equal(on[1].who, 'rosa');
  assert.equal(on[1].text, RUNGS[1].intro);
  assert.equal(on[1].room, undefined, 'the same room');
  // A new chapter opens with its title.
  for (const r of RUNGS.slice(1, 4)) settle(p, { id: r.id, gid: r.id, outcome: 'win', at: 3 });
  assert.equal(CHAPTERS[onwardScene(p, 'priya')[1].room].title, 'The long tables');
  for (const r of RUNGS.slice(4, BOSS)) settle(p, { id: r.id, gid: r.id, outcome: 'win', at: 4 });
  const boss = onwardScene(p, 'emil');
  assert.deepEqual(boss.map((b) => b.kind), ['line', 'boss', 'boss', 'boss', 'challenge']);
  for (const b of boss) markSeen(p, b, 5);
  assert.deepEqual(introScene(p, 'neutro').map((b) => b.kind), ['challenge'], 'the arrival is shown once');
  settle(p, { id: 'neutro', gid: 'n', outcome: 'win', at: 6 });
  const fin = onwardScene(p, 'neutro');
  assert.equal(fin[0].who, 'neutro');
  assert.equal(fin[1].seen, 'finale');
  assert.equal(fin.at(-1).kick, 'Story complete');
  // Short: no beat is longer than a few lines on a phone.
  // The ladder catches up on what was missed: the prologue first, then an unseen first win's words, once.
  const q = {};
  assert.deepEqual(pendingScene(q).map((b) => b.kind), ['title', 'title', 'challenge'], 'prologue, then Pip in the front room');
  for (const b of pendingScene(q)) markSeen(q, b, 1);
  assert.equal(pendingScene(q), null);
  settle(q, { id: 'pip', gid: 'x', outcome: 'win', at: 2 });
  assert.equal(pendingScene(q)[0].who, 'pip');
  for (const b of pendingScene(q)) markSeen(q, b, 3);
  assert.equal(pendingScene(q), null, 'once');
  assert.equal(fin[0].seen, 'onward:neutro');
  const all = [...PROLOGUE, ...first, ...on, ...boss, ...fin, ...RUNGS.flatMap((r) => [{ text: r.intro }, { text: r.onward }])];
  for (const b of all) if (b.text) assert.ok(b.text.length <= 180, `short enough: ${b.text}`);
});

test('progress merges across tabs: neither tab loses the other\'s rungs', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.update('story', (p) => { settle(p, { id: 'pip', gid: 'g1', outcome: 'win', at: 1 }); p.last = 'w'; });
  // Tab B never re-read in between: update() re-reads before changing, so it builds on A's progress.
  b.update('story', (p) => { settle(p, { id: 'rosa', gid: 'g2', outcome: 'win', at: 2 }); p.last = 'b'; });
  a.update('story', (p) => { markSeen(p, { seen: 'prologue' }, 3); });
  const p = createStore(ls, 'C').load('story');
  assert.deepEqual(Object.keys(p.beaten), ['pip', 'rosa']);
  assert.equal(p.last, 'b');
  assert.equal(p.seen.prologue, 3);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:story')).schema, 1);
});

// ---------- Progress from before the three were added (DECISIONS.md#added) ----------
// The ten-rung ladder's progress: wins without `ladder`, in order, up to and including `last`.
const ten = ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ines', 'ofori', 'emil', 'neutro'];
const before = (last, extra = {}) => ({ beaten: Object.fromEntries(ten.slice(0, ten.indexOf(last) + 1).map((id, k) => [id, { at: k + 1, gid: `old-${id}` }])), seen: { prologue: 1 }, last: 'b', ...extra });
const id = (p) => RUNGS[nextRung(p)]?.id ?? 'done';

test('progress from before: nobody is sent back down, and the next opponent is the one they were facing', () => {
  // Below the new rungs: the climb runs through them.
  assert.equal(id(before('marco')), 'priya');
  assert.equal(id(before('priya')), 'tomasz');
  for (const r of ['femi', 'margit', 'joon']) assert.ok(!isPassed(before('priya'), r) && !canPlay(before('priya'), r));
  // Facing Aiko (Tomasz beaten on the ten-rung ladder): still facing Aiko. The new three are passed: open, not owed.
  const atAiko = before('tomasz');
  assert.equal(id(atAiko), 'aiko');
  for (const r of ['femi', 'margit', 'joon']) assert.ok(isPassed(atAiko, r) && !isBeaten(atAiko, r) && canPlay(atAiko, r), r);
  assert.ok(canPlay(atAiko, 'aiko') && !canPlay(atAiko, 'ines'));
  // Further up: the same, wherever they were.
  assert.equal(id(before('aiko')), 'ines');
  assert.equal(id(before('ines')), 'ofori');
  assert.equal(id(before('emil')), 'neutro');
  // Their position counts the passed rungs as climbed: 8 of 13 facing Aiko, as 5 of 10 was.
  assert.equal(nextRung(atAiko), 8);
});

test('progress from before: a finished story stays finished, with the three new plates open', () => {
  const p = before('neutro', { done: 10 });
  assert.ok(complete(p));
  assert.equal(nextRung(p), RUNGS.length);
  for (const r of RUNGS) assert.ok(canPlay(p, r.id), `${r.id} can be played`);
  assert.deepEqual(RUNGS.filter((r) => isPassed(p, r.id)).map((r) => r.id), ['femi', 'margit', 'joon']);
  // A first win against one fills its plate; nothing else moves, and the story stays complete.
  assert.deepEqual(settle(p, { id: 'margit', gid: 'm1', outcome: 'win', at: 20 }), { advanced: false, complete: true });
  assert.deepEqual(p.beaten.margit, { at: 20, gid: 'm1', ladder: 13 });
  assert.ok(!isPassed(p, 'margit') && isBeaten(p, 'margit'));
  assert.equal(p.done, 10);
  // A loss or a replay changes nothing.
  assert.deepEqual(settle(p, { id: 'femi', gid: 'f1', outcome: 'loss', at: 21 }), { advanced: false, complete: true });
  assert.ok(isPassed(p, 'femi'));
});

test('progress from before: a Story game against Aiko left in progress at the update still moves you up when won', () => {
  const p = before('tomasz');
  assert.deepEqual(settle(p, { id: 'aiko', gid: 'a1', outcome: 'win', at: 30 }), { advanced: true, complete: false });
  assert.equal(id(p), 'ines');
  for (const r of ['femi', 'margit', 'joon']) assert.ok(isPassed(p, r), `${r} stays passed`);
});

test('new progress: beating Tomasz now leads to Femi, then Margit, then Joon, then Aiko', () => {
  const p = before('priya');
  assert.ok(settle(p, { id: 'tomasz', gid: 't', outcome: 'win', at: 40 }).advanced);
  assert.equal(id(p), 'femi');
  assert.ok(!canPlay(p, 'aiko') && !canPlay(p, 'margit'));
  assert.deepEqual(settle(p, { id: 'aiko', gid: 'x', outcome: 'win', at: 41 }), { advanced: false, complete: false }, 'no skipping to Aiko');
  for (const r of ['femi', 'margit', 'joon']) { assert.ok(settle(p, { id: r, gid: r, outcome: 'win', at: 42 }).advanced, r); }
  assert.equal(id(p), 'aiko');
  for (const r of RUNGS) assert.ok(!isPassed(p, r.id), 'climbed, not passed');
});

test('scenes for progress from before: the news of the new plates once, and never a passed rung\'s onward words', () => {
  const p = before('tomasz', { seen: { prologue: 1, 'onward:tomasz': 1 } });
  const news = pendingScene(p);
  assert.deepEqual(news[0], { ...ADDED_NEWS, seen: 'added' });
  assert.deepEqual(news.slice(1).map((b) => [b.kind, b.who]), [['challenge', 'aiko']], 'then the next challenge, unchanged: Aiko');
  assert.match(news[1].text, /^Tomasz says/, 'her words as before: a player who passed Joon never met him');
  assert.ok(ADDED_NEWS.text.length <= 180);
  for (const b of news) markSeen(p, b, 1);
  assert.equal(pendingScene(p), null, 'once');
  // A first win they haven't read the words for still comes first, then the news.
  const q = before('aiko', { seen: { prologue: 1 } });
  assert.equal(pendingScene(q)[0].who, 'aiko');
  for (const b of pendingScene(q)) markSeen(q, b, 1);
  assert.equal(pendingScene(q)[0].seen, 'added');
  // New progress never sees it: nothing was passed.
  const r = before('priya');
  settle(r, { id: 'tomasz', gid: 't', outcome: 'win', at: 2 });
  markSeen(r, { seen: 'onward:tomasz' }, 3);
  assert.equal(pendingScene(r), null);
  // The new introductions and words are short, like the rest.
  for (const x of RUNGS.filter((y) => y.added)) assert.ok(x.intro.length <= 180 && x.onward.length <= 180);
});

test('two tabs merge progress across the update: a win from the previous release counts on the ladder it was won on', () => {
  const ls = fakeLS(), a = createStore(ls, 'NEW'), b = createStore(ls, 'OLD');
  a.update('story', (p) => { Object.assign(p, before('priya')); });
  a.update('story', (p) => { settle(p, { id: 'tomasz', gid: 't', outcome: 'win', at: 50 }); }); // this release: Femi next
  // The previous release, in another tab, knows ten rungs: Aiko is its next. Its win (no `ladder`) is merged, not lost.
  b.update('story', (p) => { p.beaten.aiko = { at: 51, gid: 'old-tab' }; });
  const p = createStore(ls, 'C').load('story');
  assert.deepEqual(Object.keys(p.beaten), ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko']);
  assert.equal(id(p), 'ines', 'beating Aiko passed the three below her');
  for (const r of ['femi', 'margit', 'joon']) assert.ok(isPassed(p, r));
});
