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
  const guard = s.enemies.find(
    (e) => e.isGuardian && e.inventory.some((i) => i.id === "act2-regulator"),
  );
  check(
    "Once Act II asks, a named guardian holds the Regulator there",
    Boolean(guard) && !s.groundItems.some((i) => i.id === "act2-regulator"),
    guard?.name,
  );
  check(
    "...hostile however well its kind thinks of you",
    E.isHostileToPlayer(
      { ...s, factionRep: { ...s.factionRep, [guard!.faction]: 1000 } },
      guard!,
    ),
  );
  // Bled out, it spills the part like any pack.
  s = {
    ...s,
    enemies: s.enemies.map((e) =>
      e === guard ? { ...e, hp: 1, bleedTurns: 3 } : e,
    ),
  };
  for (let i = 0; i < 6 && s.enemies.some((e) => e.isGuardian); i++)
    s = E.performWait(s);
  const reg = s.groundItems.filter((i) => i.id === "act2-regulator");
  check("Its death spills the Regulator", reg.length === 1);
  // Take it up to -1 and leave it there (quest goods cannot be dropped, so it goes into -1's cache by hand,
  // as a box or a companion would hold it), then come back down: no second Regulator.
  const w = E.getMapDims(s).w;
  // Whatever else it dropped lies on the same tile: lift things until the Regulator comes up.
  s = { ...s, player: { ...s.player, x: reg[0].x!, y: reg[0].y! } };
  for (
    let i = 0;
    i < 8 && !s.player.inventory.some((it) => it.id === "act2-regulator");
    i++
  )
    s = E.performPickup(s);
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
    "Lost from the world altogether, it comes back with a guardian",
    s.enemies.filter(
      (e) => e.isGuardian && e.inventory.some((i) => i.id === "act2-regulator"),
    ).length === 1,
  );
}

// ── 1b. The Filter-Heart's guardian on a floor first walked in Act II ───────────
{
  const s0 = E.createInitialTobState("Q-HEART");
  const gp = s0.overworld.find((t) => t.landmarkId === "golgotha_pit")!;
  let s = enterAt(
    { ...s0, quests: [...s0.quests, act2Quest(ACT2_STEP.PARTS)] },
    gp.x,
    gp.y,
  );
  for (let d = 1; d <= 3; d++) s = descend(s);
  s = E.performWait(s);
  const g = s.enemies.filter(
    (e) =>
      e.isGuardian && e.inventory.some((i) => i.id === "act2-filter-heart"),
  );
  check(
    "A fresh Golgotha Pit -3 puts the Filter-Heart in one guardian's keeping",
    g.length === 1 && !g[0].isBoss,
    g[0]?.name,
  );
}

// ── 2. The Fourth-Reign Slate ─────────────────────────────────────────────────────
{
  let slagged = 0;
  let decoded = 0;
  let legible = 0;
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
    // Out in the dunes, well away from any shrine.
    s = E.performExamineItem(E.performExitToOverworld(s), slate.id);
    if (!s.player.inventory.some((it) => it.id === slate.id)) slagged++;
    if (s.player.inventory.some((it) => it.id === slate.id && !it.unidentified))
      legible++;
    if (s.fourthNameKnown) decoded++;
  }
  check(
    "A fumbled examine never slags the Slate",
    slagged === 0,
    `${legible}/200 made legible at INT 1`,
  );
  check("Legible, it does not read away from a shrine", decoded === 0);
  // Beside a town's shrine, it reads.
  const s0 = E.createInitialTobState("Q-SLATE-SHRINE");
  const { w } = E.getMapDims(s0);
  const shrine = s0.tiles.findIndex((t) => t.kind === "shrine");
  const beside = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]
    .map((d) => shrine + d)
    .find(
      (i) =>
        E.isWalkableTile(s0.tiles[i].kind) &&
        !s0.enemies.some((e) => e.y * w + e.x === i),
    );
  const s = E.performWait({
    ...s0,
    quests: [...s0.quests, act2Quest(ACT2_STEP.NAME)],
    player: {
      ...s0.player,
      x: beside! % w,
      y: Math.floor(beside! / w),
      inventory: [
        ...s0.player.inventory,
        {
          id: "act2-fourth-slate",
          name: "Fourth-Reign Override Slate",
          kind: "relic",
          glyph: "*",
          color: "#c084fc",
          valueDrams: 35,
          questId: ACT2_QUEST_ID,
        } as E.TobItem,
      ],
    },
  });
  check(
    "Beside a Sultan Shrine, the legible Slate gives the Fourth Name",
    Boolean(s.fourthNameKnown) && s.fourthNamePath === "slate",
  );
}

