import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, SCHEMA } from '../src/store.js';
import { createStore as createOldStore } from './fixtures/store-v1.js'; // store.js as it was before pass-and-play

const fakeLS = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};

test('game round-trips and survives a reload', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A');
  assert.ok(a.saveGame({ id: 'g1', moves: ['e2e4'] }).ok);
  const b = createStore(ls, 'B'); // e.g. the app relaunched
  assert.deepEqual(b.loadGame().game, { id: 'g1', moves: ['e2e4'] });
});

test('a stale tab cannot overwrite a newer save; it gets the current state back', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.saveGame({ moves: [] }); a.adoptGame(); b.adoptGame();
  assert.ok(b.saveGame({ moves: ['e2e4'] }).ok);          // B moves on
  const r = a.saveGame({ moves: ['d2d4'] });               // A still thinks rev 1
  assert.equal(r.ok, false); assert.equal(r.reason, 'conflict');
  assert.deepEqual(r.current, { moves: ['e2e4'] });
  a.adoptGame();                                            // A adopts, then can write
  assert.ok(a.saveGame({ moves: ['e2e4', 'e7e5'] }).ok);
});

test('older code refuses to write over a newer schema', () => {
  const ls = fakeLS();
  ls.setItem('neutrochess:v1:game', JSON.stringify({ schema: SCHEMA + 1, rev: 9, tab: 'X', data: { future: true } }));
  ls.setItem('neutrochess:v1:records', JSON.stringify({ schema: SCHEMA + 1, rev: 1, data: { games: { x: {} } } }));
  const s = createStore(ls, 'A');
  assert.equal(s.loadGame().newer, true);
  assert.equal(s.saveGame({ moves: [] }).reason, 'newer-schema');
  assert.equal(s.updateRecords((g) => { g.y = {}; }), false);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).data.future, true, 'newer save untouched');
});

test('records merge across tabs instead of replacing', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.updateRecords((g) => { g.g1 = { res: 'win', at: 1 }; });
  b.updateRecords((g) => { g.g2 = { res: 'loss', at: 2 }; });
  assert.deepEqual(Object.keys(a.loadRecords()).sort(), ['g1', 'g2']);
  a.updateRecords((g) => { delete g.g1; });
  assert.deepEqual(Object.keys(b.loadRecords()), ['g2']);
});

test('corrupt or blocked storage does not throw', () => {
  const ls = fakeLS();
  ls.setItem('neutrochess:v1:game', '{not json');
  const s = createStore(ls, 'A');
  assert.equal(s.loadGame().game, null);
  const blocked = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('quota'); } };
  const t = createStore(blocked, 'B');
  assert.equal(t.loadGame().game, null);
  assert.equal(t.saveGame({}).reason, 'storage');
  assert.deepEqual(t.loadSettings(), {});
});

test('preferences live in their own keys and never change the settings key', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A');
  a.saveSettings({ sound: true, theme: 'walnut' });
  const before = ls.getItem('neutrochess:v1:settings');
  assert.equal(a.loadPref('view'), null);
  assert.ok(a.savePref('view', { view: 'flat' }));
  assert.deepEqual(createStore(ls, 'B').loadPref('view'), { view: 'flat' });
  assert.equal(ls.getItem('neutrochess:v1:settings'), before);
  const env = JSON.parse(ls.getItem('neutrochess:v1:view'));
  assert.equal(env.schema, 1); // still readable by code from before pass-and-play
  // a newer schema is never overwritten
  ls.setItem('neutrochess:v1:view', JSON.stringify({ schema: SCHEMA + 1, rev: 9, data: { view: 'vr' } }));
  assert.equal(a.loadPref('view'), null);
  assert.equal(a.savePref('view', { view: '3d' }), false);
});

// Pass-and-play (DECISIONS §21): a two-player game is told apart by its mode and its envelope schema, and code from
// before pass-and-play (test/fixtures/store-v1.js, the store as it shipped) refuses it.
const SOLO = { id: 's1', opp: 'pip', color: 'w', chose: 'w', fen: 'start', moves: ['e2e4'], result: null, hints: 0, undos: 0 };
const DUO = { id: 'd1', mode: 'duo', players: { w: 'Alice', b: 'Bob' }, chose: 'w', fen: 'start', moves: ['e2e4'], result: null, hints: 0, undos: 0, hintsBy: [0, 0], undosBy: [0, 0] };

