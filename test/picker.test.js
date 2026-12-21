import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyPicker, toggleFamily, toggleItem, toAnswer, fromAnswer } from '../public/lib/picker.js';

const FAMILIES = [
  { id: 'fruite', items: [{ id: 'agrumes' }, { id: 'tropical' }] },
  { id: 'funk', items: [{ id: 'gaz' }] },
];

test('cocher une famille la déplie ; une famille seule est une réponse valide', () => {
  const s = toggleFamily(emptyPicker(FAMILIES), 'fruite');
  assert.equal(s.open, 'fruite');
  assert.deepEqual(toAnswer(s), { families: ['fruite'], items: [] });
});

test('cocher une précision coche sa famille', () => {
  const s = toggleItem(emptyPicker(FAMILIES), 'funk', 'gaz');
  assert.deepEqual(toAnswer(s), { families: ['funk'], items: ['gaz'] });
});

test('décocher une famille retire ses précisions', () => {
  let s = toggleItem(emptyPicker(FAMILIES), 'fruite', 'agrumes');
  s = toggleItem(s, 'fruite', 'tropical');
  s = toggleFamily(s, 'fruite');
  assert.deepEqual(toAnswer(s), { families: [], items: [] });
});

test('une seule famille dépliée à la fois', () => {
  let s = toggleFamily(emptyPicker(FAMILIES), 'fruite');
  s = toggleFamily(s, 'funk');
  assert.equal(s.open, 'funk');
  assert.deepEqual(toAnswer(s).families, ['fruite', 'funk']);
});

test('fromAnswer reprend une saisie enregistrée', () => {
  const s = fromAnswer(FAMILIES, { families: ['funk'], items: ['gaz'] });
  assert.deepEqual(toAnswer(s), { families: ['funk'], items: ['gaz'] });
  assert.equal(s.open, null);
});
