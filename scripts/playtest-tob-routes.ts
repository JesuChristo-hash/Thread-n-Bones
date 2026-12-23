/**
 * Off-script routes through the main questline, each played by the engine-level pilgrim with assist on.
 * Run: npx tsx scripts/playtest-tob-routes.ts [scenario] [seed]
 */
import * as E from "../src/utils/tobEngine";
import { ACT2_STEP, MAIN_STEP } from "../src/utils/tob/tobQuests";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { runMainline, summarize } from "./playtest-tob-questline";

type Scenario = (bot: Pilgrim) => void;

const landmark = (bot: Pilgrim, id: string) =>
  bot.s.overworld.find((t) => t.landmarkId === id)!;

function doErrand(bot: Pilgrim): void {
  const errand = bot.quest("errand");
  if (!errand || errand.completed) return;
  const home = bot.homeTown();
  bot.goTo({ x: home.x, y: home.y });
  const talk = () => {
    const g = bot.s.enemies.find((e) => e.name === errand.giver);
    if (g) {
      bot.bump(g.id);
      bot.act(E.performEndTalk);
    }
  };
  talk();
  bot.goTo({ x: home.x, y: home.y, depth: 1 });
  bot.fetchHere((it) => it.questId === errand.id, "errand item");
  bot.goTo({ x: home.x, y: home.y });
  talk();
  bot.mark("errand done");
}

/** Water-bonds with the first friendly townsfolk of a faction not yet bonded, in this town. */
function bondHere(bot: Pilgrim, skipFactions: Set<string>): string | null {
  const folk = bot.s.enemies.find(
    (e) =>
      !E.isHostileToPlayer(bot.s, e) &&
      !e.waterRitualDone &&
      !e.isFollower &&
      !skipFactions.has(e.faction) &&
      !E.isTownElder(bot.s, e),
  );
  if (!folk) return null;
  bot.bump(folk.id);
  bot.act((s) => E.performWaterRitual(s, folk.id));
  bot.act(E.performEndTalk);
  return bot.s.enemies.find((e) => e.id === folk.id)?.waterRitualDone
    ? folk.faction
    : null;
}

