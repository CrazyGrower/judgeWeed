import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { IsleyError } from './isley.js';
import { createHarvestService, HEAD_PHOTO } from './harvests.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

import { HttpError } from './errors.js';
import * as sessions from './sessions.js';
import { syncSample, syncInBackground, shouldSync } from './isley-sync.js';
import { homeData } from './home.js';
import { getCatalog } from './catalog.js';

export { HttpError };

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function createApp({ db, isley, now = () => new Date(), publicUrl = '', isleyBaseUrl = '', fetch = globalThis.fetch }) {
  const app = express();
  app.use(express.json());
  const harvests = createHarvestService(isley, now);
  const ctx = { db, isley, now, publicUrl, isleyBaseUrl, fetch, harvests, syncs: new Set() };
  app.locals.ctx = ctx;

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.get('/api/catalog', (req, res) => res.json(getCatalog()));
  app.get('/api/home', (req, res) => {
    // Chaque ouverture de l'accueil rejoue les envois Isley en attente.
    for (const { id } of db.prepare("SELECT id FROM samples WHERE isley_status = 'pending'").all()) syncInBackground(ctx, id);
    res.json(homeData(db, now()));
  });
  app.get('/api/harvests', wrap(async (req, res) => res.json(await harvests.list())));

  app.post('/api/sessions', wrap(async (req, res) => {
    const { mode = 'normal', plant_ids = [], context = {}, close_previous = false } = req.body || {};
    const all = await harvests.list();
    const plants = plant_ids.map((id) => {
      const h = all.find((x) => x.plant_id === Number(id));
      if (!h) throw new HttpError(400, 'unknown_plant', { plant_id: id });
      return h;
    });
    res.status(201).json(sessions.createSession(db, { mode, plants, context, closePrevious: close_previous }, now()));
  }));
  app.get('/api/sessions/active', (req, res) => {
    const active = sessions.getActiveSession(db, now());
    if (!active) return res.status(204).end();
    res.json(active);
  });
  app.post('/api/sessions/:id/reveal', (req, res) => res.json(sessions.revealBlind(db, Number(req.params.id), req.body || {}, now())));
  app.get('/api/sessions/:id/confrontation', (req, res) => res.json(sessions.confrontation(db, Number(req.params.id))));
  app.patch('/api/sessions/:id', (req, res) => res.json(sessions.updateSession(db, Number(req.params.id), req.body || {}, now())));
  app.put('/api/samples/:id/steps/:step', (req, res) => {
    const id = Number(req.params.id);
    const saved = sessions.saveStep(db, id, req.params.step, req.body || {}, now());
    const { sample } = sessions.getSample(db, id);
    if (shouldSync(sample, req.params.step, saved.data)) syncInBackground(ctx, id);
    res.json(saved);
  });
  app.post('/api/samples/:id/isley-retry', wrap(async (req, res) => {
    const id = Number(req.params.id);
    sessions.getSample(db, id);
    await syncSample(ctx, id);
    res.json(sessions.getSample(db, id).sample);
  }));
  app.post('/api/samples/:id/steps/:step/skip', (req, res) =>
    res.json(sessions.skipStep(db, Number(req.params.id), req.params.step, now())));
  app.get('/api/samples/:id', (req, res) => res.json(sessions.getSample(db, Number(req.params.id))));

  // Photo de la tête : envoyée à Isley, qui reste le seul endroit où vivent les photos.
  app.post('/api/samples/:id/photo', express.raw({ type: 'image/*', limit: '20mb' }), wrap(async (req, res) => {
    const id = Number(req.params.id);
    const { sample } = sessions.getSample(db, id);
    if (!sample.plant_id) throw new HttpError(409, 'not_revealed');
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, 'empty_image');
    const img = await isley.uploadImage(sample.plant_id, req.body, req.get('content-type'), HEAD_PHOTO);
    harvests.invalidate();
    res.json(sessions.setPhoto(db, id, img.url.replace(/^\/uploads\//, '/isley-uploads/')));
  }));
  app.put('/api/samples/:id/photo', wrap(async (req, res) => {
    const id = Number(req.params.id);
    const { sample } = sessions.getSample(db, id);
    if (!sample.plant_id) throw new HttpError(409, 'not_revealed');
    const h = (await harvests.list()).find((x) => x.plant_id === sample.plant_id);
    res.json(sessions.setPhoto(db, id, h ? h.photo_url : sample.photo_url));
  }));

  // Le téléphone ne parle jamais à Isley : ses photos passent par ici.
  app.get(/^\/isley-uploads\/(.+)$/, wrap(async (req, res) => {
    const rel = req.params[0];
    // Uniquement des chemins de fichier simples : ni `..`, ni `\`, ni `?`, ni `%`.
    if (!/^[A-Za-z0-9._\/-]+$/.test(rel) || rel.split('/').includes('..')) throw new HttpError(400, 'bad_path');
    let r;
    try {
      r = await ctx.fetch(`${isleyBaseUrl.replace(/\/$/, '')}/uploads/${rel}`, { signal: AbortSignal.timeout(8000) });
    } catch {
      return res.status(503).end();
    }
    if (!r.ok) return res.status(r.status === 404 ? 404 : 502).end();
    const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    // Jamais de SVG ni de HTML servi sous l'origine de judgeWeed.
    if (!/^image\/(jpeg|png|webp|gif|heic|heif|avif)$/.test(type)) return res.status(415).end();
    res.set('content-type', type);
    res.set('x-content-type-options', 'nosniff');
    res.set('cache-control', 'private, max-age=86400');
    res.send(Buffer.from(await r.arrayBuffer()));
  }));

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
