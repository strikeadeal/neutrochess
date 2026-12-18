// Builds src/puzzles.txt, the puzzles the game ships (DECISIONS §22), from the Lichess puzzle database (CC0).
//   1. Download https://database.lichess.org/lichess_db_puzzle.csv.zst (about 300 MB). Keep it outside the repo.
//   2. node tools/make-puzzles.mjs path/to/lichess_db_puzzle.csv.zst [--count=3000 --daily=365 | --extend=path] [--out=src/puzzles.txt]
// To fill short themes without replacing existing puzzles or daily choices use --extend=src/puzzles.txt
// instead of --count and --daily. The original set is read before writing.
// It also reads the decompressed .csv. The selection has no randomness: the same download always gives the same file.
// Needs Node 22.15+ for zstd (or decompress first with `zstd -d` and pass the .csv). Takes about a minute.
import { readFileSync, openSync, readSync, fstatSync, createReadStream, writeFileSync } from 'node:fs';
import { zstdDecompressSync, createZstdDecompress } from 'node:zlib';
import { createInterface } from 'node:readline';
import { THEMES, PRACTICE, validate, parseSet, DIFFICULTY } from '../src/puzzle.js';

// Filters (DECISIONS §22).
export const FILTER = { maxDeviation: 90, minPopularity: 85, minPlays: 500, maxMoves: 6, minRating: 400, maxRating: 2999 };
// Rating bands of 100 points and their weights: most puzzles where most players are.
export const weight = (band) => (band < 500 ? 0.3 : band < 700 ? 0.6 : band <= 2000 ? 1 : band <= 2300 ? 0.6 : band <= 2600 ? 0.3 : 0.15);
const BANDS = Array.from({ length: 26 }, (_, i) => 400 + i * 100);
const BUCKETS = [...Object.keys(PRACTICE), 'any'];
const TURNS = [...BUCKETS, 'any', 'any']; // a round of picks inside a band: each theme once, any theme three times
const KEEP = 600; // candidates kept per band and bucket (well above any band's quota)

// One CSV line -> a candidate, or null if a filter rejects it.
export function candidate(line) {
  const f = line.split(',');
  if (f.length < 10 || f[0] === 'PuzzleId') return null;
  const [id, fen, moves, rating, dev, pop, plays, themes, , tags, daily] = f;
  const t = themes.split(' '), line_ = moves.split(' '), r = +rating;
  if (+dev > FILTER.maxDeviation || +pop < FILTER.minPopularity || +plays < FILTER.minPlays) return null;
  if (line_.length > FILTER.maxMoves || r < FILTER.minRating || r > FILTER.maxRating || t.includes('equality')) return null;
  if (!t.some((x) => x === 'mate' || x === 'crushing' || x === 'advantage')) return null;
  const open = tags ? tags.split(' ')[0].replace(/_/g, ' ').replace(/\b(King|Queen|Bishop|Petrov|Anderssen)s\b/g, "$1's") : null; // Lichess's tags drop apostrophes
  return { id, fen, line: line_, rating: r, themes: t, open, dailyAt: daily ? +daily : 0, score: +pop + 5 * Math.log10(+plays) };
}
const better = (a, b) => b.score - a.score || (a.id < b.id ? -1 : 1);

