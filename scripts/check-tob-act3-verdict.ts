/**
 * Act III, step 4: the verdict on the lease at the Verdict Console. Ratify (the Null Name; the ledger to the
 * Templars by charter or to the towns through the Guild) and Shatter the Ledger, and what each leaves behind.
 * Run: npx tsx scripts/check-tob-act3-verdict.ts
 */
import * as E from '../src/utils/tobEngine';
import { ACT3_STEP, CHARTER_STANDING, VERDICT_STANDING, findInPlan, getSumpPlan } from '../src/utils/tob/tobSump';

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

/** A Weir run on the Deep Sump's collar, seals open. */
function atCollar(seed: string, extra: Partial<Sump> = {}): S {
  let s = E.createInitialTobState(seed);
  s = { ...s, pylonEnding: 'weir', sump: { chimeAt: s.turn + 2 } };
  s = waitN(s, 3);
  const t = s.overworld.find((o) => o.landmarkId === 'deep_sump')!;
  s = E.performWait(E.performEnterZone({ ...E.performExitToOverworld(s), owX: t.x, owY: t.y }));
  return E.performWait({ ...s, sump: { ...s.sump!, plugOpen: true, drained: true, gateOpen: true, cleared: true, ...extra } });
}
/** In the sanctum, beside the console, with the Mind silenced (`how`) and the rest of `extra` set. */
function atConsole(seed: string, how: 'broken' | 'override', extra: Partial<Sump> = {}, rep: Partial<Record<E.FactionId, number>> = {}): S {
  let s = atCollar(seed, extra);
  for (let d = 0; d < 3; d++) {
    const { w } = E.getMapDims(s);
    const dn = s.tiles.findIndex((c) => c.kind === 'stairs_down');
    // The collar keeps its audit (it is cached as it stands); the strata are cleared for the test.
    s = { ...s, player: { ...s.player, x: dn % w, y: Math.floor(dn / w), hp: 900, maxHp: 900 }, enemies: d === 0 ? s.enemies : s.enemies.filter((e) => e.isFollower) };
    s = E.performStairs(s, 'down');
  }
  const k = findInPlan(getSumpPlan('sanctum'), 'K')!;
  s = {
    ...s,
    factionRep: { ...s.factionRep, ...rep },
    enemies: s.enemies.filter((e) => e.bossId !== 'cistern_mind'),
    sump: { ...s.sump!, mindSilenced: how },
    player: { ...s.player, x: k.x - 1, y: k.y },
  };
  return E.performWait(s);
}
const bump = (s: S) => E.performMoveOrAttack(s, 1, 0);
const rep = (s: S, f: E.FactionId) => s.factionRep[f] ?? 0;

// ── 1. The prompt ───────────────────────────────────────────────────────────
{
  const s = atConsole('VERDICT-PROMPT', 'override', { nameKnown: true });
  check('A silenced Mind leaves Act III at its verdict', E.getAct3Quest(s)?.progress === ACT3_STEP.VERDICT);
  const open = bump(s);
  check('Bumping the console opens the verdict, and no time passes', Boolean(open.verdictPromptOpen) && open.turn === s.turn);
  const back = E.performDismissVerdictPrompt(open);
  check('Stepping back closes it, still at no cost', !back.verdictPromptOpen && back.turn === s.turn && !back.sump?.verdict);
  check('A refused verdict is never given', E.getVerdictRefusal(E.createInitialTobState('VERDICT-NONE'), 'shatter') !== null);

  const nameless = atConsole('VERDICT-NAMELESS', 'broken', { nameKnown: false });
  check('Without the Null Name, only Shatter is open', E.getVerdictRefusal(nameless, 'ratify') !== null && E.getVerdictRefusal(nameless, 'shatter') === null);
  const tried = E.performResolveVerdict(bump(nameless), 'ratify');
  check('...and a nameless ratify does nothing', !tried.sump?.verdict && tried.turn === nameless.turn);
}

