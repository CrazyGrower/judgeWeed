import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, settle, startNormal } from './helpers.js';
import { retryPending } from '../src/isley-sync.js';

const put = (app, id, step, body) => request(app).put(`/api/samples/${id}/steps/${step}`).send(body);
const status = async (app, id) => (await request(app).get(`/api/samples/${id}`)).body.sample;

test('le verdict noté crée le report une fois, avec la clé d\'idempotence', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  await put(app, id, 'peak', { tete_corps: 2, clarte_brouillard: 2, puissance: 3 });
  await put(app, id, 'verdict', { validated: true, rating: 4, word: 'Top' });
  await settle(app);
  assert.equal(fake.state.reports.length, 1);
  const post = fake.state.calls.find((c) => c.method === 'POST' && c.url.endsWith('/smoke-reports'));
  assert.equal(post.headers['idempotency-key'], `judgeweed-sample-${id}`);
  const s = await status(app, id);
  assert.equal(s.isley_status, 'sent');
  assert.equal(s.isley_report_id, fake.state.reports[0].id);
});

test('la fin notée le lendemain met à jour le même report', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  await put(app, id, 'verdict', { validated: true, rating: 3 });
  await settle(app);
  await put(app, id, 'peak', { puissance: 5 });
  await put(app, id, 'end', { duration_h: 3 });
  await settle(app);
  assert.equal(fake.state.reports.length, 1);
  assert.equal(fake.state.calls.filter((c) => c.method === 'POST' && c.url.endsWith('/smoke-reports')).length, 1);
  assert.ok(fake.state.calls.some((c) => c.method === 'PATCH'));
  assert.deepEqual(fake.state.reports[0].scores, [{ criterion_id: 4, value: 5 }]);
});

test('Isley en panne au verdict : enregistré, en attente, puis envoyé à la reprise', async () => {
  const { app, fake, db } = makeApp();
  const id = await startNormal(request, app);
  fake.state.down = true;
  const r = await put(app, id, 'verdict', { validated: true, rating: 5 });
  assert.equal(r.status, 200);
  await settle(app);
  assert.equal((await status(app, id)).isley_status, 'pending');
  fake.state.down = false;
  await retryPending(app.locals.ctx);
  assert.equal((await status(app, id)).isley_status, 'sent');
  assert.equal(fake.state.reports.length, 1);
});

test('bouton Réessayer : POST /api/samples/:id/isley-retry', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  fake.state.down = true;
  await put(app, id, 'verdict', { validated: true, rating: 2 });
  await settle(app);
  fake.state.down = false;
  const r = await request(app).post(`/api/samples/${id}/isley-retry`);
  assert.equal(r.body.isley_status, 'sent');
});

test('Isley refuse (409) : état error avec le message', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  fake.state.plants = fake.state.plants.filter((p) => p.id !== 1);
  await put(app, id, 'verdict', { validated: true, rating: 4 });
  await settle(app);
  const s = await status(app, id);
  assert.equal(s.isley_status, 'error');
  assert.match(s.isley_error, /plant_not_harvested/);
});

test('avis d\'une autre personne : rien n\'est envoyé', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app, 1, { method: 'joint', rated_by: 'Léo' });
  await put(app, id, 'verdict', { validated: true, rating: 5 });
  await settle(app);
  assert.equal(fake.state.reports.length, 0);
  assert.equal((await status(app, id)).isley_status, 'none');
});