// lines: an (async) iterable of CSV lines. Returns { text, stats }.
export async function build(lines, { count = 3000, daily = 365, source = 'the Lichess puzzle database' } = {}) {
  const main = Math.max(0, count - daily), unit = main / BANDS.reduce((a, b) => a + weight(b), 0);
  const buckets = new Map(BANDS.map((b) => [b, Object.fromEntries(BUCKETS.map((k) => [k, []]))]));
  const dailies = [];
  const stats = { read: 0, passed: 0, invalid: {}, picked: 0 };
  for await (const line of lines) {
    stats.read++;
    const c = candidate(line);
    if (!c) continue;
    stats.passed++;
    if (c.dailyAt && c.rating >= 1000 && c.rating <= 2000) dailies.push(c);
    const bk = buckets.get(Math.min(2900, Math.floor(c.rating / 100) * 100));
    for (const k of BUCKETS) {
      if (k !== 'any' && !PRACTICE[k][1](c)) continue;
      const list = bk[k];
      list.push(c);
      if (list.length > KEEP * 2) { list.sort(better); list.length = KEEP; }
    }
  }
  const used = new Set(), out = [];
  const ok = (c) => {
    const why = validate(c);
    if (why) { stats.invalid[why.split(' ')[0]] = (stats.invalid[why.split(' ')[0]] || 0) + 1; used.add(c.id); }
    return !why;
  };
  // Puzzles of the day: Lichess's own daily puzzles rated 1,000-2,000, evenly over that range (the nearest to each of
  // `daily` evenly spaced ratings), then in Lichess's date order.
  const good = dailies.filter((c) => ok(c)).sort(better), chosen = [];
  for (let i = 0; i < Math.min(daily, good.length); i++) {
    const want = 1000 + ((i + 0.5) * 1000) / daily;
    let k = -1;
    good.forEach((c, j) => { if (!used.has(c.id) && (k < 0 || Math.abs(c.rating - want) < Math.abs(good[k].rating - want))) k = j; });
    used.add(good[k].id); chosen.push(good[k]);
  }
  chosen.sort((a, b) => a.dailyAt - b.dailyAt).forEach((c, i) => { c.daily = i + 1; used.add(c.id); out.push(c); });
  // The rest: each band's quota, a round of themes at a time, the best remaining puzzle each turn.
  const quota = new Map(BANDS.map((b) => [b, Math.round(weight(b) * unit)]));
  const take = (b, n) => {
    const bk = buckets.get(b);
    for (const k of BUCKETS) bk[k].sort(better);
    const at = Object.fromEntries(BUCKETS.map((k) => [k, 0]));
    let got = 0;
    for (let progress = true; got < n && progress;) {
      progress = false;
      for (const k of TURNS) {
        const list = bk[k];
        while (at[k] < list.length && used.has(list[at[k]].id)) at[k]++;
        let c;
        while ((c = list[at[k]]) && !used.has(c.id) && !ok(c)) at[k]++;
        if (!c || used.has(c.id)) continue;
        used.add(c.id); out.push(c); got++; progress = true;
        if (got >= n) break;
      }
    }
    return got;
  };
  for (const b of BANDS) take(b, quota.get(b));
  let short = count - out.length;
  const middleOut = [...BANDS].sort((a, b) => Math.abs(a - 1350) - Math.abs(b - 1350));
  while (short > 0) { // bands without enough puzzles (and rounding): the bands nearest the middle make up the difference
    let got = 0;
    for (const b of middleOut) { if (short > 0) { const g = take(b, 1); got += g; short -= g; } }
    if (!got) break;
  }
  stats.picked = out.length;
  return { text: encode(out, source), stats, puzzles: out };
}

// Rank 8: every Normal window of ±150 for players at 600–800 includes 550–650.
// Keep the old records intact. An addition can count for several themes.
export async function extend(lines, existing) {
  const low = 600 + DIFFICULTY.normal, high = 800 + DIFFICULTY.normal, window = 150;
  const puzzles = [...existing], used = new Set(existing.map(p => p.id)), pool = [];
  for await (const line of lines) {
    const p = candidate(line);
    if (p && p.rating >= high - window && p.rating <= low + window && !used.has(p.id)) pool.push(p);
  }
  pool.sort(better);
  for (const [name, matches] of Object.values(PRACTICE)) {
    const ratings = puzzles.filter(matches).map(p => p.rating);
    let least = Infinity;
    for (let target = low; target <= high; target++) {
      least = Math.min(least, ratings.filter(r => Math.abs(r - target) <= window).length);
    }
    if (least >= 20) continue;
    for (const p of pool) {
      if (used.has(p.id) || !matches(p) || validate(p)) continue;
      used.add(p.id);
      puzzles.push(p);
      if (++least === 20) break;
    }
    if (least < 20) throw new Error(`${name}: only ${least} puzzles`);
  }
  return { text: encode(puzzles, 'the Lichess puzzle database'), stats: { added: puzzles.length - existing.length }, puzzles };
}

