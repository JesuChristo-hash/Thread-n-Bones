/**
 * Caverns of Tob engine: Sultans, relics, shrines, codices and secrets, and how people take to your body.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { DEEDS_VERSION, drawLaterDeeds } from '../tobDeeds';
import type { FourthNamePath } from '../tobEndings';
import { type FactionId, areActorsHostile, getFactionDisplayName } from '../tobFactions';
import { ZEALOT_SIGNATORY_LINE } from '../tobFugitive';
import { buildEffectiveFactionRep, enrichSultanRecords } from '../tobHistory';
import { generateProceduralCodex } from '../tobLore';
import { hashTile } from '../tobOverworldArt';
import {
  ACT2_STEP,
  CONTRACT_ABANDON_REP,
  FOURTH_NAME_PRICE,
  MAIN_QUEST_ID,
  MAIN_STEP,
  PARCEL_CONTENTS,
} from '../tobQuests';
import {
  type BodyLike,
  canDecodeSlateAnywhere,
  getBodyRemark,
  getBodyStanding,
  getMindPullChance,
  getTalkDownChance,
  getVisibleMarks,
  readsMinds,
} from '../tobReactions';
import { type SultanSecret, getSecretSalt, getSultanSecrets } from '../tobSecrets';
import { POCKETLESS, dealArchiveRubbings, hashText as hashStealth } from '../tobStealth';
import type {
  CyberneticId,
  OverworldBiome,
  OverworldTile,
  SultanRecord,
  TileCell,
  TobActor,
  TobGameState,
  TobItem,
  TobQuest,
} from './model';
import {
  LEGACY_OW_W,
  MAP_H,
  MAP_W,
  cloneForMutation,
  hashSeed,
  idxOf,
  inBounds,
  isHostileToPlayer,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  recordChronicleMilestone,
} from './core';
import { getActorEffectiveEgo, getActorEffectiveInt, getActorEffectiveWil } from './stats';
import { getReachableFloor } from './joinery';
import { checkQuestProgress, getMainQuest, getSultanTombDepth, isItemInWorld, isTownElder } from './quests';
import { isCherub } from './bosses';
import { getPersonalGrudgeDays, isInSettlementTown, provokeActor } from './towns';
import { getPilotBody } from './domination';
import { advanceScheduler } from './scheduler';
import { findShrineWrit } from './wildcards';

// ============================================================================
// Tier 4: Procedural Sultan History, Shrines, Engraved Relics, & Quests
// ============================================================================
const SULTAN_FIRST = ['Resheph', 'Eshmun', 'Khepri', 'Ozymar', 'Tebah', 'Uzziel', 'Nergal', 'Saboth', 'Malkor', 'Vespera'];
const SULTAN_EPITHET = [
  'the Salt-Crowned',
  'of the Glass Kilns',
  'Who Spoke to Rust',
  'the Cinder Pilgrim',
  'of the Seven Cisterns',
  'the Marrow-Scribe',
  'Breaker of Spindles',
  'the Brine-Eyed',
];
const SULTAN_ERAS = ['First Salt Epoch', 'Age of Vitreous Bone', 'Kiln Regency', 'Sunken Dusk'];
const SULTAN_RELIC_NOUNS = ['Astrolabe', 'Censer', 'Signet', 'Chalice', 'Diadem', 'Reliquary', 'Prism', 'Scepter'];
const SULTAN_RELIC_MATS = ['Crysteel', 'Vitreous', 'Ochre-Brass', 'Bone-Inlaid', 'Obsidian', 'Gilded'];
const SULTAN_DEEDS_A = [
  'forged a water-pact beneath the drying aquifers',
  'shattered the obsidian bell atop the Spindle Mountains',
  'mapped the whispering tunnels under the Kiln Ruins',
  'fed the hungry with luminous spores from the eastern marshes',
  'crowned a mechanical jackal to judge disputes of salt',
  'sealed a plague-vault with seven layers of molten glass',
];
const SULTAN_DEEDS_B = [
  'wept salt for forty nights until the Brine Mere rose',
  'bartered half a dynasty for a single dram of living water',
  'carved laws of chrome and bone into the living cavern walls',
  'vanished into the lower strata seeking the chrome sleepers',
  'raised twin cisterns that still hum with Eater machinery',
  'taught the guild-keepers to read futures in rusted gears',
];
const SULTAN_CULT_FACTIONS: FactionId[] = ['cult_1', 'cult_2', 'cult_3'];
const SULTAN_EXTRA_FACTIONS: FactionId[] = ['merchants', 'robots', 'zealots', 'chrome_zealots', 'apes'];

/** Where the Deep Sump opens: wet low ground first, never a town, a landmark or a Sultan's site. */
const DEEP_SUMP_BIOMES: readonly OverworldBiome[] = ['fungal_marshes', 'brine_reef', 'salt_canyons', 'river'];

