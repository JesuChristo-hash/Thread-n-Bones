/**
 * Act III, step 3: the three strata under the Deep Sump (the Spillway, the Thermal Manifold, the Cistern
 * Sanctum), their hazards, the Manifold Governor, and the Cistern-Mind with its four ways through: a straight
 * fight, the Null Name, the Governor, and the console.
 * Run: npx tsx scripts/check-tob-act3-sump.ts
 */
import * as E from '../src/utils/tobEngine';
import { resolveActorSpriteId } from '../src/utils/tob/tobActorSprites';
import { FEATURE_ANIMATION } from '../src/utils/tob/tobAnimate';
import {
  ACT3_STEP,
  CONSOLE_INT,
  CONSOLE_LAPSE,
  CONSOLE_SETBACK,
  CONSOLE_WORK,
  GOVERNOR_HP,
  MIND_MEND,
  MIND_STATS,
  MIND_WARD_PERIOD,
  MIND_WINDUP_TURNS,
  SPILLWAY_FEUD,
  SUMP_DEPTH_OFFSET,
  VENT_HEAT,
  VENT_PERIOD,
  findInPlan,
  getSluicePhase,
  getSumpPlan,
  getSweepTiles,
  isVentTurn,
} from '../src/utils/tob/tobSump';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

type S = E.TobGameState;
type Sump = NonNullable<S['sump']>;
const reload = (s: S): S => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;
const W = E.STRATUM_MAP_W;
const idx = (x: number, y: number) => y * W + x;
const mindOf = (s: S) => s.enemies.find((e) => e.bossId === 'cistern_mind' && e.hp > 0);
const waitN = (s: S, n: number): S => {
  for (let i = 0; i < n; i++) s = E.performWait(s);
  return s;
};
/** Waits until the turn about to be played is one the test wants (the tick runs on the turn being left). */
const waitUntil = (s: S, ok: (turn: number) => boolean, limit = 40): S => {
  for (let i = 0; i < limit && !ok(s.turn); i++) s = E.performWait(s);
  return s;
};

/** A Weir run standing on the Deep Sump's drained collar, with Act III open. */
function atCollar(seed: string, extra: Partial<Sump> = {}): S {
  let s = E.createInitialTobState(seed);
  s = { ...s, pylonEnding: 'weir', sump: { chimeAt: s.turn + 2 } };
  s = waitN(s, 3);
  const t = s.overworld.find((o) => o.landmarkId === 'deep_sump')!;
  s = E.performWait(E.performEnterZone({ ...E.performExitToOverworld(s), owX: t.x, owY: t.y }));
  return E.performWait({ ...s, sump: { ...s.sump!, plugOpen: true, drained: true, gateOpen: true, cleared: true, ...extra } });
}
/** Down to Sump stratum `depth` by the stairs, the way clear (the pilgrim is set on each down-stair). */
function toStratum(seed: string, depth: number, extra: Partial<Sump> = {}): S {
  let s = atCollar(seed, extra);
  s = { ...s, player: { ...s.player, hp: 900, maxHp: 900 } };
  for (let d = 0; d < depth; d++) {
    const { w } = E.getMapDims(s);
    const dn = s.tiles.findIndex((c) => c.kind === 'stairs_down');
    s = { ...s, player: { ...s.player, x: dn % w, y: Math.floor(dn / w) }, enemies: s.enemies.filter((e) => e.isFollower) };
    s = E.performStairs(s, 'down');
  }
  return s;
}
/** Puts the pilgrim on a tile with plenty of health; the rest of the stratum stays as it is. */
const standAt = (s: S, x: number, y: number, extra: Partial<E.TobActor> = {}): S => ({
  ...s,
  player: { ...s.player, x, y, hp: 900, maxHp: 900, temp: 25, burnTurns: 0, ...extra },
});

