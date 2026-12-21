import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { blindInitials } from '../src/sessions.js';
import { makeApp, settle, startNormal } from './helpers.js';

const blind = (app, ids = [1, 2]) => request(app).post('/api/sessions').send({ mode: 'blind', plant_ids: ids, context: { method: 'joint' }, close_previous: true });

test('initiales : première lettre, distinctes même pour deux variétés homonymes', () => {
  assert.deepEqual(blindInitials('MWHS #1', 'Livers Big Brussels'), ['M', 'L']);
  const [a, b] = blindInitials('Old School Mango Haze #1', 'Old School Mango Haze #2');
  assert.notEqual(a, b);
  assert.ok(a.startsWith('O') && b.startsWith('O'));
});

test('session aveugle : deux échantillons A et B sans récolte, ordre A-B-B-A, cartons guidés', async () => {
  const { app } = makeApp();
  const r = await blind(app);
  assert.equal(r.status, 201);
  assert.deepEqual(r.body.samples.map((s) => [s.letter, s.plant_id]), [['A', null], ['B', null]]);
  assert.deepEqual(r.body.session.blind_order, ['A', 'B', 'B', 'A']);
  assert.deepEqual(r.body.cartons.map((c) => [c.name, c.initial]), [['MWHS #1', 'M'], ['Livers Big Brussels', 'L']]);
});

test('aveugle : il faut deux récoltes différentes', async () => {
  const { app } = makeApp();
  assert.equal((await blind(app, [1])).status, 400);
  assert.equal((await blind(app, [1, 1])).status, 400);
});

test('révéler « A = Livers » : B devient MWHS', async () => {
  const { app } = makeApp();
  const { session, samples } = (await blind(app)).body;
  const r = await request(app).post(`/api/sessions/${session.id}/reveal`).send({ A: 2 });
  assert.equal(r.status, 200);
  const a = (await request(app).get(`/api/samples/${samples[0].id}`)).body.sample;
  const b = (await request(app).get(`/api/samples/${samples[1].id}`)).body.sample;
  assert.equal(a.plant_name, 'Livers Big Brussels');
  assert.equal(b.plant_name, 'MWHS #1');
  assert.ok(r.body.revealed_at);
});

test('révéler avec une récolte hors candidats → 400', async () => {
  const { app } = makeApp();
  const { session } = (await blind(app)).body;
  assert.equal((await request(app).post(`/api/sessions/${session.id}/reveal`).send({ A: 3 })).status, 400);
});

test('aucun envoi à Isley en aveugle, même avec une note', async () => {
  const { app, fake } = makeApp();
  const { session, samples } = (await blind(app)).body;
  await request(app).post(`/api/sessions/${session.id}/reveal`).send({ A: 1 });
  await request(app).put(`/api/samples/${samples[0].id}/steps/verdict`).send({ validated: true, rating: 5 });
  await settle(app);
  assert.equal(fake.state.reports.length, 0);
});

test('préférence et confrontation avec la dégustation normale de la même récolte', async () => {
  const { app } = makeApp();
  const normal = await startNormal(request, app, 1);
  await request(app).put(`/api/samples/${normal}/steps/aspect`).send({ items: ['givre'] });
  await settle(app);
  const { session, samples } = (await blind(app)).body;
  await request(app).put(`/api/samples/${samples[0].id}/steps/raw_nose`).send({ families: ['fruite'] });
  await request(app).patch(`/api/sessions/${session.id}`).send({ blind_preference: 'A' }).expect(200);
  await request(app).post(`/api/sessions/${session.id}/reveal`).send({ A: 1 });
  const c = (await request(app).get(`/api/sessions/${session.id}/confrontation`)).body;
  assert.equal(c.preference, 'A');
  const A = c.samples.find((s) => s.letter === 'A');
  assert.deepEqual(A.answers.raw_nose, { families: ['fruite'] });
  assert.deepEqual(A.reference.answers.aspect, { items: ['givre'] });
  assert.equal(c.samples.find((s) => s.letter === 'B').reference, null);
});