/**
 * Act III groundwork: the tile the Deep Sump would open on, or null. Pure (hash of the seed, no RNG, no
 * `nextId`). It refuses any tile whose ground has ever been cached at any depth, so the Sump is always
 * generated fresh on first entry and never written into a zone the pilgrim has seen; and the pilgrim's own
 * tile and those around it, so it never opens underfoot.
 */
export function pickDeepSumpTile(state: TobGameState): { x: number; y: number } | null {
  const placed = state.overworld.find((t) => t.landmarkId === 'deep_sump');
  if (placed) return { x: placed.x, y: placed.y };
  const seen = new Set<string>();
  const keys = [...Object.keys(state.zoneCache ?? {}), ...Object.keys((state as { zoneCacheCompressed?: object }).zoneCacheCompressed ?? {})];
  for (const k of keys) {
    const p = k.split(':');
    seen.add(`${p[0]},${p[1]}`);
  }
  const salt = hashSeed(`${state.seed || 'tob'}:deep-sump`);
  const free = state.overworld.filter(
    (t) =>
      t.biome !== 'settlement' &&
      !t.settlementId &&
      !t.landmarkId &&
      t.historicSiteSultanIdx === undefined &&
      !seen.has(`${t.x},${t.y}`) &&
      Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY)) > 1
  );
  const wet = free.filter((t) => DEEP_SUMP_BIOMES.includes(t.originBiome ?? t.biome));
  const pool = wet.length > 0 ? wet : free;
  let best: OverworldTile | null = null;
  let bestH = Infinity;
  for (const t of pool) {
    const h = hashTile(t.x, t.y, salt);
    if (h < bestH) {
      bestH = h;
      best = t;
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

/**
 * Act III groundwork: puts the Deep Sump on the map (copy-on-write on `overworld`; call it on a mutable
 * state). Charting names it on screen; the ground itself is only built when the pilgrim first enters.
 * Returns whether it is on the map afterwards.
 */
export function chartDeepSump(state: TobGameState): boolean {
  const at = pickDeepSumpTile(state);
  if (!at) return false;
  const i = owIdxOf(at.x, at.y);
  const t = state.overworld[i];
  if (t.landmarkId === 'deep_sump') return true;
  state.overworld = state.overworld.slice();
  state.overworld[i] = { ...t, landmarkId: 'deep_sump', originBiome: t.originBiome ?? t.biome, name: 'The Deep Sump' };
  return true;
}

/**
 * Act III groundwork: lays the later deeds and the lease onto the run's Sultans, drawn from their own
 * stream (hashSeed(`${seed}:deeds`)), never the run's. A save without them, or drawn from older tables,
 * gains exactly what a fresh run of its seed would have.
 */
export function layerLaterDeeds(state: TobGameState): void {
  if (!Array.isArray(state.sultans) || state.sultans.length === 0) return;
  if (state.lease?.version === DEEDS_VERSION && state.sultans.every((s) => Array.isArray(s.laterDeeds))) return;
  const { deeds, lease } = drawLaterDeeds(state.sultans, { rngState: hashSeed(`${state.seed || 'tob'}:deeds`) });
  state.sultans = state.sultans.map((s) => ({ ...s, laterDeeds: deeds.get(s.index) ?? [] }));
  state.lease = lease;
}

export function generateSultanHistory(rng: { rngState: number }): SultanRecord[] {
  const usedNames = new Set<string>();
  const list: SultanRecord[] = [];
  for (let i = 0; i < 4; i++) {
    let name = pickOne(rng, SULTAN_FIRST);
    while (usedNames.has(name)) name = pickOne(rng, SULTAN_FIRST);
    usedNames.add(name);
    const epithet = pickOne(rng, SULTAN_EPITHET);
    const faction =
      i < SULTAN_CULT_FACTIONS.length
        ? SULTAN_CULT_FACTIONS[i]
        : pickOne(rng, SULTAN_EXTRA_FACTIONS);
    const relicName = `${pickOne(rng, SULTAN_RELIC_MATS)} ${pickOne(rng, SULTAN_RELIC_NOUNS)} of ${name}`;
    const deed1 = `In the ${SULTAN_ERAS[i]}, ${name} ${epithet} ${pickOne(rng, SULTAN_DEEDS_A)}.`;
    const deed2 = `Chronicles record that ${name} ${pickOne(rng, SULTAN_DEEDS_B)}.`;
    list.push({
      index: i,
      name,
      epithet,
      era: SULTAN_ERAS[i],
      faction,
      relicName,
      deeds: [deed1, deed2],
    });
  }
  return enrichSultanRecords(list, rng);
}

/**
 * Whether a stray stratum floor may hold this Sultan's relic. A Sultan with a tomb keeps the relic there
 * (the main quest, the errand and relic contracts all send you for it), and no relic is ever made twice.
 */
export function isFloorRelicFree(state: TobGameState, sultan: SultanRecord | undefined): boolean {
  return Boolean(sultan) && !sultan!.historicSiteCoords && !(state.relicsMinted ?? []).includes(sultan!.index);
}

export function createSultanRelic(
  state: TobGameState,
  sultan: SultanRecord,
  x: number,
  y: number
): TobItem {
  if (!(state.relicsMinted ?? []).includes(sultan.index)) state.relicsMinted = [...(state.relicsMinted ?? []), sultan.index];
  return {
    id: `item-${state.nextId++}`,
    name: sultan.relicName,
    kind: 'relic',
    glyph: '*',
    color: '#facc15',
    valueDrams: 95,
    description: `Engraved artifact of ${sultan.name} ${sultan.epithet}. ${sultan.deeds[0]}`,
    sultanIdx: sultan.index,
    loreText: sultan.deeds[0],
    x,
    y,
  };
}

export function createCodexItem(state: TobGameState, x?: number, y?: number): TobItem {
  const c = generateProceduralCodex(() => nextRand(state), state.sultans || [], state.depth);
  return {
    id: `codex-${state.nextId++}`,
    name: c.name,
    kind: 'consumable',
    glyph: c.glyph,
    color: c.color,
    sultanIdx: c.sultanIdx,
    loreText: c.bookExcerpt,
    isBook: true,
    bookRead: false,
    bookTitle: c.bookTitle,
    bookExcerpt: c.bookExcerpt,
    bookEra: c.bookEra,
    bookAuthor: c.bookAuthor,
    valueDrams: c.valueDrams,
    description: c.description,
    weight: 1,
    x,
    y,
  };
}

/** A Sultan's secrets as this run tells them (the tomb secret knows how deep the tomb lies). */
export function getSultanSecretsIn(state: TobGameState, sultan: SultanRecord): SultanSecret[] {
  return getSultanSecrets(sultan, {
    tombDepth: sultan.historicSiteCoords ? getSultanTombDepth(state, sultan.index) : undefined,
    sultans: state.sultans,
    runSalt: getSecretSalt(state.seed),
  });
}

export function revealHistoricSiteForSultan(state: TobGameState, sultanIdx: number): boolean {
  const sultan = state.sultans?.[sultanIdx];
  if (!sultan?.historicSiteCoords || !sultan.historicSiteName) return false;
  const idx = owIdxOf(sultan.historicSiteCoords.x, sultan.historicSiteCoords.y);
  const owTile = state.overworld[idx];
  if (!owTile) return false;
  if (owTile.historicSiteRevealed) return false;
  // Copy on write: cloneForMutation shares the overworld with the previous state.
  state.overworld = state.overworld.slice();
  state.overworld[idx] = { ...owTile, historicSiteRevealed: true, glyph: 'Ω', color: '#facc15' };
  pushLog(
    state,
    `Historic Site charted on your Overworld map: ${sultan.historicSiteName} (Ω at ${sultan.historicSiteCoords.x}, ${sultan.historicSiteCoords.y})!`,
    'system'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SITE CHARTED: Ω', color: '#fde047' });
  return true;
}

export function inspectShrine(state: TobGameState, tile: TileCell): void {
  const sultans = state.sultans || [];
  if (sultans.length === 0) return;
  const sIdx = (tile.shrineSultanIdx ?? 0) % sultans.length;
  const sultan = sultans[sIdx];
  const loreKey0 = `sultan-${sIdx}-0`;
  const loreKey1 = `sultan-${sIdx}-1`;
  const alreadyHas0 = state.discoveredLoreIds.includes(loreKey0);
  const loreKey = alreadyHas0 ? loreKey1 : loreKey0;
  const deedText = alreadyHas0 ? sultan.deeds[1] : sultan.deeds[0];

  if (tile.shrineInspected) {
    pushLog(state, `Shrine of ${sultan.name} ${sultan.epithet}: "${deedText}"`, 'system');
    revealHistoricSiteForSultan(state, sIdx);
    return;
  }

  tile.shrineInspected = true;
  state.shrinesInspected = (state.shrinesInspected ?? 0) + 1;
  if (!state.discoveredLoreIds.includes(loreKey)) {
    state.discoveredLoreIds = [...state.discoveredLoreIds, loreKey];
  }
  recordChronicleMilestone(
    state,
    'lore',
    `Shrine of ${sultan.name}`,
    deedText,
    `shrine:${loreKey}`
  );
  state.player.xp += 25;
  state.factionRep[sultan.faction] = (state.factionRep[sultan.faction] ?? 0) + 50;

  pushLog(
    state,
    `You read the Shrine of ${sultan.name} ${sultan.epithet}: "${deedText}" (+25 XP, +50 ${getFactionDisplayName(sultan.faction, state.sultans)} rep)`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+25 XP LORE', color: '#fde047' });
  revealHistoricSiteForSultan(state, sIdx);
  findShrineWrit(state);
  state.pendingAudio.push('mutation');
  checkQuestProgress(state);
}

/** Pays a quest out and returns it closed. The caller stores it. */
export function completeQuest(state: TobGameState, q: TobQuest): TobQuest {
  let rep = q.rewardRep ?? 50;
  let drams = q.rewardDrams;
  if (q.sparedBonus && q.spared) {
    const bonus = q.sparedBonus * q.spared;
    drams += bonus;
    pushLog(state, `${q.giver} counts the ones you brought round alive: +${bonus} drams.`, 'water');
  }
  if (q.kind === 'deliver' && q.parcelOpened && (PARCEL_CONTENTS[q.itemName ?? '']?.noticed ?? true)) {
    drams = Math.floor(drams / 2);
    rep = -CONTRACT_ABANDON_REP;
    pushLog(state, `${q.toName ?? 'The recipient'} turns the ${q.itemName} over and sees it has been opened. Half pay, and the Guild hears of it.`, 'damage');
  }
  q = { ...q, rewardDrams: drams, rewardRep: rep };
  getPilotBody(state).waterDrams += q.rewardDrams;
  state.player.xp += q.rewardXp;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) + rep;
  pushLog(state, `QUEST COMPLETE: ${q.title}! Reward: +${q.rewardDrams} drams, +${q.rewardXp} XP, ${rep >= 0 ? '+' : ''}${rep} Water Guild rep.`, 'crit');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'QUEST COMPLETE!', color: '#4ade80' });
  state.pendingAudio.push('mutation');
  return { ...q, progress: q.targetCount, completed: true };
}

/** Unlocks the Fourth Sultan's override name during Act II if not yet known. */
export function unlockFourthName(state: TobGameState, sourceLine: string, path: FourthNamePath): void {
  if (state.fourthNameKnown) return;
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME) return;
  state.fourthNameKnown = true;
  state.fourthNamePath = path;
  pushLog(state, sourceLine, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FOURTH NAME KNOWN', color: '#fde047' });
}

/** Where an identified Fourth-Reign Slate reads: beside (or on) a Sultan Shrine or a Becoming Nook. */
export function isSlateReadingSpot(state: TobGameState): boolean {
  if (state.viewMode !== 'local') return false;
  const { x, y } = state.player;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!inBounds(x + dx, y + dy)) continue;
      const t = state.tiles[idxOf(x + dx, y + dy)];
      if (t?.kind === 'shrine' || t?.isBecomingNook) return true;
    }
  return false;
}

