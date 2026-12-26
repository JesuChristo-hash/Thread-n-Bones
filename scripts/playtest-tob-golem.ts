/**
 * Tob's Golem driven by the engine-level pilgrim: raised, boarded, taken through zones, strata and fights, left, lost.
 *
 * After every action the hangar is checked: one Golem and never two (the zone cache and the overworld retinue
 * included), and the pilgrim always somewhere: at the controls or on their own feet, in one place only.
 *
 * Nothing in the game offers the assembly or the hatch yet, so the bot calls for them by name; the forty drams are
 * handed over when the pilgrim has not got them, and labelled. Everything between is played.
 * Run: npx tsx scripts/playtest-tob-golem.ts [scenario|all] [seed] [honest]
 * Scenarios: road, felled, sump. PILGRIM_SNAP=dir keeps the moment at the Pylon for the last one.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import type { GolemSpec } from "../src/utils/tob/tobGolem";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { runActTwo, runActOne, runToPylon, resolvePylon, summarize } from "./playtest-tob-questline";
import { ROUTES, answerLease, openCollar } from "./playtest-tob-act3";

const honest = process.argv.includes("honest");
const [scenario = "all", seed = "HATCH-1"] = process.argv.slice(2).filter((a) => a !== "honest");
const must = (ok: unknown, why: string) => {
  if (!ok) throw new PilgrimStuck(why);
};
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const said = (bot: Pilgrim, n = 2) => bot.s.logs.slice(-n).map((l) => l.text).join(" | ");
const piloting = (s: E.TobGameState) => Boolean(s.domination?.golemPilot);
const golemsIn = (list: E.TobActor[] | undefined) => (list ?? []).filter((e) => E.isGolemActor(e)).length;

/** What must hold of the Golem and the pilgrim after any action whatever. */
function watchHangar(now: E.TobGameState, before: E.TobGameState): string | null {
  if (!now.golemBuilt || now.gameOver) return null;
  const cached = Object.values(now.zoneCache).reduce((n, z) => n + golemsIn(z.enemies), 0);
  if (cached > 0) return "the Golem was left behind in a cached zone";
  const roster = now.viewMode === "local" ? now.enemies : now.retinue ?? [];
  const golems = golemsIn(roster) + (E.isGolemActor(now.player) ? 1 : 0);
  if (golems > 1) return `${golems} Golems at once`;
  const had = golemsIn(before.viewMode === "local" ? before.enemies : before.retinue) + (E.isGolemActor(before.player) ? 1 : 0);
  if (golems === 0 && had > 0 && (before.viewMode !== now.viewMode || before.zoneName !== now.zoneName)) return "the Golem was lost on the way out of the map";
  if (piloting(before) && !piloting(now) && process.env.PILGRIM_LOG) {
    const seen = new Set(before.logs.map((l) => l.id));
    console.log(`hatch open at T${now.turn} ${now.zoneName}, golem hp before ${before.player.hp}/${before.player.maxHp}: ${now.logs.filter((l) => !seen.has(l.id)).map((l) => l.text).join(" | ")}`);
  }
  const pilgrims = [now.player, ...roster, ...(now.domination?.cockpit ? [now.domination.cockpit] : [])].filter((e) => e.id === "player").length;
  if (pilgrims !== 1) return `${pilgrims} pilgrims at once`;
  if (E.isGolemActor(now.player) !== piloting(now)) return `the ${now.player.name} is at the controls, but the hatch says ${piloting(now) ? "shut" : "open"}`;
  if (piloting(now) && E.getPilotBody(now).id !== "player") return "nobody is in the cockpit";
  if (piloting(now) && piloting(before) && now.domination!.cockpit!.hp < before.domination!.cockpit!.hp) return "something reached the pilgrim through a shut hatch";
  if (piloting(before) && !piloting(now) && golems > 0 && !/unseal the Golem hatch/.test(now.logs.map((l) => l.text).slice(-8).join())) return `thrown out of a Golem that still stands: ${now.logs.slice(-4).map((l) => l.text).join(" | ")}`;
  return null;
}

const load = (s: E.TobGameState) => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;

/** Saves, loads and carries on from the loaded run. */
function reload(bot: Pilgrim): void {
  const then = bot.s;
  bot.s = load(then);
  must(piloting(bot.s) === piloting(then), "the hatch did not survive a reload");
  must(golemsIn(bot.s.enemies) === golemsIn(then.enemies), "the Golem did not survive a reload");
  must(E.getPilotBody(bot.s).inventory.length === E.getPilotBody(then).inventory.length, "the pilgrim's pack did not survive a reload");
}

