import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { hi as hiLocale } from 'date-fns/locale';
import { Play, Pause, Heart, ArrowLeft, Search as SearchIcon, Trash2, ExternalLink, CheckCircle2, XCircle, Clock, Truck, ChevronRight, Music2 } from 'lucide-react';
import { categories, playlists, getPlaylist, OEMBED_URL, LS_KEYS } from '../data/mockData';
import { usePlayer, useFavourites, useSettings } from './HighwayPlayer';

const VKEY = 'tw_verified';
const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
const readV = () => { try { return JSON.parse(localStorage.getItem(VKEY)) || {}; } catch { return {}; } };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* Catalogue merged with runtime oEmbed verification; honours "hide unverified". */
function useCatalogue() {
  const { settings } = useSettings();
  const [v, setV] = useState(readV);
  useEffect(() => {
    const h = () => setV(readV());
    window.addEventListener('tw-verified', h);
    return () => window.removeEventListener('tw-verified', h);
  }, []);
  return useMemo(() => playlists
    .map((p) => ({ ...p, verified: v[p.id] !== undefined ? v[p.id] : p.verified }))
    .filter((p) => !(settings.hideUnverified && p.verified === false)), [v, settings.hideUnverified]);
}

function coverStyle(pattern, color) {
  const c = `${color}cc`; const d = '#121110';
  switch (pattern) {
    case 'chevron': return { backgroundColor: d, backgroundImage: `repeating-linear-gradient(135deg, ${c} 0 10px, transparent 10px 20px)` };
    case 'marigold': return { backgroundColor: d, backgroundImage: `radial-gradient(circle, ${c} 0 35%, transparent 37%)`, backgroundSize: '22px 22px' };
    case 'dots': return { backgroundColor: `${color}33`, backgroundImage: `radial-gradient(${c} 2.5px, transparent 3px)`, backgroundSize: '14px 14px' };
    case 'stripes': return { backgroundColor: d, backgroundImage: `repeating-linear-gradient(90deg, ${c} 0 8px, transparent 8px 16px)` };
    default: return { backgroundColor: d, backgroundImage: `repeating-conic-gradient(${c} 0 15deg, transparent 15deg 30deg)` };
  }
}

function Cover({ pl, className = '' }) {
  const cat = catById[pl.categoryId];
  return (
    <div className={`relative aspect-square w-full overflow-hidden ${className}`} style={coverStyle(pl.coverPattern, cat.color)}>
      <div className="absolute inset-0 grid place-items-center">
        <span className="grid place-items-center w-1/2 aspect-square rounded-full bg-[#121110]/85 border-2 border-amber-400 text-3xl">{cat.emoji}</span>
      </div>
      <div className="absolute bottom-0 inset-x-0 h-1.5" style={{ background: 'repeating-linear-gradient(90deg,#FFB300 0 6px,#FF6F00 6px 12px)' }} />
    </div>
  );
}

function PlaylistCard({ pl }) {
  const nav = useNavigate();
  const { t, loc } = useSettings();
  const { isFav, toggle } = useFavourites();
  const pr = usePlayer();
  const fav = isFav(pl.id);
  const playing = pr.currentId === pl.id && pr.isPlaying;
  const go = () => nav(`/playlist/${pl.id}`);
  return (
    <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => e.key === 'Enter' && go()} className="min-w-0 cursor-pointer rounded-xl bg-[#1F1B16] border border-amber-900/30 hover:border-amber-500/60 overflow-hidden transition-colors">
      <div className="relative">
        <Cover pl={pl} />
        <button aria-label={fav ? t.removeFav : t.addFav} onClick={(e) => { e.stopPropagation(); toggle(pl.id); }} className="absolute top-2 right-2 w-8 h-8 grid place-items-center rounded-full bg-[#121110]/80">
          <Heart size={16} className={fav ? 'fill-amber-400 text-amber-400' : 'text-[#F5EBDD]'} />
        </button>
        <button aria-label={playing ? t.pause : t.play} onClick={(e) => { e.stopPropagation(); pr.playPlaylist(pl.id); }} className="absolute bottom-3 right-2 w-10 h-10 grid place-items-center rounded-full bg-amber-400 text-[#121110] hover:bg-orange-400">
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>
        {pl.verified === false && <span className="absolute top-2 left-2 text-[10px] font-bold bg-red-900 text-red-100 rounded px-1.5 py-0.5">?</span>}
      </div>
      <div className="p-2.5">
        <h3 className="text-sm font-semibold text-[#F5EBDD] line-clamp-2">{loc(pl, 'title')}</h3>
        <p className="text-xs text-[#A89F91] truncate mt-0.5">{loc(pl, 'desc')}</p>
      </div>
    </div>
  );
}

