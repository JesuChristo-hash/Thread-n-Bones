import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  EVENT_CARD_POOL,
  RARE_CARD_POOL,
  SIGIL_MAPPING,
  getCardArtUrl,
  getCardDisplayName,
  getCardTribeLabel,
} from '../data/gameData';
import type { CardDef } from '../data/gameData';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  SANDBOX_DUNGEON,
  getPostBossDungeon,
  generateProceduralDungeon,
  type DungeonBiome,
  type DungeonLayout,
  type DungeonMode,
  type DungeonShrine,
} from '../data/dungeonLayouts';
import type { ActBossType } from '../data/mapGenerator';

export interface FirstPersonTestScreenProps {
  onExit: () => void;
  mode?: DungeonMode;
  bossKey?: ActBossType;
  seedKey?: string;
  act?: number;
  masterDeck?: CardDef[];
  onSwapDeckCard?: (deckIndex: number, offeredCard: CardDef) => void;
  onGrantStartingBones?: (amount: number) => void;
  onBestowRandomSigil?: (deckIndex: number, sigil: string) => void;
}

const DIR_VECTORS = [
  { dx: 0, dy: -1, angle: -Math.PI / 2, label: 'N', glyph: '▲' },
  { dx: 1, dy: 0, angle: 0, label: 'E', glyph: '▶' },
  { dx: 0, dy: 1, angle: Math.PI / 2, label: 'S', glyph: '▼' },
  { dx: -1, dy: 0, angle: Math.PI, label: 'W', glyph: '◀' },
] as const;

interface DungeonEntity {
  id: string;
  x: number;
  y: number;
  card: CardDef;
  featured?: boolean;
}

interface BiomeVisualConfig {
  id: string;
  label: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  wallHeightScale: number; // 1.0 = full ceiling-to-floor walls; 0.46 = low cemetery walls under open sky
  openSky: boolean;
  voidColor: string;
  wallRgb: [number, number, number];
  sideRgb: [number, number, number];
  trimHex: string;
  floorTop: string;
  floorBottom: string;
  ceilTop: string;
  ceilBottom: string;
  accentHex: string;
  accentSoft: string;
  portalCore: string;
  portalStroke: string;
  portalGlowRgb: string;
  flameRgb: string;
}

const BIOME_CONFIGS: Record<Exclude<DungeonBiome, 'SANCTUM'>, BiomeVisualConfig> = {
  CRYPT: {
    id: 'biome-crypt',
    label: 'ACT I · BURIAL CRYPT',
    biome: 'CRYPT',
    isBossSanctum: false,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#09090b',
    wallRgb: [192, 196, 204],
    sideRgb: [144, 148, 156],
    trimHex: '#d4d4d8',
    floorTop: '#16171a',
    floorBottom: '#42454c',
    ceilTop: '#2d3036',
    ceilBottom: '#121316',
    accentHex: '#e4e4e7',
    accentSoft: '#71717a',
    portalCore: 'rgba(228, 228, 231, 0.62)',
    portalStroke: '#e4e4e7',
    portalGlowRgb: '212, 212, 216',
    flameRgb: '244, 215, 139',
  },
  FOREST: {
    id: 'biome-forest',
    label: 'ACT II · DARK WOODLAND THICKET',
    biome: 'FOREST',
    isBossSanctum: false,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#040a07',
    wallRgb: [96, 132, 108],
    sideRgb: [68, 98, 78],
    trimHex: '#6ee7b7',
    floorTop: '#0b1610',
    floorBottom: '#263b2d',
    ceilTop: '#132419',
    ceilBottom: '#08110c',
    accentHex: '#6ee7b7',
    accentSoft: '#2f6f58',
    portalCore: 'rgba(167, 243, 208, 0.62)',
    portalStroke: '#34d399',
    portalGlowRgb: '52, 211, 153',
    flameRgb: '110, 231, 183',
  },
  CEMETERY: {
    id: 'biome-cemetery',
    label: 'ACT III · LOW-WALLED CEMETERY',
    biome: 'CEMETERY',
    isBossSanctum: false,
    wallHeightScale: 0.45,
    openSky: true,
    voidColor: '#07090f',
    wallRgb: [148, 158, 174],
    sideRgb: [110, 120, 136],
    trimHex: '#cbd5e1',
    floorTop: '#121722',
    floorBottom: '#2e3849',
    ceilTop: '#070b14',
    ceilBottom: '#1a2438',
    accentHex: '#e2e8f0',
    accentSoft: '#64748b',
    portalCore: 'rgba(226, 232, 240, 0.68)',
    portalStroke: '#cbd5e1',
    portalGlowRgb: '148, 163, 184',
    flameRgb: '186, 230, 253',
  },
  FLESH: {
    id: 'biome-flesh',
    label: 'ACT IV · VISCERAL OTHERWORLD',
    biome: 'FLESH',
    isBossSanctum: false,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#0d0304',
    wallRgb: [182, 74, 84],
    sideRgb: [134, 48, 56],
    trimHex: '#fda4af',
    floorTop: '#1c0709',
    floorBottom: '#4a181e',
    ceilTop: '#330d12',
    ceilBottom: '#140507',
    accentHex: '#fda4af',
    accentSoft: '#9f1239',
    portalCore: 'rgba(254, 205, 211, 0.68)',
    portalStroke: '#fb7185',
    portalGlowRgb: '244, 63, 94',
    flameRgb: '251, 113, 133',
  },
};

const BOSS_SANCTUM_CONFIGS: Record<'The Weaver' | 'Zealot' | 'The Begotten', BiomeVisualConfig> = {
  'The Weaver': {
    id: 'sanctum-weaver',
    label: 'SANCTUM RELIQUARY · THE WEAVER',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#0b0804',
    wallRgb: [206, 180, 132],
    sideRgb: [160, 136, 94],
    trimHex: '#f4d58d',
    floorTop: '#17120a',
    floorBottom: '#473b26',
    ceilTop: '#332919',
    ceilBottom: '#130e08',
    accentHex: '#f4d58d',
    accentSoft: '#9c7838',
    portalCore: 'rgba(254, 243, 199, 0.72)',
    portalStroke: '#f59e0b',
    portalGlowRgb: '245, 185, 66',
    flameRgb: '252, 211, 77',
  },
  Zealot: {
    id: 'sanctum-zealot',
    label: 'SANCTUM RELIQUARY · THE ZEALOT',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#0c0405',
    wallRgb: [200, 138, 144],
    sideRgb: [154, 102, 108],
    trimHex: '#fca5a5',
    floorTop: '#180a0c',
    floorBottom: '#472629',
    ceilTop: '#331a1c',
    ceilBottom: '#130809',
    accentHex: '#fca5a5',
    accentSoft: '#991b1b',
    portalCore: 'rgba(254, 226, 226, 0.72)',
    portalStroke: '#ef4444',
    portalGlowRgb: '239, 68, 68',
    flameRgb: '248, 113, 113',
  },
  'The Begotten': {
    id: 'sanctum-begotten',
    label: 'SANCTUM RELIQUARY · THE BEGOTTEN',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.0,
    openSky: false,
    voidColor: '#040b08',
    wallRgb: [138, 198, 172],
    sideRgb: [100, 152, 130],
    trimHex: '#6ee7b7',
    floorTop: '#0a1812',
    floorBottom: '#264538',
    ceilTop: '#1a3027',
    ceilBottom: '#08120e',
    accentHex: '#6ee7b7',
    accentSoft: '#065f46',
    portalCore: 'rgba(209, 250, 229, 0.72)',
    portalStroke: '#10b981',
    portalGlowRgb: '16, 185, 129',
    flameRgb: '52, 211, 153',
  },
};

function resolveBiomeConfig(layout: DungeonLayout, bossKey?: ActBossType): BiomeVisualConfig {
  if (layout.mode === 'POST_BOSS' || layout.biome === 'SANCTUM') {
    const key = bossKey || layout.bossKey;
    if (key === 'Zealot' || key === 'The Begotten' || key === 'The Weaver') {
      return BOSS_SANCTUM_CONFIGS[key];
    }
    return BOSS_SANCTUM_CONFIGS['The Weaver'];
  }
  return BIOME_CONFIGS[layout.biome] || BIOME_CONFIGS.CRYPT;
}

