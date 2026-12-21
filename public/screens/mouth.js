// Bouche : arômes, fidélité au nez, texture, persistance, combustion. Valider ou passer démarre le minuteur.
import { save, settled } from '../lib/api.js';
import { emptyPicker, fromAnswer } from '../lib/picker.js';
import { head, h2, opt, scale, seg, checks, acts, selector, harvestSub } from '../lib/ui.js';
import { cap, cureDays } from '../lib/format.js';
import { loadSample, showTimer, same, toggleIn, pickerActions, skipStep } from './common.js';

export default async function mouth(app, id) {
  const { sample, session, answers } = await loadSample(id);
  const sid = sample.id;
  app.setClock(session);
  const C = app.catalog;
  const m = answers.mouth || {};
  const pickers = { mouth: answers.mouth ? fromAnswer(C.aromas, m) : emptyPicker(C.aromas) };
  const st = { fidelity: m.fidelity ?? null, texture: m.texture || [], persistence: m.persistence ?? null, ash: m.ash ?? null, regular: m.regular ?? null };
  const started = Boolean(session.mouth_at);
  const after = session.closed_at ? `#fiche/${sid}` : '#session';
  const set = (k, v) => { st[k] = v; save(sid, 'mouth', { [k]: v }); app.render(); };
  const smoked = session.method !== 'vapo';

  async function startTimer() {
    // Les notifications ne sont qu'un plus : on les propose, sans jamais en dépendre.
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); } catch { /* rien */ }
    app.toast('Minuteur lancé · rappels à +15 et +45 min');
  }

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: 'Premières bouffées · 4/8', title: 'Bouche', sub: harvestSub(sample.plant_name, sample.photo_url, cureDays(sample.harvested_at, session.created_at)),
    back: session.closed_at ? `#fiche/${sid}` : `#nez/${sid}`, timer: showTimer(session) })}
      ${h2('Arômes en bouche', opt('famille d\u2019abord'))}
      ${selector('mouth', pickers.mouth)}
      ${h2('Fidélité au nez')}
      <div class="sec">${scale('fidelity', st.fidelity, ['rien à voir', 'identique'])}</div>
      ${h2('Texture', opt('plusieurs possibles'))}
      <div class="sec">${checks('texture', C.textures.map((t) => [t, cap(t)]), st.texture)}</div>
      ${h2('Persistance')}
      <div class="sec">${seg('persistence', st.persistence, C.persistence.map((p) => [p, cap(p)]))}</div>
      ${smoked ? `<details class="more" data-k="combustion"><summary>Combustion${st.ash ? ` · cendre ${st.ash}` : ''}</summary><div class="in">
        <div><span>Couleur de la cendre</span>${seg('ash', st.ash, C.ash.map((x) => [x, cap(x)]))}</div>
        <div><span>Régularité</span>${seg('regular', st.regular === null ? null : String(st.regular), [['true', 'Régulière'], ['false', 'Irrégulière']])}</div></div></details>` : ''}
      ${started ? '' : '<p class="hint">En validant — ou en passant — le minuteur démarre : ce sont tes premières bouffées.</p>'}
    </div>${acts({ a: 'done', label: started ? 'Enregistrer' : 'Lancer le minuteur' }, { a: 'skip' })}`,
    actions: {
      ...pickerActions(app, pickers, (k, ans) => save(sid, 'mouth', ans)),
      fidelity: (v) => set('fidelity', same(st.fidelity, Number(v))),
      texture: (v) => set('texture', toggleIn(st.texture, v)),
      persistence: (v) => set('persistence', same(st.persistence, v)),
      ash: (v) => set('ash', same(st.ash, v)),
      regular: (v) => set('regular', same(st.regular, v === 'true')),
      done: async () => {
        // Un enregistrement, même vide, fixe l'heure de la bouche sur le serveur.
        if (!started) { save(sid, 'mouth', {}); await settled(); startTimer(); }
        app.go(after);
      },
      skip: async () => {
        if (await skipStep(app, sid, 'mouth')) { if (!started) startTimer(); app.go(after); }
      },
    },
  };
}