const Grid = ({ items }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{items.map((p) => <PlaylistCard key={p.id} pl={p} />)}</div>
);

const Section = ({ title, children, action }) => (
  <section className="mt-6">
    <div className="flex items-center justify-between mb-3 gap-2">
      <h2 className="text-lg font-bold text-[#F5EBDD] flex items-center gap-2 min-w-0"><span className="w-1.5 h-5 bg-amber-400 rounded-sm" /><span className="truncate">{title}</span></h2>
      {action}
    </div>
    {children}
  </section>
);

const Page = ({ children }) => <div className="p-4 pb-8 text-[#F5EBDD] min-w-0 max-w-5xl mx-auto">{children}</div>;

const Title = ({ children, sub }) => (
  <div>
    <h1 className="text-2xl font-extrabold text-amber-400">{children}</h1>
    {sub && <p className="text-sm text-[#A89F91] mt-1">{sub}</p>}
  </div>
);

const Empty = ({ text, icon: Icon = Music2 }) => (
  <div className="mt-8 rounded-xl border border-dashed border-amber-700/40 bg-[#1F1B16] p-8 text-center">
    <Icon className="mx-auto text-amber-400 mb-2" size={32} />
    <p className="text-sm text-[#A89F91]">{text}</p>
  </div>
);

const Back = () => { const nav = useNavigate(); return <button onClick={() => nav(-1)} aria-label="back" className="mb-3 inline-flex items-center gap-1 text-sm text-amber-300 hover:text-amber-200"><ArrowLeft size={16} /> </button>; };

/* ---------- Pages ---------- */
export function Home() {
  const { t, loc } = useSettings();
  const nav = useNavigate();
  const cat = useCatalogue();
  const { ids } = useFavourites();
  const pr = usePlayer();
  const recents = pr.recent.map((r) => cat.find((p) => p.id === r.id)).filter(Boolean).slice(0, 6);
  const featured = cat.filter((p) => p.categoryId === 'truck-driver-special');
  const stats = [[cat.length, t.explore], [ids.length, t.favourites], [pr.recent.length, t.recent]];
  return (
    <Page>
      <div className="rounded-2xl bg-[#1F1B16] border-2 border-amber-500/40 overflow-hidden">
        <div className="h-2" style={{ background: 'repeating-linear-gradient(45deg,#FFB300 0 12px,#121110 12px 24px)' }} />
        <div className="p-4">
          <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-widest bg-amber-400 text-[#121110] rounded px-2 py-0.5"><Truck size={12} /> HORN OK PLEASE</span>
          <h1 className="text-2xl font-extrabold mt-2">{t.greeting}</h1>
          <p className="text-sm text-[#A89F91] mt-1">{t.tagline}</p>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {stats.map(([n, l]) => (
              <div key={l} className="rounded-lg bg-[#121110] border border-amber-900/40 p-2 text-center min-w-0">
                <div className="text-xl font-bold text-amber-400">{n}</div>
                <div className="text-[11px] text-[#A89F91] truncate">{l}</div>
              </div>
            ))}
          </div>
          {featured[0] && <button onClick={() => pr.playPlaylist(featured[0].id)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-400 hover:bg-orange-400 text-[#121110] font-bold px-5 py-2.5"><Play size={18} fill="currentColor" /> {t.play}</button>}
        </div>
      </div>
      {recents.length > 0 && <Section title={t.continueHighway} action={<button onClick={() => nav('/recent')} className="text-xs text-amber-300 flex items-center">{t.recent}<ChevronRight size={14} /></button>}><Grid items={recents} /></Section>}
      <Section title={t.featured}><Grid items={featured} /></Section>
      <Section title={t.categories}>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c.id} onClick={() => nav(`/category/${c.id}`)} className="rounded-full border border-amber-600/40 bg-[#1F1B16] hover:bg-amber-400 hover:text-[#121110] px-3 py-1.5 text-sm transition-colors">{c.emoji} {loc(c, 'name')}</button>
          ))}
        </div>
      </Section>
    </Page>
  );
}

