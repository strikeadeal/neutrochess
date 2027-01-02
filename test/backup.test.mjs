// A backup is every save in one file; a restore adds it to what's here, all or nothing (DECISIONS.md#backup).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeBackup, readBackup, planRestore, applyRestore, KEYS } from '../src/backup.js';
import { createStore, SCHEMA } from '../src/store.js';
import { coachedGame } from './fixtures/coached-games.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', P = 'neutrochess:v1:';
const fakeLS = (init = {}, room = Infinity) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), map: m,
    setItem(k, v) { if ([...m].reduce((n, [x, y]) => n + (x === k ? 0 : y.length), 0) + v.length > room) throw new Error('QuotaExceededError'); m.set(k, String(v)); } };
};
const game = (id, x = {}) => ({ id, opp: 'pip', color: 'w', chose: 'w', fen: START, moves: ['e2e4', 'e7e5'], result: null, hints: 0, undos: 0, startedAt: 1, endedAt: null, ...x });
const won = { result: '1-0', reason: 'checkmate' };
const data = (ls, k) => JSON.parse(ls.getItem(P + k))?.data;
// Restores ls's backup onto to, as the app does.
const restore = (from, to, at = 9) => { const b = readBackup(makeBackup(from, at)); assert.ok(b.saves, b.why); const r = planRestore(to, b); assert.ok(applyRestore(to, r.writes)); return r.added; };

function full() { // a phone with something in every save
  const ls = fakeLS(), s = createStore(ls, 'A'), [coachId, coach] = coachedGame(1);
  s.saveSettings({ theme: 'walnut', names: ['Ann', 'B <3'], sound: false });
  s.saveGame(game('g9', { opp: 'femi' }));
  s.saveGame(game('s9', { mode: 'story', opp: 'rosa' }), 'story-game');
  s.saveGame(game('p9', { mode: 'puzzle', moves: [], pz: { id: 'pz9', line: ['e2e4'], done: false } }), 'puzzle');
  s.saveGame(game('c9', { mode: 'course', moves: [], cs: { course: 'endings', line: 'rook', ending: 'mate', done: false } }), 'course');
  s.saveGame(game('b9', { mode: 'coach', opp: 'bea', plays: 'marco' }), 'coach-game');
  s.updateRecords((r) => { r.g1 = { opp: 'pip', res: 'win', color: 'w', plies: 2, at: 5 }; });
  s.updateRecords((r) => { r.d1 = { w: 'Ann', b: 'B <3', res: '1-0', plies: 2, at: 6 }; }, 'duo-records');
  s.updateRecords((r) => { r.g1 = { at: 5, g: game('g1', { result: won }), s: { evals: [0, 1, 2] } }; }, 'history', 50);
  s.updateRecords((r) => { r[coachId] = coach; }, 'coach-history', 50);
  s.update('puzzles', (d) => { d.att = { a: [10, 1, 900] }; d.daily = { '2026-12-30': 1 }; });
  s.update('courses', (d) => { d.lines = { 'italian/main': { learnt: 1, box: 2, due: 99, done: 2, drills: 3, misses: 0, at: 9 } }; });
  s.update('story', (d) => { d.beaten = { pip: { at: 3, gid: 'x', ladder: 13 } }; d.seen = { prologue: 1 }; d.last = 'b'; });
  s.update('coach', (d) => { d.at = 'tomasz'; d.last = { id: 'b1', res: 'win' }; });
  return ls;
}

test('a new phone gets every save back exactly', () => {
  const a = full(), b = fakeLS(), added = restore(a, b);
  assert.deepEqual([...b.map.keys()].sort(), KEYS.map((k) => P + k).sort(), 'the backup holds every key');
  for (const k of KEYS) {
    const was = JSON.parse(a.getItem(P + k)), is = JSON.parse(b.getItem(P + k));
    assert.deepEqual(is.data, k === 'settings' ? { ...was.data, backedUp: 9 } : was.data, k);
    assert.equal(is.schema, was.schema, k);
  }
  assert.deepEqual(added, { games: 3, puzzles: 1, lessons: 1, rungs: 1, open: 5, settings: true });
});

test('every save the app writes is in the backup', () => {
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8'), used = new Set();
  for (const [, k] of app.matchAll(/store\.(?:loadRecords|load|update|loadGame|adoptGame)\('([\w-]+)'/g)) used.add(k);
  for (const [, k] of app.matchAll(/, '([\w-]+)'(?:, HISTORY)?\);/g)) if (/records|history/.test(k)) used.add(k);
  assert.ok(used.size >= 11, [...used].join());
  for (const k of used) assert.ok(KEYS.includes(k), `${k} isn't backed up`);
});

