import React, { useId, useState, useEffect } from 'react';

// Truck Wala — inline-SVG / CSS decorative pieces. No network assets, no images.
// Animations are self-contained (tw-* keyframes below) and disabled for prefers-reduced-motion.

const ART_CSS = `
@keyframes tw-wheel { to { transform: rotate(360deg); } }
@keyframes tw-road { to { background-position: -56px 0; } }
@keyframes tw-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes tw-drive { 0% { left: -45%; } 100% { left: 105%; } }
@keyframes tw-disc { to { transform: rotate(360deg); } }
@keyframes tw-smoke { 0% { opacity: .7; transform: translate(0,0) scale(.6); } 100% { opacity: 0; transform: translate(-14px,-26px) scale(1.4); } }
@keyframes tw-twinkle { 0%,100% { opacity: .9; } 50% { opacity: .3; } }
.tw-wheel { animation: tw-wheel 0.9s linear infinite; }
.tw-road-dash { animation: tw-road 0.7s linear infinite; }
.tw-bounce { animation: tw-bounce 0.7s ease-in-out infinite; }
.tw-drive { animation: tw-drive 22s linear infinite; }
.tw-disc { animation: tw-disc 7s linear infinite; }
.tw-smoke { animation: tw-smoke 1.8s ease-out infinite; }
.tw-twinkle { animation: tw-twinkle 3s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .tw-wheel, .tw-road-dash, .tw-bounce, .tw-disc, .tw-smoke, .tw-twinkle { animation: none !important; }
  .tw-drive { animation: none !important; left: 58% !important; }
}
`;

const ArtStyles = () => <style>{ART_CSS}</style>;

// A marigold / rangoli flower made from rotated petals.
export const Marigold = ({ cx = 0, cy = 0, r = 20, petals = 10, outer = '#FFB300', inner = '#FF6F00', core = '#B71C1C' }) => (
  <g transform={`translate(${cx} ${cy})`}>
    {Array.from({ length: petals }).map((_, i) => (
      <ellipse key={i} cx="0" cy={-r * 0.62} rx={r * 0.26} ry={r * 0.42} fill={i % 2 ? outer : inner}
        stroke="#3E2723" strokeWidth="0.8" transform={`rotate(${(360 / petals) * i})`} />
    ))}
    <circle r={r * 0.38} fill={core} stroke="#3E2723" strokeWidth="0.8" />
    <circle r={r * 0.16} fill="#FFE082" />
  </g>
);

