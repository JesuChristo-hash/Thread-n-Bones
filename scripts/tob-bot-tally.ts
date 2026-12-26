/**
 * Tally-00's arc walked by the engine-level pilgrim: the dry wells, a shrine, a stratum never seen, and whichever way
 * the reckoning is meant to go. Only the standing with the machines may be staged, and only when asked for; it is
 * labelled in the milestones. Everything else is walked to, bumped into and answered for.
 */
import * as E from "../src/utils/tobEngine";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";

const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const last = (bot: Pilgrim, n = 2) => bot.s.logs.slice(-n).map((l) => l.text).join(" | ");
const tallyHere = (bot: Pilgrim) => bot.s.enemies.find((e) => E.isTallyActor(e));
const reckoner = (bot: Pilgrim) => bot.s.enemies.find((e) => E.isReckoner(e));
const seen = (bot: Pilgrim, a: E.TobActor | undefined) => Boolean(a && bot.s.visible[a.y * E.getMapDims(bot.s).w + a.x] === 1);

/** Hands over just enough standing with the Eater Automata for Tally-00 to listen. */
function stageStanding(bot: Pilgrim): void {
  const had = bot.s.factionRep.robots;
  for (let i = 0; i < 60 && E.getTallyRefusal(bot.s); i++) bot.s = { ...bot.s, factionRep: { ...bot.s.factionRep, robots: bot.s.factionRep.robots + 10 } };
  if (bot.s.factionRep.robots !== had) bot.mark(`staged: Eater Automata standing ${had} -> ${bot.s.factionRep.robots}`);
}

/** To the dry wells, up to the one reading a dial, and asks it along. `stage` hands over the standing it wants. */
export function meetTally(bot: Pilgrim, stage = true): void {
  if (bot.s.companionArc?.recruited) return;
  const wells = bot.s.overworld.find((t) => t.landmarkId === E.TALLY_LANDMARK)!;
  bot.goTo({ x: wells.x, y: wells.y });
  if (stage) stageStanding(bot);
  for (let i = 0; i < 12 && !bot.s.companionArc?.recruited; i++) {
    if (bot.hostileInSight()) bot.fight();
    const t = tallyHere(bot);
    if (!t) {
      // Wildlife sent it off, or nowhere near the arrival was open: it is there again next time.
      bot.leaveToOverworld();
      bot.act(E.performEnterHere);
      continue;
    }
    bot.bump(t.id);
    if (bot.s.activeTalkNpcId !== t.id) continue;
    const refusal = E.getTallyRefusal(bot.s);
    if (refusal) throw new PilgrimStuck(`Tally-00 will not come: ${refusal}`);
    bot.act(E.performBefriendTally);
  }
  if (!bot.s.companionArc?.recruited) throw new PilgrimStuck(`Tally-00 would not come: ${last(bot)}`);
  bot.mark("Tally-00 joined at the dry wells");
}

/** Tally-00 at the pilgrim's side if a fight has it away on repairs: wait them out, then arrive somewhere. */
export function regroup(bot: Pilgrim): void {
  if (!bot.s.companionArc?.retreated) return;
  for (let i = 0; i < 500 && bot.s.turn - (bot.s.companionArc.retreatedAt ?? 0) < E.TALLY_REPAIR_TURNS; i++) {
    if (!bot.local) bot.act(E.performEnterHere);
    if (bot.hostileInSight()) bot.fight();
    bot.act(E.performWait);
  }
  if (bot.s.companionArc.retreated) {
    if (bot.local) bot.stairs("up");
    if (!bot.local) bot.act(E.performEnterHere);
  }
  if (bot.s.companionArc.retreated) throw new PilgrimStuck("Tally-00 never came back from repairs");
  bot.mark("Tally-00 back from repairs");
}

/** The calibration: beside the nearest town's shrine, with Tally-00 near enough to put a hand on it. */
export function calibrate(bot: Pilgrim): void {
  for (let i = 0; i < 3 && bot.s.companionArc!.stage === "errand_1"; i++) {
    regroup(bot);
    bot.readSlateAtShrine();
    for (let k = 0; k < 12 && bot.s.companionArc!.stage === "errand_1"; k++) bot.act(E.performWait);
  }
  if (bot.s.companionArc!.stage !== "errand_2" || !E.hasTallyReading(bot.s)) throw new PilgrimStuck(`no reading taken at ${bot.s.zoneName}: ${last(bot)}`);
  bot.mark(`reading taken in ${bot.s.zoneName}`);
}