// ── 2. Ratify, under Templar charter ────────────────────────────────────────
{
  const s = atConsole('VERDICT-CHARTER', 'override', { nameKnown: true }, { chrome_zealots: CHARTER_STANDING + 10, merchants: 0 });
  check('Templar standing at or above the line keeps the ledger under charter', E.getVerdictLedger(s) === 'charter');
  const r = E.performResolveVerdict(bump(s), 'ratify');
  check('Ratified: the verdict and its ledger are kept', r.sump?.verdict === 'ratify' && r.sump?.ledger === 'charter');
  check(
    'The Templars gain and the Guild pays',
    rep(r, 'chrome_zealots') === rep(s, 'chrome_zealots') + VERDICT_STANDING.charter.chrome_zealots &&
      rep(r, 'merchants') === rep(s, 'merchants') + VERDICT_STANDING.charter.merchants,
    `${rep(r, 'chrome_zealots')} / ${rep(r, 'merchants')}`
  );
  const q = r.quests.find((x) => x.kind === 'act3')!;
  check('Act III is complete, with no stray Guild reward', q.completed && q.progress === ACT3_STEP.DONE);
  check('The verdict takes one action', r.turn === s.turn + 1);
  check('The sanctum’s sluices settle on fresh water', r.tiles.filter((t) => t.sluice && t.liquid).every((t) => t.liquid!.kind === 'water'));
  const later = waitN(r, 30);
  const sl = later.tiles.filter((t) => t.sluice);
  check('...and stop cycling', sl.every((t) => !t.liquid || t.liquid.kind === 'water') && later.tiles.every((t) => !(t.mistTurns ?? 0)));
  const again = bump(later);
  check('The console is dark afterwards', !again.verdictPromptOpen && /had its answer/.test(again.logs[again.logs.length - 1].text));
  const back = reload(r);
  check('The verdict survives a reload', back.sump?.verdict === 'ratify' && back.sump?.ledger === 'charter');
  check('The Act III card shows until it is closed', !r.sump?.verdictCardClosed && Boolean(E.performDismissVerdictCard(r).sump?.verdictCardClosed));
}

// ── 3. Ratify, the towns' ledger ────────────────────────────────────────────
{
  const s = atConsole('VERDICT-GUILD', 'broken', { nameKnown: true }, { chrome_zealots: CHARTER_STANDING - 30, merchants: 10 });
  check('Templar standing under the line gives the ledger to the towns', E.getVerdictLedger(s) === 'guild');
  const r = E.performResolveVerdict(bump(s), 'ratify');
  check(
    'The Guild gains and the Templars’ audit is void',
    r.sump?.ledger === 'guild' &&
      rep(r, 'merchants') === rep(s, 'merchants') + VERDICT_STANDING.guild.merchants &&
      rep(r, 'chrome_zealots') === rep(s, 'chrome_zealots') + VERDICT_STANDING.guild.chrome_zealots
  );
  check('A broken Mind can still be ratified (the lease outlives its meter)', r.sump?.verdict === 'ratify');
}

