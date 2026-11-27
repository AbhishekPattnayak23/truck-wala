/**
 * UNIFIED DATA ADAPTER — PROTOTYPE MODE
 *
 * This build was scoped by the platform as a prototype: there is no Express
 * server and no SQLite database. This adapter keeps the SAME call surface as the
 * full-stack one, but stores records in the browser (localStorage) with a small
 * simulated latency, so components written against `api.get/post/put/del` work
 * unchanged whether the app runs as a prototype or is later promoted to a
 * full-stack build.
 *
 * Collections are keyed per resource path, e.g. api.get('/courses') stores under
 * `vibe_db_courses`. Seed initial records by importing mock data and calling
 * `api.seed('/courses', records)` once at startup.
 */

const LATENCY_MS = 80;
const PREFIX = 'vibe_db_';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readTable(collection) {
  try {
    const raw = localStorage.getItem(PREFIX + collection);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTable(collection, rows) {
  try {
    localStorage.setItem(PREFIX + collection, JSON.stringify(rows));
  } catch {
    /* storage full or unavailable — prototype keeps working in memory */
  }
}

function parseEndpoint(endpoint) {
  const clean = String(endpoint || '').split('?')[0].replace(/^\/+|\/+$/g, '');
  const parts = clean.split('/').filter(Boolean);
  const [collection, id] = parts;
  return { collection: collection || 'records', id };
}

function nextId() {
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function request(method, endpoint, options = {}) {
  await sleep(LATENCY_MS);
  const { collection, id } = parseEndpoint(endpoint);
  const rows = readTable(collection);
  const body = options.body ? JSON.parse(options.body) : {};

  if (method === 'GET' && !id) return rows;
  if (method === 'GET') {
    const found = rows.find((row) => String(row.id) === String(id));
    if (!found) throw new Error(`Not found: ${endpoint}`);
    return found;
  }
  if (method === 'POST') {
    const created = { id: nextId(), createdAt: new Date().toISOString(), ...body };
    writeTable(collection, [...rows, created]);
    return created;
  }
  if (method === 'PUT' || method === 'PATCH') {
    if (!id) throw new Error(`PUT requires an id: ${endpoint}`);
    const idx = rows.findIndex((row) => String(row.id) === String(id));
    if (idx === -1) throw new Error(`Not found: ${endpoint}`);
    const updated = { ...rows[idx], ...body, updatedAt: new Date().toISOString() };
    rows[idx] = updated;
    writeTable(collection, rows);
    return updated;
  }
  if (method === 'DELETE') {
    if (!id) throw new Error(`DELETE requires an id: ${endpoint}`);
    writeTable(collection, rows.filter((row) => String(row.id) !== String(id)));
    return { success: true };
  }
  throw new Error(`Unsupported method: ${method}`);
}

export const api = {
  get: (endpoint) => request('GET', endpoint),
  post: (endpoint, data) => request('POST', endpoint, { body: JSON.stringify(data) }),
  put: (endpoint, data) => request('PUT', endpoint, { body: JSON.stringify(data) }),
  patch: (endpoint, data) => request('PATCH', endpoint, { body: JSON.stringify(data) }),
  delete: (endpoint) => request('DELETE', endpoint),
  del: (endpoint) => request('DELETE', endpoint),
  /** Seed a collection from mock records (call once on app start). */
  seed: (endpoint, records) => {
    const { collection } = parseEndpoint(endpoint);
    if (readTable(collection).length === 0 && Array.isArray(records)) {
      writeTable(collection, records.map((r) => ({ id: r.id || nextId(), ...r })));
    }
    return readTable(collection);
  },
};

export default api;
