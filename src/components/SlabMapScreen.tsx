import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActWeather } from './ActWeather';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { createSeededRng, type VowId } from '../utils/seededRng';
import { getSigilDisplayName } from '../data/gameData';
import {
  ActMapData,
  BOSS_DISPLAY_META,
  MAP_NODE_META,
  MapNode,
} from '../data/mapGenerator';
import {
  MapFigurineSharedDefs,
  MapFigurineToken,
  resolveBossFigurineKind,
  type FigurineKind,
} from './MapFigurineTokens';
import { getTrail, MapPawnWalk } from './MapPawnWalk';

export interface MapScreenProps {
  mapData: ActMapData;
  bgStyle: React.CSSProperties;
  deckSize: number;
  overkillBlood: number;
  startingBones: number;
  activeTotem: { head: string | null; body: string | null };
  runSeed?: string;
  lapName?: string;
  activeVows?: VowId[];
  liteMode?: boolean;
  postBossPortal?: {
    bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord';
    phase: 'WIPE' | 'GLYPH' | 'SLIDE' | 'ENTER';
  } | null;
  /** The pawn has come down on the place that was chosen */
  onPawnThud?: () => void;
  /** Called once the pawn has walked there, so nothing about the run changes while it is on its way */
  onSelectNode: (node: MapNode) => void;
}

type DecorKind =
  | 'obelisk'
  | 'reliquary'
  | 'sigilring'
  | 'ribcage'
  | 'skull'
  | 'cairn'
  | 'arch'
  | 'cobweb'
  | 'candle'
  | 'spiral'
  | 'fissure'
  | 'eclipse';

interface ParchmentDecor {
  id: string;
  x: number;
  y: number;
  scale: number;
  rot: number;
  opacity: number;
  kind: DecorKind;
}

