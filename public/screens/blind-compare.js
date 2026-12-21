// A7 · Confrontation : notes à l'aveugle face à la dernière session normale de chaque récolte.
import { get, patch } from '../lib/api.js';
import { esc, stars, acts } from '../lib/ui.js';
import { dayShort } from '../lib/format.js';
import { aromaWords, labels } from './common.js';
import { bhead } from './blind-common.js';

export default async function blindCompare(app, sessionId) {
  const c = await get(`/api/sessions/${Number(sessionId)}/confrontation`);
  const C = app.catalog, L = labels(C);
  const words = (ans) => aromaWords(C.aromas, ans).join(', ') || '—';
  const pref = c.preference;
  const nameOf = (letter) => c.samples.find((s) => s.letter === letter)?.sample.plant_name;
  const prefText = pref === 'egalite' ? 'égalité' : pref ? `${pref}${nameOf(pref) ? ` · ${esc(nameOf(pref))}` : ''}` : 'pas de préférence';

  const col = (s) => {
    const r = s.reference, fav = pref === s.letter;
    const ref = r ? (() => {
      const nose = [...aromaWords(C.aromas, r.answers.nose_jar), ...aromaWords(C.aromas, r.answers.nose_crumbled)];
      const asp = (r.answers.aspect?.items || []).slice(0, 3).map((x) => L('aspect', x).toLowerCase()).join(', ');
      const rating = r.answers.verdict?.rating;
      return `<div class="v">${dayShort(r.session.created_at).split(' ')[1]} · ${rating ? stars(rating, 13) : '<span>sans note</span>'}</div>
        <div class="v"><span>Aspect :</span> ${asp || '—'}</div><div class="v"><span>Nez :</span> ${esc([...new Set(nose)].slice(0, 3).join(', ') || '—')}</div>`;
    })() : '<div class="v"><span>pas encore dégustée</span></div>';
    return `<div class="col ${fav ? 'fav' : ''}"><div class="L">${s.letter}</div>${fav ? '<span class="pb">préférée</span>' : ''}
      <div class="nm">${c.revealed ? esc(s.sample.plant_name) : 'non révélé'}</div>
      <div class="h">En aveugle</div><div class="v"><span>Nez :</span> ${esc(words(s.answers.raw_nose))}</div><div class="v"><span>Bouche :</span> ${esc(words(s.answers.mouth))}</div>
      <div class="h">Session normale</div>${ref}</div>`;
  };

  return {
    view: () => `<div class="scroll">
      ${bhead('résultat', 'Confrontation', `${dayShort(c.session.created_at)} · préférence : <b>${prefText}</b>`, '#accueil')}
      <div style="height:18px"></div>
      <div class="vs">${c.samples.map(col).join('')}</div>
      <p class="hint">Rien n'est envoyé à Isley pour une session à l'aveugle.</p>
    </div>${acts({ a: 'finish', label: 'Terminer', arrow: false })}`,
    actions: {
      finish: async () => {
        if (!c.session.closed_at) {
          try { await patch(`/api/sessions/${c.session.id}`, { closed: true }); } catch { app.toast('Pas de réseau : la session reste ouverte.'); return; }
        }
        app.setActive(null);
        app.go('#accueil');
        app.toast('Confrontation enregistrée · rien n\u2019est envoyé à Isley');
      },
    },
  };
}
