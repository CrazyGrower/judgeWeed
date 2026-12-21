import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, topAromas } from '../src/report.js';
import { defaultState } from '../src/fake-isley.js';

const criteria = defaultState().criteria;
const base = (answers, session = {}) => ({
  sample: { id: 7, plant_id: 1 },
  session: { mode: 'normal', rated_by: 'moi', method: 'joint', created_at: '2026-12-28T20:00:00.000Z', ...session },
  answers,
});

test('topAromas compte les précisions du nez et de la bouche, une famille seule compte sous son nom', () => {
  const a = {
    nose_jar: { families: ['fruite', 'funk'], items: ['agrumes', 'gaz'] },
    nose_crumbled: { families: ['fruite', 'sucre'], items: ['agrumes'] },
    mouth: { families: ['fruite'], items: ['agrumes', 'gaz'] },
  };
  assert.deepEqual(topAromas(a), ['Agrumes', 'Gaz/carburant', 'Sucré']);
});

test('les curseurs du pic sont reportés sur les critères Isley (sens inversé pour énergie et clarté)', () => {
  const body = buildReport(base({
    peak: { tete_corps: 2, clarte_brouillard: 1, puissance: 4 },
    verdict: { rating: 4, word: 'Givré, crémeux', validated: true },
    nose_jar: { families: ['fruite'], items: ['agrumes'] },
  }), criteria, 'https://jw.test');
  assert.deepEqual(body.scores, [{ criterion_id: 6, value: 4 }, { criterion_id: 7, value: 5 }, { criterion_id: 4, value: 4 }]);
  assert.equal(body.rating, 4);
  assert.equal(body.consumption_method, 'Joint');
  assert.equal(body.report_date, '2026-12-28');
  assert.equal(body.description, 'Givré, crémeux — Arômes : Agrumes — Fiche : https://jw.test/#fiche/7');
});

test('sans pic, pas de scores ; critère archivé ignoré', () => {
  const c = criteria.map((x) => (x.id === 4 ? { ...x, active: false } : x));
  assert.equal(buildReport(base({ verdict: { rating: 3, validated: true } }), c, '').scores, undefined);
  const b = buildReport(base({ verdict: { rating: 3, validated: true }, peak: { puissance: 5, tete_corps: 1 } }), c, '');
  assert.deepEqual(b.scores, [{ criterion_id: 6, value: 5 }]);
});

test('pas de report pour l\'aveugle, l\'avis d\'un autre, ou sans note', () => {
  assert.equal(buildReport(base({ verdict: { rating: 4, validated: true } }, { mode: 'blind' }), criteria, ''), null);
  assert.equal(buildReport(base({ verdict: { rating: 4, validated: true } }, { rated_by: 'Léo' }), criteria, ''), null);
  assert.equal(buildReport(base({ verdict: { word: 'bof' } }), criteria, ''), null);
});
