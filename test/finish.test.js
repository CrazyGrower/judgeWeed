import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isComplete, leftToDo } from '../public/lib/steps.js';

test('isComplete : verdict validé et fin notée, rien d\'autre', () => {
  assert.equal(isComplete({}), false);
  assert.equal(isComplete({ verdict: { rating: 4 }, end: { puissance: 3 } }), false);
  assert.equal(isComplete({ verdict: { rating: 4, validated: true } }), false);
  assert.equal(isComplete({ verdict: { rating: 4, validated: true }, end: { skipped: true } }), false);
  assert.equal(isComplete({ verdict: { rating: 4, validated: true }, end: { puissance: 3 } }), true);
});

test('leftToDo : les étapes vides, et un verdict noté mais pas validé', () => {
  assert.deepEqual(leftToDo({ aspect: { frost: 3 }, nose_jar: { intensity: 2 }, mouth: { fidelity: 2 }, rise: { puissance: 1 },
    peak: { skipped: true }, verdict: { rating: 4 } }), ['pic', 'fin', 'verdict']);
  const all = { aspect: { photo: 'new' }, nose_crumbled: { intensity: 2 }, mouth: { fidelity: 2 }, rise: { puissance: 1 },
    peak: { puissance: 1 }, end: { puissance: 1 }, verdict: { rating: 4, validated: true } };
  assert.deepEqual(leftToDo(all), []);
});
