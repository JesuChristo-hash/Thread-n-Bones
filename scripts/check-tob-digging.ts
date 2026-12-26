/**
 * Digging: how many blows each wall takes, who can work chrome, and what hears it.
 * Run: npx tsx scripts/check-tob-digging.ts
 */
import * as E from '../src/utils/tobEngine';
import { DIG_NOISE } from '../src/utils/tob/tobStealth';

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
type S = E.TobGameState;
const tpl = (name: string): E.TobItem => {
  const t = E.ITEM_TEMPLATES.find((i) => i.name === name);
  if (!t) throw new Error(`no template ${name}`);
  return { ...t, id: `t-${name}` } as E.TobItem;
};
const HP = { salt: 14, stone: 24, chrome: 48 } as const;
const base = E.createInitialTobState('DIGGING');
const X = 20;
const Y = 20;

/** A long open hall with the pilgrim at (X, Y), a wall to the east and nobody about. */
function hall(material: keyof typeof HP, str: number, tool: string | null): S {
  const { w } = E.getMapDims(base);
  const tiles = base.tiles.map((t) => ({ ...t, kind: 'wall', material: 'stone', liquid: null }) as E.TileCell);
  for (let x = 2; x <= X; x++) tiles[Y * w + x] = { kind: 'floor', liquid: null, glyphVariant: 0 } as E.TileCell;
  tiles[Y * w + X + 1] = { ...tiles[Y * w + X + 1], material, wallHp: HP[material], maxWallHp: HP[material] };
  const parts = base.player.bodyParts.map((bp) => ({ ...bp, equipped: bp.id === 'r_hand' ? (tool ? tpl(tool) : null) : bp.equipped }));
  return { ...base, tiles, enemies: [], player: { ...base.player, x: X, y: Y, hp: 500, maxHp: 500, waterDrams: 50, attrs: { ...base.player.attrs, str }, bodyParts: parts } };
}
const at = (s: S): E.TileCell => s.tiles[Y * E.getMapDims(s).w + X + 1];
/** Blows until the wall is rubble; 99 if it never gives. */
function blows(s: S, burrow = false): number {
  let cur = s;
  for (let i = 1; i <= 60; i++) {
    cur = burrow ? E.performBurrowStep(cur, 1, 0) : E.performMoveOrAttack(cur, 1, 0, true);
    if (at(cur).kind === 'rubble') return i;
  }
  return 99;
}

// ── 1. Blows ─────────────────────────────────────────────────────────────────
const plain = { salt: blows(hall('salt', 14, 'Mining Pickaxe')), stone: blows(hall('stone', 14, 'Mining Pickaxe')) };
check('A plain pickaxe takes 6 to 8 blows on stone', plain.stone >= 6 && plain.stone <= 8, `${plain.stone}`);
check('Salt is softer', plain.salt >= 4 && plain.salt < plain.stone, `${plain.salt}`);
const strong = blows(hall('stone', 20, 'Mining Pickaxe'));
check('A strong arm digs faster, and still not at once', strong < plain.stone && strong >= 5, `${strong}`);
check('Whole chrome turns a plain pick below Strength 20', blows(hall('chrome', 19, 'Mining Pickaxe')) === 99);
const chrome = blows(hall('chrome', 20, 'Mining Pickaxe'));
check('Strength 20 gets through chrome, slowly', chrome >= 10 && chrome <= 14, `${chrome}`);
const vibro = { stone: blows(hall('stone', 14, 'Harmonic Salt-Pick')), chrome: blows(hall('chrome', 14, 'Harmonic Salt-Pick')) };
check('The Harmonic Salt-Pick digs twice as fast and needs no strong arm for chrome', vibro.stone * 2 === plain.stone && vibro.chrome === 8, `${vibro.stone}, ${vibro.chrome}`);
check('Tunnelling (stepping into the gap) takes the same blows as digging', blows(hall('stone', 14, 'Mining Pickaxe'), true) === plain.stone);
check('Bare hands do nothing to whole stone or chrome', blows(hall('stone', 30, null)) === 99 && blows(hall('chrome', 30, null)) === 99);
const claws = hall('stone', 14, null);
claws.player.mutations = [...claws.player.mutations, 'burrowing_claws'];
check('Burrowing Claws take 5 blows on stone, by either way of digging', blows(claws, true) === 5 && blows(claws) === 5, `${blows(claws, true)}, ${blows(claws)}`);
const clawsOnChrome = hall('chrome', 19, null);
clawsOnChrome.player.mutations = [...clawsOnChrome.player.mutations, 'burrowing_claws'];
check('...and do nothing to chrome', blows(clawsOnChrome) === 99);

// ── 2. Noise ─────────────────────────────────────────────────────────────────
function listener(s: S, dist: number, patch: Partial<E.TobActor> = {}): S {
  const src = E.createInitialTobState('DIGGING-FOE').enemies[0] ?? base.player;
  const foe = { ...src, id: 'listener', name: 'Listener', isPlayer: false, isFollower: false, isMerchant: false, isBoss: false, faction: 'beasts', provoked: true, asleep: false, aiState: 'wandering', lastSeenPlayer: undefined, hp: 30, maxHp: 30, x: X - dist, y: Y, energy: -5000, feud: undefined, ...patch } as E.TobActor;
  // Out of sight: only the ear can find the pilgrim.
  return { ...s, enemies: [foe] };
}
const heard = (dist: number, patch?: Partial<E.TobActor>): S => E.performMoveOrAttack(listener(hall('stone', 14, 'Mining Pickaxe'), dist, patch), 1, 0, true);
const near = heard(DIG_NOISE - 1);
check('A hostile in earshot comes hunting', near.enemies[0]?.aiState === 'hunting' && near.logs.some((l) => /heard you digging/.test(l.text)), near.enemies[0]?.aiState);
const far = heard(DIG_NOISE + 5);
check('One beyond it does not', !far.logs.some((l) => /heard you digging/.test(l.text)));
const again = E.performMoveOrAttack(near, 1, 0, true);
check('The warning is not repeated for the same creature', again.logs.filter((l) => /heard you digging/.test(l.text)).length === 1);
const sleeper = heard(DIG_NOISE - 1, { asleep: true, faction: 'merchants', provoked: false });
check('Sleepers wake', sleeper.enemies[0]?.asleep === false);
const refused = E.performMoveOrAttack(listener(hall('chrome', 14, 'Mining Pickaxe'), 5), 1, 0, true);
check('A refused blow makes no noise and costs no time', refused.turn === base.turn && !refused.logs.some((l) => /heard you digging/.test(l.text)));

console.log(`\nDigging: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
