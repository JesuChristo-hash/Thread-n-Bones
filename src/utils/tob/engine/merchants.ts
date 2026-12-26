/**
 * Caverns of Tob engine: merchants: stock, purses, restocking, town essentials and the road kit.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { FUGITIVE_SHUN_LINE } from '../tobFugitive';
import {
  type KitOffer,
  ROAD_KIT_MAX_LEVEL,
  type RoadKitId,
  type RoadKitStep,
  TOWN_ESSENTIALS,
  getMissingEssentials,
  getRoadAdvice,
  getRoadKitSteps,
  pickEssentialSeller,
} from '../tobRoadKit';
import { SHUN_LINE } from '../tobSump';
import { MERCHANT_RESTOCK_TURNS, getTradeBuyPrice } from '../tobTrade';
import { MERCHANT_SPECIALTY_TAG_BOOSTS, type MerchantSpecialty } from '../tobVillages';
import type { TobActor, TobGameState, TobItem } from './model';
import { nextRand, owIdxOf, pickOne, pushLog } from './core';
import { ITEM_TEMPLATES } from './itemTemplates';
import { buildBodyParts, getActorAV, getMissileAmmoKind, getShotsLeft, hasCybernetic } from './stats';
import { createItemFromTemplate, pickWeightedItemTemplate } from './items';
import { createCodexItem } from './sultans';
import { isShunnedByTowns } from './act3';
import { isInSettlementTown } from './towns';
import { canBarterWith, getTradeTerms } from './trade';

function buildCaravanStock(
  state: TobGameState,
  merchantName?: string,
  specialty?: MerchantSpecialty
): TobItem[] {
  const stock: TobItem[] = [];
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const tagBoosts = specialty ? MERCHANT_SPECIALTY_TAG_BOOSTS[specialty] : undefined;
  const effectiveBiome = owTile?.originBiome ?? owTile?.biome;
  for (let i = 0; i < 5; i++) {
    const tpl = pickWeightedItemTemplate(state, {
      depth: state.depth + (specialty === 'tinker' || specialty === 'arms' ? 2 : 1),
      biome: effectiveBiome,
      landmarkId: owTile?.landmarkId,
      tagBoosts,
      mode: 'merchant',
    });
    if (tpl) stock.push(createItemFromTemplate(state, tpl));
  }
  const ammoPoolTpls = ITEM_TEMPLATES.filter((it) => it.kind === 'ammo');
  for (const aTpl of ammoPoolTpls) {
    stock.push(createItemFromTemplate(state, aTpl));
  }
  const recoilerTpl = ITEM_TEMPLATES.find((it) => it.recoilerKind === 'oakhaven');
  if (recoilerTpl) stock.push(createItemFromTemplate(state, recoilerTpl));
  const ingTpls = ITEM_TEMPLATES.filter((it) => Boolean(it.ingredientKind));
  if (ingTpls.length > 0) {
    stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  }
  stock.push(createCodexItem(state));

  // Specialty signature stock (distinct merchant identity per settlement)
  if (specialty === 'provisions') {
    const canteenTpl = ITEM_TEMPLATES.find((it) => it.kind === 'waterskin' && it.waterDrams);
    if (canteenTpl) stock.push(createItemFromTemplate(state, canteenTpl));
    const skinTpl = ITEM_TEMPLATES.find((it) => it.vesselKind === 'waterskin' && !it.liquidKind);
    if (skinTpl) stock.push(createItemFromTemplate(state, skinTpl));
    stock.push(createBrinefatLamp(state));
    if (ingTpls.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  } else if (specialty === 'arms') {
    const wepTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { weapon: 4.0, tech: 1.8 },
      mode: 'merchant',
    });
    if (wepTpl) stock.push(createItemFromTemplate(state, wepTpl));
  } else if (specialty === 'armor') {
    const armTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { armor: 4.0, salvage: 1.6 },
      mode: 'merchant',
    });
    if (armTpl) stock.push(createItemFromTemplate(state, armTpl));
  } else if (specialty === 'apothecary') {
    const tonicTpl = pickWeightedItemTemplate(state, {
      depth: state.depth + 2,
      biome: effectiveBiome,
      tagBoosts: { tonic: 4.0, organic: 2.5 },
      mode: 'merchant',
    });
    if (tonicTpl) stock.push(createItemFromTemplate(state, tonicTpl));
    if (ingTpls.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, ingTpls)));
  }

  // Tinker Data Disks: tinker specialists always stock schematics; caravans occasionally carry one.
  const diskTpls = ITEM_TEMPLATES.filter((it) => Boolean(it.dataDiskRecipeId));
  if (diskTpls.length > 0) {
    const isTinkerSpecialist =
      specialty === 'tinker' || Boolean(merchantName && /Yael|Vex|Tinker/i.test(merchantName));
    if (isTinkerSpecialist) {
      const t2Disks = diskTpls.filter((d) => d.minDepth <= 2);
      const first = t2Disks.length > 0 ? pickOne(state, t2Disks) : pickOne(state, diskTpls);
      stock.push(createItemFromTemplate(state, first));
      const others = diskTpls.filter((d) => d.name !== first.name);
      if (others.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, others)));
    } else if (nextRand(state) < 0.45) {
      const eligibleDisks = diskTpls.filter((d) => d.minDepth <= state.depth + 2);
      if (eligibleDisks.length > 0) stock.push(createItemFromTemplate(state, pickOne(state, eligibleDisks)));
    }
  }
  return stock;
}

/**
 * Phase 21: whatever else its caravans bring, a settlement never runs out of the road kit: cheap plate for
 * four places, a gun, a salve and a light. With `only`, that trader alone takes on what is missing.
 */
