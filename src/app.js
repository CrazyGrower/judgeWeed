import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { IsleyError } from './isley.js';
import { createHarvestService } from './harvests.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

// Erreur de saisie côté client : 4xx avec un code lisible par le front.
export class HttpError extends Error {
  constructor(status, code, extra = {}) { super(code); this.status = status; this.code = code; this.extra = extra; }
}

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function createApp({ db, isley, now = () => new Date(), publicUrl = '', isleyBaseUrl = '', fetch = globalThis.fetch }) {
  const app = express();
  app.use(express.json());
  const harvests = createHarvestService(isley, now);
  const ctx = { db, isley, now, publicUrl, isleyBaseUrl, fetch, harvests };
  app.locals.ctx = ctx;

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.get('/api/harvests', wrap(async (req, res) => res.json(await harvests.list())));

  app.use(express.static(PUBLIC));
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, ...err.extra });
    if (err instanceof IsleyError && err.status === 0) return res.status(503).json({ error: 'isley_unreachable' });
    if (err instanceof IsleyError) return res.status(502).json({ error: 'isley_error', code: err.code, message: err.message });
    console.error(err);
    res.status(500).json({ error: 'internal' });
  });
  return app;
}
