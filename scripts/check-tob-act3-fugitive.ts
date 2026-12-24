/**
 * Act III, step 6: the Ontological Fugitive (start, standings, shard, Purge Patrols, Force the Breach, the Purge
 * Cordon, the Spillway) and the two verdicts only they are offered, Usurp and a Shatter of their own. Also the
 * unlock's own storage, and that nobody else's run changed.
 * Run: npx tsx scripts/check-tob-act3-fugitive.ts
 */
import fs from 'node:fs';
import * as E from '../src/utils/tobEngine';
import { FEUDS } from '../src/utils/tob/tobFeuds';
import { areActorsHostile } from '../src/utils/tob/tobFactions';
import {
  BAILIFF_NAME,
  EVICTED_ROBOT_CAP,
  FUGITIVE_SHUN_LINE,
  FUGITIVE_START_REP,
  PURGE_AUTOMATON_NAME,
  PURGE_DRONE_NAME,
  PURGE_ODDS,
  SENTRIES_PER_ZONE,
  SENTRY_NAME,
  VOIDED_ROBOT_REP,
  ZEALOT_SIGNATORY_LINE,
  getPurgePatrol,
} from '../src/utils/tob/tobFugitive';
import { getCreatureLore } from '../src/utils/tob/tobLore';
import { ACT3_STEP, KEY_ROD_ID, LEASE_FOLIO_ID, SHUN_GUILD_REP, SUMP_LAYOUT, VERDICT_CONSEQUENCES, VERDICT_SUMMARY, findInPlan, getAct3StepsDone, getSumpPlan } from '../src/utils/tob/tobSump';
import { TOB_UNLOCKS_KEY, readTobUnlocks, unlockFugitive } from '../src/utils/tob/tobUnlocks';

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
const at = (p: { x: number; y: number }) => ({ x: p.x + OX, y: p.y + OY });
const standAt = (s: S, p: { x: number; y: number }, extra: Partial<E.TobActor> = {}): S => ({ ...s, player: { ...s.player, x: p.x, y: p.y, hp: 900, maxHp: 900, ...extra } });
const named = (s: S, name: string) => s.enemies.filter((e) => e.name === name);
const act3 = (s: S) => s.quests.find((q) => q.kind === 'act3')!;
const rep = (s: S, f: E.FactionId) => s.factionRep[f] ?? 0;
const said = (s: S, re: RegExp) => s.logs.some((l) => re.test(l.text));
const mark = (a: E.TobActor) => a.bodyParts.find((b) => b.equipped?.bound)?.equipped;
const fugitive = (seed: string, build: Partial<E.CharacterBuildConfig> = {}): S => E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, ...build, fugitive: true });
/** Stands on the `kind` stair with nothing near, and takes it. */
function take(s: S, dir: 'up' | 'down'): S {
  const { w } = E.getMapDims(s);
  const i = s.tiles.findIndex((c) => c.kind === (dir === 'down' ? 'stairs_down' : 'stairs_up'));
  return E.performStairs({ ...standAt(s, { x: i % w, y: Math.floor(i / w) }), enemies: [] }, dir);
}
/** Free floor next to a tile. */
function beside(s: S, p: { x: number; y: number }): { x: number; y: number } {
  const { w } = E.getMapDims(s);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const q = { x: p.x + dx, y: p.y + dy };
    const t = s.tiles[q.y * w + q.x];
    if (t?.kind === 'floor' && !t.feature && !s.enemies.some((e) => e.x === q.x && e.y === q.y)) return q;
  }
  throw new Error('no floor beside');
}

// ── 1. The unlock ────────────────────────────────────────────────────────────
{
  const box = new Map<string, string>();
  let writes = 0;
  const store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void (box.set(k, v), writes++) };
  check('Locked to begin with, and with no storage at all', !readTobUnlocks(store).fugitiveUnlocked && !readTobUnlocks(null).fugitiveUnlocked);
  unlockFugitive(store);
  unlockFugitive(store);
  check('Unlocked once, under its own key, in the agreed shape', readTobUnlocks(store).fugitiveUnlocked && writes === 1 && box.get(TOB_UNLOCKS_KEY) === '{"fugitiveUnlocked":true}' && TOB_UNLOCKS_KEY === 'tob_unlocks_v1');
  box.set(TOB_UNLOCKS_KEY, 'not json');
  check('A damaged record reads as locked', !readTobUnlocks(store).fugitiveUnlocked);
  check('Nothing in the engine or save code touches the key', !/tob_unlocks|tobUnlocks/.test(['src/utils/tobEngine.ts', ...fs.readdirSync('src/utils/tob/engine').map((f) => `src/utils/tob/engine/${f}`)].map((f) => fs.readFileSync(f, 'utf8')).join('').replace(/only once tobUnlocks says so/, '') + fs.readFileSync('src/utils/tob/tobStorage.ts', 'utf8')));
}