/** Down into ground never walked, until the Auditor is standing in it and in sight. */
export function findReckoner(bot: Pilgrim): void {
  // It may have been passed on the way to something else, and still be waiting where it was.
  const due = () => bot.s.companionArc!.stage === "errand_2" || (bot.s.companionArc!.stage === "loyalty" && !reckoner(bot));
  for (let i = 0; i < 8 && due(); i++) {
    regroup(bot);
    const at = bot.s.companionArc!.reckonerAt;
    if (at) bot.goTo(at);
    else {
      const here = { x: bot.s.owX, y: bot.s.owY };
      const fresh = bot.s.overworld
        .filter((t) => t.biome !== "settlement" && !t.landmarkId && !t.visited)
        .sort((a, b) => cheb(a, here) - cheb(b, here))[0];
      bot.goTo({ x: fresh.x, y: fresh.y, depth: E.RECKONER_DEPTHS[0] });
    }
    if (!reckoner(bot)) continue;
    for (let k = 0; k < 6 && !seen(bot, reckoner(bot)) && reckoner(bot); k++) {
      if (bot.hostileInSight()) bot.fight();
      bot.heal();
      bot.explore(() => seen(bot, reckoner(bot)) || !reckoner(bot), 1500);
    }
    bot.act(E.performWait);
  }
  if (bot.s.companionArc!.stage !== "loyalty" || !reckoner(bot)) throw new PilgrimStuck(`the Auditor never showed (${bot.s.companionArc!.stage}): ${last(bot)}`);
  bot.mark(`the Auditor found in ${bot.s.zoneName}`);
}

/** Stands before the Auditor and answers it. */
export function answerReckoner(bot: Pilgrim, way: E.ReckoningWay | "refuse"): void {
  for (let i = 0; i < 8 && bot.s.activeTalkNpcId !== E.RECKONER_ID; i++) {
    if (bot.hostileInSight()) bot.fight();
    bot.heal();
    if (!reckoner(bot)) throw new PilgrimStuck("the Auditor is gone");
    bot.bump(E.RECKONER_ID);
  }
  const r = reckoner(bot);
  const terms = r && E.getReckoningTerms(bot.s, r);
  if (!terms) throw new PilgrimStuck(`nothing to say to the Auditor (${bot.s.companionArc!.stage}, Tally-00 ${tallyHere(bot) ? "here" : "away"}): ${last(bot)}`);
  bot.act((s) => E.performFaceReckoner(s, way));
  bot.mark(`answered the Auditor: ${way}${way === "words" ? ` (${terms.by} ${Math.round(terms.odds * 100)}%)` : ""} -> ${bot.s.companionArc!.stage}`);
}

/** Tally-00 at the pilgrim's side, and its arc walked to the outcome named. */
export function raiseTally(bot: Pilgrim, outcome?: "reconciled" | "grown"): number {
  if (bot.s.pylonPromptOpen) bot.act(E.performDismissPylonPrompt);
  meetTally(bot);
  if (!outcome || bot.s.companionArc!.outcome === outcome) return 0;
  if (bot.s.companionArc!.stage === "errand_1") calibrate(bot);
  findReckoner(bot);
  // Counted from here: the walk down costs standing of its own if the bot shot machines on the way.
  const had = bot.s.factionRep.robots;
  if (outcome === "reconciled") answerReckoner(bot, "reading");
  else {
    answerReckoner(bot, "refuse");
    bot.hunt((e) => E.isReckoner(e), () => !reckoner(bot), 900);
  }
  const got = bot.s.companionArc!.outcome;
  if (got === "died") throw new PilgrimDied("Tally-00 was lost in the reckoning");
  if (got !== outcome) throw new PilgrimStuck(`the reckoning ended "${got ?? bot.s.companionArc!.stage}", not "${outcome}": ${last(bot)}`);
  const t = tallyHere(bot);
  bot.mark(`Tally-00's arc ends "${outcome}"${t ? ` (it stands at ${t.hp}/${t.maxHp})` : ""}`);
  return bot.s.factionRep.robots - had;
}
