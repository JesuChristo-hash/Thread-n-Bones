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
import { TURNS_PER_DAY } from "../src/utils/tob/tobTime";
import { ACT2_STEP } from "../src/utils/tob/tobQuests";
import { ACT3_STEP } from "../src/utils/tob/tobSump";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { resolvePlayMode, resolvePylon, runActOne, runActTwo, runToPylon, summarize } from "./playtest-tob-questline";
import { ROUTES, answerLease, openCollar } from "./playtest-tob-act3";

const honest = process.argv.includes("honest");
const playMode = resolvePlayMode(process.argv.slice(2));
const [route = "all", seed = "ODD-1"] = process.argv.slice(2).filter((a) => a !== "honest" && !a.includes("="));
const AROUND = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const;

const fresh = (extra: Partial<E.CharacterBuildConfig> = {}) =>
  new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode, ...extra }), { assist: !honest });

/** A pilgrim standing at the open Pylon prompt, Acts I and II behind them. */
function atPylon(fugitive = false, preset?: string): Pilgrim {
  const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/odd-${seed}-${fugitive ? "fugitive" : "plain"}${preset ? `-${preset}` : ""}-${honest}-${playMode}.json`;
  if (file && existsSync(file)) return new Pilgrim(E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8")))!, { assist: !honest });
  const bot = fresh({ ...E.CHARACTER_PRESETS.find((p) => p.id === preset)?.build, playMode, fugitive });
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
    // A thief learns the way out first.
    bot.explore(() => bot.findTile((t, i) => t.kind === "stairs_down" && bot.s.explored[i] === 1) >= 0, 800);
    must(bot.findTile((t, i) => t.kind === "stairs_down" && bot.s.explored[i] === 1) >= 0, "never saw the stairs");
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
    // Step the trader off their post before dropping so they do not walk back onto the loot once calmed.
    const post = { x: bot.s.player.x, y: bot.s.player.y };
    const dropAt = openBeside(bot, post.x, post.y);
    if (dropAt) bot.act((s) => E.performMoveOrAttack(s, dropAt.x - s.player.x, dropAt.y - s.player.y));
    bot.act((s) => E.performDropItem(s, purse.id));
    must(bot.s.groundItems.find((i) => i.id === purse.id)?.stolenFrom === "merchants", "their goods are not marked as stolen");
    const stepOff = !bot.s.enemies.some((e) => e.x === post.x && e.y === post.y) ? post : openBeside(bot, bot.s.player.x, bot.s.player.y);
    if (stepOff) bot.act((s) => E.performMoveOrAttack(s, stepOff.x - s.player.x, stepOff.y - s.player.y));
    bot.act(E.performReleaseDomination);
    must(!bot.s.domination, "never came home");
    must(bot.s.factionRep.merchants === guild - 25, `Water Guild ${guild} -> ${bot.s.factionRep.merchants}, not 25 less`);
    const robbed = bot.s.enemies.find((e) => e.id === mark!.id);
    must(robbed && !E.canTradeWith(bot.s, robbed), "they would still trade");
    // Talk down the robbed trader before walking over to the loot so we do not escalate into murder and wake the Warden.
    if (E.canTalkDown(bot.s, robbed!)) {
      bot.act((s) => E.performTalkDown(s, mark!.id));
      const afterTalk = bot.s.enemies.find((e) => e.id === mark!.id);
      must(afterTalk?.talkDownTried, "performTalkDown did not mark talkDownTried");
      bot.mark(`talk-down tried on ${mark!.name}: provoked=${Boolean(afterTalk?.provoked)}`);
      if (afterTalk?.provoked) {
        // Not a fight worth having: down the stairs at the same pace as they come, and out of town until it cools.
        const began = bot.s.turn;
        const seen = () => bot.s.enemies.find((e) => e.id === mark!.id);
        for (let i = 0; i < 80 && bot.local && bot.s.depth === 0 && !bot.s.gameOver; i++) {
          const { w } = E.getMapDims(bot.s);
          const down = bot.s.tiles.findIndex((t) => t.kind === "stairs_down");
          const at = bot.s.player;
          if (at.y * w + at.x === down) bot.act((s) => E.performStairs(s, "down"));
          else {
            const next = E.getClickWalkPath(bot.s, down % w, Math.floor(down / w)).find((c) => c.x !== at.x || c.y !== at.y);
            bot.act((s) => (next ? E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y) : E.performWait(s)));
          }
        }
        must(!bot.s.gameOver && bot.s.depth === 1, "could not walk away from an angry trader");
        for (let i = 0; i < 400 && bot.s.turn - began < (E.PERSONAL_GRUDGE_DAYS + (E.getTownGrudgeDays(bot.s) ?? 0)) * TURNS_PER_DAY; i++) {
          bot.fight();
          bot.keepWatered();
          bot.keepFed();
          const before = bot.s.turn;
          bot.act((s) => E.performRest(s, { kind: "turns", turns: 200 }));
          if (bot.s.turn === before) bot.act(E.performWait);
        }
        bot.stairs("up");
        must(seen(), "the trader is gone");
        bot.mark(`${Math.round(bot.s.turn - began)} turns away: provoked=${Boolean(seen()?.provoked)}`);
        must(!seen()!.provoked, "the grudge never cooled");
      }
    }
    const loot = bot.s.groundItems.find((it) => it.id === purse.id);
    must(loot && bot.walkTo(loot.x!, loot.y!), "could not walk to the goods");
    for (let k = 0; k < 8 && !bot.s.player.inventory.some((i) => i.id === purse.id); k++) bot.act(E.performPickup);
    must(bot.s.player.inventory.some((i) => i.id === purse.id), "the goods could not be picked up");
    must(bot.s.player.inventory.some((i) => i.id === purse.id && i.stolenFrom), "the goods came clean");
    bot.mark(`staged: Domination given; ${mark!.name} robbed themself of a ${purse.name}; Water Guild ${guild} -> ${bot.s.factionRep.merchants}; grudge ${E.getTownGrudgeDays(bot.s)} days`);
    // Sell the stolen purse to a town fence in another town via performFenceStolenGoods.
    const homeTown = { x: bot.s.owX, y: bot.s.owY };
    const otherTown = bot.s.overworld
      .filter((t) => t.biome === "settlement" && !(t.x === homeTown.x && t.y === homeTown.y))
      .sort((a, b) => Math.hypot(a.x - homeTown.x, a.y - homeTown.y) - Math.hypot(b.x - homeTown.x, b.y - homeTown.y))[0];
    bot.s = { ...bot.s, factionRep: { ...bot.s.factionRep, merchants: Math.max(bot.s.factionRep.merchants, 10) } };
    bot.goTo({ x: otherTown.x, y: otherTown.y });
    const fence = E.getTownFence(bot.s);
    if (fence) {
      const offer = E.getStolenGoodsOffer(bot.s, fence);
      must(offer && offer.items.some((it) => it.id === purse.id), "fence did not offer to buy stolen purse");
      const dr0 = bot.s.player.waterDrams;
      bot.act((s) => E.performFenceStolenGoods(s, fence.id));
      must(!bot.s.player.inventory.some((it) => it.id === purse.id), "fenced purse still in pack");
      must(bot.s.player.waterDrams === dr0 + offer!.drams, `fence paid ${bot.s.player.waterDrams - dr0}, expected ${offer!.drams}`);
      bot.mark(`fenced ${purse.name} to ${fence.name} in ${otherTown.name} for +${offer!.drams} dr`);
    }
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

  /** Post-Usurp machine orders: order a ledger-sworn machine to follow, take it across stairs + overworld, verify single copy. */
  "usurp-orders": () => {
    const bot = atPylon(true);
    resolvePylon(bot, "breach");
    openCollar(bot, ROUTES.usurp);
    answerLease(bot, ROUTES.usurp);
    must(bot.s.sump?.verdict === "usurp", "not under Usurp verdict");
    let foundNpc = bot.s.enemies.find((e) => E.getMachineOrderRefusal(bot.s, e) === null);
    if (!foundNpc) {
      const donor = E.createInitialTobState("ODD-ROBOT").enemies.find((e) => e.faction === "robots") ?? E.createInitialTobState("ODD-ROBOT").enemies[0];
      const spot = openBeside(bot, bot.s.player.x, bot.s.player.y)!;
      foundNpc = {
        ...structuredClone(donor),
        id: "odd-ordered-drone",
        name: "Ledger Drone",
        faction: "robots",
        aiRole: "melee",
        isFollower: false,
        isBoss: false,
        isGuardian: false,
        isMerchant: false,
        ledgerSworn: true,
        provoked: false,
        x: spot.x,
        y: spot.y,
        hp: 60,
        maxHp: 60,
      };
      bot.s = { ...bot.s, enemies: [...bot.s.enemies, foundNpc] };
      bot.mark("staged: Ledger Drone placed beside pilgrim for performOrderMachine");
    }
    const botNpc: E.TobActor = foundNpc;
    const targetId = botNpc.id;
    must(E.getMachineOrderRefusal(bot.s, botNpc) === null, `cannot order ${botNpc.name}: ${E.getMachineOrderRefusal(bot.s, botNpc)}`);
    bot.act((s) => E.performOrderMachine(s, targetId));
    const ordered = bot.s.enemies.find((e) => e.id === targetId);
    must(ordered?.isFollower && ordered.faction === "player", `machine did not fall in: ${said(bot)}`);
    bot.stairs("down");
    must(bot.s.enemies.filter((e) => e.id === targetId).length === 1, "ordered machine lost or duplicated on stairs");
    bot.leaveToOverworld();
    must((bot.s.retinue ?? []).filter((e) => e.id === targetId).length === 1, "ordered machine lost or duplicated on overworld");
    bot.mark(`ordered ${ordered!.name} across stairs and overworld cleanly`);
    return bot;
  },

  /** Spray-a-Brain wakes an adjacent wall/furniture; Metamorphosis crosses a stratum + reload and reverts cleanly. */
  "spray-meta-transit": () => {
    const bot = fresh();
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y, depth: 1 });
    const sprayTpl = E.ITEM_TEMPLATES.find((t) => t.isSprayABrain);
    const spray: E.TobItem = sprayTpl
      ? E.createItemFromTemplate({ ...bot.s }, sprayTpl)
      : {
          id: "odd-spray",
          name: "Spray-a-Brain",
          kind: "consumable",
          glyph: "!",
          color: "#f472b6",
          valueDrams: 90,
          weight: 1,
          isSprayABrain: true,
          description: "Test Spray-a-Brain.",
        };
    bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, spray] } };
    const { w, h } = E.getMapDims(bot.s);
    let sprayed = false;
    for (let i = 0; i < bot.s.tiles.length && !sprayed; i++) {
      const t = bot.s.tiles[i];
      const x = i % w;
      const y = Math.floor(i / w);
      if (x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2) continue;
      if (t.kind !== "wall" && t.kind !== "furniture") continue;
      const stand = openBeside(bot, x, y);
      if (!stand) continue;
      const testState = { ...bot.s, player: { ...bot.s.player, x: stand.x, y: stand.y } };
      const after = E.performSprayABrain(testState, spray.id, x - stand.x, y - stand.y);
      if (after.enemies.length > testState.enemies.length) {
        bot.s = after;
        sprayed = true;
      }
    }
    must(sprayed, `Spray-a-Brain woke nothing: ${said(bot)}`);
    bot.mark("staged: Spray-a-Brain given; adjacent tile woken as independent sentient actor");

    // Metamorphosis across a stratum + reload, then revert.
    const origName = bot.s.player.name;
    const origParts = bot.s.player.bodyParts.length;
    const origStr = bot.s.player.attrs.str;
    const p = bot.s.player;
    const foe = bot.s.enemies.find((e) => !e.isBoss && !e.isFollower && e.hp > 0);
    const metaSpot = openBeside(bot, p.x, p.y)!;
    const targetFoe = foe ?? {
      ...structuredClone(E.createInitialTobState("ODD-META").enemies[0]),
      id: "odd-meta-foe",
      name: "Salt Stalker",
      faction: "beasts",
      x: metaSpot.x,
      y: metaSpot.y,
      hp: 50,
      maxHp: 50,
      level: 2,
    };
    bot.s = {
      ...bot.s,
      enemies: foe ? bot.s.enemies : [...bot.s.enemies, targetFoe],
      visible: bot.s.visible.map(() => 1) as Uint8Array<ArrayBuffer>,
      player: {
        ...p,
        mutations: p.mutations.includes("metamorphosis") ? p.mutations : [...p.mutations, "metamorphosis"],
        abilities: p.abilities.some((a) => a.id === "metamorphosis")
          ? p.abilities.map((a) => (a.id === "metamorphosis" ? { ...a, cooldownLeft: 0 } : a))
          : [...p.abilities, { id: "metamorphosis", cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
      },
    };
    const nowFoe = bot.s.enemies.find((e) => e.id === targetFoe.id)!;
    bot.act((s) => E.performUseAbility(s, "metamorphosis", nowFoe.x, nowFoe.y));
    must(bot.s.player.metamorphosis, `metamorphosis did not activate: ${said(bot)}`);
    bot.stairs("down");
    bot.fuzzReload();
    must(bot.s.player.metamorphosis, "metamorphosis lost across stairs/reload");
    bot.act(E.performEndMetamorphosis);
    must(!bot.s.player.metamorphosis, "performEndMetamorphosis did not clear form");
    must(bot.s.player.name === origName, `name mismatch after revert: ${bot.s.player.name}`);
    must(bot.s.player.bodyParts.length === origParts, `bodyParts mismatch after revert: ${bot.s.player.bodyParts.length} vs ${origParts}`);
    must(bot.s.player.attrs.str === origStr, `STR mismatch after revert: ${bot.s.player.attrs.str} vs ${origStr}`);
    bot.mark(`metamorphosis survived stratum descent + reload and reverted cleanly to ${origName}`);
    return bot;
  },

  /** Compact combat-verb drill: Stance, Sprint, Charge, Juke, Disarm, and Close Door. */
  "combat-verbs": () => {
    const bot = fresh();
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y, depth: 0 });
    // Cycle stance (Warden starts with long_blade_stance).
    const stanceBefore = bot.s.player.stance;
    bot.act(E.performCycleStance);
    must(bot.s.player.stance !== stanceBefore, "performCycleStance did not change stance");

    // Sprint toggle.
    bot.act(E.performToggleSprint);
    must((bot.s.player.sprintTurns ?? 0) > 0, "performToggleSprint did not activate sprint");

    // Close an adjacent open door (open one first if needed, then close it).
    const { w, h } = E.getMapDims(bot.s);
    const doorIdx = bot.s.tiles.findIndex((t, i) => {
      const x = i % w;
      const y = Math.floor(i / w);
      return x > 1 && y > 1 && x < w - 2 && y < h - 2 && (t.kind === "door" || t.openDoor);
    });
    must(doorIdx >= 0, "no door found in town for performCloseDoor");
    const dx = doorIdx % w;
    const dy = Math.floor(doorIdx / w);
    const dStand = openBeside(bot, dx, dy)!;
    bot.s = {
      ...bot.s,
      tiles: bot.s.tiles.map((t, i) => (i === doorIdx ? { ...t, kind: "floor", openDoor: true } : t)),
      player: { ...bot.s.player, x: dStand.x, y: dStand.y },
    };
    bot.act(E.performCloseDoor);
    must(bot.s.tiles[doorIdx].kind === "door", `performCloseDoor did not shut door: ${said(bot)}`);

    // Charge, Juke, Disarm on Stratum -1.
    bot.stairs("down");
    const p = bot.s.player;
    const { w: dw, h: dh } = E.getMapDims(bot.s);
    // Clear a 7x3 straight open strip around pilgrim for deterministic Charge/Juke/Disarm drill.
    const cx = Math.max(4, Math.min(dw - 6, p.x));
    const cy = Math.max(4, Math.min(dh - 4, p.y));
    const tiles = bot.s.tiles.slice();
    for (let yy = cy - 1; yy <= cy + 1; yy++)
      for (let xx = cx - 1; xx <= cx + 5; xx++)
        tiles[yy * dw + xx] = { kind: "floor", glyphVariant: 0, liquid: null };
    const foeTpl = E.createInitialTobState("ODD-DRILL").enemies.find((e) => !e.isMerchant && !e.isBoss) ?? bot.s.enemies[0];
    const foe: E.TobActor = {
      ...structuredClone(foeTpl),
      id: "odd-drill-foe",
      name: "Drill Marauder",
      faction: "beasts",
      isFollower: false,
      isMerchant: false,
      isBoss: false,
      isGuardian: false,
      x: cx + 3,
      y: cy,
      hp: 80,
      maxHp: 80,
      level: 2,
    };
    bot.s = {
      ...bot.s,
      tiles,
      enemies: [...bot.s.enemies.filter((e) => Math.abs(e.x - cx) > 5 || Math.abs(e.y - cy) > 3), foe],
      player: { ...bot.s.player, x: cx, y: cy, combatCooldowns: {} },
    };
    bot.act((s) => E.performCharge(s, cx + 3, cy));
    must((bot.s.player.combatCooldowns?.charge ?? 0) > 0, `performCharge did not fire: ${said(bot)}`);

    const jukeTurn = bot.s.turn;
    const jukePos = { x: bot.s.player.x, y: bot.s.player.y };
    bot.act((s) => E.performJuke(s, 0, -1));
    must((bot.s.player.combatCooldowns?.juke ?? 0) > 0, `performJuke did not fire: ${said(bot)}`);
    must(bot.s.turn === jukeTurn, "performJuke should be a free action");
    must(bot.s.player.y === jukePos.y - 1, "performJuke did not move player");

    // Step adjacent to the drill foe and Disarm.
    const liveFoe = bot.s.enemies.find((e) => e.id === foe.id);
    if (liveFoe) {
      bot.s = { ...bot.s, player: { ...bot.s.player, x: liveFoe.x - 1, y: liveFoe.y } };
      bot.act((s) => E.performDisarm(s, liveFoe.x, liveFoe.y));
      must((bot.s.player.combatCooldowns?.disarm ?? 0) > 0, `performDisarm did not fire: ${said(bot)}`);
    }
    bot.mark("stance, sprint, close door, charge, juke, and disarm verified");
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
