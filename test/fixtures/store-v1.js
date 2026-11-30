// Versioned, tab-safe persistence on localStorage (synchronous, so a save survives the app being
// killed the instant after a move). Every write is wrapped in an envelope:
//   { schema, rev, tab, at, data }
// - schema: data format version. Code that finds a NEWER schema refuses to write (an old tab
//   left open after an update can never clobber newer saves).
// - rev/tab: optimistic concurrency. A tab may only overwrite the game if the stored revision is
//   the one it last saw (or wrote). Otherwise another tab moved on; the caller adopts that state.
// Records are a map keyed by game id and merged, so two tabs can't lose each other's results.

export const SCHEMA = 1;
const PREFIX = 'neutrochess:v1:';
const MAX_RECORDS = 500;

export function createStore(ls = globalThis.localStorage, tab = Math.random().toString(36).slice(2, 10)) {
  let seenRev = 0;
  const read = (key) => {
    try { return JSON.parse(ls.getItem(PREFIX + key)); } catch { return null; }
  };
  const write = (key, env) => {
    try { ls.setItem(PREFIX + key, JSON.stringify(env)); return true; } catch { return false; }
  };
  const newer = (env) => env && env.schema > SCHEMA;

  return {
    tab,
    key: (k) => PREFIX + k,

    loadGame() {
      const env = read('game');
      if (!env || newer(env)) return { game: null, newer: newer(env) };
      seenRev = env.rev || 0;
      return { game: env.data, rev: seenRev };
    },

    // Returns { ok } or { ok: false, reason: 'newer-schema' | 'conflict' | 'storage', current }
    saveGame(game) {
      const env = read('game');
      if (newer(env)) return { ok: false, reason: 'newer-schema' };
      if (env && (env.rev || 0) !== seenRev && env.tab !== tab) return { ok: false, reason: 'conflict', current: env.data };
      const rev = (env ? env.rev || 0 : 0) + 1;
      if (!write('game', { schema: SCHEMA, rev, tab, at: Date.now(), data: game })) return { ok: false, reason: 'storage' };
      seenRev = rev;
      return { ok: true };
    },

    loadRecords() {
      const env = read('records');
      return env && !newer(env) && env.data && env.data.games ? env.data.games : {};
    },

    updateRecords(fn) {
      const env = read('records');
      if (newer(env)) return false;
      const games = (env && env.data && env.data.games) || {};
      fn(games);
      const ids = Object.keys(games);
      if (ids.length > MAX_RECORDS) {
        ids.sort((a, b) => (games[a].at || 0) - (games[b].at || 0));
        for (const id of ids.slice(0, ids.length - MAX_RECORDS)) delete games[id];
      }
      return write('records', { schema: SCHEMA, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data: { games } });
    },

    loadSettings() {
      const env = read('settings');
      return env && !newer(env) ? env.data || {} : {};
    },

    // Small preferences in their own keys (e.g. 'view' -> neutrochess:v1:view), so existing keys keep their shape.
    loadPref(key) {
      const env = read(key);
      return env && !newer(env) && env.data ? env.data : null;
    },

    savePref(key, data) {
      const env = read(key);
      if (newer(env)) return false;
      return write(key, { schema: SCHEMA, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data });
    },

    saveSettings(settings) {
      const env = read('settings');
      if (newer(env)) return false;
      return write('settings', { schema: SCHEMA, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data: settings });
    },
  };
}
