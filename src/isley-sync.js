import { buildReport } from './report.js';
import { getSample } from './sessions.js';

// Étapes dont une modification met à jour un report déjà envoyé.
export const SYNC_STEPS = ['verdict', 'peak', 'end', 'nose_jar', 'nose_crumbled', 'mouth'];

const chains = new WeakMap();

function setStatus(db, id, status, error = null, reportId = undefined, now = new Date()) {
  if (reportId !== undefined) db.prepare('UPDATE samples SET isley_report_id = ? WHERE id = ?').run(reportId, id);
  db.prepare('UPDATE samples SET isley_status = ?, isley_error = ?, isley_synced_at = ? WHERE id = ?')
    .run(status, error, now.toISOString(), id);
}

// Isley injoignable ou momentanément indisponible : on réessaiera.
const transient = (e) => e.status === 0 || e.status === 408 || e.status === 429 || e.status >= 500;

async function doSync({ db, isley, publicUrl, now }, id) {
  const data = getSample(db, id);
  try {
    const criteria = data.answers.peak ? await isley.listCriteria() : [];
    const body = buildReport(data, criteria, publicUrl);
    if (!body) return data.sample.isley_status;
    if (data.sample.isley_report_id) {
      await isley.updateReport(data.sample.isley_report_id, body);
      setStatus(db, id, 'sent', null, undefined, now());
    } else {
      const r = await isley.createReport(data.sample.plant_id, body, `judgeweed-sample-${id}`);
      setStatus(db, id, 'sent', null, r.id, now());
    }
    return 'sent';
  } catch (e) {
    if (e.status === undefined) throw e;
    if (transient(e)) { setStatus(db, id, 'pending', `${e.code} : ${e.message}`, undefined, now()); return 'pending'; }
    setStatus(db, id, 'error', `${e.code} : ${e.message}`, undefined, now());
    return 'error';
  }
}

// Une synchro à la fois par échantillon : deux saisies rapprochées ne
// déclenchent jamais deux créations concurrentes.
export function syncSample(ctx, id) {
  let perSample = chains.get(ctx);
  if (!perSample) chains.set(ctx, (perSample = new Map()));
  const prev = perSample.get(id) || Promise.resolve();
  // Un échec précédent ne doit jamais bloquer la synchro suivante.
  const next = prev.catch(() => {}).then(() => doSync(ctx, id));
  perSample.set(id, next);
  return next;
}

// Lancée sans attendre la réponse HTTP ; `ctx.syncs` permet aux tests d'attendre.
export function syncInBackground(ctx, id) {
  const p = syncSample(ctx, id).catch((e) => console.error('synchro Isley', id, e)).finally(() => ctx.syncs.delete(p));
  ctx.syncs.add(p);
}

export function shouldSync(sample, step, data) {
  if (!SYNC_STEPS.includes(step)) return false;
  if (sample.isley_report_id) return true;
  // Le report n'est créé qu'à la validation du verdict, pas au premier toucher d'étoile.
  return step === 'verdict' && data.validated === true;
}

export async function retryPending(ctx) {
  const ids = ctx.db.prepare("SELECT id FROM samples WHERE isley_status = 'pending'").all().map((r) => r.id);
  for (const id of ids) await syncSample(ctx, id);
}
