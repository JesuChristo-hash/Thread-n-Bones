/**
 * Codex Turn-Ins (isBook -> Relic-Assayer Thal) & "salt" substring ghost verification:
 * - Unread codex handover pays drams + XP + capped Water Guild rep, consumes strictly, transcribes Sultan clues + site
 * - Read codex handover pays flat paper fee only (0 XP, 0 rep — zero double-dip)
 * - CODEX_REP_CAP = 4 caps standing payouts while still paying drams, XP, and transcribing clues
 * - Skips stolenFrom, questId, and unidentified codices; refuses muted/shunned/Risen Thal
 * - Combined archive row keeps Relic-Assayer Thal strictly <= 6 choices on TobTalkCard
 * - Save/load round-trip & Precognition rollback
 * - "salt" substring ghost removed from FIREPROOF & ACIDPROOF while keeping Alkalisalt Prism immune
 *
 * Run: npx tsx scripts/check-tob-codex.ts
 */
import * as E from '../src/utils/tobEngine';
import { survivesAcid } from '../src/utils/tob/tobCollisions';
import { survivesFire } from '../src/utils/tob/tobFire';

let passed = 0;
let failed = 0;
function check(label: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`ok   ${label}`);
  } else {
    failed++;
    console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`);
  }
}

type S = E.TobGameState;
const reload = (s: S): S => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;

function enterTown(s: S, tile: E.OverworldTile): S {
  if (s.viewMode === 'local' && s.depth === 0 && s.owX === tile.x && s.owY === tile.y) return s;
  const clean: S = { ...s, viewMode: 'overworld', isLost: false, enemies: [], owX: tile.x, owY: tile.y, depth: 0 };
  return E.performEnterZone(clean);
}

function makeBook(id: string, opts: { read?: boolean; sultanIdx?: number; stolenFrom?: E.FactionId; questId?: string } = {}): E.TobItem {
  return {
    id,
    name: `Chronicle ${id}`,
    kind: 'consumable',
    glyph: '+',
    color: '#fde047',
    weight: 1,
    valueDrams: 18,
    isBook: true,
    bookRead: opts.read,
    sultanIdx: opts.sultanIdx,
    stolenFrom: opts.stolenFrom,
    questId: opts.questId,
    bookTitle: `Chronicle ${id}`,
    bookExcerpt: 'Salt-warped pages on the cisterns.',
    description: 'An old bound codex.',
  };
}

// 1. "salt" substring ghost audit
{
  const vulnerable = [
    'Salt-Cured Leather',
    'Salt-Hide Duster',
    'Quilted Salt-Jack',
    'Salt-Crust Waders',
    'Cured Brine Salt',
    'Mnemon-Salt Inhaler',
  ];
  check(
    'Salt-named leathers, dusters, waders, and consumables are no longer falsely fireproof',
    vulnerable.every((n) => !survivesFire({ name: n })),
    vulnerable.filter((n) => survivesFire({ name: n })).join(', ')
  );
  check(
    'Salt-named leathers, dusters, waders, and consumables are no longer falsely acidproof',
    vulnerable.every((n) => !survivesAcid({ name: n })),
    vulnerable.filter((n) => survivesAcid({ name: n })).join(', ')
  );
  check(
    'Alkalisalt Prism remains immune to both fire and acid',
    survivesFire({ name: 'Alkalisalt Prism' }) && survivesAcid({ name: 'Alkalisalt Prism' })
  );
}

// 2. Unread codex payout, strict consume, and Sultan clue transcription
{
  const s0 = E.createInitialTobState('CODEX-UNREAD');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let st = enterTown(s0, sb);
  const thal = st.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  check('Relic-Assayer Thal resides in Spindle Bazaar', Boolean(thal));

  const sultanWithSite = st.sultans.find((x) => Boolean(x.historicSiteCoords))!;
  const book = makeBook('bk-unread', { sultanIdx: sultanWithSite.index });
  const beforeDr = st.player.waterDrams;
  const beforeXp = st.player.xp;
  const beforeRep = st.factionRep.merchants;
  const beforeCodices = st.codicesRead ?? 0;

  st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, book] } };
  const offer = E.getCodexTurnIn(st, thal)!;
  check(
    'Unread codex offer matches constants (drams, XP, Water Guild rep)',
    offer.unreadCount === 1 &&
      offer.readCount === 0 &&
      offer.totalDrams === E.CODEX_UNREAD_DRAMS &&
      offer.totalXp === E.CODEX_UNREAD_XP &&
      offer.repGain === E.CODEX_UNREAD_REP
  );

  const after = E.performTurnInCodices(st, thal.id);
  const siteAfter = after.overworld.find(
    (t) => t.x === sultanWithSite.historicSiteCoords!.x && t.y === sultanWithSite.historicSiteCoords!.y
  )!;
  check(
    'Unread handover pays rewards, consumes strictly (not in Thal pocket), and transcribes Sultan clue + site',
    after.player.waterDrams === beforeDr + E.CODEX_UNREAD_DRAMS &&
      after.player.xp >= beforeXp + E.CODEX_UNREAD_XP &&
      after.factionRep.merchants === beforeRep + E.CODEX_UNREAD_REP &&
      !after.player.inventory.some((it) => it.id === book.id) &&
      !after.enemies.find((e) => e.id === thal.id)!.inventory.some((it) => it.id === book.id) &&
      (after.codicesRead ?? 0) === beforeCodices + 1 &&
      after.discoveredLoreIds.includes(`sultan-${sultanWithSite.index}-0`) &&
      Boolean(siteAfter.historicSiteRevealed || siteAfter.visited)
  );
}

// 3. Already-read codex pays paper fee only (zero double-dip)
{
  const s0 = E.createInitialTobState('CODEX-READ');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let st = enterTown(s0, sb);
  const thal = st.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  const book = makeBook('bk-read');
  st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, book] } };
  st = E.performUseOrEquipItem(st, book.id);
  const afterReadXp = st.player.xp;
  const afterReadRep = st.factionRep.merchants;
  const afterReadDr = st.player.waterDrams;

  const offer = E.getCodexTurnIn(st, thal)!;
  check(
    'Already-read codex offers flat paper fee only (0 XP, 0 rep)',
    offer.unreadCount === 0 && offer.readCount === 1 && offer.totalDrams === E.CODEX_READ_DRAMS && offer.totalXp === 0 && offer.repGain === 0
  );
  const after = E.performTurnInCodices(st, thal.id);
  check(
    'Already-read handover pays paper fee with zero XP/rep double-dip',
    after.player.waterDrams === afterReadDr + E.CODEX_READ_DRAMS &&
      after.player.xp === afterReadXp &&
      after.factionRep.merchants === afterReadRep
  );
}

// 4. CODEX_REP_CAP = 4 caps standing payouts while still paying drams, XP, and transcribing clues
{
  const s0 = E.createInitialTobState('CODEX-CAP');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let st = enterTown(s0, sb);
  const thal = st.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  const books = Array.from({ length: E.CODEX_REP_CAP + 2 }, (_, i) => makeBook(`bk-c${i}`, { sultanIdx: i % 3 }));
  const startRep = st.factionRep.merchants;
  st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, ...books] } };
  const after = E.performTurnInCodices(st, thal.id);
  const earnedDrams = after.player.waterDrams - st.player.waterDrams;
  check(
    'Standing payout caps at CODEX_REP_CAP while still paying drams and XP for all unread volumes',
    after.codexRepCount === E.CODEX_REP_CAP &&
      after.factionRep.merchants === startRep + E.CODEX_REP_CAP * E.CODEX_UNREAD_REP &&
      earnedDrams === books.length * E.CODEX_UNREAD_DRAMS &&
      (after.player.level > st.player.level || after.player.xp >= st.player.xp + books.length * E.CODEX_UNREAD_XP),
    `repCount=${after.codexRepCount}, rep=${after.factionRep.merchants - startRep}, dr=${earnedDrams}, lv=${st.player.level}->${after.player.level}`
  );
  const extra = makeBook('bk-extra');
  const extraOffer = E.getCodexTurnIn({ ...after, player: { ...after.player, inventory: [extra] } }, thal)!;
  check('After rep cap, unread codices show repCapped=true with +0 rep', extraOffer.repCapped && extraOffer.repGain === 0 && extraOffer.totalDrams === E.CODEX_UNREAD_DRAMS);
}

// 5. Skips stolen/quest books; refuses muted/shunned/Risen Thal
{
  const s0 = E.createInitialTobState('CODEX-GUARD');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  const st = enterTown(s0, sb);
  const thal = st.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  const stolen = makeBook('bk-st', { stolenFrom: 'merchants' });
  const quested = makeBook('bk-q', { questId: 'errand-1' });
  check('Stolen and quest codices are ignored by getCodexTurnIn', E.getCodexTurnIn({ ...st, player: { ...st.player, inventory: [stolen, quested] } }, thal) === null);
  const clean = makeBook('bk-ok');
  const withBook: S = { ...st, player: { ...st.player, inventory: [clean] } };
  const risenThal: E.TobActor = { ...thal, name: `Risen ${E.CODEX_ARCHIVIST_NAME}`, animated: { material: 'flesh', crumblesAt: 999999 } };
  check(
    'Muted pilgrim and Risen Thal cannot archive codices',
    E.getCodexTurnIn({ ...withBook, player: { ...withBook.player, glotrot: true } }, thal) === null &&
      E.getCodexTurnIn(withBook, risenThal) === null
  );
}

// 6. Combined archive row keeps Thal strictly <= 6 TobTalkCard choices
{
  const s0 = E.createInitialTobState('CODEX-THAL-CAP');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let st = enterTown(s0, sb);
  const thal = st.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  const shard = E.buildHoardItem('ledger_shard', 'ls-cap') as E.TobItem;
  const book = makeBook('bk-cap');
  st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, shard, book] } };
  const curioOffer = E.getCurioTurnIn(st, thal);
  const codexOffer = E.getCodexTurnIn(st, thal);
  let choices = 1; // talk
  if (curioOffer || codexOffer) choices++; // combined row
  if (E.getRecipeOffer(st, thal)) choices++;
  if (E.getContractOffer(st, thal)) choices++;
  if (E.getFenceOffer(st, thal)) choices++;
  if (E.getStolenGoodsOffer(st, thal)) choices++;
  choices++; // ritual
  if (E.getNpcProfile(thal).serviceLabel) choices++;
  if (E.getTownRepairQuote(st, thal)) choices++;
  if (E.canStepPast(st, thal)) choices++;
  if (E.canTradeWith(st, thal)) choices++;
  check(
    'Thal stays <= 6 talk-card choices with combined curios + codices row',
    Boolean(curioOffer && codexOffer) && E.getContractOffer(st, thal) === null && choices <= 6,
    `choices=${choices}`
  );
}

// 7. Save/load round-trip & Precognition rollback
{
  const s0 = E.createInitialTobState('CODEX-SAVE');
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let pr = enterTown(s0, sb);
  const book = makeBook('bk-pr', { sultanIdx: 0 });
  pr = {
    ...pr,
    player: {
      ...pr.player,
      inventory: [...pr.player.inventory, book],
      mutations: [...pr.player.mutations, 'precognition'],
      abilities: [...pr.player.abilities, { id: 'precognition', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };
  const loaded = reload({ ...pr, codexRepCount: 3 });
  check('Save/load preserves codexRepCount and book items', loaded.codexRepCount === 3 && loaded.player.inventory.some((it) => it.id === book.id));

  const vision = E.performStartPrecognition(pr);
  const thal = vision.enemies.find((e) => e.name === E.CODEX_ARCHIVIST_NAME)!;
  const archived = E.performTurnInCodices(vision, thal.id);
  const reverted = E.performRevertPrecognition(archived);
  check(
    'Precognition revert rolls back codexRepCount, lore, and restores archived codex',
    archived.codexRepCount === 1 &&
      !reverted.codexRepCount &&
      reverted.player.inventory.some((it) => it.id === book.id) &&
      reverted.discoveredLoreIds.length === pr.discoveredLoreIds.length
  );
}

console.log(`\nCodex Turn-Ins & Debt Sweep: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
