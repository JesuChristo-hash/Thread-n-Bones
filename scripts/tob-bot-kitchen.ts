/**
 * The pilgrim's kitchen: butchers what is worth butchering, buys or is taught the dishes it can use, breaks into
 * sealed vaults, and cooks when a dish would help. Everything goes through the verbs a player has; nothing is
 * staged. `PILGRIM_WITHOUT=cooking` shuts all of it off, `PILGRIM_WITHOUT=vaults` only the vaults: compare both arms.
 */
import * as E from "../src/utils/tobEngine";
import { getCorpseState } from "../src/utils/tob/tobCorpses";
import type { Pilgrim } from "./tob-pilgrim-bot";

const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** Water kept back for the road when a recipe is for sale. */
const ROAD_WATER = 35;
/** Of one ingredient, how many are worth carrying. */
const LARDER = 3;

export class Kitchen {
  /** Dishes cooked, parts cut and vaults opened, for the run summary. */
  readonly dishes: Partial<Record<E.ExoticIngredientKind, number>> = {};
  readonly parts: Partial<Record<E.ExoticIngredientKind, number>> = {};
  /** How each recipe was come by. */
  readonly learned: string[] = [];
  vaults = 0;
  /** Drams raised by selling spare arms, only ever to pay for a recipe. */
  sold = 0;
  private busy = false;
  private readonly given = new Map<string, number>();

  constructor(private readonly bot: Pilgrim) {}

  private get s(): E.TobGameState {
    return this.bot.s;
  }
  private quiet(): boolean {
    return this.bot.local && !this.s.gameOver && !this.s.domination && !this.s.precog && !this.bot.hostileInSight();
  }
  private held(kind: E.ExoticIngredientKind): E.TobItem | undefined {
    return this.s.player.inventory.find((it) => it.exoticIngredient === kind);
  }
  private count(kind: E.ExoticIngredientKind): number {
    return this.s.player.inventory.filter((it) => it.exoticIngredient === kind).length;
  }
  /** Tries left for a body or a door before it is let be. */
  private spend(key: string, max: number): boolean {
    const n = (this.given.get(key) ?? 0) + 1;
    this.given.set(key, n);
    return n <= max;
  }
  /** One job at a time: a walk to a body explores and fights, and must not start another. */
  private alone(job: () => void): void {
    if (this.busy || this.bot.without("cooking")) return;
    this.busy = true;
    try {
      job();
    } finally {
      this.busy = false;
    }
  }

  /** Between fights, while exploring. */
  tend(): void {
    this.alone(() => {
      if (!this.quiet()) return;
      this.readLeaf();
      this.cook();
      this.butcher();
    });
  }

  private readLeaf(): void {
    const leaf = this.s.player.inventory.find((it) => it.recipeLeaf);
    if (!leaf) return;
    this.bot.act((s) => E.performUseOrEquipItem(s, leaf.id));
    if (E.knowsRecipe(this.s, "nectar_drop")) this.learned.push("nectar_drop:leaf");
  }

  private make(kind: E.ExoticIngredientKind): boolean {
    const it = this.held(kind);
    if (!it || !E.knowsRecipe(this.s, kind) || this.s.player.waterDrams < 3 || !this.quiet()) return false;
    this.bot.act((s) => E.performCookExoticMeal(s, it.id));
    if (this.s.player.inventory.some((i) => i.id === it.id)) return false;
    this.dishes[kind] = (this.dishes[kind] ?? 0) + 1;
    return true;
  }

  private cook(): void {
    const p = this.s.player;
    // Good for good: no reason to carry it about.
    this.make("nectar_drop");
    const sick = (["glotrot", "glowcrust", "salt_palsy", "ash_lung"] as const).some((id) => E.hasCondition(p, id)) || p.glotrot || p.glowcrust;
    if (sick && this.make("spore_cap")) this.bot.cures++;
    this.stew();
    // With nobody in thrall, the next thing worth having is a surer Beguile; or an empty belly.
    const lonely = p.mutations.includes("beguiling") && !this.s.enemies.some((e) => e.isFollower && e.beguiled) && !(p.tempBeguileTurns ?? 0);
    if ((lonely || p.hungerState) && this.make("love_resin") && p.hungerState) this.bot.meals++;
  }

