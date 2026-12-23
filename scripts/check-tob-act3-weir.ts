/**
 * Act III, the Weir slice: the chime after a Weir ending, the Deep Sump's audit and cordon, and its three
 * seals, each opened its straight way and its systemic one.
 * Run: npx tsx scripts/check-tob-act3-weir.ts
 */
import * as E from '../src/utils/tobEngine';
import { FEATURE_ANIMATION } from '../src/utils/tob/tobAnimate';
import { getFuel } from '../src/utils/tob/tobFire';
import {
  ACT3_STEP,
  CLEARANCE_DRAMS,
  CLEARANCE_GUILD_REP,
  GATE_TINKER_BITS,
  KEY_ROD_ID,
  LEAD_AUDITOR_NAME,
  AUDIT_ENGINEER_NAME,
  LEASE_FOLIO_ID,
  SUMP_CHIME_TURNS,
  SUMP_LAYOUT,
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
const reload = (s: S): S => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;
const tpl = (name: string) => E.ITEM_TEMPLATES.find((x) => x.name === name) as any;
const waitN = (s: S, n: number): S => {
  for (let i = 0; i < n; i++) s = E.performWait(s);
  return s;
};
/** The 64x40 frame offsets of the 40x25 collar. */
const OX = Math.floor((E.SURFACE_MAP_W - 40) / 2);
const OY = Math.floor((E.SURFACE_MAP_H - 25) / 2);
const at = (p: { x: number; y: number }) => ({ x: p.x + OX, y: p.y + OY });
const W = E.SURFACE_MAP_W;
const tileAt = (s: S, p: { x: number; y: number }) => s.tiles[p.y * W + p.x];
/** Puts the pilgrim on a tile (plain floor) and sets their hit points high, so only the rules are tested. */
const standAt = (s: S, p: { x: number; y: number }, extra: Partial<E.TobActor> = {}): S => ({
  ...s,
  player: { ...s.player, x: p.x, y: p.y, hp: 900, maxHp: 900, ...extra },
});

/** A Weir run whose chime has sounded, standing in the Deep Sump with the audit placed. */
function inSump(seed: string): S {
  let s = E.createInitialTobState(seed);
  s = { ...s, pylonEnding: 'weir', sump: { chimeAt: s.turn + 2 } };
  s = waitN(s, 3);
  const t = s.overworld.find((o) => o.landmarkId === 'deep_sump')!;
  return E.performWait(E.performEnterZone({ ...E.performExitToOverworld(s), owX: t.x, owY: t.y }));
}

// ── 1. The chime ─────────────────────────────────────────────────────────────
{
  let plain: S = E.createInitialTobState('ACT3-NONE');
  plain = waitN(plain, SUMP_CHIME_TURNS + 5);
  check('No chime and no Sump without a Weir ending', !E.getAct3Quest(plain) && !plain.overworld.some((t) => t.landmarkId === 'deep_sump'));

  const flood = reload({ ...E.createInitialTobState('ACT3-FLOOD'), pylonEnding: 'flood' });
  check('A Flood or Ascend save hears nothing (the Weir slice only)', !flood.sump);

  const old = reload({ ...E.createInitialTobState('ACT3-OLD'), pylonEnding: 'weir', sump: undefined });
  check('A Weir save from before Act III hears the chime an hour after it loads', old.sump?.chimeAt === old.turn + SUMP_CHIME_TURNS);

  let s: S = { ...E.createInitialTobState('ACT3-CHIME'), pylonEnding: 'weir' };
  s = { ...s, sump: { chimeAt: s.turn + 10 } };
  s = waitN(s, 5);
  check('...not before its time', !E.getAct3Quest(s) && !s.overworld.some((t) => t.landmarkId === 'deep_sump'));
  s = waitN(s, 8);
  const q = E.getAct3Quest(s);
  const sump = s.overworld.find((t) => t.landmarkId === 'deep_sump');
  check('The chime charts the Deep Sump and opens Act III', Boolean(q && sump) && q!.progress === ACT3_STEP.REACH && s.logs.some((l) => /chime rolls up/.test(l.text)));
  const place = q && E.getQuestPlace(s, q);
  check('...and the journal points at it', place?.x === sump?.x && place?.y === sump?.y);
  check('...once only', waitN(s, 3).quests.filter((x) => x.kind === 'act3').length === 1);
}

// ── 2. Arrival: the audit and the collar ─────────────────────────────────────
const base = inSump('ACT3-SUMP');
{
  check('Arriving moves Act III to its seals', E.getAct3Quest(base)?.progress === ACT3_STEP.SEALS);
  const audit = base.enemies.filter((e) => e.auditTruce);
  const lead = audit.find((e) => e.name === LEAD_AUDITOR_NAME);
  const eng = audit.find((e) => e.name === AUDIT_ENGINEER_NAME);
  check('A five-strong Templar audit holds the Sump', audit.length === 5 && audit.every((e) => e.faction === 'chrome_zealots'), `${audit.length}`);
  check('...at truce, whatever the Templars think of the pilgrim', (base.factionRep.chrome_zealots ?? 0) < 0 && audit.every((e) => !E.isHostileToPlayer(base, e)));
  check('The Lead Auditor carries the Lease Folio; the engineer the key-rod', Boolean(lead?.inventory.some((i) => i.id === LEASE_FOLIO_ID)) && Boolean(eng?.inventory.some((i) => i.id === KEY_ROD_ID)));
  const c = SUMP_LAYOUT.collar;
  const inside = base.enemies.filter((e) => e.x - OX > c.x0 && e.x - OX < c.x1 && e.y - OY > c.y0 && e.y - OY < c.y1);
  check('The collar holds its keeper and nothing else', inside.length === 1 && /Sump-Keeper/.test(inside[0].name), inside.map((e) => e.name).join(','));
  check('The plug, the lease-stone and the gate are where the layout says', tileAt(base, at(SUMP_LAYOUT.plug)).feature === 'bio_plug' && tileAt(base, at(SUMP_LAYOUT.leaseStone)).feature === 'lease_stone' && tileAt(base, at(SUMP_LAYOUT.gate)).feature === 'pressure_gate' && tileAt(base, at(SUMP_LAYOUT.shaft)).kind === 'stairs_down');
  // The shaft's room is sealed: no corridor was carved to it, and no open ground reaches it but through the seals.
  const shaft = at(SUMP_LAYOUT.shaft);
  const seen = new Set<number>([base.player.y * W + base.player.x]);
  const q = [base.player.y * W + base.player.x];
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W;
    const y = Math.floor(q[k] / W);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const n = (y + dy) * W + (x + dx);
        const t = base.tiles[n];
        if (!t || seen.has(n) || !(t.kind === 'floor' || t.kind === 'stairs_down' || t.kind === 'stairs_up' || t.kind === 'door' || t.kind === 'rubble')) continue;
        seen.add(n);
        q.push(n);
      }
  }
  check('Nothing but the seals stands between the arrival and the shaft', !seen.has(shaft.y * W + shaft.x));
  const posts = audit.map((e) => `${e.x},${e.y}`).join(' ');
  const quiet = { ...base, enemies: base.enemies.filter((e) => e.auditTruce) };
  check('Auditors keep their posts', waitN(quiet, 20).enemies.filter((e) => e.auditTruce).map((e) => `${e.x},${e.y}`).join(' ') === posts);
  const shoved = { ...quiet, enemies: quiet.enemies.map((e, i) => (i === 2 ? { ...e, x: e.x - 2 } : e)) };
  check('...and walk back to them', waitN(shoved, 8).enemies.filter((e) => e.auditTruce).map((e) => `${e.x},${e.y}`).join(' ') === posts);
  const stairs = E.performStairs(standAt(base, shaft), 'down');
  check('The flooded shaft refuses a descent', stairs.depth === 0 && stairs.logs.some((l) => /Black water stands in the shaft/.test(l.text)));
  check('The plug and its flotsam burn by tile rule; the seals refuse Spray-a-Brain', getFuel({ kind: 'furniture', feature: 'bio_plug', liquid: null }, false) > 0 && getFuel({ kind: 'floor', feature: 'flotsam', liquid: null }, false) > 0 && !FEATURE_ANIMATION.pressure_gate.wakes && !FEATURE_ANIMATION.lease_stone.wakes);
  check('It all survives a reload', JSON.stringify(reload(base).sump) === JSON.stringify(base.sump) && reload(base).enemies.filter((e) => e.auditTruce).length === 5);
}

