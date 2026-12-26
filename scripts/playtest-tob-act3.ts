/**
 * Plays Act III from the Pylon to the verdict and back out into the world, on every branch, with the
 * engine-level pilgrim (scripts/tob-pilgrim-bot.ts). Nothing is placed or teleported for it.
 *
 * One seed's Acts I and II are played once, then every branch is played from that same moment at the Pylon.
 * Run: npx tsx scripts/playtest-tob-act3.ts [seed] [honest|assisted] [fugitive] [preset=id] [branch...]
 * Branches: ratify, shatter, polite, console, governor (Weir), flood-ratify, flood-shatter; usurp, void (Fugitive).
 * `amend`, the quiet ending, is played only when named: Tally-00's arc is staged for it (see raiseTally), and it needs a
 * pilgrim who can work the console, so ask for preset=mind_scribe. scripts/playtest-tob-companion.ts plays it in full.
 * PILGRIM_SNAP=dir keeps the moment at the Pylon there, so a second run of the seed starts from it.
 * PILGRIM_LOG=n prints the last n log lines of a branch that does not finish.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import {
  ACT3_STEP,
  CONSOLE_WORK,
  KEY_ROD_ID,
  LEASE_FOLIO_ID,
  LEAD_AUDITOR_NAME,
  type SumpVerdict,
} from "../src/utils/tob/tobSump";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import { type PylonChoice, resolvePylon, runToPylon } from "./playtest-tob-questline";

export interface Act3Route {
  ending: PylonChoice;
  verdict: SumpVerdict;
  /** Buy clearance and lift the folio and the key-rod before anything is settled with steel. */
  polite?: boolean;
  /** Override the Mind at its console instead of breaking it (needs the name and INT or telepathy). */
  console?: boolean;
  /** Break the Manifold Governor on the way down. */
  governor?: boolean;
  /** Only played when named. */
  byName?: boolean;
}

export const ROUTES: Record<string, Act3Route> = {
  ratify: { ending: "weir", verdict: "ratify" },
  shatter: { ending: "weir", verdict: "shatter" },
  polite: { ending: "weir", verdict: "ratify", polite: true },
  console: { ending: "weir", verdict: "ratify", console: true },
  governor: { ending: "weir", verdict: "ratify", governor: true },
  "flood-ratify": { ending: "flood", verdict: "ratify" },
  "flood-shatter": { ending: "flood", verdict: "shatter" },
  amend: { ending: "weir", verdict: "amend", console: true, byName: true },
  usurp: { ending: "breach", verdict: "usurp" },
  void: { ending: "breach", verdict: "shatter" },
};

const AROUND = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const lastLines = (bot: Pilgrim, n = 3) => bot.s.logs.slice(-n).map((l) => l.text).join(" | ");
const featureAt = (bot: Pilgrim, feature: string) => bot.s.tiles.findIndex((t) => t.feature === feature);

/** Finds a fixture on this map (exploring until it is charted) and stands beside it. */
function standBeside(bot: Pilgrim, feature: string): { x: number; y: number } {
  const charted = () => {
    const i = featureAt(bot, feature);
    return i >= 0 && bot.s.explored[i] === 1;
  };
  if (!charted()) bot.explore(charted, 6000);
  if (!charted()) throw new PilgrimStuck(`no way to see the ${feature} on ${bot.s.zoneName} (${E.getAutoExploreStopReason(bot.s)} at ${bot.s.player.x},${bot.s.player.y})`);
  const { w } = E.getMapDims(bot.s);
  const i = featureAt(bot, feature);
  const at = { x: i % w, y: Math.floor(i / w) };
  for (let pass = 0; pass < 3 && cheb(at, bot.s.player) !== 1; pass++) {
    const ways = AROUND.map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy }))
      .filter((c) => E.isWalkableTile(bot.s.tiles[c.y * w + c.x]?.kind))
      .sort((a, b) => cheb(a, bot.s.player) - cheb(b, bot.s.player));
    if (ways.some((c) => bot.walkTo(c.x, c.y))) break;
    bot.explore(() => false, 400);
  }
  if (cheb(at, bot.s.player) !== 1)
    throw new PilgrimStuck(`cannot stand beside the ${feature} on ${bot.s.zoneName} (at ${bot.s.player.x},${bot.s.player.y}, it is at ${at.x},${at.y})`);
  return at;
}

