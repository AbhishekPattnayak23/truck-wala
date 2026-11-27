import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search as SearchIcon, X, Play, Shuffle, ChevronRight, ArrowLeft, Trash2, BadgeCheck } from 'lucide-react';
import { useSettings, useFavourites, usePlayer } from './HighwayPlayer';
import {
  useAsync, Async, PageTitle, SectionHead, Empty, SongList, PlaylistGrid, PlayAllButton, RowSkeletons,
} from './MusicShared';
import { HighwayBanner, RoadDivider, SongCover, TruckArtBorder } from './TruckArt';
import {
  searchSongs, searchPlaylists, searchArtists, getTrendingSongs, getTrendingPlaylists,
  getPlaylist as fetchPlaylist, getArtist,
} from '../services/audiusApi';
import { categories, getCategory, exploreGroups, HOME_QUERIES } from '../data/mockData';

export { Settings } from './SettingsPage';

const catName = (c, lang) => (lang === 'hi' ? c.nameHi : c.nameEn);
const catDesc = (c, lang) => (lang === 'hi' ? c.descHi : c.descEn);

const MIN_TRACKS = 5;
const isAbort = (e) => e && e.code === 'ABORTED';
// A secondary request must never break the page, except when the user navigated away.
const soft = (promise, empty) => promise.catch((e) => { if (isAbort(e)) throw e; return empty; });
const mergeUnique = (a, b) => {
  const seen = new Set((a || []).map((s) => s.id));
  return [...(a || []), ...(b || []).filter((s) => s && !seen.has(s.id))];
};

/** Real Audius tracks for a query. Sparse niche results are topped up from the fallback query, then genre trending. */
async function loadTracks({ query, fallbackQuery, genre }, { limit = 24, signal } = {}) {
  let songs = (await searchSongs(query, { limit, signal })).results;
  if (songs.length < MIN_TRACKS && fallbackQuery && fallbackQuery !== query) {
    const more = await soft(searchSongs(fallbackQuery, { limit, signal }), { results: [] });
    songs = mergeUnique(songs, more.results);
  }
  if (songs.length < MIN_TRACKS && genre) {
    const more = await soft(getTrendingSongs({ genre, limit, signal }), { results: [] });
    songs = mergeUnique(songs, more.results);
  }
  return songs.slice(0, limit);
}

