/**
 * Pass C: Journal Chronology milestones with compact 11x7 tile-grid snapshots (zero base64 PNGs).
 * Pure LF module, zero runtime engine imports, zero RNG.
 */
import type { OverworldBiome, TileCell } from '../tobEngine';
import type { ModalIconId } from './tobModalIcons';

export const CHRONICLE_SNAP_W = 11;
export const CHRONICLE_SNAP_H = 7;
export const CHRONICLE_MAX_ENTRIES = 20;
const TITLE_MAX = 80;
const DETAIL_MAX = 140;

export type ChronicleKind = 'descent' | 'lore' | 'boss' | 'ending' | 'golem' | 'becoming';

export const ALL_CHRONICLE_KINDS: readonly ChronicleKind[] = [
  'descent',
  'lore',
  'boss',
  'ending',
  'golem',
  'becoming',
];

export const CHRONICLE_KIND_META: Record<
  ChronicleKind,
  { label: string; accent: string; icon: ModalIconId }
> = {
  descent: { label: 'Descent', accent: '#67e8f9', icon: 'tombstone' },
  lore: { label: 'Lore', accent: '#c084fc', icon: 'verdict' },
  boss: { label: 'Vanquished', accent: '#f87171', icon: 'skull' },
  ending: { label: 'Ascension', accent: '#fde047', icon: 'pylon' },
  golem: { label: 'Golem', accent: '#4ade80', icon: 'trophy' },
  becoming: { label: 'Becoming', accent: '#38bdf8', icon: 'nook' },
};

export interface ChronicleSnapshot {
  w: number;
  h: number;
  biome: OverworldBiome;
  depth: number;
  /** Exact w*h ASCII grid string (77 chars for 11x7). Zero base64 PNG bloat. */
  cells: string;
}

export interface ChronicleEntry {
  id: string;
  turn: number;
  kind: ChronicleKind;
  title: string;
  detail: string;
  zoneName: string;
  depth: number;
  owX: number;
  owY: number;
  dedupeKey?: string;
  snap: ChronicleSnapshot;
}

export interface EncodeSnapshotInput {
  tiles: readonly Pick<TileCell, 'kind' | 'liquid' | 'fireTurns' | 'gasTurns' | 'isBecomingNook' | 'isAscensionPylon' | 'openDoor'>[];
  mapW: number;
  mapH: number;
  explored?: ArrayLike<number>;
  visible?: ArrayLike<number>;
  enemies?: readonly { x: number; y: number; hp: number }[];
  px: number;
  py: number;
  biome: OverworldBiome;
  depth: number;
}

const VALID_CELL_CHARS = new Set([' ', '.', '#', ':', '+', '>', '<', '&', '=', '~', '!', 'E', '@']);
const VALID_KINDS = new Set<string>(ALL_CHRONICLE_KINDS);

