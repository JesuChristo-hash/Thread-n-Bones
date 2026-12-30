import {
  isSolidDungeonTile,
  type DungeonInscription,
  type DungeonLayout,
  type DungeonSceneryProp,
  type DungeonShrine,
  type MegaBulkhead,
  type MegaDirectionalLoop,
  type MegaPortalSwap,
  type MegaShiftZone,
  type MegaTerminal,
  type MegaTurnBackZone,
  type NachtPerkDef,
  type NachtWallBuyDef,
} from '../../data/dungeonLayouts';
import { EVENT_CARD_POOL, RARE_CARD_POOL, SIGIL_MAPPING, getCardDisplayName, type CardDef } from '../../data/gameData';
import { computeSolidScenerySet } from '../../utils/fpsRenderer';

export function hasZealotMegastructureTriad(deck?: CardDef[] | null): boolean {
  if (!deck || deck.length === 0) return false;
  let hasRedColossus = false;
  let hasKraken = false;
  let hasTadpole = false;
  for (const card of deck) {
    const raw = (card?.name || '').trim().toLowerCase();
    const disp = getCardDisplayName(card?.name || '').trim().toLowerCase();
    if (raw === 'red colossus' || disp === 'red colossus') hasRedColossus = true;
    if (raw === 'kraken' || disp === 'kraken') hasKraken = true;
    if (raw === 'tadpole' || disp === 'tadpole' || disp === 'polliwog') hasTadpole = true;
  }
  return hasRedColossus && hasKraken && hasTadpole;
}

export const DIR_VECTORS = [
  { dx: 0, dy: -1, angle: -Math.PI / 2, label: 'N' },
  { dx: 1, dy: 0, angle: 0, label: 'E' },
  { dx: 0, dy: 1, angle: Math.PI / 2, label: 'S' },
  { dx: -1, dy: 0, angle: Math.PI, label: 'W' },
] as const;

export interface DungeonEntity {
  id: string;
  x: number;
  y: number;
  card: CardDef;
  featured?: boolean;
}

export function isGridWall(grid: number[][], x: number, y: number, wrapAround = false): boolean {
  const h = grid.length;
  const w = grid[0].length;
  if (wrapAround) {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return isSolidDungeonTile(grid[wy][wx]);
  }
  if (y < 0 || y >= h || x < 0 || x >= w) return true;
  return isSolidDungeonTile(grid[y][x]);
}