// ── 2b. The Fourth Name bought ───────────────────────────────────────────────
{
  const s0 = E.createInitialTobState("Q-BUY");
  const folk = s0.enemies.find(
    (e) =>
      !E.isHostileToPlayer(s0, e) &&
      !e.isFollower &&
      !E.isTownElder(s0, e) &&
      !e.isMerchant,
  )!;
  const base: E.TobGameState = {
    ...s0,
    quests: [...s0.quests, act2Quest(ACT2_STEP.NAME)],
    factionRep: { ...s0.factionRep, [folk.faction]: 60, zealots: 0 },
    enemies: s0.enemies.map((e) =>
      e.id === folk.id ? { ...e, waterRitualDone: true } : e,
    ),
  };
  const poor = E.performRitualBuyFourthName(
    { ...base, player: { ...base.player, waterDrams: 10 } },
    folk.id,
  );
  check("Too poor, the name is not sold", !poor.fourthNameKnown);
  const rich = E.performRitualBuyFourthName(
    { ...base, player: { ...base.player, waterDrams: 100 } },
    folk.id,
  );
  check(
    "Bought, it costs 80 drams and 100 Zealot standing",
    Boolean(rich.fourthNameKnown) &&
      rich.player.waterDrams === 20 &&
      rich.factionRep.zealots === -100 &&
      rich.fourthNamePath === "bought",
  );
  check(
    "It is not on offer before Act II asks for it",
    E.getFourthNameRefusal({ ...base, quests: s0.quests }, folk) === "Not now",
  );
  const secret = E.performRitualBuySecret(
    { ...base, player: { ...base.player, waterDrams: 100 } },
    folk.id,
  );
  check(
    "An ordinary secret no longer carries the name",
    !secret.fourthNameKnown,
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

// ── 6c. The Cherub telegraphs its Gilded Reaping ─────────────────────────────────
{
  const s0 = E.createInitialTobState("Q-REAP-SRC");
  const spire = s0.overworld.find((t) => t.landmarkId === "spindle_spire")!;
  let z = enterAt(s0, spire.x, spire.y);
  for (let d = 1; d <= 5; d++) z = descend(z);
  const cherub = z.enemies.find((e) => e.isBoss)!;
  check(
    "The Cherub's everyday halberd is trimmed to PV 9/12",
    cherub.naturalWeapon?.basePV === 9 && cherub.naturalWeapon?.maxPV === 12,
  );
  const arena = (seed: string): E.TobGameState => {
    const s = E.createInitialTobState(seed);
    const { w } = E.getMapDims(s);
    const p = s.player;
    const tiles = s.tiles.slice();
    for (let y = p.y - 3; y <= p.y + 3; y++)
      for (let x = p.x - 3; x <= p.x + 4; x++)
        tiles[y * w + x] = { kind: "floor", glyphVariant: 0 } as E.TileCell;
    return {
      ...s,
      tiles,
      enemies: [
        {
          ...cherub,
          id: "cher",
          x: p.x + 1,
          y: p.y,
          specialCooldown: 99,
          hp: 999,
          maxHp: 999,
        },
      ],
      player: { ...p, hp: 400, maxHp: 400 },
    };
  };
  let s = arena("Q-REAP");
  const { w } = E.getMapDims(s);
  let raisedAt = -1;
  for (let i = 0; i < 12 && raisedAt < 0; i++) {
    s = E.performWait(s);
    if (s.enemies[0].windup) raisedAt = i;
  }
  const here = s.player.y * w + s.player.x;
  check(
    "Beside its prey, the Cherub raises the halberd and marks the tiles around it",
    raisedAt >= 0 &&
      E.getTelegraphedTiles(s).has(here) &&
      s.logs.some((l) => l.text.includes("raises its halberd")),
  );
  check(
    "...and does not strike in the same turn",
    s.player.hp > 400 - 30 ||
      !s.logs.slice(-3).some((l) => l.text.includes("gilded arc")),
  );
  // Step out of the marked ring: the arc cuts air.
  const out = E.performMoveOrAttack(s, -1, 0);
  const swung = E.performWait(out);
  check(
    "A pilgrim who steps away takes nothing from the Reaping",
    !swung.enemies[0].windup &&
      !swung.logs.some((l) => l.text.includes("Gilded Reaping cuts")),
  );
  const stood = E.performWait(E.performWait(s));
  const reapLine = stood.logs.find((l) =>
    l.text.includes("Gilded Reaping cuts"),
  );
  check(
    "One who stands in it is struck, and the marks clear",
    Boolean(reapLine) && E.getTelegraphedTiles(stood).size === 0,
    reapLine?.text,
  );
}

// ── 6d. The Pylon answers nothing before Act II is done ───────────────────────────
{
  const s0 = E.createInitialTobState("Q-PYLON");
  const part = (id: string) =>
    ({
      id,
      name: id,
      kind: "relic",
      glyph: "*",
      color: "#fff",
      valueDrams: 0,
      questId: ACT2_QUEST_ID,
    }) as E.TobItem;
  const ready: E.TobGameState = {
    ...s0,
    quests: [...s0.quests, act2Quest(ACT2_STEP.PYLON)],
    fourthNameKnown: true,
    player: {
      ...s0.player,
      inventory: [
        ...s0.player.inventory,
        part("act2-regulator"),
        part("act2-filter-heart"),
      ],
    },
  };
  for (const ending of ["weir", "ascend", "flood"] as const) {
    const early = E.performResolvePylon(s0, ending);
    const nameless = E.performResolvePylon(
      { ...ready, fourthNameKnown: false },
      ending,
    );
    check(
      `${ending}: refused before Act II and without the Fourth Name`,
      !early.pylonEnding &&
        !nameless.pylonEnding &&
        early.logs.some((l) => l.text.includes("lattice is deaf")),
    );
    const done = E.performResolvePylon(ready, ending);
    check(
      `${ending}: taken once ready, spending the hardware`,
      done.pylonEnding === ending &&
        !done.player.inventory.some((i) => i.id === "act2-regulator"),
    );
  }
  check("Nothing is missing once ready", E.getPylonMissing(ready).length === 0);

  // What the endings leave behind, in surface ground first walked after them.
  const wild = s0.overworld.filter(
    (t) =>
      !t.landmarkId &&
      t.biome !== "settlement" &&
      typeof t.historicSiteSultanIdx !== "number",
  );
  const salty = wild.filter(
    (t) =>
      t.biome === "fungal_marshes" ||
      t.biome === "brine_reef" ||
      t.biome === "salt_canyons",
  );
  const brackish = (s: E.TobGameState) =>
    s.tiles.filter((t) => t.liquid?.kind === "brackish_water").length;
  const weir = E.performResolvePylon(
    { ...ready, factionRep: { ...ready.factionRep, zealots: -300 } },
    "weir",
  );
  let saltyBefore = 0;
  let saltyAfter = 0;
  for (const t of salty.slice(0, 6)) {
    saltyBefore += brackish(enterAt(ready, t.x, t.y));
    saltyAfter += brackish(enterAt(weir, t.x, t.y));
  }
  check(
    "Weir: new surface ground's wild pools run fresh",
    saltyBefore > 0 && saltyAfter === 0,
    `${saltyBefore} -> ${saltyAfter} brackish pools`,
  );
  check(
    "Weir: the Zealots forgive (standing at least neutral)",
    (weir.factionRep.zealots ?? 0) >= 0,
  );

  const flood = E.performResolvePylon(ready, "flood");
  let dryBefore = 0;
  let dryAfter = 0;
  let foesBefore = 0;
  let foesAfter = 0;
  for (const t of wild.slice(0, 8)) {
    const a = enterAt(ready, t.x, t.y);
    const b = enterAt(flood, t.x, t.y);
    dryBefore += brackish(a);
    dryAfter += brackish(b);
    foesBefore += a.enemies.length;
    foesAfter += b.enemies.length;
  }
  check(
    "Flood: new surface ground holds brackish basins",
    dryAfter > dryBefore + 20,
    `${dryBefore} -> ${dryAfter}`,
  );
  check(
    "Flood: and more creatures roam it",
    foesAfter > foesBefore,
    `${foesBefore} -> ${foesAfter}`,
  );
  const skin = E.makeVesselItem(
    { nextId: 9001 },
    "waterskin",
    "brackish_water",
    4,
  );
  const sip = (st: E.TobGameState) =>
    E.performDrinkVessel(
      {
        ...st,
        player: {
          ...st.player,
          thirst: 50,
          waterDrams: 0,
          mutations: [],
          inventory: [...st.player.inventory, skin],
        },
      },
      skin.id,
      true,
    );
  check(
    "Flood: brine drinks clean",
    sip(flood).logs.some((l) => l.text.includes("clean dram")) &&
      !sip(ready).logs.some((l) => l.text.includes("clean dram")),
  );

  const asc = E.performResolvePylon(ready, "ascend");
  check(
    "Ascend: the run ends there, with the pilgrim's epitaph",
    Boolean(asc.victory) &&
      !E.performDismissVictory(asc).victoryDismissed &&
      (asc.victorySummary ?? "").includes(asc.player.name),
    asc.victorySummary?.slice(0, 90),
  );
}

// ── 6b. A Water Guild grudge shuts every town: the journal has to say so ──────────
{
  const s = E.createInitialTobState("QUESTLINE-GRUDGE", { ...E.DEFAULT_BUILD, playMode: "roleplay" });
  const main = s.quests.find((q) => q.kind === "main")!;
  const at = (merchants: number, progress: number, oathbreaker = false) => {
    const t = { ...s, player: { ...s.player, oathbreaker }, factionRep: { ...s.factionRep, merchants } };
    return { days: E.getTownGrudgeDays(t), task: E.getQuestTask(t, { ...main, progress }) };
  };
  const { WORD, CHERUB } = MAIN_STEP;
  check("Towns at peace: no grudge, plain journal", at(0, WORD).days === null && !/grudge/.test(at(0, WORD).task));
  check("Below zero: counted in days, on the steps that need an elder", at(-25, WORD).days === 2 && /about 2 days/.test(at(-25, WORD).task) && !/grudge/.test(at(-25, CHERUB).task), at(-25, WORD).task);
  check("An Oathbreaker is promised nothing", at(-25, WORD, true).days === Infinity && !/cools/.test(at(-25, WORD, true).task));
}

// ── 6c. A dead elder is replaced: four murders must not end the main quest ─────────
{
  const s = E.createInitialTobState("QUESTLINE-ELDER", { ...E.DEFAULT_BUILD, playMode: "roleplay" });
  const reenter = (from: E.TobGameState) => E.performEnterZone(E.performExitToOverworld(from));
  const elders = (t: E.TobGameState) => t.enemies.filter((e) => E.isTownElder(t, e));
  const old = elders(s)[0]!;
  check("A living elder keeps the seat", elders(reenter(s)).map((e) => e.id).join() === old.id);
  const heir = reenter({ ...s, enemies: s.enemies.filter((e) => e.id !== old.id) });
  check("With the elder dead, someone else speaks for the town", elders(heir).length === 1 && elders(heir)[0].id !== old.id, elders(heir)[0]?.name);
  const asked = E.performAskElder(heir, elders(heir)[0]?.id ?? "");
  const main = (t: E.TobGameState) => t.quests.find((q) => q.kind === "main")!;
  check("...and hears the main quest", asked !== heir && asked.logs.length > heir.logs.length && main(asked).progress >= main(heir).progress);
  const empty = reenter({ ...s, enemies: [] });
  check("An emptied town gets one off the road", elders(empty).length === 1, elders(empty)[0]?.name);
  check("...once", elders(reenter(empty)).length === 1);
}

// ── 6d. Followers arrive once each, and old saves shed their doubles ───────────────
{
  const s0 = E.createInitialTobState("QUESTLINE-RETINUE", { ...E.DEFAULT_BUILD, playMode: "roleplay" });
  const pal = { ...s0.enemies[0], id: "pal-1", isFollower: true, name: "Salt Hound" };
  let s: E.TobGameState = { ...s0, enemies: [pal] };
  const pals = (t: E.TobGameState) => t.enemies.filter((e) => e.id === "pal-1").length;
  const down = s.tiles.findIndex((t) => t.kind === "stairs_down");
  const { w } = E.getMapDims(s);
  const below = E.performStairs({ ...s, player: { ...s.player, x: down % w, y: Math.floor(down / w) } }, "down");
  check("One follower goes down new stairs, one arrives", below.depth === 1 && pals(below) === 1, `${pals(below)}`);
  s = E.performExitToOverworld(s);
  s = E.performEnterZone({ ...s, owX: s.owX + (s.owX > 1 ? -1 : 1) });
  check("...and one arrives on new ground from the world map", s.viewMode === "local" && pals(s) === 1, `${pals(s)}`);
  const loaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload({ ...below, enemies: [...below.enemies, pal, pal] }).payload)))!;
  check("A save full of doubles loads with one of each", pals(loaded) === 1, `${pals(loaded)}`);
}

// ── 6e. A walk goes to the Pylon or round it, never through it ─────────────────────
{
  const s0 = E.createInitialTobState("QUESTLINE-WALK", { ...E.DEFAULT_BUILD, playMode: "roleplay" });
  const { w } = E.getMapDims(s0);
  const at = (x: number, y: number) => y * w + x;
  const tiles = s0.tiles.map((t, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    if (x < 5 || x > 11 || y < 5 || y > 9) return t;
    return { kind: "floor" as const, isAscensionPylon: x === 8 && y === 7 };
  });
  const s = { ...s0, tiles, enemies: [], explored: new Uint8Array(s0.explored.length).fill(1), player: { ...s0.player, x: 6, y: 7 } } as E.TobGameState;
  const past = E.getClickWalkPath(s, 10, 7);
  check("A walk past the Pylon goes round it", past.length > 0 && !past.some((p) => at(p.x, p.y) === at(8, 7)), `${past.length} steps`);
  check("...and a walk to it still arrives", E.getClickWalkPath(s, 8, 7).some((p) => p.x === 8 && p.y === 7));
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