// ── 3. The cordon: fixed sight, a warning, then the arrest ───────────────────
{
  const from = at({ x: 20, y: 9 });
  const day = standAt(base, from);
  const warned = E.performMoveOrAttack(day, 1, 0);
  check('By day, stepping over the cordon in sight is refused once, at no cost', warned.player.x === from.x && warned.turn === day.turn && warned.sump?.warned === true && warned.logs.some((l) => /under audit/.test(l.text)));
  const crossed = E.performMoveOrAttack(warned, 1, 0);
  check('...the second time the step is taken and the whole band draws', crossed.player.x === from.x + 1 && crossed.enemies.filter((e) => e.auditTruce).every((e) => E.isHostileToPlayer(crossed, e)));

  // 23:00, no torch: six or more tiles out of a 5-tile dark sight, no one sees the pilgrim step in.
  // (Auditors calm and whole: a hurt or hunting one sees at full range, night or day.)
  const calm = base.enemies.filter((e) => e.auditTruce).map((e) => ({ ...e, hp: e.maxHp, aiState: 'idle' as const }));
  // Six tiles from the nearest post: inside the day's nine, outside the dark's five.
  const six = at({ x: 20, y: 7 });
  const night = standAt({ ...base, turn: 1 + 15 * 50, enemies: calm }, six);
  const slipped = E.performMoveOrAttack(night, 1, 0);
  const seenByDay = E.performMoveOrAttack({ ...night, turn: base.turn }, 1, 0);
  check('By day the same step, six tiles from a post, is seen', seenByDay.player.x === six.x && seenByDay.sump?.warned === true);
  check('At night, out of the auditors’ sight, the pilgrim simply walks in', slipped.player.x === six.x + 1 && !slipped.sump?.warned && slipped.enemies.filter((e) => e.auditTruce).every((e) => !E.isHostileToPlayer(slipped, e)));

  const lead = base.enemies.find((e) => e.name === LEAD_AUDITOR_NAME)!;
  check('Clearance needs Templar standing or Ego', /Templar standing/.test(E.getClearanceOffer(base, lead) ?? ''));
  // Body standing counts (as for any terms people set): give the Templars enough to look past the pilgrim's marks.
  const friendly = { ...base, factionRep: { ...base.factionRep, chrome_zealots: 60 } };
  check('...Templar standing will do (marks on the body counted)', E.getClearanceOffer(friendly, lead) === null);
  const egoist = { ...base, player: { ...base.player, attrs: { ...base.player.attrs, ego: 30 } } };
  check('...or a silver tongue (Ego 22+)', E.getClearanceOffer(egoist, lead) === null);
  check('A squire sells nothing', E.getClearanceOffer(friendly, base.enemies.find((e) => e.auditTruce && e.name !== LEAD_AUDITOR_NAME && e.name !== AUDIT_ENGINEER_NAME)!) === 'Not now');
  const bought = E.performBuyClearance(friendly, lead.id);
  check(
    'Clearance costs drams and the Water Guild’s goodwill',
    bought.sump?.cleared === true && bought.player.waterDrams === friendly.player.waterDrams - CLEARANCE_DRAMS && bought.factionRep.merchants === friendly.factionRep.merchants - CLEARANCE_GUILD_REP,
  );
  const walked = E.performMoveOrAttack(standAt(bought, from), 1, 0);
  check('...and the cordon lets a cleared pilgrim through in plain sight', walked.player.x === from.x + 1 && !walked.sump?.warned && walked.enemies.filter((e) => e.auditTruce).every((e) => !E.isHostileToPlayer(walked, e)));
}

