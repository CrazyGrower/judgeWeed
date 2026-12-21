import { getCatalog } from './catalog.js';

const NOSE_AND_MOUTH = ['nose_jar', 'nose_crumbled', 'mouth'];

// Ordre du catalogue : une famille se range juste avant sa première précision.
function catalogOrder() {
  const order = new Map();
  let i = 0;
  for (const f of getCatalog().aromas) {
    order.set(`f:${f.id}`, { rank: i++, label: f.label });
    for (const it of f.items) order.set(`i:${it.id}`, { rank: i++, label: it.label, family: f.id });
  }
  return order;
}

// Compte les arômes de plusieurs dégustations (nez au bocal, effrité, bouche).
// Une famille cochée sans précision compte sous le nom de la famille.
export function aromaCounts(answersList) {
  const order = catalogOrder();
  const counts = new Map();
  const add = (key) => counts.set(key, (counts.get(key) || 0) + 1);
  for (const answers of answersList) {
    for (const step of NOSE_AND_MOUTH) {
      const a = answers[step];
      if (!a) continue;
      const items = a.items || [];
      for (const it of items) if (order.has(`i:${it}`)) add(`i:${it}`);
      for (const f of a.families || []) {
        const precise = items.some((it) => order.get(`i:${it}`)?.family === f);
        if (!precise && order.has(`f:${f}`)) add(`f:${f}`);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || order.get(a[0]).rank - order.get(b[0]).rank)
    .map(([k, count]) => ({ label: order.get(k).label, count }));
}

export function topAromas(answers, n = 3) {
  return aromaCounts([answers]).slice(0, n).map((a) => a.label);
}

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const valid = (v) => Number.isInteger(v) && v >= 1 && v <= 5;

// Curseurs de l'app : 1 = tête / clarté, 5 = corps / brouillard. Les critères
// Isley de Matthis mettent l'énergie et la clarté en haut : on inverse.
const MAPPING = [
  ['energie', (p) => valid(p.tete_corps) && 6 - p.tete_corps],
  ['clarte', (p) => valid(p.clarte_brouillard) && 6 - p.clarte_brouillard],
  ['puissance', (p) => valid(p.puissance) && p.puissance],
];

function scoresFor(peak, criteria) {
  const scores = [];
  for (const [prefix, value] of MAPPING) {
    const c = criteria.find((x) => x.active && norm(x.name).startsWith(prefix));
    const v = value(peak);
    if (c && v) scores.push({ criterion_id: c.id, value: v });
  }
  return scores;
}

const parisDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(iso));

export function buildReport({ sample, session, answers }, criteria, publicUrl) {
  const rating = answers.verdict?.rating;
  if (session.mode !== 'normal' || session.rated_by !== 'moi' || !valid(rating) || answers.verdict.validated !== true) return null;
  const method = getCatalog().methods.find((m) => m.id === session.method);
  const parts = [];
  if (answers.verdict.word) parts.push(answers.verdict.word);
  const aromas = topAromas(answers);
  if (aromas.length) parts.push(`Arômes : ${aromas.join(', ')}`);
  if (publicUrl) parts.push(`Fiche : ${publicUrl.replace(/\/$/, '')}/#fiche/${sample.id}`);
  const body = { report_date: parisDay(session.created_at), consumption_method: method ? method.label : '', rating, description: parts.join(' — ') };
  if (answers.peak) {
    const scores = scoresFor(answers.peak, criteria);
    if (scores.length) body.scores = scores;
  }
  return body;
}
