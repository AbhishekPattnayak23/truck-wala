import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Volume2, ChevronUp, ChevronDown, AlertTriangle } from 'lucide-react';
import { LS_KEYS, RECENT_MAX, DEFAULT_SETTINGS, translations, getPlaylist } from '../data/mockData';

const YT_API_SRC = 'https://www.youtube.com/iframe_api';
const SKIP_CODES = [2, 5, 100, 101, 150];
const MAX_ERRORS = 3;
const PLAYER_CONTAINER_ID = 'yt-player-root';

const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const fmt = (s) => { const n = Math.max(0, Math.floor(s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

/* ---------- Settings ---------- */
const SettingsCtx = createContext(null);
export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load(LS_KEYS.settings, {}) }));
  const update = useCallback((p) => setSettings((s) => { const n = { ...s, ...p }; save(LS_KEYS.settings, n); return n; }), []);
  const value = useMemo(() => {
    const lang = settings.lang === 'hi' ? 'hi' : 'en';
    const loc = (o, key) => (o ? o[key + (lang === 'hi' ? 'Hi' : 'En')] : '');
    return { settings, update, lang, t: translations[lang], loc };
  }, [settings, update]);
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}
export const useSettings = () => useContext(SettingsCtx);

/* ---------- Favourites ---------- */
const FavCtx = createContext(null);
export function FavouritesProvider({ children }) {
  const [ids, setIds] = useState(() => { const v = load(LS_KEYS.favourites, []); return Array.isArray(v) ? v : []; });
  const commit = useCallback((fn) => setIds((o) => { const n = fn(o); save(LS_KEYS.favourites, n); return n; }), []);
  const value = useMemo(() => ({
    ids,
    isFav: (id) => ids.includes(id),
    toggle: (id) => commit((o) => (o.includes(id) ? o.filter((x) => x !== id) : [id, ...o])),
    remove: (id) => commit((o) => o.filter((x) => x !== id)),
    clear: () => commit(() => []),
  }), [ids, commit]);
  return <FavCtx.Provider value={value}>{children}</FavCtx.Provider>;
}
export const useFavourites = () => useContext(FavCtx);

/* ---------- YouTube player service (single instance) ---------- */
let ytPromise = null;
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytPromise) return ytPromise;
  ytPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
    if (!document.querySelector(`script[src="${YT_API_SRC}"]`)) {
      const s = document.createElement('script');
      s.src = YT_API_SRC; s.async = true;
      s.onerror = () => { ytPromise = null; try { s.remove(); } catch { /* ignore */ } reject(new Error('YT load failed')); };
      document.head.appendChild(s);
    }
  });
  return ytPromise;
}

