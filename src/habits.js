// What keeps coming up in your games (DECISIONS.md#habits). Worked out from the finished games each time and never saved, so
// every claim has a game behind it that can be opened. No DOM and no engine.
import { Position } from './chess.js';
import { classify, moveInfo, winChance } from './review.js';
import { explain, HABITS } from './explain.js';
import { BAD } from './coach.js';

export const MOVES = 10; // your moves in a game before it counts
export const WINDOW = 10, NEED = 3; // a habit: the same thing in 3 different games of the last 10
export const RECENT = 5, WAS = 4; // easing off: none of the last 5 coached games, and 4 or more of the 10 before them

// Slips of the same kind. did: what's true of every one counted, after "In 4 of your last 10 games,".
export const GROUPS = {
  loose: { of: ['loose', 'guard', 'opened', 'overworked', 'trapped'], name: 'Pieces left open', did: 'you left something that could be won' },
  threat: { of: ['threat'], name: 'Threats missed', did: 'you missed a threat that was already there' },
  double: { of: ['fork', 'lined', 'uncovered'], name: 'Tactics allowed', did: 'you let in a double attack, a pin, a skewer or a discovered attack' },
  trade: { of: ['trade'], name: 'Trades that lose', did: 'you took something and lost more' },
  chance: { of: ['chance'], name: 'Captures missed', did: 'you missed a capture that would have won something' },
  tactic: { of: ['tactic'], name: 'Tactics missed', did: 'you had a move that would have won something and missed it' },
  mate: { of: ['mate'], name: 'Mates missed', did: 'you had a forced mate and missed it' },
  mated: { of: ['mated'], name: 'Mates allowed', did: 'you let in a forced mate' },
  opening: { of: ['develop', 'castle'], name: 'Slow starts', did: 'you passed up a better move that got a piece out or castled' },
};
const GROUP = Object.fromEntries(Object.entries(GROUPS).flatMap(([id, g]) => g.of.map((h) => [h, id])));
// The group a note belongs to, or null: only what was proven, and in the opening what the better move was for.
export const groupOf = (n) => { const id = BAD.includes(n.kind) ? GROUP[n.habit] : null; return id && (id === 'opening' ? ['develop', 'castle'].includes(n.how) : n.sort === 'reason') ? id : null; };
const cost = (n) => winChance(n.before) + winChance(n.now);

// One finished game: { id, at, opp, coached, cases: [{ ply, san, kind, group, habit, cost, why, back }] }, or null if it can't say.
// It pauses after each move, so a tap needn't wait for a whole game.
export function* read(id, { at, g, s }) {
  const me = g.color === 'b' ? 1 : 0, p = new Position(g.fen), start = p.side, own = (k) => ((start + k - 1) & 1) === me;
  const n = g.moves.length, cases = [], add = (k, note, back) => { const group = groupOf(note); if (group) cases.push({ ply: k, san: note.san, kind: note.kind, group, habit: note.habit, cost: cost(note), why: note.why, back }); };
  if (g.mode === 'duo' || !g.result) return null;
  const coached = g.mode === 'coach';
  if (coached) {
    const said = Object.values(g.said || {});
    if (said.length < MOVES) return null;
    for (const note of said) add(note.ply, note, false);
    const fens = g.slips?.length ? [p.fen(), ...g.moves.map((u) => { p.make(p.moveFromUci(u)); return p.fen(); })] : [];
    for (const note of g.slips || []) if (fens[note.ply - 1] === note.fen) add(note.ply, note, true); // still a position of this game
  } else {
    // Another opponent's game, if it was checked. Its engine lines aren't kept, so only what one move proves counts.
    if (!s || s.evals.length <= n || g.moves.filter((_, i) => own(i + 1)).length < MOVES) return null;
    const a = { ...s, moves: g.moves, info: [] };
    for (let k = 1; k <= n; k++) {
      const m = p.moveFromUci(g.moves[k - 1]);
      a.info[k - 1] = moveInfo(p, m);
      const kind = own(k) && classify(a, k).kind;
      if (BAD.includes(kind)) {
        const note = { kind, before: s.evals[k - 1], now: s.evals[k], san: p.san(m), ...explain(p, { move: g.moves[k - 1], kind, before: s.evals[k - 1], now: s.evals[k], best: [s.best[k - 1]].filter(Boolean), reply: [s.best[k]].filter(Boolean) }) };
        add(k, { ...note, why: '' }, false); // her words say "my pieces", and these were someone else's
      }
      p.make(m);
      yield;
    }
  }
  return { id, at, opp: g.opp, coached, focus: g.focus?.group ?? null, cases: cases.sort((a, b) => b.cost - a.cost) };
}

