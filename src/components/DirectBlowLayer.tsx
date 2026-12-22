import React, { useEffect, useRef, useState } from 'react';
import { onDirectBlow, type DirectBlow } from '../utils/directBlow';

/** How far the whole table is knocked, px, by weight */
const KICK_PX = [0, 6, 10, 14, 19];
const RECOVER_MS = 340;
const BLOOD = ['#7f0d12', '#a61318', '#5a080c', '#c21d22'];

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Knock the view and let it settle. It is zoomed just enough that no edge of the backdrop ever shows. */
function kick(field: HTMLElement, blow: DirectBlow): Animation {
  const side = (blow.lane - 1.5) / 1.5; // -1 the leftmost lane, 1 the rightmost
  // Struck, you are thrown back from the blow; striking, the table is driven away from you
  const amp = KICK_PX[blow.weight] * (blow.onPlayer ? 1 : 0.7);
  const y = blow.onPlayer ? amp : -amp;
  const x = (blow.onPlayer ? -side : side) * amp * 0.4;
  const turn = (blow.onPlayer ? -side : side) * amp * 0.022;
  const at = (k: number) => {
    const tilt = Math.abs(Math.sin((turn * k * Math.PI) / 180));
    const halfW = field.offsetWidth / 2;
    const halfH = field.offsetHeight / 2;
    const cover = k === 0 ? 1 : 1 + Math.max((Math.abs(y * k) + halfW * tilt + 1) / halfH, (Math.abs(x * k) + halfH * tilt + 1) / halfW);
    return `translate(${x * k}px, ${y * k}px) rotate(${turn * k}deg) scale(${cover})`;
  };
  const total = blow.hold + RECOVER_MS;
  const o = (ms: number) => Math.min(1, ms / total);
  const knock = field.animate(
    [
      { offset: 0, transform: at(0), easing: 'ease-out' },
      { offset: o(28), transform: at(1), easing: 'linear' },
      { offset: o(Math.max(29, blow.hold)), transform: at(1.06), easing: 'ease-in-out' },
      { offset: o(blow.hold + 80), transform: at(-0.42), easing: 'ease-in-out' },
      { offset: o(blow.hold + 165), transform: at(0.2), easing: 'ease-in-out' },
      { offset: o(blow.hold + 250), transform: at(-0.07), easing: 'ease-out' },
      { offset: 1, transform: at(0) },
    ],
    { duration: total }
  );
  // Start on this very frame, or the table trails the blow
  if (document.timeline.currentTime !== null) knock.startTime = document.timeline.currentTime;
  return knock;
}

interface Wound extends DirectBlow {
  id: number;
  x: number;
  y: number;
}

/** Blood thrown from the point of contact, in the direction the blow was travelling */
const Spray: React.FC<{ wound: Wound }> = ({ wound }) => (
  <>
    {Array.from({ length: 8 + wound.weight * 6 }, (_, i) => {
      const n = 8 + wound.weight * 6;
      const r1 = ((i * 37 + wound.id * 17 + 11) % 100) / 100;
      const r2 = ((i * 61 + wound.id * 29 + 5) % 100) / 100;
      const fan = ((i + 0.5) / n) * 2 - 1; // across the spray, -1 to 1
      const angle = (wound.onPlayer ? 90 : -90) + (wound.onPlayer ? -fan : fan) * (58 + r2 * 14);
      const reach = 26 + r1 * (34 + wound.weight * 24) * (1 - Math.abs(fan) * 0.35);
      const size = 1.8 + r2 * r2 * (4 + wound.weight * 1.3); // mostly fine spatter, a few heavy drops
      return (
        <span
          key={i}
          className="blow-fleck"
          style={{
            left: wound.x + fan * 34,
            top: wound.y,
            width: size * (1.7 + r1 * 2),
            height: size,
            background: BLOOD[i % BLOOD.length],
            '--turn': `${angle}deg`,
            '--reach': `${reach}px`,
            animationDuration: `${300 + r1 * 180 + wound.weight * 35}ms`,
          } as React.CSSProperties}
        />
      );
    })}
  </>
);

/** Acts out every blow that reaches a duelist. Sits inside the duel field, over the whole table. */
export const DirectBlowLayer: React.FC<{ fieldRef: React.RefObject<HTMLDivElement | null> }> = ({ fieldRef }) => {
  const [wounds, setWounds] = useState<Wound[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    let knocked: Animation | null = null;
    const timers = new Set<number>();
    const stop = onDirectBlow(blow => {
      const field = fieldRef.current;
      if (!field) return;
      knocked?.cancel(); // measure and start again from rest

      // Contact is the leading edge of whoever is lunging, else the end of the lane
      const f = field.getBoundingClientRect();
      const zoom = f.width / field.offsetWidth || 1;
      const lunging = field.querySelector('[class*="animate-lunge-"]')?.getBoundingClientRect();
      const lane = field.querySelector(`[data-battle-drop-lane="${blow.lane}"]`)?.getBoundingClientRect();
      const from = lunging ?? lane;
      const x = from ? (from.left + from.width / 2 - f.left) / zoom : field.offsetWidth / 2;
      const edge = from ? (blow.onPlayer ? from.bottom : from.top) : f.top + f.height / 2;
      const wound: Wound = { ...blow, id: nextId.current++, x, y: (edge - f.top) / zoom };

      setWounds(prev => [...prev.slice(-3), wound]);
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setWounds(prev => prev.filter(w => w.id !== wound.id));
      }, 900);
      timers.add(timer);
      if (!reducedMotion()) knocked = kick(field, blow);
    });
    return () => {
      stop();
      timers.forEach(t => window.clearTimeout(t));
      knocked?.cancel();
    };
  }, [fieldRef]);

  if (wounds.length === 0) return null;
  return (
    <div aria-hidden="true" data-direct-blow className="pointer-events-none absolute inset-0 z-[70] overflow-hidden">
      {wounds.map(w => (
        <React.Fragment key={w.id}>
          {w.onPlayer && (
            <div
              className="blow-wince absolute inset-0"
              style={{ '--wince': 0.34 + w.weight * 0.16, animationDuration: `${380 + w.hold * 2}ms` } as React.CSSProperties}
            />
          )}
          <span className={`blow-flash ${w.onPlayer ? 'blow-flash-taken' : ''}`} style={{ left: w.x, top: w.y, '--size': 0.7 + w.weight * 0.2 } as React.CSSProperties} />
          <Spray wound={w} />
        </React.Fragment>
      ))}
    </div>
  );
};
