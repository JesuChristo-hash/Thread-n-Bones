import React from 'react';

/** Each Lineage gift shows itself on the thing it changes, once, with no words. */

const Bone: React.FC = () => (
  <svg viewBox="0 0 24 14" className="w-[26px] h-[15px] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
    <path
      d="M5.2 4.3 C3.4 2.1, 0.9 3.2, 1.5 5.4 C2.0 6.6, 3.1 6.9, 3.1 7.0 C3.1 7.1, 2.0 7.4, 1.5 8.6 C0.9 10.8, 3.4 11.9, 5.2 9.7 C6.1 8.8, 6.8 8.6, 8.2 8.6 L15.8 8.6 C17.2 8.6, 17.9 8.8, 18.8 9.7 C20.6 11.9, 23.1 10.8, 22.5 8.6 C22.0 7.4, 20.9 7.1, 20.9 7.0 C20.9 6.9, 22.0 6.6, 22.5 5.4 C23.1 3.2, 20.6 2.1, 18.8 4.3 C17.9 5.2, 17.2 5.4, 15.8 5.4 L8.2 5.4 C6.8 5.4, 6.1 5.2, 5.2 4.3 Z"
      fill="#efe3c9"
      stroke="#1c1510"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

/** Marrow Hoard: three bones drop onto the bone tally. */
export const MarrowFall: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
    {[-18, 14, -3].map((x, i) => (
      <span
        key={i}
        className="gift-bone absolute left-1/2 top-1/2 -ml-[13px] -mt-[8px] block"
        style={{ '--gx': `${x}px`, '--gr': `${i % 2 ? -200 : 230}deg`, animationDelay: `${900 + i * 170}ms` } as React.CSSProperties}
      >
        <Bone />
      </span>
    ))}
  </div>
);

/** Favored Rite: one drop of blood falls into the gauge and rings where it lands. */
export const RiteDrop: React.FC<{ scale: number; winTarget: number; fall?: number }> = ({ scale, winTarget, fall }) => {
  const filled = Math.min(1, Math.max(0, (scale + 5) / (winTarget + 5)));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-0 z-40 w-0"
      style={{ '--fall': `${Math.round(fall ?? 62 + 293 * (1 - filled))}px` } as React.CSSProperties}
    >
      <svg viewBox="0 0 14 19" className="gift-drop absolute -left-[8px] -top-[11px] w-[16px] h-[22px]">
        <path
          d="M7 1.2 C7 1.2, 12.6 8.3, 12.6 12.2 C12.6 15.5, 10.1 17.8, 7 17.8 C3.9 17.8, 1.4 15.5, 1.4 12.2 C1.4 8.3, 7 1.2, 7 1.2 Z"
          fill="#c3161d"
          stroke="#1c0506"
          strokeWidth="1.2"
        />
        <path d="M5.4 7.4 C4.3 9.2, 3.7 10.9, 4.0 12.5" fill="none" stroke="#fecaca" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      {[0, 130].map((d) => (
        <span
          key={d}
          className="gift-ripple absolute -left-[22px] -top-[8px] block w-[44px] h-[16px] rounded-[50%] border-2 border-[#ff7a70]"
          style={{ animationDelay: `${1280 + d}ms` }}
        />
      ))}
    </div>
  );
};

/** The Swarm: the colony pours in from every side and becomes the drone in your hand. */
export const SwarmGather: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
    <div className="gift-rim absolute inset-0 rounded-[3px]" style={{ animationDelay: '1500ms' }} />
    {Array.from({ length: 14 }, (_, i) => {
      const angle = i * 137.5;
      const reach = 104 + ((i * 29) % 46);
      return (
        <span
          key={i}
          className="gift-ant absolute left-1/2 top-[46%] block"
          style={{ '--ga': `${angle}deg`, '--gd': `${reach}px`, animationDelay: `${850 + ((i * 53) % 360)}ms` } as React.CSSProperties}
        >
          <svg viewBox="0 0 20 12" className="-ml-[9px] -mt-[5px] w-[18px] h-[11px]">
            <path d="M6 6 L3 1 M9 6 L9 1 M12 6 L15 1 M6 6 L3 11 M9 6 L9 11 M12 6 L15 11" stroke="#c98f3d" strokeWidth="1" fill="none" />
            <ellipse cx="4.6" cy="6" rx="3.6" ry="2.5" fill="#1a0d06" stroke="#d9a04a" strokeWidth="0.8" />
            <ellipse cx="10" cy="6" rx="2.3" ry="1.6" fill="#1a0d06" stroke="#d9a04a" strokeWidth="0.8" />
            <circle cx="14.6" cy="6" r="2.1" fill="#1a0d06" stroke="#d9a04a" strokeWidth="0.8" />
          </svg>
        </span>
      );
    })}
  </div>
);

/** Thick Hide: hide closes over a hooved card as it reaches the hand, and its Health swells. */
export const ThickHide: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
    <div className="gift-hide absolute inset-0 rounded-[5px]">
      <div className="absolute inset-[4px] rounded-[3px] border-2 border-dashed border-[#f0cf9a]" />
    </div>
    <span className="gift-health absolute right-[4.5%] bottom-[3.2%] block w-[22.5%] h-[15.5%] rounded-full border-2 border-[#ffd9a0]" />
  </div>
);
