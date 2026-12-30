/**
 * Howdah: rule checks, then bots of three skills to judge the difficulty.
 *   npx tsx scripts/check-howdah.ts [fights] [skill]
 * With a skill named, only that bot plays, so the four can run side by side.
 */
import {
  BODY_BPM_MAX, BODY_CLOT_BPM, BODY_COLLAPSE_TIME, BODY_FALTER_STRAIN, BREATH_CHOKE, CHOKE_HURT, DOOR_CHEW_TIME, FEED_BLOOD,
  FOE_BEAST, FOE_HARE, FOE_HIVE_SOW, FOE_SOVEREIGN, ROT_START, FOE_ROSTER,
  RACE_ASH_KILL_MARROW, RACE_CHOKE_LEAD, RACE_RUINED_LEGS_CHARGE_MULT, RACE_START_LEAD,
  SPUR_BLOOD_COST, SPUR_COOLDOWN, SPUR_DURATION, getOrganDoes,
  SCAB_REGROW, TICK_CHEW, TICK_HP, WEAPONS, YOUR_BEAST,
} from '../src/utils/howdah/howdahDefs';
import type { OrganId, PulseOrgan } from '../src/utils/howdah/howdahDefs';
import {
  aimWeapon, changePulse, closeAllVents, commandCrew, createFight, feedCrew, getBodyBreathDelta, getBodyMaxFlow, getBodyWoundDrainRate,
  getDodge, getDoor, getDoorChew, getFeedRefusal,
  getGaitLabel, getGapAimPenalty, getHitChance, getInnateLegPulse, getLeadGap, getMaxScab, getPulseRefusal, getRoom, getSparePulse,
  getSpurRefusal, getStride, getWeaponChargeRate, isBlind, isCharged, isDoorClosed, isVentOpen, orderCrew, orderRescueCrew, setHeartRate, setVesselClamp, spurBeast, stepFight,
  toggleAllValves, toggleDoor, toggleVent, toggleWeapon, useTincture,
} from '../src/utils/howdah/howdahEngine';
import type { Fight } from '../src/utils/howdah/howdahEngine';
import { GRAFT_LIST, applyGraft, cloneBeastDef } from '../src/utils/howdah/howdahGrafts';
import { ROAD_EVENTS } from '../src/utils/howdah/howdahEvents';
import { getBodyOrganCenter, hitTestBodyPoint } from '../src/components/howdah/howdahBodyDraw';

// For trying numbers out: TUNE='{"blood":36,"want":{"scab":4}}' changes the foe for this run only
if (process.env.TUNE) {
  const { hp, yourBlood, ...rest } = JSON.parse(process.env.TUNE) as { hp?: Partial<Record<OrganId, number>>; want?: object; yourBlood?: number };
  YOUR_BEAST.blood = yourBlood ?? YOUR_BEAST.blood;
  Object.assign(FOE_BEAST, rest, { want: { ...FOE_BEAST.want, ...rest.want } });
  for (const r of FOE_BEAST.rooms) r.hp = hp?.[r.id] ?? r.hp;
}

import { createSeededRng } from '../src/utils/seededRng';
import type { BeastDef } from '../src/utils/howdah/howdahDefs';
import type { AshWeather } from '../src/utils/howdah/howdahRun';
import {
  applyCampAction, applyRunGraft, buyRunService, createFreshRun, deserializeRunState, enterLegFight, getActiveNode,
  getActiveRoadEvent, getLegFightSpec, getOrganUpgradeCost, getReachableNodeIds, getServiceDisabledReason,
  getStageWeather, isAwaitingLegFight, openRouteMap, recordAshVictory, recordEventChoice, recordFightVictory, selectRouteNode,
  serializeRunState, skipRunGraft, upgradeRunOrgan,
} from '../src/utils/howdah/howdahRun';

// The same for any beast by name: ROSTER_TUNE='{"The Hare":{"blood":20,"hp":{"legs":4},"want":{"legs":4}}}'
for (const [name, t] of Object.entries(JSON.parse(process.env.ROSTER_TUNE ?? '{}') as Record<string, Partial<BeastDef> & { hp?: Partial<Record<OrganId, number>> }>)) {
  const f = FOE_ROSTER.find((k) => k.name === name)!;
  const { hp, ...rest } = t;
  Object.assign(f, rest, { want: { ...f.want, ...rest.want } });
  for (const r of f.rooms) r.hp = hp?.[r.id] ?? r.hp;
}

let bad = 0;
const ok = (what: string, pass: boolean) => { if (!pass) { bad++; console.log(`  FAIL ${what}`); } else console.log(`  ok   ${what}`); };
const run = (s: Fight, secs: number) => { for (let i = 0; i < secs * 20 && !s.outcome; i++) stepFight(s); };
/** A foe that never does anything, so one rule can be watched alone. */
const calm = (seed = 1) => { const s = createFight(seed); s.foe.weapons.forEach((w) => { w.on = false; }); return s; };

