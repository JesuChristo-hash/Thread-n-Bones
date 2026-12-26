/**
 * The Afflictions tab and the chips: every effect has a row, and what its row says is what the rules do.
 * Run: npx tsx scripts/check-tob-afflictions.ts
 */
import * as E from '../src/utils/tobEngine';
import { type EffectRow, describeEffect, getEffectRows } from '../src/components/tob/tobEffectRows';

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
const base: S = { ...E.createInitialTobState('AFFLICTIONS'), enemies: [] };
const withP = (patch: Partial<E.TobActor>, s: S = base): S => ({ ...s, player: { ...s.player, hp: 400, maxHp: 500, temp: 25, waterDrams: 40, ...patch } });
const rows = (s: S): EffectRow[] => getEffectRows(s, 'k');
const row = (s: S, key: string): EffectRow | undefined => rows(s).find((r) => r.key === key);
const cond = (id: E.ConditionId, stage: 'onset' | 'active', startedTurn = base.turn): S => {
  const s = withP({ conditions: [{ id, stage, startedTurn }] });
  E.syncLegacyConditionFlags(s.player);
  return s;
};
/** HP lost over one wait to nothing but the effect: the same body without it is the measure. */
const costOf = (patch: Partial<E.TobActor>): number => E.performWait(withP({})).player.hp - E.performWait(withP(patch)).player.hp;

// ── 1. A healthy pilgrim, and everything at once ─────────────────────────────
check('A healthy pilgrim has nothing in the first two groups', rows(withP({})).every((r) => r.group === 'trait'));
const worst = withP({
  oathbreaker: true, burnTurns: 3, freezeTurns: 2, poisonTurns: 4, bleedTurns: 5, sprintTurns: 6, salveTurns: 4, shadeTurns: 5, phaseTurns: 4,
  forceBubbleTurns: 3, mentalMirrorTurns: 3, tempEgoTurns: 50, tempEgoBonus: 4, thirst: 92, hungerState: 'famished', attrDrain: { str: 2, wil: 1 },
  conditions: (['glotrot', 'glowcrust', 'salt_palsy', 'ash_lung'] as const).map((id) => ({ id, stage: 'active' as const, startedTurn: 1 })),
  glotrot: true, glowcrust: true,
  bodyParts: base.player.bodyParts.map((bp, i) => (i === base.player.bodyParts.length - 1 || bp.slot === 'feet' ? { ...bp, severed: true } : bp)),
}, { ...base, isLost: true, lostTurns: 12 });
const all = rows(worst);
check('Every row has a name and says what it does', all.every((r) => r.name.length > 2 && r.effect.length > 4));
check('Every ailment says how long it lasts and what cures it', all.filter((r) => r.group === 'ailment').every((r) => Boolean(r.lasts) && Boolean(r.cure)), all.filter((r) => r.group === 'ailment' && !(r.lasts && r.cure)).map((r) => r.key).join());
check('No row is listed twice', new Set(all.map((r) => r.key)).size === all.length);
for (const key of ['oath', 'lost', 'burn', 'poison', 'bleed', 'glotrot', 'glowcrust', 'salt_palsy', 'ash_lung', 'drain', 'limb', 'thirst', 'hunger', 'sprint', 'salve', 'shade', 'phased', 'bubble', 'mirror', 'ego']) {
  if (!all.some((r) => r.key === key)) check(`${key} has a row`, false);
}
check('A hover text carries the effect and the cure', /-2 AGI/.test(describeEffect(row(cond('salt_palsy', 'active'), 'salt_palsy')!)) && /Cure: Hearth/.test(describeEffect(row(cond('salt_palsy', 'active'), 'salt_palsy')!)));
const frozen = JSON.stringify(worst, (_, v) => (v instanceof Uint8Array ? Array.from(v) : v));
rows(worst);
check('Reading the list changes nothing', JSON.stringify(worst, (_, v) => (v instanceof Uint8Array ? Array.from(v) : v)) === frozen);

