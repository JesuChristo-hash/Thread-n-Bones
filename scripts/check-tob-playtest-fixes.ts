/**
 * Pre-playtest fixes: the Amphibious thirst rate, when Glimmer hunters come, and what Brine Gills say.
 * Post-playtest fixes: Scrap Junk spares deep-strata gear, the Chrome Pyramid is quiet out of sight, and
 * every Sultan relic exists once (tomb relics only at their tombs), old saves included.
 * Run: npx tsx scripts/check-tob-playtest-fixes.ts
 */
import * as E from '../src/utils/tobEngine';
import { getSeverChance, LIMB_GUARD_TURNS } from '../src/utils/tob/tobCombat';
import { getEdgeCrossingTurns } from '../src/utils/tob/tobTime';
import { GLIMMER_HUNTER_MIN_LEVEL, getGlimmerHunterChance } from '../src/utils/tob/tobMind';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// ── 1. Thirst per turn ──────────────────────────────────────────────────────────
const thirstPerTurn = (defects: E.DefectId[], mutations: E.MutationId[]): number => {
  let s = E.createInitialTobState('THIRST', { ...E.DEFAULT_BUILD, defects, mutations });
  s.player.thirst = 0;
  const from = s.turn;
  for (let i = 0; i < 20; i++) s = E.performWait(s);
  return s.player.thirst / (s.turn - from);
};
const plain = thirstPerTurn([], ['carapace']);
const amphibious = thirstPerTurn(['amphibious'], ['carapace']);
const gilled = thirstPerTurn(['amphibious'], ['brine_gills']);
check('Amphibious thirst builds 50% quicker, as its card says', Math.abs(amphibious / plain - 1.5) < 1e-6, `x${(amphibious / plain).toFixed(3)}`);
check('Brine Gills still slow it by 35%', Math.abs(gilled / amphibious - 0.65) < 1e-6, `x${(gilled / amphibious).toFixed(3)}`);

// ── 2. Glimmer hunters ──────────────────────────────────────────────────────────
check('No hunter below 20 glimmer', getGlimmerHunterChance(19, 30) === 0);
check('No hunter below the level floor', getGlimmerHunterChance(90, GLIMMER_HUNTER_MIN_LEVEL - 1) === 0);
const odds = [6, 7, 8, 9, 10, 30].map((lv) => Math.round(getGlimmerHunterChance(20, lv) * 100));
check('Odds climb from 12% to 48%', odds.join() === '12,21,30,39,48,48', odds.join('/'));

/** Share of fresh first strata under wild ground that hold a hunter, for a high-glimmer esper. */
const huntedShare = (level: number, runs: number): number => {
  const esper = E.CHARACTER_PRESETS.find((p) => p.id === 'mind_scribe')!.build;
  let hunted = 0;
  for (let i = 0; i < runs; i++) {
    let s = E.createInitialTobState(`HUNT-${level}-${i}`, esper);
    s.player.level = level;
    // Step off the home tile: a first errand under the home town keeps hunters away.
    s = { ...s, owX: s.owX + 2, tiles: s.tiles.slice() };
    const at = s.player.y * E.MAP_W + s.player.x;
    s.tiles[at] = { ...s.tiles[at], kind: 'stairs_down' };
    s = E.performStairs(s, 'down');
    if (s.depth !== 1) throw new Error('did not descend');
    if (s.enemies.some((e) => e.name.includes('Glimmer Assassin'))) hunted++;
  }
  return hunted / runs;
};
check('A level 1-5 esper is never hunted', [1, 3, 5].every((lv) => huntedShare(lv, 60) === 0));
const seasoned = huntedShare(10, 150);
check('A level 10 esper still is', seasoned > 0.33 && seasoned < 0.63, `${Math.round(seasoned * 100)}% of strata`);

// ── 3. Brine Gills ──────────────────────────────────────────────────────────────
check('The Brine Gills card mentions brackish water', /brackish/i.test(E.MUTATION_DEFS.brine_gills.summary));

