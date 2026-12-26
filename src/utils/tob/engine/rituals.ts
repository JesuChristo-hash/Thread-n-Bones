/**
 * Caverns of Tob engine: what a water-sib gives: lore, secrets, lessons, arts, recruitment.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getBlueprintCost } from '../tobArtifacts';
import { type ArtDef, type ArtId, getArt, getArtStandingBar, getArtsTaughtBy } from '../tobArts';
import { isArcActor } from '../tobCompanionArc';
import { KIN_TRADE_REP } from '../tobCollisions';
import { type NonPlayerFactionId, getFactionDisplayName, isKinOfHost } from '../tobFactions';
import { EXOTIC_COOK_DEFS, type ExoticIngredientKind } from '../tobMatter';
import { ACT2_STEP, FOURTH_NAME_PRICE } from '../tobQuests';
import { RECIPE_SOURCES, getRecipesTaughtBy } from '../tobRecipes';
import { getNextSecret } from '../tobSecrets';
import { type Lesson, type TeachSchematic, type Teacher, getCurriculum, getTeachLine, getTeachTrees } from '../tobTeaching';
import { resolveSettlementId } from '../tobVillages';
import { meetsSkillNeeds } from '../tobSkills';
import type { SkillId, TobActor, TobGameState, TobQuest } from './model';
import { cloneForMutation, isHostileToPlayer, owIdxOf, pushLog } from './core';
import { SKILL_DEFS, grantSkill, hasArt } from './defs';
import { ITEM_TEMPLATES } from './itemTemplates';
import { getRitualRecruitCost } from './stats';
import {
  getBodyStandingWith,
  getSultanSecretsIn,
  revealHistoricSiteForSultan,
  unlockFourthName,
  withBodyStanding,
} from './sultans';
import { isTownElder } from './quests';
import { noteQuarrySpared } from './contracts';
import { knowsRecipe, learnRecipe } from './recipes';
import { getAct3Quest } from './act3';
import { getNextLaterDeed } from './sump';
import { settleLevelUps } from './combat';
import { getPilotBody } from './domination';
import { getLearnedBlueprints } from './tinkering';

export function performRitualShareLore(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || npcPrev.ritualLoreTraded || isHostileToPlayer(prev, npcPrev)) return prev;
  if (prev.discoveredLoreIds.length === 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have no discovered Sultan lore to share yet. Inspect a Sultan Shrine first.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  npc.ritualLoreTraded = true;
  state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) + 75;
  pushLog(
    state,
    `You share whispered Sultan history with ${npc.name} (+75 ${getFactionDisplayName(npc.faction, state.sultans)} rep).`,
    'water'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** What this water-sibling would whisper next (their own cult's Sultan first), or null once all is known. Pure. */
export function getNextSecretFrom(state: TobGameState, npc: TobActor) {
  // Act III: while the Sump asks who signed the lease, the lease's own lines come first, and once every older
  // secret is told the Sultans' favours follow.
  const act3 = Boolean(getAct3Quest(state));
  const lease = act3 ? getNextLaterDeed(state, npc, 'lease') : null;
  if (lease) return lease;
  const next = getNextSecret(state.sultans, state.discoveredLoreIds, npc.faction, (sul) => getSultanSecretsIn(state, sul));
  return next ?? (act3 ? getNextLaterDeed(state, npc, 'favour') : null);
}

export function performRitualBuySecret(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || isHostileToPlayer(prev, npcPrev)) return prev;
  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  if (rep < 50) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Need at least +50 faction reputation to trade for a Sultan secret.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const unseen = getNextSecretFrom(state, npcPrev);
  if (!unseen) {
    pushLog(state, 'You already know every secret the Sultans left behind.', 'info');
    return state;
  }

  state.factionRep[npcPrev.faction] = rep - 50;
  state.discoveredLoreIds = [...state.discoveredLoreIds, unseen.key];
  state.player.xp += 20;
  pushLog(state, `${npcPrev.name} whispers a secret (-50 rep, +20 XP): ${unseen.text}`, 'mutation');
  // The tomb secret is a map: it charts the Sultan's site, as a shrine would.
  if (unseen.kind === 'tomb') revealHistoricSiteForSultan(state, unseen.sultanIdx);
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}