function raise(bot: Pilgrim, spec: GolemSpec): void {
  const had = bot.s.player.waterDrams;
  if (had < E.GOLEM_MIN_DRAMS) {
    bot.act((s) => E.performAssembleGolem(s, spec));
    must(!bot.s.golemBuilt, `a Golem raised on ${had} drams`);
    bot.s = { ...bot.s, player: { ...bot.s.player, waterDrams: E.GOLEM_MIN_DRAMS + 20 } };
    bot.mark(`staged: refused at ${had} drams, then handed ${E.GOLEM_MIN_DRAMS + 20}`);
  }
  bot.act((s) => E.performAssembleGolem(s, spec));
  const g = bot.s.enemies.find((e) => E.isGolemActor(e));
  must(g, `no Golem: ${said(bot, 1)}`);
  bot.mark(`${g!.name} raised (${g!.maxHp} HP, AV ${g!.baseAV}) for ${E.GOLEM_MIN_DRAMS} drams`);
}

/** To the hatch and in. From out of reach it must refuse. */
function board(bot: Pilgrim): void {
  const golem = () => bot.s.enemies.find((e) => E.isGolemActor(e));
  for (let i = 0; i < 120 && !piloting(bot.s); i++) {
    const g = golem();
    must(g, "no Golem to board");
    if (bot.hostileInSight()) bot.fight();
    const near = golem();
    must(near, "the Golem fell before it could be boarded");
    if (cheb(near!, bot.s.player) > 1) {
      if (i === 0) {
        bot.act(E.performBoardGolem);
        must(!piloting(bot.s), "boarded from out of reach");
      }
      const { w } = E.getMapDims(bot.s);
      const spot = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: near!.x + dx, y: near!.y + dy })))
        .filter((c) => E.isWalkableTile(bot.s.tiles[c.y * w + c.x]?.kind) && !bot.s.enemies.some((e) => e.x === c.x && e.y === c.y))
        .sort((a, b) => cheb(a, bot.s.player) - cheb(b, bot.s.player))[0];
      if (!spot || !bot.walkTo(spot.x, spot.y, 60)) bot.act(E.performWait);
      continue;
    }
    const pack = bot.s.player.inventory.length;
    const drams = bot.s.player.waterDrams;
    bot.act(E.performBoardGolem);
    must(piloting(bot.s), `the hatch would not open: ${said(bot, 1)}`);
    must(bot.s.domination!.cockpit!.inventory.length === pack, "the pack did not come aboard with its owner");
    must(bot.s.player.waterDrams >= drams, "the water stayed outside");
  }
  must(piloting(bot.s), "never reached the hatch");
}

function climbOut(bot: Pilgrim): void {
  const drams = bot.s.player.waterDrams;
  const at = { x: bot.s.player.x, y: bot.s.player.y };
  bot.act(E.performExitGolem);
  must(!piloting(bot.s) && bot.s.player.id === "player", `the hatch would not open: ${said(bot, 1)}`);
  must(bot.s.player.waterDrams >= drams, "the water stayed aboard");
  if (bot.s.viewMode === "local") must(cheb(at, bot.s.player) <= 5, "the pilgrim got out somewhere else");
}

/** Everything the pilgrim owns, on them or under their feet, worth not losing. */
const kit = (a: E.TobActor) => [...a.inventory, ...a.bodyParts.flatMap((b) => (b.equipped ? [b.equipped] : []))].map((i) => i.id);

