/**
 * Caverns of Tob engine: containers: furnishing, opening, taking and storing.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { FactionId } from '../tobFactions';
import { DUNGEON_CONTAINER_META, type DungeonContainerKind } from '../tobLoot';
import { LID_NOISE } from '../tobStealth';
import { advanceScheduler } from '../../tobEngine';
import type { ContainerOwner, TileCell, TileFeature, TobGameState, TobItem } from './model';
import {
  MAP_W,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
} from './core';
import { AMMO_LABELS } from './defs';
import { ITEM_TEMPLATES, type ItemTemplate } from './itemTemplates';
import { createItemFromTemplate, pickWeightedItemTemplate } from './items';
import { getSleepersInEarshot, makeNoise } from './stealth';
import { type CrimeSceneInput, findCrimeWitnesses, reportCrime } from './crime';

/** Bedside chests per town; the rest of a town's goods sit on its shelves. */
const TOWN_CHEST_MAX = 2;

/**
 * Stocks the huts of a surface zone: a shelf holds a household's food and simples (ammunition beside a
 * workbench), and up to TOWN_CHEST_MAX sleeping rooms get a chest in a corner that blocks no one's way.
 * With a `town` the stores belong to whoever lives in that room, else to the town; with null the hut is
 * abandoned and free to search. Call after the residents are placed.
 */
export function furnishHomes(state: TobGameState, occupied: Set<number>, town: ContainerOwner | null): void {
  const steps: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const seen = new Set<number>();
  const sleepingRooms: Array<{ floor: number[]; beds: number[]; owner?: ContainerOwner }> = [];
  const pantry = ITEM_TEMPLATES.filter((t) => Boolean(t.ingredientKind));
  const canteen = ITEM_TEMPLATES.find((t) => t.kind === 'waterskin' && t.waterDrams);
  const munitions = ITEM_TEMPLATES.filter((t) => t.kind === 'ammo');
  const stock = (i: number, feature: 'shelf' | 'chest', tpls: Array<ItemTemplate | undefined>, owner?: ContainerOwner) => {
    const loot = tpls
      .filter((t): t is ItemTemplate => Boolean(t))
      .map((t) => createItemFromTemplate(state, t, i % MAP_W, Math.floor(i / MAP_W)));
    state.tiles[i] = { ...state.tiles[i], kind: 'furniture', feature, liquid: null, container: { loot, opened: false, owner } };
  };

  for (let start = 0; start < state.tiles.length; start++) {
    if (seen.has(start) || state.tiles[start].kind !== 'floor' || state.tiles[start].feature !== 'hut_floor') continue;
    const floor = [start];
    const fittings = new Set<number>();
    seen.add(start);
    for (let q = 0; q < floor.length; q++) {
      for (const [dx, dy] of steps) {
        const nx = (floor[q] % MAP_W) + dx;
        const ny = Math.floor(floor[q] / MAP_W) + dy;
        if (!inBounds(nx, ny)) continue;
        const ni = idxOf(nx, ny);
        const t = state.tiles[ni];
        if (t.kind === 'furniture') fittings.add(ni);
        else if (t.kind === 'floor' && t.feature === 'hut_floor' && !seen.has(ni)) {
          seen.add(ni);
          floor.push(ni);
        }
      }
    }
    const resident = town
      ? state.enemies.find((e) => e.isMerchant && !e.isFollower && floor.includes(idxOf(e.x, e.y)))
      : undefined;
    const owner = town && resident ? { ...town, label: resident.name, npcId: resident.id } : (town ?? undefined);
    const has = (f: TileFeature) => [...fittings].filter((i) => state.tiles[i].feature === f);
    const shelfPool = has('workbench').length > 0 ? munitions : pantry;
    for (const i of has('shelf')) {
      if (state.tiles[i].container) continue;
      const tpls = Array.from({ length: randInt(state, 1, 2) }, () => pickOne(state, shelfPool));
      if (shelfPool === pantry && canteen && nextRand(state) < 0.2) tpls[0] = canteen;
      stock(i, 'shelf', tpls, owner);
    }
    if (town && has('bed').length > 0) sleepingRooms.push({ floor, beds: has('bed'), owner });
  }

  const biome = state.overworld[owIdxOf(state.owX, state.owY)]?.originBiome;
  const ring: Array<[number, number]> = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  for (let placed = 0; placed < TOWN_CHEST_MAX && sleepingRooms.length > 0; ) {
    const room = sleepingRooms.splice(randInt(state, 0, sleepingRooms.length - 1), 1)[0];
    const spots = room.floor.filter((i) => {
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      const t = state.tiles[i];
      if (occupied.has(i) || t.liquid || t.isBecomingNook || getActorAt(state, x, y)) return false;
      if (state.groundItems.some((it) => it.x === x && it.y === y)) return false;
      const around = ring.map(([dx, dy]) => state.tiles[idxOf(x + dx, y + dy)]);
      if (around.some((a) => a.kind === 'door')) return false;
      // One unbroken run of open ground around the spot: filling it cannot cut the room in two.
      const open = around.map((a) => isWalkableTile(a.kind));
      return open.filter((o, k) => o && !open[(k + 7) % 8]).length === 1;
    });
    if (spots.length === 0) continue;
    const bedside = (i: number) =>
      Math.min(...room.beds.map((b) => Math.abs((b % MAP_W) - (i % MAP_W)) + Math.abs(Math.floor(b / MAP_W) - Math.floor(i / MAP_W))));
    const spot = spots.reduce((best, i) => (bedside(i) < bedside(best) ? i : best));
    const tpls = Array.from({ length: randInt(state, 1, 2) }, () =>
      pickWeightedItemTemplate(state, { depth: 0, biome, mode: 'floor' })
    );
    stock(spot, 'chest', tpls, room.owner);
    occupied.add(spot);
    placed++;
  }
}