/** Works a fixture by walking into it until `done`, resting between when hurt. */
function work(bot: Pilgrim, feature: string, done: () => boolean, limit = 200): void {
  for (let i = 0; i < limit && !done(); i++) {
    if (bot.hostileInSight()) bot.fight();
    if (bot.s.player.hp < bot.s.player.maxHp * 0.5) bot.heal();
    const at = standBeside(bot, feature);
    const before = bot.s.turn;
    bot.act((s) => E.performMoveOrAttack(s, at.x - s.player.x, at.y - s.player.y));
    if (done()) return;
    if (bot.s.turn === before && !bot.hostileInSight())
      throw new PilgrimStuck(`the ${feature} would not be worked: ${lastLines(bot, 2)}`);
  }
  if (!done()) throw new PilgrimStuck(`the ${feature} never gave way: ${lastLines(bot, 2)}`);
}

/** Takes one of the collar's papers off whoever has it: by hand when polite, else by steel. */
function takeFrom(bot: Pilgrim, itemId: string, polite: boolean): void {
  const has = () => bot.s.player.inventory.some((it) => it.id === itemId);
  const holder = () => bot.s.enemies.find((e) => e.inventory.some((it) => it.id === itemId));
  // Whoever it is may have been talked over to the pilgrim's side (Beguiling does it mid-fight): then it is asked for.
  const ally = holder();
  if (ally?.isFollower) {
    if (cheb(ally, bot.s.player) > 1) bot.bump(ally.id);
    bot.act((s) => E.performTakeFromCompanion(s, ally.id, itemId));
    if (has()) return;
  }
  if (polite) {
    for (let i = 0; i < 4 && !has(); i++) {
      const h = holder();
      if (!h || E.isHostileToPlayer(bot.s, h) || E.getLiftRefusal(bot.s, h)) break;
      if (!bot.bump(h.id)) break;
      if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
      const mark = holder();
      if (!mark || cheb(mark, bot.s.player) !== 1) continue;
      bot.act((s) => E.performLift(s, mark.x - s.player.x, mark.y - s.player.y));
    }
    if (has()) return;
  }
  const h = holder();
  if (h) {
    // A holder at truce is struck on purpose (a bump would only open the talk card).
    bot.heal();
    for (let i = 0; i < 300 && !E.isHostileToPlayer(bot.s, bot.s.enemies.find((e) => e.id === h.id) ?? h); i++) {
      const now = bot.s.enemies.find((e) => e.id === h.id);
      if (!now) break;
      if (cheb(now, bot.s.player) > 1) {
        bot.bump(now.id);
        if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
        continue;
      }
      bot.act((s) => E.performMoveOrAttack(s, now.x - s.player.x, now.y - s.player.y, true));
    }
    bot.hunt((e) => e.id === h.id, () => !bot.s.enemies.some((e) => e.id === h.id), 900);
    bot.fight();
  }
  if (!has()) bot.fetchHere((it) => it.id === itemId, itemId);
}

/**
 * Tally-00 at the pilgrim's side with its arc settled. Staged: nothing in the game yet offers the recruitment, its two
 * errands or the reckoning, so the standing is handed over and each stage is called for by name.
 */
export function raiseTally(bot: Pilgrim, outcome?: "died" | "reconciled" | "grown"): void {
  if (!bot.s.companionArc?.recruited) {
    const had = bot.s.factionRep.robots;
    if (had < E.TALLY_MIN_ROBOT_REP) bot.s = { ...bot.s, factionRep: { ...bot.s.factionRep, robots: E.TALLY_MIN_ROBOT_REP } };
    bot.act(E.performBefriendTally);
    if (!bot.s.companionArc?.recruited) throw new PilgrimStuck(`Tally-00 would not come: ${lastLines(bot, 1)}`);
    bot.mark(`staged: Eater Machine standing ${had} -> ${bot.s.factionRep.robots}; Tally-00 recruited`);
  }
  if (!outcome) return;
  for (let i = 0; i < 2 && bot.s.companionArc!.stage !== "loyalty"; i++) bot.act((s) => E.performAdvanceTallyArc(s));
  bot.act((s) => E.performAdvanceTallyArc(s, outcome));
  if (bot.s.companionArc?.outcome !== outcome) throw new PilgrimStuck(`the reckoning would not end in "${outcome}": ${lastLines(bot, 1)}`);
  bot.mark(`staged: Tally-00's arc ends "${outcome}"`);
}