test('restoring the same file twice changes nothing the second time', () => {
  const a = full(), b = fakeLS();
  restore(a, b);
  const before = new Map(b.map);
  const r = planRestore(b, readBackup(makeBackup(a, 9)));
  assert.deepEqual(r.writes, {});
  applyRestore(b, r.writes);
  assert.deepEqual(b.map, before);
});

test('a phone in use keeps its own game, settings and results, and gains the rest', () => {
  const a = full(), b = fakeLS(), s = createStore(b, 'B');
  s.saveSettings({ theme: 'slate' });
  s.saveGame(game('mine', { moves: ['d2d4'] }));
  s.updateRecords((r) => { r.m1 = { opp: 'rosa', res: 'loss', at: 50 }; });
  const added = restore(a, b);
  assert.equal(data(b, 'settings').theme, 'slate');
  assert.equal(data(b, 'game').id, 'mine');
  assert.deepEqual(Object.keys(data(b, 'records').games).sort(), ['g1', 'm1']);
  assert.equal(data(b, 'story-game').id, 's9', 'an empty slot is filled');
  assert.deepEqual([added.settings, added.open], [false, 4]);
});

test('a game finished since the backup isn’t brought back to life, nor a result undone since', () => {
  const a = fakeLS(), b = fakeLS(), s = createStore(a, 'A'), t = createStore(b, 'B');
  s.saveGame(game('g1')); // in progress in the backup
  s.updateRecords((r) => { r.g2 = { opp: 'pip', res: 'loss', at: 5 }; });
  t.saveGame(game('g3', { result: won })); // and since: g1 was won, another finished
  t.updateRecords((r) => { r.g1 = { opp: 'pip', res: 'win', at: 9 }; });
  t.saveGame(game('g2', { mode: 'coach', opp: 'bea' }), 'coach-game'); // g2 was taken back from its end and goes on
  restore(a, b);
  assert.equal(data(b, 'game').id, 'g3');
  assert.deepEqual(Object.keys(data(b, 'records').games), ['g1']);
});

test('an abandoned or finished board gives way to a game that was in progress; the same game here stays as it is', () => {
  const a = fakeLS(), b = fakeLS(), s = createStore(a, 'A'), t = createStore(b, 'B');
  s.saveGame(game('g1'));
  t.saveGame(game('g2', { moves: [] }));
  restore(a, b);
  assert.equal(data(b, 'game').id, 'g1');
  t.adoptGame(); t.saveGame(game('g1', { moves: ['e2e4', 'e7e5', 'g1f3'] }));
  restore(a, b);
  assert.equal(data(b, 'game').moves.length, 3);
});

test('a puzzle’s first attempt stays first, a lesson keeps its later schedule and its earliest date, and the ladder joins up', () => {
  const a = fakeLS(), b = fakeLS(), s = createStore(a, 'A'), t = createStore(b, 'B');
  s.update('puzzles', (d) => { d.att = { x: [10, 0, 900], y: [11, 1, 900] }; d.daily = { '2026-01-01': 0 }; });
  t.update('puzzles', (d) => { d.att = { x: [20, 1, 900], z: [21, 1, 900] }; d.daily = { '2026-01-01': 1, '2026-01-02': 1 }; });
  s.update('courses', (d) => { d.lines = { 'a/b': { learnt: 1, box: 3, due: 40, done: 2, drills: 5, misses: 1, at: 10 }, 'a/c': { learnt: 1, box: 0, due: 1, done: 0, drills: 0, misses: 0, at: 1 } }; });
  t.update('courses', (d) => { d.lines = { 'a/b': { learnt: 20, box: 0, due: 20, done: 0, drills: 1, misses: 1, at: 20 } }; });
  s.update('story', (d) => { d.beaten = { pip: { at: 3, gid: 'x' }, rosa: { at: 4, gid: 'y' } }; d.seen = { prologue: 1 }; d.last = 'w'; });
  t.update('story', (d) => { d.beaten = { pip: { at: 30, gid: 'z', ladder: 13 } }; d.seen = { prologue: 30, 'ch:1': 31 }; d.last = 'b'; });
  restore(a, b);
  assert.deepEqual(data(b, 'puzzles'), { att: { x: [10, 0, 900], y: [11, 1, 900], z: [21, 1, 900] }, daily: { '2026-01-01': 1, '2026-01-02': 1 } });
  assert.deepEqual(data(b, 'courses').lines['a/b'], { learnt: 1, box: 0, due: 20, done: 2, drills: 5, misses: 1, at: 20 });
  assert.ok(data(b, 'courses').lines['a/c']);
  assert.deepEqual(data(b, 'story'), { beaten: { pip: { at: 3, gid: 'x' }, rosa: { at: 4, gid: 'y' } }, seen: { prologue: 1, 'ch:1': 31 }, last: 'b' });
});

