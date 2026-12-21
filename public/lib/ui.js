// Composants de l'interface, en chaînes HTML (repris de mockups/tour3-parcours.html).
import { fmt1, cap } from './format.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const A = (a, v) => `data-a="${a}"${v !== undefined && v !== null ? ` data-v="${esc(v)}"` : ''}`;

/* ---------- Dessins vectoriels (feuille, tête de repli, icônes) ---------- */
const ANG = [-82, -56, -29, 0, 29, 56, 82], LEN = [36, 56, 74, 88, 74, 56, 36];
const LP = ANG.map((a, i) => {
  const L = LEN[i], w = L * 0.17;
  return `<path transform="rotate(${a})" d="M0 0 C ${w} ${-L * 0.28}, ${w * 0.95} ${-L * 0.7}, 0 ${-L} C ${-w * 0.95} ${-L * 0.7}, ${-w} ${-L * 0.28}, 0 0Z"/>`;
}).join('');

export const SPRITE = `
 <symbol id="leaf" viewBox="-100 -100 200 200"><g transform="translate(0,18)" fill="currentColor">${LP}<rect x="-1.6" y="0" width="3.2" height="46" rx="1.6"/></g></symbol>
 <symbol id="leafline" viewBox="-100 -100 200 200"><g transform="translate(0,18)" fill="none" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke">
   ${LP.replaceAll('<path', '<path vector-effect="non-scaling-stroke"')}
   ${ANG.map((a, i) => `<line vector-effect="non-scaling-stroke" transform="rotate(${a})" x1="0" y1="0" x2="0" y2="${-LEN[i] * 0.82}" stroke-width=".7"/>`).join('')}
   <path vector-effect="non-scaling-stroke" d="M0 0 C 2 20, -4 40, 4 80"/></g></symbol>
 <symbol id="bud" viewBox="0 0 100 140">
   <path d="M50 118 L50 138" stroke="var(--b3,#5b7a3a)" stroke-width="4" stroke-linecap="round"/>
   <path d="M47 112 C 30 112, 14 104, 6 92 C 22 92, 36 98, 47 108Z" fill="var(--b2,#4f7a3a)"/>
   <path d="M53 112 C 70 112, 86 104, 94 92 C 78 92, 64 98, 53 108Z" fill="var(--b2,#4f7a3a)"/>
   <g fill="var(--b1,#86ad5a)">
     <ellipse cx="50" cy="26" rx="12" ry="18"/><ellipse cx="40" cy="46" rx="14" ry="18"/><ellipse cx="60" cy="46" rx="14" ry="18"/>
     <ellipse cx="50" cy="58" rx="17" ry="20"/><ellipse cx="34" cy="74" rx="16" ry="18"/><ellipse cx="66" cy="74" rx="16" ry="18"/>
     <ellipse cx="50" cy="88" rx="22" ry="22"/></g>
   <g fill="var(--b2,#4f7a3a)" opacity=".55"><ellipse cx="44" cy="64" rx="6" ry="9"/><ellipse cx="58" cy="82" rx="7" ry="9"/><ellipse cx="38" cy="90" rx="6" ry="8"/><ellipse cx="55" cy="36" rx="5" ry="7"/></g>
   <g fill="none" stroke="var(--b4,#d9823b)" stroke-width="2" stroke-linecap="round">
     <path d="M48 16 c-4 -6 -2 -10 -6 -14"/><path d="M53 18 c3 -6 6 -8 6 -13"/><path d="M38 44 c-6 -2 -8 -6 -13 -6"/><path d="M64 52 c6 -2 9 1 13 -3"/>
     <path d="M30 72 c-6 0 -8 4 -13 3"/><path d="M68 70 c5 -3 8 -1 12 -4"/><path d="M50 78 c-2 -5 0 -8 -3 -11"/></g>
   <g fill="#fff" opacity=".75"><circle cx="44" cy="30" r="1.4"/><circle cx="57" cy="42" r="1.2"/><circle cx="36" cy="54" r="1.3"/><circle cx="62" cy="62" r="1.4"/>
     <circle cx="47" cy="70" r="1.1"/><circle cx="28" cy="80" r="1.3"/><circle cx="72" cy="80" r="1.2"/><circle cx="52" cy="96" r="1.4"/><circle cx="40" cy="100" r="1.1"/><circle cx="62" cy="98" r="1.2"/></g>
 </symbol>
 <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol>
 <symbol id="i-blind" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6Z"/><path d="M4 20 20 4"/></g></symbol>
 <symbol id="i-cam" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3.5l1.6-2.2h5.8L16.5 8H20v11H4z"/><circle cx="12" cy="13.3" r="3.3"/></g></symbol>
 <symbol id="i-back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="i-next" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="i-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></g></symbol>
 <symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="i-bell" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/></g></symbol>
 <symbol id="i-wait" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g></symbol>
 <symbol id="i-warn" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/></g></symbol>
 <symbol id="i-shuffle" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h3.5c4 0 6.5 10 11 10H21M3 17h3.5c1.6 0 2.9-1.6 4-3.5M13.5 10.5C14.6 8.6 15.9 7 17.5 7H21"/><path d="M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/></g></symbol>
 <symbol id="i-unroll" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="12" r="3.5"/><path d="M6.5 8.5H21v7H6.5"/><path d="M14 10.5v3"/></g></symbol>`;