/** Lets the news come, then opens the collar's three seals. */
export function openCollar(bot: Pilgrim, route: Act3Route): void {
  const q = () => E.getAct3Quest(bot.s);
  if (bot.s.victory && !bot.s.victoryDismissed) bot.act(E.performDismissVictory);
  for (let i = 0; i < 120 && !q(); i++) {
    if (bot.hostileInSight()) bot.fight();
    bot.act(E.performWait);
  }
  const sump = bot.s.overworld.find((t) => t.landmarkId === "deep_sump");
  if (!q() || !sump) throw new PilgrimStuck("Act III never opened after the Pylon");
  bot.mark(`Act III open, the Sump charted at ${sump.x},${sump.y}`);
  bot.goTo({ x: sump.x, y: sump.y });
  bot.act(E.performWait);
  bot.heal();
  if (q()!.progress !== ACT3_STEP.SEALS) throw new PilgrimStuck(`at the Sump, but Act III is at step ${q()!.progress}`);

  if (route.polite) {
    const lead = bot.s.enemies.find((e) => e.name === LEAD_AUDITOR_NAME);
    if (lead && bot.bump(lead.id)) {
      if (E.getClearanceOffer(bot.s, bot.s.enemies.find((e) => e.id === lead.id)!) === null)
        bot.act((s) => E.performBuyClearance(s, lead.id));
      if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    }
    bot.mark(`clearance ${bot.s.sump?.cleared ? "bought" : "refused"}`);
  }
  if (!bot.s.sump?.nameKnown) takeFrom(bot, LEASE_FOLIO_ID, Boolean(route.polite));
  bot.act(E.performWait);
  if (!bot.s.sump?.nameKnown) throw new PilgrimStuck(`no way to the Null Name: ${lastLines(bot)}`);
  bot.mark(`Null Name known (${bot.s.sump.namePath})`);
  if (!bot.s.player.inventory.some((it) => it.id === KEY_ROD_ID)) takeFrom(bot, KEY_ROD_ID, Boolean(route.polite));
  bot.mark(`key-rod ${bot.s.player.inventory.some((it) => it.id === KEY_ROD_ID) ? "in hand" : "MISSING"}`);
  bot.fight();
  bot.heal();

  if (featureAt(bot, "bio_plug") >= 0) work(bot, "bio_plug", () => featureAt(bot, "bio_plug") < 0);
  if (route.ending === "flood" && !bot.s.sump?.plugOpen) {
    const mother = () => bot.s.enemies.find((e) => e.holds?.brood && /Mother/.test(e.name));
    if (mother()) bot.hunt((e) => e.id === mother()?.id, () => !mother(), 900);
    bot.act(E.performWait);
    bot.fight();
  }
  work(bot, "lease_stone", () => Boolean(bot.s.sump?.drained));
  if (featureAt(bot, "pressure_gate") >= 0) work(bot, "pressure_gate", () => Boolean(bot.s.sump?.gateOpen));
  bot.act(E.performWait);
  if (q()!.progress !== ACT3_STEP.DESCEND) throw new PilgrimStuck(`all seals worked, but Act III is at step ${q()!.progress}: ${JSON.stringify(E.getSumpSeals(bot.s))}`);
  bot.mark("collar open");
}

/** Gives whoever travels with the pilgrim a standing order (the one key cycles through them). */
function order(bot: Pilgrim, want: ReturnType<typeof E.getCompanionOrder>): void {
  for (let i = 0; i < 3; i++) {
    const first = bot.s.enemies.find((e) => e.isFollower && e.hp > 0);
    if (!first || E.getCompanionOrder(bot.s, first) === want) return;
    bot.act(E.performToggleCompanionHold);
  }
}

/** Beats the Mind back from its console: work it, step off its marked ground, and come back to it. */
function overrideMind(bot: Pilgrim): boolean {
  const { w } = E.getMapDims(bot.s);
  const done = () => Boolean(bot.s.sump?.mindSilenced);
  const at = featureAt(bot, "verdict_console");
  const c = { x: at % w, y: Math.floor(at / w) };
  for (let i = 0; i < 400 && !done(); i++) {
    if (bot.dodge() || bot.triage()) continue;
    if (cheb(c, bot.s.player) === 1) {
      const turn = bot.s.turn;
      bot.act((s) => E.performMoveOrAttack(s, c.x - s.player.x, c.y - s.player.y));
      if (bot.s.turn === turn && !done()) {
        bot.note(`console refused: ${lastLines(bot, 1)}`);
        return false;
      }
      continue;
    }
    // Under its eye there is no click-walk: take the step that closes on the console off marked ground.
    const marked = E.getTelegraphedTiles(bot.s);
    const p = bot.s.player;
    const step = AROUND.map(([dx, dy]) => ({ dx, dy, x: p.x + dx, y: p.y + dy }))
      .filter((n) => E.isWalkableTile(bot.s.tiles[n.y * w + n.x]?.kind) && !marked.has(n.y * w + n.x) && !bot.s.enemies.some((e) => e.x === n.x && e.y === n.y))
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (step) bot.act((s) => E.performMoveOrAttack(s, step.dx, step.dy));
    else bot.act(E.performWait);
  }
  return done();
}

