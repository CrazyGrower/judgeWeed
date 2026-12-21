// A2 · Le nom dans le carton : un écran par carton, l'initiale au milieu de la face intérieure.
import { esc, h2, acts, head, harvestSub } from '../lib/ui.js';
import { activeBlind, candidate } from './blind-common.js';

function cartonSvg(letter) {
  return `<svg class="carton" viewBox="0 0 340 158" role="img" aria-label="Carton déplié : initiale au milieu de la face intérieure, au crayon">
    <text x="12" y="16" font-size="14" fill="#56655b">bord : jamais</text><text x="328" y="16" font-size="14" fill="#56655b" text-anchor="end">s'enroule →</text>
    <rect x="10" y="28" width="320" height="80" rx="6" fill="#fff" stroke="#cdd6ce" stroke-width="1.5"/>
    ${[32, 54, 76, 98].map((x) => `<line x1="${x}" y1="28" x2="${x}" y2="108" stroke="#b9c6bd" stroke-width="1.4" stroke-dasharray="4 3"/>`).join('')}
    <rect x="168" y="40" width="88" height="56" rx="9" fill="#cfe8d7" fill-opacity=".55" stroke="#2d5a43" stroke-width="1.6" stroke-dasharray="5 4"/>
    <text x="212" y="83" text-anchor="middle" font-size="${letter.length > 2 ? 26 : 36}" fill="#4d5752" font-family="'Bradley Hand','Segoe Print','Comic Sans MS',cursive">${esc(letter)}</text>
    <text x="12" y="130" font-size="14" fill="#56655b">plis · côté bouche</text>
    <text x="212" y="130" text-anchor="middle" font-size="14" fill="#2d5a43" font-weight="600">ici · au crayon</text>
    <text x="212" y="149" text-anchor="middle" font-size="14" fill="#56655b">face intérieure</text></svg>`;
}

export default async function blindCartons(app) {
  const a = await activeBlind(app);
  if (!a) return null;
  const cartons = a.cartons || [];
  return {
    view: () => {
      const i = app.cartonIdx || 0, c = cartons[i], h = candidate(a, c.plant_id);
      return `<div class="scroll">
      ${head({ kicker: 'À l\u2019aveugle · 2/6', title: `Carton ${i + 1} sur 2`, sub: harvestSub(c.name, h.photo_url, h.cure_days), back: '#accueil' })}
      ${h2(`Écris « ${esc(c.initial)} » avant de rouler`)}
      <div class="sec"><div class="card" style="padding:14px 10px 8px">${cartonSvg(c.initial)}</div></div>
      <ul class="rules card"><li><b>Au milieu</b>, pas au bord : rien ne se lit par le trou du filtre.</li>
        <li><b>Face intérieure</b> : celle qui finit dans la spirale.</li><li><b>Au crayon</b>, trait léger, jamais près des plis côté bouche.</li></ul>
    </div>${acts({ a: 'ok', label: `« ${esc(c.initial)} » écrit · rouler` }, { a: 'prev', label: 'Retour' })}`;
    },
    actions: {
      ok: () => { if ((app.cartonIdx || 0) === 0) { app.cartonIdx = 1; app.render(false); } else app.go('#melange'); },
      prev: () => { if ((app.cartonIdx || 0) === 1) { app.cartonIdx = 0; app.render(false); } else app.go('#accueil'); },
    },
  };
}