function isGridWall(grid: number[][], x: number, y: number): boolean {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return true;
  return grid[y][x] === 1;
}

function buildEntitiesForLayout(layout: DungeonLayout, act = 1): DungeonEntity[] {
  if (!layout.entitySlots || layout.entitySlots.length === 0) return [];
  const standardPool = EVENT_CARD_POOL.filter((c) => c && !(c as any).isTerrain && c.name);
  const rarePool = RARE_CARD_POOL.filter((c) => c && !(c as any).isTerrain && c.name);
  const shuffledStd = [...standardPool].sort(() => Math.random() - 0.5);
  const shuffledRare = [...rarePool].sort(() => Math.random() - 0.5);
  const rareChance = act >= 4 ? 0.55 : act === 3 ? 0.35 : act === 2 ? 0.2 : 0.12;

  const pickedNames = new Set<string>();
  return layout.entitySlots.map((slot, idx) => {
    const wantRare = Boolean(slot.featured) && Math.random() < rareChance && shuffledRare.length > 0;
    const source = wantRare ? shuffledRare : shuffledStd;
    const card = source.find((c) => !pickedNames.has(c.name)) || source[idx % source.length];
    pickedNames.add(card.name);
    return {
      id: `fp-ent-${idx}-${Date.now()}`,
      x: slot.x,
      y: slot.y,
      card,
      featured: slot.featured,
    };
  });
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const BESTOWABLE_SIGILS = Object.keys(SIGIL_MAPPING).filter(
  (s) => s !== 'Amorphous' && s !== 'Demon Spawn'
);

export default function FirstPersonTestScreen({
  onExit,
  mode = 'SANDBOX',
  bossKey,
  seedKey,
  act = 1,
  masterDeck = [],
  onSwapDeckCard,
  onGrantStartingBones,
  onBestowRandomSigil,
}: FirstPersonTestScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteCacheRef = useRef(new Map<string, HTMLImageElement>());

  const layout = React.useMemo<DungeonLayout>(() => {
    if (mode === 'POST_BOSS') return getPostBossDungeon(bossKey || 'Zealot');
    if (mode === 'NODE_MAZE') return generateProceduralDungeon(seedKey || `act-${act}-maze`, act);
    return SANDBOX_DUNGEON;
  }, [mode, bossKey, seedKey, act]);

  const theme = React.useMemo(
    () => resolveBiomeConfig(layout, bossKey),
    [layout, bossKey]
  );

  const grid = layout.grid;
  const isWall = useCallback((x: number, y: number) => isGridWall(grid, x, y), [grid]);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({ x: layout.start.x, y: layout.start.y }));
  const [dir, setDir] = useState<number>(() => layout.start.dir);
  const [entities, setEntities] = useState<DungeonEntity[]>(() => buildEntitiesForLayout(layout, layout.act || act));
  const [usedShrineIds, setUsedShrineIds] = useState<Set<string>>(() => new Set());
  const [visited, setVisited] = useState<Set<string>>(() => new Set([`${layout.start.x},${layout.start.y}`]));
  const [offeringEntity, setOfferingEntity] = useState<DungeonEntity | null>(null);
  const [activeShrine, setActiveShrine] = useState<DungeonShrine | null>(null);
  const [statusNote, setStatusNote] = useState<string>(
    mode === 'POST_BOSS'
      ? 'A QUIET SANCTUM BEYOND THE HORROR — WALK FORWARD TO ASCEND'
      : 'LANTERN LIT — EXPLORE ALCOVES & SHRINES OR ASCEND AT THE THRESHOLD'
  );
  const [bumpFlash, setBumpFlash] = useState<number>(0);

  const camRef = useRef({
    x: layout.start.x + 0.5,
    y: layout.start.y + 0.5,
    angle: DIR_VECTORS[layout.start.dir].angle,
    stepBob: 0,
    bumpOffset: 0,
    bumpDirX: 0,
    bumpDirY: 0,
    lastTick: performance.now(),
  });

  useEffect(() => {
    setPos({ x: layout.start.x, y: layout.start.y });
    setDir(layout.start.dir);
    setEntities(buildEntitiesForLayout(layout, layout.act || act));
    setUsedShrineIds(new Set());
    setVisited(new Set([`${layout.start.x},${layout.start.y}`]));
    setOfferingEntity(null);
    setActiveShrine(null);
    camRef.current.x = layout.start.x + 0.5;
    camRef.current.y = layout.start.y + 0.5;
    camRef.current.angle = DIR_VECTORS[layout.start.dir].angle;
    camRef.current.stepBob = 0;
    camRef.current.bumpOffset = 0;
    setStatusNote(
      mode === 'POST_BOSS'
        ? 'A QUIET SANCTUM BEYOND THE HORROR — WALK FORWARD TO ASCEND'
        : 'LANTERN LIT — EXPLORE ALCOVES & SHRINES OR ASCEND AT THE THRESHOLD'
    );
  }, [layout, mode, act]);

  useEffect(() => {
    for (const ent of entities) {
      const url = getCardArtUrl(ent.card);
      if (!url || spriteCacheRef.current.has(url)) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      spriteCacheRef.current.set(url, img);
    }
  }, [entities]);

  const markVisited = useCallback((x: number, y: number) => {
    setVisited((prev) => {
      const next = new Set(prev);
      next.add(`${x},${y}`);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          next.add(`${x + dx},${y + dy}`);
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    markVisited(pos.x, pos.y);
  }, [pos.x, pos.y, markVisited]);

  const activateShrine = useCallback(
    (shrine: DungeonShrine) => {
      if (usedShrineIds.has(shrine.id)) {
        setStatusNote('THIS SHRINE HAS ALREADY BEEN SPENT.');
        return;
      }
      if (shrine.kind === 'WAYFINDER_BRAZIER') {
        // Reveal the entire dungeon automap
        const allCells = new Set<string>();
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[0].length; x++) {
            allCells.add(`${x},${y}`);
          }
        }
        setVisited(allCells);
        setUsedShrineIds((prev) => new Set(prev).add(shrine.id));
        setStatusNote('WAYFINDER BRAZIER LIT — ENTIRE THRESHOLD REVEALED ON AUTOMAP');
        try {
          playSound('victory');
        } catch {}
      } else {
        setActiveShrine(shrine);
        setStatusNote('BONE ALTAR — CHOOSE A BLESSING');
        try {
          playSound('draw');
        } catch {}
      }
    },
    [grid, usedShrineIds]
  );

  const moveRelative = useCallback(
    (forwardDelta: number, strafeDelta: number) => {
      if (offeringEntity || activeShrine) return;
      const fwd = DIR_VECTORS[dir];
      const right = DIR_VECTORS[(dir + 1) % 4];
      const stepDx = fwd.dx * forwardDelta + right.dx * strafeDelta;
      const stepDy = fwd.dy * forwardDelta + right.dy * strafeDelta;
      const nx = pos.x + stepDx;
      const ny = pos.y + stepDy;

      if (isWall(nx, ny)) {
        camRef.current.bumpOffset = 1;
        camRef.current.bumpDirX = stepDx;
        camRef.current.bumpDirY = stepDy;
        setBumpFlash((n) => n + 1);
        setStatusNote('BLOCKED BY PERIMETER');
        try {
          playSound('hit');
        } catch {}
        return;
      }

      const steppedEnt = entities.find((e) => e.x === nx && e.y === ny);
      if (steppedEnt) {
        camRef.current.bumpOffset = 0.55;
        camRef.current.bumpDirX = stepDx;
        camRef.current.bumpDirY = stepDy;
        setOfferingEntity(steppedEnt);
        setStatusNote(`VESSEL OFFERING: ${getCardDisplayName(steppedEnt.card.name).toUpperCase()}`);
        try {
          playSound('draw');
        } catch {}
        return;
      }

      const steppedShrine = (layout.shrines || []).find((s) => s.x === nx && s.y === ny);
      if (steppedShrine && !usedShrineIds.has(steppedShrine.id)) {
        camRef.current.bumpOffset = 0.45;
        camRef.current.bumpDirX = stepDx;
        camRef.current.bumpDirY = stepDy;
        activateShrine(steppedShrine);
        return;
      }

      camRef.current.stepBob = 1;
      setPos({ x: nx, y: ny });
      try {
        ChiptuneAudio.playWoodTick(0.84 + Math.random() * 0.14);
      } catch {}

      if (nx === layout.exit.x && ny === layout.exit.y) {
        try {
          playSound('draw');
        } catch {}
        setStatusNote(layout.exit.label);
        setTimeout(() => onExit(), 240);
        return;
      }

      const inscription = layout.inscriptions.find((ins) => ins.x === nx && ins.y === ny);
      const ahead = DIR_VECTORS[dir];
      const frontEnt = entities.find((e) => e.x === nx + ahead.dx && e.y === ny + ahead.dy);
      const frontShrine = (layout.shrines || []).find((s) => s.x === nx + ahead.dx && s.y === ny + ahead.dy);
      if (inscription) {
        setStatusNote(inscription.text);
      } else if (nx + ahead.dx === layout.exit.x && ny + ahead.dy === layout.exit.y) {
        setStatusNote(`${layout.exit.label} — STEP FORWARD TO PASS`);
      } else if (frontEnt) {
        setStatusNote(`APPARITION AHEAD: ${getCardDisplayName(frontEnt.card.name).toUpperCase()} [SPACE TO COMMUNE]`);
      } else if (frontShrine && !usedShrineIds.has(frontShrine.id)) {
        setStatusNote(
          frontShrine.kind === 'WAYFINDER_BRAZIER'
            ? 'WAYFINDER BRAZIER AHEAD [SPACE TO IGNITE]'
            : 'BONE ALTAR AHEAD [SPACE TO COMMUNE]'
        );
      } else {
        setStatusNote(`SECTOR (${nx}, ${ny}) · FACING ${DIR_VECTORS[dir].label}`);
      }
    },
    [dir, pos.x, pos.y, entities, isWall, layout, onExit, offeringEntity, activeShrine, usedShrineIds, activateShrine]
  );

  const turnBy = useCallback(
    (delta: number) => {
      if (offeringEntity || activeShrine) return;
      setDir((prev) => (prev + delta + 4) % 4);
      try {
        ChiptuneAudio.playWoodTick(1.1);
      } catch {}
    },
    [offeringEntity, activeShrine]
  );

  const reseedEntities = useCallback(() => {
    setEntities(buildEntitiesForLayout(layout, layout.act || act));
    setStatusNote('NEW SPECIMENS CONJURED IN THE CORRIDORS');
    try {
      playSound('draw');
    } catch {}
  }, [layout, act]);

  const aheadVec = DIR_VECTORS[dir];
  const adjacentCreature = entities.find(
    (e) => e.x === pos.x + aheadVec.dx && e.y === pos.y + aheadVec.dy
  );
  const adjacentShrine = (layout.shrines || []).find(
    (s) => s.x === pos.x + aheadVec.dx && s.y === pos.y + aheadVec.dy && !usedShrineIds.has(s.id)
  );

  const handleConfirmSwap = (deckIndex: number) => {
    if (!offeringEntity) return;
    const offered = offeringEntity.card;
    const replaced = masterDeck[deckIndex];
    onSwapDeckCard?.(deckIndex, offered);
    setEntities((prev) => prev.filter((e) => e.id !== offeringEntity.id));
    setOfferingEntity(null);
    setStatusNote(
      replaced
        ? `BOUND ${getCardDisplayName(offered.name).toUpperCase()} IN PLACE OF ${getCardDisplayName(replaced.name).toUpperCase()}`
        : `BOUND ${getCardDisplayName(offered.name).toUpperCase()} TO YOUR DECK`
    );
    try {
      playSound('victory');
    } catch {}
  };

  const handleGrantBones = () => {
    if (!activeShrine) return;
    onGrantStartingBones?.(2);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    setStatusNote('ALTAR APPEASED — +2 STARTING BONES FOR YOUR NEXT DUEL');
    try {
      playSound('victory');
    } catch {}
  };

  const handleBestowSigilOnCard = (deckIndex: number) => {
    if (!activeShrine) return;
    const target = masterDeck[deckIndex];
    if (!target) return;
    const available = BESTOWABLE_SIGILS.filter((s) => !(target.sigils || []).includes(s));
    const chosen = available[Math.floor(Math.random() * available.length)] || 'Unkillable';
    onBestowRandomSigil?.(deckIndex, chosen);
    setUsedShrineIds((prev) => new Set(prev).add(activeShrine.id));
    setActiveShrine(null);
    setStatusNote(`CARVED [${chosen.toUpperCase()}] ONTO ${getCardDisplayName(target.name).toUpperCase()}`);
    try {
      playSound('victory');
    } catch {}
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (offeringEntity) {
          e.preventDefault();
          e.stopPropagation();
          setOfferingEntity(null);
          return;
        }
        if (activeShrine) {
          e.preventDefault();
          e.stopPropagation();
          setActiveShrine(null);
          return;
        }
        return;
      }
      if (offeringEntity || activeShrine) return;

      if (k === ' ' || k === 'enter') {
        if (adjacentCreature) {
          e.preventDefault();
          setOfferingEntity(adjacentCreature);
          try {
            playSound('draw');
          } catch {}
          return;
        }
        if (adjacentShrine) {
          e.preventDefault();
          activateShrine(adjacentShrine);
          return;
        }
      }

      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveRelative(1, 0);
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveRelative(-1, 0);
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        turnBy(-1);
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        turnBy(1);
      } else if (k === 'q') {
        e.preventDefault();
        moveRelative(0, -1);
      } else if (k === 'e') {
        e.preventDefault();
        moveRelative(0, 1);
      } else if (k === 'r' && mode === 'SANDBOX') {
        e.preventDefault();
        reseedEntities();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    moveRelative,
    turnBy,
    reseedEntities,
    onExit,
    offeringEntity,
    activeShrine,
    adjacentCreature,
    adjacentShrine,
    activateShrine,
    mode,
  ]);

  const renderStateRef = useRef({ pos, dir, entities, grid, layout, theme, usedShrineIds });
  renderStateRef.current = { pos, dir, entities, grid, layout, theme, usedShrineIds };

  // Smooth 60fps Biome-Aware 2.5D Raycaster
  useEffect(() => {
    let rafId = 0;
    const zBuffer = new Float32Array(320);
    camRef.current.lastTick = performance.now();

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        pos: curPos,
        dir: curDir,
        entities: curEntities,
        grid: curGrid,
        layout: curLayout,
        theme: curTheme,
        usedShrineIds: curUsedShrines,
      } = renderStateRef.current;

      const dt = Math.min(0.05, Math.max(0.001, (now - camRef.current.lastTick) / 1000));
      camRef.current.lastTick = now;

      const targetX = curPos.x + 0.5;
      const targetY = curPos.y + 0.5;
      const targetAngle = DIR_VECTORS[curDir].angle;
      const angleDiff = normalizeAngleDiff(targetAngle, camRef.current.angle);

      const posLerp = Math.abs(angleDiff) > 0.12 ? 1 - Math.pow(0.000001, dt) : 1 - Math.pow(0.00006, dt);
      const rotLerp = 1 - Math.pow(0.00003, dt);

      camRef.current.x += (targetX - camRef.current.x) * posLerp;
      camRef.current.y += (targetY - camRef.current.y) * posLerp;
      camRef.current.angle += angleDiff * rotLerp;

      const pad = 0.36;
      const cellX = curPos.x;
      const cellY = curPos.y;
      if (curGrid[cellY]?.[cellX - 1] === 1 && camRef.current.x < cellX + pad) camRef.current.x = cellX + pad;
      if (curGrid[cellY]?.[cellX + 1] === 1 && camRef.current.x > cellX + 1 - pad) camRef.current.x = cellX + 1 - pad;
      if (curGrid[cellY - 1]?.[cellX] === 1 && camRef.current.y < cellY + pad) camRef.current.y = cellY + pad;
      if (curGrid[cellY + 1]?.[cellX] === 1 && camRef.current.y > cellY + 1 - pad) camRef.current.y = cellY + 1 - pad;

      camRef.current.stepBob *= Math.pow(0.0004, dt);
      if (camRef.current.stepBob < 0.005) camRef.current.stepBob = 0;

      camRef.current.bumpOffset *= Math.pow(0.0008, dt);
      if (camRef.current.bumpOffset < 0.005) camRef.current.bumpOffset = 0;

      const bobY = Math.sin(camRef.current.stepBob * Math.PI) * 8;
      const bumpImpulse = Math.sin(camRef.current.bumpOffset * Math.PI) * 0.14 * camRef.current.bumpOffset;
      const camX = camRef.current.x + camRef.current.bumpDirX * bumpImpulse;
      const camY = camRef.current.y + camRef.current.bumpDirY * bumpImpulse;
      const camAngle = camRef.current.angle;

      const W = 1280;
      const H = 720;
      const halfH = H * 0.5 + bobY;
      const t = now * 0.001;

      // 1. Skybox / Ceiling & Floor
      const skyGrad = ctx.createLinearGradient(0, 0, 0, halfH);
      skyGrad.addColorStop(0, curTheme.ceilTop);
      skyGrad.addColorStop(1, curTheme.ceilBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, Math.max(0, halfH));

      // Open Stormy Night Sky & Directional Moon for Low-Walled Cemetery
      if (curTheme.openSky) {
        const moonWorldAngle = -Math.PI * 0.38; // Fixed North-Northeast sky bearing
        const moonDiff = normalizeAngleDiff(moonWorldAngle, camAngle);
        const halfFovRad = Math.atan(0.68);
        if (Math.abs(moonDiff) < halfFovRad * 1.45) {
          const moonScreenX = W * 0.5 + (Math.tan(moonDiff) / 0.68) * (W * 0.5);
          const moonScreenY = halfH * 0.32;
          const moonGlow = ctx.createRadialGradient(moonScreenX, moonScreenY, 8, moonScreenX, moonScreenY, 130);
          moonGlow.addColorStop(0, 'rgba(226, 232, 240, 0.85)');
          moonGlow.addColorStop(0.25, 'rgba(148, 163, 184, 0.28)');
          moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = moonGlow;
          ctx.beginPath();
          ctx.arc(moonScreenX, moonScreenY, 130, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.arc(moonScreenX, moonScreenY, 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // Drifting storm cloud bands anchored to camera azimuth
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        for (let c = 0; c < 4; c++) {
          const cx = (((t * (10 + c * 3) + c * 340 - camAngle * 420) % (W + 400)) + (W + 400)) % (W + 400) - 200;
          const cy = halfH * (0.20 + c * 0.14);
          ctx.fillRect(cx, cy, 240, 14 + c * 3);
        }
      }

      const floorGrad = ctx.createLinearGradient(0, halfH, 0, H);
      floorGrad.addColorStop(0, curTheme.floorTop);
      floorGrad.addColorStop(1, curTheme.floorBottom);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, Math.max(0, halfH), W, H - Math.max(0, halfH));

      // 2. 320-Column Biome DDA Raycaster
      const dirX = Math.cos(camAngle);
      const dirY = Math.sin(camAngle);
      const fovScale = 0.68;
      const planeX = -dirY * fovScale;
      const planeY = dirX * fovScale;

      const numRays = 320;
      const stripW = W / numRays;
      const mapH = curGrid.length;
      const mapW = curGrid[0].length;

      for (let i = 0; i < numRays; i++) {
        const cameraX = (2 * i) / numRays - 1;
        const rayDirX = dirX + planeX * cameraX;
        const rayDirY = dirY + planeY * cameraX;

        let mapX = Math.floor(camX);
        let mapY = Math.floor(camY);

        const deltaDistX = Math.abs(rayDirX) < 1e-6 ? 1e6 : Math.abs(1 / rayDirX);
        const deltaDistY = Math.abs(rayDirY) < 1e-6 ? 1e6 : Math.abs(1 / rayDirY);

        let stepX = 0;
        let sideDistX = 0;
        if (rayDirX < 0) {
          stepX = -1;
          sideDistX = (camX - mapX) * deltaDistX;
        } else {
          stepX = 1;
          sideDistX = (mapX + 1.0 - camX) * deltaDistX;
        }

        let stepY = 0;
        let sideDistY = 0;
        if (rayDirY < 0) {
          stepY = -1;
          sideDistY = (camY - mapY) * deltaDistY;
        } else {
          stepY = 1;
          sideDistY = (mapY + 1.0 - camY) * deltaDistY;
        }

        interface WallHit {
          perpDist: number;
          side: number;
          mapX: number;
          mapY: number;
        }
        const hits: WallHit[] = [];
        let guard = 0;
        const maxHits = curTheme.openSky ? 5 : 1;

        while (hits.length < maxHits && guard < 42) {
          guard++;
          let side = 0;
          if (sideDistX < sideDistY) {
            sideDistX += deltaDistX;
            mapX += stepX;
            side = 0;
          } else {
            sideDistY += deltaDistY;
            mapY += stepY;
            side = 1;
          }
          if (mapY < 0 || mapY >= mapH || mapX < 0 || mapX >= mapW) {
            const perpDist = Math.max(0.12, side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY);
            hits.push({ perpDist, side, mapX, mapY });
            break;
          }
          if (curGrid[mapY][mapX] === 1) {
            const perpDist = Math.max(0.12, side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY);
            hits.push({ perpDist, side, mapX, mapY });
          }
        }

        const primaryHit = hits[0] || { perpDist: 16, side: 0, mapX, mapY };
        zBuffer[i] = primaryHit.perpDist;

        // Draw hits back-to-front (single wall for standard dungeons; multi-row layered walls for low-walled cemetery)
        for (let hIdx = hits.length - 1; hIdx >= 0; hIdx--) {
          const hitInfo = hits[hIdx];
          const perpWallDist = hitInfo.perpDist;
          const side = hitInfo.side;
          const hitMapX = hitInfo.mapX;
          const hitMapY = hitInfo.mapY;

        const fullLineHeight = H / perpWallDist;
        const floorLineY = halfH + fullLineHeight * 0.5;

        // Flesh biome walls breathe subtly in height
        const fleshPulse =
          curTheme.biome === 'FLESH'
            ? 1 + Math.sin(t * 2.8 + (hitMapX + hitMapY) * 0.9) * 0.045
            : 1;
        const wallH = fullLineHeight * curTheme.wallHeightScale * fleshPulse;
        const drawStart = floorLineY - wallH;

        let wallX = side === 0 ? camY + perpWallDist * rayDirY : camX + perpWallDist * rayDirX;
        wallX -= Math.floor(wallX);

        const shadeDist = Math.max(0.48, perpWallDist);
        const distFade = Math.max(0.14, Math.min(0.96, 1.12 / (1 + shadeDist * 0.25)));
        const baseRgb = side === 1 ? curTheme.sideRgb : curTheme.wallRgb;
        const sx = i * stripW;

        if (curTheme.biome === 'FOREST') {
          // Dark Forest: world-anchored tree trunks, bark grain, mossy root flare & overhanging boughs
          const cellSeed = hitMapX * 1.9 + hitMapY * 2.7 + side * 1.1;
          const trunkWave = Math.sin(wallX * Math.PI * 3 + cellSeed);
          const isTrunk = trunkWave > -0.25;
          const barkGrain = 0.72 + 0.28 * Math.sin(wallX * 48 + cellSeed * 4);
          const mult = distFade * (isTrunk ? barkGrain : 0.28);
          ctx.fillStyle = `rgb(${Math.round(baseRgb[0] * mult)},${Math.round(baseRgb[1] * mult)},${Math.round(baseRgb[2] * mult)})`;
          ctx.fillRect(sx, drawStart, stripW + 0.6, wallH);

          // Vertical bark fissures on trunks
          if (isTrunk && perpWallDist < 9) {
            const fissure = Math.sin(wallX * 26 + cellSeed * 2);
            if (fissure > 0.84) {
              ctx.fillStyle = `rgba(4, 12, 8, ${(0.58 * distFade).toFixed(2)})`;
              ctx.fillRect(sx, drawStart, stripW + 0.6, wallH);
            }
          }

          // Mossy root base along the bottom of tree trunks
          const rootH = wallH * (0.1 + 0.04 * Math.cos(wallX * Math.PI * 6 + cellSeed));
          ctx.fillStyle = `rgba(22, 48, 34, ${(0.75 * distFade).toFixed(2)})`;
          ctx.fillRect(sx, drawStart + wallH - rootH, stripW + 0.6, rootH);

          // World-space overhanging canopy boughs (anchored to wallX + tile coords so turning never drags them)
          const boughWave =
            0.16 +
            0.07 * Math.sin(wallX * Math.PI * 4 + cellSeed) +
            0.035 * Math.cos(wallX * Math.PI * 9 - cellSeed * 1.5);
          const canopyDrop = wallH * Math.max(0.06, boughWave);
          ctx.fillStyle = `rgba(5, 16, 10, ${(0.92 * distFade).toFixed(2)})`;
          ctx.fillRect(sx, drawStart, stripW + 0.6, canopyDrop);

          // Subtle pale-emerald leaf fringe under the canopy edge
          ctx.fillStyle = `rgba(74, 138, 104, ${(0.32 * distFade).toFixed(2)})`;
          ctx.fillRect(sx, drawStart + canopyDrop, stripW + 0.6, Math.max(1.5, wallH * 0.014));
        } else if (curTheme.biome === 'CEMETERY') {
          // Low-Walled Cemetery: layered stone wall rows + top coping + wrought-iron fence pickets
          const isPillar = wallX < 0.1 || wallX > 0.9;
          const layerDim = hIdx === 0 ? 1.0 : Math.max(0.45, 0.85 - hIdx * 0.14);
          const mult = distFade * layerDim * (isPillar ? 0.72 : 1.0);
          ctx.fillStyle = `rgb(${Math.round(baseRgb[0] * mult)},${Math.round(baseRgb[1] * mult)},${Math.round(baseRgb[2] * mult)})`;
          ctx.fillRect(sx, drawStart, stripW + 0.6, wallH);

          // Dark horizontal mortar line mid-wall
          ctx.fillStyle = `rgba(10, 14, 22, ${(0.42 * distFade).toFixed(2)})`;
          ctx.fillRect(sx, drawStart + wallH * 0.52, stripW + 0.6, Math.max(1, wallH * 0.03));

          // Stone coping cap along top of low wall
          ctx.fillStyle = curTheme.trimHex;
          ctx.globalAlpha = 0.55 * distFade * layerDim;
          ctx.fillRect(sx, drawStart, stripW + 0.6, Math.max(2, wallH * 0.09));
          ctx.globalAlpha = 1;

          // Wrought-iron spike bars rising above the low stone wall (nearest 2 layers only so distant horizon stays clean)
          if (hIdx <= 1) {
            const barPhase = (wallX * 6) % 1;
            if (barPhase < 0.16 || isPillar) {
              const barH = wallH * 0.34;
              ctx.fillStyle = `rgba(12, 16, 24, ${(0.88 * distFade * layerDim).toFixed(2)})`;
              ctx.fillRect(sx, drawStart - barH, stripW + 0.6, barH);
            }
          }
        } else if (curTheme.biome === 'FLESH') {
          // Fleshy Otherworld: organic pulsing sinew ribs + watching wall eyes
          const veinWave = Math.sin(wallX * Math.PI * 4 + t * 1.8);
          const isRib = Math.abs(veinWave) > 0.78;
          const mult = distFade * (isRib ? 1.18 : 0.84 + 0.16 * veinWave);
          ctx.fillStyle = `rgb(${Math.min(255, Math.round(baseRgb[0] * mult))},${Math.round(baseRgb[1] * mult)},${Math.round(baseRgb[2] * mult)})`;
          ctx.fillRect(sx, drawStart, stripW + 0.6, wallH);

          // Watching eye iris centered on every odd wall tile
          if ((hitMapX + hitMapY) % 2 === 1 && Math.abs(wallX - 0.5) < 0.14 && perpWallDist < 7) {
            const eyeTop = drawStart + wallH * 0.42;
            const eyeH = wallH * 0.14;
            ctx.fillStyle = `rgba(254, 240, 138, ${(0.85 * distFade).toFixed(2)})`;
            ctx.fillRect(sx, eyeTop, stripW + 0.6, eyeH);
            if (Math.abs(wallX - 0.5) < 0.04) {
              ctx.fillStyle = '#090203';
              ctx.fillRect(sx, eyeTop + eyeH * 0.15, stripW + 0.6, eyeH * 0.7);
            }
          }
        } else {
          // Crypt & Shared Boss Sanctum: Ashlar masonry + recessed skull niches / temple pilasters
          const isSeam = wallX < 0.025 || wallX > 0.975 || Math.abs(wallX - 0.5) < 0.015;
          const isPilaster = curTheme.isBossSanctum && (wallX < 0.11 || wallX > 0.89);
          let shadeMult = distFade;
          if (isSeam) shadeMult *= 0.42;
          else if (isPilaster) shadeMult *= 1.16;

          ctx.fillStyle = `rgb(${Math.min(255, Math.round(baseRgb[0] * shadeMult))},${Math.min(255, Math.round(baseRgb[1] * shadeMult))},${Math.min(255, Math.round(baseRgb[2] * shadeMult))})`;
          ctx.fillRect(sx, drawStart, stripW + 0.6, wallH);

          if (!isSeam && perpWallDist < 9.5) {
            ctx.fillStyle = `rgba(0,0,0,${(0.45 * distFade).toFixed(2)})`;
            ctx.fillRect(sx, drawStart + wallH * 0.33, stripW + 0.6, Math.max(1, wallH * 0.012));
            ctx.fillRect(sx, drawStart + wallH * 0.67, stripW + 0.6, Math.max(1, wallH * 0.012));

            // Crypt recessed catacomb alcove niche on alternating walls
            if (!curTheme.isBossSanctum && (hitMapX + hitMapY) % 2 === 0 && wallX > 0.28 && wallX < 0.72) {
              ctx.fillStyle = `rgba(8, 8, 10, ${(0.62 * distFade).toFixed(2)})`;
              ctx.fillRect(sx, drawStart + wallH * 0.36, stripW + 0.6, wallH * 0.28);
            }

            if (curTheme.isBossSanctum) {
              ctx.fillStyle = curTheme.trimHex;
              ctx.globalAlpha = 0.34 * distFade;
              ctx.fillRect(sx, drawStart + wallH * 0.12, stripW + 0.6, Math.max(1.5, wallH * 0.018));
              ctx.fillRect(sx, drawStart + wallH * 0.86, stripW + 0.6, Math.max(1.5, wallH * 0.018));
              ctx.globalAlpha = 1;
            }
          }
        }
        }
      }

      // 3. Project World Objects (Shrines, Biome Scenery, Lore Markers, Exit Archway & Apparitions)
      interface RenderBillboard {
        x: number;
        y: number;
        distSq: number;
        kind: 'LORE' | 'SHRINE' | 'SCENERY' | 'EXIT' | 'ENTITY';
        entity?: DungeonEntity;
        shrine?: DungeonShrine;
        sceneryKind?: string;
      }

      const billboards: RenderBillboard[] = [];

      for (const ins of curLayout.inscriptions) {
        const bx = ins.x + 0.5;
        const by = ins.y + 0.5;
        billboards.push({ x: bx, y: by, distSq: (bx - camX) ** 2 + (by - camY) ** 2, kind: 'LORE' });
      }
      for (const sh of curLayout.shrines || []) {
        const bx = sh.x + 0.5;
        const by = sh.y + 0.5;
        billboards.push({ x: bx, y: by, distSq: (bx - camX) ** 2 + (by - camY) ** 2, kind: 'SHRINE', shrine: sh });
      }
      for (const sc of curLayout.scenery || []) {
        const bx = sc.x + 0.5;
        const by = sc.y + 0.5;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - camX) ** 2 + (by - camY) ** 2,
          kind: 'SCENERY',
          sceneryKind: sc.kind,
        });
      }
      {
        const bx = curLayout.exit.x + 0.5;
        const by = curLayout.exit.y + 0.5;
        billboards.push({ x: bx, y: by, distSq: (bx - camX) ** 2 + (by - camY) ** 2, kind: 'EXIT' });
      }
      for (const ent of curEntities) {
        const bx = ent.x + 0.5;
        const by = ent.y + 0.5;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - camX) ** 2 + (by - camY) ** 2,
          kind: 'ENTITY',
          entity: ent,
        });
      }

      billboards.sort((a, b) => b.distSq - a.distSq);
      const invDet = 1.0 / (planeX * dirY - dirX * planeY);

      for (const item of billboards) {
        const relX = item.x - camX;
        const relY = item.y - camY;
        const transformX = invDet * (dirY * relX - dirX * relY);
        const transformY = invDet * (-planeY * relX + planeX * relY);

        if (transformY <= 0.18 || transformY > 15) continue;

        const screenX = (W * 0.5) * (1 + transformX / transformY);
        const spriteSize = Math.abs(H / transformY);
        const centerRay = Math.floor((screenX / W) * numRays);

        // Strict column-level Z-buffer occlusion: compute exact unoccluded horizontal span
        const halfWidthPx = spriteSize * 0.48;
        const leftRay = Math.max(0, Math.floor((screenX - halfWidthPx) / stripW));
        const rightRay = Math.min(numRays - 1, Math.ceil((screenX + halfWidthPx) / stripW));

        let minOpenRay = numRays;
        let maxOpenRay = -1;
        // In Low-Walled Cemetery, only tall scenery (headstones/dead trees) peeks over low walls
        const peekAllowed = curTheme.openSky && item.kind === 'SCENERY';

        for (let r = leftRay; r <= rightRay; r++) {
          if (peekAllowed || transformY < zBuffer[r] - 0.03) {
            if (r < minOpenRay) minOpenRay = r;
            if (r > maxOpenRay) maxOpenRay = r;
          }
        }
        if (maxOpenRay < minOpenRay) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(minOpenRay * stripW, 0, (maxOpenRay - minOpenRay + 1) * stripW, H);
        ctx.clip();

        const floorY = halfH + spriteSize * 0.5;
        const distFade = Math.max(0.25, Math.min(1, 1.25 / (1 + transformY * 0.22)));

        if (item.kind === 'LORE') {
          // Diegetic Lectern / Cracked Headstone / Mossy Cairn (no floor doormat)
          const mw = spriteSize * 0.22;
          const mh = spriteSize * 0.34;
          const mx = screenX - mw * 0.5;
          const my = floorY - mh;
          ctx.save();
          ctx.globalAlpha = 0.88 * distFade;
          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.moveTo(mx, floorY);
          ctx.lineTo(mx, my + mh * 0.28);
          ctx.quadraticCurveTo(screenX, my, mx + mw, my + mh * 0.28);
          ctx.lineTo(mx + mw, floorY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = curTheme.accentSoft;
          ctx.lineWidth = Math.max(1, 1.8 / transformY);
          ctx.stroke();
          ctx.restore();
        } else if (item.kind === 'SCENERY') {
          ctx.save();
          ctx.globalAlpha = distFade;
          if (item.sceneryKind === 'HEADSTONE') {
            const hw = spriteSize * 0.3;
            const hh = spriteSize * 0.56;
            const hx = screenX - hw * 0.5;
            const hy = floorY - hh;
            ctx.fillStyle = '#1e2430';
            ctx.beginPath();
            ctx.moveTo(hx, floorY);
            ctx.lineTo(hx, hy + hh * 0.25);
            ctx.quadraticCurveTo(screenX, hy - hh * 0.05, hx + hw, hy + hh * 0.25);
            ctx.lineTo(hx + hw, floorY);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = Math.max(1, 2 / transformY);
            ctx.stroke();
          } else if (item.sceneryKind === 'DEAD_TREE') {
            const tw = spriteSize * 0.14;
            const th = spriteSize * 0.92;
            ctx.fillStyle = '#0f1318';
            ctx.fillRect(screenX - tw * 0.5, floorY - th, tw, th);
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = Math.max(1.2, 2.5 / transformY);
            ctx.beginPath();
            ctx.moveTo(screenX, floorY - th * 0.62);
            ctx.lineTo(screenX - tw * 2.2, floorY - th * 0.86);
            ctx.moveTo(screenX, floorY - th * 0.52);
            ctx.lineTo(screenX + tw * 2.4, floorY - th * 0.8);
            ctx.stroke();
          } else if (item.sceneryKind === 'SARCOPHAGUS') {
            const sw = spriteSize * 0.46;
            const sh = spriteSize * 0.3;
            ctx.fillStyle = '#1c1917';
            ctx.fillRect(screenX - sw * 0.5, floorY - sh, sw, sh);
            ctx.strokeStyle = curTheme.accentSoft;
            ctx.lineWidth = Math.max(1, 2 / transformY);
            ctx.strokeRect(screenX - sw * 0.5, floorY - sh, sw, sh);
          } else if (item.sceneryKind === 'BONE_SPIRE') {
            const bw = spriteSize * 0.22;
            const bh = spriteSize * 0.72;
            ctx.fillStyle = '#e7e5e4';
            ctx.beginPath();
            ctx.moveTo(screenX - bw * 0.5, floorY);
            ctx.lineTo(screenX, floorY - bh);
            ctx.lineTo(screenX + bw * 0.5, floorY);
            ctx.closePath();
            ctx.fill();
          } else {
            // Temple Pillar
            const pw = spriteSize * 0.24;
            const ph = spriteSize * 0.96;
            ctx.fillStyle = '#181412';
            ctx.fillRect(screenX - pw * 0.5, floorY - ph, pw, ph);
            ctx.strokeStyle = curTheme.accentSoft;
            ctx.lineWidth = Math.max(1, 2 / transformY);
            ctx.strokeRect(screenX - pw * 0.5, floorY - ph, pw, ph);
          }
          ctx.restore();
        } else if (item.kind === 'SHRINE' && item.shrine) {
          const isSpent = curUsedShrines.has(item.shrine.id);
          const sw = spriteSize * 0.34;
          const sh = spriteSize * 0.48;
          const sx = screenX - sw * 0.5;
          const sy = floorY - sh;

          ctx.save();
          ctx.globalAlpha = distFade;
          ctx.fillStyle = '#141010';
          ctx.fillRect(sx + sw * 0.18, sy + sh * 0.3, sw * 0.64, sh * 0.7);
          ctx.strokeStyle = isSpent ? '#57534e' : item.shrine.kind === 'WAYFINDER_BRAZIER' ? '#38bdf8' : '#fbbf24';
          ctx.lineWidth = Math.max(1.2, 2.4 / transformY);
          ctx.strokeRect(sx + sw * 0.18, sy + sh * 0.3, sw * 0.64, sh * 0.7);

          if (!isSpent) {
            const orbY = sy + sh * 0.2;
            const orbR = sw * (0.36 + Math.sin(t * 7 + item.x) * 0.06);
            const orbColor = item.shrine.kind === 'WAYFINDER_BRAZIER' ? '56, 189, 248' : '251, 191, 36';
            const glow = ctx.createRadialGradient(screenX, orbY, 1, screenX, orbY, orbR * 2.3);
            glow.addColorStop(0, `rgba(${orbColor}, 0.92)`);
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(screenX, orbY, orbR * 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (item.kind === 'EXIT') {
          const archW = spriteSize * 0.64;
          const archH = spriteSize * 0.88;
          const archX = screenX - archW * 0.5;
          const archY = floorY - archH;
          const pulse = 0.75 + Math.sin(t * 3.4) * 0.2;

          ctx.save();
          const portalGrad = ctx.createRadialGradient(
            screenX,
            archY + archH * 0.55,
            archW * 0.08,
            screenX,
            archY + archH * 0.55,
            archW * 0.95
          );
          portalGrad.addColorStop(0, `rgba(${curTheme.portalGlowRgb}, ${(0.78 * pulse).toFixed(2)})`);
          portalGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = portalGrad;
          ctx.fillRect(archX - archW * 0.3, archY - archH * 0.15, archW * 1.6, archH * 1.2);

          ctx.beginPath();
          ctx.moveTo(archX, archY + archH);
          ctx.lineTo(archX, archY + archH * 0.36);
          ctx.quadraticCurveTo(archX, archY, archX + archW * 0.5, archY);
          ctx.quadraticCurveTo(archX + archW, archY, archX + archW, archY + archH * 0.36);
          ctx.lineTo(archX + archW, archY + archH);
          ctx.closePath();
          ctx.fillStyle = curTheme.voidColor;
          ctx.fill();
          ctx.lineWidth = Math.max(1.5, 4.2 / transformY);
          ctx.strokeStyle = curTheme.portalStroke;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(archX + archW * 0.22, archY + archH);
          ctx.lineTo(archX + archW * 0.22, archY + archH * 0.42);
          ctx.quadraticCurveTo(archX + archW * 0.5, archY + archH * 0.14, archX + archW * 0.78, archY + archH * 0.42);
          ctx.lineTo(archX + archW * 0.78, archY + archH);
          ctx.closePath();
          ctx.fillStyle = curTheme.portalCore;
          ctx.fill();
          ctx.restore();
        } else if (item.kind === 'ENTITY' && item.entity) {
          const ent = item.entity;
          const url = getCardArtUrl(ent.card);
          const img = url ? spriteCacheRef.current.get(url) : undefined;
          const bob = Math.sin(t * 2.6 + ent.x + ent.y) * (6 / transformY);

          const pedH = spriteSize * 0.11;
          const pedW = spriteSize * 0.46;
          const spriteH = spriteSize * 0.72;
          const spriteW = spriteH;
          const drawX = screenX - spriteW * 0.5;
          const drawY = floorY - pedH - spriteH + bob;

          ctx.save();
          ctx.globalAlpha = distFade;
          ctx.fillStyle = '#141112';
          ctx.fillRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);
          ctx.strokeStyle = ent.featured ? '#fbbf24' : curTheme.accentSoft;
          ctx.lineWidth = Math.max(1, 2.2 / transformY);
          ctx.strokeRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);
          ctx.restore();

          if (img && img.complete && img.naturalWidth > 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.filter = `grayscale(100%) contrast(125%) brightness(${distFade.toFixed(2)})`;
            ctx.shadowColor = ent.featured ? 'rgba(251, 191, 36, 0.55)' : 'rgba(0, 0, 0, 0.92)';
            ctx.shadowBlur = Math.max(6, 20 / transformY);
            ctx.drawImage(img, drawX, drawY, spriteW, spriteH);
            ctx.restore();
          } else {
            ctx.fillStyle = curTheme.accentHex;
            ctx.fillRect(drawX + spriteW * 0.25, drawY + spriteH * 0.15, spriteW * 0.5, spriteH * 0.75);
          }
        }
        ctx.restore();
      }

      // Forest floating pale spores / fireflies
      if (curTheme.biome === 'FOREST') {
        ctx.fillStyle = 'rgba(167, 243, 208, 0.55)';
        for (let s = 0; s < 18; s++) {
          const fx = ((s * 97 + Math.sin(t * 0.9 + s) * 45 - camAngle * 220) % W + W) % W;
          const fy = ((s * 53 + Math.cos(t * 0.7 + s * 1.3) * 30) % (H * 0.75));
          ctx.fillRect(fx, fy, 2.5, 2.5);
        }
      }

      // 4. Radial lantern vignette & scanlines
      const flicker =
        Math.sin(t * 7.3) * 10 +
        Math.sin(t * 13.1) * 5 -
        camRef.current.bumpOffset * 26;
      const innerRadius = (curTheme.openSky ? 235 : 165) + flicker;
      const outerRadius = (curTheme.openSky ? 760 : 655) + flicker * 1.4;

      const grad = ctx.createRadialGradient(
        W * 0.5,
        H * 0.5 + bobY * 0.4,
        Math.max(60, innerRadius),
        W * 0.5,
        H * 0.5,
        outerRadius
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.58, curTheme.openSky ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.34)');
      grad.addColorStop(0.86, curTheme.openSky ? 'rgba(0, 0, 0, 0.62)' : 'rgba(0, 0, 0, 0.80)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.94)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.13)';
      for (let y = 0; y < H; y += 4) {
        ctx.fillRect(0, y, W, 1);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="fixed inset-0 w-screen h-[100dvh] bg-[#070707] text-[#E3E3E3] font-mono select-none overflow-hidden touch-manipulation"
      data-bump={bumpFlash}
    >
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full block"
      />

      {/* Top-Left: Diegetic Compass & Biome Header */}
      <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-5 z-20 flex items-center gap-2 sm:gap-3 pointer-events-none max-w-[54vw] sm:max-w-[46vw]">
        <div
          className="min-w-0 px-2 py-1 sm:px-3.5 sm:py-2 bg-[#0b0b0b]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
        >
          <div className="text-[7.5px] sm:text-[9px] uppercase tracking-[0.16em] sm:tracking-[0.24em] truncate" style={{ color: theme.accentHex }}>
            {theme.label}
          </div>
          <div className="text-[8px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.2em] text-[#a8a29e] mt-0.5 truncate">
            {layout.title} · {layout.subtitle}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 mt-0.5 sm:mt-1">
            <span className="font-['Cinzel',_serif] text-xs sm:text-base font-black tracking-[0.14em] sm:tracking-[0.18em] text-[#f5f5f4]">
              {DIR_VECTORS[dir].glyph} {DIR_VECTORS[dir].label}
            </span>
            <span className="text-[10px] sm:text-xs text-[#a8a29e]">
              [{pos.x}, {pos.y}]
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right: Explored Automap + Exit / Reseed Controls */}
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-5 z-20 flex items-start gap-2 sm:gap-3">
        <div
          className="p-1 sm:p-2 bg-[#0a0a0a]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
          title="Explored Labyrinth Automap"
        >
          <div
            className="grid gap-[1px] sm:gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))` }}
          >
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isPlayer = pos.x === cIdx && pos.y === rIdx;
                const isExit = layout.exit.x === cIdx && layout.exit.y === rIdx;
                const entHere = entities.find((e) => e.x === cIdx && e.y === rIdx);
                const shrineHere = (layout.shrines || []).find(
                  (s) => s.x === cIdx && s.y === rIdx && !usedShrineIds.has(s.id)
                );
                const isSeen = visited.has(`${cIdx},${rIdx}`) || isExit;

                let tileBg = 'bg-[#121212]';
                if (isPlayer) tileBg = 'bg-[#f5f5f4]';
                else if (isSeen && cell === 1) tileBg = 'bg-[#2c2c2c]';
                else if (isSeen && cell === 0) tileBg = 'bg-[#57534e]/75';

                return (
                  <div
                    key={`${cIdx}-${rIdx}`}
                    className={`w-[5px] h-[5px] sm:w-2 sm:h-2 flex items-center justify-center ${tileBg}`}
                  >
                    {isPlayer ? (
                      <span className="text-[4px] sm:text-[6px] leading-none text-[#090909] font-black">
                        {DIR_VECTORS[dir].glyph}
                      </span>
                    ) : isExit ? (
                      <span
                        className="w-1 h-1 sm:w-1.5 sm:h-1.5 rotate-45"
                        style={{ backgroundColor: theme.accentHex, boxShadow: `0 0 4px ${theme.accentHex}` }}
                      />
                    ) : isSeen && entHere ? (
                      <span
                        className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${entHere.featured ? 'bg-amber-400' : 'bg-red-500'}`}
                      />
                    ) : isSeen && shrineHere ? (
                      <span
                        className={`w-1 h-1 sm:w-1.5 sm:h-1.5 ${shrineHere.kind === 'WAYFINDER_BRAZIER' ? 'bg-sky-400' : 'bg-amber-300'}`}
                      />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {mode === 'SANDBOX' && (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={reseedEntities}
              className="px-3.5 py-1.5 bg-[#0e0e0e]/95 hover:bg-[#1c1c1c] border border-[#5c5c5c]/80 hover:border-[#E3E3E3] text-[9.5px] uppercase tracking-[0.16em] text-[#9a9a9a] hover:text-[#E3E3E3] transition-colors cursor-pointer"
            >
              Reseed Foes [R]
            </button>
          </div>
        )}
      </div>

      {/* Adjacent Creature Offering Prompt */}
      {adjacentCreature && !offeringEntity && !activeShrine && (
        <div
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-3 bg-[#0a0a0a]/95 border shadow-[0_8px_28px_rgba(0,0,0,0.95)] text-center"
          style={{ borderColor: adjacentCreature.featured ? '#fbbf24' : theme.accentHex }}
        >
          <div
            className="text-[9px] uppercase tracking-[0.28em]"
            style={{ color: adjacentCreature.featured ? '#fbbf24' : theme.accentHex }}
          >
            {adjacentCreature.featured ? '◆ THRESHOLD GUARDIAN · ' : ''}
            {getCardTribeLabel(adjacentCreature.card)} · {adjacentCreature.card.attack} ATK / {adjacentCreature.card.health} HP
          </div>
          <div className="font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.2em] text-[#f5f5f4] mt-0.5">
            {getCardDisplayName(adjacentCreature.card.name)}
          </div>
          <button
            type="button"
            onClick={() => setOfferingEntity(adjacentCreature)}
            className="mt-2 px-3.5 py-1 bg-[#191412] hover:bg-[#29201c] border border-[#c49a5c] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
          >
            Offer Vessel Swap [SPACE / WALK IN]
          </button>
        </div>
      )}

      {/* Adjacent Interactive Shrine Prompt */}
      {adjacentShrine && !offeringEntity && !activeShrine && (
        <div
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-3 bg-[#0a0a0a]/95 border shadow-[0_8px_28px_rgba(0,0,0,0.95)] text-center"
          style={{ borderColor: adjacentShrine.kind === 'WAYFINDER_BRAZIER' ? '#38bdf8' : '#fbbf24' }}
        >
          <div
            className="text-[9px] uppercase tracking-[0.28em]"
            style={{ color: adjacentShrine.kind === 'WAYFINDER_BRAZIER' ? '#38bdf8' : '#fbbf24' }}
          >
            {adjacentShrine.kind === 'WAYFINDER_BRAZIER' ? '◆ CARTOGRAPHY BRAZIER ◆' : '◆ SUBTERRANEAN BONE ALTAR ◆'}
          </div>
          <div className="font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.2em] text-[#f5f5f4] mt-0.5">
            {adjacentShrine.kind === 'WAYFINDER_BRAZIER' ? 'Wayfinder Brazier' : 'Altar of Marrow & Sigils'}
          </div>
          <button
            type="button"
            onClick={() => activateShrine(adjacentShrine)}
            className="mt-2 px-3.5 py-1 bg-[#191412] hover:bg-[#29201c] border border-[#c49a5c] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
          >
            {adjacentShrine.kind === 'WAYFINDER_BRAZIER' ? 'Ignite Brazier [SPACE]' : 'Commune at Altar [SPACE]'}
          </button>
        </div>
      )}

      {/* Bone Altar Shrine Modal */}
      {activeShrine && (
        <div
          onClick={() => setActiveShrine(null)}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#0d090a] border-2 border-amber-500/70 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.98)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.26em] text-amber-300">
                  ◆ Subterranean Bone Altar ◆
                </div>
                <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                  Claim One Ritual Boon
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveShrine(null)}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleGrantBones}
                className="w-full p-3.5 bg-[#16100c] hover:bg-[#241912] border border-amber-700/80 hover:border-amber-400 text-left transition-colors cursor-pointer"
              >
                <div className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                  I. Harvest Marrow (+2 Starting Bones)
                </div>
                <div className="text-xs text-stone-300 mt-0.5">
                  Begin your next duel with 2 extra Bones already resting in your dish.
                </div>
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              II. Or select a vessel from your deck to carve a random sigil into its flesh:
            </div>
            <div className="mt-2.5 max-h-52 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {masterDeck.map((card, idx) => (
                <button
                  key={(card as any).masterId || `${card.id}-${idx}`}
                  type="button"
                  onClick={() => handleBestowSigilOnCard(idx)}
                  className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                >
                  <img
                    src={getCardArtUrl(card)}
                    alt={card.name}
                    className="w-10 h-10 object-contain bg-[#090708] border border-stone-800 shrink-0 [image-rendering:pixelated]"
                  />
                  <div className="min-w-0">
                    <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                      {getCardDisplayName(card.name)}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {card.attack} ATK / {card.health} HP
                    </div>
                    {card.sigils?.length > 0 && (
                      <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.join(', ')}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vessel Offering Modal */}
      {offeringEntity && (
        <div
          onClick={() => setOfferingEntity(null)}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#0d090a] border-2 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.98)]"
            style={{ borderColor: offeringEntity.featured ? '#fbbf24' : theme.accentSoft }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={getCardArtUrl(offeringEntity.card)}
                  alt={offeringEntity.card.name}
                  className="w-20 h-20 object-contain bg-[#141012] border border-stone-700 p-1.5 [image-rendering:pixelated]"
                />
                <div>
                  <div
                    className="text-[10px] uppercase tracking-[0.26em]"
                    style={{ color: offeringEntity.featured ? '#fbbf24' : theme.accentHex }}
                  >
                    {offeringEntity.featured ? '◆ Threshold Guardian Offering ◆' : '◆ Subterranean Vessel Offering ◆'}
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                    Claim {getCardDisplayName(offeringEntity.card.name)}
                  </h3>
                  <div className="text-xs text-stone-300 mt-1">
                    {getCardTribeLabel(offeringEntity.card)} · {offeringEntity.card.attack} ATK / {offeringEntity.card.health} HP
                    {offeringEntity.card.sigils?.length > 0 && (
                      <span className="text-amber-300"> · {offeringEntity.card.sigils.join(', ')}</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOfferingEntity(null)}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              Select a vessel from your deck to surrender in exchange for{' '}
              <span className="text-[#f5e6c8] font-bold">{getCardDisplayName(offeringEntity.card.name)}</span>:
            </div>

            {masterDeck.length === 0 ? (
              <div className="mt-4 p-4 bg-[#140e10] border border-stone-800 text-xs text-stone-400 text-center">
                Your deck holds no vessels to trade.
              </div>
            ) : (
              <div className="mt-3 max-h-64 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {masterDeck.map((card, idx) => (
                  <button
                    key={(card as any).masterId || `${card.id}-${idx}`}
                    type="button"
                    onClick={() => handleConfirmSwap(idx)}
                    className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={getCardArtUrl(card)}
                      alt={card.name}
                      className="w-11 h-11 object-contain bg-[#090708] border border-stone-800 shrink-0 [image-rendering:pixelated]"
                    />
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                        {getCardDisplayName(card.name)}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {card.attack} ATK / {card.health} HP
                      </div>
                      {card.sigils?.length > 0 && (
                        <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.join(', ')}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Bar: Status Readout + Tactile Stone D-Pad */}
      <div
        className="absolute inset-x-3 sm:inset-x-5 z-20 flex items-end justify-between gap-2 sm:gap-4 pointer-events-none"
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div
          className="min-w-0 max-w-[54%] sm:max-w-[60%] px-2.5 py-1.5 sm:px-3.5 sm:py-2 bg-[#0a0a0a]/92 border text-[9px] sm:text-[10.5px] leading-snug uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#d6d3d1] break-words"
          style={{ borderColor: theme.accentSoft }}
        >
          {statusNote}
        </div>

        <div
          className="shrink-0 grid grid-cols-3 gap-1.5 sm:gap-1.5 pointer-events-auto bg-[#0a0a0a]/92 p-1.5 sm:p-2 border"
          style={{ borderColor: theme.accentSoft }}
        >
          <button
            type="button"
            onClick={() => turnBy(-1)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#141414] hover:bg-[#242424] active:bg-[#2e2e2e] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Turn Left (A / Left)"
          >
            ↺ A
          </button>
          <button
            type="button"
            onClick={() => moveRelative(1, 0)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#141414] hover:bg-[#242424] active:bg-[#2e2e2e] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Step Forward (W / Up)"
          >
            ▲ W
          </button>
          <button
            type="button"
            onClick={() => turnBy(1)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#141414] hover:bg-[#242424] active:bg-[#2e2e2e] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Turn Right (D / Right)"
          >
            D ↻
          </button>
          <button
            type="button"
            onClick={() => moveRelative(0, -1)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#111111] hover:bg-[#202020] active:bg-[#2a2a2a] border border-[#303030] text-[11px] text-[#9a9a9a] hover:text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Strafe Left (Q)"
          >
            ◀ Q
          </button>
          <button
            type="button"
            onClick={() => moveRelative(-1, 0)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#141414] hover:bg-[#242424] active:bg-[#2e2e2e] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Step Back (S / Down)"
          >
            ▼ S
          </button>
          <button
            type="button"
            onClick={() => moveRelative(0, 1)}
            className="w-10 h-9 sm:w-11 sm:h-10 bg-[#111111] hover:bg-[#202020] active:bg-[#2a2a2a] border border-[#303030] text-[11px] text-[#9a9a9a] hover:text-[#E3E3E3] cursor-pointer touch-manipulation"
            title="Strafe Right (E)"
          >
            E ▶
          </button>
        </div>
      </div>
    </div>
  );
}