// ── 2. The start ─────────────────────────────────────────────────────────────
const start = fugitive('FUG-START');
const plain = E.createInitialTobState('FUG-START');
{
  const shard = mark(start.player)!;
  check('The shard hangs in Floating Nearby', shard.name === 'Unindexed Shard' && start.player.bodyParts.find((b) => b.equipped?.bound)!.slot === 'floating');
  check('...and gives +1 DV and +1 Willpower, and no light', E.getActorDV(start.player) === E.getActorDV(plain.player) + 1 && E.getActorEffectiveWil(start.player) === E.getActorEffectiveWil(plain.player) + 1 && !shard.lightSource);
  check('Standings are the agreed ones', (['zealots', 'robots', 'merchants'] as const).every((f) => rep(start, f) === FUGITIVE_START_REP[f]) && rep(start, 'zealots') === -200 && rep(start, 'merchants') === 25);
  const others = (Object.keys(plain.factionRep) as E.FactionId[]).filter((f) => !(f in FUGITIVE_START_REP));
  check('...and every other faction’s is untouched', others.every((f) => rep(start, f) === rep(plain, f)));
  const kin = fugitive('FUG-KIN', { genotype: 'truekin', caste: 'hydrarch', cybernetic: 'night_vision', mutations: [] });
  check('It layers on True Kin too, and a Hydrarch’s Guild favour does not survive it', rep(kin, 'merchants') === 25 && Boolean(mark(kin.player)));
  check('The world is the same world', start.overworld.length === plain.overworld.length && start.overworld.every((t, i) => t.biome === plain.overworld[i].biome && t.landmarkId === plain.overworld[i].landmarkId));
  const back = reload(start);
  check('It survives a reload', back.fugitive === true && mark(back.player)?.bound === 'shard' && rep(back, 'zealots') === -200);
  check('An ordinary pilgrim carries none of it', !plain.fugitive && !mark(plain.player));
}

// ── 3. The shard stays; the machines are not fooled ──────────────────────────
{
  const partId = start.player.bodyParts.find((b) => b.equipped?.bound)!.id;
  const off = E.performUnequipPart(start, partId);
  check('It cannot be taken off', mark(off.player)?.bound === 'shard' && said(off, /drifts back/));
  const orb = { id: 'orb', name: 'Test Orb', kind: 'armor', slot: 'floating', glyph: '&', color: '#fff', weight: 1, valueDrams: 1 } as unknown as E.TobItem;
  const swap = E.performUseOrEquipItem({ ...start, player: { ...start.player, inventory: [...start.player.inventory, orb] } }, 'orb');
  check('...nor swapped out', mark(swap.player)?.bound === 'shard' && swap.player.inventory.some((i) => i.id === 'orb'));
  check('...nor dropped', Boolean(mark(E.performDropItem(start, mark(start.player)!.id).player)));

  const drone = { ...start.enemies[0], id: 'd', name: 'Cracked Survey Drone', faction: 'robots', isMerchant: false, isFollower: false, provoked: false } as E.TobActor;
  const mask = { id: 'mask', name: 'Test Mask', kind: 'armor', slot: 'face', glyph: '[', color: '#fff', weight: 1, valueDrams: 1, disguiseFaction: 'robots' } as unknown as E.TobItem;
  const wear = (s: S): S => ({ ...s, factionRep: { ...s.factionRep, robots: s === start ? rep(s, 'robots') : -100 }, player: { ...s.player, bodyParts: s.player.bodyParts.map((b) => (b.slot === 'face' ? { ...b, equipped: mask } : b)) } });
  check('A machine mask fools them for anyone else', !E.isHostileToPlayer(wear(plain), drone));
  check('...but not for the Fugitive', E.isHostileToPlayer(wear(start), drone));
  const lifted = E.performWait({ ...start, enemies: [], factionRep: { ...start.factionRep, robots: 60 } });
  check('Nor can their favour be earned while evicted', rep(lifted, 'robots') === EVICTED_ROBOT_CAP);
  let days: S = { ...start, enemies: [] };
  const from = days.turn;
  for (let i = 0; i < 2600; i++) days = E.performWait({ ...days, player: { ...days.player, hp: 900, maxHp: 900, waterDrams: 60 }, enemies: [] });
  check('Days do not soften the start', days.turn - from >= 2400 && rep(days, 'zealots') === -200 && rep(days, 'merchants') === 25 && rep(days, 'robots') === -200, `${days.turn - from} turns`);
}

