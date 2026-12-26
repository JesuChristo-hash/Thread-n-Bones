/**
 * Polish & tightening batch checks:
 * 1. Dual-gated Tinkering ladder (Disassemble, Tinker I/II/III, Data Disks, Blueprints, Mods, Cells)
 * 2. Distinct declarative starting packs across all 12 callings & castes
 * 3. Canvas popup edge clamping (clampPopupX) and LASER (never LASE) tag hygiene
 * 4. Exhaustive severed-limb grammar across every bodyPlan, dynamic limbs, Golem frames & stress nouns
 * Run: npx tsx scripts/check-tob-polish-batch.ts
 */
import * as E from '../src/utils/tobEngine';
import { clampPopupX } from '../src/utils/tob/tobEffects';
import { GOLEM_FRAMES, type GolemFrameId } from '../src/utils/tob/tobGolem';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

const flat = (n: number): E.Attributes => ({ str: n, agi: n, tou: n, int: n, wil: n, ego: n });

// ── 1. Dual-gated Tinkering ladder ────────────────────────────────────────────
{
  const base = E.createInitialTobState('POLISH-TINKER', { ...E.DEFAULT_BUILD });
  const junk: E.TobItem = {
    id: 'scrap-test',
    name: 'Iron Short Sword',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#fff',
    weight: 3,
    valueDrams: 18,
    description: 'Plain blade.',
  };

  // Disassemble: INT 14 without skill blocked; INT 15 allowed; tk_strip at INT 12 allowed
  const dull = {
    ...base,
    player: {
      ...base.player,
      skills: [] as E.SkillId[],
      attrs: { ...flat(16), int: 14 },
      inventory: [junk],
      bits: 0,
    },
  };
  check('Disassemble refused at INT 14 without tk_strip', !E.canDisassemble(dull.player));
  const blockedScrap = E.performDisassembleItem(dull, junk.id);
  check(
    'performDisassembleItem blocks and preserves item at INT 14',
    blockedScrap.player.inventory.some((i) => i.id === junk.id) &&
      blockedScrap.logs.some((l) => l.text.includes('Requires Strip for Parts'))
  );
  const blockedBulk = E.performScrapAllJunk(dull);
  check('performScrapAllJunk blocks at INT 14', blockedBulk.player.inventory.some((i) => i.id === junk.id));

  const int15 = { ...dull, player: { ...dull.player, attrs: { ...flat(16), int: 15 } } };
  check('Disassemble allowed at INT 15 without skill', E.canDisassemble(int15.player));
  const okScrap15 = E.performDisassembleItem(int15, junk.id);
  check('performDisassembleItem succeeds at INT 15', !okScrap15.player.inventory.some((i) => i.id === junk.id));

  const strip12 = {
    ...dull,
    player: { ...dull.player, skills: ['tk_strip'] as E.SkillId[], attrs: { ...flat(16), int: 12 } },
  };
  check('Disassemble allowed with tk_strip even at INT 12', E.canDisassemble(strip12.player));

  // Dual gates: Tinker I (INT 18), Tinker II (INT 22), Tinker III (INT 26)
  const thermalRec = E.TINKER_RECIPES.find((r) => r.id === 'thermal_grenade')!;
  const cellsRec = E.TINKER_RECIPES.find((r) => r.id === 'energy_cells')!;
  const sprayRec = E.TINKER_RECIPES.find((r) => r.id === 'spray_a_brain')!;

  const noSkillHighInt = {
    ...base,
    player: {
      ...base.player,
      skills: [] as E.SkillId[],
      attrs: { ...flat(16), int: 26 },
      bits: 20,
      bitLocker: { A: 5, B: 5, C: 5, D: 5 },
      knownTinkerRecipes: [...E.DEFAULT_KNOWN_TINKER_RECIPES, 'energy_cells', 'spray_a_brain'] as E.TinkerRecipeId[],
    },
  };
  const gNoSkill = E.canCraftTinkerRecipe(noSkillHighInt.player, thermalRec);
  check(
    'High INT without Tinker I still fails dual gate',
    !gNoSkill.ok && gNoSkill.reason === 'skill' && gNoSkill.missingGate === 'Requires Tinker I'
  );

  const skillLowInt = {
    ...noSkillHighInt,
    player: {
      ...noSkillHighInt.player,
      skills: ['tk_tinker_1'] as E.SkillId[],
      attrs: { ...flat(16), int: 17 },
    },
  };
  const gLowInt = E.canCraftTinkerRecipe(skillLowInt.player, thermalRec);
  check(
    'Tinker I at INT 17 fails dual gate',
    !gLowInt.ok && gLowInt.reason === 'int' && gLowInt.missingGate === 'Requires INT 18 (you: 17)'
  );

  const bothMissing = E.formatTinkerTierGate([], 15, 1);
  check(
    'Both-missing gate message format matches spec',
    bothMissing === 'Requires Tinker I · INT 18 (you: 15)',
    bothMissing ?? 'null'
  );

  // Assayer's Loupe bridges 17 -> 18 INT for Tinker I
  const loupe = E.buildHoardItem('assayers_loupe', 'loupe-1') as E.TobItem;
  const withLoupe = {
    ...skillLowInt,
    player: {
      ...skillLowInt.player,
      bodyParts: skillLowInt.player.bodyParts.map((bp) =>
        bp.slot === 'face' ? { ...bp, equipped: loupe } : bp
      ),
    },
  };
  check('Assayer’s Loupe (+1 INT) bridges 17 → 18 for Tinker I', E.getActorTinkerTier(withLoupe.player) === 1);
  const crafted = E.performCraftTinkerItem(withLoupe, 'thermal_grenade');
  check(
    'performCraftTinkerItem succeeds when Tinker I + INT 18 met',
    crafted.player.inventory.some((i) => i.grenadeKind === 'thermal' && i.craftedByPlayer) &&
      (crafted.player.bits ?? 0) === 18
  );

  // Refused craft logs dual gate message and preserves bits
  const refusedCraft = E.performCraftTinkerItem(
    { ...base, player: { ...base.player, skills: [], attrs: { ...flat(16), int: 15 }, bits: 10 } },
    'thermal_grenade'
  );
  check(
    'performCraftTinkerItem refusal preserves bits and names both missing gates',
    refusedCraft.player.bits === 10 &&
      refusedCraft.logs.some((l) => l.text.includes('Requires Tinker I · INT 18 (you: 15)'))
  );

  // Artifex Turn-1 check: starts with tk_strip, tk_tinker_1, tk_tinker_2 and INT 24
  const artifexBuild = E.CHARACTER_PRESETS.find((pr) => pr.id === 'artifex')!.build;
  const artifex = E.createInitialTobState('POLISH-ARTIFEX', artifexBuild);
  check(
    'Artifex preset meets Tinker II on Turn 1',
    E.getActorTinkerTier(artifex.player) >= 2 && E.canCraftTinkerRecipe(artifex.player, cellsRec).ok
  );

  // Tinker III gate for Spray-a-Brain
  const t2Only = {
    ...noSkillHighInt,
    player: { ...noSkillHighInt.player, skills: ['tk_tinker_1', 'tk_tinker_2'] as E.SkillId[], attrs: { ...flat(16), int: 25 } },
  };
  check('Tinker II + INT 25 blocks Spray-a-Brain (Tinker III + INT 26)', !E.canCraftTinkerRecipe(t2Only.player, sprayRec).ok);
  const t3Ready = {
    ...t2Only,
    player: { ...t2Only.player, skills: ['tk_tinker_1', 'tk_tinker_2', 'tk_tinker_3'] as E.SkillId[], attrs: { ...flat(16), int: 26 } },
  };
  check('Tinker III + INT 26 unlocks Spray-a-Brain', E.getActorTinkerTier(t3Ready.player) === 3 && E.canCraftTinkerRecipe(t3Ready.player, sprayRec).ok);

  // Data Disk refusal preserves disk; qualified upload learns schematic
  const diskTpl = E.ITEM_TEMPLATES.find((t) => t.dataDiskRecipeId === 'concussion_grenade')!;
  const diskItem = E.createItemFromTemplate({ nextId: 900 }, diskTpl);
  const diskBlocked = E.performUseOrEquipItem(
    { ...base, player: { ...base.player, skills: ['tk_tinker_1'], attrs: { ...flat(16), int: 18 }, inventory: [diskItem] } },
    diskItem.id
  );
  check(
    'Data Disk refused without Tinker II + INT 22 and NOT consumed',
    diskBlocked.player.inventory.some((i) => i.id === diskItem.id) &&
      diskBlocked.logs.some((l) => l.text.includes('Cannot decode Data Disk') && l.text.includes('Tinker II'))
  );
  const diskOk = E.performUseOrEquipItem(
    { ...base, player: { ...base.player, skills: ['tk_tinker_1', 'tk_tinker_2'], attrs: { ...flat(16), int: 22 }, inventory: [diskItem] } },
    diskItem.id
  );
  check(
    'Data Disk uploads when Tinker II + INT 22 met',
    !diskOk.player.inventory.some((i) => i.id === diskItem.id) && E.hasLearnedTinkerRecipe(diskOk.player, 'concussion_grenade')
  );

  // Blueprint, Mod, and Power Cell gates + real verbs
  const bpState: E.TobGameState = {
    ...base,
    player: {
      ...base.player,
      skills: ['tk_tinker_1'],
      attrs: { ...flat(16), int: 18 },
      bits: 20,
      bitLocker: { A: 5, B: 5, C: 5, D: 5 },
      learnedBlueprints: ['Bronze Dagger'],
    },
  };
  const bpBuilt = E.performBuildBlueprint(bpState, 'Bronze Dagger');
  check('performBuildBlueprint builds Tier-A blueprint at Tinker I + INT 18', bpBuilt.player.inventory.some((i) => i.name === 'Bronze Dagger' && i.craftedByPlayer));
  const bpRefused = E.performBuildBlueprint({ ...bpState, player: { ...bpState.player, skills: [] } }, 'Bronze Dagger');
  check('performBuildBlueprint refuses without Tinker I', !bpRefused.player.inventory.some((i) => i.name === 'Bronze Dagger'));

  const laser = E.createItemFromTemplate({ nextId: 910 }, E.ITEM_TEMPLATES.find((t) => t.name === 'Laser Pistol')!);
  const cellState: E.TobGameState = {
    ...bpState,
    player: { ...bpState.player, inventory: [laser] },
  };
  const cellBlocked = E.performSwapPowerCell(cellState, laser.id, 'antimatter');
  check('Antimatter cell blocked below Tinker III + INT 26', !cellBlocked.player.inventory.find((i) => i.id === laser.id)?.powerCell);
  const cellOk = E.performSwapPowerCell(cellState, laser.id, 'solar');
  check('performSwapPowerCell sockets Solar Cell at Tinker I + INT 18', cellOk.player.inventory.find((i) => i.id === laser.id)?.powerCell === 'solar');
  check('Nanon mod blocked below Tinker III + INT 26', Boolean(E.getModBar(cellState.player, laser, 'nanon')));
}