const renderCartographyProp = (d: ParchmentDecor) => {
  const transform = `translate(${d.x} ${d.y}) rotate(${d.rot}) scale(${d.scale})`;
  let hash = 0;
  for (let i = 0; i < d.id.length; i++) {
    hash = (hash * 31 + d.id.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % 30;
  const col = idx % 5;
  const row = Math.floor(idx / 5);
  const symbolOpacity = Math.min(0.75, Math.max(0.28, d.opacity * 1.35));

  return (
    <g
      key={d.id}
      transform={transform}
      opacity={symbolOpacity}
      style={{ mixBlendMode: 'screen' }}
    >
      <svg
        x={-14}
        y={-14}
        width={28}
        height={28}
        viewBox={`${col * 20} ${row * 20} 20 20`}
        overflow="hidden"
      >
        <image
          href={`${import.meta.env.BASE_URL || './'}assets/text/symbols.png`}
          x={0}
          y={0}
          width={100}
          height={120}
          preserveAspectRatio="none"
        />
      </svg>
    </g>
  );
};

const SlabMapScreen: React.FC<MapScreenProps> = ({
  mapData,
  bgStyle,
  deckSize,
  overkillBlood,
  startingBones,
  activeTotem,
  runSeed,
  lapName = '',
  activeVows = [],
  liteMode = true,
  postBossPortal = null,
  onPawnThud,
  onSelectNode,
}) => {
  const [walk, setWalk] = useState<{ from: MapNode; to: MapNode } | null>(null);
  const walkingRef = useRef(false);
  const [copiedSeed, setCopiedSeed] = useState(false);
  const displaySeed = runSeed || mapData.seed || '';

  const copySeed = () => {
    if (!displaySeed) return;
    try {
      navigator.clipboard?.writeText(displaySeed);
    } catch {}
    setCopiedSeed(true);
    window.setTimeout(() => setCopiedSeed(false), 1400);
  };
  const mapRootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [portalAperture, setPortalAperture] = useState<{
    left: number;
    top: number;
    right: number;
    bottom: number;
    cx: number;
    cy: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!postBossPortal) {
      setPortalAperture(null);
      return;
    }
    const measure = () => {
      const rootEl = mapRootRef.current;
      const vpEl = viewportRef.current;
      if (!rootEl || !vpEl) return;
      const rr = rootEl.getBoundingClientRect();
      const vr = vpEl.getBoundingClientRect();
      if (vr.width <= 0 || vr.height <= 0) return;
      const scaleX = rootEl.offsetWidth > 0 ? rr.width / rootEl.offsetWidth : 1;
      const scaleY = rootEl.offsetHeight > 0 ? rr.height / rootEl.offsetHeight : 1;
      const localW = rootEl.offsetWidth || rr.width;
      const localH = rootEl.offsetHeight || rr.height;
      const left = Math.max(0, (vr.left - rr.left) / scaleX);
      const top = Math.max(0, (vr.top - rr.top) / scaleY);
      const right = Math.min(localW, (vr.right - rr.left) / scaleX);
      const bottom = Math.min(localH, (vr.bottom - rr.top) / scaleY);
      setPortalAperture({
        left,
        top,
        right,
        bottom,
        cx: (left + right) / 2,
        cy: (top + bottom) / 2,
      });
    };
    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [Boolean(postBossPortal)]);
  const slabWrapRef = useRef<HTMLDivElement | null>(null);
  const currentPanYRef = useRef<number>(0);
  const targetPanYRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number | null;
    startY: number;
    startTarget: number;
    active: boolean;
  }>({ pointerId: null, startY: 0, startTarget: 0, active: false });
  const suppressClickRef = useRef<boolean>(false);
  const nodeMap = useMemo(() => {
    const m = new Map<string, MapNode>();
    mapData.nodes.forEach(n => m.set(n.id, n));
    return m;
  }, [mapData.nodes]);

  const currentNode = nodeMap.get(mapData.currentNodeId) || mapData.nodes[0];
  const reachableIds = useMemo(
    () => new Set(currentNode?.nextIds || []),
    [currentNode]
  );
  const visitedSet = useMemo(
    () => new Set(mapData.visitedNodeIds),
    [mapData.visitedNodeIds]
  );

  // Track which edges belong to the player's walked history
  const walkedEdgeKeys = useMemo(() => {
    const s = new Set<string>();
    for (let i = 0; i < mapData.visitedNodeIds.length - 1; i++) {
      s.add(`${mapData.visitedNodeIds[i]}->${mapData.visitedNodeIds[i + 1]}`);
    }
    return s;
  }, [mapData.visitedNodeIds]);

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [tracedNodeId, setTracedNodeId] = useState<string | null>(null);
  const hoverLeaveTimerRef = useRef<number | null>(null);
  const traceSwitchTimerRef = useRef<number | null>(null);
  const tracedNodeIdRef = useRef<string | null>(null);
  const lastTickNodeRef = useRef<string | null>(null);

  useEffect(() => {
    tracedNodeIdRef.current = tracedNodeId;
  }, [tracedNodeId]);

  useEffect(() => {
    return () => {
      if (hoverLeaveTimerRef.current !== null) window.clearTimeout(hoverLeaveTimerRef.current);
      if (traceSwitchTimerRef.current !== null) window.clearTimeout(traceSwitchTimerRef.current);
    };
  }, []);

  const scheduleTraceTarget = (nextId: string | null) => {
    if (traceSwitchTimerRef.current !== null) {
      window.clearTimeout(traceSwitchTimerRef.current);
      traceSwitchTimerRef.current = null;
    }
    if (nextId === null) {
      setTracedNodeId(null);
      return;
    }
    if (tracedNodeIdRef.current === nextId) return;

    const hadActiveTrace = tracedNodeIdRef.current !== null;
    if (hadActiveTrace) {
      // Give the previous path a clean visual breath to dissolve before lighting up the next trail
      setTracedNodeId(null);
    }
    const settleMs = hadActiveTrace ? 120 : 55;
    traceSwitchTimerRef.current = window.setTimeout(() => {
      setTracedNodeId(nextId);
      traceSwitchTimerRef.current = null;
    }, settleMs);
  };

  const handleHoverNode = (node: MapNode) => {
    if (walkingRef.current) return; // the slab slides under a resting mouse
    if (hoverLeaveTimerRef.current !== null) {
      window.clearTimeout(hoverLeaveTimerRef.current);
      hoverLeaveTimerRef.current = null;
    }
    setHoveredNodeId(node.id);
    scheduleTraceTarget(node.id);
    if (lastTickNodeRef.current !== node.id) {
      lastTickNodeRef.current = node.id;
      const ratio = 0.86 + (node.row / Math.max(1, mapData.rows - 1)) * 0.36 + (node.col - 1) * 0.04;
      ChiptuneAudio.playWoodTick?.(ratio);
    }
  };

  const handleLeaveNode = (nodeId: string) => {
    if (walkingRef.current) return;
    lastTickNodeRef.current = null;
    if (hoverLeaveTimerRef.current !== null) {
      window.clearTimeout(hoverLeaveTimerRef.current);
    }
    if (traceSwitchTimerRef.current !== null) {
      window.clearTimeout(traceSwitchTimerRef.current);
      traceSwitchTimerRef.current = null;
    }
    hoverLeaveTimerRef.current = window.setTimeout(() => {
      setHoveredNodeId(prev => (prev === nodeId ? null : prev));
      setTracedNodeId(prev => (prev === nodeId ? null : prev));
      hoverLeaveTimerRef.current = null;
    }, 130);
  };
  const [isScrolledDown, setIsScrolledDown] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [isDraggingSlab, setIsDraggingSlab] = useState(false);

  const parchmentHeight = Math.max(880, (mapData.rows || 9) * 114);

  // Deterministic Act-themed cartography (spacious outer-margin landmarks so center trails & enlarged nodes stay uncluttered)
  const cartography = useMemo(() => {
    const rng = createSeededRng(`${mapData.seed || 'scroll'}:carto:${mapData.act}:${mapData.rows}`);
    const actPools: Record<number, DecorKind[]> = {
      1: ['obelisk', 'sigilring', 'reliquary', 'arch'],
      2: ['ribcage', 'skull', 'cairn', 'reliquary'],
      3: ['arch', 'candle', 'cobweb', 'skull'],
      4: ['spiral', 'fissure', 'eclipse', 'spiral'],
    };
    const pool = actPools[mapData.act] || actPools[1];
    const vw = 500;
    const vh = parchmentHeight;

    const isClearOfNodes = (px: number, py: number, minDist = 66) => {
      for (const n of mapData.nodes) {
        const nx = (n.x / 100) * vw;
        const ny = (n.y / 100) * vh;
        const dx = px - nx;
        const dy = py - ny;
        if (dx * dx + dy * dy < minDist * minDist) return false;
      }
      return true;
    };

    const props: ParchmentDecor[] = [];
    const targetCount = Math.min(18, Math.max(8, mapData.rows + 2));
    let tries = 0;
    while (props.length < targetCount && tries < 220) {
      tries++;
      // Keep decorative runes strictly along outer margins so the map trails stay crisp & uncluttered
      const x = rng() < 0.5 ? 24 + rng() * 34 : vw - 58 + rng() * 34;
      const y = 92 + rng() * (vh - 184);
      if (!isClearOfNodes(x, y, 66)) continue;
      if (props.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < 52 * 52)) continue;

      const kind = pool[Math.floor(rng() * pool.length)];
      props.push({
        id: `dec-${props.length}`,
        x: Math.round(x),
        y: Math.round(y),
        scale: Number((0.72 + rng() * 0.36).toFixed(2)),
        rot: kind === 'arch' || kind === 'candle' || kind === 'obelisk' || kind === 'reliquary' ? Math.round((rng() - 0.5) * 10) : Math.round((rng() - 0.5) * 28),
        opacity: Number((0.14 + rng() * 0.1).toFixed(2)),
        kind,
      });
    }

    // Subtle elevation contour loops
    const contours = Array.from({ length: Math.max(3, Math.floor(mapData.rows / 3)) }, (_, i) => ({
      id: `ct-${i}`,
      cx: Math.round(60 + rng() * (vw - 120)),
      cy: Math.round(130 + (i / Math.max(1, Math.floor(mapData.rows / 3))) * (vh - 260) + (rng() - 0.5) * 50),
      rx: Math.round(55 + rng() * 65),
      ry: Math.round(28 + rng() * 38),
      rot: Math.round((rng() - 0.5) * 40),
    }));

    // Subtle blood splatters biased to margins so trails and enlarged figurines stand out
    const stains = Array.from({ length: Math.max(5, Math.floor(mapData.rows * 0.6)) }, (_, i) => {
      const sideBias = rng() < 0.8;
      const cx = sideBias
        ? (rng() < 0.5 ? Math.round(24 + rng() * 78) : Math.round(vw - 102 + rng() * 78))
        : Math.round(110 + rng() * (vw - 220));
      return {
        id: `st-${i}`,
        cx,
        cy: Math.round(210 + rng() * Math.max(120, vh - 290)),
        size: Math.round(52 + rng() * 62),
        rot: Math.round(rng() * 360),
        variant: (Math.floor(rng() * 4) + 1) as 1 | 2 | 3 | 4,
        opacity: Number((0.26 + rng() * 0.18).toFixed(2)),
      };
    });

    // Horizontal scroll-fold creases
    const folds: number[] = [];
    for (let y = 240; y < vh - 120; y += 260) {
      folds.push(y);
    }

    const bossNode = mapData.nodes.find(n => n.type === 'boss');
    const bossPx = bossNode
      ? { x: (bossNode.x / 100) * vw, y: (bossNode.y / 100) * vh }
      : { x: vw / 2, y: 76 };

    return { vw, vh, props, contours, stains, folds, bossPx };
  }, [mapData.seed, mapData.act, mapData.rows, mapData.nodes, parchmentHeight]);

  // All nodes still reachable forward from the player's current position
  const futureReachableIds = useMemo(() => {
    const seen = new Set<string>();
    if (!currentNode) return seen;
    const queue: string[] = [currentNode.id];
    seen.add(currentNode.id);
    while (queue.length > 0) {
      const id = queue.shift()!;
      const n = nodeMap.get(id);
      if (!n) continue;
      for (const nextId of n.nextIds) {
        if (!seen.has(nextId)) {
          seen.add(nextId);
          queue.push(nextId);
        }
      }
    }
    return seen;
  }, [currentNode, nodeMap]);

  // Reverse adjacency map for tracing all forward paths to a hovered target
  const prevMap = useMemo(() => {
    const m = new Map<string, string[]>();
    mapData.nodes.forEach(n => {
      n.nextIds.forEach(nextId => {
        const list = m.get(nextId);
        if (list) list.push(n.id);
        else m.set(nextId, [n.id]);
      });
    });
    return m;
  }, [mapData.nodes]);

  const tracedPath = useMemo(() => {
    const nodes = new Set<string>();
    const edges = new Set<string>();
    const edgeDepths = new Map<string, number>();
    if (!tracedNodeId || !currentNode || tracedNodeId === currentNode.id) {
      return { nodes, edges, edgeDepths };
    }
    if (!futureReachableIds.has(tracedNodeId)) {
      return { nodes, edges, edgeDepths };
    }
    const baseRow = currentNode.row;
    const queue: string[] = [tracedNodeId];
    nodes.add(tracedNodeId);
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (id === currentNode.id) continue;
      const parents = prevMap.get(id) || [];
      for (const pId of parents) {
        if (futureReachableIds.has(pId)) {
          const key = `${pId}->${id}`;
          edges.add(key);
          const pNode = nodeMap.get(pId);
          edgeDepths.set(key, Math.max(0, (pNode?.row ?? baseRow) - baseRow));
          if (!nodes.has(pId)) {
            nodes.add(pId);
            queue.push(pId);
          }
        }
      }
    }
    return { nodes, edges, edgeDepths };
  }, [tracedNodeId, currentNode, futureReachableIds, prevMap, nodeMap]);

  const SLAB_BOUND_PAD = 18;

  const getPanBounds = () => {
    const vp = viewportRef.current;
    const vh = vp ? vp.clientHeight : 640;
    const maxPan = postBossPortal ? 0 : SLAB_BOUND_PAD;
    const minPan = Math.min(maxPan, vh - parchmentHeight - (postBossPortal ? 0 : 16));
    return { minPan, maxPan, vh };
  };

  const clampPan = (val: number) => {
    const { minPan, maxPan } = getPanBounds();
    return Math.max(minPan, Math.min(maxPan, val));
  };

  const applySlabTransform = (y: number) => {
    if (slabWrapRef.current) {
      slabWrapRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    }
    const { minPan } = getPanBounds();
    const down = y < -110;
    const moreBelow = y > minPan + 48;
    setIsScrolledDown(prev => (prev === down ? prev : down));
    setCanScrollDown(prev => (prev === moreBelow ? prev : moreBelow));
  };

  const startPanLoop = () => {
    if (rafIdRef.current !== null) return;
    const tick = () => {
      const diff = targetPanYRef.current - currentPanYRef.current;
      if (Math.abs(diff) < 0.25) {
        currentPanYRef.current = targetPanYRef.current;
        applySlabTransform(currentPanYRef.current);
        rafIdRef.current = null;
        return;
      }
      currentPanYRef.current += diff * 0.16;
      applySlabTransform(currentPanYRef.current);
      rafIdRef.current = window.requestAnimationFrame(tick);
    };
    rafIdRef.current = window.requestAnimationFrame(tick);
  };

  const setPanTarget = (nextY: number, immediate = false) => {
    const clamped = clampPan(nextY);
    targetPanYRef.current = clamped;
    if (immediate) {
      currentPanYRef.current = clamped;
      applySlabTransform(clamped);
    } else {
      startPanLoop();
    }
  };

  const panToApex = () => {
    setPanTarget(SLAB_BOUND_PAD);
  };

  const centerOnNode = (node: MapNode, immediate = false) => {
    const vh = viewportRef.current?.clientHeight || 640;
    const nodePxY = (node.y / 100) * parchmentHeight;
    setPanTarget(vh * 0.56 - (nodePxY - 72), immediate);
  };

  const walkTo = (node: MapNode) => {
    if (walkingRef.current || postBossPortal || !currentNode) return;
    walkingRef.current = true;
    setWalk({ from: currentNode, to: node });
    centerOnNode(node);
  };

  const arrive = () => {
    if (!walk) return;
    onSelectNode(walk.to);
    // The map is normally gone long before this; if it stays, the pawn standing there is an ordinary one again
    window.setTimeout(() => {
      walkingRef.current = false;
      setWalk(null);
    }, 1500);
  };

  // Center physical slab smoothly around current figurine & upcoming choices
  useEffect(() => {
    if (!viewportRef.current || !currentNode) return;
    centerOnNode(currentNode, Boolean(postBossPortal));
  }, [mapData.currentNodeId, mapData.act, currentNode, parchmentHeight, Boolean(postBossPortal)]);

  // Non-passive wheel panning + resize reclamp + RAF cleanup
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setPanTarget(targetPanYRef.current - e.deltaY * 0.92);
    };
    const onResize = () => {
      setPanTarget(targetPanYRef.current, true);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    return () => {
      vp.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [parchmentHeight]);

  const handleSlabPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startTarget: targetPanYRef.current,
      active: false,
    };
    suppressClickRef.current = false;
  };

  const handleSlabPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    const dy = e.clientY - st.startY;
    if (!st.active && Math.abs(dy) > 5) {
      st.active = true;
      suppressClickRef.current = true;
      setIsDraggingSlab(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    if (st.active) {
      setPanTarget(st.startTarget + dy);
    }
  };

  const handleSlabPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    if (st.active) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      setIsDraggingSlab(false);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 40);
    }
    dragStateRef.current.pointerId = null;
    dragStateRef.current.active = false;
  };

  const inspectedNode =
    (hoveredNodeId ? nodeMap.get(hoveredNodeId) : null) ||
    (currentNode?.nextIds.length === 1 ? nodeMap.get(currentNode.nextIds[0]) : null) ||
    currentNode;

  const isWeatheredTablet = activeVows.includes('weathered_tablet');
  const isNodeObscured = (n: MapNode) =>
    isWeatheredTablet &&
    n.type !== 'start' &&
    n.type !== 'boss' &&
    n.id !== mapData.currentNodeId &&
    !visitedSet.has(n.id) &&
    !reachableIds.has(n.id);

  const bossMeta = BOSS_DISPLAY_META[mapData.bossType];
  const inspectedMeta = inspectedNode
    ? isNodeObscured(inspectedNode)
      ? {
          title: 'Weathered Carving',
          tag: 'Unknown',
          desc: 'Rain and lichen have eroded this rune. Step closer to read its omen.',
          tone: 'neutral' as const,
        }
      : inspectedNode.type === 'boss'
        ? {
            title: bossMeta.name,
            tag: bossMeta.title,
            desc: bossMeta.glimpse, // the banner below already carries the omen
            tone: 'boss' as const,
          }
        : MAP_NODE_META[inspectedNode.type]
    : null;

  const isInspectedReachable = inspectedNode ? reachableIds.has(inspectedNode.id) : false;

  const ambientPalette = useMemo(() => {
    switch (mapData.act) {
      case 2:
        return {
          candle: 'rgba(196, 178, 128, 0.17)',
          mote: '#dfd3ad',
          wisp: 'rgba(118, 124, 92, 0.11)',
        };
      case 3:
        return {
          candle: 'rgba(205, 118, 86, 0.17)',
          mote: '#eab59a',
          wisp: 'rgba(128, 52, 42, 0.12)',
        };
      case 4:
        return {
          candle: 'rgba(164, 152, 188, 0.16)',
          mote: '#d8d0e8',
          wisp: 'rgba(72, 64, 94, 0.14)',
        };
      default:
        return {
          candle: 'rgba(228, 164, 82, 0.19)',
          mote: '#f3d59b',
          wisp: 'rgba(148, 102, 54, 0.11)',
        };
    }
  }, [mapData.act]);

  const dustMotes = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 94 + 3}%`,
        top: `${(i * 29 + 11) % 86 + 6}%`,
        size: i % 3 === 0 ? 3 : i % 2 === 0 ? 2 : 1.5,
        duration: `${10 + (i % 6) * 2.4}s`,
        delay: `-${(i * 1.7) % 11}s`,
        driftX: `${(i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8)}px`,
        driftY: `${-18 - (i % 5) * 9}px`,
        opacity: 0.25 + (i % 4) * 0.14,
      })),
    []
  );

  const portalHoleClip =
    postBossPortal && portalAperture
      ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${portalAperture.left.toFixed(1)}px ${portalAperture.top.toFixed(1)}px, ${portalAperture.left.toFixed(1)}px ${portalAperture.bottom.toFixed(1)}px, ${portalAperture.right.toFixed(1)}px ${portalAperture.bottom.toFixed(1)}px, ${portalAperture.right.toFixed(1)}px ${portalAperture.top.toFixed(1)}px, ${portalAperture.left.toFixed(1)}px ${portalAperture.top.toFixed(1)}px)`
      : undefined;

  const isPortalEntering = postBossPortal?.phase === 'ENTER';

  return (
    <div
      ref={mapRootRef}
      data-map-screen="true"
      className={`absolute inset-0 z-50 flex flex-col items-center justify-between px-3 sm:px-5 py-2 sm:py-3 overflow-hidden font-mono select-none ${postBossPortal ? '' : 'bg-[#09080a] animate-fade-up'}`}
      style={{
        ...(postBossPortal ? {} : bgStyle),
        ...(postBossPortal
          ? {
              transformOrigin: portalAperture
                ? `${portalAperture.cx.toFixed(1)}px ${portalAperture.cy.toFixed(1)}px`
                : '50% 50%',
              transform: isPortalEntering ? 'scale(4.25)' : 'scale(1)',
              opacity: isPortalEntering ? 0 : 1,
              transition: isPortalEntering
                ? 'transform 780ms cubic-bezier(0.36, 0.04, 0.22, 1), opacity 320ms ease-out 440ms'
                : 'none',
              willChange: 'transform, opacity',
              boxShadow: '0 0 0 100vmax #050406',
            }
          : {}),
      }}
    >
      {/* Opaque Table/Stone Backdrop (punches a true transparent window at the basalt viewport during postBossPortal so the live dungeon shines through) */}
      {postBossPortal && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#09080a] z-0"
          style={{
            ...bgStyle,
            clipPath: portalHoleClip,
            WebkitClipPath: portalHoleClip,
          }}
        />
      )}

      {/* Atmospheric Stone & Cloth Vignette */}
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(15,13,17,0.28)_0%,rgba(5,4,6,0.72)_100%)] pointer-events-none z-0"
        style={
          portalHoleClip
            ? { clipPath: portalHoleClip, WebkitClipPath: portalHoleClip }
            : undefined
        }
      />

      {/* Map-Specific Ambient Keyframes */}
      <style>{`
        @keyframes mapCandleBreathe {
          0%, 100% { opacity: 0.72; transform: translate3d(0, 0, 0) scale(1); }
          28% { opacity: 0.96; transform: translate3d(6px, -4px, 0) scale(1.04); }
          52% { opacity: 0.64; transform: translate3d(-4px, 3px, 0) scale(0.98); }
          76% { opacity: 0.88; transform: translate3d(3px, 2px, 0) scale(1.02); }
        }
        @keyframes mapMoteFloat {
          0% { transform: translate3d(0, 0, 0); opacity: 0; }
          18% { opacity: var(--mote-op, 0.45); }
          82% { opacity: var(--mote-op, 0.45); }
          100% { transform: translate3d(var(--drift-x, 18px), var(--drift-y, -28px), 0); opacity: 0; }
        }
        @keyframes mapWispDrift {
          0%, 100% { transform: translate3d(-3%, 0, 0) scale(1); opacity: 0.45; }
          50% { transform: translate3d(3%, -2%, 0) scale(1.06); opacity: 0.8; }
        }
        @keyframes mapOmenReveal {
          0% { opacity: 0; transform: translateY(3px) scale(0.985); filter: blur(1.5px); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
      `}</style>

      {/* Breathing Lantern / Candlelight Pool (static in Act 4 where ActWeather drives live firelight) */}
      <div
        className="lite-still pointer-events-none absolute -top-24 -left-20 w-[62vw] h-[62vw] max-w-[780px] max-h-[780px] rounded-full will-change-transform z-[1]"
        style={{
          background: `radial-gradient(circle, ${ambientPalette.candle} 0%, transparent 66%)`,
          animation: mapData.act >= 4 ? undefined : 'mapCandleBreathe 7.5s ease-in-out infinite',
        }}
      />

      {/* Low Incense / Table Mist Wisps (static in Act 4 where ActWeather drives live smoke) */}
      <div
        className="lite-still pointer-events-none absolute -bottom-28 -right-24 w-[65vw] h-[42vh] rounded-full will-change-transform z-[1]"
        style={{
          background: `radial-gradient(ellipse at center, ${ambientPalette.wisp} 0%, transparent 70%)`,
          animation: mapData.act >= 4 ? undefined : 'mapWispDrift 16s ease-in-out infinite',
        }}
      />

      {/* Slow-Drifting Dust Motes (skipped in Act 4 where ActWeather embers fill the air) */}
      {mapData.act < 4 && (
        <div className="lite-hide pointer-events-none absolute inset-0 overflow-hidden z-[2]">
          {dustMotes.map(m => (
            <span
              key={m.id}
              className="absolute rounded-full will-change-transform"
              style={
                {
                  left: m.left,
                  top: m.top,
                  width: `${m.size * 2.5}px`,
                  height: `${m.size * 2.5}px`,
                  background: `radial-gradient(circle, ${ambientPalette.mote} 0%, transparent 70%)`,
                  '--drift-x': m.driftX,
                  '--drift-y': m.driftY,
                  '--mote-op': m.opacity,
                  animation: `mapMoteFloat ${m.duration} ease-in-out ${m.delay} infinite`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Act 1-4 Atmospheric Weather Behind Map, Survey & Ledger (z-[4] < z-10) */}
      <ActWeather act={mapData.act} posClass="absolute inset-0 z-[4]" keyPrefix="map" lite={liteMode} />

      {/* Top Header: Sanctuary (Top-Left) + Engraved Stone Act Title Banner. The slab at the dungeon's door stands alone, without words or banners. */}
      <div className={`${postBossPortal ? 'invisible ' : ''}relative z-10 w-full flex flex-col items-center justify-center text-center shrink-0 pt-0.5`}>
        <div className="flex items-center gap-3.5">
          <div className="h-px w-16 sm:w-24 bg-gradient-to-r from-transparent via-[#7a2420]/60 to-[#9c8870]/85" />
          <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.34em] text-[#bfa78b]">
            {lapName ? `${lapName} · ` : ''}{mapData.actSubtitle}
          </span>
          <div className="h-px w-16 sm:w-24 bg-gradient-to-l from-transparent via-[#7a2420]/60 to-[#9c8870]/85" />
        </div>
        <h1 className="text-xl sm:text-2xl font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] text-[#ebe3d5] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] mt-0.5">
          {mapData.actTitle}
        </h1>
      </div>

      {/* Main Split: Aged Parchment Scroll + Cartographer's Ledger */}
      <div className="relative z-10 flex flex-col sm:flex-row items-stretch justify-center gap-3 lg:gap-6 w-full max-w-[1120px] flex-1 min-h-0 my-1.5 sm:my-2.5 overflow-visible">
        {/* CENTERPIECE: Framed Relic Stone Tablet (Carved Basalt Slab inside Riveted Gothic Stone & Iron Frame) */}
        <div className="relative flex flex-col w-full sm:max-w-[576px] flex-1 min-h-0">
          {/* Shared SVG Defs: Finely Hand-Chiseled Basalt Tablet Contour & Figurine Gradients */}
          <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
            <defs>
              <clipPath id="basaltSlabClip" clipPathUnits="objectBoundingBox">
                <path d="M 0.010,0.0025 L 0.042,0.0012 L 0.088,0.0022 L 0.140,0.0010 L 0.198,0.0020 L 0.260,0.0014 L 0.312,0.0026 L 0.376,0.0012 L 0.445,0.0021 L 0.510,0.0011 L 0.578,0.0023 L 0.642,0.0012 L 0.708,0.0024 L 0.774,0.0013 L 0.838,0.0022 L 0.902,0.0011 L 0.954,0.0024 L 0.990,0.0028 L 0.996,0.018 L 0.992,0.048 L 0.997,0.084 L 0.991,0.126 L 0.996,0.172 L 0.993,0.220 L 0.998,0.268 L 0.991,0.318 L 0.996,0.370 L 0.992,0.422 L 0.997,0.478 L 0.991,0.534 L 0.996,0.588 L 0.992,0.644 L 0.998,0.702 L 0.991,0.758 L 0.996,0.816 L 0.992,0.872 L 0.997,0.928 L 0.993,0.978 L 0.988,0.9972 L 0.946,0.9986 L 0.892,0.9975 L 0.830,0.9988 L 0.764,0.9977 L 0.696,0.9989 L 0.630,0.9976 L 0.562,0.9988 L 0.494,0.9975 L 0.426,0.9987 L 0.358,0.9976 L 0.290,0.9989 L 0.224,0.9977 L 0.158,0.9988 L 0.096,0.9975 L 0.044,0.9986 L 0.011,0.9972 L 0.004,0.976 L 0.008,0.930 L 0.003,0.874 L 0.009,0.818 L 0.004,0.760 L 0.008,0.704 L 0.002,0.646 L 0.009,0.590 L 0.004,0.536 L 0.008,0.480 L 0.003,0.424 L 0.009,0.372 L 0.004,0.320 L 0.008,0.270 L 0.002,0.222 L 0.009,0.174 L 0.004,0.128 L 0.008,0.086 L 0.003,0.048 L 0.007,0.018 Z" />
              </clipPath>
              <MapFigurineSharedDefs />
            </defs>
          </svg>

          {/* Outer Carved Stone & Forged Iron Relic Tablet Casing */}
          {(() => {
            const isAct4 = mapData.act >= 4;
            const isWetAct = mapData.act === 2 || mapData.act === 3;
            const frameSlateBg = `url("${import.meta.env.BASE_URL || './'}assets/text/slate.jpg")`;
            const ironHighlight = isAct4 ? '#b86852' : isWetAct ? '#8e98a6' : '#969084';
            const patinaColor = isAct4
              ? 'rgba(185, 58, 24, 0.58)'
              : isWetAct
                ? 'rgba(64, 96, 114, 0.45)'
                : 'rgba(116, 72, 34, 0.55)';
            const keystoneFill = isAct4
              ? 'radial-gradient(circle at 40% 35%, #ffb870 0%, #dc2626 55%, #450a0a 100%)'
              : isWetAct
                ? 'radial-gradient(circle at 38% 32%, #b9382e 0%, #6b1514 62%, #200607 100%)'
                : 'radial-gradient(circle at 38% 32%, #a83226 0%, #5c1411 65%, #1f0606 100%)';

            return (
          <div
            data-relic-tablet-frame="true"
            className="relative flex flex-col flex-1 min-h-0 rounded-[3px]"
            style={{
              background:
                postBossPortal ? 'transparent' : 'linear-gradient(180deg, #33312e 0%, #1d1b1a 16%, #131212 84%, #272523 100%)',
              boxShadow: isAct4
                ? '0 20px 48px rgba(0,0,0,0.96), 0 0 24px rgba(153,27,27,0.22), 0 0 0 2px #080505, inset 0 0 0 1px rgba(196,112,74,0.24)'
                : '0 20px 48px rgba(0,0,0,0.96), 0 0 0 2px #080606, inset 0 0 0 1px rgba(164,156,142,0.22)',
            }}
          >
            {/* 4 Hand-Inked Gothic Wrought-Iron Corner Clasps with Cusped Filigree & Rivets */}
            {(
              [
                { pos: '-top-[5px] -left-[5px]', flip: '' },
                { pos: '-top-[5px] -right-[5px]', flip: '-scale-x-100' },
                { pos: '-bottom-[5px] -left-[5px]', flip: '-scale-y-100' },
                { pos: '-bottom-[5px] -right-[5px]', flip: '-scale-x-100 -scale-y-100' },
              ] as const
            ).map((corner, idx) => (
              <svg
                key={idx}
                viewBox="0 0 48 48"
                aria-hidden="true"
                className={`pointer-events-none absolute ${corner.pos} w-10 h-10 sm:w-12 sm:h-12 z-40 ${corner.flip}`}
                style={{ filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.95))' }}
              >
                {/* Heavy hand-inked gothic L-bracket clasp with stepped cusps */}
                <path
                  d="M 2 2 L 43 2 L 40 8 L 33 11 L 20 11 C 16 11, 15 14, 18 17 L 16 19 C 13 16, 11 17, 11 20 L 11 33 L 8 40 L 2 43 Z"
                  fill="#3b3936"
                  stroke="#080606"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* Inner recessed bevel plate */}
                <path
                  d="M 5 5 L 36 5 L 33 9 L 13 9 L 9 13 L 9 33 L 5 36 Z"
                  fill="#292725"
                  stroke="#121010"
                  strokeWidth="1"
                />
                {/* Forged steel edge highlight */}
                <path d="M 4 4 H 39 M 4 4 V 39" stroke={ironHighlight} strokeWidth="1.15" opacity="0.58" />
                {/* Weathering patina / ember scorch */}
                <path d="M 14 5 Q 22 7, 20 10 L 12 10 Z" fill={patinaColor} opacity="0.82" />
                <path d="M 5 14 Q 7 22, 10 20 L 10 12 Z" fill={patinaColor} opacity="0.72" />
                {/* Gothic diagonal inner scroll accent */}
                <path d="M 13 13 L 19 19" stroke="#0b0909" strokeWidth="2" strokeLinecap="round" />
                <path d="M 13 13 L 18 18" stroke={ironHighlight} strokeWidth="0.85" opacity="0.55" strokeLinecap="round" />
                {/* Primary corner stud & flanking forged iron rivets */}
                <circle
                  cx="8"
                  cy="8"
                  r="3.1"
                  fill={isAct4 ? '#b91c1c' : '#57534d'}
                  stroke="#080606"
                  strokeWidth="1.4"
                />
                <circle cx="7.2" cy="7.1" r="1.1" fill={isAct4 ? '#fca5a5' : '#b8b2a6'} opacity="0.75" />
                <circle cx="24" cy="6.8" r="1.8" fill="#635f59" stroke="#080606" strokeWidth="1.1" />
                <circle cx="34.5" cy="6.5" r="1.4" fill="#4f4c47" stroke="#080606" strokeWidth="1" />
                <circle cx="6.8" cy="24" r="1.8" fill="#635f59" stroke="#080606" strokeWidth="1.1" />
                <circle cx="6.5" cy="34.5" r="1.4" fill="#4f4c47" stroke="#080606" strokeWidth="1" />
              </svg>
            ))}

            {/* TOP CARVED BASALT & WROUGHT-IRON CORNICE LINTEL */}
            <div
              aria-hidden="true"
              className="relative z-30 h-[19px] sm:h-[22px] w-full shrink-0 flex items-center justify-center overflow-visible border-b-2 border-[#080606]"
              style={{
                backgroundColor: '#242220',
                backgroundImage: `linear-gradient(180deg, rgba(96,92,86,0.72) 0%, rgba(46,44,41,0.82) 32%, rgba(25,24,23,0.92) 78%, rgba(12,11,11,0.98) 100%), ${frameSlateBg}`,
                backgroundSize: '100% 100%, 240px 240px',
                boxShadow:
                  'inset 0 1px 0 rgba(218,208,190,0.32), inset 0 -1px 0 rgba(0,0,0,0.88), 0 5px 12px rgba(0,0,0,0.92)',
              }}
            >
              {/* Carved stone masonry joints & weathered patina */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden opacity-75"
                style={{
                  backgroundImage: `radial-gradient(ellipse 14% 130% at 22% 55%, ${patinaColor} 0%, transparent 72%), radial-gradient(ellipse 13% 120% at 77% 45%, ${patinaColor} 0%, transparent 72%)`,
                }}
              />
              {/* Chiseled vertical masonry joint seams & subtle carved relief groove */}
              <div className="pointer-events-none absolute inset-x-10 top-[4px] bottom-[4px] border-y border-black/45 shadow-[inset_0_1px_0_rgba(255,245,225,0.08)]" />
              {[18, 33, 67, 82].map(pct => (
                <span
                  key={`tj-${pct}`}
                  className="pointer-events-none absolute top-0 bottom-0 w-[2px]"
                  style={{
                    left: `${pct}%`,
                    background: 'linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(168,160,146,0.16) 100%)',
                  }}
                />
              ))}
              {/* Forged iron rivet pairs with recessed washers */}
              {[13, 25.5, 39, 61, 74.5, 87].map(pct => (
                <span
                  key={pct}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[7px] h-[7px] rounded-full border border-[#070505] flex items-center justify-center"
                  style={{
                    left: `${pct}%`,
                    background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #3d3a37 62%, #141312 100%)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.95), 0 0 0 1px rgba(190,180,162,0.12)',
                  }}
                />
              ))}
              {/* Central Sculpted Gothic Iron Escutcheon & Bloodstone Keystone */}
              <div className="pointer-events-none relative flex items-center justify-center">
                <svg
                  viewBox="0 0 132 28"
                  className="w-[110px] sm:w-[132px] h-[24px] sm:h-[28px]"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.95))' }}
                >
                  {/* Flanking iron wing brackets */}
                  <path
                    d="M 8 14 L 22 8 L 46 8 L 54 3 L 78 3 L 86 8 L 110 8 L 124 14 L 110 20 L 86 20 L 78 25 L 54 25 L 46 20 L 22 20 Z"
                    fill="#2c2a28"
                    stroke="#080606"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Upper beveled steel highlight */}
                  <path
                    d="M 14 14 L 24 10 L 47 10 L 55 5.5 L 77 5.5 L 85 10 L 108 10 L 118 14"
                    fill="none"
                    stroke={ironHighlight}
                    strokeWidth="1"
                    opacity="0.52"
                  />
                  {/* Engraved wing notches */}
                  <path d="M 32 14 H 46 M 86 14 H 100" stroke="#090707" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="24" cy="14" r="1.8" fill="#6f6b64" stroke="#080606" strokeWidth="1" />
                  <circle cx="108" cy="14" r="1.8" fill="#6f6b64" stroke="#080606" strokeWidth="1" />
                  {/* Central diamond socket */}
                  <polygon
                    points="66,4.5 76,14 66,23.5 56,14"
                    fill="#181515"
                    stroke="#070505"
                    strokeWidth="1.8"
                  />
                </svg>
                {/* Inset faceted crimson/ember bloodstone stud */}
                <span
                  className="pointer-events-none absolute w-[11px] h-[11px] rotate-45 border-[1.5px] border-[#070505]"
                  style={{
                    background: keystoneFill,
                    boxShadow: isAct4
                      ? '0 0 10px rgba(239,68,68,0.88), inset 0 1px 1px rgba(255,230,190,0.55)'
                      : '0 1px 3px rgba(0,0,0,0.95), inset 0 1px 1px rgba(255,190,170,0.35)',
                  }}
                />
              </div>
            </div>

            {/* MIDDLE BODY: Left Carved Basalt Pilaster + Recessed Viewport + Right Carved Basalt Pilaster */}
            <div className="relative flex flex-1 min-h-0">
              {/* Left Carved Basalt Pilaster with Wrought-Iron Binding Straps */}
              <div
                aria-hidden="true"
                className="relative z-30 w-[13px] sm:w-[16px] shrink-0 border-r-2 border-[#080606] overflow-visible"
                style={{
                  backgroundColor: '#211f1e',
                  backgroundImage: `linear-gradient(90deg, rgba(84,80,75,0.72) 0%, rgba(44,42,39,0.86) 44%, rgba(20,19,18,0.95) 100%), ${frameSlateBg}`,
                  backgroundSize: '100% 100%, 200px 200px',
                  boxShadow: 'inset 1px 0 0 rgba(214,204,186,0.24), inset -1px 0 0 rgba(0,0,0,0.85)',
                }}
              >
                {/* Recessed vertical flute channel */}
                <div className="pointer-events-none absolute inset-y-4 left-[4px] right-[4px] border-x border-black/45" />
                {/* Horizontal stone masonry block joints */}
                {[14, 34, 54, 74, 88].map(pct => (
                  <span
                    key={`lj-${pct}`}
                    className="pointer-events-none absolute left-0 right-0 h-[2px]"
                    style={{
                      top: `${pct}%`,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(176,168,154,0.16) 100%)',
                    }}
                  />
                ))}
                {/* 3 Forged Wrought-Iron Clamping Bands with Domed Rivets */}
                {[24, 50, 76].map(pct => (
                  <div
                    key={`lb-${pct}`}
                    className="pointer-events-none absolute -left-[2px] -right-[2px] h-[18px] -translate-y-1/2 border-y-[1.5px] border-x border-[#070505] flex flex-col items-center justify-evenly"
                    style={{
                      top: `${pct}%`,
                      background: 'linear-gradient(90deg, #57534d 0%, #373431 48%, #1e1c1b 100%)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.92), inset 0 1px 0 rgba(216,206,188,0.26)',
                    }}
                  >
                    <span
                      className="w-[4.5px] h-[4.5px] rounded-full border border-[#070505]"
                      style={{ background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #2c2a28 75%)' }}
                    />
                    <span
                      className="w-[4.5px] h-[4.5px] rounded-full border border-[#070505]"
                      style={{ background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #2c2a28 75%)' }}
                    />
                  </div>
                ))}
              </div>

              {/* Recessed Basalt Tablet Viewport (Slab slides physically under top & bottom stone lintels) */}
              <div
                ref={viewportRef}
                onPointerDown={handleSlabPointerDown}
                onPointerMove={handleSlabPointerMove}
                onPointerUp={handleSlabPointerUp}
                onPointerCancel={handleSlabPointerUp}
                onClickCapture={e => {
                  if (suppressClickRef.current) {
                    e.stopPropagation();
                    e.preventDefault();
                  }
                }}
                className={`relative flex-1 min-h-0 overflow-hidden touch-none ${
                  postBossPortal ? 'bg-transparent' : 'bg-[#0a080b]'
                } ${isDraggingSlab ? 'cursor-grabbing' : 'cursor-grab'}`}
              >
                {/* Apex Scroll Ribbon (Matches Node Description Ribbon Style; tucked cleanly beneath top lintel) */}
                {!postBossPortal && (
<button
                  type="button"
                  onClick={panToApex}
                  tabIndex={isScrolledDown ? 0 : -1}
                  className={`group/apex absolute top-2.5 left-1/2 -translate-x-1/2 z-30 px-4 py-[3px] flex items-center justify-center transition-all duration-300 cursor-pointer select-none ${
                    isScrolledDown
                      ? 'opacity-95 hover:opacity-100 hover:-translate-y-px pointer-events-auto'
                      : 'opacity-0 pointer-events-none'
                  }`}
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(6,3,4,0) 0%, rgba(7,4,5,0.92) 16%, rgba(7,4,5,0.96) 50%, rgba(7,4,5,0.92) 84%, rgba(6,3,4,0) 100%)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 top-0 h-px transition-opacity duration-200 opacity-85 group-hover/apex:opacity-100"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(218,178,108,0.58) 50%, transparent 100%)',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 bottom-0 h-px transition-opacity duration-200 opacity-80 group-hover/apex:opacity-100"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(218,178,108,0.42) 50%, transparent 100%)',
                    }}
                  />
                  <span
                    className="font-['Cinzel',_serif] text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#faf0dc] group-hover/apex:text-[#fff8ea] whitespace-nowrap leading-tight"
                    style={{
                      textShadow: '0 1px 2px #000, 0 0 6px #000, 0 2px 10px rgba(0,0,0,0.95)',
                    }}
                  >
                    ▲ Apex
                  </span>
                </button>
)}

                {/* Recessed Top Lintel Archway Cast Shadow (deepens gently when more map extends upward) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 inset-x-0 h-12 z-20 transition-opacity duration-300"
                  style={{
                    opacity: isScrolledDown ? 1 : 0.45,
                    background:
                      'linear-gradient(to bottom, rgba(4,3,5,0.95) 0%, rgba(4,3,5,0.6) 38%, rgba(4,3,5,0.16) 74%, transparent 100%)',
                  }}
                />

                {/* Recessed Bottom Lintel Archway Cast Shadow (deepens gently when more map extends downward) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-12 z-20 transition-opacity duration-300"
                  style={{
                    opacity: canScrollDown ? 1 : 0.45,
                    background:
                      'linear-gradient(to top, rgba(4,3,5,0.95) 0%, rgba(4,3,5,0.6) 38%, rgba(4,3,5,0.16) 74%, transparent 100%)',
                  }}
                />

                {/* Recessed Inner Stone Well Shadow + Subtle Antique Hairline Inner Trim */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20"
                  style={{
                    boxShadow:
                      'inset 12px 0 22px rgba(0,0,0,0.78), inset -12px 0 22px rgba(0,0,0,0.78), inset 0 0 0 1px rgba(182,166,138,0.14)',
                  }}
                />

                {/* Basalt Gate Lift Container: ONLY the basalt slab + its centered boss sigil retract upward under the top lintel */}
                <div
                  className={`relative w-full h-full ${
                    postBossPortal ? 'overflow-hidden bg-[#121013]' : ''
                  } ${
                    postBossPortal?.phase === 'SLIDE' || postBossPortal?.phase === 'ENTER'
                      ? 'animate-basalt-gate-lift'
                      : ''
                  }`}
                >
                  {/* Glowing Boss Occult Sigil Crest — Centered Exclusively on the Basalt Slab */}
                  {postBossPortal && (() => {
                    const showGlyph =
                      postBossPortal.phase === 'GLYPH' ||
                      postBossPortal.phase === 'SLIDE' ||
                      postBossPortal.phase === 'ENTER';
                    const palette =
                      postBossPortal.bossKey === 'The Weaver'
                        ? { primary: '#f59e0b', secondary: '#ef4444', glow: 'rgba(245, 158, 11, 0.94)', halo: 'rgba(220, 38, 38, 0.54)' }
                        : postBossPortal.bossKey === 'Zealot'
                          ? { primary: '#f87171', secondary: '#fbbf24', glow: 'rgba(239, 68, 68, 0.96)', halo: 'rgba(185, 28, 28, 0.6)' }
                          : { primary: '#c8926a', secondary: '#f0d3b2', glow: 'rgba(186, 120, 78, 0.94)', halo: 'rgba(124, 70, 44, 0.56)' };

                    return (
                      <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                        <div
                          className="relative flex items-center justify-center transition-all duration-[900ms] ease-out"
                          style={{
                            opacity: showGlyph ? 1 : 0,
                            transform: showGlyph ? 'scale(1)' : 'scale(0.62)',
                          }}
                        >
                          <div
                            className="absolute -inset-20 rounded-full animate-pulse"
                            style={{
                              background: `radial-gradient(circle, ${palette.halo} 0%, rgba(217,119,6,0.22) 46%, transparent 72%)`,
                            }}
                          />
                          <svg
                            viewBox="0 0 240 240"
                            className="relative w-52 h-52 sm:w-64 sm:h-64 select-none"
                            style={{
                              filter: `drop-shadow(0 0 18px ${palette.glow}) drop-shadow(0 0 42px ${palette.halo})`,
                            }}
                          >
                            <circle cx="120" cy="120" r="106" fill="none" stroke={palette.primary} strokeWidth="2.2" strokeOpacity="0.88" />
                            <circle cx="120" cy="120" r="96" fill="none" stroke={palette.secondary} strokeWidth="1.2" strokeDasharray="5 5" strokeOpacity="0.8" />
                            <circle cx="120" cy="120" r="78" fill="none" stroke={palette.primary} strokeWidth="1.8" strokeOpacity="0.72" />
                            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                              <g key={deg} transform={`rotate(${deg} 120 120)`}>
                                <line x1="120" y1="14" x2="120" y2="30" stroke={palette.primary} strokeWidth="2.2" />
                                <polygon points="120,6 116,14 124,14" fill={palette.secondary} />
                              </g>
                            ))}
                            <polygon points="120,34 146,94 206,120 146,146 120,206 94,146 34,120 94,94" fill="none" stroke={palette.primary} strokeWidth="2" strokeLinejoin="round" />
                            <polygon points="60,60 120,86 180,60 154,120 180,180 120,154 60,180 86,120" fill="none" stroke={palette.secondary} strokeWidth="1.5" strokeOpacity="0.85" />
                            {postBossPortal.bossKey === 'The Weaver' && (
                              <g stroke={palette.primary} fill="none" strokeWidth="2.4" strokeLinecap="round">
                                <circle cx="120" cy="120" r="42" strokeOpacity="0.6" strokeDasharray="3 4" />
                                <ellipse cx="120" cy="126" rx="15" ry="21" fill="rgba(18,10,8,0.85)" stroke={palette.secondary} strokeWidth="2.4" />
                                <circle cx="120" cy="98" r="9" fill="rgba(18,10,8,0.9)" stroke={palette.primary} strokeWidth="2.2" />
                                <path d="M106 106 C82 90, 72 104, 66 124 M134 106 C158 90, 168 104, 174 124" />
                                <path d="M105 118 C76 114, 68 130, 66 150 M135 118 C164 114, 172 130, 174 150" />
                                <path d="M107 132 C84 138, 78 154, 80 172 M133 132 C156 138, 162 154, 160 172" />
                                <path d="M120 74 L120 174" stroke={palette.secondary} strokeWidth="1.6" />
                                <polygon points="120,115 126,126 120,137 114,126" fill={palette.secondary} stroke="none" />
                              </g>
                            )}
                            {postBossPortal.bossKey === 'Zealot' && (
                              <g stroke={palette.primary} fill="none" strokeWidth="2.6" strokeLinecap="round">
                                <circle cx="120" cy="96" r="28" stroke={palette.secondary} strokeWidth="2.4" />
                                <line x1="120" y1="62" x2="120" y2="176" strokeWidth="3.2" />
                                <line x1="88" y1="138" x2="152" y2="138" strokeWidth="3.2" />
                                <path d="M102 96 L120 78 L138 96 L120 114 Z" fill="rgba(25,8,8,0.88)" stroke={palette.secondary} />
                                <circle cx="120" cy="96" r="5" fill={palette.primary} stroke="none" />
                              </g>
                            )}
                            {postBossPortal.bossKey !== 'The Weaver' && postBossPortal.bossKey !== 'Zealot' && (
                              <g stroke={palette.primary} fill="none" strokeWidth="2.4" strokeLinecap="round">
                                <path d="M98 76 H142 L134 102 C148 114, 150 144, 120 166 C90 144, 92 114, 106 102 Z" fill="rgba(22,13,9,0.88)" />
                                <ellipse cx="120" cy="126" rx="18" ry="10" stroke={palette.secondary} strokeWidth="2.2" />
                                <circle cx="120" cy="126" r="5" fill={palette.secondary} stroke="none" />
                                <circle cx="106" cy="108" r="4" fill={palette.primary} stroke="none" />
                                <circle cx="134" cy="108" r="4" fill={palette.primary} stroke="none" />
                                <path d="M120 166 L120 184" stroke={palette.secondary} strokeWidth="2" />
                              </g>
                            )}
                          </svg>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Slab Pan Wrapper (GPU-composited transform, zero per-frame parent drop-shadow invalidation) */}
                  <div
                    ref={slabWrapRef}
                    className={`relative w-full will-change-transform ${postBossPortal ? 'px-0' : 'px-[4px]'}`}
                    style={{
                      height: `${parchmentHeight}px`,
                      minHeight: postBossPortal ? '100%' : undefined,
                    }}
                  >
                  {/* Finely Chiseled Basalt Tablet Body */}
                  <div
                    className="relative w-full h-full overflow-hidden bg-[#19171a]"
                    style={{
                      ...(postBossPortal ? {} : { clipPath: 'url(#basaltSlabClip)', WebkitClipPath: 'url(#basaltSlabClip)' }),
                      boxShadow:
                        'inset 0 0 0 2px rgba(8,6,6,0.95), inset 0 0 0 4px rgba(132,126,116,0.14)',
                    }}
                  >
                {/* Truly Seamless Overlapping Cross-Faded Stone Tiles (Act 1: fullbg1, Acts 2-3: fullbg23, Act 4: fullbg4)
                    Mask lives on the UNFLIPPED outer wrapper so scaleY(-1) on the inner texture never inverts the fade! */}
                <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                  {(() => {
                    const slabTexture =
                      mapData.act <= 1
                        ? 'assets/props/fullbg1.jpeg'
                        : mapData.act >= 4
                          ? 'assets/props/fullbg4.jpeg'
                          : 'assets/props/fullbg23.jpeg';
                    const stride = 360;
                    const tileH = 600; // 240px (40%) soft cross-fade overlap -> previous tile ends well inside 100% opaque zone
                    const tileCount = Math.max(1, Math.ceil((parchmentHeight - (tileH - stride)) / stride) + 1);
                    return Array.from({ length: tileCount }, (_, tileIdx) => {
                      const flipY = tileIdx % 2 === 1;
                      const flipX = tileIdx % 2 === 1;
                      return (
                        <div
                          key={`${slabTexture}-${tileIdx}`}
                          className="absolute left-0 right-0 overflow-hidden"
                          style={{
                            top: `${tileIdx * stride}px`,
                            height: `${tileH}px`,
                            WebkitMaskImage:
                              tileIdx === 0
                                ? undefined
                                : 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 16%, #000 38%, #000 100%)',
                            maskImage:
                              tileIdx === 0
                                ? undefined
                                : 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 16%, #000 38%, #000 100%)',
                          }}
                        >
                          <div
                            className="w-full h-full"
                            style={{
                              backgroundImage: `url(${import.meta.env.BASE_URL || './'}${slabTexture})`,
                              backgroundSize: '100% 100%',
                              backgroundRepeat: 'no-repeat',
                              transform:
                                flipX || flipY
                                  ? `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`
                                  : undefined,
                            }}
                          />
                        </div>
                      );
                    });
                  })()}

                  {/* Lightweight CSS Basalt Strata & Grime Overlay */}
                  <div
                    className="absolute inset-0 opacity-45"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(172deg, rgba(12,9,10,0.22) 0px, rgba(12,9,10,0.04) 28px, transparent 64px, rgba(28,22,20,0.14) 98px, transparent 140px)',
                    }}
                  />

                  {/* Full-Slab Directional Candlelight Wash (warmer near current row, deep basalt vignette at edges) */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(ellipse 76% 36% at ${currentNode ? currentNode.x : 50}% ${
                        currentNode ? currentNode.y : 72
                      }%, rgba(226,184,126,0.16) 0%, rgba(44,32,26,0.12) 48%, rgba(7,6,8,0.68) 100%)`,
                    }}
                  />
                  {/* Deep Hewn Edge Bevel Vignette */}
                  <div
                    className="absolute inset-0"
                    style={{
                      boxShadow:
                        'inset 0 18px 34px rgba(0,0,0,0.82), inset 0 -22px 38px rgba(0,0,0,0.88), inset 16px 0 30px rgba(0,0,0,0.78), inset -16px 0 30px rgba(0,0,0,0.84)',
                    }}
                  />
                </div>

                {/* Faint Chiseled Act Numeral in Upper Right Stone */}
                <div
                  className="pointer-events-none absolute top-6 right-7 text-[11.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.3em] text-[#0c0a0c]/85 z-0"
                  style={{ textShadow: '1px 1px 0 rgba(235,220,195,0.2)' }}
                >
                  ACT {['I', 'II', 'III', 'IV'][mapData.act - 1] || mapData.act}
                </div>

                {/* Carved Stone Cartography, Blood Stains, Occult Sigils & Hewn Rim Bevel */}
                <svg
                  viewBox={`0 0 ${cartography.vw} ${cartography.vh}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-0"
                >
                  <defs>
                    <filter id="sigilAlpha" colorInterpolationFilters="sRGB">
                      <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.4 1.4 1.4 0 0" />
                    </filter>
                  </defs>

                  {/* Boss Sanctum Bloodbath Drip Hanging from Top Apex */}
                  <image
                    href={`${import.meta.env.BASE_URL || './'}assets/text/bloodbath.png`}
                    x="0"
                    y="0"
                    width={cartography.vw}
                    height="275"
                    preserveAspectRatio="none"
                    opacity="0.86"
                    style={{ mixBlendMode: 'multiply' }}
                  />

                  {/* Blood Splatters & Smears (blood01-04.png) */}
                  {cartography.stains.map(st => (
                    <g
                      key={st.id}
                      transform={`translate(${st.cx} ${st.cy}) rotate(${st.rot})`}
                      opacity={st.opacity}
                      style={{ mixBlendMode: 'multiply' }}
                    >
                      <image
                        href={`${import.meta.env.BASE_URL || './'}assets/text/blood0${st.variant}.png`}
                        x={-st.size / 2}
                        y={-st.size / 2}
                        width={st.size}
                        height={st.size}
                        preserveAspectRatio="xMidYMid meet"
                      />
                    </g>
                  ))}

                  {/* Subtle Carved Occult Sigils */}
                  {cartography.contours.map(ct => {
                    let h = 0;
                    for (let i = 0; i < ct.id.length; i++) h = (h * 31 + ct.id.charCodeAt(i)) | 0;
                    const idx = Math.abs(h) % 30;
                    const col = idx % 5;
                    const row = Math.floor(idx / 5);
                    const size = Math.min(64, Math.max(30, Math.max(ct.rx, ct.ry) * 0.75));
                    return (
                      <g
                        key={ct.id}
                        transform={`translate(${ct.cx} ${ct.cy}) rotate(${ct.rot})`}
                        opacity={0.16}
                      >
                        <svg
                          x={-size / 2}
                          y={-size / 2}
                          width={size}
                          height={size}
                          viewBox={`${col * 20} ${row * 20} 20 20`}
                          overflow="hidden"
                        >
                          <image
                            href={`${import.meta.env.BASE_URL || './'}assets/text/symbols.png`}
                            x={0}
                            y={0}
                            width={100}
                            height={120}
                            preserveAspectRatio="none"
                            filter="url(#sigilAlpha)"
                          />
                        </svg>
                      </g>
                    );
                  })}

                  {/* Faint Carved Roman Numerals in Left Stone Margin */}
                  {Array.from({ length: mapData.rows }, (_, r) => {
                    const rowNode = mapData.nodes.find(n => n.row === r);
                    if (!rowNode) return null;
                    const ry = (rowNode.y / 100) * cartography.vh;
                    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
                    const label = numerals[r] || String(r + 1);
                    return (
                      <g key={`roman-${r}`} opacity="0.46">
                        <text
                          x="23"
                          y={ry + 4}
                          fontSize="9"
                          fontFamily="Cinzel, serif"
                          fontWeight="700"
                          letterSpacing="1.4"
                          fill="rgba(235,220,195,0.22)"
                        >
                          {label}
                        </text>
                        <text
                          x="22"
                          y={ry + 3}
                          fontSize="9"
                          fontFamily="Cinzel, serif"
                          fontWeight="700"
                          letterSpacing="1.4"
                          fill="rgba(8,6,8,0.88)"
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Faint Chiseled Compass Rose (Bottom-Right) */}
                  <g
                    transform={`translate(${cartography.vw - 58} ${cartography.vh - 64})`}
                    opacity="0.42"
                    stroke="#0c090a"
                    fill="none"
                  >
                    <circle cx="0" cy="0" r="22" strokeWidth="1.2" />
                    <circle cx="0" cy="0" r="18" strokeWidth="0.8" strokeDasharray="2 3" />
                    <path d="M0 -26 L4 -4 L26 0 L4 4 L0 26 L-4 4 L-26 0 L-4 -4 Z" fill="rgba(10,8,9,0.36)" strokeWidth="1.1" />
                    <text x="-3.5" y="-29" fontSize="8.5" fontFamily="Cinzel, serif" fontWeight="bold" fill="#0c090a" stroke="none">N</text>
                  </g>
                </svg>

                {/* Hand-Scratched & Blood-Runnel SVG Paths (wiped clean when postBossPortal is active) */}
                {!postBossPortal && (
                <svg
                  viewBox={`0 0 ${cartography.vw} ${cartography.vh}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none z-0"
                >
                  <g>
                    {mapData.nodes.map(node =>
                      node.nextIds.map(targetId => {
                        const target = nodeMap.get(targetId);
                        if (!target) return null;
                        const edgeKey = `${node.id}->${target.id}`;
                        const isWalked = walkedEdgeKeys.has(edgeKey);
                        const isActiveChoice = node.id === mapData.currentNodeId && reachableIds.has(target.id);
                        const isTraced = tracedPath.edges.has(edgeKey);
                        const hasActiveTrace = tracedPath.edges.size > 0;
                        const isEdgeLockedOut =
                          !isWalked && (!futureReachableIds.has(node.id) || !futureReachableIds.has(target.id));

                        const pathD = getTrail(node, target, cartography.vw, cartography.vh).d;

                        if (isWalked) {
                          return (
                            <g key={edgeKey}>
                              {/* Chiseled dark trough beneath the blood */}
                              <path
                                d={pathD}
                                fill="none"
                                stroke="rgba(12, 3, 4, 0.92)"
                                strokeWidth="4.6"
                                strokeLinecap="round"
                              />
                              {/* Pooled dark blood runnel */}
                              <path
                                d={pathD}
                                fill="none"
                                stroke="#6b0f12"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                              />
                              {/* Faint wet crimson core */}
                              <path
                                d={pathD}
                                fill="none"
                                stroke="rgba(138, 24, 24, 0.55)"
                                strokeWidth="1.1"
                                strokeLinecap="round"
                              />
                            </g>
                          );
                        }

                        const edgeDepth = tracedPath.edgeDepths.get(edgeKey) ?? 0;
                        const canEverTrace = !isEdgeLockedOut;

                        return (
                          <g key={edgeKey}>
                            {/* Base carved trail (stays steady; gently softens when another route is traced) */}
                            <path
                              d={pathD}
                              fill="none"
                              stroke={
                                isEdgeLockedOut
                                  ? 'rgba(175, 165, 148, 0.14)'
                                  : isActiveChoice
                                    ? 'rgba(208, 66, 52, 0.82)'
                                    : 'rgba(218, 208, 188, 0.34)'
                              }
                              strokeOpacity={
                                isTraced
                                  ? 0.2
                                  : isEdgeLockedOut
                                    ? 1
                                    : hasActiveTrace
                                      ? isActiveChoice
                                        ? 0.5
                                        : 0.62
                                      : 1
                              }
                              strokeWidth={isEdgeLockedOut ? 1.15 : isActiveChoice ? 2.1 : 1.55}
                              strokeDasharray={isActiveChoice ? '6 4' : '4 5'}
                              strokeLinecap="round"
                              style={{ transition: 'stroke-opacity 240ms ease' }}
                            />

                            {/* Ambient crimson aura on immediately reachable choices */}
                            {isActiveChoice && (
                              <path
                                d={pathD}
                                fill="none"
                                stroke="rgba(186, 46, 36, 0.38)"
                                strokeWidth="4.2"
                                strokeLinecap="round"
                                style={{
                                  mixBlendMode: 'screen',
                                  opacity: isTraced ? 0 : hasActiveTrace ? 0.35 : 0.9,
                                  transition: 'opacity 240ms ease',
                                }}
                              />
                            )}

                            {/* Always-mounted Traced Path Highlight Layer (smooth crossfade + upward row stagger, zero DOM snap) */}
                            {canEverTrace && (
                              <g
                                data-traced-edge={edgeKey}
                                data-traced={isTraced ? 'true' : 'false'}
                                style={{
                                  opacity: isTraced ? 1 : 0,
                                  transitionProperty: 'opacity',
                                  transitionDuration: isTraced ? '270ms' : '210ms',
                                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                                  transitionDelay: isTraced ? `${Math.min(edgeDepth, 6) * 36}ms` : '0ms',
                                }}
                              >
                                <path
                                  d={pathD}
                                  fill="none"
                                  stroke="rgba(226, 174, 84, 0.46)"
                                  strokeWidth="5.4"
                                  strokeLinecap="round"
                                  style={{ mixBlendMode: 'screen' }}
                                />
                                <path
                                  d={pathD}
                                  fill="none"
                                  stroke="#d13d2e"
                                  strokeWidth="2.7"
                                  strokeLinecap="round"
                                />
                                <path
                                  d={pathD}
                                  fill="none"
                                  stroke="rgba(255, 224, 168, 0.56)"
                                  strokeWidth="0.95"
                                  strokeLinecap="round"
                                />
                              </g>
                            )}
                          </g>
                        );
                      })
                    )}
                  </g>
                </svg>

                )}

                {/* Carved Map Nodes */}
                {mapData.nodes.filter(node => !postBossPortal || node.type === 'boss').map(node => {
                  // While the pawn walks, MapPawnWalk draws it: the place it left is behind it at once
                  const isCurrent = node.id === mapData.currentNodeId && node.id !== walk?.from.id;
                  const isReachable = reachableIds.has(node.id);
                  const isVisited = visitedSet.has(node.id) && !isCurrent;
                  const obscured = isNodeObscured(node);
                  const isBoss = node.type === 'boss';
                  const isCombat = !obscured && (node.type === 'combat' || node.type === 'elite_combat');
                  const isHovered = hoveredNodeId === node.id;
                  const isLockedOut = !isCurrent && !isVisited && !futureReachableIds.has(node.id);
                  const isOnTracedPath = tracedPath.nodes.has(node.id) && !isCurrent;
                  const meta = obscured
                    ? { title: '???', tag: 'Unknown' }
                    : isBoss
                      ? { title: bossMeta.name, tag: 'Boss' }
                      : MAP_NODE_META[node.type];

                  const figurineKind: FigurineKind = isCurrent
                    ? 'player'
                    : obscured
                      ? 'obscured'
                      : isBoss
                        ? resolveBossFigurineKind(node.bossType ?? mapData.bossType)
                        : node.type;

                  const figurineSizeClass =
                    isBoss && !isCurrent
                      ? 'w-[66px] h-[80px] -translate-y-2.5'
                      : 'w-12 h-[58px] -translate-y-2';

                  // Physical tabletop directional cast shadow + lit ember rim glow matching the pawn piece aesthetic
                  const pieceFilter = isCurrent
                    ? 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 8px rgba(244,224,186,0.48))'
                    : isBoss
                      ? isReachable
                        ? 'drop-shadow(5px 7px 4px rgba(0,0,0,0.95)) drop-shadow(0 0 11px rgba(218,46,34,0.95))'
                        : 'drop-shadow(5px 7px 4px rgba(0,0,0,0.95)) drop-shadow(0 0 6px rgba(136,22,22,0.45))'
                      : isReachable
                        ? isCombat
                          ? 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 8px rgba(216,48,34,0.95)) drop-shadow(0 0 15px rgba(176,24,20,0.72))'
                          : 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 8px rgba(234,186,98,0.92)) drop-shadow(0 0 15px rgba(196,138,48,0.62))'
                        : isOnTracedPath
                          ? 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 9px rgba(226,184,112,0.82))'
                          : isHovered
                            ? 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 7px rgba(220,196,154,0.52))'
                            : 'drop-shadow(4px 6px 3px rgba(0,0,0,0.92))';

                  return (
                    <div
                      key={node.id}
                      style={{ left: `${node.x}%`, top: `${node.y}%` }}
                      onMouseEnter={() => handleHoverNode(node)}
                      onMouseLeave={() => handleLeaveNode(node.id)}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-opacity duration-200 ${
                        isHovered ? 'z-40' : isOnTracedPath ? 'z-30' : isCurrent ? 'z-30' : isReachable ? 'z-20' : 'z-10'
                      } ${isLockedOut && !isHovered ? 'opacity-45 saturate-50' : 'opacity-100'}`}
                    >
                      {/* Physical Carved Tabletop Figurine Hit Target */}
                      <button
                        type="button"
                        aria-disabled={!isReachable}
                        onFocus={() => {
                          setHoveredNodeId(node.id);
                          scheduleTraceTarget(node.id);
                        }}
                        onBlur={() => {
                          setHoveredNodeId(prev => (prev === node.id ? null : prev));
                          scheduleTraceTarget(null);
                        }}
                        onClick={() => isReachable && walkTo(node)}
                        aria-label={meta.title}
                        className={`relative flex items-center justify-center transition-transform duration-200 ${
                          isBoss ? 'w-20 h-20' : 'w-16 h-16'
                        } ${isOnTracedPath && !isBoss ? 'scale-105 ' : ''}${
                          isCurrent
                            ? 'cursor-default'
                            : isReachable
                              ? 'hover:-translate-y-1 hover:scale-110 cursor-pointer'
                              : 'hover:scale-105 cursor-help'
                        }`}
                      >
                        {/* Grounded Elliptical Tabletop Cast Shadow Beneath Every Figurine */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-black/85 blur-[2.4px] ${
                            isBoss && !isCurrent ? 'w-14 h-3.5' : 'w-11 h-3'
                          }`}
                        />

                        {/* Lightweight Radial Ember Halo for Reachable Choices (no blur/drop-shadow/screen blend) */}
                        {isReachable && !isCurrent && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-2 rounded-full animate-pulse [animation-duration:2.8s]"
                            style={{
                              background:
                                isBoss || isCombat
                                  ? 'radial-gradient(circle, rgba(220,52,38,0.55) 0%, rgba(185,28,28,0.22) 52%, transparent 74%)'
                                  : 'radial-gradient(circle, rgba(236,188,96,0.52) 0%, rgba(196,142,56,0.2) 52%, transparent 74%)',
                            }}
                          />
                        )}

                        {/* Physical Carved Bone/Ivory & Brass Miniature Game Piece */}
                        <span
                          className={`relative flex items-center justify-center transition-all duration-200 ${
                            isVisited ? 'opacity-55 brightness-75 saturate-50' : ''
                          }`}
                          data-map-piece={node.id}
                          style={{ filter: pieceFilter }}
                        >
                          <MapFigurineToken kind={figurineKind} className={figurineSizeClass} />
                        </span>

                        {/* Tapered Blood-Brushed Slash Blended Into Stone on Visited Nodes */}
                        {isVisited && (
                          <svg
                            viewBox="0 0 48 48"
                            className="pointer-events-none absolute inset-0 m-auto w-15 h-15 overflow-visible z-20"
                            style={{ mixBlendMode: 'multiply' }}
                            aria-hidden="true"
                          >
                            <g opacity="0.92">
                              <path
                                d="M 6 9 Q 18 19 25 25 T 43 41 L 39 43 Q 27 33 21 27 T 4 12 Z"
                                fill="#5c0a0d"
                              />
                              <path
                                d="M 42 7 Q 31 18 24 25 T 6 42 L 10 43 Q 21 32 27 26 T 44 10 Z"
                                fill="#5c0a0d"
                              />
                            </g>
                          </svg>
                        )}
                      </button>

                      {/* High-Contrast Feathered Obsidian Etched Nameplate */}
                      {(isCurrent && !isBoss) || isBoss || isReachable || isHovered ? (
                        <div
                          className={`pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-0.5 flex flex-col items-center ${
                            isHovered ? 'z-50' : 'z-40'
                          }`}
                        >
                          {isCurrent && !isBoss && (
                            <span
                              className="px-3 py-[1px] font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.26em] text-[#ffd4c9]"
                              style={{
                                background:
                                  'linear-gradient(90deg, rgba(6,3,4,0) 0%, rgba(8,4,5,0.92) 22%, rgba(8,4,5,0.94) 78%, rgba(6,3,4,0) 100%)',
                                textShadow: '0 1px 2px #000, 0 0 6px #000',
                              }}
                            >
                              You
                            </span>
                          )}
                          {(isBoss || isReachable || isHovered) && (
                            <div
                              className="relative px-2.5 py-[2.5px] flex items-center justify-center"
                              style={{
                                background:
                                  'linear-gradient(90deg, rgba(6,3,4,0) 0%, rgba(7,4,5,0.92) 12%, rgba(7,4,5,0.96) 50%, rgba(7,4,5,0.92) 88%, rgba(6,3,4,0) 100%)',
                              }}
                            >
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-1.5 top-0 h-px"
                                style={{
                                  background:
                                    isBoss || (isReachable && isCombat)
                                      ? 'linear-gradient(90deg, transparent 0%, rgba(224,84,68,0.62) 50%, transparent 100%)'
                                      : 'linear-gradient(90deg, transparent 0%, rgba(218,178,108,0.52) 50%, transparent 100%)',
                                }}
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-1.5 bottom-0 h-px"
                                style={{
                                  background:
                                    isBoss || (isReachable && isCombat)
                                      ? 'linear-gradient(90deg, transparent 0%, rgba(224,84,68,0.46) 50%, transparent 100%)'
                                      : 'linear-gradient(90deg, transparent 0%, rgba(218,178,108,0.38) 50%, transparent 100%)',
                                }}
                              />
                              <span
                                className={`font-['Cinzel',_serif] font-extrabold uppercase whitespace-nowrap leading-tight ${
                                  isBoss
                                    ? 'text-[12.5px] tracking-[0.16em] text-[#ffe8bd]'
                                    : isHovered
                                      ? 'text-[11px] tracking-[0.12em] text-[#fff8ea]'
                                      : 'text-[11px] tracking-[0.12em] text-[#faf0dc]'
                                }`}
                                style={{
                                  textShadow: '0 1px 2px #000, 0 0 6px #000, 0 2px 10px rgba(0,0,0,0.95)',
                                }}
                              >
                                {meta.title}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                {walk && (
                  <MapPawnWalk
                    key={walk.to.id}
                    from={walk.from}
                    to={walk.to}
                    slabWidth={cartography.vw}
                    slabHeight={cartography.vh}
                    slabRef={slabWrapRef}
                    lite={liteMode}
                    onThud={() => onPawnThud?.()}
                    onArrive={arrive}
                  />
                )}
                  </div>
                </div>
                </div>
              </div>

              {/* Right Carved Basalt Pilaster with Wrought-Iron Binding Straps */}
              <div
                aria-hidden="true"
                className="relative z-30 w-[13px] sm:w-[16px] shrink-0 border-l-2 border-[#080606] overflow-visible"
                style={{
                  backgroundColor: '#211f1e',
                  backgroundImage: `linear-gradient(270deg, rgba(84,80,75,0.72) 0%, rgba(44,42,39,0.86) 44%, rgba(20,19,18,0.95) 100%), ${frameSlateBg}`,
                  backgroundSize: '100% 100%, 200px 200px',
                  boxShadow: 'inset -1px 0 0 rgba(214,204,186,0.22), inset 1px 0 0 rgba(0,0,0,0.85)',
                }}
              >
                {/* Recessed vertical flute channel */}
                <div className="pointer-events-none absolute inset-y-4 left-[4px] right-[4px] border-x border-black/45" />
                {/* Horizontal stone masonry block joints */}
                {[14, 34, 54, 74, 88].map(pct => (
                  <span
                    key={`rj-${pct}`}
                    className="pointer-events-none absolute left-0 right-0 h-[2px]"
                    style={{
                      top: `${pct}%`,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(176,168,154,0.16) 100%)',
                    }}
                  />
                ))}
                {/* 3 Forged Wrought-Iron Clamping Bands with Domed Rivets */}
                {[24, 50, 76].map(pct => (
                  <div
                    key={`rb-${pct}`}
                    className="pointer-events-none absolute -left-[2px] -right-[2px] h-[18px] -translate-y-1/2 border-y-[1.5px] border-x border-[#070505] flex flex-col items-center justify-evenly"
                    style={{
                      top: `${pct}%`,
                      background: 'linear-gradient(270deg, #57534d 0%, #373431 48%, #1e1c1b 100%)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.92), inset 0 1px 0 rgba(216,206,188,0.26)',
                    }}
                  >
                    <span
                      className="w-[4.5px] h-[4.5px] rounded-full border border-[#070505]"
                      style={{ background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #2c2a28 75%)' }}
                    />
                    <span
                      className="w-[4.5px] h-[4.5px] rounded-full border border-[#070505]"
                      style={{ background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #2c2a28 75%)' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* BOTTOM CARVED BASALT & WROUGHT-IRON CORNICE LINTEL */}
            <div
              aria-hidden="true"
              className="relative z-30 h-[19px] sm:h-[22px] w-full shrink-0 flex items-center justify-center overflow-visible border-t-2 border-[#080606]"
              style={{
                backgroundColor: '#242220',
                backgroundImage: `linear-gradient(180deg, rgba(20,19,18,0.94) 0%, rgba(44,42,39,0.84) 42%, rgba(74,70,66,0.78) 78%, rgba(24,22,21,0.96) 100%), ${frameSlateBg}`,
                backgroundSize: '100% 100%, 240px 240px',
                boxShadow:
                  'inset 0 -1px 0 rgba(218,208,190,0.26), inset 0 1px 0 rgba(0,0,0,0.88), 0 -5px 12px rgba(0,0,0,0.92)',
              }}
            >
              {/* Weathered patina patches along bottom lintel */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden opacity-75"
                style={{
                  backgroundImage: `radial-gradient(ellipse 14% 130% at 26% 50%, ${patinaColor} 0%, transparent 72%), radial-gradient(ellipse 13% 120% at 74% 55%, ${patinaColor} 0%, transparent 72%)`,
                }}
              />
              {/* Chiseled relief groove & stone masonry joints */}
              <div className="pointer-events-none absolute inset-x-10 top-[4px] bottom-[4px] border-y border-black/45 shadow-[inset_0_1px_0_rgba(255,245,225,0.06)]" />
              {[18, 33, 67, 82].map(pct => (
                <span
                  key={`bj-${pct}`}
                  className="pointer-events-none absolute top-0 bottom-0 w-[2px]"
                  style={{
                    left: `${pct}%`,
                    background: 'linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(168,160,146,0.16) 100%)',
                  }}
                />
              ))}
              {/* Evenly spaced forged iron rivets */}
              {[13, 25.5, 39, 61, 74.5, 87].map(pct => (
                <span
                  key={pct}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[7px] h-[7px] rounded-full border border-[#070505]"
                  style={{
                    left: `${pct}%`,
                    background: 'radial-gradient(circle at 35% 32%, #9a958b 0%, #3d3a37 62%, #141312 100%)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.95), 0 0 0 1px rgba(190,180,162,0.12)',
                  }}
                />
              ))}
              {/* Central Sculpted Gothic Iron Escutcheon & Bloodstone Keystone */}
              <div className="pointer-events-none relative flex items-center justify-center">
                <svg
                  viewBox="0 0 132 28"
                  className="w-[110px] sm:w-[132px] h-[24px] sm:h-[28px]"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.95))' }}
                >
                  <path
                    d="M 8 14 L 22 8 L 46 8 L 54 3 L 78 3 L 86 8 L 110 8 L 124 14 L 110 20 L 86 20 L 78 25 L 54 25 L 46 20 L 22 20 Z"
                    fill="#2c2a28"
                    stroke="#080606"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 14 14 L 24 10 L 47 10 L 55 5.5 L 77 5.5 L 85 10 L 108 10 L 118 14"
                    fill="none"
                    stroke={ironHighlight}
                    strokeWidth="1"
                    opacity="0.46"
                  />
                  <path d="M 32 14 H 46 M 86 14 H 100" stroke="#090707" strokeWidth="1.8" strokeLinecap="round" />
                  <circle cx="24" cy="14" r="1.8" fill="#6f6b64" stroke="#080606" strokeWidth="1" />
                  <circle cx="108" cy="14" r="1.8" fill="#6f6b64" stroke="#080606" strokeWidth="1" />
                  <polygon
                    points="66,4.5 76,14 66,23.5 56,14"
                    fill="#181515"
                    stroke="#070505"
                    strokeWidth="1.8"
                  />
                </svg>
                <span
                  className="pointer-events-none absolute w-[11px] h-[11px] rotate-45 border-[1.5px] border-[#070505]"
                  style={{
                    background: keystoneFill,
                    boxShadow: isAct4
                      ? '0 0 10px rgba(239,68,68,0.88), inset 0 1px 1px rgba(255,230,190,0.55)'
                      : '0 1px 3px rgba(0,0,0,0.95), inset 0 1px 1px rgba(255,190,170,0.35)',
                  }}
                />
              </div>
            </div>
          </div>
            );
          })()}
        </div>

        {/* RIGHT FLANK: Cartographer's Omen Inspector & Expedition Ledger */}
        {!postBossPortal && (() => {
          const mapStage = (mapData as any)?.stage ?? (mapData as any)?.act ?? (mapData as any)?.actNumber ?? 1;
          const isAct4Burned = mapStage >= 4;
          const mapSwayAnim =
            mapStage === 2
              ? 'bannerSwayMid 12s linear infinite'
              : mapStage === 3
                ? 'bannerSwayBrisk 10s linear infinite'
                : 'bannerSwayGentle 7s ease-in-out infinite';
          const mapRippleAnim =
            mapStage === 2
              ? 'bannerClothRippleGPU 3.0s linear infinite'
              : mapStage === 3
                ? 'bannerClothRippleGPU 2.5s linear infinite'
                : 'bannerClothRippleGPU 5.8s linear infinite';
          const mapRippleOpacity = mapStage === 3 ? 0.18 : mapStage === 2 ? 0.14 : 0.07;
          const mapWaveScale = mapStage === 3 ? 30 : mapStage === 2 ? 18 : 5;
          const mapWaveDur = mapStage === 3 ? '2.3s' : mapStage === 2 ? '3.4s' : '6.0s';
          const frayedClip =
            'polygon(0% 0%, 100% 0%, 100% 97.2%, 99% 98.6%, 98% 97.4%, 97% 99.2%, 96% 97.8%, 95% 98.9%, 94% 96.6%, 93% 99.1%, 92% 97.7%, 91% 98.8%, 90% 97.4%, 89% 99.5%, 88% 97.6%, 87% 98.7%, 86% 96.4%, 85% 99.2%, 84% 97.8%, 83% 98.9%, 82% 97.3%, 81% 99.4%, 80% 97.5%, 79% 98.8%, 78% 97.1%, 77% 99.6%, 76% 97.6%, 75% 98.7%, 74% 96.5%, 73% 99.1%, 72% 97.8%, 71% 98.9%, 70% 97.4%, 69% 99.3%, 68% 97.6%, 67% 98.8%, 66% 96.8%, 65% 99.2%, 64% 97.7%, 63% 98.9%, 62% 97.3%, 61% 99.5%, 60% 97.5%, 59% 98.7%, 58% 96.2%, 57% 99.1%, 56% 97.8%, 55% 98.9%, 54% 97.4%, 53% 99.4%, 52% 97.6%, 51% 98.8%, 50% 96.7%, 49% 99.6%, 48% 97.5%, 47% 98.7%, 46% 97.2%, 45% 99.2%, 44% 97.7%, 43% 98.9%, 42% 96.4%, 41% 99.1%, 40% 97.6%, 39% 98.8%, 38% 97.3%, 37% 99.4%, 36% 97.5%, 35% 98.7%, 34% 96.6%, 33% 99.2%, 32% 97.8%, 31% 98.9%, 30% 97.4%, 29% 99.5%, 28% 97.6%, 27% 98.7%, 26% 96.3%, 25% 99.1%, 24% 97.7%, 23% 98.9%, 22% 97.3%, 21% 99.3%, 20% 97.6%, 19% 98.8%, 18% 96.8%, 17% 99.2%, 16% 97.7%, 15% 98.8%, 14% 97.2%, 13% 99.5%, 12% 97.5%, 11% 98.7%, 10% 96.5%, 9% 99.1%, 8% 97.7%, 7% 98.9%, 6% 97.3%, 5% 99.3%, 4% 97.6%, 3% 98.8%, 2% 97.2%, 1% 98.6%, 0% 97.2%)';
          const bannerBg = isAct4Burned
            ? 'linear-gradient(180deg, #4f0a0d 0%, #5c1214 55%, #31100f 76%, #120605 90%, #070303 100%)'
            : 'linear-gradient(180deg, #520a0d 0%, #5c0f12 58%, #7f2424 79%, #a64641 100%)';
          const frayThreadsBg = isAct4Burned
            ? 'repeating-linear-gradient(90deg, rgba(20,8,6,0.95) 0px, rgba(20,8,6,0.95) 1px, transparent 1px, transparent 3px, rgba(120,40,18,0.6) 3px, rgba(120,40,18,0.6) 4px, transparent 4px, transparent 7px)'
            : 'repeating-linear-gradient(90deg, rgba(226,190,118,0.58) 0px, rgba(226,190,118,0.58) 1px, transparent 1px, transparent 3px, rgba(176,78,72,0.85) 3px, rgba(176,78,72,0.85) 4px, transparent 4px, transparent 6px)';
          const renderOrnateRod = () => (
            <div className="relative z-20 w-[calc(100%+18px)] -ml-[9px] h-4 flex items-center shrink-0">
              <div
                className="relative w-full h-[9px] rounded-full"
                style={{
                  backgroundColor: '#2e1d12',
                  backgroundImage: `linear-gradient(180deg, rgba(255,214,160,0.28) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.65) 100%), url("${import.meta.env.BASE_URL || './'}assets/text/wood.jpg")`,
                  backgroundSize: 'cover, 120px 120px',
                  boxShadow: '0 5px 10px rgba(0,0,0,0.9), inset 0 -1px 2px rgba(0,0,0,0.7)',
                }}
              />
              {[8, 30, 70, 92].map(p => (
                <span
                  key={p}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[7px] h-[14px] rounded-[2px]"
                  style={{
                    left: `${p}%`,
                    backgroundImage: 'repeating-linear-gradient(115deg, #b08a52 0px, #b08a52 1.2px, #3a2511 1.2px, #3a2511 2.6px)',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.85), inset 0 0 2px rgba(0,0,0,0.6)',
                  }}
                />
              ))}
              {(['left', 'right'] as const).map(side => (
                <span key={side}>
                  <span
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
                    style={{
                      [side]: '-2px',
                      background: 'radial-gradient(circle at 38% 34%, #8a6a3c 0%, #4a3016 55%, #1d1209 100%)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.9)',
                    }}
                  />
                  <span
                    className="pointer-events-none absolute top-[62%] w-[2px] h-3"
                    style={{ [side]: '3px', background: 'linear-gradient(to bottom, #8a6a3c, transparent)' }}
                  />
                </span>
              ))}
            </div>
          );
          const burnedPtsTall: [number, number][] = [
            [100, 90.5], [97.8, 95.8], [95.8, 92.2], [93.2, 98.4], [91.2, 91.0],
            [88.6, 94.2], [86.8, 92.8], [84.6, 87.8], [81.8, 99.2], [79.6, 93.4],
            [77.2, 95.8], [75.0, 90.6], [71.8, 98.2], [69.6, 94.4], [67.8, 95.2],
            [65.6, 88.0], [63.2, 96.8], [61.0, 93.2], [58.4, 99.5], [56.2, 92.6],
            [53.4, 90.2], [50.8, 95.6], [48.6, 91.4], [45.8, 98.6], [43.4, 94.2],
            [41.4, 95.8], [38.8, 88.6], [35.8, 99.3], [33.4, 92.4], [30.8, 94.8],
            [28.6, 91.2], [25.6, 98.4], [23.2, 93.0], [21.0, 89.2], [18.2, 96.4],
            [16.0, 92.8], [13.2, 99.1], [10.6, 91.4], [8.2, 95.4], [5.8, 93.2],
            [3.4, 97.6], [1.4, 91.8], [0, 89.8],
          ];
          const burnedPtsShort: [number, number][] = [
            [100, 88.5], [97.6, 95.2], [95.4, 90.4], [92.6, 98.6], [90.2, 87.2],
            [87.4, 93.4], [85.2, 91.6], [82.6, 97.8], [80.2, 89.5], [77.8, 86.4],
            [74.8, 99.2], [72.2, 92.0], [69.6, 95.0], [67.2, 89.8], [64.2, 98.4],
            [61.8, 93.2], [59.4, 94.6], [56.8, 86.0], [53.8, 98.8], [51.2, 91.5],
            [48.6, 94.8], [46.4, 88.4], [43.2, 99.4], [40.6, 92.6], [38.2, 95.2],
            [35.6, 87.0], [32.8, 97.6], [30.4, 91.2], [28.0, 93.4], [25.6, 88.6],
            [22.6, 99.0], [20.0, 91.8], [17.4, 95.4], [14.8, 87.6], [12.0, 98.2],
            [9.6, 92.4], [7.2, 94.6], [4.6, 88.8], [2.4, 96.4], [0, 88.0],
          ];
          const toBurnedClip = (pts: [number, number][]) =>
            `polygon(0% 0%, 100% 0%, ${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
          const toBurnedPolyline = (pts: [number, number][]) =>
            pts.map(([x, y]) => `${x},${y}`).join(' ');
          const burnedClipTall = toBurnedClip(burnedPtsTall);
          const burnedClipShort = toBurnedClip(burnedPtsShort);
          const burnedPolylineTall = toBurnedPolyline(burnedPtsTall);
          const burnedPolylineShort = toBurnedPolyline(burnedPtsShort);
          const renderAct4Rim = (variant: 'tall' | 'short') => {
            if (!isAct4Burned) return null;
            const pts = variant === 'tall' ? burnedPolylineTall : burnedPolylineShort;
            return (
              <svg className="pointer-events-none absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points={pts} fill="none" stroke="rgba(234,88,12,0.4)" strokeWidth="5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <polyline points={pts} fill="none" stroke="rgba(255,150,60,0.9)" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            );
          };
          const renderAct4Char = () =>
            isAct4Burned ? (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 72% 30% at 50% 100%, rgba(234,88,12,0.42) 0%, rgba(154,52,18,0.16) 52%, transparent 100%), linear-gradient(to top, rgba(10,4,3,0.92) 0%, rgba(12,5,4,0.68) 14%, rgba(12,5,4,0.22) 28%, transparent 44%)',
                }}
              />
            ) : null;
          const renderAct4Cinders = () =>
            isAct4Burned ? (
              <div className="pointer-events-none absolute bottom-1 inset-x-4 h-16 overflow-visible">
                {[
                  { left: '26%', delay: '0s', dur: '6.8s', size: 6 },
                  { left: '71%', delay: '3.7s', dur: '7.2s', size: 6 },
                ].map((cinder, i) => (
                  <span
                    key={i}
                    className="lite-hide absolute bottom-0 rounded-full"
                    style={{
                      left: cinder.left,
                      width: cinder.size,
                      height: cinder.size,
                      background:
                        'radial-gradient(circle, rgba(254,215,170,0.95) 0%, rgba(251,146,60,0.75) 45%, transparent 72%)',
                      animation: `bannerCinderRise ${cinder.dur} ease-out ${cinder.delay} infinite`,
                    }}
                  />
                ))}
              </div>
            ) : null;

          return (
        <div className="w-full sm:w-[240px] md:w-[280px] lg:w-[330px] max-h-[38%] sm:max-h-none flex flex-row sm:flex-col justify-between gap-2 lg:gap-2.5 shrink-0 min-h-0 overflow-y-auto sm:overflow-visible [@media(max-height:680px)]:sm:overflow-y-auto [@media(max-height:680px)]:sm:overflow-x-hidden [@media(max-height:680px)]:sm:justify-start [@media(max-height:680px)]:sm:px-2 [@media(max-height:680px)]:sm:py-1">
          {/* Hidden SVG Wave Displacement Filter for Map Banners (Acts 1-3 only) */}
          {!isAct4Burned && (
            <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
              <defs>
                <filter id="map-cloth-wave" x="-28%" y="-6%" width="156%" height="116%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.0028 0.012"
                    numOctaves="1"
                    seed="7"
                    result="noise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale={mapWaveScale}
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>
          )}

          {/* Omen / Node Inspector — Hanging Ritual Cloth Banner */}
          <div className="relative flex-1 [@media(max-height:680px)]:flex-none flex flex-col min-h-0">
            {renderOrnateRod()}

            <div
              className="lite-still relative z-10 flex-1 flex flex-col -mt-1.5 min-h-0 will-change-transform"
              style={{
                transformOrigin: 'top center',
                animation: mapSwayAnim,
              }}
            >
            <div className={`relative flex-1 flex flex-col justify-center px-5 pt-3.5 lg:px-6 lg:pt-4 min-h-0 ${isAct4Burned ? 'pb-9 lg:pb-10' : 'pb-5 lg:pb-6'}`}>
              {/* Static Cloth Backdrop (GPU-cached layer, zero animated children inside SVG displacement filter) */}
              <div
                className="lite-plain pointer-events-none absolute inset-0 shadow-[inset_0_12px_26px_rgba(0,0,0,0.72)] overflow-hidden"
                style={{
                  transform: 'translateZ(0)',
                  isolation: 'isolate',
                  filter: isAct4Burned ? undefined : 'url(#map-cloth-wave)',
                  background: bannerBg,
                  clipPath: isAct4Burned ? burnedClipTall : frayedClip,
                }}
              >
                {/* Multiplied Cloth Weave Texture */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-65 mix-blend-multiply"
                  style={{
                    backgroundImage: `url("${import.meta.env.BASE_URL || './'}assets/text/cloth.jpg")`,
                    backgroundSize: '170px 170px',
                    backgroundRepeat: 'repeat',
                  }}
                />

                {/* Detailed Frayed Thread Strands (Acts 1-3; burned away in Act 4) */}
                {!isAct4Burned && (
                  <div
                    className={`pointer-events-none absolute bottom-0 inset-x-0 h-5 opacity-80 lite-still banner-hem banner-hem-s${mapStage}`}
                    style={{
                      backgroundImage: frayThreadsBg,
                      maskImage: 'linear-gradient(to bottom, transparent 0%, black 45%, black 100%)',
                      WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 45%, black 100%)',
                    }}
                  />
                )}
                <div className="pointer-events-none absolute bottom-0 inset-x-0 h-9 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                {renderAct4Rim('tall')}{renderAct4Char()}
              </div>
              {/* Seamless Downward Wind Sheen (Acts 1-3; skipped on charred Act 4 cloth to keep 60fps) */}
              {!isAct4Burned && (
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: frayedClip }}
                >
                  <div
                    className="lite-still pointer-events-none absolute -top-[180px] inset-x-0 bottom-0 will-change-transform"
                    style={{
                      opacity: mapRippleOpacity,
                      backgroundImage:
                        'repeating-linear-gradient(180deg, transparent 0px, rgba(255,220,185,0.22) 38px, transparent 84px, rgba(0,0,0,0.22) 132px, transparent 180px)',
                      backgroundSize: '100% 180px',
                      animation: mapRippleAnim,
                    }}
                  />
                </div>
              )}
              {renderAct4Cinders()}

            <div className="relative z-10 flex flex-col h-full min-h-0">
              {/* Stitched Cloth Inner Hem (CSS-native so it never warps across viewports) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-2 -top-1 bottom-0 border border-dashed border-[#d9b26e]/25 rounded-[1px]"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 0%, black 68%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 68%, transparent 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.42)',
                }}
              />
              {/* Top Corner Embroidered Cross-Stitches */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -left-1 w-2.5 h-2.5 border-t border-l border-[#d8b06c]/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -right-1 w-2.5 h-2.5 border-t border-r border-[#d8b06c]/55"
              />

              {/* Top Editorial Rubric */}
              {(() => {
                const isInspectedCurrent = inspectedNode?.id === mapData.currentNodeId;
                const isInspectedVisited = Boolean(
                  inspectedNode && visitedSet.has(inspectedNode.id) && !isInspectedCurrent
                );
                const isInspectedLocked = Boolean(
                  inspectedNode && !isInspectedCurrent && !isInspectedVisited && !futureReachableIds.has(inspectedNode.id)
                );
                const isDangerTone = inspectedMeta?.tone === 'boss' || inspectedMeta?.tone === 'combat';
                const statusLabel = isInspectedReachable
                  ? 'Reachable'
                  : isInspectedCurrent
                    ? 'Current'
                    : isInspectedVisited
                      ? 'Cleared'
                      : isInspectedLocked
                        ? 'Forsaken'
                        : 'Ahead';
                const footerCue = isInspectedReachable
                  ? 'Select Node to Advance'
                  : isInspectedCurrent
                    ? 'Your Pawn Rests Here'
                    : isInspectedVisited
                      ? 'Already Traversed'
                      : isInspectedLocked
                        ? 'Route Sealed Behind You'
                        : 'Further Along the Trail';

                return (
                  <>
                    <div className="shrink-0 flex items-center justify-center gap-2 pt-1.5 pb-2 px-1">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c89e5a]/55" />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rotate-45 ${
                            isInspectedReachable
                              ? isDangerTone
                                ? 'bg-[#e35746] shadow-[0_0_6px_rgba(227,87,70,0.9)]'
                                : 'bg-[#e8be72] shadow-[0_0_6px_rgba(232,190,114,0.85)]'
                              : 'bg-[#b79258]/60'
                          }`}
                        />
                        <span className="text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.26em] text-[#ecd7b2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)]">
                          {statusLabel}
                        </span>
                        {inspectedMeta && (
                          <>
                            <span className="text-[#9e7740]/70 text-[10.5px] select-none">|</span>
                            <span
                              key={`tag-${inspectedNode?.id || 'none'}`}
                              style={{ animation: 'mapOmenReveal 200ms ease-out both' }}
                              className={`text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)] ${
                                isDangerTone ? 'text-[#f29b8e]' : 'text-[#d9b26e]'
                              }`}
                            >
                              {inspectedMeta.tag}
                            </span>
                          </>
                        )}
                      </div>
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#c89e5a]/55" />
                    </div>

                    {inspectedNode && inspectedMeta && (
                      <div
                        key={inspectedNode.id}
                        style={{ animation: 'mapOmenReveal 220ms ease-out both' }}
                        className="flex-1 min-h-0 flex flex-col items-center justify-between text-center px-1.5 pt-1 pb-1"
                      >
                        {/* Grounded Recessed Velvet Reliquary Medallion for the Figurine */}
                        <div className="relative my-auto flex flex-col items-center">
                          <div className="relative mb-2 shrink-0 w-[90px] h-[90px] lg:w-[100px] lg:h-[100px] rounded-full flex items-center justify-center">
                            {/* Concave dark silk niche pressed into the crimson banner */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full"
                              style={{
                                background: isDangerTone
                                  ? 'radial-gradient(circle at 50% 42%, rgba(76,14,14,0.62) 0%, rgba(16,4,5,0.86) 68%, rgba(7,2,3,0.94) 100%)'
                                  : 'radial-gradient(circle at 50% 42%, rgba(56,34,18,0.46) 0%, rgba(14,5,6,0.85) 68%, rgba(7,2,3,0.93) 100%)',
                                boxShadow: isDangerTone
                                  ? 'inset 0 4px 16px rgba(0,0,0,0.92), 0 0 0 1px rgba(212,118,96,0.34), 0 0 22px rgba(185,34,26,0.22)'
                                  : 'inset 0 4px 16px rgba(0,0,0,0.92), 0 0 0 1px rgba(212,174,108,0.34), 0 0 18px rgba(0,0,0,0.45)',
                              }}
                            />
                            {/* Inner recessed stitched brass ring */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-[5px] rounded-full border border-dashed"
                              style={{
                                borderColor: isDangerTone
                                  ? 'rgba(224,116,96,0.34)'
                                  : 'rgba(218,178,108,0.32)',
                              }}
                            />
                            {/* Cardinal Stitch Rivets (N / E / S / W) */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-[2.5px] left-1/2 -translate-x-1/2 w-[5px] h-[5px] rotate-45 bg-[#dfba74]/85 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-[2.5px] left-1/2 -translate-x-1/2 w-[5px] h-[5px] rotate-45 bg-[#dfba74]/85 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 -left-[2.5px] -translate-y-1/2 w-[5px] h-[5px] rotate-45 bg-[#dfba74]/75 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 -right-[2.5px] -translate-y-1/2 w-[5px] h-[5px] rotate-45 bg-[#dfba74]/75 shadow-[0_0_4px_rgba(0,0,0,0.95)]"
                            />
                            {/* Grounded Plinth Cast Shadow Inside Niche */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-[18px] left-1/2 -translate-x-1/2 w-14 h-3 rounded-full bg-black/85 blur-[3px]"
                            />

                            {/* Carved Tabletop Figurine Hero */}
                            <div
                              className={`relative flex items-center justify-center ${
                                inspectedMeta.tone === 'boss'
                                  ? 'drop-shadow-[0_6px_8px_rgba(0,0,0,0.96)] drop-shadow-[0_0_12px_rgba(214,48,36,0.68)]'
                                  : inspectedMeta.tone === 'combat'
                                    ? 'drop-shadow-[0_6px_8px_rgba(0,0,0,0.96)] drop-shadow-[0_0_10px_rgba(205,46,32,0.58)]'
                                    : 'drop-shadow-[0_6px_8px_rgba(0,0,0,0.96)] drop-shadow-[0_0_9px_rgba(226,190,128,0.45)]'
                              }`}
                            >
                              <MapFigurineToken
                                kind={
                                  isNodeObscured(inspectedNode)
                                    ? 'obscured'
                                    : inspectedNode.id === mapData.currentNodeId
                                      ? 'player'
                                      : inspectedNode.type === 'boss'
                                        ? resolveBossFigurineKind(inspectedNode.bossType ?? mapData.bossType)
                                        : inspectedNode.type
                                }
                                className={
                                  inspectedNode.type === 'boss'
                                    ? 'w-[58px] h-[72px] -translate-y-0.5'
                                    : 'w-[50px] h-[62px] -translate-y-0.5'
                                }
                              />
                            </div>
                          </div>

                          {/* Sculpted Metallic-Parchment Cinzel Title */}
                          <h2
                            className={`h-[44px] w-full flex items-center justify-center shrink-0 text-base lg:text-[19px] font-['Cinzel',_serif] font-black uppercase tracking-[0.16em] leading-tight bg-clip-text text-transparent ${
                              isDangerTone
                                ? 'bg-gradient-to-b from-[#fff2ee] via-[#f7c8bd] to-[#c96e5d]'
                                : 'bg-gradient-to-b from-[#fff7e4] via-[#f2dca8] to-[#bc9252]'
                            }`}
                            style={{
                              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.96))',
                            }}
                          >
                            {inspectedMeta.title}
                          </h2>

                          {/* Minimal Forged-Brass Tapered Divider */}
                          <div className="flex items-center justify-center gap-2 w-32 my-1.5 shrink-0" aria-hidden="true">
                            <span
                              className="h-px flex-1"
                              style={{
                                background: isDangerTone
                                  ? 'linear-gradient(90deg, transparent 0%, rgba(214,96,80,0.72) 100%)'
                                  : 'linear-gradient(90deg, transparent 0%, rgba(212,172,104,0.7) 100%)',
                              }}
                            />
                            <span
                              className="w-1.5 h-1.5 rotate-45 shrink-0"
                              style={{
                                background: isDangerTone ? '#e06e5c' : '#e0b872',
                                boxShadow: '0 0 6px rgba(0,0,0,0.9)',
                              }}
                            />
                            <span
                              className="h-px flex-1"
                              style={{
                                background: isDangerTone
                                  ? 'linear-gradient(270deg, transparent 0%, rgba(214,96,80,0.72) 100%)'
                                  : 'linear-gradient(270deg, transparent 0%, rgba(212,172,104,0.7) 100%)',
                              }}
                            />
                          </div>

                          {/* Clean Editorial Description */}
                          <p className="w-full max-w-[244px] h-[54px] shrink-0 overflow-hidden flex items-start justify-center text-center text-[11.5px] lg:text-[12.5px] font-['Cinzel',_serif] italic tracking-[0.03em] text-[#f3e6cf]/95 leading-[1.45] px-1 drop-shadow-[0_1px_5px_rgba(0,0,0,0.96)]">
                            {inspectedMeta.desc}
                          </p>
                        </div>

                        {/* Engraved Contextual Footer Cue */}
                        <div className="shrink-0 w-full pt-2 mt-1 border-t border-[#c99e5a]/20 flex items-center justify-center">
                          <span
                            className={`text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)] ${
                              isInspectedReachable
                                ? isDangerTone
                                  ? 'text-[#f7aea1]'
                                  : 'text-[#f3d499]'
                                : 'text-[#cbb593]/72'
                            }`}
                          >
                            {footerCue}
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            </div>
            </div>
          </div>

          {/* Expedition Status & Act Boss Telemetry — Hanging Ritual Cloth Banner */}
          <div className="relative shrink-0 flex flex-col">
            {renderOrnateRod()}

            <div
              className="lite-still relative z-10 -mt-1.5 will-change-transform"
              style={{
                transformOrigin: 'top center',
                animation: mapSwayAnim.replace(' infinite', ' -4.7s infinite'),
                animationDelay: '-1.8s',
              }}
            >
            <div className={`relative px-5 ${isAct4Burned ? 'pt-2.5 pb-7' : 'pt-3 pb-6'}`}>
              {/* Static Cloth Backdrop (GPU-cached layer, zero animated children inside SVG displacement filter) */}
              <div
                className="lite-plain pointer-events-none absolute inset-0 shadow-[inset_0_10px_22px_rgba(0,0,0,0.72)] overflow-hidden"
                style={{
                  transform: 'translateZ(0)',
                  isolation: 'isolate',
                  filter: isAct4Burned ? undefined : 'url(#map-cloth-wave)',
                  background: bannerBg,
                  clipPath: isAct4Burned ? burnedClipShort : frayedClip,
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-65 mix-blend-multiply"
                  style={{
                    backgroundImage: `url("${import.meta.env.BASE_URL || './'}assets/text/cloth.jpg")`,
                    backgroundSize: '170px 170px',
                    backgroundRepeat: 'repeat',
                  }}
                />

                {!isAct4Burned && (
                  <div
                    className={`pointer-events-none absolute bottom-0 inset-x-0 h-5 opacity-80 lite-still banner-hem banner-hem-s${mapStage}`}
                    style={{
                      backgroundImage: frayThreadsBg,
                      maskImage: 'linear-gradient(to bottom, transparent 0%, black 45%, black 100%)',
                      WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 45%, black 100%)',
                    }}
                  />
                )}
                <div className="pointer-events-none absolute bottom-0 inset-x-0 h-9 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
                {renderAct4Rim('short')}{renderAct4Char()}
              </div>
              {/* Seamless Downward Wind Sheen (Acts 1-3; skipped on charred Act 4 cloth) */}
              {!isAct4Burned && (
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: frayedClip }}
                >
                  <div
                    className="lite-still pointer-events-none absolute -top-[180px] inset-x-0 bottom-0 will-change-transform"
                    style={{
                      opacity: mapRippleOpacity,
                      backgroundImage:
                        'repeating-linear-gradient(180deg, transparent 0px, rgba(255,220,185,0.22) 38px, transparent 84px, rgba(0,0,0,0.22) 132px, transparent 180px)',
                      backgroundSize: '100% 180px',
                      animation: mapRippleAnim,
                      animationDelay: '-1.1s',
                    }}
                  />
                </div>
              )}
              {renderAct4Cinders()}

            <div className="relative z-10">
              {/* Stitched Cloth Inner Hem (CSS-native, never warps) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-2 -top-1 bottom-0 border border-dashed border-[#d9b26e]/24 rounded-[1px]"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 0%, black 66%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 66%, transparent 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.42)',
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -left-1 w-2.5 h-2.5 border-t border-l border-[#d8b06c]/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -right-1 w-2.5 h-2.5 border-t border-r border-[#d8b06c]/55"
              />

              {/* Act Boss Crest: figurine niche beside eyebrow, name and epithet, then the boss's omen */}
              <div className="flex flex-col pt-1 pb-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className="relative shrink-0 w-[58px] h-[58px] rounded-full flex items-center justify-center"
                    style={{
                      background: 'radial-gradient(circle at 50% 40%, rgba(176,112,74,0.55) 0%, rgba(84,22,20,0.82) 52%, rgba(20,5,6,0.92) 100%)',
                      boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.9), 0 1px 0 rgba(226,190,128,0.18)',
                    }}
                  >
                    <span aria-hidden="true" className="pointer-events-none absolute inset-[4px] rounded-full border border-dashed border-[#d9b26e]/35" />
                    <span className="relative drop-shadow-[0_4px_6px_rgba(0,0,0,0.96)] drop-shadow-[0_0_7px_rgba(255,214,160,0.55)]">
                      <MapFigurineToken kind={resolveBossFigurineKind(mapData.bossType)} className="w-[36px] h-[45px]" />
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col items-start text-left">
                    <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.3em] text-[#dec089] drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)] whitespace-nowrap">
                      Act Boss
                    </span>
                    <span
                      className="max-w-full truncate font-['Cinzel',_serif] font-black text-[17px] lg:text-[19px] uppercase tracking-[0.14em] leading-tight bg-gradient-to-b from-[#fff2ee] via-[#f7c8bd] to-[#c96a58] bg-clip-text text-transparent"
                      style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.96)) drop-shadow(0 0 10px rgba(185,28,28,0.42))' }}
                    >
                      {bossMeta.name}
                    </span>
                    <span className="max-w-full truncate text-[10.5px] font-['Cinzel',_serif] italic tracking-[0.06em] text-[#e9c9a8]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)]">
                      {bossMeta.title}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-center text-[11px] leading-snug font-['Cinzel',_serif] italic text-[#f1dcc0]/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)]">
                  {bossMeta.desc}
                </p>
              </div>

              {/* Recessed 3-Column Carved War-Ledger Strip (Deck | Blood | Bones) */}
              <div
                className="relative grid grid-cols-3 items-stretch text-center py-2.5 px-1 mb-2.5 rounded-[2px] border-y border-[#c9a05c]/32"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(11,4,5,0.56) 0%, rgba(16,5,6,0.42) 55%, rgba(8,3,4,0.58) 100%)',
                  boxShadow: 'inset 0 2px 12px rgba(0,0,0,0.72), 0 1px 0 rgba(0,0,0,0.45)',
                }}
              >
                {/* Vertical etched hairlines between the 3 columns */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 bottom-2 left-1/3 w-px bg-gradient-to-b from-transparent via-[#c9a05c]/38 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 bottom-2 left-2/3 w-px bg-gradient-to-b from-transparent via-[#c9a05c]/38 to-transparent"
                />

                {/* Column 1: Deck (solid fanned woodcut tarot cards) */}
                <div className="flex flex-col items-center justify-center px-1">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#dfc088] mb-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" aria-hidden="true">
                    <rect x="4" y="4.5" width="9.5" height="14" rx="1.2" transform="rotate(-11 8.5 11.5)" fill="currentColor" opacity="0.45" />
                    <rect x="9.5" y="4.5" width="9.5" height="14" rx="1.2" transform="rotate(7 14 11.5)" fill="currentColor" />
                    <polygon points="14.3,9.2 15.9,11.5 14.3,13.8 12.7,11.5" fill="#2a0a0c" />
                  </svg>
                  <span
                    className="font-['Cinzel',_serif] font-black text-[19px] leading-none bg-gradient-to-b from-[#fff5df] via-[#f0d8a8] to-[#b88f52] bg-clip-text text-transparent"
                    style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.96))' }}
                  >
                    {deckSize}
                  </span>
                  <span className="mt-1 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] text-[#cbb38d]/90">
                    Deck
                  </span>
                </div>

                {/* Column 2: Overkill Blood (sculpted crimson drop with glint) */}
                <div className="flex flex-col items-center justify-center px-1">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 mb-1 drop-shadow-[0_1px_4px_rgba(185,28,28,0.85)]" aria-hidden="true">
                    <path
                      d="M12 2.5C12 2.5 5.6 10 5.6 14.4a6.4 6.4 0 0 0 12.8 0C18.4 10 12 2.5 12 2.5Z"
                      fill="#dc4b3e"
                    />
                    <path
                      d="M9.6 13.6c-.4 1.6.1 3.1 1.2 4.1-.9-.3-1.8-1.4-1.8-3 0-.8.2-1.5.6-2.1Z"
                      fill="#ffd6ce"
                      opacity="0.72"
                    />
                  </svg>
                  <span
                    className="font-['Cinzel',_serif] font-black text-[19px] leading-none bg-gradient-to-b from-[#ffe9e3] via-[#f6aba0] to-[#c95346] bg-clip-text text-transparent"
                    style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.96))' }}
                  >
                    {overkillBlood}
                    <span className="text-[11px] ml-0.5 font-bold tracking-normal">oz</span>
                  </span>
                  <span className="mt-1 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] text-[#cbb38d]/90">
                    Blood
                  </span>
                </div>

                {/* Column 3: Woven Effigy (stitched poppet; head over crest, or Unstitched) */}
                <div className="flex flex-col items-center justify-center px-1 min-w-0">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#ede0c8] mb-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" fill="currentColor" aria-hidden="true">
                    <circle cx="12" cy="5.6" r="3.4" />
                    <path d="M8.4 9.6h7.2l3.6 3.2-1.4 1.6-2.2-1.7.6 8.3h-2.6L12 16l-1.6 5h-2.6l.6-8.3-2.2 1.7-1.4-1.6Z" />
                    <path d="M10.2 12.4l3.6 3.2M13.8 12.4l-3.6 3.2" stroke="#2a0a0c" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                  {activeTotem?.head && activeTotem?.body ? (
                    <span
                      className="flex flex-col items-center w-full min-w-0 font-['Cinzel',_serif] font-bold text-[9.5px] leading-[10px] uppercase tracking-[0.06em] text-[#f8e1b4] drop-shadow-[0_1px_4px_rgba(0,0,0,0.96)]"
                      title={`${activeTotem.head} · ${getSigilDisplayName(activeTotem.body)}`}
                    >
                      <span className="block max-w-full truncate">{activeTotem.head}</span>
                      <span className="block max-w-full truncate text-[#f6aba0]">{getSigilDisplayName(activeTotem.body)}</span>
                    </span>
                  ) : (
                    <span className="h-5 flex items-center font-['Cinzel',_serif] italic text-[10.5px] leading-none text-[#cbb593]/70 tracking-[0.04em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                      Unstitched
                    </span>
                  )}
                  <span className="mt-1 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] text-[#cbb38d]/90">
                    Effigy
                  </span>
                </div>
              </div>
            </div>
          </div>
          </div>
          </div>
        </div>
          );
        })()}
      </div>

    </div>
  );
};

export default SlabMapScreen;
