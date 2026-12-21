// A4 · Passages A-B-B-A (blind_order) : nez à cru puis bouche. Une seule fiche par échantillon :
// le 2ᵉ passage rouvre les mêmes réponses. Chaque passage terminé est daté dans `raw_nose`.
import { get, save, settled } from '../lib/api.js';
import { emptyPicker, fromAnswer } from '../lib/picker.js';
import { A, h2, opt, scale, acts, selector } from '../lib/ui.js';
import { blindProgress, passKey } from '../lib/blind.js';
import { filled } from '../lib/steps.js';
import { loadSample, same, pickerActions, skipStep } from './common.js';
import { activeBlind, bhead } from './blind-common.js';

export default async function blindPass(app) {
  const a = await activeBlind(app);
  if (!a) return null;
  if (a.session.revealed_at) { app.go(`#confrontation/${a.session.id}`); return null; }
  const order = a.session.blind_order || ['A', 'B', 'B', 'A'];
  const samples = await Promise.all(a.samples.map(async (s) => ({ ...s, answers: (await get(`/api/samples/${s.id}`)).answers })));
  const { done, pass } = blindProgress(order, samples);
  const L = order[pass], cur = samples.find((s) => s.letter === L);
  let busy = false;

  const tileState = (step) => {
    const ans = cur.answers[step];
    const n = filled(ans) ? (ans.families || []).length : 0;
    const second = order.indexOf(L) !== pass;
    return n ? `<i>${second ? 'à compléter' : 'noté'} · ${n} famille${n > 1 ? 's' : ''}</i>`
      : `<i class="todo">${second ? (filled(ans) ? 'noté · à compléter' : 'vide · à remplir') : filled(ans) ? 'noté' : 'à faire'}</i>`;
  };
  async function advance(skipped) {
    if (busy) return;
    busy = true;
    save(cur.id, 'raw_nose', { [passKey(pass)]: new Date().toISOString(), ...(skipped ? { [`passage_${pass + 1}_passe`]: true } : {}) });
    await settled();
    if (skipped) app.toast(`Passage ${L} passé`);
    app.go(pass < order.length - 1 ? '#passages' : '#preference');
  }

  return {
    view: () => `<div class="scroll">
      ${bhead('4/6', pass < order.length ? `Passage ${pass + 1} sur ${order.length}` : 'Passages terminés', 'Nez à cru, joint non allumé, puis bouche.', '#melange')}
      <div style="height:18px"></div>
      <div class="abba">${order.map((x, i) => `<span class="${done[i] ? 'done' : ''} ${i === pass ? 'cur' : ''}">${x}<small>${done[i] ? 'fait' : i === pass ? 'en cours' : ''}</small></span>`).join('')}</div>
      ${cur ? `${h2(`Échantillon ${L}`)}
      <div class="pass2">
        <button class="big" ${A('go', `#echantillon/${cur.id}/${pass + 1}`)}><span><b>Nez à cru</b><small>joint non allumé</small></span>${tileState('raw_nose')}</button>
        <button class="big" ${A('go', `#echantillon/${cur.id}/${pass + 1}/bouche`)}><span><b>Bouche</b><small>premières bouffées</small></span>${tileState('mouth')}</button></div>
      <p class="hint">Une seule fiche par échantillon : au 2ᵉ passage, tu complètes ou tu corriges.</p>`
    : '<p class="hint">Les quatre passages sont faits : place à la préférence.</p>'}
    </div>${cur
    ? acts({ a: 'next', label: pass < order.length - 1 ? `Passage suivant · ${order[pass + 1]}` : 'Fin des passages' }, { a: 'skip' })
    : acts({ a: 'go', v: '#preference', label: 'Préférence' })}`,
    actions: { next: () => advance(false), skip: () => advance(true) },
  };
}

// L'échantillon d'un passage : le sélecteur d'arômes habituel, titré « Échantillon A ».
export async function blindSample(app, id, passage, what) {
  const { sample, session, answers } = await loadSample(id);
  const step = what === 'bouche' ? 'mouth' : 'raw_nose', sid = sample.id;
  const fam = app.catalog.aromas;
  const pickers = { [step]: answers[step] ? fromAnswer(fam, answers[step]) : emptyPicker(fam) };
  let intensity = answers[step]?.intensity ?? null;
  const nose = step === 'raw_nose';
  return {
    view: () => `<div class="scroll">
      ${bhead(`passage ${passage}/${(session.blind_order || []).length || 4}`, `Échantillon ${sample.letter}`, nose ? 'Nez à cru : joint non allumé.' : 'Bouche : premières bouffées.', '#passages')}
      ${h2(nose ? 'Ce que tu sens' : 'Ce que tu goûtes', opt('famille d\u2019abord'))}
      ${selector(step, pickers[step])}
      ${h2('Intensité')}
      <div class="sec">${scale('intensity', intensity, ['discret', 'envahissant'])}</div>
    </div>${acts({ a: 'done', label: 'Enregistrer' }, { a: 'skip' })}`,
    actions: {
      ...pickerActions(app, pickers, (k, ans) => save(sid, step, ans)),
      intensity: (v) => { intensity = same(intensity, Number(v)); save(sid, step, { intensity }); app.render(); },
      done: async () => { await settled(); app.go('#passages'); },
      skip: async () => {
        const p = pickers[step];
        if (!p.checked.length && !p.items.length && intensity == null && !filled(answers[step])) {
          if (!(await skipStep(app, sid, step))) return;
        }
        app.go('#passages');
      },
    },
  };
}
