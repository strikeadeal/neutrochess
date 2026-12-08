// Puzzles (DECISIONS §22): the shipped set's format, checking a puzzle with the rules core, choosing the next one, the
// player's rating and streak, the puzzle of the day, hint text, and the verdict on a move the engine had to judge.
// No DOM and no engine: unit-tested in Node, and shared with tools/make-puzzles.mjs.
import { Position } from './chess.js';
import { winChance, MATE, MATE_BOUND, MATE_IN, EXCELLENT, MISTAKE, BLUNDER } from './review.js';

// The themes the app uses, in file order: a puzzle's themes are stored as one base-36 character each (the index here).
export const THEMES = [
  'mate', 'mateIn1', 'mateIn2', 'mateIn3', 'crushing', 'advantage', 'opening', 'middlegame', 'endgame',
  'fork', 'pin', 'skewer', 'discoveredAttack', 'discoveredCheck', 'doubleCheck', 'hangingPiece', 'sacrifice', 'deflection',
  'attraction', 'backRankMate', 'smotheredMate', 'promotion', 'advancedPawn', 'underPromotion', 'enPassant', 'trappedPiece',
  'capturingDefender', 'intermezzo', 'clearance', 'interference', 'xRayAttack', 'quietMove', 'zugzwang', 'exposedKing', 'kingsideAttack',
];

// Theme practice: what Home offers, and the buckets the subset is spread over.
const has = (...t) => (p) => t.some((x) => p.themes.includes(x));
export const PRACTICE = {
  mateIn1: ['Mate in 1', has('mateIn1')],
  mateIn2: ['Mate in 2', has('mateIn2')],
  mateIn3: ['Mate in 3', has('mateIn3')],
  fork: ['Fork', has('fork')],
  pin: ['Pin', has('pin')],
  skewer: ['Skewer', has('skewer')],
  discovered: ['Discovered attack', has('discoveredAttack', 'discoveredCheck')],
  hanging: ['Hanging piece', has('hangingPiece')],
  sacrifice: ['Sacrifice', has('sacrifice')],
  backRank: ['Back-rank mate', has('backRankMate')],
  promotion: ['Promotion', has('promotion', 'underPromotion')],
  endgame: ['Endgame', has('endgame')],
  opening: ['Opening', (p) => !!p.open],
};
export const inTheme = (p, theme) => !PRACTICE[theme] || PRACTICE[theme][1](p);

// ---------------------------------------------------------------- the set (src/puzzles.txt)
// Header lines start with '#': '#themes' lists THEMES as built, '#openings' the opening family names (|-separated).
// Then one puzzle per line, sorted by rating: id,fen,moves,rating,themes,opening,daily
//   moves: UCI, space-separated; the first is the opponent's move, the solution starts with the second (Lichess's format)
//   themes: one base-36 character per theme; opening: base-36 index into #openings, or empty; daily: base-36 position
//   in the puzzle-of-the-day order, or empty.
export function parseSet(text) {
  let themes = THEMES, openings = [];
  const list = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    if (line[0] === '#') {
      const [k, ...v] = line.slice(1).split(' ');
      if (k === 'themes') themes = v;
      else if (k === 'openings') openings = v.join(' ').split('|');
      continue;
    }
    const [id, fen, moves, rating, th, op, daily] = line.split(',');
    list.push({ id, fen, line: moves.split(' '), rating: +rating, themes: [...th].map((c) => themes[parseInt(c, 36)]), open: op ? openings[parseInt(op, 36)] : null, daily: daily ? parseInt(daily, 36) : 0 });
  }
  return list;
}

// Checks one puzzle with the app's own rules: the position loads, every move is legal, the opponent's first move is
// for the side to move, nothing on the way ends the game by the app's automatic rules, a mate puzzle ends in mate (and
// only a mate puzzle does), and mate in N takes N moves. Returns null if it's sound, else what's wrong.
export function validate({ fen, line, themes }) {
  let pos;
  try { pos = new Position(fen); } catch { return 'bad FEN'; }
  if (line.length < 2 || line.length % 2) return 'length';
  if (pos.status()) return 'game over at the start';
  for (let i = 0; i < line.length; i++) {
    const m = pos.moveFromUci(line[i]);
    if (!m) return `illegal move ${i + 1} (${line[i]})`;
    pos.make(m);
    const st = pos.status();
    if (st && !(i === line.length - 1 && st.reason === 'checkmate')) return `${st.reason} at move ${i + 1}`;
  }
  const mated = pos.inCheck() && !pos.hasLegalMove();
  if (mated !== themes.includes('mate')) return mated ? 'mate without the mate theme' : 'mate theme without a mate';
  const n = [1, 2, 3, 4, 5].find((k) => themes.includes('mateIn' + k));
  if (n && n !== line.length / 2) return `mateIn${n} in ${line.length / 2} moves`;
  return null;
}

