// Audius API client (https://docs.audius.co/). Browser-only, no key, no backend.
// Metadata comes from api.audius.co/v1 (with discovered hosts as fallbacks). Audio is streamed through
// GET /tracks/{id}/stream?app_name=TruckWala, which answers with a 302 redirect to the audio file;
// the single HTMLAudioElement follows that redirect itself, so the URL is used directly as `audio.src`.
// No custom request headers are ever sent, which avoids CORS preflight requests.

export const APP_NAME = 'TruckWala';
export const PRIMARY_BASE = 'https://api.audius.co/v1';
export const DISCOVERY_URL = 'https://api.audius.co';
export const LS_API_BASE = 'tw_api_base';

const SS_GOOD_BASE = 'tw_good_base';
const SS_HOSTS = 'tw_audius_hosts';
const SS_CACHE = 'tw_cache:';

const TIMEOUT_MS = 8000;
const CACHE_TTL = 10 * 60 * 1000;
const MAX_SESSION_ENTRY = 300 * 1024;
const MAX_DISCOVERED = 4;

/* ---------- small storage helpers ---------- */
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* ignore */ } };
const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* quota / unavailable */ } };

/* ---------- typed error ---------- */
export class AudiusError extends Error {
  constructor(code, message, attempts = []) {
    super(message);
    this.name = 'AudiusError';
    this.code = code; // NETWORK | TIMEOUT | HTTP | BAD_RESPONSE | ABORTED | NO_BASE
    this.attempts = attempts; // [{ base, code, message }]
  }
}

/* ---------- URL helpers ---------- */
const isLocal = (u) => /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(u);
const trimSlash = (s) => String(s || '').trim().replace(/\/+$/, '');
const enc = encodeURIComponent;
const arr = (v) => (Array.isArray(v) ? v : []);

/** Upgrade http:// media URLs to https:// (mixed-content safe). */
export function toHttps(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('//')) return `https:${url}`;
  if (/^http:\/\//i.test(url) && !isLocal(url)) return url.replace(/^http:\/\//i, 'https://');
  return url;
}

