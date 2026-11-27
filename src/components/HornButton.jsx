import React, { useRef, useState } from 'react';
import hornSound from '../assets/truck_horn.mp3';

export default function HornButton() {
  const audioRef = useRef(null);
  const [honking, setHonking] = useState(false);

  const playHorn = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setHonking(true);
    audio.play().catch(console.error);
    setTimeout(() => setHonking(false), 600);
  };

  return (
    <>
      <audio ref={audioRef} src={hornSound} preload="auto" />
      <button
        type="button"
        onClick={playHorn}
        title="हॉर्न ओके प्लीज़ — Play Truck Horn"
        className={`flex items-center gap-1.5 rounded-full border-2 border-amber-400 bg-gradient-to-r from-[#FFB300] to-[#FF6F00] px-3 py-1 text-xs font-extrabold text-[#121110] shadow-md transition-transform active:scale-95 cursor-pointer ${
          honking ? 'scale-105 ring-2 ring-amber-300' : 'hover:brightness-110'
        }`}
      >
        <span aria-hidden="true">🚚</span>
        <span className="whitespace-nowrap">हॉर्न ओके प्लीज़</span>
      </button>
    </>
  );
}