const SCENARIOS: Record<string, Scenario> = {
  /** Quirk batch 8: Marrowgrin is thrown meat, drops the Filter-Heart to eat, and is left alive. */
  "filter-heart-baited": (bot) => {
    // The meat stands in for something killed on the way down: handed over fresh on Marrowgrin's stratum.
    (bot.opts as { bait?: (s: E.TobGameState) => E.TobItem }).bait = (s) => ({
      id: `bait-meat-${s.turn}`, name: "Salt Coyote Corpse", kind: "consumable", glyph: "%", color: "#d6d3d1", weight: 8, valueDrams: 0,
      description: "", corpse: { base: "Salt Coyote", faction: "beasts", level: 3, maxHp: 24, glyph: "c", color: "#d6d3d1",
        weapon: { name: "bite", diceCount: 1, diceSides: 6, basePV: 5, maxPV: 8 }, av: 1, dv: 4, quickness: 110, diedTurn: s.turn },
    });
    runMainline(bot);
    // Act II's guardians are contested: on some seeds the stratum kills Marrowgrin before the pilgrim arrives.
    if (bot.baitMoot.includes("act2-filter-heart")) {
      bot.mark("not on offer: Marrowgrin died to the stratum before the pilgrim came (Filter-Heart picked up)");
      return;
    }
    if (!bot.baited.includes("act2-filter-heart")) throw new PilgrimStuck("the Filter-Heart was taken by force, not by bait");
    bot.mark("Filter-Heart baited out of Marrowgrin's jaws; Marrowgrin left alive");
  },

  /** Rust Wells -2 and Golgotha Pit -3 explored long before Act II asks for them. */
  "parts-explored-early": (bot) => {
    doErrand(bot);
    for (const [id, depth] of [
      ["rust_wells", 2],
      ["golgotha_pit", 3],
    ] as const) {
      const t = landmark(bot, id);
      bot.goTo({ x: t.x, y: t.y, depth });
      bot.explore(() => false, 3000);
      bot.mark(`explored ${id} -${depth} early`);
    }
    runMainline(bot);
  },

  /** The Cherub broken before a single name is known. */
  "cherub-first": (bot) => {
    doErrand(bot);
    const spire = landmark(bot, "spindle_spire");
    bot.goTo({ x: spire.x, y: spire.y, depth: 5 });
    bot.explore(() => Boolean(bot.s.cherubBroken), 12000);
    // Explore passes a wounded Cherub that has wandered off; go after it.
    bot.hunt(
      (e) => /Chrome Cherub/.test(e.name),
      () => Boolean(bot.s.cherubBroken),
    );
    if (bot.s.victory && !bot.s.victoryDismissed)
      bot.act(E.performDismissVictory);
    bot.mark(
      `Cherub ${bot.s.cherubBroken ? "broken" : "STANDING"} with ${E.getKnownNames(bot.s).length} names`,
    );
    const town = bot.nearestTown();
    bot.goTo({ x: town.x, y: town.y });
    bot.askElder();
    bot.mark(
      `elder after the Cherub: main step ${bot.quest("main")!.progress} (${bot.quest("main")!.completed ? "DONE" : "open"})`,
    );
    runMainline(bot);
  },

  /** Every tomb robbed before any elder is asked. */
  "names-before-elder": (bot) => {
    doErrand(bot);
    for (const sul of bot.s.sultans.filter((x) => x.historicSiteCoords)) {
      const c = sul.historicSiteCoords!;
      const before = E.getKnownNames(bot.s).length;
      bot.goTo({
        x: c.x,
        y: c.y,
        depth: E.getSultanTombDepth(bot.s, sul.index),
      });
      bot.explore(() => E.getKnownNames(bot.s).length > before, 9000);
      bot.mark(
        `unasked tomb of ${sul.name}: names ${E.getKnownNames(bot.s).length}`,
      );
    }
    runMainline(bot);
  },

  /** Two water-bonds made in the home town long before Act II, then no slate examined at all. */
  "fourth-name-by-water": (bot) => {
    doErrand(bot);
    let bonds = 0;
    for (let k = 0; k < 2; k++) if (bondHere(bot, new Set())) bonds++;
    bot.mark(
      `water-bonded with ${bonds} townsfolk before the main quest (count ${bot.s.waterBondCount ?? 0})`,
    );
    runUntilName(bot);
  },

  /** The Fourth Name bought outright from a water-bonded townsperson (drams and Zealot standing). */
  "fourth-name-by-secret": (bot) => {
    runUntilName(bot);
    const town = bot.nearestTown();
    bot.goTo({ x: town.x, y: town.y });
    bot.explore(() => false, 400);
    const folk = bot.s.enemies.find(
      (e) =>
        !E.isHostileToPlayer(bot.s, e) &&
        !e.isFollower &&
        !E.isTownElder(bot.s, e),
    );
    const zealotsBefore = bot.s.factionRep.zealots ?? 0;
    if (folk) {
      bot.bump(folk.id);
      if (!folk.waterRitualDone)
        bot.act((s) => E.performWaterRitual(s, folk.id));
      const price = 80;
      if (bot.s.player.waterDrams < price) {
        bot.note(
          `topped up ${bot.s.player.waterDrams} -> ${price} drams to test the purchase`,
        );
        bot.s = { ...bot.s, player: { ...bot.s.player, waterDrams: price } };
      }
      const now = bot.s.enemies.find((e) => e.id === folk.id)!;
      bot.note(
        `refusal before buying: ${E.getFourthNameRefusal(bot.s, now) ?? "none"}`,
      );
      bot.act((s) => E.performRitualBuyFourthName(s, folk.id));
      bot.act(E.performEndTalk);
    }
    bot.mark(
      `name bought: ${bot.s.fourthNameKnown ? "known" : "UNKNOWN"} via ${bot.s.fourthNamePath}; Zealots ${zealotsBefore} -> ${bot.s.factionRep.zealots ?? 0}`,
    );
    finishFromName(bot);
  },

  /** The Fourth-Reign Slate examined by a dull, untrained pilgrim until something gives. */
  "slate-fumbled": (bot) => {
    runUntilName(bot);
    bot.s = {
      ...bot.s,
      player: { ...bot.s.player, attrs: { ...bot.s.player.attrs, int: 4 } },
    };
    let tries = 0;
    const slate = () =>
      bot.s.player.inventory.find((it) => it.id === "act2-fourth-slate");
    for (; tries < 200 && slate()?.unidentified; tries++) {
      bot.act((s) => E.performExamineItem(s, slate()!.id));
      if (bot.s.player.hp < bot.s.player.maxHp * 0.5) bot.heal();
    }
    bot.mark(
      `after ${tries} examines: slate ${slate() ? (slate()!.unidentified ? "still corrupted" : "legible") : "GONE"}, name ${bot.s.fourthNameKnown ? "known" : "not yet"}`,
    );
    if (slate() && !slate()!.unidentified) bot.readSlateAtShrine();
    bot.mark(
      `slate read at ${bot.s.zoneName}: name ${bot.s.fourthNameKnown ? `known via ${bot.s.fourthNamePath}` : "UNKNOWN"}`,
    );
    finishFromName(bot);
  },

  /** The Pylon reached before the main quest is even asked. */
  "pylon-first": (bot) => {
    doErrand(bot);
    const spire = landmark(bot, "spindle_spire");
    bot.goTo({ x: spire.x, y: spire.y, depth: 6 });
    const pylon = () => bot.findTile((t) => Boolean(t.isAscensionPylon));
    bot.explore(() => pylon() >= 0, 9000);
    const at = pylon();
    const { w } = E.getMapDims(bot.s);
    const [px, py] = [at % w, Math.floor(at / w)];
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]
      .map(([dx, dy]) => [px + dx, py + dy])
      .find(([x, y]) => bot.walkTo(x, y));
    bot.act((s) => E.performMoveOrAttack(s, px - s.player.x, py - s.player.y));
    const wasVictory = bot.s.victory;
    for (const ending of ["weir", "ascend", "flood"] as const) {
      bot.act((s) => E.performResolvePylon(s, ending));
      bot.mark(
        `${ending} before Act II: ${bot.s.pylonEnding ? `TAKEN (${bot.s.pylonEnding})` : "refused"} (victory already ${wasVictory} from the Cherub)`,
      );
    }
    if (bot.s.pylonEnding)
      throw new PilgrimStuck("the Pylon answered before Act II");
  },
};

