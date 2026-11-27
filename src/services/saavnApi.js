// JioSaavn API client (open-source sumitkolhe/jiosaavn-api).
// Browser-only, no key, no backend. Talks to one or more public/self-hosted deployments.
// Streams are played straight from the returned downloadUrl in an <audio> element (no re-hosting).

export const LS_API_BASE = 'tw_api_base';
const LS_SETTINGS = 'tw_settings';
const SS_GOOD_BASE = 'tw_good_base';
const SS_CACHE = 'tw_cache:';

// Known public deployments of sumitkolhe/jiosaavn-api. Users can add their own in Settings.
export const DEFAULT_BASES = [
  'https://saavn.dev/api',
  'https://jiosaavn-api-privatecvc2.vercel.app',
  'https://saavn.me',
];

const TIMEOUT_MS = 8000;
const CACHE_TTL = 10 * 60 * 1000;
const MAX_SESSION_ENTRY = 300 * 1024;

/* ---------- small storage helpers ---------- */
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* ignore */ } };
const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* quota / unavailable */ } };

/* ---------- typed error ---------- */
export class SaavnError extends Error {
  constructor(code, message, attempts = []) {
    super(message);
    this.name = 'SaavnError';
    this.code = code; // NETWORK | TIMEOUT | HTTP | BAD_RESPONSE | ABORTED | NO_BASE
    this.attempts = attempts; // [{ base, code, message }]
  }
}

/* ---------- URL / text helpers ---------- */
const isLocal = (u) => /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(u);

/** Upgrade http:// media URLs to https:// (mixed-content safe). */
export function toHttps(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('//')) return `https:${url}`;
  if (/^http:\/\//i.test(url) && !isLocal(url)) return url.replace(/^http:\/\//i, 'https://');
  return url;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#039': "'", '#39': "'" };
export function decodeEntities(str) {
  if (str == null) return '';
  return String(str).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (ENTITIES[k] !== undefined) return ENTITIES[k];
    if (k[0] === '#') {
      const code = k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (Number.isFinite(code)) { try { return String.fromCodePoint(code); } catch { return m; } }
    }
    return m;
  });
}

const trimSlash = (s) => String(s || '').trim().replace(/\/+$/, '');

/* ---------- base URL management ---------- */
export const getUserBase = () => trimSlash(lsGet(LS_API_BASE));
export const setApiBase = (url) => {
  const v = trimSlash(url);
  lsSet(LS_API_BASE, v);
  try { sessionStorage.removeItem(SS_GOOD_BASE); } catch { /* ignore */ }
  lastGood = null;
  clearCache();
};

let lastGood = trimSlash(ssGet(SS_GOOD_BASE)) || null;

/** Expand a user-entered base: a bare origin is tried as "<origin>/api" first, then as-is. */
function expandBase(raw) {
  let b = trimSlash(raw);
  if (!b) return [];
  if (!/^https?:\/\//i.test(b)) b = `https://${b}`;
  b = toHttps(b);
  try {
    const u = new URL(b);
    if (u.pathname === '/' || u.pathname === '') return [`${u.origin}/api`, u.origin];
  } catch { return []; }
  return [b];
}

/** Ordered list of bases to try: user base, last working base, then defaults. */
export function getApiBases() {
  const out = [];
  const add = (b) => { if (b && !out.includes(b)) out.push(b); };
  expandBase(getUserBase()).forEach(add);
  if (lastGood) add(lastGood);
  DEFAULT_BASES.forEach((b) => expandBase(b).forEach(add));
  return out;
}

export const getLastWorkingBase = () => lastGood;

/* ---------- preferred quality ---------- */
let quality = (() => {
  try { return JSON.parse(lsGet(LS_SETTINGS) || '{}').quality || '160kbps'; } catch { return '160kbps'; }
})();
export const setPreferredQuality = (q) => { if (q) quality = String(q); };
export const getPreferredQuality = () => quality;

/* ---------- cache (memory + sessionStorage) ---------- */
const mem = new Map();
const inflight = new Map();

function cacheGet(key) {
  const now = Date.now();
  const m = mem.get(key);
  if (m && now - m.t < CACHE_TTL) return m.v;
  const raw = ssGet(SS_CACHE + key);
  if (raw) {
    try {
      const e = JSON.parse(raw);
      if (e && now - e.t < CACHE_TTL) { mem.set(key, e); return e.v; }
    } catch { /* corrupt entry */ }
  }
  return undefined;
}

function cacheSet(key, v) {
  const e = { t: Date.now(), v };
  mem.set(key, e);
  try {
    const s = JSON.stringify(e);
    if (s.length <= MAX_SESSION_ENTRY) ssSet(SS_CACHE + key, s);
  } catch { /* ignore */ }
}

export function clearCache() {
  mem.clear();
  inflight.clear();
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(SS_CACHE)).forEach((k) => sessionStorage.removeItem(k));
  } catch { /* ignore */ }
}