export function stockTownEssentials(state: TobGameState, only?: TobActor): void {
  if (state.depth !== 0 || state.overworld[owIdxOf(state.owX, state.owY)]?.biome !== 'settlement') return;
  const traders = state.enemies.filter((e) => e.isMerchant && e.hp > 0 && !e.isFollower && !e.isTemporalClone && e.shopStock && !sellsProduce(e));
  for (const need of getMissingEssentials(traders.flatMap((t) => t.shopStock ?? []))) {
    const seller = only ?? pickEssentialSeller(need, traders);
    const tpl = ITEM_TEMPLATES.find((t) => t.name === need.stock);
    if (!seller) continue;
    const ware = need.kit === 'light' ? createBrinefatLamp(state) : tpl && createItemFromTemplate(state, tpl);
    if (ware) seller.shopStock = [...(seller.shopStock ?? []), ware];
  }
}

export type RoadKitLine = RoadKitStep & { offer?: KitOffer };

/** The cheapest ware in this town that closes a gap in the kit, by the pilgrim's own prices. */
function findKitOffer(state: TobGameState, kit: RoadKitId, gun: TobItem | undefined): KitOffer | undefined {
  const p = state.player;
  const worn = (slot?: string) => {
    const parts = p.bodyParts.filter((bp) => !bp.severed && bp.slot === slot);
    return parts.length === 0 ? Infinity : Math.min(...parts.map((bp) => bp.equipped?.av ?? 0));
  };
  const fits = (w: TobItem): boolean => {
    if (kit === 'recall') return Boolean(w.recoilerKind);
    if (kit === 'gun' && gun) return w.kind === 'ammo' && w.ammoKind === getMissileAmmoKind(gun);
    return TOWN_ESSENTIALS.some((e) => e.kit === kit && e.fits(w)) && (kit !== 'armor' || (w.av ?? 0) > worn(w.slot));
  };
  let best: KitOffer | undefined;
  for (const npc of state.enemies) {
    if (!npc.isMerchant || !npc.shopStock?.length || !canBarterWith(state, npc)) continue;
    const terms = getTradeTerms(state, npc);
    for (const w of npc.shopStock) {
      if (!fits(w)) continue;
      const cost = getTradeBuyPrice(w, terms);
      if (!best || cost < best.cost) best = { seller: npc.name, item: w.name, cost };
    }
  }
  return best;
}

/** What a new pilgrim should own before a long road, and who here sells what is missing. Changes nothing. */
export function getRoadKit(state: TobGameState): RoadKitLine[] {
  const p = state.player;
  const guns = [...p.inventory, ...p.bodyParts.flatMap((bp) => (!bp.severed && bp.equipped ? [bp.equipped] : []))].filter(
    (it) => it.kind === 'weapon' && it.slot === 'missile' && getMissileAmmoKind(it) !== 'arrow'
  );
  const gun = [...guns].sort((a, b) => getShotsLeft(p, b) - getShotsLeft(p, a))[0];
  const steps = getRoadKitSteps({
    av: getActorAV(p),
    gunShots: gun ? getShotsLeft(p, gun) : -1,
    heals: p.inventory.filter((it) => it.tonicKind === 'salve' || it.tonicKind === 'ubernostrum' || it.ingredientKind === 'witchwood').length,
    hasLight:
      p.mutations.includes('lantern_eyes') ||
      hasCybernetic(p, 'night_vision') ||
      hasCybernetic(p, 'nocturnal_thermograph') ||
      p.inventory.some((it) => it.lightSource) ||
      p.bodyParts.some((bp) => !bp.severed && bp.equipped?.lightSource),
    hasRecall: p.inventory.some((it) => it.recoilerKind),
  });
  return steps.map((s) => (s.done ? s : { ...s, offer: findKitOffer(state, s.id, gun) }));
}

