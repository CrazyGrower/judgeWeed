import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, settle, startNormal } from './helpers.js';

async function taste(app, clock, plantId, { rating, word, tete_corps, items = ['agrumes'], ratedBy } = {}) {
  clock.now = new Date(clock.now.getTime() + 3600000);
  const ctx = { method: 'joint', ...(ratedBy ? { rated_by: ratedBy } : {}) };
  const id = await startNormal(request, app, plantId, ctx);
  await request(app).put(`/api/samples/${id}/steps/nose_jar`).send({ families: ['fruite'], items });
  if (tete_corps) await request(app).put(`/api/samples/${id}/steps/peak`).send({ tete_corps });
  if (rating) await request(app).put(`/api/samples/${id}/steps/verdict`).send({ rating, word });
  await settle(app);
  return id;
}

test('accueil vide : rien à classer', async () => {
  const { app } = makeApp();
  const h = (await request(app).get('/api/home')).body;
  assert.deepEqual(h, { active: null, recent: [], hall_of_fame: null, palate: null });
});

test('l\'avis de Léo n\'entre ni dans les récentes ni dans les classements', async () => {
  const { app, clock } = makeApp();
  await taste(app, clock, 1, { rating: 4, word: 'Givré' });
  await taste(app, clock, 2, { rating: 5, ratedBy: 'Léo' });
  const h = (await request(app).get('/api/home')).body;
  assert.deepEqual(h.recent.map((c) => c.name), ['MWHS #1']);
  assert.equal(h.recent[0].word, 'Givré');
  assert.deepEqual(h.recent[0].aromas, ['Agrumes']);
  assert.equal(h.hall_of_fame, null);
});

test('hall of fame : meilleure note par récolte, top 3, dès 2 récoltes notées', async () => {
  const { app, clock } = makeApp();
  await taste(app, clock, 1, { rating: 3 });
  await taste(app, clock, 1, { rating: 5 });
  await taste(app, clock, 2, { rating: 4 });
  await taste(app, clock, 3, { rating: 2 });
  await taste(app, clock, 4, { rating: 1 });
  const h = (await request(app).get('/api/home')).body;
  assert.deepEqual(h.hall_of_fame.map((c) => [c.name, c.rating]), [['MWHS #1', 5], ['Livers Big Brussels', 4], ['Old School Mango Haze #1', 2]]);
  assert.equal(h.recent.length, 3);
  assert.equal(h.recent[0].name, 'Old School Mango Haze #2');
});

test('palais : arômes les plus cités et position tête ↔ corps des dégustations notées 4+', async () => {
  const { app, clock } = makeApp();
  await taste(app, clock, 1, { rating: 4, tete_corps: 1, items: ['agrumes', 'gaz'] });
  await taste(app, clock, 2, { rating: 5, tete_corps: 2, items: ['agrumes'] });
  await taste(app, clock, 3, { rating: 2, tete_corps: 5, items: ['terreux'] });
  const p = (await request(app).get('/api/home')).body.palate;
  assert.equal(p.body_mean, 1.5);
  assert.equal(p.label, 'Plutôt tête');
  assert.deepEqual(p.aromas[0], { label: 'Agrumes', count: 2 });
});

test('l\'accueil rejoue les envois en attente', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app, 1);
  fake.state.down = true;
  await request(app).put(`/api/samples/${id}/steps/verdict`).send({ validated: true, rating: 4 });
  await settle(app);
  assert.equal((await request(app).get(`/api/samples/${id}`)).body.sample.isley_status, 'pending');
  fake.state.down = false;
  const h = (await request(app).get('/api/home')).body;
  assert.ok(h.active);
  await settle(app);
  assert.equal((await request(app).get(`/api/samples/${id}`)).body.sample.isley_status, 'sent');
});
