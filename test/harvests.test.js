import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { toHarvest, pickPhoto } from '../src/harvests.js';
import { makeApp, NOW } from './helpers.js';

const plant = (o) => ({ id: 1, name: 'MWHS #1', strain: { id: 10, name: 'MWHS' }, harvested_at: '2026-11-20T10:00:00Z', ...o });

test('cure_days = jours entiers depuis la récolte', () => {
  assert.equal(toHarvest(plant(), [], NOW).cure_days, 38);
});

test('récolte sans date : cure_days null, rien ne casse', () => {
  const h = toHarvest(plant({ harvested_at: null, strain: null }), [], NOW);
  assert.equal(h.cure_days, null);
  assert.equal(h.strain, null);
});

test('pickPhoto : photo « tête » la plus récente, sinon la dernière, sinon null', () => {
  const imgs = [
    { id: 3, url: '/uploads/plants/1/c.jpg', description: '' },
    { id: 2, url: '/uploads/plants/1/b.jpg', description: 'judgeWeed · tête' },
    { id: 1, url: '/uploads/plants/1/a.jpg', description: 'judgeWeed · tête' },
  ];
  assert.equal(pickPhoto(imgs), '/isley-uploads/plants/1/b.jpg');
  assert.equal(pickPhoto([imgs[0]]), '/isley-uploads/plants/1/c.jpg');
  assert.equal(pickPhoto([]), null);
});

test('GET /api/harvests : récoltes triées, sans date en dernier, avec photo', async () => {
  const { app } = makeApp();
  const res = await request(app).get('/api/harvests');
  assert.equal(res.status, 200);
  assert.equal(res.body[0].name, 'Livers Big Brussels');
  assert.equal(res.body.at(-1).name, 'Purple Punch #1');
  assert.equal(res.body.find((h) => h.plant_id === 1).photo_url, '/isley-uploads/plants/1/floraison.jpg');
});

test('GET /api/harvests : Isley en panne → 503 isley_unreachable', async () => {
  const { app } = makeApp({ down: true });
  const res = await request(app).get('/api/harvests');
  assert.equal(res.status, 503);
  assert.equal(res.body.error, 'isley_unreachable');
});

test('GET /api/health répond ok', async () => {
  const { app } = makeApp();
  assert.deepEqual((await request(app).get('/api/health')).body, { ok: true });
});