export function buildEntitiesForLayout(layout: DungeonLayout, act = 1): DungeonEntity[] {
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

export function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function circleIntersectsBox(
  cx: number,
  cy: number,
  r: number,
  bx0: number,
  by0: number,
  bx1: number,
  by1: number
): boolean {
  const closestX = Math.max(bx0, Math.min(cx, bx1));
  const closestY = Math.max(by0, Math.min(cy, by1));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export const PLAYER_RADIUS = 0.24;

export const WALK_SPEED = 2.95;

export const SPRINT_SPEED = 4.25;

export const KEY_TURN_SPEED = 2.35;

export const MAX_PITCH = 0.75;

export const PROMPT_KEY_DIRTY = '__DIRTY__';

export type InteractTarget =
  | { kind: 'ENTITY'; id: string; title: string; subtitle: string; verb: string; featured?: boolean; entity: DungeonEntity }
  | { kind: 'SHRINE'; id: string; title: string; subtitle: string; verb: string; shrine: DungeonShrine }
  | { kind: 'TERMINAL'; id: string; title: string; subtitle: string; verb: string; terminal: MegaTerminal }
  | { kind: 'BARRIER'; id: string; title: string; subtitle: string; verb: string; barrierIdx: number }
  | { kind: 'NACHT_DOOR'; id: string; title: string; subtitle: string; verb: string; doorId: string }
  | { kind: 'NACHT_WALLBUY'; id: string; title: string; subtitle: string; verb: string; wallBuy: NachtWallBuyDef }
  | { kind: 'NACHT_BOX'; id: string; title: string; subtitle: string; verb: string }
  | { kind: 'NACHT_PERK'; id: string; title: string; subtitle: string; verb: string; perk: NachtPerkDef }
  | { kind: 'NACHT_PAP'; id: string; title: string; subtitle: string; verb: string }
  | { kind: 'NACHT_RADIO'; id: string; title: string; subtitle: string; verb: string }
  | { kind: 'EXIT'; id: string; title: string; subtitle: string; verb: string; bulkhead?: MegaBulkhead };

export const BESTOWABLE_SIGILS = Object.keys(SIGIL_MAPPING).filter(
  (s) => s !== 'Amorphous' && s !== 'Demon Spawn'
);

export interface LiveGeoState {
  layerId: string;
  grid: number[][];
  floorH?: number[][];
  ceilH?: number[][];
  ceilTopH?: number[][];
  wallH?: number[][];
  scenery: DungeonSceneryProp[];
  terminals: MegaTerminal[];
  inscriptions: DungeonInscription[];
  exit: { x: number; y: number; label: string };
  bulkheads: MegaBulkhead[];
  shiftZones: MegaShiftZone[];
  shiftStates: boolean[];
  portalSwaps: MegaPortalSwap[];
  directionalLoops: MegaDirectionalLoop[];
  turnBackZones: MegaTurnBackZone[];
  wallHeightScaleOverride?: number;
  elevLabelOverride?: string;
  solidScenery: Set<string>;
}

export function buildLiveGeoForLayer(baseLayout: DungeonLayout, layerId?: string): LiveGeoState {
  const targetId = layerId || baseLayout.megaLayerId || baseLayout.id;
  const variant = baseLayout.megaLayers?.[targetId];

  const srcGrid = variant ? variant.grid : baseLayout.grid;
  const srcFloorH = variant ? variant.floorH : baseLayout.floorH;
  const srcCeilH = variant ? variant.ceilH : baseLayout.ceilH;
  const srcCeilTopH = variant ? variant.ceilTopH : baseLayout.ceilTopH;
  const srcWallH = variant ? variant.wallH : baseLayout.wallH;

  const grid = srcGrid.map((r) => r.slice());
  const floorH = srcFloorH ? srcFloorH.map((r) => r.slice()) : undefined;
  const ceilH = srcCeilH ? srcCeilH.map((r) => r.slice()) : undefined;
  const ceilTopH = srcCeilTopH ? srcCeilTopH.map((r) => r.slice()) : undefined;
  const wallH = srcWallH ? srcWallH.map((r) => r.slice()) : undefined;

  const scenery = variant ? variant.scenery : baseLayout.scenery || [];
  const terminals = variant ? variant.terminals : baseLayout.terminals || [];
  const inscriptions = variant ? variant.inscriptions : baseLayout.inscriptions || [];
  const exit = variant ? variant.exit : baseLayout.exit;
  const bulkheads = (variant ? variant.bulkheads : baseLayout.bulkheads) || [];
  const shiftZones = ((variant ? variant.shiftZones : baseLayout.shiftZones) || []).map((z) => ({ ...z }));
  const portalSwaps = variant ? variant.portalSwaps || [] : baseLayout.portalSwaps || [];
  const directionalLoops = variant ? variant.directionalLoops || [] : baseLayout.directionalLoops || [];
  const turnBackZones = variant ? variant.turnBackZones || [] : baseLayout.turnBackZones || [];
  const wallHeightScaleOverride = variant?.wallHeightScaleOverride;
  const elevLabelOverride = variant?.elevLabelOverride;

  const solidScenery = computeSolidScenerySet({
    ...baseLayout,
    megaLayerId: targetId,
    grid,
    floorH,
    ceilH,
    ceilTopH,
    wallH,
    scenery,
    terminals,
    inscriptions,
    exit,
  });

  return {
    layerId: targetId,
    grid,
    floorH,
    ceilH,
    ceilTopH,
    wallH,
    scenery,
    terminals,
    inscriptions,
    exit,
    bulkheads,
    shiftZones,
    shiftStates: shiftZones.map((z) => z.active),
    portalSwaps,
    directionalLoops,
    turnBackZones,
    wallHeightScaleOverride,
    elevLabelOverride,
    solidScenery,
  };
}
