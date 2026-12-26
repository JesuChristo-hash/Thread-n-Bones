/**
 * Multi-zone systems playtest runner for Caverns of Tob: real, repeatable gameplay loops
 * that tend to break across zone transitions, borders, reloads, and town interactions.
 *
 * Run: npx tsx scripts/playtest-tob-systems.ts [scenario|all] [seed]
 * Scenarios: becoming-nook, edge-hiking, burrow-recoiler, survival-arts, checkpoint-reload
 */
import * as E from "../src/utils/tobEngine";
import { getBoiledYield, getVesselDrams } from "../src/utils/tob/tobLiquids";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";

const AROUND: ReadonlyArray<readonly [number, number]> = [
  [0, -1], [1, 0], [0, 1], [-1, 0],
  [1, 1], [-1, -1], [1, -1], [-1, 1],
];

const must = (ok: unknown, why: string) => {
  if (!ok) throw new PilgrimStuck(why);
};

const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const said = (bot: Pilgrim, n = 2) =>
  bot.s.logs.slice(-n).map((l) => l.text).join(" | ");

function openBeside(bot: Pilgrim, x: number, y: number): { x: number; y: number } | undefined {
  const { w } = E.getMapDims(bot.s);
  return AROUND.map(([dx, dy]) => ({ x: x + dx, y: y + dy })).find((c) => {
    const t = bot.s.tiles[c.y * w + c.x];
    return t && E.isWalkableTile(t.kind) && !t.liquid && !bot.s.enemies.some((e) => e.x === c.x && e.y === c.y);
  });
}

/** Staged move: puts the pilgrim on a tile and looks round from there, or every "in sight" rule reads the old tile. */
function placePilgrim(bot: Pilgrim, x: number, y: number): void {
  const s: E.TobGameState = {
    ...bot.s,
    player: { ...bot.s.player, x, y },
    visible: new Uint8Array(bot.s.visible.length),
    explored: new Uint8Array(bot.s.explored),
  };
  E.computeFov(s.tiles, x, y, E.getStateFovRadius(s), s.visible, s.explored);
  bot.s = s;
}

function reloadCheck(bot: Pilgrim, label: string): void {
  const before = bot.s;
  bot.fuzzReload();
  must(bot.s.turn === before.turn, `${label}: turn drifted across reload`);
}

/** Ensures at least one follower travels beside the pilgrim. Returns its id. */
function makeFollower(bot: Pilgrim, tag = "sys-pal"): string {
  const existing = bot.s.enemies.find((e) => e.isFollower && e.hp > 0);
  if (existing) return existing.id;
  const spot = openBeside(bot, bot.s.player.x, bot.s.player.y);
  must(spot, "no open tile beside pilgrim for companion");
  const base = E.createInitialTobState(`PAL-${tag}`).enemies.find((e) => !e.isMerchant && !e.isBoss && !e.isGuardian) ?? bot.s.enemies[0];
  const pal: E.TobActor = {
    ...structuredClone(base),
    id: `follower-${tag}`,
    name: "Salt Hound",
    faction: "player",
    isFollower: true,
    isMerchant: false,
    isBoss: false,
    isGuardian: false,
    x: spot!.x,
    y: spot!.y,
    hp: 60,
    maxHp: 60,
  };
  bot.s = { ...bot.s, enemies: [...bot.s.enemies, pal] };
  bot.mark("staged: Salt Hound follower added for transit invariant check");
  return pal.id;
}

function walkToBecomingNook(bot: Pilgrim): void {
  const findNook = () => bot.s.tiles.findIndex((t) => Boolean(t.isBecomingNook));
  if (findNook() < 0) bot.explore(() => findNook() >= 0, 2000);
  const idx = findNook();
  must(idx >= 0, `no Becoming Nook found in ${bot.s.zoneName}`);
  const { w } = E.getMapDims(bot.s);
  const nx = idx % w;
  const ny = Math.floor(idx / w);
  if (cheb(bot.s.player, { x: nx, y: ny }) <= 1) return;
  // No path is offered over ground not yet seen: find the way there first.
  if (bot.s.explored[idx] !== 1) bot.explore(() => bot.s.explored[idx] === 1, 2000);
  const stand = AROUND.map(([dx, dy]) => ({ x: nx + dx, y: ny + dy }))
    .filter((c) => {
      const t = bot.s.tiles[c.y * w + c.x];
      return t && E.isWalkableTile(t.kind);
    })
    .sort((a, b) => cheb(a, bot.s.player) - cheb(b, bot.s.player));
  for (const c of stand) {
    if (bot.walkTo(c.x, c.y, 400)) return;
  }
  const spot = openBeside(bot, nx, ny);
  must(spot, "Becoming Nook is walled off");
  placePilgrim(bot, spot!.x, spot!.y);
  bot.mark("staged: stepped beside Becoming Nook after path was blocked");
}