/** Whether the Fourth Name is for sale from this water-sibling, and if not, why not (null = they will sell). */
export function getFourthNameRefusal(state: TobGameState, npc: TobActor): string | null {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2 || act2.progress !== ACT2_STEP.NAME || state.fourthNameKnown) return 'Not now';
  if (!npc.waterRitualDone && !isHostKin(state, npc)) return 'Not now';
  if (getSellerStanding(state, npc) < FOURTH_NAME_PRICE.sellerRep) return `Needs ${FOURTH_NAME_PRICE.sellerRep} rep`;
  if (getPilotBody(state).waterDrams < FOURTH_NAME_PRICE.drams) return `Needs ${FOURTH_NAME_PRICE.drams} drams`;
  return null;
}

/**
 * Quirk batch 6: the pilgrim wears a host of this person's own kind (a warden among townsfolk). They answer
 * the host's face: a seller of the Fourth Name sells to one of their own, water-bond or no. Render-safe.
 */
export function isHostKin(state: TobGameState, npc: TobActor): boolean {
  return Boolean(state.domination) && isKinOfHost(state.player, npc);
}

/** The standing a seller weighs: the pilgrim's, or kin standing for a host of their own kind. */
function getSellerStanding(state: TobGameState, npc: TobActor): number {
  const rep = (state.factionRep[npc.faction] ?? 0) + getBodyStandingWith(state, npc.faction);
  return isHostKin(state, npc) ? Math.max(rep, KIN_TRADE_REP) : rep;
}

/**
 * The third path to the Fourth Name: buy it from someone you share water with. It costs drams and the
 * Zealots' standing (the name is theirs to keep sealed, and they hear of the sale), not the seller's.
 */
