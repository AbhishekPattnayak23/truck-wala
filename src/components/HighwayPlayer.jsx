import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Volume2, VolumeX, ChevronUp, ChevronDown, AlertTriangle, ListMusic, Loader2, RefreshCw } from 'lucide-react';
import { LS_KEYS, RECENT_MAX, DEFAULT_SETTINGS, translations } from '../data/mockData';
import { setApiBase, getUserBase, streamUrl } from '../services/audiusApi';
import { SongCover, SpinningDisc, TruckArtBorder } from './TruckArt';

const MAX_ERRORS = 3;
const STALL_MS = 12000;

const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const fmt = (s) => { const n = Math.max(0, Math.floor(s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const REPEATS = ['off', 'all', 'one'];

/* ---------- Settings ---------- */
const SettingsCtx = createContext(null);
export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    const s = { ...DEFAULT_SETTINGS, ...load(LS_KEYS.settings, {}) };
    delete s.quality; // legacy setting from the previous provider
    if (s.apiBase && !getUserBase()) setApiBase(s.apiBase);
    return s;
  });
  const update = useCallback((p) => {
    if (p && 'apiBase' in p) setApiBase(p.apiBase);
    setSettings((s) => { const n = { ...s, ...p }; save(LS_KEYS.settings, n); return n; });
  }, []);
  const value = useMemo(() => {
    const lang = settings.lang === 'hi' ? 'hi' : 'en';
    const loc = (o, key) => (o ? o[key + (lang === 'hi' ? 'Hi' : 'En')] : '');
    return { settings, update, lang, t: translations[lang], loc };
  }, [settings, update]);
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}
export const useSettings = () => useContext(SettingsCtx);

/* ---------- Favourites (full song objects, usable even when the API is down) ---------- */
const FavCtx = createContext(null);
/** Persisted songs from the previous provider carry no streamUrl and cannot be played - drop them. */
const isPlayable = (s) => !!(s && s.id && typeof s.streamUrl === 'string' && s.streamUrl.includes('/tracks/'));
export function FavouritesProvider({ children }) {
  const [songs, setSongs] = useState(() => { const v = load(LS_KEYS.favourites, []); return Array.isArray(v) ? v.filter(isPlayable) : []; });
  const commit = useCallback((fn) => setSongs((o) => { const n = fn(o); save(LS_KEYS.favourites, n); return n; }), []);
  const value = useMemo(() => ({
    songs,
    ids: songs.map((s) => s.id),
    isFav: (id) => songs.some((s) => s.id === id),
    toggle: (song) => { if (!song || !song.id) return; commit((o) => (o.some((s) => s.id === song.id) ? o.filter((s) => s.id !== song.id) : [song, ...o])); },
    remove: (id) => commit((o) => o.filter((s) => s.id !== id)),
    clear: () => commit(() => []),
  }), [songs, commit]);
  return <FavCtx.Provider value={value}>{children}</FavCtx.Provider>;
}
export const useFavourites = () => useContext(FavCtx);

/* ---------- Player: one HTMLAudioElement for the whole app ---------- */
const PlayerCtx = createContext(null);
const ProgCtx = createContext({ pos: 0, dur: 0 });
export const usePlayer = () => useContext(PlayerCtx);
export const usePlayerProgress = () => useContext(ProgCtx);

