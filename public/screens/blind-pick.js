// A1 · Deux récoltes : on choisit les deux, l'app n'apprendra la correspondance qu'à la révélation.
import { get } from '../lib/api.js';
import { A, esc, h2, opt, acts, photo, hasPhoto } from '../lib/ui.js';
import { createSession } from './common.js';
import { bhead } from './blind-common.js';

export default async function blindPick(app) {
  const harvests = await get('/api/harvests');
  let pick = [], busy = false;
  return {
    view: () => `<div class="scroll">
      ${bhead('1/6', 'Deux récoltes', 'Uniquement le joint : nez à cru, puis bouche. Pas d\u2019aspect, pas d\u2019effet.', '#accueil')}
      ${h2('Choisis-en deux', opt(`${pick.length}/2`))}
      <div class="sec"><div class="card">${harvests.map((h) => `<button class="hv ${pick.includes(h.plant_id) ? 'on' : ''}" ${A('pick', h.plant_id)}>
        <span class="pth ${hasPhoto(h.photo_url) ? '' : 'draw'}">${photo(h.photo_url, h.name, 24)}</span>
        <span class="pn"><b>${esc(h.name)}</b><i>${h.cure_days == null ? 'affinage inconnu' : `${h.cure_days} j d'affinage`}</i></span><span class="rd"></span></button>`).join('')}</div></div>
      <p class="hint">L'app ne saura jamais lequel est lequel : le secret reste dans le carton jusqu'à ce que tu le révèles. Les initiales à écrire viennent à l'étape suivante.</p>
    </div>${acts({ a: 'start', label: 'Préparer les cartons', disabled: pick.length !== 2 }, { a: 'go', v: '#accueil', label: 'Annuler' })}`,
    actions: {
      pick: (v) => {
        const id = Number(v);
        if (pick.includes(id)) pick = pick.filter((x) => x !== id);
        else pick = [...pick.slice(pick.length === 2 ? 1 : 0), id];
        app.render();
      },
      start: () => {
        if (pick.length !== 2 || busy) return;
        busy = true;
        createSession(app, { mode: 'blind', plant_ids: pick, context: { method: 'joint' } }, () => { app.cartonIdx = 0; app.go('#carton'); })
          .finally(() => { busy = false; });
      },
    },
  };
}