test('two-player games are saved as schema 2 with mode duo; solo games keep schema 1 and their shape', () => {
  const ls = fakeLS(), s = createStore(ls, 'A');
  assert.ok(s.saveGame(SOLO).ok);
  let env = JSON.parse(ls.getItem('neutrochess:v1:game'));
  assert.equal(env.schema, 1);
  assert.deepEqual(env.data, SOLO);
  assert.ok(s.saveGame(DUO).ok);
  env = JSON.parse(ls.getItem('neutrochess:v1:game'));
  assert.equal(env.schema, 2);
  assert.equal(env.data.mode, 'duo');
  assert.deepEqual(createStore(ls, 'B').loadGame().game, DUO); // the new code reads it back
  assert.ok(s.saveGame(SOLO).ok); // and a solo game after it goes back to schema 1
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).schema, 1);
});

test('older code refuses a two-player save: it neither loads it as a solo game nor overwrites it', () => {
  const ls = fakeLS();
  createStore(ls, 'NEW').saveGame(DUO);
  const raw = ls.getItem('neutrochess:v1:game');
  const old = createOldStore(ls, 'OLD');
  const r = old.loadGame();
  assert.equal(r.game, null);
  assert.equal(r.newer, true); // the old app goes read-only (goReadOnly) on this
  assert.equal(old.saveGame({ ...SOLO, id: 'clobber' }).reason, 'newer-schema');
  assert.equal(ls.getItem('neutrochess:v1:game'), raw, 'untouched');
  // Everything else the new code writes, the old code still reads and writes.
  const s = createStore(ls, 'NEW2');
  s.saveSettings({ sound: true, mode: 'duo', names: ['Alice', 'Bob'], turn: true });
  s.updateRecords((g) => { g.x = { opp: 'pip', res: 'win', at: 1 }; });
  s.savePref('view', { view: '2d' });
  assert.deepEqual(old.loadSettings().names, ['Alice', 'Bob']);
  assert.deepEqual(Object.keys(old.loadRecords()), ['x']);
  assert.deepEqual(old.loadPref('view'), { view: '2d' });
  assert.ok(old.updateRecords((g) => { g.y = { opp: 'rosa', res: 'loss', at: 2 }; }));
  // A solo game saved by the new code loads in the old code, and vice versa.
  const ls2 = fakeLS();
  createStore(ls2, 'NEW').saveGame(SOLO);
  assert.deepEqual(createOldStore(ls2, 'OLD').loadGame().game, SOLO);
  const ls3 = fakeLS();
  createOldStore(ls3, 'OLD').saveGame(SOLO);
  assert.deepEqual(createStore(ls3, 'NEW').loadGame().game, SOLO);
});

test('two-player records live in their own key and never touch the records against the computer', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.updateRecords((g) => { g.s1 = { opp: 'pip', res: 'win', at: 1 }; });
  const before = ls.getItem('neutrochess:v1:records');
  a.updateRecords((g) => { g.d1 = { w: 'Alice', b: 'Bob', res: '1-0', at: 2 }; }, 'duo-records');
  b.updateRecords((g) => { g.d2 = { w: 'Bob', b: 'Alice', res: '1/2-1/2', at: 3 }; }, 'duo-records'); // merged across tabs
  assert.equal(ls.getItem('neutrochess:v1:records'), before);
  assert.deepEqual(Object.keys(a.loadRecords('duo-records')).sort(), ['d1', 'd2']);
  assert.deepEqual(Object.keys(a.loadRecords()), ['s1']);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:duo-records')).schema, 1);
});

test('recent games (history) merge across tabs, keep the newest up to their cap, and leave records alone', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.updateRecords((g) => { g.r = { opp: 'pip', res: 'win', at: 1 }; });
  const before = ls.getItem('neutrochess:v1:records');
  a.updateRecords((h) => { h.g1 = { at: 1, g: { id: 'g1', moves: ['e2e4'] } }; }, 'history', 2);
  b.updateRecords((h) => { h.g2 = { at: 2, g: { id: 'g2', moves: [] } }; }, 'history', 2); // another tab's game: both kept
  assert.deepEqual(Object.keys(a.loadRecords('history')).sort(), ['g1', 'g2']);
  a.updateRecords((h) => { h.g3 = { at: 3, g: { id: 'g3', moves: [] } }; }, 'history', 2); // over the cap: the oldest goes
  assert.deepEqual(Object.keys(b.loadRecords('history')).sort(), ['g2', 'g3']);
  assert.equal(ls.getItem('neutrochess:v1:records'), before);
});