// ── 2. Distinct Declarative Starting Packs ────────────────────────────────────
{
  const roles = Object.keys(E.STARTING_PACK_DEFS) as E.StartingRoleId[];
  check('All 12 callings and castes have declarative starting packs', roles.length === 12);
  const signatures = new Set<string>();
  for (const roleId of roles) {
    const entries = E.STARTING_PACK_DEFS[roleId];
    const isTrueKin = roleId in E.CASTE_DEFS;
    const display = E.getStartingPackDisplayItems(roleId);
    check(`${roleId}: universal Waterskin present`, entries[0].kind === 'vessel' && entries[0].vessel === 'waterskin');
    check(`${roleId}: display list length matches entries`, display.length === entries.length);
    signatures.add(entries.map((e) => (e.kind === 'template' ? `${e.templateName}:${e.count ?? 1}` : `${e.kind}:${e.label}`)).join('|'));

    const build: E.CharacterBuildConfig = {
      ...E.DEFAULT_BUILD,
      genotype: isTrueKin ? 'truekin' : 'mutant',
      calling: isTrueKin ? 'warden' : (roleId as E.CallingId),
      caste: isTrueKin ? (roleId as E.CasteId) : 'praetorian',
      attrs: E.makeBaseAttrs(isTrueKin ? 'truekin' : 'mutant'),
      mutations: isTrueKin ? [] : ['carapace'],
      cybernetic: isTrueKin ? 'night_vision' : null,
      startingVillage: 'oakhaven',
    };
    const s = E.createInitialTobState(`PACK-${roleId}`, build);
    check(`${roleId}: starts hydrated with >= 48 waterDrams and waterskin`, s.player.waterDrams >= 48 && s.player.inventory.some((it) => it.vesselKind === 'waterskin'));
    const hasExpectedTemplates = entries
      .filter((e): e is Extract<E.StartingPackEntry, { kind: 'template' }> => e.kind === 'template')
      .every((e) => s.player.inventory.filter((it) => it.name === e.templateName).length >= (e.count ?? 1));
    check(`${roleId}: spawned pack contains every declared template`, hasExpectedTemplates);
  }
  check('All 12 starting packs are distinct', signatures.size === 12, `${signatures.size}/12 unique`);
}