// ── 4. Shatter the Ledger ───────────────────────────────────────────────────
{
  const s = atConsole('VERDICT-SHATTER', 'override', { nameKnown: true });
  const r = E.performResolveVerdict(bump(s), 'shatter');
  check('Shattered: the verdict is kept and Act III is complete', r.sump?.verdict === 'shatter' && r.quests.find((q) => q.kind === 'act3')!.completed);
  check(
    'The Templars lose their charter and the Guild its meters',
    rep(r, 'chrome_zealots') === rep(s, 'chrome_zealots') + VERDICT_STANDING.shatter.chrome_zealots &&
      rep(r, 'merchants') === rep(s, 'merchants') + VERDICT_STANDING.shatter.merchants
  );
  check('No Cherub will rise again', Boolean(r.cherubBroken));
  check('The sanctum’s sluices run dry and stay dry', waitN(r, 25).tiles.filter((t) => t.sluice).every((t) => !t.liquid));

  // The audit at the collar leaves; the Spillway's holders, who are not the audit, stay.
  let up = r;
  for (let d = 0; d < 3; d++) {
    const { w } = E.getMapDims(up);
    const st = up.tiles.findIndex((c) => c.kind === 'stairs_up');
    up = E.performStairs({ ...up, player: { ...up.player, x: st % w, y: Math.floor(st / w) }, enemies: up.enemies.filter((e) => e.isFollower) }, 'up');
  }
  up = E.performWait(up);
  check('Back on the collar, the audit has gone', up.depth === 0 && !up.enemies.some((e) => e.auditTruce) && up.logs.some((l) => /camp is struck/.test(l.text)));

  // Fresh ground: no Weir sweetening, and no Chrome Pyramid anywhere new.
  const freshPools = (st: S) => st.tiles.filter((t) => t.liquid?.kind === 'brackish_water').length;
  const marsh = E.performExitToOverworld({ ...up, enemies: up.enemies.filter((e) => e.isFollower) });
  const briny = marsh.overworld.filter((o) => ['fungal_marshes', 'brine_reef', 'salt_canyons'].includes(o.biome) && !o.visited && !o.landmarkId);
  let shown = false;
  for (const target of briny.slice(0, 12)) {
    const shattered = E.performEnterZone({ ...marsh, owX: target.x, owY: target.y });
    if (freshPools(shattered) === 0) continue;
    const ratified = E.performEnterZone({ ...marsh, sump: { ...marsh.sump!, verdict: 'ratify', ledger: 'charter' }, owX: target.x, owY: target.y });
    check(
      'New brine ground keeps its brine after Shatter (a ratified Weir sweetens it)',
      freshPools(ratified) === 0,
      `${freshPools(shattered)} brackish after Shatter, ${freshPools(ratified)} after Ratify (${target.biome})`
    );
    shown = true;
    break;
  }
  if (!shown) check('New brine ground keeps its brine after Shatter', false, 'no briny zone found');

  // Deep ground: no Chrome Pyramid in any new stratum (and one in the same strata otherwise).
  const deepPyramids = (verdict: 'shatter' | undefined) => {
    let total = 0;
    for (const seed of ['PYR-1', 'PYR-2', 'PYR-3', 'PYR-4']) {
      let d: S = { ...E.createInitialTobState(seed), pylonEnding: 'weir' };
      d = { ...d, sump: { chimeAt: 1e9, verdict } };
      const sp = d.overworld.find((o) => o.landmarkId === 'spindle_spire')!;
      d = E.performEnterZone({ ...E.performExitToOverworld(d), owX: sp.x, owY: sp.y });
      for (let k = 0; k < 6; k++) {
        const { w } = E.getMapDims(d);
        const dn = d.tiles.findIndex((c) => c.kind === 'stairs_down');
        if (dn < 0) break;
        d = E.performStairs({ ...d, player: { ...d.player, x: dn % w, y: Math.floor(dn / w), hp: 9999, maxHp: 9999 }, enemies: d.enemies.filter((e) => e.isFollower) }, 'down');
        if (d.depth !== 5) total += d.enemies.filter((e) => /Chrome Pyramid/.test(e.name)).length;
      }
    }
    return total;
  };
  const before = deepPyramids(undefined);
  const after = deepPyramids('shatter');
  check('No Chrome Pyramid wakes in new strata once the ledger is shattered', before > 0 && after === 0, `${before} -> ${after}`);
}

// ── 5. Nothing moves before a verdict ───────────────────────────────────────
{
  const plain = E.createInitialTobState('VERDICT-PLAIN');
  check('No run starts with a verdict, a prompt or a card', !plain.sump?.verdict && !plain.verdictPromptOpen);
}

console.log(`\n${passed} Act III verdict checks passed.`);