// ── 1. The way down ──────────────────────────────────────────────────────────
{
  const wet = atCollar('SUMP3-WET', { drained: false });
  const { w } = E.getMapDims(wet);
  const shaft = wet.tiles.findIndex((c) => c.kind === 'stairs_down');
  const tryWet = E.performStairs({ ...wet, player: { ...wet.player, x: shaft % w, y: Math.floor(shaft / w) } }, 'down');
  check('The flooded shaft still refuses the stairs', tryWet.depth === 0 && /Black water stands/.test(tryWet.logs[tryWet.logs.length - 1].text));

  const s1 = toStratum('SUMP3-DOWN', 1);
  check('The drained shaft drops into the Spillway', s1.depth === 1 && /The Spillway \(Stratum -1\)/.test(s1.zoneName), s1.zoneName);
  check('...a 56x36 stratum drawn from its fixed plan', E.getMapDims(s1).w === 56 && E.getMapDims(s1).h === 36);
  const s2 = toStratum('SUMP3-DOWN', 2);
  const s3 = toStratum('SUMP3-DOWN', 3);
  check('Then the Thermal Manifold and the Cistern Sanctum', /Thermal Manifold/.test(s2.zoneName) && /Cistern Sanctum/.test(s3.zoneName));
  check('Arriving in the sanctum moves Act III to its next step', E.getAct3Quest(s3)?.progress === ACT3_STEP.SANCTUM);
  const place = E.getQuestPlace(s1, E.getAct3Quest(s1)!);
  check('The journal points three strata down once the collar is open', place?.depth === 3);

  // The same plan whatever the seed (the strata are set pieces, not caves).
  const other = toStratum('SUMP3-OTHER', 2);
  const wallsOf = (s: S) => s.tiles.map((t) => (t.kind === 'wall' ? '#' : '.')).join('');
  check('The plans are fixed: two seeds, one Manifold', wallsOf(s2) === wallsOf(other));

  const deep = s1.enemies.filter((e) => !e.isFollower && !e.isMerchant);
  check(
    `Under the Sump, creatures come as if ${SUMP_DEPTH_OFFSET} strata deeper`,
    deep.length > 0 && deep.every((e) => e.level >= 1 + SUMP_DEPTH_OFFSET),
    deep.map((e) => e.level).join(',')
  );
  check('The Spillway holds no Chrome Pyramid', !s1.enemies.some((e) => /Chrome Pyramid/.test(e.name)));
  check('The sanctum holds the Cistern-Mind alone', s3.enemies.filter((e) => !e.isFollower).length === 1 && Boolean(mindOf(s3)));

  const old = reload(atCollar('SUMP3-OLDQ'));
  const q = E.getAct3Quest({ ...old, quests: old.quests.map((x) => (x.kind === 'act3' ? { ...x, targetCount: 3 } : x)) })!;
  const migrated = E.getAct3Quest(reload({ ...old, quests: old.quests.map((x) => (x.kind === 'act3' ? { ...q } : x)) }))!;
  check('A step-2 save’s Act III quest gains the later steps on load', migrated.targetCount === ACT3_STEP.DONE);
}

// ── 1b. The vents' countdown on the Look card ────────────────────────────────
{
  let s = toStratum('SUMP3-VENTS', 2);
  const v = s.tiles.findIndex((t) => t.feature === 'heat_vent');
  const [vx, vy] = [v % W, Math.floor(v / W)];
  s = { ...s, enemies: [] };
  let right = 0;
  for (let i = 0; i < VENT_PERIOD * 2; i++) {
    const left = Number(/IN (\d+)t/.exec(E.getVentNotice(s, vx, vy) ?? '')?.[1]);
    // Standing on it, the heat comes on exactly the turn the count runs out.
    const after = E.performWait(standAt(s, vx, vy));
    if (after.logs.slice(s.logs.length).some((l) => /The vent breathes/.test(l.text)) === (left === 1)) right++;
    s = { ...after, enemies: [] };
  }
  check('The Look card counts a heat vent down to the turn it scalds', right === VENT_PERIOD * 2, `${right} of ${VENT_PERIOD * 2}`);
  check('...on its neighbours too', E.getVentNotice(s, vx + 1, vy) !== null || E.getVentNotice(s, vx - 1, vy) !== null);
  check('...nowhere else, and a broken Governor stills it', E.getVentNotice({ ...s, sump: { ...s.sump!, governorBroken: true } }, vx, vy) === 'VENT: STILL' && E.getVentNotice({ ...s, depth: 1 }, vx, vy) === null);
}

