import { openDb } from '../src/db.js';
import { createIsley } from '../src/isley.js';
import { createFakeIsley } from '../src/fake-isley.js';
import { createApp } from '../src/app.js';

export const NOW = new Date('2026-12-28T20:00:00Z');

// Une app complète sur une base en mémoire et un faux Isley ; `clock.now`
// se déplace pour simuler le temps qui passe.
export function makeApp(state = {}, { publicUrl = 'https://jw.test' } = {}) {
  const fake = createFakeIsley(state);
  const isley = createIsley({ baseUrl: 'http://isley.test', key: 'k', fetch: fake.fetch });
  const db = openDb(':memory:');
  const clock = { now: new Date(NOW) };
  const app = createApp({ db, isley, now: () => new Date(clock.now), publicUrl, isleyBaseUrl: 'http://isley.test', fetch: fake.fetch });
  return { app, db, fake, clock };
}