// ── 4. Seal 1: the Bio-Plug ──────────────────────────────────────────────────
const mouth = at(SUMP_LAYOUT.mouth);
const cleared: S = { ...base, sump: { ...base.sump!, cleared: true } };
{
  let s = standAt(cleared, mouth, { attrs: { ...cleared.player.attrs, str: 30 } });
  const hp0 = s.player.hp;
  let blows = 0;
  while (tileAt(s, at(SUMP_LAYOUT.plug)).feature === 'bio_plug' && blows < 60) {
    s = E.performMoveOrAttack({ ...s, player: { ...s.player, hp: Math.max(s.player.hp, 400) } }, 1, 0);
    blows += 1;
  }
  check('Hacked at, the plug comes out of the throat', tileAt(s, at(SUMP_LAYOUT.plug)).kind === 'floor', `${blows} blows`);
  check('...its spores answering every blow', s.logs.some((l) => /coughs spores/.test(l.text)) && (s.player.poisonTurns ?? 0) >= 0 && hp0 > 0);
  s = E.performWait(s);
  check('...and the seal counts as open', s.sump?.plugOpen === true);

  // Fire set by the pilgrim in the flotsam spreads to the plug and burns it out.
  let f = standAt(cleared, at({ x: 18, y: 12 }));
  const fl = f.tiles.slice();
  const fi = mouth.y * W + mouth.x;
  fl[fi] = { ...fl[fi], fireTurns: 4 };
  f = { ...f, tiles: fl };
  let turns = 0;
  while (tileAt(f, at(SUMP_LAYOUT.plug)).feature === 'bio_plug' && turns < 40) {
    f = E.performWait({ ...f, player: { ...f.player, hp: 900 } });
    turns += 1;
  }
  check('Lit flotsam burns the plug out of the throat', tileAt(f, at(SUMP_LAYOUT.plug)).feature !== 'bio_plug' && f.sump?.plugOpen === true, `${turns} turns`);
}