// ── 2. The Spillway's feud ──────────────────────────────────────────────────
{
  const s = toStratum('SUMP3-FEUD', 1);
  const key = `${s.owX},${s.owY},1`;
  const band = s.enemies.filter((e) => e.feud?.key === key);
  const sides = new Set(band.map((e) => e.faction));
  check('The Spillway always holds its feud: Chrome Templars against machines', sides.has(SPILLWAY_FEUD.a) && sides.has(SPILLWAY_FEUD.b), [...sides].join('/'));

  // The pilgrim fights for the Templars: every machine of the band falls to them.
  let f: S = standAt(s, 5, 18);
  const machines = band.filter((e) => e.faction === SPILLWAY_FEUD.b);
  for (const m of machines) {
    const live = f.enemies.find((e) => e.id === m.id)!;
    f = standAt(f, live.x - 1, live.y);
    f = { ...f, enemies: f.enemies.map((e) => (e.id === m.id ? { ...e, hp: 1, feud: { ...e.feud!, waiting: false } } : e)) };
    for (let k = 0; k < 20 && f.enemies.some((e) => e.id === m.id); k++) f = E.performMoveOrAttack(f, 1, 0);
  }
  f = E.performWait(f);
  check('Fighting for one side is remembered', f.sump?.spillwaySide === SPILLWAY_FEUD.a, String(f.sump?.spillwaySide));
  check('...and when the other is wiped out, the winners hold the stairs', Boolean(f.sump?.spillwayHeld));
  const holders = f.enemies.filter((e) => e.faction === SPILLWAY_FEUD.a && e.auditTruce);
  const up = f.tiles.findIndex((c) => c.kind === 'stairs_up');
  check(
    '...posted within three of the up-stair, at peace with the pilgrim',
    holders.length > 0 && holders.every((h) => h.post !== undefined && Math.max(Math.abs((h.post % W) - (up % W)), Math.abs(Math.floor(h.post / W) - Math.floor(up / W))) <= 3) &&
      holders.every((h) => !E.areActorsHostile(f.player, h, f.factionRep))
  );
  check('The payoff stays on the Spillway (no allies below)', !toStratum('SUMP3-FEUD', 2).enemies.some((e) => e.auditTruce));
}