// ── 4. Scrap Junk ───────────────────────────────────────────────────────────────
const tpl = (name: string) => {
  const t = E.ITEM_TEMPLATES.find((x) => x.name === name);
  if (!t) throw new Error(`no template ${name}`);
  return E.createItemFromTemplate(E.createInitialTobState('JUNK'), t, 0, 0);
};
check('A Crysteel Kite is not junk', !E.isScrapJunk(tpl('Crysteel Kite')));
check('Neither is zetachrome', !E.isScrapJunk(tpl('Zetachrome Dagger')));
check('Nor a cheap crysteel blade', !E.isScrapJunk(tpl('Crysteel Dagger')));
check('Anything worth 150 drams is spared', !E.isScrapJunk({ ...tpl('Carbide Plate'), valueDrams: E.SCRAP_JUNK_MAX_VALUE }));
check('Plain carbide still scraps', E.isScrapJunk(tpl('Carbide Plate')));

// ── 5. The Chrome Pyramid out of sight ──────────────────────────────────────────
/** Forcefield lines logged over 120 waits, with a Pyramid walled off in a far corner or three tiles away. */
const pyramidLines = (inView: boolean): number => {
  let s = E.createInitialTobState('PYRAMID-RIG');
  const { w } = E.getMapDims(s);
  const px = inView ? Math.min(w - 2, s.player.x + 3) : 2;
  const py = inView ? s.player.y : 2;
  const tiles = s.tiles.slice();
  if (!inView) {
    if (Math.max(s.player.x, s.player.y) < 8) throw new Error('pilgrim starts inside the rig');
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++)
        tiles[y * w + x] = { ...tiles[y * w + x], kind: x === 0 || y === 0 || x === 5 || y === 5 ? 'wall' : 'floor', feature: undefined, container: undefined } as E.TileCell;
  } else tiles[py * w + px] = { ...tiles[py * w + px], kind: 'floor' } as E.TileCell;
  const pyr = { ...structuredClone(s.enemies[0]), id: 'pyr', name: 'Chrome Pyramid', faction: 'robots', x: px, y: py, hp: 999, maxHp: 999, forceBubbleTurns: 0, stunTurns: 0, aiRole: undefined, isBoss: false, specialCooldown: 99 } as E.TobActor;
  s = { ...s, tiles, enemies: [...s.enemies.filter((e) => e.x !== px || e.y !== py), pyr], player: { ...s.player, hp: 9999, maxHp: 9999 } };
  let lines = 0;
  for (let i = 0; i < 120; i++) {
    const before = s.logs.length;
    s = E.performWait(s);
    lines += s.logs.slice(before).filter((l) => /snaps back online/.test(l.text)).length;
    const p = s.enemies.find((e) => e.id === 'pyr');
    if (p) {
      p.forceBubbleTurns = 0;
      p.hp = 999;
    }
  }
  return lines;
};
check('A walled-off Pyramid never logs its forcefield', pyramidLines(false) === 0);
const seenLines = pyramidLines(true);
check('One in view still does', seenLines > 0, `${seenLines} lines`);