// ── 4. The towns ─────────────────────────────────────────────────────────────
{
  const folk = start.enemies.filter((e) => e.isMerchant && !e.isFollower);
  const paid = plain.enemies.filter((e) => E.getContractOffer(plain, e) !== null);
  check('Work there is, for anyone else', paid.length > 0);
  check('None for the Fugitive, and no mending', folk.every((e) => E.getContractOffer(start, e) === null && E.getTownRepairQuote(start, e) === null));
  check('They say why', folk.some((e) => E.getTownAdvice(start, e) === FUGITIVE_SHUN_LINE));
  check('They still trade and are not hostile', folk.every((e) => !E.isHostileToPlayer(start, e)) && folk.some((e) => E.canTradeWith(start, e)));
  const mended = { ...start, factionRep: { ...start.factionRep, merchants: SHUN_GUILD_REP } };
  check('Standing 50 opens the doors', folk.some((e) => E.getContractOffer(mended, e) !== null));
  check('The home errand is still offered', start.quests.some((q) => q.kind === 'errand') && start.quests.some((q) => q.kind === 'main'));
}

// ── 5. Purge Patrols ─────────────────────────────────────────────────────────
{
  let n = 0;
  let total = 0;
  for (let i = 0; i < 400; i++) for (let d = 1; d <= 5; d++) {
    total++;
    if (getPurgePatrol(`P${i}`, i % 9, i % 7, d).length) n++;
  }
  check('About one stratum in five', Math.abs(n / total - 1 / PURGE_ODDS) < 0.04, `${n}/${total}`);
  check('Never on the surface', Array.from({ length: 200 }, (_, i) => getPurgePatrol(`P${i}`, 3, 3, 0)).every((p) => p.length === 0));
  const at1 = new Set(Array.from({ length: 200 }, (_, i) => getPurgePatrol(`P${i}`, 1, 1, 1)).flat());
  const at5 = new Set(Array.from({ length: 200 }, (_, i) => getPurgePatrol(`P${i}`, 1, 1, 5)).flat());
  check('Drones above, heavier below', [...at1].join() === 'Cracked Survey Drone' && [...at5].join() === 'Salvage Automaton');

  const wild = (s: S) => s.overworld.find((o) => !o.landmarkId && !o.settlementId && o.historicSiteSultanIdx === undefined && o.biome === 'salt_dunes' && getPurgePatrol(s.seed, o.x, o.y, 1).length > 0 && o.biome !== ('settlement' as string));
  let done = 0;
  for (let k = 0; k < 30 && done < 3; k++) {
    const go = (s: S): S | null => {
      const t = wild(s);
      if (!t) return null;
      const z = E.performEnterZone({ ...s, viewMode: 'overworld', roadOffer: null, owX: t.x, owY: t.y } as S);
      return z.tiles.some((c) => c.kind === 'stairs_down') ? take(z, 'down') : null;
    };
    const f = go(fugitive(`FUG-PATROL-${k}`));
    const o = go(E.createInitialTobState(`FUG-PATROL-${k}`));
    if (!f || !o || f.depth !== 1) continue;
    const pack = f.enemies.filter((e) => e.purge);
    check(`Patrol ${done + 1} is on the ground, awake, hostile, well off the stairs`, pack.length === getPurgePatrol(f.seed, f.owX, f.owY, 1).length && pack.every((e) => e.name === PURGE_DRONE_NAME && E.isHostileToPlayer(f, e) && Math.max(Math.abs(e.x - f.player.x), Math.abs(e.y - f.player.y)) >= 12) && said(f, /reading out a number/));
    check('...nobody else’s stratum has one, and the rest of it is the same', !o.enemies.some((e) => e.purge) && o.enemies.map((e) => `${e.name}${e.x},${e.y}`).join() === f.enemies.filter((e) => !e.purge).map((e) => `${e.name}${e.x},${e.y}`).join() && o.rngState === f.rngState, `${o.enemies.length} others`);
    done++;
  }
  check('Three patrols seen', done === 3);
  check('Each has a Look line', getCreatureLore(PURGE_DRONE_NAME) !== getCreatureLore('Cracked Survey Drone') && Boolean(getCreatureLore(PURGE_AUTOMATON_NAME)));
}

