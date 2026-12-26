'use client';

import { useEffect, useRef, useState } from 'react';

export const VembleSound = () => {
  const [muted, setMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setMuted(localStorage.getItem('vemble-muted') === '1');
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (localStorage.getItem('vemble-muted') === '1') return;
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest('button,a,[role="button"]')) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } catch {
        // Ignore browsers blocking Web Audio before user gesture
      }
    };

    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem('vemble-muted', next ? '1' : '0');
  };

  return (
    <div className="vemble-sound-pill fixed bottom-3 right-3 z-[9999] flex gap-2 items-center text-[11px] rounded-full px-3 py-1.5 bg-newBgColorInner/90 text-newTextColor border border-newBorder backdrop-blur-sm shadow-sm">
      <a
        href="https://github.com/vemblesocialmedia-source/vemble"
        target="_blank"
        rel="noreferrer"
        className="opacity-70 hover:opacity-100 transition-opacity"
      >
        Source (AGPL-3.0)
      </a>
      <span className="opacity-30">|</span>
      <button
        type="button"
        aria-label="Toggle sound"
        onClick={toggleMute}
        className="px-2 py-0.5 rounded-full bg-btnSimple text-btnText hover:opacity-90 transition-opacity"
      >
        {muted ? 'Sound off' : 'Sound on'}
      </button>
    </div>
  );
};
