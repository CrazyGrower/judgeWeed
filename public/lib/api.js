// Accès au serveur. Les saisies passent par la file (outbox.js) : envoi
// immédiat, bandeau « Pas enregistré » et rejeu automatique si le réseau manque.
import { createOutbox, NetworkError } from './outbox.js';

export { NetworkError };
export class ApiError extends Error {
  constructor(status, data) {
    super((data && data.error) || `HTTP ${status}`);
    this.status = status;
    this.data = data;
  }
}

export async function request(method, url, body, { type } = {}) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    if (type) { init.headers['content-type'] = type; init.body = body; }
    else { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(body); }
  }
  let r;
  try {
    r = await fetch(url, init);
  } catch {
    throw new NetworkError('réseau injoignable');
  }
  if (r.status === 204) return null;
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, data);
  return data;
}

export const get = (url) => request('GET', url);
export const post = (url, body) => request('POST', url, body);
export const patch = (url, body) => request('PATCH', url, body);
export const put = (url, body) => request('PUT', url, body);

async function sendStep(sampleId, step, data) {
  try {
    return await request('PUT', `/api/samples/${sampleId}/steps/${step}`, data);
  } catch (e) {
    // Un mandataire (NPM) répond 502/504 quand le serveur est injoignable : même traitement.
    if (e instanceof ApiError && e.status >= 502) throw new NetworkError(e.message);
    throw e;
  }
}

function showBanner({ offline, pending }) {
  const bar = globalThis.document && document.getElementById('netbar');
  if (bar) bar.classList.toggle('show', offline && pending > 0);
}

const outbox = createOutbox({
  send: sendStep,
  onChange: showBanner,
  onError: (e, item) => console.warn('saisie refusée', item.step, e.message),
});

// Enregistre une saisie partielle d'une étape (fusion côté serveur).
export const save = (sampleId, step, partial) => outbox.put(sampleId, step, partial);
export const settled = () => outbox.settled();
export const flushAll = () => outbox.flushAll();

if (globalThis.window && globalThis.addEventListener) {
  addEventListener('online', () => outbox.flushAll());
  setInterval(() => { if (outbox.status().pending) outbox.flushAll(); }, 15000);
}
