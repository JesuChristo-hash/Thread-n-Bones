/**
 * Tally-00 walked through a whole run by the engine-level pilgrim: at its side from the first town, through Acts I
 * and II, then each way its reckoning can end, the quiet ending included.
 *
 * After every action the roster is checked: one Tally-00 and never two (the zone cache and the overworld retinue
 * included), never missing while it is said to be travelling, and back from repairs when it should be.
 *
 * Everything is walked to and answered for (tob-bot-tally). Two things are staged, and labelled: the standing with the
 * machines that lets it listen, except in `earned`, and the wounds in `died`.
 * Run: npx tsx scripts/playtest-tob-companion.ts [scenario|all] [seed] [honest]
 * Scenarios: road, died, reconciled, grown, unbound, earned. PILGRIM_SNAP=dir keeps the moment at the Pylon for all but the first.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import { TALLY_REPAIR_TURNS } from "../src/utils/tob/tobCompanionArc";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { runActOne, runActTwo, summarize } from "./playtest-tob-questline";
import { ROUTES, runAct3 } from "./playtest-tob-act3";
import { answerReckoner, calibrate, findReckoner, meetTally, raiseTally, regroup } from "./tob-bot-tally";

const honest = process.argv.includes("honest");
const [scenario = "all", seed = "TALLY-1"] = process.argv.slice(2).filter((a) => a !== "honest");
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const must = (ok: unknown, why: string) => {
  if (!ok) throw new PilgrimStuck(why);
};

const inZone = (s: E.TobGameState) => s.enemies.filter((e) => E.isTallyActor(e)).length;
let retreats = 0;
let returns = 0;

/** What must hold of Tally-00 after any action whatever. */
function watchTally(now: E.TobGameState, before: E.TobGameState): string | null {
  const arc = now.companionArc;
  if (!arc) return null;
  if (!before.companionArc?.retreated && arc.retreated) retreats++;
  if (before.companionArc?.retreated && !arc.retreated) returns++;
  // The zone underfoot keeps its last snapshot, from before Tally-00 joined, until it is left: that one is not a copy.
  const underfoot = now.viewMode === "local" ? `${now.owX}:${now.owY}:${now.subX ?? 1}:${now.subY ?? 1}:${now.depth}` : "";
  const cached = Object.entries(now.zoneCache).filter(([key]) => key !== underfoot).reduce((n, [, z]) => n + (z.enemies ?? []).filter((e) => E.isTallyActor(e)).length, 0);
  if (cached > 0) return `${cached} Tally-00 left behind in a cached zone`;
  const here = now.viewMode === "local" ? inZone(now) : (now.retinue ?? []).filter((e) => E.isTallyActor(e)).length;
  if (here > 1) return `${here} Tally-00s at once`;
  if (now.enemies.filter((e) => E.isReckoner(e)).length > 1) return "two Auditors at once";
  const due = arc.recruited && !arc.retreated;
  if (due && here === 0) return `Tally-00 is said to be here (${arc.stage}) and is not`;
  if (!due && here > 0 && arc.stage !== "unmet") return `Tally-00 is here, but its arc says ${arc.stage}${arc.retreated ? ", away on repairs" : ""}`;
  const arrived = now.viewMode === "local" && (before.viewMode !== "local" || before.zoneName !== now.zoneName);
  if (arrived && arc.retreated && now.turn - (arc.retreatedAt ?? 0) >= TALLY_REPAIR_TURNS) return "Tally-00 has had its repairs and did not come back";
  return null;
}

const load = (s: E.TobGameState) => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;

/** Saves, loads and carries on from the loaded run, as a player who quit for the night would. */
function reload(bot: Pilgrim): void {
  const then = bot.s;
  bot.s = load(then);
  must(JSON.stringify(bot.s.companionArc) === JSON.stringify(then.companionArc), "the arc did not survive a reload");
  must(inZone(bot.s) === inZone(then), "Tally-00 did not survive a reload");
}

/** Acts I and II with Tally-00 along from the first town. */
function road(): Pilgrim {
  const preset = E.CHARACTER_PRESETS.find((p) => p.id === "mind_scribe")!.build;
  const bot = new Pilgrim(E.createInitialTobState(seed, { ...preset, playMode: "roleplay" }), { assist: !honest, watch: watchTally });
  must(E.getTallyRefusal(bot.s), "Tally-00 would come along with someone the machines hunt");
  bot.mark(`refused at Eater Automata standing ${bot.s.factionRep.robots}: ${E.getTallyRefusal(bot.s)}`);
  meetTally(bot);
  runActOne(bot);
  reload(bot);
  runActTwo(bot);
  bot.act(E.performDismissPylonPrompt);
  reload(bot);
  const p = bot.s.player;
  bot.mark(`at the Pylon; robots standing ${bot.s.factionRep.robots}; Tally-00 driven off ${retreats} times, back ${returns}; L${p.level}`);
  return bot;
}

