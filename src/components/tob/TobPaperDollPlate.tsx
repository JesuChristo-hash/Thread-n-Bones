import {
  type BodyPart,
  CYBERNETIC_DEFS,
  type CyberneticId,
  type TobActor,
} from '../../utils/tobEngine';
import type {
  PaperDollLayout,
  PaperDollNode,
  PaperDollZone,
} from '../../utils/tob/tobPaperDoll';

interface TobPaperDollPlateProps {
  p: TobActor;
  dollLayout: PaperDollLayout<BodyPart>;
  installedCybers: readonly CyberneticId[];
  activePartId: string | undefined;
}

export function TobPaperDollPlate({
  p,
  dollLayout,
  installedCybers,
  activePartId,
}: TobPaperDollPlateProps) {
  const cyberZones = new Set<PaperDollZone>();
  if (p.genotype === 'truekin') {
    for (const cid of installedCybers) {
      const s = CYBERNETIC_DEFS[cid]?.slot.toLowerCase();
      if (s === 'head' || s === 'face') cyberZones.add('crown');
      else if (s === 'body' || s === 'back') cyberZones.add('center');
      else if (s === 'arm' || s === 'hands' || s === 'hand') {
        cyberZones.add('leftLimbs');
        cyberZones.add('rightLimbs');
      } else if (s === 'feet') cyberZones.add('feet');
    }
  }
  const zoneNodes: Record<PaperDollZone, PaperDollNode<BodyPart>[]> = {
    crown: dollLayout.crown,
    center: dollLayout.center,
    leftLimbs: dollLayout.leftLimbs,
    rightLimbs: dollLayout.rightLimbs,
    feet: dollLayout.feet,
  };
  const getZoneState = (zone: PaperDollZone) => {
    const nodes = zoneNodes[zone];
    const selected = Boolean(activePartId && nodes.some((n) => n.part.id === activePartId));
    const severed = nodes.some((n) => n.part.severed);
    const equippedItem = nodes.find((n) => !n.part.severed && n.part.equipped)?.part.equipped ?? null;
    const rusted = nodes.some((n) => n.part.equipped?.rusted);
    const chrome = cyberZones.has(zone) || nodes.some((n) => Boolean(n.part.grantedByCyberneticId));
    return { selected, severed, equippedItem, rusted, chrome };
  };
  const floatingItem = dollLayout.floating.find((n) => n.part.equipped)?.part.equipped ?? null;
  const floatingCur = Boolean(activePartId && dollLayout.floating.some((n) => n.part.id === activePartId));
  const missileItem = dollLayout.missile.find((n) => n.part.equipped)?.part.equipped ?? null;
  const missileCur = Boolean(activePartId && dollLayout.missile.some((n) => n.part.id === activePartId));
  const sil = dollLayout.silhouette;

  return (
    <div className="relative border border-[#1f444f] bg-[#040c10] pt-1 pb-1.5 px-1 flex flex-col items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 100 120"
        className="w-[104px] h-[116px]"
        aria-hidden="true"
        data-doll-silhouette={dollLayout.plan}
      >
        <defs>
          <pattern id="tob-doll-grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0 L0 0 0 10" fill="none" stroke="#0d2a33" strokeWidth="0.45" />
          </pattern>
          <linearGradient id="tob-doll-base" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f343e" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#06171d" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="tob-doll-equipped" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16575c" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0a2930" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="tob-doll-cursor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5c490d" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#261e06" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="tob-doll-severed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5c1016" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#220609" stopOpacity="0.95" />
          </linearGradient>
          <filter id="tob-doll-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Blueprint diagnostic backing + axis hairline + corner ticks */}
        <rect x="0" y="0" width="100" height="120" fill="url(#tob-doll-grid)" opacity="0.7" />
        <line x1="50" y1="4" x2="50" y2="116" stroke="#163c46" strokeWidth="0.5" strokeDasharray="2 3" />
        <path
          d="M3 10 L3 3 L10 3 M90 3 L97 3 L97 10 M3 110 L3 117 L10 117 M90 117 L97 117 L97 110"
          fill="none"
          stroke="#235461"
          strokeWidth="0.9"
        />

        {/* Top-left floating relic orbital indicator */}
        {(floatingItem || floatingCur) && (
          <g filter={floatingCur ? 'url(#tob-doll-glow)' : undefined}>
            <circle
              cx="14"
              cy="15"
              r="6.5"
              fill="none"
              stroke={floatingCur ? '#fde047' : '#a78bfa'}
              strokeWidth="0.7"
              strokeDasharray="2 2"
              opacity="0.75"
            />
            <path
              d="M14 10.5 L18 15 L14 19.5 L10 15 Z"
              fill={floatingItem ? floatingItem.color : '#a78bfa'}
              fillOpacity={floatingItem ? 0.35 : 0.15}
              stroke={floatingCur ? '#fde047' : floatingItem?.color ?? '#a78bfa'}
              strokeWidth="1.1"
            />
          </g>
        )}

        {/* Top-right missile weapon rangefinder reticle */}
        {(missileItem || missileCur) && (
          <g filter={missileCur ? 'url(#tob-doll-glow)' : undefined}>
            <circle
              cx="86"
              cy="15"
              r="5.5"
              fill={missileItem ? missileItem.color : '#5eead4'}
              fillOpacity={missileItem ? 0.18 : 0.08}
              stroke={missileCur ? '#fde047' : missileItem?.color ?? '#5eead4'}
              strokeWidth="1"
            />
            <path
              d="M86 7.5 L86 11.5 M86 18.5 L86 22.5 M78.5 15 L82.5 15 M89.5 15 L93.5 15"
              stroke={missileCur ? '#fde047' : missileItem?.color ?? '#5eead4'}
              strokeWidth="0.9"
            />
          </g>
        )}

        {/* Sculpted body-plan segments with live state fills & contours */}
        {sil.segments.map((seg, idx) => {
          const st = getZoneState(seg.zone);
          const fill = st.severed
            ? 'url(#tob-doll-severed)'
            : st.selected
              ? 'url(#tob-doll-cursor)'
              : st.equippedItem
                ? 'url(#tob-doll-equipped)'
                : 'url(#tob-doll-base)';
          const stroke = st.severed
            ? '#ef4444'
            : st.selected
              ? '#fde047'
              : st.rusted
                ? '#fb923c'
                : st.equippedItem
                  ? '#5eead4'
                  : '#2b7a80';
          return (
            <g key={idx} filter={st.selected ? 'url(#tob-doll-glow)' : undefined}>
              <path
                d={seg.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={st.selected ? '1.65' : st.equippedItem || st.severed ? '1.3' : '1.05'}
                strokeDasharray={st.severed ? '3 2' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {st.equippedItem && !st.severed && !st.selected && (
                <path
                  d={seg.d}
                  fill={st.equippedItem.color}
                  fillOpacity="0.16"
                  stroke="none"
                />
              )}
            </g>
          );
        })}

        {/* Etched internal anatomical / chassis linework */}
        {sil.details.map((d, idx) => (
          <path
            key={`dt-${idx}`}
            d={d}
            fill="none"
            stroke="#5eead4"
            strokeWidth="0.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.34"
          />
        ))}

        {/* Surgical joint nodes, chrome rings & trauma marks */}
        {sil.joints.map((pt, idx) => {
          const st = getZoneState(pt.zone);
          const r = pt.r ?? 1.4;
          return (
            <g key={`jt-${idx}`}>
              {st.chrome && !st.severed && (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={r + 1.8}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.75"
                  opacity="0.85"
                />
              )}
              {st.severed ? (
                <path
                  d={`M${pt.x - 2.3} ${pt.y - 2.3} L${pt.x + 2.3} ${pt.y + 2.3} M${pt.x + 2.3} ${pt.y - 2.3} L${pt.x - 2.3} ${pt.y + 2.3}`}
                  stroke="#ef4444"
                  strokeWidth="1.1"
                />
              ) : (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={r}
                  fill={
                    st.selected
                      ? '#fde047'
                      : st.equippedItem
                        ? st.equippedItem.color
                        : '#1e5e66'
                  }
                  stroke="#040c10"
                  strokeWidth="0.55"
                />
              )}
            </g>
          );
        })}
      </svg>
      <span className="text-[8px] uppercase tracking-[0.16em] text-[#5e949f] mt-0.5">
        {sil.caption}
      </span>
    </div>
  );
}
