/**
 * An engine-level pilgrim for playtesting the main questline with real actions: overworld steps (ambushes,
 * getting lost and road sightings included), auto-explore, attack-nearest, resting, stairs, talking to
 * elders, examining and the Ascension Pylon. Nothing is placed or teleported for it.
 *
 * `assist` starts every action at full health and counts each top-up, so the quest logic can be walked end
 * to end even where the bot's tactics would lose the fight; only a single action worth more than the
 * pilgrim's whole health can still kill it. With assist off, the first death ends the run.
 *
 * In a fight it keeps a fixed order each beat (scripts/tob-bot-tactics.ts): step out of a telegraphed
 * ring, then triage (a tonic or a Force Bubble when hurt), then shoot a foe it cannot reach, then melee.
 * Between fights it puts on strict gear upgrades, keeps its water reserve from running dry, cooks when hungry
 * and sees to whatever it has caught: a campfire cure if there is one, a town physicker if not.
 */
import { getVowRefusal } from "../src/utils/tob/tobVows";
import { type BuildPlan, pickBuildPlan } from "./tob-bot-builds";
import { Kitchen } from "./tob-bot-kitchen";
import { isCarrionFeeder } from "../src/utils/tob/tobCorpses";
import { writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";
import {
  BotGearItem,
  getHealWorth,
  HEAL_WORTH_SHARE,
  pickGrenadeThrow,
  pickRangedTarget,
  pickSlotUpgrade,
  pickSurvivalAction,
  pickTelegraphEscapeStep,
  scoreGear,
} from "./tob-bot-tactics";
import { getVesselDrams } from "../src/utils/tob/tobLiquids";
import { getRustPenalty } from "../src/utils/tob/tobRust";

export class PilgrimDied extends Error {}
export class PilgrimStuck extends Error {}

/** One meeting with a boss or guardian, from first sight to whatever ended it. Turns away from it do not count. */
export interface BossFight {
  label: string;
  /** `open`: still alive when the run ended, or left behind. `unseen`: it fell before the pilgrim ever saw it. */
  outcome: "killed" | "open" | "slew" | "unseen";
  /** Turns it stood in sight; of those, how many behind a forcefield; and how many after it was first hurt. */
  sight: number;
  shielded: number;
  sinceBlow: number;
  /** HP the pilgrim lost, net, with this the nearest boss in sight. Its company's blows are in here too. */
  hpLost: number;
}

export interface BotOptions {
  assist: boolean;
  /**
   * Spend mutation points and use the body's active powers in a fight (lances, discharge, Beguiling, a blink out of
   * trouble). On by default for an honest pilgrim, off for an assisted one; PILGRIM_POWERS=0 turns it off everywhere.
   */
  powers?: boolean;
  /** Hard cap on actions for one run. */
  maxActions?: number;
  /** Periodic save/load fuzz interval (actions). Defaults to PILGRIM_RELOAD_EVERY env var (0 = disabled). */
  reloadEvery?: number;
  /**
   * Quirk batch 8: take an Act II part from a carrion-eating guardian by throwing it meat, not by killing it.
   * The function hands over the meat on the guardian's stratum (a body three days old is gone when it lands).
   */
  bait?: (s: E.TobGameState) => E.TobItem;
  /** Looked at after every action; anything but null is a broken rule and stops the run as STUCK. */
  watch?: (now: E.TobGameState, before: E.TobGameState) => string | null;
}

/** How far it will walk to stairs to break off a fight: with room to do it, and with a foe already beside it. */
const RETREAT_STEPS = 14;
const RETREAT_DASH = 4;
const RETREATS_PER_STRATUM = 3;

const sign = (n: number) => (n > 0 ? 1 : n < 0 ? -1 : 0);
const DIRS: Array<[number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];

/** Ranked first with mutation points, best first: what a fighter leans on. */
const POWER_ORDER: E.MutationId[] = [
  "carapace",
  "force_bubble",
  "light_manipulation",
  "beguiling",
  "electrical_generation",
  "regeneration",
  "horns",
  "teleportation",
  "precognition",
  "teleport_other",
  "burgeoning",
];

/** Below this share of its health, a pilgrim counts itself frightened. */
const SCARE_AT = 0.35;

/** Turns of extra care after a vision ended in death: the same blows are coming, on the same dice. */
const WARY_TURNS = 60;

export class Pilgrim {
  s: E.TobGameState;
  actions = 0;
  assists = 0;
  kills = 0;
  /** Tactics used, for the run summary. */
  dodges = 0;
  tonics = 0;
  shots = 0;
  grenades = 0;
  modsFitted = 0;
  cellsSwapped = 0;
  reloads = 0;
  retreats = 0;
  drinks = 0;
  upgrades = 0;
  bounces = 0;
  meals = 0;
  cures = 0;
  /** Rapid Advancements spent. */
  surges = 0;
  /** Deaths walked back from inside a precognitive vision. */
  foreseen = 0;
  /** Heals early and shoves foes off until this turn. */
  private waryUntil = -1;
  private readonly reloadEvery: number;
  private reloadDue = false;
  /** Largest HP loss over one action, and what did it. */
  worstHit = { dmg: 0, where: "" };
  readonly notes: string[] = [];
  /** Turn and level at each milestone. */
  readonly milestones: Array<{
    what: string;
    turn: number;
    level: number;
    actions: number;
  }> = [];
  /** Butchering, recipes and rare dishes (scripts/tob-bot-kitchen.ts). */
  readonly kitchen = new Kitchen(this);
  private readonly maxActions: number;
  /** Powers used, by id. */
  readonly powersUsed: Record<string, number> = {};
  /** Skill actions used, by id (PILGRIM_ACTIONS=0 turns them off). */
  readonly skillsUsed: Partial<Record<E.SkillId, number>> = {};
  /** What this pilgrim is building toward; undefined builds nothing (PILGRIM_BUILD=0, or an assisted run). */
  readonly plan: BuildPlan | undefined;
  private readonly powered: boolean;
  /**
   * The share of warnings it heeds: telegraphs, its own wounds, foresight. 1 plays like an expert who never looks
   * away; PILGRIM_HEED=0.5 like someone playing fast. Which ones slip by is fixed, so a run repeats.
   */
  private readonly heed: number;
  private warnings = 0;
  /** Health lost over the run, in whole health bars, and how often it fell below `SCARE_AT`. */
  barsLost = 0;
  scares = 0;

  constructor(
    s: E.TobGameState,
    readonly opts: BotOptions,
  ) {
    this.s = s;
    this.maxActions = opts.maxActions ?? 250_000;
    const envReload = Number(process.env.PILGRIM_RELOAD_EVERY ?? 0);
    this.reloadEvery = opts.reloadEvery ?? (Number.isFinite(envReload) && envReload > 0 ? Math.floor(envReload) : 0);
    const heed = Number(process.env.PILGRIM_HEED ?? 1);
    this.heed = opts.assist || !Number.isFinite(heed) ? 1 : heed;
    this.powered = (opts.powers ?? !opts.assist) && process.env.PILGRIM_POWERS !== "0";
    this.plan = opts.assist || process.env.PILGRIM_BUILD === "0" ? undefined : pickBuildPlan(s.player);
  }

  note(line: string): void {
    this.notes.push(
      `[T${this.s.turn} L${this.s.player.level} d${this.s.depth}] ${line}`,
    );
  }

  mark(what: string): void {
    this.milestones.push({
      what,
      turn: this.s.turn,
      level: this.s.player.level,
      actions: this.actions,
    });
  }

  /** Applies one action and keeps the pilgrim upright (assist) or stops at death. */
  /** What the world gave it, for the bench row: conditions caught, points drained, turns begun in bad air. */
  caught: Record<string, number> = {};
  /** Economy & survival telemetry (read-only; never touches RNG). */
  dramsMin = Infinity;
  dramsPeak = 0;
  thirstNearMisses = 0;
  bitsPeak = 0;
  private readonly bossFights = new Map<string, BossFight & { name: string; hurt: boolean }>();

  private bossLabelOf(e: E.TobActor): string | null {
    if (e.bossId === "cistern_mind") return "Cistern-Mind";
    if (e.isBoss || /Chrome Cherub/.test(e.name)) return "Chrome Cherub";
    if (/Chrome Pyramid/.test(e.name)) return "Chrome Pyramid";
    if (e.isGuardian) return "Act II Guardian";
    return null;
  }

  private noteTelemetry(before: E.TobGameState): void {
    const p = this.s.player;
    if (p.waterDrams < this.dramsMin) this.dramsMin = p.waterDrams;
    if (p.waterDrams > this.dramsPeak) this.dramsPeak = p.waterDrams;
    if ((p.bits ?? 0) > this.bitsPeak) this.bitsPeak = p.bits ?? 0;
    const dt = Math.max(0, this.s.turn - before.turn);
    if (dt > 0 && (p.waterDrams <= 5 || (p.thirst ?? 0) >= 80)) this.thirstNearMisses++;

    const { w } = E.getMapDims(this.s);
    const sameZone =
      before.viewMode === "local" &&
      this.s.viewMode === "local" &&
      before.zoneName === this.s.zoneName &&
      before.depth === this.s.depth;
    let nearest: BossFight | null = null;
    let nearestAt = Infinity;
    if (this.s.viewMode === "local")
      for (const e of this.s.enemies) {
        const label = this.bossLabelOf(e);
        if (!label || this.s.visible[e.y * w + e.x] !== 1 || !E.isHostileToPlayer(this.s, e)) continue;
        let f = this.bossFights.get(e.id);
        if (!f) {
          f = { label, name: e.name, outcome: "open", sight: 0, shielded: 0, sinceBlow: 0, hpLost: 0, hurt: false };
          this.bossFights.set(e.id, f);
        }
        const was = before.enemies.find((o) => o.id === e.id);
        if (f.hurt) f.sinceBlow += dt;
        else if (was && e.hp < was.hp) f.hurt = true;
        f.sight += dt;
        if ((e.forceBubbleTurns ?? 0) > 0) f.shielded += dt;
        const dist = Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
        if (dist < nearestAt) [nearest, nearestAt] = [f, dist];
      }
    if (nearest) nearest.hpLost += Math.max(0, before.player.hp - p.hp);

    // Gone from a stratum the pilgrim is still on: dead, seen or not.
    if (sameZone)
      for (const e of before.enemies) {
        const label = this.bossLabelOf(e);
        if (!label || this.s.enemies.some((o) => o.id === e.id && o.hp > 0)) continue;
        const f = this.bossFights.get(e.id);
        if (f) f.outcome = "killed";
        else if (E.isHostileToPlayer(before, e))
          this.bossFights.set(e.id, { label, name: e.name, outcome: before.visible[e.y * w + e.x] === 1 ? "killed" : "unseen", sight: 0, shielded: 0, sinceBlow: 0, hpLost: 0, hurt: false });
      }
    // The Cistern-Mind can be silenced at its console, still standing.
    if (this.s.sump?.mindSilenced)
      for (const f of this.bossFights.values()) if (f.label === "Cistern-Mind") f.outcome = "killed";
    if (this.s.gameOver) {
      const killer = this.s.deathProvenance?.killerName ?? this.s.deathCause ?? "";
      for (const f of this.bossFights.values()) if (f.outcome === "open" && killer.includes(f.name)) f.outcome = "slew";
    }
  }

  getTelemetry(): {
    dramsMin: number;
    dramsPeak: number;
    thirstNearMisses: number;
    bitsPeak: number;
    bossFights: BossFight[];
    /** How often a run leaned on each thing an ablation arm takes away: an arm nobody leaned on proves nothing. */
    used: { tonics: number; shots: number; cooking: number; vaults: number };
    retreats: number;
    barsLost: number;
    scares: number;
    act: 1 | 2 | 3;
    depth: number;
    zoneName: string;
    killer: string;
  } {
    const act: 1 | 2 | 3 = this.s.quests.some((q) => q.kind === "act3") || this.s.sump
      ? 3
      : this.s.quests.some((q) => q.kind === "act2")
        ? 2
        : 1;
    const killer = this.s.deathProvenance?.killerName ?? this.s.deathCause ?? "";
    return {
      dramsMin: this.dramsMin === Infinity ? this.s.player.waterDrams : this.dramsMin,
      dramsPeak: this.dramsPeak,
      thirstNearMisses: this.thirstNearMisses,
      bitsPeak: this.bitsPeak,
      bossFights: [...this.bossFights.values()].map(({ name: _name, hurt: _hurt, ...f }) => f),
      used: {
        tonics: this.tonics,
        shots: this.shots,
        cooking: Object.values(this.kitchen.dishes).reduce((n, k) => n + (k ?? 0), 0),
        vaults: this.kitchen.vaults,
      },
      retreats: this.retreats,
      barsLost: this.barsLost,
      scares: this.scares,
      act,
      depth: this.s.depth,
      zoneName: this.s.zoneName,
      killer,
    };
  }

  private noteCaught(before: E.TobGameState): void {
    const add = (k: string, n = 1) => (this.caught[k] = (this.caught[k] ?? 0) + n);
    if (before.player.id !== this.s.player.id) return;
    for (const c of this.s.player.conditions ?? []) if (!before.player.conditions?.some((b) => b.id === c.id)) add(c.id);
    if (
      !before.player.bodyParts.some((bp) => bp.equipped?.isFungus) &&
      this.s.player.bodyParts.some((bp) => bp.equipped?.isFungus)
    ) add("rooted");
    const drain = E.getTotalStatDrain(this.s.player) - E.getTotalStatDrain(before.player);
    if (drain > 0) add("drain", drain);
    const t = this.local ? this.s.tiles[this.s.player.y * E.getMapDims(this.s).w + this.s.player.x] : undefined;
    if (t && this.s.turn > before.turn && E.isFoulAirFor(this.s.player, t)) add(`gas_${E.getGasKind(t)}`);
    const newItems = this.s.player.inventory.filter((it) => !before.player.inventory.some((b) => b.id === it.id));
    for (const it of newItems) {
      if (it.salvageOddment) add("hoard_odd");
      else if (it.curioPatron) add("hoard_curio");
      else if (it.slot === "floating" || it.acidWader || it.magnetCuff || it.examineBonus) add("hoard_gear");
    }
  }

  act(fn: (s: E.TobGameState) => E.TobGameState): boolean {
    if (this.opts.assist && this.s.player.hp < this.s.player.maxHp) {
      // Every action starts at full health: only the quest logic is under test.
      this.s = {
        ...this.s,
        player: { ...this.s.player, hp: this.s.player.maxHp },
      };
      this.assists++;
    }
    const before = this.s;
    const enemiesBefore = before.enemies.length;
    this.s = fn(before);
    this.actions++;
    this.noteCaught(before);
    this.noteTelemetry(before);
    if (before.precog && !this.s.precog && this.s.turn <= before.precog.anchorTurn) {
      this.foreseen++;
      this.waryUntil = this.s.turn + WARY_TURNS;
      this.note(`foresaw a death at T${before.turn} in ${before.zoneName} and came back`);
    }
    const lost = before.player.hp - this.s.player.hp;
    if (!before.domination && !this.s.domination) {
      if (lost > 0) this.barsLost += lost / Math.max(1, before.player.maxHp);
      const share = (a: E.TobActor) => a.hp / Math.max(1, a.maxHp);
      if (share(this.s.player) < SCARE_AT && share(before.player) >= SCARE_AT) this.scares++;
    }
    if (
      lost > this.worstHit.dmg &&
      this.s.player.maxHp === before.player.maxHp
    ) {
      const foes = this.s.enemies.filter(
        (e) =>
          Math.max(
            Math.abs(e.x - this.s.player.x),
            Math.abs(e.y - this.s.player.y),
          ) <= 8 && E.isHostileToPlayer(this.s, e),
      );
      this.worstHit = {
        dmg: lost,
        where: `${this.s.zoneName} L${this.s.player.level} (${lost}/${before.player.maxHp} HP; near: ${foes
          .map((e) => e.name)
          .slice(0, 3)
          .join(", ")})`,
      };
    }
    if (this.s.enemies.length < enemiesBefore)
      this.kills += enemiesBefore - this.s.enemies.length;
    // Invariant: the Cherub leaves its Sanctum only by breaking.
    const cherubThen = before.enemies.find((e) => e.isBoss);
    if (
      cherubThen &&
      before.zoneName === this.s.zoneName &&
      !this.s.enemies.some((e) => e.id === cherubThen.id) &&
      !this.s.cherubBroken
    ) {
      const seen = new Set(before.logs.map((l) => l.id));
      this.note(
        `Cherub VANISHED unbroken at hp ${cherubThen.hp}/${cherubThen.maxHp}: ${this.s.logs
          .filter((l) => !seen.has(l.id))
          .map((l) => l.text)
          .join(" | ")
          .slice(0, 600)}`,
      );
    }
    if (this.s.pendingAudio.length) this.s = { ...this.s, pendingAudio: [] };
    if (
      this.opts.assist &&
      !this.s.gameOver &&
      this.s.player.hp < this.s.player.maxHp * 0.9
    ) {
      this.s = {
        ...this.s,
        player: { ...this.s.player, hp: this.s.player.maxHp },
      };
      this.assists++;
    }
    const broken = this.opts.watch?.(this.s, before);
    if (broken) throw new PilgrimStuck(`rule broken at T${this.s.turn} in ${this.s.zoneName}: ${broken}`);
    if (this.s.gameOver) throw new PilgrimDied(this.s.deathCause ?? "died");
    if (this.actions > this.maxActions)
      throw new PilgrimStuck("action budget spent");
    this.spendPoints();
    if (this.reloadEvery > 0 && (this.reloadDue || this.actions % this.reloadEvery === 0)) {
      if (this.s.gameOver || this.s.precog || this.s.activeTalkNpcId || this.s.activeTradeNpcId || this.s.openContainer) {
        this.reloadDue = true;
      } else {
        this.fuzzReload();
      }
    }
    return this.s !== before;
  }

  /** Serializes and rehydrates the live state, asserting exact persistence of core, QoL, quest, and arc fields. */
  fuzzReload(): void {
    const before = this.s;
    const { payload } = E.serializeTobPayload(before);
    const json = JSON.stringify(payload);
    if (json.includes("data:image/")) {
      throw new PilgrimStuck(`save hygiene failed at T${before.turn}: base64 image in payload`);
    }
    const chronicleLen = (payload.state as { chronicle?: unknown[] }).chronicle?.length ?? 0;
    if (chronicleLen > 20) {
      throw new PilgrimStuck(`save hygiene failed at T${before.turn}: chronicle length ${chronicleLen} > 20`);
    }
    if (json.length >= 10_000_000) {
      throw new PilgrimStuck(`save hygiene failed at T${before.turn}: payload size ${json.length} bytes >= 10MB`);
    }
    const back = E.hydrateTobPayload(JSON.parse(json));
    if (!back) throw new PilgrimStuck(`hydrateTobPayload returned null at T${before.turn}`);

    const checkEq = (label: string, a: unknown, b: unknown) => {
      if (a !== b) throw new PilgrimStuck(`reload mismatch (${label}) at T${before.turn} in ${before.zoneName}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    };
    checkEq("player.id", before.player.id, back.player.id);
    checkEq("player.hp", before.player.hp, back.player.hp);
    checkEq("player.maxHp", before.player.maxHp, back.player.maxHp);
    checkEq("player.level", before.player.level, back.player.level);
    checkEq("player.xp", before.player.xp, back.player.xp);
    checkEq("player.waterDrams", before.player.waterDrams, back.player.waterDrams);
    checkEq("player.vow", before.player.vow, back.player.vow);
    checkEq("turn", before.turn, back.turn);
    checkEq("depth", before.depth, back.depth);
    checkEq("owX", before.owX, back.owX);
    checkEq("owY", before.owY, back.owY);
    checkEq("viewMode", before.viewMode, back.viewMode);
    checkEq("rngState", before.rngState, back.rngState);
    checkEq("playMode", before.playMode, back.playMode);
    checkEq("golemBuilt", before.golemBuilt, back.golemBuilt);
    checkEq("inventory.length", before.player.inventory.length, back.player.inventory.length);

    const beforeInv = new Map(before.player.inventory.map((it) => [it.id, it]));
    for (const it of back.player.inventory) {
      const prev = beforeInv.get(it.id);
      if (!prev) throw new PilgrimStuck(`reload mismatch: unexpected item ${it.id} (${it.name}) at T${before.turn}`);
      checkEq(`item.${it.id}.locked`, Boolean(prev.locked), Boolean(it.locked));
      checkEq(`item.${it.id}.important`, Boolean(prev.important), Boolean(it.important));
      checkEq(`item.${it.id}.note`, prev.note || undefined, it.note || undefined);
    }

    checkEq("quests.length", before.quests.length, back.quests.length);
    for (let i = 0; i < before.quests.length; i++) {
      const qb = before.quests[i];
      const qa = back.quests[i];
      checkEq(`quest[${i}].id`, qb.id, qa?.id);
      checkEq(`quest[${i}].progress`, qb.progress, qa?.progress);
      checkEq(`quest[${i}].completed`, Boolean(qb.completed), Boolean(qa?.completed));
    }

    const canon = (v: unknown) => JSON.stringify(v ?? null);
    checkEq("companionArc", canon(before.companionArc), canon(back.companionArc));
    checkEq("sump", canon(before.sump), canon(back.sump));

    this.s = back;
    this.reloads++;
    this.reloadDue = false;
  }

  /** PILGRIM_WITHOUT=gear,tonics,points,shots,cooking,vaults takes a crutch away, to see which one is carrying a run. */
  without(what: "gear" | "tonics" | "points" | "shots" | "cooking" | "vaults"): boolean {
    return (process.env.PILGRIM_WITHOUT ?? "").split(",").includes(what);
  }
  private spendPoints(): void {
    const p = this.s.player;
    if (this.powered && process.env.PILGRIM_BUILD !== "0" && !this.s.domination) {
      // Three ranks for the best power there is; what the level does not carry yet wakes later.
      const open = E.getRapidAdvanceChoices(this.s);
      const ranked = [...POWER_ORDER.filter((m) => open.includes(m)), ...open.filter((m) => !POWER_ORDER.includes(m))];
      const pick = ranked[0];
      if (pick) {
        this.s = E.performRapidAdvance(this.s, pick);
        this.surges++;
      }
    }
    if (this.powered && process.env.PILGRIM_BUILD !== "0" && (p.mutationPoints ?? 0) > 0 && !this.s.domination) {
      // What wins fights first, then whatever else the body has: ranks only, nothing new manifested.
      const order = [...POWER_ORDER, ...p.mutations.filter((m) => !POWER_ORDER.includes(m))];
      const next = order.find((m) => p.mutations.includes(m) && E.getBoughtMutationRank(p, m) < E.BOUGHT_RANK_MAX);
      if (next) this.s = E.performUpgradeOrLearnMutation(this.s, next);
    }
    const plan = this.plan;
    if (plan && !this.s.domination) {
      if (!p.vow && getVowRefusal(plan.vow, p) === null) this.s = E.performSwearVow(this.s, plan.vow);
      // The first in the plan it could learn as it is: what its attributes still shut is left for later.
      const next = plan.skills.find((id) => E.isSkillUnlockable(this.s.player, id));
      if (next && (this.s.player.skillPoints ?? 0) >= E.SKILL_DEFS[next].cost)
        this.s = E.performUnlockSkill(this.s, next);
    }
    if ((p.attributePoints ?? 0) <= 0 || this.without("points")) return;
    // Without a plan: toughness and strength in turn, the plain fighter's spread, whatever the class.
    const key: keyof E.Attributes = plan
      ? plan.attrs[(p.level + (p.attributePoints ?? 0)) % plan.attrs.length]
      : (p.attributePoints ?? 0) % 2 === 0 ? "tou" : "str";
    this.s = E.performSpendAttribute(this.s, key);
  }

  get local(): boolean {
    return this.s.viewMode === "local";
  }

  /** Foes seen but out of reach (sealed behind the Sump's plug), by the tile they stood on: let be until they move. */
  private letBe = new Map<string, string>();
  private isLetBe = (e: E.TobActor) => this.letBe.get(e.id) === `${e.x},${e.y}` && Math.max(Math.abs(e.x - this.s.player.x), Math.abs(e.y - this.s.player.y)) > 1;

  hostileInSight(): boolean {
    if (!this.local || !E.hasVisibleHostile(this.s)) return false;
    return this.letBe.size === 0 || this.visibleHostiles().some((e) => !this.isLetBe(e));
  }

  /** The state auto-explore is asked about: without the foes let be, or it would refuse for as long as they stand there. */
  private exploreView(): E.TobGameState {
    return this.letBe.size === 0 ? this.s : { ...this.s, enemies: this.s.enemies.filter((e) => !this.isLetBe(e)) };
  }

  /** Whether the last action cost anything. A refusal comes back as a new state too, so `act` alone cannot tell. */
  private spentTime(before: E.TobGameState): boolean {
    const now = this.s;
    return (
      now.turn !== before.turn ||
      now.player.energy !== before.player.energy ||
      now.player.x !== before.player.x ||
      now.player.y !== before.player.y ||
      now.viewMode !== before.viewMode ||
      now.depth !== before.depth
    );
  }

  /** Fights until nothing hostile is in sight. */
  fight(limit = 400): void {
    let quarry: string | null = null;
    const recent: string[] = [];
    for (let i = 0; i < limit; i++) {
      // Two tiles, back and forth with no blow landing: a foe seen from one and lost from the other that
      // cannot be reached (behind a peaceful body in a corridor). Leave it; the caller walks on.
      recent.push(
        `${this.s.player.x},${this.s.player.y},${this.s.enemies.reduce((n, e) => n + e.hp, 0)}`,
      );
      if (recent.length > 12) recent.shift();
      if (recent.length === 12 && new Set(recent).size <= 2) {
        this.bounces++;
        return;
      }
      if (!this.hostileInSight()) {
        // The rest are dealt with: over to whoever was talked out of it, before they think better of it.
        if (this.court(6)) continue;
        // A foe that slipped out of sight (a turret round a corner) is still there: keep after it a while.
        const last = quarry
          ? this.s.enemies.find((e) => e.id === quarry)
          : undefined;
        if (!last || i > 60 || !E.isHostileToPlayer(this.s, last)) return;
        const dx = Math.sign(last.x - this.s.player.x);
        const dy = Math.sign(last.y - this.s.player.y);
        const { w } = E.getMapDims(this.s);
        const go = (
          [
            [dx, dy],
            [dx, 0],
            [0, dy],
          ] as Array<[number, number]>
        ).find(
          ([x, y]) =>
            (x || y) &&
            E.isWalkableTile(
              this.s.tiles[(this.s.player.y + y) * w + this.s.player.x + x]
                ?.kind,
            ),
        );
        if (!go || !this.act((s) => E.performMoveOrAttack(s, go[0], go[1])))
          return;
        continue;
      }
      if (this.combatBeat()) continue;
      {
        const { w } = E.getMapDims(this.s);
        const p0 = this.s.player;
        const seen = this.s.enemies
          .filter(
            (e) =>
              this.s.visible[e.y * w + e.x] === 1 &&
              E.isHostileToPlayer(this.s, e),
          )
          .sort(
            (a, b) =>
              Math.max(Math.abs(a.x - p0.x), Math.abs(a.y - p0.y)) -
              Math.max(Math.abs(b.x - p0.x), Math.abs(b.y - p0.y)),
          )[0];
        if (seen) quarry = seen.id;
      }
      // "No clear approach" costs no time. Taken for a blow, it froze the world: the bot's own Field Turret stood
      // between it and a Red Stray, never got a turn to fire, and the fight never ended (MATRIX-2, an Artifex).
      const asked = this.s;
      this.act(E.performAttackNearest);
      if (this.spentTime(asked)) continue;
      // Nothing in reach: walk at the nearest foe in sight (a turret will not come to you).
      const { w } = E.getMapDims(this.s);
      const p = this.s.player;
      const foe = this.s.enemies
        .filter(
          (e) =>
            this.s.visible[e.y * w + e.x] === 1 &&
            E.isHostileToPlayer(this.s, e),
        )
        .sort(
          (a, b) =>
            Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y)) -
            Math.max(Math.abs(b.x - p.x), Math.abs(b.y - p.y)),
        )[0];
      const path = foe
        ? DIRS.map(([ox, oy]) =>
            E.getClickWalkPath(this.s, foe.x + ox, foe.y + oy),
          )
            .filter((q) => q.length > 0)
            .sort((q, r) => q.length - r.length)[0]
        : undefined;
      if (foe) quarry = foe.id;
      const next = path
        ? path[0].x === p.x && path[0].y === p.y
          ? path[1]
          : path[0]
        : undefined;
      if (foe && Math.max(Math.abs(foe.x - p.x), Math.abs(foe.y - p.y)) === 1)
        this.act((s) =>
          E.performMoveOrAttack(s, foe.x - s.player.x, foe.y - s.player.y),
        );
      else if (next)
        this.act((s) =>
          E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y),
        );
      else if (foe) {
        // No charted way: step straight at it, round the first wall if need be.
        const sx = Math.sign(foe.x - p.x);
        const sy = Math.sign(foe.y - p.y);
        const tries: Array<[number, number]> = [
          [sx, sy],
          [sx, 0],
          [0, sy],
        ];
        const go = tries.find(
          ([dx, dy]) =>
            (dx || dy) &&
            E.isWalkableTile(this.s.tiles[(p.y + dy) * w + p.x + dx]?.kind),
        );
        const stood = this.s;
        if (go) this.act((s) => E.performMoveOrAttack(s, go[0], go[1]));
        if (!this.spentTime(stood)) this.act(E.performWait);
      } else this.act(E.performWait);
    }
  }

  /** Hostiles in sight, nearest first. */
  visibleHostiles(): E.TobActor[] {
    if (!this.local) return [];
    const { w } = E.getMapDims(this.s);
    const p = this.s.player;
    const d = (e: E.TobActor) =>
      Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    return this.s.enemies
      .filter(
        (e) =>
          this.s.visible[e.y * w + e.x] === 1 && E.isHostileToPlayer(this.s, e),
      )
      .sort((a, b) => d(a) - d(b));
  }

  /**
   * One combat beat in priority order: dodge a telegraph, triage, shoot. True when it acted; false leaves
   * the beat to melee. `huntOnly` (chasing one quarry) skips the shooting, so a hunt still closes in.
   */
  combatBeat(huntOnly = false): boolean {
    if (this.heeds() && this.dodge()) return true;
    if (this.heeds() && this.lookAhead()) return true;
    if (this.blinkAway()) return true;
    if (this.heeds() && this.triage()) return true;
    if (this.usePower()) return true;
    if (!huntOnly && this.parley()) return true;
    if (this.useSkill()) return true;
    if (this.throwGrenade()) return true;
    if (!huntOnly && this.shoot()) return true;
    return false;
  }

  /** Whether it notices this time (`heed`). */
  private heeds(): boolean {
    if (this.heed >= 1) return true;
    this.warnings = (Math.imul(this.warnings, 1103515245) + 12345 + this.s.turn) >>> 0;
    return ((this.warnings >>> 16) % 100) / 100 < this.heed;
  }

  /** Throws a safe 3x3 grenade at a group, boss, or shielded/mechanical foe when one is in range. */
  throwGrenade(): boolean {
    if (!this.powered || this.s.domination || !this.local) return false;
    const p = this.s.player;
    const grenades = p.inventory
      .filter((it): it is E.TobItem & { grenadeKind: NonNullable<E.TobItem["grenadeKind"]> } => Boolean(it.grenadeKind) && !it.locked)
      .map((it) => ({ id: it.id, grenadeKind: it.grenadeKind }));
    if (grenades.length === 0) return false;
    const foes = this.visibleHostiles();
    if (foes.length === 0) return false;
    const alliesAndNeutrals = this.s.enemies
      .filter((e) => e.isFollower || !E.isHostileToPlayer(this.s, e))
      .map((e) => ({ x: e.x, y: e.y }));
    const pick = pickGrenadeThrow(
      p,
      foes.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isMech: e.faction === "robots" || /chrome|turret|automata/i.test(e.name),
        hasBubble: (e.forceBubbleTurns ?? 0) > 0,
        level: e.level,
        isRangedOrTurret: e.aiRole === "skirmisher" || Boolean(e.rangedRange) || /turret/i.test(e.name),
      })),
      alliesAndNeutrals,
      grenades,
      (x, y) => E.checkShot(this.s, this.s.player, x, y, "lob").verdict !== "wall",
    );
    if (!pick) return false;
    const before = this.s;
    this.act((s) => E.performThrowGrenade(s, pick.itemId, pick.x, pick.y));
    if (this.s.turn === before.turn) return false;
    this.grenades++;
    return true;
  }

  /** Steps out of a telegraphed ring (the Gilded Reaping); boxed in, raises a Force Bubble if it can. */
  dodge(): boolean {
    if (!this.local) return false;
    const marked = E.getTelegraphedTiles(this.s);
    if (marked.size === 0) return false;
    const { w } = E.getMapDims(this.s);
    const p = this.s.player;
    if (!marked.has(p.y * w + p.x)) return false;
    const step = pickTelegraphEscapeStep(
      p,
      w,
      marked,
      this.visibleHostiles(),
      (x, y) => {
        const t = this.s.tiles[y * w + x];
        if (!t || x < 0 || y < 0 || x >= w || !E.isWalkableTile(t.kind))
          return false;
        if (t.liquid && (t.liquid.kind === "acid" || t.liquid.kind === "lava"))
          return false;
        return !this.s.enemies.some((e) => e.x === x && e.y === y);
      },
      // Two moves or more before the blow lands: a marked tile next to clear ground will do for now.
      E.getTelegraphs(this.s).some(
        (t) => t.tiles.includes(p.y * w + p.x) && t.movesLeft >= 2,
      ),
    );
    if (step) {
      this.dodges++;
      return this.act((s) => E.performMoveOrAttack(s, step.x, step.y));
    }
    return this.raiseBubble();
  }

  /** An active power that is off cooldown and charged. */
  private ready(id: E.MutationId): boolean {
    if (!this.powered || this.s.domination) return false;
    const ab = this.s.player.abilities.find((a) => a.id === id);
    return Boolean(ab && ab.cooldownLeft <= 0 && (ab.maxCharges <= 0 || ab.charges > 0));
  }

  /** Uses a power; true only when it cost time (a refusal is free, and the beat goes to something else). */
  private spendPower(id: E.MutationId, x: number, y: number): boolean {
    const turn = this.s.turn;
    const energy = this.s.player.energy;
    this.act((s) => E.performUseAbility(s, id, x, y));
    if (this.s.turn === turn && this.s.player.energy === energy) return false;
    this.powersUsed[id] = (this.powersUsed[id] ?? 0) + 1;
    return true;
  }

  /** Before a fight it could lose: a look forty turns on. Costs no time, and dying in there costs only the look. */
  private lookAhead(): boolean {
    if (!this.ready("precognition") || this.s.precog) return false;
    const p = this.s.player;
    const foes = this.visibleHostiles();
    const grim = foes.some((e) => e.isBoss || e.isGuardian || e.level > p.level) || foes.length >= 3 || p.hp < p.maxHp * 0.6;
    if (foes.length === 0 || !grim) return false;
    this.act((s) => E.performUseAbility(s, "precognition", s.player.x, s.player.y));
    if (!this.s.precog) return false;
    this.powersUsed.precognition = (this.powersUsed.precognition ?? 0) + 1;
    return true;
  }

  /** Badly hurt with a foe at arm's length: blink to the furthest dry ground in sight. */
  blinkAway(): boolean {
    const p = this.s.player;
    if (p.hp > p.maxHp * 0.4 || !this.ready("teleportation")) return false;
    const foes = this.visibleHostiles();
    const gap = (x: number, y: number) => Math.min(...foes.map((e) => Math.max(Math.abs(e.x - x), Math.abs(e.y - y))));
    if (foes.length === 0 || gap(p.x, p.y) > 1) return false;
    const { w } = E.getMapDims(this.s);
    let best = -1;
    let bestGap = 3;
    this.s.tiles.forEach((t, i) => {
      if (this.s.visible[i] !== 1 || t.kind !== "floor" || t.liquid) return;
      const g = gap(i % w, Math.floor(i / w));
      if (g > bestGap && !this.s.enemies.some((e) => e.y * w + e.x === i)) [best, bestGap] = [i, g];
    });
    return best >= 0 && this.spendPower("teleportation", best % w, Math.floor(best / w));
  }

  /** The body's own weapons: a thrall first, then the discharge at close quarters, then a lance or a sundered mind. */
  usePower(): boolean {
    const foes = this.visibleHostiles();
    if (foes.length === 0) return false;
    const p = this.s.player;
    const reach = (e: E.TobActor) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    if (this.ready("beguiling") && !this.s.enemies.some((e) => e.isFollower && e.beguiled)) {
      const mark = foes
        .filter((e) => !e.isBoss && !e.isGuardian && !e.isMerchant && e.aiRole !== "turret" && !e.animated?.rooted)
        .sort((a, b) => b.level - a.level)[0];
      if (mark && this.spendPower("beguiling", mark.x, mark.y)) return true;
    }
    if (this.ready("teleport_other") && (p.hp < p.maxHp * 0.5 || this.s.turn < this.waryUntil)) {
      // The worst of whoever is at arm's length goes to the far side of the room.
      const mark = foes.filter((e) => reach(e) <= 1 && !e.isBoss).sort((a, b) => b.level - a.level)[0];
      if (mark && this.spendPower("teleport_other", mark.x, mark.y)) return true;
    }
    if (this.ready("burgeoning")) {
      // The flora belongs to nobody: only for a crowd, and only well away from here.
      const mark = foes.find((e) => reach(e) >= 5 && foes.some((o) => o !== e && Math.abs(o.x - e.x) <= 2 && Math.abs(o.y - e.y) <= 2));
      if (mark && this.spendPower("burgeoning", mark.x, mark.y)) return true;
    }
    if (this.ready("electrical_generation") && foes.some((e) => reach(e) <= 2)) {
      if (this.spendPower("electrical_generation", p.x, p.y)) return true;
    }
    if (this.ready("cryo_glands")) {
      // The burst is 3x3, so never at arm's length.
      const mark = foes.find(
        (e) => reach(e) >= 2 && reach(e) <= 6 && !this.s.enemies.some((o) => Math.abs(o.x - e.x) <= 1 && Math.abs(o.y - e.y) <= 1 && !foes.includes(o)),
      );
      if (mark && this.spendPower("cryo_glands", mark.x, mark.y)) return true;
    }
    if (this.ready("sunder_mind") && this.spendPower("sunder_mind", foes[0].x, foes[0].y)) return true;
    if (this.ready("light_manipulation")) {
      const mark = foes.find((e) => ["clear", "foe"].includes(E.checkShot(this.s, p, e.x, e.y, "beam").verdict));
      if (mark && this.spendPower("light_manipulation", mark.x, mark.y)) return true;
    }
    return false;
  }

  /** Uses a skill action; true only when it cost time or changed something worth the beat. */
  private spendSkill(id: E.SkillId, x?: number, y?: number): boolean {
    if (process.env.PILGRIM_ACTIONS === "0" || !this.s.player.skills?.includes(id) || E.getSkillRefusal(this.s, id)) return false;
    if (["foe", "peer"].includes(E.SKILL_DEFS[id].active!.target) && E.getSkillTargets(this.s, id).length === 0) return false;
    this.act((s) => E.performUseSkill(s, id, x, y));
    if (!this.s.player.skillCooldowns?.[id]) return false;
    this.skillsUsed[id] = (this.skillsUsed[id] ?? 0) + 1;
    return true;
  }

  /** What the pilgrim has learned to do: stay up first, then set itself, then strike with the best that is ready. */
  useSkill(): boolean {
    const foes = this.visibleHostiles();
    const p = this.s.player;
    if (foes.length === 0 || this.s.domination) return false;
    const reach = (e: E.TobActor) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    const near = foes.filter((e) => reach(e) <= 1).length;
    const hp = p.hp / p.maxHp;
    const hard = foes.some((e) => e.isBoss || e.isGuardian || e.level > p.level);
    if (hp < 0.45 && this.spendSkill("sv_last_stand")) return true;
    if ((hp < 0.5 || p.bleedTurns + p.poisonTurns + p.burnTurns > 3) && this.spendSkill("rs_centre")) return true;
    if (hp < 0.6 && near === 0 && this.spendSkill("ph_dressing")) return true;
    if (near > 0 && (near > 1 || hard || hp < 0.6)) {
      this.spendSkill("ac_blur");
      if (hp > 0.4) this.spendSkill("axe_berserk");
      if (this.spendSkill("tac_steel_skin")) return true;
    }
    if (this.s.gameOver) return true;
    if (foes.length > 1 || hard) {
      const { w } = E.getMapDims(this.s);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const t = this.s.tiles[(p.y + dy) * w + p.x + dx];
          if ((dx || dy) && t?.kind === "floor" && !this.s.enemies.some((e) => e.x === p.x + dx && e.y === p.y + dy) && this.spendSkill("tk_turret", p.x + dx, p.y + dy)) return true;
        }
    }
    if (near > 1 && this.spendSkill("cg_concussive")) return true;
    for (const id of ["tk_overload", "rs_weight", "sb_rapid_jab", "axe_hew", "lb_discipline", "cg_bonecrusher"] as const) if (this.spendSkill(id)) return true;
    if (foes[0].hp > p.level * 2 && this.spendSkill("tac_trip")) return true;
    if (near === 0 && reach(foes[0]) >= 3 && this.spendSkill("ar_deep_draw")) return true;
    return false;
  }

  /** Whoever a Parley last quieted, while Win Over might still bring it along. */
  private courting: string | null = null;

  /** Odds that Parley or Win Over moves it, by the rule in engine/skills.ts (level and Ego against Mental Armor). */
  private persuadeOdds(e: E.TobActor): number {
    const p = this.s.player;
    const need = E.getMentalArmor(e) + Math.floor(Math.max(0, e.level - 1) / 2) - (p.level + E.attrMod(E.getActorEffectiveEgo(p)) + 1);
    return Math.max(0, Math.min(1, (9 - Math.max(1, need)) / 8));
  }

  /**
   * An envoy's way through a fight: talk the worst of them out of it when outnumbered, outmatched or hurt, and
   * bring it along if Win Over is learned. PILGRIM_PARLEY=0 turns both off.
   */
  private parley(): boolean {
    const p = this.s.player;
    if (!this.powered || process.env.PILGRIM_PARLEY === "0" || this.s.domination || !p.skills?.includes("ps_parley")) return false;
    if (this.court(1)) return true;
    const foes = this.visibleHostiles();
    if (foes.length === 0 || E.getSkillRefusal(this.s, "ps_parley")) return false;
    const recruiting = E.hasSkill(p, "ps_convert") && !E.getSkillRefusal(this.s, "ps_convert") && !this.s.enemies.some((e) => e.wonOver && e.isFollower && e.hp > 0);
    const hard = foes.some((e) => e.isBoss || e.isGuardian || e.level > p.level);
    if (!recruiting && foes.length < 2 && !hard && p.hp > p.maxHp * 0.6) return false;
    const mark = E.getSkillTargets(this.s, "ps_parley")
      .filter((e) => !e.isBoss && !e.isGuardian && e.aiRole !== "turret" && !/Chrome Pyramid/.test(e.name) && this.persuadeOdds(e) >= 0.4)
      .sort((a, b) => b.maxHp * (b.level + 5) - a.maxHp * (a.level + 5))[0];
    if (!mark || !this.spendSkill("ps_parley", mark.x, mark.y)) return false;
    const now = this.s.enemies.find((e) => e.id === mark.id);
    if (now && !E.isHostileToPlayer(this.s, now) && recruiting && !E.getWinOverRefusal(this.s, now)) this.courting = now.id;
    return true;
  }

  /** Steps up to whoever Parley quieted, if within `reach` of standing beside it, and asks it along. True when that took time. */
  private court(reach: number): boolean {
    if (!this.courting || !this.local) return false;
    const e = this.s.enemies.find((o) => o.id === this.courting);
    const p = this.s.player;
    if (!e || e.isFollower || (e.calmTurns ?? 0) <= 0 || E.getSkillRefusal(this.s, "ps_convert")) {
      this.courting = null;
      return false;
    }
    const gap = Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    if (gap <= 1) {
      this.courting = null;
      return this.spendSkill("ps_convert", e.x, e.y);
    }
    if (gap > reach + 1) return false;
    const { w } = E.getMapDims(this.s);
    const lit = E.getTelegraphedTiles(this.s);
    const step = DIRS.map(([dx, dy]) => ({ dx, dy, x: p.x + dx, y: p.y + dy }))
      .filter((c) => (c.dx || c.dy) && E.isWalkableTile(this.s.tiles[c.y * w + c.x]?.kind) && !lit.has(c.y * w + c.x) && !this.s.enemies.some((o) => o.x === c.x && o.y === c.y))
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
    if (!step) return false;
    const stood = this.s;
    this.act((s) => E.performMoveOrAttack(s, step.dx, step.dy));
    return this.spentTime(stood);
  }

  private raiseBubble(): boolean {
    const ab = this.s.player.abilities.find((a) => a.id === "force_bubble");
    if (!ab || ab.cooldownLeft > 0 || (this.s.player.forceBubbleTurns ?? 0) > 0)
      return false;
    this.act((s) =>
      E.performUseAbility(s, "force_bubble", s.player.x, s.player.y),
    );
    // Normality refuses it at no cost: then it did not act, and the beat goes to something else.
    return (this.s.player.forceBubbleTurns ?? 0) > 0;
  }

  /**
   * Hurt with foes in sight: a tonic worth the beat, else a Force Bubble, else away up the stairs. A strip of
   * jerky (+6) against blows of fifty is no answer: bots used to chew through thirty of them and die full.
   */
  triage(): boolean {
    const p = this.s.player;
    const beside = this.visibleHostiles().some((e) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 1);
    const worth = (it: E.TobItem) => getHealWorth(it, { flesh: p.vow === "flesh", beside });
    const tonic = p.inventory
      .filter((it) => !it.locked && worth(it) >= p.maxHp * HEAL_WORTH_SHARE)
      .sort((a, b) => worth(b) - worth(a))[0];
    const bubble = p.abilities.find((a) => a.id === "force_bubble");
    const healAt = this.s.turn < this.waryUntil ? 0.75 : undefined;
    const choice = pickSurvivalAction({
      hp: p.hp,
      maxHp: p.maxHp,
      reserveDrams: p.waterDrams,
      hostilesVisible: this.hostileInSight(),
      hasHealTonic: Boolean(tonic) && !this.without("tonics"),
      canForceBubble: Boolean(
        bubble && bubble.cooldownLeft <= 0 && (p.forceBubbleTurns ?? 0) <= 0,
      ),
      hasFreshVessel: false,
      healAt,
    });
    if (choice === "heal_tonic" && tonic) {
      this.tonics++;
      return this.act((s) => E.performUseOrEquipItem(s, tonic.id));
    }
    if (choice === "force_bubble" && this.raiseBubble()) return true;
    if (p.hp <= p.maxHp * (healAt ?? 0.45)) return this.retreat();
    return false;
  }

  private retreating = false;
  /** Retreats made from each stratum: past `RETREATS_PER_STRATUM` the fight is had out. */
  private readonly retreatsFrom = new Map<string, number>();

  /**
   * Breaks off a losing fight as a player would: to stairs it knows, over them (nothing follows), rest, and
   * back. Only up, or down to a stratum already walked. True when it spent time on it.
   */
  private retreat(): boolean {
    if (!this.powered || this.retreating || !this.local || this.s.domination || this.s.precog) return false;
    const from = `${this.s.owX}:${this.s.owY}:${this.s.depth}`;
    if ((this.retreatsFrom.get(from) ?? 0) >= RETREATS_PER_STRATUM) return false;
    const { w } = E.getMapDims(this.s);
    const below = `${this.s.owX}:${this.s.owY}:${this.s.subX ?? 1}:${this.s.subY ?? 1}:${this.s.depth + 1}`;
    const ways: Array<{ dir: "up" | "down"; x: number; y: number; steps: number }> = [];
    this.s.tiles.forEach((t, i) => {
      if (this.s.explored[i] !== 1) return;
      const dir = t.kind === "stairs_up" && this.s.depth > 0 ? "up" : t.kind === "stairs_down" && this.s.zoneCache[below] ? "down" : null;
      if (!dir) return;
      const [x, y] = [i % w, Math.floor(i / w)];
      const p = this.s.player;
      const steps = p.x === x && p.y === y ? 0 : E.getClickWalkPath(this.s, x, y).length || Infinity;
      ways.push({ dir, x, y, steps });
    });
    const way = ways.sort((a, b) => a.steps - b.steps)[0];
    const p = this.s.player;
    const gap = Math.min(...this.visibleHostiles().map((e) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y))));
    // With a foe at its heels every step is a free blow: only a short dash is worth it, unless shielded.
    const reach = (p.forceBubbleTurns ?? 0) > 0 ? p.forceBubbleTurns! + 2 : gap > 1 ? RETREAT_STEPS : RETREAT_DASH;
    if (!way || way.steps > reach) return false;

    this.retreating = true;
    try {
      const began = this.s;
      const depth = this.s.depth;
      for (let i = 0; i < way.steps + 4 && this.s.depth === depth; i++) {
        if (this.dodge()) continue;
        const q = this.s.player;
        const step = this.s;
        if (q.x === way.x && q.y === way.y) this.act((s) => E.performStairs(s, way.dir));
        else {
          const path = E.getClickWalkPath(this.s, way.x, way.y);
          const next = path[0]?.x === q.x && path[0]?.y === q.y ? path[1] : path[0];
          if (!next) break;
          this.act((s) => E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y));
        }
        if (!this.spentTime(step)) break;
      }
      this.retreatsFrom.set(from, (this.retreatsFrom.get(from) ?? 0) + 1);
      if (this.s.depth === depth) return this.spentTime(began);
      this.retreats++;
      this.heal();
      this.stairs(way.dir === "up" ? "down" : "up");
      return true;
    } finally {
      this.retreating = false;
    }
  }

  /** A foe in sight but out of reach, a missile weapon loaded and a clear shot: fire. */
  shoot(): boolean {
    const missile = E.getPlayerMissileWeapon(this.s.player);
    if (!missile || E.getShotsLeft(this.s.player, missile) <= 0) return false;
    const foes = this.visibleHostiles();
    if (foes.length === 0) return false;
    const p = this.s.player;
    // A sworn marksman shoots point-blank too; anyone else draws steel.
    const close = foes.filter((e) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 1);
    if (close.length > 0) {
      if (p.vow !== "eye" || this.without("shots")) return false;
      const before = this.s;
      const mark = close.sort((a, b) => a.hp - b.hp)[0];
      this.act((s) => E.performFireMissile(s, mark.x, mark.y));
      if (this.s.turn === before.turn) return false;
      this.shots++;
      return true;
    }
    if (this.without("shots")) return false;
    const target = pickRangedTarget(
      p,
      foes.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        hp: e.hp,
        maxHp: e.maxHp,
        isBoss: e.isBoss,
        isRangedOrTurret:
          e.aiRole === "skirmisher" ||
          Boolean(e.rangedRange) ||
          /turret/i.test(e.name),
      })),
      12,
      (x, y) => {
        const v = E.checkShot(this.s, this.s.player, x, y).verdict;
        return v === "clear" || v === "foe";
      },
    );
    if (!target) return false;
    const before = this.s;
    this.act((s) => E.performFireMissile(s, target.x, target.y));
    // A refusal (out of sight, no shot) logs a line but spends no time: let melee take the beat.
    if (this.s.turn === before.turn) return false;
    this.shots++;
    return true;
  }

  /** Puts on strict upgrades from the pack, slot by slot (never quest goods). */
  upgradeGear(): void {
    if (!this.local || this.hostileInSight() || this.without("gear")) return;
    const enrich = (it: E.TobItem): BotGearItem =>
      it.kind === "weapon" && !it.isRanged
        ? { ...(it as BotGearItem), weaponClass: E.inferWeaponClass(it) }
        : (it as BotGearItem);
    const slots = [
      ...new Set(
        this.s.player.bodyParts
          .filter((bp) => !bp.severed && bp.slot)
          .map((bp) => bp.slot as string),
      ),
    ];
    // Resolve fights with nothing in its hands.
    const openHand = this.plan?.skills.includes("rs_open_hand") && this.s.player.skills?.includes("rs_open_hand");
    if (openHand)
      for (const bp of this.s.player.bodyParts)
        if (bp.slot === "hand" && bp.equipped?.kind === "weapon") this.act((s) => E.performUnequipPart(s, bp.id));
    for (const slot of slots) {
      if (openHand && slot === "hand") continue;
      const pNow = this.s.player;
      const bearing = E.getBearing(pNow);
      const vow = pNow.vow;
      const skills = pNow.skills ?? [];
      const usesMissile = Boolean(E.getPlayerMissileWeapon(pNow));
      const parts = pNow.bodyParts.filter(
        (bp) => !bp.severed && bp.slot === slot && !bp.equipped?.isFungus && !bp.equipped?.bound,
      );
      const handWeaponParts = pNow.bodyParts.filter(
        (bp) => !bp.severed && bp.slot === "hand" && bp.equipped?.kind === "weapon",
      );
      const mainHandId = handWeaponParts[0]?.id ?? pNow.bodyParts.find((bp) => !bp.severed && bp.slot === "hand")?.id;
      const ctxFor = (bp: E.BodyPart) => {
        let wornAVOther = 0;
        for (const other of pNow.bodyParts) {
          if (other.id === bp.id || other.severed || other.slot === "floating" || !other.equipped?.av) continue;
          wornAVOther += Math.max(0, other.equipped.av - getRustPenalty(other.equipped).av);
        }
        return {
          bearing,
          wornAVOther,
          vow,
          skills,
          usesMissile,
          isOffhandSlot: slot === "hand" && bp.id !== mainHandId,
        };
      };
      const empty = parts.find((bp) => !bp.equipped);
      const weakest =
        empty ??
        [...parts].sort(
          (a, b) =>
            scoreGear(enrich(a.equipped!), ctxFor(a)) -
            scoreGear(enrich(b.equipped!), ctxFor(b)),
        )[0];
      if (!weakest) continue;
      const ctx = ctxFor(weakest);
      const worn = weakest.equipped ? enrich(weakest.equipped) : null;
      const pack = pNow.inventory
        .filter(
          // The Ontological Anchor shuts off the wearer's own powers: a choice, never an upgrade.
          (it) => !it.isOntologicalAnchor && (!worn || it.kind === worn.kind),
        )
        .map(enrich);
      const pick = pickSlotUpgrade(slot, worn, pack, ctx);
      if (!pick) continue;
      const before = this.s;
      this.act((s) => E.performUseOrEquipItem(s, pick.id, weakest.id));
      if (this.s !== before) {
        this.upgrades++;
        this.note(
          `equipped ${this.s.player.bodyParts.find((bp) => bp.id === weakest.id)?.equipped?.name ?? pick.id} on ${weakest.label}`,
        );
      }
    }
    this.tendHoard();
    this.tendTinkering();
  }

  /** Opportunistically strips pure salvage oddments and hands in non-stolen curios when already in the buyer's town. */
  private tendHoard(): void {
    if (!this.local || this.hostileInSight()) return;
    if (
      E.canDisassemble(this.s.player) &&
      this.s.player.inventory.some((it) => it.salvageOddment && !it.capacitorCharge && !it.stolenFrom && E.isScrapJunk(it))
    ) {
      this.act(E.performScrapAllJunk);
    }
    for (const npc of this.s.enemies) {
      const offer = E.getCurioTurnIn(this.s, npc);
      if (offer) {
        const beforeCount = offer.items.length;
        this.act((s) => E.performTurnInCurios(s, npc.id));
        this.caught.hoard_turned = (this.caught.hoard_turned ?? 0) + beforeCount;
      }
      const books = E.getCodexTurnIn(this.s, npc);
      if (books) {
        const beforeCount = books.items.length;
        this.act((s) => E.performTurnInCodices(s, npc.id));
        this.caught.codex_turned = (this.caught.codex_turned ?? 0) + beforeCount;
      }
    }
  }

  /**
   * Keeps the water reserve from running dry (the engine sips from it on its own): a vessel of fresh water
   * when it is low, and any fresh pool underfoot.
   */
  keepWatered(): void {
    if (!this.local || this.hostileInSight()) return;
    const p = this.s.player;
    const { w } = E.getMapDims(this.s);
    const here = this.s.tiles[p.y * w + p.x];
    if (
      p.waterDrams < 30 &&
      here?.liquid?.kind === "water" &&
      !here.civicWater &&
      !this.s.groundItems.some((it) => it.x === p.x && it.y === p.y)
    ) {
      this.act(E.performPickup);
      return;
    }
    const vessel = p.inventory.find(
      (it) =>
        it.kind === "waterskin" &&
        it.liquidKind === "water" &&
        getVesselDrams(it) > 0,
    );
    const choice = pickSurvivalAction({
      hp: p.hp,
      maxHp: p.maxHp,
      reserveDrams: p.waterDrams,
      hostilesVisible: false,
      hasHealTonic: false,
      canForceBubble: false,
      hasFreshVessel: Boolean(vessel),
    });
    if (choice === "drink_vessel" && vessel) {
      this.drinks++;
      this.act((s) => E.performDrinkVessel(s, vessel.id));
    }
  }

  private carries(id: "glotrot" | "glowcrust" | "salt_palsy" | "ash_lung"): boolean {
    const p = this.s.player;
    return E.hasCondition(p, id) || (id === "glotrot" && p.glotrot) || (id === "glowcrust" && p.glowcrust);
  }

  /** Steps by which it got clear of a cloud, for the bench row. */
  gasSteps = 0;

  /** Standing in gas that hurts: walks the shortest way out of it. False when the air is clean. */
  leaveFoulAir(): boolean {
    const p = this.s.player;
    if (!this.local) return false;
    const { w, h } = E.getMapDims(this.s);
    const start = p.y * w + p.x;
    if (!E.isFoulAirFor(p, this.s.tiles[start])) return false;
    const from = new Map([[start, start]]);
    const queue = [start];
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n];
      if (!E.isFoulAirFor(p, this.s.tiles[i])) {
        let at = i;
        while (from.get(at) !== start) at = from.get(at)!;
        this.gasSteps++;
        this.act((s) => E.performMoveOrAttack(s, (at % w) - p.x, Math.floor(at / w) - p.y));
        return true;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const x = (i % w) + dx;
        const y = Math.floor(i / w) + dy;
        const j = y * w + x;
        if (x < 0 || y < 0 || x >= w || y >= h || from.has(j)) continue;
        const t = this.s.tiles[j];
        if (!E.isWalkableTile(t.kind) || t.liquid?.kind === "acid" || t.liquid?.kind === "lava" || (t.fireTurns ?? 0) > 0) continue;
        if (this.s.enemies.some((e) => e.x === x && e.y === y)) continue;
        from.set(j, i);
        queue.push(j);
      }
    }
    return false;
  }

  /** Hungry, or down with something a campfire mends: cooks the dish that answers it, else whatever is to hand. */
  keepFed(): void {
    const p = this.s.player;
    const drained = E.getTotalStatDrain(p) > 0;
    const palsy = this.carries("salt_palsy");
    const ash = this.carries("ash_lung");
    const crust = this.carries("glowcrust");
    if (!(p.hungerState || drained || palsy || ash || crust) || !this.local || this.hostileInSight() || this.s.domination) return;
    const exotic = (kinds: string[]) => p.inventory.find((it) => it.exoticIngredient && kinds.includes(it.exoticIngredient) && E.knowsRecipe(this.s, it.exoticIngredient));
    const rare =
      (drained && exotic(["beast_organ", "nectar_drop"])) || ((palsy || ash || crust) && exotic(["spore_cap"])) || (p.hungerState && exotic(["nectar_drop", "love_resin", "spore_cap"]));
    const cook = (fn: (s: E.TobGameState) => E.TobGameState, cures: boolean) => {
      const turn = this.s.turn;
      this.act(fn);
      if (this.s.turn === turn) return;
      this.meals++;
      if (cures) this.cures++;
    };
    // The reserve is worth more than supper: below this it waits, hungry, for water.
    if (p.waterDrams < 3) return;
    if (rare) return cook((s) => E.performCookExoticMeal(s, rare.id), drained || palsy || ash || crust);
    if (ash) {
      const herb = (["witchwood", "glowcap"] as const).find((k) => p.inventory.some((it) => it.ingredientKind === k));
      if (herb) return cook((s) => E.performCookCustomMeal(s, herb, "water"), true);
    }
    if (palsy) return cook((s) => E.performCookMeal(s, "hearth_warmed"), true);
    if (!p.hungerState) return;
    const dish = E.COOKING_RECIPES.find((r) => r.ingredient && r.ingredient !== "witchwood" && p.inventory.some((it) => it.ingredientKind === r.ingredient));
    cook((s) => E.performCookMeal(s, dish?.id ?? "hearth_warmed"), false);
  }

  /** Down with something: a Corpus Draught if it has one, else the physicker of the town it is standing in. */
  seePhysicker(): void {
    const sick = () => (["glotrot", "glowcrust", "salt_palsy", "ash_lung"] as const).some((id) => this.carries(id));
    const drained = () => E.getTotalStatDrain(this.s.player) > 0;
    if (!this.local || this.s.domination || !(sick() || drained())) return;
    const draught = sick() ? this.s.player.inventory.find((it) => it.name === "Corpus Draught") : undefined;
    if (draught) {
      this.act((s) => E.performUseOrEquipItem(s, draught.id));
      if (!sick()) this.cures++;
    }
    const healer = this.s.enemies.find((e) => !E.isHostileToPlayer(this.s, e) && (e.npcService === "purgation" || e.name === "Elder Mehmed"));
    const purse = this.s.player.waterDrams;
    const wants = (sick() && purse >= 25) || (drained() && purse >= E.DRAIN_CURE_DRAMS + 15);
    if (this.s.depth !== 0 || !healer || !wants || !this.bump(healer.id)) return;
    if (sick()) {
      this.act((s) => E.performNpcService(s, healer.id));
      if (!sick()) this.cures++;
    }
    if (drained() && this.s.player.waterDrams >= E.DRAIN_CURE_DRAMS + 15) {
      this.act((s) => E.performTownCureDrain(s, healer.id));
      if (!drained()) this.cures++;
    }
    if (this.s.activeTalkNpcId) this.act(E.performEndTalk);
    this.note(`saw ${healer.name}: ${sick() || drained() ? "still ailing" : "mended"}`);
  }

  /** Fetches an Act II part on this stratum: each is carried by a named guardian, run down and looted. */
  fetchAct2Part(want: string): boolean {
    if (this.opts.bait && this.baitPart(want)) return true;
    let got = this.fetchHere((it) => it.id === want, want);
    const holder = () =>
      this.s.enemies.find(
        (e) => e.isGuardian && e.inventory.some((it) => it.id === want),
      );
    if (!got && holder()) {
      this.hunt(
        (e) => e === holder(),
        () => !holder(),
      );
      got = this.fetchHere((it) => it.id === want, want);
    }
    return got;
  }

  /** Baited parts taken so far, with the guardian left alive: the bait route's proof. */
  baited: string[] = [];
  /** Parts whose guardian died to something else before any meat was thrown: the bait was never on offer. */
  baitMoot: string[] = [];

  /**
   * Quirk batch 8: finds the guardian carrying `want`, throws a carried corpse beside it while it is still a
   * few tiles off, then walks past the feeding guardian to the part it set down. Never strikes it. False if
   * the guardian is no carrion eater, there is no meat, or the moment passes; the caller then fights for it.
   */
  baitPart(want: string): boolean {
    const has = () => this.s.player.inventory.some((it) => it.id === want);
    const holder = () => this.s.enemies.find((e) => e.isGuardian && e.inventory.some((it) => it.id === want));
    this.act(E.performWait);
    const h0 = holder();
    if (!h0 || !isCarrionFeeder(h0.name)) {
      if (want === 'act2-filter-heart') this.note(`bait: ${h0 ? `${h0.name} eats no carrion` : 'no guardian holds it here'}`);
      return false;
    }
    if (!this.s.player.inventory.some((it) => it.corpse) && this.opts.bait) {
      const meat = this.opts.bait(this.s);
      this.s = { ...this.s, player: { ...this.s.player, inventory: [...this.s.player.inventory, meat] } };
    }
    const guardId = h0.id;
    const { w } = E.getMapDims(this.s);
    const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    const stepTo = (x: number, y: number): boolean => {
      const p = this.s.player;
      const path = E.getClickWalkPath(this.s, x, y);
      // Uncharted dark ground between it and a target in sight has no path: then a straight step, if it is
      // open. Never toward a target out of sight, or it undoes every step the explorer takes round a wall.
      const greedy = { x: p.x + Math.sign(x - p.x), y: p.y + Math.sign(y - p.y) };
      const inSight = this.s.visible[y * w + x] === 1;
      const next =
        (path[0]?.x === p.x && path[0]?.y === p.y ? path[1] : path[0]) ??
        (inSight && E.isWalkableTile(this.s.tiles[greedy.y * w + greedy.x]?.kind) ? greedy : null);
      if (!next || this.s.enemies.some((e) => e.x === next.x && e.y === next.y)) return false;
      const turn = this.s.turn;
      this.act((s) => E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y));
      return this.s.turn !== turn;
    };
    let waited = 0;
    let beats = 0;
    let thrown = false;
    /**
     * One step of exploring that never strikes the guardian: an auto-explore step, or one beat of fighting
     * while the guardian is out of sight, or a wait. False once nothing works for a long while.
     */
    const recent: string[] = [];
    const approach = (): boolean => {
      // Two tiles, back and forth (a foe seen from one and lost from the other): hunt that foe down if it is
      // not the guardian, else force a few exploring steps, as breakBounce does.
      recent.push(`${this.s.player.x},${this.s.player.y}`);
      if (recent.length > 12) recent.shift();
      if (recent.length === 12 && new Set(recent).size <= 2) {
        recent.length = 0;
        this.bounces++;
        const p = this.s.player;
        const near = (e: E.TobActor) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
        const foe = this.s.enemies
          .filter((e) => e.id !== guardId && E.isHostileToPlayer(this.s, e) && near(e) <= 8)
          .sort((a, b) => near(a) - near(b))[0];
        if (foe) this.hunt((e) => e.id === foe.id, () => !this.s.enemies.some((e) => e.id === foe.id), 80);
        for (let k = 0; k < 6; k++) {
          const step = E.getAutoExploreStep(this.s, true);
          if (!step || !this.act((s) => E.performMoveOrAttack(s, step[0], step[1]))) break;
        }
        return ++beats < 400;
      }
      // Auto-explore walks to loose goods; a player picks them up (a corpse last) or it walks there again.
      const p0 = this.s.player;
      if (this.s.groundItems.some((it) => it.x === p0.x && it.y === p0.y && !it.corpse)) {
        const n = this.s.player.inventory.length;
        this.act(E.performPickup);
        if (this.s.player.inventory.length !== n) return true;
      }
      const r = E.performAutoExploreStep(this.s);
      if (!r.stuck) return this.act(() => r.state) || true;
      const g = holder();
      const guardSeen = Boolean(g) && this.s.visible[g!.y * w + g!.x] === 1;
      if (this.hostileInSight() && !guardSeen && ++beats < 400) {
        this.fight(1);
        return true;
      }
      this.act(E.performWait);
      return ++beats < 400;
    };
    for (let i = 0; i < 3000 && !has(); i++) {
      const lying = this.s.groundItems.find((it) => it.id === want);
      if (lying && !thrown && !this.s.enemies.some((e) => e.id === guardId)) {
        this.baitMoot.push(want);
        this.note('bait: the guardian died to something else before the pilgrim came; nothing to bait');
        return false;
      }
      if (lying) {
        if (this.s.player.x === lying.x && this.s.player.y === lying.y) this.act(E.performPickup);
        else if (!stepTo(lying.x!, lying.y!)) approach();
        continue;
      }
      const h = holder();
      if (!h) {
        if (!thrown) this.baitMoot.push(want);
        this.note('bait: the guardian is gone');
        return false;
      }
      const bait = this.s.player.inventory.find((it) => it.corpse);
      if (!bait) {
        if (++waited > 30) {
          this.note(`bait: thrown, but ${h.name} would not eat (d ${cheb(h, this.s.player)}, feeding ${Boolean(h.feeding)})`);
          return false;
        }
        this.act(E.performWait);
        continue;
      }
      const d = cheb(h, this.s.player);
      const seen = this.s.visible[h.y * w + h.x] === 1;
      // Close enough to be there before the meal is over: what it sets down, it takes up again.
      if (seen && d >= 1 && d <= Math.min(3, E.getCorpseThrowRange(bait) + 1)) {
        // At its very feet first (it stops for meat there even mid-fight), else beside it.
        const spot = [{ x: h.x, y: h.y }, ...DIRS.map(([dx, dy]) => ({ x: h.x + dx, y: h.y + dy }))].find(
          (c) =>
            E.isWalkableTile(this.s.tiles[c.y * w + c.x]?.kind) &&
            !this.s.enemies.some((e) => e.x === c.x && e.y === c.y && e.id !== h.id) &&
            cheb(c, this.s.player) >= 1 &&
            Math.hypot(c.x - this.s.player.x, c.y - this.s.player.y) <= E.getCorpseThrowRange(bait) + 0.5 &&
            cheb(c, h) < cheb(this.s.player, h) &&
            E.checkShot(this.s, this.s.player, c.x, c.y, 'lob').verdict !== 'wall',
        );
        if (spot) {
          this.act((s) => E.performThrowItem(s, bait.id, spot.x, spot.y));
          if (this.s.player.inventory.some((it) => it.id === bait.id)) this.act(E.performWait);
          else thrown = true;
          continue;
        }
      }
      if (seen && d <= 1) {
        this.note('bait: it closed before the meat was thrown');
        return false;
      }
      if (seen) {
        // In sight but no clean throw yet: close in while it is far, hold still once it is near.
        if (d > 3 && stepTo(h.x, h.y)) continue;
        this.act(E.performWait);
        continue;
      }
      if (!stepTo(h.x, h.y) && !approach()) {
        this.note('bait: could not find a way to it');
        return false;
      }
    }
    if (has() && this.s.enemies.some((e) => e.id === guardId)) this.baited.push(want);
    else if (!thrown && !this.s.enemies.some((e) => e.id === guardId)) this.baitMoot.push(want);
    else this.note(`bait: ${has() ? 'took it, but the guardian died' : 'ran out of time'}`);
    return has();
  }

  /** Carries a legible Fourth-Reign Slate to the nearest town's shrine (or Nook) and stands beside it. */
  readSlateAtShrine(): void {
    const town = this.nearestTown();
    this.goTo({ x: town.x, y: town.y });
    const spot = () =>
      this.findTile((t) => t.kind === "shrine" || Boolean(t.isBecomingNook));
    // Not in sight from the gate (night, or a house in the way): look round the town for it.
    if (spot() < 0) this.explore(() => spot() >= 0, 1500);
    const at = spot();
    if (at < 0) {
      this.note(`no shrine or Nook in ${town.name}`);
      return;
    }
    const { w } = E.getMapDims(this.s);
    const sx = at % w;
    const sy = Math.floor(at / w);
    for (const [dx, dy] of DIRS) if (this.walkTo(sx + dx, sy + dy)) break;
    this.act(E.performWait);
  }

  /** Rests while wounded and safe; fights whatever interrupts. */
  heal(): void {
    for (
      let i = 0;
      i < 6 && this.local && this.s.player.hp < this.s.player.maxHp * 0.7;
      i++
    ) {
      if (this.hostileInSight()) {
        this.fight();
        continue;
      }
      if (this.kitchen.stew()) continue;
      const blocker = E.getRestBlocker(this.s);
      if (blocker) {
        for (let w = 0; w < 30 && !this.hostileInSight(); w++)
          this.act(E.performWait);
        continue;
      }
      this.act((s) => E.performRest(s, { kind: "healed" }));
    }
  }

  /** Uploads unlocked Data Disks and crafts cells/grenades only when both Tinker skill and INT gates are met. */
  private tendTinkering(): void {
    if (!this.local || this.hostileInSight()) return;
    const p = this.s.player;
    if (E.getActorTinkerTier(p) < 1) return;
    const effInt = E.getActorEffectiveInt(p);
    for (const it of [...p.inventory]) {
      if (!it.dataDiskRecipeId || E.hasLearnedTinkerRecipe(p, it.dataDiskRecipeId)) continue;
      const rec = E.TINKER_RECIPES.find((r) => r.id === it.dataDiskRecipeId);
      if (rec && !E.formatTinkerTierGate(p.skills, effInt, rec.tinkerTier)) {
        this.act((s) => E.performUseOrEquipItem(s, it.id));
        return;
      }
    }
    const missile = E.getPlayerMissileWeapon(p);
    // Swap depleted power cells on equipped cell-powered gear.
    for (const bp of p.bodyParts) {
      const eq = bp.equipped;
      if (bp.severed || !eq || eq.unidentified || !E.canHoldPowerCell(eq)) continue;
      if (!eq.powerCell || (eq.cellCharge ?? 0) <= 1) {
        for (const kind of ["nuclear", "chem", "solar"] as const) {
          if (E.getPowerCellBar(p, kind) === null) {
            const before = this.s;
            this.act((s) => E.performSwapPowerCell(s, eq.id, kind));
            if (this.s !== before) {
              this.cellsSwapped++;
              return;
            }
          }
        }
      }
    }
    // Fit basic Tinker mods onto primary melee/missile weapons when bits are healthy.
    if ((p.bits ?? 0) >= 5) {
      const primaryHand = p.bodyParts.find((bp) => !bp.severed && bp.slot === "hand" && bp.equipped?.kind === "weapon")?.equipped;
      const modTargets = [primaryHand, missile].filter(
        (it): it is E.TobItem => Boolean(it && !it.unidentified && !it.questId && (it.mods?.length ?? 0) < 3),
      );
      for (const wpn of modTargets) {
        for (const mod of ["overloaded", "electrified", "sharp", "flaming", "serrated", "masterwork", "willowy"] as const) {
          if (E.getModBar(p, wpn, mod) === null) {
            const before = this.s;
            this.act((s) => E.performModItem(s, wpn.id, mod));
            if (this.s !== before) {
              this.modsFitted++;
              return;
            }
          }
        }
      }
    }
    if (missile && E.getMissileAmmoKind(missile) === "cell" && E.getActorAmmoCount(p, "cell") < 12) {
      const cells = E.TINKER_RECIPES.find((r) => r.id === "energy_cells");
      if (cells && E.canCraftTinkerRecipe(p, cells).ok) {
        this.act((s) => E.performCraftTinkerItem(s, "energy_cells"));
        return;
      }
    }
    if ((p.bits ?? 0) >= 4 && !p.inventory.some((it) => Boolean(it.grenadeKind))) {
      for (const id of ["thermal_grenade", "freeze_grenade"] as const) {
        const rec = E.TINKER_RECIPES.find((r) => r.id === id);
        if (rec && E.canCraftTinkerRecipe(p, rec).ok) {
          this.act((s) => E.performCraftTinkerItem(s, id));
          return;
        }
      }
    }
  }

  /** Keeps room in the pack the way a player would: scrap the junk, then drop the heaviest spare loot. */
  lighten(): void {
    const room = () =>
      E.getActorCarryCap(this.s.player) - E.getActorCarryWeight(this.s.player);
    if (room() >= 12) return;
    if (E.canDisassemble(this.s.player)) this.act(E.performScrapAllJunk);
    const keep = (it: E.TobItem) =>
      Boolean(it.questId) ||
      it.kind === "relic" ||
      it.kind === "waterskin" ||
      it.isBook ||
      Boolean(it.exoticIngredient || it.recipeLeaf) ||
      it.id.startsWith("act2-");
    for (let i = 0; i < 20 && room() < 20; i++) {
      const spare = this.s.player.inventory
        .filter((it) => !keep(it))
        .sort((a, b) => E.getItemWeight(b) - E.getItemWeight(a))[0];
      if (!spare) break;
      this.act((s) => E.performDropItem(s, spare.id));
    }
  }

  /** Auto-explores until `done` or the map is spent. True when `done` was met. */
  explore(done: () => boolean, limit = 6000): boolean {
    let idle = 0;
    const recent: string[] = [];
    for (let i = 0; i < limit; i++) {
      if (done()) return true;
      // Two tiles, back and forth: a foe seen from one and lost from the other (behind a wall corner).
      recent.push(`${this.s.player.x},${this.s.player.y}`);
      // A wider beat (up to five tiles) is the same thing, given longer to prove itself.
      if (recent.length > 30) recent.shift();
      if (
        (recent.length >= 12 && new Set(recent.slice(-12)).size <= 2) ||
        (recent.length === 30 && new Set(recent).size <= 5)
      ) {
        recent.length = 0;
        this.breakBounce();
        continue;
      }
      if (this.hostileInSight()) {
        this.fight();
        continue;
      }
      if (this.s.player.hp < this.s.player.maxHp * 0.5) this.heal();
      if (i % 25 === 0) {
        this.lighten();
        this.upgradeGear();
        this.kitchen.raidVault();
      }
      this.keepWatered();
      this.keepFed();
      this.kitchen.tend();
      // Upkeep can change what is in sight (a lamp put on, a turn spent drinking): look again first.
      if (this.hostileInSight()) continue;
      if (this.leaveFoulAir()) continue;
      if (this.s.openContainer) {
        this.act((s) => E.performTakeFromContainer(s, "all"));
        this.act(E.performCloseContainer);
        continue;
      }
      const view = this.exploreView();
      const step = E.getAutoExploreStep(view);
      if (step && view !== this.s && this.visibleHostiles().length > 0) {
        this.act((s) => (step[0] || step[1] ? E.performMoveOrAttack(s, step[0], step[1]) : E.performPickup(s)));
        continue;
      }
      if (!step) {
        // What a player does when auto-explore stops short: wade the acid it will not, and step past
        // whoever peaceful stands in the only way on (bump, then "Step past them").
        const wade =
          E.getAutoExploreStep(this.s, false, true) ??
          E.getAutoExploreStep(this.s, true, true);
        if (!wade) return done();
        const tx = this.s.player.x + wade[0];
        const ty = this.s.player.y + wade[1];
        // Bad air thins out by itself: wait, as the auto-explore line says to.
        if (this.s.tiles.some((t, n) => this.s.explored[n] === 1 && E.isFoulAirFor(this.s.player, t))) {
          this.act(E.performWait);
          continue;
        }
        const inWay = this.s.enemies.find((e) => e.x === tx && e.y === ty);
        if (inWay && E.canStepPast(this.s, inWay))
          this.act((s) => E.performStepPast(s, inWay.id));
        else if (inWay) this.act(E.performWait);
        else this.act((s) => E.performMoveOrAttack(s, wade[0], wade[1]));
        continue;
      }
      const before = this.s;
      let stuck = false;
      this.act((s) => {
        const r = E.performAutoExploreStep(s);
        stuck = r.stuck;
        return r.state;
      });
      if (stuck || this.s === before) {
        if (++idle > 20) return done();
        this.act(E.performWait);
      } else idle = 0;
    }
    return done();
  }

  /**
   * Out of a bounce: hunt the nearest hostile it knows of (seen or not) a while; if that settles nothing,
   * take a few auto-explore steps that ignore actors, to carry on past it.
   */
  breakBounce(): void {
    this.bounces++;
    const p = this.s.player;
    const near = (e: E.TobActor) =>
      Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    const foe = this.s.enemies
      .filter((e) => E.isHostileToPlayer(this.s, e) && near(e) <= 14) // as far as a lamp shows one
      .sort((a, b) => near(a) - near(b))[0];
    if (foe) {
      this.hunt(
        (e) => e.id === foe.id,
        () => !this.s.enemies.some((e) => e.id === foe.id),
        8,
        40, // it may be sealed in a room of its own: do not grow old at the wall
      );
      const still = this.s.enemies.find((e) => e.id === foe.id);
      if (!still) return;
      if (near(still) > 1) this.letBe.set(still.id, `${still.x},${still.y}`);
    }
    for (let k = 0; k < 6; k++) {
      const step = E.getAutoExploreStep(this.s, true);
      if (!step || !this.act((s) => E.performMoveOrAttack(s, step[0], step[1])))
        break;
    }
  }

  /** Walks to a tile, fighting on the way. */
  walkTo(x: number, y: number, limit = 600): boolean {
    const recent: string[] = [];
    const circuit: string[] = [];
    let ignoreFoes = 0;
    for (let i = 0; i < limit; i++) {
      if (this.s.player.x === x && this.s.player.y === y) return true;
      // A foe seen from one tile and lost from the next (behind someone, round a corner) can bounce the
      // walk between fighting and walking: then walk on regardless for a few steps.
      recent.push(`${this.s.player.x},${this.s.player.y}`);
      if (recent.length > 12) recent.shift();
      if (recent.length === 12 && new Set(recent).size <= 2) {
        recent.length = 0;
        this.bounces++;
        ignoreFoes = 8;
      }
      // ...or round a longer circuit: a fight walks it a few tiles off, and the walk brings it back.
      circuit.push(`${this.s.player.x},${this.s.player.y}`);
      if (circuit.length > 60) circuit.shift();
      if (circuit.length === 60 && new Set(circuit).size <= 12) {
        circuit.length = 0;
        this.bounces++;
        ignoreFoes = 12;
      }
      if (ignoreFoes > 0) ignoreFoes--;
      else if (this.hostileInSight()) {
        const before = this.bounces;
        this.fight();
        if (this.bounces > before) ignoreFoes = 8;
        continue;
      }
      const path = E.getClickWalkPath(this.s, x, y);
      const next =
        (path[0]?.x === this.s.player.x && path[0]?.y === this.s.player.y
          ? path[1]
          : path[0]) ?? this.stepThroughActors(x, y);
      if (!next) return false;
      // Someone peaceful in the way (on the stairs, in a corridor): bump, then "Step past them".
      const inWay = this.s.enemies.find(
        (e) => e.x === next.x && e.y === next.y,
      );
      if (inWay && E.canStepPast(this.s, inWay)) {
        this.act((s) => E.performStepPast(s, inWay.id));
        continue;
      }
      if (
        !this.act((s) =>
          E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y),
        )
      )
        this.act(E.performWait);
      if (this.s.activeTalkNpcId) this.act(E.performEndTalk);
    }
    return false;
  }

  /**
   * The first step of a walk over charted ground to (x, y) that goes through creatures rather than round
   * them: a sleeping Cavern Silverback filling a one-tile corridor, out of sight, closes every path the
   * click-walk will offer. The step then bumps (fights, or steps past) whoever is in the way.
   */
  stepThroughActors(x: number, y: number): { x: number; y: number } | null {
    const { w, h } = E.getMapDims(this.s);
    const start = this.s.player.y * w + this.s.player.x;
    const goal = y * w + x;
    const from = new Map<number, number>([[start, -1]]);
    const queue = [start];
    for (let n = 0; n < queue.length; n++) {
      const i = queue[n];
      if (i === goal) {
        let at = i;
        while (from.get(at) !== start) at = from.get(at)!;
        return { x: at % w, y: Math.floor(at / w) };
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const nx = (i % w) + dx;
        const ny = Math.floor(i / w) + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        const t = this.s.tiles[j];
        if (from.has(j) || this.s.explored[j] !== 1) continue;
        if (!(E.isWalkableTile(t.kind) || t.kind === "door")) continue;
        if (t.liquid?.kind === "acid" || t.liquid?.kind === "lava") continue;
        from.set(j, i);
        queue.push(j);
      }
    }
    return null;
  }

  /** Walks to the first actor this test picks and bumps it until it falls or `done` holds. */
  hunt(
    test: (a: E.TobActor) => boolean,
    done: () => boolean,
    limit = 600,
    patience = 300,
  ): boolean {
    for (let i = 0; i < limit && !done(); i++) {
      const prey = this.s.enemies.find(test);
      if (!prey) return done();
      if (this.combatBeat(true)) continue;
      if (
        this.hostileInSight() &&
        !this.s.enemies.some(
          (e) =>
            e === prey &&
            this.s.visible[e.y * E.getMapDims(this.s).w + e.x] === 1,
        )
      ) {
        this.fight(20);
        continue;
      }
      if (!this.bump(prey.id, patience)) this.act(E.performWait);
    }
    return done();
  }

  /** Steps next to an actor and bumps it. */
  /** A path to the charted, walkable tile nearest (x, y) that can be reached, other than where we stand. */
  nearestChartedPath(
    x: number,
    y: number,
  ): Array<{ x: number; y: number }> | null {
    const { w } = E.getMapDims(this.s);
    const p = this.s.player;
    const near = this.s.tiles
      .map((t, i) => ({ t, i, x: i % w, y: Math.floor(i / w) }))
      .filter(
        (c) =>
          this.s.explored[c.i] === 1 &&
          (E.isWalkableTile(c.t.kind) || c.t.kind === "door") &&
          !(c.x === p.x && c.y === p.y),
      )
      .sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      )
      .slice(0, 12);
    const here = Math.hypot(p.x - x, p.y - y);
    for (const c of near) {
      if (Math.hypot(c.x - x, c.y - y) >= here) break;
      const path = E.getClickWalkPath(this.s, c.x, c.y);
      if (path.length > 0) return path;
    }
    return null;
  }

  /** A charted doorway near (x, y) not yet tried: someone abed indoors is reached through their door. */
  doorPathNear(x: number, y: number, tried: Set<number>): Array<{ x: number; y: number }> | null {
    const { w } = E.getMapDims(this.s);
    const p = this.s.player;
    const doors = this.s.tiles
      .map((t, i) => ({ t, i, x: i % w, y: Math.floor(i / w) }))
      .filter(
        (c) =>
          this.s.explored[c.i] === 1 &&
          (c.t.kind === "door" || Boolean(c.t.openDoor)) &&
          !tried.has(c.i) &&
          Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= 8,
      )
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    for (const c of doors) {
      if (c.x === p.x && c.y === p.y) {
        tried.add(c.i);
        continue;
      }
      const path = E.getClickWalkPath(this.s, c.x, c.y);
      if (path.length > 0) return path;
      tried.add(c.i);
    }
    return null;
  }

  /**
   * A path to the next untried corner or side of the house someone sleeps in: the charted, reachable tile
   * nearest each of eight points about 6 tiles out. Null once every side has been looked at.
   */
  roundHouse(x: number, y: number, tried: Set<number>): Array<{ x: number; y: number }> | null {
    const { w } = E.getMapDims(this.s);
    const p = this.s.player;
    for (let side = 0; side < DIRS.length; side++) {
      if (tried.has(side)) continue;
      const gx = x + DIRS[side][0] * 6;
      const gy = y + DIRS[side][1] * 6;
      const near = this.s.tiles
        .map((t, i) => ({ t, i, x: i % w, y: Math.floor(i / w) }))
        .filter((c) => this.s.explored[c.i] === 1 && E.isWalkableTile(c.t.kind) && Math.max(Math.abs(c.x - gx), Math.abs(c.y - gy)) <= 3)
        .sort((a, b) => Math.hypot(a.x - gx, a.y - gy) - Math.hypot(b.x - gx, b.y - gy));
      for (const c of near) {
        if (c.x === p.x && c.y === p.y) break;
        const path = E.getClickWalkPath(this.s, c.x, c.y);
        if (path.length > 0) return path;
      }
      tried.add(side);
    }
    return null;
  }

  /**
   * Someone peaceful on the next tile, other than the one we came to see: a bump would only greet them, at no
   * cost, for ever. Step past them, or, for a merchant or elder (who cannot be stepped past), give them a turn
   * to move on. False when nobody is in the way.
   */
  private passPeaceful(next: { x: number; y: number }, goalId: string): boolean {
    const inWay = this.s.enemies.find((e) => e.x === next.x && e.y === next.y);
    if (!inWay || inWay.id === goalId || E.isHostileToPlayer(this.s, inWay)) return false;
    if (E.canStepPast(this.s, inWay)) this.act((s) => E.performStepPast(s, inWay.id));
    // Followers trade places when bumped.
    else if (inWay.isFollower) return false;
    else this.act(E.performWait);
    return true;
  }

  bump(actorId: string, limit = 300): boolean {
    const triedDoors = new Set<number>();
    const triedSides = new Set<number>();
    for (let i = 0; i < limit; i++) {
      const a = this.s.enemies.find((e) => e.id === actorId);
      if (!a) return false;
      if (this.dodge()) continue;
      const dx = a.x - this.s.player.x;
      const dy = a.y - this.s.player.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1) {
        this.act((s) => E.performMoveOrAttack(s, dx, dy));
        return true;
      }
      const { w } = E.getMapDims(this.s);
      const goals = DIRS.map(([ox, oy]) => [a.x + ox, a.y + oy]).filter(
        ([gx, gy]) => {
          const t = this.s.tiles[gy * w + gx];
          return t && this.s.explored[gy * w + gx] === 1 && t.kind !== "wall";
        },
      );
      const path = goals
        .map(([gx, gy]) => E.getClickWalkPath(this.s, gx, gy))
        .filter((p) => p.length > 0)
        .sort((p, q) => p.length - q.length)[0];
      const next = path
        ? path[0].x === this.s.player.x && path[0].y === this.s.player.y
          ? path[1]
          : path[0]
        : undefined;
      if (!next) {
        // Someone indoors behind a door (asleep or awake, like Physicker Lin-4): go through the door.
        const door = this.doorPathNear(a.x, a.y, triedDoors);
        const dn = door ? (door[0].x === this.s.player.x && door[0].y === this.s.player.y ? door[1] : door[0]) : undefined;
        if (dn && this.passPeaceful(dn, actorId)) continue;
        if (dn && this.act((s) => E.performMoveOrAttack(s, dn.x - s.player.x, dn.y - s.player.y))) {
          if (this.s.activeTalkNpcId) this.act(E.performEndTalk);
          continue;
        }
        // No door charted yet: walk round the house to find one before searching the rest of the town.
        const round = this.roundHouse(a.x, a.y, triedSides);
        const rn = round ? (round[0].x === this.s.player.x && round[0].y === this.s.player.y ? round[1] : round[0]) : undefined;
        if (rn) {
          if (this.passPeaceful(rn, actorId)) continue;
          if (this.act((s) => E.performMoveOrAttack(s, rn.x - s.player.x, rn.y - s.player.y))) continue;
        }
        // Not yet seen a way there: look around a little first.
        const { state, stuck } = E.performAutoExploreStep(this.s);
        if (!stuck && state !== this.s) {
          this.act(() => state);
          continue;
        }
        // Nothing left to explore that way (someone in the road, or they are indoors): head for the charted
        // ground or door nearest them; a closed door opens when walked into.
        const near = this.nearestChartedPath(a.x, a.y);
        const n = near
          ? near[0].x === this.s.player.x && near[0].y === this.s.player.y
            ? near[1]
            : near[0]
          : undefined;
        if (n && this.passPeaceful(n, actorId)) continue;
        if (
          !n ||
          !this.act((s) =>
            E.performMoveOrAttack(s, n.x - s.player.x, n.y - s.player.y),
          )
        )
          this.act(E.performWait);
        if (this.s.activeTalkNpcId) this.act(E.performEndTalk);
        continue;
      }
      if (this.passPeaceful(next, actorId)) continue;
      this.act((s) =>
        E.performMoveOrAttack(s, next.x - s.player.x, next.y - s.player.y),
      );
    }
    return false;
  }

  findTile(pred: (t: E.TileCell, i: number) => boolean): number {
    return this.s.tiles.findIndex(
      (t, i) => this.s.explored[i] === 1 && pred(t, i),
    );
  }

  /** Finds and takes the stairs one way. */
  stairs(dir: "down" | "up"): void {
    if (dir === "up" && this.s.depth === 0) {
      this.leaveToOverworld();
      return;
    }
    const kind = dir === "down" ? "stairs_down" : "stairs_up";
    const depth = this.s.depth;
    for (let attempt = 0; attempt < 4 && this.s.depth === depth; attempt++) {
      let at = this.findTile((t) => t.kind === kind);
      if (at < 0) {
        this.explore(() => this.findTile((t) => t.kind === kind) >= 0);
        at = this.findTile((t) => t.kind === kind);
      }
      if (at < 0 && process.env.PILGRIM_DUMP)
        writeFileSync(
          process.env.PILGRIM_DUMP,
          JSON.stringify(E.serializeTobPayload(this.s).payload),
        );
      if (at < 0)
        throw new PilgrimStuck(
          `no ${kind} on depth ${depth} of ${this.s.zoneName} (${E.getAutoExploreStopReason(this.s)} at ${this.s.player.x},${this.s.player.y}, T${this.s.turn})`,
        );
      const { w } = E.getMapDims(this.s);
      if (!this.walkTo(at % w, Math.floor(at / w))) continue;
      // On the stair, take it: fighting first could chase a foe a tile off it, and the descent then failed
      // from the wrong tile, attempt after attempt (BENCH-7, an Ossuary Hound at the Rust Wells).
      this.act((s) => E.performStairs(s, dir));
      if (this.s.depth !== depth) break;
      this.fight();
    }
    if (this.s.depth === depth && process.env.PILGRIM_DUMP)
      writeFileSync(
        process.env.PILGRIM_DUMP,
        JSON.stringify(E.serializeTobPayload(this.s).payload),
      );
    if (this.s.depth === depth)
      throw new PilgrimStuck(`could not take ${kind} on ${this.s.zoneName}`);
  }

  descendTo(depth: number): void {
    while (this.s.depth < depth) this.stairs("down");
  }

  leaveToOverworld(): void {
    while (this.local && this.s.depth > 0) this.stairs("up");
    for (let i = 0; i < 40 && this.local; i++) {
      this.fight();
      if (this.s.isLost) {
        this.explore(() => !this.s.isLost, 800);
        if (this.s.isLost)
          for (let w = 0; w < 30 && this.s.isLost; w++) this.act(E.performWait);
        continue;
      }
      this.act(E.performExitToOverworld);
    }
    if (this.local) throw new PilgrimStuck(`cannot leave ${this.s.zoneName}`);
  }

  /** Walks the overworld to a tile and enters it. Encounters on the way are fought out. */
  travel(x: number, y: number): void {
    if (
      this.local &&
      this.s.owX === x &&
      this.s.owY === y &&
      this.s.depth === 0
    )
      return;
    if (this.local) this.leaveToOverworld();
    let blocked = 0;
    for (let i = 0; i < 600; i++) {
      if (this.s.owX === x && this.s.owY === y) break;
      if (this.s.roadOffer) this.act(E.performPassBy);
      const dx = sign(x - this.s.owX);
      const dy = sign(y - this.s.owY);
      const tries: Array<[number, number]> = [
        [dx, dy],
        [dx, 0],
        [0, dy],
        [dx, -dy || 1],
        [-dx || 1, dy],
      ];
      let moved = false;
      for (const [mx, my] of tries) {
        if (mx === 0 && my === 0) continue;
        const before = { x: this.s.owX, y: this.s.owY };
        this.act((s) => E.performOverworldMove(s, mx, my));
        if (this.local) {
          this.note(
            `road trouble near ${this.s.zoneName}${this.s.isLost ? " (lost)" : ""}`,
          );
          this.fight();
          this.leaveToOverworld();
          moved = true;
          break;
        }
        if (this.s.owX !== before.x || this.s.owY !== before.y) {
          moved = true;
          break;
        }
      }
      if (!moved && ++blocked > 8)
        throw new PilgrimStuck(
          `overworld blocked at ${this.s.owX},${this.s.owY} heading for ${x},${y}`,
        );
    }
    if (this.s.owX !== x || this.s.owY !== y)
      throw new PilgrimStuck(`never reached ${x},${y}`);
    if (this.s.roadOffer) this.act(E.performPassBy);
    this.act(E.performEnterHere);
    if (!this.local) this.act(E.performEnterZone);
  }

  /** Goes to an overworld tile, down to a depth. */
  goTo(place: { x: number; y: number; depth?: number }): void {
    const atPlace =
      this.local && this.s.owX === place.x && this.s.owY === place.y;
    if (!atPlace || this.s.depth > (place.depth ?? 0)) {
      if (this.local && !(atPlace && this.s.depth <= (place.depth ?? 0)))
        this.leaveToOverworld();
      if (!this.local) this.travel(place.x, place.y);
    }
    this.descendTo(place.depth ?? 0);
    if (this.s.depth === 0) {
      this.seePhysicker();
      this.kitchen.learnInTown();
    }
  }

  quest(kind: E.TobQuest["kind"]): E.TobQuest | undefined {
    return this.s.quests.find((q) => q.kind === kind);
  }

  elder(): E.TobActor | undefined {
    return this.s.enemies.find((e) => E.isTownElder(this.s, e));
  }

  /** Running dry with the towns shut: search the nearest unwalked open ground for fresh water. */
  forageWater(): void {
    const far = (t: E.OverworldTile) =>
      Math.max(Math.abs(t.x - this.s.owX), Math.abs(t.y - this.s.owY));
    const next = this.s.overworld
      .filter((t) => !t.visited && !t.landmarkId && t.biome !== "settlement")
      .sort((a, b) => Number(b.biome === "river") - Number(a.biome === "river") || far(a) - far(b))
      .filter((t) => far(t) <= 6)[0];
    if (!next) return;
    this.goTo({ x: next.x, y: next.y });
    this.explore(() => this.s.player.waterDrams >= 20, 900);
  }

  /** Every town is Water Guild: while they hold a grudge, rest out here until it cools, as the journal advises. */
  waitOutTownGrudge(): void {
    const days = E.getTownGrudgeDays(this.s);
    if (days === null) return;
    if (!Number.isFinite(days)) throw new PilgrimStuck("the towns will never forgive an Oathbreaker");
    const since = this.s.turn;
    if (!this.local) this.act(E.performEnterHere);
    for (let i = 0; i < 400 && E.getTownGrudgeDays(this.s) !== null; i++) {
      this.fight();
      this.keepWatered();
      this.keepFed();
      if (this.s.player.waterDrams < 5) this.forageWater();
      const before = this.s.turn;
      this.act((s) => E.performRest(s, { kind: "turns", turns: 200 }));
      if (this.s.turn === before) this.act(E.performWait);
    }
    this.mark(`waited out the towns' grudge (${this.s.turn - since} turns)`);
    if (E.getTownGrudgeDays(this.s) !== null)
      throw new PilgrimStuck("the towns' grudge never cooled");
  }

  /** Bumps the town elder (which talks to every quest at once) and asks about the main quest. */
  askElder(): void {
    let elder = this.elder();
    if (!elder) {
      this.explore(() => Boolean(this.elder()), 1500);
      elder = this.elder();
    }
    if (!elder) throw new PilgrimStuck(`no elder found in ${this.s.zoneName}`);
    if (E.isHostileToPlayer(this.s, elder))
      throw new PilgrimStuck(`${elder.name} is hostile and will not talk`);
    this.bump(elder.id);
    this.act(E.performEndTalk);
    const again = this.elder();
    if (again && E.isTownElder(this.s, again))
      this.act((s) => E.performAskElder(s, again.id));
  }

  /** What auto-explore's next step runs into, for notes. */
  blockedStep(): string {
    const step = E.getAutoExploreStep(this.s);
    if (!step) return "no step";
    const { w } = E.getMapDims(this.s);
    const x = this.s.player.x + step[0];
    const y = this.s.player.y + step[1];
    const t = this.s.tiles[y * w + x];
    const after = E.performMoveOrAttack(this.s, step[0], step[1]);
    const seen = new Set(this.s.logs.map((l) => l.id));
    return `step ${step} from ${this.s.player.x},${this.s.player.y} into ${JSON.stringify({ kind: t.kind, feature: t.feature, liquid: t.liquid?.kind, container: Boolean(t.container) })}: ${after.logs
      .filter((l) => !seen.has(l.id))
      .map((l) => l.text)
      .join(" | ")}`;
  }

  /** Explores the current stratum until an item with this test is in the pack. */
  fetchHere(test: (it: E.TobItem) => boolean, what: string): boolean {
    const has = () => this.s.player.inventory.some(test);
    if (has()) return true;
    // Quest things are set down on the first action in a zone, as a player's first step would.
    this.act(E.performWait);
    const ok = this.explore(has, 9000);
    if (!ok) {
      const lying = this.s.groundItems.find(test);
      // A pile takes one pick-up per thing: keep at it until the part is in hand.
      if (lying && this.walkTo(lying.x!, lying.y!))
        for (let k = 0; k < 8 && !has() && this.s.groundItems.some((it) => it.x === lying.x && it.y === lying.y); k++)
          this.act(E.performPickup);
    }
    if (!has() && process.env.PILGRIM_DUMP) {
      writeFileSync(
        process.env.PILGRIM_DUMP,
        JSON.stringify(E.serializeTobPayload(this.s).payload),
      );
    }
    if (!has()) {
      const lying = this.s.groundItems.find(test);
      const holder = this.s.enemies.find(
        (e) =>
          e.inventory.some(test) ||
          e.bodyParts?.some((bp) => bp.equipped && test(bp.equipped)),
      );
      const cached = Object.entries(this.s.zoneCache).find(([, z]) =>
        z.groundItems.some(test),
      )?.[0];
      this.note(
        `${what} not found on ${this.s.zoneName} [${this.blockedStep()}] (${lying ? `lying at ${lying.x},${lying.y}${lying.ownerFaction ? ` owned by ${lying.ownerFaction}` : ""}` : holder ? `carried by ${holder.name}` : cached ? `in cached zone ${cached}` : "nowhere"}; ${E.getAutoExploreStopReason(this.s)})`,
      );
    }
    return has();
  }

  nearestTown(): E.OverworldTile {
    const far = (t: E.OverworldTile) =>
      Math.max(Math.abs(t.x - this.s.owX), Math.abs(t.y - this.s.owY));
    return this.s.overworld
      .filter((t) => t.biome === "settlement")
      .sort((a, b) => far(a) - far(b))[0];
  }

  homeTown(): E.OverworldTile {
    const q = this.quest("errand");
    const t =
      q?.homeX !== undefined
        ? this.s.overworld.find((o) => o.x === q.homeX && o.y === q.homeY)
        : undefined;
    return t ?? this.nearestTown();
  }
}