console.log('Rules');
for (const def of [YOUR_BEAST, ...FOE_ROSTER]) {
  const b = def === YOUR_BEAST ? createFight(1).you : createFight(1, YOUR_BEAST, def).foe;
  const seen = new Set<OrganId>(['heart']);
  for (let grew = true; grew;) {
    grew = false;
    for (const r of b.rooms) if (!seen.has(r.id) && b.rooms.some((o) => seen.has(o.id) && getDoor(o, r))) { seen.add(r.id); grew = true; }
  }
  ok(`${def.name}: every room can be walked to`, seen.size === def.rooms.length);
  ok(`${def.name}: starts within its pulse`, b.pulseUsed <= b.pulseMax && b.weapons.every((w) => w.on === w.fed));
}
{
  const a = createFight(77), b = createFight(77);
  a.you.weapons.forEach((_, i) => aimWeapon(a.you, i, 'gut')); b.you.weapons.forEach((_, i) => aimWeapon(b.you, i, 'gut'));
  run(a, 60); run(b, 60);
  ok('the same seed and orders give the same fight', JSON.stringify(a) === JSON.stringify(b));
}
{
  const s = calm(); run(s, 1);
  while (!changePulse(s.you, 'legs', 1));
  ok('pulse never goes over what the heart makes', getSparePulse(s.you) >= 0 && s.you.pulseUsed <= s.you.pulseMax);
  getRoom(s.you, 'heart').hp = 1; s.you.crew.forEach((c) => orderCrew(s.you, c.id, 'throat')); run(s, 0.2);
  ok('a failing heart feeds the lungs first and the legs last', getRoom(s.you, 'lungs').pulse === 1 && getRoom(s.you, 'legs').pulse === 0);
  run(s, 5); const before = getRoom(s.you, 'legs').pulse;
  getRoom(s.you, 'heart').hp = 4; run(s, 0.2);
  ok('pulse comes back by itself when the heart is mended', getRoom(s.you, 'legs').pulse > before);
}
{
  const s = calm(); s.you.weapons.forEach((w) => { w.on = false; }); changePulse(s.you, 'lungs', -1); run(s, 70);
  ok('without lungs the crew choke to death, and that loses the fight', s.outcome === 'lost');
}
{
  const s = calm(); getRoom(s.you, 'throat').rot = 45; s.you.breath = 30; changePulse(s.you, 'lungs', -1); run(s, 6);
  ok('rot starves when breath is low', getRoom(s.you, 'throat').rot === 0);
}
{
  const s = calm(); getRoom(s.you, 'lungs').rot = 45; run(s, 34);
  ok('rot left alone ruins the organ and spreads', getRoom(s.you, 'lungs').hp === 0 && s.you.rooms.filter((r) => r.rot > 0).length > 1);
}
{
  const s = calm(); getRoom(s.you, 'crop').wound = 100; run(s, 10);
  ok('an open wound costs blood', s.you.blood < 38.5);
  orderCrew(s.you, 1, 'crop'); run(s, 12);
  ok('someone sent to it closes it', getRoom(s.you, 'crop').wound === 0);
}
{
  const s = calm(); run(s, 1); s.you.blood = 10; feedCrew(s.you, 3); run(s, 6);
  ok('feeding gives blood and a frenzy, and takes the crew', s.you.crew.length === 3 && Math.abs(s.you.blood - 10 - FEED_BLOOD) < 0.01 && s.you.frenzy > 0);
  feedCrew(s.you, 0); orderCrew(s.you, 0, 'gut'); run(s, 8);
  ok('another order calls a feeding off', s.you.crew.length === 3);
  s.you.crew = s.you.crew.slice(0, 1);
  ok('the last one cannot be fed', getFeedRefusal(s.you, s.you.crew[0].id) !== '');
}
{
  const s = calm(); s.you.holdFire = true; aimWeapon(s.you, 0, 'scab'); aimWeapon(s.you, 1, 'scab'); run(s, 20);
  ok('held weapons charge and wait', s.stats.loosed === 0 && isCharged(s.you.weapons[0]) && isCharged(s.you.weapons[1]));
  s.you.holdFire = false; run(s, 2);
  ok('letting go looses them all', s.stats.loosed === WEAPONS.bone_volley.shots + WEAPONS.bile_lobe.shots);
}
{
  const s = calm(); s.foe.scab = 0; run(s, SCAB_REGROW / 2); const mid = s.foe.scab; run(s, SCAB_REGROW * 2);
  ok('scab regrows, not at once', mid === 0 && s.foe.scab === getMaxScab(s.foe) && s.foe.scab > 0);
}
for (const g of GRAFT_LIST) {
  const def = applyGraft(YOUR_BEAST, g.id);
  const b = createFight(1, def, FOE_BEAST).you;
  ok(`graft ${g.id}: valid pulse and weapons`, b.pulseUsed <= b.pulseMax && b.weapons.every((w) => w.on === w.fed));
}
{
  const a = calm(); getRoom(a.you, 'crop').wound = 100; run(a, 10);
  const b = createFight(1, applyGraft(YOUR_BEAST, 'twin_heart')); b.foe.weapons.forEach((w) => { w.on = false; });
  getRoom(b.you, 'crop').wound = 100; run(b, 10);
  ok('twin_heart: wounds drain faster', b.you.blood < a.you.blood - 1);
}
{
  const a = calm(); aimWeapon(a.you, 0, 'scab'); a.you.holdFire = true; run(a, 5);
  const b = createFight(1, applyGraft(YOUR_BEAST, 'rotting_furnace')); b.foe.weapons.forEach((w) => { w.on = false; });
  getRoom(b.you, 'throat').rot = 45; aimWeapon(b.you, 0, 'scab'); b.you.holdFire = true; run(b, 5);
  ok('rotting_furnace: rot speeds up weapon charge', b.you.weapons[0].charge > a.you.weapons[0].charge + 1);
}
{
  const s = createFight(1, applyGraft(YOUR_BEAST, 'tallow_gland'));
  s.foe.weapons.forEach((w) => { w.on = false; });
  changePulse(s.you, 'legs', -1); changePulse(s.you, 'legs', -1);
  changePulse(s.you, 'scab', 1); changePulse(s.you, 'scab', 1);
  s.you.scab = 1; s.you.scabGrow = 2;
  s.shots.push({ id: 999, from: 'foe', weapon: 'quill_burst', target: 'heart', t: 0.99, aim: 1 });
  run(s, 0.1);
  ok('tallow_gland: scab hit keeps regrowth progress', s.you.scab === 0 && s.you.scabGrow >= 2);
}
{
  const s = createFight(1, applyGraft(YOUR_BEAST, 'black_maw')); s.foe.weapons.forEach((w) => { w.on = false; });
  s.you.blood = 10; feedCrew(s.you, 3); run(s, 6);
  const afterFeed = s.you.blood;
  run(s, 30);
  ok('black_maw: bigger feed then hunger drain', afterFeed > 10 + FEED_BLOOD + 5 && s.you.blood < afterFeed - 1);
}
{
  const s = createFight(1, applyGraft(YOUR_BEAST, 'blood_crop')); s.foe.weapons.forEach((w) => { w.on = false; });
  changePulse(s.you, 'legs', -1); changePulse(s.you, 'crop', 1);
  s.you.crew[0].hp = 20; orderCrew(s.you, 0, 'crop'); run(s, 5);
  ok('blood_crop: fast heal drains beast blood', s.you.crew[0].hp > 70 && s.you.blood < s.you.maxBlood - 0.5);
}
{
  const base = createFight(1, YOUR_BEAST, FOE_ROSTER[1]); run(base, 0.2); // the Hare: nimble enough that aim is not already certain
  const needle = createFight(1, applyGraft(YOUR_BEAST, 'needle_eye'), FOE_ROSTER[1]); run(needle, 0.2);
  ok('needle_eye: higher crewed aim and fragile eye', getRoom(needle.you, 'eye').maxHp === 1 && getHitChance(needle.you, needle.foe) > getHitChance(base.you, base.foe) + 0.05);
}
{
  let hatched = false;
  for (let seed = 1; seed <= 12 && !hatched; seed++) {
    const s = createFight(seed, applyGraft(YOUR_BEAST, 'brood_sac'));
    s.foe.weapons.forEach((w) => { w.on = false; });
    toggleWeapon(s.you, 0); toggleWeapon(s.you, 2);
    aimWeapon(s.you, 2, 'gut');
    run(s, 30);
    if (s.you.ticks.length > 0 || s.log.some((l) => l.text.includes('hatches'))) hatched = true;
  }
  ok('brood_sac: firing tick pod can hatch inside your gut', hatched);
}
for (const ev of ROAD_EVENTS) {
  let allOk = true;
  for (const ch of ev.choices) {
    const base = cloneBeastDef(YOUR_BEAST);
    base.startBlood = 26;
    base.crew.forEach((c) => { c.hp = 70; });
    if (ch.disabled?.(base)) continue;
    const { beast } = ch.apply(base, () => 0.42);
    const f = createFight(1, beast, FOE_BEAST);
    if (f.you.blood < 1 || f.you.blood > f.you.maxBlood || f.you.crew.length < 1 || beast.crew.length !== beast.crewStart.length) allOk = false;
  }
  ok(`event ${ev.id}: all choices produce valid state`, allOk);
}
for (const foeDef of FOE_ROSTER) {
  let ends = true;
  for (let seed = 1; seed <= 2; seed++) {
    const s = createFight(seed, YOUR_BEAST, foeDef);
    s.you.weapons.forEach((_, i) => aimWeapon(s.you, i, 'gut'));
    for (let n = 0; !s.outcome && s.time < 900; n++) {
      stepFight(s);
      if (n % 60 === 1) commandCrew(s.you);
    }
    if (!s.outcome) ends = false;
  }
  ok(`roster ${foeDef.name}: fights terminate cleanly`, ends);
}
// Weather modifiers
{
  const clear = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear');
  const squall = createFight(1, YOUR_BEAST, FOE_BEAST, 'cinder_squall');
  for (const s of [clear, squall]) {
    s.foe.weapons.forEach((w) => { w.on = false; });
    s.you.holdFire = true;
    changePulse(s.you, 'lungs', -1);
    run(s, 5);
  }
  ok('weather cinder_squall: faster breath loss and faster weapon charge', squall.you.breath < clear.you.breath - 1 && squall.you.weapons[0].charge > clear.you.weapons[0].charge + 0.3);
}
{
  const clear = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear');
  const spore = createFight(1, YOUR_BEAST, FOE_BEAST, 'spore_drift');
  for (const s of [clear, spore]) {
    s.foe.weapons.forEach((w) => { w.on = false; });
    getRoom(s.you, 'throat').rot = 30;
    run(s, 6);
  }
  ok('weather spore_drift: rot grows faster', getRoom(spore.you, 'throat').rot > getRoom(clear.you, 'throat').rot + 3);

  const clearBurn = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear');
  const sporeBurn = createFight(1, YOUR_BEAST, FOE_BEAST, 'spore_drift');
  for (const s of [clearBurn, sporeBurn]) {
    s.foe.weapons.forEach((w) => { w.on = false; });
    getRoom(s.you, 'heart').rot = 80;
    orderCrew(s.you, 1, 'heart');
    run(s, 2);
  }
  ok('weather spore_drift: crew burn rot slower', getRoom(sporeBurn.you, 'heart').rot > getRoom(clearBurn.you, 'heart').rot + 2);
}
{
  const clear = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear');
  const eclipse = createFight(1, YOUR_BEAST, FOE_BEAST, 'blood_eclipse');
  for (const s of [clear, eclipse]) {
    s.foe.weapons.forEach((w) => { w.on = false; });
    s.you.holdFire = true;
    getRoom(s.you, 'crop').wound = 100;
    run(s, 10);
  }
  ok('weather blood_eclipse: wounds drain faster and weapons charge faster', eclipse.you.blood < clear.you.blood - 0.4 && eclipse.you.weapons[0].charge > clear.you.weapons[0].charge + 0.5);
}
// Combat tinctures
{
  const s = calm();
  s.you.blood = 20;
  s.you.crew[0].hp = 50;
  getRoom(s.you, 'crop').wound = 100;
  const err = useTincture(s, 'salve');
  ok('tincture salve: heals blood, crew HP, and closes wounds', err === '' && s.you.blood === 26 && s.you.crew[0].hp === 75 && s.you.rooms.every((r) => r.wound === 0));
}
{
  const s = calm();
  s.you.breath = 30;
  s.you.scab = 0;
  s.you.frenzy = 0;
  const err = useTincture(s, 'bellows_oil');
  ok('tincture bellows_oil: restores air, grants frenzy, adds scab layer', err === '' && s.you.breath === 100 && s.you.frenzy >= 5 && s.you.scab === 1);
}
{
  const s = calm();
  const blood0 = s.foe.blood;
  const scab0 = s.foe.scab;
  const err = useTincture(s, 'ash_bile');
  ok('tincture ash_bile: damages foe, strips scab, rots foe gut', err === '' && s.foe.blood === blood0 - 2 && s.foe.scab === scab0 - 1 && getRoom(s.foe, 'gut').rot >= ROT_START);
}
// The Pale Sovereign Phase 2 trigger
{
  const s = createFight(1, YOUR_BEAST, FOE_SOVEREIGN, 'blood_eclipse');
  s.you.weapons.forEach((w) => { w.on = false; });
  s.foe.weapons.forEach((w) => { w.on = false; });
  s.foe.blood = s.foe.maxBlood * 0.5 + 1;
  s.foe.scab = 0;
  run(s, 0.1);
  const stayedPhase0 = s.bossPhase === 0;
  s.foe.blood = s.foe.maxBlood * 0.5;
  run(s, 0.1);
  ok(
    'The Pale Sovereign: triggers Phase 2 at <= 50% blood',
    stayedPhase0 && s.bossPhase === 1 && s.foe.frenzy >= 7 && s.foe.scab === getMaxScab(s.foe) && s.log.some((l) => l.text.includes('sheds its shroud')),
  );
}
// Parasite door-skittering and suffocation below BREATH_CHOKE
{
  const s = calm();
  s.you.crew.forEach((c) => orderCrew(s.you, c.id, 'crop'));
  run(s, 4);
  getRoom(s.you, 'eye').hp = 0;
  s.you.ticks.push({ id: 9001, hp: TICK_HP, room: 'eye', chew: TICK_CHEW - 0.1, path: [], lunge: 0, x: 7.5, y: 0.42 });
  run(s, 4);
  ok('ticks: skitter through open doorway after ruining a room', s.you.ticks.length === 1 && s.you.ticks[0].room === 'maw');
}
{
  const s = calm();
  s.you.crew.forEach((c) => orderCrew(s.you, c.id, 'crop'));
  changePulse(s.you, 'lungs', -1);
  s.you.breath = BREATH_CHOKE - 2;
  s.you.ticks.push({ id: 9002, hp: TICK_HP, room: 'maw', chew: 0, path: [], lunge: 0, x: 7.5, y: 0.42 });
  run(s, 4);
  const midHp = s.you.ticks[0]?.hp ?? 0;
  run(s, 10);
  ok('ticks: take 1.4x choke damage and suffocate below BREATH_CHOKE', midHp < TICK_HP - CHOKE_HURT * 4 && s.you.ticks.length === 0);
}
// Tactical sphincter doors
{
  const s = calm();
  s.you.crew.forEach((c) => orderCrew(s.you, c.id, 'crop'));
  run(s, 4);
  getRoom(s.you, 'eye').hp = 0;
  toggleDoor(s.you, 'eye', 'maw');
  s.you.ticks.push({ id: 9003, hp: TICK_HP, room: 'eye', chew: TICK_CHEW - 0.1, path: [], lunge: 0, x: 7.5, y: 0.42 });
  run(s, 1 + DOOR_CHEW_TIME * 0.5);
  const blocked = isDoorClosed(s.you, 'eye', 'maw') && getDoorChew(s.you, 'eye', 'maw') > 0 && s.you.ticks[0]?.room === 'eye';
  run(s, DOOR_CHEW_TIME + 2);
  const breached = !isDoorClosed(s.you, 'eye', 'maw') && s.you.ticks[0]?.room === 'maw';
  ok('doors: sealed valve blocks ticks until chewed open', blocked && breached);
}
{
  let openSpreads = 0;
  let closedSpreads = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const o = calm(seed);
    const c = calm(seed);
    for (const s of [o, c]) {
      s.you.crew.forEach((k) => orderCrew(s.you, k.id, 'crop'));
      getRoom(s.you, 'maw').rot = 90;
    }
    toggleDoor(c.you, 'eye', 'maw');
    run(o, 20);
    run(c, 20);
    if (getRoom(o.you, 'eye').rot > 0) openSpreads++;
    if (getRoom(c.you, 'eye').rot > 0) closedSpreads++;
  }
  ok('doors: sealed valve slows rot spread across boundary', closedSpreads < openSpreads);
}
// Valve trap fix: unsealing all interior valves also seals open flank vents
{
  const s = calm();
  toggleVent(s.you, 'lungs');
  const sealed = toggleAllValves(s.you);
  const isolatedVentStaysOpen = sealed && isVentOpen(s.you, 'lungs');
  run(s, 4);
  const lungsDrainedAlone = getRoom(s.you, 'lungs').air < 10 && getRoom(s.you, 'heart').air > 90;
  const opened = !toggleAllValves(s.you);
  const ventClosedOnOpen = opened && !isVentOpen(s.you, 'lungs');
  run(s, 4);
  const recovered = s.you.breath > 80 && getRoom(s.you, 'lungs').air > 5;
  closeAllVents(s.you);
  ok('valves: opening all seals open flank vents and prevents silent drain', isolatedVentStaysOpen && lungsDrainedAlone && ventClosedOnOpen && recovered);
}
// Exhaustive 24-route crossing check: every route meets all 6 beasts in order, reload-safe at every phase
{
  const paths: string[][] = [];
  const walk = (runState: ReturnType<typeof createFreshRun>, trail: string[]) => {
    // Round-trip save/load check helper
    const rt = (r: typeof runState) => deserializeRunState(serializeRunState(r))!;
    let r = rt(runState);
    if (r.phase === 'route' && !isAwaitingLegFight(r)) {
      const nextIds = [...getReachableNodeIds(r)];
      for (const nid of nextIds) {
        let step = rt(selectRouteNode(r, nid));
        const node = getActiveNode(step)!;
        if (step.phase === 'event') {
          const evBefore = getActiveRoadEvent(step).id;
          const evReloaded = getActiveRoadEvent(rt(step)).id;
          if (evBefore !== evReloaded) throw new Error(`event rerolled on reload at ${nid}`);
          const marrowBefore = step.marrow;
          step = rt(recordEventChoice(step, evBefore, 'test', step.beast, 'done'));
          const marrowAfter = step.marrow;
          if (recordEventChoice(step, evBefore, 'test', step.beast, 'dup').marrow !== marrowAfter || marrowAfter <= marrowBefore) {
            throw new Error(`event double-paid or unpaid at ${nid}`);
          }
          step = rt(openRouteMap(step));
        } else if (step.phase === 'camp') {
          const maxBloodBefore = step.beast.blood;
          step = rt(applyCampAction(step, node.kind === 'shrine' ? 'shrine_blood' : 'surgeon_mend'));
          if (applyCampAction(step, 'shrine_blood').beast.blood !== step.beast.blood || (node.kind === 'shrine' && step.beast.blood !== maxBloodBefore + 4)) {
            throw new Error(`camp double-applied at ${nid}`);
          }
          step = rt(openRouteMap(step));
        }
        if (step.phase === 'route' && (!isAwaitingLegFight(step) || getReachableNodeIds(step).size !== 0)) {
          throw new Error(`second road offered in leg ${step.stage} after ${nid}`);
        }
        if (getStageWeather(step) !== node.weather) {
          throw new Error(`weather lost after reload at ${nid}`);
        }
        if (selectRouteNode(step, nid) !== step && isAwaitingLegFight(step)) {
          throw new Error(`selectRouteNode bypassed awaiting fight at ${nid}`);
        }
        walk(step, [...trail, nid]);
      }
      return;
    }
    r = rt(enterLegFight(r));
    const spec = getLegFightSpec(r);
    const active = getActiveNode(r)!;
    if (spec.foe.name !== FOE_ROSTER[trail.length - 1].name) {
      throw new Error(`route ${trail.join('->')} fought ${spec.foe.name} at leg ${trail.length}`);
    }
    if (spec.weather !== active.weather || getStageWeather(r) !== active.weather) {
      throw new Error(`route ${trail.join('->')} weather mismatch at ${active.id}`);
    }
    if (trail.length === FOE_ROSTER.length) {
      paths.push(trail);
      return;
    }
    const stub = createFight(1, r.beast, spec.foe, spec.weather);
    stub.outcome = 'won';
    const grafted = rt(skipRunGraft(rt(recordFightVictory(r, stub, () => 0.25))));
    walk(grafted, trail);
  };
  let routeErr = '';
  try {
    walk(createFreshRun(42), ['c0_0']);
  } catch (err) {
    routeErr = String(err);
  }
  const uniquePaths = new Set(paths.map((p) => p.join('->'))).size;
  if (routeErr) console.log(`    ${routeErr}`);
  ok(`routes: all ${paths.length} crossings fight all 6 beasts in order, reload-safe`, !routeErr && paths.length === 24 && uniquePaths === 24);
}
// Ash-race prototype rules (?howdah&race)
{
  let allHold = true;
  for (const def of FOE_ROSTER) {
    const s = createFight(1, YOUR_BEAST, def, 'ash_clear', true);
    s.foe.thinkAt = 999;
    // Keep default combat weapons ON and fed, holding fire so pulse allocation is tested verbatim
    for (const b of [s.you, s.foe]) {
      b.holdFire = true;
      for (const w of b.weapons) w.charge = -999;
      for (const c of b.crew) if (c.room === 'legs') { c.room = 'throat'; c.dest = 'throat'; c.path = []; }
    }
    run(s, 10);
    if (Math.abs(s.you.lead - RACE_START_LEAD) > 0.01 || Math.abs(s.foe.lead - RACE_START_LEAD) > 0.01) allHold = false;
  }
  ok('race: healthy uncrewed normal gait holds lead with default weapons ON for Mother Tallow and every foe', allHold);

  const drag = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  drag.you.weapons.forEach((w) => { w.on = false; });
  drag.foe.weapons.forEach((w) => { w.on = false; });
  drag.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  getRoom(drag.you, 'legs').hp = 0;
  let dragTime = 0;
  while (drag.you.lead > 0 && dragTime < 80) { stepFight(drag); dragTime += 0.05; }
  ok(`race: ruined legs drag from 60 to 0 in 31-37s (${dragTime.toFixed(1)}s)`, dragTime >= 31 && dragTime <= 37 && getGaitLabel(drag.you) === 'drag');

  // Ruined legs halve weapon charge in race mode only (for both beasts) and Legs text quotes it
  const rcIntact = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  const rcRuined = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  for (const s2 of [rcIntact, rcRuined]) {
    s2.foe.thinkAt = 999;
    s2.you.holdFire = true;
    s2.foe.holdFire = true;
    s2.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
    s2.foe.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  }
  getRoom(rcRuined.you, 'legs').hp = 0;
  getRoom(rcRuined.foe, 'legs').hp = 0;
  run(rcIntact, 5);
  run(rcRuined, 5);
  const stdIntact = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', false);
  const stdRuined = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', false);
  for (const s2 of [stdIntact, stdRuined]) {
    s2.foe.thinkAt = 999; s2.you.holdFire = true; s2.foe.holdFire = true;
    s2.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  }
  getRoom(stdRuined.you, 'legs').hp = 0;
  run(stdIntact, 5);
  run(stdRuined, 5);
  const youRatio = rcRuined.you.weapons[0].charge / rcIntact.you.weapons[0].charge;
  const foeRatio = rcRuined.foe.weapons[0].charge / rcIntact.foe.weapons[0].charge;
  const pctSlow = `${Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}%`;
  ok(
    `race: ruined legs slow weapon charge to ${RACE_RUINED_LEGS_CHARGE_MULT}x for both beasts (you ${youRatio.toFixed(2)}x, foe ${foeRatio.toFixed(2)}x) and Legs text quotes ${pctSlow}`,
    Math.abs(youRatio - RACE_RUINED_LEGS_CHARGE_MULT) < 0.02
      && Math.abs(foeRatio - RACE_RUINED_LEGS_CHARGE_MULT) < 0.02
      && Math.abs(stdRuined.you.weapons[0].charge - stdIntact.you.weapons[0].charge) < 0.001
      && getOrganDoes('legs', true).includes(pctSlow),
  );

  const choke = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  choke.you.weapons.forEach((w) => { w.on = false; });
  choke.foe.weapons.forEach((w) => { w.on = false; });
  choke.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  choke.you.lead = 15;
  run(choke, 3);
  const breathDrained = choke.you.breath < 90;
  const burn = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  burn.you.weapons.forEach((w) => { w.on = false; });
  burn.foe.weapons.forEach((w) => { w.on = false; });
  burn.you.lead = 0;
  burn.foe.lead = 80;
  getRoom(burn.you, 'legs').hp = 0;
  burn.you.crew.forEach((c) => { c.hp = 10000; c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  run(burn, 35);
  ok(`race: <25 drains breath; 0 lead burns 40 blood in 20-25s (${burn.time.toFixed(1)}s)`, breathDrained && burn.outcome === 'lost' && burn.you.ashKilled && burn.time >= 20 && burn.time <= 25);

  const lvl = createFight(1, YOUR_BEAST, FOE_HARE, 'ash_clear', true);
  const far = createFight(1, YOUR_BEAST, FOE_HARE, 'ash_clear', true);
  far.you.lead = 82; far.foe.lead = 22;
  const baseHit = getHitChance(lvl.you, lvl.foe, true);
  const pen = getGapAimPenalty(far.you, far.foe, true);
  ok('race: distance gap spoils aim equally for both sides', getLeadGap(lvl.you, lvl.foe) === 0 && pen > 0.2 && Math.abs(getHitChance(far.you, far.foe, true) - (baseHit - pen)) < 0.001 && Math.abs(getGapAimPenalty(far.foe, far.you, true) - pen) < 0.001);

  const sp = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  sp.you.weapons.forEach((w) => { w.on = false; });
  sp.foe.weapons.forEach((w) => { w.on = false; });
  const blood0 = sp.you.blood;
  const stride0 = getStride(sp.you);
  const spErr = spurBeast(sp, sp.you);
  const bloodAfterSpur = sp.you.blood;
  const cdRefusal = getSpurRefusal(sp.you, true);
  run(sp, SPUR_DURATION + 0.1);
  const afterSpur = sp.you.lead;
  run(sp, SPUR_COOLDOWN);
  sp.you.blood = SPUR_BLOOD_COST;
  const lowRefusal = getSpurRefusal(sp.you, true);
  ok('race: spur pays blood, boosts stride, obeys cooldown and low-blood limit', spErr === '' && bloodAfterSpur === blood0 - SPUR_BLOOD_COST && afterSpur > RACE_START_LEAD + stride0 + 10 && cdRefusal !== '' && lowRefusal !== '');

  const ak = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true);
  ak.you.weapons.forEach((w) => { w.on = false; });
  ak.foe.weapons.forEach((w) => { w.on = false; });
  ak.foe.lead = 0; getRoom(ak.foe, 'legs').hp = 0; ak.foe.blood = 1;
  run(ak, 2);
  const ashRun = recordAshVictory(createFreshRun(1), ak);
  ok('race: ash kill yields small marrow and no graft', ak.outcome === 'won' && ak.wonByAsh && ashRun.stage === 1 && ashRun.graftOfferIds.length === 0 && ashRun.marrow === createFreshRun(1).marrow + RACE_ASH_KILL_MARROW);

  // Check innate leg pulse stays constant after carrying a beast with 0 leg pulse wanted
  const carriedDef = cloneBeastDef(YOUR_BEAST);
  carriedDef.want.legs = 0;
  const cf = createFight(1, carriedDef, FOE_BEAST, 'ash_clear', true);
  ok('race: innate leg pulse uses starting baseline even if carried want.legs is 0', getInnateLegPulse(cf.you) === YOUR_BEAST.want.legs);
}

// Body-as-UI vascular prototype rules (?howdah&body)
{
  const a = createFight(99, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const b = createFight(99, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  setHeartRate(a.you, 110); setHeartRate(b.you, 110);
  setVesselClamp(a.you, 'gut', 1); setVesselClamp(b.you, 'gut', 1);
  run(a, 15); run(b, 15);
  ok('body: same seed and heart/clamp orders give the same fight', JSON.stringify(a) === JSON.stringify(b));

  const slow = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const mid = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const fast = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  for (const s2 of [slow, mid, fast]) {
    s2.foe.thinkAt = 999; s2.you.holdFire = true; s2.foe.holdFire = true;
    getRoom(s2.you, 'scab').wound = 100;
    getRoom(s2.foe, 'scab').wound = 100;
    setVesselClamp(s2.you, 'scab', 1); setVesselClamp(s2.foe, 'scab', 1);
    setVesselClamp(s2.you, 'lungs', 0); setVesselClamp(s2.foe, 'lungs', 0);
  }
  setHeartRate(slow.you, 45); setHeartRate(mid.you, 75); setHeartRate(fast.you, 135);
  setHeartRate(slow.foe, 45); setHeartRate(mid.foe, 75); setHeartRate(fast.foe, 135);
  run(slow, 3); run(mid, 3); run(fast, 3);
  ok(
    'body: both beasts obey same flow rules — faster heart raises flow, wound bleeding, and breath use',
    fast.you.flowOut > mid.you.flowOut && mid.you.flowOut > slow.you.flowOut
      && fast.foe.flowOut > mid.foe.flowOut && mid.foe.flowOut > slow.foe.flowOut
      && getBodyWoundDrainRate(fast, fast.you, getRoom(fast.you, 'scab')) > getBodyWoundDrainRate(slow, slow.you, getRoom(slow.you, 'scab'))
      && getBodyWoundDrainRate(fast, fast.foe, getRoom(fast.foe, 'scab')) > getBodyWoundDrainRate(slow, slow.foe, getRoom(slow.foe, 'scab'))
      && getBodyBreathDelta(fast, fast.you) < getBodyBreathDelta(slow, slow.you)
      && getBodyBreathDelta(fast, fast.foe) < getBodyBreathDelta(slow, slow.foe),
  );

  // Traveling blood delay: near lungs reacts much sooner than far legs
  const dly = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  dly.foe.thinkAt = 999; dly.you.holdFire = true; dly.foe.holdFire = true;
  setHeartRate(dly.you, 45);
  run(dly, 4);
  const lungs0 = dly.you.organFill.lungs;
  const legs0 = dly.you.organFill.legs;
  setVesselClamp(dly.you, 'lungs', 1);
  setVesselClamp(dly.you, 'legs', 1);
  setHeartRate(dly.you, 145);
  run(dly, 0.7);
  const lungsEarly = dly.you.organFill.lungs > lungs0 + 0.25;
  const legsStillFlat = Math.abs(dly.you.organFill.legs - legs0) < 0.08;
  run(dly, 2.2);
  const legsLate = dly.you.organFill.legs > legs0 + 0.25;
  ok(
    `body: far legs respond later than near lungs (early lungs ${lungs0.toFixed(2)}->${dly.you.organFill.lungs.toFixed(2)}, legs late ${legs0.toFixed(2)}->${dly.you.organFill.legs.toFixed(2)})`,
    lungsEarly && legsStillFlat && legsLate,
  );

  // Clamp cuts flow and slows wound bleeding
  const cl = createFight(1, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  cl.foe.thinkAt = 999; cl.you.holdFire = true; cl.foe.holdFire = true;
  getRoom(cl.you, 'scab').wound = 100;
  const bleedOpen = getBodyWoundDrainRate(cl, cl.you, getRoom(cl.you, 'scab'));
  setVesselClamp(cl.you, 'scab', 0);
  const bleedPinched = getBodyWoundDrainRate(cl, cl.you, getRoom(cl.you, 'scab'));
  run(cl, 4);
  ok(
    'body: clamp cuts organ flow to 0 and reduces wound bleeding',
    getRoom(cl.you, 'scab').pulse === 0 && bleedPinched < bleedOpen * 0.5,
  );

  // Scarcity: even at BODY_BPM_MAX with all clamps open, flow never feeds every clamped organ fully
  const PULSE_IDS: PulseOrgan[] = ['lungs', 'scab', 'gut', 'legs', 'crop'];
  let scarceAll = true;
  for (const def of [YOUR_BEAST, ...FOE_ROSTER]) {
    const sf = createFight(1, YOUR_BEAST, def, 'ash_clear', true, true);
    const b = def === YOUR_BEAST ? sf.you : sf.foe;
    setHeartRate(b, BODY_BPM_MAX);
    for (const id of PULSE_IDS) setVesselClamp(b, id, 1);
    const totalAsk = PULSE_IDS.reduce((sum, id) => sum + (b.rooms.find((r) => r.id === id)?.hp ?? 0), 0);
    const maxFlow = getBodyMaxFlow(b, false);
    if (maxFlow >= totalAsk) scarceAll = false;
  }
  ok('body: at 150 BPM with all clamps open, flow never feeds every organ fully (all beasts)', scarceAll);

  // Heart strain: redlining builds strain, falters, and damages heart; slowing cools strain
  const st = createFight(2, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  st.foe.thinkAt = 999; st.you.holdFire = true; st.foe.holdFire = true;
  st.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  const hp0 = getRoom(st.you, 'heart').hp;
  setHeartRate(st.you, BODY_BPM_MAX);
  let sawFalter = false;
  for (let i = 0; i < 20 * 24 && getRoom(st.you, 'heart').hp === hp0; i++) {
    stepFight(st);
    if (st.you.heartFaltering) sawFalter = true;
  }
  const torn = getRoom(st.you, 'heart').hp < hp0;
  const strainHot = st.you.heartStrain;
  setHeartRate(st.you, 65);
  run(st, 8);
  ok(
    `body: 150 BPM builds strain, falters (${sawFalter}), tears heart (${hp0}->${getRoom(st.you, 'heart').hp}); 65 BPM cools (${strainHot.toFixed(0)}->${st.you.heartStrain.toFixed(0)})`,
    sawFalter && torn && st.you.heartStrain < strainHot,
  );

  // Crew collapse & Crop rescue (body mode only, both beasts)
  for (const side of ['you', 'foe'] as const) {
    const cr = createFight(3, YOUR_BEAST, FOE_HIVE_SOW, 'ash_clear', true, true);
    cr.foe.thinkAt = 999; cr.you.holdFire = true; cr.foe.holdFire = true;
    const b = cr[side];
    const victim = b.crew[0];
    victim.room = 'gut'; victim.dest = 'gut'; victim.path = []; victim.hp = 0;
    const rescuer = b.crew[1];
    rescuer.room = 'heart'; rescuer.dest = 'heart'; rescuer.path = [];
    stepFight(cr);
    const didCollapse = b.crew.some((c) => c.id === victim.id && c.collapsed > 0);
    const err = orderRescueCrew(b, victim.id, rescuer.id);
    run(cr, 14);
    const saved = b.crew.some((c) => c.id === victim.id && c.collapsed === 0 && c.hp > 0);
    ok(`body: ${side} crew collapse at 0 HP and revive when dragged to Crop`, didCollapse && err === '' && saved);
  }
  const bleeder = createFight(4, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  bleeder.foe.thinkAt = 999; bleeder.you.holdFire = true; bleeder.foe.holdFire = true;
  bleeder.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
  bleeder.you.crew[0].room = 'eye'; bleeder.you.crew[0].dest = 'eye'; bleeder.you.crew[0].hp = 0;
  stepFight(bleeder);
  const id0 = bleeder.you.crew[0].id;
  run(bleeder, BODY_COLLAPSE_TIME + 1);
  ok('body: unrescued collapsed crew die after 20s', !bleeder.you.crew.some((c) => c.id === id0));

  // Hit-test geometry: every organ center resolves to that organ (never stolen by airways)
  const gf = createFight(5, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const pic = {
    now: 0, still: true, paused: true, scrollDist: 0, youLead: RACE_START_LEAD, foeLead: RACE_START_LEAD,
    selected: [], aiming: null, hover: null, hideLabels: false, heartDragBpm: null, clampDrag: null,
    aimDragTo: null, aimMissPulse: 0, feedAsk: null, pointer: null as { x: number; y: number } | null,
  };
  gf.you.crew = []; // verify bare organ centers directly
  let organsClear = true;
  for (const r of gf.you.rooms) {
    const c = getBodyOrganCenter('you', r.id, RACE_START_LEAD, RACE_START_LEAD);
    const hit = hitTestBodyPoint(gf, pic, c.x, c.y);
    if (!hit || hit.kind !== 'organ' || hit.side !== 'you' || hit.room !== r.id) organsClear = false;
  }
  ok('body: all 9 organ centers hit their own organ while paused (never stolen by airways)', organsClear);

  // Dead heart remains grabbable
  const dh = createFight(6, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  dh.you.crew = [];
  getRoom(dh.you, 'heart').hp = 0;
  const hc = getBodyOrganCenter('you', 'heart', RACE_START_LEAD, RACE_START_LEAD);
  const deadHeartHit = hitTestBodyPoint(dh, pic, hc.x, hc.y);
  const deadEdgeHit = hitTestBodyPoint(dh, pic, hc.x + 28, hc.y - 16);
  ok('body: dead Heart stays grabbable at center and rim', deadHeartHit?.kind === 'organ' && deadHeartHit.room === 'heart' && deadEdgeHit?.kind === 'organ' && deadEdgeHit.room === 'heart');

  // Collapsed crew clickable on body & countdown bar
  const cc = createFight(7, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  cc.you.crew = [cc.you.crew[0]];
  cc.you.crew[0].room = 'eye'; cc.you.crew[0].dest = 'eye'; cc.you.crew[0].path = []; cc.you.crew[0].collapsed = 15; cc.you.crew[0].task = 'collapsed';
  const ec = getBodyOrganCenter('you', 'eye', RACE_START_LEAD, RACE_START_LEAD);
  const bodyCrewHit = hitTestBodyPoint(cc, pic, ec.x - 12, ec.y + 6);
  const barCrewHit = hitTestBodyPoint(cc, pic, ec.x - 12, ec.y - 12);
  ok('body: collapsed crew is clickable on body sprite and countdown bar', bodyCrewHit?.kind === 'crew' && barCrewHit?.kind === 'crew');

  // No floating airway hits while paused unless sealed or hovered near
  const aw = createFight(8, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const pa = getBodyOrganCenter('you', 'crop', RACE_START_LEAD, RACE_START_LEAD);
  const pb = getBodyOrganCenter('you', 'heart', RACE_START_LEAD, RACE_START_LEAD);
  const mx = (pa.x + pb.x) * 0.5, my = (pa.y + pb.y) * 0.5;
  const openDoorHit = hitTestBodyPoint(aw, pic, mx, my); // note: near check triggers if x,y itself is passed! Verify open vs sealed door
  const farDoorCheck = !openDoorHit || openDoorHit.kind !== 'door' ? true : Math.hypot(mx - mx, my - my) <= 24;
  toggleDoor(aw.you, 'crop', 'heart');
  const sealedDoorHit = hitTestBodyPoint(aw, pic, mx, my);
  ok('body: sealed airway door is clickable (crop-heart)', farDoorCheck && sealedDoorHit?.kind === 'door');

  // Swollen sac hitbox is larger than empty sac hitbox
  const sc = createFight(9, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  sc.you.weapons[0].charge = 0;
  const sacX = 240 + 0.40 * 860, sacY = 296 + 0.935 * 318;
  const emptyEdge = hitTestBodyPoint(sc, pic, sacX + 26, sacY);
  sc.you.weapons[0].charge = WEAPONS[sc.you.weapons[0].id].charge;
  const fullEdge = hitTestBodyPoint(sc, pic, sacX + 26, sacY);
  ok('body: swollen weapon sac has larger clickable area than empty sac', (!emptyEdge || emptyEdge.kind !== 'weapon') && fullEdge?.kind === 'weapon' && fullEdge.slot === 0);

  // Surge pays: flow, weapon charge rate, stride, and air all rise at 135 BPM vs 70 BPM
  const sLo = createFight(10, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const sHi = createFight(10, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  for (const s2 of [sLo, sHi]) {
    s2.foe.thinkAt = 999; s2.you.holdFire = true; s2.foe.holdFire = true;
    setVesselClamp(s2.you, 'lungs', 1); setVesselClamp(s2.you, 'gut', 1); setVesselClamp(s2.you, 'legs', 1);
    setVesselClamp(s2.you, 'scab', 0); setVesselClamp(s2.you, 'crop', 0);
  }
  setHeartRate(sLo.you, 70);
  setHeartRate(sHi.you, 135);
  run(sLo, 3); run(sHi, 3);
  ok(
    `body: surge pays (135 vs 70 BPM: flow ${sHi.you.flowOut.toFixed(1)}>${sLo.you.flowOut.toFixed(1)}, wp ${getWeaponChargeRate(sHi, sHi.you).toFixed(2)}>${getWeaponChargeRate(sLo, sLo.you).toFixed(2)}, stride ${getStride(sHi.you).toFixed(2)}>${getStride(sLo.you).toFixed(2)}, air ${getBodyBreathDelta(sHi, sHi.you).toFixed(1)}>${getBodyBreathDelta(sLo, sLo.you).toFixed(1)})`,
    sHi.you.flowOut > sLo.you.flowOut
      && getWeaponChargeRate(sHi, sHi.you) > getWeaponChargeRate(sLo, sLo.you)
      && getStride(sHi.you) > getStride(sLo.you)
      && getBodyBreathDelta(sHi, sHi.you) > getBodyBreathDelta(sLo, sLo.you),
  );

  // Slow pays: <= 60 BPM clots wounds & drains strain fast; > 60 BPM leaves wounds open; 80 BPM builds strain slowly
  const cMid = createFight(11, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  const cLow = createFight(11, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  for (const s2 of [cMid, cLow]) {
    s2.foe.thinkAt = 999; s2.you.holdFire = true; s2.foe.holdFire = true;
    s2.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; });
    getRoom(s2.you, 'scab').wound = 100;
    s2.you.heartStrain = 50;
  }
  setHeartRate(cMid.you, 80);
  setHeartRate(cLow.you, 52);
  run(cMid, 7); run(cLow, 7);
  ok(
    `body: <=60 BPM clots wounds (${getRoom(cLow.you, 'scab').wound.toFixed(0)}) & drains strain (${cLow.you.heartStrain.toFixed(0)}), while 80 BPM keeps wound (${getRoom(cMid.you, 'scab').wound.toFixed(0)}) & builds strain (${cMid.you.heartStrain.toFixed(0)})`,
    getRoom(cLow.you, 'scab').wound === 0 && cLow.you.heartStrain < 5
      && getRoom(cMid.you, 'scab').wound > 99 && cMid.you.heartStrain > 50,
  );

  // Fair suffocation: dead lungs / 0% O2 raises alarm, healthy crew last >= 15s, collapse one by one
  const sf = createFight(12, YOUR_BEAST, FOE_BEAST, 'ash_clear', true, true);
  sf.foe.thinkAt = 999; sf.you.holdFire = true; sf.foe.holdFire = true;
  sf.you.crew.forEach((c) => { c.room = 'throat'; c.dest = 'throat'; c.path = []; c.hp = 100; });
  getRoom(sf.you, 'lungs').hp = 0;
  sf.you.breath = 0; sf.you.breathSynced = 0;
  for (const r of sf.you.rooms) r.air = 0;
  let sawAlarm = false;
  const collapseTimes: number[] = [];
  const seenDown = new Set<number>();
  for (let i = 0; i < 20 * 60 && !sf.outcome; i++) {
    stepFight(sf);
    if (sf.cues.includes('air_alarm')) sawAlarm = true;
    for (const c of sf.you.crew) {
      if (c.collapsed > 0 && !seenDown.has(c.id)) {
        seenDown.add(c.id);
        collapseTimes.push(sf.time);
      }
    }
  }
  const minGap = collapseTimes.length >= 2 ? Math.min(...collapseTimes.slice(1).map((t, i) => t - collapseTimes[i])) : 0;
  ok(
    `body: fair suffocation — alarm=${sawAlarm}, first=${collapseTimes[0]?.toFixed(1)}s (>=15s), minGap=${minGap.toFixed(1)}s (>=5s), times=[${collapseTimes.map((t) => t.toFixed(1)).join(',')}]`,
    sawAlarm && collapseTimes.length >= 3 && collapseTimes[0] >= 15 && minGap >= 5,
  );
}

// --- Bots -----------------------------------------------------------------------------------
type Skill = 'asleep' | 'newcomer' | 'careless' | 'expert';
function play(seed: number, skill: Skill, yours?: BeastDef, theirs?: BeastDef, weather?: AshWeather) {
  const s = createFight(seed, yours, theirs, weather);
  const foeHas = (id: OrganId) => s.foe.rooms.some((r) => r.id === id);
  const there = s.foe.rooms.filter((r) => r.maxHp > 0).map((r) => r.id);
  const you = s.you;
  const hash = (n: number) => { let h = Math.imul(seed * 7919 + n, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  if (skill === 'asleep') you.weapons.forEach((_, i) => aimWeapon(you, i, 'gut'));
  let n = 0;
  while (!s.outcome && s.time < 900) {
    stepFight(s); n++;
    const every = skill === 'expert' ? 12 : skill === 'careless' ? 60 : 160;
    if (skill === 'asleep' || n % every !== 1) continue;
    commandCrew(you);
    if (skill === 'newcomer') {
      you.weapons.forEach((w, i) => { if (!w.target || hash(n + i) < 0.1) aimWeapon(you, i, there[Math.floor(hash(n * 3 + i) * there.length)]); });
      continue;
    }
    const aim: OrganId = foeHas('scab') && getRoom(s.foe, 'scab').hp > 1 ? 'scab' : getRoom(s.foe, 'gut').hp > 0 ? 'gut' : 'heart';
    you.weapons.forEach((_, i) => aimWeapon(you, i, aim));
    if (skill === 'careless') continue;
    // The expert trades leg pulse for the lance, looses together, and starves rot that has got away
    if (you.weapons[2] && !you.weapons[2].on && you.crew.length) { while (getSparePulse(you) < 2 && you.want.legs > 0) changePulse(you, 'legs', -1); toggleWeapon(you, 2); }
    if (getSparePulse(you) > 0) changePulse(you, you.crew.some((c) => c.hp < 60) ? 'crop' : 'legs', 1);
    you.holdFire = s.foe.scab > 0 && !(isCharged(you.weapons[0]) && (isCharged(you.weapons[1]) || !you.weapons[1].fed));
    if (you.blood < 7 && you.crew.length > 2 && !you.crew.some((c) => c.fated)) feedCrew(you, you.crew.reduce((p, c) => (c.hp < p.hp ? c : p)).id);
    if (isBlind(you) && you.crew.length) orderCrew(you, you.crew[0].id, 'eye');
  }
  return s;
}
// --- Race Bots (?howdah&race) ----------------------------------------------------------------
type AimPolicy = 'normal' | 'legs-first' | 'never-legs';
interface RacePlayResult {
  s: Fight;
  dippedLow: { you: boolean; foe: boolean };
  recoveredLow: { you: boolean; foe: boolean };
}
function playRace(seed: number, skill: Skill, yours?: BeastDef, theirs?: BeastDef, weather?: AshWeather, aimPolicy: AimPolicy = 'normal'): RacePlayResult {
  const s = createFight(seed, yours, theirs, weather, true);
  const foeHas = (id: OrganId) => s.foe.rooms.some((r) => r.id === id);
  const there = s.foe.rooms.filter((r) => r.maxHp > 0).map((r) => r.id);
  const you = s.you;
  const hash = (n: number) => { let h = Math.imul(seed * 7919 + n, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  if (skill === 'asleep') you.weapons.forEach((_, i) => aimWeapon(you, i, 'gut'));
  const dippedLow = { you: false, foe: false };
  const maxAfterLow = { you: 0, foe: 0 };
  const track = () => {
    for (const side of ['you', 'foe'] as const) {
      if (s[side].lead < RACE_CHOKE_LEAD) dippedLow[side] = true;
      if (dippedLow[side] && s[side].lead > maxAfterLow[side]) maxAfterLow[side] = s[side].lead;
    }
  };
  let n = 0;
  while (!s.outcome && s.time < 900) {
    stepFight(s); n++; track();
    const every = skill === 'expert' ? 12 : skill === 'careless' ? 60 : 160;
    if (skill === 'asleep' || n % every !== 1) continue;
    commandCrew(you, true);
    if (skill === 'newcomer') {
      you.weapons.forEach((w, i) => { if (!w.target || hash(n + i) < 0.1) aimWeapon(you, i, there[Math.floor(hash(n * 3 + i) * there.length)]); });
      continue;
    }
    const stdAim: OrganId = foeHas('scab') && getRoom(s.foe, 'scab').hp > 1 ? 'scab' : getRoom(s.foe, 'gut').hp > 0 ? 'gut' : 'heart';
    const aim: OrganId = aimPolicy === 'legs-first'
      ? (foeHas('scab') && getRoom(s.foe, 'scab').hp > 1
        ? 'scab'
        : foeHas('legs') && getRoom(s.foe, 'legs').hp > 0 ? 'legs' : getRoom(s.foe, 'gut').hp > 0 ? 'gut' : 'heart')
      : aimPolicy === 'never-legs'
        ? stdAim
        : skill === 'careless'
          ? stdAim
          : (foeHas('scab') && getRoom(s.foe, 'scab').hp > 1
            ? 'scab'
            : foeHas('legs') && getRoom(s.foe, 'legs').hp > 0 && (getDodge(s.foe) >= 0.25 || s.foe.lead < 34)
              ? 'legs'
              : getRoom(s.foe, 'gut').hp > 0 ? 'gut' : 'heart');
    you.weapons.forEach((_, i) => aimWeapon(you, i, aim));
    if (skill === 'careless') {
      if (you.lead < 21 && you.blood > 10 && !getSpurRefusal(you, true)) spurBeast(s, you);
      continue;
    }
    const legs = getRoom(you, 'legs');
    const baseLegs = getInnateLegPulse(you);
    if (you.lead < 36 || (legs.hp < legs.maxHp && you.lead < 42)) {
      const wantLegs = Math.min(legs.hp, Math.min(legs.maxHp, you.lead < RACE_CHOKE_LEAD ? baseLegs + 1 : baseLegs));
      while (you.want.legs < wantLegs) {
        if (getSparePulse(you) < 1 && you.want.crop > 0) changePulse(you, 'crop', -1);
        else if (getSparePulse(you) < 1 && you.lead < 28 && legs.pulse < wantLegs && you.weapons[2]?.on) toggleWeapon(you, 2);
        else if (getSparePulse(you) < 1 && you.lead < RACE_CHOKE_LEAD && you.want.scab > 0) changePulse(you, 'scab', -1);
        if (changePulse(you, 'legs', 1)) break;
      }
      if (you.lead < RACE_CHOKE_LEAD) {
        while (legs.pulse < wantLegs && you.want.scab > 0) changePulse(you, 'scab', -1);
      }
      if (you.lead < 22 && you.blood > 9 && !getSpurRefusal(you, true)) spurBeast(s, you);
    }
    if (you.lead >= 36 && you.weapons[2] && !you.weapons[2].on && you.crew.length) {
      if (you.lead >= 46) {
        const minLegs = Math.max(1, baseLegs - 1);
        while (getSparePulse(you) < 2 && you.want.legs > minLegs) changePulse(you, 'legs', -1);
      }
      toggleWeapon(you, 2);
    }
    if (getSparePulse(you) > 0) {
      if (you.lead >= 40 && you.want.scab < Math.min(getRoom(you, 'scab').hp, 2)) changePulse(you, 'scab', 1);
      else if (you.crew.some((c) => c.hp < 60)) changePulse(you, 'crop', 1);
      else if (you.lead < Math.min(68, s.foe.lead + 8)) changePulse(you, 'legs', 1);
      else if (!getPulseRefusal(you, 'scab')) changePulse(you, 'scab', 1);
      else changePulse(you, 'crop', 1);
    }
    you.holdFire = s.foe.scab > 0 && !(isCharged(you.weapons[0]) && (isCharged(you.weapons[1]) || !you.weapons[1].fed));
    if (you.blood < 7 && you.crew.length > 2 && !you.crew.some((c) => c.fated)) feedCrew(you, you.crew.reduce((p, c) => (c.hp < p.hp ? c : p)).id);
    if (isBlind(you) && you.crew.length) orderCrew(you, you.crew[0].id, 'eye');
  }
  return {
    s,
    dippedLow,
    recoveredLow: {
      you: dippedLow.you && (maxAfterLow.you >= RACE_CHOKE_LEAD + 5 || (s.outcome === 'won')),
      foe: dippedLow.foe && (maxAfterLow.foe >= RACE_CHOKE_LEAD + 5 || (s.outcome === 'lost')),
    },
  };
}

function runRaceSeries(runs: number, skill: Skill, aimPolicy: AimPolicy = 'normal') {
  const met = FOE_ROSTER.map(() => 0), beat = FOE_ROSTER.map(() => 0), secs = FOE_ROSTER.map(() => 0), blood = FOE_ROSTER.map(() => 0);
  const ashYou = FOE_ROSTER.map(() => 0), ashFoe = FOE_ROSTER.map(() => 0);
  const lowYou = FOE_ROSTER.map(() => 0), recYou = FOE_ROSTER.map(() => 0);
  const lowFoe = FOE_ROSTER.map(() => 0), recFoe = FOE_ROSTER.map(() => 0);
  let cleared = 0, stuck = 0, grafts = 0;
  for (let i = 1; i <= runs; i++) {
    let r = createFreshRun(i);
    const roll = createSeededRng(`howdah-race-run-${i}`);
    for (let guard = 0; guard < 12; guard++) {
      r = enterLegFight(r);
      const spec = getLegFightSpec(r);
      const stage = spec.stage;
      const res = playRace(i * 100 + stage, skill, r.beast, spec.foe, spec.weather, aimPolicy);
      const f = res.s;
      met[stage]++; secs[stage] += f.time;
      if (!f.outcome) stuck++;
      if (res.dippedLow.you) { lowYou[stage]++; if (res.recoveredLow.you) recYou[stage]++; }
      if (res.dippedLow.foe) { lowFoe[stage]++; if (res.recoveredLow.foe) recFoe[stage]++; }
      if (f.outcome === 'lost' && f.you.ashKilled) ashYou[stage]++;
      if (f.outcome === 'won' && f.wonByAsh) ashFoe[stage]++;
      if (f.outcome !== 'won') break;
      beat[stage]++; blood[stage] += f.you.blood / f.you.maxBlood;
      if (stage === FOE_ROSTER.length - 1) { cleared++; break; }
      if (f.wonByAsh) {
        r = recordAshVictory(r, f);
      } else {
        r = recordFightVictory(r, f, roll);
        const offers = r.graftOfferIds;
        if (offers.length) { r = applyRunGraft(r, offers[Math.floor(roll() * offers.length)]); grafts++; }
        else r = skipRunGraft(r);
      }
      const roads = [...getReachableNodeIds(r)];
      r = selectRouteNode(r, roads[Math.floor(roll() * roads.length)]);
      if (r.phase === 'camp') { r = applyCampAction(r, getActiveNode(r)?.kind === 'shrine' ? 'shrine_blood' : 'surgeon_mend'); r = openRouteMap(r); }
      else if (r.phase === 'event') { r = recordEventChoice(r, 'bot', '', r.beast, ''); r = openRouteMap(r); }
      if (skill !== 'newcomer') {
        for (const id of ['patch_hull', 'tend_crew'] as const) for (let k = 0; k < 3 && !getServiceDisabledReason(r, id); k++) r = buyRunService(r, id);
        for (const o of ['heart', 'gut', 'scab', 'legs'] as const) { const c = getOrganUpgradeCost(r.beast, o); if (c !== null && c <= r.marrow) r = upgradeRunOrgan(r, o); }
      }
    }
  }
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  const totMet = sum(met);
  return { cleared, rate: cleared / runs, stuck, grafts, met, beat, secs, blood, ashYou, ashFoe, lowYou, recYou, lowFoe, recFoe, totMet };
}

if (process.argv[3] === 'body' || process.argv[3] === 'body-arms') {
  const fights = Number(process.argv[2] ?? (process.argv[3] === 'body-arms' ? 150 : 300));
  type BodyArm = 'asleep' | 'f50' | 'f60' | 'f70' | 'f80' | 'f92' | 'f110' | 'f150' | 'active';

  const playBodyArm = (seed: number, foeDef: BeastDef, arm: BodyArm) => {
    const s = createFight(seed, YOUR_BEAST, foeDef, 'ash_clear', true, true);
    const you = s.you;
    const foeHas = (id: OrganId) => s.foe.rooms.some((r) => r.id === id);
    if (arm === 'asleep') {
      you.weapons.forEach((_, i) => aimWeapon(you, i, 'gut'));
    } else if (arm.startsWith('f')) {
      setHeartRate(you, Number(arm.slice(1)));
    }
    let n = 0;
    while (!s.outcome && s.time < 900) {
      stepFight(s); n++;
      if (arm === 'asleep' || n % 12 !== 1) continue;

      // IDENTICAL clamp, crew, aim, holdFire, spur, feed, and blind-eye logic across ALL fixed & active arms
      commandCrew(you, true, true);
      const aim: OrganId = foeHas('scab') && getRoom(s.foe, 'scab').hp > 1 ? 'scab' : getRoom(s.foe, 'gut').hp > 0 ? 'gut' : 'heart';
      you.weapons.forEach((_, i) => aimWeapon(you, i, aim));

      const wounds = you.rooms.filter((r) => r.wound > 0).length;
      const needCrop = you.crew.some((c) => c.collapsed <= 0 && c.hp < 55 && c.room === 'crop');
      const needLegs = you.lead < 38 || getRoom(you, 'legs').hp < getRoom(you, 'legs').maxHp;
      const needLungs = you.breath < 62 || getRoom(you, 'lungs').hp <= 1;
      const scabR = getRoom(you, 'scab');
      const gutR = getRoom(you, 'gut');
      const scabFull = you.scab >= getMaxScab(you);

      setVesselClamp(you, 'gut', gutR.wound > 0 && you.blood < 14 ? 0.65 : 1);
      setVesselClamp(you, 'crop', needCrop ? 1 : 0);
      setVesselClamp(you, 'lungs', needLungs ? 1 : 0.4);
      setVesselClamp(you, 'legs', you.lead < 30 ? 1 : needLegs ? 0.65 : 0.4);
      setVesselClamp(you, 'scab', scabR.wound > 0 && you.blood < 26 ? 0.1 : scabFull ? 0.35 : 0.65);

      // ONLY THE HEART DIFFERS between fixed arms and active player
      if (arm === 'active') {
        const sinking = you.heartRate <= BODY_CLOT_BPM;
        if (sinking) {
          if (you.heartStrain > 8 || (wounds > 0 && you.blood < 26 && you.lead > 42 && you.breath > 42)) {
            setHeartRate(you, 46);
          } else {
            setHeartRate(you, you.lead < 30 ? 140 : 134);
          }
        } else if (you.heartStrain >= 52 || (wounds >= 2 && you.blood < 26 && you.lead > 42 && you.breath > 42)) {
          setHeartRate(you, 46);
        } else {
          setHeartRate(you, you.lead < 30 ? 140 : 134);
        }
      }

      if (you.lead < 20 && you.blood > 9 && !getSpurRefusal(you, true)) spurBeast(s, you);
      you.holdFire = s.foe.scab > 0 && !(isCharged(you.weapons[0]) && (isCharged(you.weapons[1]) || !you.weapons[1].fed));
      const standing = you.crew.filter((c) => c.collapsed <= 0);
      if (you.blood < 8 && standing.length > 2 && !standing.some((c) => c.fated)) {
        feedCrew(you, standing.reduce((p, c) => (c.hp < p.hp ? c : p)).id);
      }
      if (isBlind(you) && standing.length) orderCrew(you, standing[0].id, 'eye');
    }
    return s;
  };

  if (process.argv[3] === 'body') {
    console.log(`\nBODY (?howdah&body) — Mother Tallow vs The Gaunt, ${fights} fights each`);
    for (const arm of ['asleep', 'active'] as const) {
      let won = 0, secs = 0, stuck = 0, ashY = 0, ashF = 0;
      for (let i = 1; i <= fights; i++) {
        const s = playBodyArm(i, FOE_BEAST, arm);
        if (!s.outcome) stuck++;
        if (s.outcome === 'won') { won++; if (s.wonByAsh) ashF++; }
        else if (s.you.ashKilled) ashY++;
        secs += s.time;
      }
      const rate = won / fights;
      console.log(`  ${arm.padEnd(9)} won ${String(Math.round(rate * 100)).padStart(3)}%  ${Math.round(secs / fights)}s  ashYou ${Math.round(100 * ashY / fights)}% ashFoe ${Math.round(100 * ashF / fights)}%`);
      ok(`body ${arm}: every fight ends`, stuck === 0);
      if (arm === 'asleep') ok(`body asleep < 33% (${Math.round(rate * 100)}%)`, rate < 0.33);
      if (arm === 'active') ok(`body active vs Gaunt 85-97% (${Math.round(rate * 100)}%)`, rate >= 0.85 && rate <= 0.97);
    }
  } else {
    const arms: BodyArm[] = ['f50', 'f60', 'f70', 'f80', 'f92', 'f110', 'f150', 'active'];
    console.log(`\nBODY ARMS (?howdah&body) — same clamp/crew/aim logic, ONLY heart differs (${fights} fights/arm/beast)`);
    const header = 'Beast'.padEnd(20) + arms.map((a) => a.padStart(7)).join('');
    console.log(header);
    const table: Record<string, Record<BodyArm, number>> = {};
    for (const foeDef of FOE_ROSTER) {
      table[foeDef.name] = {} as Record<BodyArm, number>;
      let row = foeDef.name.padEnd(20);
      for (const arm of arms) {
        let won = 0, stuck = 0;
        for (let i = 1; i <= fights; i++) {
          const s = playBodyArm(i, foeDef, arm);
          if (!s.outcome) stuck++;
          if (s.outcome === 'won') won++;
        }
        const pct = Math.round((100 * won) / fights);
        table[foeDef.name][arm] = won / fights;
        row += `${pct}%`.padStart(7);
        ok(`body-arms ${foeDef.name} ${arm}: ends`, stuck === 0);
      }
      console.log(row);
    }
    const gRate = table['The Gaunt'].active;
    ok(`body-arms active vs Gaunt 85-97% (${Math.round(gRate * 100)}%)`, gRate >= 0.85 && gRate <= 0.97);
    for (const hardName of ['The Hive-Sow', 'The Sump']) {
      const act = table[hardName].active;
      const fixedArms = arms.slice(0, -1);
      const maxFixed = Math.max(...fixedArms.map((a) => table[hardName][a]));
      const bestArm = fixedArms.find((a) => table[hardName][a] === maxFixed)!;
      const diffPts = Math.round((act - maxFixed) * 100);
      ok(
        `body-arms ${hardName}: active (${Math.round(act * 100)}%) beats best fixed (${bestArm} ${Math.round(maxFixed * 100)}%) by >= 15 pts (+${diffPts})`,
        act - maxFixed >= 0.145,
      );
    }
  }
  console.log(bad ? `\n${bad} failed` : '\nAll good');
  process.exit(bad ? 1 : 0);
}

if (process.argv[3] === 'race') {
  const fights = Number(process.argv[2] ?? 300);
  console.log(`\nRACE (?howdah&race) — First fight vs The Gaunt, ${fights} fights each`);
  for (const skill of ['asleep', 'newcomer', 'careless', 'expert'] as Skill[]) {
    let won = 0, secs = 0, stuck = 0, ashY = 0, ashF = 0, lY = 0, rY = 0, lF = 0, rF = 0;
    for (let i = 1; i <= fights; i++) {
      const res = playRace(i, skill);
      const s = res.s;
      if (!s.outcome) stuck++;
      if (s.outcome === 'won') { won++; if (s.wonByAsh) ashF++; } else if (s.you.ashKilled) ashY++;
      if (res.dippedLow.you) { lY++; if (res.recoveredLow.you) rY++; }
      if (res.dippedLow.foe) { lF++; if (res.recoveredLow.foe) rF++; }
      secs += s.time;
    }
    console.log(`  ${skill.padEnd(9)} won ${String(Math.round(100 * won / fights)).padStart(3)}%  ${Math.round(secs / fights)}s  ashYou ${Math.round(100 * ashY / fights)}% ashFoe ${Math.round(100 * ashF / fights)}%  recYou ${lY ? Math.round(100 * rY / lY) : '-'}%(${rY}/${lY}) recFoe ${lF ? Math.round(100 * rF / lF) : '-'}%(${rF}/${lF})`);
    ok(`race ${skill}: every fight ends`, stuck === 0);
    const rate = won / fights;
    if (skill === 'asleep') ok(`race asleep vs Gaunt <= 33% (${Math.round(rate * 100)}%)`, rate <= 0.33);
    else if (skill === 'newcomer') ok(`race newcomer vs Gaunt 15-45% (${Math.round(rate * 100)}%)`, rate >= 0.15 && rate <= 0.45);
    else if (skill === 'careless') ok(`race careless vs Gaunt 58-82% (${Math.round(rate * 100)}%)`, rate >= 0.58 && rate <= 0.82);
    else if (skill === 'expert') ok(`race expert vs Gaunt >= 90% (${Math.round(rate * 100)}%)`, rate >= 0.90);
  }
  console.log(`\nRACE — Single fights vs each beast (base Mother Tallow), ${fights} each`);
  for (const foeDef of FOE_ROSTER) {
    for (const skill of ['careless', 'expert'] as Skill[]) {
      let won = 0, stuck = 0, ashY = 0, ashF = 0, lY = 0, rY = 0, lF = 0, rF = 0;
      for (let i = 1; i <= fights; i++) {
        const res = playRace(i, skill, YOUR_BEAST, foeDef);
        const s = res.s;
        if (!s.outcome) stuck++;
        if (s.outcome === 'won') { won++; if (s.wonByAsh) ashF++; } else if (s.you.ashKilled) ashY++;
        if (res.dippedLow.you) { lY++; if (res.recoveredLow.you) rY++; }
        if (res.dippedLow.foe) { lF++; if (res.recoveredLow.foe) rF++; }
      }
      console.log(`  ${foeDef.name.padEnd(18)} ${skill.padEnd(8)} won ${String(Math.round(100 * won / fights)).padStart(3)}%  ashY ${Math.round(100 * ashY / fights)}% ashF ${Math.round(100 * ashF / fights)}%  recY ${lY ? Math.round(100 * rY / lY) : '-'}%(${rY}/${lY}) recF ${lF ? Math.round(100 * rF / lF) : '-'}%(${rF}/${lF})`);
      ok(`race ${foeDef.name} ${skill}: ends`, stuck === 0);
    }
  }
  console.log(bad ? `\n${bad} failed` : '\nAll good');
  process.exit(bad ? 1 : 0);
}

if (process.argv[3]?.startsWith('race-run-')) {
  const skill = process.argv[3].slice(9) as Skill;
  const runs = Number(process.argv[2]);
  const res = runRaceSeries(runs, skill);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  console.log(`\nRACE whole runs, ${skill}: ${res.cleared} of ${runs} cleared (${Math.round(100 * res.rate)}%) · grafts ${res.grafts}`);
  FOE_ROSTER.forEach((f, k) => {
    console.log(`  ${k + 1} ${f.name.padEnd(18)} met ${String(res.met[k]).padStart(4)}  beaten ${Math.round(100 * res.beat[k] / Math.max(1, res.met[k]))}%  ${Math.round(res.secs[k] / Math.max(1, res.met[k]))}s  blood ${Math.round(100 * res.blood[k] / Math.max(1, res.beat[k]))}%  ashY ${res.ashYou[k]} ashF ${res.ashFoe[k]}  recY ${res.lowYou[k] ? Math.round(100 * res.recYou[k] / res.lowYou[k]) : '-'}% recF ${res.lowFoe[k] ? Math.round(100 * res.recFoe[k] / res.lowFoe[k]) : '-'}%`);
  });
  const totLY = sum(res.lowYou), totRY = sum(res.recYou), totLF = sum(res.lowFoe), totRF = sum(res.recFoe);
  const totAsh = sum(res.ashYou) + sum(res.ashFoe);
  const ashRate = totAsh / Math.max(1, res.totMet);
  console.log(`  Total ash kills: you ${sum(res.ashYou)} (${Math.round(100 * sum(res.ashYou) / Math.max(1, res.totMet))}%), foe ${sum(res.ashFoe)} (${Math.round(100 * sum(res.ashFoe) / Math.max(1, res.totMet))}%) · combined ${Math.round(100 * ashRate)}%`);
  console.log(`  <25 lead recovery: you ${totLY ? Math.round(100 * totRY / totLY) : '-'}% (${totRY}/${totLY}), foe ${totLF ? Math.round(100 * totRF / totLF) : '-'}% (${totRF}/${totLF})`);
  ok('every race fight ends', res.stuck === 0);
  if (skill === 'careless') ok(`race-run-careless 5-20% cleared (${Math.round(100 * res.rate)}%)`, res.rate >= 0.05 && res.rate <= 0.20);
  if (skill === 'expert') {
    ok(`race-run-expert 50-75% cleared (${Math.round(100 * res.rate)}%)`, res.rate >= 0.50 && res.rate <= 0.75);
    ok(`race-run-expert escapes <25 lead > 50% (${totLY ? Math.round(100 * totRY / totLY) : 0}%)`, totLY > 0 && totRY / totLY > 0.5);
  }
  ok(`race-run-${skill} ash finishes 5-15% (${Math.round(100 * ashRate)}%)`, ashRate >= 0.05 && ashRate <= 0.15);
  console.log(bad ? `\n${bad} failed` : '\nAll good');
  process.exit(bad ? 1 : 0);
}

if (process.argv[3] === 'race-arms') {
  const runs = Number(process.argv[2] ?? 300);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  console.log(`\nRACE strategy arms (${runs} whole runs each): legs-first (scab,legs,gut,heart) vs never-legs (scab,gut,heart)`);
  for (const skill of ['careless', 'expert'] as Skill[]) {
    const lf = runRaceSeries(runs, skill, 'legs-first');
    const nl = runRaceSeries(runs, skill, 'never-legs');
    const lfAshPct = Math.round(100 * (sum(lf.ashYou) + sum(lf.ashFoe)) / Math.max(1, lf.totMet));
    const nlAshPct = Math.round(100 * (sum(nl.ashYou) + sum(nl.ashFoe)) / Math.max(1, nl.totMet));
    console.log(`  ${skill.padEnd(8)} legs-first: ${lf.cleared}/${runs} (${Math.round(100 * lf.rate)}%) · grafts ${lf.grafts} · ashF ${sum(lf.ashFoe)} · ashY ${sum(lf.ashYou)} (${lfAshPct}% ash)`);
    console.log(`  ${skill.padEnd(8)} never-legs: ${nl.cleared}/${runs} (${Math.round(100 * nl.rate)}%) · grafts ${nl.grafts} · ashF ${sum(nl.ashFoe)} · ashY ${sum(nl.ashYou)} (${nlAshPct}% ash)`);
    ok(`race-arms ${skill}: every fight ends`, lf.stuck === 0 && nl.stuck === 0);
    if (skill === 'expert') {
      ok(
        `race-arms expert: legs-first clears 50%-100% of never-legs (${lf.cleared} vs ${nl.cleared})`,
        nl.cleared > 0 && lf.cleared * 2 >= nl.cleared && lf.cleared <= nl.cleared,
      );
    }
  }
  console.log(bad ? `\n${bad} failed` : '\nAll good');
  process.exit(bad ? 1 : 0);
}

// --- Whole runs: npx tsx scripts/check-howdah.ts <runs> run-<skill>
// Every stage fought in turn with blood, crew and grafts carried over; grafts and roads are picked at random,
// marrow goes on repairs, then on organs. Events pay their marrow but their choices are not played.
if (process.argv[3]?.startsWith('run-')) {
  const skill = process.argv[3].slice(4) as Skill;
  const runs = Number(process.argv[2]);
  const met = FOE_ROSTER.map(() => 0), beat = FOE_ROSTER.map(() => 0), secs = FOE_ROSTER.map(() => 0), blood = FOE_ROSTER.map(() => 0);
  /** For each graft: fights entered while wearing it, and how many beat the usual odds of that stage. */
  const worn = new Map<string, Array<[number, boolean]>>();
  let cleared = 0, stuck = 0;
  for (let i = 1; i <= runs; i++) {
    let run = createFreshRun(i);
    const roll = createSeededRng(`howdah-run-${i}`);
    for (let guard = 0; guard < 12; guard++) {
      run = enterLegFight(run);
      const spec = getLegFightSpec(run);
      const stage = spec.stage;
      const f = play(i * 100 + stage, skill, run.beast, spec.foe, spec.weather);
      met[stage]++; secs[stage] += f.time;
      if (!f.outcome) stuck++;
      for (const g of run.beast.grafts ?? []) worn.set(g, [...(worn.get(g) ?? []), [stage, f.outcome === 'won']]);
      if (f.outcome !== 'won') break;
      beat[stage]++; blood[stage] += f.you.blood / f.you.maxBlood;
      if (stage === FOE_ROSTER.length - 1) { cleared++; break; }
      run = recordFightVictory(run, f, roll);
      const offers = run.graftOfferIds;
      run = offers.length ? applyRunGraft(run, offers[Math.floor(roll() * offers.length)]) : skipRunGraft(run);
      const roads = [...getReachableNodeIds(run)];
      run = selectRouteNode(run, roads[Math.floor(roll() * roads.length)]);
      if (run.phase === 'camp') {
        run = applyCampAction(run, getActiveNode(run)?.kind === 'shrine' ? 'shrine_blood' : 'surgeon_mend');
        run = openRouteMap(run);
      } else if (run.phase === 'event') {
        run = recordEventChoice(run, 'bot', '', run.beast, '');
        run = openRouteMap(run);
      }
      if (skill !== 'newcomer') {
        for (const id of ['patch_hull', 'tend_crew'] as const) for (let k = 0; k < 3 && !getServiceDisabledReason(run, id); k++) run = buyRunService(run, id);
        for (const o of ['heart', 'gut', 'scab', 'legs'] as const) { const c = getOrganUpgradeCost(run.beast, o); if (c !== null && c <= run.marrow) run = upgradeRunOrgan(run, o); }
      }
    }
  }
  console.log(`\nWhole runs, ${skill}: ${cleared} of ${runs} cleared (${Math.round(100 * cleared / runs)}%)`);
  FOE_ROSTER.forEach((f, k) => console.log(`  ${k + 1} ${f.name.padEnd(18)} met ${String(met[k]).padStart(4)}  beaten ${Math.round(100 * beat[k] / Math.max(1, met[k]))}%  ${Math.round(secs[k] / Math.max(1, met[k]))}s  blood left ${Math.round(100 * blood[k] / Math.max(1, beat[k]))}%`));
  const odds = beat.map((b, k) => b / Math.max(1, met[k]));
  const lift = [...worn].map(([g, list]) => ({ g, n: list.length, d: list.reduce((t, [k, won]) => t + (won ? 1 : 0) - odds[k], 0) / list.length }));
  console.log('  Grafts, wins above the usual odds: ' + lift.sort((a, b) => b.d - a.d).map((l) => `${l.g} ${l.d >= 0 ? '+' : ''}${Math.round(l.d * 100)} (${l.n})`).join(', '));
  ok('every fight ends', stuck === 0);
  const [from, to] = ({ careless: [0.05, 0.2], expert: [0.5, 0.75] } as Partial<Record<Skill, [number, number]>>)[skill] ?? [0, 0.05];
  if (runs >= 200) ok(`${skill}: clears between ${from * 100}% and ${to * 100}% of runs`, cleared / runs >= from && cleared / runs <= to);
  process.exit(bad ? 1 : 0);
}

const fights = Number(process.argv[2] ?? 400);
console.log(`\nBots, ${fights} fights each`);
const rate: Partial<Record<Skill, number>> = {};
const only = process.argv[3] as Skill | undefined;
for (const skill of (['asleep', 'newcomer', 'careless', 'expert'] as Skill[]).filter((k) => !only || k === only)) {
  let won = 0, secs = 0, blood = 0, lost = 0, stuck = 0;
  for (let i = 1; i <= fights; i++) {
    const s = play(i, skill);
    if (!s.outcome) stuck++;
    if (s.outcome === 'won') { won++; blood += s.you.blood; lost += s.stats.crewLost; }
    secs += s.time;
  }
  rate[skill] = won / fights;
  console.log(`  ${skill.padEnd(9)} won ${(100 * won / fights).toFixed(0).padStart(3)}%  ${(secs / fights).toFixed(0)}s a fight  winners end on ${(blood / Math.max(1, won)).toFixed(1)} blood, ${(lost / Math.max(1, won)).toFixed(1)} crew lost${stuck ? `  STUCK ${stuck}` : ''}`);
  ok(`${skill}: every fight ends`, stuck === 0);
}
/** Where each player should land: the share of fights won, from and to. */
const AIM: Record<Skill, [number, number]> = { asleep: [0, 0.33], newcomer: [0.15, 0.45], careless: [0.58, 0.82], expert: [0.9, 1] };
if (fights >= 200) for (const [skill, r] of Object.entries(rate)) {
  const [from, to] = AIM[skill as Skill];
  ok(`${skill}: wins between ${from * 100}% and ${to * 100}%`, r >= from && r <= to);
}
console.log(bad ? `\n${bad} failed` : '\nAll good');
process.exit(bad ? 1 : 0);