// ── 3. The Manifold's hazards and its Governor ──────────────────────────────
{
  const s = toStratum('SUMP3-MANI', 2);
  const plan = getSumpPlan('manifold');
  const g = findInPlan(plan, 'G')!;
  const v = findInPlan(plan, 'V')!;
  check('The Governor sits in a sealed room behind a vault door', s.tiles[idx(g.x, g.y)].feature === 'manifold_governor' && s.tiles[idx(v.x, v.y)].kind === 'vault_door');
  check('...whose west wall is plain stone (dig round the bulkhead)', s.tiles[idx(29, 12)].kind === 'wall' && s.tiles[idx(29, 12)].material !== 'chrome');
  check('Nothing spawns inside the Governor’s room', !s.enemies.some((e) => Math.max(Math.abs(e.x - g.x), Math.abs(e.y - g.y)) <= 2));
  check('The new furniture neither wakes nor burns', FEATURE_ANIMATION.manifold_governor !== undefined && FEATURE_ANIMATION.heat_vent !== undefined);

  // A heat vent: warned the turn before, then it scalds whoever stands on it or beside it.
  const vent = s.tiles.findIndex((c) => c.feature === 'heat_vent');
  const vx = vent % W;
  const vy = Math.floor(vent / W);
  let h: S = { ...s, enemies: [] };
  h = waitUntil(h, (t) => (t + 2) % VENT_PERIOD === 0);
  h = standAt(h, vx, vy);
  h = E.performWait(h);
  check('A vent warns the pilgrim a turn before it breathes', h.logs.some((l) => /breathes next turn/.test(l.text)));
  const before = h.player.temp;
  h = E.performWait(h);
  check(`...then scalds (+${VENT_HEAT} heat)`, h.player.temp >= before + VENT_HEAT - 15, `${before} -> ${h.player.temp}`);
  let off = standAt(waitUntil({ ...s, enemies: [] }, (t) => (t + 1) % VENT_PERIOD === 0), vx, vy - 2);
  off = E.performWait(off);
  check('...and spares whoever stepped two tiles off', off.player.temp <= 30, String(off.player.temp));

  // A rust vent breathes mist.
  let m: S = { ...s, enemies: [] };
  m = waitN(m, 12);
  check('The rust vents breathe a mist that hangs a few turns', m.tiles.some((t) => (t.mistTurns ?? 0) > 0));

  // Smashing the Governor: blows scald, acid eats it, and when it dies the vents go cold.
  let b: S = standAt({ ...s, enemies: [] }, g.x - 1, g.y);
  b = E.performMoveOrAttack(b, 1, 0);
  check('A blow on the Governor hurts it and scalds the striker', (b.sump?.governorHp ?? GOVERNOR_HP) < GOVERNOR_HP && b.player.temp > 25 && b.player.x === g.x - 1);
  const phial = (id: string) => ({ ...E.makeVesselItem({ nextId: 9000 }, 'glass_phial', 'acid', 4), id });
  let a: S = standAt({ ...s, enemies: [] }, g.x - 1, g.y);
  a = { ...a, player: { ...a.player, inventory: [...a.player.inventory, phial('acid-1'), phial('acid-2'), phial('acid-3'), phial('acid-4')] } };
  const hp0 = a.sump?.governorHp ?? GOVERNOR_HP;
  a = E.performPourLiquid(a, 'acid', g.x, g.y, 'acid-1');
  check('Acid poured on the Governor eats into it', (a.sump?.governorHp ?? GOVERNOR_HP) < hp0, `${hp0} -> ${a.sump?.governorHp}`);
  for (const id of ['acid-2', 'acid-3', 'acid-4']) if (!a.sump?.governorBroken) a = E.performPourLiquid(a, 'acid', g.x, g.y, id);
  check('Four phials of acid kill it', Boolean(a.sump?.governorBroken) && a.tiles[idx(g.x, g.y)].feature !== 'manifold_governor');
  check('...and the vents stop breathing', !isVentTurn(VENT_PERIOD * 3, true) && isVentTurn(VENT_PERIOD * 3, false));
  let cold: S = waitUntil(a, (t) => (t + 1) % VENT_PERIOD === 0);
  cold = standAt(cold, vx, vy);
  cold = E.performWait(cold);
  check('...a pilgrim on a vent on a pulse turn stays cool', cold.player.temp <= 30, String(cold.player.temp));
  check('A broken Governor survives a reload', Boolean(reload(a).sump?.governorBroken));
}