// ── 2. The numbers are the rules' own ────────────────────────────────────────
check('Bleeding costs the 1 HP it says', costOf({ bleedTurns: 5 }) === 1 && /-1 HP a turn/.test(row(withP({ bleedTurns: 5 }), 'bleed')!.effect), `${costOf({ bleedTurns: 5 })}`);
check('...and 2 with Thin Blood', costOf({ bleedTurns: 5, defects: ['thin_blood'] }) === 2 && /-2 HP a turn/.test(row(withP({ bleedTurns: 5, defects: ['thin_blood'] }), 'bleed')!.effect));
check('Poison costs the 2 HP it says', costOf({ poisonTurns: 5 }) === 2 && /-2 HP a turn/.test(row(withP({ poisonTurns: 5 }), 'poison')!.effect), `${costOf({ poisonTurns: 5 })}`);
check('Burning costs the 3 HP it says', costOf({ burnTurns: 3 }) === 3 && /-3 HP a turn/.test(row(withP({ burnTurns: 3 }), 'burn')!.effect), `${costOf({ burnTurns: 3 })}`);
check('Dehydration costs the 1 HP it says', costOf({ thirst: 95, waterDrams: 0 }) === 1 && /-1 HP a turn/.test(row(withP({ thirst: 95 }), 'thirst')!.effect), `${costOf({ thirst: 95, waterDrams: 0 })}`);
const agi = E.getActorEffectiveAgi(withP({}).player);
const tou = E.getActorEffectiveTou(withP({}).player);
check('Salt-Palsy is -2 AGI once active, and nothing in onset', E.getActorEffectiveAgi(cond('salt_palsy', 'active').player) === agi - 2 && E.getActorEffectiveAgi(cond('salt_palsy', 'onset').player) === agi && /Nothing yet/.test(row(cond('salt_palsy', 'onset'), 'salt_palsy')!.effect));
check('Ash-Lung is -2 TOU and 25% more thirst', E.getActorEffectiveTou(cond('ash_lung', 'active').player) === tou - 2 && E.ASH_LUNG_THIRST_MULT === 1.25);
check('Famished is -1 STR and -1 AGI', E.getActorEffectiveAgi(withP({ hungerState: 'famished' }).player) === agi - 1 && E.getActorEffectiveStr(withP({ hungerState: 'famished' }).player) === E.getActorEffectiveStr(withP({}).player) - 1);
const crust = withP({ glowcrust: true });
check('Glowcrust is +1 AV and -1 DV', E.getActorAV(crust.player) - E.getActorAV(withP({}).player) === 1 && E.getActorDV(crust.player) - E.getActorDV(withP({}).player) === -1);
check('Shade Oil is +10 DV', E.getActorDV(withP({ shadeTurns: 3 }).player) - E.getActorDV(withP({}).player) === 10);
check('Sprinting is +100 Move Speed', E.getActorMoveSpeed(withP({ sprintTurns: 3 }).player) - E.getActorMoveSpeed(withP({}).player) === 100);
check('Force Bubble is +2 MA', E.getMentalArmor(withP({ forceBubbleTurns: 3 }).player) - E.getMentalArmor(withP({}).player) === 2);
check('Marrow Drain names each attribute', row(withP({ attrDrain: { str: 2, wil: 1 } }), 'drain')?.effect === '-2 STR, -1 WIL.');
const braced = E.performWait(withP({ freezeTurns: 3 }));
check('After a freeze the row counts the bracing, and there is none before', row(braced, 'braced')?.lasts === `${E.HOLD_GUARD_TURNS} turns` && !row(withP({}), 'braced'), row(braced, 'braced')?.lasts);

