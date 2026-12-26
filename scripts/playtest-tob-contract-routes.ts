/**
 * The other ways through side work, played one at a time: each route takes a contract from townsfolk, does
 * it the unusual way (sparing the quarry, robbing the carrier, buying it off a stall, opening or fencing
 * the parcel, scrying the stratum, reading codices) and checks that it pays what the rules say.
 * Where a variant is rare in offers, the route sets it on the contract before arriving, as a die would.
 * Prints one line per route: route | result | note. Exits non-zero when any route fails.
 * Run: npx tsx scripts/playtest-tob-contract-routes.ts [route|all] [seed]
 */
import * as E from "../src/utils/tobEngine";
import { Pilgrim, PilgrimDied } from "./tob-pilgrim-bot";
import { collect, live, takeFrom, work, workGivers } from "./playtest-tob-contracts";
import {
  CONTRACT_ABANDON_REP,
  CONTRACT_OFFER_TURNS,
  PARCEL_CONTENTS,
  PARCEL_OPENED_SUFFIX,
} from "../src/utils/tob/tobQuests";

type Kind = E.TobQuest["kind"];

function newBot(seed: string, level = 5): Pilgrim {
  const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: "roleplay" });
  return new Pilgrim({ ...s0, player: { ...s0.player, level } }, { assist: true, maxActions: 40000 });
}

/** Takes the first contract of this kind any town offers (nearest towns first, two offer dates each). */
function takeKind(bot: Pilgrim, kind: Kind, accept: (q: E.TobQuest) => boolean = () => true): E.TobQuest {
  const towns = bot.s.overworld
    .filter((t) => t.biome === "settlement")
    .sort((a, b) => Math.max(Math.abs(a.x - bot.s.owX), Math.abs(a.y - bot.s.owY)) - Math.max(Math.abs(b.x - bot.s.owX), Math.abs(b.y - bot.s.owY)));
  for (const town of towns) {
    bot.goTo({ x: town.x, y: town.y });
    for (let day = 0; day < 3; day++) {
      for (const npc of workGivers(bot)) {
        const offer = E.getContractOffer(bot.s, npc);
        if (offer?.kind !== kind) continue;
        const q = takeFrom(bot, npc);
        if (q && accept(q)) return q;
        if (q) bot.act((s) => E.performAbandonQuest(s, q.id));
      }
      const until = (Math.floor(bot.s.turn / CONTRACT_OFFER_TURNS) + 1) * CONTRACT_OFFER_TURNS;
      while (bot.s.turn < until) bot.act(E.performWait);
    }
  }
  throw new Error(`no town offered a ${kind} contract`);
}

/** Sets fields on a contract, as its roll would have. */
function patch(bot: Pilgrim, id: string, fields: Partial<E.TobQuest>): void {
  bot.s = { ...bot.s, quests: bot.s.quests.map((q) => (q.id === id ? { ...q, ...fields } : q)) };
}

function giveMutation(bot: Pilgrim, id: E.MutationId, rank: number): void {
  const p = bot.s.player;
  bot.s = {
    ...bot.s,
    player: {
      ...p,
      mutations: p.mutations.includes(id) ? p.mutations : [...p.mutations, id],
      mutationRanks: { ...(p.mutationRanks ?? {}), [id]: rank },
      abilities: p.abilities.some((a) => a.id === id)
        ? p.abilities
        : [...p.abilities, { id, cooldownLeft: 0, charges: E.MUTATION_DEFS[id].maxCharges ?? 0, maxCharges: E.MUTATION_DEFS[id].maxCharges ?? 0, rechargeCounter: 0 }],
    },
  };
}

const seen = (bot: Pilgrim, a: E.TobActor) => bot.s.visible[a.y * E.getMapDims(bot.s).w + a.x] === 1;

