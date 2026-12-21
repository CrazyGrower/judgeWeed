// Outils du parcours à l'aveugle.
import { get } from '../lib/api.js';
import { head } from '../lib/ui.js';

export const bhead = (n, title, sub, back) => head({ kicker: `À l\u2019aveugle · ${n}`, title, sub: sub ? `<span>${sub}</span>` : '', back });

// La session à l'aveugle en cours ; sinon retour à l'accueil.
export async function activeBlind(app) {
  const a = await get('/api/sessions/active');
  app.setActive(a);
  if (!a || a.session.mode !== 'blind') {
    app.toast('Pas de session à l\u2019aveugle en cours');
    app.go('#accueil');
    return null;
  }
  return a;
}

export const candidate = (a, plantId) => (a.session.blind_candidates || []).find((c) => c.plant_id === plantId) || {};