// ── 3. Canvas popup edge clamping & LASER tag ─────────────────────────────────
{
  const w = 1012;
  const textW = 64;
  check('clampPopupX keeps left-edge popup fully in view', clampPopupX(11, textW, 0, w, 4) >= textW / 2 + 4);
  check('clampPopupX keeps right-edge popup fully in view', clampPopupX(w - 5, textW, 0, w, 4) <= w - textW / 2 - 4);
  check('clampPopupX preserves centered popup', clampPopupX(500, textW, 0, w, 4) === 500);
  check('clampPopupX handles scrolled camera origin', clampPopupX(200, textW, 198, w, 4) >= 198 + textW / 2 + 4);

  const s = E.createInitialTobState('LASER-POPUP');
  const foe: E.TobActor = {
    ...s.enemies[0],
    hp: 50,
    maxHp: 50,
    baseDV: 1,
    baseAV: 0,
    x: s.player.x + 1,
    y: s.player.y,
    provoked: true,
  };
  const fireState: E.TobGameState = {
    ...s,
    player: {
      ...s.player,
      mutations: ['light_manipulation'],
      abilities: [{ id: 'light_manipulation', cooldownLeft: 0, charges: 4, maxCharges: 4, rechargeCounter: 0 }],
    },
    enemies: [foe],
    visible: new Uint8Array(s.visible.length).fill(1),
  };
  const afterLase = E.performUseAbility(fireState, 'light_manipulation', foe.x, foe.y);
  check(
    'Light Manipulation emits full LASER popup (never LASE)',
    afterLase.recentPopups.some((pop) => pop.text.includes('LASER')) &&
      !afterLase.recentPopups.some((pop) => /\bLASE\b/.test(pop.text)),
    afterLase.recentPopups.map((p) => p.text).join(', ')
  );
}