function encode(out, source) {
  // Write it: themes as codes, openings as indices.
  const openings = [...new Set(out.map((c) => c.open).filter(Boolean))].sort();
  const code = (t) => t.filter((x) => THEMES.includes(x)).map((x) => THEMES.indexOf(x).toString(36)).join('');
  out.sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1));
  const text = [
    `#NeutroChess puzzles (DECISIONS §22): ${out.length} puzzles from ${source} (CC0), chosen by tools/make-puzzles.mjs.`,
    `#themes ${THEMES.join(' ')}`,
    `#openings ${openings.join('|')}`,
    ...out.map((c) => [c.id, c.fen, c.line.join(' '), c.rating, code(c.themes), c.open ? openings.indexOf(c.open).toString(36) : '', c.daily ? c.daily.toString(36) : ''].join(',')),
  ].join('\n') + '\n';
  return text;
}

// Lines of the database file: a .csv, or a .csv.zst (plain zstd, or pzstd's layout, which is what Lichess publishes:
// a skippable frame holding each frame's size before the frame. Node's streaming zstd decoder stops at those).
export async function* readLines(file) {
  if (!file.endsWith('.zst')) { yield* createInterface({ input: createReadStream(file), crlfDelay: Infinity }); return; }
  const fd = openSync(file, 'r'), size = fstatSync(fd).size, head = Buffer.alloc(12);
  readSync(fd, head, 0, 12, 0);
  const skippable = (m) => (m & 0xfffffff0) === 0x184d2a50;
  if (!skippable(head.readUInt32LE(0))) { yield* createInterface({ input: createReadStream(file).pipe(createZstdDecompress()), crlfDelay: Infinity }); return; }
  let at = 0, rest = '';
  while (at < size) {
    readSync(fd, head, 0, 12, at);
    if (!skippable(head.readUInt32LE(0)) || head.readUInt32LE(4) !== 4) throw new Error(`unexpected zstd layout at byte ${at}: decompress with zstd -d and pass the .csv`);
    const n = head.readUInt32LE(8), frame = Buffer.alloc(n);
    readSync(fd, frame, 0, n, at + 12);
    at += 12 + n;
    const parts = (rest + zstdDecompressSync(frame).toString('utf8')).split('\n');
    rest = parts.pop();
    yield* parts;
  }
  if (rest) yield rest;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = Object.fromEntries(process.argv.slice(3).map((a) => a.replace(/^--/, '').split('=')));
  const file = process.argv[2];
  if (!file || ('extend' in args && (!args.extend || 'count' in args || 'daily' in args))) { console.error('usage: node tools/make-puzzles.mjs lichess_db_puzzle.csv.zst [--count=3000 --daily=365 | --extend=path] [--out=src/puzzles.txt]'); process.exit(1); }
  const t0 = Date.now();
  const { text, stats, puzzles } = args.extend
    ? await extend(readLines(file), parseSet(readFileSync(args.extend, 'utf8')))
    : await build(readLines(file), { count: +(args.count || 3000), daily: +(args.daily ?? 365) });
  const out = args.out || new URL('../src/puzzles.txt', import.meta.url).pathname;
  writeFileSync(out, text);
  const bands = {};
  for (const p of puzzles) bands[Math.floor(p.rating / 200) * 200] = (bands[Math.floor(p.rating / 200) * 200] || 0) + 1;
  const themes = Object.fromEntries(Object.entries(PRACTICE).map(([k, [, f]]) => [k, puzzles.filter(f).length]));
  console.log(JSON.stringify({ ...stats, daily: puzzles.filter((p) => p.daily).length, bytes: text.length, seconds: (Date.now() - t0) / 1000, bands, themes }, null, 1));
  console.log(`wrote ${out}`);
}
