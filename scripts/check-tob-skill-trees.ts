/**
 * Skill trees and the elder's main quest. Run: npx tsx scripts/check-tob-skill-trees.ts
 */
import * as E from '../src/utils/tobEngine';
import { MAIN_STEP } from '../src/utils/tob/tobQuests';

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
const blocked = E.performUnlockSkill(s, 'lb_master');
check('A skill is refused before its prerequisite', !blocked.player.skills?.includes('lb_master') && blocked.player.skillPoints === 20);

const av0 = E.getActorAV(s.player);
const dv0 = E.getActorDV(s.player);
const ms0 = E.getActorMoveSpeed(s.player);
const hp0 = s.player.maxHp;
for (const id of ['tac_footwork', 'tac_steel_skin', 'tac_fleet', 'tac_veteran', 'sv_hardy', 'sv_salt_tough'] as E.SkillId[]) {
  s = E.performUnlockSkill(s, id);
}
check('Tactics: +2 AV, +2 DV', E.getActorAV(s.player) === av0 + 2 && E.getActorDV(s.player) === dv0 + 2, `AV ${av0}->${E.getActorAV(s.player)} DV ${dv0}->${E.getActorDV(s.player)}`);
check('Fleet-Footed raises move speed', E.getActorMoveSpeed(s.player) > ms0, `${ms0}->${E.getActorMoveSpeed(s.player)}`);
check('Hardy + Salt-Tough: +20 Max HP', s.player.maxHp === hp0 + 20, `${hp0}->${s.player.maxHp}`);
check('Costs were paid (1+1+2+3+1+2)', s.player.skillPoints === 20 - 10, `${s.player.skillPoints} SP left`);

s = E.performUnlockSkill(s, 'sv_last_stand');
const avFull = E.getActorAV(s.player);
s.player.hp = 1;
check('Last Stand only below a quarter HP', E.getActorAV(s.player) === avFull + 2);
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
  check('Blade Discipline + Swordmaster: +1 hit, +2 dmg, wider crit', after.hitBonus === before.hitBonus + 1 && after.dmgBonus === before.dmgBonus + 2 && Boolean(after.expandedCrit));
} else {
  console.log('skip long blade profile check (default build holds no long blade)');
}

// ── Elder and the main quest ───────────────────────────────────────────────────
const town = E.createInitialTobState('ELDER', { ...E.DEFAULT_BUILD, startingVillage: 'oakhaven' });
const elder = town.enemies.find((e) => E.isTownElder(town, e));
check('Oakhaven has an elder', Boolean(elder), elder?.name ?? 'none');
const errandOpen = town.quests.some((q) => q.kind === 'errand' && !q.completed);
check('The first errand is open at the start', errandOpen);
check('The elder shows "!" for the main quest even while giving the errand', E.getQuestInterest(town, elder!) === 'act');
const asked = E.performAskElder(town, elder!.id);
const main = asked.quests.find((q) => q.kind === 'main')!;
check('Asking the elder starts the main quest', main.progress > MAIN_STEP.ASK, `step ${main.progress}`);
const said = asked.enemies.find((e) => e.id === elder!.id)?.npcQuote ?? '';
check('The elder says something about it', said.length > 20);

console.log(`\n${passed} checks passed.`);