/** The Governor's room is shut: its bulkhead is smashed on purpose, then the engine itself. */
function breakGovernor(bot: Pilgrim): void {
  const { w } = E.getMapDims(bot.s);
  const seen = () => bot.findTile((t) => t.kind === "vault_door") >= 0;
  if (!seen()) bot.explore(seen, 6000);
  const i = bot.findTile((t) => t.kind === "vault_door");
  if (i < 0) return bot.note("no bulkhead found on the Manifold");
  const d = { x: i % w, y: Math.floor(i / w) };
  if (!AROUND.some(([dx, dy]) => bot.walkTo(d.x + dx, d.y + dy))) return bot.note("cannot reach the bulkhead");
  for (let k = 0; k < 200 && bot.s.tiles[i].kind === "vault_door"; k++) {
    if (bot.hostileInSight()) bot.fight();
    if (cheb(d, bot.s.player) !== 1 && !AROUND.some(([dx, dy]) => bot.walkTo(d.x + dx, d.y + dy))) break;
    const turn = bot.s.turn;
    bot.act((s) => E.performMoveOrAttack(s, d.x - s.player.x, d.y - s.player.y, true));
    if (bot.s.turn === turn) return bot.note(`bulkhead: ${lastLines(bot, 1)}`);
  }
  if (bot.s.tiles[i].kind === "vault_door") return bot.note("the bulkhead held");
  work(bot, "manifold_governor", () => Boolean(bot.s.sump?.governorBroken));
  bot.mark("Governor broken");
}

/** The three strata, the Mind, the verdict, and the way home. */
export function answerLease(bot: Pilgrim, route: Act3Route): void {
  const q = () => bot.quest("act3");
  bot.stairs("down");
  bot.mark(`${bot.s.zoneName}`);
  bot.stairs("down");
  bot.mark(`${bot.s.zoneName}`);
  if (route.governor) breakGovernor(bot);
  bot.heal();
  // A band left to itself beats the Mind to death while its console is being worked, and the quiet ending with it.
  if (route.console) order(bot, "stand_down");
  bot.stairs("down");
  bot.heal();
  bot.mark(`${bot.s.zoneName} (hp ${bot.s.player.hp}/${bot.s.player.maxHp})`);
  const fought = bot.s.turn;
  const tonics = bot.tonics;
  const silenced = () => Boolean(bot.s.sump?.mindSilenced);
  if (route.console) {
    const seen = () => {
      const i = featureAt(bot, "verdict_console");
      return bot.s.explored[i] === 1 || bot.s.enemies.some((e) => e.bossId === "cistern_mind" && bot.s.visible[e.y * E.getMapDims(bot.s).w + e.x] === 1);
    };
    // Exploring stops the moment the Mind is in sight; from there every step is its fight.
    for (let i = 0; i < 400 && !seen(); i++) {
      const r = E.performAutoExploreStep(bot.s);
      if (r.stuck) break;
      bot.act(() => r.state);
    }
    if (!overrideMind(bot)) {
      // The quiet ending is only offered over a Mind that was asked to stop.
      if (route.verdict === "amend") throw new PilgrimStuck(`the console would not hold the Mind: ${lastLines(bot)}`);
      bot.note("the console route failed; fighting it instead");
    }
  }
  if (!silenced()) {
    const mind = () => bot.s.enemies.some((e) => e.bossId === "cistern_mind");
    bot.hunt((e) => e.bossId === "cistern_mind", () => !mind(), 3000);
    bot.act(E.performWait);
  }
  if (!silenced()) throw new PilgrimStuck(`the Cistern-Mind still stands: ${lastLines(bot)}`);
  bot.mark(`Mind ${bot.s.sump!.mindSilenced} in ${bot.s.turn - fought} turns, ${bot.tonics - tonics} tonics (hp ${bot.s.player.hp}/${bot.s.player.maxHp}${bot.s.sump!.mindSilenced === "override" ? `, console ${CONSOLE_WORK}` : ""})`);
  order(bot, "follow");
  bot.heal();

  work(bot, "verdict_console", () => Boolean(bot.s.verdictPromptOpen));
  bot.act((s) => E.performResolveVerdict(s, route.verdict));
  if (bot.s.sump?.verdict !== route.verdict) throw new PilgrimStuck(`the console would not take "${route.verdict}": ${lastLines(bot)}`);
  bot.act(E.performDismissVerdictCard);
  if (!q()?.completed) throw new PilgrimStuck("the verdict is in, but Act III is still open");
  bot.mark(`verdict: ${E.getVerdictOutcomeOf(bot.s, route.verdict)}`);

  // The world goes on: out of the Sump, over the ground, into a town and down into a stratum never seen.
  bot.leaveToOverworld();
  const town = bot.nearestTown();
  bot.goTo({ x: town.x, y: town.y });
  bot.mark(`home to ${town.name}`);
  const fresh = bot.s.overworld
    .filter((t) => t.biome !== "settlement" && !t.landmarkId && !t.visited)
    .sort((a, b) => cheb(a, town) - cheb(b, town))[0];
  if (fresh) {
    bot.goTo({ x: fresh.x, y: fresh.y, depth: 1 });
    bot.mark(`${bot.s.zoneName} walked under the verdict`);
  }
}