// ── 6. Force the Breach ──────────────────────────────────────────────────────
const partsIn = (s: S): S => ({
  ...s,
  viewMode: 'local',
  fourthNameKnown: true,
  quests: [...s.quests.filter((q) => q.kind !== 'act2'), { id: 'act2-chrome-basin', kind: 'act2', title: 'Act II', giver: 'x', description: '', progress: 4, goal: 5, rewardDrams: 0, rewardXp: 0, completed: false } as unknown as E.TobQuest],
  player: { ...s.player, inventory: [...s.player.inventory, ...['act2-regulator', 'act2-filter-heart'].map((id) => ({ id, name: id, kind: 'consumable', glyph: '*', color: '#fff', weight: 1, valueDrams: 0 }) as unknown as E.TobItem)] },
});
{
  const ready = partsIn(start);
  check('Ready means both parts, the Name and the step', E.getPylonMissing(ready).length === 0, E.getPylonMissing(ready).join());
  check('The Pylon offers the Fugitive no Weir, Flood or Ascension', (['weir', 'flood', 'ascend'] as const).every((c) => E.performResolvePylon(ready, c) === ready));
  const other = partsIn(plain);
  check('...and offers no one else the breach', E.performResolvePylon(other, 'breach') === other);
  const short = E.performResolvePylon({ ...ready, fourthNameKnown: false }, 'breach');
  check('Without the Fourth Name it is deaf', !short.pylonEnding);
  const forced = E.performResolvePylon(ready, 'breach');
  check('The breach opens Act III the same turn', forced.pylonEnding === 'breach' && forced.turn === ready.turn && E.getAct3Quest(forced)?.giver === 'the Ascension Pylon' && forced.overworld.some((t) => t.landmarkId === 'deep_sump') && said(forced, /NOTICE OF EVICTION/));
  check('...spends the parts, and pays no Guild standing', !forced.player.inventory.some((i) => /act2-/.test(i.id)) && rep(forced, 'merchants') === rep(ready, 'merchants'));
  check('...and the run goes on', !E.performDismissVictory(forced).victory || Boolean(E.performDismissVictory(forced).victoryDismissed));
}