// What the games say. seen: what read() returns for each game, newest first. Returns
//   { games, active: [{ group, habit, cost, of, in: [{ game, case }] }], eased: the same with { was, wasOf } or null, focus }
// active: what keeps coming up, dearest first. eased: what she was coaching you on and hasn't seen lately. focus: the one to
// work on now, the last game's while it's still active.
export function habits(seen) {
  const last = seen.slice(0, WINDOW), mine = seen.filter((g) => g.coached), recent = mine.slice(0, RECENT), earlier = mine.slice(RECENT, RECENT + WINDOW);
  const count = (group, games) => games.flatMap((g) => { const c = g.cases.find((x) => x.group === group); return c ? [{ game: g, case: c }] : []; });
  const eased = recent.length < RECENT ? null : Object.keys(GROUPS)
    .filter((id) => recent.some((g) => g.focus === id) && !count(id, recent).length && count(id, earlier).length >= WAS)
    .map((id) => ({ group: id, in: count(id, earlier), of: earlier.length }))[0] ?? null;
  const active = Object.keys(GROUPS).filter((id) => id !== eased?.group).map((id) => {
    const all = last.flatMap((g) => g.cases.filter((c) => c.group === id)), by = {};
    for (const c of all) by[c.habit] = (by[c.habit] || 0) + 1;
    return { group: id, in: count(id, last), of: last.length, cost: all.reduce((t, c) => t + c.cost, 0), habit: Object.keys(by).sort((a, b) => by[b] - by[a])[0] };
  }).filter((h) => h.in.length >= NEED).sort((a, b) => b.cost - a.cost);
  return { games: last.length, active, eased, focus: active.find((h) => h.group === mine[0]?.focus) ?? active[0] ?? null };
}

// The same in one line, for large text: focus and eased as a game keeps them.
export const brief = ({ focus, eased }) => (eased ? `${GROUPS[eased].name}: not once in our last ${RECENT} games.` : `${GROUPS[focus.group].name}: ${focus.in} of your last ${focus.of} games.`);

// A good move that is the answer to what you're working on: how it was good says so (explain.js).
const ANSWER = { loose: ['safe'], threat: ['safe'], chance: ['take'], tactic: ['fork', 'double', 'skewer', 'pin', 'held', 'discovered', 'trapped', 'guard', 'grab', 'attacked'] };
export const answers = (n, group) => !BAD.includes(n.kind) && !!n.why && !!ANSWER[group]?.includes(n.how);

// Her first words, with what the games show, or null when there's nothing to add to her usual greeting.
export function opening({ games, eased, focus }) {
  const good = eased && `In ${eased.in.length} of ${eased.of} earlier games with me, ${GROUPS[eased.group].did}. In the last ${RECENT}, not once.`;
  if (focus) {
    const now = `In ${focus.in.length} of your last ${focus.of} games, ${GROUPS[focus.group].did}. ${HABITS[focus.habit]}`;
    return good ? `${good} Now: ${HABITS[focus.habit][0].toLowerCase()}${HABITS[focus.habit].slice(1)}` : now;
  }
  if (good) return good;
  if (!games) return null;
  return games < WINDOW ? `I’ve seen ${games === 1 ? 'one game' : `${games} games`} of yours, too few to know your habits. Let’s take it move by move.` : 'Nothing keeps coming up in your last 10 games. Let’s take it move by move.';
}
