import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momentState, elapsedMinutes } from '../public/lib/timeline.js';

const cases = [
  ['rise', 11, {}, 'later'], ['rise', 12, {}, 'now'], ['rise', 30, {}, 'now'], ['rise', 31, {}, 'late'],
  ['rise', 31, { peakDone: true }, 'skipped'],
  ['peak', 39, {}, 'later'], ['peak', 40, {}, 'now'], ['peak', 75, {}, 'now'], ['peak', 76, {}, 'late'],
  ['end', 119, {}, 'later'], ['end', 120, {}, 'now'], ['end', 2000, {}, 'now'],
  ['rise', 5, { done: true }, 'done'], ['peak', 90, { done: true }, 'done'], ['end', 10, { done: true }, 'done'],
];

for (const [moment, min, flags, expected] of cases) {
  test(`${moment} à +${min} min ${JSON.stringify(flags)} → ${expected}`, () => {
    assert.equal(momentState(moment, min, { done: false, peakDone: false, ...flags }), expected);
  });
}

test('sans bouche, pas de minuteur', () => {
  assert.equal(elapsedMinutes(null, new Date()), null);
});

test('minutes écoulées depuis la bouche', () => {
  assert.equal(elapsedMinutes('2026-12-28T20:00:00.000Z', new Date('2026-12-28T20:45:30Z')), 45.5);
});
