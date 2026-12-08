/**
 * An in-memory copy of the Express API, installed as `fetch`, so component tests run without a server.
 * It follows the real routes: /api/schede, /api/collezioni/:collection and /api/stato.
 */
import { vi } from 'vitest';

/**
 * @param {{cards?: object[], equip?: object[], domini?: object[], personaggi?: object[], state?: object}} [seed] Initial data.
 * @returns {{db: object, calls: {method: string, url: string, body: any}[], restore: () => void}}
 */
export function installFakeServer(seed = {}) {
  const db = {
    cards: seed.cards || [],
    collections: { equip: seed.equip || [], domini: seed.domini || [], personaggi: seed.personaggi || [] },
    state: seed.state || { riferimento: null, paura: 0 },
  };
  const calls = [];
  const json = (data, status = 200) => ({ ok: status < 300, status, json: async () => data });
  const upsert = (list, item) => { const i = list.findIndex((x) => x.id === item.id); if (i >= 0) list[i] = item; else list.push(item); };

  const handler = async (url, options = {}) => {
    const method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({ method, url, body });
    let m;
    if (url === '/api/schede' && method === 'GET') return json(db.cards);
    if ((m = url.match(/^\/api\/schede\/(\w+)\/([^/]+)$/))) {
      const id = decodeURIComponent(m[2]);
      if (method === 'PUT') { upsert(db.cards, { ...body, kind: m[1], id }); return json(body); }
      if (method === 'DELETE') { db.cards = db.cards.filter((c) => c.id !== id); return json({ ok: true }); }
    }
    if ((m = url.match(/^\/api\/collezioni\/(\w+)$/)) && method === 'GET') return json(db.collections[m[1]]);
    if ((m = url.match(/^\/api\/collezioni\/(\w+)\/([^/]+)$/))) {
      const id = decodeURIComponent(m[2]);
      if (method === 'PUT') { upsert(db.collections[m[1]], { ...body, id }); return json(body); }
      if (method === 'DELETE') { db.collections[m[1]] = db.collections[m[1]].filter((x) => x.id !== id); return json({ ok: true }); }
    }
    if (url === '/api/stato' && method === 'GET') return json(db.state);
    if (url === '/api/stato' && method === 'PUT') { db.state = { ...db.state, ...body }; return json(db.state); }
    return json({ error: 'not found' }, 404);
  };

  const original = globalThis.fetch;
  globalThis.fetch = vi.fn(handler);
  return { db, calls, restore: () => { globalThis.fetch = original; } };
}
