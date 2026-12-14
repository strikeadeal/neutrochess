import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseProgress, DAY, lineState, markClean, nextStep } from '../src/course.js';
import { plans, principles, mixed } from '../src/principles.js';
import { startSession, unlocked, exercise, stageName, miss, choose, tryMove, advance, passed, recordSession } from '../src/plan-session.js';

const at = 10000;
const session = (line, kind = 'learn', data = {}) => ({ line, kind, plan: startSession(line, kind, data) });
test('legacy credit stays separate and mastery unlocks six unseen challenge boards', () => {
  const data = {};
  for (const id of ['rook', 'wing', 'tempo']) markClean(data, 'plans/' + id, at);
  assert.equal(courseProgress(data, plans, at).learnt, 0);
  for (const l of principles) {
    assert.equal(unlocked(data), false);
    assert.deepEqual(nextStep(data, plans, at).lines, [l.id]);
    const c = session(l.id);
    for (const stage of ['Discover', 'Recognise', 'Apply', 'Adapt']) {
      assert.equal(stageName(c), stage);
      assert.ok(!mixed.boards.includes(exercise(c)));
      if (stage !== 'Discover') choose(c, 0);
      if (stage !== 'Recognise') {
        assert.equal(c.plan.phase, 'move');
        assert.ok(tryMove(c, Object.keys(exercise(c).moves)[0]));
      }
      assert.equal(c.plan.phase, 'result');
      if (stage !== 'Adapt') c.plan = advance(c.plan);
    }
    recordSession(data, c, at);
  }
  assert.equal(unlocked(data), true);
  assert.deepEqual(nextStep(data, plans, at).lines, ['mixed']);
  assert.deepEqual(session('mixed').plan.order.sort(), [0, 1, 2, 3, 4, 5]);
});

test('hinted, wrong and unrecognised answers stay due until a clean application, then rotate', () => {
  const data = {}, c = session('threats'), key = 'plans/threats';
  assert.equal(tryMove(c, 'h2h4'), false);
  assert.match(c.plan.feedback, /h2/);
  assert.equal(tryMove(c, 'a2a3'), false);
  assert.match(c.plan.feedback, /outside/);
  assert.ok(tryMove(c, 'g1f1'));
  c.plan = advance(c.plan);
  choose(c, 1);
  assert.equal(c.plan.phase, 'choose');
  choose(c, 0);
  assert.equal(c.plan.phase, 'result');
  c.plan = advance(c.plan);
  miss(c); miss(c);
  assert.ok(tryMove(c, 'a1d1'));
  assert.deepEqual(c.plan.missed, [0, 1, 2]);
  recordSession(data, c, at);
  assert.equal(lineState(data, key, at).state, 'due');
  const review = session('threats', 'drill', data);
  assert.deepEqual(review.plan.order, [0, 1, 2]);
  assert.equal(review.plan.phase, 'choose');
  recordSession(data, review, at);
  assert.equal(lineState(data, key, at).due, at + DAY);
  const next = session('threats', 'drill', data);
  assert.deepEqual(next.plan.order, [3]);
  recordSession(data, next, at + DAY);
  assert.equal(lineState(data, key, at + DAY).due, at + 4 * DAY);
});

test('five unaided challenge answers pass and missed topics receive individual review', () => {
  for (const misses of [0, 1, 2, 6]) {
    const data = {};
    for (const l of principles) markClean(data, 'plans/' + l.id, at);
    const c = session('mixed');
    for (let i = 0; i < 6; i++) {
      if (i < misses) { choose(c, 2); miss(c); }
      choose(c, 0);
      assert.ok(tryMove(c, Object.keys(exercise(c).moves)[0]));
      if (i < 5) c.plan = advance(c.plan);
    }
    recordSession(data, c, at);
    assert.equal(passed(c), misses <= 1);
    assert.equal(courseProgress(data, plans, at).complete, misses <= 1);
    for (const [i, l] of principles.entries()) {
      assert.equal(lineState(data, 'plans/' + l.id, at).state, c.plan.missed.includes(i) ? 'due' : 'learnt');
    }
  }
});
