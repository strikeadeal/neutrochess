// store.js exactly as it shipped before Story mode (DECISIONS §24): the "older code" Story saves must be safe from.
// Versioned, tab-safe persistence on localStorage (synchronous, so a save survives the app being
// killed the instant after a move). Every write is wrapped in an envelope:
//   { schema, rev, tab, at, data }
// - schema: data format version. Code that finds a NEWER schema refuses to write (an old tab
//   left open after an update can never clobber newer saves).
// - rev/tab: optimistic concurrency. A tab may only overwrite the game if the stored revision is
//   the one it last saw (or wrote). Otherwise another tab moved on; the caller adopts that state.
// Records are a map keyed by game id and merged, so two tabs can't lose each other's results.
//
// A two-player game (mode 'duo', DECISIONS §21) is saved with envelope schema 2. Code from before pass-and-play only
// understands schema 1, so it refuses to load or overwrite one (it goes read-only) instead of loading it as a game
// against the computer. Everything else (solo games, records, settings, preferences) is still written as schema 1.
//
// Puzzles (DECISIONS §22) use two keys of their own, both schema 1, which code from before them never reads: 'puzzle'
// (the puzzle in progress, with the same revision guard as the game) and 'puzzles' (progress, merged like records).

export const SCHEMA = 2; // the newest schema this code understands
export const DUO_SCHEMA = 2;
const BASE = 1; // what every other save is written as
const PREFIX = 'neutrochess:v1:';
const MAX_RECORDS = 500;

export function createStore(ls = globalThis.localStorage, tab = Math.random().toString(36).slice(2, 10)) {
  const seenRev = {}; // per key: the revision this tab last saw or wrote
  const read = (key) => {
    try { return JSON.parse(ls.getItem(PREFIX + key)); } catch { return null; }
  };
  const write = (key, env) => {
    try { ls.setItem(PREFIX + key, JSON.stringify(env)); return true; } catch { return false; }
  };
  const newer = (env) => env && env.schema > SCHEMA;
  // A game save at schema 2 must be a two-player game; anything else there is from a version this code doesn't know.
  const newerGame = (env) => newer(env) || (!!env && env.schema === DUO_SCHEMA && !(env.data && env.data.mode === 'duo'));

  return {
    tab,
    key: (k) => PREFIX + k,

    // key: 'game', or 'puzzle' for the puzzle in progress.
    loadGame(key = 'game') {
      const env = read(key);
      if (!env || newerGame(env)) return { game: null, newer: newerGame(env) };
      seenRev[key] = env.rev || 0;
      return { game: env.data, rev: seenRev[key] };
    },

    // Returns { ok } or { ok: false, reason: 'newer-schema' | 'conflict' | 'storage', current }
    saveGame(game, key = 'game') {
      const env = read(key);
      if (newerGame(env)) return { ok: false, reason: 'newer-schema' };
      if (env && (env.rev || 0) !== (seenRev[key] || 0) && env.tab !== tab) return { ok: false, reason: 'conflict', current: env.data };
      const rev = (env ? env.rev || 0 : 0) + 1;
      const schema = game && game.mode === 'duo' ? DUO_SCHEMA : BASE;
      if (!write(key, { schema, rev, tab, at: Date.now(), data: game })) return { ok: false, reason: 'storage' };
      seenRev[key] = rev;
      return { ok: true };
    },

    // A map-shaped save that tabs share by merging (puzzle progress): re-read, change, write back, in one go.
    load(key) {
      const env = read(key);
      return env && !newer(env) && env.data ? env.data : {};
    },
    update(key, fn) {
      const env = read(key);
      if (newer(env)) return false;
      const data = (env && env.data) || {};
      fn(data);
      return write(key, { schema: BASE, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data });
    },

    // 'records': games against the computer. 'duo-records': two-player games (§21), the same rules in their own key.
    loadRecords(key = 'records') {
      const env = read(key);
      return env && !newer(env) && env.data && env.data.games ? env.data.games : {};
    },

    updateRecords(fn, key = 'records') {
      const env = read(key);
      if (newer(env)) return false;
      const games = (env && env.data && env.data.games) || {};
      fn(games);
      const ids = Object.keys(games);
      if (ids.length > MAX_RECORDS) {
        ids.sort((a, b) => (games[a].at || 0) - (games[b].at || 0));
        for (const id of ids.slice(0, ids.length - MAX_RECORDS)) delete games[id];
      }
      return write(key, { schema: BASE, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data: { games } });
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
      return write(key, { schema: BASE, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data });
    },

    saveSettings(settings) {
      const env = read('settings');
      if (newer(env)) return false;
      return write('settings', { schema: BASE, rev: ((env && env.rev) || 0) + 1, tab, at: Date.now(), data: settings });
    },
  };
}