const PlayerCtx = createContext(null);
export function PlayerProvider({ children }) {
  const { settings, update } = useSettings();
  const sRef = useRef(settings); sRef.current = settings;
  const hostRef = useRef(null);
  const pRef = useRef(null);
  const pending = useRef(null);
  const errs = useRef(0);
  const fresh = useRef(false);
  const [s, setS] = useState({ ready: false, currentId: null, isPlaying: false, loading: false, title: '', author: '', pos: 0, dur: 0, error: null, idx: 0, len: 0, volume: settings.defaultVolume });
  const sNow = useRef(s); sNow.current = s;
  const [recent, setRecent] = useState(() => { const v = load(LS_KEYS.recent, []); return Array.isArray(v) ? v : []; });
  const [toast, setToast] = useState('');
  const patch = useCallback((p) => setS((o) => ({ ...o, ...p })), []);

  useEffect(() => { if (!toast) return undefined; const id = setTimeout(() => setToast(''), 3200); return () => clearTimeout(id); }, [toast]);

  const startRef = useRef(null);
  const initing = useRef(false);

  // Lazily load the YouTube API only when playback is first requested
  const initPlayer = useCallback(() => {
    if (pRef.current || initing.current) return;
    initing.current = true;
    loadYT().then((YT) => {
      initing.current = false;
      if (pRef.current || !hostRef.current) return;
      const el = document.createElement('div');
      el.id = PLAYER_CONTAINER_ID;
      hostRef.current.appendChild(el);
      pRef.current = new YT.Player(el, {
        width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, controls: 1 },
        events: {
          onReady: () => {
            const pr = pRef.current;
            pr.setVolume(sRef.current.defaultVolume);
            patch({ ready: true });
            if (pending.current) { const id = pending.current; pending.current = null; if (startRef.current) startRef.current(id); }
          },
          onStateChange: (e) => {
            const pr = pRef.current; const d = e.data;
            if (d === 1) {
              errs.current = 0;
              if (fresh.current) { fresh.current = false; if (sRef.current.shuffle) pr.setShuffle(true); }
              const v = (pr.getVideoData && pr.getVideoData()) || {};
              const list = (pr.getPlaylist && pr.getPlaylist()) || [];
              patch({ isPlaying: true, loading: false, error: null, title: v.title || '', author: v.author || '', dur: pr.getDuration() || 0, idx: pr.getPlaylistIndex ? pr.getPlaylistIndex() : 0, len: list.length });
            } else if (d === 3) patch({ loading: true });
            else patch({ isPlaying: false, loading: false });
          },
          onError: (e) => {
            if (!SKIP_CODES.includes(e.data)) return;
            errs.current += 1;
            if (errs.current >= MAX_ERRORS) { patch({ error: 'unavailable', isPlaying: false, loading: false }); return; }
            setToast(translations[sRef.current.lang === 'hi' ? 'hi' : 'en'].skipped);
            pRef.current.nextVideo();
          },
        },
      });
    }).catch(() => { initing.current = false; pending.current = null; patch({ error: 'unavailable', loading: false, isPlaying: false }); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => {
    try { pRef.current && pRef.current.destroy(); } catch { /* ignore */ }
    pRef.current = null;
    if (hostRef.current) hostRef.current.innerHTML = '';
  }, []);

  const start = useCallback((id) => {
    errs.current = 0;
    fresh.current = true;
    setS((o) => ({ ...o, currentId: id, error: null, loading: true, pos: 0, dur: 0 }));
    setRecent((o) => { const n = [id, ...(o || []).filter((x) => x !== id)].slice(0, RECENT_MAX); save(LS_KEYS.recent, n); return n; });
    const pr = pRef.current;
    if (pr && pr.loadPlaylist) {
      try { pr.loadPlaylist({ list: id, listType: 'playlist', index: 0 }); } catch { patch({ error: 'unavailable', loading: false }); }
    } else {
      pending.current = id;
      initPlayer();
    }
  }, [initPlayer, patch]);
  startRef.current = start;

  useEffect(() => {
    if (!s.isPlaying) return undefined;
    const id = setInterval(() => {
      const pr = pRef.current;
      if (pr && pr.getCurrentTime) patch({ pos: pr.getCurrentTime() || 0, dur: pr.getDuration() || 0 });
    }, 500);
    return () => clearInterval(id);
  }, [s.isPlaying, patch]);

  const value = useMemo(() => {
    const pr = () => pRef.current;
    return {
      ...s, recent, toast, hostRef,
      shuffle: settings.shuffle, repeat: settings.repeat,
      playPlaylist: (id) => {
        const c = sNow.current;
        if (id === c.currentId && !c.error && pr() && pr().playVideo) { if (c.isPlaying) pr().pauseVideo(); else pr().playVideo(); return; }
        start(id);
      },
      toggle: () => { const p = pr(); if (!p || !sNow.current.currentId) return; if (sNow.current.isPlaying) p.pauseVideo(); else p.playVideo(); },
      next: () => pr() && pr().nextVideo(),
      prev: () => pr() && pr().previousVideo(),
      seek: (sec) => { if (pr()) { pr().seekTo(sec, true); patch({ pos: sec }); } },
      setVolume: (v) => { if (pr()) pr().setVolume(v); patch({ volume: v }); },
      toggleShuffle: () => { const n = !sRef.current.shuffle; update({ shuffle: n }); if (pr() && pr().setShuffle) pr().setShuffle(n); },
      toggleRepeat: () => { const n = sRef.current.repeat === 'all' ? 'off' : 'all'; update({ repeat: n }); if (pr() && pr().setLoop) pr().setLoop(n === 'all'); },
      dismissError: () => patch({ error: null }),
      clearRecent: () => { setRecent([]); save(LS_KEYS.recent, []); },
    };
  }, [s, recent, toast, settings.shuffle, settings.repeat, start, update, patch]);
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}
export const usePlayer = () => useContext(PlayerCtx);

/* ---------- Visible player dock (mounted once in the app shell) ---------- */
export function PlayerDock() {
  const p = usePlayer();
  const { t, loc } = useSettings();
  const [open, setOpen] = useState(false);
  const pl = getPlaylist(p.currentId);
  const full = open ? 'flex' : 'hidden lg:flex';
  const btn = 'grid place-items-center rounded-full transition active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300';
  const tog = (on) => `${btn} w-10 h-10 ${on ? 'bg-amber-400 text-[#121110]' : 'bg-[#2A241C] text-amber-200'}`;
  return (
    <section aria-label={t.nowPlaying} className="fixed z-40 bottom-14 inset-x-0 lg:bottom-0 lg:top-0 lg:left-auto lg:right-0 lg:w-[340px] bg-[#1F1B16] border-t-2 lg:border-t-0 lg:border-l-2 border-amber-500/40 max-h-[85vh] lg:max-h-none overflow-y-auto text-[#F5EBDD]">
      <div className="hidden lg:block h-1.5" style={{ background: 'repeating-linear-gradient(45deg,#FFB300 0 10px,#121110 10px 20px)' }} />
      {p.toast && <div role="status" className="mx-2 mt-2 rounded-lg bg-orange-600 text-white text-xs font-semibold px-3 py-2">{p.toast}</div>}
      {p.error && (
        <div className="m-2 rounded-lg border border-red-500/50 bg-red-950/60 p-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-red-200"><AlertTriangle size={16} />{t.playlistUnavailable}</div>
          <button onClick={() => { p.dismissError(); window.location.hash = '#/explore'; }} className="mt-2 rounded-full bg-amber-400 text-[#121110] px-3 py-1.5 text-xs font-bold">{t.tryAnother}</button>
        </div>
      )}
      <div className={open ? 'flex flex-col gap-3 p-3' : 'flex items-center gap-3 p-2 lg:flex-col lg:items-stretch lg:p-4'}>
        <div className={open ? 'w-full max-w-sm mx-auto aspect-video shrink-0' : 'w-14 h-14 shrink-0 lg:w-full lg:h-auto lg:aspect-video'}>
          <div ref={p.hostRef} className="w-full h-full bg-black rounded-lg overflow-hidden border border-amber-500/30 [&_iframe]:w-full [&_iframe]:h-full" />
        </div>
        <div className={open ? 'min-w-0 text-center' : 'min-w-0 flex-1 lg:flex-none'}>
          <p className={`font-bold text-sm lg:text-base ${open ? '' : 'truncate lg:whitespace-normal'}`}>{p.title || (pl ? loc(pl, 'title') : t.nothingPlaying)}</p>
          <p className="text-xs text-[#A89F91] truncate">
            {p.loading ? t.loading : (pl ? loc(pl, 'title') : t.tagline)}{p.len > 0 && !p.loading ? ` · ${p.idx + 1}/${p.len}` : ''}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button aria-label={t.prev} onClick={p.prev} className={`${btn} w-11 h-11 bg-[#2A241C] text-amber-200 ${open ? '' : 'hidden lg:grid'}`}><SkipBack size={20} /></button>
          <button aria-label={p.isPlaying ? t.pause : t.play} onClick={p.toggle} className={`${btn} w-12 h-12 lg:w-16 lg:h-16 bg-amber-400 text-[#121110] hover:bg-orange-400`}>
            {p.isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
          </button>
          <button aria-label={t.next} onClick={p.next} className={`${btn} w-11 h-11 bg-[#2A241C] text-amber-200`}><SkipForward size={20} /></button>
          <button aria-label="expand" onClick={() => setOpen((o) => !o)} className={`${btn} w-9 h-9 lg:hidden text-amber-200`}>{open ? <ChevronDown /> : <ChevronUp />}</button>
        </div>
        <div className={`${full} items-center gap-2 text-xs text-[#A89F91]`}>
          <span className="w-10 tabular-nums">{fmt(p.pos)}</span>
          <input type="range" aria-label="progress" min={0} max={Math.max(1, Math.floor(p.dur))} value={Math.min(Math.floor(p.pos), Math.max(1, Math.floor(p.dur)))} onChange={(e) => p.seek(Number(e.target.value))} className="flex-1 min-w-0 accent-amber-400" />
          <span className="w-10 text-right tabular-nums">{fmt(p.dur)}</span>
        </div>
        <div className={`${full} items-center gap-3`}>
          <button aria-label={t.shuffle} aria-pressed={p.shuffle} onClick={p.toggleShuffle} className={tog(p.shuffle)}><Shuffle size={18} /></button>
          <button aria-label={t.repeat} aria-pressed={p.repeat === 'all'} onClick={p.toggleRepeat} className={tog(p.repeat === 'all')}><Repeat size={18} /></button>
          <Volume2 size={18} className="text-amber-300 shrink-0" />
          <input type="range" aria-label={t.volume} min={0} max={100} value={p.volume} onChange={(e) => p.setVolume(Number(e.target.value))} className="flex-1 min-w-0 accent-amber-400" />
        </div>
      </div>
    </section>
  );
}