/** Townsfolk who live by their own produce have time to advise a new pilgrim. Null once the kit is outgrown. */
export function getTownAdvice(state: TobGameState, npc: TobActor): string | null {
  // Act III under the Flood: what an anathematised pilgrim hears instead, whatever their level.
  if (npc.isMerchant && !npc.isFollower && state.depth === 0 && npc.faction === 'merchants' && isInSettlementTown(state) && isShunnedByTowns(state)) return state.fugitive ? FUGITIVE_SHUN_LINE : SHUN_LINE;
  if (state.player.level > ROAD_KIT_MAX_LEVEL || state.depth !== 0 || !npc.isMerchant || !sellsProduce(npc) || npc.isFollower) return null;
  const turn = state.enemies.filter((e) => e.isMerchant && sellsProduce(e)).findIndex((e) => e.id === npc.id);
  if (turn < 0) return null;
  const kit = getRoadKit(state);
  return getRoadAdvice(kit, Object.fromEntries(kit.map((s) => [s.id, s.offer])), turn);
}

/** Residents sell what they grow or make, not the caravan's general stock. */
const PRODUCE_SELLERS = new Set(['Farmer Odile', 'Goatherd Pell', 'Sefa the Basket-Weaver']);

export function sellsProduce(npc: TobActor): boolean {
  return npc.merchantSpecialty === 'produce' || PRODUCE_SELLERS.has(npc.name.replace(/^Clone of /, ''));
}

export function buildProduceStock(state: TobGameState): TobItem[] {
  const produce = ITEM_TEMPLATES.filter((t) => Boolean(t.ingredientKind));
  return [0, 1, 2].map(() => createItemFromTemplate(state, pickOne(state, produce)));
}

/** Sold by every provisioner and given for the first errand; kept out of ITEM_TEMPLATES so loot rolls are untouched. */
export function createBrinefatLamp(state: { nextId: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: 'Brinefat Lamp',
    kind: 'armor',
    slot: 'arm',
    glyph: '(',
    color: '#fbbf24',
    fovBonus: 1,
    lightSource: true,
    valueDrams: 14,
    weight: 2,
    description: 'Tin lamp fed on rendered brine-fat, strapped to the forearm. Worn, it burns away the sight penalty of night. FOV +1.',
  };
}

export function getMerchantPurse(npc: TobActor): number {
  if (sellsProduce(npc)) return 25;
  return npc.id.startsWith('mayor-') ? 50 : 70;
}

/** Turns until this merchant's next restock; 0 means it happens the next time you talk. */
export function getMerchantRestockIn(state: TobGameState, npc: TobActor): number {
  if (!npc.isMerchant || npc.lastRestockTurn === undefined) return 0;
  return Math.max(0, npc.lastRestockTurn + MERCHANT_RESTOCK_TURNS - state.turn);
}

/**
 * Evaluated lazily when the player opens a conversation, so merchants in cached zones and old
 * saves catch up without a per-turn tick. Mutates `npc`; call only on a cloned state.
 */
export function restockMerchantIfDue(state: TobGameState, npc: TobActor): void {
  if (!npc.isMerchant || getMerchantRestockIn(state, npc) > 0) return;
  const hadStock = npc.shopStock !== undefined;
  // A contract's lost thing on this stall stays on it through a restock, and so do the one writ and the one recoiler ever sold.
  const questGoods = (npc.shopStock ?? []).filter((it) => it.questId || it.isRepWrit || it.reprogrammable);
  npc.shopStock = sellsProduce(npc)
    ? buildProduceStock(state)
    : buildCaravanStock(state, npc.name, npc.merchantSpecialty);
  npc.shopStock = [...npc.shopStock, ...questGoods];
  if (!sellsProduce(npc)) stockTownEssentials(state, npc);
  // Never confiscate water the player already spent here.
  npc.waterDrams = Math.max(npc.waterDrams ?? 0, getMerchantPurse(npc));
  npc.lastRestockTurn = state.turn;
  if (hadStock) pushLog(state, `${npc.name} has taken on fresh wares and water.`, 'info');
}

export function createMerchantActor(
  state: TobGameState,
  x: number,
  y: number,
  name: string,
  specialty?: MerchantSpecialty
): TobActor {
  const stock = buildCaravanStock(state, name, specialty);
  return {
    id: `merchant-${state.nextId++}`,
    name,
    isPlayer: false,
    isMerchant: true,
    waterRitualDone: false,
    shopStock: stock,
    lastRestockTurn: state.turn,
    faction: 'merchants',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: 45,
    maxHp: 45,
    attrs: { str: 16, agi: 16, tou: 18, int: 18, wil: 18, ego: 20 },
    baseAV: 4,
    baseDV: 8,
    quickness: 100,
    energy: 0,
    level: 3,
    xp: 0,
    xpReward: 40,
    glyph: 'D',
    color: '#38bdf8',
    spriteSlug: 'dromedary',
    naturalWeapon: {
      name: 'caravan staff',
      diceCount: 1,
      diceSides: 6,
      basePV: 5,
      maxPV: 7,
    },
    inventory: [],
    waterDrams: 70,
    thirst: 0,
    bleedTurns: 0,
    ammo: 12,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}