const selCls = 'bg-[#1F1B16] border border-amber-700/40 rounded-lg px-2 py-2 text-sm text-[#F5EBDD] min-w-0';

export function Explore() {
  const { t } = useSettings();
  const cat = useCatalogue();
  const [mood, setMood] = useState('all');
  const [era, setEra] = useState('all');
  const [lang, setLang] = useState('all');
  const [sort, setSort] = useState('title');
  const uniq = (k) => [...new Set(playlists.map((p) => p[k]))];
  const items = useMemo(() => cat
    .filter((p) => (mood === 'all' || p.mood === mood) && (era === 'all' || p.era === era) && (lang === 'all' || p.language === lang))
    .sort((a, b) => (sort === 'tracks' ? b.approxTracks - a.approxTracks : sort === 'mood' ? a.mood.localeCompare(b.mood) : a.titleEn.localeCompare(b.titleEn))), [cat, mood, era, lang, sort]);
  const Sel = ({ value, set, opts, label }) => (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className={selCls}>
      <option value="all">{label}: {t.all}</option>
      {opts.map((o) => <option key={o} value={o}>{cap(o)}</option>)}
    </select>
  );
  return (
    <Page>
      <Title sub={`${items.length} / ${playlists.length}`}>{t.explore}</Title>
      <div className="flex gap-2 overflow-x-auto py-3">
        {['all', ...uniq('mood')].map((m) => (
          <button key={m} onClick={() => setMood(m)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm border ${mood === m ? 'bg-amber-400 text-[#121110] border-amber-400 font-bold' : 'bg-[#1F1B16] border-amber-700/40'}`}>{m === 'all' ? t.all : cap(m)}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 mb-4">
        <Sel value={era} set={setEra} opts={uniq('era')} label={t.era} />
        <Sel value={lang} set={setLang} opts={uniq('language')} label={t.language} />
        <select aria-label={t.sortBy} value={sort} onChange={(e) => setSort(e.target.value)} className={selCls}>
          <option value="title">{t.sortBy}: A–Z</option>
          <option value="tracks">{t.sortBy}: {t.tracks}</option>
          <option value="mood">{t.sortBy}: {t.mood}</option>
        </select>
      </div>
      {items.length ? <Grid items={items} /> : <Empty text={t.noResults} icon={SearchIcon} />}
    </Page>
  );
}

export function Categories() {
  const { t, loc } = useSettings();
  const nav = useNavigate();
  return (
    <Page>
      <Title>{t.categories}</Title>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
        {categories.map((c) => (
          <button key={c.id} onClick={() => nav(`/category/${c.id}`)} className="text-left min-w-0 rounded-xl bg-[#1F1B16] border border-amber-900/30 hover:border-amber-400 overflow-hidden transition-colors">
            <div className="h-2" style={{ background: `repeating-linear-gradient(45deg,${c.color} 0 8px,#121110 8px 16px)` }} />
            <div className="p-3">
              <div className="text-3xl">{c.emoji}</div>
              <h3 className="font-bold text-sm mt-1 truncate">{loc(c, 'name')}</h3>
              <p className="text-xs text-[#A89F91] truncate">{loc(c, 'desc')}</p>
            </div>
          </button>
        ))}
      </div>
    </Page>
  );
}

export function CategoryDetail() {
  const { id } = useParams();
  const { t, loc } = useSettings();
  const cat = useCatalogue();
  const pr = usePlayer();
  const c = catById[id];
  if (!c) return <Page><Back /><Empty text={t.noResults} /></Page>;
  const items = cat.filter((p) => p.categoryId === id);
  return (
    <Page>
      <Back />
      <div className="flex items-center gap-3">
        <span className="text-4xl">{c.emoji}</span>
        <div className="min-w-0 flex-1"><Title sub={loc(c, 'desc')}>{loc(c, 'name')}</Title></div>
        {items[0] && <button aria-label={t.play} onClick={() => pr.playPlaylist(items[0].id)} className="w-12 h-12 shrink-0 grid place-items-center rounded-full bg-amber-400 text-[#121110]"><Play fill="currentColor" /></button>}
      </div>
      <div className="mt-4">{items.length ? <Grid items={items} /> : <Empty text={t.noResults} />}</div>
    </Page>
  );
}

export function PlaylistDetails() {
  const { id } = useParams();
  const { t, loc } = useSettings();
  const cat = useCatalogue();
  const { isFav, toggle } = useFavourites();
  const pr = usePlayer();
  const base = getPlaylist(id);
  const pl = base && (cat.find((p) => p.id === id) || base);
  if (!pl) return <Page><Back /><Empty text={t.noResults} /></Page>;
  const c = catById[pl.categoryId];
  const fav = isFav(pl.id);
  const playing = pr.currentId === pl.id && pr.isPlaying;
  const similar = cat.filter((p) => p.id !== pl.id && (p.categoryId === pl.categoryId || p.mood === pl.mood)).slice(0, 6);
  return (
    <Page>
      <Back />
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-full max-w-[240px] shrink-0 rounded-xl overflow-hidden border-2 border-amber-500/50"><Cover pl={pl} /></div>
        <div className="min-w-0">
          <p className="text-xs text-amber-300 font-bold">{c.emoji} {loc(c, 'name')}</p>
          <h1 className="text-2xl font-extrabold mt-1">{loc(pl, 'title')}</h1>
          <p className="text-sm text-[#A89F91] mt-2">{loc(pl, 'desc')}</p>
          <div className="flex flex-wrap gap-2 mt-3 text-xs">
            {[cap(pl.mood), pl.era, pl.language, `~${pl.approxTracks} ${t.tracks}`].map((x) => <span key={x} className="rounded-full bg-[#1F1B16] border border-amber-700/40 px-2.5 py-1">{x}</span>)}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <button onClick={() => pr.playPlaylist(pl.id)} className="inline-flex items-center gap-2 rounded-full bg-amber-400 hover:bg-orange-400 text-[#121110] font-bold px-6 py-3">{playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}{playing ? t.pause : t.play}</button>
            <button onClick={() => toggle(pl.id)} aria-pressed={fav} className={`inline-flex items-center gap-2 rounded-full border px-4 py-3 text-sm ${fav ? 'border-amber-400 text-amber-300' : 'border-amber-700/40'}`}><Heart size={16} className={fav ? 'fill-amber-400' : ''} />{fav ? t.removeFav : t.addFav}</button>
            <a href={`https://www.youtube.com/playlist?list=${pl.youtubePlaylistId}`} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="grid place-items-center w-11 h-11 rounded-full border border-amber-700/40 text-amber-200"><ExternalLink size={16} /></a>
          </div>
        </div>
      </div>
      {similar.length > 0 && <Section title={t.moreLikeThis}><Grid items={similar} /></Section>}
    </Page>
  );
}

export function Search() {
  const { t } = useSettings();
  const cat = useCatalogue();
  const [q, setQ] = useState('');
  const [dq, setDq] = useState('');
  useEffect(() => { const id = setTimeout(() => setDq(q.trim().toLowerCase()), 250); return () => clearTimeout(id); }, [q]);
  const results = useMemo(() => (dq ? cat.filter((p) => {
    const c = catById[p.categoryId];
    const hay = [p.titleEn, p.titleHi, p.descEn, p.descHi, c.nameEn, c.nameHi, p.mood, p.language, p.era].join(' ').toLowerCase();
    return dq.split(/\s+/).every((w) => hay.includes(w));
  }) : []), [dq, cat]);
  return (
    <Page>
      <Title>{t.search}</Title>
      <div className="relative mt-3">
        <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaceholder} className="w-full rounded-full bg-[#1F1B16] border border-amber-700/50 focus:border-amber-400 outline-none pl-10 pr-4 py-3 text-sm text-[#F5EBDD] placeholder-[#A89F91]" />
      </div>
      {!dq ? (
        <div className="flex flex-wrap gap-2 mt-4">
          {['Kishore', 'Rafi', 'Punjabi', 'Bhojpuri', 'romantic', 'sad', '90s', 'DJ'].map((s) => <button key={s} onClick={() => setQ(s)} className="rounded-full bg-[#1F1B16] border border-amber-700/40 px-3 py-1.5 text-sm">{s}</button>)}
        </div>
      ) : results.length ? <div className="mt-4"><Grid items={results} /></div> : <Empty text={t.noResults} icon={SearchIcon} />}
    </Page>
  );
}

export function Favourites() {
  const { t } = useSettings();
  const cat = useCatalogue();
  const { ids, clear } = useFavourites();
  const items = ids.map((i) => cat.find((p) => p.id === i)).filter(Boolean);
  return (
    <Page>
      <div className="flex items-center justify-between gap-2">
        <Title sub={`${items.length}`}>{t.favourites}</Title>
        {items.length > 0 && <button onClick={clear} className="inline-flex items-center gap-1 text-xs text-red-300 border border-red-500/40 rounded-full px-3 py-1.5"><Trash2 size={14} />{t.clearHistory}</button>}
      </div>
      <div className="mt-4">{items.length ? <Grid items={items} /> : <Empty text={t.emptyFav} icon={Heart} />}</div>
    </Page>
  );
}

export function Recent() {
  const { t, loc, lang } = useSettings();
  const nav = useNavigate();
  const pr = usePlayer();
  const cat = useCatalogue();
  const rows = pr.recent.map((r) => ({ ...r, pl: cat.find((p) => p.id === r.id) })).filter((r) => r.pl);
  return (
    <Page>
      <div className="flex items-center justify-between gap-2">
        <Title sub={`${rows.length}`}>{t.recent}</Title>
        {rows.length > 0 && <button onClick={pr.clearRecent} className="inline-flex items-center gap-1 text-xs text-red-300 border border-red-500/40 rounded-full px-3 py-1.5"><Trash2 size={14} />{t.clearHistory}</button>}
      </div>
      {rows.length ? (
        <ul className="mt-4 space-y-2">
          {rows.map(({ pl, playedAt }) => {
            const playing = pr.currentId === pl.id && pr.isPlaying;
            return (
              <li key={pl.id} onClick={() => nav(`/playlist/${pl.id}`)} className="flex items-center gap-3 rounded-xl bg-[#1F1B16] border border-amber-900/30 hover:border-amber-500/60 p-2 cursor-pointer min-w-0">
                <div className="w-14 h-14 shrink-0 rounded-lg overflow-hidden"><Cover pl={pl} /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{loc(pl, 'title')}</p>
                  <p className="text-xs text-[#A89F91] flex items-center gap-1"><Clock size={12} />{formatDistanceToNow(playedAt, { addSuffix: true, locale: lang === 'hi' ? hiLocale : undefined })}</p>
                </div>
                <button aria-label={playing ? t.pause : t.play} onClick={(e) => { e.stopPropagation(); pr.playPlaylist(pl.id); }} className="w-10 h-10 shrink-0 grid place-items-center rounded-full bg-amber-400 text-[#121110]">{playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
              </li>
            );
          })}
        </ul>
      ) : <Empty text={t.emptyRecent} icon={Clock} />}
    </Page>
  );
}

function Toggle({ on, onChange, label }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${on ? 'bg-amber-400' : 'bg-[#3A3228]'}`}>
      <span className={`absolute top-1 w-5 h-5 rounded-full bg-[#121110] transition-all ${on ? 'left-6' : 'left-1'}`} />
    </button>
  );
}

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#1F1B16] border border-amber-900/30 p-3">
    <span className="text-sm font-medium min-w-0">{label}</span>{children}
  </div>
);

export function Settings() {
  const { t, lang, settings, update, loc } = useSettings();
  const pr = usePlayer();
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  const [vmap, setVmap] = useState(readV);
  const vals = playlists.map((p) => vmap[p.id]);
  const ok = vals.filter((v) => v === true).length;
  const bad = playlists.filter((p) => vmap[p.id] === false);
  const unknown = Object.keys(vmap).length - ok - bad.length;

  const run = async () => {
    setBusy(true); setProg(0);
    const out = {}; const queue = [...playlists]; let done = 0;
    const worker = async () => {
      while (queue.length) {
        const p = queue.shift();
        let res = null;
        try { const r = await fetch(OEMBED_URL + p.youtubePlaylistId); res = r.ok; } catch { res = null; }
        out[p.id] = res; done += 1; setProg(done);
      }
    };
    await Promise.all(Array.from({ length: 6 }, () => worker()));
    try { localStorage.setItem(VKEY, JSON.stringify(out)); } catch { /* ignore */ }
    setVmap(out);
    window.dispatchEvent(new Event('tw-verified'));
    setBusy(false);
  };
  const wipe = () => {
    [...Object.values(LS_KEYS), VKEY].forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };
  return (
    <Page>
      <Title>{t.settings}</Title>
      <div className="mt-4 space-y-3">
        <Row label={t.language}>
          <div className="flex gap-1">
            {[['en', 'EN'], ['hi', 'हिं']].map(([k, l]) => <button key={k} onClick={() => update({ lang: k })} className={`rounded-full px-4 py-1.5 text-sm font-bold ${lang === k ? 'bg-amber-400 text-[#121110]' : 'bg-[#2A241C] text-amber-200'}`}>{l}</button>)}
          </div>
        </Row>
        <Row label={`${t.defaultVolume}: ${settings.defaultVolume}`}>
          <input type="range" min={0} max={100} value={settings.defaultVolume} aria-label={t.defaultVolume} onChange={(e) => { const v = Number(e.target.value); update({ defaultVolume: v }); pr.setVolume(v); }} className="w-32 accent-amber-400" />
        </Row>
        <Row label={t.shuffle}><Toggle on={!!settings.shuffle} label={t.shuffle} onChange={pr.toggleShuffle} /></Row>
        <Row label={t.repeat}><Toggle on={settings.repeat === 'all'} label={t.repeat} onChange={pr.toggleRepeat} /></Row>
        <Row label={t.hideUnverified}><Toggle on={!!settings.hideUnverified} label={t.hideUnverified} onChange={(v) => update({ hideUnverified: v })} /></Row>
      </div>
      <Section title={t.checkCatalogue}>
        <div className="rounded-xl bg-[#1F1B16] border border-amber-900/30 p-3">
          <button disabled={busy} onClick={run} className="rounded-full bg-amber-400 disabled:opacity-60 text-[#121110] font-bold px-5 py-2.5 text-sm">{busy ? `${t.checking} ${prog}/${playlists.length}` : t.checkCatalogue}</button>
          {busy && <div className="h-1.5 mt-3 rounded bg-[#3A3228]"><div className="h-full rounded bg-orange-500" style={{ width: `${(prog / playlists.length) * 100}%` }} /></div>}
          {Object.keys(vmap).length > 0 && (
            <div className="mt-3 text-sm space-y-1">
              <p className="flex items-center gap-2 text-emerald-300"><CheckCircle2 size={16} />{ok} OK</p>
              <p className="flex items-center gap-2 text-red-300"><XCircle size={16} />{bad.length} ✗</p>
              {unknown > 0 && <p className="text-xs text-[#A89F91]">{unknown} — network/CORS unreachable</p>}
              {bad.length > 0 && <ul className="text-xs text-[#A89F91] list-disc pl-5">{bad.slice(0, 10).map((p) => <li key={p.id} className="truncate">{loc(p, 'title')}</li>)}</ul>}
            </div>
          )}
        </div>
      </Section>
      <div className="mt-6 space-y-3">
        <button onClick={wipe} className="inline-flex items-center gap-2 rounded-full border border-red-500/50 text-red-300 px-4 py-2 text-sm"><Trash2 size={16} />{t.clearData}</button>
        <p className="text-xs text-[#A89F91]">{t.ytNote}</p>
      </div>
    </Page>
  );
}
