// Coquille de l'application : routeur sur le hash, rendu, actions, minuteur et rappels.
import * as api from './lib/api.js';
import { SPRITE, A, esc, bud, ico, acts, blk, failedPhotos } from './lib/ui.js';
import { mmss } from './lib/format.js';
import { elapsedMinutes } from './lib/timeline.js';
import { filled } from './lib/steps.js';
import home from './screens/home.js';
import context from './screens/context.js';
import aspect from './screens/aspect.js';
import nose from './screens/nose.js';
import mouth from './screens/mouth.js';
import session from './screens/session.js';
import effect from './screens/effect.js';
import verdict from './screens/verdict.js';
import fiche from './screens/fiche.js';
import blindPick from './screens/blind-pick.js';
import blindCartons from './screens/blind-cartons.js';
import blindShuffle from './screens/blind-shuffle.js';
import blindPass, { blindSample } from './screens/blind-pass.js';
import blindPreference from './screens/blind-preference.js';
import blindReveal from './screens/blind-reveal.js';
import blindCompare from './screens/blind-compare.js';

const ROUTES = {
  accueil: home, contexte: context, aspect, nez: nose, bouche: mouth, session,
  montee: (app, id) => effect(app, 'rise', id), pic: (app, id) => effect(app, 'peak', id), fin: (app, id) => effect(app, 'end', id),
  verdict, fiche,
  aveugle: blindPick, carton: blindCartons, melange: blindShuffle, passages: blindPass, echantillon: blindSample,
  preference: blindPreference, reveler: blindReveal, confrontation: blindCompare,
};

const $ = (q) => document.querySelector(q);
const view = $('#view');
let seq = 0;

export const app = {
  catalog: null,
  cur: null, // écran monté : { view(), actions, inputs, tick?, leave? }
  route: '',
  clock: null, // mouth_at de la session affichée (minuteur de l'en-tête)
  active: undefined, // dernière session active connue (null = aucune)
  closePrevious: false,
  openDetails: new Set(),
  sheetActions: null,

  go(hash) {
    if (location.hash === hash) load();
    else location.hash = hash;
  },
  render(keep = true) {
    if (!this.cur) return;
    const sc = view.querySelector('.scroll'), y = keep && sc ? sc.scrollTop : 0;
    view.innerHTML = this.cur.view();
    view.querySelectorAll('details[data-k]').forEach((d) => { if (this.openDetails.has(d.dataset.k)) d.open = true; });
    updateClock();
    sizeBlock();
    const ns = view.querySelector('.scroll');
    if (ns) ns.scrollTop = y;
  },
  toast(msg, btn) {
    const t = $('#toast');
    t.innerHTML = `<span>${msg}</span>${btn ? `<button ${A('go', btn.go)}>${btn.label}</button>` : ''}`;
    t.classList.add('show');
    clearTimeout(this._toast);
    this._toast = setTimeout(() => t.classList.remove('show'), btn ? 9000 : 2800);
  },
  sheet(html, actions = null) {
    $('#sheet').innerHTML = html || '';
    this.sheetActions = html ? actions : null;
  },
  setClock(sessionRow) {
    this.clock = sessionRow && sessionRow.mouth_at && !sessionRow.closed_at ? sessionRow.mouth_at : null;
  },
  setActive(a) { this.active = a || null; },
};
window.judgeWeed = app; // pratique pour le débogage

/* ---------- Rendu ---------- */
function sizeBlock() {
  const b = view.querySelector('.blk'), e = view.querySelector('[data-blk-end]'), sc = view.querySelector('.scroll');
  if (!b || !e || !sc) return;
  const r = e.getBoundingClientRect(), top = sc.getBoundingClientRect().top - sc.scrollTop;
  b.style.height = Math.round((e.dataset.blkEnd === 'mid' ? r.top + r.height / 2 : r.bottom) - top) + 'px';
}

function updateClock() {
  if (!app.clock) return;
  const t = mmss((Date.now() - new Date(app.clock)) / 1000);
  document.querySelectorAll('[data-t="el"]').forEach((n) => { n.textContent = t; });
}

function errorScreen(e, retryHash) {
  const offline = e instanceof api.NetworkError;
  const isley = e instanceof api.ApiError && e.data && e.data.error === 'isley_unreachable';
  const msg = offline ? 'Le serveur ne répond pas. Reconnecte-toi au Wi-Fi ou au VPN.'
    : isley ? 'Isley est injoignable pour l\u2019instant : la liste des récoltes vient de lui.'
      : e instanceof api.ApiError && e.status === 404 ? 'Cette page n\u2019existe pas (ou plus).'
        : `Erreur inattendue (${esc(e.message)}).`;
  return {
    view: () => `<div class="scroll">${blk()}<header class="ih" data-blk-end><div class="ihr"><button class="back" ${A('go', '#accueil')} aria-label="Retour">${ico('i-back')}</button></div>
      <div class="k">judgeWeed</div><h1>${offline ? 'Pas de réseau' : isley ? 'Isley injoignable' : 'Oups'}</h1></header>
      <div class="card err-card"><span>${msg}</span><button class="retry" ${A('go', retryHash)}>Réessayer</button></div></div>
      ${acts({ a: 'go', v: '#accueil', label: 'Accueil', arrow: false })}`,
    actions: {},
  };
}

