import React, { useState } from 'react';
import { CheckCircle2, XCircle, Loader2, Wifi, Trash2, Save, RotateCcw } from 'lucide-react';
import { useSettings, useFavourites, usePlayer } from './HighwayPlayer';
import { PageTitle } from './MusicShared';
import { TruckArtBorder, TruckIllustration } from './TruckArt';
import { ping, getLastWorkingBase, getApiBases, clearCache, PRIMARY_BASE } from '../services/audiusApi';
import { DEFAULT_SETTINGS, LS_KEYS } from '../data/mockData';

const QUALITY_OPTIONS = ['low', 'medium', 'high'];

const Card = ({ title, children }) => (
  <section className="rounded-2xl border border-[#FFB300]/25 bg-[#1F1B16] p-4">
    <h2 className="mb-3 font-display text-lg text-amber-100">{title}</h2>
    {children}
  </section>
);

const Seg = ({ value, options, onChange }) => (
  <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#121110] p-1">
    {options.map((o) => (
      <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${value === o.value ? 'bg-[#FFB300] text-[#121110]' : 'text-amber-200 hover:bg-[#2A241C]'}`}>{o.label}</button>
    ))}
  </div>
);

export function Settings() {
  const { settings, update, t } = useSettings();
  const fav = useFavourites();
  const p = usePlayer();
  const [url, setUrl] = useState(settings?.apiBase || '');
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const runTest = async () => {
    setTesting(true); setTest(null);
    const res = await ping(url.trim() || undefined);
    setTest(res); setTesting(false);
  };
  const saveUrl = () => {
    update({ apiBase: url.trim() });
    setSavedMsg(true); setTimeout(() => setSavedMsg(false), 1800);
  };
  const resetUrl = () => { setUrl(''); update({ apiBase: '' }); setTest(null); };
  const clearAll = () => {
    if (!window.confirm(t.clearDataConfirm)) return;
    fav.clear(); p.clearRecent(); clearCache();
    try { Object.values(LS_KEYS).forEach((k) => { if (k !== LS_KEYS.settings) localStorage.removeItem(k); }); } catch { /* ignore */ }
    setUrl(''); update({ ...DEFAULT_SETTINGS });
  };

  const active = getLastWorkingBase() || PRIMARY_BASE;

  return (
    <div className="space-y-5">
      <PageTitle title={t.settings} sub={t.tagline} />

      <Card title={t.language}>
        <Seg value={settings.lang} onChange={(v) => update({ lang: v })} options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिंदी' }]} />
      </Card>

      <Card title={t.playback}>
        <div className="space-y-4">
          <div>
            <label htmlFor="defvol" className="mb-1 flex justify-between text-sm text-[#F5EBDD]"><span>{t.defaultVolume}</span><span className="tabular-nums text-amber-300">{settings.defaultVolume}%</span></label>
            <input id="defvol" type="range" min={0} max={100} value={settings.defaultVolume}
              onChange={(e) => { const v = Number(e.target.value); update({ defaultVolume: v }); p.setVolume(v); }}
              style={{ '--pct': `${settings.defaultVolume}%` }} className="tw-range w-full accent-amber-400" />
          </div>
          <div>
            <p className="mb-1 text-sm text-[#F5EBDD]">{t.quality}</p>
            <Seg value={settings.quality} onChange={(v) => update({ quality: v })} options={QUALITY_OPTIONS.map((q) => ({ value: q, label: q }))} />
            <p className="mt-1 text-xs text-[#A89F91]">{t.qualityHint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#F5EBDD]">
              <input type="checkbox" checked={!!settings.shuffle} onChange={(e) => update({ shuffle: e.target.checked })} className="h-4 w-4 accent-amber-400" />{t.shuffleDefault}
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-[#F5EBDD]">{t.repeatMode}</span>
              <Seg value={settings.repeat} onChange={(v) => update({ repeat: v })}
                options={[{ value: 'off', label: t.repeatOff }, { value: 'all', label: t.repeatAll }, { value: 'one', label: t.repeatOne }]} />
            </div>
          </div>
        </div>
      </Card>

      <Card title={t.apiUrl}>
        <p className="mb-2 text-xs text-[#A89F91]">{t.apiUrlHint}</p>
        <input type="url" value={url} onChange={(e) => { setUrl(e.target.value); setTest(null); }} placeholder={t.apiUrlPlaceholder} aria-label={t.apiUrl}
          className="w-full rounded-lg border border-[#FFB300]/30 bg-[#121110] px-3 py-2 text-sm text-[#F5EBDD] placeholder:text-[#6f665a] focus:border-[#FFB300] focus:outline-none" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={saveUrl} className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB300] px-4 py-2 text-sm font-bold text-[#121110] hover:bg-[#FF6F00]"><Save size={14} />{savedMsg ? t.saved : t.saveUrl}</button>
          <button onClick={runTest} disabled={testing} className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB300]/60 px-4 py-2 text-sm font-bold text-amber-200 hover:bg-[#2A241C] disabled:opacity-60">
            {testing ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}{testing ? t.testing : t.testConnection}
          </button>
          <button onClick={resetUrl} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#A89F91] hover:text-amber-200"><RotateCcw size={14} />{t.resetUrl}</button>
        </div>
        {test && (
          <p role="status" className={`mt-3 flex items-start gap-2 text-sm ${test.ok ? 'text-green-400' : 'text-red-300'}`}>
            {test.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
            <span className="min-w-0 break-words">{test.ok ? `${t.connectionOk} · ${test.ms} ms${test.base ? ` · ${test.base}` : ''}` : `${t.connectionFailed}: ${test.error}`}</span>
          </p>
        )}
        <p className="mt-3 break-all text-xs text-[#A89F91]">{t.activeHost}: {active}</p>
        <p className="mt-1 break-all text-[11px] text-[#6f665a]">{getApiBases().join('  ›  ')}</p>
      </Card>

      <Card title={t.data}>
        <div className="flex flex-wrap gap-2">
          <button onClick={fav.clear} className="rounded-full border border-[#FFB300]/40 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-[#2A241C]">{t.clearFavourites} ({fav.songs.length})</button>
          <button onClick={p.clearRecent} className="rounded-full border border-[#FFB300]/40 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-[#2A241C]">{t.clearHistory} ({p.recent.length})</button>
          <button onClick={clearAll} className="inline-flex items-center gap-1.5 rounded-full border border-red-500/60 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-950/40"><Trash2 size={14} />{t.clearData}</button>
        </div>
      </Card>

      <Card title={t.about}>
        <div className="flex items-center gap-4">
          <TruckIllustration className="hidden w-28 shrink-0 sm:block" animate={false} />
          <p className="text-sm text-[#A89F91]">{t.audiusNote}</p>
        </div>
        <TruckArtBorder className="mt-3" thickness={6} />
      </Card>
    </div>
  );
}

export default Settings;
