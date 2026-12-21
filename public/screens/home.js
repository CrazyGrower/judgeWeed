// Accueil : session en cours sur l'aplat menthe, dernières dégustations, hall of fame, palais.
import { get } from '../lib/api.js';
import { A, esc, ico, blk, h2, stars, photo, hasPhoto } from '../lib/ui.js';
import { fmt1, dayShort, hhmm } from '../lib/format.js';
import { elapsedMinutes } from '../lib/timeline.js';
import { stepRows, nextLabel } from '../lib/steps.js';
import { activeSheet } from './common.js';

const BADGE = { sent: ['', 'Isley ✓'], pending: ['wait', 'Isley en attente'], error: ['err', 'Isley : refusé'] };

export default async function home(app) {
  const data = await get('/api/home');
  app.setActive(data.active);
  const a = data.active;
  let live = null;
  if (a && a.session.mode === 'normal') {
    const s = await get(`/api/samples/${a.samples[0].id}`).catch(() => null);
    live = { session: a.session, sample: a.samples[0], answers: s ? s.answers : {} };
    app.setClock(a.session);
  }
  const left = () => (live ? (live.session.mouth_at
    ? nextLabel(stepRows(live.answers, elapsedMinutes(live.session.mouth_at, new Date()), live.session.mouth_at))
    : 'bouche pas encore notée') : '');

  function liveBlock() {
    if (!a) return '';
    if (a.session.mode === 'blind') {
      const names = (a.session.blind_candidates || []).map((c) => esc(c.name)).join(' · ');
      return `<button class="live" ${A('go', a.session.revealed_at ? `#confrontation/${a.session.id}` : '#passages')} data-blk-end>
        <div class="top"><div class="th draw">${ico('i-blind').replace('<svg', '<svg style="width:44px;height:44px;color:var(--sapin)"')}</div>
        <div><div class="k">Session à l'aveugle</div><div class="n">${names}</div><div class="m">Passages A · B · B · A</div>
        <div class="tl"><span class="lft">${a.session.revealed_at ? 'confrontation à lire' : 'reprendre les passages'}</span></div></div></div></button>`;
    }
    const { session, sample } = live;
    return `<button class="live" ${A('go', '#session')} data-blk-end>
      <div class="top"><div class="th ${hasPhoto(sample.photo_url) ? '' : 'draw'}">${photo(sample.photo_url, sample.plant_name, 46)}</div>
        <div><div class="k">Session en cours</div><div class="n">${esc(sample.plant_name)}</div>
        <div class="m">${session.mouth_at ? `Bouche à ${hhmm(session.mouth_at)}` : 'Avant la bouche'}</div>
        <div class="tl">${session.mouth_at ? '<span class="t tnum" data-t="el">--:--</span>' : ''}<span class="lft" data-t="left">${left()}</span></div></div></div>
    </button>`;
  }

  const tile = (c) => {
    const badge = BADGE[c.isley_status];
    const img = hasPhoto(c.photo_url)
      ? `<div class="img">${photo(c.photo_url, c.name, 104)}<span class="src">${ico('i-cam')}photo Isley</span>`
      : `<div class="img draw">${photo(null, c.name, 104)}<span class="src">sans photo</span>`;
    return `<button class="tile" ${A('go', `#fiche/${c.sample_id}`)}>
      ${img}${badge ? `<span class="is ${badge[0]}">${badge[1]}</span>` : ''}</div>
      <div class="b"><div class="r">${c.rating != null ? `<b>${fmt1(c.rating)}</b>${stars(c.rating, 17)}` : '<span class="m">sans note</span>'}</div>
      <div class="n">${esc(c.name)}</div>${c.aromas.length ? `<div class="m">${c.aromas.map(esc).join(' · ')}</div>` : ''}<div class="m">${dayShort(c.date)}</div></div></button>`;
  };

  const hall = () => (data.hall_of_fame ? `${h2('Hall of fame')}<div class="pod">${data.hall_of_fame.map((c, r) => `<button class="pr" ${A('go', `#fiche/${c.sample_id}`)}>
      <span class="md md${r + 1}">${r + 1}</span><span class="pth ${hasPhoto(c.photo_url) ? '' : 'draw'}">${photo(c.photo_url, c.name, 30)}</span>
      <span class="pn"><b>${esc(c.name)}</b><i>${c.aromas.slice(0, 2).map(esc).join(' · ') || '&nbsp;'}</i></span>
      <span class="pv">${fmt1(c.rating)}<small>★</small></span></button>`).join('')}</div>` : '');

  const palate = () => {
    const p = data.palate;
    if (!p) return '';
    const axis = p.body_mean != null
      ? `<div class="pl" style="margin-top:16px">Ce que tu notes le mieux <small>(4 ★ et plus)</small></div>
        <div class="axis"><span>Tête</span><div class="ax"><i style="left:${((p.body_mean - 1) / 4) * 100}%"></i></div><span>Corps</span></div>
        <div class="pl" style="margin-top:4px; color:var(--sapin); font-weight:600">${esc(p.label)}</div>`
      : '<div class="pl" style="margin-top:16px">Pas encore de pic noté sur ce que tu notes 4 ★ et plus.</div>';
    return `${h2('Ton palais')}<div class="pal">
      ${p.aromas.length ? `<div class="pl">Arômes les plus cités</div><div class="chips">${p.aromas.map((x) => `<span>${esc(x.label)} <i>${x.count}</i></span>`).join('')}</div>` : ''}
      ${axis}</div>`;
  };

  let ticks = 0;
  return {
    view: () => `<div class="scroll">
      ${blk(false)}
      <div class="hd" ${a ? '' : 'data-blk-end style="padding-bottom:34px"'}><div class="brand">judgeWeed</div></div>
      ${liveBlock()}
      ${h2('Dernières dégustations')}
      ${data.recent.length ? `<div class="car">${data.recent.map(tile).join('')}</div>`
        : '<div class="card empty">Aucune dégustation pour l\u2019instant. La première commence en bas de l\u2019écran.</div>'}
      ${hall()}
      ${palate()}
      <div style="height:8px"></div>
    </div>
    <div class="acts"><button class="btn s" ${A('go', '#aveugle')} aria-label="À l'aveugle (A/B)">${ico('i-blind')}</button><button class="btn p" ${A('nouvelle')}>${ico('i-plus')} Nouvelle dégustation</button></div>`,
    tick: () => {
      if (++ticks % 30) return;
      const n = document.querySelector('[data-t="left"]');
      if (n) n.textContent = left();
    },
    actions: {
      nouvelle: () => {
        if (!app.active) { app.go('#contexte'); return; }
        activeSheet(app, app.active, () => { app.closePrevious = true; app.go('#contexte'); });
      },
    },
  };
}