/** The slate path to the Fourth Name: identified (by Examine) and brought to a shrine or Nook. */
export function decodeSlateNearby(state: TobGameState): void {
  if (state.fourthNameKnown) return;
  const slate = state.player.inventory.find((i) => i.id === 'act2-fourth-slate');
  if (!slate || slate.unidentified) return;
  if (isSlateReadingSpot(state)) {
    unlockFourthName(state, 'In a Sultan’s presence the Fourth-Reign Slate wakes: its cipher unfolds, and the Fourth Sultan’s name is yours!', 'slate');
  } else if (canReadSlateHere(state)) {
    // Quirk batch 7: a sharp enough mind, or chrome that reads glyphs, needs no Sultan to wake it.
    unlockFourthName(state, 'You need no Sultan to wake it: row by row you walk the cipher yourself, and the Fourth Sultan’s name is yours!', 'slate');
  }
}

/** Quirk batch 7: Intelligence 24, or a coprocessor or bioscanner, reads the slate anywhere. Render-safe. */
export function canReadSlateHere(state: TobGameState): boolean {
  return canDecodeSlateAnywhere(getActorEffectiveInt(state.player), getPilgrimImplants(state.player));
}

function getPilgrimImplants(p: TobActor): CyberneticId[] {
  return [...new Set([...(p.installedCybernetics ?? []), ...(p.cybernetic ? [p.cybernetic] : [])])];
}