test('Bea keeps the strength that more of her games stand behind', () => {
  const more = fakeLS(), one = fakeLS(), s = createStore(more, 'A'), t = createStore(one, 'B');
  for (const [x, n, at] of [[s, 3, 'tomasz'], [t, 1, 'marco']]) {
    x.updateRecords((r) => { for (let i = 0; i < n; i++) r[`${at}${i}`] = { at: i, g: game(`${at}${i}`, { mode: 'coach', result: won }) }; }, 'coach-history', 50);
    x.update('coach', (d) => { d.at = at; });
  }
  const back = fakeLS(Object.fromEntries(more.map));
  restore(more, one); assert.equal(data(one, 'coach').at, 'tomasz');
  const few = fakeLS(); createStore(few, 'C').update('coach', (d) => { d.at = 'marco'; });
  restore(few, back); assert.equal(data(back, 'coach').at, 'tomasz');
});

test('the newest 50 whole games and 500 results are kept, as in play', () => {
  const a = fakeLS(), b = fakeLS(), fill = (s, n, from) => { for (const [k, max] of [['records', 500], ['history', 50]]) s.updateRecords((r) => { for (let i = 0; i < n; i++) r[`r${from + i}`] = { at: from + i, opp: 'pip', g: game(`r${from + i}`, { result: won }) }; }, k, max); };
  fill(createStore(a, 'A'), 400, 0); fill(createStore(b, 'B'), 400, 1000);
  restore(a, b);
  const r = Object.values(data(b, 'records').games), h = Object.values(data(b, 'history').games);
  assert.deepEqual([r.length, Math.min(...r.map((x) => x.at)), h.length, Math.min(...h.map((x) => x.at))], [500, 300, 50, 1350]);
});

test('a file from a newer version is refused, whichever part is newer', () => {
  const ok = JSON.parse(makeBackup(full(), 9)), bad = (fn) => { const f = structuredClone(ok); fn(f); return readBackup(JSON.stringify(f)); };
  for (const r of [bad((f) => { f.format = 2; }), bad((f) => { f.saves.records.schema = SCHEMA + 1; }), bad((f) => { f.saves.game.schema = SCHEMA + 1; }), bad((f) => { f.saves.game.schema = 2; }), bad((f) => { f.saves.studies = { schema: 1, data: {} }; })]) {
    assert.equal(r.saves, undefined); assert.match(r.why, /newer version/);
  }
});

test('a file that isn’t a backup, is cut short, or holds something the app can’t open is refused', () => {
  const text = makeBackup(full(), 9), ok = JSON.parse(text), bad = (fn) => { const f = structuredClone(ok); fn(f); return readBackup(JSON.stringify(f)); };
  assert.ok(readBackup(text).saves);
  for (const t of ['', 'null', '[]', '{}', '1.e4 e5', text.slice(0, -40)]) assert.match(readBackup(t).why, /isn’t a complete NeutroChess backup/);
  for (const fn of [
    (f) => { f.saves.game.data.moves = 'e2e4'; }, (f) => { f.saves.game.data.fen = 'nonsense'; }, (f) => { f.saves.game.data = 7; }, (f) => { delete f.saves.game.data.id; },
    (f) => { f.saves.puzzle.data.pz = null; }, (f) => { delete f.saves.course.data.cs; },
    (f) => { f.saves.history.data.games.g1.g = null; }, (f) => { f.saves.records.data.games = []; }, (f) => { f.saves.records.data.games.g1 = null; },
    (f) => { f.saves.puzzles.data.att.a = 'x'; }, (f) => { f.saves.courses.data.lines['italian/main'] = null; }, (f) => { f.saves.story.data.beaten = 3; },
    (f) => { f.saves['coach-game'].data.said = { 1: { why: '<img src=x onerror=alert(1)>' } }; }, (f) => { f.saves.records.data.games['"><b>'] = { at: 1 }; },
  ]) assert.match(bad(fn).why, /damaged/, fn.toString());
});

test('no room, or a newer save already here: nothing changes', () => {
  const a = full(), small = fakeLS({ [P + 'records']: JSON.stringify({ schema: 1, rev: 1, tab: 'x', at: 1, data: { games: { k: { at: 1 } } } }) }, 1500), before = new Map(small.map);
  const r = planRestore(small, readBackup(makeBackup(a, 9)));
  assert.equal(applyRestore(small, r.writes), false);
  assert.deepEqual(small.map, before);
  const ahead = fakeLS({ [P + 'game']: JSON.stringify({ schema: SCHEMA + 1, rev: 1, data: {} }) });
  assert.match(planRestore(ahead, readBackup(makeBackup(a, 9))).why, /newer version/);
});

test('another tab can’t write over what was restored', () => {
  const a = full(), b = fakeLS(), open = createStore(b, 'open');
  open.saveGame(game('old', { moves: [] }));
  restore(a, b);
  assert.equal(open.saveGame(game('old', { moves: ['e2e4'] })).reason, 'conflict');
});
