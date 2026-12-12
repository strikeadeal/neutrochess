import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluation, MATE, MATE_BOUND } from '../src/review.js';

test('White-relative labels and complementary graph and bar positions', () => {
  for (const [score, label] of [[0,'0.00'],[50,'+0.50'],[MATE_BOUND-1,'+299.99'],[MATE_BOUND,'+300.00'],[MATE-3,'+M2'],[MATE,'+M']]) {
    const e = evaluation(score, false);
    assert.equal(e.label, label);
    assert.deepEqual(e, evaluation(-score, true));
    assert.equal(e.y, 1-e.fill);
    assert.ok(score ? e.fill > .5 && e.fill <= 1 : e.fill === .5);
  }
  assert.equal(evaluation(-MATE+4, false).label, '−M2');
  assert.equal(evaluation(MATE-1, true).y, 1);
});
