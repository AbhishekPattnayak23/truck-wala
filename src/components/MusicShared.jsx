import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Play, Heart, ListPlus, AlertTriangle, RefreshCw, Settings as SettingsIcon, BadgeCheck } from 'lucide-react';
import { usePlayer, useFavourites, useSettings } from './HighwayPlayer';
import { SongCover, TruckArtBorder } from './TruckArt';

export const fmtTime = (s) => {
  const n = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};

/* ---------- async helper: loading / error / retry ---------- */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(() => fn(ctrl.signal))
      .then((data) => { if (!ctrl.signal.aborted) setState({ data, loading: false, error: null }); })
      .catch((err) => {
        if (ctrl.signal.aborted || (err && err.code === 'ABORTED')) return;
        setState({ data: null, loading: false, error: err || new Error('Failed') });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, retry: () => setTick((n) => n + 1) };
}

/* ---------- skeletons + error card ---------- */
export const RowSkeletons = ({ n = 6 }) => (
  <div className="space-y-2" aria-busy="true">
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} className="flex animate-pulse items-center gap-3 rounded-xl bg-[#1F1B16] p-2">
        <div className="h-12 w-12 rounded-lg bg-[#2A241C]" />
        <div className="flex-1 space-y-2"><div className="h-3 w-2/3 rounded bg-[#2A241C]" /><div className="h-2.5 w-1/3 rounded bg-[#2A241C]" /></div>
      </div>
    ))}
  </div>
);

export const CardSkeletons = ({ n = 4 }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
    {Array.from({ length: n }).map((_, i) => (
      <div key={i} className="animate-pulse rounded-xl bg-[#1F1B16] p-2">
        <div className="aspect-square rounded-lg bg-[#2A241C]" /><div className="mt-2 h-3 w-3/4 rounded bg-[#2A241C]" />
      </div>
    ))}
  </div>
);

