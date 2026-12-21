import React from 'react';

export type ItemVfxKind =
  | 'magical_hat_rabbit'
  | 'magical_hat_stone'
  | 'bone_lords_horn'
  | 'joker_stamp'
  | 'large_matchbook'
  | 'coin_purse_bones'
  | 'coin_purse_barter'
  | 'bronze_crucifix_sever'
  | 'bronze_crucifix_eclipse'
  | 'bronze_crucifix_inert'
  | 'loaded_die_roll'
  | 'bronze_acorn'
  | 'wax_tourniquet';

export interface ItemVfxEvent {
  id: number;
  kind: ItemVfxKind;
  lane?: number;
  lanes?: number[];
  roll?: number;
  variant?: 'incinerate' | 'stone_deflect' | 'flaming_skeleton';
}

const LANE_X_PCT = [34.5, 44.8, 55.2, 65.5];

const DIE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

export const ItemVfxOverlay: React.FC<{ vfx: ItemVfxEvent | null }> = React.memo(({ vfx }) => {
  if (!vfx) return null;

  const laneX = LANE_X_PCT[Math.max(0, Math.min(3, vfx.lane ?? 1))];

  return (
    <div
      key={vfx.id}
      data-item-vfx={vfx.kind}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[85] overflow-hidden select-none"
      style={{ contain: 'strict' }}
    >
      {/* 1A. MAGICAL HAT — RABBIT SUMMONED TO HAND */}
      {vfx.kind === 'magical_hat_rabbit' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '80%' }}
        >
          {/* Arcane Conjuration Halo */}
          <div
            className="w-56 h-56 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(244,215,139,0.55) 0%, rgba(168,85,247,0.34) 42%, transparent 72%)',
              animation: 'itemVfxRingExpand 760ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          {/* Engraved Starburst Ring */}
          <svg
            viewBox="0 0 120 120"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 overflow-visible"
            style={{ animation: 'itemVfxSpinFade 820ms ease-out forwards' }}
          >
            <circle cx="60" cy="60" r="42" fill="none" stroke="#f4d78b" strokeWidth="1.6" strokeDasharray="6 4" opacity="0.9" />
            <circle cx="60" cy="60" r="28" fill="none" stroke="#c084fc" strokeWidth="1.2" opacity="0.85" />
            <polygon points="60,12 65,48 102,60 65,72 60,108 55,72 18,60 55,48" fill="#fef3c7" opacity="0.55" />
          </svg>
          {/* Rising Arcane Sparks */}
          {Array.from({ length: 10 }, (_, i) => {
            const angle = (i / 10) * Math.PI * 2;
            const dx = Math.cos(angle) * (58 + (i % 3) * 24);
            const dy = Math.sin(angle) * (44 + (i % 2) * 22) - 24;
            return (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full"
                style={{
                  background: i % 2 === 0 ? '#fde68a' : '#d8b4fe',
                  ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                  ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                  animation: `itemVfxSparkBurst ${580 + (i % 3) * 90}ms ease-out forwards`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 1B. MAGICAL HAT — FALLING STONE WALL CRUSH */}
      {vfx.kind === 'magical_hat_stone' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${laneX}%`, top: '63%' }}
        >
          {/* Plunging Monolith Impact Flash */}
          <svg
            viewBox="0 0 100 130"
            className="w-28 h-36 overflow-visible"
            style={{ animation: 'itemVfxStoneSlam 680ms cubic-bezier(0.2, 0.9, 0.25, 1) forwards' }}
          >
            <polygon
              points="18,12 82,12 90,118 10,118"
              fill="rgba(120,113,108,0.45)"
              stroke="#e7e5e4"
              strokeWidth="2.5"
            />
            <path d="M24 38 L52 54 L40 82 M74 30 L56 62 L76 96" stroke="#1c1917" strokeWidth="2.4" fill="none" />
          </svg>
          {/* Dust Shockwave Ring */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-24 rounded-full border-2 border-[#d6d3d1]/80"
            style={{
              background: 'radial-gradient(ellipse, rgba(214,211,209,0.42) 0%, rgba(87,83,78,0.18) 55%, transparent 78%)',
              animation: 'itemVfxRingExpand 700ms ease-out 110ms forwards',
              opacity: 0,
            }}
          />
          {/* Granite Shards */}
          {Array.from({ length: 10 }, (_, i) => {
            const angle = (i / 10) * Math.PI * 2;
            const dx = Math.cos(angle) * (54 + (i % 3) * 26);
            const dy = Math.sin(angle) * (36 + (i % 2) * 24) - 18;
            return (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 w-2.5 h-2 bg-[#d6d3d1] border border-[#292524]"
                style={{
                  ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                  ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                  animation: `itemVfxSparkBurst ${620 + (i % 3) * 80}ms ease-out 100ms forwards`,
                  opacity: 0,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 2. BONE LORD'S HORN — NECROMANTIC SHOCKWAVE ACROSS ALLIED FRONTLINE */}
      {vfx.kind === 'bone_lords_horn' && (
        <>
          {/* Sweeping Acoustic Bone-Ivory Blast Rings */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[560px] h-[220px] rounded-full border-2 border-[#efe3c8]/85"
            style={{
              left: '50%',
              top: '63%',
              background:
                'radial-gradient(ellipse, rgba(239,227,200,0.34) 0%, rgba(163,230,53,0.12) 48%, transparent 74%)',
              animation: 'itemVfxHornWave 820ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[480px] h-[180px] rounded-full border border-[#d6c29f]/70"
            style={{
              left: '50%',
              top: '63%',
              animation: 'itemVfxHornWave 780ms cubic-bezier(0.16, 1, 0.3, 1) 120ms forwards',
              opacity: 0,
            }}
          />
          {/* Rising Skeletal Spirit Pillars on Every Occupied Player Lane */}
          {(vfx.lanes && vfx.lanes.length > 0 ? vfx.lanes : [0, 1, 2, 3]).map((l) => (
            <div
              key={`horn-lane-${l}`}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${LANE_X_PCT[l]}%`, top: '63%' }}
            >
              <div
                className="w-24 h-44 rounded-t-full"
                style={{
                  background:
                    'linear-gradient(to top, rgba(239,227,200,0.68) 0%, rgba(214,194,159,0.28) 55%, transparent 100%)',
                  animation: 'itemVfxPillarRise 780ms ease-out forwards',
                }}
              />
              <svg
                viewBox="0 0 36 36"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11"
                style={{ animation: 'itemVfxFloatFade 820ms ease-out forwards' }}
              >
                <circle cx="18" cy="14" r="9" fill="#f3e8d2" stroke="#1c1510" strokeWidth="1.6" />
                <rect x="13" y="21" width="10" height="6" rx="1.5" fill="#f3e8d2" stroke="#1c1510" strokeWidth="1.4" />
                <circle cx="14.6" cy="13.8" r="2.1" fill="#18120e" />
                <circle cx="21.4" cy="13.8" r="2.1" fill="#18120e" />
                <path d="M16 21 V27 M20 21 V27" stroke="#18120e" strokeWidth="1.2" />
              </svg>
            </div>
          ))}
        </>
      )}

      {/* 3. JOKER STAMP — ABYSSAL WATERBORNE SEAL SLAM ON TARGET ENEMY */}
      {vfx.kind === 'joker_stamp' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${laneX}%`, top: '41%' }}
        >
          {/* Expanding Abyssal Water Ripples */}
          <div
            className="w-40 h-40 rounded-full border-2 border-[#38bdf8]/85"
            style={{
              background:
                'radial-gradient(circle, rgba(14,116,144,0.52) 0%, rgba(30,58,138,0.28) 50%, transparent 74%)',
              animation: 'itemVfxRingExpand 760ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border border-[#bae6fd]/75"
            style={{
              animation: 'itemVfxRingExpand 720ms ease-out 120ms forwards',
              opacity: 0,
            }}
          />
          {/* Slamming Ink-Wax Seal Emblem */}
          <svg
            viewBox="0 0 100 100"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 overflow-visible"
            style={{ animation: 'itemVfxStampSlam 780ms cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          >
            <circle cx="50" cy="50" r="36" fill="rgba(12,74,110,0.72)" stroke="#7dd3fc" strokeWidth="2.8" strokeDasharray="7 3" />
            <circle cx="50" cy="50" r="26" fill="none" stroke="#e0f2fe" strokeWidth="1.4" opacity="0.85" />
            {/* Stylized Wave Crest */}
            <path
              d="M28 54 Q38 40 50 54 T72 54 M32 64 Q42 54 52 64 T70 64"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <text
              x="50"
              y="42"
              textAnchor="middle"
              fill="#f0f9ff"
              fontSize="13"
              fontWeight="900"
              fontFamily="Cinzel, serif"
              letterSpacing="2"
            >
              0 / 1
            </text>
          </svg>
          {/* Water Splash Droplets */}
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i / 8) * Math.PI * 2;
            const dx = Math.cos(angle) * (54 + (i % 2) * 20);
            const dy = Math.sin(angle) * (46 + (i % 3) * 16);
            return (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 w-2 h-2 rounded-full bg-[#7dd3fc]"
                style={{
                  ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                  ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                  animation: 'itemVfxSparkBurst 640ms ease-out 60ms forwards',
                  opacity: 0,
                }}
              />
            );
          })}
        </div>
      )}

      {/* 4. LARGE MATCHBOOK — INCINERATION PILLAR + BACKDRAFT WAVE */}
      {vfx.kind === 'large_matchbook' && (
        <>
          {/* Primary Enemy Slot Strike */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${laneX}%`, top: '41%' }}
          >
            {vfx.variant === 'stone_deflect' ? (
              <>
                <div
                  className="w-32 h-32 rounded-full"
                  style={{
                    background: 'radial-gradient(circle, rgba(254,240,138,0.7) 0%, rgba(249,115,22,0.3) 45%, transparent 72%)',
                    animation: 'itemVfxRingExpand 520ms ease-out forwards',
                  }}
                />
                {Array.from({ length: 10 }, (_, i) => {
                  const angle = (i / 10) * Math.PI * 2;
                  const dx = Math.cos(angle) * 68;
                  const dy = Math.sin(angle) * 52;
                  return (
                    <span
                      key={i}
                      className="absolute left-1/2 top-1/2 w-2 h-2 rounded-full bg-[#fef08a]"
                      style={{
                        ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                        ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                        animation: 'itemVfxSparkBurst 560ms ease-out forwards',
                      }}
                    />
                  );
                })}
              </>
            ) : (
              <>
                {/* Roaring Vertical Flame Pillar */}
                <div
                  className="w-32 h-56 rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 68%, rgba(255,251,235,0.96) 0%, rgba(251,146,60,0.88) 32%, rgba(220,38,38,0.65) 58%, transparent 78%)',
                    animation: 'itemVfxPillarRise 880ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  }}
                />
                {/* Ignition Shockwave */}
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border-2 border-[#fb923c]/90"
                  style={{ animation: 'itemVfxRingExpand 720ms ease-out forwards' }}
                />
                {/* Flying Ember Sparks */}
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i / 12) * Math.PI * 2;
                  const dx = Math.cos(angle) * (62 + (i % 3) * 26);
                  const dy = Math.sin(angle) * (54 + (i % 2) * 22) - 34;
                  return (
                    <span
                      key={i}
                      className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full"
                      style={{
                        background: i % 2 === 0 ? '#fef08a' : '#ef4444',
                        ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                        ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                        animation: `itemVfxSparkBurst ${660 + (i % 3) * 90}ms ease-out forwards`,
                      }}
                    />
                  );
                })}
              </>
            )}
          </div>

          {/* Sweeping Backdraft Scorch Across Player Lane & Adjacent Lanes */}
          {(vfx.lanes || []).map((bLane, idx) => (
            <div
              key={`backdraft-${bLane}`}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${LANE_X_PCT[bLane]}%`, top: '63%' }}
            >
              <div
                className="w-28 h-36 rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 60%, rgba(251,146,60,0.72) 0%, rgba(185,28,28,0.48) 46%, transparent 74%)',
                  animation: `itemVfxRingExpand 680ms ease-out ${160 + idx * 55}ms forwards`,
                  opacity: 0,
                }}
              />
            </div>
          ))}
        </>
      )}

      {/* 5A. COIN PURSE — +4 BONES SHOWER TOWARD BONE COUNTER */}
      {vfx.kind === 'coin_purse_bones' && (
        <>
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: '78%', top: '73%' }}
          >
            <div
              className="w-36 h-36 rounded-full border-2 border-[#f4d78b]/85"
              style={{
                background: 'radial-gradient(circle, rgba(244,215,139,0.45) 0%, rgba(239,227,200,0.2) 52%, transparent 74%)',
                animation: 'itemVfxRingExpand 760ms ease-out 140ms forwards',
                opacity: 0,
              }}
            />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-['Cinzel',_serif] font-black text-base tracking-[0.18em] text-[#fde68a] whitespace-nowrap"
              style={{
                textShadow: '0 2px 10px rgba(0,0,0,0.98), 0 0 14px rgba(245,158,11,0.75)',
                animation: 'itemVfxFloatFade 920ms ease-out forwards',
              }}
            >
              +4 BONES
            </div>
          </div>
          {Array.from({ length: 8 }, (_, i) => {
            const startX = 64 + (i % 4) * 3.5;
            const startY = 44 + Math.floor(i / 4) * 7;
            const dx = (78 - startX) * 12 + (i % 3 - 1) * 14;
            const dy = (73 - startY) * 7 + (i % 2 ? -10 : 10);
            return (
              <span
                key={i}
                className="absolute rounded-full border border-[#1c140e]"
                style={{
                  left: `${startX}%`,
                  top: `${startY}%`,
                  width: i % 2 === 0 ? '11px' : '14px',
                  height: i % 2 === 0 ? '11px' : '7px',
                  background: i % 2 === 0 ? '#f4d78b' : '#efe3c9',
                  ['--vfx-dx' as any]: `${dx.toFixed(1)}px`,
                  ['--vfx-dy' as any]: `${dy.toFixed(1)}px`,
                  animation: `itemVfxSparkBurst ${620 + i * 35}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
                }}
              />
            );
          })}
        </>
      )}

      {/* 5B. COIN PURSE — ZEALOT PHASE 2 BARTER TRANSMUTATION */}
      {vfx.kind === 'coin_purse_barter' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '46%' }}
        >
          <div
            className="w-64 h-64 rounded-full border-2 border-[#f4d78b]/90"
            style={{
              background: 'radial-gradient(circle, rgba(254,240,138,0.68) 0%, rgba(185,28,28,0.34) 48%, transparent 74%)',
              animation: 'itemVfxRingExpand 860ms ease-out forwards',
            }}
          />
          <svg
            viewBox="0 0 80 100"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-28"
            style={{ animation: 'itemVfxFloatFade 900ms ease-out forwards' }}
          >
            <path d="M36 10 H44 V34 H66 V42 H44 V90 H36 V42 H14 V34 H36 Z" fill="#f4d78b" stroke="#2c1708" strokeWidth="2.4" />
          </svg>
        </div>
      )}

      {/* 6A. BRONZE CRUCIFIX — DIVINE PHASE SEVER BEAM (BONE LORD P1 / P2) */}
      {vfx.kind === 'bronze_crucifix_sever' && (
        <>
          {/* Full-Height Vertical Golden Beam */}
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-28"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(244,215,139,0.72) 32%, rgba(255,251,235,0.96) 50%, rgba(244,215,139,0.72) 68%, transparent 100%)',
              animation: 'itemVfxCrossBeam 920ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          {/* Horizontal Cruciform Shaft */}
          <div
            className="absolute left-0 right-0 h-20 -translate-y-1/2"
            style={{
              top: '40%',
              background:
                'linear-gradient(180deg, transparent 0%, rgba(244,215,139,0.68) 32%, rgba(255,251,235,0.95) 50%, rgba(244,215,139,0.68) 68%, transparent 100%)',
              animation: 'itemVfxCrossBeam 920ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          {/* Blinding Center Corona */}
          <div
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full"
            style={{
              top: '40%',
              background: 'radial-gradient(circle, rgba(255,251,235,0.92) 0%, rgba(245,158,11,0.45) 45%, transparent 74%)',
              animation: 'itemVfxRingExpand 900ms ease-out forwards',
            }}
          />
        </>
      )}

      {/* 6B. BRONZE CRUCIFIX — BLOOD MOON ECLIPSE (BONE LORD P3) */}
      {vfx.kind === 'bronze_crucifix_eclipse' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '34%' }}
        >
          <div
            className="w-[460px] h-[460px] rounded-full border-2 border-[#f4d78b]/75"
            style={{
              background: 'radial-gradient(circle, rgba(5,2,6,0.94) 0%, rgba(127,29,29,0.48) 54%, transparent 74%)',
              animation: 'itemVfxRingExpand 960ms ease-out forwards',
            }}
          />
          <svg
            viewBox="0 0 80 100"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-32"
            style={{ animation: 'itemVfxFloatFade 950ms ease-out forwards' }}
          >
            <path d="M36 10 H44 V34 H66 V42 H44 V90 H36 V42 H14 V34 H36 Z" fill="#fef3c7" stroke="#7f1d1d" strokeWidth="2.5" />
          </svg>
        </div>
      )}

      {/* 6C. BRONZE CRUCIFIX — INERT BRASS GLINT OUTSIDE BONE LORD */}
      {vfx.kind === 'bronze_crucifix_inert' && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: '81%', top: '32%' }}
        >
          <div
            className="w-28 h-28 rounded-full border border-[#d4af37]/80"
            style={{
              background: 'radial-gradient(circle, rgba(244,215,139,0.45) 0%, transparent 72%)',
              animation: 'itemVfxRingExpand 680ms ease-out forwards',
            }}
          />
        </div>
      )}

      {/* 7. LOADED DIE — TUMBLING CARVED DIE + PIP REVEAL (+ CURSED 5 HEX) */}
      {vfx.kind === 'loaded_die_roll' && (() => {
        const roll = Math.max(1, Math.min(6, vfx.roll ?? 1));
        const isFive = roll === 5;
        const pips = DIE_PIPS[roll] || DIE_PIPS[1];
        return (
          <>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: '50%', top: '48%' }}
            >
              <div
                className={`w-48 h-48 rounded-full border-2 ${isFive ? 'border-red-500/90' : 'border-[#f4d78b]/85'}`}
                style={{
                  background: isFive
                    ? 'radial-gradient(circle, rgba(220,38,38,0.5) 0%, rgba(126,34,206,0.34) 48%, transparent 74%)'
                    : 'radial-gradient(circle, rgba(244,215,139,0.48) 0%, rgba(180,83,9,0.2) 52%, transparent 74%)',
                  animation: 'itemVfxRingExpand 840ms ease-out forwards',
                }}
              />
              <svg
                viewBox="0 0 100 100"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 overflow-visible"
                style={{ animation: 'itemVfxDieTumble 880ms cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
              >
                <rect
                  x="10"
                  y="10"
                  width="80"
                  height="80"
                  rx="12"
                  fill={isFive ? '#2c090e' : '#efe3c9'}
                  stroke={isFive ? '#ef4444' : '#3a2716'}
                  strokeWidth="4"
                />
                {pips.map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="7.5"
                    fill={isFive ? '#fca5a5' : '#1c140e'}
                  />
                ))}
              </svg>
            </div>
            {/* On cursed 5: Hex wave sweeping across hand */}
            {isFive && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-[520px] h-36 rounded-full"
                style={{
                  left: '50%',
                  top: '85%',
                  background:
                    'radial-gradient(ellipse, rgba(168,85,247,0.52) 0%, rgba(220,38,38,0.34) 48%, transparent 76%)',
                  animation: 'itemVfxRingExpand 820ms ease-out 140ms forwards',
                  opacity: 0,
                }}
              />
            )}
          </>
        );
      })()}

      {/* 9. WAX TOURNIQUET — THE WOUND AT THE FOOT OF THE RUNNEL IS BOUND SHUT */}
      {vfx.kind === 'wax_tourniquet' && (
        <>
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border-2 border-[#d9b98a]/80"
            style={{
              left: '74%',
              top: '62%',
              background:
                'radial-gradient(circle, rgba(245,225,190,0.34) 0%, rgba(153,27,27,0.24) 46%, transparent 72%)',
              animation: 'itemVfxHornWave 880ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          <div
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 font-['Cinzel',_serif] font-black text-base tracking-[0.2em] text-[#f5e1be] whitespace-nowrap"
            style={{
              top: '62%',
              textShadow: '0 2px 10px rgba(0,0,0,0.98), 0 0 16px rgba(185,28,28,0.85)',
              animation: 'itemVfxFloatFade 920ms ease-out forwards',
            }}
          >
            WOUND BOUND
          </div>
        </>
      )}

      {/* 8. BRONZE ACORN — GOLDEN ROOT & LEAF INFUSION FOR ALL SQUIRRELS (+1/+1) */}
      {vfx.kind === 'bronze_acorn' && (
        <>
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[580px] h-[280px] rounded-full border-2 border-[#d4a44e]/85"
            style={{
              left: '50%',
              top: '74%',
              background:
                'radial-gradient(ellipse, rgba(217,119,6,0.44) 0%, rgba(161,98,7,0.22) 48%, transparent 74%)',
              animation: 'itemVfxHornWave 880ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
          <div
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 font-['Cinzel',_serif] font-black text-base tracking-[0.2em] text-[#fde68a] whitespace-nowrap"
            style={{
              top: '66%',
              textShadow: '0 2px 10px rgba(0,0,0,0.98), 0 0 16px rgba(217,119,6,0.85)',
              animation: 'itemVfxFloatFade 920ms ease-out forwards',
            }}
          >
            SQUIRRELS +1 / +1
          </div>
          {/* Swirling Bronze Oak Leaves & Golden Spores */}
          {Array.from({ length: 12 }, (_, i) => {
            const xPct = 28 + (i * 4.2);
            const dx = (i % 2 === 0 ? 1 : -1) * (24 + (i % 3) * 16);
            const dy = -(70 + (i % 4) * 28);
            return (
              <svg
                key={i}
                viewBox="0 0 16 16"
                className="absolute w-4 h-4"
                style={{
                  left: `${xPct}%`,
                  top: '82%',
                  ['--vfx-dx' as any]: `${dx}px`,
                  ['--vfx-dy' as any]: `${dy}px`,
                  animation: `itemVfxSparkBurst ${720 + (i % 3) * 100}ms ease-out ${i * 22}ms forwards`,
                  opacity: 0,
                }}
              >
                <path
                  d="M8 1 C12 4, 14 9, 8 15 C2 9, 4 4, 8 1 Z"
                  fill={i % 2 === 0 ? '#f59e0b' : '#fde68a'}
                  stroke="#451a03"
                  strokeWidth="1.2"
                />
              </svg>
            );
          })}
        </>
      )}
    </div>
  );
});

export default ItemVfxOverlay;
