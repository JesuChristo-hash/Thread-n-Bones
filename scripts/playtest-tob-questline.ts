/**
 * Plays the main questline end to end with the engine-level pilgrim (scripts/tob-pilgrim-bot.ts).
 * Run: npx tsx scripts/playtest-tob-questline.ts [seed] [preset|default] [honest|assisted] [fugitive] [act1]
 * `act1` stops once Act I is closed: word carried back to an elder.
 */
import * as E from "../src/utils/tobEngine";
import { ACT2_STEP, MAIN_STEP } from "../src/utils/tob/tobQuests";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";

export type PylonChoice = "weir" | "ascend" | "flood" | "breach";

const VALID_PLAY_MODES = new Set<E.PlayMode>(["classic", "roleplay", "wander", "daily"]);

/** Reads `mode=<classic|roleplay|wander|daily>` from CLI args or PILGRIM_MODE env var; defaults to "roleplay". */
export function resolvePlayMode(args: readonly string[] = process.argv.slice(2)): E.PlayMode {
  const raw = (args.find((a) => a.startsWith("mode="))?.slice(5) ?? process.env.PILGRIM_MODE ?? "roleplay").toLowerCase();
  if (!VALID_PLAY_MODES.has(raw as E.PlayMode)) {
    throw new Error(`Invalid play mode "${raw}" (expected classic, roleplay, wander, or daily)`);
  }
  return raw as E.PlayMode;
}

export function runMainline(bot: Pilgrim, ending: PylonChoice = "weir"): void {
  runToPylon(bot);
  resolvePylon(bot, ending);
}

/** Everything up to the Pylon's prompt: Act I, Act II and the climb down Spindle Spire. */
export function runToPylon(bot: Pilgrim): void {
  runActOne(bot);
  runActTwo(bot);
}

/** The errand and Act I: three names, the Cherub, and word carried back to an elder (which opens Act II). */
export function runActOne(bot: Pilgrim): void {
  const main = () => bot.quest("main")!;
  const act2 = () => bot.quest("act2");

  // ── The errand: the home elder will not talk about the wells until it is done.
  const errand = bot.quest("errand");
  if (errand && !errand.completed) {
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y });
    const giver = bot.s.enemies.find((e) => e.name === errand.giver);
    if (giver) {
      bot.bump(giver.id);
      bot.act(E.performEndTalk);
    }
    bot.goTo({ x: home.x, y: home.y, depth: 1 });
    bot.fetchHere((it) => it.questId === errand.id, "errand item");
    bot.goTo({ x: home.x, y: home.y });
    const again = bot.s.enemies.find((e) => e.name === errand.giver);
    if (again) {
      bot.bump(again.id);
      bot.act(E.performEndTalk);
    }
    bot.mark(`errand ${bot.quest("errand")?.completed ? "done" : "NOT done"}`);
  }

  // ── Act I
  if (
    bot.quest("main")!.progress === MAIN_STEP.ASK ||
    !bot.local ||
    bot.s.depth > 0 ||
    !bot.elder()
  ) {
    bot.waitOutTownGrudge();
    const town = bot.nearestTown();
    bot.goTo({ x: town.x, y: town.y });
  }
  bot.askElder();
  bot.mark(`elder asked (main step ${main().progress})`);
  if (main().progress === MAIN_STEP.ASK)
    throw new PilgrimStuck(
      `the elder would not start the main quest: "${bot.elder()?.npcQuote ?? ""}"`,
    );
  for (
    let guard = 0;
    guard < 8 && main().progress === MAIN_STEP.NAMES;
    guard++
  ) {
    const place = E.getQuestPlace(bot.s, main());
    if (!place) throw new PilgrimStuck("NAMES step with no tomb charted");
    bot.goTo(place);
    const before = E.getKnownNames(bot.s).length;
    const got = bot.explore(() => E.getKnownNames(bot.s).length > before, 9000);
    if (!got) bot.note(`no new name under ${place.name}`);
    bot.act(E.performWait);
    bot.mark(
      `tomb ${place.name}: names ${before} -> ${E.getKnownNames(bot.s).length}`,
    );
  }
  if (main().progress === MAIN_STEP.REPORT) {
    bot.waitOutTownGrudge();
    const town = bot.nearestTown();
    bot.goTo({ x: town.x, y: town.y });
    bot.askElder();
    bot.mark(`names reported (main step ${main().progress})`);
  }
  if (main().progress === MAIN_STEP.CHERUB) {
    const place = E.getQuestPlace(bot.s, main())!;
    bot.goTo(place);
    bot.explore(() => Boolean(bot.s.cherubBroken), 12000);
    // Explore passes a wounded Cherub that has wandered off; go after it.
    bot.hunt(
      (e) => /Chrome Cherub/.test(e.name),
      () => Boolean(bot.s.cherubBroken),
    );
    bot.mark(`Cherub ${bot.s.cherubBroken ? "broken" : "STILL STANDING"}`);
    if (bot.s.victory && !bot.s.victoryDismissed)
      bot.act(E.performDismissVictory);
    bot.act(E.performWait);
  }
  if (main().progress === MAIN_STEP.WORD) {
    bot.waitOutTownGrudge();
    const town = bot.nearestTown();
    bot.goTo({ x: town.x, y: town.y });
    bot.askElder();
    bot.mark(
      `word carried (main ${main().completed ? "DONE" : main().progress}, act2 ${act2() ? "begun" : "missing"})`,
    );
  }

}