export const use = (id, cls = '', st = '') => `<svg class="${cls}" style="${st}" aria-hidden="true"><use href="#${id}"/></svg>`;
export const ico = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
export const STAR = 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z';

export function stars(n, size = 16, on = '#e0a100', off = '#e8e3d6') {
  const one = `<svg viewBox="0 0 24 24" width="${size}" height="${size}"><path d="${STAR}"/></svg>`, row = one.repeat(5);
  return `<span class="stars" style="--on:${on};--off:${off}" role="img" aria-label="${fmt1(n)} sur 5"><span class="st-off">${row}</span><span class="st-on" style="width:${(n / 5) * 100}%">${row}</span></span>`;
}

/* ---------- Photo d'une récolte : photo Isley, sinon dessin de tête ---------- */
const BUD_GREEN = '--b1:#86ad5a;--b2:#4f7a3a;--b3:#5b7a3a;--b4:#d9823b';
const BUD_PURPLE = '--b1:#a58ab8;--b2:#6c5a86;--b3:#6c5a86;--b4:#e8892f';
export function bud(name, w = 40) {
  const purple = /purple|violet|grape/i.test(name || '');
  return use('bud', 'bud', `width:${w}px;height:${Math.round(w * 1.4)}px;${purple ? BUD_PURPLE : BUD_GREEN}`);
}
// Une image qui ne charge pas (Isley injoignable) est remplacée par le dessin (voir app.js),
// et on ne la redemande plus pendant la visite.
export const failedPhotos = new Set();
export const hasPhoto = (url) => Boolean(url) && !failedPhotos.has(url);
export const photo = (url, name, budW) => (hasPhoto(url)
  ? `<img src="${esc(url)}" alt="" data-bud="${budW}" data-name="${esc(name || '')}">`
  : bud(name, budW));

/* ---------- Structure d'écran ---------- */
export const blk = (small = true) => `<div class="blk ${small ? 'sm' : ''}">${use('leaf', 'lf fill')}${use('leafline', 'lf ln')}</div>`;

// En-tête d'étape : retour · minuteur (si la bouche est passée) · intertitre · titre · sous-titre.
export function head({ kicker, title, sub = '', back = '#accueil', timer = false, noBack = false }) {
  const t = timer ? `<button class="tchip" ${A('go', '#session')} aria-label="Session en cours">${ico('i-clock')}<span class="tnum" data-t="el">--:--</span></button>` : '';
  return `${blk()}<header class="ih" data-blk-end>
    <div class="ihr">${noBack ? '<span></span>' : `<button class="back" ${A('go', back)} aria-label="Retour">${ico('i-back')}</button>`}${t}</div>
    <div class="k">${kicker}</div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</header>`;
}

// Sous-titre « récolte » : vignette, nom, affinage.
export const harvestSub = (name, url, cure) =>
  `<span class="pth ${url ? '' : 'draw'}">${photo(url, name, 20)}</span><span><b>${esc(name)}</b><br>${cure == null ? 'affinage inconnu' : `${cure} j d'affinage`}</span>`;