/** Quirk batch 7: the body a stranger sees: the host's while dominating. */
function getPilgrimBodyLike(state: TobGameState): BodyLike {
  const p = state.player;
  return {
    mutations: p.mutations ?? [],
    implants: getPilgrimImplants(p),
    disguised: (p.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.disguiseFaction)),
    trueKin: p.genotype === 'truekin',
  };
}

/** How a faction's standing bends for the body in front of them, where they choose how to deal with you. Render-safe. */
export function getBodyStandingWith(state: TobGameState, faction: FactionId): number {
  const body = getPilgrimBodyLike(state);
  return getBodyStanding(faction, getVisibleMarks(body), body.trueKin);
}

export function withBodyStanding(state: TobGameState, rep: Record<FactionId, number>): Record<FactionId, number> {
  const out = { ...rep };
  for (const f of ['chrome_zealots', 'robots'] as FactionId[]) out[f] = (out[f] ?? 0) + getBodyStandingWith(state, f);
  return out;
}

/** A remark on the pilgrim's body from this speaker, or null. Render-safe (a hash, never the RNG). */
export function getBodyRemarkFor(state: TobGameState, npc: TobActor): string | null {
  if (npc.isFollower || npc.isBoss || npc.provoked) return null;
  if (npc.faction === 'zealots' && state.sump?.verdict === 'usurp') return ZEALOT_SIGNATORY_LINE;
  const body = getPilgrimBodyLike(state);
  return getBodyRemark(state.seed, npc, getVisibleMarks(body), body.trueKin);
}

