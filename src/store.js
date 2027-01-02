// Versioned, tab-safe persistence on localStorage (synchronous, so a save survives the app being
// killed the instant after a move). Every write is wrapped in an envelope:
//   { schema, rev, tab, at, data }
// - schema: data format version. Code that finds a NEWER schema refuses to write (an old tab
//   left open after an update can never clobber newer saves).
// - rev/tab: optimistic concurrency. A tab may only overwrite the game if the stored revision is
//   the one it last adopted (or wrote). Otherwise another tab moved on; the caller adopts that state.
// Records are a map keyed by game id and merged, so two tabs can't lose each other's results.
//
// A two-player game (mode 'duo', DECISIONS §21) is saved with envelope schema 2. Code from before pass-and-play only
// understands schema 1, so it refuses to load or overwrite one (it goes read-only) instead of loading it as a game
// against the computer. Everything else (solo games, records, settings, preferences) is still written as schema 1.
//
// Puzzles (DECISIONS §22) use two keys of their own, both schema 1, which code from before them never reads: 'puzzle'
// (the puzzle in progress, with the same revision guard as the game) and 'puzzles' (progress, merged like records).
//
// Recent games (DECISIONS.md#history): 'history' holds each finished game, whole, with its review scores once they're
// checked, keyed by game id and merged like records (updateRecords, with a smaller cap). Code from before it never reads it.
//
// Story mode (DECISIONS §24) uses two keys of its own: 'story-game' (the Story game in progress, mode 'story', saved with
// envelope schema 3 and the same revision guard) and 'story' (progress, schema 1, merged like puzzle progress). Code
// from before Story never reads either key, and if it were ever pointed at a Story game it would refuse it as newer,
// so it can never load one as a normal game where undo and hints work.
//
// A game against an opponent added later (Femi, Margit, Joon; DECISIONS.md#added) is saved one schema up for its kind: 4 for a game
// against the computer, 5 for a Story game. The release before them doesn't know their ids and would play the game as
// Pip; at schema 3 or below it refuses both as newer instead. Every other game keeps its schema, so it still opens there.
//
// A coached game (DECISIONS.md#coach) is saved in 'coach-game', mode 'coach', schema 8: the release before it doesn't know
// the coach's id and would play the game as Pip. Finished ones are in 'coach-history' and her strength in 'coach', two
// keys that release never reads.
//
// An ending (DECISIONS.md#endings) sits in 'course' at schema 9: it has no move list, which the release before would read.
import { ADDED } from './opponents.js';

// Plan sessions lack the move list expected by older clients. Keep opening
// and legacy games at schema 1, and protect only the new session shape.
const PRINCIPLE_SCHEMA = 6;
// Older versions would allow Undo in a game started with takebacks off.
const NO_TAKEBACKS_SCHEMA = 7;
export const COACH_SCHEMA = 8;
export const ENDING_SCHEMA = 9;
export const SCHEMA = ENDING_SCHEMA; // the newest schema this code understands
export const DUO_SCHEMA = 2;
export const STORY_SCHEMA = 3;
export const ADDED_SCHEMA = 4, ADDED_STORY_SCHEMA = 5;
// A game save above schema 1 must be this kind of game (a game against the computer has no mode).
const MODE_OF = { [DUO_SCHEMA]: 'duo', [STORY_SCHEMA]: 'story', [ADDED_SCHEMA]: undefined, [ADDED_STORY_SCHEMA]: 'story', [PRINCIPLE_SCHEMA]: 'course', [NO_TAKEBACKS_SCHEMA]: undefined, [COACH_SCHEMA]: 'coach', [ENDING_SCHEMA]: 'course' };
const BASE = 1; // what every other save is written as
export const PREFIX = 'neutrochess:v1:';
export const MAX_RECORDS = 500;
export const HISTORY = 50; // ponytail: 50 games of a few KB each; raise it if players want more and storage allows

const newer = (env) => env && env.schema > SCHEMA;
// A game save at schema 2 must be a two-player game, at 3 or 5 a Story game, at 4 a game against the computer;
// at 6 or 9 a course, at 7 a computer game with takebacks off and at 8 a coached game. Anything else is from a version this code does not know.
export const newerGame = (env) => newer(env) || (!!env && env.schema > BASE && !(env.data && env.data.mode === MODE_OF[env.schema]));
// Keeps the newest max games of a map of them.
export function trim(games, max) {
  const ids = Object.keys(games);
  if (ids.length > max) {
    ids.sort((a, b) => (games[a].at || 0) - (games[b].at || 0));
    for (const id of ids.slice(0, ids.length - max)) delete games[id];
  }
  return games;
}

export function createStore(ls = globalThis.localStorage, tab = Math.random().toString(36).slice(2, 10)) {
  const adopted = {}; // per game slot, including the writer in case two tabs used the same revision number
  const read = (key) => {
    try { return JSON.parse(ls.getItem(PREFIX + key)); } catch { return null; }
  };
  const write = (key, env) => {
    try { ls.setItem(PREFIX + key, JSON.stringify(env)); return true; } catch { return false; }
  };
  const matches = (key, env) => adopted[key]?.rev === (env.rev || 0) && adopted[key].tab === env.tab;
  function readGame(key, adopt) {
    const env = read(key);
    if (!env || newerGame(env)) return { game: null, newer: newerGame(env) };
    const rev = env.rev || 0, changed = !matches(key, env);
    if (adopt) adopted[key] = { rev, tab: env.tab };
    return { game: env.data, rev, changed };
  }

  return {
    tab,
    key: (k) => PREFIX + k,

    // Previews never advance the write guard. Only take authority when installing the returned
    // state (or explicitly replacing the slot with a new game).
    loadGame: (key = 'game') => readGame(key, false),
    adoptGame: (key = 'game') => readGame(key, true),

    // Returns { ok } or { ok: false, reason: 'newer-schema' | 'conflict' | 'storage', current }
    saveGame(game, key = 'game') {
      const env = read(key);
      if (newerGame(env)) return { ok: false, reason: 'newer-schema' };
      if (env && !matches(key, env)) return { ok: false, reason: 'conflict', current: env.data };
      const rev = (env ? env.rev || 0 : 0) + 1;
      const added = !!game && ADDED.has(game.opp);
      const schema = (game && {
        duo: DUO_SCHEMA,
        coach: COACH_SCHEMA,
        story: added ? ADDED_STORY_SCHEMA : STORY_SCHEMA,
        course: game.cs?.plan ? PRINCIPLE_SCHEMA : game.cs?.ending ? ENDING_SCHEMA : BASE,
      }[game.mode]) || (game?.takebacks === false ? NO_TAKEBACKS_SCHEMA : added ? ADDED_SCHEMA : BASE);
      if (!write(key, { schema, rev, tab, at: Date.now(), data: game })) return { ok: false, reason: 'storage' };
      adopted[key] = { rev, tab };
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

    updateRecords(fn, key = 'records', max = MAX_RECORDS) {
      const env = read(key);
      if (newer(env)) return false;
      const games = (env && env.data && env.data.games) || {};
      fn(games);
      trim(games, max);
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
