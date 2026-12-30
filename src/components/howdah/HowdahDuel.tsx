import React, { useEffect, useRef } from 'react';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import { holdTransition } from '../../utils/transitionGate';
import { mountDuel } from './duel/duelView.js';

const FONT = 'https://fonts.googleapis.com/css2?family=IM+Fell+English&display=swap';

/** The duel from inside her (?howdah). It keeps to its own shadow root, so its styles and the game's never meet. */
export default function HowdahDuel({ onExit }: { onExit: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const exit = useRef(onExit);
  exit.current = onExit;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // fonts named inside a shadow root have to be loaded by the page around it
    if (!document.querySelector(`link[href="${FONT}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = FONT;
      document.head.append(link);
    }
    const stop = new AbortController();
    const box = document.createElement('div');
    el.append(box);
    const release = holdTransition();
    const duel = mountDuel(box.attachShadow({ mode: 'open' }), {
      signal: stop.signal,
      onExit: () => exit.current(),
      volume: () => Math.min(1, ChiptuneAudio.sfxVolume * 2),
      dev: import.meta.env.DEV,
    });
    duel.ready.finally(release);
    if (import.meta.env.DEV) (window as unknown as { __duel?: unknown }).__duel = duel.D;
    return () => {
      release();
      stop.abort();
      duel.close();
      box.remove();
    };
  }, []);

  return <div ref={host} className="fixed inset-0 z-[60] bg-[#0b0a09]" />;
}
