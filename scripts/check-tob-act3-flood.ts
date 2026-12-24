/**
 * Act III, step 5: the Flood's branch. The drowned scout and the anathema, the towns' shut doors, the Sump's
 * intake held by a brood of brine crabs and a Kiln Zealot band (each way past them), the Spillway's other feud,
 * and the verdict on a drowned basin.
 * Run: npx tsx scripts/check-tob-act3-flood.ts
 */
import * as E from '../src/utils/tobEngine';
import { FEUDS } from '../src/utils/tob/tobFeuds';
import { getCreatureLore } from '../src/utils/tob/tobLore';
import {
  ACT3_STEP,
  ANATHEMA_GUILD_REP,
  ANATHEMA_ZEALOT_REP,
  FLOOD_ENGINEER_NAME,
  FLOOD_LAYOUT,
  FLOOD_LEAD_NAME,
  FLOOD_SPILLWAY_FEUD,
  INTAKE_BROOD_NAME,
  INTAKE_MOTHER_NAME,
  KEY_ROD_ID,
  LEASE_FOLIO_ID,
  SHUN_GUILD_REP,
  SHUN_LINE,
  SUMP_CHIME_TURNS,
  SUMP_LAYOUT,
  VERDICT_CONSEQUENCES,
  VERDICT_STANDING,
  VERDICT_SUMMARY,
  describeAct3Step,
  findInPlan,
  getAct3StepsDone,
  getAnathemaGuildRep,
  getSumpPlan,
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
const waitN = (s: S, n: number): S => {
  for (let i = 0; i < n; i++) s = E.performWait(s);
  return s;
};
const OX = Math.floor((E.SURFACE_MAP_W - 40) / 2);
const OY = Math.floor((E.SURFACE_MAP_H - 25) / 2);
const W = E.SURFACE_MAP_W;
const at = (p: { x: number; y: number }) => ({ x: p.x + OX, y: p.y + OY });
const tileAt = (s: S, p: { x: number; y: number }) => s.tiles[p.y * W + p.x];
const standAt = (s: S, p: { x: number; y: number }, extra: Partial<E.TobActor> = {}): S => ({
  ...s,
  player: { ...s.player, x: p.x, y: p.y, hp: 900, maxHp: 900, ...extra },
});
const named = (s: S, name: string) => s.enemies.filter((e) => e.name === name);
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const rep = (s: S, f: E.FactionId) => s.factionRep[f] ?? 0;
const said = (s: S, re: RegExp) => s.logs.some((l) => re.test(l.text));

/** A Flood run whose news has arrived, standing in the Deep Sump with its tenants placed. */
function inSump(seed: string, ending: 'flood' | 'weir' = 'flood'): S {
  let s = E.createInitialTobState(seed);
  s = { ...s, pylonEnding: ending, sump: { chimeAt: s.turn + 2 } };
  s = waitN(s, 3);
  const t = s.overworld.find((o) => o.landmarkId === 'deep_sump')!;
  return E.performWait(E.performEnterZone({ ...E.performExitToOverworld(s), owX: t.x, owY: t.y }));
}

// ── 1. The news and the anathema ─────────────────────────────────────────────
{
  const old = reload({ ...E.createInitialTobState('FLOOD-OLD'), pylonEnding: 'flood', sump: undefined });
  check('A Flood save from before its Act III gets the news an hour after it loads', old.sump?.chimeAt === old.turn + SUMP_CHIME_TURNS && !old.sump?.anathema);

  let s: S = { ...E.createInitialTobState('FLOOD-NEWS'), pylonEnding: 'flood' };
  s = { ...s, sump: { chimeAt: s.turn + 3 }, factionRep: { ...s.factionRep, merchants: 180, zealots: 20 } };
  const before = s;
  s = waitN(s, 5);
  check('The drowned scout opens Act III and charts the Sump', E.getAct3Quest(s)?.giver === 'a drowned scout' && s.overworld.some((t) => t.landmarkId === 'deep_sump') && said(s, /scout washes up/) && !said(s, /chime rolls up/));
  check('The anathema costs the Zealots’ and the Guild’s standing', rep(s, 'zealots') === rep(before, 'zealots') - ANATHEMA_ZEALOT_REP && rep(s, 'merchants') === getAnathemaGuildRep(rep(before, 'merchants')) && getAnathemaGuildRep(400) === 400 - ANATHEMA_GUILD_REP && getAnathemaGuildRep(345) < SHUN_GUILD_REP);
  const later = waitN(s, 10);
  check('...once', rep(later, 'zealots') === rep(s, 'zealots') && rep(later, 'merchants') === rep(s, 'merchants'));
  const again = waitN(reload(s), 3);
  check('...and not again after a reload', rep(again, 'zealots') === rep(s, 'zealots') && again.sump?.anathema === true);
  check('It never turns the towns hostile, nor lifts a grudge', getAnathemaGuildRep(40) === 0 && getAnathemaGuildRep(0) === 0 && getAnathemaGuildRep(-70) === -70);

  let w: S = { ...E.createInitialTobState('FLOOD-NEWS'), pylonEnding: 'weir' };
  const zeal = rep(w, 'zealots');
  w = waitN({ ...w, sump: { chimeAt: w.turn + 1 } }, 3);
  check('The Weir’s chime brings no anathema', !w.sump?.anathema && rep(w, 'zealots') === zeal && said(w, /chime rolls up/));
}

// ── 2. The towns shut their doors ────────────────────────────────────────────
{
  let town: S = E.createInitialTobState('FLOOD-TOWN');
  const folk = town.enemies.filter((e) => e.isMerchant && !e.isFollower);
  const worker = folk.find((e) => E.getContractOffer(town, e) !== null);
  const smith = folk.find((e) => E.getTownRepairQuote(town, e) !== null);
  check('Before it, someone in town has work', Boolean(worker), worker?.name);
  town = { ...town, pylonEnding: 'flood', sump: { chimeAt: 1, charted: true, anathema: true }, factionRep: { ...town.factionRep, merchants: SHUN_GUILD_REP - 1 } };
  check('Under the anathema no one offers any', folk.every((e) => E.getContractOffer(town, e) === null && E.getQuestInterest(town, e) !== 'offer'));
  check('...no one mends rust', !smith || E.getTownRepairQuote(town, smith) === null, smith?.name ?? 'no smith here');
  check('...and they say why', E.getTownAdvice(town, worker!) === SHUN_LINE);
  check('They still trade, and are not hostile', folk.filter((e) => e.faction === 'merchants').every((e) => E.canTradeWith(town, e)));
  const mended = { ...town, factionRep: { ...town.factionRep, merchants: SHUN_GUILD_REP } };
  check('Guild standing 50 opens the doors again', E.getContractOffer(mended, worker!) !== null);
  check('...and so does a verdict', E.getContractOffer({ ...town, sump: { ...town.sump!, verdict: 'ratify', ledger: 'basin' } }, worker!) !== null);
}

// ── 3. The drowned intake ────────────────────────────────────────────────────
const base = inSump('FLOOD-SUMP');
const weir = inSump('FLOOD-SUMP', 'weir');
const throat = at(FLOOD_LAYOUT.mother);
{
  check('Arriving moves Act III to its seals, in the Flood’s words', E.getAct3Quest(base)?.progress === ACT3_STEP.SEALS && /Intake-Mother/.test(E.getQuestTask(base, E.getAct3Quest(base)!)) && !/Bio-Plug|audit engineer/.test(E.getQuestTask(base, E.getAct3Quest(base)!)));
  check('No plug, no flotsam, no audit', !base.tiles.some((t) => t.feature === 'bio_plug' || t.feature === 'flotsam') && !base.enemies.some((e) => e.auditTruce));
  check('Brine lies over the threshold and the ground outside', tileAt(base, throat).liquid?.kind === 'brackish_water' && base.tiles.filter((t) => t.liquid?.kind === 'brackish_water').length > weir.tiles.filter((t) => t.liquid?.kind === 'brackish_water').length + 40);
  // Wild growth may differ (more creatures roll first); what is built may not.
  const built = (t: E.TileCell) => `${t.kind}|${t.kind === 'floor' ? '' : t.feature ?? ''}|${t.kind === 'wall' ? t.material : ''}`;
  const c = SUMP_LAYOUT.collar;
  let differ = 0;
  for (let y = c.y0; y <= c.y1; y++)
    for (let x = c.x0; x <= c.x1; x++) {
      if ((x === SUMP_LAYOUT.plug.x && y === SUMP_LAYOUT.plug.y) || (x === SUMP_LAYOUT.mouth.x && y === SUMP_LAYOUT.mouth.y)) continue;
      if (built(tileAt(base, at({ x, y }))) !== built(tileAt(weir, at({ x, y })))) differ++;
    }
  check('The collar, stone, gate and shaft are the Weir’s own', differ === 0, `${differ} differ`);
  const mother = named(base, INTAKE_MOTHER_NAME);
  check('The Intake-Mother fills the throat, two of its brood before it', mother.length === 1 && cheb(mother[0], throat) === 0 && named(base, INTAKE_BROOD_NAME).length === 2);
  const lead = named(base, FLOOD_LEAD_NAME)[0];
  const eng = named(base, FLOOD_ENGINEER_NAME)[0];
  check('Five Kiln Zealots hold the camp; the Prior has the folio, the Lock-Breaker the key-rod', base.enemies.filter((e) => e.holds?.watch && e.faction === 'zealots').length === 5 && lead.inventory.some((i) => i.id === LEASE_FOLIO_ID) && eng.inventory.some((i) => i.id === KEY_ROD_ID));
  check('...and mean the pilgrim harm', E.isHostileToPlayer(base, lead));
  check('The throat counts as shut', !base.sump?.plugOpen);
  const spots = (s: S) => s.enemies.filter((e) => e.holds).map((e) => `${e.id}:${e.x},${e.y}`).join(' ');
  const far = standAt({ ...base, enemies: base.enemies.filter((e) => e.holds) }, at({ x: 4, y: 22 }));
  const waited = waitN(far, 25);
  check('Unseen, neither band leaves its place or fights the other', spots(waited) === spots(far));
  const seen = waitN(standAt(far, at({ x: 9, y: 12 })), 3);
  check('In sight, the Zealots come for the pilgrim', named(seen, FLOOD_LEAD_NAME)[0].hp > 0 && seen.enemies.filter((e) => e.holds?.watch).some((e) => e.holds!.post !== e.y * W + e.x || e.aiState === 'hunting'));
  check('...the brood does not', cheb(named(seen, INTAKE_MOTHER_NAME)[0], throat) === 0);
  const back = reload(base);
  check('It all survives a reload', JSON.stringify(back.sump) === JSON.stringify(base.sump) && named(back, INTAKE_MOTHER_NAME)[0]?.holds?.brood === true && !back.tiles.some((t) => t.feature === 'bio_plug'));
  const away = E.performExitToOverworld(standAt(base, at(SUMP_LAYOUT.up)));
  const again = E.performWait(E.performEnterZone(away));
  check('Left and come back to, it is the same drowned ground, not tenanted twice', named(again, INTAKE_MOTHER_NAME).length === 1 && tileAt(again, throat).liquid?.kind === 'brackish_water' && !again.tiles.some((t) => t.feature === 'bio_plug'));
  check('Each of the four has its own Look line', new Set([INTAKE_MOTHER_NAME, INTAKE_BROOD_NAME, FLOOD_LEAD_NAME, FLOOD_ENGINEER_NAME].map((n) => getCreatureLore(n))).size === 4);
}

// ── 4. The ways past the throat ──────────────────────────────────────────────
/** The brood alone, so each way is tested on its own. */
const quiet: S = { ...base, enemies: base.enemies.filter((e) => e.holds?.brood) };
const mouth = at(SUMP_LAYOUT.mouth);
const insideAt = at({ x: SUMP_LAYOUT.plug.x + 1, y: SUMP_LAYOUT.plug.y });
{
  // Cut through.
  let k: S = standAt({ ...quiet, enemies: quiet.enemies.filter((e) => e.name === INTAKE_MOTHER_NAME).map((e) => ({ ...e, hp: 1, baseAV: 0, baseDV: -60 })) }, mouth);
  for (let i = 0; i < 6 && named(k, INTAKE_MOTHER_NAME).length > 0; i++) k = E.performMoveOrAttack(k, 1, 0, true);
  k = E.performWait(k);
  check('Killed, the Intake-Mother leaves the throat open', named(k, INTAKE_MOTHER_NAME).length === 0 && k.sump?.plugOpen === true && said(k, /Nothing holds the Sump/));

  // Won over: a Mother on the pilgrim's side holds nothing against them.
  const won = E.performWait(standAt({ ...quiet, enemies: quiet.enemies.map((e) => (e.name === INTAKE_MOTHER_NAME ? { ...e, isFollower: true } : e)) }, at({ x: 12, y: 9 })));
  check('Beguiled or recruited, it no longer shuts the throat', won.sump?.plugOpen === true);

  // Fresh water, poured over it.
  const lone: S = { ...quiet, enemies: quiet.enemies.filter((e) => e.name === INTAKE_MOTHER_NAME) };
  let c = standAt(lone, mouth, { waterDrams: 40 });
  c = E.performPourLiquid(c, 'water', throat.x, throat.y);
  check('Fresh water calms it', (named(c, INTAKE_MOTHER_NAME)[0].calmTurns ?? 0) > 0);
  let n = 0;
  while (cheb(named(c, INTAKE_MOTHER_NAME)[0], throat) < 2 && n++ < 15) c = E.performWait(c);
  check('...and it goes off to its pool inside the collar', cheb(named(c, INTAKE_MOTHER_NAME)[0], throat) >= 2 && c.player.hp > 0, `${n} turns`);
  c = E.performMoveOrAttack(E.performMoveOrAttack(c, 1, 0), 1, 0);
  check('...so the pilgrim walks in and the seal is open', c.player.x === insideAt.x && c.sump?.plugOpen === true);
  const settled = waitN({ ...c, player: { ...c.player, x: at({ x: 28, y: 9 }).x, y: at({ x: 28, y: 9 }).y } }, 140);
  check('The calm over, it stays by its pool and leaves the throat alone', cheb(named(settled, INTAKE_MOTHER_NAME)[0], throat) >= 2);
  const brine = E.performPourLiquid(standAt({ ...lone, player: { ...lone.player, inventory: [...lone.player.inventory] } }, mouth, { waterDrams: 0 }), 'water', throat.x, throat.y);
  check('No water, no calm', !(named(brine, INTAKE_MOTHER_NAME)[0].calmTurns ?? 0));

  // Meat: one body draws the whole brood.
  const from = at({ x: 16, y: 9 });
  const meatAt = at({ x: 18, y: 13 });
  const corpse = { id: 'meat', name: 'Cave Rat Corpse', kind: 'consumable', glyph: '%', color: '#a3a380', weight: 5, valueDrams: 1, corpse: { of: 'Cave Rat', maxHp: 9, diedTurn: quiet.turn, faction: 'beasts' } } as unknown as E.TobItem;
  let m = standAt(quiet, from, { inventory: [corpse] });
  m = E.performThrowItem(m, 'meat', meatAt.x, meatAt.y);
  let t = 0;
  while (t++ < 12 && cheb(named(m, INTAKE_MOTHER_NAME)[0], throat) < 3) m = E.performWait(m);
  check('One thrown body draws the Mother out of the throat after its brood', cheb(named(m, INTAKE_MOTHER_NAME)[0], throat) >= 3 && m.enemies.some((e) => e.feeding), `${t} turns`);
  // Round the meal by the north and in.
  for (const [dx, dy] of [[1, 0], [1, 0], [1, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 0]] as const) m = E.performMoveOrAttack(m, dx, dy);
  check('...long enough to walk round the meal and in', m.sump?.plugOpen === true && m.player.x > throat.x, `${m.player.x - OX},${m.player.y - OY}`);

  // A host of its own kind.
  const crab = { ...named(quiet, INTAKE_BROOD_NAME)[0], id: 'host', name: 'Brine Crab', holds: undefined, isPlayer: true };
  const body = { ...quiet.player, id: 'body', isPlayer: false, isDormantBody: true, x: at({ x: 5, y: 5 }).x, y: at({ x: 5, y: 5 }).y, hp: 900, maxHp: 900 };
  let h: S = {
    ...quiet,
    player: { ...quiet.player, ...crab, abilities: [], inventory: [], x: mouth.x, y: mouth.y, hp: 60, maxHp: 60 } as E.TobActor,
    enemies: [...quiet.enemies, body as E.TobActor],
    domination: { originalBodyId: 'body', turnsLeft: 40, bodyHpStart: 900 } as unknown as S['domination'],
  };
  h = E.performMoveOrAttack(E.performMoveOrAttack(h, 1, 0), 1, 0);
  check('A dominated crab walks in through its own kind', h.sump?.plugOpen === true && said(h, /borrowed legs/) && h.player.hp === 60, `${h.player.x - OX},${h.player.y - OY}`);
  const open = waitN({ ...h, player: { ...h.player, x: at({ x: 28, y: 9 }).x, y: at({ x: 28, y: 9 }).y } }, 14);
  check('...and the throat is left clear for the body outside', !open.enemies.some((e) => e.holds && (cheb(e, throat) === 0 || cheb(e, mouth) === 0)));
}

// ── 5. The other two seals, and the way down ─────────────────────────────────
{
  const folio = named(base, FLOOD_LEAD_NAME)[0].inventory.find((i) => i.id === LEASE_FOLIO_ID)!;
  const rod = named(base, FLOOD_ENGINEER_NAME)[0].inventory.find((i) => i.id === KEY_ROD_ID)!;
  const bare: S = { ...base, enemies: [] };
  const gateSide = at({ x: SUMP_LAYOUT.gate.x - 1, y: SUMP_LAYOUT.gate.y });
  const shut = E.performMoveOrAttack(standAt({ ...bare, sump: { ...bare.sump! } }, gateSide, { attrs: { ...bare.player.attrs, int: 10 } }), 1, 0);
  check('The gate names who has its key now', said(shut, new RegExp(FLOOD_ENGINEER_NAME)));
  let s = standAt({ ...bare, player: { ...bare.player, inventory: [...bare.player.inventory, folio, rod] } }, at({ x: SUMP_LAYOUT.leaseStone.x, y: SUMP_LAYOUT.leaseStone.y + 1 }));
  s = E.performMoveOrAttack(E.performWait(s), 0, -1);
  check('The Prior’s folio gives the name, and the stone drains the shaft', s.sump?.namePath === 'folio' && s.sump.drained === true);
  s = E.performMoveOrAttack(standAt(s, gateSide), 1, 0);
  s = E.performWait(s);
  check('With the key-rod turned, all three are open and Act III goes down', s.sump?.gateOpen === true && E.getAct3Quest(s)?.progress === ACT3_STEP.DESCEND);

  const down = E.performWait(E.performStairs(standAt(s, at(SUMP_LAYOUT.shaft)), 'down'));
  const band = down.enemies.filter((e) => e.feud);
  const sides = new Set(band.map((e) => e.faction));
  check('The Spillway’s feud is scavengers against the brine’s hunters', down.depth === 1 && sides.size === 2 && sides.has(FLOOD_SPILLWAY_FEUD.a) && sides.has(FLOOD_SPILLWAY_FEUD.b), [...sides].join('/'));
  check('...and no other stratum can roll it', !FEUDS.some((f) => f.id === FLOOD_SPILLWAY_FEUD.id));
  let f = down;
  for (const e of band.filter((x) => x.faction === FLOOD_SPILLWAY_FEUD.b)) {
    f = { ...f, player: { ...f.player, hp: 900, maxHp: 900, attrs: { ...f.player.attrs, str: 60 } }, enemies: f.enemies.map((x) => ({ ...x, energy: x.id === e.id ? x.energy : -900, ...(x.id === e.id ? { hp: 1, baseAV: 0, baseDV: -90 } : {}) })) };
    const foe = f.enemies.find((x) => x.id === e.id);
    if (!foe) continue;
    const w = E.getMapDims(f).w;
    const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].find(([dx, dy]) => f.tiles[(foe.y - dy) * w + foe.x - dx]?.kind === 'floor' && !f.enemies.some((x) => x.x === foe.x - dx && x.y === foe.y - dy))!;
    f = { ...f, player: { ...f.player, x: foe.x - spot[0], y: foe.y - spot[1] } };
    for (let i = 0; i < 5 && f.enemies.some((x) => x.id === e.id); i++) f = E.performMoveOrAttack({ ...f, enemies: f.enemies.map((x) => (x.id === e.id ? { ...x, hp: 1 } : x)) }, spot[0], spot[1], true);
  }
  f = E.performWait(f);
  check('The pack fought beside settles across the stairs', f.sump?.spillwaySide === FLOOD_SPILLWAY_FEUD.a && f.sump.spillwayHeld === true && said(f, /settle across the stairs/), JSON.stringify(f.sump));
}

