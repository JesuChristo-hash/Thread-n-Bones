/**
 * Tob's Golem driven by the engine-level pilgrim: raised, boarded, taken through zones, strata and fights, left, lost.
 *
 * After every action the hangar is checked: one Golem and never two (the zone cache and the overworld retinue
 * included), and the pilgrim always somewhere: at the controls or on their own feet, in one place only.
 *
 * It is raised at the Ascension Pylon after Act II, out of what the pilgrim carries there. What a run did not bring
 * (a body for its heart, a spare weapon) is handed over and labelled; everything else is played.
 * Run: npx tsx scripts/playtest-tob-golem.ts [scenario|all] [seed] [honest]
 * Scenarios: road, felled, sump, follow (the Sump with the Golem at heel and nobody in it). PILGRIM_SNAP=dir keeps the
 * moment at the Pylon, where all of them start. GOLEM=frame,catalyst (say construct,lava) asks for a recipe; a
 * catalyst the pilgrim has not got is handed over, and labelled.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import type { LiquidKind } from "../src/utils/tob/tobLiquids";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { runToPylon, resolvePylon, summarize } from "./playtest-tob-questline";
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

/** The moment at the Pylon, its question up: played once a seed, and kept if asked. */
function atPylon(): Pilgrim {
  const file = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/golem-${seed}-${honest}.json`;
  const opts = { assist: !honest, watch: watchHangar };
  if (file && existsSync(file)) return new Pilgrim(E.hydrateTobPayload(JSON.parse(readFileSync(file, "utf8")))!, opts);
  const bot = new Pilgrim(E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }), opts);
  // Water, and nowhere near a Pylon: not a Golem.
  bot.act((s) => E.performAssembleGolem(s, { frame: "construct", vesselId: E.GOLEM_RESERVE, weaponId: "", coreId: "" }));
  must(!bot.s.golemBuilt, "a Golem on turn one");
  runToPylon(bot);
  if (file) writeFileSync(file, JSON.stringify(E.serializeTobPayload(bot.s).payload));
  return bot;
}

/** Raises it from the best of each thing in the pack; the frame and liquid as asked. */
function raise(bot: Pilgrim, wantFrame: E.GolemFrameId, wantLiquid?: LiquidKind): void {
  const [askedFrame, askedLiquid] = (process.env.GOLEM ?? "").split(",");
  const frame = (askedFrame || wantFrame) as E.GolemFrameId;
  const liquid = (askedLiquid || wantLiquid) as LiquidKind | undefined;
  must(bot.s.pylonPromptOpen, "the Pylon is not asking anything");
  must(!E.getGolemBar(bot.s), `the Pylon will not raise one: ${E.getGolemBar(bot.s)}`);
  const give = (it: E.TobItem, why: string) => {
    bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, it] } };
    bot.mark(`staged: handed ${it.name}, ${why}`);
  };
  const stores = () => E.getGolemStores(bot.s);
  const had = stores();
  bot.mark(`carried here: ${had.catalysts.map((c) => c.liquid).join(", ") || "no liquid"}; ${had.armaments.length} spare weapons; ${had.cores.map((c) => `${c.item.name} (tier ${c.tier})`).join(", ") || "no heart"}`);
  if (liquid && !had.catalysts.some((c) => c.liquid === liquid))
    give({ id: "staged-phial", name: "Glass Phial", kind: "waterskin", vesselKind: "glass_phial", liquidKind: liquid, liquidDrams: 4, glyph: "!", color: "#fff", weight: 1, valueDrams: 1, description: "" }, `of ${liquid}`);
  if (had.armaments.length === 0) {
    const tpl = E.ITEM_TEMPLATES.find((t) => t.kind === "weapon" && t.slot === "hand" && (t.basePV ?? 0) >= 5)!;
    give({ ...E.createItemFromTemplate({ ...bot.s }, tpl), id: "staged-weapon" }, "for want of a spare weapon");
  }
  if (had.cores.length === 0)
    give({ id: "staged-heart", name: "Cavern Silverback corpse", kind: "relic", glyph: "%", color: "#fff", weight: 1, valueDrams: 0, description: "", corpse: { creature: "Cavern Silverback", level: 8, maxHp: 60, diedTurn: bot.s.turn } } as never, "for want of a heart");
  const now = stores();
  const recipe: E.GolemRecipe = {
    frame,
    vesselId: (now.catalysts.find((c) => c.liquid === liquid) ?? now.catalysts[0]).id,
    weaponId: (now.armaments.find((w) => w.slot === "hand") ?? now.armaments[0]).id,
    coreId: now.cores[0].item.id,
  };
  const plan = E.previewGolem(bot.s, recipe)!;
  must(plan, "the pack holds all four, and there is no plan");
  const drams = bot.s.player.waterDrams;
  bot.act((s) => E.performAssembleGolem(s, recipe));
  const g = bot.s.enemies.find((e) => E.isGolemActor(e));
  must(g, `no Golem: ${said(bot, 1)}`);
  must(g!.maxHp === plan.stats.hp && g!.baseAV === plan.stats.av, "it is not the Golem the window promised");
  must(recipe.vesselId === E.GOLEM_RESERVE || bot.s.player.waterDrams === drams, "it was charged for in water");
  must(!bot.s.player.inventory.some((i) => i.id === recipe.weaponId || i.id === recipe.coreId), "what went in came back out");
  bot.mark(`${g!.name} raised: ${g!.maxHp} HP, AV ${g!.baseAV}, ${plan.make.catalyst}, ${plan.weapon.name}, heart of ${plan.make.core}`);
}

/** How the Golem fares: its worst single loss, and what it has left. */
function logGolem(bot: Pilgrim): () => string {
  let worst = 0;
  let where = "";
  let last = 0;
  let fell = "";
  const act = bot.act.bind(bot);
  const find = () => [bot.s.player, ...(bot.s.viewMode === "local" ? bot.s.enemies : bot.s.retinue ?? [])].find((e) => E.isGolemActor(e));
  bot.act = (fn) => {
    const before = find()?.hp ?? 0;
    const did = act(fn);
    const now = find()?.hp ?? 0;
    if (before - now > worst) {
      worst = before - now;
      where = bot.s.zoneName;
    }
    if (before > 0 && now <= 0) fell = ` It fell in ${bot.s.zoneName}: ${bot.s.logs.slice(-6).map((l) => l.text).filter((t) => /Golem|frame|hatch/i.test(t)).join(" | ").slice(0, 220)}`;
    last = now;
    return did;
  };
  return () => `the Golem's worst turn cost it ${worst} HP (${where}); it has ${last} left.${fell}`;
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
      if (spot && bot.walkTo(spot.x, spot.y, 60)) continue;
      // It can stand close by with a wall between and the way round not yet walked: look for it, as a player would.
      const was = bot.s.turn;
      if (spot) bot.explore(() => E.getClickWalkPath(bot.s, spot.x, spot.y).length > 0 || bot.s.turn - was > 60, 60);
      if (bot.s.turn === was) bot.act(E.performWait);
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

const wildNear = (bot: Pilgrim) =>
  bot.s.overworld.filter((t) => t.biome !== "settlement" && !t.landmarkId && !t.visited)
    .sort((a, b) => cheb(a, { x: bot.s.owX, y: bot.s.owY }) - cheb(b, { x: bot.s.owX, y: bot.s.owY }))[0];

const PLAY: Record<string, () => Pilgrim> = {
  /** Up out of the Spire at the controls, over the road, down into new ground, a reload at each; then out, and it follows. */
  road: () => {
    const bot = atPylon();
    raise(bot, "quadruped");
    const tell = logGolem(bot);
    bot.act((s) => E.performAssembleGolem({ ...s, pylonPromptOpen: true }, { frame: "construct", vesselId: E.GOLEM_RESERVE, weaponId: E.getGolemStores(s).armaments[0]?.id ?? "", coreId: "" }));
    bot.act(E.performDismissPylonPrompt);
    must(golemsIn(bot.s.enemies) === 1, "a second Golem was raised");
    board(bot);
    const { xp, level } = bot.s.domination!.cockpit!;
    const owned = kit(bot.s.domination!.cockpit!);
    const wild = wildNear(bot);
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
    const next = wildNear(bot);
    bot.goTo({ x: next.x, y: next.y, depth: 1 });
    must(golemsIn(bot.s.enemies) === 1, "it did not follow the pilgrim down");
    board(bot);
    bot.leaveToOverworld();
    climbOut(bot);
    bot.mark(tell());
    return bot;
  },

  /** Struck down with the pilgrim inside: they are thrown clear, alive, with everything they own, and no second one is raised. */
  felled: () => {
    const bot = atPylon();
    raise(bot, "quadruped", "oil");
    board(bot);
    const owned = kit(bot.s.domination!.cockpit!);
    const hp = bot.s.domination!.cockpit!.hp;
    const drams = bot.s.player.waterDrams;
    const at = { x: bot.s.player.x, y: bot.s.player.y };
    // Staged: it is left with one hit point on acid ground; the death is the game's own business.
    const { w } = E.getMapDims(bot.s);
    const under = at.y * w + at.x;
    bot.s = { ...bot.s, tiles: bot.s.tiles.map((t, i) => (i === under ? { ...t, liquid: { kind: "acid" as const, drams: 200 } } : t)) };
    for (let i = 0; i < 40 && piloting(bot.s); i++) {
      bot.s = { ...bot.s, player: { ...bot.s.player, hp: 1, maxHp: 1 } };
      bot.act(E.performWait);
    }
    must(!piloting(bot.s), "it would not fall");
    must(bot.s.player.id === "player" && bot.s.player.hp > 0, "the pilgrim went with it");
    must(golemsIn(bot.s.enemies) === 0, "the wreck still walks");
    must(cheb(at, bot.s.player) <= 1, "the pilgrim landed somewhere else");
    must(bot.s.player.waterDrams >= drams - 1, "the water went with it");
    must(owned.every((id) => kit(bot.s.player).includes(id)), "something of the pilgrim's went with it");
    bot.mark(`staged: the Golem at 1 HP on acid; it falls, the pilgrim is thrown clear at ${bot.s.player.hp}/${hp} HP`);
    must(E.getGolemBar(bot.s), "another one could be raised");
    bot.act(E.performBoardGolem);
    must(!piloting(bot.s), "boarded a Golem that is not there");
    reload(bot);
    bot.leaveToOverworld();
    bot.mark("and the road goes on");
    return bot;
  },

  /** The last act from the cockpit: out for the seals and the console, which want the pilgrim's own hands and pack. */
  sump: () => {
    const bot = atPylon();
    raise(bot, "construct");
    const tell = logGolem(bot);
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.shatter);
    board(bot);
    for (let i = 0; i < 2; i++) {
      bot.stairs("down");
      bot.mark(`${bot.s.zoneName}, ${piloting(bot.s) ? "at the controls" : "on foot"} (hp ${bot.s.player.hp}/${bot.s.player.maxHp})`);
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
    bot.mark(tell());
    // answerLease starts at the collar, so the pilgrim walks back up to it and signs on foot.
    for (let i = 0; i < 3; i++) bot.stairs("up");
    answerLease(bot, ROUTES.shatter);
    return bot;
  },

  /** The Sump with the Golem at heel: whether something that size lives through it on its own wits. */
  follow: () => {
    const bot = atPylon();
    raise(bot, "construct");
    const tell = logGolem(bot);
    resolvePylon(bot, "weir");
    openCollar(bot, ROUTES.shatter);
    answerLease(bot, ROUTES.shatter);
    bot.mark(tell());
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