/* ---------- transport ---------- */
async function fetchOne(url, { signal, timeout }) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeout);
  const onAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) { clearTimeout(timer); throw new SaavnError('ABORTED', 'Request cancelled'); }
    signal.addEventListener('abort', onAbort, { once: true });
  }
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new SaavnError('HTTP', `Server responded ${res.status}`);
    let json;
    try { json = await res.json(); } catch { throw new SaavnError('BAD_RESPONSE', 'Server returned invalid JSON'); }
    if (!json || typeof json !== 'object') throw new SaavnError('BAD_RESPONSE', 'Empty response');
    if (json.success === false || json.status === 'FAILED') {
      throw new SaavnError('BAD_RESPONSE', decodeEntities(json.message || 'API reported failure'));
    }
    if (json.data === undefined) throw new SaavnError('BAD_RESPONSE', 'Response had no data');
    return json;
  } catch (err) {
    if (err instanceof SaavnError) throw err;
    if (signal && signal.aborted) throw new SaavnError('ABORTED', 'Request cancelled');
    if (timedOut) throw new SaavnError('TIMEOUT', `No response within ${Math.round(timeout / 1000)}s`);
    throw new SaavnError('NETWORK', 'Could not reach the server (offline, blocked or CORS)');
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

/**
 * GET <base><path> trying each base in order. Returns the parsed JSON body ({ data, ... }).
 * opts: { signal, cache = true, bases, timeout }
 */
export async function request(path, opts = {}) {
  const { signal, cache = true, bases, timeout = TIMEOUT_MS } = opts;
  const p = path.startsWith('/') ? path : `/${path}`;
  if (cache) {
    const hit = cacheGet(p);
    if (hit !== undefined) return hit;
    if (inflight.has(p) && !signal) return inflight.get(p);
  }

  const run = async () => {
    const list = bases || getApiBases();
    if (!list.length) throw new SaavnError('NO_BASE', 'No API endpoint configured');
    const attempts = [];
    for (const base of list) {
      try {
        const json = await fetchOne(base + p, { signal, timeout });
        if (!bases) {
          lastGood = base;
          ssSet(SS_GOOD_BASE, base);
        }
        if (cache) cacheSet(p, json);
        return json;
      } catch (err) {
        if (err.code === 'ABORTED') throw err;
        attempts.push({ base, code: err.code || 'NETWORK', message: err.message });
      }
    }
    const last = attempts[attempts.length - 1] || {};
    throw new SaavnError(last.code || 'NETWORK', `JioSaavn API unreachable (${attempts.length} endpoint${attempts.length === 1 ? '' : 's'} tried)`, attempts);
  };

  const pr = run();
  if (cache && !signal) {
    inflight.set(p, pr);
    pr.then(() => inflight.delete(p), () => inflight.delete(p));
  }
  return pr;
}

/* ---------- normalizers ---------- */
const kbps = (q) => parseInt(String(q || '').replace(/[^0-9]/g, ''), 10) || 0;
const area = (q) => { const m = String(q || '').match(/(\d+)x(\d+)/); return m ? Number(m[1]) * Number(m[2]) : 0; };

/** Pick the 500x500 cover, else the largest; strings are upgraded to 500x500 where possible. */
export function pickImage(img) {
  if (!img) return '';
  if (typeof img === 'string') return toHttps(img.replace(/-?(\d+)x(\d+)(\.\w+)$/i, (m, a, b, ext) => m.replace(`${a}x${b}`, '500x500')));
  if (Array.isArray(img) && img.length) {
    const items = img.map((i) => (typeof i === 'string' ? { quality: '', url: i } : i)).filter((i) => i && (i.url || i.link));
    if (!items.length) return '';
    const exact = items.find((i) => String(i.quality).startsWith('500x500'));
    if (exact) return toHttps(exact.url || exact.link);
    const best = [...items].sort((a, b) => area(b.quality) - area(a.quality))[0];
    const url = best.url || best.link;
    return toHttps(/\d+x\d+\.\w+$/.test(url) ? url.replace(/(\d+)x(\d+)(\.\w+)$/, '500x500$3') : url);
  }
  return '';
}

/** Choose a stream URL by preferred quality: best <= target, else the smallest above it. */
export function pickDownload(list, q = quality) {
  if (typeof list === 'string') return toHttps(list);
  if (!Array.isArray(list) || !list.length) return '';
  const items = list.map((d) => ({ k: kbps(d.quality), url: d.url || d.link })).filter((d) => d.url).sort((a, b) => a.k - b.k);
  if (!items.length) return '';
  const target = kbps(q) || 160;
  const below = items.filter((d) => d.k <= target);
  const pick = below.length ? below[below.length - 1] : items[0];
  return toHttps(pick.url);
}

function artistNames(raw) {
  const a = raw?.artists;
  const list = Array.isArray(a?.primary) && a.primary.length ? a.primary
    : Array.isArray(a?.all) && a.all.length ? a.all
      : Array.isArray(a) ? a : [];
  const names = list.map((x) => (typeof x === 'string' ? x : x?.name)).filter(Boolean);
  if (names.length) return decodeEntities(names.join(', '));
  return decodeEntities(raw?.primaryArtists || raw?.singers || raw?.subtitle || '');
}

export function normalizeSong(raw, q = quality) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const album = typeof raw.album === 'string' ? raw.album : raw.album?.name;
  return {
    id: String(raw.id),
    name: decodeEntities(raw.name || raw.title || ''),
    artists: artistNames(raw),
    album: decodeEntities(album || ''),
    duration: Number(raw.duration) || 0,
    year: raw.year || '',
    language: raw.language || '',
    image: pickImage(raw.image),
    downloadUrl: pickDownload(raw.downloadUrl, q),
  };
}