function ArtistRow({ artist }) {
  const navigate = useNavigate();
  const { t } = useSettings();
  const [bad, setBad] = useState(false);
  const initial = (artist?.name || '?').trim().charAt(0).toUpperCase();
  return (
    <button onClick={() => navigate(`/artist/${artist.id}`)}
      className="flex w-full items-center gap-3 rounded-xl border border-[#FFB300]/20 bg-[#1F1B16] p-2.5 text-left transition hover:border-[#FFB300] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
      {artist?.image && !bad ? (
        <img src={artist.image} alt="" loading="lazy" onError={() => setBad(true)} className="h-12 w-12 shrink-0 rounded-full border-2 border-[#FFB300]/50 object-cover" />
      ) : (
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[#FFB300]/50 bg-[#121110] font-display text-lg text-amber-300">{initial}</div>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-sm font-bold text-[#F5EBDD]">
          <span className="truncate">{artist?.name}</span>
          {artist?.verified && <BadgeCheck size={15} className="shrink-0 text-[#FFB300]" aria-label={t.verified} />}
        </p>
        <p className="truncate text-xs text-[#A89F91]">
          {(artist?.followers ?? 0).toLocaleString()} {t.followers}{artist?.trackCount ? ` · ${artist.trackCount} ${t.tracks}` : ''}
        </p>
      </div>
      <ChevronRight size={18} className="shrink-0 text-amber-300" />
    </button>
  );
}

const Chip = ({ active, onClick, children }) => (
  <button onClick={onClick} aria-pressed={!!active}
    className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${active ? 'border-[#FFB300] bg-[#FFB300] text-[#121110]' : 'border-[#FFB300]/30 bg-[#1F1B16] text-amber-100 hover:border-[#FFB300]'}`}>
    {children}
  </button>
);

function CategoryCard({ cat }) {
  const navigate = useNavigate();
  const { lang } = useSettings();
  return (
    <button onClick={() => navigate(`/category/${cat.id}`)}
      className="group overflow-hidden rounded-xl border border-[#FFB300]/25 bg-[#1F1B16] text-left transition hover:-translate-y-0.5 hover:border-[#FFB300] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
      <div className="h-2" style={{ background: `repeating-linear-gradient(135deg,${cat.color} 0 8px,#B71C1C 8px 16px,#1B5E20 16px 24px)` }} aria-hidden="true" />
      <div className="p-3">
        <div className="grid h-12 w-12 place-items-center rounded-full border-2 text-2xl" style={{ borderColor: cat.color, background: '#121110' }}>{cat.emoji}</div>
        <p className="mt-2 line-clamp-1 text-sm font-bold text-[#F5EBDD]">{catName(cat, lang)}</p>
        <p className="line-clamp-2 text-xs text-[#A89F91]">{catDesc(cat, lang)}</p>
      </div>
    </button>
  );
}

const CategoryGrid = ({ list }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {(list || []).map((c) => <CategoryCard key={c.id} cat={c} />)}
  </div>
);

/* ---------------- Home ---------------- */
export function Home() {
  const { t, lang } = useSettings();
  const p = usePlayer();
  const navigate = useNavigate();
  const songsState = useAsync(async (signal) => {
    const genre = HOME_QUERIES.trendingGenre || undefined;
    let res = await soft(getTrendingSongs({ genre, limit: 12, signal }), { results: [] });
    if (!res.results.length) res = await searchSongs(HOME_QUERIES.trendingSongs, { limit: 12, signal });
    return res;
  }, []);
  const plState = useAsync(async (signal) => {
    let res = await soft(getTrendingPlaylists({ limit: 8, signal }), { results: [] });
    if (!res.results.length) res = await searchPlaylists(HOME_QUERIES.fallbackPlaylists || HOME_QUERIES.topPlaylists, { limit: 8, signal });
    return res;
  }, []);
  const recent = (p.recent || []).slice(0, 10);

  return (
    <div className="space-y-6">
      <HighwayBanner className="min-h-[220px] sm:min-h-[270px]">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-200">{t.greeting}</p>
        <h1 className="mt-1 max-w-[70%] font-display text-3xl leading-tight text-white drop-shadow sm:text-5xl">{t.heroTitle}</h1>
        <p className="mt-1 max-w-[65%] text-sm text-amber-50/90 drop-shadow">{t.heroSub}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => songsState.data && p.playQueue(songsState.data.results, 0)} disabled={!songsState.data?.results?.length}
            className="inline-flex items-center gap-2 rounded-full bg-[#FFB300] px-5 py-2.5 text-sm font-bold text-[#121110] shadow-lg hover:bg-[#FF6F00] disabled:opacity-60">
            <Play size={16} fill="currentColor" />{t.playAll}
          </button>
          <button onClick={() => navigate('/categories')} className="rounded-full border border-white/70 bg-black/30 px-4 py-2.5 text-sm font-bold text-white hover:bg-black/50">{t.browseCategories}</button>
        </div>
      </HighwayBanner>

      {recent.length > 0 && (
        <section>
          <SectionHead title={t.continueHighway} action={<button onClick={() => navigate('/recent')} className="inline-flex items-center text-sm font-semibold text-amber-300">{t.seeAll}<ChevronRight size={16} /></button>} />
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            {recent.map((s) => (
              <button key={s.id} onClick={() => p.playSong(s, recent)} className="w-28 shrink-0 text-left">
                <SongCover src={s.image} className="w-full" />
                <p className="mt-1 truncate text-xs font-bold text-[#F5EBDD]">{s.name}</p>
                <p className="truncate text-[11px] text-[#A89F91]">{s.artists}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <RoadDivider />

      <section>
        <SectionHead title={t.trending} />
        <Async state={songsState} rows={6}>
          {(d) => (d?.results?.length ? <SongList songs={d.results} /> : <Empty text={t.noSongs} />)}
        </Async>
      </section>

      <section>
        <SectionHead title={t.topPlaylists} />
        <Async state={plState} grid>
          {(d) => (d?.results?.length ? <PlaylistGrid playlists={d.results} /> : <Empty text={t.noPlaylists} />)}
        </Async>
      </section>

      <section>
        <SectionHead title={t.browseCategories} action={<button onClick={() => navigate('/categories')} className="inline-flex items-center text-sm font-semibold text-amber-300">{t.seeAll}<ChevronRight size={16} /></button>} />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {categories.map((c) => (
            <Chip key={c.id} onClick={() => navigate(`/category/${c.id}`)}>{c.emoji} {catName(c, lang)}</Chip>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Explore ---------------- */
export function Explore() {
  const { t, lang } = useSettings();
  const [group, setGroup] = useState('mood');
  const [sel, setSel] = useState({ mood: 'energetic', era: '90s', language: 'hindi' });
  const items = exploreGroups[group] || [];
  const current = items.find((i) => i.id === sel[group]) || items[0];
  const query = current?.query || '';
  const state = useAsync(async (signal) => {
    if (!query) return { songs: [], playlists: [] };
    const [songs, pls] = await Promise.all([
      loadTracks(current || { query }, { limit: 24, signal }),
      soft(searchPlaylists(query, { limit: 8, signal }), { results: [] }),
    ]);
    return { songs, playlists: pls.results };
  }, [query]);
  const tabs = [['mood', t.mood], ['era', t.era], ['language', t.byLanguage]];

  return (
    <div className="space-y-5">
      <PageTitle title={t.explore} sub={t.tagline} />
      <div className="flex gap-2" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={group === k} onClick={() => setGroup(k)}
            className={`rounded-lg px-4 py-2 text-sm font-bold ${group === k ? 'bg-[#FF6F00] text-white' : 'bg-[#1F1B16] text-amber-100 hover:bg-[#2A241C]'}`}>{label}</button>
        ))}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {items.map((i) => (
          <Chip key={i.id} active={current?.id === i.id} onClick={() => setSel((s) => ({ ...s, [group]: i.id }))}>{i.emoji} {lang === 'hi' ? i.hi : i.en}</Chip>
        ))}
      </div>
      <Async state={state} rows={8}>
        {(d) => (
          <div className="space-y-6">
            <section>
              <SectionHead title={t.songs} action={<PlayAllButton songs={d?.songs} />} />
              {d?.songs?.length ? <SongList songs={d.songs} /> : <Empty text={t.noSongs} />}
            </section>
            {d?.playlists?.length > 0 && (
              <section><SectionHead title={t.playlists} /><PlaylistGrid playlists={d.playlists} /></section>
            )}
          </div>
        )}
      </Async>
    </div>
  );
}

/* ---------------- Categories ---------------- */
export function Categories() {
  const { t } = useSettings();
  return (
    <div className="space-y-5">
      <PageTitle title={t.categories} sub={t.browseCategories} />
      <CategoryGrid list={categories} />
    </div>
  );
}

/* ---------------- Category detail ---------------- */
export function CategoryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useSettings();
  const cat = getCategory(id);
  const state = useAsync(async (signal) => {
    if (!cat) return { songs: [], playlists: [] };
    const [songs, pls] = await Promise.all([
      loadTracks(cat, { limit: 30, signal }),
      soft(searchPlaylists(cat.playlistQuery || cat.query, { limit: 8, signal }), { results: [] }),
    ]);
    return { songs, playlists: pls.results };
  }, [id]);

  if (!cat) {
    return (
      <div className="space-y-4">
        <Empty text={t.playlistNotFound} emoji="🛣️" />
        <button onClick={() => navigate('/categories')} className="rounded-full bg-[#FFB300] px-4 py-2 text-sm font-bold text-[#121110]">{t.backToCategories}</button>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-300"><ArrowLeft size={16} />{t.back}</button>
      <div className="overflow-hidden rounded-2xl border-2 bg-[#1F1B16]" style={{ borderColor: cat.color }}>
        <TruckArtBorder thickness={8} />
        <div className="flex items-center gap-4 p-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 bg-[#121110] text-3xl" style={{ borderColor: cat.color }}>{cat.emoji}</div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl text-amber-100 sm:text-3xl">{catName(cat, lang)}</h1>
            <p className="text-sm text-[#A89F91]">{catDesc(cat, lang)}</p>
          </div>
        </div>
      </div>
      <Async state={state} rows={8}>
        {(d) => (
          <div className="space-y-6">
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl text-amber-100">{t.songs}</h2>
                <div className="flex gap-2"><PlayAllButton songs={d?.songs} /><PlayAllButton songs={d?.songs} shuffle /></div>
              </div>
              {d?.songs?.length ? <SongList songs={d.songs} /> : <Empty text={t.noSongs} />}
            </section>
            {d?.playlists?.length > 0 && (
              <section><SectionHead title={t.playlists} /><PlaylistGrid playlists={d.playlists} /></section>
            )}
          </div>
        )}
      </Async>
    </div>
  );
}

/* ---------------- Playlist details ---------------- */
export function PlaylistDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useSettings();
  const state = useAsync((signal) => fetchPlaylist(id, { signal }), [id]);
  return (
    <div className="space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-300"><ArrowLeft size={16} />{t.back}</button>
      <Async state={state} rows={8}>
        {(pl) => {
          const songs = pl?.songs || [];
          return (
            <div className="space-y-5">
              <TruckArtBorder>
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
                  <SongCover src={pl?.image} className="mx-auto w-44 sm:mx-0 sm:w-48" eager />
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="text-xs font-bold uppercase tracking-widest text-amber-300">{t.playlists}</p>
                    <h1 className="font-display text-2xl text-amber-100 sm:text-4xl">{pl?.name}</h1>
                    {pl?.owner && (
                      <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-semibold text-amber-200 sm:justify-start">
                        <span>{t.by} {pl.owner}</span>
                        {pl.verified && <BadgeCheck size={15} className="text-[#FFB300]" aria-label={t.verified} />}
                      </p>
                    )}
                    {pl?.description && <p className="mt-1 line-clamp-2 text-sm text-[#A89F91]">{pl.description}</p>}
                    <p className="mt-1 text-xs text-[#A89F91]">{songs.length} {t.tracks}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <PlayAllButton songs={songs} />
                      <PlayAllButton songs={songs} shuffle />
                    </div>
                  </div>
                </div>
              </TruckArtBorder>
              {songs.length ? <SongList songs={songs} /> : <Empty text={t.noSongs} />}
            </div>
          );
        }}
      </Async>
    </div>
  );
}

/* ---------------- Artist details ---------------- */
export function ArtistDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useSettings();
  const state = useAsync((signal) => getArtist(id, { signal }), [id]);
  return (
    <div className="space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-amber-300"><ArrowLeft size={16} />{t.back}</button>
      <Async state={state} rows={8}>
        {(a) => {
          const songs = a?.songs || [];
          return (
            <div className="space-y-5">
              <TruckArtBorder>
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
                  <SongCover src={a?.image} className="mx-auto w-40 sm:mx-0 sm:w-44" eager />
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="text-xs font-bold uppercase tracking-widest text-amber-300">{t.artists}</p>
                    <h1 className="flex items-center justify-center gap-2 font-display text-2xl text-amber-100 sm:justify-start sm:text-4xl">
                      <span className="truncate">{a?.name}</span>
                      {a?.verified && <BadgeCheck size={24} className="shrink-0 text-[#FFB300]" aria-label={t.verified} />}
                    </h1>
                    <p className="mt-1 text-xs text-[#A89F91]">{(a?.followers ?? 0).toLocaleString()} {t.followers} · {songs.length} {t.tracks}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <PlayAllButton songs={songs} />
                      <PlayAllButton songs={songs} shuffle />
                    </div>
                  </div>
                </div>
              </TruckArtBorder>
              <SectionHead title={t.artistTracks} />
              {songs.length ? <SongList songs={songs} /> : <Empty text={t.noSongs} />}
            </div>
          );
        }}
      </Async>
    </div>
  );
}

/* ---------------- Search ---------------- */
export function Search() {
  const { t } = useSettings();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  const [tab, setTab] = useState('songs');
  useEffect(() => { const id = setTimeout(() => setDq(q.trim()), 400); return () => clearTimeout(id); }, [q]);

  const state = useAsync(async (signal) => {
    if (dq.length < 2) return null;
    const [songs, pls, artists] = await Promise.all([
      searchSongs(dq, { limit: 25, signal }),
      soft(searchPlaylists(dq, { limit: 12, signal }), { results: [] }),
      soft(searchArtists(dq, { limit: 12, signal }), { results: [] }),
    ]);
    return { songs: songs.results, playlists: pls.results, artists: artists.results };
  }, [dq]);

  return (
    <div className="space-y-4">
      <PageTitle title={t.search} sub={t.searchHint} />
      <div className="relative">
        <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-amber-300" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaceholder} aria-label={t.searchSongs}
          className="w-full rounded-full border-2 border-[#FFB300]/40 bg-[#1F1B16] py-3 pl-10 pr-10 text-[#F5EBDD] placeholder:text-[#6f665a] focus:border-[#FFB300] focus:outline-none" />
        {q && <button onClick={() => setQ('')} aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A89F91] hover:text-amber-300"><X size={18} /></button>}
      </div>

      {dq.length < 2 ? (
        <div className="space-y-3">
          <p className="text-sm text-[#A89F91]">{t.browseCategories}</p>
          <CategoryGrid list={categories.slice(0, 8)} />
        </div>
      ) : (
        <>
          <div className="flex gap-2" role="tablist">
            {[['songs', t.songs], ['artists', t.artists], ['playlists', t.playlists]].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === k ? 'bg-[#FFB300] text-[#121110]' : 'bg-[#1F1B16] text-amber-100'}`}>{label}</button>
            ))}
          </div>
          <Async state={state} rows={8} grid={tab === 'playlists'}>
            {(d) => {
              if (!d) return <RowSkeletons n={4} />;
              if (tab === 'songs') return d.songs.length ? <SongList songs={d.songs} /> : <Empty text={t.noSongs} emoji="🔍" />;
              if (tab === 'artists') {
                return (d.artists || []).length
                  ? <div className="space-y-2">{d.artists.map((a) => <ArtistRow key={a.id} artist={a} />)}</div>
                  : <Empty text={t.noArtists} emoji="🔍" />;
              }
              return d.playlists.length ? <PlaylistGrid playlists={d.playlists} /> : <Empty text={t.noPlaylists} emoji="🔍" />;
            }}
          </Async>
        </>
      )}
    </div>
  );
}

/* ---------------- Favourites ---------------- */
export function Favourites() {
  const { t } = useSettings();
  const fav = useFavourites();
  const songs = fav.songs || [];
  return (
    <div className="space-y-5">
      <PageTitle title={t.favourites} sub={`${songs.length} ${t.tracks}`}
        right={songs.length > 0 && (
          <div className="flex gap-2">
            <PlayAllButton songs={songs} />
            <button onClick={fav.clear} className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB300]/40 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-[#2A241C]"><Trash2 size={14} />{t.clearFavourites}</button>
          </div>
        )} />
      {songs.length ? <SongList songs={songs} /> : <Empty text={t.emptyFav} emoji="❤️" />}
    </div>
  );
}

/* ---------------- Recent ---------------- */
export function Recent() {
  const { t } = useSettings();
  const p = usePlayer();
  const songs = p.recent || [];
  return (
    <div className="space-y-5">
      <PageTitle title={t.recent} sub={`${songs.length} ${t.tracks}`}
        right={songs.length > 0 && (
          <div className="flex gap-2">
            <PlayAllButton songs={songs} />
            <button onClick={p.clearRecent} className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB300]/40 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-[#2A241C]"><Trash2 size={14} />{t.clearHistory}</button>
          </div>
        )} />
      {songs.length ? <SongList songs={songs} /> : <Empty text={t.emptyRecent} emoji="📻" />}
    </div>
  );
}