test('a schema-2 game save that is not a two-player game is treated as newer and never overwritten', () => {
  const ls = fakeLS();
  ls.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 3, tab: 'X', data: { future: true } }));
  const s = createStore(ls, 'A');
  assert.equal(s.loadGame().newer, true);
  assert.equal(s.saveGame(SOLO).reason, 'newer-schema');
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).data.future, true);
});

// Story mode (DECISIONS §24): the Story game in progress has its own key and envelope schema 3.
import { createStore as createV2Store } from './fixtures/store-v2.js'; // store.js as it shipped before Story mode
const storyGame = (extra = {}) => ({ id: 's1', mode: 'story', opp: 'marco', color: 'b', fen: 'start', moves: ['e2e4'], result: null, hints: 0, undos: 0, feedback: false, ...extra });

test('a Story game is saved in its own key as schema 3; the game key and other saves keep their shapes', () => {
  const ls = fakeLS();
  const s = createStore(ls, 'A');
  assert.ok(s.saveGame({ id: 'g1', opp: 'pip', moves: ['d2d4'] }).ok);
  assert.ok(s.saveGame(storyGame(), 'story-game').ok);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:story-game')).schema, 3);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).schema, 1);
  assert.deepEqual(s.loadGame().game, { id: 'g1', opp: 'pip', moves: ['d2d4'] }, 'the normal game is untouched');
  assert.deepEqual(createStore(ls, 'B').loadGame('story-game').game, storyGame());
  assert.ok(s.saveGame({ id: 'd1', mode: 'duo', moves: [] }).ok);
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).schema, 2, 'two-player games are still schema 2');
});

for (const [name, create] of [['before Story', createV2Store], ['before pass-and-play', createOldStore]]) {
  test(`older code (${name}) refuses a Story game: it never loads it as a normal game, and never overwrites it`, () => {
    const ls = fakeLS();
    const s = createStore(ls, 'A');
    s.saveGame({ id: 'g1', opp: 'pip', moves: ['d2d4'] });
    s.saveGame(storyGame(), 'story-game');
    const before = ls.getItem('neutrochess:v1:story-game');
    const old = create(ls, 'OLD');
    // Its game is the normal game: the Story game is in a key it doesn't read.
    assert.deepEqual(old.loadGame().game, { id: 'g1', opp: 'pip', moves: ['d2d4'] });
    // Pointed at the Story game's key anyway (only the store from before Story can name a key), it refuses it as newer and
    // can't write over it.
    if (name === 'before Story') {
      const r = old.loadGame('story-game');
      assert.equal(r.game, null);
      assert.equal(r.newer, true);
      assert.equal(old.saveGame({ id: 'x', moves: [] }, 'story-game').reason, 'newer-schema');
    }
    assert.equal(ls.getItem('neutrochess:v1:story-game'), before);
    // A Story game that somehow sat in the game key is refused too (schema 3 is newer than it knows).
    ls.setItem('neutrochess:v1:game', before);
    assert.equal(create(ls, 'OLD2').loadGame().game, null);
    assert.equal(create(ls, 'OLD3').loadGame().newer, true);
  });
}

test('a schema-3 save that is not a Story game is treated as newer and never overwritten', () => {
  const ls = fakeLS();
  ls.setItem('neutrochess:v1:story-game', JSON.stringify({ schema: 3, rev: 2, tab: 'X', data: { id: 'z', opp: 'pip', moves: [] } }));
  const s = createStore(ls, 'A');
  assert.equal(s.loadGame('story-game').newer, true);
  assert.equal(s.saveGame(storyGame(), 'story-game').reason, 'newer-schema');
});

