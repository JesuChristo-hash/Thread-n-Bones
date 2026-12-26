/**
 * Phase 23: the dialogue card. Bumping anyone friendly opens it: a portrait, who they are, what
 * they say, and up to six numbered choices (road talk, work, the water ritual, their service, rust
 * scouring, trade). Trade is offered only by those who trade (canTradeWith). Contracts still pay
 * only through conversation, and nothing read here (getContractOffer, getTownAdvice) moves the RNG.
 */
import React, { useEffect, useState } from 'react';
import { CLEARANCE_DRAMS, CLEARANCE_GUILD_REP } from '../utils/tob/tobSump';
import {
  getCodexTurnIn,
  getCurioTurnIn,
  performTurnInCodices,
  performTurnInCurios,
  getSideQuestOffer,
  getSideQuestTurnIn,
  isFarShoreFreeRest,
  performFarShoreRest,
  performResolveSideQuest,
  performTakeSideQuest,
  DRAIN_CURE_DRAMS,
  getTotalStatDrain,
  performTownCureDrain,
  getBailiffPullRefusal,
  getMachineOrderRefusal,
  performOrderMachine,
  performPullCounterSignatory,
  getClearanceOffer,
  performBuyClearance,
  FACTION_LABELS,
  FACTION_RITUAL_PROTOCOLS,
  FactionId,
  SkillId,
  TobActor,
  TobGameState,
  canTradeWith,
  getContractOffer,
  getFenceOffer,
  getStolenGoodsOffer,
  performFenceStolenGoods,
  performSellToFence,
  FENCED_PARCEL_REP,
  getContractWith,
  getNpcProfile,
  getOpenContracts,
  getQuestInterest,
  getQuestTask,
  getRitualRecruitCost,
  getTownAdvice,
  getTownRepairQuote,
  isPlayerOathbreaker,
  isWaterPriest,
  isTownElder,
  isElderWaitingOnErrand,
  getLessonsFrom,
  getArtOffersFrom,
  performAskForTrial,
  performLearnArt,
  getTeachLineFor,
  performRitualLearnRecipe,
  performRitualLearnSchematic,
  performBuyRecipe,
  getRecipeOffer,
  type ExoticIngredientKind,
  performNpcService,
  performOpenTrade,
  performStepPast,
  canStepPast,
  performRequestQuest,
  performAskElder,
  performRitualBuySecret,
  getNextSecretFrom,
  performRitualBuyFourthName,
  getFourthNameRefusal,
  isHostKin,
  canTalkDown,
  getTalkDownOdds,
  performTalkDown,
  getMindPullRefusal,
  getMindPullOdds,
  performPullFourthName,
  getBodyRemarkFor,
  pilgrimReadsMinds,
  performRitualLearnSkill,
  performRitualRecruit,
  performRitualShareLore,
  performTownRepair,
  performWaterRitual,
  getReckoningTerms,
  getTallyRefusal,
  isReckoner,
  isTallyActor,
  performBefriendTally,
  performFaceReckoner,
  RECONCILED_REP,
  TALLY_WORDS,
} from '../utils/tobEngine';
import { CONTRACT_KIND_LABELS, FOURTH_NAME_PRICE, MAIN_QUEST_TITLE, MAX_OPEN_CONTRACTS } from '../utils/tob/tobQuests';
import { getCreatureLore } from '../utils/tob/tobLore';

interface Props {
  game: TobGameState;
  npc: TobActor;
  applyUpdate: (fn: (prev: TobGameState) => TobGameState) => void;
  onClose: () => void;
  keyRef: React.MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
  portrait: (actor: TobActor, size: number) => React.ReactNode;
}

interface Choice {
  key: string;
  label: string;
  note?: string;
  bar?: string | null;
  color: string;
  run: () => void;
}

/** What can be had without a word. */
const MUTE_CHOICES = new Set(['service', 'cure-drain', 'past']);
/** And of anyone else: only to be let by. */
const MUTE_PAST = new Set(['past']);

const SPECIALTY_TITLES: Record<string, string> = {
  balanced: 'Trader',
  provisions: 'Provisioner',
  tinker: 'Tinker',
  arms: 'Arms-dealer',
  armor: 'Armourer',
  apothecary: 'Apothecary',
  produce: 'Grower',
};

