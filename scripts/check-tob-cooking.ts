/** Exotic cooking: where the ingredients come from, who parts with the recipes, and what the dishes do. Run: npx tsx scripts/check-tob-cooking.ts */
import * as E from '../src/utils/tobEngine';
import { getEffectRows } from '../src/components/tob/tobEffectRows';
import { RECIPE_SOURCES as SOURCES, getRecipeSoldBy } from '../src/utils/tob/tobRecipes';

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` (${detail})` : ''}`);
}
type S = E.TobGameState;
type Kind = E.ExoticIngredientKind;
const said = (s: S, re: RegExp): boolean => s.logs.some((l) => re.test(l.text));
const held = (s: S, k: Kind): number => s.player.inventory.filter((i) => i.exoticIngredient === k).length;
const withP = (s: S, patch: Partial<E.TobActor>): S => ({ ...s, player: { ...s.player, ...patch } });

const start = E.createInitialTobState('COOKING');
const base: S = { ...start, enemies: [], player: { ...start.player, waterDrams: 300 } };
const { w } = E.getMapDims(base);

// 1. Ingredients: real kills, butchered.
{
  const { x: px, y: py } = base.player;
  const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => base.tiles[(py + dy) * w + px + dx].kind === 'floor')!;
  /** Kills one of these where it stands, picks up what fell, and cuts it at a fire. */
  const butcher = (name: string, legendary: boolean, wait = 0): S | null => {
    const tpl = E.ENEMY_TEMPLATES.find((t) => t.name === name)!;
    for (let n = 0; n < 60; n++) {
      const s0: S = { ...base, nextId: base.nextId + n * 50, groundItems: [], factionRep: { ...base.factionRep, [tpl.faction]: -300 } };
      const foe = E.buildTemplateEnemy(s0, tpl, px + open[0], py + open[1], 0);
      let s: S = { ...s0, enemies: [{ ...foe, id: `foe-${n}`, hp: 1, baseDV: -30, baseAV: 0, provoked: true, ...(legendary ? { isLegendary: true, name: `Old Tib (Legendary ${name})` } : {}) }] };
      s = withP(s, { hp: 500, maxHp: 500, attrs: { ...s.player.attrs, str: 30, agi: 30 } });
      for (let i = 0; i < 12 && s.enemies.length > 0; i++) s = E.performMoveOrAttack(s, open[0], open[1]);
      const body = s.groundItems.find((i) => i.corpse);
      if (!body || s.enemies.length > 0) continue;
      s = { ...s, groundItems: [], turn: s.turn + wait, player: { ...s.player, inventory: [...s.player.inventory, body] } };
      return E.performButcherCorpse(s, body.id);
    }
    return null;
  };
  const gives = (name: string, legendary: boolean, want: Kind | null, wait = 0): void => {
    const s = butcher(name, legendary, wait);
    const got = s ? E.EXOTIC_KINDS.filter((k) => held(s, k) > 0) : ['no corpse'];
    check(`${legendary ? 'A legendary' : 'A'} ${name}${wait ? ', gone stale,' : ''} gives ${want ? E.EXOTIC_INGREDIENTS[want].item : 'only meat'}`, want ? got.length === 1 && got[0] === want && held(s!, want) === 1 : got.length === 0, got.join(', '));
  };
  gives('Red Stray', false, 'beast_organ');
  gives('Cavern Silverback', false, 'beast_organ');
  gives('Cave Rat', true, 'beast_organ');
  gives('Cave Rat', false, null);
  gives('Mantis Stalker', false, 'love_resin');
  gives('Chrome Beetle', true, 'love_resin');
  gives('Chrome Beetle', false, null);
  gives('Spore Puffer', false, 'spore_cap');
  gives('Mycelial Stalker', false, 'spore_cap');
  gives('Red Stray', false, null, 700);
}

// 2. Marsh glow-caps.
{
  const marsh = base.overworld.find((t) => t.biome === 'fungal_marshes')!;
  const elsewhere = base.overworld.find((t) => t.biome === 'salt_dunes')!;
  const at = base.player.y * w + base.player.x;
  let caps = 0;
  let rngMoved = 0;
  let outside = 0;
  const N = 200;
  for (let n = 0; n < N; n++) {
    const patch = (t: { x: number; y: number }): S => ({ ...base, seed: `CAP-${n}`, owX: t.x, owY: t.y, groundItems: [], tiles: base.tiles.map((c, i) => (i === at ? { ...c, kind: 'floor' as const, liquid: null, feature: 'glowcap_patch' as const } : c)) });
    const s = patch(marsh);
    const got = E.performPickup(s);
    if (held(got, 'spore_cap') > 0) caps++;
    if (held(E.performPickup(patch(elsewhere)), 'spore_cap') > 0) outside++;
    if (E.hasSporeCapUnder(s, s.player.x, s.player.y) !== held(got, 'spore_cap') > 0) rngMoved++;
  }
  check('About one marsh glow-cap patch in four hides a spore-cap', caps > N * 0.15 && caps < N * 0.35, `${caps} of ${N}`);
  check('...always the same patches, and never outside the marshes', rngMoved === 0 && outside === 0);
}

// 3. Nectar and its leaf, down real strata.
{
  const SEEDS = 24;
  let most = 0;
  let withNectar = 0;
  let caches = 0;
  let loose = 0;
  let leaves = 0;
  let unreachable = 0;
  let twice = 0;
  let early = 0;
  for (let n = 0; n < SEEDS; n++) {
    let s = E.createInitialTobState(`NECTAR-${n}`);
    let drops = 0;
    let leafAt = 0;
    // Three shafts of six strata: more than most runs ever see.
    for (const t of s.overworld.filter((o) => o.biome !== 'settlement' && o.biome !== 'river' && !o.landmarkId).filter((_, i) => i % 200 === n)) {
      s = E.performEnterZone({ ...s, viewMode: 'overworld', owX: t.x, owY: t.y, pendingEncounter: null } as S);
      for (let d = 1; d <= 6; d++) {
        const i = s.tiles.findIndex((c) => c.kind === 'stairs_down');
        if (i < 0 || s.viewMode !== 'local') break;
        const mw = E.getMapDims(s).w;
        s = E.performStairs({ ...withP(s, { x: i % mw, y: Math.floor(i / mw), hp: 9999, maxHp: 9999 }), enemies: [] }, 'down');
        const dw = E.getMapDims(s).w;
        if (s.depth >= 3 && s.tiles.some((c) => c.isHiddenCache)) caches++;
        const found = s.groundItems.filter((g) => g.exoticIngredient === 'nectar_drop');
        drops += found.length;
        if (found.length > 0 && s.depth < 3) early++;
        for (const g of found) if (!s.tiles[g.y! * dw + g.x!].isHiddenCache) loose++;
        const leaf = s.groundItems.filter((g) => g.id === E.NECTAR_LEAF_ID);
        if (leaf.length > 0) {
          if (leafAt) twice++;
          leafAt = s.depth;
          if (s.depth < 4) early++;
          // Walk the open floor from the pilgrim to the leaf.
          const seen = new Set([s.player.y * dw + s.player.x]);
          for (const c of seen) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            const k = c + dy * dw + dx;
            const tile = s.tiles[k];
            if (tile && !seen.has(k) && !['wall', 'pillar', 'vault_door'].includes(tile.kind)) seen.add(k);
          }
          if (!seen.has(leaf[0].y! * dw + leaf[0].x!)) unreachable++;
        }
      }
      s = { ...s, depth: 0, viewMode: 'overworld' };
    }
    if (leafAt) leaves++;
    if (drops > 0) withNectar++;
    most = Math.max(most, drops);
  }
  check('Nectar is found in most runs that go deep', withNectar >= SEEDS * 0.6, `${withNectar} of ${SEEDS}, over ${caches} deep vaults`);
  check(`...never more than ${E.NECTAR_CAP} drops`, most <= E.NECTAR_CAP && most > 1, `most ${most}`);
  check('...and only inside a sealed vault, on stratum -3 or deeper', loose === 0 && early === 0);
  check('Every run that goes deep finds the leaf, once, where it can be walked to', leaves === SEEDS && unreachable === 0 && twice === 0, `${leaves} of ${SEEDS}, ${unreachable} unreachable, ${twice} repeated`);
}
{
  const deep: S = { ...base, depth: 4, overworld: base.overworld };
  const placed = E.settleRecipes;
  const a = { ...deep, groundItems: [...deep.groundItems], logs: [...deep.logs] };
  placed(a);
  const n1 = a.groundItems.filter((g) => g.id === E.NECTAR_LEAF_ID).length;
  placed(a);
  const n2 = a.groundItems.filter((g) => g.id === E.NECTAR_LEAF_ID).length;
  check('The leaf is laid down once', n1 === 1 && n2 === 1);
  check('...and draws nothing from the RNG', a.rngState === deep.rngState);
  const leaf = a.groundItems.find((g) => g.id === E.NECTAR_LEAF_ID)!;
  const reading = withP(a, { inventory: [...a.player.inventory, leaf] });
  const read = E.performUseOrEquipItem(reading, leaf.id);
  check('Reading it teaches the Reduction and uses it up', E.knowsRecipe(read, 'nectar_drop') && !read.player.inventory.some((i) => i.id === leaf.id));
  const after = { ...read, groundItems: [], logs: [...read.logs] };
  placed(after);
  check('...and no second leaf comes', after.groundItems.length === 0);
}

// 4. Sellers: every town, as built.
{
  const sold = new Map<Kind, string[]>();
  const offers: Array<{ s: S; npc: E.TobActor; o: E.RecipeOffer }> = [];
  for (const seed of ['SELL-1', 'SELL-2']) {
    const s0 = E.createInitialTobState(seed);
    for (const t of s0.overworld.filter((o) => o.settlementId)) {
      const s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: t.x, owY: t.y } as S);
      for (const npc of s.enemies.filter((e) => e.isMerchant)) {
        const o = E.getRecipeOffer(s, npc);
        if (!o) continue;
        sold.set(o.kind, [...(sold.get(o.kind) ?? []), `${npc.name}@${t.settlementId}`]);
        offers.push({ s, npc, o });
      }
      if (s.enemies.some((e) => (e.shopStock ?? []).some((i) => i.exoticIngredient || i.recipeLeaf))) check('No stall sells an ingredient', false, t.settlementId);
    }
  }
  for (const k of ['beast_organ', 'spore_cap', 'love_resin'] as const) check(`${E.EXOTIC_COOK_DEFS[k].name} is sold somewhere in each world`, (sold.get(k) ?? []).length >= 2, [...new Set(sold.get(k))].slice(0, 4).join(', '));
  check('The Glaze has one seller', new Set(sold.get('love_resin')).size === 1);
  check('Nectar’s recipe is never sold or taught', !sold.has('nectar_drop') && !SOURCES.nectar_drop && getRecipeSoldBy({ name: 'x', specialty: 'balanced' }) === null);
  const { s, npc, o } = offers[0];
  const rich = withP(s, { waterDrams: 500 });
  const poor = withP(s, { waterDrams: o.price - 1 });
  const bought = E.performBuyRecipe(rich, npc.id);
  check('Buying costs the price, pays the trader and teaches the dish', E.knowsRecipe(bought, o.kind) && bought.player.waterDrams === 500 - o.price && bought.enemies.find((e) => e.id === npc.id)!.waterDrams === (npc.waterDrams ?? 0) + o.price);
  check('...takes no time and draws nothing from the RNG', bought.turn === rich.turn && bought.rngState === rich.rngState);
  check('...and is not offered again', E.getRecipeOffer(bought, bought.enemies.find((e) => e.id === npc.id)!) === null);
  check('Too little water buys nothing', E.performBuyRecipe(poor, npc.id) === poor && E.getRecipeOffer(poor, npc)?.bar === `Needs ${o.price} dr`);
  check('An angry trader offers nothing', E.getRecipeOffer(rich, { ...npc, provoked: true }) === null);

  // 5. Teachers.
  const cook = offers.find((f) => f.o.kind === 'beast_organ')!;
  const healer = offers.find((f) => f.o.kind === 'spore_cap')!;
  const lessonsOf = (f: typeof cook, bonded: boolean) => {
    const sib = { ...f.npc, waterRitualDone: bonded };
    const st: S = { ...f.s, enemies: f.s.enemies.map((e) => (e.id === sib.id ? sib : e)), factionRep: { ...f.s.factionRep, [sib.faction]: 300 } };
    return { st, sib, recipes: E.getLessonsFrom(st, sib).filter((l) => l.kind === 'recipe'), all: E.getLessonsFrom(st, sib) };
  };
  const c = lessonsOf(cook, true);
  check('A water-sib who cooks teaches the Stew and the Glaze', c.recipes.map((l) => l.id).sort().join() === 'beast_organ,love_resin', c.recipes.map((l) => `${l.name} ${l.price}`).join(', '));
  check('One who heals teaches the Broth', lessonsOf(healer, true).recipes.map((l) => l.id).join() === 'spore_cap');
  check('A stranger teaches neither', lessonsOf(cook, false).recipes.length === 0);
  check('Lessons still fit the card', c.all.length <= 9, `${c.all.length}`);
  const l = c.recipes[0];
  const taught = E.performRitualLearnRecipe(c.st, c.sib.id, l.id as Kind);
  check('A recipe lesson costs standing, not water', E.knowsRecipe(taught, l.id as Kind) && taught.factionRep[c.sib.faction] === 300 - l.price && taught.player.waterDrams === c.st.player.waterDrams);
  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload({ ...taught, nectarVaults: ['1,2,3'] }).payload)))!;
  check('Recipes and opened vaults survive a save', E.knowsRecipe(back, l.id as Kind) && back.nectarVaults?.[0] === '1,2,3');
}

// 6. The fire: nothing without the recipe, and what each dish does with it.
{
  const carry = (k: Kind, known: boolean, patch: Partial<E.TobActor> = {}): { s: S; id: string } => {
    const s0: S = { ...base, knownRecipes: known ? [k] : [] };
    const it = E.createExoticItem(s0, k);
    return { s: withP(s0, { inventory: [...s0.player.inventory, it], ...patch }), id: it.id };
  };
  for (const k of E.EXOTIC_KINDS) {
    const { s, id } = carry(k, false);
    const r = E.performCookExoticMeal(s, id);
    const raw = E.performUseOrEquipItem(s, id);
    const name = E.EXOTIC_COOK_DEFS[k].name;
    check(`${E.EXOTIC_INGREDIENTS[k].item}: without the recipe the fire takes nothing and names nothing`, held(r, k) === 1 && r.turn === s.turn && r.player.waterDrams === s.player.waterDrams && said(r, /could become something/) && !r.logs.some((l) => l.text.includes(name)) && !`${E.EXOTIC_INGREDIENTS[k].hint}${E.EXOTIC_INGREDIENTS[k].description}`.includes(name));
    check('...and using it raw wastes neither it nor a turn', held(raw, k) === 1 && raw.turn === s.turn);
  }
  const stew = carry('beast_organ', true, { hp: 10, maxHp: 60, bleedTurns: 9, poisonTurns: 9 });
  const ate = E.performCookExoticMeal(stew.s, stew.id);
  check('Heart-Stew: 25 HP, no bleeding, no poison', ate.player.hp >= 35 && ate.player.bleedTurns === 0 && ate.player.poisonTurns === 0 && held(ate, 'beast_organ') === 0, `${ate.player.hp}`);

  const ill = carry('spore_cap', true, {
    glotrot: true, glowcrust: true, hp: 10,
    conditions: [{ id: 'glotrot', stage: 'active', startedTurn: 1 }, { id: 'glowcrust', stage: 'active', startedTurn: 1 }, { id: 'ash_lung', stage: 'active', startedTurn: 1 }, { id: 'salt_palsy', stage: 'active', startedTurn: 1 }],
  });
  const well = E.performCookExoticMeal(ill.s, ill.id).player;
  check('Mycelial Broth cures all four diseases', !well.glotrot && !well.glowcrust && (well.conditions ?? []).length === 0);
  const old = carry('spore_cap', true, { glotrot: true, glowcrust: true, conditions: [] });
  const oldWell = E.performCookExoticMeal(old.s, old.id).player;
  check('...caught the old way too', !oldWell.glotrot && !oldWell.glowcrust);
  const cures = (s: S): string => getEffectRows(s, 'k').filter((r) => ['glotrot', 'glowcrust', 'ash_lung', 'salt_palsy'].includes(r.key)).map((r) => r.cure ?? '').join('|');
  check('The Afflictions tab names the Broth only to a cook who knows it', (cures(ill.s).match(/Mycelial Broth/g) ?? []).length === 4 && !/Mycelial Broth/.test(cures({ ...ill.s, knownRecipes: [] })));

  const glaze = carry('love_resin', true, { mutations: ['beguiling'] as E.MutationId[], mutationRanks: { beguiling: 1 }, abilities: [{ id: 'beguiling', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }] as E.TobActor['abilities'] });
  const sweet = E.performCookExoticMeal(glaze.s, glaze.id);
  check('Pheromone Glaze: +4 Ego', E.getActorEffectiveEgo(sweet.player) === E.getActorEffectiveEgo(glaze.s.player) + 4);
  check('...said on the chip, Beguile and all', getEffectRows(sweet, 'k').some((r) => r.key === 'ego' && r.effect.includes(`+${E.GLAZE_BEGUILE_BONUS} to every Beguile`)));
  const { x: px, y: py } = base.player;
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => base.tiles[(py + dy) * w + px + dx].kind === 'floor')!;
  const tpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Red Stray')!;
  const wins = (from: S, patch: Partial<E.TobActor>): number => {
    let won = 0;
    for (let n = 0; n < 200; n++) {
      const s0: S = { ...from, rngState: (n * 7919 + 13) >>> 0, visible: from.visible.map(() => 1) as Uint8Array, nextId: 9000 };
      const foe = { ...E.buildTemplateEnemy(s0, tpl, px + spot[0], py + spot[1], 0), attrs: { ...s0.player.attrs, wil: 16 }, level: 5 };
      const r = E.performUseAbility({ ...withP(s0, patch), rngState: (n * 7919 + 13) >>> 0, enemies: [foe] }, 'beguiling', foe.x, foe.y);
      if (r.enemies.some((e) => e.beguiled)) won++;
    }
    return won;
  };
  const bare = wins(glaze.s, {});
  const egoOnly = wins(sweet, { tempBeguileTurns: 0 });
  const full = wins(sweet, {});
  check('...and Beguile really lands more often, beyond the Ego', full > egoOnly && egoOnly >= bare, `bare ${bare}, Ego ${egoOnly}, Glaze ${full} of 200`);
  const spent = carry('love_resin', true);
  let later = E.performCookExoticMeal(spent.s, spent.id);
  for (let i = 0; i < E.GLAZE_TURNS + 2; i++) later = E.performWait({ ...later, enemies: [], player: { ...later.player, thirst: 0 } });
  check(`...and it wears off after ${E.GLAZE_TURNS} turns`, (later.player.tempBeguileTurns ?? 0) === 0 && (later.player.tempEgoBonus ?? 0) === 0);

  const gold = carry('nectar_drop', true);
  const g = E.performCookExoticMeal(gold.s, gold.id).player;
  check('Nectar changes the body for good', g.maxHp > gold.s.player.maxHp);
}

console.log(`\nCooking: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