// ── 6. One relic per Sultan ─────────────────────────────────────────────────────
/** Every Sultan relic made while walking strata -1 to -3 under many tiles of one world. */
const relicSweep = (seed: string) => {
  const s0 = E.createInitialTobState(seed);
  const made: Array<{ idx: number; tomb: boolean; atOwnTomb: boolean }> = [];
  let s = s0;
  const tiles = s0.overworld.filter((t) => t.biome !== 'settlement' && t.biome !== 'river');
  for (const t of tiles.filter((_, i) => i % 3 === 0).slice(0, 40)) {
    s = E.performEnterZone({ ...s, viewMode: 'overworld', owX: t.x, owY: t.y, zoneCache: {}, relicsMinted: s.relicsMinted });
    for (let d = 1; d <= 3; d++) {
      const at = s.tiles.findIndex((c) => c.kind === 'stairs_down');
      if (at < 0) break;
      const w = E.getMapDims(s).w;
      const before = new Set(s.groundItems.map((i) => i.id));
      s = E.performStairs({ ...s, player: { ...s.player, x: at % w, y: Math.floor(at / w) } }, 'down');
      for (const it of s.groundItems) {
        if (before.has(it.id) || it.kind !== 'relic' || typeof it.sultanIdx !== 'number') continue;
        const sul = s.sultans[it.sultanIdx];
        const home = sul.historicSiteCoords;
        made.push({ idx: it.sultanIdx, tomb: Boolean(home), atOwnTomb: Boolean(home && home.x === s.owX && home.y === s.owY) });
      }
    }
    s = { ...s, depth: 0 };
  }
  return made;
};
const made = ['RELIC-A', 'RELIC-B', 'RELIC-C'].flatMap((seed) => relicSweep(seed).map((m) => ({ ...m, seed })));
const perSultan = new Map<string, number>();
for (const m of made) perSultan.set(`${m.seed}:${m.idx}`, (perSultan.get(`${m.seed}:${m.idx}`) ?? 0) + 1);
check('Strata still turn up Sultan relics', made.length >= 3, `${made.length} relics over 3 worlds`);
check('No Sultan relic is ever made twice in a run', [...perSultan.values()].every((n) => n === 1), [...perSultan.entries()].filter(([, n]) => n > 1).join(' '));
check('A tomb Sultan\'s relic only ever lies at its own tomb', made.every((m) => !m.tomb || m.atOwnTomb));

// ── 7. Old saves count the relics they already hold ─────────────────────────────
{
  const s = E.createInitialTobState('RELIC-MIGRATE');
  const sul = s.sultans.find((x) => !x.historicSiteCoords) ?? s.sultans[0];
  const relic = { id: 'old-relic', name: sul.relicName, kind: 'relic', glyph: '*', color: '#facc15', valueDrams: 95, description: '', sultanIdx: sul.index } as E.TobItem;
  const old = E.serializeTobPayload({ ...s, player: { ...s.player, inventory: [...s.player.inventory, relic] } }).payload;
  delete (old.state as { relicsMinted?: number[] }).relicsMinted;
  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(old)));
  check('A save from before counts the relic it holds as made', Boolean(back?.relicsMinted?.includes(sul.index)));
  check('So the floor can no longer roll it again', back ? !E.isFloorRelicFree(back, sul) : false);
}

// ── The stratum -5 vault keeps both stairs ─────────────────────────────────────
// It was carved over whatever lay there: about one stratum -5 in five lost its up-stair to the vault's door.
{
  let zones = 0;
  const lost: string[] = [];
  for (const seed of ['VAULT-A', 'VAULT-B', 'BENCH-8']) {
    const s = E.createInitialTobState(seed);
    for (let i = 0; i < s.overworld.length; i += 5) {
      const t = s.overworld[i];
      const owX = i % E.OW_W;
      const owY = Math.floor(i / E.OW_W);
      for (const dims of [undefined, { w: 40, h: 25 }]) {
        const ctx = E.buildZoneGenContext(t, s.sultans, 1, 1);
        const tiles = E.buildBaseTilesForZone(seed, owX, owY, 1, 1, 5, t.biome, ctx, dims);
        zones += 1;
        if (!tiles.some((x) => x.kind === 'stairs_up') || !tiles.some((x) => x.kind === 'stairs_down'))
          lost.push(`${seed} ${owX},${owY}${dims ? ' 40x25' : ''}`);
      }
    }
  }
  check('Every stratum -5 keeps its up- and down-stairs', lost.length === 0, lost.length ? lost.slice(0, 4).join('; ') : `${zones} strata`);
}