/* ---------- Routeur ---------- */
async function load() {
  const hash = location.hash || '#accueil';
  const [name, ...params] = decodeURIComponent(hash.slice(1)).split('/');
  const screen = ROUTES[name] || ROUTES.accueil;
  const token = ++seq;
  if (app.cur && app.cur.leave) app.cur.leave();
  app.sheet(null);
  // Une bulle « Noter » qui mène à l'écran qu'on ouvre n'a plus lieu d'être.
  const tb = $('#toast button');
  if (tb && tb.dataset.v === hash) $('#toast').classList.remove('show');
  app.openDetails = new Set();
  app.route = name;
  refreshActive();
  let ctrl;
  try {
    app.clock = null;
    ctrl = await screen(app, ...params);
  } catch (e) {
    if (token !== seq) return;
    if (!(e instanceof api.ApiError) && !(e instanceof api.NetworkError)) console.error(e);
    ctrl = errorScreen(e, hash);
  }
  if (token !== seq || !ctrl) return; // une autre navigation a pris la main
  app.cur = ctrl;
  app.render(false);
}

async function refreshActive() {
  try { app.setActive(await api.get('/api/sessions/active')); } catch { /* sans réseau : on garde la dernière */ }
}

/* ---------- Actions ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v;
  if (a === 'noop') return;
  e.preventDefault();
  if (a === 'go') { app.sheet(null); app.go(v); return; }
  if (a === 'closeSheet') { app.sheet(null); return; }
  const f = (app.sheetActions && app.sheetActions[a]) || (app.cur && app.cur.actions && app.cur.actions[a]);
  if (f) f(v, el, e);
});
for (const type of ['input', 'change']) {
  document.addEventListener(type, (e) => {
    const k = e.target.dataset && e.target.dataset[type === 'input' ? 'in' : 'change'];
    const f = k && app.cur && app.cur.inputs && app.cur.inputs[k];
    if (f) f(e.target.value, e.target, e);
  });
}
// Les replis <details> gardent leur état d'un rendu à l'autre.
document.addEventListener('toggle', (e) => {
  const k = e.target.dataset && e.target.dataset.k;
  if (k) (e.target.open ? app.openDetails.add(k) : app.openDetails.delete(k));
}, true);
// Une photo Isley qui ne charge pas est remplacée par le dessin de tête.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName !== 'IMG' || !img.dataset.bud) return;
  failedPhotos.add(img.getAttribute('src'));
  if (img.parentElement) img.parentElement.classList.add('draw');
  img.outerHTML = bud(img.dataset.name, Number(img.dataset.bud));
}, true);
addEventListener('resize', sizeBlock);
addEventListener('hashchange', load);

/* ---------- Minuteur et rappels (+15 montée, +45 pic, une fois chacun) ---------- */
let reminding = false;
async function remind() {
  const a = app.active;
  if (reminding || !a || a.session.mode !== 'normal' || !a.session.mouth_at || a.session.closed_at) return;
  const min = elapsedMinutes(a.session.mouth_at, new Date());
  const key = (n) => `judgeweed-rappel-${a.session.id}-${n}`;
  const which = min >= 45 && !localStorage.getItem(key(45)) ? 45 : min >= 15 && min < 45 && !localStorage.getItem(key(15)) ? 15 : null;
  if (!which) return;
  reminding = true;
  try {
    const sampleId = a.samples[0].id;
    const { answers } = await api.get(`/api/samples/${sampleId}`);
    localStorage.setItem(key(which), '1');
    if (which === 45) localStorage.setItem(key(15), '1');
    if (filled(answers.peak) || (which === 15 && filled(answers.rise))) return;
    const route = which === 45 ? 'pic' : 'montee';
    const msg = which === 45 ? '+45 min · c\u2019est l\u2019heure du pic' : '+15 min · c\u2019est l\u2019heure de la montée';
    if (app.route !== route) app.toast(msg, { label: 'Noter', go: `#${route}/${sampleId}` });
    // En plus, si le navigateur le permet ; rien n'en dépend.
    try {
      if ('Notification' in window && Notification.permission === 'granted') new Notification('judgeWeed', { body: msg, tag: `judgeweed-${which}` });
    } catch { /* Android exige un service worker : la bulle suffit */ }
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate([200, 100, 200]);
  } catch { /* réseau : on réessaiera à la seconde suivante */ } finally {
    reminding = false;
  }
}

setInterval(() => {
  updateClock();
  if (app.cur && app.cur.tick) app.cur.tick();
  remind();
}, 1000);

/* ---------- Démarrage ---------- */
(async function boot() {
  $('#sprite').innerHTML = SPRITE;
  try {
    app.catalog = await api.get('/api/catalog');
  } catch (e) {
    app.cur = errorScreen(e, location.hash || '#accueil');
    app.cur.actions = {};
    view.innerHTML = app.cur.view().replace(`data-a="go" data-v="${esc(location.hash || '#accueil')}"`, 'data-a="reload"');
    app.cur.actions.reload = () => location.reload();
    return;
  }
  // Rouvrir l'app pendant une session la rouvre sur la session.
  const h = location.hash.slice(1);
  if (!h || h === 'accueil') {
    try {
      const a = await api.get('/api/sessions/active');
      app.setActive(a);
      if (a) history.replaceState(null, '', `#${a.session.mode === 'blind' ? 'passages' : 'session'}`);
    } catch { /* l'accueil dira ce qu'il en est */ }
  }
  load();
})();
