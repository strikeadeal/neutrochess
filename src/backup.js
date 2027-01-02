// A backup (DECISIONS.md#backup): every save in one text file, and a restore that adds it to what's here. No DOM.
// The file: { app: 'NeutroChess', format, at, saves: { key: envelope } }, each envelope as store.js wrote it.
import { PREFIX, MAX_RECORDS, HISTORY, newerGame, trim } from './store.js';
import { readFen } from './pgn.js';

const APP = 'NeutroChess', FORMAT = 1;
const SLOTS = ['game', 'story-game', 'puzzle', 'course', 'coach-game']; // one activity in progress each
const MAPS = { records: MAX_RECORDS, 'duo-records': MAX_RECORDS, history: HISTORY, 'coach-history': HISTORY }; // game id to result or whole game
// A save added later must be added here. Older releases then refuse the file: to them it's a key they don't know.
export const KEYS = [...SLOTS, ...Object.keys(MAPS), 'puzzles', 'courses', 'story', 'coach', 'settings'];

const NEWER = 'It’s from a newer version of NeutroChess. Update the app, then try again.';
const parse = (t) => { try { return JSON.parse(t); } catch { return null; } };
const stored = (ls) => Object.fromEntries(KEYS.map((k) => [k, parse(ls.getItem(PREFIX + k))]).filter(([, env]) => env));

export const makeBackup = (ls, at = Date.now()) => JSON.stringify({ app: APP, format: FORMAT, at, saves: stored(ls) });

// ---- reading one: only what the app can open gets in, because a save it can't would stop every launch
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const each = (x, ok) => x === undefined || (isObj(x) && Object.entries(x).every(([k, v]) => ok(v, k)));
const playable = (g) => isObj(g) && typeof g.id === 'string' && typeof g.fen === 'string' && !!readFen(g.fen).fen && Array.isArray(g.moves) && g.moves.every((u) => typeof u === 'string');
const inMap = (whole) => (e, id) => /^[\w-]+$/.test(id) && isObj(e) && (!whole || (playable(e.g) && (!e.s || Array.isArray(e.s.evals))));
const SOUND = {
  ...Object.fromEntries(SLOTS.map((k) => [k, (d) => d === null || playable(d)])),
  puzzle: (d) => d === null || (playable(d) && isObj(d.pz) && Array.isArray(d.pz.line)),
  course: (d) => d === null || (playable(d) && isObj(d.cs)),
  ...Object.fromEntries(Object.keys(MAPS).map((k) => [k, (d) => each(d.games, inMap(/history/.test(k)))])),
  puzzles: (d) => each(d.att, (a) => Array.isArray(a) && a.length > 2 && a.every(Number.isFinite)) && each(d.daily, Number.isFinite),
  courses: (d) => each(d.lines, isObj),
  story: (d) => each(d.beaten, isObj) && each(d.seen, Number.isFinite),
};
// The app never saves markup. Only names people typed may hold a "<", and those are escaped wherever they're shown.
const TYPED = new Set(['names', 'players', 'w', 'b']);
const plain = (v, k) => TYPED.has(k) || (typeof v === 'string' ? !v.includes('<') : !v || typeof v !== 'object' || Object.entries(v).every(([x, y]) => plain(y, x)));
const sound = (k, env) => isObj(env) && (SLOTS.includes(k) || isObj(env.data)) && (SOUND[k]?.(env.data) ?? true) && plain(env.data);

// Returns { at, saves }, or { why } it can't be used.
export function readBackup(text) {
  const f = parse(text);
  if (f?.app !== APP || !isObj(f.saves)) return { why: 'This isn’t a complete NeutroChess backup.' };
  const saves = Object.entries(f.saves);
  if (f.format !== FORMAT || saves.some(([k, env]) => !KEYS.includes(k) || newerGame(env))) return { why: NEWER };
  return saves.every(([k, env]) => sound(k, env)) ? { at: f.at, saves: f.saves } : { why: 'The file is damaged, so nothing was changed.' };
}

// ---- adding it to what's here
const first = (a, b) => (a && b ? Math.min(a, b) : a || b || 0);
const both = (a = {}, b = {}, join) => { const out = { ...b, ...a }; for (const k in a) if (k in b) out[k] = join(a[k], b[k]); return out; };
const live = (g) => !!g && !g.result && !g.pz?.done && !g.cs?.done && (!!g.moves.length || !!g.pz || !!g.cs);
const size = (x) => Object.keys(x || {}).length;

