import { getSample, getActiveSession } from './sessions.js';
import { aromaCounts, topAromas } from './report.js';

// Les dégustations qui comptent pour Matthis : normales, notées par lui.
function mine(db) {
  const ids = db.prepare(`SELECT samples.id FROM samples JOIN sessions ON sessions.id = samples.session_id
    WHERE sessions.mode = 'normal' AND sessions.rated_by = 'moi' ORDER BY sessions.created_at DESC, samples.id DESC`).all();
  return ids.map((r) => getSample(db, r.id));
}

function card({ sample, session, answers }) {
  return {
    sample_id: sample.id, plant_id: sample.plant_id, name: sample.plant_name, photo_url: sample.photo_url,
    rating: answers.verdict?.rating ?? null, word: answers.verdict?.word ?? null,
    aromas: topAromas(answers), date: session.created_at, isley_status: sample.isley_status,
  };
}

function hallOfFame(tastings) {
  const best = new Map();
  for (const t of tastings) {
    const c = card(t);
    if (c.rating == null) continue;
    const prev = best.get(c.plant_id);
    if (!prev || c.rating > prev.rating) best.set(c.plant_id, c);
  }
  if (best.size < 2) return null;
  return [...best.values()].sort((a, b) => b.rating - a.rating || b.date.localeCompare(a.date)).slice(0, 3);
}

function palate(tastings) {
  const rated = tastings.filter((t) => t.answers.verdict?.rating != null);
  if (rated.length < 3) return null;
  const liked = rated.filter((t) => t.answers.verdict.rating >= 4 && Number.isInteger(t.answers.peak?.tete_corps));
  const mean = liked.length ? liked.reduce((n, t) => n + t.answers.peak.tete_corps, 0) / liked.length : null;
  const label = mean == null ? null : mean < 2.5 ? 'Plutôt tête' : mean > 3.5 ? 'Plutôt corps' : 'Entre les deux';
  return { aromas: aromaCounts(rated.map((t) => t.answers)).slice(0, 3), body_mean: mean, label };
}

export function homeData(db, now) {
  const tastings = mine(db);
  return {
    active: getActiveSession(db, now),
    recent: tastings.slice(0, 3).map(card),
    hall_of_fame: hallOfFame(tastings),
    palate: palate(tastings),
  };
}
