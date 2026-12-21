import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';

test('openDb crée les tables sessions, samples et answers', () => {
  const db = openDb(':memory:');
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  for (const t of ['sessions', 'samples', 'answers']) assert.ok(names.includes(t), `table ${t} absente`);
});

test('un échantillon démarre avec isley_status none et rated_by moi', () => {
  const db = openDb(':memory:');
  const s = db.prepare("INSERT INTO sessions (mode, created_at) VALUES ('normal', '2026-12-28T20:00:00Z')").run();
  db.prepare('INSERT INTO samples (session_id, plant_name) VALUES (?, ?)').run(s.lastInsertRowid, 'MWHS #1');
  assert.equal(db.prepare('SELECT rated_by FROM sessions').get().rated_by, 'moi');
  assert.equal(db.prepare('SELECT isley_status FROM samples').get().isley_status, 'none');
});

test('le mode de session est contraint à normal ou blind', () => {
  const db = openDb(':memory:');
  assert.throws(() => db.prepare("INSERT INTO sessions (mode, created_at) VALUES ('autre', 'x')").run());
});