const Wheel = ({ cx, cy, r = 22, spin = true }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#1a1a1a" stroke="#000" strokeWidth="2" />
    <g className={spin ? 'tw-wheel' : ''} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <circle cx={cx} cy={cy} r={r * 0.62} fill="#FFB300" stroke="#3E2723" strokeWidth="1.5" />
      {[0, 60, 120].map((a) => (
        <line key={a} x1={cx} y1={cy - r * 0.6} x2={cx} y2={cy + r * 0.6} stroke="#B71C1C" strokeWidth="3"
          transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.2} fill="#3E2723" />
    </g>
  </g>
);

// Painted Indian truck: cab, cargo body with marigold pattern and the classic slogans.
export const TruckIllustration = ({ className = '', animate = true, title = 'Painted Indian truck' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pat = `twpat${uid}`;
  return (
    <>
      <ArtStyles />
      <svg viewBox="0 0 420 215" className={className} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={pat} width="16" height="8" patternUnits="userSpaceOnUse">
            <rect width="16" height="8" fill="#B71C1C" />
            <path d="M0 8 L8 0 L16 8 Z" fill="#FFB300" />
            <circle cx="8" cy="6" r="1.4" fill="#1B5E20" />
          </pattern>
        </defs>
        <ellipse cx="205" cy="198" rx="195" ry="7" fill="#000" opacity=".35" />
        <g className={animate ? 'tw-bounce' : ''}>
          {/* exhaust + smoke */}
          <rect x="262" y="14" width="7" height="62" fill="#9E9E9E" stroke="#3E2723" strokeWidth="1.5" />
          {animate && <circle className="tw-smoke" cx="266" cy="12" r="6" fill="#bdbdbd" />}
          {/* cargo body */}
          <rect x="8" y="26" width="256" height="124" rx="6" fill="#C62828" stroke="#3E2723" strokeWidth="3" />
          <rect x="15" y="33" width="242" height="110" rx="3" fill="#1B5E20" stroke="#FFB300" strokeWidth="3" />
          <rect x="15" y="33" width="242" height="12" fill={`url(#${pat})`} />
          <rect x="15" y="131" width="242" height="12" fill={`url(#${pat})`} />
          <text x="136" y="64" textAnchor="middle" fontFamily="'Rozha One', 'Poppins', serif" fontSize="19" fontWeight="700"
            fill="#FFE082" stroke="#3E2723" strokeWidth=".6" letterSpacing="1.5">HORN OK PLEASE</text>
          <Marigold cx={136} cy={92} r={24} />
          <Marigold cx={62} cy={92} r={15} petals={8} outer="#FF6F00" inner="#FFD54F" />
          <Marigold cx={210} cy={92} r={15} petals={8} outer="#FF6F00" inner="#FFD54F" />
          <path d="M84 92 H108 M164 92 H188" stroke="#FFB300" strokeWidth="2" strokeDasharray="3 3" />
          <text x="136" y="124" textAnchor="middle" fontFamily="'Poppins', sans-serif" fontSize="10.5" fontWeight="700"
            fill="#FFF3E0" textLength="224" lengthAdjust="spacingAndGlyphs">Buri Nazar Wale Tera Muh Kala</text>
          {/* cab */}
          <path d="M272 58 L332 58 L374 100 L394 104 L394 150 L272 150 Z" fill="#FF6F00" stroke="#3E2723" strokeWidth="3" strokeLinejoin="round" />
          <path d="M284 68 L326 68 L360 102 L284 102 Z" fill="#81D4FA" stroke="#3E2723" strokeWidth="2" />
          <path d="M290 74 L310 74 L290 94 Z" fill="#fff" opacity=".35" />
          <rect x="272" y="108" width="122" height="8" fill={`url(#${pat})`} />
          <rect x="300" y="124" width="26" height="6" rx="3" fill="#3E2723" />
          <circle cx="388" cy="124" r="6" fill="#FFF59D" stroke="#3E2723" strokeWidth="1.5" />
          <rect x="378" y="142" width="22" height="10" rx="2" fill="#9E9E9E" stroke="#3E2723" strokeWidth="1.5" />
          {/* nazar battu hanging */}
          <path d="M270 150 v10" stroke="#3E2723" strokeWidth="1.5" />
          <circle cx="270" cy="164" r="4" fill="#FFB300" stroke="#3E2723" strokeWidth="1" />
          {/* chassis */}
          <rect x="6" y="150" width="394" height="11" fill="#212121" />
        </g>
        <Wheel cx={56} cy={172} spin={animate} />
        <Wheel cx={108} cy={172} spin={animate} />
        <Wheel cx={326} cy={172} spin={animate} />
      </svg>
    </>
  );
};

// Hero strip: dhaba-night sunset sky, skyline, scrolling road with a truck driving across.
export const HighwayBanner = ({ children, className = '', animate = true }) => (
  <div className={`relative overflow-hidden rounded-2xl border-2 border-[#FFB300]/60 ${className}`}
    style={{ background: 'linear-gradient(180deg,#1b1030 0%,#5a1f2e 42%,#c4501a 74%,#FFB300 100%)' }}>
    <ArtStyles />
    {/* stars */}
    <svg className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 200">
      {[[30, 18], [90, 40], [150, 14], [220, 30], [290, 12], [350, 36], [190, 56], [60, 62]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.3" fill="#FFF3E0" className={animate ? 'tw-twinkle' : ''} style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
    </svg>
    <div className="absolute right-[12%] bottom-[28%] h-16 w-16 rounded-full bg-[#FFD54F] opacity-90 shadow-[0_0_50px_20px_rgba(255,179,0,.45)] sm:h-24 sm:w-24" aria-hidden="true" />
    {/* skyline: dhaba, trees, pylons */}
    <svg className="absolute bottom-10 left-0 h-[38%] w-full" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#140f0b" d="M0 60 V38 L14 30 L28 38 V26 H46 V40 L60 22 L74 40 V60 Z M96 60 V34 H112 V24 L124 14 L136 24 V34 H150 V60 Z
        M170 60 C170 40 190 40 190 60 Z M196 60 C196 34 220 34 220 60 Z M244 60 V30 H252 V12 H256 V30 H264 V60 Z
        M286 60 V36 L300 26 L314 36 V60 Z M326 60 V28 H348 V18 H366 V32 H384 V60 Z M388 60 V44 H400 V60 Z" />
      <rect x="100" y="36" width="5" height="6" fill="#FFB300" /><rect x="334" y="34" width="5" height="6" fill="#FFB300" />
      <rect x="350" y="26" width="4" height="5" fill="#FFB300" /><rect x="290" y="44" width="4" height="5" fill="#FFB300" />
    </svg>
    {/* road */}
    <div className="absolute inset-x-0 bottom-0 h-12 bg-[#1F1B16]" aria-hidden="true">
      <div className="h-1.5 w-full" style={{ background: 'repeating-linear-gradient(135deg,#FFB300 0 10px,#B71C1C 10px 20px)' }} />
      <div className={`absolute left-0 top-[58%] h-1 w-full ${animate ? 'tw-road-dash' : ''}`}
        style={{ background: 'repeating-linear-gradient(90deg,#FFE082 0 28px,transparent 28px 56px)', backgroundSize: '56px 100%' }} />
    </div>
    {/* truck */}
    <div className={`pointer-events-none absolute bottom-[14px] w-40 sm:w-60 ${animate ? 'tw-drive' : ''}`} style={{ left: '58%' }} aria-hidden="true">
      <TruckIllustration animate={animate} />
    </div>
    <div className="relative z-10 p-4 sm:p-6">{children}</div>
  </div>
);

// Repeating chevron / marigold strip. With children it frames them top and bottom.
export const TruckArtBorder = ({ children, className = '', thickness = 8 }) => {
  const strip = {
    height: thickness,
    background: 'repeating-linear-gradient(135deg,#FFB300 0 8px,#B71C1C 8px 16px,#1B5E20 16px 24px)',
  };
  if (!children) return <div className={`w-full ${className}`} style={strip} aria-hidden="true" />;
  return (
    <div className={`overflow-hidden rounded-xl border border-[#FFB300]/40 bg-[#1F1B16] ${className}`}>
      <div style={strip} aria-hidden="true" />
      <div>{children}</div>
      <div style={strip} aria-hidden="true" />
    </div>
  );
};

// Small road with scrolling lane dashes, used between sections.
export const RoadDivider = ({ className = '', animate = true }) => (
  <div className={`relative h-3 w-full overflow-hidden rounded-full bg-[#2a241d] ${className}`} role="separator" aria-hidden="true">
    <ArtStyles />
    <div className={`absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 ${animate ? 'tw-road-dash' : ''}`}
      style={{ background: 'repeating-linear-gradient(90deg,#FFB300 0 18px,transparent 18px 36px)', backgroundSize: '56px 100%' }} />
  </div>
);

const FallbackArt = () => (
  <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect width="100" height="100" fill="#2a1a10" />
    <rect width="100" height="100" fill="none" stroke="#FFB300" strokeWidth="6" strokeDasharray="8 6" />
    <path d="M0 100 L50 40 L100 100 Z" fill="#B71C1C" opacity=".55" />
    <Marigold cx={50} cy={46} r={26} petals={12} />
    <rect x="22" y="80" width="56" height="5" rx="2" fill="#FFB300" opacity=".8" />
  </svg>
);

// Cover art from Audius with lazy loading and a truck-art fallback.
export const SongCover = ({ src, alt = '', className = '', rounded = 'rounded-lg', eager = false }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  return (
    <div className={`relative aspect-square shrink-0 overflow-hidden bg-[#2a1a10] ${rounded} ${className}`}>
      {src && !failed ? (
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
          onError={() => setFailed(true)} className="h-full w-full object-cover" draggable="false" />
      ) : (
        <FallbackArt />
      )}
    </div>
  );
};

// Vinyl / truck-wheel disc with cover art in the centre; spins while playing.
export const SpinningDisc = ({ src, spinning = false, className = '' }) => (
  <div className={`relative aspect-square ${className}`}>
    <ArtStyles />
    <div className="tw-disc absolute inset-0 rounded-full border-4 border-[#FFB300] shadow-[0_0_24px_rgba(255,111,0,.35)]"
      style={{
        animationPlayState: spinning ? 'running' : 'paused',
        background: 'repeating-radial-gradient(circle at center,#0d0b09 0 3px,#1a1612 3px 6px)',
      }}>
      <div className="absolute inset-[6%] rounded-full" style={{ border: '3px dashed #FF6F00', opacity: 0.7 }} />
      <div className="absolute inset-[24%] overflow-hidden rounded-full border-2 border-[#FFB300]">
        <SongCover src={src} rounded="rounded-full" className="h-full w-full" eager />
      </div>
      <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFB300] bg-[#121110]" />
    </div>
  </div>
);

export default TruckIllustration;