// ── Bench fixes: a severed arm takes its hand; no hands, no fists ─────────────────
{
  const s = E.createInitialTobState('ARMLESS', { ...E.DEFAULT_BUILD });
  const sword = E.createItemFromTemplate({ nextId: 900 }, E.ITEM_TEMPLATES.find((t) => t.kind === 'weapon' && /Sword|Blade|Dagger/.test(t.name))!);
  const p = s.player;
  p.bodyParts = p.bodyParts.map((bp) => ({ ...bp, severable: bp.id === 'l_arm', equipped: bp.id === 'l_hand' ? sword : bp.equipped }));
  const items = s.groundItems.length;
  E.attemptDismember(s, s.enemies[0], p);
  const lHand = p.bodyParts.find((bp) => bp.id === 'l_hand')!;
  check('A severed arm takes its hand, and what the hand held falls', p.bodyParts.find((bp) => bp.id === 'l_arm')!.severed && lHand.severed && !lHand.equipped && s.groundItems.some((it) => it.id === sword.id) && s.groundItems.length > items);
  check('...the other hand still fights as a hand', !E.isArmless(p) && !E.getActorWeapons(p).some((w) => /kick|headbutt/.test(w.name)));
  for (const bp of p.bodyParts) if (bp.slot === 'hand' || bp.slot === 'arm') { bp.severed = true; bp.equipped = null; }
  const kicks = E.getActorWeapons(p).map((w) => w.name);
  check('No hands: no fists, a kick instead', !kicks.some((n) => /fist/.test(n)) && kicks.includes('a desperate kick'), kicks.join(', '));
  for (const bp of p.bodyParts) if (bp.slot === 'feet') bp.severed = true;
  check('...and no feet either: the forehead', E.getActorWeapons(p).some((w) => w.name === 'a headbutt'));
  const beast = s.enemies.find((e) => !e.bodyParts.some((bp) => bp.slot === 'hand'));
  check('A beast without hands keeps its own weapon', !beast || !E.isArmless(beast));
}