// What restoring would write, and what it adds, in counts for the question: { writes: { key: envelope }, added }, or { why }.
export function planRestore(ls, { at, saves }) {
  const here = stored(ls), a = (k) => here[k]?.data, b = (k) => saves[k]?.data, out = {};
  if (Object.values(here).some(newerGame)) return { why: NEWER };
  const games = (k, of) => of(k)?.games || {}, later = (k) => (here[k]?.at || 0) >= (saves[k]?.at || 0);
  const maps = Object.keys(MAPS), known = new Set(maps.flatMap((k) => Object.keys(games(k, a))));
  const used = known.size + size(a('puzzles')?.att) + size(a('courses')?.lines) + size(a('story')?.beaten) > 0;

  // An activity in progress here is never replaced, and one that has been finished here since isn't brought back.
  for (const k of SLOTS) {
    const g = b(k), id = g?.pz?.id;
    if (live(g) && !live(a(k)) && a(k)?.id !== g.id && !known.has(g.id) && !(id in (a('puzzles')?.att || {}) && !(id in (b('puzzles')?.att || {})))) out[k] = g;
  }
  const going = new Set(SLOTS.map((k) => out[k] ?? a(k)).filter(live).map((g) => g.id)); // these have no result yet, whatever the file says
  for (const k of maps) if (saves[k]) {
    const theirs = Object.fromEntries(Object.entries(games(k, b)).filter(([id]) => !going.has(id)));
    out[k] = { games: trim(both(games(k, a), theirs, (x, y) => ((y.at || 0) > (x.at || 0) || ((y.at || 0) === (x.at || 0) && y.s && !x.s) ? y : x)), MAPS[k]) };
  }
  if (b('puzzles')) out.puzzles = { ...a('puzzles'), att: both(a('puzzles')?.att, b('puzzles').att, (x, y) => (y[0] < x[0] ? y : x)), daily: both(a('puzzles')?.daily, b('puzzles').daily, (x) => x) };
  if (b('courses')) out.courses = { ...a('courses'), lines: both(a('courses')?.lines, b('courses').lines, (x, y) => ({
    ...((y.at || 0) > (x.at || 0) ? y : x), learnt: first(x.learnt, y.learnt), done: first(x.done, y.done), drills: Math.max(x.drills || 0, y.drills || 0), misses: Math.max(x.misses || 0, y.misses || 0) })) };
  if (b('story')) {
    const x = a('story') || {}, y = b('story'), done = first(x.done, y.done);
    out.story = { ...(later('story') ? { ...y, ...x } : { ...x, ...y }), beaten: both(x.beaten, y.beaten, (p, q) => ((q.at || 0) < (p.at || 0) ? q : p)), seen: both(x.seen, y.seen, first), ...(done && { done }) };
  }
  // Bea's strength has no count of its own: the side with more of her games knows you better.
  const hers = size(games('coach-history', a)) - size(games('coach-history', b));
  if (b('coach') && (!a('coach') || hers < 0 || (!hers && !later('coach')))) out.coach = b('coach');
  if (b('settings') && !used) out.settings = { ...b('settings'), backedUp: at }; // a phone in use keeps its own

  const gained = (x, y) => Object.keys(x || {}).filter((k) => !(k in (y || {}))).length, done = (lines) => Object.fromEntries(Object.entries(lines || {}).filter(([, e]) => e.done));
  const added = {
    games: new Set(maps.flatMap((k) => Object.keys(out[k]?.games || {})).filter((id) => !known.has(id))).size,
    puzzles: gained(out.puzzles?.att, a('puzzles')?.att), lessons: gained(done(out.courses?.lines), done(a('courses')?.lines)), rungs: gained(out.story?.beaten, a('story')?.beaten),
    open: SLOTS.filter((k) => out[k]).length, settings: !!out.settings,
  };
  const writes = {};
  for (const [k, data] of Object.entries(out)) if (!same(data, a(k))) writes[k] = { schema: SLOTS.includes(k) ? saves[k].schema : 1, rev: Math.max(here[k]?.rev || 0, saves[k].rev || 0) + 1, tab: 'restore', at: Date.now(), data };
  return { writes, added };
}
const same = (x, y) => x === y || (!!x && !!y && typeof x === 'object' && typeof y === 'object' && size(x) === size(y) && Object.keys(x).every((k) => k in y && same(x[k], y[k])));

// All of it or, with no room, none of it.
export function applyRestore(ls, writes) {
  const was = Object.keys(writes).map((k) => [PREFIX + k, ls.getItem(PREFIX + k)]);
  try { for (const [k, env] of Object.entries(writes)) ls.setItem(PREFIX + k, JSON.stringify(env)); return true; } catch {
    for (const [k] of was) ls.removeItem(k);
    for (const [k, v] of was) if (v !== null) ls.setItem(k, v);
    return false;
  }
}
