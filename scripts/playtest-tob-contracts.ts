/**
 * Side work, played through: takes contracts from townsfolk (every kind: hunt, recovery, delivery,
 * sounding, rubbings), does each one with the engine-level pilgrim, and goes back to be paid in person.
 * Prints one line per contract: kind | title | result | turns spent | reward.
 * Run: npx tsx scripts/playtest-tob-contracts.ts [seed] [level...]
 */
import * as E from "../src/utils/tobEngine";
import { Pilgrim, PilgrimDied, PilgrimStuck } from "./tob-pilgrim-bot";
import {
  CONTRACT_OFFER_TURNS,
  MAX_OPEN_CONTRACTS,
} from "../src/utils/tob/tobQuests";

export interface ContractResult {
  kind: string;
  title: string;
  level: number;
  result: "paid" | "unpaid" | "stuck" | "died";
  turns: number;
  reward: string;
  note: string;
}

const KINDS = ["hunt", "fetch", "deliver", "depth", "shrines"] as const;

/** Townsfolk here who would offer work, if bumped. */
export function workGivers(bot: Pilgrim): E.TobActor[] {
  return bot.s.enemies.filter((e) => E.getContractOffer(bot.s, e));
}

/** Bumps a giver and takes their offer; the contract taken, if any. */
export function takeFrom(bot: Pilgrim, npc: E.TobActor): E.TobQuest | undefined {
  const before = new Set(bot.s.quests.map((q) => q.id));
  bot.bump(npc.id);
  bot.act((s) => E.performRequestQuest(s, npc.id));
  if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
  return bot.s.quests.find((q) => !before.has(q.id));
}

export const live = (bot: Pilgrim, id: string) =>
  bot.s.quests.find((q) => q.id === id)!;