/** The ordinary road up to Act II's name step. */
function runUntilName(bot: Pilgrim): void {
  doErrand(bot);
  const main = () => bot.quest("main")!;
  bot.askElder();
  for (let g = 0; g < 8 && main().progress === MAIN_STEP.NAMES; g++) {
    const place = E.getQuestPlace(bot.s, main())!;
    const before = E.getKnownNames(bot.s).length;
    bot.goTo(place);
    bot.explore(() => E.getKnownNames(bot.s).length > before, 9000);
  }
  const town = () => bot.nearestTown();
  bot.goTo({ x: town().x, y: town().y });
  bot.askElder();
  bot.mark(
    `names ${E.getKnownNames(bot.s).length}, reported at ${bot.s.zoneName} (main step ${main().progress})`,
  );
  const spire = landmark(bot, "spindle_spire");
  bot.goTo({ x: spire.x, y: spire.y, depth: 5 });
  bot.explore(() => Boolean(bot.s.cherubBroken), 12000);
  // Explore passes a wounded Cherub that has wandered off; go after it.
  bot.hunt(
    (e) => /Chrome Cherub/.test(e.name),
    () => Boolean(bot.s.cherubBroken),
  );
  {
    const c = bot.s.enemies.find((e) => /Chrome Cherub/.test(e.name));
    const seen = bot.s.explored.reduce((a, b) => a + b, 0);
    bot.mark(
      `Cherub ${bot.s.cherubBroken ? "broken" : "STILL STANDING"} (main step ${main().progress}) in ${bot.s.zoneName}; cherub ${c ? `${c.x},${c.y} hp ${c.hp}` : "absent"}; explored ${seen}; step ${JSON.stringify(E.getAutoExploreStep(bot.s))}`,
    );
  }
  if (bot.s.victory && !bot.s.victoryDismissed)
    bot.act(E.performDismissVictory);
  bot.goTo({ x: town().x, y: town().y });
  bot.askElder();
  for (
    let g = 0;
    g < 4 && bot.quest("act2")?.progress === ACT2_STEP.PARTS;
    g++
  ) {
    const place = E.getQuestPlace(bot.s, bot.quest("act2")!)!;
    bot.goTo(place);
    bot.fetchAct2Part(
      place.depth === 2 ? "act2-regulator" : "act2-filter-heart",
    );
    bot.act(E.performWait);
  }
  bot.mark(
    `reached Act II step ${bot.quest("act2")?.progress} (name known: ${Boolean(bot.s.fourthNameKnown)})`,
  );
  const step = bot.quest("act2")?.progress;
  if (step !== ACT2_STEP.NAME && step !== ACT2_STEP.PYLON)
    throw new PilgrimStuck("never reached the Fourth Name step");
}

function finishFromName(bot: Pilgrim): void {
  runMainline(bot);
}

const name = process.argv[2] ?? "all";
const seed = process.argv[3] ?? "QUESTLINE-1";
for (const [key, play] of Object.entries(SCENARIOS)) {
  if (name !== "all" && name !== key) continue;
  const bot = new Pilgrim(
    E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }),
    { assist: true },
  );
  let outcome = "complete";
  try {
    play(bot);
  } catch (err) {
    outcome =
      err instanceof PilgrimDied
        ? `DIED: ${err.message}`
        : err instanceof PilgrimStuck
          ? `STUCK: ${err.message}`
          : `ERROR: ${(err as Error).stack}`;
  }
  console.log(`\n=== ${key} (${seed}) ===`);
  console.log(
    summarize(bot, outcome)
      .split("\n")
      .filter((l) => !l.includes("road trouble"))
      .join("\n"),
  );
}
