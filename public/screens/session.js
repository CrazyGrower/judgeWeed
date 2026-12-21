// Session en cours : le tableau de bord après la bouche (minuteur, rappel courant, étapes).
import { get } from '../lib/api.js';
import { A, esc, ico, blk, h2, acts, photo, hasPhoto } from '../lib/ui.js';
import { hhmm } from '../lib/format.js';
import { elapsedMinutes } from '../lib/timeline.js';
import { stepRows, actionRow } from '../lib/steps.js';
import { methodText } from './common.js';

export default async function session(app) {
  const active = await get('/api/sessions/active');
  app.setActive(active);
  if (!active) { app.toast('Pas de session en cours'); app.go('#accueil'); return null; }
  if (active.session.mode === 'blind') { app.go('#passages'); return null; }
  const s = active.session, sample = active.samples[0], sid = sample.id;
  const { answers } = await get(`/api/samples/${sid}`);
  app.setClock(s);
  const rows = () => stepRows(answers, elapsedMinutes(s.mouth_at, new Date()), s.mouth_at);
  const method = methodText(app.catalog, s);

  function view() {
    const R = rows();
    const act = actionRow(R);
    const nextLater = R.find((r) => r.st === 'later' && r.eff);
    const banner = !s.mouth_at ? ''
      : act ? (act.st === 'now'
        ? `<div class="remind now">${ico('i-bell')}C'est l'heure : ${act.short.toLowerCase()}</div>`
        : `<div class="remind late">${ico('i-wait')}${act.short} en retard : note-la quand même, ou passe.</div>`)
        : nextLater ? `<div class="remind soft">${ico('i-bell')}Prochain rappel : ${nextLater.short.toLowerCase()} ${nextLater.s}</div>` : '';
    const reste = R.filter((r) => r.st !== 'done' && r.st !== 'skip').map((r) => r.short.toLowerCase());
    const pre = R.find((r) => ['aspect', 'nez', 'bouche'].includes(r.k) && r.st !== 'done' && !s.mouth_at);
    const verdictDone = R.at(-1).st === 'done';
    const main = pre ? { a: 'go', v: `#${pre.route}/${sid}`, label: `Reprendre · ${pre.short.toLowerCase()}` }
      : act ? { a: 'go', v: `#${act.route}/${sid}`, label: act.cta }
        : verdictDone ? { a: 'go', v: `#fiche/${sid}`, label: 'Voir la fiche' } : { a: 'go', v: `#verdict/${sid}`, label: 'Verdict' };
    return `<div class="scroll">
      ${blk()}<header class="ih sess" data-blk-end>
        <div class="ihr"><button class="back" ${A('go', '#accueil')} aria-label="Retour">${ico('i-back')}</button></div>
        <div class="top" style="margin-top:6px"><div class="th ${hasPhoto(sample.photo_url) ? '' : 'draw'}">${photo(sample.photo_url, sample.plant_name, 46)}</div>
          <div><div class="k">Session en cours</div><div class="n">${esc(sample.plant_name)}</div>
          <div class="m">${method ? `${esc(method)} · b` : 'B'}ouche ${s.mouth_at ? `à ${hhmm(s.mouth_at)}` : 'pas encore notée'}</div></div></div>
        <div class="bigt"><span class="t tnum" data-t="el">${s.mouth_at ? '--:--' : '—'}</span><span class="l">depuis la bouche<small>${reste.length ? `reste : ${reste.join(' · ')}` : 'tout est noté'}</small></span></div>
      </header>
      <div style="height:16px"></div>
      ${banner}
      ${h2('Les étapes')}
      <div class="pod">${R.map((r) => `<button class="stp ${r.st}" ${r.route ? A('go', `#${r.route}/${sid}`) : 'disabled'}>
        <span class="dot">${r.st === 'done' ? ico('i-check') : ''}</span>
        <span class="pn"><b>${r.label}</b><i>${r.s}</i></span><span class="chev"></span></button>`).join('')}</div>
      <p class="hint">Tu peux fermer le téléphone : tout est enregistré au fil de la saisie. En rouvrant l'app, tu reviens ici.</p>
    </div>${acts(main, { a: 'go', v: '#accueil', label: 'Plus tard' })}`;
  }

  let ticks = 0;
  return {
    view,
    // Les états « plus tard / maintenant / en retard » glissent avec le temps.
    tick: () => { if (++ticks % 30 === 0 && !document.querySelector('#sheet .sheet')) app.render(); },
    actions: {},
  };
}