// ── 4. Exhaustive severed-limb grammar proof ──────────────────────────────────
{
  const badArticleRe = /^(A|An)\s+freshly severed\s+(feet|hands|pincers|treads|wings|forepaws|hind paws|forelegs|midlegs|hindlegs|talons|claws|legs|arms|antennae)\b/i;
  const badAnRe = /^A\s+[aeiou]/i;
  const badARe = /^An\s+[^aeiouh]/i;

  const allLabels = new Set<string>([
    'Feet', 'Hind Feet', 'Hands', 'Pincers', 'Treads', 'Wings',
    'Arm', 'Right Arm', 'Antenna', 'Eye', 'Abdomen', 'Face', 'Chassis', 'Gelatinous Mass',
    'Chimera Hand', 'Chitinous Appendage', 'Extra Bone Arm', 'Spore Tendril',
  ]);
  for (const plan of E.ALL_BODY_PLAN_IDS) {
    const parts = E.buildBodyPlanParts(plan, ['multiple_arms', 'two_headed', 'multiple_legs'], ['equipment_rack']);
    for (const bp of parts) allLabels.add(bp.label);
  }
  for (const frame of Object.keys(GOLEM_FRAMES) as GolemFrameId[]) {
    for (const bp of E.buildBodyPlanParts(GOLEM_FRAMES[frame].plan, frame === 'gantry' ? ['multiple_arms'] : [])) {
      allLabels.add(bp.label);
    }
  }

  for (const label of allLabels) {
    const desc = E.describeSeveredLimb(label);
    const bareDesc = E.describeSeveredLimb(label, { adjective: '' });
    check(
      `Grammar ok for "${label}"`,
      !badArticleRe.test(desc) && !badAnRe.test(bareDesc) && !badARe.test(bareDesc),
      `${desc} | ${bareDesc}`
    );
  }

  check('Feet drops article', E.describeSeveredLimb('Feet') === 'Freshly severed feet still slick with blood.');
  check('Pincers drops article', E.describeSeveredLimb('Pincers') === 'Freshly severed pincers still slick with blood.');
  check('Treads drops article', E.describeSeveredLimb('Treads') === 'Freshly severed treads still slick with blood.');
  check('Arm with vowel adjective gets An', E.describeSeveredLimb('Arm', { adjective: 'intact severed' }) === 'An intact severed arm still slick with blood.');
  check('Arm without adjective gets An', E.describeSeveredLimb('Arm', { adjective: '' }) === 'An arm still slick with blood.');
  check('Chassis stays singular', E.describeSeveredLimb('Chassis') === 'A freshly severed chassis still slick with blood.');
  check('Gelatinous Mass stays singular', E.describeSeveredLimb('Gelatinous Mass') === 'A freshly severed gelatinous mass still slick with blood.');

  // Live attemptDismember on a Feet slot emits article-free description
  const d = E.createInitialTobState('SEVER-FEET');
  const target: E.TobActor = {
    ...d.enemies[0],
    name: 'Test Strider',
    bodyParts: [{ id: 'feet', label: 'Feet', slot: 'feet', severable: true, severed: false, regrowTurns: 0, equipped: null }],
  };
  E.attemptDismember(d, d.player, target);
  const dropped = d.groundItems.find((it) => it.kind === 'limb');
  check(
    'Live attemptDismember on Feet produces grammatical loot description and plural verb',
    Boolean(dropped && dropped.description === 'Freshly severed feet still slick with blood.') &&
      d.logs.some((l) => l.text.includes('They hit the stone!'))
  );
}

console.log(`\nPolish batch: ${passed} checks passed.`);