export function performRitualBuyFourthName(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || (!npcPrev.waterRitualDone && !isHostKin(prev, npcPrev)) || isHostileToPlayer(prev, npcPrev)) return prev;
  const refusal = getFourthNameRefusal(prev, npcPrev);
  if (refusal) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} will not part with that name. (${refusal}.)`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  // Bought through a host's face, the water is still the pilgrim's own.
  getPilotBody(state).waterDrams -= FOURTH_NAME_PRICE.drams;
  state.factionRep.zealots = (state.factionRep.zealots ?? 0) - FOURTH_NAME_PRICE.zealotRep;
  pushLog(
    state,
    `You pour out ${FOURTH_NAME_PRICE.drams} drams, and ${npcPrev.name} leans close. Somewhere, the Zealots of the Spire hear it spoken (-${FOURTH_NAME_PRICE.zealotRep} Zealot rep).`,
    'water'
  );
  unlockFourthName(state, `${npcPrev.name} whispers the Fourth Sultan’s suppressed override name!`, 'bought');
  state.pendingAudio.push('mutation');
  return state;
}

/** Deeds a trial counts, done anywhere in the run (the trial counts from its baseline). */
export function getArtDeedCount(state: TobGameState, q: Pick<TobQuest, 'artId' | 'homeX' | 'homeY'>): number {
  const art = getArt(q.artId ?? '');
  if (!art) return 0;
  const done = state.quests.filter((x) => x.contract && x.completed);
  switch (art.trial.deed) {
    case 'town_contracts':
      return done.filter((x) => x.homeX === q.homeX && x.homeY === q.homeY).length;
    case 'deliveries':
      return done.filter((x) => x.kind === 'deliver').length;
    case 'water_bonds':
      return state.waterBondCount ?? 0;
    case 'feud_aid':
      return Object.values(state.feudAid ?? {}).reduce((a, b) => a + b, 0);
  }
}

export interface ArtOffer {
  art: ArtDef;
  /** ask: set the trial; trial: under way; learn: trial done, can be taught; known: already taught. */
  status: 'ask' | 'trial' | 'learn' | 'known';
  /** Why it cannot be chosen now, or null. */
  bar: string | null;
  trial?: TobQuest;
}

/** The arts this person teaches and where the pilgrim stands with each. Render-safe: no RNG, no `nextId`. */
export function getArtOffersFrom(state: TobGameState, npc: TobActor): ArtOffer[] {
  if (state.viewMode !== 'local' || state.depth !== 0) return [];
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  if (town?.biome !== 'settlement') return [];
  const arts = getArtsTaughtBy(resolveSettlementId(town), npc.name, isTownElder(state, npc));
  return arts.map((art) => {
    if (hasArt(state.player, art.id)) return { art, status: 'known', bar: 'You know it' };
    const trial = state.quests.find((q) => q.kind === 'trial' && q.artId === art.id);
    const standingBar = getArtStandingBar(art, withBodyStanding(state, state.factionRep), (f) => getFactionDisplayName(f, state.sultans));
    const notSib = !npc.waterRitualDone ? 'Share water first' : isHostileToPlayer(state, npc) ? 'They will not teach you' : null;
    if (!trial) return { art, status: 'ask', bar: notSib ?? standingBar };
    if (!trial.completed) return { art, status: 'trial', bar: `Trial ${trial.progress}/${trial.targetCount}`, trial };
    const cannotPay = (state.factionRep[npc.faction] ?? 0) < art.price ? `Needs ${art.price} rep` : null;
    return { art, status: 'learn', bar: notSib ?? standingBar ?? cannotPay, trial };
  });
}

/** A master sets the trial for their art. */
export function performAskForTrial(prev: TobGameState, npcId: string, artId: ArtId): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getArtOffersFrom(prev, npcPrev).find((o) => o.art.id === artId) : undefined;
  if (!npcPrev || !offer || offer.status !== 'ask' || offer.bar) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const { art } = offer;
  const base: Pick<TobQuest, 'artId' | 'homeX' | 'homeY'> = { artId: art.id, homeX: state.owX, homeY: state.owY };
  state.quests = [
    ...state.quests,
    {
      id: `trial-${art.id}`,
      title: `Trial: ${art.name}`,
      giver: npc.name,
      description: art.trial.ask,
      kind: 'trial',
      artId: art.id,
      targetCount: art.trial.count,
      progress: 0,
      baseline: getArtDeedCount(state, base),
      rewardDrams: 0,
      rewardXp: 100,
      rewardRep: 0,
      completed: false,
      homeX: state.owX,
      homeY: state.owY,
    } as TobQuest,
  ];
  npc.npcQuote = `${art.quote} ${art.trial.ask}`;
  pushLog(state, `${npc.name} sets you a trial before teaching ${art.name}: ${art.trial.ask}`, 'mutation');
  return state;
}

/** A master teaches their art, once the trial is done. Paid in their people's standing. */
export function performLearnArt(prev: TobGameState, npcId: string, artId: ArtId): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getArtOffersFrom(prev, npcPrev).find((o) => o.art.id === artId) : undefined;
  if (!npcPrev || !offer || offer.status !== 'learn' || offer.bar) return prev;
  const state = cloneForMutation(prev);
  const { art } = offer;
  state.factionRep[npcPrev.faction] = (state.factionRep[npcPrev.faction] ?? 0) - art.price;
  state.player.arts = [...(state.player.arts ?? []), art.id];
  if (art.id === 'stanching') {
    state.player.maxHp += 10;
    state.player.hp += 10;
  }
  pushLog(state, `${npcPrev.name} teaches you ${art.name}. ${art.rule} (-${art.price} standing)`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `ART: ${art.name.toUpperCase()}`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Who this water-sib is as a teacher (tobTeaching). */
function getTeacher(state: TobGameState, npc: TobActor): Teacher {
  return {
    id: npc.id,
    faction: (npc.faction === 'player' ? 'merchants' : npc.faction) as NonPlayerFactionId,
    isElder: isTownElder(state, npc),
    isLegendary: npc.isLegendary,
    service: npc.npcService ?? (npc.name === 'Elder Mehmed' ? 'purgation' : npc.name === 'Tinker-Adept Yael' ? 'tinker' : undefined),
    specialty: npc.isMerchant ? npc.merchantSpecialty : undefined,
  };
}

let teachSchematicsCache: TeachSchematic[] | null = null;
/** Every weapon and armour that can be taught as a schematic. */
function getTeachSchematics(): TeachSchematic[] {
  if (!teachSchematicsCache) {
    teachSchematicsCache = ITEM_TEMPLATES.filter((t) => t.kind === 'weapon' || t.kind === 'armor').map((t) => ({
      name: t.name,
      kind: t.kind as 'weapon' | 'armor',
      slot: t.slot,
      weaponClass: t.weaponClass,
      isRanged: t.isRanged,
      tier: getBlueprintCost(t.valueDrams).tier,
    }));
  }
  return teachSchematicsCache;
}

/**
 * What a water-sib can teach the pilgrim now (tobTeaching). Runs on every render of the talk card: no RNG,
 * no `nextId`. Empty unless the water is shared and they are not hostile.
 */
export function getLessonsFrom(state: TobGameState, npc: TobActor): Lesson[] {
  if (!npc.waterRitualDone || isHostileToPlayer(state, npc)) return [];
  return getCurriculum(
    state.seed,
    getTeacher(state, npc),
    Object.values(SKILL_DEFS).filter((d) => meetsSkillNeeds(state.player.attrs, d.id)),
    state.player.skills ?? [],
    getTeachSchematics(),
    getLearnedBlueprints(state.player).map((bp) => bp.name),
    getRecipesTaughtBy(getTeachTrees(getTeacher(state, npc)))
      .filter((k) => !knowsRecipe(state, k))
      .map((k) => ({ kind: 'recipe', id: k, name: EXOTIC_COOK_DEFS[k].name, price: RECIPE_SOURCES[k]!.lessonRep }))
  );
}

/** How this water-sib's lessons are described on the talk card. */
export function getTeachLineFor(state: TobGameState, npc: TobActor): string {
  return getTeachLine(getTeacher(state, npc));
}

/** A lesson from a water-sib, paid in their faction's standing: a skill, a schematic or a recipe. */
function learnFrom(prev: TobGameState, npcId: string, kind: Lesson['kind'], lessonId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const lesson = getLessonsFrom(prev, npcPrev).find((l) => l.kind === kind && l.id === lessonId);
  if (!lesson) return prev;
  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  if (rep < lesson.price) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} will teach ${lesson.name} to a closer friend of their kind (needs +${lesson.price} standing).`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  state.factionRep[npcPrev.faction] = rep - lesson.price;
  if (kind === 'recipe') {
    pushLog(state, `${npcPrev.name} cooks it once in front of you, and makes you say it back (-${lesson.price} standing).`, 'water');
    learnRecipe(state, lessonId as ExoticIngredientKind);
    return state;
  }
  if (kind === 'skill') grantSkill(state.player, lessonId as SkillId);
  else state.player.learnedBlueprints = [...(state.player.learnedBlueprints ?? []), lessonId];
  pushLog(
    state,
    kind === 'skill'
      ? `${npcPrev.name} teaches you ${lesson.name} through the water-bond (-${lesson.price} standing).`
      : `${npcPrev.name} shows you how a ${lesson.name} is made: the schematic is yours (-${lesson.price} standing).`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `LEARNED: ${lesson.name.toUpperCase()}`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performRitualLearnSkill(prev: TobGameState, npcId: string, skillId: SkillId): TobGameState {
  return learnFrom(prev, npcId, 'skill', skillId);
}

export function performRitualLearnSchematic(prev: TobGameState, npcId: string, templateName: string): TobGameState {
  return learnFrom(prev, npcId, 'schematic', templateName);
}

export function performRitualLearnRecipe(prev: TobGameState, npcId: string, kind: ExoticIngredientKind): TobGameState {
  return learnFrom(prev, npcId, 'recipe', kind);
}

export function performRitualRecruit(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !npcPrev.waterRitualDone || npcPrev.isMerchant || npcPrev.isFollower || npcPrev.isBoss || isArcActor(npcPrev)) return prev;
  if (isHostileToPlayer(prev, npcPrev)) return prev;
  if (npcPrev.animated?.rooted) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} would walk with you if it could. It cannot: it is rooted where it woke.`, 'info');
    return s;
  }

  const rep = prev.factionRep[npcPrev.faction] ?? 0;
  const cost = getRitualRecruitCost(prev.player, npcPrev);
  if (rep < cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need at least +${cost} faction reputation to invite ${npcPrev.name} into your retinue.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  state.factionRep[npc.faction] = rep - cost;
  noteQuarrySpared(state, npc);
  npc.isFollower = true;
  npc.faction = 'player';
  state.activeTradeNpcId = null;
  state.activeTalkNpcId = null;
  pushLog(state, `${npc.name} swears the road-oath and joins your retinue (-${cost} rep)! Press ' to see to their gear.`, 'water');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'JOINED RETINUE', color: '#38bdf8' });
  state.pendingAudio.push('mutation');
  return state;
}