// Boutons du bas. main/skip : { a, v, label, disabled, arrow }
export function acts(main, skip) {
  const b = (o, cls) => `<button class="btn ${cls}" ${A(o.a, o.v)} ${o.disabled ? 'disabled' : ''}>${o.label}${cls === 'p' && o.arrow !== false ? ico('i-next') : ''}</button>`;
  return `<div class="acts">${skip ? b({ label: 'Passer', ...skip }, 's txt') : ''}${main ? b(main, 'p') : ''}</div>`;
}

export const h2 = (t, extra = '') => `<h2 class="k">${t}${extra}</h2>`;
export const opt = (t) => `<span class="opt">${t}</span>`;

// Choix unique en segments. opts : [valeur, libellé][]
export const seg = (action, cur, opts, cls = '') => `<div class="seg ${cls}">${opts.map(([v, l]) =>
  `<button class="${cur !== null && cur !== undefined && String(v) === String(cur) ? 'on' : ''}" ${A(action, v)}>${l}</button>`).join('')}</div>`;
// Choix multiple en segments (mêmes boutons, plusieurs allumés).
export const segMulti = (action, picked, opts, cls = '') => `<div class="seg ${cls}">${opts.map(([v, l]) =>
  `<button class="${(picked || []).includes(v) ? 'on' : ''}" ${A(action, v)}>${l}</button>`).join('')}</div>`;
export const scale = (action, cur, ends) => `${seg(action, cur, [1, 2, 3, 4, 5].map((n) => [n, n]), 'num')}${ends ? `<div class="ends"><span>${ends[0]}</span><span>${ends[1]}</span></div>` : ''}`;
export const checks = (action, list, picked) => `<div class="cg">${list.map(([v, l]) =>
  `<button class="c ${(picked || []).includes(v) ? 'on' : ''}" ${A(action, v)}>${l}</button>`).join('')}</div>`;

export function slider(action, id, left, right, v) {
  return `<div class="sl"><div class="lab"><span>${left}</span><span>${right}</span></div>
    <div class="tr">${[1, 2, 3, 4, 5].map((n) => `<button class="${n === v ? 'on' : ''}" ${A(action, `${id}|${n}`)} aria-label="${left} ↔ ${right} : ${n} sur 5"></button>`).join('')}</div></div>`;
}

export function stepper(action, valueHtml, labels = ['moins', 'plus']) {
  return `<div class="stepper"><button ${A(action, -1)} aria-label="${labels[0]}">−</button><b class="tnum">${valueHtml}</b><button ${A(action, 1)} aria-label="${labels[1]}">+</button></div>`;
}

// Sélecteur en deux temps (état de picker.js) : familles, une seule dépliée, sous sa rangée.
export function selector(key, st) {
  const tiles = st.families.map((f) => {
    const on = st.checked.includes(f.id), open = on && st.open === f.id;
    const n = f.items.filter((i) => st.items.includes(i.id)).length;
    const lab = !on ? '' : n ? `${n} précisé${n > 1 ? 's' : ''}` : open ? 'préciser ?' : 'sans plus';
    return `<button class="fam ${on ? 'on' : ''} ${open ? 'open' : ''}" ${A('fam', `${key}|${f.id}`)} aria-pressed="${on}"><b>${esc(f.label)}</b>${lab ? `<i>${lab}</i>` : ''}</button>`;
  });
  const oi = st.families.findIndex((f) => f.id === st.open && st.checked.includes(f.id));
  if (oi >= 0) {
    const f = st.families[oi];
    tiles.splice(Math.min(oi | 1, tiles.length - 1) + 1, 0, `<div class="panel"><div class="phd"><span><b>${esc(f.label)}</b> · préciser, si tu veux</span><button class="okb" ${A('famclose', key)}>OK</button></div>
      <div class="cg">${f.items.map((i) => `<button class="c ${st.items.includes(i.id) ? 'on' : ''}" ${A('famitem', `${key}|${f.id}|${i.id}`)}>${esc(cap(i.label))}</button>`).join('')}</div></div>`);
  }
  return `<div class="fams">${tiles.join('')}</div>`;
}