export function ApiError({ error, onRetry }) {
  const { t } = useSettings();
  const attempts = Array.isArray(error?.attempts) ? error.attempts : [];
  return (
    <div role="alert" className="rounded-2xl border-2 border-dashed border-[#FF6F00]/70 bg-[#1F1B16] p-5 text-center">
      <AlertTriangle className="mx-auto text-[#FFB300]" size={32} />
      <h3 className="mt-2 font-display text-lg text-amber-100">{t.apiDown}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#A89F91]">{t.apiDownHint}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {onRetry && <button onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB300] px-4 py-2 text-sm font-bold text-[#121110] hover:bg-[#FF6F00]"><RefreshCw size={14} />{t.retry}</button>}
        <Link to="/settings" className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB300]/60 px-4 py-2 text-sm font-bold text-amber-200 hover:bg-[#2A241C]"><SettingsIcon size={14} />{t.openSettings}</Link>
      </div>
      {(error?.message || attempts.length > 0) && (
        <details className="mt-3 text-left text-xs text-[#A89F91]">
          <summary className="cursor-pointer text-center">{t.details}</summary>
          <p className="mt-1">{error?.message}</p>
          <ul className="mt-1 space-y-0.5">{attempts.map((a, i) => <li key={i} className="truncate">{a.base} — {a.message}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

/* Renders skeleton / error / content for a useAsync state. */
export function Async({ state, rows = 6, grid = false, children }) {
  if (state.loading) return grid ? <CardSkeletons /> : <RowSkeletons n={rows} />;
  if (state.error) return <ApiError error={state.error} onRetry={state.retry} />;
  return children(state.data);
}

/* ---------- layout bits ---------- */
export const PageTitle = ({ title, sub, right }) => (
  <header>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl text-amber-100 sm:text-3xl">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-[#A89F91]">{sub}</p>}
      </div>
      {right}
    </div>
    <TruckArtBorder className="mt-3" thickness={6} />
  </header>
);

export const SectionHead = ({ title, action }) => (
  <div className="mb-3 flex items-center justify-between">
    <h2 className="font-display text-xl text-amber-100">{title}</h2>
    {action}
  </div>
);

export const Empty = ({ text, emoji = '🚚' }) => (
  <div className="rounded-2xl border border-dashed border-[#FFB300]/30 bg-[#1F1B16] p-8 text-center text-sm text-[#A89F91]">
    <div className="text-3xl">{emoji}</div><p className="mt-2">{text}</p>
  </div>
);

const EQ_CSS = `@keyframes tw-eq { 0%,100% { transform: scaleY(.3);} 50% { transform: scaleY(1);} }
.tw-eq i { display:block; width:3px; height:14px; background:#FFB300; transform-origin:bottom; animation: tw-eq .9s ease-in-out infinite; }
.tw-eq i:nth-child(2){ animation-delay:.2s } .tw-eq i:nth-child(3){ animation-delay:.4s }
@media (prefers-reduced-motion: reduce){ .tw-eq i { animation:none !important; transform:scaleY(.7);} }`;
export const Equaliser = () => (
  <span className="tw-eq inline-flex h-4 items-end gap-[2px]" aria-hidden="true"><style>{EQ_CSS}</style><i /><i /><i /></span>
);

/* ---------- song row + playlist card ---------- */
export function SongRow({ song, list, index = 0 }) {
  const p = usePlayer();
  const fav = useFavourites();
  const { t } = useSettings();
  if (!song) return null;
  const cur = p.currentSong?.id === song.id;
  const active = cur && p.isPlaying;
  const isFav = fav.isFav(song.id);
  return (
    <div className={`flex items-center gap-1 rounded-xl p-1.5 transition ${cur ? 'bg-[#2A241C] ring-1 ring-[#FFB300]/50' : 'hover:bg-[#1F1B16]'}`}>
      <button onClick={() => p.playSong(song, list || [song])} aria-label={`${t.play}: ${song.name}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-0.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
        <span className="grid w-5 shrink-0 place-items-center text-xs text-[#A89F91]">{active ? <Equaliser /> : index + 1}</span>
        <SongCover src={song.image} className="h-12 w-12" />
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm font-semibold ${cur ? 'text-[#FFB300]' : 'text-[#F5EBDD]'}`}>{song.name}</span>
          <span className="flex items-center gap-1 truncate text-xs text-[#A89F91]">
            <span className="truncate">{song.artists || song.album}</span>
            {song.verified && <BadgeCheck size={13} className="shrink-0 text-[#FFB300]" aria-label={t.verified} />}
          </span>
        </span>
        <span className="hidden text-xs tabular-nums text-[#A89F91] sm:block">{song.duration ? fmtTime(song.duration) : ''}</span>
      </button>
      <button onClick={() => p.addToQueue(song)} aria-label={t.addToQueue} title={t.addToQueue}
        className="hidden h-9 w-9 shrink-0 place-items-center rounded-full text-[#A89F91] hover:text-amber-300 sm:grid"><ListPlus size={18} /></button>
      <button onClick={() => fav.toggle(song)} aria-label={isFav ? t.removeFav : t.addFav} aria-pressed={isFav}
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition active:scale-90 ${isFav ? 'text-[#FF5252]' : 'text-[#A89F91] hover:text-amber-300'}`}>
        <Heart size={18} fill={isFav ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}

export const SongList = ({ songs }) => {
  const list = Array.isArray(songs) ? songs : [];
  return <div className="space-y-1">{list.map((s, i) => <SongRow key={`${s.id}-${i}`} song={s} list={list} index={i} />)}</div>;
};

export function PlaylistCard({ playlist }) {
  const navigate = useNavigate();
  const { t } = useSettings();
  if (!playlist) return null;
  return (
    <button onClick={() => navigate(`/playlist/${encodeURIComponent(playlist.id)}`)}
      className="group overflow-hidden rounded-xl border border-[#FFB300]/20 bg-[#1F1B16] p-2 text-left transition hover:-translate-y-0.5 hover:border-[#FFB300]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
      <div className="relative">
        <SongCover src={playlist.image} className="w-full" />
        <span className="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-[#FFB300] text-[#121110] opacity-0 shadow-lg transition group-hover:opacity-100"><Play size={16} fill="currentColor" /></span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-bold text-[#F5EBDD]">{playlist.name}</p>
      {playlist.owner && <p className="truncate text-xs font-semibold text-amber-200/90">{playlist.owner}</p>}
      <p className="text-xs text-[#A89F91]">{playlist.songCount ? `${playlist.songCount} ${t.tracks}` : t.playlists}</p>
    </button>
  );
}

export const PlaylistGrid = ({ playlists }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {(Array.isArray(playlists) ? playlists : []).map((pl) => <PlaylistCard key={pl.id} playlist={pl} />)}
  </div>
);

export const PlayAllButton = ({ songs, shuffle = false }) => {
  const p = usePlayer();
  const { t } = useSettings();
  const list = Array.isArray(songs) ? songs : [];
  const go = () => {
    if (!list.length) return;
    if (shuffle) {
      if (!p.shuffle) p.toggleShuffle();
      p.playQueue(list, Math.floor(Math.random() * list.length));
    } else p.playQueue(list, 0);
  };
  return (
    <button onClick={go} disabled={!list.length}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition disabled:opacity-50 ${shuffle ? 'border border-[#FFB300] text-amber-200 hover:bg-[#2A241C]' : 'bg-[#FFB300] text-[#121110] hover:bg-[#FF6F00]'}`}>
      {!shuffle && <Play size={16} fill="currentColor" />}{shuffle ? t.shuffle : t.playAll}
    </button>
  );
};
