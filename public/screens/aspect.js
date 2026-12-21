// Aspect, au bocal : photo de la tête, cases en 4 groupes, défauts repliés, givre.
import { get, put, request, save } from '../lib/api.js';
import { A, esc, ico, head, h2, opt, checks, scale, acts, photo, harvestSub, hasPhoto } from '../lib/ui.js';
import { cap, cureDays } from '../lib/format.js';
import { loadSample, nextFor, showTimer, toggleIn, same, skipStep } from './common.js';

export default async function aspect(app, id) {
  const { sample, session, answers } = await loadSample(id);
  const sid = sample.id;
  const C = app.catalog;
  app.setClock(session);
  // Photo de la récolte dans Isley (sans réseau vers Isley : celle de l'échantillon).
  let harvestPhoto = sample.photo_url;
  try {
    const h = (await get('/api/harvests')).find((x) => x.plant_id === sample.plant_id);
    harvestPhoto = h ? h.photo_url : null;
  } catch { /* Isley injoignable : on garde ce qu'on a */ }
  const a = answers.aspect || {};
  const st = {
    items: a.items || [], frost: a.frost ?? null,
    photo: a.photo ?? (harvestPhoto ? 'keep' : null),
    shot: a.photo === 'new' ? sample.photo_url : null, preview: null, busy: false,
  };
  // « Garder la photo d'Isley » est présélectionné quand la récolte en a une.
  if (a.photo === undefined && harvestPhoto) save(sid, 'aspect', { photo: 'keep' });
  const defects = C.defects.map((d) => d.id);
  const nDefects = () => st.items.filter((x) => defects.includes(x)).length;
  if (nDefects()) app.openDetails.add('defects');
  const next = nextFor(session, sid, `#nez/${sid}`);

  const keepCard = () => (harvestPhoto
    ? `<button class="phc ${st.photo === 'keep' ? 'on' : ''}" ${A('keep')}>
        <span class="img ${hasPhoto(harvestPhoto) ? '' : 'draw'}">${photo(harvestPhoto, sample.plant_name, 62)}</span><span class="rd"></span>
        <span class="t">Garder la photo d'Isley<small>dernière photo du plant</small></span></button>`
    : `<div class="phc" style="opacity:.75"><span class="img draw">${photo(null, sample.plant_name, 62)}</span>
        <span class="t">Pas encore de photo<small>dessin affiché par défaut</small></span></div>`);
  const newCard = () => {
    const img = st.preview || st.shot;
    return `<button class="phc ${st.photo === 'new' ? 'on' : ''} ${st.busy ? 'busy' : ''}" ${A('shoot')}>
      ${img ? `<span class="img"><img src="${esc(img)}" alt=""></span>` : `<span class="img cam">${ico('i-cam')}</span>`}<span class="rd"></span>
      <span class="t">${st.busy ? 'Envoi…' : img ? 'Nouvelle photo' : 'Prendre une photo'}<small>${img ? 'envoyée à Isley · « judgeWeed · tête »' : 'la plus belle tête'}</small></span></button>`;
  };

  async function upload(file) {
    st.preview = URL.createObjectURL(file);
    st.busy = true;
    app.render();
    try {
      const s = await request('POST', `/api/samples/${sid}/photo`, file, { type: file.type || 'image/jpeg' });
      st.shot = s.photo_url;
      st.photo = 'new';
      save(sid, 'aspect', { photo: 'new' });
      app.toast('Photo envoyée à Isley');
    } catch (e) {
      st.preview = null;
      app.toast(e.data && e.data.error === 'isley_unreachable' ? 'Isley injoignable : photo pas envoyée. Réessaie plus tard.' : 'Photo pas envoyée (réseau).');
    } finally {
      st.busy = false;
      app.render();
    }
  }

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: 'Au bocal · 2/8', title: 'Aspect', sub: harvestSub(sample.plant_name, harvestPhoto, cureDays(sample.harvested_at, session.created_at)),
    back: session.closed_at ? `#fiche/${sid}` : session.mouth_at ? '#session' : '#accueil', timer: showTimer(session) })}
      ${h2('Photo de la tête')}
      <div class="pick2">${keepCard()}${newCard()}</div>
      <input type="file" id="cam" accept="image/*" capture="environment" data-change="file" hidden>
      ${h2('Ce que tu vois', opt('plusieurs possibles'))}
      <div class="sec">${C.aspect.map((g) => `<div class="grp"><span>${esc(g.label)}</span>${checks('asp', g.items.map((i) => [i.id, cap(i.label)]), st.items)}</div>`).join('')}</div>
      <details class="more" data-k="defects" style="margin-top:4px"><summary>Défauts, s'il y en a${nDefects() ? ` · ${nDefects()}` : ''}</summary>
        <div class="in">${checks('asp', C.defects.map((d) => [d.id, cap(d.label)]), st.items)}</div></details>
      ${h2('Givre')}
      <div class="sec">${scale('frost', st.frost, ['à peine', 'couverte de givre'])}</div>
    </div>${acts({ a: 'go', v: next, label: session.mouth_at || session.closed_at ? 'Enregistrer' : 'Suivant · nez' }, { a: 'skip' })}`,
    actions: {
      asp: (v) => { st.items = toggleIn(st.items, v); save(sid, 'aspect', { items: st.items }); app.render(); },
      frost: (v) => { st.frost = same(st.frost, Number(v)); save(sid, 'aspect', { frost: st.frost }); app.render(); },
      keep: async () => {
        st.photo = 'keep';
        save(sid, 'aspect', { photo: 'keep' });
        app.render();
        try { await put(`/api/samples/${sid}/photo`, { keep: true }); } catch { /* la fiche montrera la photo de l'échantillon */ }
      },
      shoot: () => { if (!st.busy) document.getElementById('cam').click(); },
      skip: async () => { if (await skipStep(app, sid, 'aspect')) app.go(next); },
    },
    inputs: {
      file: (v, el) => { const f = el.files && el.files[0]; el.value = ''; if (f) upload(f); },
    },
  };
}