export function PlayerProvider({ children }) {
  const { settings, update, t } = useSettings();
  const shuffle = !!settings.shuffle;
  const repeat = REPEATS.includes(settings.repeat) ? settings.repeat : 'off';

  const audioRef = useRef(null);
  const qRef = useRef([]);
  const idxRef = useRef(0);
  const shufRef = useRef(shuffle); shufRef.current = shuffle;
  const repRef = useRef(repeat); repRef.current = repeat;
  const tRef = useRef(t); tRef.current = t;
  const errs = useRef(0);
  const hist = useRef([]);
  const played = useRef(new Set());
  const actRef = useRef({});
  const retryRef = useRef({ id: null, n: 0 });
  const stallRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const [prog, setProg] = useState({ pos: 0, dur: 0 });
  const [volume, setVol] = useState(() => {
    const v = load(LS_KEYS.player, {}).volume;
    return typeof v === 'number' ? clamp(v, 0, 100) : clamp(Number(settings.defaultVolume) || 80, 0, 100);
  });
  const volRef = useRef(volume);
  const [recent, setRecent] = useState(() => { const v = load(LS_KEYS.recent, []); return Array.isArray(v) ? v.filter(isPlayable).slice(0, RECENT_MAX) : []; });

  useEffect(() => { if (!toast) return undefined; const id = setTimeout(() => setToast(''), 3200); return () => clearTimeout(id); }, [toast]);
  useEffect(() => { save(LS_KEYS.player, { volume, shuffle, repeat }); }, [volume, shuffle, repeat]);

  /* ----- playback logic (re-assigned each render; stable wrappers below call the latest) ----- */
  const halt = () => { setPlaying(false); setLoading(false); setProg((p) => ({ ...p, pos: 0 })); };

  const playAt = (i, list) => {
    const a = audioRef.current;
    const q = list || qRef.current;
    const song = q[i];
    if (!a || !song) return;
    if (list) { qRef.current = list; setQueue(list); }
    idxRef.current = i; setIndex(i);
    setError(null); setLoading(true); setProg({ pos: 0, dur: song.duration || 0 });
    setRecent((o) => { const n = [song, ...(o || []).filter((x) => x.id !== song.id)].slice(0, RECENT_MAX); save(LS_KEYS.recent, n); return n; });
    clearTimeout(stallRef.current);
    retryRef.current = { id: song.id, n: 0 };
    if (!song.streamUrl) { actRef.current.onTrackError(true); return; }
    // The stream endpoint answers with a 302 redirect; the audio element follows it by itself.
    a.src = song.streamUrl;
    const pr = a.play();
    if (pr && pr.catch) {
      pr.catch((e) => {
        if (e && e.name === 'NotAllowedError') { setToast(tRef.current.autoplayBlocked); setLoading(false); setPlaying(false); }
      });
    }
  };

  const startQueue = (list, start) => { played.current = new Set(); hist.current = []; errs.current = 0; playAt(start, list); };

  const advance = (auto, fromError) => {
    const a = audioRef.current; const q = qRef.current; const n = q.length;
    if (!a || !n) return;
    const cur = idxRef.current; const rep = repRef.current;
    if (auto && !fromError && rep === 'one') { a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); return; }
    let nx;
    if (shufRef.current && n > 1) {
      played.current.add(cur);
      let pool = [];
      for (let i = 0; i < n; i += 1) if (!played.current.has(i)) pool.push(i);
      if (!pool.length) {
        if (rep === 'all' || !auto) {
          played.current = new Set([cur]);
          for (let i = 0; i < n; i += 1) if (i !== cur) pool.push(i);
        } else { halt(); return; }
      }
      nx = pool[Math.floor(Math.random() * pool.length)];
    } else {
      nx = cur + 1;
      if (nx >= n) { if (rep === 'all' || !auto) nx = 0; else { halt(); return; } }
    }
    hist.current.push(cur); if (hist.current.length > 50) hist.current.shift();
    playAt(nx);
  };

  const onTrackError = (force) => {
    const a = audioRef.current;
    if (!a || (!force && !a.getAttribute('src'))) return;
    clearTimeout(stallRef.current);
    const cur = qRef.current[idxRef.current];
    // One retry per track: re-request the stream (rotating to another known host) before skipping.
    if (!force && cur && cur.id && retryRef.current.id === cur.id && retryRef.current.n < 1) {
      retryRef.current = { id: cur.id, n: 1 };
      setLoading(true);
      a.src = streamUrl(cur.id, 1);
      const pr = a.play();
      if (pr && pr.catch) pr.catch((e) => { if (e && e.name === 'NotAllowedError') { setToast(tRef.current.autoplayBlocked); setLoading(false); setPlaying(false); } });
      return;
    }
    errs.current += 1;
    if (errs.current >= MAX_ERRORS || qRef.current.length < 2) {
      setError(errs.current >= MAX_ERRORS ? 'tooMany' : 'unavailable');
      setLoading(false); setPlaying(false);
      return;
    }
    setToast(tRef.current.songUnavailable);
    advance(true, true);
  };

  const prev = () => {
    const a = audioRef.current; const n = qRef.current.length;
    if (!a || !n) return;
    if ((a.currentTime || 0) > 3) { a.currentTime = 0; setProg((p) => ({ ...p, pos: 0 })); return; }
    if (shufRef.current && hist.current.length) { playAt(hist.current.pop()); return; }
    let i = idxRef.current - 1;
    if (i < 0) i = repRef.current === 'all' ? n - 1 : 0;
    playAt(i);
  };

  const toggle = () => {
    const a = audioRef.current;
    if (!a || !qRef.current[idxRef.current]) return;
    if (a.paused) {
      if (!a.getAttribute('src') || a.error) { errs.current = 0; playAt(idxRef.current); return; }
      const pr = a.play();
      if (pr && pr.catch) pr.catch((e) => { if (e && e.name === 'NotAllowedError') setToast(tRef.current.autoplayBlocked); });
    } else a.pause();
  };

  const playSong = (song, list) => {
    if (!song || !song.id) return;
    const cur = qRef.current[idxRef.current];
    const a = audioRef.current;
    if (cur && cur.id === song.id && a && a.getAttribute('src') && !a.error) { toggle(); return; }
    let q = Array.isArray(list) ? list.filter((s) => s && s.streamUrl) : [];
    if (!song.streamUrl) return;
    let i = q.findIndex((s) => s.id === song.id);
    if (i < 0) { q = [song, ...q]; i = 0; }
    startQueue(q, i);
  };

  const playQueue = (list, startIndex) => {
    const q = (Array.isArray(list) ? list : []).filter((s) => s && s.streamUrl);
    if (!q.length) return;
    let start = Number.isInteger(startIndex) ? clamp(startIndex, 0, q.length - 1) : 0;
    if (startIndex === undefined && shufRef.current) start = Math.floor(Math.random() * q.length);
    startQueue(q, start);
  };

  const seek = (sec) => {
    const a = audioRef.current;
    if (!a || !Number.isFinite(sec)) return;
    a.currentTime = Math.max(0, sec);
    setProg((p) => ({ ...p, pos: Math.max(0, sec) }));
  };

  const setVolume = (v) => {
    const n = clamp(Number(v) || 0, 0, 100);
    volRef.current = n; setVol(n);
    if (audioRef.current) audioRef.current.volume = n / 100;
  };

  const addToQueue = (song) => {
    if (!song || !song.streamUrl) return;
    if (!qRef.current.length) { startQueue([song], 0); return; }
    if (qRef.current.some((s) => s.id === song.id)) return;
    const n = [...qRef.current, song];
    qRef.current = n; setQueue(n);
    setToast(`${tRef.current.addToQueue}: ${song.name}`);
  };

  const clearQueue = () => {
    const cur = qRef.current[idxRef.current];
    const n = cur ? [cur] : [];
    qRef.current = n; idxRef.current = 0; setQueue(n); setIndex(0);
    hist.current = []; played.current = new Set();
  };

  actRef.current = {
    playSong, playQueue, toggle, prev, seek, setVolume, addToQueue, clearQueue, advance, onTrackError,
    next: () => advance(false, false),
    jump: (i) => { if (qRef.current[i]) { errs.current = 0; if (i !== idxRef.current) hist.current.push(idxRef.current); playAt(i); } },
    retry: () => { errs.current = 0; playAt(idxRef.current); },
    toggleShuffle: () => { played.current = new Set(); update({ shuffle: !shufRef.current }); },
    cycleRepeat: () => update({ repeat: REPEATS[(REPEATS.indexOf(repRef.current) + 1) % REPEATS.length] }),
    dismissError: () => setError(null),
    clearRecent: () => { setRecent([]); save(LS_KEYS.recent, []); },
  };

  const actions = useMemo(() => {
    const names = ['playSong', 'playQueue', 'toggle', 'next', 'prev', 'seek', 'setVolume', 'toggleShuffle', 'cycleRepeat', 'clearRecent', 'addToQueue', 'clearQueue', 'jump', 'retry', 'dismissError'];
    return names.reduce((o, k) => { o[k] = (...args) => actRef.current[k](...args); return o; }, {});
  }, []);

  /* ----- the single Audio element + event wiring ----- */
  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    a.crossOrigin = null; // must stay unset: CORS mode would break the 302 redirect to the audio file
    a.volume = volRef.current / 100;
    audioRef.current = a;
    const on = (ev, fn) => { a.addEventListener(ev, fn); return () => a.removeEventListener(ev, fn); };
    const offs = [
      on('timeupdate', () => setProg((p) => { const c = a.currentTime || 0; return Math.abs(c - p.pos) < 0.4 ? p : { pos: c, dur: p.dur }; })),
      on('loadedmetadata', () => setProg((p) => ({ pos: a.currentTime || 0, dur: Number.isFinite(a.duration) && a.duration > 0 ? a.duration : p.dur }))),
      on('ended', () => actRef.current.advance(true, false)),
      on('waiting', () => setLoading(true)),
      on('canplay', () => { clearTimeout(stallRef.current); setLoading(false); }),
      on('playing', () => { clearTimeout(stallRef.current); errs.current = 0; setPlaying(true); setLoading(false); setError(null); }),
      on('pause', () => setPlaying(false)),
      on('error', () => actRef.current.onTrackError(false)),
      on('stalled', () => {
        // Only treat a stall as fatal if the stream still has not become playable after a while.
        clearTimeout(stallRef.current);
        stallRef.current = setTimeout(() => {
          if (a.getAttribute('src') && !a.paused && a.readyState < 3) actRef.current.onTrackError(false);
        }, STALL_MS);
      }),
    ];
    return () => {
      clearTimeout(stallRef.current);
      offs.forEach((f) => f());
      try { a.pause(); a.removeAttribute('src'); a.load(); } catch { /* ignore */ }
      audioRef.current = null;
    };
  }, []);

  const currentSong = queue[index] || null;

  /* ----- MediaSession: lock-screen / Bluetooth controls ----- */
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      if (currentSong && window.MediaMetadata) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: currentSong.name, artist: currentSong.artists, album: currentSong.album,
          artwork: currentSong.image ? [{ src: currentSong.image, sizes: '500x500', type: 'image/jpeg' }] : [],
        });
      } else navigator.mediaSession.metadata = null;
    } catch { /* unsupported */ }
  }, [currentSong]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return undefined;
    const ms = navigator.mediaSession;
    const set = (n, fn) => { try { ms.setActionHandler(n, fn); } catch { /* unsupported action */ } };
    set('play', () => { const a = audioRef.current; if (a && a.getAttribute('src')) { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } else actRef.current.toggle(); });
    set('pause', () => { if (audioRef.current) audioRef.current.pause(); });
    set('previoustrack', () => actRef.current.prev());
    set('nexttrack', () => actRef.current.next());
    set('seekto', (d) => { if (d && typeof d.seekTime === 'number') actRef.current.seek(d.seekTime); });
    return () => ['play', 'pause', 'previoustrack', 'nexttrack', 'seekto'].forEach((n) => set(n, null));
  }, []);

  useEffect(() => {
    if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'; } catch { /* ignore */ } }
  }, [isPlaying]);

  const value = useMemo(() => ({
    queue, index, currentSong, isPlaying, loading, volume, shuffle, repeat, error, recent, toast, ...actions,
  }), [queue, index, currentSong, isPlaying, loading, volume, shuffle, repeat, error, recent, toast, actions]);

  return (
    <PlayerCtx.Provider value={value}>
      <ProgCtx.Provider value={prog}>{children}</ProgCtx.Provider>
    </PlayerCtx.Provider>
  );
}

