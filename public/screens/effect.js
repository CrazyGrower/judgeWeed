// Effet : montée (+15), pic (+45), fin (fin d'effet ou lendemain). Curseurs, puissance, ressentis.
import { save, settled } from '../lib/api.js';
import { emptyPicker, fromAnswer } from '../lib/picker.js';
import { head, h2, opt, scale, seg, slider, selector, acts, harvestSub } from '../lib/ui.js';
import { cap, cureDays, hoursLabel } from '../lib/format.js';
import { isComplete } from '../lib/steps.js';
import { loadSample, showTimer, same, pickerActions, skipStep } from './common.js';

const MOMENTS = {
  rise: { title: 'Montée', k: '≈ 15 min après la bouche', n: 5, done: 'Montée enregistrée' },
  peak: { title: 'Pic', k: '≈ 45-60 min après la bouche', n: 6, done: 'Pic enregistré' },
  end: { title: 'Fin', k: 'fin d\u2019effet ou demain matin', n: 7, done: 'Fin enregistrée' },
};
const ONSET = { 'moins de 5 min': '&lt; 5 min', '5-15 min': '5-15 min', 'plus de 15 min': '&gt; 15 min' };

export default async function effect(app, step, id) {
  const { sample, session, answers } = await loadSample(id);
  const sid = sample.id, M = MOMENTS[step], C = app.catalog;
  app.setClock(session);
  const a = answers[step] || {};
  const st = { ...a };
  const pickers = { fx: answers[step] ? fromAnswer(C.effects, a) : emptyPicker(C.effects) };
  // Verdict déjà validé : la première réponse de la fin ferme la session côté serveur.
  let closed = Boolean(session.closed_at);
  const after = () => (closed ? `#fiche/${sid}` : '#session');
  const put = (partial) => {
    Object.assign(st, partial);
    delete st.skipped;
    save(sid, step, partial);
    if (step === 'end' && isComplete({ verdict: answers.verdict, end: st })) closed = true;
  };
  const set = (k, v) => { put({ [k]: v }); app.render(); };

  const extra = () => {
    if (step === 'rise') return `${h2('Délai de montée')}<div class="sec">${seg('onset', st.onset, C.onset.map((o) => [o, ONSET[o] || o]))}</div>`;
    if (step === 'end') {
      return `<div class="sec f2"><div>${h2('Durée totale')}<div class="stepper"><button data-a="duration" data-v="-0.5" aria-label="moins">−</button><b class="tnum">${st.duration_h == null ? '—' : hoursLabel(st.duration_h)}</b><button data-a="duration" data-v="0.5" aria-label="plus">+</button></div></div>
        <div>${h2('Descente')}${seg('comedown', st.comedown, C.comedown.map((c) => [c, cap(c)]))}</div></div>`;
    }
    return '';
  };

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: `Effet · ${M.k} · ${M.n}/8`, title: M.title, sub: harvestSub(sample.plant_name, sample.photo_url, cureDays(sample.harvested_at, session.created_at)),
    back: after(), timer: showTimer(session) })}
      ${h2('Où es-tu ?')}
      ${C.sliders.map((s) => slider('slide', s.id, cap(s.left), cap(s.right), st[s.id])).join('')}
      ${h2('Puissance')}
      <div class="sec">${scale('power', st.puissance, ['à peine', 'très fort'])}</div>
      ${extra()}
      ${h2('Ressentis', opt('famille d\u2019abord'))}
      ${selector('fx', pickers.fx)}
    </div>${acts({ a: 'done', label: 'Enregistrer' }, { a: 'skip' })}`,
    actions: {
      ...pickerActions(app, pickers, (k, ans) => put(ans)),
      slide: (v) => { const [k, n] = v.split('|'); set(k, same(st[k], Number(n))); },
      power: (v) => set('puissance', same(st.puissance, Number(v))),
      onset: (v) => set('onset', same(st.onset, v)),
      comedown: (v) => set('comedown', same(st.comedown, v)),
      duration: (v) => set('duration_h', st.duration_h == null ? 2 : Math.max(0.5, st.duration_h + Number(v))),
      done: async () => { await settled(); app.toast(closed && !session.closed_at ? 'Dégustation terminée' : M.done); app.go(after()); },
      skip: async () => { if (await skipStep(app, sid, step)) { app.toast('Passé : l\u2019étape reste ouverte'); app.go(after()); } },
    },
  };
}
