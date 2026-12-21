// A3 · Mélange, les yeux fermés, puis A et B sur le papier.
import { ico, acts } from '../lib/ui.js';
import { activeBlind, bhead } from './blind-common.js';

export default async function blindShuffle(app) {
  if (!(await activeBlind(app))) return null;
  return {
    view: () => `<div class="scroll">
      ${bhead('3/6', 'Mélange', 'Deux joints roulés, identiques.', '#carton')}
      <div class="ritual card" style="margin-top:22px">${ico('i-shuffle')}<p><b>Mélange les deux joints, les yeux fermés.</b></p>
        <p>Puis écris <span class="ab">A</span> sur l'un et <span class="ab">B</span> sur l'autre, sur le papier, près du bout.</p></div>
      <p class="hint">L'app ne connaît pas la correspondance ; toi non plus, maintenant.</p>
    </div>${acts({ a: 'go', v: '#passages', label: 'A et B écrits' }, { a: 'back', label: 'Retour' })}`,
    actions: { back: () => { app.cartonIdx = 1; app.go('#carton'); } },
  };
}
