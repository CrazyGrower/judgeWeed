// A5 · Préférence, avant de dérouler les cartons.
import { patch } from '../lib/api.js';
import { A, acts } from '../lib/ui.js';
import { activeBlind, bhead } from './blind-common.js';

export default async function blindPreference(app) {
  const a = await activeBlind(app);
  if (!a) return null;
  let pref = a.session.blind_preference;
  const OPTS = [['A', 'A', 'échantillon'], ['egalite', 'Égalité', ''], ['B', 'B', 'échantillon']];
  return {
    view: () => `<div class="scroll">
      ${bhead('5/6', 'Je préfère…', 'Avant de dérouler les cartons.', '#passages')}
      <div style="height:22px"></div>
      <div class="pref">${OPTS.map(([v, l, s]) => `<button class="${pref === v ? 'on' : ''} ${v === 'egalite' ? 'eq' : ''}" ${A('pref', v)}><b>${l}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>
    </div>${acts({ a: 'go', v: '#reveler', label: 'Révéler' }, { a: 'go', v: '#reveler', label: 'Passer' })}`,
    actions: {
      pref: async (v) => {
        const prev = pref;
        pref = pref === v ? null : v;
        app.render();
        try { await patch(`/api/sessions/${a.session.id}`, { blind_preference: pref }); } catch { pref = prev; app.render(); app.toast('Pas de réseau : préférence pas enregistrée.'); }
      },
    },
  };
}
