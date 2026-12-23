// The coach's rules (DECISIONS.md#coach): how strong she plays, when she stops the game, and what a game comes down to.
// Plain functions of saved data. No DOM and no engine; the reasons themselves are explain.js.
import { OPPONENTS, opponentById } from './opponents.js';
import { winChance } from './review.js';
import { HABITS } from './explain.js';

// ---- how strong she plays: an existing opponent's setting, Pip's to Dr. Ofori's
export const STEPS = OPPONENTS.filter((o) => o.id !== 'neutro').map((o) => o.id);
const FIRST = STEPS.indexOf('marco'), COUNTS = 10; // your moves in a game before its result says anything
const clamp = (i) => Math.max(0, Math.min(STEPS.length - 1, i));

// The strongest opponent beaten with no hint and no takeback, from the start position: finished games whole, and Story
// wins, whose rules allow neither. Marco if there is none.
export function startStep(history = {}, records = {}) {
  const beaten = Object.values(history).map((e) => e.g).filter((g) => g?.result && !g.mode && !g.from && !g.hints && !g.undos && g.result.result === (g.color === 'b' ? '0-1' : '1-0')).map((g) => g.opp)
    .concat(Object.values(records).filter((r) => r.story && r.res === 'win').map((r) => r.opp));
  const top = Math.max(0, ...beaten.map((id) => opponentById(id).rating));
  return top ? clamp(STEPS.findLastIndex((id) => opponentById(id).rating <= top)) : FIRST;
}
export const stepOf = (d, history, records) => (STEPS.includes(d?.at) ? STEPS.indexOf(d.at) : startStep(history, records));
export const playsLike = (step, pick = 0) => STEPS[clamp(step + pick)];
// A finished game moves the step once: a win to at least one above the setting it was played at, a loss to at most one below.
export function settle(d, step, { id, plays, res, moves }) {
  if (d.last?.id === id) return d;
  const at = STEPS.indexOf(plays), to = moves < COUNTS || at < 0 ? step : clamp(res === 'win' ? Math.max(step, at + 1) : res === 'loss' ? Math.min(step, at - 1) : step);
  return Object.assign(d, { at: STEPS[to], last: { id, res, plays, from: STEPS[step] } });
}
// What she says as you sit down.
export function greeting(d, plays) {
  const like = `I’ll play like ${opponentById(plays).name} today, about ${opponentById(plays).rating}.`, up = d?.last && STEPS.indexOf(plays) - STEPS.indexOf(d.last.plays);
  if (!d?.last) return `Hi, I’m Bea. ${like} Play your moves, and I’ll stop you when something matters.`;
  if (d.last.res === 'win' && up > 0) return `You won last time, so I’m playing a little stronger: like ${opponentById(plays).name}, about ${opponentById(plays).rating}.`;
  if (d.last.res === 'loss' && up < 0) return `Last one was tough, so I’m easing off a little: like ${opponentById(plays).name}, about ${opponentById(plays).rating}.`;
  return `Good to see you again. ${like}`;
}

// ---- when she stops the game: a blunder or a missed chance she can say something about, once at a position. A mistake too,
// if it's the habit you're working on (habits.js)
export const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];
export const stops = (note, again, focus) => !again && ['blunder', 'miss', focus && 'mistake'].includes(note.kind) && note.sort !== 'none';

// ---- what a game comes down to
// notes: [{ ply, kind, sort, habit, why, before, now, back }], back: the move was taken back. One habit to work on, the one
// that cost the most in winning chances over the game, with the moves it came from; and one thing done well.
export function takeaway(notes) {
  const by = {}, slips = notes.filter((n) => BAD.includes(n.kind));
  for (const n of slips) if (n.sort !== 'none' && HABITS[n.habit]) { const g = by[n.habit] ??= { habit: n.habit, cost: 0, notes: [] }; g.cost += winChance(n.before) + winChance(n.now); g.notes.push(n); }
  const work = Object.values(by).sort((a, b) => b.cost - a.cost)[0] ?? null;
  if (work) work.notes.sort((a, b) => cost(b) - cost(a));
  const well = notes.filter((n) => !BAD.includes(n.kind) && n.why && !n.back).sort((a, b) => WELL.indexOf(a.kind) - WELL.indexOf(b.kind))[0] ?? null;
  return { slips: slips.length, work, well };
}
const cost = (n) => winChance(n.before) + winChance(n.now), WELL = ['brilliant', 'great', 'best', 'excellent'];

// What to do about it: a puzzle theme that practises the same thing. The rest have none that fits: your own position does.
export const THEME = {
  loose: 'hanging', guard: 'hanging', opened: 'hanging', threat: 'hanging', overworked: 'hanging', chance: 'hanging',
  fork: 'fork', tactic: 'fork', lined: 'pin', uncovered: 'discovered', passed: 'promotion', push: 'promotion', king: 'endgame',
  mated: 'mateIn1', mate: 'mateIn1', develop: 'opening', castle: 'opening',
};