// ── 6. The verdict on a drowned basin ────────────────────────────────────────
function atConsole(seed: string, extra: Partial<Sump>): S {
  let s = inSump(seed);
  s = E.performWait({ ...s, sump: { ...s.sump!, plugOpen: true, drained: true, gateOpen: true, ...extra } });
  for (let d = 0; d < 3; d++) {
    const { w } = E.getMapDims(s);
    const dn = s.tiles.findIndex((c) => c.kind === 'stairs_down');
    s = { ...s, player: { ...s.player, x: dn % w, y: Math.floor(dn / w), hp: 900, maxHp: 900 }, enemies: [] };
    s = E.performStairs(s, 'down');
  }
  const k = findInPlan(getSumpPlan('sanctum'), 'K')!;
  return E.performWait({ ...s, enemies: [], sump: { ...s.sump!, mindSilenced: 'broken' }, player: { ...s.player, x: k.x - 1, y: k.y } });
}
/** Ground never walked, entered now. */
function freshGround(s: S): S {
  const out = s.depth > 0 ? { ...s, depth: 0 } : s;
  const t = out.overworld.find((o) => o.biome === 'salt_dunes' && !o.landmarkId && !o.settlementId && o.historicSiteSultanIdx === undefined && !Object.keys(out.zoneCache).some((k) => k.startsWith(`${o.x},${o.y}`)))!;
  return E.performEnterZone({ ...out, viewMode: 'overworld', roadOffer: null, owX: t.x, owY: t.y } as S);
}
const brineTiles = (s: S) => s.tiles.filter((t) => t.liquid?.kind === 'brackish_water').length;
{
  let s = atConsole('FLOOD-VERDICT', { nameKnown: true });
  // The Mind was silenced by hand, so fill the sluices by hand too: what they settle on should show.
  s = { ...s, tiles: s.tiles.map((t) => (t.sluice ? { ...t, liquid: { kind: 'water' as const, drams: 8 } } : t)) };
  check('Under the Flood the ledger is no one’s', E.getVerdictLedger(s) === 'basin' && E.getVerdictOutcomeOf(s, 'ratify') === 'basin' && E.getVerdictOutcomeOf(s, 'shatter') === 'ebb');
  check('Ratifying still needs the Null Name', E.getVerdictRefusal({ ...s, sump: { ...s.sump!, nameKnown: false } }, 'ratify') !== null);
  const r = E.performResolveVerdict(E.performMoveOrAttack(s, 1, 0), 'ratify');
  const moved = (a: S, b: S, m: Record<string, number>) => Object.entries(m).every(([f, d]) => rep(b, f as E.FactionId) === rep(a, f as E.FactionId) + d);
  check('Ratified, the wild gains and the Zealots and Guild lose', r.sump?.ledger === 'basin' && moved(s, r, VERDICT_STANDING.basin));
  const q = r.quests.find((x) => x.kind === 'act3')!;
  check('Act III closes and the journal says so', q.completed && E.getQuestTask(r, q) === VERDICT_SUMMARY.basin);
  check('The sluices settle on brine', r.tiles.some((t) => t.sluice && t.liquid) && r.tiles.filter((t) => t.sluice && t.liquid).every((t) => t.liquid!.kind === 'brackish_water'));
  check('It survives a reload', reload(r).sump?.ledger === 'basin');

  const e = E.performResolveVerdict(E.performMoveOrAttack(s, 1, 0), 'shatter');
  check('Shattered, the Zealots and Guild gain and the Templars and Insects lose', e.sump?.verdict === 'shatter' && moved(s, e, VERDICT_STANDING.ebb) && Boolean(e.cherubBroken));
  check('...and the journal tells the Flood’s version', E.getQuestTask(e, e.quests.find((x) => x.kind === 'act3')!) === VERDICT_SUMMARY.ebb && !VERDICT_CONSEQUENCES.ebb.some((l) => /Weir|audit/.test(l)));

  const kept = freshGround(r);
  const ebbed = freshGround(e);
  check('Ratified, fresh ground still floods; shattered, it does not', brineTiles(kept) > 20 && brineTiles(ebbed) < brineTiles(kept) / 3, `${brineTiles(kept)} / ${brineTiles(ebbed)} brine tiles`);
  check('...and is no wilder', ebbed.enemies.length < kept.enemies.length, `${kept.enemies.length} / ${ebbed.enemies.length} creatures`);
  check('Brine still drinks clean after either', E.drinksBrineClean(kept) && E.drinksBrineClean(ebbed));
}

// ── 7. The Weir is as it was ─────────────────────────────────────────────────
{
  check('A Weir Sump keeps its plug and audit', weir.tiles.some((t) => t.feature === 'bio_plug') && weir.enemies.filter((e) => e.auditTruce).length === 5 && !weir.enemies.some((e) => e.holds));
  check('...and its words', /Bio-Plug/.test(describeAct3Step(ACT3_STEP.SEALS, E.getSumpSeals(weir))) && /audit/.test(getAct3StepsDone(1, false)[0]) && !/audit/.test(getAct3StepsDone(1, true)[0]));
  check('...and its verdicts', E.getVerdictOutcomeOf(weir, 'shatter') === 'shatter' && ['charter', 'guild'].includes(E.getVerdictOutcomeOf(weir, 'ratify')));
}

console.log(`\n${passed} checks passed`);