/** Act II up to the Pylon's prompt: both parts, the Fourth Name, and the climb down Spindle Spire. */
export function runActTwo(bot: Pilgrim): void {
  const act2 = () => bot.quest("act2");
  for (
    let guard = 0;
    guard < 4 && act2() && act2()!.progress === ACT2_STEP.PARTS;
    guard++
  ) {
    const place = E.getQuestPlace(bot.s, act2()!)!;
    bot.goTo(place);
    const want = place.depth === 2 ? "act2-regulator" : "act2-filter-heart";
    const got = bot.fetchAct2Part(want);
    bot.act(E.performWait);
    bot.mark(
      `${want} ${got ? "in hand" : "MISSING"} at ${place.name} -${place.depth}`,
    );
    if (!got) break;
  }
  if (act2()?.progress === ACT2_STEP.NAME) {
    const slate = () =>
      bot.s.player.inventory.find((it) => it.id === "act2-fourth-slate");
    for (let i = 0; i < 40 && slate()?.unidentified; i++) {
      bot.act((s) => E.performExamineItem(s, slate()!.id));
      if (bot.s.player.hp < bot.s.player.maxHp * 0.5) bot.heal();
    }
    if (!slate()) bot.note("the Fourth-Reign Slate is gone");
    // Legible, it reads only beside a Sultan Shrine or a Becoming Nook: every town keeps a shrine.
    if (slate() && !slate()!.unidentified && !bot.s.fourthNameKnown) {
      bot.readSlateAtShrine();
    }
    bot.act(E.performWait);
    bot.mark(
      `fourth name ${bot.s.fourthNameKnown ? "known" : "UNKNOWN"} (act2 step ${act2()?.progress})`,
    );
  }
  const spire = bot.s.overworld.find((t) => t.landmarkId === "spindle_spire")!;
  bot.goTo({ x: spire.x, y: spire.y, depth: 6 });
  const pylon = () => bot.findTile((t) => Boolean(t.isAscensionPylon));
  bot.explore(() => pylon() >= 0, 9000);
  const at = pylon();
  if (at < 0)
    throw new PilgrimStuck("no Ascension Pylon found on Spindle Spire -6");
  const { w } = E.getMapDims(bot.s);
  const px = at % w;
  const py = Math.floor(at / w);
  // Step next to it, then into it.
  const near = [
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
  if (!near) throw new PilgrimStuck("cannot reach the Pylon");
  // Someone peaceful may be standing on the Pylon itself: wait for them to wander off, as a player would.
  for (let i = 0; i < 40; i++) {
    const on = bot.s.enemies.find((e) => e.x === px && e.y === py);
    if (!on) break;
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    bot.act(E.performWait);
  }
  bot.act((s) => E.performMoveOrAttack(s, px - s.player.x, py - s.player.y));
  if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
  if (!bot.s.pylonPromptOpen)
    throw new PilgrimStuck(
      `bumping the Pylon opened nothing (from ${bot.s.player.x},${bot.s.player.y} at ${px},${py}: ${bot.s.logs
        .slice(-3)
        .map((l) => l.text)
        .join(" | ")})`,
    );
}

export function resolvePylon(bot: Pilgrim, ending: PylonChoice): void {
  const missing = E.getPylonMissing(bot.s);
  if (missing.length > 0) throw new PilgrimStuck(`the Pylon refuses: missing ${missing.join(", ")}`);
  bot.act((s) => E.performResolvePylon(s, ending));
  bot.mark(
    `pylon: ${bot.s.pylonEnding ?? "no ending"}; victory=${bot.s.victory}; act2 ${bot.quest("act2")?.completed ? "DONE" : "open"}`,
  );
}

export function summarize(bot: Pilgrim, outcome: string): string {
  const lines = [
    `outcome: ${outcome}`,
    `turn ${bot.s.turn}, level ${bot.s.player.level}, ${bot.actions} actions, ${bot.assists} assists, hp ${bot.s.player.hp}/${bot.s.player.maxHp}`,
    `worst single action: -${bot.worstHit.dmg} in ${bot.worstHit.where}`,
    `tactics: ${bot.dodges} dodges, ${bot.tonics} tonics, ${bot.retreats} retreats, ${bot.shots} shots, ${bot.grenades} grenades, ${bot.modsFitted} mods, ${bot.cellsSwapped} cells, ${bot.drinks} vessel drinks, ${bot.upgrades} upgrades, ${bot.bounces} bounces broken`,
    `upkeep: ${bot.meals} meals, ${bot.cures} cures, ${bot.surges} rapid advancements, ${bot.foreseen} deaths foreseen, ${bot.reloads} reloads; powers ${JSON.stringify(bot.powersUsed)}`,
    `kitchen: ${bot.kitchen.describe()}`,
    ...bot.milestones.map(
      (m) =>
        `  T${String(m.turn).padStart(6)} L${String(m.level).padStart(2)}  ${m.what}`,
    ),
    ...bot.notes.slice(-12).map((n) => `  note ${n}`),
  ];
  return lines.join("\n");
}

/** One line for a benchmark table: seed | preset | result | turns | level | AV/DV | cause | kitchen | what it caught. */
export function benchLine(
  bot: Pilgrim,
  seed: string,
  preset: string,
  outcome: string,
): string {
  const p = bot.s.player;
  const result = outcome === "complete" ? "complete" : outcome.split(":")[0];
  const cause =
    outcome === "complete"
      ? "-"
      : outcome
          .slice(outcome.indexOf(":") + 1)
          .trim()
          .slice(0, 80);
  const where = outcome === "complete" ? "" : ` @ ${bot.s.zoneName}`;
  return [
    seed,
    preset,
    result,
    `T${bot.s.turn}`,
    `L${p.level}`,
    `AV${E.getActorAV(p)}/DV${E.getActorDV(p)}`,
    cause + where,
    bot.kitchen.describe(),
    `caught ${Object.entries(bot.caught).map(([k, n]) => `${k} ${n}`).join(" ") || "nothing"}; cures ${bot.cures}`,
  ].join(" | ");
}

function playOnce(
  seed: string,
  presetId: string | undefined,
  honest: boolean,
  fugitive = false,
  actOneOnly = false,
  playMode: E.PlayMode = "roleplay",
): { bot: Pilgrim; outcome: string } {
  const preset = presetId
    ? E.CHARACTER_PRESETS.find((p) => p.id === presetId)?.build
    : undefined;
  const bot = new Pilgrim(
    E.createInitialTobState(
      seed,
      preset
        ? { ...preset, playMode, fugitive }
        : { ...E.DEFAULT_BUILD, playMode, fugitive },
    ),
    { assist: !honest },
  );
  let outcome = "complete";
  try {
    if (actOneOnly) {
      runActOne(bot);
      if (!bot.quest("main")?.completed || !bot.quest("act2"))
        throw new PilgrimStuck(`Act I did not close (main step ${bot.quest("main")?.progress}, act2 ${bot.quest("act2") ? "begun" : "missing"})`);
    } else runMainline(bot, fugitive ? "breach" : "weir");
  } catch (err) {
    outcome =
      err instanceof PilgrimDied
        ? `DIED: ${err.message}`
        : err instanceof PilgrimStuck
          ? `STUCK: ${err.message}`
          : `ERROR: ${(err as Error).stack}`;
  }
  return { bot, outcome };
}

const isMain = process.argv[1]?.endsWith("playtest-tob-questline.ts");
if (isMain && process.argv[2] === "bench") {
  // Honest (unassisted) benchmark: npx tsx scripts/playtest-tob-questline.ts bench [runs] [preset|default] [fugitive] [from=N] [mode=roleplay|wander|classic|daily]
  const playMode = resolvePlayMode(process.argv.slice(2));
  const runs = Number(process.argv[3] ?? 8);
  const presetArg = process.argv[4] && !process.argv[4].includes("=") ? process.argv[4] : "default";
  const presetId = presetArg === "default" ? undefined : presetArg;
  console.log(`seed | preset | result | turns | level | AV/DV | cause | kitchen | caught`);
  // from=13 starts at BENCH-13, so one table can be split over several processes.
  const from = Number(process.argv.find((a) => a.startsWith("from="))?.slice(5) ?? 1);
  for (let i = from; i < from + runs; i++) {
    const seed = `BENCH-${i}`;
    const { bot, outcome } = playOnce(seed, presetId, true, process.argv.includes("fugitive"), process.argv.includes("act1"), playMode);
    console.log(benchLine(bot, seed, presetId ?? "default", outcome));
  }
} else if (isMain) {
  const playMode = resolvePlayMode(process.argv.slice(2));
  const pos = process.argv.slice(2).filter((a) => !a.includes("=") && a !== "fugitive" && a !== "act1");
  const seed = pos[0] ?? "QUESTLINE-1";
  const presetId = pos[1] === "default" ? undefined : pos[1];
  const honest = pos[2] === "honest";
  const fugitive = process.argv.includes("fugitive");
  const { bot, outcome } = playOnce(seed, presetId, honest, fugitive, process.argv.includes("act1"), playMode);
  console.log(
    `seed ${seed} preset ${presetId ?? "default"} ${honest ? "honest" : "assisted"} mode=${playMode}`,
  );
  console.log(summarize(bot, outcome));
  // PILGRIM_LOG=n prints the game's last n log lines: how a death or a stall actually went.
  if (process.env.PILGRIM_LOG)
    for (const l of bot.s.logs.slice(-Number(process.env.PILGRIM_LOG)))
      console.log(`  | ${l.text}`);
}
