// Seul module qui parle à Isley (API v1). La clé ne quitte jamais le serveur.
export class IsleyError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

const TIMEOUT_MS = 8000;

export function createIsley({ baseUrl, key, fetch = globalThis.fetch }) {
  const root = baseUrl.replace(/\/$/, '') + '/api/v1';

  async function call(method, path, { body, form, headers = {} } = {}) {
    const init = { method, headers: { authorization: `Bearer ${key}`, accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS) };
    if (form) init.body = form;
    else if (body !== undefined) { init.body = JSON.stringify(body); init.headers['content-type'] = 'application/json'; }
    let res;
    try {
      res = await fetch(root + path, init);
    } catch (e) {
      throw new IsleyError(0, 'unreachable', `Isley injoignable : ${e.message}`);
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const err = data?.error || {};
      throw new IsleyError(res.status, err.code || `http_${res.status}`, err.message);
    }
    return data;
  }

  async function all(path) {
    const items = [];
    let cursor = null;
    do {
      const sep = path.includes('?') ? '&' : '?';
      const page = await call('GET', `${path}${sep}limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
      items.push(...page.items);
      cursor = page.next_cursor;
    } while (cursor);
    return items;
  }

  return {
    listHarvestedPlants: () => all('/plants?phase=harvested'),
    listImages: (plantId) => all(`/plants/${plantId}/images`),
    listCriteria: async () => (await call('GET', '/smoke-criteria')).items,
    createReport: (plantId, body, idempotencyKey) =>
      call('POST', `/plants/${plantId}/smoke-reports`, { body, headers: { 'idempotency-key': idempotencyKey } }),
    updateReport: (id, body) => call('PATCH', `/smoke-reports/${id}`, { body }),
    uploadImage: (plantId, bytes, mime, description) => {
      const form = new FormData();
      form.append('image', new Blob([bytes], { type: mime }), 'tete');
      form.append('description', description);
      return call('POST', `/plants/${plantId}/images`, { form });
    },
  };
}
