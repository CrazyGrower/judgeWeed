import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp } from './helpers.js';

async function start(app, body = {}) {
  return request(app).post('/api/sessions').send({ mode: 'normal', plant_ids: [1], context: { method: 'joint', days_off: 3 }, ...body });
}

test('créer une session normale rattache l\'échantillon à la récolte', async () => {
  const { app } = makeApp();
  const res = await start(app);
  assert.equal(res.status, 201);
  assert.equal(res.body.session.rated_by, 'moi');
  assert.equal(res.body.session.method, 'joint');
  assert.equal(res.body.samples[0].plant_name, 'MWHS #1');
  assert.equal(res.body.samples[0].strain_name, 'MWHS');
});

test('récolte inconnue → 400 unknown_plant', async () => {
  const { app } = makeApp();
  const res = await start(app, { plant_ids: [42] });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'unknown_plant');
});

test('les saisies d\'une étape se fusionnent clé par clé', async () => {
  const { app } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await request(app).put(`/api/samples/${id}/steps/nose_jar`).send({ families: ['fruite'] }).expect(200);
  await request(app).put(`/api/samples/${id}/steps/nose_jar`).send({ intensity: 3 }).expect(200);
  const s = await request(app).get(`/api/samples/${id}`);
  assert.deepEqual(s.body.answers.nose_jar, { families: ['fruite'], intensity: 3 });
});

test('étape inconnue → 400', async () => {
  const { app } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  assert.equal((await request(app).put(`/api/samples/${id}/steps/dessert`).send({ a: 1 })).status, 400);
});

test('mouth_at est fixé au premier enregistrement de la bouche, jamais réécrit', async () => {
  const { app, clock } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await request(app).put(`/api/samples/${id}/steps/mouth`).send({ texture: ['douce'] });
  const first = (await request(app).get(`/api/samples/${id}`)).body.session.mouth_at;
  clock.now = new Date(clock.now.getTime() + 10 * 60000);
  await request(app).put(`/api/samples/${id}/steps/mouth`).send({ persistence: 'longue' });
  assert.equal((await request(app).get(`/api/samples/${id}`)).body.session.mouth_at, first);
  assert.equal(first, '2026-12-28T20:00:00.000Z');
});

test('passer la bouche démarre aussi le minuteur', async () => {
  const { app } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await request(app).post(`/api/samples/${id}/steps/mouth/skip`).expect(200);
  assert.equal((await request(app).get(`/api/samples/${id}`)).body.session.mouth_at, '2026-12-28T20:00:00.000Z');
});

test('une seule session active : la seconde → 409, avec close_previous → 201', async () => {
  const { app } = makeApp();
  const first = (await start(app)).body.session.id;
  const again = await start(app);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'active_session');
  assert.equal(again.body.session_id, first);
  const forced = await start(app, { close_previous: true });
  assert.equal(forced.status, 201);
  assert.equal((await request(app).get('/api/sessions/active')).body.session.id, forced.body.session.id);
});

test('session oubliée plus de 24 h : close à la lecture, fiche toujours lisible', async () => {
  const { app, clock } = makeApp();
  const created = (await start(app)).body;
  clock.now = new Date(clock.now.getTime() + 25 * 3600000);
  assert.equal((await request(app).get('/api/sessions/active')).status, 204);
  const s = await request(app).get(`/api/samples/${created.samples[0].id}`);
  assert.equal(s.status, 200);
  assert.ok(s.body.session.closed_at);
  assert.equal((await start(app)).status, 201);
});

test('PATCH session : corrige le contexte et peut clore', async () => {
  const { app } = makeApp();
  const sid = (await start(app)).body.session.id;
  const r = await request(app).patch(`/api/sessions/${sid}`).send({ days_off: 5, rated_by: 'Léo' });
  assert.equal(r.body.days_off, 5);
  assert.equal(r.body.rated_by, 'Léo');
  await request(app).patch(`/api/sessions/${sid}`).send({ closed: true }).expect(200);
  assert.equal((await request(app).get('/api/sessions/active')).status, 204);
});

const step = (app, id, name, data) => request(app).put(`/api/samples/${id}/steps/${name}`).send(data).expect(200);
const activeStatus = async (app) => (await request(app).get('/api/sessions/active')).status;

test('fin notée puis verdict validé → la session se ferme', async () => {
  const { app } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await step(app, id, 'end', { puissance: 3 });
  await step(app, id, 'verdict', { rating: 4 });
  assert.equal(await activeStatus(app), 200, 'une étoile touchée ne ferme pas');
  await step(app, id, 'verdict', { validated: true });
  assert.equal(await activeStatus(app), 204);
});

test('verdict validé avant la fin : la session attend la fin, puis se ferme', async () => {
  const { app } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await step(app, id, 'verdict', { rating: 4, validated: true });
  assert.equal(await activeStatus(app), 200);
  await request(app).post(`/api/samples/${id}/steps/end/skip`).expect(200);
  assert.equal(await activeStatus(app), 200, 'passer la fin la laisse ouverte');
  await step(app, id, 'end', { puissance: 3 });
  assert.equal(await activeStatus(app), 204);
});

test('corriger une dégustation terminée ne change pas son heure de clôture', async () => {
  const { app, clock } = makeApp();
  const id = (await start(app)).body.samples[0].id;
  await step(app, id, 'end', { puissance: 3 });
  await step(app, id, 'verdict', { rating: 4, validated: true });
  const closed = (await request(app).get(`/api/samples/${id}`)).body.session.closed_at;
  assert.ok(closed);
  clock.now = new Date(clock.now.getTime() + 3600000);
  await step(app, id, 'end', { puissance: 5 });
  await step(app, id, 'verdict', { word: 'Top' });
  assert.equal((await request(app).get(`/api/samples/${id}`)).body.session.closed_at, closed);
});