/** A mental mutation that hears thoughts (beguiling, domination, sunder mind, clairvoyance, mental mirror). */
export function pilgrimReadsMinds(state: TobGameState): boolean {
  return readsMinds(state.player.mutations ?? []);
}

/** Anyone with a mind to read or a temper to cool: not a beast, insect, machine, hive or ooze. */
export function hasTalkingMind(npc: TobActor): boolean {
  return !POCKETLESS.has(npc.faction) && npc.faction !== 'oozes' && !npc.isBoss && !npc.isGuardian && !npc.isFollower;
}

/**
 * Quirk batch 7: someone who turned on the pilgrim over a quarrel, not by nature, may be talked down,
 * once, before blood is drawn. A bump opens the card instead of a blow. Render-safe.
 */
export function canTalkDown(state: TobGameState, npc: TobActor): boolean {
  if (!npc.provoked || npc.talkDownTried || npc.hp < npc.maxHp || !hasTalkingMind(npc) || npc.isDormantBody) return false;
  const calm = { ...npc, provoked: false, grudgeId: undefined };
  return !areActorsHostile(state.player, calm, buildEffectiveFactionRep(state.factionRep, state.player, state.sultans));
}

/** Ego against their Willpower, and the levels between you. Render-safe. */
export function getTalkDownOdds(state: TobGameState, npc: TobActor): number {
  return getTalkDownChance(getActorEffectiveEgo(state.player), getActorEffectiveWil(npc), state.player.level, npc.level ?? 1);
}

