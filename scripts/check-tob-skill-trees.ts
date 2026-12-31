/**
 * Skill trees and the elder's main quest. Run: npx tsx scripts/check-tob-skill-trees.ts
 */
import * as E from '../src/utils/tobEngine';
import { ACT2_QUEST_ID, ACT2_STEP, MAIN_NAMES_DRAMS, MAIN_REWARD_DRAMS, MAIN_STEP } from '../src/utils/tob/tobQuests';
import { computeLootWeight } from '../src/utils/tob/tobLoot';
import { WEAPON_MOD_DEFS } from '../src/utils/tob/tobArtifacts';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// ── Skill trees ────────────────────────────────────────────────────────────────
const ids = Object.keys(E.SKILL_DEFS) as E.SkillId[];
check('Every tree has at least 3 skills', E.SKILL_TREE_ORDER.every((t) => ids.filter((i) => E.SKILL_DEFS[i].tree === t).length >= 3));
check('Every prerequisite exists and sits in the same tree', ids.every((i) => {
  const r = E.SKILL_DEFS[i].requires;
  return !r || (E.SKILL_DEFS[r] && E.SKILL_DEFS[r].tree === E.SKILL_DEFS[i].tree);
}));

let s = E.createInitialTobState('SKILLS', { ...E.DEFAULT_BUILD });
s.player.skills = [];
s.player.skillPoints = 20;
s.player.attrs = { str: 24, agi: 24, tou: 24, int: 24, wil: 24, ego: 24 };
const blocked = E.performUnlockSkill(s, 'lb_master');
check('A skill is refused before its prerequisite', !blocked.player.skills?.includes('lb_master') && blocked.player.skillPoints === 20);

const av0 = E.getActorAV(s.player);
const dv0 = E.getActorDV(s.player);
const ms0 = E.getActorMoveSpeed(s.player);
const hp0 = s.player.maxHp;
for (const id of ['tac_footwork', 'tac_steel_skin', 'tac_fleet', 'tac_veteran', 'sv_hardy', 'sv_salt_tough'] as E.SkillId[]) {
  s = E.performUnlockSkill(s, id);
}
check('Footwork + Battle-Hardened: +1 AV, +2 DV', E.getActorAV(s.player) === av0 + 1 && E.getActorDV(s.player) === dv0 + 2, `AV ${av0}->${E.getActorAV(s.player)} DV ${dv0}->${E.getActorDV(s.player)}`);
check('Fleet-Footed raises move speed', E.getActorMoveSpeed(s.player) > ms0, `${ms0}->${E.getActorMoveSpeed(s.player)}`);
check('Hardy + Salt-Tough: +20 Max HP', s.player.maxHp === hp0 + 20, `${hp0}->${s.player.maxHp}`);
check('Costs were paid (1+1+2+3+1+2)', s.player.skillPoints === 20 - 10, `${s.player.skillPoints} SP left`);

s.player.hp = s.player.maxHp;

// Weapon tree: compare a long blade's profile before and after Blade Discipline + Swordmaster.
const lbHand = s.player.bodyParts.find((bp) => bp.slot === 'hand' && bp.equipped?.kind === 'weapon');
if (lbHand?.equipped && E.inferWeaponClass(lbHand.equipped) === 'long_blade') {
  s.player.skillPoints = 10;
  s = E.performUnlockSkill(s, 'long_blade_stance');
  const before = E.getActorWeapons(s.player)[0];
  s = E.performUnlockSkill(s, 'lb_discipline');
  s = E.performUnlockSkill(s, 'lb_master');
  const after = E.getActorWeapons(s.player)[0];
  check('Lunge + Swordmaster: +1 hit, +2 dmg, wider crit', after.hitBonus === before.hitBonus + 1 && after.dmgBonus === before.dmgBonus + 2 && Boolean(after.expandedCrit));
} else {
  console.log('skip long blade profile check (default build holds no long blade)');
}

