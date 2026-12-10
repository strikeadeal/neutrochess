// Story mode (DECISIONS §24): the ladder, advancing, colours, the scenes, the boss's strength, and that normal play's
// levels are untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUNGS, BOSS, CHAPTERS, nextRung, canPlay, colourFor, settle, complete, introScene, onwardScene, pendingScene, markSeen, PROLOGUE } from '../src/story.js';
import { OPPONENTS, STORY_CAST, opponentById } from '../src/opponents.js';
import { LEVELS, STORY_LEVELS, levelOf } from '../src/engine.js';
import { createStore } from '../src/store.js';

const fakeLS = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m }; };

test('the ladder: the eight in order of strength, the captain and the champion between them, Neutro at the top', () => {
  assert.deepEqual(RUNGS.map((r) => r.id), ['pip', 'rosa', 'marco', 'priya', 'tomasz', 'aiko', 'ines', 'ofori', 'emil', 'neutro']);
  for (const r of RUNGS) assert.equal(opponentById(r.id).id, r.id, `${r.id} is a character`);
  assert.equal(BOSS, RUNGS.length - 1);
  assert.ok(RUNGS[BOSS].boss);
  assert.deepEqual(RUNGS.map((r) => r.ch), [0, 0, 0, 0, 1, 1, 1, 2, 2, 2]);
  assert.equal(CHAPTERS.length, 3);
  // Story-only characters never join normal play's line-up.
  assert.equal(OPPONENTS.length, 8);
  for (const o of STORY_CAST) assert.ok(!OPPONENTS.some((x) => x.id === o.id));
  // Ratings climb with every rung.
  const ratings = RUNGS.map((r) => opponentById(r.id).rating);
  for (let i = 1; i < ratings.length; i++) assert.ok(ratings[i] > ratings[i - 1], `${RUNGS[i].id} is rated above ${RUNGS[i - 1].id}`);
});

test('normal play\'s eight levels are exactly as calibrated (§33, §39)', () => {
  assert.deepEqual(LEVELS, [
    { depth: 1, top: 99, temp: 300, blunder: 0.4 },
    { depth: 1, top: 8, temp: 210, blunder: 0.28 },
    { depth: 2, top: 7, temp: 160, blunder: 0.18 },
    { depth: 2, top: 5, temp: 120, blunder: 0.13 },
    { depth: 3, top: 4, temp: 75, blunder: 0.06, recapture: true },
    { depth: 4, top: 3, temp: 70, margin: 150, blunder: 0 },
    { nodes: 3500, top: 3, temp: 34, margin: 150, blunder: 0 },
    { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 },
  ]);
  assert.deepEqual(OPPONENTS.map((o) => o.level), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('the boss is Neutro at full strength: the same level as in normal play, and the strongest setting on the ladder', () => {
  const neutro = opponentById(RUNGS[BOSS].id);
  assert.equal(neutro.id, 'neutro');
  assert.equal(neutro.level, 8);
  assert.equal(levelOf(neutro.level), LEVELS[7]);
  assert.deepEqual(levelOf(neutro.level), { nodes: 600000, top: 1, temp: 0, blunder: 0, maxMs: 6000 });
  // Every rung's setting is at least as strong as the one below on every knob, and the boss is strictly the strongest.
  // A search limited by depth is the smaller kind: every depth-limited rung sits below every node-limited one.
  const search = (d) => (d.nodes ? [1, d.nodes] : [0, d.depth]);
  const atLeast = ([k1, v1], [k0, v0]) => k1 > k0 || (k1 === k0 && v1 >= v0);
  const defs = RUNGS.map((r) => levelOf(opponentById(r.id).level));
  for (let i = 1; i < defs.length; i++) {
    const [a, b] = [defs[i - 1], defs[i]];
    assert.ok(atLeast(search(b), search(a)) && b.temp <= a.temp && b.top <= a.top && b.blunder <= a.blunder, `${RUNGS[i].id} is stronger than ${RUNGS[i - 1].id}`);
  }
  for (const d of defs.slice(0, -1)) assert.ok(!atLeast(search(d), search(defs[BOSS])) && (d.temp > 0 || d.blunder > 0));
});

test('the story-only settings resolve by name, and only there', () => {
  assert.equal(levelOf('captain'), STORY_LEVELS.captain);
  assert.equal(levelOf('champion'), STORY_LEVELS.champion);
  assert.equal(levelOf(9), undefined);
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
  assert.deepEqual(p.beaten.pip, { at: 4, gid: 'd' });
  assert.equal(nextRung(p), 1);
  assert.ok(canPlay(p, 'pip') && canPlay(p, 'rosa') && !canPlay(p, 'marco'));
  // Replaying a beaten rung changes nothing, win or lose; settling the same game twice changes nothing.
  assert.deepEqual(settle(p, { id: 'pip', gid: 'e', outcome: 'win', at: 5 }), { advanced: false, complete: false });
  assert.deepEqual(settle(p, { id: 'pip', gid: 'f', outcome: 'loss', at: 6 }), { advanced: false, complete: false });
  assert.deepEqual(p.beaten.pip, { at: 4, gid: 'd' });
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
  assert.deepEqual(first.map((b) => b.kind), ['title', 'line', 'challenge']);
  assert.equal(first[0].title, 'The front room');
  for (const b of first) markSeen(p, b, 1);
  assert.deepEqual(introScene(p, 'pip').map((b) => b.kind), ['challenge'], 'only the challenge the second time');
  settle(p, { id: 'pip', gid: 'g', outcome: 'win', at: 2 });
  const on = onwardScene(p, 'pip');
  assert.equal(on[0].who, 'pip');
  assert.deepEqual(on.map((b) => b.kind), ['line', 'line', 'challenge'], "Pip's words, then Rosa's introduction");
  assert.equal(on[1].who, 'rosa');
  // A new chapter opens with its title.
  for (const r of RUNGS.slice(1, 4)) settle(p, { id: r.id, gid: r.id, outcome: 'win', at: 3 });
  assert.equal(onwardScene(p, 'priya')[1].title, 'The long tables');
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
  assert.deepEqual(pendingScene(q).map((b) => b.kind), ['title', 'title', 'title', 'title', 'line', 'challenge'], 'prologue, then chapter I and Pip');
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