/** The first step of a shortest walk to beside (tx, ty) over the whole map, explored or not. */
function trueStep(bot: Pilgrim, tx: number, ty: number): { x: number; y: number } | null {
  const { w, h } = E.getMapDims(bot.s);
  const start = bot.s.player.y * w + bot.s.player.x;
  const busy = new Set(bot.s.enemies.map((e) => e.y * w + e.x));
  const from = new Map<number, number>([[start, -1]]);
  const queue = [start];
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n];
    const x = i % w;
    const y = Math.floor(i / w);
    if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1 && i !== start) {
      let at = i;
      while (from.get(at) !== start) at = from.get(at)!;
      return { x: at % w, y: Math.floor(at / w) };
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      const t = bot.s.tiles[j];
      if (from.has(j) || busy.has(j) || !(E.isWalkableTile(t.kind) || t.kind === "door")) continue;
      if (t.liquid?.kind === "acid" || t.liquid?.kind === "lava") continue;
      from.set(j, i);
      queue.push(j);
    }
  }
  return null;
}

/** Closes in on an actor and beguiles it, recasting as the cooldown allows. True once it follows. */
function beguile(bot: Pilgrim, id: string, spare: (e: E.TobActor) => boolean = () => false, limit = 500): boolean {
  for (let i = 0; i < limit; i++) {
    const a = bot.s.enemies.find((e) => e.id === id);
    if (!a) {
      if (process.env.DBG) console.log("gone", bot.s.logs.slice(-8).map((l) => l.text));
      return false;
    }
    if (a.isFollower) return true;
    const ab = bot.s.player.abilities.find((x) => x.id === "beguiling")!;
    if (seen(bot, a) && ab.cooldownLeft === 0) {
      bot.act((s) => E.performUseAbility(s, "beguiling", a.x, a.y));
      continue;
    }
    // Anything else that bars the way is fought; the creature to be spared, and any others like it, never are.
    const pest = bot.s.enemies.find(
      (e) => e.id !== id && !spare(e) && !e.isFollower && E.isHostileToPlayer(bot.s, e) && Math.max(Math.abs(e.x - bot.s.player.x), Math.abs(e.y - bot.s.player.y)) <= 1,
    );
    if (pest) {
      bot.act((s) => E.performMoveOrAttack(s, pest.x - s.player.x, pest.y - s.player.y));
      continue;
    }
    const near = Math.max(Math.abs(a.x - bot.s.player.x), Math.abs(a.y - bot.s.player.y)) <= 1;
    const path = near ? [] : E.getClickWalkPath(bot.s, a.x, a.y);
    // Never explore() here: it fights whatever it meets, the creature to be spared included.
    const step = (to: { x: number; y: number }) => bot.act((s) => E.performMoveOrAttack(s, to.x - s.player.x, to.y - s.player.y));
    if (path.length > 0) step(path[0]);
    else if (!near) {
      // The route tests sparing, not exploring: steer by the true map, around everyone.
      const next = trueStep(bot, a.x, a.y);
      if (next) step(next);
      else bot.act(E.performWait);
    } else bot.act(E.performWait);
  }
  if (process.env.DBG) {
    const a = bot.s.enemies.find((e) => e.id === id);
    console.log("beguile gave up", a && { at: [a.x, a.y], me: [bot.s.player.x, bot.s.player.y], seen: seen(bot, a), cd: bot.s.player.abilities.find((x) => x.id === "beguiling")?.cooldownLeft, view: bot.s.viewMode, zone: bot.s.zoneName }, bot.s.logs.slice(-6).map((l) => l.text));
  }
  return false;
}

const drams = (bot: Pilgrim) => bot.s.player.waterDrams;
/** What the last payout said it paid (travel costs water too, so the purse alone cannot tell). */
function lastPay(bot: Pilgrim): { drams: number; rep: number } | null {
  for (let i = bot.s.logs.length - 1; i >= 0; i--) {
    const m = /QUEST COMPLETE: .*Reward: \+(\d+) drams, \+\d+ XP, ([+-]?\d+) Water Guild rep/.exec(bot.s.logs[i].text);
    if (m) return { drams: Number(m[1]), rep: Number(m[2]) };
  }
  return null;
}
const guild = (bot: Pilgrim) => bot.s.factionRep.merchants ?? 0;
const isQuarry = (q: E.TobQuest) => (e: E.TobActor) => e.name === q.quarry || e.name.endsWith(`(Legendary ${q.quarry})`);