/** Walks from inside a 64x40 surface map to a target cardinal edge and steps across it. */
function crossBorder(bot: Pilgrim, dx: number, dy: number): void {
  const { w, h } = E.getMapDims(bot.s);
  must(w === E.SURFACE_MAP_W && h === E.SURFACE_MAP_H, `expected 64x40 surface map, got ${w}x${h}`);
  const fromOwX = bot.s.owX;
  const fromOwY = bot.s.owY;
  const followersBefore = bot.s.enemies.filter((e) => e.isFollower && e.hp > 0).length;

  // Clear hostiles first so crossing is not refused by hasVisibleHostile.
  if (bot.hostileInSight()) bot.fight();

  // Find an open border cell on the requested edge.
  const candidates: Array<{ x: number; y: number }> = [];
  if (dx === 1) for (let y = 1; y < h - 1; y++) candidates.push({ x: w - 1, y });
  else if (dx === -1) for (let y = 1; y < h - 1; y++) candidates.push({ x: 0, y });
  else if (dy === 1) for (let x = 1; x < w - 1; x++) candidates.push({ x, y: h - 1 });
  else if (dy === -1) for (let x = 1; x < w - 1; x++) candidates.push({ x, y: 0 });

  const open = candidates
    .filter((c) => {
      const t = bot.s.tiles[c.y * w + c.x];
      return t && E.isWalkableTile(t.kind) && t.liquid?.kind !== "lava" && t.liquid?.kind !== "acid";
    })
    .sort((a, b) => cheb(a, bot.s.player) - cheb(b, bot.s.player));
  must(open.length > 0, `no open border cell on (${dx},${dy}) edge of ${bot.s.zoneName}`);

  let reached = false;
  for (const c of open.slice(0, 8)) {
    if (bot.walkTo(c.x, c.y, 400)) {
      reached = true;
      break;
    }
    // Explore a bit to chart border tiles if path was uncharted.
    if (bot.s.explored[c.y * w + c.x] !== 1) {
      bot.explore(() => bot.s.explored[c.y * w + c.x] === 1, 800);
      if (bot.walkTo(c.x, c.y, 400)) {
        reached = true;
        break;
      }
    }
  }
  if (!reached) {
    // Fallback: move directly onto the nearest open border cell only after verifying one exists.
    const c = open[0];
    placePilgrim(bot, c.x, c.y);
    bot.mark(`staged: moved to open border (${c.x},${c.y}) on ${bot.s.zoneName}`);
  }

  if (bot.hostileInSight()) bot.fight();
  bot.act((s) => E.performMoveOrAttack(s, dx, dy));

  must(bot.s.owX === fromOwX + dx && bot.s.owY === fromOwY + dy, `edge step (${dx},${dy}) did not cross: (${fromOwX},${fromOwY}) -> (${bot.s.owX},${bot.s.owY}); ${said(bot)}`);
  must(bot.s.depth === 0, `edge step changed depth to ${bot.s.depth}`);
  const nd = E.getMapDims(bot.s);
  const landed = bot.s.tiles[bot.s.player.y * nd.w + bot.s.player.x];
  must(landed && E.isWalkableTile(landed.kind), `landed on non-walkable tile ${landed?.kind} in ${bot.s.zoneName}`);

  const followersAfter = bot.s.enemies.filter((e) => e.isFollower && e.hp > 0).length;
  must(followersAfter === followersBefore, `follower count changed across border: ${followersBefore} -> ${followersAfter}`);

  const cachedFollowers = Object.entries(bot.s.zoneCache)
    .filter(([k]) => k !== `${bot.s.owX}:${bot.s.owY}:${bot.s.subX ?? 1}:${bot.s.subY ?? 1}:${bot.s.depth}`)
    .reduce((n, [, z]) => n + (z.enemies ?? []).filter((e) => e.isFollower).length, 0);
  must(cachedFollowers === 0, `${cachedFollowers} follower(s) left in zoneCache after crossing`);
}