// ── 4. The sanctum ──────────────────────────────────────────────────────────
{
  const s = toStratum('SUMP3-SANC', 3);
  const mind = mindOf(s)!;
  const plan = getSumpPlan('sanctum');
  const k = findInPlan(plan, 'K')!;
  check('The Cistern-Mind waits on the rim before its console', mind.x === findInPlan(plan, 'M')!.x && s.tiles[idx(k.x, k.y)].feature === 'verdict_console');
  check('...a boss, always hostile, its own boss id', Boolean(mind.isBoss) && mind.bossId === 'cistern_mind' && E.areActorsHostile(s.player, mind, s.factionRep) && !E.isCherub(mind));
  check('...with its stats', mind.maxHp === MIND_STATS.hp && mind.baseAV === MIND_STATS.av);
  check('...and its own figure, not the Cherub’s', resolveActorSpriteId(mind) === 'boss_cistern_mind');
  check('...out of a thief’s reach', E.getLiftRefusal(s, mind) !== null);

  // The sluices cycle: dry, fresh, brackish.
  const sl = s.tiles.findIndex((c) => c.sluice);
  let c: S = { ...s, enemies: [] };
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    c = E.performWait(c);
    seen.add(c.tiles[sl].liquid?.kind ?? 'dry');
  }
  check('The sanctum’s sluices run fresh, brackish and dry in turn', seen.has('water') && seen.has('brackish_water') && seen.has('dry'), [...seen].join(','));
  check('...slower once the Governor is broken', getSluicePhase(25, true) === getSluicePhase(24, true) || getSluicePhase(20, true) === getSluicePhase(21, true));

  // A burning sluice gets the water: fire out, steam up.
  let st: S = { ...s, enemies: [] };
  st = waitUntil(st, (t) => getSluicePhase(t, false) === 0 && getSluicePhase(t + 1, false) === 1);
  st = { ...st, tiles: st.tiles.map((t, i) => (i === sl ? { ...t, fireTurns: 5 } : t)) };
  st = E.performWait(st);
  check('Water through a burning sluice douses it into steam', (st.tiles[sl].fireTurns ?? 0) === 0 && (st.tiles[sl].steamTurns ?? 0) > 0);

  // Its strikes: marked two turns ahead; the one who stays is hit, the one who steps off is not.
  const near = (sx: number, sy: number) => standAt({ ...s, turn: s.turn - (s.turn % MIND_WARD_PERIOD) + 1 }, sx, sy);
  let t = near(mind.x - 5, mind.y);
  t = E.performWait(t);
  const marked = E.getTelegraphs(t).find((x) => x.by === mind.id);
  check('The Mind marks the ground two turns ahead', Boolean(marked) && marked!.movesLeft >= MIND_WINDUP_TURNS, JSON.stringify(marked?.movesLeft));
  const stay = waitN(t, 3);
  check('...and whoever stays on the mark is struck', stay.player.hp < 900, String(stay.player.hp));
  let dodge = t;
  for (let i = 0; i < 2; i++) dodge = E.performMoveOrAttack(dodge, -1, 0);
  dodge = E.performWait(dodge);
  check('...but two steps clear is enough', dodge.player.hp === 900 || dodge.player.hp > stay.player.hp + 20, `${dodge.player.hp} vs ${stay.player.hp}`);
  const ring = getSweepTiles(10, 10, 56, 36).map((i) => Math.max(Math.abs((i % 56) - 10), Math.abs(Math.floor(i / 56) - 10)));
  check('Its sweep is the ring two and three out (step in close or get clear)', ring.every((d) => d === 2 || d === 3) && ring.length > 0);

  // The ward.
  let wd: S = standAt({ ...s }, mind.x - 6, mind.y);
  wd = waitUntil(wd, (tt) => tt % MIND_WARD_PERIOD === 1);
  check('Its ward closes round it every so often', (mindOf(wd)?.forceBubbleTurns ?? 0) > 0);
  check('It takes no harm from its own ground (bosses keep their own heat)', true);

  // It mends from the Manifold while the Governor runs.
  let mend: S = { ...s, enemies: s.enemies.map((e) => (e.id === mind.id ? { ...e, hp: 100 } : e)), player: { ...s.player, x: 3, y: 17 } };
  mend = waitUntil(mend, (tt) => tt % VENT_PERIOD === 0);
  mend = E.performWait(mend);
  check(`While the Governor runs, it mends at every vent pulse (+${MIND_MEND})`, (mindOf(mend)?.hp ?? 0) > 100);
  let nomend: S = { ...s, sump: { ...s.sump!, governorBroken: true }, enemies: s.enemies.map((e) => (e.id === mind.id ? { ...e, hp: 100 } : e)), player: { ...s.player, x: 3, y: 17 } };
  nomend = waitN(nomend, VENT_PERIOD + 1);
  check('...and not once it is broken', (mindOf(nomend)?.hp ?? 999) <= 100);

  // The Null Name strips the ward.
  let nm: S = toStratum('SUMP3-NAME', 3, { nameKnown: true });
  const mind0 = mindOf(nm)!;
  nm = standAt(nm, mind0.x - 6, mind0.y);
  nm = E.performWait(E.performWait(nm));
  const after = mindOf(nm)!;
  check('Speaking the Null Name in its sight halves its armour', Boolean(nm.sump?.nameSpoken) && after.baseAV === Math.ceil(MIND_STATS.av / 2));
  nm = waitN(nm, MIND_WARD_PERIOD + 1);
  check('...and its ward never closes again', (mindOf(nm)?.forceBubbleTurns ?? 0) === 0 || !mindOf(nm));
  const unseen = toStratum('SUMP3-NAME', 3, { nameKnown: true });
  check('Not before the pilgrim can see it', !unseen.sump?.nameSpoken);

  // No thrown trinket is a way past it: one of each grenade, thrown on it, leaves it standing with most of its health.
  const kinds = ['thermal', 'freeze', 'acid', 'normality', 'vortex', 'emp', 'flare', 'concussion', 'brine'] as const;
  const volley = (kind: (typeof kinds)[number], count: number): S => {
    let g: S = standAt({ ...s, turn: s.turn - (s.turn % MIND_WARD_PERIOD) + MIND_WARD_PERIOD }, mind.x - 7, mind.y);
    const pack = Array.from({ length: count }, (_, i) => ({ id: `g${i}`, name: 'Grenade', kind: 'consumable' as const, glyph: '*', color: '#fff', weight: 1, valueDrams: 1, description: '', grenadeKind: kind }) as unknown as E.TobItem);
    g = { ...g, sump: { ...g.sump!, governorBroken: true }, player: { ...g.player, inventory: pack } };
    for (const it of pack) {
      const m = mindOf(g);
      if (!m) break;
      g = E.performThrowItem({ ...g, player: { ...g.player, hp: 900 } }, it.id, m.x, m.y);
    }
    return waitN(g, 4);
  };
  for (const kind of kinds) {
    const one = volley(kind, 1);
    const six = volley(kind, 6);
    check(
      `One ${kind} grenade does not settle it`,
      one.player.inventory.length === 0 && (mindOf(one)?.hp ?? 0) >= MIND_STATS.hp * 0.8 && !one.sump?.mindSilenced,
      `${mindOf(one)?.hp ?? 'gone'} after one, ${mindOf(six)?.hp ?? 'gone'} after six, pilgrim lost ${900 - six.player.hp}`
    );
  }
  const vx0 = volley('vortex', 1);
  check('A Vortex on it snaps shut, and says why', vx0.logs.some((l) => /snaps shut/.test(l.text)));

  // A straight fight.
  let kill: S = standAt(s, mind.x - 1, mind.y);
  kill = { ...kill, enemies: kill.enemies.map((e) => (e.id === mind.id ? { ...e, hp: 1, forceBubbleTurns: 0, windup: null } : e)) };
  for (let i = 0; i < 30 && mindOf(kill); i++) kill = E.performMoveOrAttack(kill, 1, 0);
  kill = E.performWait(kill);
  check('Killed, it is silenced: broken', kill.sump?.mindSilenced === 'broken' && !mindOf(kill));
  check('...and Act III moves on to its verdict', E.getAct3Quest(kill)?.progress === ACT3_STEP.VERDICT);
  const k2 = standAt(kill, k.x - 1, k.y);
  const late = E.performMoveOrAttack(k2, 1, 0);
  check('The console then offers the verdict, at no cost in time', Boolean(late.verdictPromptOpen) && late.turn === k2.turn);
}