export function normalizePlaylist(raw, q = quality) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const songs = Array.isArray(raw.songs) ? raw.songs.map((s) => normalizeSong(s, q)).filter(Boolean) : undefined;
  return {
    id: String(raw.id),
    name: decodeEntities(raw.name || raw.title || ''),
    description: decodeEntities(raw.description || ''),
    image: pickImage(raw.image),
    songCount: Number(raw.songCount) || (songs ? songs.length : 0),
    ...(songs ? { songs } : {}),
  };
}

export function normalizeAlbum(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  return {
    id: String(raw.id),
    name: decodeEntities(raw.name || raw.title || ''),
    artists: artistNames(raw),
    image: pickImage(raw.image),
    year: raw.year || '',
    songCount: Number(raw.songCount) || 0,
  };
}

const arr = (v) => (Array.isArray(v) ? v : []);
const enc = encodeURIComponent;
const playable = (s) => !!(s && s.downloadUrl);

/* ---------- public endpoints ---------- */
export async function searchSongs(query, { page = 0, limit = 20, signal } = {}) {
  const json = await request(`/search/songs?query=${enc(query)}&page=${page}&limit=${limit}`, { signal });
  const results = arr(json.data?.results).map((s) => normalizeSong(s)).filter(playable);
  return { total: Number(json.data?.total) || results.length, results };
}

export async function searchPlaylists(query, { page = 0, limit = 12, signal } = {}) {
  const json = await request(`/search/playlists?query=${enc(query)}&page=${page}&limit=${limit}`, { signal });
  const results = arr(json.data?.results).map((p) => normalizePlaylist(p)).filter(Boolean);
  return { total: Number(json.data?.total) || results.length, results };
}

export async function searchAlbums(query, { page = 0, limit = 12, signal } = {}) {
  const json = await request(`/search/albums?query=${enc(query)}&page=${page}&limit=${limit}`, { signal });
  const results = arr(json.data?.results).map(normalizeAlbum).filter(Boolean);
  return { total: Number(json.data?.total) || results.length, results };
}

export async function getPlaylist(id, { limit = 100, signal } = {}) {
  const json = await request(`/playlists?id=${enc(id)}&limit=${limit}`, { signal });
  const pl = normalizePlaylist(json.data);
  if (!pl) throw new SaavnError('BAD_RESPONSE', 'Playlist not found');
  pl.songs = (pl.songs || []).filter(playable);
  return pl;
}

export async function getSong(id, { signal } = {}) {
  const json = await request(`/songs/${enc(id)}`, { signal });
  const d = Array.isArray(json.data) ? json.data[0] : json.data;
  const song = normalizeSong(d);
  if (!song) throw new SaavnError('BAD_RESPONSE', 'Song not found');
  return song;
}

export async function getSongsByIds(ids, { signal } = {}) {
  const list = arr(ids).filter(Boolean);
  if (!list.length) return [];
  const json = await request(`/songs?ids=${enc(list.join(','))}`, { signal });
  const data = Array.isArray(json.data) ? json.data : arr(json.data?.results);
  return data.map((s) => normalizeSong(s)).filter(playable);
}

/**
 * Connectivity test. With a base it tests only that URL (bare origins also try "/api");
 * without one it tests the full fallback chain.
 * Resolves { ok, base, ms, error }.
 */
export async function ping(base) {
  const started = Date.now();
  try {
    const bases = base && trimSlash(base) ? expandBase(base) : undefined;
    const json = await request('/search/songs?query=arijit&limit=1', { cache: false, bases, timeout: 6000 });
    const results = arr(json.data?.results);
    if (!results.length) throw new SaavnError('BAD_RESPONSE', 'Endpoint answered but returned no songs');
    return { ok: true, base: bases ? bases.find((b) => b) : lastGood, ms: Date.now() - started, error: '' };
  } catch (err) {
    return { ok: false, base: base || '', ms: Date.now() - started, error: err.message || 'Failed' };
  }
}
