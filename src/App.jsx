import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { Clock, Compass, Heart, Home as HomeIcon, Icon, LayoutGrid, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Search as SearchIcon, Settings as SettingsIcon, Truck, X } from 'lucide-react';
import { SettingsProvider, FavouritesProvider, PlayerProvider, PlayerDock, useSettings } from './components/HighwayPlayer';

const page = (name) => lazy(() => import('./components/MusicPages').then((m) => ({ default: m[name] })));
const Home = page('Home');
const Explore = page('Explore');
const Categories = page('Categories');
const CategoryDetail = page('CategoryDetail');
const PlaylistDetails = page('PlaylistDetails');
const Search = page('Search');
const Favourites = page('Favourites');
const Recent = page('Recent');
const Settings = page('Settings');

const STRIPE = { background: 'repeating-linear-gradient(45deg,#FFB300 0 10px,#121110 10px 20px)' };

const Skeleton = () => (
  <div className="p-4 max-w-5xl mx-auto animate-pulse" aria-busy="true">
    <div className="h-8 w-1/2 rounded bg-[#1F1B16]" />
    <div className="h-32 mt-4 rounded-2xl bg-[#1F1B16]" />
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="aspect-square rounded-xl bg-[#1F1B16]" />)}
    </div>
  </div>
);

function useNav() {
  const { t, lang } = useSettings();
  const hi = lang === 'hi';
  return {
    home: t.home || (hi ? 'होम' : 'Home'),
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
    <button onClick={() => update({ lang: lang === 'hi' ? 'en' : 'hi' })} aria-label="Language" className="rounded-full border border-amber-500/50 text-amber-300 hover:bg-amber-400 hover:text-[#121110] px-3 py-1 text-xs font-bold transition-colors">
      {lang === 'hi' ? 'EN' : 'हिं'}
    </button>
  );
}

function Sidebar() {
  const [open, setOpen] = useState(true);
  const { items } = useNav();
  return (
    <aside className={`${open ? 'w-56' : 'w-14'} hidden lg:flex flex-shrink-0 flex-col bg-[#1F1B16] border-r-2 border-amber-500/30 transition-all duration-200 overflow-hidden`}>
      <div className="h-1.5 shrink-0" style={STRIPE} />
      <div className="flex items-center gap-2 p-3 min-w-0">
        <span className="w-8 h-8 shrink-0 grid place-items-center rounded-lg bg-amber-400 text-[#121110]"><Truck size={20} /></span>
        {open && <span className="font-extrabold text-amber-400 leading-tight truncate">Truck Wala<br /><span className="text-[#F5EBDD] text-xs font-semibold">Playlist</span></span>}
      </div>
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {items.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} title={label} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium min-w-0 transition-colors ${isActive ? 'bg-amber-400 text-[#121110]' : 'text-[#F5EBDD] hover:bg-[#2A241C]'}`}>
            <Icon size={20} className="shrink-0" />{open && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>
      <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar" className="m-2 p-2.5 rounded-lg text-amber-300 hover:bg-[#2A241C] flex items-center gap-3">
        {open ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
      </button>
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
  const tab = (isActive) => `flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${isActive ? 'text-amber-400' : 'text-[#A89F91]'}`;
  return (
    <>
      {more && (
        <div className="lg:hidden fixed inset-0 z-[60] bg-black/60" onClick={() => setMore(false)}>
          <div onClick={(e) => e.stopPropagation()} className="absolute bottom-14 inset-x-0 bg-[#1F1B16] border-t-2 border-amber-500/50 p-3 space-y-1">
            <div className="flex items-center justify-between px-1 pb-2">
              <LangToggle />
              <button aria-label="close" onClick={() => setMore(false)} className="text-amber-300 p-1"><X size={20} /></button>
            </div>
            {rest.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[#F5EBDD] hover:bg-[#2A241C]"><Icon size={20} className="text-amber-400" />{label}</NavLink>
            ))}
          </div>
        </div>
      )}
      <nav aria-label="Primary" className="lg:hidden fixed bottom-0 inset-x-0 z-50 h-14 flex bg-[#121110] border-t-2 border-amber-500/50">
        {main.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => tab(isActive)}>
            <Icon size={20} /><span className="truncate max-w-full px-0.5">{label}</span>
          </NavLink>
        ))}
        <button onClick={() => setMore(!more)} className={tab(more)}><MoreHorizontal size={20} /><span>{moreLabel}</span></button>
      </nav>
    </>
  );
}

function Shell() {
  const { t } = useSettings();
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [pathname]);
  return (
    <div className="flex h-screen overflow-hidden bg-[#121110] text-[#F5EBDD]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden lg:pr-[340px]">
        <header className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 bg-[#1F1B16] border-b border-amber-500/30">
          <div className="flex items-center gap-2 min-w-0">
            <Truck size={20} className="text-amber-400 shrink-0 lg:hidden" />
            <h1 className="font-extrabold text-amber-400 truncate text-base">Truck Wala Playlist</h1>
            <span className="hidden sm:inline text-[11px] text-[#A89F91] truncate">{t.tagline}</span>
          </div>
          <div className="hidden lg:block"><LangToggle /></div>
        </header>
        <main ref={ref} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden pb-44 lg:pb-6">
          <Suspense fallback={<Skeleton />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/category/:id" element={<CategoryDetail />} />
              <Route path="/playlist/:id" element={<PlaylistDetails />} />
              <Route path="/search" element={<Search />} />
              <Route path="/favourites" element={<Favourites />} />
              <Route path="/recent" element={<Recent />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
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
