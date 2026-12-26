/**
 * Pass C zero-staging check suite: dynamic paper-doll, quest map markers, chronicle milestones & save budget,
 * Precognition rollback, and chargen biome dioramas / starting faction standing parity.
 * Run: npx tsx scripts/check-tob-passc.ts
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../src/utils/tobEngine';
import { buildBodyPlanParts, type BodyPlanId } from '../src/utils/tob/tobAnatomy';
import {
  CHRONICLE_MAX_ENTRIES,
  CHRONICLE_SNAP_H,
  CHRONICLE_SNAP_W,
  appendChronicleEntry,
  encodeChronicleSnapshot,
  getChronicleSummary,
  hydrateChronicle,
} from '../src/utils/tob/tobChronicle';
import {
  DIORAMA_H,
  DIORAMA_W,
  STARTING_VILLAGE_DIORAMAS,
  buildStartingRepPreview,
} from '../src/utils/tob/tobDiorama';
import { LOCAL_BIOME_PALETTES } from '../src/utils/tob/tobLocalTiles';
import { ALL_BODY_PLANS, PAPER_DOLL_SILHOUETTES, buildPaperDollLayout } from '../src/utils/tob/tobPaperDoll';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed += 1;
    console.log(`ok   ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

// 1. Hygiene: LF-only, zero runtime tobEngine imports, zero Math.random in pure Pass C modules.
for (const rel of [
  'src/utils/tob/tobPaperDoll.ts',
  'src/utils/tob/tobChronicle.ts',
  'src/utils/tob/tobDiorama.ts',
]) {
  const raw = readFileSync(join(ROOT, rel), 'utf8');
  check(`${rel} is LF-only`, !raw.includes('\r'));
  check(`${rel} has zero Math.random`, !raw.includes('Math.random'));
  const hasRuntimeEngineImport = /^import\s+(?!type\b)[^;]*['"]\.\.\/tobEngine['"]/m.test(raw);
  check(`${rel} has zero runtime tobEngine imports`, !hasRuntimeEngineImport);
}

// 2. Paper-doll exhaustiveness & non-humanoid coverage on real engine actors.
const paperDollSrc = readFileSync(join(ROOT, 'src/utils/tob/tobPaperDoll.ts'), 'utf8');
const forbiddenNames = [
  'marauder',
  'praetorian',
  'salt_taur',
  'artifex',
  'gunslinger',
  'warden',
  'syzygyrior',
  'consul',
  'hydrarch',
];
check(
  'tobPaperDoll.ts contains zero calling/caste/preset hardcodes',
  forbiddenNames.every((n) => !new RegExp(`\\b${n}\\b`, 'i').test(paperDollSrc))
);

const preset = (id: string) => E.CHARACTER_PRESETS.find((p) => p.id === id)!.build;

const defaultState = E.createInitialTobState('PASSC-DEF');
const defLayout = buildPaperDollLayout(defaultState.player);
check(
  'default humanoid paper-doll covers 100% of bodyParts',
  defLayout.plan === 'humanoid' && defLayout.allNodes.length === defaultState.player.bodyParts.length
);

const saltState = E.createInitialTobState('PASSC-TAUR', preset('salt_taur'));
const saltLayout = buildPaperDollLayout(saltState.player);
check(
  'salt_taur (Khor) 15-limb paper-doll covers every limb & stacks extra arms/hands',
  saltState.player.bodyParts.length >= 15 &&
    saltLayout.allNodes.length === saltState.player.bodyParts.length &&
    saltLayout.leftLimbs.length >= 4 &&
    saltLayout.rightLimbs.length >= 4,
  `parts=${saltState.player.bodyParts.length} nodes=${saltLayout.allNodes.length} L=${saltLayout.leftLimbs.length} R=${saltLayout.rightLimbs.length}`
);

// Real True Kin Praetorian + Becoming Nook equipment_rack install
let prae = E.createInitialTobState('PASSC-PRAE', { ...preset('praetorian'), startingVillage: 'oakhaven' });
const nookIdx = prae.tiles.findIndex((t) => t.isBecomingNook);
if (nookIdx >= 0) {
  const dims = E.getMapDims(prae);
  const nx = nookIdx % dims.w;
  const ny = Math.floor(nookIdx / dims.w);
  const adjIdx = prae.tiles.findIndex((t, i) => {
    const x = i % dims.w;
    const y = Math.floor(i / dims.w);
    return t.kind === 'floor' && Math.max(Math.abs(x - nx), Math.abs(y - ny)) === 1;
  });
  if (adjIdx >= 0) {
    prae = {
      ...prae,
      player: {
        ...prae.player,
        x: adjIdx % dims.w,
        y: Math.floor(adjIdx / dims.w),
        waterDrams: 120,
        inventory: [
          ...prae.player.inventory,
          {
            id: 'passc-credit-wedge',
            name: 'Cybernetic Credit Wedge',
            kind: 'relic' as const,
            glyph: '+',
            color: '#22d3ee',
            valueDrams: 50,
            description: 'Expands License Tier by 2 at a Becoming Nook.',
            isCreditWedge: true,
          },
        ],
      },
    };
  }
}
const praeLicensed = E.performRedeemCreditWedge(prae, 'passc-credit-wedge');
const praeRacked = E.performInstallCybernetic(praeLicensed, 'equipment_rack');
const rackLayout = buildPaperDollLayout(praeRacked.player);
check(
  'True Kin Becoming Nook redeem + install creates RACK nodes and becoming chronicle milestone',
  (praeLicensed.player.licenseTier ?? 0) === 6 &&
    praeRacked.player.bodyParts.some((bp) => bp.grantedByCyberneticId === 'equipment_rack') &&
    rackLayout.allNodes.length === praeRacked.player.bodyParts.length &&
    rackLayout.allNodes.some((n) => n.tag === 'RACK') &&
    (praeRacked.chronicle ?? []).some((e) => e.kind === 'becoming' && e.snap.cells.length === CHRONICLE_SNAP_W * CHRONICLE_SNAP_H),
  `nookIdx=${nookIdx} lic=${praeLicensed.player.licenseTier} parts=${praeRacked.player.bodyParts.length} chr=${praeRacked.chronicle?.length ?? 0}`
);

// Fugitive bound Floating Nearby shard
const fug = E.createInitialTobState('PASSC-FUG', { ...E.DEFAULT_BUILD, fugitive: true });
const fugLayout = buildPaperDollLayout(fug.player);
check(
  'Fugitive bound shard occupies orbital floating node',
  fugLayout.floating.some((n) => Boolean(n.part.equipped?.bound)) &&
    fugLayout.allNodes.length === fug.player.bodyParts.length
);

// Wearable limb fungus badge path (still present in allNodes)
const fungusState = E.createInitialTobState('PASSC-FNG');
const firstHand = fungusState.player.bodyParts.find((bp) => bp.slot === 'hand');
if (firstHand) {
  firstHand.equipped = {
    id: 'test-fungus',
    name: 'Glowcrust Patch',
    kind: 'armor',
    slot: 'hand',
    glyph: 'f',
    color: '#a3e635',
    valueDrams: 0,
    description: 'Rooted fungus.',
    isFungus: true,
  };
}
const fngLayout = buildPaperDollLayout(fungusState.player);
check(
  'limb fungus item remains represented in paper-doll allNodes',
  fngLayout.allNodes.some((n) => Boolean(n.part.equipped?.isFungus)) &&
    fngLayout.allNodes.length === fungusState.player.bodyParts.length
);

// Non-humanoid body plans
const nonHumanCases: Array<{ name: string; plan: BodyPlanId; faction?: string; aiRole?: string }> = [
  { name: 'Salt Hound', plan: 'quadruped', faction: 'beasts' },
  { name: 'Brine Crab', plan: 'insect', faction: 'insects' },
  { name: 'Cracked Survey Drone', plan: 'construct', faction: 'robots' },
  { name: 'Caustic Ooze', plan: 'ooze', faction: 'oozes' },
  { name: 'Laser Turret', plan: 'turret', faction: 'robots', aiRole: 'turret' },
];
for (const c of nonHumanCases) {
  const parts = buildBodyPlanParts(c.plan);
  const lay = buildPaperDollLayout({ name: c.name, faction: c.faction, aiRole: c.aiRole, bodyParts: parts });
  check(
    `non-humanoid ${c.plan} (${c.name}) maps all ${parts.length} slots`,
    lay.plan === c.plan && lay.allNodes.length === parts.length && PAPER_DOLL_SILHOUETTES[lay.plan].svgPaths.length > 0
  );
}
check('ALL_BODY_PLANS has 9 plans', ALL_BODY_PLANS.length === 9);

// Dominated robot & insectoid host stress test (zero duplicate node IDs, 100% slot coverage)
for (const hostSpec of [
  { name: 'Brine Crab', plan: 'insect' as BodyPlanId, faction: 'insects' as const },
  { name: 'Cracked Survey Drone', plan: 'construct' as BodyPlanId, faction: 'robots' as const },
]) {
  const domState = E.createInitialTobState(`PASSC-DOM-${hostSpec.plan}`);
  const domHost = {
    ...domState.player,
    name: hostSpec.name,
    faction: hostSpec.faction,
    bodyParts: buildBodyPlanParts(hostSpec.plan),
  };
  const domLay = buildPaperDollLayout(domHost);
  const ids = domLay.allNodes.map((n) => n.part.id);
  check(
    `dominated ${hostSpec.plan} host (${hostSpec.name}) has zero duplicate/dropped slots`,
    domLay.plan === hostSpec.plan &&
      domLay.allNodes.length === domHost.bodyParts.length &&
      new Set(ids).size === ids.length
  );
}

// Ensure browser-safe non-colliding keybind (Shift+Tab only; no Alt+Tab, no Campfire C clash)
const invTabSrc = readFileSync(join(ROOT, 'src/components/tob/TobInventoryTab.tsx'), 'utf8');
check(
  'TobInventoryTab.tsx binds Shift+Tab (no Alt+Tab, no Campfire C collision)',
  !/(?<!!)e\.altKey\s*&&\s*e\.key\s*===\s*'Tab'/.test(invTabSrc) &&
    !/e\.key\s*===\s*'c'/.test(invTabSrc) &&
    /e\.shiftKey\s*&&\s*!e\.ctrlKey\s*&&\s*!e\.metaKey\s*&&\s*!e\.altKey\s*&&\s*e\.key\s*===\s*'Tab'/.test(invTabSrc)
);

// 3. Quest map markers & toggle (render-safe zero RNG/nextId + pre-Far-Shore 40-col guard)
const qState = E.createInitialTobState('PASSC-QUEST');
const beforeRng = qState.rngState;
const beforeNextId = qState.nextId;
const initMarkers = E.getQuestMarkers(qState);
check(
  'getQuestMarkers is render-safe (zero rngState/nextId mutations) and in-bounds',
  qState.rngState === beforeRng &&
    qState.nextId === beforeNextId &&
    initMarkers.every((m) => m.x >= 0 && m.x < E.OW_W && m.y >= 0 && m.y < E.OW_H)
);
const preFarPayload = structuredClone(E.serializeTobPayload(qState).payload);
preFarPayload.state.overworld = preFarPayload.state.overworld.filter((t: any) => t.x < E.LEGACY_OW_W);
const preFarMarkers = E.getQuestMarkers(preFarPayload.state);
const postFarHydrated = E.hydrateTobPayload(preFarPayload);
check(
  'pre-Far-Shore 40-column overworld stays bounded in getQuestMarkers and expands cleanly on load',
  preFarMarkers.every((m) => m.x >= 0 && m.x < E.LEGACY_OW_W && m.y >= 0 && m.y < E.OW_H) &&
    postFarHydrated !== null &&
    postFarHydrated.overworld.length === E.OW_W * E.OW_H
);
if (qState.quests.length > 0) {
  const qid = qState.quests[0].id;
  const hidden = E.performToggleQuestMarker(qState, qid);
  const restored = E.performToggleQuestMarker(hidden, qid);
  check(
    'performToggleQuestMarker toggles quest pin off and back on',
    hidden.quests[0].unmarked === true && restored.quests[0].unmarked !== true
  );
}

// 4. Real descent milestone, dedupe, codex read, Precognition rollback, cap & save budget.
// Walk to a real stairs_down tile via overworld travel into a wild zone.
let diveState = E.createInitialTobState('PASSC-DIVE');
const owIdx = diveState.overworld.findIndex((t) => t.biome !== 'settlement' && t.x < E.LEGACY_OW_W);
if (owIdx >= 0) {
  const dest = diveState.overworld[owIdx];
  diveState = { ...diveState, owX: dest.x, owY: dest.y, viewMode: 'overworld' };
  diveState = E.performEnterZone(diveState);
}
let stairIdx = diveState.tiles.findIndex((t) => t.kind === 'stairs_down');
if (stairIdx >= 0) {
  const dims = E.getMapDims(diveState);
  diveState = {
    ...diveState,
    player: { ...diveState.player, x: stairIdx % dims.w, y: Math.floor(stairIdx / dims.w) },
  };
}
const descended = E.performStairs(diveState, 'down');
const descentEntries = (descended.chronicle ?? []).filter((e) => e.kind === 'descent');
check(
  'real performStairs down records descent milestone with 11x7 snapshot',
  descended.depth === 1 &&
    descentEntries.length === 1 &&
    descentEntries[0].snap.w === CHRONICLE_SNAP_W &&
    descentEntries[0].snap.h === CHRONICLE_SNAP_H &&
    descentEntries[0].snap.cells.length === 77,
  `depth=${descended.depth} entries=${descentEntries.length} stairIdx=${stairIdx}`
);

// Ascend & re-descend to verify dedupeKey prevents duplicate descent entries for same stratum.
const upAgain = E.performStairs(descended, 'up');
const stairAgain = upAgain.tiles.findIndex((t) => t.kind === 'stairs_down');
const upPositioned =
  stairAgain >= 0
    ? {
        ...upAgain,
        player: {
          ...upAgain.player,
          x: stairAgain % E.getMapDims(upAgain).w,
          y: Math.floor(stairAgain / E.getMapDims(upAgain).w),
        },
      }
    : upAgain;
const descendedAgain = E.performStairs(upPositioned, 'down');
const descentCountAfter = (descendedAgain.chronicle ?? []).filter((e) => e.kind === 'descent').length;
check('re-descending same stratum dedupes milestone', descentCountAfter === 1, `count=${descentCountAfter}`);

// Real Precognition rollback wipes milestone gained inside vision and restores rngState.
let precogBase = E.createInitialTobState('PASSC-PRECOG', {
  ...E.DEFAULT_BUILD,
  genotype: 'mutant',
  mutations: ['precognition'],
});
const pNookIdx = precogBase.tiles.findIndex((t) => t.isBecomingNook);
const pDims = E.getMapDims(precogBase);
if (pNookIdx >= 0) {
  const nx = pNookIdx % pDims.w;
  const ny = Math.floor(pNookIdx / pDims.w);
  const adj = precogBase.tiles.findIndex((t, i) => {
    const x = i % pDims.w;
    const y = Math.floor(i / pDims.w);
    return t.kind === 'floor' && Math.max(Math.abs(x - nx), Math.abs(y - ny)) === 1;
  });
  if (adj >= 0) {
    precogBase = {
      ...precogBase,
      player: { ...precogBase.player, x: adj % pDims.w, y: Math.floor(adj / pDims.w) },
    };
  }
}
const precogOpen = E.performStartPrecognition(precogBase);
const anchorRng = precogOpen.rngState;
const anchorChrLen = precogOpen.chronicle?.length ?? 0;
// Trigger a real milestone inside the vision using a codex book added from real engine template path.
const withBook = {
  ...precogOpen,
  player: {
    ...precogOpen.player,
    inventory: [
      ...precogOpen.player.inventory,
      {
        id: 'codex-precog-check',
        name: 'Codex of Ash',
        kind: 'consumable' as const,
        glyph: '?',
        color: '#fde047',
        valueDrams: 30,
        description: 'A test codex.',
        isBook: true,
        bookRead: false,
        bookTitle: 'Codex of Ash',
        bookExcerpt: 'Salt remembers every turn.',
      },
    ],
  },
};
const afterRead = E.performUseOrEquipItem(withBook, 'codex-precog-check');
check(
  'reading a codex inside vision records a lore milestone',
  (afterRead.chronicle?.length ?? 0) === anchorChrLen + 1 &&
    (afterRead.chronicle ?? []).some((e) => e.kind === 'lore' && e.title.includes('Codex of Ash')),
  `before=${anchorChrLen} after=${afterRead.chronicle?.length ?? 0}`
);
const reverted = E.performRevertPrecognition(afterRead);
check(
  'Precognition revert wipes in-vision milestone and restores rngState',
  (reverted.chronicle?.length ?? 0) === anchorChrLen && reverted.rngState === anchorRng,
  `revertedLen=${reverted.chronicle?.length ?? 0} anchor=${anchorChrLen}`
);

// Cap (20 max), save-budget (<8 KB, zero base64 PNGs), and serialize/hydrate round-trip.
let capped = descended;
const sampleSnap = encodeChronicleSnapshot({
  tiles: capped.tiles,
  mapW: E.getMapDims(capped).w,
  mapH: E.getMapDims(capped).h,
  explored: capped.explored,
  visible: capped.visible,
  enemies: capped.enemies,
  px: capped.player.x,
  py: capped.player.y,
  biome: 'salt_dunes',
  depth: capped.depth,
});
for (let i = 1; i <= 25; i++) {
  capped = {
    ...capped,
    chronicle: appendChronicleEntry(capped.chronicle, {
      id: `chr-cap-${i}`,
      turn: i * 10,
      kind: i % 2 === 0 ? 'boss' : 'lore',
      title: `Milestone #${i}`,
      detail: `Recorded event ${i} under Tob.`,
      zoneName: capped.zoneName,
      depth: i % 5,
      owX: capped.owX,
      owY: capped.owY,
      dedupeKey: `cap:${i}`,
      snap: sampleSnap,
    }),
  };
}
const ser = E.serializeTobPayload(capped);
const baseSer = E.serializeTobPayload({ ...capped, chronicle: [] });
const serJson = JSON.stringify(ser.payload);
const baseBytes = JSON.stringify(baseSer.payload).length;
const fullBytes = serJson.length;
const deltaBytes = fullBytes - baseBytes;
const chrBytes = JSON.stringify(capped.chronicle).length;
check(
  'chronicle caps at 20 entries and keeps oldest pruned',
  capped.chronicle?.length === CHRONICLE_MAX_ENTRIES && capped.chronicle[0].id === 'chr-cap-6',
  `len=${capped.chronicle?.length} first=${capped.chronicle?.[0]?.id}`
);
check(
  'serialized save growth stays under 8 KB ceiling with zero base64 PNGs',
  !serJson.includes('data:image') && chrBytes < 8192 && deltaBytes < 8192,
  `chrBytes=${chrBytes} deltaBytes=${deltaBytes}`
);
const hydrated = E.hydrateTobPayload(ser.payload);
check(
  'serialize/hydrate round-trip preserves chronicle identically',
  hydrated !== null &&
    (hydrated.chronicle?.length ?? 0) === CHRONICLE_MAX_ENTRIES &&
    hydrated.chronicle?.[19]?.title === 'Milestone #25' &&
    getChronicleSummary(hydrated.chronicle).milestones === CHRONICLE_MAX_ENTRIES
);

// Legacy save missing chronicle hydrates safely to []
const legacyPayload = structuredClone(ser.payload);
delete legacyPayload.state.chronicle;
const legacyHydrated = E.hydrateTobPayload(legacyPayload);
check('legacy save missing chronicle hydrates cleanly to []', Array.isArray(legacyHydrated?.chronicle) && legacyHydrated!.chronicle!.length === 0);
check('hydrateChronicle rejects malformed snapshots', hydrateChronicle([{ kind: 'lore', title: 'bad', snap: { w: 11, h: 7, cells: 'short' } }]).length === 0);

// 5. Chargen biome dioramas & starting faction standing parity with real createInitialTobState.
for (const vid of Object.keys(E.STARTING_VILLAGE_DEFS) as E.StartingVillageId[]) {
  const dio = STARTING_VILLAGE_DIORAMAS[vid];
  check(
    `diorama ${vid} has 32 tiles and valid biome palette`,
    Boolean(dio) && dio.tiles.length === DIORAMA_W * DIORAMA_H && Boolean(LOCAL_BIOME_PALETTES[dio.biome])
  );
}

const repCases: Array<{ label: string; cfg: E.CharacterBuildConfig }> = [
  { label: 'classic', cfg: { ...E.DEFAULT_BUILD, playMode: 'classic' } },
  { label: 'wander', cfg: { ...E.DEFAULT_BUILD, playMode: 'wander' } },
  { label: 'consul', cfg: { ...E.DEFAULT_BUILD, genotype: 'truekin', caste: 'consul', cybernetic: 'night_vision' } },
  { label: 'hydrarch', cfg: { ...E.DEFAULT_BUILD, genotype: 'truekin', caste: 'hydrarch', cybernetic: 'night_vision' } },
  { label: 'socially_repugnant', cfg: { ...E.DEFAULT_BUILD, genotype: 'mutant', defects: ['socially_repugnant'] } },
  { label: 'fugitive', cfg: { ...E.DEFAULT_BUILD, fugitive: true } },
];
for (const rc of repCases) {
  const preview = buildStartingRepPreview({
    playMode: rc.cfg.playMode ?? 'classic',
    genotype: rc.cfg.genotype,
    caste: rc.cfg.caste,
    defects: rc.cfg.defects,
    fugitive: rc.cfg.fugitive,
  });
  const real = E.createInitialTobState(`PASSC-REP-${rc.label}`, rc.cfg);
  const keys = Object.keys(preview.baseRep) as E.FactionId[];
  const mismatch = keys.find((k) => preview.baseRep[k] !== real.factionRep[k]);
  check(
    `starting rep preview matches real newGame for ${rc.label}`,
    !mismatch,
    mismatch ? `${mismatch}: preview=${preview.baseRep[mismatch]} real=${real.factionRep[mismatch]}` : ''
  );
}

// Live chargen wiring check: uses real tobLocalTiles dioramas, CALLING_DEFS, CASTE_DEFS, and buildStartingRepPreview
const ccSrc = readFileSync(join(ROOT, 'src/components/tob/TobCharacterCreation.tsx'), 'utf8');
check(
  'TobCharacterCreation.tsx wires live dioramas, CALLING_DEFS, CASTE_DEFS, and buildStartingRepPreview',
  ccSrc.includes('STARTING_VILLAGE_DIORAMAS') &&
    ccSrc.includes('drawLocalTileOnCanvas') &&
    ccSrc.includes('CALLING_DEFS') &&
    ccSrc.includes('CASTE_DEFS') &&
    ccSrc.includes('buildStartingRepPreview')
);
for (const cid of Object.keys(E.CALLING_DEFS) as E.CallingId[]) {
  const real = E.createInitialTobState(`PASSC-CALL-${cid}`, { ...E.DEFAULT_BUILD, genotype: 'mutant', calling: cid });
  const expected = E.CALLING_DEFS[cid].startingSkills;
  check(
    `calling ${cid} starting skills match live newGame`,
    expected.every((s) => (real.player.skills ?? []).includes(s))
  );
}
for (const cid of Object.keys(E.CASTE_DEFS) as E.CasteId[]) {
  const real = E.createInitialTobState(`PASSC-CASTE-${cid}`, { ...E.DEFAULT_BUILD, genotype: 'truekin', caste: cid, cybernetic: 'night_vision' });
  const expected = E.CASTE_DEFS[cid].startingSkills;
  check(
    `caste ${cid} starting skills match live newGame`,
    expected.every((s) => (real.player.skills ?? []).includes(s))
  );
}

console.log(`\nPass C checks: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