// ── Elder and the main quest ───────────────────────────────────────────────────
const town = E.createInitialTobState('ELDER', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
const elder = town.enemies.find((e) => E.isTownElder(town, e));
check('Oakhaven has an elder', Boolean(elder), elder?.name ?? 'none');
const errandOpen = town.quests.find((q) => q.kind === 'errand' && !q.completed);
check('The first errand is open at the start', Boolean(errandOpen));
check('The elder shows "!" for the main quest/errand', E.getQuestInterest(town, elder!) === 'act');
const gated = E.performAskElder(town, elder!.id);
const gatedMain = gated.quests.find((q) => q.kind === 'main')!;
check('Asking the elder while their errand is open holds MAIN_STEP.ASK', gatedMain.progress === MAIN_STEP.ASK);
const gatedQuote = gated.enemies.find((e) => e.id === elder!.id)?.npcQuote ?? '';
check('The elder reminds you to finish the errand first', gatedQuote.includes('first'));

// Completing the errand in the same town immediately unlocks and begins The Falling Water.
const withErrandItem: E.TobGameState = {
  ...town,
  player: {
    ...town.player,
    inventory: [
      ...town.player.inventory,
      { id: 'test-errand-item', name: 'Sluice Key', kind: 'relic', glyph: '*', color: '#fde047', weight: 1, valueDrams: 0, description: 'A green bronze sluice key.', questId: errandOpen!.id },
    ],
  },
};
const afterErrand = E.performMoveOrAttack(withErrandItem, elder!.x - withErrandItem.player.x, elder!.y - withErrandItem.player.y);
const main = afterErrand.quests.find((q) => q.kind === 'main')!;
check('Turning in the errand starts the main quest', main.progress > MAIN_STEP.ASK, `step ${main.progress}`);
const said = afterErrand.enemies.find((e) => e.id === elder!.id)?.npcQuote ?? '';
check('The elder says something about it', said.length > 20);

// ── Playtest quirk fixes ──────────────────────────────────────────────────────
// 1. Auto-explore ignores items dropped by the player; manual pickup clears droppedByPlayer.
let dropTest = E.createInitialTobState('DROP', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
const dropItem = dropTest.player.inventory.find((i) => !i.questId)!;
dropTest = E.performDropItem(dropTest, dropItem.id);
const onFloor = dropTest.groundItems.find((i) => i.id === dropItem.id);
check('Dropped item is marked droppedByPlayer', Boolean(onFloor?.droppedByPlayer));
const aeStep = E.getAutoExploreStep(dropTest);
check('Auto-explore does not stop at [0,0] to re-loot dropped item', !(aeStep && aeStep[0] === 0 && aeStep[1] === 0));
dropTest = E.performPickup(dropTest);
const pickedBack = dropTest.player.inventory.find((i) => i.id === dropItem.id);
check('Manual pickup clears droppedByPlayer', Boolean(pickedBack && !pickedBack.droppedByPlayer));

// 2. Elder completion quote does not prepend errand nag ("Still dropping").
let wordTest = E.createInitialTobState('WORD', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
/** Landmarks stand elsewhere in every world: ask the world the check is in. */
const standsAt = (st: E.TobGameState, id: E.LandmarkId) => st.overworld.find((t) => t.landmarkId === id)!;
const spireAt = standsAt(town, 'spindle_spire');
const [wellsAt, pitAt, act2SpireAt] = (['rust_wells', 'golgotha_pit', 'spindle_spire'] as const).map((id) => standsAt(wordTest, id));
const wElder = wordTest.enemies.find((e) => E.isTownElder(wordTest, e))!;
wordTest = E.performMoveOrAttack(wordTest, wElder.x - wordTest.player.x, wElder.y - wordTest.player.y);
wordTest = {
  ...wordTest,
  quests: wordTest.quests.map((q) => (q.kind === 'main' ? { ...q, progress: MAIN_STEP.WORD } : q)),
  activeTalkNpcId: null,
};
wordTest = E.performMoveOrAttack(wordTest, wElder.x - wordTest.player.x, wElder.y - wordTest.player.y);
const wQuote = wordTest.enemies.find((e) => e.id === wElder.id)?.npcQuote ?? '';
check('Elder main-quest completion suppresses errand nag', !wQuote.includes('Still dropping') && wQuote.includes('It is rising'), wQuote);
const pylonLead = wordTest.quests.find((q) => q.id === ACT2_QUEST_ID);
check('Completing The Falling Water logs Act II: The Souring Tide', Boolean(pylonLead && !pylonLead.completed && pylonLead.kind === 'act2' && pylonLead.placeDepth === 2 && pylonLead.placeX === wellsAt.x && pylonLead.placeY === wellsAt.y));

// ── Batch 2: Tomb escalation & Spindle Spire Sanctum ──────────────────────────
const tombs = town.sultans.filter((su) => su.historicSiteCoords);
const depths = tombs.map((su) => E.getSultanTombDepth(town, su.index));
check('Tomb depths escalate across the 3 tombs (1, 2, 2)', depths.join() === '1,2,2', depths.join(','));

const cherubState: E.TobGameState = {
  ...town,
  quests: town.quests.map((q) => (q.kind === 'main' ? { ...q, progress: MAIN_STEP.CHERUB } : q)),
};
const cherubPlace = E.getQuestPlace(cherubState, cherubState.quests.find((q) => q.kind === 'main')!);
check('MAIN_STEP.CHERUB points to Spindle Spire depth 5', Boolean(cherubPlace && cherubPlace.x === spireAt.x && cherubPlace.y === spireAt.y && cherubPlace.depth === 5));

// Enter Tomb 2 at Stratum -1 (no relic yet), then descend to Stratum -2 (relic + Reliquary-Keeper).
const tomb2 = tombs[1];
let t2: E.TobGameState = { ...town, owX: tomb2.historicSiteCoords!.x, owY: tomb2.historicSiteCoords!.y, viewMode: 'local', depth: 0 };
const at1 = t2.player.y * E.MAP_W + t2.player.x;
t2.tiles = t2.tiles.slice();
t2.tiles[at1] = { ...t2.tiles[at1], kind: 'stairs_down' };
t2 = E.performStairs(t2, 'down');
check('Tomb 2 Stratum -1 does not spawn the relic yet', !t2.groundItems.some((i) => i.kind === 'relic' && i.sultanIdx === tomb2.index));
const at2 = t2.player.y * E.MAP_W + t2.player.x;
t2.tiles = t2.tiles.slice();
t2.tiles[at2] = { ...t2.tiles[at2], kind: 'stairs_down' };
t2 = E.performStairs(t2, 'down');
check('Tomb 2 Stratum -2 spawns the relic', t2.groundItems.some((i) => i.kind === 'relic' && i.sultanIdx === tomb2.index));
check('Tomb 2 Stratum -2 spawns its named Reliquary-Keeper', t2.enemies.some((e) => e.name.includes('Reliquary-Keeper')));

// ── Batch 3: Bulk Scrap Junk & Auto-Loot Heavy Filter ─────────────────────────
let junkState = E.createInitialTobState('JUNK', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
const bitsBefore = junkState.player.bits ?? 0;
junkState = {
  ...junkState,
  player: {
    ...junkState.player,
    inventory: [
      { id: 'j-mundane', name: 'Iron Mail', kind: 'armor', glyph: '[', color: '#94a3b8', weight: 14, valueDrams: 18, description: 'Heavy iron.' },
      { id: 'j-modded', name: 'Masterwork Iron Mail', kind: 'armor', glyph: '[', color: '#94a3b8', weight: 14, valueDrams: 28, description: 'Modded.', mod: 'masterwork' },
      { id: 'j-unid', name: 'Chrome Plate', kind: 'armor', glyph: '[', color: '#38bdf8', weight: 12, valueDrams: 40, description: 'Unid.', unidentified: true },
      { id: 'j-quest', name: 'Quest Blade', kind: 'weapon', glyph: '/', color: '#fde047', weight: 4, valueDrams: 0, description: 'Quest.', questId: 'errand-first' },
      { id: 'j-relic', name: 'Sultan Sword', kind: 'weapon', glyph: '/', color: '#fde047', weight: 4, valueDrams: 80, description: 'Relic.', sultanIdx: 0 },
    ],
  },
};
junkState = E.performScrapAllJunk(junkState);
check('Scrap Junk removes mundane gear and grants Bits', !junkState.player.inventory.some((i) => i.id === 'j-mundane') && (junkState.player.bits ?? 0) > bitsBefore);
check('Scrap Junk spares modded, unidentified, quest, and relic items', junkState.player.inventory.length === 4);

let filterState = E.createInitialTobState('FILTER', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
filterState = {
  ...filterState,
  groundItems: [
    { id: 'g-heavy', name: 'Heavy Plate', kind: 'armor', glyph: '[', color: '#94a3b8', weight: 16, valueDrams: 15, description: 'Heavy.', x: filterState.player.x, y: filterState.player.y },
  ],
};
const stepAll = E.getAutoExploreStep(filterState);
check('Auto-Loot All stops to pick up heavy mundane armor', Boolean(stepAll && stepAll[0] === 0 && stepAll[1] === 0));
filterState = E.performToggleAutoLootFilter(filterState);
const stepLight = E.getAutoExploreStep(filterState);
check('Auto-Loot Light skips heavy mundane armor', !(stepLight && stepLight[0] === 0 && stepLight[1] === 0));

// ── Balance Batch 1: Crysteel depth gating & cache reach ──────────────────────
const crysteelArmor = E.ITEM_TEMPLATES.filter((t) => t.kind === 'armor' && /Crysteel/i.test(t.name));
check('No Crysteel armor has minDepth < 5', crysteelArmor.length > 0 && crysteelArmor.every((t) => t.minDepth >= 5));
const crysteelHelm = crysteelArmor.find((t) => t.name === 'Crysteel Visored Helm')!;
check('Stratum -3 cache cannot spawn minDepth 5 Crysteel', computeLootWeight(crysteelHelm, { depth: 3, mode: 'cache' }) === 0);

// ── Balance Batch 2: Water economy & merchant purses ─────────────────────────
check('Main quest dram payouts are tightened (35 / 80)', MAIN_NAMES_DRAMS === 35 && MAIN_REWARD_DRAMS === 80);
const townMerchants = town.enemies.filter((e) => e.isMerchant);
check('Town merchants start with tightened water purses (<= 70 dr)', townMerchants.length > 0 && townMerchants.every((m) => (m.waterDrams ?? 0) <= 70));

// ── Balance Batch 3: Chrome Cherub threat & elemental mod accessibility ────────
let spireSanctum: E.TobGameState = { ...town, owX: spireAt.x, owY: spireAt.y, viewMode: 'local', depth: 4 };
const sAt = spireSanctum.player.y * E.MAP_W + spireSanctum.player.x;
spireSanctum.tiles = spireSanctum.tiles.slice();
spireSanctum.tiles[sAt] = { ...spireSanctum.tiles[sAt], kind: 'stairs_down' };
spireSanctum = E.performStairs(spireSanctum, 'down');
const cherub = spireSanctum.enemies.find((e) => e.isBoss);
// Its everyday halberd is PV 9: the burst is the telegraphed Gilded Reaping (check-tob-questline.ts).
check('Spindle Spire Stratum -5 spawns toughened Chrome Cherub (CHERUB_HP, 11 AV, 9 PV)', Boolean(cherub && cherub.maxHp === E.CHERUB_HP && cherub.baseAV === 11 && cherub.naturalWeapon?.basePV === 9));
check('Elemental weapon mods are more accessible (2/2/3 bits)', WEAPON_MOD_DEFS.flaming.bitsCost === 2 && WEAPON_MOD_DEFS.freezing.bitsCost === 2 && WEAPON_MOD_DEFS.electrified.bitsCost === 3);

// ── Act II: The Souring Tide full pipeline ───────────────────────────────────
// 1. Rust Wells -2 and Golgotha Pit -3 each set a guardian over their part (it spills when the guardian dies).
const carried = (st: E.TobGameState, id: string) => st.enemies.find((e) => e.isGuardian)?.inventory.find((i) => i.id === id);
let rw: E.TobGameState = { ...wordTest, owX: wellsAt.x, owY: wellsAt.y, viewMode: 'local', depth: 1 };
const rwAt = rw.player.y * E.MAP_W + rw.player.x;
rw.tiles = rw.tiles.slice();
rw.tiles[rwAt] = { ...rw.tiles[rwAt], kind: 'stairs_down' };
rw = E.performWait(E.performStairs(rw, 'down')); // parts are set down on arrival's first action
const reg = carried(rw, 'act2-regulator');
check('Rust Wells Stratum -2 spawns Chrome-Lined Regulator, guarded', Boolean(reg));

let gp: E.TobGameState = { ...rw, owX: pitAt.x, owY: pitAt.y, viewMode: 'local', depth: 2 };
const gpAt = gp.player.y * E.MAP_W + gp.player.x;
gp.tiles = gp.tiles.slice();
gp.tiles[gpAt] = { ...gp.tiles[gpAt], kind: 'stairs_down' };
gp = E.performWait(E.performStairs(gp, 'down'));
const heart = carried(gp, 'act2-filter-heart');
check('Golgotha Pit Stratum -3 spawns Mycelial Filter-Heart, guarded', Boolean(heart));

// 2. Holding both advances Act II to ACT2_STEP.NAME and grants Corrupted Fourth-Reign Slate.
let act2Mid: E.TobGameState = {
  ...gp,
  player: { ...gp.player, inventory: [...gp.player.inventory, reg!, heart!] },
};
act2Mid = E.performWait(act2Mid);
const act2Name = act2Mid.quests.find((q) => q.kind === 'act2')!;
check('Holding both parts advances Act II to ACT2_STEP.NAME', act2Name.progress === ACT2_STEP.NAME);
check('Corrupted Fourth-Reign Slate is granted', act2Mid.player.inventory.some((i) => i.id === 'act2-fourth-slate'));

// 3. Unlocking the Fourth Name advances Act II to ACT2_STEP.PYLON pointing to Spindle Spire depth 6.
act2Mid = { ...act2Mid, fourthNameKnown: true };
act2Mid = E.performWait(act2Mid);
const act2Pylon = act2Mid.quests.find((q) => q.kind === 'act2')!;
check('Knowing Fourth Name advances Act II to ACT2_STEP.PYLON', act2Pylon.progress === ACT2_STEP.PYLON);
const act2Place = E.getQuestPlace(act2Mid, act2Pylon);
check('ACT2_STEP.PYLON points to Spindle Spire depth 6', Boolean(act2Place && act2Place.x === act2SpireAt.x && act2Place.y === act2SpireAt.y && act2Place.depth === 6));

// 4. Resolving Pylon with 'weir' consumes parts, completes Act II, and sets pylonEnding === 'weir'.
const weirEnd = E.performResolvePylon(act2Mid, 'weir');
check('performResolvePylon("weir") completes Act II & sets pylonEnding', weirEnd.pylonEnding === 'weir' && Boolean(weirEnd.victory) && Boolean(weirEnd.quests.find((q) => q.kind === 'act2')?.completed));
check('performResolvePylon("weir") consumes Regulator & Filter-Heart', !weirEnd.player.inventory.some((i) => i.id === 'act2-regulator' || i.id === 'act2-filter-heart'));

console.log(`\n${passed} checks passed.`);