// ── 3. Stages ────────────────────────────────────────────────────────────────
const early = row(cond('ash_lung', 'onset', base.turn - 100), 'ash_lung')!;
check('Onset counts down to when it takes hold', early.lasts === 'Onset: it takes hold in 20 turns', early.lasts);
let ripe = cond('ash_lung', 'onset', base.turn - 118);
let waited = 0;
while (E.hasCondition(ripe.player, 'ash_lung', 'onset') && waited < 10) {
  ripe = E.performWait(ripe);
  waited++;
}
check('...and it takes hold when it said it would', waited > 0 && waited <= 3 && row(ripe, 'ash_lung')!.lasts === 'Active until cured', `${waited}`);
check('A disease caught in the wild (the old flag alone) has a row too', Boolean(row(withP({ glotrot: true }), 'glotrot')) && Boolean(row(withP({ glowcrust: true }), 'glowcrust')));
const glowOnset = row(cond('glowcrust', 'onset'), 'glowcrust')!;
check(
  'Glowcrust onset says Nothing yet and promises the Hive standing',
  /Nothing yet/.test(glowOnset.effect) && glowOnset.effect.includes(`+${E.FUNGUS_HIVE_REP} Spore Hive`)
);
let rooted = cond('glowcrust', 'onset', base.turn - 119);
for (let i = 0; i < 3; i++) rooted = E.performWait(rooted);
check(
  'A rooted Glowcrust names its limb and Hive standing',
  /has rooted on your /.test(row(rooted, 'glowcrust')!.effect) &&
    row(rooted, 'glowcrust')!.effect.includes(`+${E.FUNGUS_HIVE_REP} Spore Hive`)
);

// ── 4. The cures it names work ───────────────────────────────────────────────
const draught = E.ITEM_TEMPLATES.find((t) => t.name === 'Corpus Draught')!;
const drunk = E.performUseOrEquipItem({ ...worst, player: { ...worst.player, inventory: [{ ...draught, id: 'draught' } as E.TobItem] } }, 'draught');
const left = rows(drunk).map((r) => r.key);
check('A Corpus Draught cures every disease and poison', !['glotrot', 'glowcrust', 'salt_palsy', 'ash_lung', 'poison'].some((k) => left.includes(k)), left.join());
const doc = { ...E.createInitialTobState('AFFLICTIONS-DOC').enemies.find((e) => e.isMerchant)!, id: 'doc', npcService: 'purgation' as const, faction: 'merchants' as const, waterRitualDone: false, provoked: false };
const sick: S = { ...cond('ash_lung', 'active'), enemies: [doc] };
const purged = E.performNpcService({ ...sick, player: { ...sick.player, bleedTurns: 4, poisonTurns: 4 } }, 'doc');
check('A water-priest’s purge costs 6 drams and clears disease, poison and bleeding', purged.player.waterDrams === 34 && !rows(purged).some((r) => ['ash_lung', 'poison', 'bleed'].includes(r.key)));
const mute: S = { ...withP({ glotrot: true, x: 20, y: 20 }), enemies: [{ ...doc, x: 21, y: 20 }] };
const shown = E.performMoveOrAttack(mute, 1, 0);
check('A water-priest sees Glotrot for themselves and opens their card, as its row says', shown.activeTalkNpcId === 'doc' && /water-priest/.test(row(mute, 'glotrot')!.cure!));
check('...hears nothing else: no errand or contract moves, and no time passes', JSON.stringify(shown.quests) === JSON.stringify(mute.quests) && shown.turn === mute.turn);
const spoken = E.performNpcService(shown, 'doc');
check('...and the purge gives the tongue back for 6 drams', !spoken.player.glotrot && !row(spoken, 'glotrot') && spoken.player.waterDrams === mute.player.waterDrams - 6);
const poor = E.performNpcService({ ...shown, player: { ...shown.player, waterDrams: 5 } }, 'doc');
check('...but not for 5', Boolean(poor.player.glotrot) && poor.player.waterDrams === 5);
const trader: S = { ...mute, enemies: [{ ...doc, name: 'Trader', npcService: undefined, x: 21, y: 20 }] };
const turnedAway = E.performMoveOrAttack(trader, 1, 0);
check('Everyone else still turns the mute away, and says who will not', turnedAway.activeTalkNpcId == null && turnedAway.logs.some((l) => /water-priest/.test(l.text)));
for (const seed of ['MUTE-1', 'MUTE-2', 'MUTE-3']) {
  for (const startLocation of ['oakhaven', 'salt_well', 'spindle_bazaar', 'random_frontier'] as const) {
    const town = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, startingVillage: startLocation });
    if (!town.enemies.some((e) => E.isWaterPriest(e) && !E.isHostileToPlayer(town, e))) check(`${startLocation} (${seed}) has a water-priest`, false);
  }
}


console.log(`\nAfflictions: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