// ── Act III bot pass: hunters round a pillar, limbs, the Pyramid's shield, hiking, names ─────
{
  /** An open floor with one hunter on it, the pilgrim at (20,20); `walls` are pillars. */
  const arena = (foe: Partial<E.TobActor>, at: { x: number; y: number }, walls: Array<[number, number]> = []): E.TobGameState => {
    const s = E.createInitialTobState('ARENA');
    const { w, h } = E.getMapDims(s);
    s.tiles = s.tiles.map((_, i) => {
      const x = i % w;
      const y = Math.floor(i / w);
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      return { kind: edge ? 'wall' : walls.some(([a, b]) => a === x && b === y) ? 'pillar' : 'floor', liquid: null, glyphVariant: 0 } as E.TileCell;
    });
    const base = E.createInitialTobState('ARENA').enemies[0];
    s.groundItems = [];
    s.player = { ...s.player, x: 20, y: 20, hp: 900, maxHp: 900 };
    s.enemies = [{ ...base, id: 'foe', name: 'Salvage Automaton', faction: 'robots', aiRole: 'melee', isMerchant: false, provoked: true, asleep: false, post: undefined, hp: 400, maxHp: 400, quickness: 100, energy: 0, inventory: [], ...foe, ...at } as E.TobActor];
    return E.performWait(s);
  };
  let s = arena({ aiState: 'hunting', lastSeenPlayer: { x: 20, y: 20 } }, { x: 20, y: 23 }, [[19, 22], [20, 22], [21, 22]]);
  for (let i = 0; i < 8; i++) s = E.performWait(s);
  const foe = s.enemies.find((e) => e.id === 'foe')!;
  check('A hunter walks round pillars that stand between', Math.max(Math.abs(foe.x - 20), Math.abs(foe.y - 20)) === 1, `at ${foe.x},${foe.y}`);
  // Further off than the detour looks: a pillar or a short wall square in the way once held a hunter for good.
  const held: string[] = [];
  for (const far of [7, 8, 9]) {
    for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      for (const half of [0, 1, 2]) {
        const wall = Array.from({ length: half * 2 + 1 }, (_, k): [number, number] => [20 + ox * (far - 1) + oy * (k - half), 20 + oy * (far - 1) + ox * (k - half)]);
        let a = arena({ aiState: 'hunting', lastSeenPlayer: { x: 20, y: 20 } }, { x: 20 + ox * far, y: 20 + oy * far }, wall);
        for (let i = 0; i < 24; i++) a = E.performWait({ ...a, enemies: a.enemies.map((e) => ({ ...e, aiState: 'hunting' as const, lastSeenPlayer: { x: 20, y: 20 } })) });
        const f = a.enemies.find((e) => e.id === 'foe')!;
        if (Math.max(Math.abs(f.x - 20), Math.abs(f.y - 20)) !== 1) held.push(`${far} off by ${ox},${oy}, wall ${wall.length}: ${f.x},${f.y}`);
      }
    }
  }
  // Blinking Tic: never into a pocket sealed in plain stone; out of one, anywhere.
  const tic = (x: number, pocketHasPilgrim: boolean) => {
    const cell = Array.from({ length: 5 }, (_, i) => [22, 18 + i] as [number, number]).concat([[23, 18], [24, 18], [23, 22], [24, 22], [25, 18], [25, 19], [25, 20], [25, 21], [25, 22]]);
    let blinks = 0;
    let crossed = 0;
    let t = arena({ aiState: 'hunting', naturalWeapon: { name: 'fists', diceCount: 1, diceSides: 2, basePV: 30, maxPV: 40 } }, { x: x + 1, y: 20 }, cell);
    t.depth = 1;
    t.tiles[5 * E.getMapDims(t).w + 5].kind = 'stairs_up';
    for (let i = 0; i < 400; i++) {
      t = E.performWait({ ...t, player: { ...t.player, x, y: 20, hp: 900, defects: ['blinking_tic'] as E.TobActor['defects'] }, enemies: t.enemies.map((e) => ({ ...e, x: x + 1, y: 20 })) });
      if (t.player.x === x && t.player.y === 20) continue;
      blinks++;
      const inside = t.player.x > 22 && t.player.x < 25 && t.player.y > 18 && t.player.y < 22;
      if (inside !== pocketHasPilgrim) crossed++;
    }
    return { blinks, crossed };
  };
  const outside = tic(20, false);
  const sealed = tic(23, true);
  check('A Blinking Tic never throws the pilgrim into a sealed pocket', outside.blinks > 20 && outside.crossed === 0, JSON.stringify(outside));
  check('...but can throw them out of one', sealed.crossed > 0, JSON.stringify(sealed));
  check('...and sets out round them from further off, whatever the side', held.length === 0, held.slice(0, 4).join(' | '));

  const on = { onPilgrimSide: true, guarded: false, nanon: false };
  check('A creature severs a pilgrim on one deep wound in ten and one crit in three', getSeverChance({ ...on, crit: false, pens: 2 }) === 0.1 && getSeverChance({ ...on, crit: true, pens: 1 }) === 0.35 && getSeverChance({ ...on, crit: false, pens: 1 }) === 0);
  check("...the pilgrim's own axe severs as it always has", getSeverChance({ crit: true, pens: 1, nanon: false, onPilgrimSide: false, guarded: true }) === 1 && getSeverChance({ crit: false, pens: 2, nanon: false, onPilgrimSide: false, guarded: false }) === 0.35);
  const cut = E.createInitialTobState('GUARD');
  E.attemptDismember(cut, cut.enemies[0], cut.player);
  check('...and no second limb goes while the first is fresh', cut.player.limbGuardUntil === cut.turn + LIMB_GUARD_TURNS && getSeverChance({ ...on, crit: true, pens: 4, guarded: true }) === 0);

  // The forcefield stays down for its recharge every time it drops, and still comes back.
  let p = arena({ name: 'Chrome Pyramid', quickness: 100, forceBubbleTurns: 2 }, { x: 25, y: 20 });
  let down = 0;
  const gaps: number[] = [];
  let told = false;
  for (let i = 0; i < 160; i++) {
    p = E.performWait({ ...p, player: { ...p.player, hp: 900, x: 20, y: 20 } });
    told ||= p.logs.some((l) => /gutters out/.test(l.text));
    if ((p.enemies.find((e) => e.id === 'foe')?.forceBubbleTurns ?? 0) > 0) {
      if (down > 0) gaps.push(down);
      down = 0;
    } else down++;
  }
  check(`A Pyramid's forcefield rests ${E.PYRAMID_SHIELD_REST} turns before it snaps back, and says so`, told && gaps.length >= 5 && Math.min(...gaps) >= E.PYRAMID_SHIELD_REST, `down for ${gaps.join(', ')}`);

  check('Walking a map counts toward the step off its edge', getEdgeCrossingTurns(75, 0) === 75 && getEdgeCrossingTurns(75, 40) === 35 && getEdgeCrossingTurns(75, 64) === 19 && getEdgeCrossingTurns(75, 9999) === 19);
  const hike = (walked: number | undefined) => {
    const h = E.createInitialTobState('HIKE');
    const { w, h: H } = E.getMapDims(h);
    h.enemies = [];
    h.owX = 15;
    h.owY = 12;
    h.player = { ...h.player, x: w - 1, y: Math.floor(H / 2), waterDrams: 20 };
    h.turn = 500;
    h.hikeSince = walked === undefined ? undefined : 500 - walked;
    const out = E.performMoveOrAttack(h, 1, 0);
    return { turns: out.turn - 500, drams: out.player.waterDrams, moved: out.owX === 16, since: out.hikeSince === out.turn };
  };
  const fresh = hike(undefined);
  const walked = hike(200);
  check('...on a real crossing too, and a full walk spares the dram', fresh.moved && walked.moved && fresh.turns > walked.turns * 3 && walked.drams >= fresh.drams + 1 && walked.since, `${fresh.turns} turns against ${walked.turns}`);
  const map = E.performOverworldMove({ ...E.createInitialTobState('HIKE'), viewMode: 'overworld', hikeSince: 1 }, 1, 0);
  check('...and a step on the world map starts the count again', map.hikeSince === undefined);

  const named = E.createInitialTobState('NAMES');
  E.pushLog(named, 'The The Cistern-Mind hits you; you strike the The Cistern-Mind.');
  check('A name with its own article keeps just the one', named.logs[named.logs.length - 1].text === 'The Cistern-Mind hits you; you strike the Cistern-Mind.');
}