function describeCooling(state: TobGameState, npc: TobActor): string {
  const days = getPersonalGrudgeDays(state, npc);
  return days ? `Leave town for ${days === 1 ? 'a day' : `${days} days`} and it may cool.` : '';
}

export function performTalkDown(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || !canTalkDown(prev, before)) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getTalkDownOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.talkDownTried = true;
  if (nextRand(state) < odds) {
    npc.provoked = false;
    npc.aiState = 'idle';
    npc.lastSeenPlayer = null;
    if (state.lockedTargetId === npc.id) state.lockedTargetId = null;
    pushLog(state, `You hold ${npc.name}’s eye and talk them down (Ego, ${pct}%). "...Fine. Keep your hands where I can see them."`, 'water');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'TALKED DOWN', color: '#fde68a' });
  } else {
    state.activeTalkNpcId = null;
    pushLog(state, `${npc.name} will not hear a word of it (Ego, ${pct}%). ${describeCooling(state, npc)}`.trimEnd(), 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'UNMOVED', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Quirk batch 7: a telepath may reach into anyone with a mind for the Fourth Name, once each, while Act II
 * asks for it. 'Not now' hides the choice. Render-safe.
 */
export function getMindPullRefusal(state: TobGameState, npc: TobActor): string | null {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME || state.fourthNameKnown) return 'Not now';
  if (!pilgrimReadsMinds(state) || !hasTalkingMind(npc) || isHostileToPlayer(state, npc)) return 'Not now';
  if (npc.mindPulled) return 'Their mind is shut to you';
  return null;
}

/** Your Willpower against theirs. Render-safe. */
export function getMindPullOdds(state: TobGameState, npc: TobActor): number {
  return getMindPullChance(getActorEffectiveWil(state.player), getActorEffectiveWil(npc), state.player.level, npc.level ?? 1);
}

export function performPullFourthName(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before) return prev;
  const refusal = getMindPullRefusal(prev, before);
  if (refusal) {
    if (refusal === 'Not now') return prev;
    const s = cloneForMutation(prev);
    pushLog(s, `${before.name}: ${refusal.toLowerCase()}.`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getMindPullOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.mindPulled = true;
  if (nextRand(state) < odds) {
    unlockFourthName(state, `You slip past ${npc.name}’s words into the quiet behind them (Will, ${pct}%). The Fourth Sultan’s name is lying there, unguarded, and now it is yours!`, 'pulled');
    state.pendingAudio.push('mutation');
  } else {
    state.factionRep.zealots = (state.factionRep.zealots ?? 0) - FOURTH_NAME_PRICE.zealotRep;
    provokeActor(state, npc);
    pushLog(
      state,
      `${npc.name} feels you in their head and wrenches free (Will, ${pct}%). They turn on you, and somewhere the Zealots of the Spire hear of a mind forced (-${FOURTH_NAME_PRICE.zealotRep} Zealot rep).`,
      'damage'
    );
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'MIND SHUT', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Act I: each town's archive keeps a rubbing of one tomb Sultan's epitaph (dealArchiveRubbings: no two towns
 * share a name), set in the elder's chest (else any guarded chest, else a shelf) on arrival while the names
 * are still wanted. Taking it is theft like any guarded store. No RNG, no nextId.
 */
export function placeArchiveRubbing(state: TobGameState): void {
  if (!isInSettlementTown(state)) return;
  const main = getMainQuest(state);
  if (main && (main.completed || main.progress > MAIN_STEP.NAMES)) return;
  // The old world's four towns only: the far shore's hamlet keeps no archive, so the deal is the same in every save.
  const towns = state.overworld.filter((t) => t.biome === 'settlement' && t.x < LEGACY_OW_W).map((t) => `${t.x},${t.y}`);
  const tombs = state.sultans.filter((s) => s.historicSiteCoords).map((s) => s.index);
  const idx = dealArchiveRubbings(state.seed, towns, tombs).get(`${state.owX},${state.owY}`);
  if (idx === undefined || (state.sultanNames ?? []).includes(idx)) return;
  const id = `rubbing-${idx}`;
  if (isItemInWorld(state, id)) return;
  const elder = state.enemies.find((e) => isTownElder(state, e));
  const stores = state.tiles
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.kind === 'furniture' && t.container?.owner && (t.feature === 'chest' || t.feature === 'shelf'));
  const pick =
    stores.find(({ t }) => t.feature === 'chest' && elder && t.container!.owner!.npcId === elder.id) ??
    stores.find(({ t }) => t.feature === 'chest') ??
    stores[0];
  const sultan = state.sultans[idx];
  if (!pick || !sultan) return;
  const rubbing: TobItem = {
    id,
    name: `Rubbing of ${sultan.name}’s Epitaph`,
    kind: 'relic',
    glyph: '?',
    color: '#e9d5ff',
    weight: 0.2,
    valueDrams: 0,
    questId: MAIN_QUEST_ID,
    rubbingOf: idx,
    description: `Charcoal on brine-paper, taken from ${sultan.name}’s tomb long ago and kept in the town’s archive. Carry it and the name is yours to speak.`,
  };
  const c = pick.t.container!;
  state.tiles[pick.i] = { ...pick.t, container: { ...c, loot: [...c.loot, rubbing] } };
  if (main?.progress === MAIN_STEP.NAMES) {
    pushLog(state, `The archive here keeps a rubbing of ${sultan.name}’s epitaph, in ${c.owner?.label ?? 'the town'}’s ${pick.t.feature}.`, 'info');
  }
}

/**
 * The Cherub's stratum hides a conduit behind one chrome bulkhead (5 acid pours or a pickaxe), set once on
 * arrival in a sealed cell off the reachable floor, chosen by hash. Torn open, it halves the Reaping's cadence
 * (never its telegraph).
 */
export function placeCherubConduit(state: TobGameState): void {
  if (state.conduitPlaced || state.cherubBroken || state.viewMode !== 'local' || state.depth !== 5) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'spindle_spire') return;
  if (!state.enemies.some((e) => isCherub(e))) return;
  const dirs: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const spots: Array<{ wall: number; cell: number }> = [];
  for (const f of getReachableFloor(state, state.player, new Set())) {
    const fx = f % MAP_W;
    const fy = Math.floor(f / MAP_W);
    for (const [dx, dy] of dirs) {
      const cx = fx + 2 * dx;
      const cy = fy + 2 * dy;
      if (cx < 1 || cy < 1 || cx >= MAP_W - 1 || cy >= MAP_H - 1) continue;
      const wall = idxOf(fx + dx, fy + dy);
      const cell = idxOf(cx, cy);
      if (state.tiles[wall].kind !== 'wall' || state.tiles[cell].kind !== 'wall') continue;
      let sealed = true;
      for (let ey = -1; ey <= 1 && sealed; ey++)
        for (let ex = -1; ex <= 1; ex++) {
          const n = idxOf(cx + ex, cy + ey);
          if ((ex || ey) && n !== wall && state.tiles[n].kind !== 'wall') sealed = false;
        }
      if (sealed) spots.push({ wall, cell });
    }
  }
  if (spots.length === 0) return;
  spots.sort((a, b) => a.wall - b.wall || a.cell - b.cell);
  const pick = spots[hashStealth(`${state.seed}|conduit`) % spots.length];
  state.tiles[pick.wall] = { ...state.tiles[pick.wall], kind: 'wall', material: 'chrome', wallHp: undefined, maxWallHp: undefined };
  state.tiles[pick.cell] = { ...state.tiles[pick.cell], kind: 'furniture', feature: 'conduit', liquid: null, container: undefined };
  state.conduitPlaced = true;
  const wx = pick.wall % MAP_W;
  const wy = Math.floor(pick.wall / MAP_W);
  const ns = wy < state.player.y - 2 ? 'north' : wy > state.player.y + 2 ? 'south' : '';
  const ew = wx < state.player.x - 2 ? 'west' : wx > state.player.x + 2 ? 'east' : '';
  const way = ns || ew ? `to the ${ns}${ns && ew ? '-' : ''}${ew}` : 'close by';
  pushLog(state, `Behind a chrome bulkhead ${way}, something hums in time with the Cherub’s halberd.`, 'mutation');
}
