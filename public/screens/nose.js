// Nez : deux onglets dans le même écran, au bocal puis effrité ; familles → précisions, intensité.
import { save, settled } from '../lib/api.js';
import { emptyPicker, fromAnswer } from '../lib/picker.js';
import { A, esc, head, h2, opt, scale, acts, selector, harvestSub } from '../lib/ui.js';
import { cureDays } from '../lib/format.js';
import { filled } from '../lib/steps.js';
import { loadSample, nextFor, showTimer, same, pickerActions, debounced, skipStep } from './common.js';

const TABS = [['nose_jar', '1 · Au bocal'], ['nose_crumbled', '2 · Effrité']];

export default async function nose(app, id) {
  const { sample, session, answers } = await loadSample(id);
  const sid = sample.id;
  app.setClock(session);
  const fam = app.catalog.aromas;
  const pickers = {}, intensity = {}, note = {};
  for (const [k] of TABS) {
    pickers[k] = answers[k] ? fromAnswer(fam, answers[k]) : emptyPicker(fam);
    intensity[k] = answers[k]?.intensity ?? null;
    note[k] = answers[k]?.note ?? '';
  }
  let tab = 'nose_jar';
  const next = nextFor(session, sid, `#bouche/${sid}`);
  const saveNote = debounced((k, v) => save(sid, k, { note: v }), 600);

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: 'Au bocal, puis effrité · 3/8', title: 'Nez', sub: harvestSub(sample.plant_name, sample.photo_url, cureDays(sample.harvested_at, session.created_at)),
    back: session.closed_at ? `#fiche/${sid}` : `#aspect/${sid}`, timer: showTimer(session) })}
      <div class="tabs" style="margin-top:18px">${TABS.map(([k, l]) => {
    const n = pickers[k].checked.length;
    return `<button class="${tab === k ? 'on' : ''}" ${A('tab', k)}>${l}${n ? `<small>· ${n}</small>` : ''}</button>`;
  }).join('')}</div>
      ${h2('Familles', opt('plusieurs possibles'))}
      ${selector(tab, pickers[tab])}
      <p class="hint">Une famille sans précision suffit : «&nbsp;fruité, sans plus&nbsp;».</p>
      ${h2('Intensité')}
      <div class="sec">${scale('intensity', intensity[tab], ['discret', 'envahissant'])}</div>
      <details class="more" data-k="note-${tab}"><summary>Plus : précision libre</summary><div class="in">
        <textarea class="field" rows="2" data-in="note" placeholder="ex. « mangue très mûre »">${esc(note[tab])}</textarea></div></details>
    </div>${acts(tab === 'nose_jar'
    ? { a: 'tab', v: 'nose_crumbled', label: 'Effrité' }
    : { a: 'done', label: session.mouth_at || session.closed_at ? 'Enregistrer' : 'Suivant · bouche' }, { a: 'skip' })}`,
    actions: {
      ...pickerActions(app, pickers, (k, ans) => save(sid, k, ans)),
      tab: (v) => { saveNote.flush(); tab = v; app.render(false); },
      intensity: (v) => { intensity[tab] = same(intensity[tab], Number(v)); save(sid, tab, { intensity: intensity[tab] }); app.render(); },
      done: () => { saveNote.flush(); app.go(next); },
      skip: async () => {
        saveNote.flush();
        await settled();
        // Seules les passes restées vides sont marquées passées.
        for (const [k] of TABS) {
          const ans = { ...pickers[k], intensity: intensity[k] };
          if (!filled({ families: ans.checked, items: ans.items, intensity: ans.intensity, note: note[k] })) {
            if (!(await skipStep(app, sid, k))) return;
          }
        }
        app.go(next);
      },
    },
    inputs: {
      note: (v) => { note[tab] = v; saveNote(tab, v); },
    },
  };
}
