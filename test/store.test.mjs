import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, SCHEMA } from '../src/store.js';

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
  assert.equal(env.schema, SCHEMA);
  // a newer schema is never overwritten
  ls.setItem('neutrochess:v1:view', JSON.stringify({ schema: SCHEMA + 1, rev: 9, data: { view: 'vr' } }));
  assert.equal(a.loadPref('view'), null);
  assert.equal(a.savePref('view', { view: '3d' }), false);
});