test('a stale tab cannot overwrite a newer Story game; it gets the current one back', () => {
  const ls = fakeLS();
  const a = createStore(ls, 'A'), b = createStore(ls, 'B');
  a.saveGame(storyGame({ moves: [] }), 'story-game'); a.adoptGame('story-game'); b.adoptGame('story-game');
  assert.ok(b.saveGame(storyGame({ moves: ['e2e4'] }), 'story-game').ok);
  const r = a.saveGame(storyGame({ moves: ['d2d4'] }), 'story-game');
  assert.equal(r.reason, 'conflict');
  assert.deepEqual(r.current.moves, ['e2e4']);
});

// Femi, Margit and Joon (DECISIONS.md#added): a game against one of them is saved one schema up, 4 against the computer and
// 5 in Story, because the release before them (store-v3.js, exactly as it shipped) would play it as Pip.
import { createStore as createV3Store } from './fixtures/store-v3.js';
const soloGame = (opp, extra = {}) => ({ id: `g-${opp}`, opp, color: 'w', chose: 'w', fen: 'start', moves: ['e2e4'], result: null, hints: 0, undos: 0, feedback: false, ...extra });

test('games against the three added opponents are saved as schema 4 (computer) and 5 (Story); every other game keeps its schema', () => {
  const ls = fakeLS(), s = createStore(ls, 'A'), schema = (k) => JSON.parse(ls.getItem(`neutrochess:v1:${k}`)).schema;

  for (const opp of ['femi', 'margit', 'joon']) {
    assert.ok(s.saveGame(soloGame(opp)).ok);
    assert.equal(schema('game'), 4);
    assert.deepEqual(createStore(ls, 'B').loadGame().game, soloGame(opp), 'and loads back unchanged');
    assert.ok(s.saveGame(storyGame({ opp }), 'story-game').ok);
    assert.equal(schema('story-game'), 5);
    assert.deepEqual(createStore(ls, 'C').loadGame('story-game').game, storyGame({ opp }));
  }
  for (const opp of ['pip', 'tomasz', 'aiko', 'ofori', 'neutro']) { s.saveGame(soloGame(opp)); assert.equal(schema('game'), 1, opp); }
  for (const opp of ['tomasz', 'aiko', 'ines', 'emil']) { s.saveGame(storyGame({ opp }), 'story-game'); assert.equal(schema('story-game'), 3, opp); }
  s.saveGame({ id: 'd1', mode: 'duo', moves: [] });
  assert.equal(schema('game'), 2);
});

test('existing saves load unchanged, at every schema the previous release wrote', () => {
  const ls = fakeLS(), old = createV3Store(ls, 'OLD');
  old.saveGame(soloGame('aiko'));
  old.saveGame(storyGame({ opp: 'ines' }), 'story-game');
  old.update('story', (p) => { p.beaten = { pip: { at: 1, gid: 'a' } }; });
  const s = createStore(ls, 'NEW');
  assert.deepEqual(s.loadGame().game, soloGame('aiko'));
  assert.deepEqual(s.loadGame('story-game').game, storyGame({ opp: 'ines' }));
  assert.deepEqual(s.load('story'), { beaten: { pip: { at: 1, gid: 'a' } } });
  old.saveGame({ id: 'd1', mode: 'duo', moves: [] });
  assert.equal(s.loadGame().game.mode, 'duo');
});

for (const [name, create] of [['the previous release', createV3Store], ['before Story', createV2Store], ['before pass-and-play', createOldStore]]) {
  test(`older code (${name}) refuses a game against an added opponent: never loads it, never overwrites it`, () => {
    const ls = fakeLS(), s = createStore(ls, 'A');
    s.saveGame(soloGame('margit'));
    s.saveGame(storyGame({ opp: 'joon' }), 'story-game');
    const game = ls.getItem('neutrochess:v1:game'), sg = ls.getItem('neutrochess:v1:story-game');
    const old = create(ls, 'OLD');
    const r = old.loadGame();
    assert.equal(r.game, null, 'never loaded, so never played as Pip');
    assert.equal(r.newer, true);
    assert.equal(old.saveGame({ id: 'x', opp: 'pip', moves: [] }).reason, 'newer-schema');
    if (name === 'the previous release') {
      assert.deepEqual(old.loadGame('story-game'), { game: null, newer: true });
      assert.equal(old.saveGame(storyGame({ id: 'x', opp: 'pip' }), 'story-game').reason, 'newer-schema');
    }
    assert.equal(ls.getItem('neutrochess:v1:game'), game);
    assert.equal(ls.getItem('neutrochess:v1:story-game'), sg);
    // Records and progress stay schema 1: older code reads and merges them, and simply doesn't list the new ids.
    s.updateRecords((g) => { g.r1 = { opp: 'femi', res: 'win', at: 1 }; });
    assert.ok(old.updateRecords((g) => { g.r2 = { opp: 'pip', res: 'loss', at: 2 }; }));
    assert.deepEqual(Object.keys(s.loadRecords()).sort(), ['r1', 'r2']);
  });
}