// ---------------------------------------------------------------- words
export const solverColour = (p) => (p.fen.split(' ')[1] === 'w' ? 'Black' : 'White'); // the side to move after the first move
const mateN = (p) => [1, 2, 3, 4, 5].find((k) => p.themes.includes('mateIn' + k)) || 0;
export const goalOf = (p) => (mateN(p) ? `Mate in ${mateN(p)}` : p.themes.includes('mate') ? 'Checkmate' : 'Find the win');
export const goalSpoken = (p) => `${solverColour(p)} to play: ${mateN(p) ? `mate in ${mateN(p)}` : p.themes.includes('mate') ? 'find the mate' : 'find the win'}.`;

// The first hint: the puzzle's main idea, from its most specific theme.
const NUDGES = [
  ['smotheredMate', 'Look for a smothered mate: a knight against a boxed-in king.'],
  ['backRankMate', 'Look at the back rank.'],
  ['doubleCheck', 'Look for a double check.'],
  ['discoveredCheck', 'Look for a discovered check: move one piece to unleash another.'],
  ['discoveredAttack', 'Look for a discovered attack: move one piece to unleash another.'],
  ['fork', 'Look for a fork: one piece attacking two.'],
  ['skewer', 'Look for a skewer: attack a piece so the one behind it falls.'],
  ['pin', 'Look for a pin.'],
  ['underPromotion', 'A pawn can promote, but maybe not to a queen.'],
  ['promotion', 'A pawn is ready to promote.'],
  ['trappedPiece', 'A piece has nowhere to go.'],
  ['capturingDefender', 'Remove the defender.'],
  ['deflection', 'Lure a defender away.'],
  ['attraction', 'Draw a piece onto a bad square.'],
  ['hangingPiece', 'Something is undefended.'],
  ['intermezzo', 'Look for an in-between move.'],
  ['clearance', 'Clear a square or a line for another piece.'],
  ['interference', 'Block a defender\'s line.'],
  ['xRayAttack', 'Look through a piece: an x-ray.'],
  ['enPassant', 'Remember en passant.'],
  ['zugzwang', 'Your opponent would rather not have to move.'],
  ['quietMove', 'The key move isn\'t a check or a capture.'],
  ['sacrifice', 'It may take a sacrifice.'],
  ['advancedPawn', 'Your advanced pawn is the key.'],
  ['exposedKing', 'Go after the king.'],
  ['kingsideAttack', 'Go after the king.'],
];
export function nudgeOf(p) {
  const n = NUDGES.find(([t]) => p.themes.includes(t));
  if (n) return n[1];
  return p.themes.includes('mate') ? 'There\'s a forced mate. Look at checks first.' : 'Look for checks, captures and threats.';
}
// After it's over: what the puzzle was about ("Fork · Italian Game").
export function aboutOf(p) {
  const named = Object.keys(PRACTICE).filter((k) => !k.startsWith('mateIn') && k !== 'opening' && inTheme(p, k)).map((k) => PRACTICE[k][0]);
  return [...named.slice(0, 2), p.open].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------- choosing a puzzle
export const DIFFICULTY = { easier: -300, normal: -100, harder: 100 };
// The next puzzle: unseen (seen(id) false), in the theme, rated nearest your rating plus the difficulty offset: a random
// one within 75 points, widening until something is found. When nothing unseen is in the theme, seen ones come back.
// `not`: an id to avoid (the puzzle just played).
export function pickPuzzle(list, { rating, difficulty = 'normal', theme = 'any', seen = () => false, not = null, rand = Math.random }) {
  const target = rating + (DIFFICULTY[difficulty] ?? DIFFICULTY.normal);
  for (const fresh of [true, false]) {
    const pool = list.filter((p) => p.id !== not && inTheme(p, theme) && (!fresh || !seen(p.id)));
    if (!pool.length) continue;
    for (let w = 75; ; w *= 2) {
      const near = pool.filter((p) => Math.abs(p.rating - target) <= w);
      if (near.length) return near[Math.floor(rand() * near.length)];
    }
  }
  return list.find((p) => p.id !== not) || list[0] || null;
}

// Puzzle of the day: the same for everyone on a date (local time), from the daily pool in order, repeating yearly.
export const dayNumber = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dailyPuzzle(list, d = new Date()) {
  const pool = list.filter((p) => p.daily).sort((a, b) => a.daily - b.daily);
  if (!pool.length) return null;
  const n = dayNumber(d) % pool.length;
  return pool[(n + pool.length) % pool.length];
}

// ---------------------------------------------------------------- rating and progress
// Glicko (Glickman's original system), one game per attempt: the player against the puzzle at its rating.
export const START = 1200, START_RD = 250, RD_MIN = 60, PUZZLE_RD = 80, PROVISIONAL = 110;
const Q = Math.LN10 / 400, gee = (rd) => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI));
export function glicko(r, rd, opp, score, oppRd = PUZZLE_RD) {
  const g = gee(oppRd), e = 1 / (1 + 10 ** ((-g * (r - opp)) / 400)), d2 = 1 / (Q * Q * g * g * e * (1 - e));
  const v = 1 / (1 / (rd * rd) + 1 / d2);
  return [r + Q * v * g * (score - e), Math.max(RD_MIN, Math.sqrt(v))];
}
// The chance of solving a puzzle at rating `opp` (the Glicko expectation).
export const expected = (r, opp) => 1 / (1 + 10 ** ((-gee(PUZZLE_RD) * (r - opp)) / 400));