type Outcome = string | null; // null = passed, else what went wrong

const ROUTES: Record<string, (seed: string) => Outcome> = {
  /** Runaways brought round alive: beguiled quarry counts, and each one spared pays the bonus. */
  "hunt-spared": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "hunt");
    patch(bot, q.id, { sparedBonus: 10 });
    giveMutation(bot, "beguiling", 10);
    bot.goTo({ x: q.placeX!, y: q.placeY!, depth: q.placeDepth ?? 0 });
    // Any others of the kind count too, so an ambush on the way can finish the hunt before the den is reached.
    if (E.isQuestReady(live(bot, q.id)) && !live(bot, q.id).spared) {
      collect(bot, q.id);
      return live(bot, q.id).completed ? null : "finished on the road, but not paid";
    }
    bot.act(E.performWait);
    for (let pass = 0; pass < 8 && !E.isQuestReady(live(bot, q.id)); pass++) {
      const prey = bot.s.enemies.find((e) => isQuarry(q)(e) && !e.isFollower);
      if (!prey) {
        bot.explore(() => bot.s.enemies.some((e) => isQuarry(q)(e) && !e.isFollower), 3000);
        continue;
      }
      if (!beguile(bot, prey.id, (e) => isQuarry(q)(e) && !live(bot, q.id).spared)) bot.hunt((e) => e.id === prey.id, () => !bot.s.enemies.some((e) => e.id === prey.id && !e.isFollower));
    }
    const spared = live(bot, q.id).spared ?? 0;
    if (!E.isQuestReady(live(bot, q.id))) return `not ready (${live(bot, q.id).progress}/${q.targetCount}, ${spared} spared)`;
    if (spared === 0) return "nothing was spared";
    collect(bot, q.id);
    if (!live(bot, q.id).completed) return "not paid";
    const paid = lastPay(bot)?.drams ?? 0;
    if (paid !== q.rewardDrams + spared * 10) return `paid ${paid}, expected ${q.rewardDrams} + ${spared}x10`;
    return null;
  },

  /** The lost thing in a creature's pack: killed, it spills; picked up, it is home free. */
  "fetch-carried-kill": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "fetch", (o) => o.whereLost !== "stall");
    patch(bot, q.id, { whereLost: "carried" });
    bot.goTo({ x: q.placeX!, y: q.placeY!, depth: q.placeDepth ?? 0 });
    bot.act(E.performWait);
    const carrier = bot.s.enemies.find((e) => e.inventory.some((it) => it.questId === q.id));
    if (!carrier) return `no carrier (${live(bot, q.id).carrierName ?? "none named"})`;
    if (!E.getQuestTask(bot.s, live(bot, q.id)).includes(carrier.name)) return "the task does not name the carrier";
    for (let i = 0; i < 800; i++) {
      const c = bot.s.enemies.find((e) => e.id === carrier.id);
      if (!c) break;
      const adjacent = Math.max(Math.abs(c.x - bot.s.player.x), Math.abs(c.y - bot.s.player.y)) <= 1;
      const next = adjacent ? c : trueStep(bot, c.x, c.y);
      // A peaceful carrier only talks when bumped: strike it on purpose (Ctrl + direction).
      if (next) bot.act((s) => E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y, adjacent));
      else bot.act(E.performWait);
    }
    if (bot.s.enemies.some((e) => e.id === carrier.id)) return `${carrier.name} still alive`;
    if (!bot.fetchHere((it) => it.questId === q.id, q.itemName ?? "it")) return "it did not spill";
    collect(bot, q.id);
    return live(bot, q.id).completed ? null : "not paid";
  },

  /** The carrier beguiled, and the thing taken from it as from any companion. */
  "fetch-carried-beguile": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "fetch", (o) => o.whereLost !== "stall");
    patch(bot, q.id, { whereLost: "carried" });
    giveMutation(bot, "beguiling", 10);
    bot.goTo({ x: q.placeX!, y: q.placeY!, depth: q.placeDepth ?? 0 });
    bot.act(E.performWait);
    const carrier = bot.s.enemies.find((e) => e.inventory.some((it) => it.questId === q.id));
    if (!carrier) return "no carrier";
    if (carrier.isMerchant) return "carrier is a merchant";
    if (!beguile(bot, carrier.id)) {
      if (bot.s.enemies.some((e) => e.id === carrier.id)) return `${carrier.name} would not be beguiled`;
      // Something else got to it first: what it carried must still be there to pick up.
      if (!bot.fetchHere((it) => it.questId === q.id, q.itemName ?? "it")) return `${carrier.name} was killed and nothing spilled`;
      collect(bot, q.id);
      return live(bot, q.id).completed ? null : "not paid";
    }
    const item = bot.s.enemies.find((e) => e.id === carrier.id)!.inventory.find((it) => it.questId === q.id);
    if (!item) return "the companion no longer has it";
    // A companion steps off after anything hostile, so close on where it is now until it is in reach.
    // (walkTo stops to fight whatever is in view, and a shooter it cannot reach holds it there for good.)
    const beside = (a: E.TobActor) => Math.max(Math.abs(a.x - bot.s.player.x), Math.abs(a.y - bot.s.player.y)) <= 1;
    for (let k = 0; k < 120; k++) {
      const c = bot.s.enemies.find((e) => e.id === carrier.id);
      if (!c || beside(c)) break;
      const pest = bot.s.enemies.find((e) => !e.isFollower && beside(e) && E.isHostileToPlayer(bot.s, e));
      const to = pest ?? trueStep(bot, c.x, c.y);
      bot.act((s) => (to ? E.performMoveOrAttack(s, to.x - s.player.x, to.y - s.player.y) : E.performWait(s)));
    }
    bot.act((s) => E.performTakeFromCompanion(s, carrier.id, item.id));
    bot.act(E.performWait);
    if (!E.isQuestReady(live(bot, q.id))) return "took it, but the contract is not ready";
    collect(bot, q.id);
    return live(bot, q.id).completed ? null : "not paid";
  },

  /** Sold on: bought back off a stall in another town, and the pay covers the price. */
  "fetch-stall": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "fetch");
    const home = { x: q.homeX!, y: q.homeY! };
    const stallTown = bot.s.overworld
      .filter((t) => t.biome === "settlement" && !(t.x === home.x && t.y === home.y))
      .sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))[0];
    if (q.whereLost !== "stall") patch(bot, q.id, { whereLost: "stall", stallPrice: 30, placeX: stallTown.x, placeY: stallTown.y, placeDepth: 0 });
    const at = live(bot, q.id);
    let start = drams(bot);
    bot.goTo({ x: at.placeX!, y: at.placeY!, depth: 0 });
    bot.act(E.performWait);
    // The route tests the stall, not the purse: a long road can leave less water than the price.
    const short = Math.max(0, (at.stallPrice ?? 30) + 20 - drams(bot));
    start += short;
    bot.s = { ...bot.s, player: { ...bot.s.player, waterDrams: drams(bot) + short } };
    const stall = bot.s.enemies.find((e) => e.shopStock?.some((it) => it.questId === q.id));
    if (!stall) return "no stall has it";
    const item = stall.shopStock!.find((it) => it.questId === q.id)!;
    bot.bump(stall.id);
    bot.act((s) => E.performOpenTrade(s, stall.id));
    const quote = E.quoteBarterTrade(bot.s, bot.s.enemies.find((e) => e.id === stall.id)!, [item.id], []);
    bot.act((s) => E.performBarterTrade(s, stall.id, [item.id], []));
    if (bot.s.activeTradeNpcId) bot.act((s) => E.performLeaveTrade(s));
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    if (!bot.s.player.inventory.some((it) => it.questId === q.id)) return `could not buy it (${quote.status}, ${quote.net} dr)`;
    collect(bot, q.id);
    if (!live(bot, q.id).completed) return `not paid: ${E.getQuestTask(bot.s, live(bot, q.id))}`;
    if (drams(bot) - start <= 0) return `lost water on it (${drams(bot) - start})`;
    return null;
  },

  /** Every parcel opened on the way: what comes out, and whether the recipient pays half. */
  "deliver-opened": (seed) => {
    const wrong: string[] = [];
    for (const name of Object.keys(PARCEL_CONTENTS)) {
      const bot = newBot(seed);
      const q = takeKind(bot, "deliver");
      patch(bot, q.id, { itemName: name });
      bot.s = { ...bot.s, player: { ...bot.s.player, inventory: bot.s.player.inventory.map((it) => (it.questId === q.id ? { ...it, name } : it)) } };
      const parcel = bot.s.player.inventory.find((it) => it.questId === q.id)!;
      if (!E.canOpenParcel(bot.s, parcel)) {
        wrong.push(`${name}: cannot be opened`);
        continue;
      }
      const packBefore = bot.s.player.inventory.length;
      const loreBefore = bot.s.discoveredLoreIds.length;
      const foesBefore = bot.s.enemies.length;
      bot.act((s) => E.performOpenParcel(s, parcel.id));
      const gives = PARCEL_CONTENTS[name].gives;
      if (gives && "item" in gives && bot.s.player.inventory.length !== packBefore + 1) wrong.push(`${name}: no ${gives.item}`);
      if (gives && "secret" in gives && bot.s.discoveredLoreIds.length !== loreBefore + 1) wrong.push(`${name}: no secret`);
      if (gives && "creature" in gives && bot.s.enemies.length !== foesBefore + 1) wrong.push(`${name}: no ${gives.creature}`);
      if (!bot.s.player.inventory.some((it) => it.name === `${name}${PARCEL_OPENED_SUFFIX}`)) wrong.push(`${name}: not marked opened`);
      if (E.canOpenParcel(bot.s, bot.s.player.inventory.find((it) => it.questId === q.id)!)) wrong.push(`${name}: opens twice`);
      bot.fight(60);
      work(bot, q.id);
      if (!live(bot, q.id).completed) {
        wrong.push(`${name}: not paid`);
        continue;
      }
      const noticed = PARCEL_CONTENTS[name].noticed;
      const pay = noticed ? Math.floor(q.rewardDrams / 2) : q.rewardDrams;
      const got = lastPay(bot);
      if (got?.drams !== pay) wrong.push(`${name}: paid ${got?.drams}, expected ${pay}`);
      const repWant = noticed ? -CONTRACT_ABANDON_REP : (q.rewardRep ?? 50);
      if (got?.rep !== repWant) wrong.push(`${name}: Guild ${got?.rep}, expected ${repWant}`);
    }
    return wrong.length ? wrong.join("; ") : null;
  },

  /** A parcel sold to the fence in a third town: paid at once, the contract gone, the Guild sour. */
  "deliver-fenced": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "deliver");
    let fence = live(bot, q.id).fence;
    if (!fence) {
      // Not offered this time: set one up in another town, as half of all offers do.
      const town = bot.s.overworld.find((t) => t.biome === "settlement" && !(t.x === q.placeX && t.y === q.placeY) && !(t.x === q.homeX && t.y === q.homeY))!;
      bot.goTo({ x: town.x, y: town.y });
      const someone = bot.s.enemies.find((e) => !e.isFollower && !E.isHostileToPlayer(bot.s, e) && !e.isMerchant);
      if (!someone) return `nobody in ${town.name}`;
      fence = { name: someone.name, x: town.x, y: town.y, town: town.name, drams: 40 };
      patch(bot, q.id, { fence });
    }
    bot.goTo({ x: fence.x, y: fence.y });
    const who = () => bot.s.enemies.find((e) => e.name === fence!.name);
    if (!who()) bot.explore(() => Boolean(who()), 3000);
    if (!who()) return `${fence.name} not found`;
    bot.bump(who()!.id);
    if (!E.getFenceOffer(bot.s, who()!)) return "no fence offer on the card";
    const d0 = drams(bot);
    const g0 = guild(bot);
    bot.act((s) => E.performSellToFence(s, who()!.id));
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    if (bot.s.quests.some((o) => o.id === q.id)) return "the contract is still open";
    if (bot.s.player.inventory.some((it) => it.questId === q.id)) return "still carrying the parcel";
    if (drams(bot) - d0 !== fence.drams) return `paid ${drams(bot) - d0}, expected ${fence.drams}`;
    if (g0 - guild(bot) !== E.FENCED_PARCEL_REP) return `Guild fell ${g0 - guild(bot)}, expected ${E.FENCED_PARCEL_REP}`;
    return null;
  },

  /** Sounded by Clairvoyance from up to two strata above. */
  "depth-scried": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "depth");
    giveMutation(bot, "clairvoyance", 3);
    const from = Math.max(0, (q.placeDepth ?? 1) - E.SCRY_SOUNDING_REACH);
    bot.goTo({ x: q.placeX!, y: q.placeY!, depth: from });
    if (bot.s.depth >= (q.placeDepth ?? 1)) return "walked all the way down";
    if (E.isQuestReady(live(bot, q.id))) return "ready before scrying";
    bot.act((s) => E.performUseAbility(s, "clairvoyance", s.player.x, s.player.y));
    if (!E.isQuestReady(live(bot, q.id))) return `scrying from Stratum -${bot.s.depth} did not count`;
    collect(bot, q.id);
    return live(bot, q.id).completed ? null : "not paid";
  },

  /** Rubbings made from codices alone. */
  "shrines-codex": (seed) => {
    const bot = newBot(seed);
    const q = takeKind(bot, "shrines");
    const books: E.TobItem[] = Array.from({ length: q.targetCount }, (_, i) => ({
      id: `test-codex-${i}`,
      name: `Test Codex ${i}`,
      kind: "consumable",
      glyph: "?",
      color: "#fff",
      isBook: true,
      bookRead: false,
      sultanIdx: i % Math.max(1, bot.s.sultans.length),
      valueDrams: 5,
      weight: 1,
      description: "",
    }));
    bot.s = { ...bot.s, player: { ...bot.s.player, inventory: [...bot.s.player.inventory, ...books] } };
    for (const b of books) bot.act((s) => E.performUseOrEquipItem(s, b.id));
    if (!E.isQuestReady(live(bot, q.id))) return `not ready (${live(bot, q.id).progress}/${q.targetCount})`;
    collect(bot, q.id);
    return live(bot, q.id).completed ? null : "not paid";
  },
};

export function playRoutes(which: string, seed: string): Array<{ route: string; ok: boolean; note: string }> {
  const names = which === "all" ? Object.keys(ROUTES) : [which];
  return names.map((route) => {
    try {
      const out = ROUTES[route](seed);
      return { route, ok: out === null, note: out ?? "" };
    } catch (err) {
      return { route, ok: false, note: `${err instanceof PilgrimDied ? "died" : "stuck"}: ${(err as Error).message.slice(0, 160)}` };
    }
  });
}

const isMain = process.argv[1]?.endsWith("playtest-tob-contract-routes.ts");
if (isMain) {
  const which = process.argv[2] ?? "all";
  const seed = process.argv[3] ?? "CONTRACTS-1";
  if (which !== "all" && !ROUTES[which]) {
    console.log(`routes: ${Object.keys(ROUTES).join(", ")}`);
    process.exit(2);
  }
  const rows = playRoutes(which, seed);
  for (const r of rows) console.log([seed, r.route, r.ok ? "ok" : "FAIL", r.note].join(" | "));
  process.exit(rows.every((r) => r.ok) ? 0 : 1);
}
