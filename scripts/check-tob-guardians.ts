/**
 * Act II's guardians: the stratum leaves them for the pilgrim, each has a heavy blow it marks first, and the
 * words match the numbers.
 * Run: npx tsx scripts/check-tob-guardians.ts
 */
import * as E from '../src/utils/tobEngine';
import { getCreatureLore } from '../src/utils/tob/tobLore';
import { resolveActorSpriteId } from '../src/utils/tob/tobActorSprites';
import { isRustProne } from '../src/utils/tob/tobRust';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

const OX = 'guardian-act2-regulator';
const HOUND = 'guardian-act2-filter-heart';
const NAMES: Record<string, [string, E.FactionId]> = {
  [OX]: ['Oxblood the Rust-Warden (Legendary Caustic Ooze)', 'oozes'],
  [HOUND]: ['Marrowgrin the Chute-Stalker (Legendary Ossuary Hound)', 'undead'],
};

/** An open floor with the pilgrim in the middle and one guardian `gap` tiles east of them. */
function arena(id: string, gap: number, seed = 'GUARD', extra: Partial<E.TobActor> = {}): E.TobGameState {
  let s = E.createInitialTobState(seed);
  if (s.viewMode !== 'local') s = E.performEnterHere(s);
  const { w, h } = E.getMapDims(s);
  const px = Math.floor(w / 2);
  const py = Math.floor(h / 2);
  const floor = s.tiles.find((t) => t.kind === 'floor') ?? s.tiles[0];
  const tiles = s.tiles.map((_, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
    return { ...floor, kind: (edge ? 'wall' : 'floor') as E.TileKind, feature: undefined, liquid: null, container: undefined } as E.TileCell;
  });
  const proto = E.createInitialTobState(seed).player;
  const g: E.TobActor = {
    ...proto, id, name: NAMES[id][0], faction: NAMES[id][1], isPlayer: false, isGuardian: true, isFollower: false, isMerchant: false,
    aiRole: 'melee', x: px + gap, y: py, hp: 900, maxHp: 900, energy: 0, quickness: 100, inventory: [], mutations: [], abilities: [], skills: [],
    aiState: 'hunting', lastSeenPlayer: { x: px, y: py }, baseDV: 0, baseAV: 0, waterDrams: 0, vow: undefined,
    bodyParts: proto.bodyParts.map((b) => ({ ...b, equipped: null })),
    naturalWeapon: { name: 'nothing much', diceCount: 0, diceSides: 1, basePV: -20, maxPV: -20 },
    ...extra,
  };
  s = {
    ...s, tiles, depth: 2, groundItems: [], enemies: [g],
    player: { ...s.player, x: px, y: py, hp: 900, maxHp: 900, mutations: [], bleedTurns: 0, waterDrams: 60, thirst: 0 },
  };
  return s;
}
const foe = (s: E.TobGameState) => s.enemies.find((e) => e.isGuardian)!;
/** Waits until the guardian has marked its ground. */
function untilMarked(s: E.TobGameState, n = 8): E.TobGameState {
  for (let i = 0; i < n && !foe(s).windup; i++) s = E.performWait(s);
  return s;
}
/** Waits until its blow is spent. */
function untilLanded(s: E.TobGameState, n = 8): E.TobGameState {
  for (let i = 0; i < n && foe(s).windup; i++) s = E.performWait(s);
  return s;
}

// ── 1. Left to the pilgrim ───────────────────────────────────────────────────
{
  const s = arena(OX, 2);
  const wild = { ...foe(s), id: 'wild', isGuardian: false, faction: 'beasts' as E.FactionId };
  check('Its kind and the wild are foes', E.areActorsHostile(wild, { ...foe(s), isGuardian: false }, s.factionRep));
  check('...but the wild leaves a guardian to the pilgrim, and it them', !E.areActorsHostile(wild, foe(s), s.factionRep) && !E.areActorsHostile(foe(s), wild, s.factionRep));
  check('...unless it cut them: that is personal', E.areActorsHostile({ ...wild, grudgeId: OX }, foe(s), s.factionRep));
  check('A companion fights it like anyone', E.areActorsHostile({ ...wild, isFollower: true }, foe(s), s.factionRep));
}