/** Turn a host or URL into a `<host>/v1` API base. A bare origin gets "/v1" appended. */
function toApiBase(raw) {
  let b = trimSlash(raw);
  if (!b) return '';
  if (!/^https?:\/\//i.test(b)) b = `https://${b}`;
  b = toHttps(b);
  try {
    const u = new URL(b);
    if (u.pathname === '/' || u.pathname === '') return `${u.origin}/v1`;
    return trimSlash(b);
  } catch { return ''; }
}

/* ---------- base URL management ---------- */
let lastGood = trimSlash(ssGet(SS_GOOD_BASE)) || null;
let discovered = (() => {
  try { return arr(JSON.parse(ssGet(SS_HOSTS) || '[]')).map(toApiBase).filter(Boolean); } catch { return []; }
})();
let discoveryTried = discovered.length > 0;

export const getUserBase = () => trimSlash(lsGet(LS_API_BASE));

export const setApiBase = (url) => {
  const v = trimSlash(url);
  lsSet(LS_API_BASE, v);
  try { sessionStorage.removeItem(SS_GOOD_BASE); } catch { /* ignore */ }
  lastGood = null;
  clearCache();
};

/** Ordered list of bases to try: user base, last working base, primary, then discovered hosts. */
export function getApiBases() {
  const out = [];
  const add = (b) => { if (b && !out.includes(b)) out.push(b); };
  add(toApiBase(getUserBase()));
  add(lastGood);
  add(PRIMARY_BASE);
  discovered.forEach(add);
  return out;
}

export const getLastWorkingBase = () => lastGood;

/** Base used when building stream URLs for freshly normalized tracks. */
const activeBase = () => lastGood || toApiBase(getUserBase()) || PRIMARY_BASE;

/** Stream endpoint for a track id. `attempt` rotates through the known bases (used for retries). */
export function streamUrl(id, attempt = 0) {
  if (id === undefined || id === null || id === '') return '';
  const bases = getApiBases();
  const base = attempt > 0 && bases.length ? bases[attempt % bases.length] : activeBase();
  return `${base}/tracks/${enc(id)}/stream?app_name=${APP_NAME}`;
}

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
  streamChecks.clear();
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
    if (signal.aborted) { clearTimeout(timer); throw new AudiusError('ABORTED', 'Request cancelled'); }
    signal.addEventListener('abort', onAbort, { once: true });
  }
  try {
    // No custom headers: keeps this a "simple" CORS request (no preflight).
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new AudiusError('HTTP', `Server responded ${res.status}`);
    let json;
    try { json = await res.json(); } catch { throw new AudiusError('BAD_RESPONSE', 'Server returned invalid JSON'); }
    if (!json || typeof json !== 'object') throw new AudiusError('BAD_RESPONSE', 'Empty response');
    if (json.data === undefined || json.data === null) throw new AudiusError('BAD_RESPONSE', 'Response had no data');
    return json;
  } catch (err) {
    if (err instanceof AudiusError) throw err;
    if (signal && signal.aborted) throw new AudiusError('ABORTED', 'Request cancelled');
    if (timedOut) throw new AudiusError('TIMEOUT', `No response within ${Math.round(timeout / 1000)}s`);
    throw new AudiusError('NETWORK', 'Could not reach the server (offline, blocked or CORS)');
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

/** Discover healthy Audius hosts from https://api.audius.co → { data: [hostUrls] }. Never throws. */
export async function discoverHosts({ signal } = {}) {
  discoveryTried = true;
  try {
    const json = await fetchOne(DISCOVERY_URL, { signal, timeout: 5000 });
    const hosts = arr(json.data).map((h) => (typeof h === 'string' ? h : '')).filter(Boolean);
    const bases = [];
    hosts.forEach((h) => { const b = toApiBase(h); if (b && !bases.includes(b) && b !== PRIMARY_BASE) bases.push(b); });
    discovered = bases.slice(0, MAX_DISCOVERED);
    ssSet(SS_HOSTS, JSON.stringify(discovered));
  } catch (err) {
    if (err && err.code === 'ABORTED') throw err;
  }
  return discovered;
}

const withApp = (path) => (/[?&]app_name=/.test(path) ? path : `${path}${path.includes('?') ? '&' : '?'}app_name=${APP_NAME}`);

/** Core transport: resolves { json, base }. */
async function exec(path, opts = {}) {
  const { signal, cache = true, bases, timeout = TIMEOUT_MS } = opts;
  const clean = (path.startsWith('/') ? path : `/${path}`).replace(/([?&])app_name=[^&]*&?/, '$1').replace(/[?&]$/, '');
  if (cache) {
    const hit = cacheGet(clean);
    if (hit !== undefined) return { json: hit, base: lastGood || activeBase() };
    if (inflight.has(clean) && !signal) return inflight.get(clean);
  }

  const run = async () => {
    const attempts = [];
    const tried = new Set();
    const tryBases = async (list) => {
      for (const base of list) {
        if (tried.has(base)) continue;
        tried.add(base);
        try {
          const json = await fetchOne(base + withApp(clean), { signal, timeout });
          if (!bases) { lastGood = base; ssSet(SS_GOOD_BASE, base); }
          if (cache) cacheSet(clean, json);
          return { json, base };
        } catch (err) {
          if (err.code === 'ABORTED') throw err;
          attempts.push({ base, code: err.code || 'NETWORK', message: err.message });
        }
      }
      return null;
    };

    const first = bases || getApiBases();
    if (!first.length) throw new AudiusError('NO_BASE', 'No API endpoint configured');
    let out = await tryBases(first);
    if (out) return out;
    if (!bases && !discoveryTried) {
      const hosts = await discoverHosts({ signal });
      out = await tryBases(hosts);
      if (out) return out;
    }
    const last = attempts[attempts.length - 1] || {};
    throw new AudiusError(last.code || 'NETWORK', `Audius API unreachable (${attempts.length} endpoint${attempts.length === 1 ? '' : 's'} tried)`, attempts);
  };

  const pr = run();
  if (cache && !signal) {
    inflight.set(clean, pr);
    pr.then(() => inflight.delete(clean), () => inflight.delete(clean));
  }
  return pr;
}

/**
 * GET <base><path> trying each base in order. Returns the parsed JSON body ({ data, ... }).
 * `app_name=TruckWala` is appended automatically. opts: { signal, cache = true, bases, timeout }
 */
export async function request(path, opts = {}) {
  const { json } = await exec(path, opts);
  return json;
}

/* ---------- normalizers ---------- */
const pickArt = (art) => {
  if (!art) return '';
  if (typeof art === 'string') return toHttps(art);
  return toHttps(art['480x480'] || art['1000x1000'] || art['150x150'] || '');
};

/** Returns null for tracks that cannot be streamed (gated, deleted, not streamable). */
export function normalizeTrack(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  if (raw.is_streamable === false || raw.is_stream_gated || raw.is_delete || raw.is_unlisted) return null;
  if (raw.access && raw.access.stream === false) return null;
  const user = raw.user || {};
  return {
    id: String(raw.id),
    name: String(raw.title || '').trim() || 'Untitled',
    artists: user.name || user.handle || '',
    artistId: user.id ? String(user.id) : '',
    artistHandle: user.handle || '',
    verified: !!user.is_verified,
    album: '',
    genre: raw.genre || '',
    mood: raw.mood || '',
    duration: Number(raw.duration) || 0,
    playCount: Number(raw.play_count) || 0,
    image: pickArt(raw.artwork),
    streamUrl: streamUrl(raw.id),
  };
}

export function normalizePlaylist(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const owner = raw.user || {};
  const firstTrack = arr(raw.tracks)[0];
  const image = pickArt(raw.artwork) || pickArt(firstTrack?.artwork) || pickArt(owner.profile_picture);
  return {
    id: String(raw.id),
    name: String(raw.playlist_name || '').trim() || 'Untitled playlist',
    description: String(raw.description || '').trim(),
    image,
    songCount: Number(raw.track_count) || arr(raw.playlist_contents).length || 0,
    owner: owner.name || owner.handle || '',
    ownerId: owner.id ? String(owner.id) : '',
    verified: !!owner.is_verified,
    isAlbum: !!raw.is_album,
  };
}

export function normalizeArtist(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  return {
    id: String(raw.id),
    name: raw.name || raw.handle || '',
    handle: raw.handle || '',
    image: pickArt(raw.profile_picture),
    followers: Number(raw.follower_count) || 0,
    trackCount: Number(raw.track_count) || 0,
    verified: !!raw.is_verified,
  };
}

const playable = (s) => !!(s && s.streamUrl);
const mapTracks = (data) => arr(data).map(normalizeTrack).filter(playable);

/* ---------- public endpoints ---------- */
export async function searchSongs(query, { limit = 20, offset = 0, signal } = {}) {
  const json = await request(`/tracks/search?query=${enc(query)}&limit=${limit}&offset=${offset}`, { signal });
  const results = mapTracks(json.data);
  return { total: results.length, results };
}

export async function getTrendingSongs({ genre, limit = 20, time = 'week', signal } = {}) {
  const g = genre ? `&genre=${enc(genre)}` : '';
  const json = await request(`/tracks/trending?limit=${limit}&time=${time}${g}`, { signal });
  const results = mapTracks(json.data);
  return { total: results.length, results };
}

export async function searchPlaylists(query, { limit = 12, offset = 0, signal } = {}) {
  const json = await request(`/playlists/search?query=${enc(query)}&limit=${limit}&offset=${offset}`, { signal });
  const results = arr(json.data).map(normalizePlaylist).filter((p) => p && p.songCount > 0);
  return { total: results.length, results };
}

export async function getTrendingPlaylists({ limit = 12, time = 'week', signal } = {}) {
  const json = await request(`/playlists/trending?limit=${limit}&time=${time}`, { signal });
  const results = arr(json.data).map(normalizePlaylist).filter((p) => p && p.songCount > 0);
  return { total: results.length, results };
}

/** Playlist metadata plus its streamable tracks: { ...playlist, songs }. */
export async function getPlaylist(id, { signal } = {}) {
  const [meta, tracks] = await Promise.all([
    request(`/playlists/${enc(id)}`, { signal }),
    request(`/playlists/${enc(id)}/tracks`, { signal }),
  ]);
  const raw = Array.isArray(meta.data) ? meta.data[0] : meta.data;
  const pl = normalizePlaylist(raw);
  if (!pl) throw new AudiusError('BAD_RESPONSE', 'Playlist not found');
  const songs = mapTracks(tracks.data);
  if (!pl.image && songs[0]) pl.image = songs[0].image;
  return { ...pl, songCount: songs.length || pl.songCount, songs };
}

export async function searchArtists(query, { limit = 12, offset = 0, signal } = {}) {
  const json = await request(`/users/search?query=${enc(query)}&limit=${limit}&offset=${offset}`, { signal });
  const results = arr(json.data).map(normalizeArtist).filter(Boolean);
  return { total: results.length, results };
}

export async function getArtistTracks(id, { limit = 50, signal } = {}) {
  const json = await request(`/users/${enc(id)}/tracks?limit=${limit}&sort=plays`, { signal });
  return mapTracks(json.data);
}

/** Artist profile plus their streamable tracks: { ...artist, songs }. */
export async function getArtist(id, { limit = 50, signal } = {}) {
  const [meta, songs] = await Promise.all([
    request(`/users/${enc(id)}`, { signal }),
    getArtistTracks(id, { limit, signal }),
  ]);
  const raw = Array.isArray(meta.data) ? meta.data[0] : meta.data;
  const artist = normalizeArtist(raw);
  if (!artist) throw new AudiusError('BAD_RESPONSE', 'Artist not found');
  return { ...artist, songs };
}

export async function getSong(id, { signal } = {}) {
  const json = await request(`/tracks/${enc(id)}`, { signal });
  const song = normalizeTrack(Array.isArray(json.data) ? json.data[0] : json.data);
  if (!song) throw new AudiusError('BAD_RESPONSE', 'Track not available for streaming');
  return song;
}

export async function getSongsByIds(ids, { signal } = {}) {
  const list = arr(ids).filter(Boolean);
  if (!list.length) return [];
  const qs = list.map((i) => `id=${enc(i)}`).join('&');
  const json = await request(`/tracks?${qs}`, { signal });
  return mapTracks(json.data);
}

/* ---------- optional stream check (cheap, cached; null = unknown, e.g. blocked by CORS) ---------- */
const streamChecks = new Map();
export async function checkStream(id, { timeout = 5000 } = {}) {
  if (streamChecks.has(id)) return streamChecks.get(id);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let result = null;
  try {
    const res = await fetch(streamUrl(id), { method: 'HEAD', signal: ctrl.signal });
    result = res.ok;
  } catch { result = null; } finally { clearTimeout(timer); }
  if (result !== null) streamChecks.set(id, result);
  return result;
}

/**
 * Connectivity test against GET /tracks/search?query=hindi&limit=1&app_name=TruckWala.
 * With a base it tests only that URL; without one it tests the full fallback chain.
 * Resolves { ok, base, ms, error }.
 */
export async function ping(base) {
  const started = Date.now();
  try {
    const explicit = base && trimSlash(base) ? [toApiBase(base)].filter(Boolean) : undefined;
    const { json, base: used } = await exec('/tracks/search?query=hindi&limit=1', { cache: false, bases: explicit, timeout: 6000 });
    if (!arr(json.data).length) throw new AudiusError('BAD_RESPONSE', 'Endpoint answered but returned no tracks');
    return { ok: true, base: used, ms: Date.now() - started, error: '' };
  } catch (err) {
    return { ok: false, base: base || '', ms: Date.now() - started, error: err.message || 'Failed' };
  }
}
