/**
 * Plays all four authored side quests end to end on both forks with the engine-level pilgrim bot
 * (including walking to Physicker Lin-4 behind her door in Spindle Bazaar).
 * Run: npx tsx scripts/playtest-tob-side-quests.ts [seed]
 */
import * as E from '../src/utils/tobEngine';
import { Pilgrim, PilgrimDied, PilgrimStuck } from './tob-pilgrim-bot';

const seed = process.argv[2] ?? 'SIDEQUEST-1';
const CASES: Array<{ id: E.SideQuestId; side: 'giver' | 'counter'; want: E.SideQuestOutcome }> = [
  { id: 'quiet_loom', side: 'giver', want: 'sefa' },
  { id: 'quiet_loom', side: 'counter', want: 'yael' },
  { id: 'flat_tone_cistern', side: 'giver', want: 'basha' },
  { id: 'flat_tone_cistern', side: 'counter', want: 'vex' },
  { id: 'glass_eyes', side: 'giver', want: 'miri' },
  { id: 'glass_eyes', side: 'counter', want: 'lin4' },
  { id: 'unmarked_crossing', side: 'giver', want: 'mayor' },
  { id: 'unmarked_crossing', side: 'counter', want: 'nima' },
];

let failed = 0;
for (const c of CASES) {
  const s0 = E.createInitialTobState(`${seed}-${c.id}-${c.side}`, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const bot = new Pilgrim({ ...s0, player: { ...s0.player, level: 8 } }, { assist: true, maxActions: 40000 });
  try {
    const home = E.getSideQuestHomeTile(bot.s, c.id);
    if (!home) throw new PilgrimStuck(`no home town for ${c.id}`);
    bot.goTo({ x: home.x, y: home.y });
    const giver = () => bot.s.enemies.find((e) => E.getSideQuestOffer(bot.s, e)?.sideId === c.id);
    if (!giver()) bot.explore(() => Boolean(giver()), 3000);
    if (!giver()) throw new PilgrimStuck(`no giver for ${c.id} in ${home.name}`);
    bot.bump(giver()!.id, 900);
    bot.act((s) => E.performTakeSideQuest(s, giver()!.id, c.id));
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);

    const target = E.pickSideQuestTile(bot.s, c.id);
    if (!target) throw new PilgrimStuck(`no site for ${c.id}`);
    const depth = E.SIDE_QUEST_META[c.id].depth;
    bot.goTo({ x: target.x, y: target.y, depth });
    bot.fetchHere((it) => it.questId === `side-${c.id}`, E.SIDE_QUEST_META[c.id].itemName);
    // A guard at peace with the pilgrim keeps what it carries: strike it on purpose (Ctrl + direction).
    const guard = () => bot.s.enemies.find((e) => e.inventory.some((it) => it.questId === `side-${c.id}`));
    for (let i = 0; i < 200 && guard(); i++) {
      const g = guard()!;
      const [dx, dy] = [g.x - bot.s.player.x, g.y - bot.s.player.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 1) bot.act((s) => E.performMoveOrAttack(s, dx, dy, true));
      else if (!bot.bump(g.id, 300)) break;
      if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);
    }
    bot.fetchHere((it) => it.questId === `side-${c.id}`, E.SIDE_QUEST_META[c.id].itemName);
    if (!bot.s.player.inventory.some((it) => it.questId === `side-${c.id}`)) {
      throw new PilgrimStuck(`did not recover ${E.SIDE_QUEST_META[c.id].itemName}`);
    }

    const dest = c.side === 'giver' ? E.getSideQuestHomeTile(bot.s, c.id)! : E.getSideQuestCounterTile(bot.s, c.id)!;
    bot.goTo({ x: dest.x, y: dest.y });
    const recipient = () => bot.s.enemies.find((e) => E.getSideQuestTurnIn(bot.s, e)?.outcome === c.want);
    if (!recipient()) bot.explore(() => Boolean(recipient()), 3000);
    if (!recipient()) throw new PilgrimStuck(`no recipient (${c.want}) in ${dest.name}`);
    if (!bot.bump(recipient()!.id, 1200)) {
      throw new PilgrimStuck(`could not reach ${recipient()!.name} in ${dest.name}`);
    }
    bot.act((s) => E.performResolveSideQuest(s, recipient()!.id, c.id));
    if (bot.s.activeTalkNpcId) bot.act(E.performEndTalk);

    if (bot.s.sideQuests?.[c.id]?.resolved !== c.want) {
      throw new PilgrimStuck(`expected ${c.want}, got ${bot.s.sideQuests?.[c.id]?.resolved}`);
    }
    console.log(`ok   ${c.id} -> ${c.want} (T${bot.s.turn})`);
  } catch (err) {
    failed++;
    const kind = err instanceof PilgrimDied ? 'DIED' : err instanceof PilgrimStuck ? 'STUCK' : 'ERROR';
    console.error(`FAIL ${c.id} -> ${c.want}: ${kind}: ${(err as Error).message}`);
  }
}

if (failed > 0) process.exit(1);
console.log(`\nSide-quest playtest: ${CASES.length}/${CASES.length} ok.`);