/** Opening someone's stores is theft unless its owner shares a water-bond with you and is still friendly. */
export function isContainerForbidden(state: TobGameState, tile: TileCell): boolean {
  const owner = tile.container?.owner;
  if (!owner || tile.container?.opened) return false;
  return isStoreGuarded(state, owner);
}

/** Whether these stores' keeper would call taking from them theft: anyone but a water-sib still at peace with you. */
export function isStoreGuarded(state: TobGameState, owner: ContainerOwner): boolean {
  const keeper = owner.npcId ? state.enemies.find((e) => e.id === owner.npcId && e.hp > 0) : undefined;
  return !(keeper?.waterRitualDone && !isHostileToPlayer(state, keeper));
}

/** Quirk batch 5: what a store spills when it is burned or melted. Guarded goods stay their owners' on the floor. */
export function spillStore(state: TobGameState, x: number, y: number, owner: ContainerOwner | undefined, items: TobItem[]): void {
  const owned = owner && isStoreGuarded(state, owner) ? owner : undefined;
  for (const it of items) {
    state.groundItems.push(owned ? { ...it, x, y, ownerFaction: owned.faction, ownerLabel: owned.label } : { ...it, x, y });
  }
}

/**
 * Phase 13.1 / 23: bump-open a container. Its contents stay inside and its window opens
 * (state.openContainer); returns true if time passes. Copy-on-write tile. Owned stores warn on the
 * first bump (no time passes) and are broken into on the second; reopening a searched one is free.
 */
export function openDungeonContainer(state: TobGameState, cx: number, cy: number): boolean {
  const i = idxOf(cx, cy);
  const tile = state.tiles[i];
  const box = tile.container;
  if (!box) return false;
  const kind = (tile.feature ?? 'chest') as DungeonContainerKind;
  const meta = DUNGEON_CONTAINER_META[kind] ?? DUNGEON_CONTAINER_META.chest;
  if (box.opened) {
    state.openContainer = { x: cx, y: cy, zoneKey: getZoneKeyHere(state) };
    return false;
  }
  let forced = false;
  if (box.owner && isContainerForbidden(state, tile)) {
    const thing = 'household goods';
    const scene: CrimeSceneInput = { x: cx, y: cy, victimFaction: box.owner.faction, thing };
    const key = `${state.turn}:${cx}:${cy}:open`;
    if (state.theftWarnKey !== key) {
      state.theftWarnKey = key;
      const watcher = findCrimeWitnesses(state, scene).witnesses[0];
      const sleepers = getSleepersInEarshot(state, cx, cy, LID_NOISE);
      const earshot = sleepers.length === 0 ? '' : sleepers.length === 1 ? ` ${sleepers[0].name} sleeps within earshot of the lid.` : ` ${sleepers.length} sleepers lie within earshot of the lid.`;
      pushLog(
        state,
        `This ${meta.name} belongs to ${box.owner.label}${watcher ? `, and ${watcher.name} is watching` : '. No one is watching'}.${earshot} Bump it again to steal from it.`,
        watcher || sleepers.length > 0 ? 'damage' : 'info'
      );
      return false;
    }
    forced = true;
    // Post-audit: a forced lid is loud. It wakes the household first, and whoever wakes in sight of it is a witness.
    if (getSleepersInEarshot(state, cx, cy, LID_NOISE).length > 0) {
      pushLog(state, `The ${meta.name}'s lid gives with a groan of old hinges.`, 'damage');
      makeNoise(state, cx, cy, LID_NOISE, false);
    }
    if (reportCrime(state, 'theft', scene) === 0) pushLog(state, 'No one sees you at it.', 'info');
  } else if (box.owner) {
    pushLog(state, `${box.owner.label} has shared water with you, and opens the household stores to a friend.`, 'water');
  }
  state.tiles = state.tiles.slice();
  state.tiles[i] = { ...tile, container: { ...box, loot: [...box.loot], opened: true, ...(forced ? { forced: true } : {}) } };
  state.openContainer = { x: cx, y: cy, zoneKey: getZoneKeyHere(state) };
  if (box.loot.length === 0) {
    pushLog(state, `${meta.openLine} ${meta.emptyLine}`, 'info');
  } else {
    pushLog(state, `${meta.openLine} Inside: ${box.loot.length} thing${box.loot.length === 1 ? '' : 's'}.`, 'loot');
  }
  state.pendingAudio.push('pickup');
  return true;
}

