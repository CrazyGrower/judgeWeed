// Verdict : note (celle qui part dans Isley), usage, recultiver, un mot, texte libre.
import { save, settled } from '../lib/api.js';
import { A, esc, head, h2, opt, seg, segMulti, acts, harvestSub, STAR } from '../lib/ui.js';
import { cap, cureDays } from '../lib/format.js';
import { loadSample, showTimer, same, toggleIn, debounced } from './common.js';

export default async function verdict(app, id) {
  const { sample, session, answers } = await loadSample(id);
  const sid = sample.id, C = app.catalog;
  app.setClock(session);
  const v = answers.verdict || {};
  const st = { rating: v.rating ?? null, usage: v.usage || [], regrow: v.regrow ?? null, word: v.word || '', text: v.text || '' };
  const other = session.rated_by && session.rated_by !== 'moi';
  const set = (k, val) => { st[k] = val; save(sid, 'verdict', { [k]: val }); app.render(); };
  const saveText = debounced((k, val) => save(sid, 'verdict', { [k]: val }), 600);
  const later = session.closed_at ? `#fiche/${sid}` : '#session';
  if (st.text) app.openDetails.add('texte');

  const hint = () => (other ? `Noté par ${esc(session.rated_by)} : rien n'est envoyé à Isley.`
    : st.rating ? 'Valider envoie la note à Isley (smoke report de la récolte).' : 'Sans note, rien n\u2019est envoyé à Isley.');

  return {
    view: () => `<div class="scroll">
      ${head({ kicker: 'À la fin · 8/8', title: 'Verdict', sub: harvestSub(sample.plant_name, sample.photo_url, cureDays(sample.harvested_at, session.created_at)),
    back: later, timer: showTimer(session) })}
      ${h2('Note globale', other ? '' : opt('celle qui part dans Isley'))}
      <div class="sec"><div class="card"><div class="bigstars">${[1, 2, 3, 4, 5].map((n) => `<button class="${st.rating && n <= st.rating ? 'on' : ''}" ${A('rating', n)} aria-label="${n} sur 5"><svg viewBox="0 0 24 24"><path d="${STAR}"/></svg></button>`).join('')}</div>
        <div class="notev">${st.rating ? `<b>${st.rating}</b> sur 5` : 'touche une étoile'}</div></div></div>
      ${h2('Pour quand ?', opt('plusieurs possibles'))}
      <div class="sec">${segMulti('usage', st.usage, C.usage.map((u) => [u, cap(u)]), 'g2')}</div>
      ${h2('Je la recultiverais')}
      <div class="sec">${seg('regrow', st.regrow, C.regrow.map((r) => [r, cap(r)]))}</div>
      ${h2('Un mot pour la résumer')}
      <div class="sec"><input class="field" data-in="word" value="${esc(st.word)}" placeholder="ex. « bonbon gazeux »" maxlength="30" autocomplete="off"></div>
      <details class="more" data-k="texte"><summary>Texte libre</summary><div class="in"><textarea class="field" rows="3" data-in="text" placeholder="Facultatif">${esc(st.text)}</textarea></div></details>
      <p class="hint" data-hint>${hint()}</p>
    </div>${acts({ a: 'send', label: st.rating && !other ? 'Valider · Isley' : 'Valider' }, { a: 'go', v: later, label: 'Plus tard' })}`,
    actions: {
      rating: (n) => set('rating', same(st.rating, Number(n))),
      usage: (u) => set('usage', toggleIn(st.usage, u)),
      regrow: (r) => set('regrow', same(st.regrow, r)),
      send: async () => { saveText.flush(); save(sid, 'verdict', { validated: true }); await settled(); app.go(`#fiche/${sid}`); },
    },
    inputs: {
      word: (val) => { st.word = val; saveText('word', val); },
      text: (val) => { st.text = val; saveText('text', val); },
    },
    leave: () => saveText.flush(),
  };
}