// Progress data (the neutrochess:v1:puzzles key): { att: { id: [at, score, puzzleRating] }, daily: { 'YYYY-MM-DD': score } }.
// Everything shown is computed from it, so two tabs' attempts merge and nothing derived can disagree with them.
// score: 1 a clean solve, 0.5 solved after the nudge, 0 anything else.
export function progress(data = {}, today = new Date()) {
  const att = Object.entries(data.att || {}).sort(([a, x], [b, y]) => x[0] - y[0] || (a < b ? -1 : 1));
  let r = START, rd = START_RD, streak = 0, best = 0, solved = 0;
  for (const [, [, s, pr]] of att) {
    [r, rd] = glicko(r, rd, pr, s);
    if (s === 1) { streak++; solved++; best = Math.max(best, streak); } else if (s === 0) streak = 0; else solved++;
  }
  const daily = data.daily || {}, key = (d) => dateKey(d);
  let run = 0;
  for (let d = new Date(today), first = true; ; first = false) { // today, or yesterday if today isn't done yet
    if (key(d) in daily) run++;
    else if (!first) break;
    d.setDate(d.getDate() - 1);
  }
  return { rating: Math.round(r), rd, provisional: rd > PROVISIONAL, streak, best, solved, played: att.length, dailyDone: key(today) in daily, dailyRun: run };
}
// Records a first attempt (and the daily result). Later attempts at the same puzzle change nothing.
export function record(data, id, score, puzzleRating, at = Date.now(), daily = null) {
  data.att ||= {}; data.daily ||= {};
  if (!(id in data.att)) data.att[id] = [at, score, puzzleRating];
  if (daily && !(daily in data.daily)) data.daily[daily] = score;
  return data;
}
// The score for a finished puzzle: help 0 none, 1 the nudge, 2 the piece, 3 the move.
export const scoreOf = ({ failed, help }) => (failed || help >= 2 ? 0 : help === 1 ? 0.5 : 1);

// ---------------------------------------------------------------- judging a move the line doesn't have
// What the rules core alone says about the solver's move m at line index i: 'line' (the puzzle's move), 'mate' (any
// other checkmate, which wins outright), or 'judge' (only the engine can say).
export function firstLook(pos, m, line, i) {
  if (pos.uci(m) === line[i]) return 'line';
  pos.make(m);
  const mate = pos.inCheck() && !pos.hasLegalMove();
  pos.unmake();
  return mate ? 'mate' : 'judge';
}
// Mate in N for the solver, counting the move just played, from the engine's score of the position after it (the
// solver's view): 0 if it isn't a forced mate.
export const mateAfter = (sv) => (sv > MATE_BOUND ? 1 + ((MATE - sv) >> 1) : 0);
// A move that's neither the puzzle's move nor a checkmate, given the engine's scores (the solver's view) after it (alt)
// and after the puzzle's move (stored). movesLeft: the solver's moves the line has left, this one included.
// Returns { ok, kind }: ok means it's as good (DECISIONS §22); kind is its §19 category.
// A forced mate found by the search is a proof, so a mate line is judged on that alone. Otherwise the engine only vouches
// for a move when it sees the puzzle's own move as clearly winning (SEES: a win chance of 0.5, about +3 pawns). When
// it doesn't, the line is deeper than its search, and its opinion of anything else is worth nothing: the move is wrong,
// as the database's own "only moves" rule says.
export const SEES = 0.5;
// Try again (DECISIONS §28). Scores as judge gives them: the mover's view, after the move played (played), the engine's move
// (best) or another (alt), from the same position. A mistake stands if this deeper search still finds the engine's move
// better by the Mistake margin, or a short mate there that the move played lets go. Another move is as good as the
// engine's if it's under the Excellent margin behind it, or, against a short mate, a mate as fast.
const shortMate = (s) => mateAfter(s) > 0 && mateAfter(s) <= MATE_IN;
export const confirmed = (played, best) => (shortMate(best) && !mateAfter(played)) || winChance(best) - winChance(played) >= MISTAKE;
export const asGood = (alt, best) => (shortMate(best) ? mateAfter(alt) > 0 && mateAfter(alt) <= mateAfter(best) : winChance(best) - winChance(alt) < EXCELLENT);

export function judgeAlternative({ alt, stored, mateLine, movesLeft }) {
  if (mateLine) {
    const n = mateAfter(alt);
    if (n && n <= movesLeft) return { ok: true, kind: 'excellent' };
    return { ok: false, kind: winChance(alt) > 0.3 ? 'miss' : 'blunder' };
  }
  if (winChance(stored) < SEES) return { ok: false, kind: 'mistake' };
  const drop = winChance(stored) - winChance(alt);
  if (drop < EXCELLENT) return { ok: true, kind: 'excellent' };
  return { ok: false, kind: drop >= BLUNDER ? 'blunder' : drop >= MISTAKE ? 'mistake' : 'inaccuracy' };
}
