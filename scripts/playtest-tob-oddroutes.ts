/**
 * The main quest by ways nobody would call sensible, played by the engine-level pilgrim. Where playtest-tob-routes.ts
 * reorders the steps, these break something the quest leans on (its elders, its parts, the pilgrim's good name, the
 * pilgrim's own body) and ask whether it can still be finished.
 *
 * Run: npx tsx scripts/playtest-tob-oddroutes.ts [route|all] [seed] [honest]
 * A route that hands the pilgrim something it did not earn says so in its milestones ("staged: ...").
 * PILGRIM_SNAP=dir keeps the moment at the Pylon, which most Act III routes start from.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import { ACT2_STEP } from "../src/utils/tob/tobQuests";
import { ACT3_STEP } from "../src/utils/tob/tobSump";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { resolvePylon, runActOne, runActTwo, runToPylon, summarize } from "./playtest-tob-questline";
import { ROUTES, answerLease, openCollar } from "./playtest-tob-act3";

const honest = process.argv.includes("honest");
const [route = "all", seed = "ODD-1"] = process.argv.slice(2).filter((a) => a !== "honest");
const AROUND = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const;

const fresh = (extra: Partial<E.CharacterBuildConfig> = {}) =>
  new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay", ...extra }), { assist: !honest });

/** A pilgrim standing at the open Pylon prompt, Acts I and II behind them. */
function atPylon(fugitive = false, preset?: string): Pilgrim {
  const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/odd-${seed}-${fugitive ? "fugitive" : "plain"}${preset ? `-${preset}` : ""}-${honest}.json`;
  if (file && existsSync(file)) return new Pilgrim(E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8")))!, { assist: !honest });
  const bot = fresh({ ...E.CHARACTER_PRESETS.find((p) => p.id === preset)?.build, playMode: "roleplay", fugitive });
  runToPylon(bot);
  if (file) writeFileSync(file, JSON.stringify(E.serializeTobPayload(bot.s).payload));
  return bot;
}

const landmark = (bot: Pilgrim, id: string) => bot.s.overworld.find((t) => t.landmarkId === id)!;
const said = (bot: Pilgrim, n = 2) => bot.s.logs.slice(-n).map((l) => l.text).join(" | ");
const must = (ok: unknown, why: string) => {
  if (!ok) throw new PilgrimStuck(why);
};

/** Open ground beside a tile, free of bodies. */
function openBeside(bot: Pilgrim, x: number, y: number): { x: number; y: number } | undefined {
  const { w } = E.getMapDims(bot.s);
  return AROUND.map(([dx, dy]) => ({ x: x + dx, y: y + dy })).find(
    (c) => E.isWalkableTile(bot.s.tiles[c.y * w + c.x]?.kind) && !bot.s.tiles[c.y * w + c.x].liquid && !(c.x === bot.s.player.x && c.y === bot.s.player.y) && !bot.s.enemies.some((e) => e.x === c.x && e.y === c.y),
  );
}

/** Straight to the Cherub, whatever the quest says. */
function breakCherub(bot: Pilgrim): void {
  const spire = landmark(bot, "spindle_spire");
  bot.goTo({ x: spire.x, y: spire.y, depth: 5 });
  bot.explore(() => Boolean(bot.s.cherubBroken), 12000);
  bot.hunt((e) => /Chrome Cherub/.test(e.name), () => Boolean(bot.s.cherubBroken));
  must(bot.s.cherubBroken, "the Cherub still stands");
  if (bot.s.victory && !bot.s.victoryDismissed) bot.act(E.performDismissVictory);
  bot.mark(`Cherub broken knowing ${E.getKnownNames(bot.s).length} names`);
}

/** Water shared with two townsfolk, which gives the Fourth Name with no slate read. */
function shareWater(bot: Pilgrim): void {
  for (let k = 0; k < 6 && (bot.s.waterBondCount ?? 0) < 2; k++) {
    const folk = bot.s.enemies.find((e) => !E.isHostileToPlayer(bot.s, e) && !e.waterRitualDone && !e.isFollower && !E.isTownElder(bot.s, e));
    if (!folk) break;
    bot.bump(folk.id);
    bot.act((s) => E.performWaterRitual(s, folk.id));
    bot.act(E.performEndTalk);
  }
  bot.mark(`water-bonds: ${bot.s.waterBondCount ?? 0}`);
}

/** Puts a mind into a creature beside it. Staged: the mutation and the body are given; the takeover is the game's own. */
function takeHost(bot: Pilgrim): void {
  const base = bot.s.enemies.find((e) => e.hp > 0 && !e.isBoss && !e.isFollower && !e.isMerchant && e.aiRole !== "turret" && e.faction !== "robots");
  const at = openBeside(bot, bot.s.player.x, bot.s.player.y);
  must(at, "no room for a host");
  const donor = base ?? E.createInitialTobState("HOST").enemies[0];
  const p = bot.s.player;
  const host: E.TobActor = { ...structuredClone(donor), id: "staged-host", name: "Salvage Ape", ...at!, hp: 90, maxHp: 90, level: 1, isMerchant: false, isBoss: false, isFollower: false, faction: "apes", inventory: [], attrs: { ...donor.attrs, wil: 4 } };
  bot.s = {
    ...bot.s,
    enemies: [...bot.s.enemies, host],
    visible: bot.s.visible.map(() => 1) as Uint8Array<ArrayBuffer>,
    player: { ...p, mutations: [...p.mutations, "domination"], mutationRanks: { ...p.mutationRanks, domination: 5 }, abilities: [...p.abilities, { ...(p.abilities[0] ?? {}), id: "domination", cooldownLeft: 0, charges: 0, maxCharges: 0 } as (typeof p.abilities)[number]] },
  };
  for (let i = 0; i < 40 && !bot.s.domination; i++) {
    bot.s = { ...bot.s, player: { ...bot.s.player, abilities: bot.s.player.abilities.map((a) => ({ ...a, cooldownLeft: 0 })) } };
    const now = bot.s.enemies.find((e) => e.id === "staged-host");
    must(now, "the host died first");
    bot.act((s) => E.performUseAbility(s, "domination", now!.x, now!.y));
  }
  must(bot.s.domination, `no takeover: ${said(bot)}`);
  bot.mark("staged: a Salvage Ape with Domination given; the pilgrim is wearing it");
}

/** Every item in the run, wherever it lies: packs, bodies, floors, chests, the dead zones included. */
function everyItem(s: E.TobGameState): E.TobItem[] {
  const ofActor = (a: E.TobActor) => [...a.inventory, ...(a.shopStock ?? []), ...a.bodyParts.flatMap((b) => (b.equipped ? [b.equipped] : []))];
  return [
    ...ofActor(s.player), ...s.enemies.flatMap(ofActor), ...(s.retinue ?? []).flatMap(ofActor), ...s.groundItems,
    ...Object.values(s.zoneCache).flatMap((z) => [...(z.enemies ?? []).flatMap(ofActor), ...(z.groundItems ?? [])]),
  ];
}

/** Opens a Space-Time Vortex on a tile and waits it out from a distance. Staged: the grenade is given. */
function vortexAt(bot: Pilgrim, x: number, y: number): void {
  bot.s = { ...bot.s, vortices: [...(bot.s.vortices ?? []), { id: `odd-vortex-${bot.s.turn}`, x, y, turnsLeft: 10, targetDepth: bot.s.depth + 1 }] };
  bot.act(E.performWait);
}

const ODD: Record<string, () => Pilgrim> = {
  /** No errand, no home elder, no names, no slate: Cherub first, a stranger's elder, water for the Name. */
  beeline: () => {
    const bot = fresh();
    breakCherub(bot);
    const home = bot.homeTown();
    const other = bot.s.overworld.filter((t) => t.biome === "settlement" && !(t.x === home.x && t.y === home.y))
      .sort((a, b) => Math.hypot(a.x - bot.s.owX, a.y - bot.s.owY) - Math.hypot(b.x - bot.s.owX, b.y - bot.s.owY))[0];
    bot.goTo({ x: other.x, y: other.y });
    bot.askElder();
    must(bot.quest("act2"), `the elder of ${other.name} did not open Act II (main step ${bot.quest("main")?.progress})`);
    bot.mark(`Act II opened by ${other.name}; errand ${bot.quest("errand")?.completed ? "done" : "never done"}`);
    shareWater(bot);
    runActTwo(bot);
    resolvePylon(bot, "weir");
    return bot;
  },

  /** A water-sib murdered, and every town shut for good, with the word still to carry. */
  oathbreaker: () => {
    const bot = fresh();
    breakCherub(bot);
    const home = bot.nearestTown();
    bot.goTo({ x: home.x, y: home.y });
    const sib = bot.s.enemies.find((e) => !E.isHostileToPlayer(bot.s, e) && !e.isFollower && !E.isTownElder(bot.s, e) && e.name !== bot.quest("errand")?.giver)!;
    bot.bump(sib.id);
    bot.act((s) => E.performWaterRitual(s, sib.id));
    bot.act(E.performEndTalk);
    for (let i = 0; i < 200 && bot.s.enemies.some((e) => e.id === sib.id); i++) {
      const now = bot.s.enemies.find((e) => e.id === sib.id)!;
      const [dx, dy] = [now.x - bot.s.player.x, now.y - bot.s.player.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) bot.act((s) => E.performMoveOrAttack(s, dx, dy, true));
      else bot.act(() => E.performAttackNearest(bot.s));
    }
    must(E.isPlayerOathbreaker(bot.s), "the oath held");
    bot.mark(`oath broken; Water Guild ${bot.s.factionRep.merchants}; grudge ${E.getTownGrudgeDays(bot.s)} days`);
    bot.s = { ...bot.s, factionRep: { ...bot.s.factionRep, merchants: Math.min(-60, bot.s.factionRep.merchants) } };
    bot.mark(`staged: a few more grudges, Water Guild -60; the journal says: ${E.getQuestTask(bot.s, bot.quest("main")!)}`);
    must(E.getTownGrudgeDays(bot.s) === Infinity, "the towns are not shut");
    // The way back: a legend the Guild hates, wherever one turns up.
    const from = { x: bot.s.owX, y: bot.s.owY };
    const wild = bot.s.overworld.filter((t) => t.biome !== "settlement" && !t.landmarkId && !t.visited)
      .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
    let strata = 0;
    for (const t of wild.slice(0, 40)) {
      if (E.getTownGrudgeDays(bot.s) === null) break;
      for (let depth = 1; depth <= 3 && E.getTownGrudgeDays(bot.s) !== null; depth++) {
        bot.goTo({ x: t.x, y: t.y, depth });
        strata++;
        // Its arrival names who loves a legend: one the Guild is fond of is left alone, and the stratum with it.
        if (bot.s.enemies.some((e) => e.lovedBy?.includes("merchants"))) break;
        const legend = bot.s.enemies.find((e) => e.hatedBy?.includes("merchants"));
        if (!legend) continue;
        const gone = () => !bot.s.enemies.some((e) => e.id === legend.id);
        bot.explore(gone, 4000);
        bot.hunt((e) => e.id === legend.id, gone);
        bot.mark(`${legend.name} ${gone() ? "dead" : "got away"} after ${strata} strata; Water Guild ${bot.s.factionRep.merchants}`);
      }
    }
    must(E.getTownGrudgeDays(bot.s) === null, `still shut out after ${strata} strata (Water Guild ${bot.s.factionRep.merchants})`);
    // Not the town that watched it happen (its elder holds that personally), nor the first town, whose elder
    // wants the errand done before anything else.
    const start = bot.homeTown();
    const town = bot.s.overworld.filter((t) => t.biome === "settlement" && !(t.x === home.x && t.y === home.y) && !(t.x === start.x && t.y === start.y))
      .sort((p, q) => Math.hypot(p.x - bot.s.owX, p.y - bot.s.owY) - Math.hypot(q.x - bot.s.owX, q.y - bot.s.owY))[0];
    bot.goTo({ x: town.x, y: town.y });
    bot.askElder();
    must(bot.quest("act2"), `the elder of ${town.name} would not hear it: ${bot.s.logs.slice(-9).map((l) => l.text).join(" / ")}`);
    runActTwo(bot);
    resolvePylon(bot, "weir");
    return bot;
  },

  /** Every elder in Tob dead before anyone asks them anything. */
  "no-elders": () => {
    const bot = fresh();
    let dead = 0;
    for (const t of bot.s.overworld.filter((o) => o.biome === "settlement")) {
      bot.goTo({ x: t.x, y: t.y });
      const elder = bot.elder();
      if (!elder) continue;
      // Staged: the blow is one the elder cannot take; dying is the game's own business.
      for (let i = 0; i < 300 && bot.s.enemies.some((e) => e.id === elder.id); i++) {
        const now = bot.s.enemies.find((e) => e.id === elder.id)!;
        const at = openBeside(bot, now.x, now.y);
        if (at) bot.s = { ...bot.s, player: { ...bot.s.player, ...at } };
        bot.s = { ...bot.s, enemies: bot.s.enemies.map((e) => (e.id === elder.id ? { ...e, hp: 1 } : e)) };
        bot.act((s) => E.performMoveOrAttack(s, now.x - s.player.x, now.y - s.player.y, true));
      }
      if (!bot.s.enemies.some((e) => e.id === elder.id)) dead++;
      bot.leaveToOverworld();
    }
    bot.mark(`staged: ${dead} elders cut down; Water Guild ${bot.s.factionRep.merchants}`);
    breakCherub(bot);
    // Long enough for any grudge to cool and any town to choose again.
    bot.s = { ...bot.s, turn: bot.s.turn + 1200 * 30, factionRep: { ...bot.s.factionRep, merchants: 50 } };
    const open = bot.s.overworld.filter((o) => o.biome === "settlement").filter((t) => {
      bot.goTo({ x: t.x, y: t.y });
      return Boolean(bot.elder());
    });
    must(open.length > 0, "a month later no town has an elder, and only an elder can close Act I");
    bot.askElder();
    must(bot.quest("act2"), "the new elder did not open Act II");
    bot.mark("a new elder heard the word");
    return bot;
  },

  /** Both parts gathered, then one set down and swallowed by a Vortex. */
  "part-swallowed": () => {
    const bot = atPylon();
    const id = "act2-regulator";
    bot.act((s) => E.performDismissPylonPrompt(s));
    bot.act((s) => E.performDropItem(s, id));
    must(bot.s.player.inventory.some((i) => i.id === id), "quest goods can be set down");
    // Staged: only a borrowed body's death can put it on the ground, so it is put there.
    const spot = openBeside(bot, bot.s.player.x, bot.s.player.y)!;
    const lying = { ...bot.s.player.inventory.find((i) => i.id === id)!, ...spot };
    bot.s = { ...bot.s, groundItems: [...bot.s.groundItems, lying], player: { ...bot.s.player, inventory: bot.s.player.inventory.filter((i) => i.id !== id) } };
    vortexAt(bot, lying.x, lying.y);
    for (let i = 0; i < 12; i++) bot.act(E.performWait);
    const gone = !bot.s.groundItems.some((i) => i.id === id) && !bot.s.player.inventory.some((i) => i.id === id);
    bot.mark(`staged: a Vortex on the dropped Regulator; it is ${gone ? "GONE" : "still in the world"}; missing: ${E.getPylonMissing(bot.s).join(", ") || "nothing"}`);
    if (!gone) return bot;
    const wells = landmark(bot, "rust_wells");
    bot.goTo({ x: wells.x, y: wells.y, depth: 2 });
    bot.fetchAct2Part(id);
    must(bot.s.player.inventory.some((i) => i.id === id), `the Regulator is gone for good (act2 step ${bot.quest("act2")?.progress}; it is only replaced at step ${ACT2_STEP.PARTS})`);
    runActTwo(bot);
    resolvePylon(bot, "weir");
    return bot;
  },

  /** Killed inside a precognitive vision, two strata from where it began: back to the fork, with nothing changed. */
  foreseen: () => {
    const bot = atPylon();
    bot.act((s) => E.performDismissPylonPrompt(s));
    // Down onto the stairs it came by, so a vision is long enough to climb them.
    bot.stairs("up");
    bot.stairs("down");
    bot.fight();
    const p = bot.s.player;
    bot.s = {
      ...bot.s,
      player: {
        ...p,
        mutations: [...p.mutations, "precognition"],
        mutationRanks: { ...p.mutationRanks, precognition: 3 },
        abilities: [...p.abilities, { id: "precognition", cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
      },
    };
    const anchor = bot.s;
    // What the vision may not touch. The bill for it (its cooldown) and the log of having had it are the price.
    const world = (s: E.TobGameState) =>
      JSON.stringify({ ...s, logs: 0, recentPopups: 0, recentShots: 0, pendingAudio: 0, nextId: 0, visible: 0, timelineReverted: 0, precog: 0, player: { ...s.player, abilities: 0, energy: 0 } },
        (_k, v) => (v instanceof Uint8Array ? Array.from(v).join("") : v));
    bot.act((s) => E.performUseAbility(s, "precognition", s.player.x, s.player.y));
    must(bot.s.precog, `no vision: ${said(bot)}`);
    const from = bot.s.depth;
    bot.stairs("up");
    must(bot.s.precog && bot.s.depth === from - 1, `the vision did not last the stairs (depth ${from} -> ${bot.s.depth})`);
    bot.mark(`staged: Precognition given; in a vision at ${bot.s.zoneName}, then left bleeding at 1 HP`);
    const wasAssisted = bot.opts.assist;
    bot.opts.assist = false;
    for (let i = 0; i < 6 && bot.s.precog; i++) {
      bot.s = { ...bot.s, player: { ...bot.s.player, hp: 1, bleedTurns: 5 } };
      bot.act(E.performWait);
    }
    bot.opts.assist = wasAssisted;
    must(!bot.s.gameOver && !bot.s.precog && bot.foreseen === 1, `the death was not walked back: ${said(bot)}`);
    must(bot.s.depth === from && bot.s.turn === anchor.turn && bot.s.rngState === anchor.rngState, `back at T${bot.s.turn} depth ${bot.s.depth}, not T${anchor.turn} depth ${from}`);
    const now = JSON.parse(world(bot.s)) as Record<string, unknown>;
    const then = JSON.parse(world(anchor)) as Record<string, unknown>;
    const odd = [...new Set([...Object.keys(now), ...Object.keys(then)])].filter((k) => JSON.stringify(now[k]) !== JSON.stringify(then[k]));
    must(odd.length === 0, `the world did not come back as it was: ${odd.join(", ")}`);
    must((bot.s.player.abilities.find((a) => a.id === "precognition")?.cooldownLeft ?? 0) > 0, "the vision cost nothing");
    bot.mark("back at the fork, the world as it was, and the vision billed");
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.ratify);
    answerLease(bot, ROUTES.ratify);
    return bot;
  },

  /** A trader robbed by their own hands, then the whole quest from a town that knows a name to blame. */
  heist: () => {
    const bot = fresh();
    const mark = bot.s.enemies.find((e) => e.isMerchant && !E.isTownElder(bot.s, e) && E.canTradeWith(bot.s, e) && e.inventory.length + (e.shopStock?.length ?? 0) > 0);
    must(mark, "no trader in the first town");
    must(bot.bump(mark!.id), "could not get near the trader");
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    const p = bot.s.player;
    const purse = { ...E.createItemFromTemplate({ ...bot.s }, E.ITEM_TEMPLATES.find((t) => t.name === "Bronze Dagger") ?? E.ITEM_TEMPLATES.find((t) => t.kind === "weapon")!), id: "heist-goods" };
    // Staged: the power, a mind that will not hold it off, and one good thing in the trader's own pack.
    bot.s = {
      ...bot.s,
      enemies: bot.s.enemies.map((e) => (e.id === mark!.id ? { ...e, level: 1, attrs: { ...e.attrs, wil: 4 }, inventory: [...e.inventory, purse] } : e)),
      player: {
        ...p, attrs: { ...p.attrs, ego: 30 }, mutations: [...p.mutations, "domination"], mutationRanks: { ...p.mutationRanks, domination: 10 },
        abilities: [...p.abilities, { id: "domination", cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
      },
    };
    for (let i = 0; i < 60 && !bot.s.domination; i++) {
      bot.s = { ...bot.s, player: { ...bot.s.player, abilities: bot.s.player.abilities.map((a) => ({ ...a, cooldownLeft: 0 })) } };
      const now = bot.s.enemies.find((e) => e.id === mark!.id)!;
      if (Math.max(Math.abs(now.x - bot.s.player.x), Math.abs(now.y - bot.s.player.y)) > 3) bot.bump(now.id);
      if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
      const at = bot.s.enemies.find((e) => e.id === mark!.id)!;
      bot.act((s) => E.performUseAbility(s, "domination", at.x, at.y));
    }
    must(bot.s.domination && bot.s.player.id === mark!.id, `no takeover: ${said(bot)}`);
    const guild = bot.s.factionRep.merchants;
    bot.act((s) => E.performDropItem(s, purse.id));
    must(bot.s.groundItems.find((i) => i.id === purse.id)?.stolenFrom === "merchants", "their goods are not marked as stolen");
    bot.act(E.performReleaseDomination);
    must(!bot.s.domination, "never came home");
    must(bot.s.factionRep.merchants === guild - 25, `Water Guild ${guild} -> ${bot.s.factionRep.merchants}, not 25 less`);
    const robbed = bot.s.enemies.find((e) => e.id === mark!.id);
    must(robbed && !E.canTradeWith(bot.s, robbed), "they would still trade");
    must(bot.fetchHere((it) => it.id === purse.id, "the goods"), "the goods could not be picked up");
    must(bot.s.player.inventory.some((i) => i.id === purse.id && i.stolenFrom), "the goods came clean");
    bot.mark(`staged: Domination given; ${mark!.name} robbed themself of a ${purse.name}; Water Guild ${guild} -> ${bot.s.factionRep.merchants}; grudge ${E.getTownGrudgeDays(bot.s)} days`);
    // The hand it was done with goes back: the rest is played as anyone would.
    bot.s = { ...bot.s, player: { ...bot.s.player, attrs: p.attrs, mutations: p.mutations, mutationRanks: p.mutationRanks, abilities: p.abilities } };
    runActOne(bot);
    runActTwo(bot);
    return bot;
  },

  /** Polygel on a full pack and Cloning Draught on the pilgrim: nothing the quest or a Sultan made may come out twice. */
  twins: () => {
    const bot = atPylon();
    bot.act((s) => E.performDismissPylonPrompt(s));
    const count = () => {
      const all = everyItem(bot.s);
      return { quest: all.filter((i) => i.questId || i.id.startsWith("act2-")).length, relic: all.filter((i) => i.sultanIdx !== undefined && !i.isBook).length };
    };
    const before = count();
    const give = (part: Partial<E.TobItem>): E.TobItem => ({ ...E.createItemFromTemplate({ ...bot.s }, E.ITEM_TEMPLATES.find((t) => t.kind === "consumable")!), ...part }) as E.TobItem;
    const gel = give({ id: "odd-gel", name: "Metamorphic Polygel", isMetamorphicPolygel: true });
    const draught = give({ id: "odd-draught", name: "Cloning Draught Phial", isCloningDraught: true });
    const phial = { ...E.createItemFromTemplate({ ...bot.s }, E.ITEM_TEMPLATES.find((t) => t.name === "Phial of Cloning Draught")!), id: "odd-phial" };
    bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, gel, draught, phial] } };
    const size = bot.s.player.inventory.length;
    bot.act((s) => E.performUseOrEquipItem(s, gel.id));
    const made = bot.s.player.inventory.at(-1);
    must(bot.s.player.inventory.length === size && made?.id.startsWith("clone-item"), `the Polygel copied nothing: ${said(bot)}`);
    must(count().quest === before.quest && count().relic === before.relic, "the Polygel copied quest goods or a relic");
    bot.act((s) => E.performUseOrEquipItem(s, draught.id));
    const twins = () => bot.s.enemies.filter((e) => e.name.startsWith("Clone of"));
    const one = twins().length;
    bot.act((s) => E.performPourLiquid(s, "cloning_draught", s.player.x, s.player.y, phial.id));
    const now = count();
    bot.mark(`staged: Polygel copied ${made!.name}; draught and phial raised ${one} and ${twins().length - one} twins; quest goods ${before.quest} -> ${now.quest}, relics ${before.relic} -> ${now.relic}`);
    must(twins().length > 0, `no twin: ${said(bot)}`);
    must(now.quest === before.quest, "a twin carries the quest's own goods");
    must(now.relic === before.relic, "a twin wears a Sultan's one relic");
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.shatter);
    answerLease(bot, ROUTES.shatter);
    return bot;
  },

  /** The Pylon answered by someone else's hands, the parts carried over to them. */
  "pylon-as-ape": () => {
    const bot = atPylon();
    bot.act((s) => E.performDismissPylonPrompt(s));
    takeHost(bot);
    // Staged: quest goods cannot be set down, so the ape is handed them out of the empty body's pack.
    const body = bot.s.domination!.originalBodyId;
    const parts = bot.s.enemies.find((e) => e.id === body)!.inventory.filter((i) => i.id.startsWith("act2-"));
    bot.s = {
      ...bot.s,
      enemies: bot.s.enemies.map((e) => (e.id === body ? { ...e, inventory: e.inventory.filter((i) => !parts.includes(i)) } : e)),
      player: { ...bot.s.player, inventory: [...bot.s.player.inventory, ...parts] },
    };
    resolvePylon(bot, "weir");
    must(bot.s.pylonEnding === "weir", `the Pylon would not hear an ape: ${said(bot)}`);
    bot.act(E.performDismissVictory);
    const level = bot.s.enemies.find((e) => e.id === bot.s.domination?.originalBodyId)?.level;
    bot.act(E.performReleaseDomination);
    must(!bot.s.domination && bot.s.player.name !== "Salvage Ape", "never came home");
    bot.mark(`home in the pilgrim's own body: L${level} -> L${bot.s.player.level}`);
    openCollar(bot, ROUTES.ratify);
    answerLease(bot, ROUTES.ratify);
    return bot;
  },

  /** The Cherub thrown out of the world instead of broken. */
  "cherub-vortexed": () => {
    const bot = fresh();
    const spire = landmark(bot, "spindle_spire");
    bot.goTo({ x: spire.x, y: spire.y, depth: 5 });
    const cherub = () => bot.s.enemies.find((e) => /Chrome Cherub/.test(e.name));
    const id = cherub()?.id;
    must(id, "no Cherub in the Sanctum");
    for (let i = 0; i < 6 && cherub()?.id === id; i++) vortexAt(bot, cherub()!.x, cherub()!.y);
    bot.mark(`staged: Vortex on the Cherub; ${cherub() ? (cherub()!.id === id ? "it held" : "another unfolded") : "none left"}; broken ${Boolean(bot.s.cherubBroken)}`);
    for (let i = 0; i < 12; i++) bot.act(E.performWait);
    breakCherub(bot);
    return bot;
  },

  /** The Cistern-Mind thrown out of the world instead of silenced, then the console asked. */
  "mind-vortexed": () => {
    const bot = atPylon();
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.shatter);
    bot.stairs("down");
    bot.stairs("down");
    bot.stairs("down");
    const mind = () => bot.s.enemies.find((e) => e.bossId === "cistern_mind");
    must(mind(), "no Mind in the sanctum");
    for (let i = 0; i < 3 && mind(); i++) vortexAt(bot, mind()!.x, mind()!.y);
    bot.mark(`staged: Vortex on the Cistern-Mind; ${mind() ? "it held" : "swallowed"}; silenced ${bot.s.sump?.mindSilenced ?? "no"}`);
    must(mind(), "a thrown Vortex is a way past the last boss again");
    for (let i = 0; i < 12; i++) bot.act(E.performWait);
    answerFromHere(bot, "shatter");
    return bot;
  },

  /** The verdict signed by a borrowed ape, for the lease's own party and for the Fugitive. */
  "verdict-as-ape": () => verdictAsApe(false),
  "usurp-as-ape": () => verdictAsApe(true),

  /** The Sump entered without a blow at its people: night, a lit plug, water, a hand on the valve, and the console. */
  "sump-gently": () => {
    // Someone with the tongue for clearance and the ear for the console.
    const bot = atPylon(false, "mind_scribe");
    resolvePylon(bot, "weir");
    openCollar(bot, { ...ROUTES.console, polite: true });
    bot.mark(`collar: cleared ${Boolean(bot.s.sump?.cleared)}, auditors still at peace ${bot.s.enemies.filter((e) => e.auditTruce && !e.provoked).length}`);
    answerLease(bot, { ...ROUTES.console, polite: true });
    must(bot.s.sump?.mindSilenced === "override", `the Mind was ${bot.s.sump?.mindSilenced}, not overridden`);
    return bot;
  },
};