  /** Hurt, bleeding or poisoned with nothing in sight: a stew is one turn where a rest is a hundred. */
  stew(): boolean {
    const p = this.s.player;
    const hurt = p.maxHp - p.hp >= 25 || p.bleedTurns >= 4 || (p.poisonTurns ?? 0) >= 4 || E.getTotalStatDrain(p) > 0;
    return hurt && !this.bot.without("cooking") && this.make("beast_organ");
  }

  /** Cuts up whatever fresh body in the pack or nearby has something rare in it. */
  private butcher(): void {
    if (this.bot.opts.bait) return; // its meat is spoken for
    const wants = (it: E.TobItem): E.ExoticIngredientKind | null => {
      if (!it.corpse || getCorpseState(it.corpse.diedTurn, this.s.turn) !== "fresh") return null;
      const part = E.getButcherPart(it.corpse);
      return part && this.count(part) < LARDER ? part : null;
    };
    const cut = (it: E.TobItem): void => {
      const part = wants(it);
      if (!part || !this.quiet() || !this.spend(it.id, 3)) return;
      const had = this.count(part);
      this.bot.act((s) => E.performButcherCorpse(s, it.id));
      if (this.count(part) > had) this.parts[part] = (this.parts[part] ?? 0) + 1;
    };
    const inPack = this.s.player.inventory.find((it) => wants(it));
    if (inPack) return cut(inPack);
    const p = this.s.player;
    const { w } = E.getMapDims(this.s);
    const room = E.getActorCarryCap(p) - E.getActorCarryWeight(p);
    const body = this.s.groundItems
      .filter((it) => wants(it) && cheb({ x: it.x!, y: it.y! }, p) <= 12 && this.s.explored[it.y! * w + it.x!] === 1 && E.getItemWeight(it) < room)
      .sort((a, b) => cheb({ x: a.x!, y: a.y! }, p) - cheb({ x: b.x!, y: b.y! }, p))[0];
    if (!body || !this.spend(`body:${body.id}`, 2) || !this.bot.walkTo(body.x!, body.y!, 80)) return;
    // A pile takes one pick-up per thing.
    for (let k = 0; k < 8 && this.quiet() && this.s.groundItems.some((it) => it.id === body.id); k++) this.bot.act(E.performPickup);
    const mine = this.s.player.inventory.find((it) => it.id === body.id);
    if (mine) cut(mine);
  }

  /** Sells spare arms round the town until the purse holds `need`; true once it does. */
  private raise(need: number): boolean {
    const spare = () => this.s.player.inventory.filter((it) => (it.kind === "weapon" || it.kind === "armor") && !it.questId && !it.isPickaxe && !it.unidentified);
    for (const npc of [...this.s.enemies]) {
      if (this.s.player.waterDrams >= need) return true;
      if (!E.canTradeWith(this.s, npc)) continue;
      const pick: string[] = [];
      const quote = (ids: string[]) => E.quoteBarterTrade(this.s, this.s.enemies.find((e) => e.id === npc.id) ?? npc, [], ids);
      for (const it of spare().sort((a, b) => b.valueDrams - a.valueDrams)) {
        if (this.s.player.waterDrams - quote(pick).net >= need) break;
        if (quote([...pick, it.id]).status === "ok") pick.push(it.id);
      }
      if (pick.length === 0 || !this.bot.bump(npc.id)) continue;
      const had = this.s.player.waterDrams;
      this.bot.act((s) => E.performOpenTrade(s, npc.id));
      this.bot.act((s) => E.performBarterTrade(s, npc.id, [], pick));
      this.sold += Math.max(0, this.s.player.waterDrams - had);
      if (this.s.activeTradeNpcId) this.bot.act(E.performLeaveTrade);
      if (this.s.activeTalkNpcId) this.bot.act(E.performEndTalk);
    }
    return this.s.player.waterDrams >= need;
  }