test('a schema-4 save that is not a game against the computer, or a schema-5 one that is not a Story game, is newer', () => {
  const ls = fakeLS(), s = createStore(ls, 'A');
  ls.setItem('neutrochess:v1:game', JSON.stringify({ schema: 4, rev: 1, tab: 'X', data: { id: 'z', mode: 'duo', moves: [] } }));
  assert.equal(s.loadGame().newer, true);
  ls.setItem('neutrochess:v1:story-game', JSON.stringify({ schema: 5, rev: 1, tab: 'X', data: { id: 'z', opp: 'femi', moves: [] } }));
  assert.equal(s.loadGame('story-game').newer, true);
  assert.equal(s.saveGame(storyGame({ opp: 'femi' }), 'story-game').reason, 'newer-schema');
});

test('a preview cannot authorize a stale write in any game slot', () => {
  const ls = fakeLS(), a = createStore(ls, 'A'), b = createStore(ls, 'B');
  for (const key of ['game', 'story-game', 'puzzle', 'course']) {
    const first = { id: key, moves: [], hints: 0 };
    assert.ok(b.saveGame(first, key).ok);
    a.adoptGame(key);
    assert.ok(a.saveGame({ ...first, hints: 1 }, key).ok);
    assert.equal(b.loadGame(key).game.hints, 1);
    assert.equal(b.saveGame(first, key).reason, 'conflict', key);
    assert.equal(a.loadGame(key).game.hints, 1);
  }
});

test('writers that picked the same revision are still distinct', () => {
  const ls = fakeLS(), a = createStore(ls, 'A');
  const key = a.key('game'), game = { id: 'g', moves: [], hints: 0 };
  assert.ok(a.saveGame(game).ok);
  const other = { ...JSON.parse(ls.getItem(key)), tab: 'B', data: { ...game, hints: 1 } };
  ls.setItem(key, JSON.stringify(other));
  assert.equal(a.saveGame(game).reason, 'conflict');
  const snapshot = a.adoptGame();
  assert.equal(snapshot.changed, true);
  assert.equal(snapshot.game.hints, 1);
  assert.ok(a.saveGame(snapshot.game).ok);
});

test('only principle sessions require the new course save format', () => {
  const ls = fakeLS(), s = createStore(ls, 'A');
  for (const cs of [{ uci: ['e2e4'] }, { plan: { phase: 'choose' } }]) {
    const g = { mode: 'course', cs };
    assert.ok(s.saveGame(g, 'course').ok);
    assert.equal(JSON.parse(ls.getItem(s.key('course'))).schema, cs.plan ? 6 : 1);
    assert.deepEqual(createStore(ls, 'B').loadGame('course').game, g);
  }
  const old = createV3Store(ls, 'old');
  assert.ok(old.loadGame('course').newer);
  assert.equal(old.saveGame({}, 'course').reason, 'newer-schema');
});

import { createStore as createV6Store } from './fixtures/store-v6.js';

test('games without takebacks survive an older client that would offer Undo', () => {
  for (const opp of ['pip', 'femi']) {
    const ls = fakeLS(), current = createStore(ls, 'current'), old = createV6Store(ls, 'old');
    const g = soloGame(opp, { takebacks: false });
    assert.ok(current.saveGame(g).ok);
    assert.equal(JSON.parse(ls.getItem(current.key('game'))).schema, 7);
    assert.equal(old.loadGame().newer, true);
    assert.equal(old.saveGame(soloGame(opp)).reason, 'newer-schema');
    assert.deepEqual(current.loadGame().game, g);
    assert.ok(current.saveGame({ ...g, takebacks: true }).ok);
    assert.equal(old.loadGame().game.takebacks, true);
  }
});