/* ---------- Dock UI (mounted once in the app shell) ---------- */
const btn = 'grid place-items-center rounded-full transition active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300';

function SeekBar({ song, seek }) {
  const { pos, dur } = usePlayerProgress();
  const total = Math.max(1, Math.floor(dur || song?.duration || 0));
  const val = Math.min(Math.floor(pos), total);
  return (
    <div className="flex items-center gap-2 text-xs text-[#A89F91]">
      <span className="w-10 tabular-nums">{fmt(pos)}</span>
      <input type="range" aria-label="progress" min={0} max={total} value={val} onChange={(e) => seek(Number(e.target.value))}
        style={{ '--pct': `${(val / total) * 100}%` }} className="tw-range min-w-0 flex-1 accent-amber-400" />
      <span className="w-10 text-right tabular-nums">{fmt(dur || song?.duration)}</span>
    </div>
  );
}

function MiniProgress({ song }) {
  const { pos, dur } = usePlayerProgress();
  const total = Math.max(1, dur || song?.duration || 0);
  return <div className="h-1 w-full bg-[#2A241C]"><div className="h-full bg-[#FFB300]" style={{ width: `${Math.min(100, (pos / total) * 100)}%` }} /></div>;
}

export function PlayerDock() {
  const p = usePlayer();
  const { t } = useSettings();
  const [open, setOpen] = useState(false);
  const [showQ, setShowQ] = useState(false);
  const song = p.currentSong;
  const visible = !!(song || p.error);
  const busy = p.loading;
  const tog = (on) => `${btn} relative h-10 w-10 ${on ? 'bg-[#FFB300] text-[#121110]' : 'bg-[#2A241C] text-amber-200'}`;

  const PlayBtn = ({ size }) => (
    <button aria-label={p.isPlaying ? t.pause : t.play} onClick={p.toggle} disabled={!song}
      className={`${btn} ${size} bg-[#FFB300] text-[#121110] shadow-lg hover:bg-[#FF6F00] disabled:opacity-50`}>
      {busy ? <Loader2 size={24} className="animate-spin" /> : p.isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
    </button>
  );

  return (
    <>
      {p.toast && (
        <div role="status" className="fixed bottom-[9rem] left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-[#FF6F00] px-4 py-2 text-xs font-semibold text-white shadow-xl lg:bottom-6">{p.toast}</div>
      )}
      <section aria-label={t.nowPlaying}
        className={`fixed inset-x-0 bottom-14 z-40 border-t-2 border-[#FFB300]/50 bg-[#1F1B16] text-[#F5EBDD] lg:bottom-0 lg:left-auto lg:right-0 lg:top-0 lg:block lg:w-[340px] lg:overflow-y-auto lg:border-l-2 lg:border-t-0 ${visible ? '' : 'hidden'} ${open ? 'max-h-[calc(100vh-3.5rem)] overflow-y-auto' : ''}`}>
        <div className="hidden lg:block"><TruckArtBorder thickness={8} /></div>

        {p.error && (
          <div className="m-2 rounded-lg border border-red-500/50 bg-red-950/60 p-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-red-200"><AlertTriangle size={16} />{p.error === 'tooMany' ? t.tooManyErrors : t.playbackError}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={p.retry} className="inline-flex items-center gap-1 rounded-full bg-[#FFB300] px-3 py-1.5 text-xs font-bold text-[#121110]"><RefreshCw size={12} />{t.retry}</button>
              <a href="#/settings" onClick={p.dismissError} className="rounded-full border border-[#FFB300]/60 px-3 py-1.5 text-xs font-bold text-amber-200">{t.openSettings}</a>
            </div>
          </div>
        )}

        {/* mobile mini bar */}
        {!open && (
          <div className="lg:hidden">
            <MiniProgress song={song} />
            <div className="flex items-center gap-2 px-3 py-2">
              <button onClick={() => setOpen(true)} aria-label={t.expand} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <SongCover src={song?.image} rounded="rounded-full" className="h-11 w-11 border border-[#FFB300]/60" eager />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{song?.name || t.nothingPlaying}</span>
                  <span className="block truncate text-xs text-[#A89F91]">{busy ? t.loading : song?.artists}</span>
                </span>
              </button>
              <button aria-label={t.prev} onClick={p.prev} className={`${btn} h-9 w-9 text-amber-200`}><SkipBack size={18} /></button>
              <PlayBtn size="h-11 w-11" />
              <button aria-label={t.next} onClick={p.next} className={`${btn} h-9 w-9 text-amber-200`}><SkipForward size={18} /></button>
              <button aria-label={t.expand} onClick={() => setOpen(true)} className={`${btn} h-8 w-8 text-amber-200`}><ChevronUp size={18} /></button>
            </div>
          </div>
        )}

        {/* full player (always on desktop, expanded sheet on mobile) */}
        <div className={`${open ? 'block' : 'hidden lg:block'} p-4`}>
          <div className="mb-1 flex items-center justify-between lg:hidden">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300">{t.nowPlaying}</span>
            <button aria-label={t.collapse} onClick={() => setOpen(false)} className={`${btn} h-8 w-8 text-amber-200`}><ChevronDown size={20} /></button>
          </div>
          <SpinningDisc src={song?.image} spinning={p.isPlaying} className="mx-auto w-44 lg:w-56" />
          <div className="mt-4 min-w-0 text-center">
            <p className="truncate text-base font-bold lg:text-lg">{song?.name || t.nothingPlaying}</p>
            <p className="truncate text-xs text-[#A89F91]">{busy ? t.buffering : (song?.artists || t.tagline)}</p>
          </div>
          <div className="mt-3"><SeekBar song={song} seek={p.seek} /></div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <button aria-label={t.prev} onClick={p.prev} disabled={!song} className={`${btn} h-12 w-12 bg-[#2A241C] text-amber-200 disabled:opacity-50`}><SkipBack size={22} /></button>
            <PlayBtn size="h-16 w-16" />
            <button aria-label={t.next} onClick={p.next} disabled={!song} className={`${btn} h-12 w-12 bg-[#2A241C] text-amber-200 disabled:opacity-50`}><SkipForward size={22} /></button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button aria-label={t.shuffle} aria-pressed={p.shuffle} onClick={p.toggleShuffle} className={tog(p.shuffle)}><Shuffle size={18} /></button>
            <button aria-label={p.repeat === 'one' ? t.repeatOne : p.repeat === 'all' ? t.repeatAll : t.repeatOff} aria-pressed={p.repeat !== 'off'} onClick={p.cycleRepeat} className={tog(p.repeat !== 'off')}>
              <Repeat size={18} />
              {p.repeat === 'one' && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-[#B71C1C] text-[10px] font-black text-white">1</span>}
            </button>
            <button aria-label={t.mute} onClick={() => p.setVolume(p.volume === 0 ? 80 : 0)} className="shrink-0 text-amber-300">
              {p.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input type="range" aria-label={t.volume} min={0} max={100} value={p.volume} onChange={(e) => p.setVolume(Number(e.target.value))}
              style={{ '--pct': `${p.volume}%` }} className="tw-range min-w-0 flex-1 accent-amber-400" />
          </div>

          <div className="mt-4 border-t border-[#FFB300]/20 pt-3">
            <button onClick={() => setShowQ((v) => !v)} aria-expanded={showQ} className="flex w-full items-center justify-between text-sm font-bold text-amber-200">
              <span className="inline-flex items-center gap-2"><ListMusic size={16} />{t.queue} ({p.queue.length})</span>
              {showQ ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showQ && (
              <div className="mt-2">
                {p.queue.length === 0 ? <p className="py-3 text-center text-xs text-[#A89F91]">{t.queueEmpty}</p> : (
                  <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
                    {p.queue.slice(0, 100).map((s, i) => (
                      <li key={`${s.id}-${i}`}>
                        <button onClick={() => p.jump(i)} className={`flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-[#2A241C] ${i === p.index ? 'bg-[#2A241C] ring-1 ring-[#FFB300]/60' : ''}`}>
                          <SongCover src={s.image} className="h-9 w-9" rounded="rounded-md" />
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-xs font-semibold ${i === p.index ? 'text-[#FFB300]' : ''}`}>{s.name}</span>
                            <span className="block truncate text-[11px] text-[#A89F91]">{s.artists}</span>
                          </span>
                          {i === p.index && p.isPlaying && <span className="text-[#FFB300]" aria-hidden="true">♪</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {p.queue.length > 1 && <button onClick={p.clearQueue} className="mt-2 text-xs font-semibold text-amber-300 underline">{t.clearQueue}</button>}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
