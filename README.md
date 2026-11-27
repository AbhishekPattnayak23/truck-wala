# Truck Wala Playlist – YouTube-powered desi highway music prototype (lean, 4 files)

## What it does
Truck Wala Playlist is a free, mobile-first music streaming app for Indian truck drivers, highway travellers and desi-music fans. It plays curated, real YouTube playlists through the official YouTube IFrame Player API. The player lives in the app shell, so navigation never interrupts playback. No API key, backend or login is needed.

## Key features
- **54 curated playlists** in 18 categories (Truck Driver Special, 90s Bollywood, Kishore Kumar, Bhojpuri, Punjabi, Haryanvi, Devotional and more), with bilingual English/Hindi titles and descriptions.
- **One persistent YouTube player**, always visible. It is docked above the bottom nav on mobile and pinned in the right panel on desktop. Controls: play/pause, next/previous, shuffle, repeat, seek bar with m:ss time, volume and auto-advance.
- **Error handling**: unavailable or non-embeddable videos (errors 2, 5, 100, 101, 150) show a toast and are skipped. After 3 failures in a row, the app shows "Playlist unavailable".
- **Pages**: Home, Explore (mood/era/language filters and sorting), Categories, Playlist Details, debounced Search, Favourites, Recently Played and Settings.
- **Settings**: EN/हिं language, default volume, shuffle/repeat defaults, hide-unverified toggle and a "Check catalogue" validator that uses YouTube oEmbed.
- **Local storage only**: favourites, the last 20 recent plays and preferences (`tw_favourites`, `tw_recent`, `tw_settings`).
- **Dark amber and charcoal truck-art look**, using CSS-only patterns, light enough for low-end phones.

## How to run
1. `npm install`
2. `npm run dev`
3. Open the local Vite URL shown in the terminal.

Playback starts after a user tap, which respects browser autoplay rules. It needs an internet connection to reach YouTube.

## Tech stack
React 18 + Vite + Tailwind CSS, with react-router-dom (HashRouter), lucide-react and date-fns.

## Project structure
- `src/data/mockData.js` – catalogue of categories and playlists, EN/HI translations, default settings.
- `src/components/HighwayPlayer.jsx` – player, favourites and settings providers, plus the persistent PlayerDock.
- `src/components/MusicPages.jsx` – all page components and the shared playlist cards with truck-art covers.
- `src/App.jsx` – app shell with providers, sidebar, bottom nav and lazy-loaded routes.

## Notes
Audio is streamed only through the official embedded YouTube player. It is never downloaded or extracted, and YouTube's Terms of Service apply.