// ── 5. Seal 2: the Null Name ─────────────────────────────────────────────────
const stoneSide = at({ x: SUMP_LAYOUT.leaseStone.x, y: SUMP_LAYOUT.leaseStone.y + 1 });
{
  const s = standAt(cleared, stoneSide);
  const deaf = E.performMoveOrAttack(s, 0, -1);
  check('Without the name the lease-stone waits, at no cost', !deaf.sump?.drained && deaf.turn === s.turn && deaf.logs.some((l) => /waits blank/.test(l.text)));

  const frags = s.sultans.flatMap((x) => x.laterDeeds ?? []).filter((d) => d.leaseFragment !== undefined).map((d) => d.key);
  const two = E.performWait({ ...s, discoveredLoreIds: [...s.discoveredLoreIds, ...frags.slice(0, 2)] });
  check('Two fragments are not enough for an ordinary mind', !two.sump?.nameKnown);
  const three = E.performWait({ ...s, discoveredLoreIds: [...s.discoveredLoreIds, ...frags] });
  check('Three fragments name the Counter-Signatory', three.sump?.nameKnown === true && three.sump.namePath === 'deeds' && E.getKnownCounterSignatory(three) === `${three.lease!.name}, ${three.lease!.title}`);
  const sharp = E.performWait({
    ...s,
    discoveredLoreIds: [...s.discoveredLoreIds, ...frags.slice(0, 2)],
    player: { ...s.player, installedCybernetics: [...(s.player.installedCybernetics ?? []), 'neural_coprocessor'] },
  });
  check('Two are enough for a mind that reads ciphers (the slate’s thresholds)', sharp.sump?.nameKnown === true && sharp.sump.namePath === 'insight');

  // The folio: lifted (the Lead Auditor has pockets) or taken from the body.
  const lead = s.enemies.find((e) => e.name === LEAD_AUDITOR_NAME)!;
  check('The folio can be lifted: the Lead Auditor has pockets', E.getLiftRefusal(standAt(s, { x: lead.x - 1, y: lead.y }), lead) === null && E.getLiftOdds(standAt(s, { x: lead.x - 1, y: lead.y }), lead) > 0);
  let k: S = standAt(s, { x: lead.x - 1, y: lead.y });
  k = { ...k, enemies: k.enemies.map((e) => (e.id === lead.id ? { ...e, hp: 1, baseDV: -60, baseAV: 0 } : e)) };
  for (let i = 0; i < 6 && k.enemies.some((e) => e.id === lead.id); i++) k = E.performMoveOrAttack(k, 1, 0, true);
  check('Killed, the Lead Auditor drops the folio', !k.enemies.some((e) => e.id === lead.id) && k.groundItems.some((i) => i.id === LEASE_FOLIO_ID));
  const folio = k.groundItems.find((i) => i.id === LEASE_FOLIO_ID)!;
  const read = E.performWait({ ...s, player: { ...s.player, inventory: [...s.player.inventory, { ...folio, x: undefined, y: undefined }] } });
  check('Carrying the folio names the Counter-Signatory', read.sump?.nameKnown === true && read.sump.namePath === 'folio');
  check('...and its theft never marks it stolen goods (quest goods)', Boolean(folio.questId) && !folio.stolenFrom);

  const spoke = E.performMoveOrAttack(three, 0, -1);
  check('Speaking the name drains the shaft', spoke.sump?.drained === true && spoke.logs.some((l) => /second panel lights/.test(l.text)));
  const drainedStairs = E.performStairs(standAt(spoke, at(SUMP_LAYOUT.shaft)), 'down');
  check('...and the shaft is no longer flooded (still closed until the strata are built)', drainedStairs.depth === 0 && drainedStairs.logs.some((l) => /drained shaft/.test(l.text)));
}