// ── 7. The Purge Cordon ──────────────────────────────────────────────────────
function inSump(seed: string, build: Partial<E.CharacterBuildConfig> = {}): S {
  let s = E.performDismissVictory(E.performResolvePylon(partsIn(fugitive(seed, build)), 'breach'));
  s = { ...s, player: { ...s.player, hp: 900, maxHp: 900 } };
  const t = s.overworld.find((o) => o.landmarkId === 'deep_sump')!;
  const out = E.performExitToOverworld(s);
  return E.performWait(E.performEnterZone({ ...out, viewMode: 'overworld', roadOffer: null, owX: t.x, owY: t.y } as S));
}
const base = inSump('FUG-SUMP');
const bailiff = named(base, BAILIFF_NAME)[0];
{
  check('One bailiff of flesh and blood, four drones, no audit', Boolean(bailiff) && bailiff.faction === 'chrome_zealots' && /not on file/.test(bailiff.npcQuote ?? '') && base.enemies.filter((e) => e.auditTruce).length === 1 && named(base, PURGE_DRONE_NAME).length === 4, base.enemies.map((e) => e.name).join('; '));
  check('The bailiff carries folio and key-rod', bailiff.inventory.some((i) => i.id === LEASE_FOLIO_ID) && bailiff.inventory.some((i) => i.id === KEY_ROD_ID));
  check('The drones are hostile; the bailiff does not draw first', named(base, PURGE_DRONE_NAME).every((e) => E.isHostileToPlayer(base, e)) && !E.isHostileToPlayer(base, bailiff) && !areActorsHostile(bailiff, named(base, PURGE_DRONE_NAME)[0], base.factionRep));
  check('Act III stands at its seals, in the Fugitive’s words', E.getAct3Quest(base)?.progress === ACT3_STEP.SEALS && E.getQuestTask(base, E.getAct3Quest(base)!).includes(BAILIFF_NAME) && !/audit/i.test(E.getQuestTask(base, E.getAct3Quest(base)!)) && !/audit/.test(getAct3StepsDone(1, true)[0]));
  const near = beside(base, bailiff);
  const calm = standAt({ ...base, enemies: [bailiff] }, near);
  const odds = E.getLiftOdds(calm, bailiff);
  check('Their pocket can be picked', E.getLiftRefusal(calm, bailiff) === null && odds > 0, `${Math.round(odds * 100)}%`);
  check('No clearance is for sale', E.getClearanceOffer(calm, bailiff) === 'Not now');
  check('Only a telepath may read them', E.getBailiffPullRefusal({ ...calm, player: { ...calm.player, mutations: [] } }, bailiff) === 'Not now');
  const psi = { ...calm, player: { ...calm.player, mutations: ['beguiling'] as E.MutationId[], attrs: { ...calm.player.attrs, wil: 40 } } };
  check('...who can', E.getBailiffPullRefusal(psi, bailiff) === null);
  let got: S | null = null;
  let lost: S | null = null;
  for (let i = 0; i < 60 && !(got && lost); i++) {
    const r = E.performPullCounterSignatory({ ...psi, player: { ...psi.player, attrs: { ...psi.player.attrs, wil: i % 2 ? 40 : 8 } }, rngState: psi.rngState + i * 7919 }, bailiff.id);
    if (r.sump?.nameKnown) got ??= r;
    else lost ??= r;
  }
  check('A pull that lands gives the lease’s other name', got?.sump?.namePath === 'pulled' && E.getKnownCounterSignatory(got) !== null);
  check('One that fails turns them on you, and is not tried twice', lost !== null && E.isHostileToPlayer(lost, named(lost, BAILIFF_NAME)[0]));
  const back = reload(base);
  check('The cordon survives a reload, unplaced twice', named(E.performWait(back), PURGE_DRONE_NAME).length === 4 && named(back, BAILIFF_NAME).length === 1);
}

// ── 8. The Spillway ──────────────────────────────────────────────────────────
const opened = (s: S, extra: Partial<Sump> = {}): S => ({ ...s, sump: { ...s.sump!, plugOpen: true, drained: true, gateOpen: true, ...extra } });
{
  const down = take(E.performWait(opened({ ...base, enemies: [] })), 'down');
  const sides = new Set(down.enemies.filter((e) => e.feud).map((e) => e.faction));
  check('Templars and machines dispute the Spillway', down.depth === 1 && sides.size === 2 && sides.has('chrome_zealots') && sides.has('robots') && said(down, /jurisdiction/), [...sides].join('/'));
  check('...where no patrol is sent, and no other stratum rolls it', !down.enemies.some((e) => e.purge) && !FEUDS.some((f) => f.id === 'sump_spillway_fugitive'));
}

