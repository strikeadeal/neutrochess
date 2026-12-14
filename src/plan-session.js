// Serializable state for one lesson or mixed challenge. No move tree or live engine.
import { principles, mixed, plans } from './principles.js';
import { lineKey, lineById, markClean, markMissed } from './course.js';

export const unlocked = data => principles.every(l => data.lines?.[lineKey(plans.id, l.id)]?.done);
export const exercise = c => lineById(plans, c.line).boards[c.plan.order[c.plan.index]];
export const stageName = c => c.line === mixed.id ? 'Challenge' : c.kind === 'drill' ? 'Review'
  : ['Discover', 'Recognise', 'Apply', 'Adapt'][c.plan.index];

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function startSession(id, kind, data) {
  const row = data.lines?.[lineKey(plans.id, id)];
  const order = id === mixed.id ? shuffle([0, 1, 2, 3, 4, 5])
    : kind === 'learn' ? [0, 1, 2, 3] : row?.retry?.length ? [...row.retry] : [row?.nextBoard ?? 2];
  return prepare({ order, index: 0, missed: [] }, id !== mixed.id && kind === 'learn');
}

function prepare(plan, guided) {
  return { ...plan, choices: shuffle([0, 1, 2]), phase: guided ? 'move' : 'choose', selected: null, feedback: '' };
}

export function advance(plan) {
  return prepare({ ...plan, index: plan.index + 1 }, false);
}

export function miss(c) {
  const p = c.plan, n = p.order[p.index];
  if (!p.missed.includes(n)) p.missed.push(n);
}

export function choose(c, option) {
  const p = c.plan;
  p.selected = option;
  p.feedback = exercise(c).choices[option][1];
  if (option !== 0) miss(c);
  else p.phase = stageName(c) === 'Recognise' ? 'result' : 'move';
}

export function tryMove(c, uci) {
  const p = c.plan, b = exercise(c);
  if (b.moves[uci]) {
    p.feedback = b.moves[uci];
    p.phase = 'result';
    return true;
  }
  miss(c);
  p.feedback = b.cautions[uci] || 'That move is outside this exercise. Try another way to ' + b.choices[0][0].toLowerCase() + '.';
  return false;
}

export function passed(c) {
  return c.plan.missed.length <= (c.line === mixed.id ? 1 : 0);
}

// A failed application returns to the front of that lesson's rotation.
// A missed challenge question schedules the corresponding principle too.
export function recordSession(data, c, at = Date.now()) {
  const key = lineKey(plans.id, c.line), p = c.plan;
  if (passed(c)) markClean(data, key, at);
  else markMissed(data, key, at);
  if (c.line === mixed.id) {
    for (const i of p.missed) markMissed(data, lineKey(plans.id, principles[i].id), at);
  } else {
    const row = data.lines[key];
    row.retry = [...p.missed];
    row.nextBoard = (p.order.at(-1) + 1) % 4;
  }
  return data;
}