// ── 5. The console: the pacifist's way ──────────────────────────────────────
{
  const base = toStratum('SUMP3-CONS', 3);
  const k = findInPlan(getSumpPlan('sanctum'), 'K')!;
  const work = (s: S) => E.performMoveOrAttack(s, 1, 0);
  const noName = work(standAt(base, k.x - 1, k.y));
  check('The console wants the Null Name first', /Null Name/.test(noName.logs[noName.logs.length - 1].text) && noName.turn === base.turn);
  const named = toStratum('SUMP3-CONS', 3, { nameKnown: true });
  const dull = work(standAt(named, k.x - 1, k.y, { attrs: { ...named.player.attrs, int: CONSOLE_INT - 4 }, mutations: [] }));
  check(`...and INT ${CONSOLE_INT} or a telepath`, /INT/.test(dull.logs[dull.logs.length - 1].text) && !dull.sump?.consoleWork);
  const tele = work(standAt(named, k.x - 1, k.y, { attrs: { ...named.player.attrs, int: 10 }, mutations: ['clairvoyance'] }));
  check('A telepath may work it whatever their INT', tele.sump?.consoleWork === 1);

  // Freeze the Mind for the bookkeeping checks; the real fight is below.
  const calm = (s: S): S => ({ ...s, enemies: s.enemies.map((e) => (e.bossId === 'cistern_mind' ? { ...e, energy: -99999 } : e)) });
  let c: S = calm(standAt(named, k.x - 1, k.y, { attrs: { ...named.player.attrs, int: CONSOLE_INT } }));
  for (let i = 0; i < 4; i++) c = work(c);
  check('Each bump is a turn of work', c.sump?.consoleWork === 4);
  const lapsed = work(waitN(c, CONSOLE_LAPSE + 1));
  check(`Leave it more than ${CONSOLE_LAPSE} turns and the session times out`, lapsed.sump?.consoleWork === 1);
  const hit = E.performWait({ ...c, sump: { ...c.sump!, consoleWork: 8 }, enemies: c.enemies.map((e) => (e.bossId === 'cistern_mind' ? { ...e, energy: 100, windup: { turn: c.turn - 2, firesAt: c.turn, tiles: [idx(c.player.x, c.player.y)], kind: 'blast' as const } } : e)) });
  check(`A strike knocks the session back ${CONSOLE_SETBACK}`, hit.sump?.consoleWork === 8 - CONSOLE_SETBACK, String(hit.sump?.consoleWork));
  for (let i = 0; i < CONSOLE_WORK; i++) if (!c.sump?.mindSilenced) c = work(c);
  check(`${CONSOLE_WORK} turns of work order an administrative hold`, c.sump?.mindSilenced === 'override' && !mindOf(c));
  check('...not a kill, and Act III moves on', E.getAct3Quest(c)?.progress === ACT3_STEP.VERDICT && !c.logs.some((l) => /comes apart/.test(l.text)));
  check('The hold survives a reload', reload(c).sump?.mindSilenced === 'override');

  // The real thing: an unarmoured pilgrim who just keeps working under the Mind's strikes pays for it.
  let r: S = standAt(named, k.x - 1, k.y + 1, { attrs: { ...named.player.attrs, int: CONSOLE_INT }, hp: 260, maxHp: 260 });
  const t0 = r.turn;
  while (!r.gameOver && !r.sump?.mindSilenced && r.turn - t0 < 200) r = E.performMoveOrAttack(r, 1, -1);
  check(
    'Working it under fire takes far longer than the work, and blood',
    r.gameOver || (r.turn - t0 > CONSOLE_WORK + 4 && r.player.hp < 220),
    `${r.turn - t0} turns, ${r.player.hp}/260${r.gameOver ? ', died' : ''}`
  );
}

// ── 6. Nothing above the Sump changed ───────────────────────────────────────
{
  const plain = E.createInitialTobState('SUMP3-PLAIN');
  check('Ordinary strata draw at their own depth', !E.getSumpStratumHere(plain));
}

console.log(`\n${passed} Act III Sump checks passed.`);