  /** In a town: the dishes on sale it has a use for, selling spare arms to pay for them. */
  learnInTown(): void {
    this.alone(() => {
      if (!this.quiet() || this.s.depth !== 0 || this.s.player.glotrot) return;
      for (const npc of [...this.s.enemies]) {
        const offer = E.getRecipeOffer(this.s, npc);
        if (offer) {
          // The cheap stew is worth knowing before the first heart; the others wait for their makings, the glaze for a use.
          if (offer.kind === "love_resin" && !this.s.player.mutations.includes("beguiling")) continue;
          if ((offer.kind !== "beast_organ" && !this.held(offer.kind)) || !this.spend(`shop:${npc.id}`, 6)) continue;
          if (!this.raise(offer.price + ROAD_WATER) || !this.bot.bump(npc.id)) continue;
          this.bot.act((s) => E.performBuyRecipe(s, npc.id));
          if (E.knowsRecipe(this.s, offer.kind)) this.learned.push(`${offer.kind}:bought`);
          if (this.s.activeTalkNpcId) this.bot.act(E.performEndTalk);
          continue;
        }
        const lesson = E.getLessonsFrom(this.s, npc).find((l) => l.kind === "recipe" && this.held(l.id as E.ExoticIngredientKind));
        // Standing is what keeps the gates open: only from a good friend.
        if (!lesson || (this.s.factionRep[npc.faction] ?? 0) < lesson.price + 50 || !this.spend(`sib:${npc.id}`, 2) || !this.bot.bump(npc.id)) continue;
        this.bot.act((s) => E.performRitualLearnRecipe(s, npc.id, lesson.id as E.ExoticIngredientKind));
        if (E.knowsRecipe(this.s, lesson.id as E.ExoticIngredientKind)) this.learned.push(`${lesson.id}:taught`);
        if (this.s.activeTalkNpcId) this.bot.act(E.performEndTalk);
      }
    });
  }

  /** A sealed Chrome Cache it has seen the door of: smash the door, take what is inside. */
  raidVault(): void {
    if (this.bot.without("vaults")) return;
    this.alone(() => {
      const p = this.s.player;
      if (!this.quiet() || this.s.depth < 1 || p.hp < p.maxHp * 0.7) return;
      const { w } = E.getMapDims(this.s);
      const i = this.s.tiles.findIndex(
        (t, k) => t.kind === "vault_door" && this.s.explored[k] === 1 && [1, -1].some((d) => this.s.tiles[k + d]?.isHiddenCache),
      );
      if (i < 0 || !this.spend(`vault:${this.s.zoneName}:${this.s.owX},${this.s.owY}:${i}`, 2)) return;
      const door = { x: i % w, y: Math.floor(i / w) };
      const inside = this.s.tiles[i + 1].isHiddenCache ? 1 : -1;
      const front = { x: door.x - inside, y: door.y };
      const shut = () => this.s.tiles[i].kind === "vault_door";
      const zone = this.s.zoneName;
      if (!this.bot.walkTo(front.x, front.y, 200)) return;
      for (let k = 0; k < 60 && shut() && this.s.zoneName === zone; k++) {
        if (this.bot.hostileInSight()) this.bot.fight();
        if (cheb(door, this.s.player) !== 1 && !this.bot.walkTo(front.x, front.y, 200)) return;
        const turn = this.s.turn;
        this.bot.act((s) => E.performMoveOrAttack(s, door.x - s.player.x, door.y - s.player.y, true));
        if (this.s.turn === turn) return this.bot.note(`vault: ${this.s.logs[this.s.logs.length - 1]?.text}`);
      }
      if (shut() || !this.bot.walkTo(door.x + inside, door.y, 60)) return;
      this.vaults++;
      const here = () => this.s.groundItems.filter((it) => it.x === this.s.player.x && it.y === this.s.player.y);
      const had = this.count("nectar_drop");
      for (let k = 0; k < 6 && here().length > 0 && this.quiet(); k++) this.bot.act(E.performPickup);
      const got = this.count("nectar_drop") - had;
      if (got > 0) this.parts.nectar_drop = (this.parts.nectar_drop ?? 0) + got;
    });
  }

  /** For the run summary: what was cut, learned, cooked and opened. */
  describe(): string {
    const list = (r: Partial<Record<E.ExoticIngredientKind, number>>) => E.EXOTIC_KINDS.filter((k) => r[k]).map((k) => `${k} ${r[k]}`).join(" ") || "none";
    return `parts ${list(this.parts)}; recipes ${this.learned.join(" ") || "none"}; cooked ${list(this.dishes)}; vaults ${this.vaults}; sold ${this.sold} dr`;
  }
}
