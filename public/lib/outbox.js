// File d'envoi des saisies. Chaque saisie part tout de suite ; une seule
// requête à la fois par (échantillon, étape) pour que l'ordre soit respecté.
// En cas d'échec réseau, la saisie reste en file et la dernière valeur de
// chaque clé gagne au rejeu. Pur (le transport est injecté), testé côté Node.
export class NetworkError extends Error {}

export function createOutbox({ send, onChange = () => {}, onError = () => {} }) {
  const pending = new Map(); // clé → { sampleId, step, data }
  const inflight = new Map(); // clé → promesse
  let offline = false;

  const status = () => ({ offline, pending: pending.size, inflight: inflight.size });
  const notify = () => onChange(status());

  function flushKey(key) {
    if (inflight.has(key)) return inflight.get(key).then(() => (pending.has(key) && !offline ? flushKey(key) : undefined));
    const item = pending.get(key);
    if (!item) return Promise.resolve();
    pending.delete(key);
    const p = (async () => {
      try {
        await send(item.sampleId, item.step, item.data);
        offline = false;
      } catch (e) {
        if (e instanceof NetworkError) {
          offline = true;
          // Ce qui a été saisi pendant l'envoi est plus récent : il gagne.
          const newer = pending.get(key);
          pending.set(key, { ...item, data: { ...item.data, ...(newer && newer.data) } });
        } else {
          onError(e, item);
        }
      } finally {
        inflight.delete(key);
        notify();
      }
    })();
    inflight.set(key, p);
    notify();
    return p.then(() => (pending.has(key) && !offline ? flushKey(key) : undefined));
  }

  function put(sampleId, step, partial) {
    const key = `${sampleId}|${step}`;
    const cur = pending.get(key);
    pending.set(key, { sampleId, step, data: { ...(cur && cur.data), ...partial } });
    notify();
    return flushKey(key);
  }

  // Rejeu (événement `online`, minuterie) : on retente tout ce qui attend.
  function flushAll() {
    offline = false;
    return Promise.all([...pending.keys()].map(flushKey));
  }

  // Attend que plus rien ne soit en vol (la file peut rester pleine hors ligne).
  async function settled() {
    while (inflight.size) await Promise.allSettled([...inflight.values()]);
  }

  return { put, flushAll, settled, status, pendingData: (sampleId, step) => pending.get(`${sampleId}|${step}`)?.data };
}