import { createStore as createV7Store } from './fixtures/store-v7.js'; // store.js as it was before the coach

test('a coached game has its own key and schema 8; the release before refuses it and every other save keeps its shape', () => {
  const ls = fakeLS(), current = createStore(ls, 'current'), old = createV7Store(ls, 'old'), schema = (k) => JSON.parse(ls.getItem(current.key(k))).schema;
  const g = { id: 'c1', mode: 'coach', opp: 'bea', plays: 'marco', color: 'w', moves: ['e2e4'], result: null, said: {}, slips: [], stop: null };
  assert.ok(current.saveGame(soloGame('pip')).ok);
  assert.ok(current.saveGame(g, 'coach-game').ok);
  assert.equal(schema('coach-game'), 8);
  assert.equal(schema('game'), 1);
  assert.deepEqual(createStore(ls, 'B').loadGame('coach-game').game, g);
  for (const key of ['coach-game', 'game']) { // it never asks for the first; the second is only if one ever sat there
    if (key === 'game') ls.setItem(current.key('game'), ls.getItem(current.key('coach-game')));
    assert.equal(old.loadGame(key).newer, true, key);
    assert.equal(old.saveGame(soloGame('pip'), key).reason, 'newer-schema', key);
  }
  for (const [opp, extra, want] of [['femi', {}, 4], ['pip', { takebacks: false }, 7], ['pip', {}, 1]]) {
    const f = fakeLS(), s = createStore(f, 'A');
    s.saveGame(soloGame(opp, extra));
    assert.equal(JSON.parse(f.getItem(s.key('game'))).schema, want);
  }
});

test('a schema-8 save that is not a coached game is treated as newer and never overwritten', () => {
  const ls = fakeLS(), s = createStore(ls, 'A');
  ls.setItem(s.key('coach-game'), JSON.stringify({ schema: 8, rev: 2, tab: 'X', data: { id: 'z', mode: 'duo', moves: [] } }));
  assert.ok(s.loadGame('coach-game').newer);
  assert.equal(s.saveGame({ mode: 'coach', moves: [] }, 'coach-game').reason, 'newer-schema');
});

import { createStore as createV8Store } from './fixtures/store-v8.js'; // store.js as it was before endings

test('an ending sits in the course slot at schema 9; the release before refuses it, and every other course save keeps its shape', () => {
  const ls = fakeLS(), current = createStore(ls, 'current'), old = createV8Store(ls, 'old'), schema = () => JSON.parse(ls.getItem(current.key('course'))).schema;
  const g = { id: 'e1', mode: 'course', color: 'w', moves: [], result: null, cs: { course: 'endings', line: 'rook', kind: 'learn', ending: 'mate', queue: [], help: 0, missed: false, done: false, fb: null } };
  assert.ok(current.saveGame(g, 'course').ok);
  assert.equal(schema(), 9);
  assert.deepEqual(createStore(ls, 'B').loadGame('course').game, g);
  assert.equal(old.loadGame('course').newer, true);
  assert.equal(old.saveGame({ mode: 'course', cs: { uci: [] } }, 'course').reason, 'newer-schema');
  assert.deepEqual(current.loadGame('course').game, g, 'untouched');
  for (const [cs, want] of [[{ uci: ['e2e4'] }, 1], [{ plan: { order: [0] } }, 6]]) {
    assert.ok(current.saveGame({ mode: 'course', moves: [], cs }, 'course').ok);
    assert.equal(schema(), want);
    assert.ok(!createV8Store(ls, 'old2').loadGame('course').newer);
  }
});

test('a schema-9 save that is not a course is treated as newer and never overwritten', () => {
  const ls = fakeLS(), s = createStore(ls, 'A');
  ls.setItem(s.key('course'), JSON.stringify({ schema: 9, rev: 2, tab: 'X', data: { id: 'z', mode: 'duo', moves: [] } }));
  assert.ok(s.loadGame('course').newer);
  assert.equal(s.saveGame({ mode: 'course', moves: [], cs: {} }, 'course').reason, 'newer-schema');
});