// ── A peddler in the only way on (two honest runs were stuck for good in the Spindle Spire) ──
{
  const base = E.createInitialTobState('PEDDLER');
  const { w, h } = E.getMapDims(base);
  const x = Math.floor(w / 2);
  const y = Math.floor(h / 2);
  const wall = { kind: 'wall' as const, liquid: null, glyphVariant: 0 };
  const lane = { kind: 'floor' as const, liquid: null, glyphVariant: 0 };
  // A one-tile lane, west to east, with the stairs at its end.
  const tiles = base.tiles.map((_, i): E.TileCell => (Math.floor(i / w) === y && Math.abs((i % w) - x) <= 3 ? { ...lane } : { ...wall }));
  tiles[y * w + x + 1] = { ...lane, kind: 'stairs_down' };
  const trader = base.enemies.find((e) => e.isMerchant && !E.isWaterPriest(e))!;
  const peddler = { ...structuredClone(trader), id: 'peddler', name: 'Wandering Salt Peddler', x: x + 1, y, post: undefined };
  const under = (patch: Partial<E.TobActor> = {}): E.TobGameState => structuredClone({ ...base, depth: 1, tiles, enemies: [peddler], player: { ...base.player, x, y, ...patch } });

  const met = E.performMoveOrAttack(under(), 1, 0);
  const by = E.performStepPast(met, 'peddler');
  check('A peddler on the stairs underground lets the pilgrim by', met.activeTalkNpcId === 'peddler' && by.player.x === x + 1 && by.enemies[0].x === x && by.activeTalkNpcId === null);
  check('...at no cost to anyone’s regard', JSON.stringify(by.factionRep) === JSON.stringify(met.factionRep) && !by.enemies[0].provoked);
  check('...and the stairs can be taken', E.performStairs(by, 'down').depth === 2);
  const dumb = E.performMoveOrAttack(under({ glotrot: true }), 1, 0);
  check('A mute pilgrim gets by as well', dumb.activeTalkNpcId === 'peddler' && E.performStepPast(dumb, 'peddler').player.x === x + 1);
  const stall = { ...under(), depth: 0, enemies: [{ ...peddler, name: trader.name }] };
  check('A trader at a stall in town still keeps their place', !E.canStepPast(stall, stall.enemies[0]) && E.performStepPast(stall, 'peddler') === stall);
}

console.log(`\nPlaytest fixes: ${passed} checks passed.`);