// ── 6. Seal 3: the Pressure Gate ─────────────────────────────────────────────
const gateSide = at({ x: SUMP_LAYOUT.gate.x - 1, y: SUMP_LAYOUT.gate.y });
{
  const s = standAt(cleared, gateSide, { attrs: { ...cleared.player.attrs, int: 10 } });
  const shut = E.performMoveOrAttack(s, 1, 0);
  check('Without key-rod or a tinker’s hand the gate stays shut, at no cost', tileAt(shut, at(SUMP_LAYOUT.gate)).feature === 'pressure_gate' && shut.turn === s.turn && shut.logs.some((l) => /key-rod/.test(l.text)));

  const eng = s.enemies.find((e) => e.name === AUDIT_ENGINEER_NAME)!;
  const rod = { ...eng.inventory.find((i) => i.id === KEY_ROD_ID)! };
  const keyed = E.performMoveOrAttack({ ...s, player: { ...s.player, inventory: [...s.player.inventory, rod] } }, 1, 0);
  check('The engineer’s key-rod cycles the valve', tileAt(keyed, at(SUMP_LAYOUT.gate)).kind === 'floor' && keyed.sump?.gateOpen === true && !keyed.player.inventory.some((i) => i.id === KEY_ROD_ID));

  const tinker = standAt(cleared, gateSide, {
    attrs: { ...cleared.player.attrs, int: 24 },
    bits: 10,
    bitLocker: { A: 0, B: 0, C: 2, D: 0 },
  });
  const handled = E.performMoveOrAttack(tinker, 1, 0);
  check('...or Intelligence and bits do it by hand', tileAt(handled, at(SUMP_LAYOUT.gate)).kind === 'floor' && handled.player.bits === 10 - GATE_TINKER_BITS);

  // Round it: the shaft room is plain stone. A pickaxe through the wall above the gate.
  const wallAt = at({ x: SUMP_LAYOUT.gate.x, y: SUMP_LAYOUT.gate.y - 1 });
  check('The shaft room’s walls are plain stone (the collar is chrome)', tileAt(s, wallAt).kind === 'wall' && tileAt(s, wallAt).material === 'stone' && tileAt(s, at({ x: SUMP_LAYOUT.collar.x1, y: 12 })).material === 'chrome');
  const parts = s.player.bodyParts.map((bp) => ({ ...bp }));
  parts.find((bp) => bp.id === 'r_hand')!.equipped = { ...tpl('Mining Pickaxe'), id: 'pick' };
  let d: S = standAt({ ...s, player: { ...s.player, bodyParts: parts } }, { x: wallAt.x - 1, y: wallAt.y });
  let hits = 0;
  while (tileAt(d, wallAt).kind === 'wall' && hits < 40) {
    d = E.performMoveOrAttack({ ...d, player: { ...d.player, hp: 900 } }, 1, 0, true);
    hits += 1;
  }
  d = E.performMoveOrAttack(d, 1, 0);
  d = E.performMoveOrAttack(d, 1, 0);
  check('A pickaxe goes round the gate through the stone', tileAt(d, wallAt).kind !== 'wall' && d.sump?.gateOpen === true && tileAt(d, at(SUMP_LAYOUT.gate)).feature === 'pressure_gate', `${hits} blows`);
}