/** Phase 23: which zone the pilgrim stands in, so a container window never outlives its zone. */
export function getZoneKeyHere(state: TobGameState): string {
  return `${state.owX},${state.owY},${state.depth},${state.zoneName}`;
}

export interface OpenContainerView {
  x: number;
  y: number;
  kind: DungeonContainerKind;
  name: string;
  loot: TobItem[];
  owner?: ContainerOwner;
}

/** Phase 23: the container whose window is open, if it is still within reach. Changes nothing. */
export function getOpenContainer(state: TobGameState): OpenContainerView | null {
  const oc = state.openContainer;
  if (!oc || state.viewMode !== 'local' || state.gameOver || oc.zoneKey !== getZoneKeyHere(state)) return null;
  if (Math.max(Math.abs(oc.x - state.player.x), Math.abs(oc.y - state.player.y)) > 1) return null;
  const tile = state.tiles[idxOf(oc.x, oc.y)];
  if (!tile?.container) return null;
  const kind = (tile.feature ?? 'chest') as DungeonContainerKind;
  const meta = DUNGEON_CONTAINER_META[kind] ?? DUNGEON_CONTAINER_META.chest;
  return { x: oc.x, y: oc.y, kind, name: meta.name, loot: tile.container.loot, owner: tile.container.owner };
}

export function performCloseContainer(prev: TobGameState): TobGameState {
  return prev.openContainer ? { ...prev, openContainer: null } : prev;
}

/** Puts a found item where it belongs: water into the reserve, ammunition into the pouch, the rest into the pack. */
export function receiveItem(state: TobGameState, found: TobItem, stolenFrom?: FactionId): string {
  const p = state.player;
  if (found.kind === 'waterskin' && found.waterDrams) {
    p.waterDrams += found.waterDrams;
    return `${found.waterDrams} drams of fresh water`;
  }
  if (found.kind === 'ammo' && found.ammoKind && found.ammoCount) {
    const pool = p.ammoPool ?? { arrow: p.ammo, slug: 0, cell: 0 };
    pool[found.ammoKind] = (pool[found.ammoKind] ?? 0) + found.ammoCount;
    p.ammoPool = pool;
    p.ammo = pool.arrow + pool.slug + pool.cell;
    return `${found.ammoCount} ${AMMO_LABELS[found.ammoKind]}`;
  }
  p.inventory.push({ ...found, x: undefined, y: undefined, ownerFaction: undefined, ownerLabel: undefined, stolenFrom: stolenFrom ?? found.stolenFrom });
  return found.unidentified ? found.unidentifiedName || 'a strange artifact' : found.name;
}

/** Phase 23: take one thing (or 'all') out of the open container. One action, whatever the count. */
export function performTakeFromContainer(prev: TobGameState, itemId: string | 'all'): TobGameState {
  const box = getOpenContainer(prev);
  if (!box) return prev;
  const taking = itemId === 'all' ? box.loot : box.loot.filter((it) => it.id === itemId);
  if (taking.length === 0) return prev;
  const state = cloneForMutation(prev);
  const i = idxOf(box.x, box.y);
  const tile = state.tiles[i];
  const ids = new Set(taking.map((it) => it.id));
  state.tiles[i] = { ...tile, container: { ...tile.container!, loot: tile.container!.loot.filter((it) => !ids.has(it.id)) } };
  // Goods taken from a store that was broken into are stolen goods, wherever they go next.
  const owner = tile.container!.owner;
  const stolenFrom = owner && tile.container!.forced ? owner.faction : undefined;
  const got = taking.map((it) => receiveItem(state, it, stolenFrom));
  pushLog(state, `From the ${box.name} you take ${got.join(', ')}.`, 'loot');
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Phase 23: put something from the pack into the open container. Quest goods stay with you. */
export function performStoreInContainer(prev: TobGameState, itemId: string): TobGameState {
  const box = getOpenContainer(prev);
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!box || !item) return prev;
  const state = cloneForMutation(prev);
  if (item.questId) {
    pushLog(state, `You keep the ${item.name} on you. Someone is waiting for it.`, 'info');
    return state;
  }
  const i = idxOf(box.x, box.y);
  const tile = state.tiles[i];
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  // Stolen goods put back in their owners' own store are theirs again.
  const returned = Boolean(item.stolenFrom) && item.stolenFrom === tile.container!.owner?.faction;
  const stored: TobItem = { ...item, x: undefined, y: undefined, stolenFrom: returned ? undefined : item.stolenFrom };
  state.tiles[i] = { ...tile, container: { ...tile.container!, loot: [...tile.container!.loot, stored] } };
  pushLog(
    state,
    returned
      ? `You put the ${item.name} back where it belongs.`
      : `You stow ${item.unidentified ? item.unidentifiedName || 'a strange artifact' : item.name} in the ${box.name}.`,
    'info'
  );
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
