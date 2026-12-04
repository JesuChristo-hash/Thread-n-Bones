import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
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
import {
  computeSolidScenerySet,
  createFpsRendererState,
  renderDungeonFrame,
  type FpsRendererState,
} from '../utils/fpsRenderer';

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
  liteMode?: boolean;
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
    wallHeightScale: 1.75,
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
  liteMode = false,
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
  const solidScenery = useMemo(() => computeSolidScenerySet(layout), [layout]);
  const rendererStateRef = useRef<FpsRendererState | null>(null);
  const lastInputTimeRef = useRef<number>(0);
  const isWall = useCallback(
    (x: number, y: number) => isGridWall(grid, x, y) || solidScenery.has(`${x},${y}`),
    [grid, solidScenery]
  );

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
        if (e.repeat) return;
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

      const isMoveKey =
        k === 'w' || e.key === 'ArrowUp' ||
        k === 's' || e.key === 'ArrowDown' ||
        k === 'q' || k === 'e';
      const isTurnKey =
        k === 'a' || e.key === 'ArrowLeft' ||
        k === 'd' || e.key === 'ArrowRight';

      if (isMoveKey || isTurnKey) {
        e.preventDefault();
        const nowMs = performance.now();
        const minGap = e.repeat ? (isTurnKey ? 235 : 220) : 110;
        if (nowMs - lastInputTimeRef.current < minGap) return;
        lastInputTimeRef.current = nowMs;

        if (k === 'w' || e.key === 'ArrowUp') {
          moveRelative(1, 0);
        } else if (k === 's' || e.key === 'ArrowDown') {
          moveRelative(-1, 0);
        } else if (k === 'a' || e.key === 'ArrowLeft') {
          turnBy(-1);
        } else if (k === 'd' || e.key === 'ArrowRight') {
          turnBy(1);
        } else if (k === 'q') {
          moveRelative(0, -1);
        } else if (k === 'e') {
          moveRelative(0, 1);
        }
      } else if (k === 'r' && mode === 'SANDBOX') {
        if (e.repeat) return;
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

  const renderStateRef = useRef({ pos, dir, entities, grid, layout, theme, usedShrineIds, solidScenery, liteMode });
  renderStateRef.current = { pos, dir, entities, grid, layout, theme, usedShrineIds, solidScenery, liteMode };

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

      if (!rendererStateRef.current) {
        rendererStateRef.current = createFpsRendererState();
      }

      const {
        pos: curPos,
        dir: curDir,
        entities: curEntities,
        grid: curGrid,
        layout: curLayout,
        theme: curTheme,
        usedShrineIds: curUsedShrines,
        solidScenery: curSolidScenery,
        liteMode: curLiteMode,
      } = renderStateRef.current;

      renderDungeonFrame({
        ctx,
        state: rendererStateRef.current,
        now,
        cam: camRef.current,
        pos: curPos,
        dirAngle: DIR_VECTORS[curDir].angle,
        grid: curGrid,
        layout: curLayout,
        theme: curTheme,
        entities: curEntities,
        usedShrineIds: curUsedShrines,
        solidScenery: curSolidScenery,
        spriteCache: spriteCacheRef.current,
        liteMode: curLiteMode,
      });

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="relative w-full h-full bg-[#070707] text-[#E3E3E3] font-mono select-none overflow-hidden touch-manipulation"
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