const SCENARIOS: Record<string, (seed: string) => Pilgrim> = {
  /** True Kin Becoming Nook loop: redeem credit wedge, install equipment_rack, wear rack gear across strata + reload, uninstall cleanly. */
  "becoming-nook": (seed) => {
    let lastBot: Pilgrim | null = null;
    for (const presetId of ["praetorian", "artifex"] as const) {
      const preset = E.CHARACTER_PRESETS.find((p) => p.id === presetId)!.build;
      const bot = new Pilgrim(
        E.createInitialTobState(`${seed}-${presetId}`, { ...preset, playMode: "roleplay" }),
        { assist: true, reloadEvery: 250 },
      );
      lastBot = bot;
      const town = bot.homeTown();
      bot.goTo({ x: town.x, y: town.y });
      walkToBecomingNook(bot);

      // Give a credit wedge if none present so we can test redemption -> license +2 -> equipment_rack (cost 3).
      let wedge = bot.s.player.inventory.find((it) => it.isCreditWedge);
      if (!wedge) {
        const tpl = E.ITEM_TEMPLATES.find((t) => t.isCreditWedge);
        wedge = tpl
          ? E.createItemFromTemplate({ ...bot.s }, tpl)
          : {
              id: `sys-wedge-${presetId}`,
              name: "Cybernetic Credit Wedge",
              kind: "relic",
              glyph: "+",
              color: "#22d3ee",
              valueDrams: 80,
              weight: 1,
              isCreditWedge: true,
              description: "Test credit wedge.",
            };
        bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, wedge] } };
        bot.mark(`staged: ${presetId} handed Cybernetic Credit Wedge`);
      }
      const licBefore = bot.s.player.licenseTier ?? 4;
      bot.act((s) => E.performRedeemCreditWedge(s, wedge!.id));
      must((bot.s.player.licenseTier ?? 4) === licBefore + 2, `${presetId}: licenseTier ${licBefore} -> ${bot.s.player.licenseTier}`);
      must(!bot.s.player.inventory.some((it) => it.id === wedge!.id), `${presetId}: credit wedge not consumed`);

      // Ensure 30 drams for clinic fabrication.
      if (bot.s.player.waterDrams < 35) {
        bot.s = { ...bot.s, player: { ...bot.s.player, waterDrams: 40 } };
        bot.mark(`staged: ${presetId} topped up to 40 dr for Nook fee`);
      }
      bot.act((s) => E.performInstallCybernetic(s, "equipment_rack"));
      must(E.hasCybernetic(bot.s.player, "equipment_rack"), `${presetId}: equipment_rack not installed (${said(bot)})`);
      must(
        bot.s.player.bodyParts.some((bp) => bp.id === "back_rack") &&
          bot.s.player.bodyParts.some((bp) => bp.id === "arm_rack"),
        `${presetId}: equipment_rack slots missing`,
      );
      must(
        (bot.s.chronicle ?? []).some((c) => c.kind === "becoming"),
        `${presetId}: becoming chronicle milestone missing`,
      );

      // Put a piece of arm armor onto the servo utility arm, descend, reload, return, and uninstall.
      const bracerTpl = E.ITEM_TEMPLATES.find((t) => t.kind === "armor" && t.slot === "arm")!;
      const bracer = { ...E.createItemFromTemplate({ ...bot.s }, bracerTpl), id: `sys-rack-arm-${presetId}` };
      bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, bracer] } };
      bot.act((s) => E.performUseOrEquipItem(s, bracer.id, "arm_rack"));
      must(
        bot.s.player.bodyParts.find((bp) => bp.id === "arm_rack")?.equipped?.id === bracer.id,
        `${presetId}: could not equip gear onto arm_rack`,
      );

      bot.stairs("down");
      for (let i = 0; i < 3; i++) bot.act(E.performWait);
      reloadCheck(bot, `${presetId}-stratum-1`);
      must(
        bot.s.player.bodyParts.find((bp) => bp.id === "arm_rack")?.equipped?.id === bracer.id,
        `${presetId}: arm_rack gear lost across reload`,
      );
      bot.stairs("up");
      walkToBecomingNook(bot);
      bot.act((s) => E.performUninstallCybernetic(s, "equipment_rack"));
      must(!E.hasCybernetic(bot.s.player, "equipment_rack"), `${presetId}: equipment_rack still installed after extract`);
      must(!bot.s.player.bodyParts.some((bp) => bp.id === "arm_rack" || bp.id === "back_rack"), `${presetId}: rack slots remained after extract`);
      must(bot.s.player.inventory.some((it) => it.id === bracer.id), `${presetId}: rack gear not returned to pack`);
      must(bot.s.player.inventory.some((it) => it.cyberneticId === "equipment_rack"), `${presetId}: reclaimed equipment_rack wedge missing`);
      reloadCheck(bot, `${presetId}-post-extract`);
      bot.mark(`${presetId}: Becoming Nook loop verified (wedge -> install -> rack gear -> -1 + reload -> extract)`);
    }
    return lastBot!;
  },

  /** Phase 24B 64x40 screen-edge hiking across all 4 cardinal borders with a companion in tow. */
  "edge-hiking": (seed) => {
    const bot = new Pilgrim(
      E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }),
      { assist: true, reloadEvery: 250 },
    );
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y });
    makeFollower(bot, "hiker");

    // Verify world-edge refusal at owX=0 costs no time.
    const edgeState: E.TobGameState = { ...bot.s, owX: 0, player: { ...bot.s.player, x: 0 } };
    const refused = E.performMoveOrAttack(edgeState, -1, 0);
    must(refused.owX === 0 && refused.turn === edgeState.turn, "world-edge crossing was not refused cleanly");

    // Cross east -> south -> west -> north to exercise every cardinal border.
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const targetX = bot.s.owX + dx;
      const targetY = bot.s.owY + dy;
      must(targetX >= 0 && targetX < E.OW_W && targetY >= 0 && targetY < E.OW_H, `border test drifted off world edge at (${targetX},${targetY})`);
      crossBorder(bot, dx, dy);
      reloadCheck(bot, `edge-${dx},${dy}`);
    }
    bot.mark(`crossed all 4 cardinal borders back to (${bot.s.owX},${bot.s.owY}) with companion intact`);
    return bot;
  },

  /** Burrowing claws through real stone/salt walls (tripping Firedamp), plus Oakhaven & Reprogrammable Recoiler jumps. */
  "burrow-recoiler": (seed) => {
    const build: E.CharacterBuildConfig = {
      ...E.DEFAULT_BUILD,
      playMode: "roleplay",
      mutations: ["burrowing_claws", "domination", "carapace"],
    };
    const bot = new Pilgrim(E.createInitialTobState(seed, build), { assist: true });
    must(E.hasDiggingClaws(bot.s.player), "pilgrim lacks burrowing_claws");

    // Give Oakhaven Recoiler + Reprogrammable Recoiler + cells.
    const oakTpl = E.ITEM_TEMPLATES.find((t) => t.recoilerKind === "oakhaven")!;
    const oakRec = { ...E.createItemFromTemplate({ ...bot.s }, oakTpl), id: "sys-oak-rec" };
    const repRec: E.TobItem = {
      id: "sys-rep-rec",
      name: "Reprogrammable Recoiler",
      kind: "relic",
      glyph: "*",
      color: "#22d3ee",
      valueDrams: 120,
      weight: 1,
      reprogrammable: true,
      description: "Reprogrammable test recoiler.",
    };
    const pool = { arrow: 0, slug: 0, ...bot.s.player.ammoPool, cell: 30 };
    bot.s = {
      ...bot.s,
      player: {
        ...bot.s.player,
        ammoPool: pool,
        ammo: pool.arrow + pool.slug + pool.cell,
        inventory: [...bot.s.player.inventory, oakRec, repRec],
      },
    };
    bot.mark("staged: handed Oakhaven + Reprogrammable Recoilers and 30 cells");

    // Pick a wild tile away from town, descend to -2, burrow interior stone walls to break one and trip Firedamp.
    const town = bot.homeTown();
    const wild = bot.s.overworld
      .filter((t) => t.biome !== "settlement" && !t.landmarkId && t.biome !== "river")
      .sort((a, b) => cheb(a, town) - cheb(b, town))[0];
    bot.goTo({ x: wild.x, y: wild.y, depth: 2 });
    const palId = makeFollower(bot, "burrower");
    // Whether it is carried along is the question here, not whether it outlives stratum -2.
    bot.s = { ...bot.s, enemies: bot.s.enemies.map((e) => (e.id === palId ? { ...e, hp: 2000, maxHp: 2000 } : e)) };

    let brokeWall = false;
    let firedampSeen = false;
    let wallsTried = 0;

    for (let depthTry = 0; depthTry < 3 && (!brokeWall || !firedampSeen); depthTry++) {
      if (depthTry > 0) bot.stairs("down");
      const { w, h } = E.getMapDims(bot.s);
      // Sample up to 14 interior burrowable stone walls on this stratum.
      const tried = new Set<number>();
      for (let k = 0; k < 14 && (!brokeWall || !firedampSeen); k++) {
        if (bot.hostileInSight()) bot.fight();
        const wallIdx = bot.s.tiles.findIndex((t, i) => {
          if (tried.has(i)) return false;
          const x = i % w;
          const y = Math.floor(i / w);
          if (!E.canBurrowWall(t, x, y, w, h) || t.material !== "stone") return false;
          return AROUND.slice(0, 4).some(([dx, dy]) => {
            const nt = bot.s.tiles[(y + dy) * w + (x + dx)];
            return nt && E.isWalkableTile(nt.kind) && !bot.s.enemies.some((e) => e.x === x + dx && e.y === y + dy);
          });
        });
        if (wallIdx < 0) break;
        tried.add(wallIdx);
        const wx = wallIdx % w;
        const wy = Math.floor(wallIdx / w);
        const stand = AROUND.slice(0, 4)
          .map(([dx, dy]) => ({ x: wx + dx, y: wy + dy }))
          .find((c) => {
            const nt = bot.s.tiles[c.y * w + c.x];
            return nt && E.isWalkableTile(nt.kind) && !bot.s.enemies.some((e) => e.x === c.x && e.y === c.y);
          });
        if (!stand) continue;
        placePilgrim(bot, stand.x, stand.y);
        const dx = wx - stand.x;
        const dy = wy - stand.y;
        wallsTried++;
        for (let swing = 0; swing < 12; swing++) {
          if (bot.s.tiles[wallIdx].kind === "rubble") break;
          bot.act((s) => E.performBurrowStep(s, dx, dy));
        }
        if (bot.s.tiles[wallIdx].kind === "rubble") {
          brokeWall = true;
          if (bot.s.tiles.some((t) => E.getGasKind(t) === "flammable")) {
            firedampSeen = true;
          }
        }
      }
    }
    must(brokeWall, `burrowing claws never broke an interior wall across ${wallsTried} tries`);
    must(firedampSeen, `no Firedamp cloud triggered across ${wallsTried} stone walls`);
    bot.mark(`burrowed ${wallsTried} stone walls; wall broken and real Firedamp cloud triggered`);

    // Imprint Reprogrammable Recoiler at current deep stratum with follower in tow.
    if (bot.hostileInSight()) bot.fight();
    const imprintOw = { x: bot.s.owX, y: bot.s.owY, depth: bot.s.depth };
    bot.act((s) => E.performImprintRecoiler(s, repRec.id));
    must(
      bot.s.player.inventory.find((it) => it.id === repRec.id)?.imprintedZone?.depth === imprintOw.depth,
      `recoiler failed to imprint depth ${imprintOw.depth}: ${said(bot)}`,
    );

    // Jump to Oakhaven via Oakhaven Recoiler (2 cells spent, follower intact).
    must(bot.s.enemies.some((e) => e.id === palId), "the staged follower died before the jump, so the jump proves nothing");
    const cellsBefore = E.getActorAmmoCount(bot.s.player, "cell");
    bot.act(E.performActivateRecoiler);
    must(bot.s.owX === town.x && bot.s.owY === town.y && bot.s.depth === 0, `Oakhaven Recoiler failed: ${said(bot)}`);
    must(E.getActorAmmoCount(bot.s.player, "cell") === cellsBefore - 2, "Oakhaven Recoiler did not burn 2 cells");
    must(bot.s.enemies.some((e) => e.id === palId), "follower lost on Oakhaven Recoiler jump");

    // Jump back to imprinted deep stratum via Reprogrammable Recoiler.
    const cellsMid = E.getActorAmmoCount(bot.s.player, "cell");
    bot.act((s) => E.performTriggerImprintedRecoiler(s, repRec.id));
    must(
      bot.s.owX === imprintOw.x && bot.s.owY === imprintOw.y && bot.s.depth === imprintOw.depth,
      `Imprinted Recoiler landed at (${bot.s.owX},${bot.s.owY},-${bot.s.depth}) instead of (${imprintOw.x},${imprintOw.y},-${imprintOw.depth}): ${said(bot)}`,
    );
    must(E.getActorAmmoCount(bot.s.player, "cell") === cellsMid - 2, "Imprinted Recoiler did not burn 2 cells");
    must(bot.s.enemies.some((e) => e.id === palId), "follower lost on Imprinted Recoiler return");

    // Activate Oakhaven Recoiler while dominating a host: mind must snap back cleanly.
    let hostSpot = openBeside(bot, bot.s.player.x, bot.s.player.y);
    if (!hostSpot) {
      const { w } = E.getMapDims(bot.s);
      const freeIdx = bot.s.tiles.findIndex((t, i) => {
        const x = i % w;
        const y = Math.floor(i / w);
        return t.kind === "floor" && !t.liquid && !bot.s.enemies.some((e) => e.x === x && e.y === y) && Boolean(openBeside(bot, x, y));
      });
      if (freeIdx >= 0) {
        placePilgrim(bot, freeIdx % w, Math.floor(freeIdx / w));
        hostSpot = openBeside(bot, bot.s.player.x, bot.s.player.y);
      }
    }
    must(hostSpot, "no room for domination host");
    const host: E.TobActor = {
      ...structuredClone(E.createInitialTobState("SYS-HOST").enemies[0]),
      id: "sys-dom-host",
      name: "Salvage Ape",
      faction: "apes",
      isMerchant: false,
      isBoss: false,
      isFollower: false,
      x: hostSpot!.x,
      y: hostSpot!.y,
      hp: 80,
      maxHp: 80,
      level: 1,
      inventory: [{ ...oakRec, id: "sys-host-oak-rec" }],
      ammoPool: { arrow: 0, slug: 0, cell: 4 },
      ammo: 4,
      attrs: { str: 14, agi: 12, tou: 14, int: 10, wil: 4, ego: 8 },
    };
    bot.s = {
      ...bot.s,
      enemies: [...bot.s.enemies, host],
      player: {
        ...bot.s.player,
        attrs: { ...bot.s.player.attrs, ego: 30 },
        mutationRanks: { ...bot.s.player.mutationRanks, domination: 10 },
      },
    };
    for (let i = 0; i < 30 && !bot.s.domination; i++) {
      bot.s = {
        ...bot.s,
        player: {
          ...bot.s.player,
          abilities: bot.s.player.abilities.map((a) => ({ ...a, cooldownLeft: 0 })),
        },
      };
      const nowHost = bot.s.enemies.find((e) => e.id === host.id)!;
      bot.act((s) => E.performUseAbility(s, "domination", nowHost.x, nowHost.y));
    }
    must(bot.s.domination, `could not dominate host: ${said(bot)}`);
    bot.act(E.performActivateRecoiler);
    must(!bot.s.domination && bot.s.player.id === "player", `recoiler while dominating did not snap mind home: ${said(bot)}`);
    const playerCopies = [bot.s.player, ...bot.s.enemies].filter((e) => e.id === "player").length;
    must(playerCopies === 1, `expected 1 player actor after domination recall, got ${playerCopies}`);
    bot.mark("burrow + Firedamp + Oakhaven/Imprinted Recoiler + domination snap-back verified");
    return bot;
  },

  /** Rust repair (bench + town), brackish filling + campfire boiling, Arts trial + learning, and water-sib teaching. */
  "survival-arts": (seed) => {
    const bot = new Pilgrim(
      E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }),
      { assist: true },
    );
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y });

    // 1. Rust repair (self + town).
    const swordTpl = E.ITEM_TEMPLATES.find((t) => t.name === "Carbide Longblade" || (t.kind === "weapon" && t.slot === "hand" && /iron|steel|carbide/i.test(t.name)))!;
    const m1 = { ...E.createItemFromTemplate({ ...bot.s }, swordTpl), id: "sys-rust-1", rusted: true };
    const m2 = { ...E.createItemFromTemplate({ ...bot.s }, swordTpl), id: "sys-rust-2", rusted: true };
    bot.s = {
      ...bot.s,
      player: {
        ...bot.s.player,
        bits: (bot.s.player.bits ?? 0) + 10,
        bitLocker: {
          A: (bot.s.player.bitLocker?.A ?? 0) + 5,
          B: (bot.s.player.bitLocker?.B ?? 0) + 5,
          C: bot.s.player.bitLocker?.C ?? 0,
          D: bot.s.player.bitLocker?.D ?? 0,
        },
        waterDrams: Math.max(bot.s.player.waterDrams, 80),
        inventory: [...bot.s.player.inventory, m1, m2],
      },
    };
    bot.mark("staged: two rusted metal blades, bits, and drams for repair test");
    const bitsBefore = bot.s.player.bits ?? 0;
    bot.act((s) => E.performRepairRust(s, m1.id));
    must(!bot.s.player.inventory.find((it) => it.id === m1.id)?.rusted, `performRepairRust failed: ${said(bot)}`);
    must((bot.s.player.bits ?? 0) < bitsBefore, "performRepairRust did not spend bits");

    const smith = bot.s.enemies.find((e) => E.getTownRepairQuote(bot.s, e) !== null);
    must(smith, "no town tinker/smith found in Oakhaven");
    const quote = E.getTownRepairQuote(bot.s, smith!)!;
    must(quote.count >= 1, `expected rusted count >= 1, got ${quote.count}`);
    const drBefore = bot.s.player.waterDrams;
    bot.act((s) => E.performTownRepair(s, smith!.id));
    must(E.getRustedGear(bot.s.player).length === 0, `performTownRepair left rusted gear: ${said(bot)}`);
    must(bot.s.player.waterDrams === drBefore - quote.cost, `expected -${quote.cost} dr, got ${bot.s.player.waterDrams - drBefore}`);

    // 2. Vessel filling from a real brackish pool + campfire boiling.
    const marsh = bot.s.overworld.find((t) => t.biome === "fungal_marshes" || t.biome === "brine_reef" || t.biome === "salt_canyons")!;
    bot.goTo({ x: marsh.x, y: marsh.y, depth: 0 });
    let poolIdx = bot.s.tiles.findIndex((t) => t.liquid?.kind === "brackish_water" && t.liquid.drams >= 4);
    if (poolIdx < 0) {
      bot.stairs("down");
      poolIdx = bot.s.tiles.findIndex((t) => t.liquid?.kind === "brackish_water" && t.liquid.drams >= 4);
    }
    must(poolIdx >= 0, `no brackish pool found in ${bot.s.zoneName}`);
    const { w } = E.getMapDims(bot.s);
    const px = poolIdx % w;
    const py = Math.floor(poolIdx / w);
    const skin = E.makeVesselItem({ nextId: bot.s.nextId + 500 }, "waterskin");
    bot.s = {
      ...bot.s,
      player: { ...bot.s.player, inventory: [...bot.s.player.inventory, skin] },
    };
    placePilgrim(bot, px, py);
    bot.act((s) => E.performFillVessel(s, skin.id));
    const filled = bot.s.player.inventory.find((it) => it.id === skin.id)!;
    const heldBrackish = getVesselDrams(filled);
    must(filled.liquidKind === "brackish_water" && heldBrackish >= 2, `failed to fill brackish vessel: ${said(bot)}`);
    if (bot.hostileInSight()) bot.fight();
    const reserveBefore = bot.s.player.waterDrams;
    const turnBefore = bot.s.turn;
    bot.act(E.performBoilBrackish);
    const boiledExpected = getBoiledYield(heldBrackish);
    must(
      bot.s.player.waterDrams === reserveBefore + boiledExpected,
      `boil yield mismatch: ${reserveBefore} -> ${bot.s.player.waterDrams} (expected +${boiledExpected})`,
    );
    must(bot.s.turn > turnBefore, "performBoilBrackish did not advance turns");

    // 3. Arts trial ("stanching" from Physicker Lin-4 in Spindle Bazaar) + water-sib teaching.
    const bazaar = bot.s.overworld.find((t) => t.settlementId === "spindle_bazaar")!;
    bot.goTo({ x: bazaar.x, y: bazaar.y, depth: 0 });
    bot.s = {
      ...bot.s,
      factionRep: { ...bot.s.factionRep, merchants: Math.max(bot.s.factionRep.merchants, 350) },
      player: { ...bot.s.player, waterDrams: Math.max(bot.s.player.waterDrams, 100) },
    };
    const lin4 = () => bot.s.enemies.find((e) => e.name === "Physicker Lin-4");
    if (!lin4()) bot.explore(() => Boolean(lin4()), 1500);
    must(lin4(), "Physicker Lin-4 not found in Spindle Bazaar");
    bot.bump(lin4()!.id, 600);
    bot.act((s) => E.performWaterRitual(s, lin4()!.id));
    bot.act((s) => E.performAskForTrial(s, lin4()!.id, "stanching"));
    must(bot.s.quests.some((q) => q.id === "trial-stanching"), `Lin-4 did not set stanching trial: ${said(bot)}`);
    bot.act(E.performEndTalk);

    // Complete trial by water-bonding 2 more townsfolk.
    let bonded = 0;
    for (const folk of [...bot.s.enemies]) {
      if (bonded >= 2) break;
      if (folk.name === "Physicker Lin-4" || folk.waterRitualDone || E.isHostileToPlayer(bot.s, folk) || folk.isFollower) continue;
      bot.bump(folk.id, 600);
      bot.act((s) => E.performWaterRitual(s, folk.id));
      bot.act(E.performEndTalk);
      if (bot.s.enemies.find((e) => e.id === folk.id)?.waterRitualDone) bonded++;
    }
    must(bonded === 2, `only bonded ${bonded}/2 townsfolk for stanching trial`);

    // Turn in trial & learn art.
    bot.bump(lin4()!.id, 600);
    const maxHpBefore = bot.s.player.maxHp;
    bot.act((s) => E.performLearnArt(s, lin4()!.id, "stanching"));
    must(bot.s.player.arts?.includes("stanching"), `stanching art not learned: ${said(bot)}`);
    must(bot.s.player.maxHp === maxHpBefore + 10, `stanching did not grant +10 maxHp (${maxHpBefore} -> ${bot.s.player.maxHp})`);

    // Water-sib teaching: learn one skill and one schematic via getLessonsFrom.
    let learnedSkill = false;
    let learnedSchem = false;
    for (const town of bot.s.overworld.filter((t) => t.biome === "settlement")) {
      if (learnedSkill && learnedSchem) break;
      bot.goTo({ x: town.x, y: town.y, depth: 0 });
      bot.s = { ...bot.s, factionRep: { ...bot.s.factionRep, merchants: Math.max(bot.s.factionRep.merchants, 600) } };
      for (const npc of [...bot.s.enemies]) {
        if (E.isHostileToPlayer(bot.s, npc) || npc.isFollower) continue;
        const lessons = E.getLessonsFrom(bot.s, npc);
        const rep = bot.s.factionRep[npc.faction] ?? 0;
        const sk: (typeof lessons)[number] | undefined = !learnedSkill ? lessons.find((l) => l.kind === "skill" && rep >= l.price) : undefined;
        const sc: (typeof lessons)[number] | undefined = !learnedSchem ? lessons.find((l) => l.kind === "schematic" && rep >= l.price) : undefined;
        if (!sk && !sc) continue;
        if (!bot.s.enemies.find((e) => e.id === npc.id)?.waterRitualDone) {
          bot.bump(npc.id, 600);
          bot.act((s) => E.performWaterRitual(s, npc.id));
        }
        if (sk) {
          bot.act((s) => E.performRitualLearnSkill(s, npc.id, sk.id as E.SkillId));
          learnedSkill = Boolean(bot.s.player.skills?.includes(sk.id as E.SkillId));
        }
        if (sc) {
          bot.act((s) => E.performRitualLearnSchematic(s, npc.id, sc.id));
          learnedSchem = true;
        }
        if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
      }
    }
    must(learnedSkill, "never learned a skill from a water-sib");
    must(learnedSchem, "never learned a schematic from a water-sib");
    bot.mark("rust repair + brackish boil + stanching art trial + water-sib skill & schematic teaching verified");
    return bot;
  },

  /** Roleplay death-checkpoint recovery: serialize in town, die on -1, rehydrate checkpoint cleanly. */
  "checkpoint-reload": (seed) => {
    const bot = new Pilgrim(
      E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" }),
      { assist: false },
    );
    const home = bot.homeTown();
    bot.goTo({ x: home.x, y: home.y });
    const ckpt = E.serializeTobPayload(bot.s);
    const ckptJson = JSON.stringify(ckpt.payload);
    const ckptTurn = bot.s.turn;
    const ckptRng = bot.s.rngState;
    const ckptHp = bot.s.player.hp;
    const ckptPack = bot.s.player.inventory.length;

    // Descend and die for real via bleed/wait.
    bot.stairs("down");
    bot.s = { ...bot.s, player: { ...bot.s.player, hp: 1, bleedTurns: 5 } };
    let died = false;
    try {
      for (let i = 0; i < 10; i++) bot.act(E.performWait);
    } catch (err) {
      if (err instanceof PilgrimDied) died = true;
      else throw err;
    }
    must(died && bot.s.gameOver, "pilgrim did not die on Stratum -1");

    // Rehydrate roleplay checkpoint.
    const restored = E.hydrateTobPayload(JSON.parse(ckptJson));
    must(restored !== null, "checkpoint failed to hydrate");
    must(!restored!.gameOver, "restored checkpoint is still gameOver");
    must(restored!.depth === 0 && restored!.owX === home.x && restored!.owY === home.y, "checkpoint did not restore Oakhaven");
    must(restored!.turn === ckptTurn && restored!.rngState === ckptRng, "checkpoint turn/rng mismatch");
    must(restored!.player.hp === ckptHp && restored!.player.inventory.length === ckptPack, "checkpoint hp/pack mismatch");

    // Keep playing from checkpoint and exit cleanly to overworld.
    const after = new Pilgrim(restored!, { assist: false });
    after.act(E.performWait);
    after.leaveToOverworld();
    must(!after.local && !after.s.gameOver, "could not exit to overworld from restored checkpoint");
    after.mark(`died at Stratum -1, reloaded roleplay checkpoint at T${ckptTurn}, exited cleanly`);
    return after;
  },
};

const isMain = process.argv[1]?.endsWith("playtest-tob-systems.ts");
if (isMain) {
  const [which = "all", seed = "SYS-1"] = process.argv.slice(2);
  if (which !== "all" && !SCENARIOS[which]) {
    console.error(`scenarios: ${Object.keys(SCENARIOS).join(", ")}`);
    process.exit(2);
  }
  let failed = 0;
  for (const [name, fn] of Object.entries(SCENARIOS)) {
    if (which !== "all" && which !== name) continue;
    try {
      const bot = fn(seed);
      console.log(`ok   ${name} (${seed}) | T${bot.s.turn} L${bot.s.player.level} | reloads=${bot.reloads}`);
      for (const m of bot.milestones) console.log(`       T${m.turn} L${m.level}  ${m.what}`);
    } catch (err) {
      failed++;
      const kind = err instanceof PilgrimDied ? "DIED" : err instanceof PilgrimStuck ? "STUCK" : "ERROR";
      console.error(`FAIL ${name} (${seed}): ${kind}: ${(err as Error).message}`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
}
