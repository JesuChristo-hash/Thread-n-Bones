/**
 * Step 2: The Companion & the One Good Ending checks (Tally-00, retreat vs loyalty death,
 * ward-unbinding cadence, and the unmarked quiet ending).
 * Run: npx tsx scripts/check-tob-companion-arc.ts
 */
import * as E from '../src/utils/tobEngine';
import { TALLY_REPAIR_TURNS } from '../src/utils/tob/tobCompanionArc';

let passed = 0;
let failed = 0;
function check(label: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`ok   ${label}`);
  } else {
    failed++;
    console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`);
  }
}

/** The dry wells, arrived at on foot, with whatever standing is asked for and Tally-00 within reach. */
function atWells(seed: string, robots: number, build: Partial<E.CharacterBuildConfig> = {}): E.TobGameState {
  const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay', ...build });
  const wells = s0.overworld.find((t) => t.landmarkId === E.TALLY_LANDMARK)!;
  const s = E.performEnterZone({ ...E.performExitToOverworld({ ...s0, enemies: [] }), owX: wells.x, owY: wells.y, factionRep: { ...s0.factionRep, robots } });
  return beside(s, (e) => E.isTallyActor(e));
}
/** The same moment, with everyone else gone and one actor moved to the pilgrim's side. */
function beside(s: E.TobGameState, who: (e: E.TobActor) => boolean, keep: (e: E.TobActor) => boolean = () => false): E.TobGameState {
  const { w } = E.getMapDims(s);
  const p = s.player;
  const kept = s.enemies.filter((e) => who(e) || keep(e));
  const spot = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: p.x + dx, y: p.y + dy }))).find(
    (c) => (c.x !== p.x || c.y !== p.y) && E.isWalkableTile(s.tiles[c.y * w + c.x]?.kind) && !kept.some((e) => !who(e) && e.x === c.x && e.y === c.y)
  )!;
  return { ...s, enemies: kept.map((e) => (who(e) ? { ...e, ...spot } : e)) };
}
const tallyOf = (s: E.TobGameState) => s.enemies.find((e) => E.isTallyActor(e));
const reckonerOf = (s: E.TobGameState) => s.enemies.find((e) => E.isReckoner(e));
/** A shrine at the pilgrim's elbow. */
function atShrine(s: E.TobGameState): E.TobGameState {
  const { w } = E.getMapDims(s);
  const p = s.player;
  const spot = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => (p.y + dy) * w + p.x + dx).find((i) => E.isWalkableTile(s.tiles[i].kind) && !s.enemies.some((e) => e.y * w + e.x === i))!;
  return { ...s, tiles: s.tiles.map((t, i) => (i === spot ? { ...t, kind: 'shrine' as const } : t)) };
}
/** Down a stair into a stratum of open ground, Tally-00 along. */
function descend(s: E.TobGameState, depth: number, at?: { x: number; y: number }): E.TobGameState {
  E.bindStateMap(s);
  const { w } = E.getMapDims(s);
  const here = s.player.y * w + s.player.x;
  const wild = at ?? s.overworld.find((t) => t.biome !== 'settlement' && !t.landmarkId && !t.visited)!;
  return E.performStairs({ ...s, owX: wild.x, owY: wild.y, depth: depth - 1, tiles: s.tiles.map((t, i) => (i === here ? { ...t, kind: 'stairs_down' as const, feature: undefined } : t)) }, 'down');
}

// 1. Met at the dry wells, and joined only once the machines do not hunt the pilgrim
{
  const hunted = atWells('COMP-RECRUIT', -10);
  const met = tallyOf(hunted);
  check('Tally-00 stands at the dry wells, at peace and nobody\'s', Boolean(met) && !met!.isFollower && !E.isHostileToPlayer(hunted, met!) && !hunted.companionArc);
  const refused = E.performBefriendTally(hunted);
  check('It refuses while the machines hunt the pilgrim', !refused.companionArc?.recruited && !tallyOf(refused)!.isFollower && refused.turn === hunted.turn);
  const afar = { ...hunted, factionRep: { ...hunted.factionRep, robots: 0 }, enemies: [{ ...met!, x: met!.x > 30 ? met!.x - 20 : met!.x + 20 }] };
  check('It is asked at its side, not from across the map', E.performBefriendTally(afar) === afar);

  const highRep: E.TobGameState = { ...hunted, factionRep: { ...hunted.factionRep, robots: E.TALLY_MIN_ROBOT_REP } };
  const joined = E.performBefriendTally(highRep);
  const tally = tallyOf(joined);
  check(
    'At 0 standing it comes along, with a line in the journal',
    E.TALLY_MIN_ROBOT_REP === 0 && Boolean(tally?.isFollower) && joined.companionArc?.stage === 'errand_1' && joined.companionArc.recruited && joined.quests.some((q) => q.kind === 'tally' && !q.completed)
  );
  const talked = E.performMoveOrAttack(highRep, met!.x - highRep.player.x, met!.y - highRep.player.y);
  check('Bumping it opens its card', talked.activeTalkNpcId === met!.id);
  const away = E.performEnterZone({ ...E.performExitToOverworld({ ...hunted, enemies: [] }), owX: hunted.owX, owY: hunted.owY });
  check('Gone from cached ground, it is at its dial again on the next arrival, once', away.enemies.filter((e) => E.isTallyActor(e)).length === 1);

  const fugitive = atWells('COMP-FUGITIVE', -250, { fugitive: true });
  check('A Fugitive is off the ledger too: no standing asked', E.getTallyRefusal(fugitive) === null && Boolean(E.performBefriendTally(fugitive).companionArc?.recruited));

  // 2. Immune to beguiling, domination, and Cloning Draught
  const px = joined.player.x;
  const py = joined.player.y;
  const tPos = { ...tally!, x: px + 1, y: py };
  const psychic: E.TobGameState = {
    ...joined,
    enemies: [tPos],
    player: {
      ...joined.player,
      attrs: { ...joined.player.attrs, ego: 30 },
      mutations: ['beguiling', 'domination'],
      mutationRanks: { beguiling: 10, domination: 10 },
      abilities: [
        { id: 'beguiling', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
        { id: 'domination', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
      ],
      inventory: [
        ...joined.player.inventory,
        {
          id: 'cd-tally',
          name: 'Glass Phial',
          kind: 'waterskin',
          vesselKind: 'glass_phial',
          liquidKind: 'cloning_draught' as any,
          liquidDrams: 1,
          glyph: '!',
          color: '#f472b6',
          weight: 1,
          valueDrams: 195,
          description: '',
        },
      ],
    },
  };
  const begTried = E.performUseAbility(psychic, 'beguiling', px + 1, py);
  const domTried = E.performUseAbility(psychic, 'domination', px + 1, py);
  const cloneTried = E.performSplashLiquid(psychic, 'cd-tally', px + 1, py);
  check(
    'Tally-00 cannot be beguiled, dominated, or cloned',
    !domTried.domination &&
      begTried.enemies.every((e) => !e.beguiled) &&
      !cloneTried.enemies.some((e) => e.name.startsWith('Clone of '))
  );

  // 3. Retreat outside loyalty quest
  const retreatedState: E.TobGameState = { ...joined, enemies: [tPos] };
  const retreated = E.handleTallyDefeat(retreatedState, tPos);
  check(
    'Outside loyalty climax, Tally-00 retreats instead of dying permanently',
    retreated && retreatedState.companionArc?.retreated === true && retreatedState.companionArc.stage !== 'died'
  );
}

// 4. The errands and the reckoning
let loyal: E.TobGameState;
{
  const start = E.performBefriendTally(atWells('COMP-LOYALTY', 0));
  check('Nothing is read where there is nothing true', E.performWait({ ...start, enemies: start.enemies.filter((e) => E.isTallyActor(e)) }).companionArc?.stage === 'errand_1');
  const read = E.performWait(atShrine(start));
  check('Beside any shrine, with Tally-00 near, the reading is taken', read.companionArc?.stage === 'errand_2' && E.hasTallyReading(read));
  const lonely = atShrine(start);
  const { w } = E.getMapDims(lonely);
  const farOff = lonely.tiles.findIndex((t, i) => E.isWalkableTile(t.kind) && Math.abs((i % w) - lonely.player.x) > 15);
  check('...and not while it stands across the map', E.performWait({ ...lonely, enemies: lonely.enemies.map((e) => ({ ...e, x: farOff % w, y: Math.floor(farOff / w), holdZone: lonely.zoneName })) }).companionArc?.stage === 'errand_1');

  const bed: E.TobGameState = { ...read, enemies: read.enemies.filter((e) => E.isTallyActor(e)) };
  const shallow = descend(bed, 1);
  check('No Auditor in the first stratum', !reckonerOf(shallow) && shallow.depth === 1);
  const deep = descend(bed, 2);
  const r = reckonerOf(deep);
  check('One waits in the first middle stratum never walked', Boolean(r) && Boolean(deep.companionArc?.reckonerAt), `depth ${deep.depth}`);
  const alone = descend({ ...bed, enemies: [], companionArc: { ...bed.companionArc!, retreated: true, retreatedAt: bed.turn } }, 2);
  check('...but not while Tally-00 is away', !reckonerOf(alone));
  check('Placing it moves no ground and no roll of the run\'s own', deep.rngState === alone.rngState && deep.tiles.length === alone.tiles.length && deep.tiles.every((t, i) => t.kind === alone.tiles[i].kind), `${deep.rngState} ${alone.rngState}`);
  const spire = bed.overworld.find((t) => t.landmarkId === 'spindle_spire')!;
  check('Never under a landmark', !reckonerOf(descend(bed, 2, spire)));

  loyal = E.performWait(beside(deep, (e) => E.isReckoner(e), (e) => E.isTallyActor(e)));
  check('It keeps the peace until answered', loyal.companionArc?.stage === 'loyalty' && !E.isHostileToPlayer(loyal, reckonerOf(loyal)!) && reckonerOf(E.performWait(E.performWait(loyal)))!.hp === reckonerOf(loyal)!.maxHp);
}
{
  loyal = beside(loyal, (e) => E.isReckoner(e), (e) => E.isTallyActor(e));
  const terms = (s: E.TobGameState) => E.getReckoningTerms(s, reckonerOf(s)!);
  const had = loyal.factionRep.robots;
  const byReading = E.performFaceReckoner(loyal, 'reading');
  check('The reading settles it, and is handed over', byReading.companionArc?.outcome === 'reconciled' && !reckonerOf(byReading) && !E.hasTallyReading(byReading) && byReading.factionRep.robots === had + E.RECONCILED_REP.reading);
  const bare = { ...loyal, player: { ...loyal.player, inventory: loyal.player.inventory.filter((i) => i.id !== E.TALLY_READING_ID) } };
  check('...and cannot be stated without it', terms(bare)?.bars.reading !== null && E.performFaceReckoner(bare, 'reading') === bare);
  check('Standing is refused below what it asks, and enough at it', terms(loyal)?.bars.standing !== null && E.performFaceReckoner({ ...loyal, factionRep: { ...loyal.factionRep, robots: E.RECKONER_STANDING } }, 'standing').companionArc?.outcome === 'reconciled');
  let won = 0;
  let angered = 0;
  for (let i = 0; i < 200; i++) {
    const out = E.performFaceReckoner({ ...loyal, rngState: loyal.rngState + i * 7919 }, 'words');
    if (out.companionArc?.outcome === 'reconciled') won++;
    else if (reckonerOf(out)?.provoked && E.getReckoningTerms(out, reckonerOf(out)!) === null) angered++;
  }
  const odds = terms(loyal)!.odds;
  check('Words are believed about as often as the card says, and are stated once', Math.abs(won / 200 - odds) < 0.12 && won + angered === 200, `${won}/200 at ${Math.round(odds * 100)}%`);
  const silver = { ...loyal, player: { ...loyal.player, attrs: { ...loyal.player.attrs, ego: 30 } } };
  check('A better talker has better odds', terms(silver)!.odds > odds);
  const reader: E.TobGameState = { ...loyal, player: { ...loyal.player, attrs: { ...loyal.player.attrs, ego: 6, wil: 30 }, mutations: ['sunder_mind'] } };
  check('A telepath is judged on Will when that is the better', terms(reader)!.by === 'Will', JSON.stringify(terms(reader)));

  const fight = E.performFaceReckoner(loyal, 'refuse');
  check('Refusal draws blood', Boolean(reckonerOf(fight)?.provoked) && E.isHostileToPlayer(fight, reckonerOf(fight)!) && fight.companionArc?.stage === 'loyalty');
  const fell = (s: E.TobGameState, who: (e: E.TobActor) => boolean) => {
    for (let i = 0; i < 8 && s.enemies.some(who); i++) s = E.performWait({ ...s, enemies: s.enemies.map((e) => (who(e) ? { ...e, hp: 1, bleedTurns: 5 } : e)), player: { ...s.player, hp: s.player.maxHp } });
    return s;
  };
  const died = fell(fight, (e) => E.isTallyActor(e));
  check('Tally-00 beaten in that fight is gone for good', died.companionArc?.outcome === 'died' && !died.companionArc.recruited && !tallyOf(died) && died.quests.some((q) => q.kind === 'tally' && q.completed));
  check('...and stands at no dial again', !tallyOf(E.performEnterZone({ ...E.performExitToOverworld({ ...died, depth: 0, enemies: [] }), ...(({ x, y }) => ({ owX: x, owY: y }))(died.overworld.find((t) => t.landmarkId === E.TALLY_LANDMARK)!) })));
  check('The dead teach nothing', !fell(died, (e) => E.isReckoner(e)).player.taughtWardUnbind);

  const grown = fell({ ...fight, enemies: fight.enemies.map((e) => (E.isTallyActor(e) ? { ...e, hp: 5000, maxHp: 5000 } : e)) }, (e) => E.isReckoner(e));
  check('The Auditor beaten with Tally-00 standing: grown, and the pilgrim taught', grown.companionArc?.outcome === 'grown' && Boolean(grown.player.taughtWardUnbind));
  const byOthers = fell({ ...loyal, companionArc: { ...loyal.companionArc! } }, (e) => E.isReckoner(e));
  check('An Auditor that dies of something else settles nothing: another is sent', byOthers.companionArc?.stage === 'errand_2' && !byOthers.companionArc.reckonerAt && !byOthers.player.taughtWardUnbind);

  // 5. Cistern-Mind ward never closes when taughtWardUnbind is true
  const mind: E.TobActor = {
    ...grown.enemies[0],
    id: 'boss-cistern',
    name: 'The Cistern-Mind',
    isBoss: true,
    bossId: 'cistern_mind',
    forceBubbleTurns: 3,
    x: grown.player.x + 2,
    y: grown.player.y,
    hp: 400,
    maxHp: 400,
    attrs: { str: 20, agi: 12, tou: 20, int: 20, wil: 20, ego: 18 },
    baseAV: 14,
    baseDV: 4,
    quickness: 100,
    level: 16,
    xp: 0,
    xpReward: 500,
    glyph: 'M',
    color: '#22d3ee',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: [],
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    aiState: 'hunting',
    lastSeenPlayer: null,
    isPlayer: false,
    isFollower: false,
    faction: 'robots',
    naturalWeapon: { name: 'arc', diceCount: 1, diceSides: 8, basePV: 6, maxPV: 10 },
  };
  const wardCheckState: E.TobGameState = {
    ...grown,
    turn: 14, // MIND_WARD_PERIOD
    enemies: [mind],
    sump: {
      chimeAt: 1,
      seals: { cordon: true, plug: true, name: true, gate: true },
      mindSilenced: undefined,
    } as any,
  };
  const afterMindTurn = E.performWait(wardCheckState);
  const mindAfter = afterMindTurn.enemies.find((e) => e.id === 'boss-cistern')!;
  check('taughtWardUnbind strips and blocks Cistern-Mind ward', (mindAfter.forceBubbleTurns ?? 0) === 0);

  // 6. Quiet ending ('amend'): refused if broken, allowed if override + grown, unmarked prose
  const brokenSump: E.TobGameState = {
    ...grown,
    sump: { chimeAt: 1, seals: { cordon: true, plug: true, name: true, gate: true }, mindSilenced: 'broken' } as any,
  };
  check('Quiet ending refused when Cistern-Mind was killed (broken)', E.getVerdictRefusal(brokenSump, 'amend') !== null);

  const overrideSump: E.TobGameState = {
    ...grown,
    sump: { chimeAt: 1, seals: { cordon: true, plug: true, name: true, gate: true }, mindSilenced: 'override' } as any,
  };
  check('Quiet ending allowed when Tally-00 is grown and Mind was overridden', E.getVerdictRefusal(overrideSump, 'amend') === null);

  const amended = E.performResolveVerdict(overrideSump, 'amend');
  check(
    'Quiet ending resolves to amend with unmarked prose (never says "good ending")',
    amended.sump?.verdict === 'amend' &&
      !E.QUIET_ENDING_SUMMARY.toLowerCase().includes('good ending') &&
      E.QUIET_ENDING_CONSEQUENCES.every((c) => !c.toLowerCase().includes('good ending'))
  );
}

// 7. A defeat outside the reckoning: gear left behind, repairs, and back at the first arrival after them
{
  const joined = E.performBefriendTally(atWells('COMP-RETURN', 0));
  const gift = { ...joined.player.inventory[0], id: 'tally-gift' };
  const fall = (from: E.TobGameState): E.TobGameState => {
    let s: E.TobGameState = { ...from, enemies: from.enemies.map((e) => (E.isTallyActor(e) ? { ...e, hp: 1, bleedTurns: 5, inventory: [gift] } : e)) };
    for (let i = 0; i < 8 && s.enemies.some((e) => E.isTallyActor(e)); i++) s = E.performWait(s);
    return s;
  };
  const beaten = fall(joined);
  check('A beaten Tally-00 leaves for repairs and drops what it carried', Boolean(beaten.companionArc?.retreated) && beaten.groundItems.some((i) => i.id === gift.id));

  const arrive = (s: E.TobGameState) => E.performEnterHere(E.performExitToOverworld(s));
  const early = arrive(beaten);
  check('It does not come back before its repairs are done', !early.enemies.some((e) => E.isTallyActor(e)) && Boolean(early.companionArc?.retreated));
  const late = arrive({ ...beaten, turn: beaten.turn + TALLY_REPAIR_TURNS });
  check('It is back at the first arrival after them, once', late.enemies.filter((e) => E.isTallyActor(e)).length === 1 && !late.companionArc?.retreated);
}

// 8. Those taught the cadence have a band that leaves the Mind alone, until it is marked or struck
{
  const base = E.createInitialTobState('COMP-MIND');
  const { w } = E.getMapDims(base);
  const p = base.player;
  const tiles = base.tiles.map((t, i) => (Math.abs((i % w) - p.x) <= 4 && Math.abs(Math.floor(i / w) - p.y) <= 4 ? { ...t, kind: 'floor' as const, feature: undefined, liquid: null } : t)) as E.TileCell[];
  const [a, b] = base.enemies;
  const mate: E.TobActor = { ...a, id: 'mate', x: p.x + 1, y: p.y, isFollower: true, faction: 'player', hp: 4000, maxHp: 4000, isMerchant: false, aiRole: undefined };
  const mind: E.TobActor = { ...b, id: 'boss-cistern', name: 'The Cistern-Mind', bossId: 'cistern_mind', isBoss: true, x: p.x + 2, y: p.y, faction: 'robots', hp: 4000, maxHp: 4000, isMerchant: false, provoked: true, aiRole: undefined };
  const room = (taught: boolean): E.TobGameState => ({ ...base, tiles, enemies: [mate, mind], player: { ...p, hp: 9000, maxHp: 9000, taughtWardUnbind: taught || undefined } });
  const beaten = (s: E.TobGameState) => {
    for (let i = 0; i < 6; i++) s = E.performWait(s);
    return 4000 - (s.enemies.find((e) => e.id === mind.id)?.hp ?? 0);
  };
  const untaught = beaten(room(false));
  check('A band fights the Mind for someone never taught', untaught > 0, `${untaught}`);
  check('Taught, it leaves the Mind alone', beaten(room(true)) === 0);
  check('...until it is marked', beaten(E.performSetTargetLock(room(true), mind.id)) > 0);
  const swing = { ...room(true), enemies: [{ ...mate, x: p.x, y: p.y + 1 }, { ...mind, x: p.x + 1 }] };
  let s: E.TobGameState = swing;
  for (let i = 0; i < 12 && !s.enemies.find((e) => e.id === mind.id)?.struck; i++) s = E.performMoveOrAttack(s, 1, 0, true);
  const after = s.enemies.find((e) => e.id === mind.id)!;
  const later = beaten({ ...s, lockedTargetId: null });
  check('...or struck by the pilgrim', Boolean(after.struck) && later > 4000 - after.hp, `${later} vs ${4000 - after.hp}`);
}

console.log(`\nCompanionArc: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
