// Faux Isley en mémoire : un fetch compatible, pour les tests et pour lancer
// l'app en local sans toucher au vrai (ISLEY_FAKE=1).
const plant = (id, name, strain, status, harvested_at) => ({
  id, name, strain: { id: id * 10, name: strain }, harvested_at,
  status: { id: status === 'Success' ? 9 : 8, name: status, phase: 'harvested', since: harvested_at || '2026-11-01T10:00:00Z' },
});

export function defaultState() {
  return {
    down: false,
    pageSize: 200,
    calls: [],
    plants: [
      plant(1, 'MWHS #1', 'MWHS', 'Curing', '2026-11-20T10:00:00Z'),
      plant(2, 'Livers Big Brussels', 'Livers', 'Curing', '2026-11-22T10:00:00Z'),
      plant(3, 'Old School Mango Haze #1', 'Old School Mango Haze', 'Success', '2026-07-23T10:00:00Z'),
      plant(4, 'Old School Mango Haze #2', 'Old School Mango Haze', 'Success', '2026-07-23T10:00:00Z'),
      plant(5, 'Purple Punch #1', 'Purple Punch', 'Curing', null),
    ],
    images: { 1: [{ id: 101, plant_id: 1, url: '/uploads/plants/1/floraison.jpg', description: '', taken_on: '2026-10-30' }] },
    criteria: [
      ['Arôme', 1], ['Goût', 2], ['Effet', 3], ['Énergie (haut) ↔ corps (bas)', 6], ['Clarté (haut) ↔ brouillard (bas)', 7],
      ['Puissance', 4], ['Durée', 8], ['Combustion', 5],
    ].map(([name, id], i) => ({ id, name, sort_order: i + 1, active: true })),
    reports: [],
    nextId: 1000,
  };
}

const json = (status, data) => new Response(data === null ? null : JSON.stringify(data),
  { status, headers: { 'content-type': 'application/json' } });
const fail = (status, code) => json(status, { error: { code, message: code, details: {} } });

function page(items, url, size) {
  const start = Number(url.searchParams.get('cursor') || 0);
  const limit = Math.min(Number(url.searchParams.get('limit') || 50), size);
  const next = start + limit < items.length ? String(start + limit) : null;
  return json(200, { items: items.slice(start, start + limit), next_cursor: next });
}

export function createFakeIsley(overrides = {}) {
  const state = { ...defaultState(), ...overrides };

  async function fetch(input, init = {}) {
    const url = new URL(input);
    const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    const form = init.body instanceof FormData ? init.body : null;
    state.calls.push({ method: init.method || 'GET', url: url.toString(), headers, form, body: form ? null : init.body });
    if (state.down) throw new TypeError('fetch failed');
    if (url.pathname.startsWith('/uploads/')) {
      const known = Object.values(state.images).flat().some((i) => i.url === url.pathname);
      return known ? new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200, headers: { 'content-type': state.uploadType || 'image/jpeg' } })
        : new Response('not found', { status: 404 });
    }
    const planned = (state.failures || []).findIndex((f) => url.pathname.includes(f.path) && (!f.method || f.method === (init.method || 'GET')));
    if (planned >= 0) return fail(state.failures.splice(planned, 1)[0].status, 'boom');
    if (!headers.authorization?.startsWith('Bearer ')) return fail(401, 'unauthorized');
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = init.method || 'GET';
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : null;
    let m;

    if (method === 'GET' && path === '/plants') {
      const items = url.searchParams.get('phase') === 'harvested' ? state.plants.filter((p) => p.status.phase === 'harvested') : state.plants;
      return page(items, url, state.pageSize);
    }
    if (method === 'GET' && (m = path.match(/^\/plants\/(\d+)\/images$/))) {
      return page([...(state.images[m[1]] || [])].reverse(), url, state.pageSize);
    }
    if (method === 'POST' && (m = path.match(/^\/plants\/(\d+)\/images$/))) {
      const img = { id: state.nextId++, plant_id: Number(m[1]), url: `/uploads/plants/${m[1]}/${state.nextId}.jpg`,
        description: form?.get('description') || '', taken_on: new Date().toISOString().slice(0, 10) };
      (state.images[m[1]] ||= []).push(img);
      return json(201, img);
    }
    if (method === 'GET' && path === '/smoke-criteria') return json(200, { items: state.criteria });
    if (method === 'POST' && (m = path.match(/^\/plants\/(\d+)\/smoke-reports$/))) {
      const p = state.plants.find((x) => x.id === Number(m[1]));
      if (!p) return fail(409, 'plant_not_harvested');
      const key = headers['idempotency-key'];
      const prior = key && state.reports.find((r) => r._key === key);
      if (prior) return json(201, prior);
      const r = { id: state.nextId++, plant_id: p.id, report_date: body.report_date || new Date().toISOString().slice(0, 10),
        consumption_method: body.consumption_method || '', rating: body.rating, description: body.description || '',
        cure_days: null, scores: body.scores || [], _key: key };
      state.reports.push(r);
      return json(201, r);
    }
    if (method === 'PATCH' && (m = path.match(/^\/smoke-reports\/(\d+)$/))) {
      const r = state.reports.find((x) => x.id === Number(m[1]));
      if (!r) return fail(404, 'not_found');
      Object.assign(r, body);
      return json(200, r);
    }
    return fail(404, 'not_found');
  }

  return { fetch, state };
}