function titleOf(game: TobGameState, npc: TobActor): string {
  const faction = npc.faction === 'player' ? 'Your retinue' : FACTION_LABELS[npc.faction as Exclude<FactionId, 'player'>] ?? npc.faction;
  if (npc.isFollower) return `Companion · ${faction}`;
  if (isTownElder(game, npc)) return `Elder · ${faction}`;
  if (npc.npcService === 'purgation') return `Water-priest · ${faction}`;
  if (npc.npcService === 'tinker') return `Tinker · ${faction}`;
  if (npc.isMerchant) return `${SPECIALTY_TITLES[npc.merchantSpecialty ?? 'balanced'] ?? 'Trader'} · ${faction}`;
  return faction;
}

export const TobTalkCard: React.FC<Props> = ({ game, npc, applyUpdate, onClose, keyRef, portrait }) => {
  const [view, setView] = useState<'main' | 'ritual' | 'teach'>('main');
  const [said, setSaid] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  useEffect(() => {
    setView('main');
    setSaid(null);
    setCursor(0);
  }, [npc.id]);

  const p = game.player;
  const id = npc.id;
  const prof = getNpcProfile(npc);
  const interest = getQuestInterest(game, npc);
  // Glotrot: only a water-priest opens a card at all, and only to treat it.
  const mute = p.glotrot;
  const treats = isWaterPriest(npc);
  const codexTurnIn = mute ? null : getCodexTurnIn(game, npc);
  const curioTurnIn = mute ? null : getCurioTurnIn(game, npc);
  const sideOffer = mute ? null : getSideQuestOffer(game, npc);
  const sideTurnIn = mute ? null : getSideQuestTurnIn(game, npc);
  const farShoreRest = !mute && isFarShoreFreeRest(game, npc);
  const offer = mute ? null : getContractOffer(game, npc);
  const fence = getFenceOffer(game, npc);
  const stolen = getStolenGoodsOffer(game, npc);
  const open = getContractWith(game, npc);
  const handsFull = getOpenContracts(game).length >= MAX_OPEN_CONTRACTS;
  const advice = getTownAdvice(game, npc);
  const repair = getTownRepairQuote(game, npc);
  const fKey = (npc.faction === 'player' ? 'merchants' : npc.faction) as Exclude<FactionId, 'player'>;
  const proto = FACTION_RITUAL_PROTOCOLS[fKey] || FACTION_RITUAL_PROTOCOLS.merchants;
  const rep = game.factionRep[npc.faction] ?? 0;
  const oathbroken = isPlayerOathbreaker(game);
  const lessons = getLessonsFrom(game, npc);
  const recipe = getRecipeOffer(game, npc);
  const arts = mute ? [] : getArtOffersFrom(game, npc);

  // Quirk batch 7: a telepath may reach for the Fourth Name while Act II asks for it, in the advice slot
  // (the card keeps its six), and anyone who turned on you over a quarrel gets a standoff instead.
  const pull = getMindPullRefusal(game, npc);
  // Act III: the Lead Auditor sells inspection clearance, in the same slot.
  const clearance = getClearanceOffer(game, npc);
  // Act III step 6: a telepath and the Fugitive's bailiff; the signatory and their machines.
  const papers = getBailiffPullRefusal(game, npc);
  const order = getMachineOrderRefusal(game, npc);
  const standoff = canTalkDown(game, npc);
  const remark = standoff || mute ? null : getBodyRemarkFor(game, npc);
  const main: Choice[] = [
    pull !== 'Not now'
      ? {
          key: 'pull',
          label: 'Reach into their mind for the Fourth Name',
          note: `Will ${Math.round(getMindPullOdds(game, npc) * 100)}% · fail: hostile, -${FOURTH_NAME_PRICE.zealotRep} Zealots`,
          bar: pull,
          color: '#c4b5fd',
          run: () => applyUpdate((prev) => performPullFourthName(prev, id)),
        }
      : papers !== 'Not now'
      ? {
          key: 'papers',
          label: 'Read the folio through their eyes',
          note: `Will ${Math.round(getMindPullOdds(game, npc) * 100)}% · fail: they draw`,
          bar: papers,
          color: '#c4b5fd',
          run: () => applyUpdate((prev) => performPullCounterSignatory(prev, id)),
        }
      : clearance !== 'Not now'
      ? {
          key: 'clearance',
          label: 'Ask for inspection clearance',
          note: `-${CLEARANCE_DRAMS} dr · -${CLEARANCE_GUILD_REP} Water Guild`,
          bar: clearance,
          color: '#e2e8f0',
          run: () => applyUpdate((prev) => performBuyClearance(prev, id)),
        }
      : {
          key: 'talk',
          label: advice ? 'Ask for advice' : 'Ask about these parts',
          color: '#fde68a',
          run: () => setSaid(advice ?? getCreatureLore(npc.name, npc.faction, npc.isMerchant)),
        },
  ];
  const mainQuest = (game.quests ?? []).find((q) => q.kind === 'main');
  if (mainQuest && !mainQuest.completed && isTownElder(game, npc)) {
    main.push({
      key: 'main',
      label: `Ask about ${MAIN_QUEST_TITLE}`,
      note: isElderWaitingOnErrand(game, npc) ? 'finish errand first' : undefined,
      color: '#fde047',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performAskElder(prev, id));
      },
    });
  }
  if (sideTurnIn) {
    main.push({
      key: 'side-turnin',
      label: sideTurnIn.label,
      note: sideTurnIn.note,
      color: '#fde047',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performResolveSideQuest(prev, id, sideTurnIn.sideId));
      },
    });
  } else if (sideOffer) {
    main.push({
      key: 'side-offer',
      label: sideOffer.label,
      note: sideOffer.note,
      color: '#5eead4',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performTakeSideQuest(prev, id, sideOffer.sideId));
      },
    });
  }
  if (farShoreRest) {
    main.push({
      key: 'far-shore-rest',
      label: 'Rest & refill at the cistern (free)',
      note: 'HP, thirst, 30+ dr',
      color: '#38bdf8',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performFarShoreRest(prev, id));
      },
    });
  }
  if (curioTurnIn && codexTurnIn) {
    main.push({
      key: 'archive-all',
      label: `Archive curios & codices (${curioTurnIn.items.length + codexTurnIn.items.length})`,
      note: `+${curioTurnIn.totalDrams + codexTurnIn.totalDrams} dr${curioTurnIn.totalXp + codexTurnIn.totalXp > 0 ? `, +${curioTurnIn.totalXp + codexTurnIn.totalXp} XP` : ''}`,
      color: '#5eead4',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performTurnInCodices(performTurnInCurios(prev, id), id));
      },
    });
  } else if (codexTurnIn) {
    main.push({
      key: 'codices',
      label: codexTurnIn.label,
      note: codexTurnIn.note,
      color: '#fde047',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performTurnInCodices(prev, id));
      },
    });
  } else if (curioTurnIn) {
    main.push({
      key: 'curios',
      label: curioTurnIn.label,
      note: curioTurnIn.note,
      color: '#5eead4',
      run: () => {
        setSaid(null);
        applyUpdate((prev) => performTurnInCurios(prev, id));
      },
    });
  }
  if (recipe) {
    main.push({
      key: 'recipe',
      label: `Buy the recipe: ${recipe.name}`,
      note: `-${recipe.price} dr`,
      bar: recipe.bar,
      color: '#f0abfc',
      run: () => applyUpdate((prev) => performBuyRecipe(prev, id)),
    });
  }
  if (offer) {
    main.push({
      key: 'work',
      label: `Take the work: ${offer.title}`,
      note: `+${offer.rewardDrams} dr · +${offer.rewardXp} XP`,
      bar: handsFull ? `You already carry ${MAX_OPEN_CONTRACTS} contracts` : null,
      color: '#5eead4',
      run: () => applyUpdate((prev) => performRequestQuest(prev, id)),
    });
  }
  if (fence) {
    main.push({
      key: 'fence',
      label: `Sell them the ${fence.itemName}`,
      note: `+${fence.drams} dr · -${FENCED_PARCEL_REP} Guild`,
      color: '#fca5a5',
      run: () => applyUpdate((prev) => performSellToFence(prev, id)),
    });
  }
  if (stolen) {
    main.push({
      key: 'stolen',
      label: `Sell what isn’t yours (${stolen.items.length})`,
      note: `+${stolen.drams} dr · no questions`,
      color: '#fca5a5',
      run: () => applyUpdate((prev) => performFenceStolenGoods(prev, id)),
    });
  }
  // Quirk batch 6: wearing a host of their own kind, the Fourth Name is asked for as one of theirs, in the
  // ritual's own slot (a host shares no water).
  const hostName = isHostKin(game, npc) ? getFourthNameRefusal(game, npc) : 'Not now';
  main.push(
    order !== 'Not now'
      ? {
          key: 'order',
          label: 'Order it to walk with you',
          note: 'it will',
          bar: order,
          color: '#fde047',
          run: () => applyUpdate((prev) => performOrderMachine(prev, id)),
        }
      : hostName !== 'Not now'
      ? {
          key: 'name',
          label: 'Ask for the Fourth Name, as one of their own',
          note: `-${FOURTH_NAME_PRICE.drams} dr (yours), -${FOURTH_NAME_PRICE.zealotRep} Zealots`,
          bar: hostName,
          color: '#fde047',
          run: () => applyUpdate((prev) => performRitualBuyFourthName(prev, id)),
        }
      : npc.waterRitualDone
      ? { key: 'ritual', label: 'The ritual’s gifts…', note: `Rep ${rep >= 0 ? '+' : ''}${rep}`, color: '#38bdf8', run: () => setView('ritual') }
      : {
          key: 'ritual',
          label: `Share the Water Ritual (${proto.liquidLabel})`,
          bar: npc.bondBroken ? 'They will never pour for you again' : oathbroken ? 'No one in Tob shares water with an Oathbreaker' : null,
          color: '#38bdf8',
          run: () => applyUpdate((prev) => performWaterRitual(prev, id)),
        }
  );
  if (prof.serviceLabel) {
    main.push({ key: 'service', label: prof.serviceLabel, bar: mute && p.waterDrams < (prof.serviceCost ?? 0) ? `Needs ${prof.serviceCost} dr` : null, color: '#22d3ee', run: () => applyUpdate((prev) => performNpcService(prev, id)) });
  }
  if ((npc.npcService === 'purgation' || npc.merchantSpecialty === 'apothecary') && getTotalStatDrain(p) > 0) {
    const drained = getTotalStatDrain(p);
    main.push({
      key: 'cure-drain',
      label: 'Purge marrow-drain',
      note: `${DRAIN_CURE_DRAMS} dr · -${drained} drained`,
      bar: p.waterDrams < DRAIN_CURE_DRAMS ? `Needs ${DRAIN_CURE_DRAMS} dr` : null,
      color: '#4ade80',
      run: () => applyUpdate((prev) => performTownCureDrain(prev, id)),
    });
  }
  if (repair) {
    main.push({
      key: 'rust',
      label: repair.count > 0 ? `Scour your rust (${repair.count} piece${repair.count === 1 ? '' : 's'})` : 'Scour your rust',
      note: repair.count > 0 ? `${repair.cost} dr` : undefined,
      bar: repair.count === 0 ? 'Nothing you carry is rusted' : p.waterDrams < repair.cost ? `Needs ${repair.cost} dr` : null,
      color: '#fdba74',
      run: () => applyUpdate((prev) => performTownRepair(prev, id)),
    });
  }
  if (canStepPast(game, npc)) {
    main.push({ key: 'past', label: 'Step past them', note: 'one step', color: '#9ab7be', run: () => applyUpdate((prev) => performStepPast(prev, id)) });
  }
  if (canTradeWith(game, npc)) {
    main.push({ key: 'trade', label: 'Trade', note: `they hold ${npc.waterDrams ?? 0} dr${pilgrimReadsMinds(game) ? ' · you hear their real floor' : ''}`, color: '#4ade80', run: () => applyUpdate((prev) => performOpenTrade(prev, id)) });
  }

  // Nine keys, and Trade comes last: when everything lands on one trader, the recipe waits for a quieter day.
  if (main.length > 9) {
    const extra = main.findIndex((c) => c.key === 'recipe');
    if (extra >= 0) main.splice(extra, 1);
  }

  const ritual: Choice[] = [
    {
      key: 'lore',
      label: 'Share lore',
      note: '+75 rep',
      bar: npc.ritualLoreTraded ? 'Already shared' : game.discoveredLoreIds.length === 0 ? 'You know no lore worth sharing' : null,
      color: '#bae6fd',
      run: () => applyUpdate((prev) => performRitualShareLore(prev, id)),
    },
    {
      key: 'secret',
      label: 'Ask for a Sultan secret',
      note: '-50 rep',
      bar: rep < 50 ? 'Needs 50 rep' : getNextSecretFrom(game, npc) ? null : 'You know them all',
      color: '#e9d5ff',
      run: () => applyUpdate((prev) => performRitualBuySecret(prev, id)),
    },
  ];
  // Act II: the Fourth Name, bought outright. Shown only while the quest asks for it.
  const nameRefusal = getFourthNameRefusal(game, npc);
  if (nameRefusal !== 'Not now') {
    ritual.unshift({
      key: 'name',
      label: 'Buy the Fourth Name',
      note: `-${FOURTH_NAME_PRICE.drams} dr, -${FOURTH_NAME_PRICE.zealotRep} Zealots`,
      bar: nameRefusal,
      color: '#fde047',
      run: () => applyUpdate((prev) => performRitualBuyFourthName(prev, id)),
    });
  }
  ritual.push({
    key: 'teach',
    label: 'Be taught…',
    note: lessons.length > 0 ? `${lessons.length} lesson${lessons.length === 1 ? '' : 's'}` : undefined,
    bar: lessons.length === 0 ? 'Nothing more they can teach you' : null,
    color: '#fef08a',
    run: () => {
      setView('teach');
      setCursor(0);
    },
  });
  for (const o of arts) {
    if (o.status === 'known') continue;
    ritual.push(
      o.status === 'ask'
        ? { key: `art-${o.art.id}`, label: `Ask to learn ${o.art.name}`, note: 'a trial', bar: o.bar, color: '#fde047', run: () => applyUpdate((prev) => performAskForTrial(prev, id, o.art.id)) }
        : o.status === 'trial'
          ? { key: `art-${o.art.id}`, label: `${o.art.name}: the trial`, bar: o.bar, color: '#fde047', run: () => undefined }
          : { key: `art-${o.art.id}`, label: `Learn ${o.art.name}`, note: `-${o.art.price} rep`, bar: o.bar, color: '#fde047', run: () => applyUpdate((prev) => performLearnArt(prev, id, o.art.id)) }
    );
  }
  const teach: Choice[] = lessons.map((l) => ({
    key: `${l.kind}-${l.id}`,
    label: `${l.kind === 'skill' ? 'Skill' : l.kind === 'recipe' ? 'Recipe' : 'Schematic'}: ${l.name}`,
    note: `-${l.price} rep`,
    bar: rep < l.price ? `Needs ${l.price} rep` : null,
    color: l.kind === 'skill' ? '#fef08a' : l.kind === 'recipe' ? '#f0abfc' : '#fdba74',
    run: () =>
      applyUpdate((prev) => 
        l.kind === 'skill'
          ? performRitualLearnSkill(prev, id, l.id as SkillId)
          : l.kind === 'recipe'
            ? performRitualLearnRecipe(prev, id, l.id as ExoticIngredientKind)
            : performRitualLearnSchematic(prev, id, l.id)
      ),
  }));
  if (!npc.isMerchant && !npc.isFollower && !npc.isBoss) {
    const cost = getRitualRecruitCost(p, npc);
    ritual.push({
      key: 'recruit',
      label: 'Ask them to walk with you',
      note: `-${cost} rep`,
      bar: rep < cost ? `Needs ${cost} rep` : null,
      color: '#bbf7d0',
      run: () => applyUpdate((prev) => performRitualRecruit(prev, id)),
    });
  }

  const standoffChoices: Choice[] = [
    {
      key: 'talkdown',
      label: 'Talk them down',
      note: `Ego ${Math.round(getTalkDownOdds(game, npc) * 100)}% · once`,
      color: '#fde68a',
      run: () => applyUpdate((prev) => performTalkDown(prev, id)),
    },
  ];
  // Tally-00 at its dial, and the one sent to close it: people of one subject. Neither shares water or takes work.
  const terms = getReckoningTerms(game, npc);
  const tallyRefusal = getTallyRefusal(game);
  const past: Choice[] = main.filter((c) => c.key === 'past');
  const arcChoices: Choice[] | null = terms
    ? [
        { key: 'reading', label: 'Hand over the calibration reading', note: `+${RECONCILED_REP.reading} Automata`, bar: terms.bars.reading, color: '#67e8f9', run: () => applyUpdate((prev) => performFaceReckoner(prev, 'reading')) },
        { key: 'words', label: terms.by === 'Will' ? 'Put the case into its mind' : 'Argue the case', note: `${terms.by} ${Math.round(terms.odds * 100)}% · once · +${RECONCILED_REP.words} Automata`, color: '#fde68a', run: () => applyUpdate((prev) => performFaceReckoner(prev, 'words')) },
        { key: 'standing', label: 'Tell it to look you up', note: `+${RECONCILED_REP.standing} Automata`, bar: terms.bars.standing, color: '#fde047', run: () => applyUpdate((prev) => performFaceReckoner(prev, 'standing')) },
        { key: 'refuse', label: 'Refuse the recall', note: 'it attacks', color: '#fca5a5', run: () => applyUpdate((prev) => performFaceReckoner(prev, 'refuse')) },
      ]
    : isTallyActor(npc) && !npc.isFollower
      ? [
          { key: 'talk', label: 'Ask what it is reading', color: '#fde68a', run: () => setSaid(TALLY_WORDS.reading_what) },
          { key: 'join', label: 'Ask it to walk with you', bar: tallyRefusal, color: '#bbf7d0', run: () => applyUpdate(performBefriendTally) },
          ...past,
        ]
      : isReckoner(npc)
        ? [{ key: 'talk', label: 'Ask its business', color: '#fde68a', run: () => setSaid(TALLY_WORDS.business) }, ...past]
        : null;
  const muteChoices = mute && !standoff ? main.filter((c) => (treats ? MUTE_CHOICES : MUTE_PAST).has(c.key)) : null;
  const choices = (muteChoices ?? arcChoices ?? (standoff ? standoffChoices : view === 'main' ? main : view === 'teach' ? teach : ritual)).slice(0, 9);
  const at = Math.max(0, Math.min(choices.length - 1, cursor));
  const choose = (c: Choice | undefined) => {
    if (!c || c.bar) return;
    c.run();
  };

  keyRef.current = (e) => {
    const k = e.key;
    if (k === 'Escape' || k === 'Backspace' || k === '0') {
      if (view === 'teach') setView('ritual');
      else if (view === 'ritual') setView('main');
      else onClose();
    } else if (/^[1-9]$/.test(k) && Number(k) <= Math.max(6, choices.length)) {
      // 8 picks the eighth choice when there is one, and is numpad up otherwise.
      setCursor(Number(k) - 1);
      choose(choices[Number(k) - 1]);
    } else if (k === 'ArrowUp' || k === '8') setCursor(Math.max(0, at - 1));
    else if (k === 'ArrowDown' || k === '2') setCursor(Math.min(choices.length - 1, at + 1));
    else if (k === 'Enter' || k === ' ') choose(choices[at]);
    return true;
  };
  useEffect(() => () => void (keyRef.current = null), [keyRef]);

  return (
    <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20 p-3" onClick={onClose} data-talk-card={npc.id}>
      <div
        className="relative w-full max-w-[680px] max-h-[520px] bg-[#08151a] border border-[#38bdf8]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#38bdf8]">Conversation</span>
          <button type="button" onClick={onClose} className="text-[11px] font-bold text-[#9ab7be] hover:text-white cursor-pointer">
            [Esc] Leave
          </button>
        </div>

        <div className="flex gap-3 px-3 py-3 border-b border-[#183640] shrink-0">
          <div className="bg-[#040b0e] border border-[#1f444f] p-1.5 shrink-0 self-start relative" data-testid="tob-talk-portrait">
            {portrait(npc, 96)}
            {interest === 'act' && (
              <span className="absolute -top-2 -right-2 px-1 bg-[#1c1606] border border-[#fde047] text-[12px] font-bold text-[#fde047]" title="Has something for you">
                !
              </span>
            )}
            {interest === 'offer' && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#2dd4bf] border border-[#04201c]" title="Has work to offer" />
            )}
          </div>
          <div className="min-w-0 flex-1 flex flex-col gap-1.5">
            <div>
              <div className="text-base font-bold leading-tight truncate" style={{ color: npc.color }}>
                {npc.name}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-[#7fa4ad]">
                {titleOf(game, npc)}
                {npc.waterRitualDone ? ' · water-sib' : ''}
              </div>
            </div>
            <div className="text-xs leading-relaxed text-[#cfe3e8] italic">
              &ldquo;{standoff ? 'Give me one reason not to.' : mute ? (treats ? 'Glotrot. Don’t try to talk, just open wide.' : '…') : prof.quote}&rdquo;
            </div>
            {remark && (
              <div className="text-[11px] leading-snug text-[#fca5a5] italic" data-talk-remark="1">
                &ldquo;{remark}&rdquo;
              </div>
            )}
            {arts.length > 0 && (
              <div className="text-[11px] leading-snug text-[#fde047]" data-talk-art="1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Master of {arts.map((o) => o.art.name).join(', ')}</span>
                {arts.some((o) => o.status !== 'known') && <span className="text-[#c9b25a]"> · shares it only with a water-sib, after a trial</span>}
              </div>
            )}
            {offer && (
              <div className="text-[11px] leading-snug text-[#cfe4e8]" data-talk-offer="1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5eead4]">Work · {CONTRACT_KIND_LABELS[offer.kind]}</span> &ldquo;{offer.ask}&rdquo;
              </div>
            )}
            {recipe && !mute && !standoff && view === 'main' && (
              <div className="text-[11px] leading-snug text-[#cfe4e8]" data-talk-recipe="1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#f0abfc]">Recipe · {recipe.name}</span> {recipe.summary}
              </div>
            )}
            {open && (
              <div className="text-[11px] leading-snug text-[#9ec2cb]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5eead4]">Work in hand</span> {getQuestTask(game, open)}
              </div>
            )}
            {said && (
              <div className="text-[11px] leading-snug text-[#fde68a] border-l-2 border-[#fde68a]/50 pl-2" data-talk-said="1">
                &ldquo;{said}&rdquo;
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-1.5">
          {view === 'teach' && (
            <div className="px-3 pb-1 text-[10px] uppercase tracking-wider text-[#7fa4ad]">
              Lessons · {npc.name} {getTeachLineFor(game, npc)} · rep {rep >= 0 ? '+' : ''}
              {rep}
            </div>
          )}
          {view === 'ritual' && (
            <div className="px-3 pb-1 text-[10px] uppercase tracking-wider text-[#7fa4ad]">
              Water-sib gifts · {FACTION_LABELS[fKey] || fKey} rep {rep >= 0 ? '+' : ''}
              {rep}
            </div>
          )}
          {choices.map((c, i) => {
            const isCur = i === at;
            return (
              <div
                key={c.key}
                data-talk-choice={c.key}
                onMouseMove={isCur ? undefined : () => setCursor(i)}
                onClick={() => choose(c)}
                title={c.bar ?? undefined}
                className={`flex items-center gap-2 px-3 py-1 text-xs border-l-2 ${
                  c.bar ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
                } ${isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'}`}
              >
                <span className="text-[#fde047] font-bold shrink-0">[{i + 1}]</span>
                <span className="truncate font-bold" style={{ color: c.color }}>
                  {c.label}
                </span>
                {c.note && <span className="ml-auto shrink-0 text-[10px] text-[#7fa4ad]">{c.note}</span>}
                {c.bar && <span className={`${c.note ? '' : 'ml-auto '}shrink-0 text-[10px] text-[#f87171]`}>{c.bar}</span>}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-t border-[#1f444f] text-[11px] shrink-0">
          <span className="text-[#5e8089]">{standoff ? 'They have not struck yet.' : mute ? (treats ? 'You cannot speak: they can only treat you.' : 'You cannot speak, but you can get by.') : canTradeWith(game, npc) ? '' : 'They keep nothing to sell.'}</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="px-1 border border-[#2f6370] bg-[#0b1c21] text-[#fde047]">1-{choices.length}</span>
              <span className="text-[#8cb0b8]">Choose</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="px-1 border border-[#2f6370] bg-[#0b1c21] text-[#fde047]">Esc</span>
              <span className="text-[#8cb0b8]">{view === 'main' ? 'Leave' : 'Back'}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
