import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { Clock, Compass, Heart, Home as HomeIcon, Icon, LayoutGrid, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Search as SearchIcon, Settings as SettingsIcon, X } from 'lucide-react';
import { SettingsProvider, FavouritesProvider, PlayerProvider, PlayerDock, useSettings } from './components/HighwayPlayer';
import { TruckIllustration, TruckArtBorder, RoadDivider } from './components/TruckArt';
import HornButton from './components/HornButton';

const page = (name) => lazy(() => import('./components/MusicPages').then((m) => ({ default: m[name] })));
const Home = page('Home');
const Explore = page('Explore');
const Categories = page('Categories');
const CategoryDetail = page('CategoryDetail');
const PlaylistDetails = page('PlaylistDetails');
const ArtistDetails = page('ArtistDetails');
const Search = page('Search');
const Favourites = page('Favourites');
const Recent = page('Recent');
const Settings = page('Settings');

const STRIPE = { background: 'repeating-linear-gradient(45deg,#FFB300 0 10px,#121110 10px 20px)' };

const Skeleton = () => (
  <div className="mx-auto max-w-5xl animate-pulse p-4" aria-busy="true">
    <div className="h-8 w-1/2 rounded bg-[#1F1B16]" />
    <div className="mt-4 h-40 rounded-2xl bg-[#1F1B16]" />
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="aspect-square rounded-xl bg-[#1F1B16]" />)}
    </div>
  </div>
);

function useNav() {
  const { t, lang } = useSettings();
  const hi = lang === 'hi';
  return {
    more: t.more || (hi ? 'और' : 'More'),
    items: [
      ['/', t.home || (hi ? 'होम' : 'Home'), HomeIcon],
      ['/explore', t.explore, Compass],
      ['/categories', t.categories, LayoutGrid],
      ['/search', t.search, SearchIcon],
      ['/favourites', t.favourites, Heart],
      ['/recent', t.recent, Clock],
      ['/settings', t.settings, SettingsIcon],
    ],
  };
}

function LangToggle() {
  const { lang, update } = useSettings();
  return (
    <button onClick={() => update({ lang: lang === 'hi' ? 'en' : 'hi' })} aria-label="Language"
      className="rounded-full border-2 border-amber-500/60 px-3 py-1 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-400 hover:text-[#121110]">
      {lang === 'hi' ? 'EN' : 'हिं'}
    </button>
  );
}

function Logo({ compact = false }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border-2 border-amber-300 bg-[#121110]">
        <TruckIllustration animate={false} className="h-7 w-auto" title="Truck Wala" />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-display text-lg text-amber-400">Truck Wala</span>
          <span className="block truncate text-[11px] font-semibold uppercase tracking-widest text-[#F5EBDD]">Playlist</span>
        </span>
      )}
    </div>
  );
}

function Sidebar() {
  const [open, setOpen] = useState(true);
  const { items } = useNav();
  return (
    <aside className={`${open ? 'w-56' : 'w-16'} hidden flex-shrink-0 flex-col overflow-hidden border-r-2 border-amber-500/40 bg-[#1F1B16] transition-all duration-200 lg:flex`}>
      <div className="h-2 shrink-0" style={STRIPE} aria-hidden="true" />
      <div className="p-3"><Logo compact={!open} /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2" aria-label="Sidebar">
        {items.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} title={label}
            className={({ isActive }) => `flex min-w-0 items-center gap-3 rounded-lg border-l-4 px-2.5 py-2.5 text-sm font-semibold transition-colors ${isActive ? 'border-[#FF6F00] bg-amber-400 text-[#121110]' : 'border-transparent text-[#F5EBDD] hover:bg-[#2A241C]'}`}>
            <Icon size={20} className="shrink-0" />{open && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="px-2 pb-1">{open && <RoadDivider />}</div>
      <div className="flex items-center justify-between gap-2 p-2">
        <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar" className="rounded-lg p-2.5 text-amber-300 hover:bg-[#2A241C]">
          {open ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </button>
        {open && <LangToggle />}
      </div>
      <div className="h-2 shrink-0" style={STRIPE} aria-hidden="true" />
    </aside>
  );
}

function BottomNav() {
  const [more, setMore] = useState(false);
  const { items, more: moreLabel } = useNav();
  const loc = useLocation();
  useEffect(() => setMore(false), [loc.pathname]);
  const main = [items[0], items[1], items[3], items[4]];
  const rest = [items[2], items[5], items[6]];
  const tab = (isActive) => `relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${isActive ? 'text-amber-400' : 'text-[#A89F91]'}`;
  const bar = (on) => on && <span className="absolute inset-x-3 top-0 h-1 rounded-b-full bg-[#FFB300]" aria-hidden="true" />;
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-[60] bg-black/60 lg:hidden" onClick={() => setMore(false)}>
          <div onClick={(e) => e.stopPropagation()} className="absolute inset-x-0 bottom-14 space-y-1 border-t-2 border-amber-500/50 bg-[#1F1B16] p-3">
            <div className="flex items-center justify-between px-1 pb-2">
              <LangToggle />
              <button aria-label="close" onClick={() => setMore(false)} className="p-1 text-amber-300"><X size={20} /></button>
            </div>
            {rest.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[#F5EBDD] hover:bg-[#2A241C]"><Icon size={20} className="text-amber-400" />{label}</NavLink>
            ))}
          </div>
        </div>
      )}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-50 flex h-14 border-t-2 border-amber-500/50 bg-[#121110] lg:hidden">
        {main.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => tab(isActive)}>
            {({ isActive }) => (<>{bar(isActive)}<Icon size={20} /><span className="max-w-full truncate px-0.5">{label}</span></>)}
          </NavLink>
        ))}
        <button onClick={() => setMore(!more)} className={tab(more)}>{bar(more)}<MoreHorizontal size={20} /><span>{moreLabel}</span></button>
      </nav>
    </>
  );
}

function Header() {
  const { t } = useSettings();
  return (
    <header className="shrink-0 bg-[#1F1B16]">
      <div className="flex items-center justify-between gap-2 px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="lg:hidden"><Logo compact /></span>
          <h1 className="truncate font-display text-lg text-amber-400 sm:text-xl">Truck Wala Playlist</h1>
          <span className="hidden truncate text-[11px] text-[#A89F91] sm:inline">{t.tagline}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <HornButton />
          <TruckIllustration className="h-8 w-auto animate-bounce-slow" title="Truck" />
          <span className="hidden lg:block"><LangToggle /></span>
        </div>
      </div>
      <TruckArtBorder thickness={6} />
    </header>
  );
}

function Shell() {
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [pathname]);
  return (
    <div className="flex h-screen overflow-hidden bg-[#121110] text-[#F5EBDD]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden lg:pr-[340px]">
        <Header />
        <main ref={ref} className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden pb-48 lg:pb-8">
          <div className="mx-auto w-full max-w-5xl p-4">
            <Suspense fallback={<Skeleton />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/category/:id" element={<CategoryDetail />} />
                <Route path="/playlist/:id" element={<PlaylistDetails />} />
                <Route path="/artist/:id" element={<ArtistDetails />} />
                <Route path="/search" element={<Search />} />
                <Route path="/favourites" element={<Favourites />} />
                <Route path="/recent" element={<Recent />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </div>
        </main>
      </div>
      <PlayerDock />
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <FavouritesProvider>
        <PlayerProvider>
          <Router>
            <Shell />
          </Router>
        </PlayerProvider>
      </FavouritesProvider>
    </SettingsProvider>
  );
}
