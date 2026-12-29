import { HttpError } from './errors.js';
import { isComplete } from '../public/lib/steps.js';

export const STEPS = ['aspect', 'nose_jar', 'nose_crumbled', 'mouth', 'rise', 'peak', 'end', 'verdict', 'raw_nose'];
const CONTEXT = ['method', 'vape_temp', 'dose', 'days_off', 'company', 'rated_by'];
const MAX_OPEN_MS = 24 * 3600 * 1000;

const iso = (d) => d.toISOString();
const parse = (row) => row && { ...row, blind_candidates: row.blind_candidates && JSON.parse(row.blind_candidates),
  blind_order: row.blind_order && JSON.parse(row.blind_order) };

function closeStale(db, now) {
  db.prepare('UPDATE sessions SET closed_at = ? WHERE closed_at IS NULL AND created_at < ?')
    .run(iso(now), iso(new Date(now - MAX_OPEN_MS)));
}

const sessionRow = (db, id) => parse(db.prepare('SELECT * FROM sessions WHERE id = ?').get(id));
const samplesOf = (db, sessionId) => db.prepare('SELECT * FROM samples WHERE session_id = ? ORDER BY id').all(sessionId);

export function getActiveSession(db, now) {
  closeStale(db, now);
  const row = parse(db.prepare('SELECT * FROM sessions WHERE closed_at IS NULL ORDER BY id DESC LIMIT 1').get());
  return row ? withCartons({ session: row, samples: samplesOf(db, row.id) }) : null;
}

function pickContext(input) {
  const out = {};
  for (const k of CONTEXT) if (input[k] !== undefined) out[k] = input[k];
  return out;
}