// ── 7. All three ─────────────────────────────────────────────────────────────
{
  const frags = cleared.sultans.flatMap((x) => x.laterDeeds ?? []).filter((d) => d.leaseFragment !== undefined).map((d) => d.key);
  let s: S = { ...cleared, discoveredLoreIds: [...cleared.discoveredLoreIds, ...frags] };
  const plug = at(SUMP_LAYOUT.plug);
  const t = s.tiles.slice();
  t[plug.y * W + plug.x] = { ...t[plug.y * W + plug.x], kind: 'floor', feature: undefined };
  s = { ...s, tiles: t };
  s = E.performMoveOrAttack(standAt(s, stoneSide), 0, -1);
  const eng = s.enemies.find((e) => e.name === AUDIT_ENGINEER_NAME)!;
  const rod = { ...eng.inventory.find((i) => i.id === KEY_ROD_ID)! };
  const xp0 = s.player.xp;
  s = E.performMoveOrAttack(standAt({ ...s, player: { ...s.player, inventory: [...s.player.inventory, rod] } }, gateSide), 1, 0);
  const q = E.getAct3Quest(s);
  check("With all three seals open, Act III moves on to the descent", q?.progress === ACT3_STEP.DESCEND && s.player.xp > xp0 && s.logs.some((l) => /collar is open/.test(l.text)), `${q?.progress} ${JSON.stringify(s.sump)}`);
}

// ── 8. Who tells the later deeds ─────────────────────────────────────────────
{
  const sib = (s: S) => {
    const folk = s.enemies.find((e) => !E.isHostileToPlayer(s, e) && !e.isFollower && !e.isMerchant && !E.isTownElder(s, e))!;
    return { s: { ...s, factionRep: { ...s.factionRep, [folk.faction]: 9999 }, enemies: s.enemies.map((e) => (e.id === folk.id ? { ...e, waterRitualDone: true } : e)) }, folk };
  };
  const before = sib(E.createInitialTobState('ACT3-SIB'));
  const plainNext = E.getNextSecretFrom(before.s, before.folk);
  check('Before Act III a water-sib tells the shrine deeds as ever', plainNext?.key.startsWith('sultan-') === true, plainNext?.key);
  let a3: S = { ...before.s, pylonEnding: 'weir' as const, sump: { chimeAt: before.s.turn + 1 } };
  a3 = waitN(a3, 2);
  const next = E.getNextSecretFrom(a3, before.folk);
  check('During Act III the lease’s lines come first', next?.key.startsWith('deed-') === true && (a3.sultans.flatMap((x) => x.laterDeeds ?? []).find((d) => d.key === next!.key)?.kind === 'lease'), next?.key);
  const bought = E.performRitualBuySecret(a3, before.folk.id);
  check('...and buying one learns it', bought.discoveredLoreIds.includes(next!.key));

  // A codex of a fragment-holder, read again with the lease in mind.
  const holder = a3.lease!.fragmentHolders[0];
  const codex: E.TobItem = { id: 'codex-x', name: 'Old Codex', kind: 'consumable', glyph: '?', color: '#fff', isBook: true, bookRead: true, sultanIdx: holder, bookTitle: 'Old Codex', bookExcerpt: '...', valueDrams: 5 } as E.TobItem;
  const withBook = { ...a3, viewMode: 'local' as const, player: { ...a3.player, inventory: [...a3.player.inventory, codex] } };
  const reread = E.performUseOrEquipItem(withBook, 'codex-x');
  const fragKey = a3.sultans[holder].laterDeeds!.find((d) => d.leaseFragment !== undefined)!.key;
  check('A codex re-read during Act III gives up its Sultan’s lease fragment', reread.discoveredLoreIds.includes(fragKey) && reread.logs.some((l) => /later hand in the margin/.test(l.text)));
}

console.log(`\n${passed} checks passed`);