/** Reads Sultan Shrines (&) not yet read, town by town, until the contract is ready. */
function readShrines(bot: Pilgrim, id: string): void {
  const towns = bot.s.overworld
    .filter((t) => t.biome === "settlement")
    .sort(
      (a, b) =>
        Math.max(Math.abs(a.x - bot.s.owX), Math.abs(a.y - bot.s.owY)) -
        Math.max(Math.abs(b.x - bot.s.owX), Math.abs(b.y - bot.s.owY)),
    );
  for (const town of towns) {
    if (E.isQuestReady(live(bot, id))) return;
    bot.goTo({ x: town.x, y: town.y });
    for (let k = 0; k < 4 && !E.isQuestReady(live(bot, id)); k++) {
      const unread = (t: E.TileCell) =>
        t.kind === "shrine" && !t.shrineInspected;
      if (bot.findTile(unread) < 0)
        bot.explore(() => bot.findTile(unread) >= 0, 2500);
      const at = bot.findTile(unread);
      if (at < 0) break;
      const { w } = E.getMapDims(bot.s);
      const sx = at % w;
      const sy = Math.floor(at / w);
      for (const [dx, dy] of [
        [0, 1],
        [1, 0],
        [-1, 0],
        [0, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        if (bot.walkTo(sx + dx, sy + dy)) {
          bot.act((s) =>
            E.performMoveOrAttack(s, sx - s.player.x, sy - s.player.y),
          );
          break;
        }
    }
  }
}

/** Buys a contract's lost thing off the stall it was sold to (already in town). */
export function buyBack(bot: Pilgrim, id: string): void {
  bot.act(E.performWait);
  const stall = bot.s.enemies.find((e) => e.shopStock?.some((it) => it.questId === id));
  if (!stall) throw new PilgrimStuck(`no stall in ${bot.s.zoneName} has it`);
  const item = stall.shopStock!.find((it) => it.questId === id)!;
  bot.bump(stall.id);
  bot.act((s) => E.performOpenTrade(s, stall.id));
  bot.act((s) => E.performBarterTrade(s, stall.id, [item.id], []));
  if (bot.s.activeTradeNpcId) bot.act((s) => E.performLeaveTrade(s));
  if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
}

/** Does the work of one contract, short of being paid. */
export function work(bot: Pilgrim, id: string): void {
  const q = live(bot, id);
  const place =
    q.placeX !== undefined
      ? { x: q.placeX, y: q.placeY!, depth: q.placeDepth ?? 0 }
      : undefined;
  if (q.kind === "shrines") return readShrines(bot, id);
  if (q.kind === "deliver") {
    bot.goTo({ x: place!.x, y: place!.y });
    const to = () => bot.s.enemies.find((e) => e.name === q.toName);
    if (!to()) bot.explore(() => Boolean(to()), 3000);
    if (!to()) throw new PilgrimStuck(`no ${q.toName} in ${bot.s.zoneName}`);
    if (!bot.bump(to()!.id, 900)) {
      bot.explore(() => {
        const t = to();
        if (!t) return false;
        const { w } = E.getMapDims(bot.s);
        return bot.s.explored[t.y * w + t.x] === 1;
      }, 2000);
      if (to()) bot.bump(to()!.id, 600);
    }
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    return;
  }
  bot.goTo(place!);
  if (q.kind === "depth") {
    bot.act(E.performWait);
    return;
  }
  if (q.kind === "fetch" && q.whereLost === "stall") {
    buyBack(bot, id);
    return;
  }
  if (q.kind === "fetch") {
    bot.fetchHere((it) => it.questId === id, q.itemName ?? "the lost thing");
    return;
  }
  if (q.kind === "hunt") {
    const isQuarry = (e: E.TobActor) =>
      e.name === q.quarry || e.name.endsWith(`(Legendary ${q.quarry})`);
    for (let pass = 0; pass < 12 && !E.isQuestReady(live(bot, id)); pass++) {
      if (!bot.s.enemies.some(isQuarry))
        bot.explore(
          () => bot.s.enemies.some(isQuarry) || E.isQuestReady(live(bot, id)),
          4000,
        );
      if (!bot.s.enemies.some(isQuarry)) break;
      bot.hunt(
        isQuarry,
        () => E.isQuestReady(live(bot, id)) || !bot.s.enemies.some(isQuarry),
      );
    }
  }
}

/** Goes home and bumps the giver to be paid. */
export function collect(bot: Pilgrim, id: string): void {
  const q = live(bot, id);
  bot.goTo({ x: q.homeX!, y: q.homeY! });
  const giver = () => bot.s.enemies.find((e) => e.name === q.giver);
  if (!giver()) bot.explore(() => Boolean(giver()), 3000);
  if (!giver())
    throw new PilgrimStuck(`${q.giver} is not in ${bot.s.zoneName}`);
  // A neighbour asleep in the doorway keeps the way shut until morning: give it until then.
  if (!bot.bump(giver()!.id, 900) && giver()) bot.bump(giver()!.id, 600);
  if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
}

function runOne(bot: Pilgrim, q: E.TobQuest, level: number): ContractResult {
  const t0 = bot.s.turn;
  const drams0 = bot.s.player.waterDrams;
  const base = { kind: q.kind, title: q.title, level, reward: "" };
  try {
    work(bot, q.id);
    // A parcel is paid for on delivery, by its recipient.
    if (q.kind === "deliver") {
      const after = live(bot, q.id);
      if (!after.completed) {
        bot.act((s) => E.performAbandonQuest(s, q.id));
        return {
          ...base,
          result: "unpaid",
          turns: bot.s.turn - t0,
          note: `delivered but not paid: ${E.getQuestTask(bot.s, after)}`,
        };
      }
      return {
        ...base,
        result: "paid",
        turns: bot.s.turn - t0,
        reward: `+${bot.s.player.waterDrams - drams0} dr`,
        note: "",
      };
    }
    const ready = E.isQuestReady(live(bot, q.id));
    if (!ready) {
      const quest = live(bot, q.id);
      bot.act((s) => E.performAbandonQuest(s, q.id));
      return {
        ...base,
        result: "unpaid",
        turns: bot.s.turn - t0,
        note: `not ready (${quest.progress}/${quest.targetCount}): ${E.getQuestTask(bot.s, quest)}`,
      };
    }
    collect(bot, q.id);
    const after = live(bot, q.id);
    return {
      ...base,
      result: after.completed ? "paid" : "unpaid",
      turns: bot.s.turn - t0,
      reward: `+${bot.s.player.waterDrams - drams0} dr`,
      note: after.completed
        ? ""
        : `ready but not paid: ${E.getQuestTask(bot.s, after)}`,
    };
  } catch (err) {
    if (err instanceof PilgrimDied) throw err;
    if (bot.s.quests.some((x) => x.id === q.id && !x.completed))
      bot.s = E.performAbandonQuest(bot.s, q.id);
    return {
      ...base,
      result: "stuck",
      turns: bot.s.turn - t0,
      note: (err as Error).message.slice(0, 140),
    };
  }
}

/**
 * Plays contracts for one seed: in the home town, then in each nearby town, take what is offered (up to
 * three at once) and do it, until every kind has been done `perKind` times or the towns run out.
 */
export function playContracts(
  seed: string,
  levels: number[] = [1, 5, 9],
  perKind = 1,
): ContractResult[] {
  const results: ContractResult[] = [];
  for (const level of levels) {
    const s0 = E.createInitialTobState(seed, {
      ...E.DEFAULT_BUILD,
      playMode: "roleplay",
    });
    const bot = new Pilgrim(
      { ...s0, player: { ...s0.player, level } },
      { assist: true, maxActions: 60000 },
    );
    const done = new Map<string, number>();
    const need = () => KINDS.filter((k) => (done.get(k) ?? 0) < perKind);
    const towns = bot.s.overworld
      .filter((t) => t.biome === "settlement")
      .sort(
        (a, b) =>
          Math.max(Math.abs(a.x - s0.owX), Math.abs(a.y - s0.owY)) -
          Math.max(Math.abs(b.x - s0.owX), Math.abs(b.y - s0.owY)),
      );
    try {
      for (const town of towns) {
        if (need().length === 0) break;
        bot.goTo({ x: town.x, y: town.y });
        // Offers change with the date: ask again on a later day if this town had nothing new.
        for (let day = 0; day < 2 && need().length > 0; day++) {
          const taken: E.TobQuest[] = [];
          for (const npc of workGivers(bot)) {
            if (taken.length >= MAX_OPEN_CONTRACTS) break;
            const offer = E.getContractOffer(bot.s, npc);
            if (
              !offer ||
              !need().includes(offer.kind as (typeof KINDS)[number])
            )
              continue;
            if (taken.some((t) => t.kind === offer.kind)) continue;
            const q = takeFrom(bot, npc);
            if (q) taken.push(q);
          }
          for (const q of taken) {
            const r = runOne(bot, q, level);
            results.push(r);
            done.set(q.kind, (done.get(q.kind) ?? 0) + 1);
          }
          if (taken.length === 0) {
            // Wait out to the next offer date in town.
            const until =
              (Math.floor(bot.s.turn / CONTRACT_OFFER_TURNS) + 1) *
              CONTRACT_OFFER_TURNS;
            while (bot.s.turn < until) bot.act(E.performWait);
          }
        }
      }
    } catch (err) {
      results.push({
        kind: "-",
        title: "-",
        level,
        result: err instanceof PilgrimDied ? "died" : "stuck",
        turns: 0,
        reward: "",
        note: (err as Error).message.slice(0, 140),
      });
    }
    for (const k of need())
      results.push({
        kind: k,
        title: "(never offered)",
        level,
        result: "unpaid",
        turns: 0,
        reward: "",
        note: "no town offered it",
      });
  }
  return results;
}

const isMain = process.argv[1]?.endsWith("playtest-tob-contracts.ts");
if (isMain) {
  const seed = process.argv[2] ?? "CONTRACTS-1";
  const levels = process.argv
    .slice(3)
    .map(Number)
    .filter((n) => n > 0);
  const results = playContracts(seed, levels.length ? levels : undefined);
  console.log("seed | level | kind | title | result | turns | reward | note");
  for (const r of results)
    console.log(
      [
        seed,
        `L${r.level}`,
        r.kind,
        r.title,
        r.result,
        `T${r.turns}`,
        r.reward,
        r.note,
      ].join(" | "),
    );
}
