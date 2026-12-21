import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { openDb } from './src/db.js';
import { createIsley } from './src/isley.js';
import { createFakeIsley } from './src/fake-isley.js';
import { createApp } from './src/app.js';
import { retryPending } from './src/isley-sync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'judgeweed.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

let isleyBaseUrl = process.env.ISLEY_URL;
let fetchImpl = globalThis.fetch;
if (process.env.ISLEY_FAKE === '1') {
  const fake = createFakeIsley({ down: process.env.ISLEY_FAKE_DOWN === '1' });
  isleyBaseUrl = 'http://faux-isley';
  fetchImpl = fake.fetch;
  console.log('judgeWeed : faux Isley en mémoire (ISLEY_FAKE=1)');
} else if (!isleyBaseUrl || !process.env.ISLEY_KEY) {
  console.error('judgeWeed : ISLEY_URL et ISLEY_KEY sont requis (ou ISLEY_FAKE=1 pour un faux Isley local).');
  process.exit(1);
}

const db = openDb(DB_PATH);
const isley = createIsley({ baseUrl: isleyBaseUrl, key: process.env.ISLEY_KEY || 'faux', fetch: fetchImpl });
const app = createApp({ db, isley, publicUrl: process.env.PUBLIC_URL || '', isleyBaseUrl, fetch: fetchImpl });
const PORT = process.env.PORT || 3000;
// Les envois en attente (Isley injoignable) sont rejoués toutes les 10 min.
setInterval(() => retryPending(app.locals.ctx).catch((e) => console.error('reprise Isley', e)), 10 * 60 * 1000);
app.listen(PORT, () => console.log(`judgeWeed sur http://localhost:${PORT}`));