// ── 2. The marked blow ───────────────────────────────────────────────────────
for (const [id, gap] of [[OX, 2], [HOUND, 3]] as const) {
  const blow = E.getGuardianBlow(id)!;
  const who = NAMES[id][0].split(' ')[0];
  const marked = untilMarked(arena(id, gap));
  const tel = E.getTelegraphs(marked)[0];
  const { w } = E.getMapDims(marked);
  const at = marked.player.y * w + marked.player.x;
  check(`${who} marks the ground under the pilgrim before it strikes`, tel?.tiles.includes(at) === true, `${tel?.tiles.length} tiles`);
  check('...with the moves its warning promises', tel.movesLeft >= blow.warning, `${tel.movesLeft}`);
  check('...and says so', marked.logs.some((l) => l.text === blow.warnLine));
  check('...drawn on the playfield like any telegraph', E.getTelegraphedTiles(marked).has(at));

  const stood = untilLanded(marked);
  const cost = marked.player.hp - stood.player.hp;
  check('Standing there costs', cost >= blow.least, `-${cost} HP`);
  if (blow.bleed > 0) check('...and bleeds', stood.player.bleedTurns > 0 || stood.logs.some((l) => /bleed/i.test(l.text)));

  const plated = { ...marked, player: { ...marked.player, baseAV: 200 } };
  const p2 = untilLanded(plated);
  check('Armour softens it, never to nothing', plated.player.hp - p2.player.hp >= blow.least && plated.player.hp - p2.player.hp < blow.damage[0], `-${plated.player.hp - p2.player.hp} HP`);

  // Two steps straight away from it, the walk its words ask for.
  let away = marked;
  for (let i = 0; i < blow.warning; i++) away = E.performMoveOrAttack(away, -1, 0);
  check('Two steps are enough to be clear', !marked.enemies[0].windup!.tiles.includes(away.player.y * w + away.player.x) && untilLanded(away).player.hp >= marked.player.hp, `x ${marked.player.x} to ${away.player.x}`);

  const bubble = untilLanded({ ...marked, player: { ...marked.player, forceBubbleTurns: 9 } });
  check('A Force Bubble turns it', bubble.player.hp >= marked.player.hp);

  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(marked).payload)))!;
  check('A save keeps the mark', foe(back).windup?.firesAt === foe(marked).windup?.firesAt && Boolean(back));

  const won = E.performWait({ ...marked, enemies: marked.enemies.map((e) => ({ ...e, isFollower: true, isGuardian: false })) });
  check('Won over mid-swing, it lets the blow go', !won.enemies[0]?.windup);
  check('It cannot begin again at once', (foe(stood).reapCooldown ?? 0) > 0);
}

// ── 3. What each leaves behind ───────────────────────────────────────────────
{
  let rusted = 0;
  const N = 40;
  for (let i = 0; i < N; i++) {
    const m = untilMarked(arena(OX, 2, `GUARD-${i}`));
    const plate: E.TobItem = { id: 'tin', name: 'Iron Plate Harness', kind: 'armor', glyph: '[', color: '#fff', weight: 10, valueDrams: 1, description: '' };
    if (i === 0) check('The test piece can rust', isRustProne(plate));
    const parts = m.player.bodyParts.map((b) => (b.slot === 'body' ? { ...b, equipped: plate } : { ...b, equipped: null }));
    const done = untilLanded({ ...m, player: { ...m.player, bodyParts: parts } });
    if (done.player.bodyParts.some((b) => b.equipped?.rusted)) rusted++;
  }
  const want = E.getGuardianBlow(OX)!.rust;
  check('The red tide rusts metal about as often as it says', Math.abs(rusted / N - want) < 0.25, `${rusted}/${N}, chance ${want}`);

  const m = untilMarked(arena(HOUND, 4));
  const spot = { x: m.player.x, y: m.player.y };
  const away = [0, 1].reduce((s) => E.performMoveOrAttack(s, -1, 0), m);
  const landed = untilLanded(away);
  check('Marrowgrin comes down on its mark, wherever the pilgrim went', Math.max(Math.abs(foe(landed).x - spot.x), Math.abs(foe(landed).y - spot.y)) <= 1, `${foe(landed).x},${foe(landed).y} for ${spot.x},${spot.y}`);
  const pinned = untilLanded({ ...m, enemies: m.enemies.map((e) => ({ ...e, pinnedTurns: 6 })) });
  check('Pinned, it does not leap', pinned.player.hp >= m.player.hp && foe(pinned).x === foe(m).x);
}

// ── 4. As the game sets them down, and what it says of them ──────────────────
{
  const src = E.getGuardianBlow(OX)!;
  check('"Two steps around it" is its reach, and its warning', src.radius === 2 && src.warning === 2 && /two steps around/.test(src.warnLine) && /two steps around/i.test(getCreatureLore(NAMES[OX][0])));
  check('Each has its own line on the Look card', getCreatureLore(NAMES[OX][0]) !== getCreatureLore('Caustic Ooze') && getCreatureLore(NAMES[HOUND][0]) !== getCreatureLore('Ossuary Hound'));
  check('Each is drawn as itself, not as its kind', resolveActorSpriteId({ name: NAMES[OX][0] }) === 'boss_oxblood' && resolveActorSpriteId({ name: NAMES[HOUND][0] }) === 'boss_marrowgrin');
  check('It strikes softer than the Cherub, and harder than nothing', Object.values(E.GUARDIAN_BLOWS).every((b) => b.damage[1] < E.CHERUB_REAP_DAMAGE[0] && b.least > 0));
}

console.log(`\nGuardians: ${passed} checks passed.`);
