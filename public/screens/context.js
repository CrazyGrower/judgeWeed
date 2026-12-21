// Contexte : la récolte (obligatoire), la méthode, les jours sans fumer, la compagnie.
import { get } from '../lib/api.js';
import { A, esc, head, h2, seg, stepper, acts, photo, hasPhoto } from '../lib/ui.js';
import { dayTime, localInput } from '../lib/format.js';
import { createSession, same } from './common.js';

export default async function context(app) {
  let harvests = null, failed = false;
  try {
    harvests = await get('/api/harvests');
  } catch {
    failed = true;
  }
  const st = { plant_id: null, method: null, vape_temp: 190, days_off: null, company: null, dose: null, rated_by: '', date: localInput(new Date()), busy: false };
  const C = app.catalog;
  const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

  const list = () => (failed
    ? `<div class="card err-card"><b>Isley injoignable</b><span>La liste des récoltes vient d'Isley. Vérifie qu'il tourne, puis réessaie.</span><button class="retry" ${A('retry')}>Réessayer</button></div>`
    : !harvests.length ? '<div class="card empty">Aucune récolte dans Isley (plants en séchage, affinage ou terminés).</div>'
      : `<div class="card">${harvests.map((h) => `<button class="hv ${st.plant_id === h.plant_id ? 'on' : ''}" ${A('harvest', h.plant_id)}>
      <span class="pth ${hasPhoto(h.photo_url) ? '' : 'draw'}">${photo(h.photo_url, h.name, 24)}</span>
      <span class="pn"><b>${esc(h.name)}</b><i>${h.harvested_at ? `récoltée le ${ddmm(h.harvested_at)} · <b style="font-size:15px;color:var(--sapin);font-weight:600">${h.cure_days} j d'affinage</b>` : 'date de récolte inconnue'}</i></span>
      <span class="rd"></span></button>`).join('')}</div><p class="note">Lues dans Isley : plants en séchage, en affinage ou terminés.</p>`);

  function body(withContext) {
    const context = { date: new Date(st.date || Date.now()).toISOString() };
    if (withContext) {
      if (st.method) context.method = st.method;
      if (st.method === 'vapo') context.vape_temp = st.vape_temp;
      if (st.days_off != null) context.days_off = st.days_off;
      if (st.company) context.company = st.company;
      if (st.dose != null) context.dose = String(st.dose);
    }
    const by = st.rated_by.trim();
    if (by) context.rated_by = by.toLowerCase() === 'moi' ? 'moi' : by;
    return { mode: 'normal', plant_ids: [st.plant_id], context };
  }
  const start = (withContext) => {
    if (!st.plant_id || st.busy) return;
    st.busy = true;
    createSession(app, body(withContext), (r) => app.go(`#aspect/${r.samples[0].id}`)).finally(() => { st.busy = false; });
  };
  const step = (k, v, min = 0) => { st[k] = st[k] === null ? (v > 0 ? 1 : 0) : Math.max(min, st[k] + v); app.render(); };

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: 'Nouvelle dégustation · 1/8', title: 'Contexte', sub: `<span>${dayTime(new Date().toISOString())}</span>`, back: '#accueil' })}
      ${h2('Quelle récolte ?', '<span class="req">obligatoire</span>')}
      <div class="sec">${list()}</div>
      ${h2('Méthode')}
      <div class="sec">${seg('method', st.method, C.methods.map((m) => [m.id, m.label]))}
        ${st.method === 'vapo' ? `<div class="stepper" style="margin-top:8px"><button ${A('temp', -5)} aria-label="moins chaud">−</button><b>${st.vape_temp} <small>°C</small></b><button ${A('temp', 5)} aria-label="plus chaud">+</button></div>` : ''}</div>
      <div class="sec f2">
        <div>${h2('Jours sans fumer')}${stepper('days', st.days_off === null ? '—' : `${st.days_off} <small>j</small>`)}</div>
        <div>${h2('Avec')}${seg('company', st.company, [['seul', 'Seul'], ['accompagne', 'Accomp.']])}</div>
      </div>
      <details class="more" data-k="plus"><summary>Plus : dose, noté par, date</summary><div class="in">
        <div><span>Dose (bouffées)</span>${stepper('dose', st.dose === null ? '—' : st.dose)}</div>
        <label>Noté par<input class="field" data-in="by" value="${esc(st.rated_by)}" placeholder="moi (par défaut) ou un prénom" autocomplete="off"></label>
        <label>Date et heure <span style="color:var(--sapin)">· obligatoire, maintenant par défaut</span><input class="field" type="datetime-local" data-in="date" value="${esc(st.date)}"></label>
      </div></details>
    </div>${acts({ a: 'start', label: 'Commencer', disabled: !st.plant_id }, { a: 'startbare', disabled: !st.plant_id })}`,
    actions: {
      harvest: (v) => { st.plant_id = Number(v); app.render(); },
      method: (v) => { st.method = same(st.method, v); app.render(); },
      company: (v) => { st.company = same(st.company, v); app.render(); },
      temp: (v) => { st.vape_temp = Math.min(230, Math.max(150, st.vape_temp + Number(v))); app.render(); },
      days: (v) => step('days_off', Number(v)),
      dose: (v) => step('dose', Number(v)),
      start: () => start(true),
      startbare: () => start(false),
      retry: () => app.go('#contexte'),
    },
    inputs: {
      by: (v) => { st.rated_by = v; },
      date: (v) => { st.date = v; },
    },
  };
}
