// États des étapes d'une dégustation normale, pour « Session en cours »
// (parcours.md §4). Pur : réponses + minutes depuis la bouche → lignes.
import { momentState } from './timeline.js';
import { hhmm } from './format.js';

const hasValue = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);

// Une étape « remplie » porte au moins une réponse (les marques internes ne comptent pas).
export function filled(data) {
  if (!data || data.skipped) return false;
  return Object.entries(data).some(([k, v]) => !k.startsWith('passage_') && k !== 'photo' && hasValue(v));
}

// Plus rien à attendre : le verdict est validé et la fin d'effet notée. Le serveur
// ferme alors la session ; l'écran de la fin s'en sert pour savoir où revenir.
export const isComplete = (answers) => answers?.verdict?.validated === true && filled(answers.end);

// Ce qui manque encore, pour prévenir avant « Terminer la session ».
// Une note sans « Valider » compte comme manquante : rien n'est parti dans Isley.
export function leftToDo(answers) {
  const a = answers || {};
  return [
    ['aspect', filled(a.aspect) || a.aspect?.photo === 'new'],
    ['nez', filled(a.nose_jar) || filled(a.nose_crumbled)],
    ['bouche', filled(a.mouth)], ['montée', filled(a.rise)], ['pic', filled(a.peak)], ['fin', filled(a.end)],
    ['verdict', a.verdict?.validated === true],
  ].filter(([, done]) => !done).map(([k]) => k);
}

const EFFECTS = [
  { k: 'rise', short: 'Montée', route: 'montee', cta: 'Noter la montée' },
  { k: 'peak', short: 'Pic', route: 'pic', cta: 'Noter le pic' },
  { k: 'end', short: 'Fin', route: 'fin', cta: 'Noter la fin' },
];

function laterText(k, min) {
  if (min === null) return 'après la bouche';
  if (k === 'rise') return `dans ${Math.max(1, Math.ceil(15 - min))} min`;
  if (k === 'peak') return `dans ${Math.max(1, Math.ceil(45 - min))} min`;
  return 'à la fin de l\u2019effet, ou demain matin';
}

export function stepRows(answers, minutes, mouthAt = null) {
  const a = answers || {};
  const min = minutes === null || minutes === undefined ? null : minutes;
  const rows = [{ k: 'contexte', label: 'Contexte', short: 'Contexte', route: null, st: 'done', s: 'fait' }];
  const simple = (k, label, route, doneText, isDone, isSkipped) => ({
    k, label, short: label, route,
    st: isDone ? 'done' : 'skip',
    s: isDone ? doneText : isSkipped ? 'passé · à remplir' : 'à remplir',
  });
  rows.push(simple('aspect', 'Aspect', 'aspect', a.aspect?.photo === 'new' ? 'fait · nouvelle photo' : 'fait',
    filled(a.aspect) || a.aspect?.photo === 'new', a.aspect?.skipped));
  const jar = filled(a.nose_jar), crumbled = filled(a.nose_crumbled);
  rows.push(simple('nez', 'Nez', 'nez', jar && crumbled ? 'bocal + effrité' : jar ? 'au bocal' : 'effrité',
    jar || crumbled, a.nose_jar?.skipped || a.nose_crumbled?.skipped));
  const mouthDone = filled(a.mouth);
  const start = mouthAt ? `${hhmm(mouthAt)} · départ du minuteur` : 'départ du minuteur';
  rows.push({ k: 'bouche', label: 'Bouche', short: 'Bouche', route: 'bouche',
    st: mouthDone ? 'done' : 'skip', s: mouthDone ? start : mouthAt ? `passée · ${start}` : 'à remplir' });

  const peakDone = filled(a.peak);
  for (const e of EFFECTS) {
    const row = { k: e.k, label: `Effet · ${e.short.toLowerCase()}`, short: e.short, route: e.route, cta: e.cta, eff: true };
    const done = filled(a[e.k]);
    if (done) { rows.push({ ...row, st: 'done', s: 'fait' }); continue; }
    if (min === null) { rows.push({ ...row, st: 'later', s: laterText(e.k, null) }); continue; }
    const st = momentState(e.k, min, { done: false, peakDone });
    if (st === 'skipped') rows.push({ ...row, st: 'skip', s: 'passée · le pic est noté' });
    else if (a[e.k]?.skipped && st !== 'later') rows.push({ ...row, st: 'skip', s: 'passé · à remplir' });
    else if (st === 'later') rows.push({ ...row, st, s: laterText(e.k, min) });
    else if (st === 'now') rows.push({ ...row, st, s: e.k === 'end' ? 'maintenant, ou demain matin' : 'maintenant' });
    else rows.push({ ...row, st, s: e.k === 'peak' ? `en retard de ${Math.floor(min - 45)} min · encore utile` : 'en retard · encore utile' });
  }
  const v = a.verdict && !a.verdict.skipped && a.verdict.rating != null;
  rows.push({ k: 'verdict', label: 'Verdict', short: 'Verdict', route: 'verdict', st: v ? 'done' : 'later',
    s: v ? 'validé' : 'quand tu veux, même avant la fin' });
  return rows;
}

// L'étape à faire maintenant (ou en retard), s'il y en a une.
// « Maintenant » passe avant « en retard » : à +41 min, c'est le pic, pas la montée oubliée.
export const actionRow = (rows) => rows.find((r) => r.eff && r.st === 'now') || rows.find((r) => r.eff && r.st === 'late') || null;

export function nextLabel(rows) {
  const a = actionRow(rows);
  if (a) return `${a.short.toLowerCase()} à noter maintenant`;
  const l = rows.find((r) => r.st === 'later' && r.eff);
  if (l && l.k === 'end') return 'fin à noter en fin d\u2019effet';
  return l ? `${l.short.toLowerCase()} ${l.s}` : 'verdict à donner';
}