function answerFromHere(bot: Pilgrim, verdict: "ratify" | "shatter" | "usurp"): void {
  const { w } = E.getMapDims(bot.s);
  if (bot.s.enemies.some((e) => e.bossId === "cistern_mind")) bot.hunt((e) => e.bossId === "cistern_mind", () => !bot.s.enemies.some((e) => e.bossId === "cistern_mind"), 3000);
  const at = bot.s.tiles.findIndex((t) => t.feature === "verdict_console");
  const c = { x: at % w, y: Math.floor(at / w) };
  bot.explore(() => bot.s.explored[at] === 1, 3000);
  AROUND.some(([dx, dy]) => bot.walkTo(c.x + dx, c.y + dy));
  bot.act((s) => E.performMoveOrAttack(s, c.x - s.player.x, c.y - s.player.y));
  must(bot.s.verdictPromptOpen, `the console stays shut: ${said(bot)}`);
  bot.act((s) => E.performResolveVerdict(s, verdict));
  must(bot.s.sump?.verdict === verdict && (bot.quest("act3")?.progress ?? 0) >= ACT3_STEP.VERDICT, `no verdict: ${said(bot)}`);
  bot.act(E.performDismissVerdictCard);
  bot.mark(`verdict: ${verdict}`);
}

function verdictAsApe(fugitive: boolean): Pilgrim {
  const bot = atPylon(fugitive);
  const r = fugitive ? ROUTES.usurp : ROUTES.ratify;
  resolvePylon(bot, r.ending);
  openCollar(bot, r);
  for (let i = 0; i < 3; i++) bot.stairs("down");
  bot.hunt((e) => e.bossId === "cistern_mind", () => !bot.s.enemies.some((e) => e.bossId === "cistern_mind"), 3000);
  bot.act(E.performWait);
  must(bot.s.sump?.mindSilenced, "the Mind still speaks");
  takeHost(bot);
  bot.s = { ...bot.s, verdictPromptOpen: true };
  bot.act((s) => E.performResolveVerdict(s, r.verdict));
  must(bot.s.sump?.verdict === r.verdict, `the lease would not take an ape's mark: ${said(bot)}`);
  bot.act(E.performDismissVerdictCard);
  if (bot.s.domination) bot.act(E.performReleaseDomination);
  must(!bot.s.domination, "never came home");
  const mark = bot.s.player.bodyParts.find((b) => b.equipped?.bound)?.equipped?.bound;
  bot.mark(`verdict ${r.verdict} signed by an ape${fugitive ? `; the pilgrim's own mark is now "${mark}"` : ""}; back in the pilgrim's body at L${bot.s.player.level}`);
  if (fugitive) must(mark === "seal", "the seal went to the ape");
  bot.leaveToOverworld();
  return bot;
}

if (process.argv[1]?.endsWith("playtest-tob-oddroutes.ts")) {
  for (const [name, play] of Object.entries(ODD)) {
    if (route !== "all" && route !== name) continue;
    let bot: Pilgrim | null = null;
    let outcome = "complete";
    // The route builds its own pilgrim; the last one made is the one to report on.
    const made: Pilgrim[] = [];
    const mark = Pilgrim.prototype.mark;
    Pilgrim.prototype.mark = function (this: Pilgrim, what: string) {
      if (!made.includes(this)) made.push(this);
      mark.call(this, what);
    };
    try {
      bot = play();
    } catch (err) {
      outcome = err instanceof PilgrimDied ? `DIED: ${err.message}` : err instanceof PilgrimStuck ? `STUCK: ${err.message}` : `ERROR: ${(err as Error).stack}`;
    }
    Pilgrim.prototype.mark = mark;
    bot ??= made.at(-1) ?? null;
    console.log(`\n=== ${name} (${seed}${honest ? ", honest" : ""}) ===`);
    console.log(bot ? summarize(bot, outcome).split("\n").filter((l) => !l.includes("road trouble") && !l.includes("equipped")).join("\n") : `outcome: ${outcome}`);
  }
}