export function createSession(db, { mode, plants, context = {}, closePrevious = false, letters = null }, now) {
  if (!['normal', 'blind'].includes(mode)) throw new HttpError(400, 'bad_mode');
  if (mode === 'normal' && plants.length !== 1) throw new HttpError(400, 'one_harvest_required');
  if (mode === 'blind' && (plants.length !== 2 || plants[0].plant_id === plants[1].plant_id)) {
    throw new HttpError(400, 'two_harvests_required');
  }
  const active = getActiveSession(db, now);
  if (active && !closePrevious) throw new HttpError(409, 'active_session', { session_id: active.session.id });
  const tx = db.transaction(() => {
    if (active) db.prepare('UPDATE sessions SET closed_at = ? WHERE id = ?').run(iso(now), active.session.id);
    const ctx = pickContext(context);
    const createdAt = context.date ? iso(new Date(context.date)) : iso(now);
    const cols = ['mode', 'created_at', ...Object.keys(ctx)];
    const vals = [mode, createdAt, ...Object.values(ctx)];
    if (mode === 'blind') {
      cols.push('blind_candidates', 'blind_order');
      vals.push(JSON.stringify(plants), JSON.stringify(['A', 'B', 'B', 'A']));
    }
    const sid = db.prepare(`INSERT INTO sessions (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...vals).lastInsertRowid;
    const ins = db.prepare(`INSERT INTO samples (session_id, letter, plant_id, plant_name, strain_name, harvested_at, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)`);
    if (mode === 'blind') {
      for (const l of letters || ['A', 'B']) ins.run(sid, l, null, null, null, null, null);
    } else {
      const p = plants[0];
      ins.run(sid, null, p.plant_id, p.name, p.strain, p.harvested_at, p.photo_url);
    }
    return sid;
  });
  const sid = tx();
  return withCartons({ session: sessionRow(db, sid), samples: samplesOf(db, sid) });
}

// Initiales à écrire dans le carton. Deux variétés homonymes (les deux Old
// School Mango Haze) reçoivent l'initiale suivie de ce qui les distingue.
export function blindInitials(nameA, nameB) {
  const first = (n) => (n.match(/[A-Za-zÀ-ÿ0-9]/) || ['?'])[0].toUpperCase();
  const [a, b] = [first(nameA), first(nameB)];
  if (a !== b) return [a, b];
  const ta = nameA.split(/\s+/), tb = nameB.split(/\s+/);
  const i = ta.findIndex((t, k) => t !== tb[k]);
  if (i < 0) return [`${a}1`, `${b}2`];
  const tag = (t) => (t && (t.match(/\d+/) || [t.replace(/[^A-Za-zÀ-ÿ]/g, '')[0]?.toUpperCase()])[0]) || '';
  const [xa, xb] = [tag(ta[i]), tag(tb[i])];
  return xa && xb && xa !== xb ? [a + xa, b + xb] : [`${a}1`, `${b}2`];
}

function withCartons(data) {
  const c = data.session.blind_candidates;
  if (data.session.mode === 'blind' && c) {
    const init = blindInitials(c[0].name, c[1].name);
    data.cartons = c.map((p, i) => ({ plant_id: p.plant_id, name: p.name, initial: init[i] }));
  }
  return data;
}

export function revealBlind(db, sessionId, { A }, now) {
  const s = sessionRow(db, sessionId);
  if (!s || s.mode !== 'blind') throw new HttpError(404, 'blind_session_not_found');
  const c = s.blind_candidates;
  const ia = c.findIndex((p) => p.plant_id === Number(A));
  if (ia < 0) throw new HttpError(400, 'not_a_candidate');
  const byLetter = { A: c[ia], B: c[1 - ia] };
  const upd = db.prepare(`UPDATE samples SET plant_id = ?, plant_name = ?, strain_name = ?, harvested_at = ?, photo_url = ?
    WHERE session_id = ? AND letter = ?`);
  db.transaction(() => {
    for (const [l, p] of Object.entries(byLetter)) upd.run(p.plant_id, p.name, p.strain, p.harvested_at, p.photo_url, sessionId, l);
    db.prepare('UPDATE sessions SET revealed_at = ? WHERE id = ?').run(iso(now), sessionId);
  })();
  return sessionRow(db, sessionId);
}

// En face de chaque lettre : les notes à l'aveugle, et la dernière
// dégustation normale de la même récolte (notée par moi), aspect compris.
export function confrontation(db, sessionId) {
  const s = sessionRow(db, sessionId);
  if (!s || s.mode !== 'blind') throw new HttpError(404, 'blind_session_not_found');
  const samples = samplesOf(db, sessionId).map((x) => {
    const own = getSample(db, x.id);
    const ref = x.plant_id && db.prepare(`SELECT samples.id FROM samples JOIN sessions ON sessions.id = samples.session_id
      WHERE samples.plant_id = ? AND sessions.mode = 'normal' AND sessions.rated_by = 'moi'
      ORDER BY sessions.created_at DESC, samples.id DESC LIMIT 1`).get(x.plant_id);
    const reference = ref ? getSample(db, ref.id) : null;
    return { letter: x.letter, sample: own.sample, answers: own.answers,
      reference: reference && { sample: reference.sample, session: reference.session, answers: reference.answers } };
  });
  return { session: s, preference: s.blind_preference, revealed: Boolean(s.revealed_at), samples };
}

export function updateSession(db, id, patch, now) {
  const s = sessionRow(db, id);
  if (!s) throw new HttpError(404, 'session_not_found');
  const ctx = pickContext(patch);
  if (patch.blind_preference !== undefined) {
    if (!['A', 'B', 'egalite', null].includes(patch.blind_preference)) throw new HttpError(400, 'bad_preference');
    ctx.blind_preference = patch.blind_preference;
  }
  if (patch.closed) ctx.closed_at = iso(now);
  const keys = Object.keys(ctx);
  if (keys.length) db.prepare(`UPDATE sessions SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(ctx), id);
  return sessionRow(db, id);
}

function sampleRow(db, id) {
  const s = db.prepare('SELECT * FROM samples WHERE id = ?').get(id);
  if (!s) throw new HttpError(404, 'sample_not_found');
  return s;
}

function startTimer(db, sample, now) {
  db.prepare('UPDATE sessions SET mouth_at = ? WHERE id = ? AND mouth_at IS NULL').run(iso(now), sample.session_id);
}

function readAnswer(db, sampleId, step) {
  const row = db.prepare('SELECT data FROM answers WHERE sample_id = ? AND step = ?').get(sampleId, step);
  return row ? JSON.parse(row.data) : {};
}

function writeAnswer(db, sampleId, step, data, now) {
  db.prepare(`INSERT INTO answers (sample_id, step, data, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(sample_id, step) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
    .run(sampleId, step, JSON.stringify(data), iso(now));
}

// Verdict validé et fin notée, dans n'importe quel ordre : la dégustation est finie.
function closeIfComplete(db, sample, now) {
  const answers = { verdict: readAnswer(db, sample.id, 'verdict'), end: readAnswer(db, sample.id, 'end') };
  if (!isComplete(answers)) return;
  db.prepare("UPDATE sessions SET closed_at = ? WHERE id = ? AND closed_at IS NULL AND mode = 'normal'").run(iso(now), sample.session_id);
}

export function saveStep(db, sampleId, step, partial, now) {
  if (!STEPS.includes(step)) throw new HttpError(400, 'unknown_step', { step });
  const sample = sampleRow(db, sampleId);
  const data = { ...readAnswer(db, sampleId, step), ...partial };
  delete data.skipped;
  writeAnswer(db, sampleId, step, data, now);
  if (step === 'mouth') startTimer(db, sample, now);
  if (step === 'end' || step === 'verdict') closeIfComplete(db, sample, now);
  return { step, data };
}

export function skipStep(db, sampleId, step, now) {
  if (!STEPS.includes(step)) throw new HttpError(400, 'unknown_step', { step });
  const sample = sampleRow(db, sampleId);
  const data = { ...readAnswer(db, sampleId, step), skipped: true };
  writeAnswer(db, sampleId, step, data, now);
  if (step === 'mouth') startTimer(db, sample, now);
  return { step, data };
}

export function getSample(db, id) {
  const sample = sampleRow(db, id);
  const answers = {};
  for (const r of db.prepare('SELECT step, data, updated_at FROM answers WHERE sample_id = ?').all(id)) {
    answers[r.step] = JSON.parse(r.data);
  }
  return { sample, session: sessionRow(db, sample.session_id), answers };
}

export function setPhoto(db, id, photoUrl) {
  sampleRow(db, id);
  db.prepare('UPDATE samples SET photo_url = ? WHERE id = ?').run(photoUrl, id);
  return sampleRow(db, id);
}