function clampText(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function encodeChronicleSnapshot(input: EncodeSnapshotInput): ChronicleSnapshot {
  const halfW = Math.floor(CHRONICLE_SNAP_W / 2);
  const halfH = Math.floor(CHRONICLE_SNAP_H / 2);
  const enemySet = new Set<number>();
  if (input.enemies) {
    for (const e of input.enemies) {
      if (e.hp > 0) enemySet.add(e.y * input.mapW + e.x);
    }
  }

  let cells = '';
  for (let dy = -halfH; dy <= halfH; dy++) {
    for (let dx = -halfW; dx <= halfW; dx++) {
      if (dx === 0 && dy === 0) {
        cells += '@';
        continue;
      }
      const x = input.px + dx;
      const y = input.py + dy;
      if (x < 0 || y < 0 || x >= input.mapW || y >= input.mapH) {
        cells += ' ';
        continue;
      }
      const idx = y * input.mapW + x;
      const t = input.tiles[idx];
      if (!t) {
        cells += ' ';
        continue;
      }
      const seen =
        (!input.explored || input.explored[idx] === 1) ||
        (input.visible ? input.visible[idx] === 1 : false);
      if (!seen) {
        cells += ' ';
        continue;
      }
      if ((input.visible ? input.visible[idx] === 1 : true) && enemySet.has(idx)) {
        cells += 'E';
        continue;
      }
      if ((t.fireTurns ?? 0) > 0 || (t.gasTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava') {
        cells += '!';
        continue;
      }
      if (t.isBecomingNook || t.isAscensionPylon || t.kind === 'furniture') {
        cells += '=';
        continue;
      }
      switch (t.kind) {
        case 'wall':
        case 'pillar':
          cells += '#';
          break;
        case 'rubble':
          cells += ':';
          break;
        case 'door':
        case 'vault_door':
          cells += t.openDoor ? '.' : '+';
          break;
        case 'stairs_down':
          cells += '>';
          break;
        case 'stairs_up':
          cells += '<';
          break;
        case 'shrine':
          cells += '&';
          break;
        case 'floor':
          cells += t.liquid ? '~' : '.';
          break;
        default:
          cells += '.';
      }
    }
  }

  return {
    w: CHRONICLE_SNAP_W,
    h: CHRONICLE_SNAP_H,
    biome: input.biome,
    depth: input.depth,
    cells,
  };
}

export function appendChronicleEntry(
  existing: readonly ChronicleEntry[] | undefined,
  entry: ChronicleEntry
): ChronicleEntry[] {
  const list = existing ? [...existing] : [];
  if (entry.dedupeKey && list.some((e) => e.dedupeKey === entry.dedupeKey)) {
    return list;
  }
  const clean: ChronicleEntry = {
    ...entry,
    title: clampText(entry.title, TITLE_MAX),
    detail: clampText(entry.detail, DETAIL_MAX),
  };
  list.push(clean);
  if (list.length > CHRONICLE_MAX_ENTRIES) {
    return list.slice(list.length - CHRONICLE_MAX_ENTRIES);
  }
  return list;
}

export function hydrateChronicle(raw: unknown): ChronicleEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ChronicleEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const kind = typeof e.kind === 'string' && VALID_KINDS.has(e.kind) ? (e.kind as ChronicleKind) : null;
    const snapRaw = e.snap && typeof e.snap === 'object' ? (e.snap as Record<string, unknown>) : null;
    if (!kind || !snapRaw) continue;
    const w = typeof snapRaw.w === 'number' ? Math.floor(snapRaw.w) : CHRONICLE_SNAP_W;
    const h = typeof snapRaw.h === 'number' ? Math.floor(snapRaw.h) : CHRONICLE_SNAP_H;
    const rawCells = typeof snapRaw.cells === 'string' ? snapRaw.cells : '';
    if (w !== CHRONICLE_SNAP_W || h !== CHRONICLE_SNAP_H || rawCells.length !== w * h) continue;
    let validCells = true;
    for (let i = 0; i < rawCells.length; i++) {
      if (!VALID_CELL_CHARS.has(rawCells[i])) {
        validCells = false;
        break;
      }
    }
    if (!validCells) continue;
    const title = clampText(e.title, TITLE_MAX);
    if (!title) continue;
    out.push({
      id: typeof e.id === 'string' ? e.id.slice(0, 48) : `chr-h-${out.length}`,
      turn: typeof e.turn === 'number' && Number.isFinite(e.turn) ? Math.max(0, Math.floor(e.turn)) : 0,
      kind,
      title,
      detail: clampText(e.detail, DETAIL_MAX),
      zoneName: clampText(e.zoneName, 64),
      depth: typeof e.depth === 'number' && Number.isFinite(e.depth) ? Math.max(0, Math.floor(e.depth)) : 0,
      owX: typeof e.owX === 'number' && Number.isFinite(e.owX) ? Math.floor(e.owX) : 0,
      owY: typeof e.owY === 'number' && Number.isFinite(e.owY) ? Math.floor(e.owY) : 0,
      ...(typeof e.dedupeKey === 'string' && e.dedupeKey ? { dedupeKey: e.dedupeKey.slice(0, 80) } : {}),
      snap: {
        w,
        h,
        biome: (typeof snapRaw.biome === 'string' ? snapRaw.biome : 'salt_dunes') as OverworldBiome,
        depth: typeof snapRaw.depth === 'number' && Number.isFinite(snapRaw.depth) ? Math.max(0, Math.floor(snapRaw.depth)) : 0,
        cells: rawCells,
      },
    });
  }
  return out.length > CHRONICLE_MAX_ENTRIES ? out.slice(out.length - CHRONICLE_MAX_ENTRIES) : out;
}

export interface ChronicleSummary {
  milestones: number;
  deepestDepth: number;
  bosses: number;
  lore: number;
  endings: number;
}

export function getChronicleSummary(entries: readonly ChronicleEntry[] | undefined): ChronicleSummary {
  const list = entries ?? [];
  let deepestDepth = 0;
  let bosses = 0;
  let lore = 0;
  let endings = 0;
  for (const e of list) {
    if (e.depth > deepestDepth) deepestDepth = e.depth;
    if (e.kind === 'boss') bosses++;
    else if (e.kind === 'lore') lore++;
    else if (e.kind === 'ending') endings++;
  }
  return {
    milestones: list.length,
    deepestDepth,
    bosses,
    lore,
    endings,
  };
}
