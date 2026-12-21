import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCatalog } from '../src/catalog.js';

const count = (groups) => groups.reduce((n, g) => n + g.items.length, 0);
const ids = (groups) => groups.flatMap((g) => g.items.map((i) => i.id));

test('arômes : 5 familles, 26 précisions (liste du socle §5.2)', () => {
  const { aromas } = getCatalog();
  assert.deepEqual(aromas.map((f) => f.id), ['fruite', 'sucre', 'vegetal', 'epice_terre', 'funk']);
  assert.equal(count(aromas), 26);
  assert.ok(ids(aromas).includes('tropical'));
  assert.equal(aromas[0].items.find((i) => i.id === 'tropical').label, 'Tropical (mangue, ananas)');
});

test('aspect : 20 cases en 4 groupes, plus 3 défauts', () => {
  const { aspect, defects } = getCatalog();
  assert.equal(aspect.length, 4);
  assert.equal(count(aspect), 20);
  assert.deepEqual(defects.map((d) => d.id), ['graines', 'moisissure', 'herbe_coupee']);
});

test('ressentis : 3 familles, 23 ressentis', () => {
  const { effects } = getCatalog();
  assert.deepEqual(effects.map((f) => f.id), ['tete', 'corps', 'negatifs']);
  assert.equal(count(effects), 23);
});

test('aucune famille ne dépasse 25 choix et les id sont uniques par liste', () => {
  const c = getCatalog();
  for (const list of [c.aromas, c.aspect, c.effects]) {
    const all = ids(list);
    assert.equal(new Set(all).size, all.length);
    for (const g of list) assert.ok(g.items.length <= 25);
  }
});

test('GET /api/catalog sert les listes au front', async () => {
  const { default: request } = await import('supertest');
  const { makeApp } = await import('./helpers.js');
  const { app } = makeApp();
  const r = await request(app).get('/api/catalog');
  assert.equal(r.status, 200);
  assert.equal(r.body.aromas.length, 5);
});
