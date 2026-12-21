import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, startNormal } from './helpers.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

test('nouvelle photo : envoyée à Isley comme « tête », l\'échantillon l\'affiche', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  const r = await request(app).post(`/api/samples/${id}/photo`).set('content-type', 'image/jpeg').send(JPEG);
  assert.equal(r.status, 200);
  const img = fake.state.images[1].at(-1);
  assert.equal(img.description, 'judgeWeed · tête');
  assert.equal(r.body.photo_url, img.url.replace('/uploads/', '/isley-uploads/'));
  const h = (await request(app).get('/api/harvests')).body.find((x) => x.plant_id === 1);
  assert.equal(h.photo_url, r.body.photo_url);
});

test('garder la dernière photo d\'Isley : l\'échantillon garde celle de la récolte', async () => {
  const { app } = makeApp();
  const id = await startNormal(request, app);
  const r = await request(app).put(`/api/samples/${id}/photo`).send({ keep: true });
  assert.equal(r.body.photo_url, '/isley-uploads/plants/1/floraison.jpg');
});

test('aveugle non révélé : pas de photo (409)', async () => {
  const { app, db } = makeApp();
  const id = await startNormal(request, app);
  db.prepare('UPDATE samples SET plant_id = NULL WHERE id = ?').run(id);
  const r = await request(app).post(`/api/samples/${id}/photo`).set('content-type', 'image/jpeg').send(JPEG);
  assert.equal(r.status, 409);
});

test('Isley en panne : 503 et les réponses de l\'étape restent intactes', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  await request(app).put(`/api/samples/${id}/steps/aspect`).send({ items: ['givre'] });
  fake.state.down = true;
  const r = await request(app).post(`/api/samples/${id}/photo`).set('content-type', 'image/jpeg').send(JPEG);
  assert.equal(r.status, 503);
  fake.state.down = false;
  assert.deepEqual((await request(app).get(`/api/samples/${id}`)).body.answers.aspect, { items: ['givre'] });
});

test('les photos d\'Isley sont relayées par /isley-uploads', async () => {
  const { app } = makeApp();
  const r = await request(app).get('/isley-uploads/plants/1/floraison.jpg');
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/jpeg');
});

test('relais de photo avec Isley en panne → 503', async () => {
  const { app, fake } = makeApp();
  fake.state.down = true;
  assert.equal((await request(app).get('/isley-uploads/plants/1/floraison.jpg')).status, 503);
});
