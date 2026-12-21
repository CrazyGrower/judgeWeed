// A6 · Révéler : on déroule les cartons et on dit à l'app quelle initiale porte A ; elle déduit B.
import { post } from '../lib/api.js';
import { A, esc, ico, acts } from '../lib/ui.js';
import { activeBlind, bhead } from './blind-common.js';

export default async function blindReveal(app) {
  const a = await activeBlind(app);
  if (!a) return null;
  const cartons = a.cartons || [];
  let chosen = null, busy = false;
  return {
    view: () => `<div class="scroll">
      ${bhead('6/6', 'Révéler', '', '#preference')}
      <div class="ritual card" style="margin-top:22px">${ico('i-unroll')}<p><b>Déroule les cartons.</b></p><p>Quelle initiale porte le joint <span class="ab">A</span> ?</p></div>
      <div style="height:14px"></div>
      <div class="pref two">${cartons.map((c, i) => `<button class="${chosen === i ? 'on' : ''}" ${A('pick', i)}><b>A = ${esc(c.initial)}</b><small>${esc(c.name)}</small></button>`).join('')}</div>
      ${chosen !== null ? `<p class="hint" style="text-align:center">Donc <b style="color:var(--ink)">B = ${esc(cartons[1 - chosen].initial)}</b> · ${esc(cartons[1 - chosen].name)}</p>` : ''}
    </div>${acts({ a: 'reveal', label: 'Confronter', disabled: chosen === null }, { a: 'go', v: '#preference', label: 'Retour' })}`,
    actions: {
      pick: (v) => { chosen = Number(v); app.render(); },
      reveal: async () => {
        if (chosen === null || busy) return;
        busy = true;
        try {
          await post(`/api/sessions/${a.session.id}/reveal`, { A: cartons[chosen].plant_id });
          app.go(`#confrontation/${a.session.id}`);
        } catch {
          app.toast('Pas de réseau : la révélation n\u2019est pas partie.');
        } finally { busy = false; }
      },
    },
  };
}