// ── 9. The console ───────────────────────────────────────────────────────────
function atConsole(seed: string): S {
  let s = E.performWait(opened({ ...inSump(seed), enemies: [] }, { nameKnown: true }));
  for (let d = 0; d < 3; d++) s = take(s, 'down');
  const k = findInPlan(getSumpPlan('sanctum'), 'K')!;
  return E.performWait({ ...s, enemies: [], sump: { ...s.sump!, mindSilenced: 'broken' }, player: { ...s.player, x: k.x - 1, y: k.y } });
}
const freshGround = (s: S, n = 0): S => {
  const out = s.depth > 0 ? { ...s, depth: 0 } : s;
  const t = out.overworld.filter((o) => o.biome === 'salt_dunes' && !o.landmarkId && !o.settlementId && o.historicSiteSultanIdx === undefined && !Object.keys(out.zoneCache).some((k) => k.startsWith(`${o.x},${o.y}`)))[n];
  return E.performEnterZone({ ...out, viewMode: 'overworld', roadOffer: null, owX: t.x, owY: t.y } as S);
};
const con = E.performMoveOrAttack(atConsole('FUG-VERDICT'), 1, 0);
{
  check('The console opens', con.verdictPromptOpen === true);
  check('Ratify is refused, name or no name', /cannot countersign/.test(E.getVerdictRefusal(con, 'ratify') ?? '') && !E.performResolveVerdict(con, 'ratify').sump?.verdict);
  check('Usurp and Shatter are open', E.getVerdictRefusal(con, 'usurp') === null && E.getVerdictRefusal(con, 'shatter') === null);
  check('Usurp is refused to anyone else', E.getVerdictRefusal({ ...con, fugitive: undefined }, 'usurp') !== null);
}
{
  const cached = JSON.stringify(con.zoneCache);
  const u = E.performResolveVerdict(con, 'usurp');
  check('Usurped: machines +250, Zealots +50, Templars -200, Guild +50 and welcome', rep(u, 'robots') === 250 && rep(u, 'zealots') === 50 && rep(u, 'chrome_zealots') <= -200 && rep(u, 'merchants') === 75, JSON.stringify([rep(u, 'robots'), rep(u, 'zealots'), rep(u, 'chrome_zealots'), rep(u, 'merchants')]));
  check('Act III closes on its own words', act3(u).completed && E.getQuestTask(u, act3(u)) === VERDICT_SUMMARY.usurped && E.getVerdictOutcomeOf(u, 'usurp') === 'usurped');
  check('No ground already walked is rewritten', JSON.stringify(u.zoneCache) === cached);
  const seal = mark(u.player)!;
  check('The shard is the Signatory Seal: +2 AV, +2 Ego, still bound', seal.name === 'Signatory Seal' && E.getActorAV(u.player) === E.getActorAV(con.player) + 2 && E.getActorEffectiveEgo(u.player) === E.getActorEffectiveEgo(con.player) + 2 && Boolean(mark(E.performUnequipPart(u, u.player.bodyParts.find((b) => b.equipped?.bound)!.id).player)));
  const back = reload(u);
  check('It survives a reload', mark(back.player)?.bound === 'seal' && back.sump?.verdict === 'usurp' && back.fugitive === true && rep(back, 'robots') === 250);
  const drop = E.performWait({ ...u, factionRep: { ...u.factionRep, robots: 100 } });
  check('The machines’ standing never falls', rep(drop, 'robots') === 250);

  const g = freshGround(u);
  const sentries = named(g, SENTRY_NAME);
  check('Fresh ground has its sentries, at peace', sentries.length === SENTRIES_PER_ZONE && sentries.every((e) => !E.isHostileToPlayer(g, e)));
  check('...and runs clear', !g.tiles.some((t) => t.liquid?.kind === 'brackish_water'));
  const town = g.overworld.find((o) => o.biome === 'settlement' && (o.x !== g.owX || o.y !== g.owY) && !Object.keys(g.zoneCache).some((k) => k.startsWith(`${o.x},${o.y}`)))!;
  const inTown = E.performEnterZone({ ...g, viewMode: 'overworld', roadOffer: null, owX: town.x, owY: town.y } as S);
  check('No sentries in a town, which has work again', named(inTown, SENTRY_NAME).length === 0 && E.getTownAdvice(inTown, inTown.enemies.find((e) => e.isMerchant)!) !== FUGITIVE_SHUN_LINE);

  // Machines take orders and pick up the signatory's quarrels.
  const s0 = sentries[0];
  const foe = { ...s0, id: 'foe', name: 'Chrome Templar', faction: 'chrome_zealots', ledgerSworn: undefined } as E.TobActor;
  const friend = { ...foe, id: 'friend', faction: 'merchants' } as E.TobActor;
  check('Sworn machines fight the signatory’s enemies and no one else’s', areActorsHostile(s0, foe, g.factionRep) && areActorsHostile(foe, s0, g.factionRep) && !areActorsHostile(s0, friend, g.factionRep) && !areActorsHostile(s0, { ...s0, id: 'x' }, g.factionRep));
  const old = { ...s0, id: 'old', ledgerSworn: undefined, provoked: true, purge: 'heard' as const, aiState: 'hunting' as const };
  const forgiven = E.performWait({ ...g, enemies: [old] });
  check('One that was hunting them before is not now', !E.isHostileToPlayer(forgiven, forgiven.enemies[0]) && forgiven.enemies[0].ledgerSworn === true);
  const guard = E.performWait({ ...g, enemies: [{ ...old, id: 'grd', isGuardian: true, ledgerSworn: undefined }] }).enemies.find((e) => e.id === 'grd')!;
  const boss = E.performWait({ ...g, enemies: [{ ...old, id: 'bos', isBoss: true, ledgerSworn: undefined }] });
  check('A guardian or boss stays what it was', !guard.ledgerSworn && E.isHostileToPlayer(g, guard) && E.isHostileToPlayer(boss, boss.enemies.find((e) => e.id === 'bos')!));
  const led = E.performOrderMachine(g, s0.id);
  check('Told to follow, it follows, for nothing', led.enemies.find((e) => e.id === s0.id)?.isFollower === true && rep(led, 'robots') === 250 && led.player.waterDrams >= g.player.waterDrams - 1);
  check('A turret will not walk, and a Templar will not listen', /bolted/.test(E.getMachineOrderRefusal(g, { ...s0, aiRole: 'turret' }) ?? '') && E.getMachineOrderRefusal(g, foe) === 'Not now' && E.getMachineOrderRefusal({ ...g, sump: { ...g.sump!, verdict: undefined } }, s0) === 'Not now');
  const zealot = { ...foe, id: 'z', name: 'Kiln Zealot Acolyte', faction: 'zealots' } as E.TobActor;
  check('Zealots know whom they are talking to', !E.isHostileToPlayer(g, zealot) && E.getBodyRemarkFor(g, zealot) === ZEALOT_SIGNATORY_LINE);

  // Purify on draw.
  const i = g.player.y * E.getMapDims(g).w + g.player.x;
  const pool = (s: S, drams = 6): S => ({ ...s, enemies: [], tiles: s.tiles.map((t, n) => (n === i ? { ...t, kind: 'floor' as const, feature: undefined, item: undefined, liquid: { kind: 'brackish_water' as const, drams } } : t)), player: { ...s.player, waterDrams: 10 } });
  const drew = E.performPickup(pool(g));
  check('Drawn from a brackish pool, water is fresh', drew.player.waterDrams > 10 && said(drew, /brine runs clear/), `${drew.player.waterDrams}`);
  const skin = { id: 'skin', name: 'Waterskin', kind: 'waterskin', vesselKind: 'waterskin', glyph: '!', color: '#fff', weight: 1, valueDrams: 1, liquidDrams: 0 } as unknown as E.TobItem;
  const filled = E.performFillVessel({ ...pool(g), player: { ...pool(g).player, inventory: [skin] } }, 'skin');
  const v = filled.player.inventory.find((x) => x.id === 'skin')!;
  check('...into a vessel too', v.liquidKind === 'water', JSON.stringify([v.liquidKind, filled.logs.slice(-1)[0]?.text]));
  const unsealed = E.performPickup(pool({ ...g, player: plain.player.x >= 0 ? { ...plain.player, x: g.player.x, y: g.player.y } : g.player }));
  check('Without the Seal it is still brine', !said(unsealed, /brine runs clear/));
  check('It drinks clean', E.drinksBrineClean(g) && E.bearsSeal(g));
}
{
  const v = E.performResolveVerdict(con, 'shatter');
  check('Shattered: the eviction is void, and the towns are not made enemies', E.getVerdictOutcomeOf(v, 'shatter') === 'voided' && rep(v, 'robots') === VOIDED_ROBOT_REP && rep(v, 'merchants') === 50 && rep(v, 'chrome_zealots') === rep(con, 'chrome_zealots') - 100 && Boolean(v.cherubBroken));
  check('The shard is spent, and stays', mark(v.player)?.bound === 'spent' && E.getActorDV(v.player) === E.getActorDV(con.player));
  check('The journal says so, and promises only what is so', E.getQuestTask(v, act3(v)) === VERDICT_SUMMARY.voided && !VERDICT_CONSEQUENCES.voided.some((l) => /Weir|audit/.test(l)));
  const g = freshGround(v);
  check('Fresh ground has no sentries', named(g, SENTRY_NAME).length === 0);
  const wild = g.overworld.find((o) => o.biome === 'salt_dunes' && !o.landmarkId && !o.settlementId && (o.x !== g.owX || o.y !== g.owY) && getPurgePatrol(g.seed, o.x, o.y, 1).length > 0 && o.historicSiteSultanIdx === undefined);
  if (wild) {
    const z = E.performEnterZone({ ...g, viewMode: 'overworld', roadOffer: null, owX: wild.x, owY: wild.y } as S);
    check('No patrol is sent again', !z.tiles.some((c) => c.kind === 'stairs_down') || !take(z, 'down').enemies.some((e) => e.purge));
  }
}

console.log(`\n${passed} checks passed`);
