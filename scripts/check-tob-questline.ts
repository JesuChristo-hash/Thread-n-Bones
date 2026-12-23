/**
 * The main questline, start to finish and off the beaten path: soft-locks found by the engine-level pilgrim
 * (scripts/tob-pilgrim-bot.ts) stay fixed.
 * Run: npx tsx scripts/check-tob-questline.ts
 */
import * as E from "../src/utils/tobEngine";
import {
  ACT2_QUEST_ID,
  ACT2_STEP,
  MAIN_QUEST_ID,
  MAIN_STEP,
} from "../src/utils/tob/tobQuests";
import { Pilgrim } from "./tob-pilgrim-bot";
import { runMainline } from "./playtest-tob-questline";

let passed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ""}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ""}`);
}

const act2Quest = (progress: number): E.TobQuest => ({
  id: ACT2_QUEST_ID,
  title: "The Souring Tide",
  giver: "Elder Mehmed",
  description: "",
  kind: "act2",
  targetCount: ACT2_STEP.DONE,
  progress,
  rewardDrams: 0,
  rewardXp: 0,
  completed: false,
});

/** Down the stairs of the zone in play, standing on them first. */
const descend = (s: E.TobGameState): E.TobGameState => {
  const w = E.getMapDims(s).w;
  const at = s.tiles.findIndex((c) => c.kind === "stairs_down");
  return E.performStairs(
    { ...s, player: { ...s.player, x: at % w, y: Math.floor(at / w) } },
    "down",
  );
};
const enterAt = (s: E.TobGameState, x: number, y: number): E.TobGameState =>
  E.performEnterZone({
    ...(s.viewMode === "local" ? E.performExitToOverworld(s) : s),
    owX: x,
    owY: y,
  });
const upToSurface = (s: E.TobGameState): E.TobGameState => {
  while (s.depth > 0) {
    const w = E.getMapDims(s).w;
    const at = s.tiles.findIndex((c) => c.kind === "stairs_up");
    s = E.performStairs(
      { ...s, player: { ...s.player, x: at % w, y: Math.floor(at / w) } },
      "up",
    );
  }
  return E.performExitToOverworld(s);
};

// ── 1. Act II parts on ground explored before Act II ──────────────────────────────
{
  let s = E.createInitialTobState("Q-PARTS");
  const rw = s.overworld.find((t) => t.landmarkId === "rust_wells")!;
  s = descend(descend(enterAt(s, rw.x, rw.y)));
  check(
    "Rust Wells -2 explored before Act II holds no Regulator",
    !s.groundItems.some((i) => i.id === "act2-regulator"),
  );
  s = upToSurface(s);
  s = { ...s, quests: [...s.quests, act2Quest(ACT2_STEP.PARTS)] };
  s = descend(descend(enterAt(s, rw.x, rw.y)));
  check(
    "Its cached stratum is the one revisited",
    Object.keys(s.zoneCache).length > 0,
  );
  s = E.performWait(s);
  const reg = s.groundItems.filter((i) => i.id === "act2-regulator");
  check("Once Act II asks, the Regulator waits there", reg.length === 1);
  // Take it up to -1 and leave it there (quest goods cannot be dropped, so it goes into -1's cache by hand,
  // as a box or a companion would hold it), then come back down: no second Regulator.
  const w = E.getMapDims(s).w;
  s = E.performPickup({
    ...s,
    player: { ...s.player, x: reg[0].x!, y: reg[0].y! },
  });
  check(
    "It can be picked up",
    s.player.inventory.some((i) => i.id === "act2-regulator"),
  );
  const upAt = s.tiles.findIndex((c) => c.kind === "stairs_up");
  s = E.performStairs(
    { ...s, player: { ...s.player, x: upAt % w, y: Math.floor(upAt / w) } },
    "up",
  );
  const held = s.player.inventory.find((i) => i.id === "act2-regulator")!;
  s = {
    ...s,
    player: {
      ...s.player,
      inventory: s.player.inventory.filter((i) => i !== held),
    },
    groundItems: [...s.groundItems, { ...held, x: s.player.x, y: s.player.y }],
  };
  s = E.performWait(descend(s));
  check(
    "Left in another zone, it is never made twice",
    !s.groundItems.some((i) => i.id === "act2-regulator"),
  );
  s = {
    ...s,
    zoneCache: Object.fromEntries(
      Object.entries(s.zoneCache).map(([k, z]) => [
        k,
        {
          ...z,
          groundItems: z.groundItems.filter((i) => i.id !== "act2-regulator"),
        },
      ]),
    ),
  };
  s = E.performWait(s);
  check(
    "Lost from the world altogether, it comes back",
    s.groundItems.filter((i) => i.id === "act2-regulator").length === 1,
  );
}

// ── 2. The Fourth-Reign Slate ─────────────────────────────────────────────────────
{
  let slagged = 0;
  let decoded = 0;
  for (let i = 0; i < 200; i++) {
    const s0 = E.createInitialTobState(`Q-SLATE-${i}`);
    const slate = {
      id: "act2-fourth-slate",
      name: "Fourth-Reign Override Slate",
      kind: "relic",
      glyph: "?",
      color: "#facc15",
      valueDrams: 0,
      unidentified: true,
      unidentifiedName: "Corrupted Fourth-Reign Slate",
      questId: ACT2_QUEST_ID,
    } as E.TobItem;
    let s: E.TobGameState = {
      ...s0,
      quests: [...s0.quests, act2Quest(ACT2_STEP.NAME)],
      player: {
        ...s0.player,
        hp: 999,
        maxHp: 999,
        attrs: { ...s0.player.attrs, int: 1 },
        inventory: [...s0.player.inventory, slate],
      },
    };
    s = E.performExamineItem(s, slate.id);
    if (!s.player.inventory.some((it) => it.id === slate.id)) slagged++;
    if (s.fourthNameKnown) decoded++;
  }
  check(
    "A fumbled examine never slags the Slate",
    slagged === 0,
    `${decoded}/200 decoded at INT 1`,
  );
}

// ── 3. Two water-bonds, made long before Act II ───────────────────────────────────
{
  let s = E.createInitialTobState("Q-WATER");
  const folk = s.enemies
    .filter((e) => !E.isHostileToPlayer(s, e) && !e.isFollower)
    .slice(0, 2);
  for (const f of folk)
    s = E.performWaterRitual(
      { ...s, player: { ...s.player, x: f.x - 1, y: f.y } },
      f.id,
    );
  check(
    "Two townsfolk bonded with",
    (s.waterBondCount ?? 0) === 2,
    `${s.waterBondCount}`,
  );
  check("Before Act II they give nothing yet", !s.fourthNameKnown);
  s = E.performWait({ ...s, quests: [...s.quests, act2Quest(ACT2_STEP.NAME)] });
  check(
    "Once Act II asks, the bonds give the Fourth Name",
    Boolean(s.fourthNameKnown),
  );
  const old = E.serializeTobPayload(s).payload;
  delete (old.state as { waterBondCount?: number }).waterBondCount;
  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(old)));
  check(
    "A save from before counts the bonds it holds",
    (back?.waterBondCount ?? 0) >= 2,
  );
}

// ── 4. The Cherub broken first ────────────────────────────────────────────────────
{
  const s0 = E.createInitialTobState("Q-CHERUB");
  const elder = s0.enemies.find((e) => E.isTownElder(s0, e))!;
  const done = (q: E.TobQuest) =>
    q.kind === "errand" ? { ...q, progress: 3, completed: true } : q;
  let s = E.performAskElder(
    { ...s0, cherubBroken: true, quests: s0.quests.map(done) },
    elder.id,
  );
  const main = s.quests.find((q) => q.id === MAIN_QUEST_ID)!;
  check(
    "An elder asked after the Cherub is broken finishes Act I",
    main.completed,
    `step ${main.progress}`,
  );
  check(
    "...and opens Act II",
    s.quests.some((q) => q.id === ACT2_QUEST_ID),
  );
  s = E.performAskElder({ ...s0, quests: s0.quests.map(done) }, elder.id);
  check(
    "Asked first, the elder sends you for names",
    s.quests.find((q) => q.id === MAIN_QUEST_ID)!.progress === MAIN_STEP.NAMES,
  );
  s = E.performWait({ ...s, cherubBroken: true });
  check(
    "Breaking the Cherub mid-hunt skips to carrying word",
    s.quests.find((q) => q.id === MAIN_QUEST_ID)!.progress === MAIN_STEP.WORD,
  );
}

// ── 4b. The Cherub fights whoever the Zealots love ────────────────────────────────
{
  const s0 = E.createInitialTobState("Q-CHERUB-REP");
  const spire = s0.overworld.find((t) => t.landmarkId === "spindle_spire")!;
  let s = enterAt(s0, spire.x, spire.y);
  for (let d = 1; d <= 5; d++) s = descend(s);
  const cherub = s.enemies.find((e) => e.isBoss)!;
  const adored = {
    ...s,
    factionRep: { ...s.factionRep, [cherub.faction]: 1000 },
  };
  check(
    "Adored by its faction, the Cherub is still hostile",
    E.isHostileToPlayer(adored, cherub),
    cherub.faction,
  );
  const zealot = s.enemies.find(
    (e) => e.faction === cherub.faction && !e.isBoss,
  );
  if (zealot)
    check(
      "...while its faction's rank and file make peace",
      !E.isHostileToPlayer(adored, zealot),
    );
}

// ── 4c. A Cherub that dies to the elements still breaks ───────────────────────────
{
  const s0 = E.createInitialTobState("Q-CHERUB-BLEED");
  const spire = s0.overworld.find((t) => t.landmarkId === "spindle_spire")!;
  let s = enterAt(s0, spire.x, spire.y);
  for (let d = 1; d <= 5; d++) s = descend(s);
  const cherub = s.enemies.find((e) => e.isBoss)!;
  s = {
    ...s,
    enemies: s.enemies.map((e) =>
      e.isBoss
        ? { ...e, hp: 1, burnTurns: 3, bleedTurns: 3, poisonTurns: 3 }
        : e,
    ),
  };
  for (let i = 0; i < 6 && !s.cherubBroken; i++) s = E.performWait(s);
  check(
    "A Cherub that burns or bleeds out breaks, with its victory",
    Boolean(s.cherubBroken) && Boolean(s.victory),
    `${cherub.name}`,
  );
  // A save from before: the Cherub gone, never broken. Its Sanctum is guarded again.
  const lost = {
    ...s,
    cherubBroken: false,
    victory: false,
    enemies: s.enemies.filter((e) => !e.isBoss),
  };
  const back = E.performWait(lost);
  check(
    "A Sanctum that lost its Cherub unbroken is guarded again",
    back.enemies.some((e) => e.isBoss),
  );
}

// ── 4d. A body's heat has a ceiling ───────────────────────────────────────────────
{
  const s0 = E.createInitialTobState("Q-HEAT");
  let s: E.TobGameState = {
    ...s0,
    player: { ...s0.player, temp: 117360, burnTurns: 2 },
  };
  s = E.performWait(s);
  check(
    "A scorched body is held to its ceiling",
    (s.player.temp ?? 0) <= E.BODY_TEMP_MAX,
    `${s.player.temp}`,
  );
  let burning = 0;
  for (let i = 0; i < 60; i++) {
    s = E.performWait({ ...s, player: { ...s.player, hp: s.player.maxHp } });
    if (s.player.burnTurns > 0) burning = i + 1;
  }
  check(
    "...and stops burning within a few dozen turns",
    burning < 30,
    `last burned on turn ${burning}`,
  );
}

// ── 5. Every new-size zone can walk from its arrival to its down-stairs ───────────
{
  const open = (t: E.TileCell) => E.isWalkableTile(t.kind) || t.kind === "door";
  const reaches = (s: E.TobGameState, goal: number) => {
    const { w, h } = E.getMapDims(s);
    const seen = new Uint8Array(w * h);
    const stack = [s.player.y * w + s.player.x];
    seen[stack[0]] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      if (i === goal) return true;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = (i % w) + dx;
          const y = Math.floor(i / w) + dy;
          const j = y * w + x;
          if (
            x >= 0 &&
            y >= 0 &&
            x < w &&
            y < h &&
            !seen[j] &&
            open(s.tiles[j])
          ) {
            seen[j] = 1;
            stack.push(j);
          }
        }
    }
    return false;
  };
  let zones = 0;
  let cut = 0;
  for (const seed of ["Q-STAIRS-A", "Q-STAIRS-B"]) {
    const s0 = E.createInitialTobState(seed);
    for (const t of s0.overworld.filter(
      (o, i) => i % 9 === 0 || o.landmarkId,
    )) {
      let s = enterAt(s0, t.x, t.y);
      for (let d = 0; d <= 5; d++) {
        const at = s.tiles.findIndex((c) => c.kind === "stairs_down");
        if (at < 0) break;
        zones++;
        if (!reaches(s, at)) cut++;
        s = descend(s);
      }
    }
  }
  check(
    "No zone walls its arrival off from its down-stairs",
    cut === 0,
    `${cut} of ${zones}`,
  );
}

// ── 6. The Chrome Pyramid swings like the rest of the deep ────────────────────────
{
  const s0 = E.createInitialTobState("Q-PYRAMID");
  let pyr: E.TobActor | undefined;
  for (const t of s0.overworld) {
    if (pyr) break;
    let s = enterAt(s0, t.x, t.y);
    for (let d = 1; d <= 5 && !pyr; d++) {
      if (s.tiles.findIndex((c) => c.kind === "stairs_down") < 0) break;
      s = descend(s);
      pyr = s.enemies.find((e) => e.name.includes("Chrome Pyramid"));
    }
  }
  const rack = pyr?.bodyParts.find((bp) =>
    /Swarm Rack/i.test(bp.equipped?.name ?? ""),
  )?.equipped;
  check(
    "A Pyramid swings its salvo at PV 10, capped at 13",
    rack?.basePV === 10 && rack?.maxPV === 13,
    `${rack?.diceCount}d${rack?.diceSides} PV ${rack?.basePV}/${rack?.maxPV}`,
  );
  if (pyr && rack) {
    const s = E.createInitialTobState("Q-PYRAMID-SAVE");
    const oldPyr = {
      ...pyr,
      bodyParts: pyr.bodyParts.map((bp) =>
        bp.equipped === rack
          ? {
              ...bp,
              equipped: { ...rack, diceCount: 3, basePV: 16, maxPV: 22 },
            }
          : bp,
      ),
    };
    const back = E.hydrateTobPayload(
      JSON.parse(
        JSON.stringify(
          E.serializeTobPayload({ ...s, enemies: [...s.enemies, oldPyr] })
            .payload,
        ),
      ),
    );
    const again = back?.enemies
      .find((e) => e.id === pyr!.id)
      ?.bodyParts.find((bp) =>
        /Swarm Rack/i.test(bp.equipped?.name ?? ""),
      )?.equipped;
    check(
      "A saved Pyramid with the old salvo is retuned on load",
      again?.basePV === 10 && again?.diceCount === 2,
    );
  }
}

// ── 6b. Pyramids stay rare enough to plan around ───────────────────────────────
{
  let worstSpire5 = 0;
  let worstDeep = 0;
  for (let i = 0; i < 12; i++) {
    const s0 = E.createInitialTobState(`Q-PYR-${i}`);
    const spire = s0.overworld.find((t) => t.landmarkId === "spindle_spire")!;
    let s = enterAt({ ...s0, cherubBroken: i % 2 === 0 }, spire.x, spire.y);
    for (let d = 1; d <= 6; d++) {
      s = descend(s);
      const n = s.enemies.filter((e) =>
        e.name.includes("Chrome Pyramid"),
      ).length;
      if (d === 5) worstSpire5 = Math.max(worstSpire5, n);
      if (d === 6) worstDeep = Math.max(worstDeep, n);
    }
  }
  check(
    "At most one Pyramid guards the Cherub's Sanctum",
    worstSpire5 <= 1,
    `${worstSpire5}`,
  );
  check("At most two on the Pylon's floor", worstDeep <= 2, `${worstDeep}`);
}

// ── 7. One whole run, start to finish, with real actions ─────────────────────────
{
  const bot = new Pilgrim(
    E.createInitialTobState("QUESTLINE-1", {
      ...E.DEFAULT_BUILD,
      playMode: "roleplay",
    }),
    { assist: true },
  );
  let outcome = "complete";
  try {
    runMainline(bot);
  } catch (err) {
    outcome = (err as Error).message;
  }
  const act2 = bot.s.quests.find((q) => q.id === ACT2_QUEST_ID);
  check(
    "The pilgrim plays the whole questline through to the weir",
    outcome === "complete" &&
      bot.s.pylonEnding === "weir" &&
      Boolean(act2?.completed),
    `${outcome}; T${bot.s.turn} L${bot.s.player.level}`,
  );
}

console.log(`\nQuestline: ${passed} checks passed.`);
