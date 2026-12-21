import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOutbox, NetworkError } from '../public/lib/outbox.js';

const deferred = () => { let resolve, reject; const p = new Promise((a, b) => { resolve = a; reject = b; }); return { p, resolve, reject }; };

test('une saisie part tout de suite', async () => {
  const sent = [];
  const box = createOutbox({ send: async (id, step, data) => { sent.push([id, step, data]); } });
  await box.put(3, 'nose_jar', { intensity: 2 });
  assert.deepEqual(sent, [[3, 'nose_jar', { intensity: 2 }]]);
});

test('échec réseau : mise en file, bandeau, puis rejeu avec la dernière valeur par clé', async () => {
  let down = true;
  const sent = [], states = [];
  const box = createOutbox({
    send: async (id, step, data) => { if (down) throw new NetworkError('x'); sent.push([id, step, data]); },
    onChange: (s) => states.push(s.offline),
  });
  await box.put(1, 'peak', { puissance: 3, tete_corps: 2 });
  await box.put(1, 'peak', { puissance: 4 });
  assert.equal(box.status().offline, true);
  assert.equal(box.status().pending, 1);
  assert.deepEqual(sent, []);
  down = false;
  await box.flushAll();
  assert.deepEqual(sent, [[1, 'peak', { puissance: 4, tete_corps: 2 }]]);
  assert.equal(box.status().offline, false);
  assert.equal(box.status().pending, 0);
  assert.ok(states.includes(true));
});

test('une seule requête en vol par étape ; ce qui arrive pendant l\'envoi part ensuite', async () => {
  const gates = [], sent = [];
  const box = createOutbox({ send: (id, step, data) => { sent.push(data); const d = deferred(); gates.push(d); return d.p; } });
  box.put(1, 'verdict', { rating: 3 });
  box.put(1, 'verdict', { rating: 4 });
  box.put(1, 'verdict', { word: 'gaz' });
  assert.equal(sent.length, 1);
  gates[0].resolve();
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(sent, [{ rating: 3 }, { rating: 4, word: 'gaz' }]);
  gates[1].resolve();
  await box.settled();
  assert.equal(box.status().pending, 0);
});

test('une saisie faite pendant un envoi qui échoue gagne sur la valeur en vol', async () => {
  const d = deferred();
  let calls = 0;
  const sent = [];
  const box = createOutbox({ send: (id, step, data) => { calls++; if (calls === 1) return d.p; sent.push(data); return Promise.resolve(); } });
  const first = box.put(2, 'end', { duration_h: 2 });
  box.put(2, 'end', { duration_h: 3 });
  d.reject(new NetworkError('x'));
  await first;
  await box.flushAll();
  assert.deepEqual(sent, [{ duration_h: 3 }]);
});

test('une erreur applicative n\'est pas rejouée', async () => {
  const errors = [];
  const box = createOutbox({ send: async () => { throw new Error('unknown_step'); }, onError: (e) => errors.push(e.message) });
  await box.put(1, 'nope', { a: 1 });
  assert.deepEqual(errors, ['unknown_step']);
  assert.equal(box.status().pending, 0);
  assert.equal(box.status().offline, false);
});
