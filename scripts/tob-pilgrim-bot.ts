/**
 * An engine-level pilgrim for playtesting the main questline with real actions: overworld steps (ambushes,
 * getting lost and road sightings included), auto-explore, attack-nearest, resting, stairs, talking to
 * elders, examining and the Ascension Pylon. Nothing is placed or teleported for it.
 *
 * `assist` starts every action at full health and counts each top-up, so the quest logic can be walked end
 * to end even where the bot's tactics (bump, rest, repeat) would lose the fight; only a single action worth
 * more than the pilgrim's whole health can still kill it. With assist off, the first death ends the run.
 */
import { writeFileSync } from "node:fs";
import * as E from "../src/utils/tobEngine";

export class PilgrimDied extends Error {}
export class PilgrimStuck extends Error {}

export interface BotOptions {
  assist: boolean;
  /** Hard cap on actions for one run. */
  maxActions?: number;
}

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

export class Pilgrim {
  s: E.TobGameState;
  actions = 0;
  assists = 0;
  kills = 0;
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
  private readonly maxActions: number;

  constructor(
    s: E.TobGameState,
    readonly opts: BotOptions,
  ) {
    this.s = s;
    this.maxActions = opts.maxActions ?? 250_000;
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
    const lost = before.player.hp - this.s.player.hp;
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
    if (this.s.gameOver) throw new PilgrimDied(this.s.deathCause ?? "died");
    if (this.actions > this.maxActions)
      throw new PilgrimStuck("action budget spent");
    this.spendPoints();
    return this.s !== before;
  }

  /** Attribute points go to toughness and strength in turn, the plain fighter's spread. */
  private spendPoints(): void {
    const p = this.s.player;
    if ((p.attributePoints ?? 0) <= 0) return;
    const key: keyof E.Attributes =
      (p.attributePoints ?? 0) % 2 === 0 ? "tou" : "str";
    this.s = E.performSpendAttribute(this.s, key);
  }

  get local(): boolean {
    return this.s.viewMode === "local";
  }

  hostileInSight(): boolean {
    return this.local && E.hasVisibleHostile(this.s);
  }

  /** Fights until nothing hostile is in sight. */
  fight(limit = 400): void {
    let quarry: string | null = null;
    for (let i = 0; i < limit; i++) {
      if (!this.hostileInSight()) {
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
      if (this.act(E.performAttackNearest)) continue;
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
        if (!go || !this.act((s) => E.performMoveOrAttack(s, go[0], go[1])))
          this.act(E.performWait);
      } else this.act(E.performWait);
    }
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
      const blocker = E.getRestBlocker(this.s);
      if (blocker) {
        for (let w = 0; w < 30 && !this.hostileInSight(); w++)
          this.act(E.performWait);
        continue;
      }
      this.act((s) => E.performRest(s, { kind: "healed" }));
    }
  }

  /** Keeps room in the pack the way a player would: scrap the junk, then drop the heaviest spare loot. */
  lighten(): void {
    const room = () =>
      E.getActorCarryCap(this.s.player) - E.getActorCarryWeight(this.s.player);
    if (room() >= 12) return;
    this.act(E.performScrapAllJunk);
    const keep = (it: E.TobItem) =>
      Boolean(it.questId) ||
      it.kind === "relic" ||
      it.kind === "waterskin" ||
      it.isBook ||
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
    for (let i = 0; i < limit; i++) {
      if (done()) return true;
      if (this.hostileInSight()) {
        this.fight();
        continue;
      }
      if (this.s.player.hp < this.s.player.maxHp * 0.5) this.heal();
      if (i % 25 === 0) this.lighten();
      if (this.s.openContainer) {
        this.act((s) => E.performTakeFromContainer(s, "all"));
        this.act(E.performCloseContainer);
        continue;
      }
      const step = E.getAutoExploreStep(this.s);
      if (!step) {
        // What a player does when auto-explore stops short: wade the acid it will not, and step past
        // whoever peaceful stands in the only way on (bump, then "Step past them").
        const wade =
          E.getAutoExploreStep(this.s, false, true) ??
          E.getAutoExploreStep(this.s, true, true);
        if (!wade) return done();
        const tx = this.s.player.x + wade[0];
        const ty = this.s.player.y + wade[1];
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

  /** Walks to a tile, fighting on the way. */
  walkTo(x: number, y: number, limit = 600): boolean {
    for (let i = 0; i < limit; i++) {
      if (this.s.player.x === x && this.s.player.y === y) return true;
      if (this.hostileInSight()) {
        this.fight();
        continue;
      }
      const path = E.getClickWalkPath(this.s, x, y);
      const next =
        path[0]?.x === this.s.player.x && path[0]?.y === this.s.player.y
          ? path[1]
          : path[0];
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

  /** Walks to the first actor this test picks and bumps it until it falls or `done` holds. */
  hunt(
    test: (a: E.TobActor) => boolean,
    done: () => boolean,
    limit = 600,
  ): boolean {
    for (let i = 0; i < limit && !done(); i++) {
      const prey = this.s.enemies.find(test);
      if (!prey) return done();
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
      if (!this.bump(prey.id)) this.act(E.performWait);
    }
    return done();
  }

  /** Steps next to an actor and bumps it. */
  bump(actorId: string): boolean {
    for (let i = 0; i < 300; i++) {
      const a = this.s.enemies.find((e) => e.id === actorId);
      if (!a) return false;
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
        // Not yet seen a way there: look around a little first.
        const { state, stuck } = E.performAutoExploreStep(this.s);
        if (stuck || state === this.s) this.act(E.performWait);
        else this.act(() => state);
        continue;
      }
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
      if (at < 0)
        throw new PilgrimStuck(
          `no ${kind} on depth ${depth} of ${this.s.zoneName} (${E.getAutoExploreStopReason(this.s)} at ${this.s.player.x},${this.s.player.y}, T${this.s.turn})`,
        );
      const { w } = E.getMapDims(this.s);
      if (!this.walkTo(at % w, Math.floor(at / w))) continue;
      this.fight();
      this.act((s) => E.performStairs(s, dir));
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
  }

  quest(kind: E.TobQuest["kind"]): E.TobQuest | undefined {
    return this.s.quests.find((q) => q.kind === kind);
  }

  elder(): E.TobActor | undefined {
    return this.s.enemies.find((e) => E.isTownElder(this.s, e));
  }

  /** Bumps the town elder (which talks to every quest at once) and asks about the main quest. */
  askElder(): void {
    let elder = this.elder();
    if (!elder) {
      this.explore(() => Boolean(this.elder()), 1500);
      elder = this.elder();
    }
    if (!elder) throw new PilgrimStuck(`no elder found in ${this.s.zoneName}`);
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
      if (lying && this.walkTo(lying.x!, lying.y!)) this.act(E.performPickup);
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