function atPylon(): Pilgrim {
  const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/tally-${seed}-${honest}.json`;
  const opts = { assist: !honest, watch: watchTally };
  if (file && existsSync(file)) return new Pilgrim(E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8")))!, opts);
  const bot = road();
  if (file) writeFileSync(file, JSON.stringify(E.serializeTobPayload(bot.s).payload));
  return bot;
}

/** Back down to the Pylon if the arc led away from it, then Act III. */
function toVerdict(bot: Pilgrim, route: Parameters<typeof runAct3>[1]): void {
  const spire = bot.s.overworld.find((t) => t.landmarkId === "spindle_spire")!;
  bot.goTo({ x: spire.x, y: spire.y, depth: 6 });
  runAct3(bot, route);
}

/** Puts a blow Tally-00 cannot take in the way of the next one: the death is the game's own business. */
function strikeDown(bot: Pilgrim): void {
  const tally = bot.s.enemies.find((e) => E.isTallyActor(e))!;
  bot.s = { ...bot.s, enemies: bot.s.enemies.map((e) => (e.id === tally.id ? { ...e, hp: 1, bleedTurns: 5 } : e)) };
  const stage = bot.s.companionArc!.stage;
  for (let i = 0; i < 12 && inZone(bot.s) > 0; i++) bot.act(E.performWait);
  must(inZone(bot.s) === 0, "Tally-00 would not fall");
  bot.mark(`staged: Tally-00 bleeding at 1 HP during "${stage}": now ${bot.s.companionArc!.retreated ? "away on repairs" : bot.s.companionArc!.stage}`);
}

/** Beats on which the Cistern-Mind stood behind its ward. */
function countWards(bot: Pilgrim): () => number {
  let warded = 0;
  const act = bot.act.bind(bot);
  bot.act = (fn) => {
    const did = act(fn);
    if (bot.s.enemies.some((e) => e.bossId === "cistern_mind" && (e.forceBubbleTurns ?? 0) > 0)) warded++;
    return did;
  };
  return () => warded;
}

const PLAY: Record<string, () => Pilgrim> = {
  road,

  /** Beaten on an errand it retreats and comes back; beaten during the reckoning it is gone, and so is the lesson. */
  died: () => {
    const bot = atPylon();
    regroup(bot);
    const gift = { ...E.createItemFromTemplate({ ...bot.s }, E.ITEM_TEMPLATES.find((t) => t.name === "Steel Buckler") ?? E.ITEM_TEMPLATES.find((t) => t.kind === "armor")!), id: "tally-gift" };
    const pool = { arrow: 0, slug: 0, cell: 12, ...bot.s.player.ammoPool };
    bot.s = {
      ...bot.s,
      player: {
        ...bot.s.player,
        ammoPool: pool,
        ammo: pool.arrow + pool.slug + pool.cell,
        inventory: [...bot.s.player.inventory, gift],
      },
    };
    const tallyBefore = bot.s.enemies.find((e) => E.isTallyActor(e))!;
    if (cheb(tallyBefore, bot.s.player) > 1) bot.bump(tallyBefore.id);
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    bot.act((s) => E.performGiveToCompanion(s, tallyBefore.id, gift.id));
    bot.act((s) => E.performPassAmmo(s, tallyBefore.id, "cell", 1));
    const tallyAfter = bot.s.enemies.find((e) => E.isTallyActor(e))!;
    must(
      tallyAfter.inventory.some((i) => i.id === gift.id) ||
        tallyAfter.bodyParts.some((bp) => bp.equipped?.id === gift.id),
      "performGiveToCompanion did not hand gift to Tally-00",
    );
    must((tallyAfter.ammoPool?.cell ?? 0) > 0, "performPassAmmo did not pass cells to Tally-00");
    strikeDown(bot);
    must(bot.s.companionArc!.retreated, "beaten on an errand, Tally-00 did not retreat");
    must(bot.s.groundItems.some((i) => i.id === gift.id), "what Tally-00 carried went with it");
    regroup(bot);
    if (bot.s.companionArc!.stage === "errand_1") calibrate(bot);
    findReckoner(bot);
    answerReckoner(bot, "refuse");
    strikeDown(bot);
    must(bot.s.companionArc!.outcome === "died", "beaten during the reckoning, Tally-00 is not dead");
    bot.hunt((e) => E.isReckoner(e), () => !bot.s.enemies.some((e) => E.isReckoner(e)), 900);
    must(bot.s.companionArc!.outcome === "died" && !bot.s.player.taughtWardUnbind, "a dead Tally-00 taught its lesson");
    const wells = bot.s.overworld.find((t) => t.landmarkId === E.TALLY_LANDMARK)!;
    bot.goTo({ x: wells.x, y: wells.y });
    must(inZone(bot.s) === 0, "a dead Tally-00 stood at its dial again");
    toVerdict(bot, ROUTES.console);
    return bot;
  },

  /** Its old ledger settled: standing with the machines, but no third line on the console. */
  reconciled: () => {
    const bot = atPylon();
    regroup(bot);
    const gained = raiseTally(bot, "reconciled");
    must(gained >= E.RECONCILED_REP.reading, `no standing for it (${gained})`);
    let offered: string | null = "never asked";
    const look = bot.act.bind(bot);
    bot.act = (fn) => {
      if (bot.s.verdictPromptOpen) offered = E.getVerdictRefusal(bot.s, "amend");
      return look(fn);
    };
    toVerdict(bot, ROUTES.console);
    must(offered, "the quiet ending was offered to someone Tally-00 never taught");
    bot.mark(`amend refused: ${offered}`);
    return bot;
  },

  /** The whole of it: taught, the Mind held at its console and never warded, the ledger amended, and what that promises. */
  grown: () => {
    const bot = atPylon();
    regroup(bot);
    raiseTally(bot, "grown");
    reload(bot);
    must(bot.s.player.taughtWardUnbind, "the lesson did not survive a reload");
    const warded = countWards(bot);
    toVerdict(bot, ROUTES.amend);
    must(warded() === 0, `the ward closed for ${warded()} beats on someone taught to open it`);
    must(bot.s.cherubBroken, "a Cherub could still wake");
    reload(bot);
    must(bot.s.sump?.verdict === "amend", "the verdict did not survive a reload");
    // "The audit packs up and leaves": go and look.
    const sump = bot.s.overworld.find((t) => t.landmarkId === "deep_sump")!;
    bot.goTo({ x: sump.x, y: sump.y });
    bot.act(E.performWait);
    must(!bot.s.enemies.some((e) => e.auditTruce), "the audit is still camped at the Sump");
    // "No Chrome Pyramid wakes again": fresh deep ground, a good many times over.
    const spire = bot.s.overworld.find((t) => t.landmarkId === "spindle_spire")!;
    const deepPyramids = (from: E.TobGameState): number => {
      let woke = 0;
      for (let i = 0; i < 12; i++) {
        E.bindStateMap(from);
        const { w } = E.getMapDims(from);
        const at = from.player.y * w + from.player.x;
        const tiles = from.tiles.slice();
        tiles[at] = { ...tiles[at], kind: "stairs_down", feature: undefined };
        const deep = E.performStairs({ ...from, tiles, enemies: [], owX: spire.x, owY: spire.y, depth: 6 + i, zoneCache: {}, rngState: from.rngState + i * 7919 }, "down");
        must(deep.depth === 7 + i, "could not look at fresh deep ground");
        woke += deep.enemies.filter((e) => /Chrome Pyramid/.test(e.name)).length;
      }
      E.bindStateMap(from);
      return woke;
    };
    const woke = deepPyramids(bot.s);
    // The same ground under another verdict, to know the look would have found them.
    const otherwise = deepPyramids({ ...bot.s, sump: { ...bot.s.sump!, verdict: "ratify" } });
    must(otherwise > 0, "no Pyramid on that ground under any verdict: this proves nothing");
    must(woke === 0, `${woke} Chrome Pyramids woke in twelve fresh deep strata`);
    bot.mark(`the audit is gone, and no Pyramid wakes where ${otherwise} would have: the card tells the truth`);
    return bot;
  },

  /** The standing it wants, got the hard way: the first relic's writ signed over, and the machines' side taken in their feuds. */
  earned: () => {
    const preset = E.CHARACTER_PRESETS.find((p) => p.id === "mind_scribe")!.build;
    const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/earned-${seed}-${honest}.json`;
    const kept = file && existsSync(file) ? E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8"))) : null;
    const bot = new Pilgrim(kept ?? E.createInitialTobState(seed, { ...preset, playMode: "roleplay" }), { assist: !honest, watch: watchTally });
    if (!kept) runActOne(bot);
    if (file && !kept) writeFileSync(file, JSON.stringify(E.serializeTobPayload(bot.s).payload));
    const from = bot.s.factionRep.robots;
    const writ = bot.s.player.inventory.find((it) => it.isRepWrit);
    must(writ, "three Sultans' relics and no writ among them");
    bot.act((s) => E.performUseRepWrit(s, writ!.id, "robots"));
    bot.mark(`writ signed to the Automata: ${from} -> ${bot.s.factionRep.robots}`);
    let looked = 0;
    let taken = 0;
    while (E.getTallyRefusal(bot.s) && looked < 30) {
      const here = { x: bot.s.owX, y: bot.s.owY };
      const fresh = bot.s.overworld.filter((t) => t.biome !== "settlement" && !t.landmarkId && !t.visited).sort((a, b) => cheb(a, here) - cheb(b, here))[0];
      for (const depth of [1, 2]) {
        bot.goTo({ x: fresh.x, y: fresh.y, depth });
        looked++;
        const foe = (e: E.TobActor) => e.feud?.rival === "robots" && e.hp > 0;
        if (!bot.s.enemies.some(foe)) continue;
        const had = bot.s.factionRep.robots;
        // Blows for the rival band only: the machines still shoot at the pilgrim, and are let.
        for (let i = 0; i < 400; i++) {
          const prey = bot.s.enemies.filter(foe).sort((a, b) => cheb(a, bot.s.player) - cheb(b, bot.s.player))[0];
          if (!prey || !bot.s.enemies.some((e) => e.feud && e.faction === "robots" && e.hp > 0)) break;
          bot.bump(prey.id, 1);
        }
        if (bot.s.factionRep.robots > had) taken++;
        bot.mark(`a feud of the Automata's in ${bot.s.zoneName}: ${had} -> ${bot.s.factionRep.robots}`);
        bot.heal();
      }
    }
    if (E.getTallyRefusal(bot.s)) {
      // Not a fault: this bot is a poor ally in a feud, and most blows that count are struck by the machines.
      bot.mark(`still refused after ${looked} strata: ${E.getTallyRefusal(bot.s)}`);
      return bot;
    }
    bot.mark(`good enough for Tally-00 after ${taken} feuds in ${looked} strata`);
    meetTally(bot, false);
    return bot;
  },

  /** Taught, but fighting: the Mind is broken by force, and its ward must never close on someone who knows its catch. */
  unbound: () => {
    const bot = atPylon();
    regroup(bot);
    raiseTally(bot, "grown");
    const warded = countWards(bot);
    toVerdict(bot, ROUTES.shatter);
    must(warded() === 0, `the ward closed for ${warded()} beats on someone taught to open it`);
    must(bot.s.sump?.mindSilenced === "broken", `the Mind was ${bot.s.sump?.mindSilenced}, not broken`);
    must(E.getVerdictRefusal(bot.s, "amend"), "the quiet ending was offered over a broken Mind");
    return bot;
  },
};

if (process.argv[1]?.endsWith("playtest-tob-companion.ts")) {
  if (scenario !== "all" && !PLAY[scenario]) throw new Error(`no scenario "${scenario}": ${Object.keys(PLAY).join(", ")}`);
  for (const [name, play] of Object.entries(PLAY)) {
    if (scenario !== "all" && scenario !== name) continue;
    retreats = returns = 0;
    let bot: Pilgrim | null = null;
    let outcome = "complete";
    const mark = Pilgrim.prototype.mark;
    Pilgrim.prototype.mark = function (this: Pilgrim, what: string) {
      bot = this;
      mark.call(this, what);
    };
    try {
      bot = play();
    } catch (err) {
      outcome = err instanceof PilgrimDied ? `DIED: ${err.message}` : err instanceof PilgrimStuck ? `STUCK: ${err.message}` : `ERROR: ${(err as Error).stack}`;
      process.exitCode = 1;
    }
    Pilgrim.prototype.mark = mark;
    console.log(`\n=== ${name} (${seed}${honest ? ", honest" : ""}) ===`);
    console.log(bot ? summarize(bot, outcome).split("\n").filter((l) => !l.includes("road trouble") && !l.includes("equipped")).join("\n") : `outcome: ${outcome}`);
  }
}
