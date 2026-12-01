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
  a.saveGame({ moves: [] }); a.loadGame(); b.loadGame();
  assert.ok(b.saveGame({ moves: ['e2e4'] }).ok);          // B moves on
  const r = a.saveGame({ moves: ['d2d4'] });               // A still thinks rev 1
  assert.equal(r.ok, false); assert.equal(r.reason, 'conflict');
  assert.deepEqual(r.current, { moves: ['e2e4'] });
  a.loadGame();                                            // A adopts, then can write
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

test('a schema-2 game save that is not a two-player game is treated as newer and never overwritten', () => {
  const ls = fakeLS();
  ls.setItem('neutrochess:v1:game', JSON.stringify({ schema: 2, rev: 3, tab: 'X', data: { future: true } }));
  const s = createStore(ls, 'A');
  assert.equal(s.loadGame().newer, true);
  assert.equal(s.saveGame(SOLO).reason, 'newer-schema');
  assert.equal(JSON.parse(ls.getItem('neutrochess:v1:game')).data.future, true);
});