export function runAct3(bot: Pilgrim, route: Act3Route): void {
  if (route.verdict === "amend" && bot.s.companionArc?.outcome !== "grown") {
    bot.act(E.performDismissPylonPrompt);
    raiseTally(bot, "grown");
  }
  resolvePylon(bot, route.ending);
  openCollar(bot, route);
  answerLease(bot, route);
}

const clean = (err: unknown) =>
  err instanceof PilgrimDied ? `DIED: ${err.message}` : err instanceof PilgrimStuck ? `STUCK: ${err.message}` : `ERROR: ${(err as Error).stack}`;

if (process.argv[1]?.endsWith("playtest-tob-act3.ts")) {
  const args = process.argv.slice(2);
  const presetId = args.find((a) => a.startsWith("preset="))?.slice(7);
  const build = E.CHARACTER_PRESETS.find((p) => p.id === presetId)?.build ?? E.DEFAULT_BUILD;
  if (presetId && build === E.DEFAULT_BUILD) throw new Error(`no preset "${presetId}": ${E.CHARACTER_PRESETS.map((p) => p.id).join(", ")}`);
  const seed = args.find((a) => !["honest", "assisted", "fugitive"].includes(a) && !a.includes("=") && !ROUTES[a]) ?? "ACT3-1";
  const fugitive = args.includes("fugitive");
  const assist = !args.includes("honest");
  const asked = args.filter((a) => ROUTES[a]);
  const names = asked.length > 0 ? asked : Object.keys(ROUTES).filter((r) => !ROUTES[r].byName && (ROUTES[r].ending === "breach") === fugitive);
  const snap = process.env.PILGRIM_SNAP && `${process.env.PILGRIM_SNAP}/${seed}-${fugitive ? "fugitive" : "plain"}-${presetId ?? "default"}-${assist ? "assisted" : "honest"}.json`;
  let start: E.TobGameState | null = null;
  if (snap && existsSync(snap)) start = E.hydrateTobPayload(JSON.parse(readFileSync(snap, "utf8")));
  else {
    const bot = new Pilgrim(E.createInitialTobState(seed, { ...build, playMode: "roleplay", fugitive }), { assist });
    try {
      runToPylon(bot);
      start = bot.s;
      if (snap) writeFileSync(snap, JSON.stringify(E.serializeTobPayload(bot.s).payload));
    } catch (err) {
      console.log(`${seed} | to the Pylon | ${clean(err)} @ ${bot.s.zoneName} L${bot.s.player.level}`);
    }
  }
  if (start) {
    for (const name of names) {
      const bot = new Pilgrim(start, { assist });
      let outcome = "complete";
      try {
        runAct3(bot, ROUTES[name]);
      } catch (err) {
        outcome = clean(err);
      }
      const p = bot.s.player;
      console.log(`${seed} | ${name} | ${outcome}${outcome === "complete" ? "" : ` @ ${bot.s.zoneName}`} | L${p.level} AV${E.getActorAV(p)}/DV${E.getActorDV(p)} | ${bot.s.turn - start.turn} turns, ${bot.actions} actions, ${bot.tonics} tonics, worst -${bot.worstHit.dmg} in ${bot.worstHit.where}`);
      for (const m of bot.milestones) console.log(`    T${m.turn} L${m.level}  ${m.what}`);
      for (const n of bot.notes.slice(-6)) console.log(`    note ${n}`);
      if (outcome !== "complete" && process.env.PILGRIM_LOG) for (const l of bot.s.logs.slice(-Number(process.env.PILGRIM_LOG))) console.log(`    | ${l.text}`);
    }
  }
}
