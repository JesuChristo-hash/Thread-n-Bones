/**
 * Howdah: rule checks, then bots of three skills to judge the difficulty.
 *   npx tsx scripts/check-howdah.ts [fights] [skill]
 * With a skill named, only that bot plays, so the four can run side by side.
 */
import {
  BREATH_CHOKE, CHOKE_HURT, DOOR_CHEW_TIME, FEED_BLOOD, FOE_BEAST, FOE_SOVEREIGN, ROT_START, FOE_ROSTER,
  SCAB_REGROW, TICK_CHEW, TICK_HP, WEAPONS, YOUR_BEAST,
} from '../src/utils/howdah/howdahDefs';
import type { OrganId } from '../src/utils/howdah/howdahDefs';
import {
  aimWeapon, changePulse, closeAllVents, commandCrew, createFight, feedCrew, getDoor, getDoorChew, getFeedRefusal,
  getHitChance, getMaxScab, getRoom, getSparePulse, isBlind, isCharged, isDoorClosed, isVentOpen, orderCrew, stepFight,
  toggleAllValves, toggleDoor, toggleVent, toggleWeapon, useTincture,
} from '../src/utils/howdah/howdahEngine';
import type { Fight } from '../src/utils/howdah/howdahEngine';
import { GRAFT_LIST, applyGraft, cloneBeastDef } from '../src/utils/howdah/howdahGrafts';
import { ROAD_EVENTS } from '../src/utils/howdah/howdahEvents';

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
  getStageWeather, isAwaitingLegFight, openRouteMap, recordEventChoice, recordFightVictory, selectRouteNode,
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
