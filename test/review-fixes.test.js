import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, settle, startNormal } from './helpers.js';
import { retryPending } from '../src/isley-sync.js';

const put = (app, id, step, body) => request(app).put(`/api/samples/${id}/steps/${step}`).send(body);
const sample = async (app, id) => (await request(app).get(`/api/samples/${id}`)).body.sample;

test('I1 : une 500 passagère sur les critères ne bloque pas les synchros suivantes', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  await put(app, id, 'peak', { puissance: 3 });
  fake.state.failures = [{ path: '/smoke-criteria', status: 500 }];
  await put(app, id, 'verdict', { rating: 4, validated: true });
  await settle(app);
  await put(app, id, 'verdict', { word: 'Top' });
  await settle(app);
  assert.equal(fake.state.reports.length, 1);
  assert.equal((await sample(app, id)).isley_status, 'sent');
});

test('I2 : un 503 d\'Isley met en attente et la reprise envoie', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  fake.state.failures = [{ path: '/smoke-reports', status: 503, method: 'POST' }];
  await put(app, id, 'verdict', { rating: 4, validated: true });
  await settle(app);
  assert.equal((await sample(app, id)).isley_status, 'pending');
  await retryPending(app.locals.ctx);
  assert.equal((await sample(app, id)).isley_status, 'sent');
});

test('M1 : toucher une étoile n\'envoie rien tant que le verdict n\'est pas validé', async () => {
  const { app, fake } = makeApp();
  const id = await startNormal(request, app);
  await put(app, id, 'verdict', { rating: 2 });
  await settle(app);
  assert.equal(fake.state.reports.length, 0);
  await put(app, id, 'verdict', { rating: 4, validated: true });
  await settle(app);
  assert.equal(fake.state.reports.length, 1);
  assert.equal(fake.state.reports[0].rating, 4);
});

test('M3 : le relais refuse les chemins détournés', async () => {
  const { app } = makeApp();
  for (const p of ['/isley-uploads/..%5c..%5capi%5cv1%5cplants', '/isley-uploads/plants/1/a.jpg%3Fx=1', '/isley-uploads/../api/v1/plants']) {
    const r = await request(app).get(p);
    assert.ok([400, 404].includes(r.status), `${p} → ${r.status}`);
  }
});

test('M3 : le relais ne sert que des images, avec nosniff', async () => {
  const { app, fake } = makeApp();
  fake.state.images[1].push({ id: 9, plant_id: 1, url: '/uploads/plants/1/x.svg', description: '' });
  fake.state.uploadType = 'image/svg+xml';
  const bad = await request(app).get('/isley-uploads/plants/1/x.svg');
  assert.equal(bad.status, 415);
  fake.state.uploadType = 'image/jpeg';
  const ok = await request(app).get('/isley-uploads/plants/1/floraison.jpg');
  assert.equal(ok.headers['x-content-type-options'], 'nosniff');
});
