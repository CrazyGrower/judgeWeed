// Fiche d'une dégustation : tout ce qui a été saisi, et l'état de l'envoi à Isley.
import { post } from '../lib/api.js';
import { A, esc, ico, blk, h2, stars, acts, photo, hasPhoto } from '../lib/ui.js';
import { fmt1, cap, dayTime, cureDays, hoursLabel } from '../lib/format.js';
import { filled } from '../lib/steps.js';
import { loadSample, labels, familyGroups, methodText } from './common.js';

const CHART_COL = ['#2d5a43', '#e0a100', '#9a7fb4'];
const MOMENTS = [['rise', 'montée'], ['peak', 'pic'], ['end', 'fin']];

function chart(answers, sliders) {
  const W = 320, Hh = 134, xs = [44, 160, 276], y = (v) => 24 + ((v - 1) * (Hh - 48)) / 4;
  const lines = sliders.map((s, i) => {
    const pts = MOMENTS.map(([m], j) => (Number.isInteger(answers[m]?.[s.id]) ? [xs[j], y(answers[m][s.id])] : null)).filter(Boolean);
    return `<polyline class="c" stroke="${CHART_COL[i]}" points="${pts.map((p) => p.join(',')).join(' ')}"/>`
      + pts.map((p) => `<circle class="c" stroke="${CHART_COL[i]}" cx="${p[0]}" cy="${p[1]}" r="4.5"/>`).join('');
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${Hh + 24}" role="img" aria-label="Évolution des trois curseurs sur montée, pic et fin">
    ${[1, 2, 3, 4, 5].map((v) => `<line class="grid" x1="16" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}"/>`).join('')}
    <text x="16" y="13">tête · énergie · clarté</text><text x="16" y="${y(5) + 20}">corps · sédation · brouillard</text>
    ${lines}${MOMENTS.map(([, l], j) => `<text x="${xs[j]}" y="${Hh + 20}" text-anchor="middle" font-weight="600">${l}</text>`).join('')}</svg>
    <div class="lgd">${sliders.map((s, i) => `<span><i style="background:${CHART_COL[i]}"></i>${cap(s.left)} ↔ ${s.right}</span>`).join('')}</div>`;
}

export default async function fiche(app, id) {
  let data = await loadSample(id);
  const C = app.catalog, L = labels(C);
  const sid = data.sample.id;
  const expected = () => {
    const { session, answers } = data;
    return session.mode === 'normal' && session.rated_by === 'moi' && Number.isInteger(answers.verdict?.rating);
  };
  let polling = true, retrying = false;

  function islBlock() {
    const s = data.sample;
    if (retrying) return `<div class="isl ok"><b>${ico('i-wait')}Envoi à Isley…</b></div>`;
    if (s.isley_status === 'sent') {
      return `<div class="isl ok"><b>${ico('i-check')}Envoyé à Isley · smoke report #${s.isley_report_id}</b><span>Une correction mettra à jour ce même report.</span></div>`;
    }
    if (s.isley_status === 'pending') {
      return `<div class="isl wait"><b>${ico('i-wait')}Isley injoignable · en attente</b><span>La dégustation est enregistrée ; l'envoi sera rejoué tout seul.</span><button class="retry" ${A('retry')}>Réessayer</button></div>`;
    }
    if (s.isley_status === 'error') {
      return `<div class="isl err"><b>${ico('i-warn')}Isley a refusé le report</b><span>${esc(s.isley_error || 'erreur inconnue')}</span><button class="retry" ${A('retry')}>Réessayer</button></div>`;
    }
    if (expected()) {
      return polling ? `<div class="isl ok"><b>${ico('i-wait')}Envoi à Isley…</b></div>`
        : `<div class="isl wait"><b>${ico('i-wait')}Pas encore envoyé à Isley</b><span>La dégustation est enregistrée.</span><button class="retry" ${A('retry')}>Réessayer</button></div>`;
    }
    const why = data.session.mode === 'blind' ? 'Session à l\u2019aveugle : rien n\u2019est envoyé.'
      : data.session.rated_by !== 'moi' ? 'Avis d\u2019une autre personne : il reste ici.' : 'Aucune note de verdict : rien n\u2019est envoyé.';
    return `<div class="isl none"><b>Pas d'envoi à Isley</b><span>${why}</span></div>`;
  }

  const famList = (families, answer, kind) => familyGroups(families, answer).map((g) =>
    `<span class="tag"><b>${esc(g.family.label)}</b> · ${g.items.length ? g.items.map((i) => esc(kind === 'effect' ? cap(i.label) : i.label)).join(', ') : 'sans plus'}</span>`).join('');
  const kv = (k, v) => (v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : '');
  const sec = (t, body) => `${h2(t)}<div class="card fs">${body}</div>`;

  function view() {
    const { sample, session, answers: a } = data;
    const v = a.verdict || {};
    const cure = cureDays(sample.harvested_at, session.created_at);
    const meta = [dayTime(session.created_at), cure != null ? `${cure} j d\u2019affinage` : null, methodText(C, session),
      session.days_off != null ? `${session.days_off} j sans fumer` : null,
      session.company ? (session.company === 'seul' ? 'Seul' : 'Accompagné') : null,
      session.rated_by !== 'moi' ? `noté par ${esc(session.rated_by)}` : null].filter(Boolean).join(' · ');
    const tags = [...(v.usage || []).map(cap), v.regrow ? `Recultiver : ${v.regrow}` : null].filter(Boolean);
    const img = hasPhoto(sample.photo_url);

    const aspect = filled(a.aspect) ? sec('Aspect', `${(a.aspect.items || []).length ? `<div class="kv col"><div class="tags" style="margin-top:0">${a.aspect.items.map((x) => `<span class="tag">${esc(L('aspect', x))}</span>`).join('')}</div></div>` : ''}
      ${a.aspect.frost ? `<div class="kv"><span>Givre</span>${stars(a.aspect.frost, 16)}</div>` : ''}`) : '';
    const noses = [['nose_jar', 'Au bocal'], ['nose_crumbled', 'Effrité']].filter(([k]) => filled(a[k]));
    const nose = noses.length ? sec('Nez', noses.map(([k, l]) => `<div class="kv col"><span>${l}${a[k].intensity ? ` · intensité ${a[k].intensity}/5` : ''}</span>
      <div class="tags">${famList(C.aromas, a[k])}${a[k].note ? `<span class="tag">« ${esc(a[k].note)} »</span>` : ''}</div></div>`).join('')) : '';
    const m = a.mouth;
    const cendre = m ? [m.ash, m.regular === true ? 'régulière' : m.regular === false ? 'irrégulière' : null].filter(Boolean).join(', ') : '';
    const mouth = filled(m) ? sec('Bouche', `${familyGroups(C.aromas, m).length ? `<div class="kv col"><div class="tags" style="margin-top:0">${famList(C.aromas, m)}</div></div>` : ''}
      ${m.fidelity ? `<div class="kv"><span>Fidélité au nez</span>${stars(m.fidelity, 16)}</div>` : ''}
      ${kv('Texture', (m.texture || []).map(cap).join(', '))}${kv('Persistance', cap(m.persistence))}${kv('Cendre', cap(cendre))}`) : '';
    const effs = MOMENTS.filter(([k]) => filled(a[k]));
    const ress = [...effs].reverse().map(([k]) => a[k]).find((x) => familyGroups(C.effects, x).length);
    const power = MOMENTS.filter(([k]) => a[k]?.puissance).map(([k, l]) => `${l} ${a[k].puissance}`).join(' · ');
    const effect = effs.length ? sec('Effet', `${chart(a, C.sliders)}${kv('Puissance', power)}
      ${ress ? `<div class="kv col"><span>Ressentis${ress === a.peak ? ' au pic' : ''}</span><div class="tags">${famList(C.effects, ress, 'effect')}</div></div>` : ''}
      ${kv('Montée', a.rise?.onset)}${kv('Durée · descente', [hoursLabel(a.end?.duration_h), cap(a.end?.comedown)].filter(Boolean).join(' · '))}`) : '';

    return `<div class="scroll">
      ${blk()}<header class="ih" style="padding-bottom:12px"><div class="ihr"><button class="back" ${A('go', '#accueil')} aria-label="Retour">${ico('i-back')}</button></div>
        <div class="k">Fiche de dégustation</div></header>
      <div class="hero">
        <div class="img ${img ? '' : 'draw'}" data-blk-end="mid">${photo(sample.photo_url, sample.plant_name, 110)}${img ? `<span class="src">${ico('i-cam')}${a.aspect?.photo === 'new' ? 'nouvelle photo' : 'photo Isley'}</span>` : '<span class="src">sans photo</span>'}</div>
        <div class="r">${Number.isInteger(v.rating) ? `<b>${fmt1(v.rating)}</b>${stars(v.rating, 22)}` : '<span class="pl">sans note</span>'}</div>
        <div class="n">${esc(sample.plant_name || `Échantillon ${sample.letter}`)}</div>${v.word ? `<div class="w">« ${esc(v.word)} »</div>` : ''}
        <div class="m">${meta}</div>
        ${tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag strong">${esc(t)}</span>`).join('')}</div>` : ''}
        ${v.text ? `<p class="m" style="margin-top:10px">${esc(v.text)}</p>` : ''}
      </div>
      ${islBlock()}
      ${aspect}${nose}${mouth}${effect}
      <div style="height:8px"></div>
    </div>${acts({ a: 'go', v: '#accueil', label: 'Accueil', arrow: false }, { a: 'fix', label: 'Corriger' })}`;
  }

  const ctrl = {
    view,
    actions: {
      retry: async () => {
        retrying = true;
        app.render();
        try {
          data.sample = await post(`/api/samples/${sid}/isley-retry`);
        } catch {
          app.toast('Pas de réseau : nouvel essai plus tard.');
        }
        retrying = false;
        polling = false;
        app.render();
        if (data.sample.isley_status === 'pending') app.toast('Toujours injoignable · nouvel essai automatique dans 10 min');
      },
      fix: () => {
        const steps = [['aspect', 'Aspect'], ['nez', 'Nez'], ['bouche', 'Bouche'], ['montee', 'Effet · montée'], ['pic', 'Effet · pic'], ['fin', 'Effet · fin'], ['verdict', 'Verdict']];
        app.sheet(`<div class="sheet" data-a="closeSheet"><div class="in" data-a="noop">
          <h3>Corriger</h3><p>L'étape se rouvre avec ses réponses.${data.sample.isley_status === 'sent' ? ' Le smoke report d\u2019Isley est mis à jour, sans en créer un autre.' : ''}</p>
          <div class="pod" style="margin:0">${steps.map(([r, l]) => `<button class="stp" ${A('go', `#${r}/${sid}`)}><span class="pn"><b>${l}</b></span><span class="chev"></span></button>`).join('')}</div></div></div>`);
      },
    },
  };

  // L'envoi part en arrière-plan au verdict : on relit l'état quelques secondes après.
  (async () => {
    for (const ms of [1200, 2500, 4000]) {
      await new Promise((r) => setTimeout(r, ms));
      if (app.cur !== ctrl) return;
      try {
        const fresh = await loadSample(sid);
        const changed = fresh.sample.isley_status !== data.sample.isley_status;
        data = fresh;
        if (changed && !retrying) app.render();
        if (data.sample.isley_status !== 'none' || !expected()) break;
      } catch { /* réseau : on garde l'affichage */ }
    }
    polling = false;
    if (app.cur === ctrl && !retrying) app.render();
  })();
  return ctrl;
}