const PLAY: Record<string, () => Pilgrim> = {
  /** Act I at the controls from the first town: the names, the elder, the Cherub, and home on foot. */
  road: () => {
    const bot = new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }), { assist: !honest, watch: watchHangar });
    raise(bot, { frame: "quadruped", catalyst: "water", trophy: "servo", armament: "hammer" });
    bot.act((s) => E.performAssembleGolem(s, { frame: "insect", catalyst: "oil", trophy: "fangs", armament: "blade" }));
    must(golemsIn(bot.s.enemies) === 1, "a second Golem was raised");
    board(bot);
    const xp = bot.s.domination!.cockpit!.xp;
    const level = bot.s.domination!.cockpit!.level;
    const owned = kit(bot.s.domination!.cockpit!);
    // One stratum down, over the road and into another zone, a reload at each: then out, and the Golem follows.
    const home = { x: bot.s.owX, y: bot.s.owY };
    const wild = bot.s.overworld.filter((t) => t.biome !== "settlement" && !t.landmarkId && t.biome !== "ocean" as never)
      .sort((a, b) => cheb(a, home) - cheb(b, home))[0];
    bot.goTo({ x: wild.x, y: wild.y, depth: 2 });
    reload(bot);
    bot.explore(() => false, 1500);
    bot.mark(`${bot.s.zoneName} walked at the controls`);
    must(piloting(bot.s), `thrown out of the cockpit: ${said(bot, 3)}`);
    bot.leaveToOverworld();
    reload(bot);
    climbOut(bot);
    bot.mark(`out on the road; L${level} -> L${bot.s.player.level}`);
    must(bot.s.player.level > level || bot.s.player.xp > xp, "nothing learned at the controls came home");
    must(owned.every((id) => kit(bot.s.player).includes(id)), "something of the pilgrim's was lost in the cockpit");
    runActOne(bot);
    // Back in for the deep work, if it lived through the walk.
    if (golemsIn(bot.s.viewMode === "local" ? bot.s.enemies : bot.s.retinue) > 0) {
      bot.mark("the Golem walked all of Act I behind the pilgrim");
      if (bot.s.viewMode !== "local") bot.act(E.performEnterHere);
      board(bot);
      bot.goTo({ x: wild.x, y: wild.y });
      climbOut(bot);
    } else bot.mark("the Golem was lost on the way through Act I");
    runActTwo(bot);
    return bot;
  },

  /** Struck down with the pilgrim inside: they are thrown clear, alive, with everything they own, and no second one is raised. */
  felled: () => {
    const bot = new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }), { assist: false, watch: watchHangar });
    raise(bot, { frame: "insect", catalyst: "oil", trophy: "carapace", armament: "blade" });
    board(bot);
    const owned = kit(bot.s.domination!.cockpit!);
    const hp = bot.s.domination!.cockpit!.hp;
    const drams = bot.s.player.waterDrams;
    const at = { x: bot.s.player.x, y: bot.s.player.y };
    // Staged: it is left with one hit point and bleeding; the death is the game's own business.
    bot.s = { ...bot.s, player: { ...bot.s.player, hp: 1, bleedTurns: 5 } };
    for (let i = 0; i < 12 && piloting(bot.s); i++) bot.act(E.performWait);
    must(!piloting(bot.s), "it would not fall");
    must(bot.s.player.id === "player" && bot.s.player.hp > 0, "the pilgrim went with it");
    must(golemsIn(bot.s.enemies) === 0, "the wreck still walks");
    must(cheb(at, bot.s.player) <= 1, "the pilgrim landed somewhere else");
    must(bot.s.player.waterDrams >= drams - 1, "the water went with it");
    must(owned.every((id) => kit(bot.s.player).includes(id)), "something of the pilgrim's went with it");
    bot.mark(`staged: the Golem bleeding at 1 HP; it falls, the pilgrim is thrown clear at ${bot.s.player.hp}/${hp} HP`);
    bot.act((s) => E.performAssembleGolem(s, { frame: "construct", catalyst: "water", trophy: "servo", armament: "hammer" }));
    must(golemsIn(bot.s.enemies) === 0, "another one was raised");
    bot.act(E.performBoardGolem);
    must(!piloting(bot.s), "boarded a Golem that is not there");
    reload(bot);
    bot.leaveToOverworld();
    bot.mark("and the road goes on");
    return bot;
  },

  /** The last act from the cockpit: out for the seals and the console, which want the pilgrim's own hands and pack. */
  sump: () => {
    const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/golem-${seed}-${honest}.json`;
    const opts = { assist: !honest, watch: watchHangar };
    let bot: Pilgrim;
    if (file && existsSync(file)) bot = new Pilgrim(E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8")))!, opts);
    else {
      bot = new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }), opts);
      runToPylon(bot);
      if (file) writeFileSync(file, JSON.stringify(E.serializeTobPayload(bot.s).payload));
    }
    bot.act(E.performDismissPylonPrompt);
    raise(bot, { frame: "construct", catalyst: "acid", trophy: "servo", armament: "emitter" });
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.shatter);
    board(bot);
    for (let i = 0; i < 2; i++) {
      bot.stairs("down");
      bot.mark(`${bot.s.zoneName}, at the controls (hp ${bot.s.player.hp}/${bot.s.player.maxHp})`);
    }
    reload(bot);
    bot.stairs("down");
    const mind = () => bot.s.enemies.some((e) => e.bossId === "cistern_mind");
    must(mind(), "no Mind in the sanctum");
    const from = bot.s.turn;
    bot.hunt((e) => e.bossId === "cistern_mind", () => !mind(), 3000);
    bot.act(E.performWait);
    must(bot.s.sump?.mindSilenced, `the Mind still speaks: ${said(bot, 3)}`);
    bot.mark(`the Mind silenced in ${bot.s.turn - from} turns, ${piloting(bot.s) ? "from the cockpit" : "on foot, the Golem lost"}`);
    if (piloting(bot.s)) climbOut(bot);
    // answerLease starts at the collar, so the pilgrim walks back up to it and signs on foot.
    for (let i = 0; i < 3; i++) bot.stairs("up");
    answerLease(bot, ROUTES.shatter);
    return bot;
  },
};

if (process.argv[1]?.endsWith("playtest-tob-golem.ts")) {
  if (scenario !== "all" && !PLAY[scenario]) throw new Error(`no scenario "${scenario}": ${Object.keys(PLAY).join(", ")}`);
  for (const [name, play] of Object.entries(PLAY)) {
    if (scenario !== "all" && scenario !== name) continue;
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
