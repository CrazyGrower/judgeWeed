// Outils partagés par les écrans.
import { get, post, settled } from '../lib/api.js';
import { toggleFamily, toggleItem, setOpen, toAnswer } from '../lib/picker.js';
import { A, esc, ico, use } from '../lib/ui.js';
import { mmss, cap } from '../lib/format.js';

export const loadSample = (id) => get(`/api/samples/${Number(id)}`);
export const isOpen = (session) => Boolean(session && !session.closed_at);
// Le minuteur de l'en-tête apparaît dès que la bouche est passée.
export const showTimer = (session) => Boolean(session && session.mouth_at && !session.closed_at);

// Après une étape : la session si elle tourne, la fiche si elle est close (correction).
export function nextFor(session, sampleId, beforeMouth) {
  if (!isOpen(session)) return `#fiche/${sampleId}`;
  return session.mouth_at ? '#session' : beforeMouth;
}

export const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
export const same = (cur, v) => (cur === v ? null : v);

export function debounced(fn, ms = 500) {
  let t = null, last = null;
  const d = (...args) => { last = args; clearTimeout(t); t = setTimeout(() => { t = null; fn(...last); }, ms); };
  d.flush = () => { if (t) { clearTimeout(t); t = null; fn(...last); } };
  return d;
}

// Actions du sélecteur en deux temps : une famille cochée mais repliée se rouvre,
// une famille dépliée qu'on touche à nouveau se décoche (parcours.md §5).
export function pickerActions(app, pickers, persist) {
  return {
    fam: (v) => {
      const [key, fid] = v.split('|');
      const s = pickers[key];
      pickers[key] = s.checked.includes(fid) && s.open !== fid ? setOpen(s, fid) : toggleFamily(s, fid);
      persist(key, toAnswer(pickers[key]));
      app.render();
    },
    famitem: (v) => {
      const [key, fid, iid] = v.split('|');
      pickers[key] = toggleItem(pickers[key], fid, iid);
      persist(key, toAnswer(pickers[key]));
      app.render();
    },
    famclose: (key) => { pickers[key] = { ...pickers[key], open: null }; app.render(); },
  };
}

// Libellés du catalogue, par identifiant.
export function labels(catalog) {
  const m = new Map();
  for (const g of catalog.aspect) for (const i of g.items) m.set(`aspect:${i.id}`, cap(i.label));
  for (const d of catalog.defects) m.set(`aspect:${d.id}`, cap(d.label));
  for (const f of catalog.aromas) { m.set(`aroma:${f.id}`, f.label); for (const i of f.items) m.set(`aroma:${i.id}`, i.label); }
  for (const f of catalog.effects) { m.set(`effect:${f.id}`, f.label); for (const i of f.items) m.set(`effect:${i.id}`, cap(i.label)); }
  for (const x of catalog.methods) m.set(`method:${x.id}`, x.label);
  return (kind, id) => m.get(`${kind}:${id}`) || id;
}

// Familles avec leurs précisions : [{ family, items[] }] dans l'ordre du catalogue.
export function familyGroups(families, answer) {
  if (!answer) return [];
  const checked = answer.families || [], items = answer.items || [];
  return families.filter((f) => checked.includes(f.id) || f.items.some((i) => items.includes(i.id)))
    .map((f) => ({ family: f, items: f.items.filter((i) => items.includes(i.id)) }));
}
// « Agrumes, Crémeux/vanille, Funk » : les précisions, ou la famille seule.
export const aromaWords = (families, answer) => familyGroups(families, answer)
  .flatMap((g) => (g.items.length ? g.items.map((i) => i.label) : [g.family.label]));

export const methodText = (catalog, session) => {
  const m = catalog.methods.find((x) => x.id === session.method);
  if (!m) return null;
  return m.id === 'vapo' && session.vape_temp ? `${m.label} ${session.vape_temp} °C` : m.label;
};

// Feuille « une session est en cours » : la clore et commencer, ou y retourner.
export function activeSheet(app, active, onCloseAndNew) {
  const s = active.session;
  const blind = s.mode === 'blind';
  const name = blind ? 'Session à l\u2019aveugle' : esc(active.samples[0].plant_name);
  const since = s.mouth_at ? ` · ${mmss((Date.now() - new Date(s.mouth_at)) / 1000)} depuis la bouche` : '';
  app.sheet(`<div class="sheet" data-a="closeSheet"><div class="in" data-a="noop">
    <h3>Une session est en cours</h3><p>${name}${since}. Une seule session à la fois : la clore garde tout ce qui est déjà noté.</p>
    <div class="col2"><button class="btn p" ${A('closeAndNew')}>La clore et commencer</button>
    <button class="btn s txt" ${A('go', blind ? '#passages' : '#session')}>Y retourner</button></div></div></div>`,
  { closeAndNew: () => { app.sheet(null); onCloseAndNew(); } });
}

// Création d'une session ; 409 → feuille, puis nouvel envoi avec close_previous.
export async function createSession(app, body, onCreated) {
  try {
    const r = await post('/api/sessions', { ...body, close_previous: Boolean(app.closePrevious) });
    app.closePrevious = false;
    app.setActive(r);
    onCreated(r);
  } catch (e) {
    if (e.status === 409 && e.data && e.data.error === 'active_session') {
      const active = await get('/api/sessions/active');
      if (!active) return createSession(app, body, onCreated);
      activeSheet(app, active, () => { app.closePrevious = true; createSession(app, body, onCreated); });
    } else if (e.data && e.data.error === 'isley_unreachable') {
      app.toast('Isley injoignable : impossible de lire la récolte. Réessaie dans un instant.');
    } else {
      app.toast('Pas de réseau : la dégustation n\u2019a pas pu commencer.');
    }
  }
}

// « Passer » : marque l'étape passée côté serveur, puis continue.
export async function skipStep(app, sampleId, step) {
  await settled();
  try {
    await post(`/api/samples/${sampleId}/steps/${step}/skip`);
    return true;
  } catch {
    app.toast('Pas de réseau : l\u2019étape n\u2019a pas pu être passée.');
    return false;
  }
}



