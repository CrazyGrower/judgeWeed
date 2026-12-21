import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mmss, dayShort, hhmm, fmt1, hoursLabel, cureDays, cap, localInput } from '../public/lib/format.js';
import { stepRows, nextLabel, actionRow, filled } from '../public/lib/steps.js';
import { blindProgress, passKey } from '../public/lib/blind.js';

test('format : minuteur, dates, notes, durées', () => {
  assert.equal(mmss(41 * 60 + 20), '41:20');
  assert.equal(mmss(3600 + 5 * 60 + 9), '1:05:09');
  assert.equal(mmss(-3), '00:00');
  const d = new Date(2026, 11, 28, 20, 5);
  assert.equal(dayShort(d.toISOString()), 'lun. 28/12');
  assert.equal(hhmm(d.toISOString()), '20:05');
  assert.equal(localInput(d), '2026-12-28T20:05');
  assert.equal(fmt1(4), '4,0');
  assert.equal(fmt1(3.46), '3,5');
  assert.equal(hoursLabel(2.5), '2 h 30');
  assert.equal(hoursLabel(3), '3 h');
  assert.equal(hoursLabel(null), null);
  assert.equal(cureDays('2026-11-20T10:00:00Z', '2026-12-21T09:00:00Z'), 30);
  assert.equal(cureDays(null, '2026-12-21T09:00:00Z'), null);
  assert.equal(cap('aérée'), 'Aérée');
});

test('steps : une étape passée ou vide n\'est pas remplie', () => {
  assert.equal(filled(undefined), false);
  assert.equal(filled({ skipped: true, items: ['a'] }), false);
  assert.equal(filled({ items: [] }), false);
  assert.equal(filled({ photo: 'keep' }), false);
  assert.equal(filled({ intensity: 3 }), true);
});

test('steps : fenêtres des moments depuis la bouche', () => {
  const a = { aspect: { items: ['givre'] }, nose_jar: { families: ['fruite'] }, mouth: { fidelity: 4 } };
  const at = (min, ans = a) => Object.fromEntries(stepRows(ans, min).map((r) => [r.k, r.st]));
  assert.equal(at(5).rise, 'later');
  assert.equal(at(20).rise, 'now');
  assert.equal(at(35).rise, 'late');
  assert.equal(at(50).peak, 'now');
  assert.equal(at(50, { ...a, peak: { puissance: 4 } }).rise, 'skip');
  assert.equal(at(80).peak, 'late');
  assert.equal(at(130).end, 'now');
  assert.equal(at(null).rise, 'later');
  const rows = stepRows(a, 41);
  assert.equal(rows.find((r) => r.k === 'nez').s, 'au bocal');
  assert.equal(actionRow(rows).k, 'peak');
  assert.equal(nextLabel(rows), 'pic à noter maintenant');
  assert.equal(nextLabel(stepRows(a, 2)), 'montée dans 13 min');
});

test('steps : un moment passé ne relance pas le bandeau', () => {
  const rows = stepRows({ rise: { skipped: true } }, 20);
  assert.equal(rows.find((r) => r.k === 'rise').st, 'skip');
  assert.equal(actionRow(rows), null);
});

test('steps : verdict validé dès qu\'il porte une note', () => {
  assert.equal(stepRows({ verdict: { rating: 4 } }, 10).at(-1).st, 'done');
  assert.equal(stepRows({ verdict: { word: 'x' } }, 10).at(-1).st, 'later');
});

test('aveugle : avancement A-B-B-A lu dans les réponses', () => {
  const order = ['A', 'B', 'B', 'A'];
  assert.deepEqual(blindProgress(order, [{ letter: 'A', answers: {} }, { letter: 'B', answers: {} }]), { done: [false, false, false, false], pass: 0 });
  const s = [
    { letter: 'A', answers: { raw_nose: { [passKey(0)]: 't1' } } },
    { letter: 'B', answers: { raw_nose: { [passKey(1)]: 't2', [passKey(2)]: 't3' } } },
  ];
  assert.deepEqual(blindProgress(order, s), { done: [true, true, true, false], pass: 3 });
  s[0].answers.raw_nose[passKey(3)] = 't4';
  assert.equal(blindProgress(order, s).pass, 4);
});
