import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createIsley, IsleyError } from '../src/isley.js';
import { createFakeIsley } from '../src/fake-isley.js';

const BASE = 'http://isley.test';
function setup(state) {
  const fake = createFakeIsley(state);
  return { fake, isley: createIsley({ baseUrl: BASE, key: 'k', fetch: fake.fetch }) };
}

test('envoie la clé en Authorization: Bearer', async () => {
  const { fake, isley } = setup();
  await isley.listCriteria();
  assert.equal(fake.state.calls.at(-1).headers.authorization, 'Bearer k');
  assert.match(fake.state.calls.at(-1).url, /^http:\/\/isley\.test\/api\/v1\/smoke-criteria/);
});

test('listHarvestedPlants suit next_cursor et ne garde que les récoltes', async () => {
  const { fake, isley } = setup({ pageSize: 2 });
  const plants = await isley.listHarvestedPlants();
  assert.deepEqual(plants.map((p) => p.name), ['MWHS #1', 'Livers Big Brussels', 'Old School Mango Haze #1', 'Old School Mango Haze #2', 'Purple Punch #1']);
  assert.ok(fake.state.calls.filter((c) => c.url.includes('/plants?')).length >= 3);
  assert.ok(fake.state.calls.every((c) => !c.url.includes('/plants?') || c.url.includes('phase=harvested')));
});

test('Isley en panne → IsleyError unreachable', async () => {
  const { isley } = setup({ down: true });
  await assert.rejects(isley.listCriteria(), (e) => e instanceof IsleyError && e.status === 0 && e.code === 'unreachable');
});

test('409 plant_not_harvested remonte avec son code', async () => {
  const { isley } = setup();
  await assert.rejects(isley.createReport(999, { rating: 4 }, 'x'),
    (e) => e instanceof IsleyError && e.status === 409 && e.code === 'plant_not_harvested');
});

test('createReport envoie la clé d\'idempotence et rend le report', async () => {
  const { fake, isley } = setup();
  const r = await isley.createReport(1, { rating: 4, description: 'ok' }, 'judgeweed-sample-1');
  assert.equal(r.plant_id, 1);
  assert.equal(fake.state.calls.at(-1).headers['idempotency-key'], 'judgeweed-sample-1');
  const u = await isley.updateReport(r.id, { rating: 5 });
  assert.equal(u.rating, 5);
  assert.equal(fake.state.reports.length, 1);
});

test('uploadImage envoie un multipart avec image et description', async () => {
  const { fake, isley } = setup();
  const img = await isley.uploadImage(1, Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg', 'judgeWeed · tête');
  assert.equal(img.description, 'judgeWeed · tête');
  assert.equal((await isley.listImages(1))[0].id, img.id);
  assert.equal(fake.state.calls.at(-2).form.get('description'), 'judgeWeed · tête');
  assert.ok(fake.state.calls.at(-2).form.get('image') instanceof Blob);
});
