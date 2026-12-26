/**
 * Step 5: Mind, Precognition & Sandbox Powers checks.
 * Run: npx tsx scripts/check-tob-mind.ts
 */
import * as E from '../src/utils/tobEngine';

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

// 1. Precognition: start, no nesting, exact rngState revert + cooldown, death inside vision reverts, save strips precog
{
  const s0 = E.createInitialTobState('MIND-PRECOG');
  const px = s0.player.x;
  const py = s0.player.y;
  const caster: E.TobGameState = {
    ...s0,
    enemies: [],
    player: {
      ...s0.player,
      hp: 30,
      maxHp: 30,
      mutations: [...s0.player.mutations, 'precognition'],
      mutationRanks: { ...(s0.player.mutationRanks ?? {}), precognition: 1 },
      abilities: [
        ...s0.player.abilities,
        { id: 'precognition', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
      ],
    },
  };

  const anchorRng = caster.rngState;
  const anchorTurn = caster.turn;
  const vision = E.performUseAbility(caster, 'precognition', px, py);
  check(
    'Precognition starts, snapshots anchorRngState, and refuses nesting',
    E.isInPrecognition(vision) &&
      vision.precog?.anchorRngState === anchorRng &&
      Boolean(E.getPrecogRefusal(vision))
  );

  // Save serialization strips precog
  const { payload } = E.serializeTobPayload(vision);
  check('serializeTobPayload strips precog from save payload', payload.state.precog === undefined);

  // Advance a few turns and take damage, then revert
  let moved = E.performWait(E.performWait(vision));
  moved = { ...moved, player: { ...moved.player, hp: 5 } };
  const reverted = E.performRevertPrecognition(moved);
  const precogCd = reverted.player.abilities.find((a) => a.id === 'precognition')?.cooldownLeft ?? 0;
  check(
    'Revert restores exact anchorRngState, turn, and HP, and bills cooldown onto anchor',
    !E.isInPrecognition(reverted) &&
      reverted.rngState === anchorRng &&
      reverted.turn === anchorTurn &&
      reverted.player.hp === 30 &&
      precogCd > 0,
    `rng=${reverted.rngState} vs ${anchorRng}, hp=${reverted.player.hp}, cd=${precogCd}`
  );

  // Death inside vision reverts instead of gameOver
  const lethal = E.performWait({
    ...vision,
    player: { ...vision.player, hp: 1, bleedTurns: 3 },
  });
  check(
    'Death inside Precognition reverts to anchor instead of ending the run',
    !lethal.gameOver && !E.isInPrecognition(lethal) && lethal.rngState === anchorRng && lethal.player.hp === 30
  );
}

// 2. Sandbox powers: burgeoning, teleport_other, metamorphosis
{
  const s0 = E.createInitialTobState('MIND-SANDBOX');
  const dims = E.getMapDims(s0);
  const px = s0.player.x;
  const py = s0.player.y;

  const caster: E.TobGameState = {
    ...s0,
    enemies: [],
    player: {
      ...s0.player,
      attrs: { ...s0.player.attrs, int: 18, wil: 18, ego: 28 },
      mutations: ['burgeoning', 'teleport_other', 'metamorphosis'],
      mutationRanks: { burgeoning: 3, teleport_other: 4, metamorphosis: 1 },
      abilities: [
        { id: 'burgeoning', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
        { id: 'teleport_other', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
        { id: 'metamorphosis', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
      ],
    },
  };

  // Burgeoning
  const bx = Math.min(dims.w - 2, px + 1);
  const burged = E.performUseAbility(caster, 'burgeoning', bx, py);
  check(
    'Burgeoning spawns volatile temporary flora',
    burged.enemies.some((e) => e.isTemporalClone && e.faction === 'hive')
  );

  // Teleport Other
  const mantisTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Mantis Stalker')!;
  const target = E.buildTemplateEnemy(caster, mantisTpl, bx, py, 0);
  target.attrs.wil = 4;
  const withTarget: E.TobGameState = { ...caster, enemies: [target] };
  const warped = E.performUseAbility(withTarget, 'teleport_other', bx, py);
  const movedTarget = warped.enemies.find((e) => e.id === target.id)!;
  check(
    'Teleport Other displaces target to another tile and stuns it',
    (movedTarget.x !== bx || movedTarget.y !== py) && (movedTarget.stunTurns ?? 0) >= 1,
    `pos=${movedTarget.x},${movedTarget.y} vs ${bx},${py}; stun=${movedTarget.stunTurns}; log=${warped.logs[warped.logs.length - 1]?.text}`
  );

  // Metamorphosis
  const morphed = E.performUseAbility(withTarget, 'metamorphosis', bx, py);
  check(
    'Metamorphosis adopts Mantis Stalker physical frame while keeping mental stats',
    morphed.player.name === 'Mantis Stalker' &&
      !E.actorHasHands(morphed.player) &&
      morphed.player.attrs.int === 18 &&
      morphed.player.attrs.ego === 28 &&
      Boolean(morphed.player.metamorphosis)
  );
  const unmorphed = E.performEndMetamorphosis(morphed);
  check(
    'performEndMetamorphosis restores original body and hands',
    unmorphed.player.name === caster.player.name &&
      E.actorHasHands(unmorphed.player) &&
      !unmorphed.player.metamorphosis
  );
}

// 3. Merchant Domination: allowed, dropped stock stamped stolenFrom, snap-back sets tradeRefused + grudge
{
  const s0 = E.createInitialTobState('MIND-MERCH');
  const merch = s0.enemies.find((e) => e.isMerchant);
  if (!merch) throw new Error('Expected merchant in start town');
  const px = s0.player.x;
  const py = s0.player.y;
  const merchNear = { ...merch, x: px + 1, y: py, attrs: { ...merch.attrs, wil: 4, ego: 4 }, level: 1 };
  const goods: E.TobItem = {
    id: 'merch-goods-1',
    name: 'Bronze Dagger',
    kind: 'weapon',
    slot: 'hand',
    glyph: '/',
    color: '#fbbf24',
    weight: 2,
    valueDrams: 12,
    description: '',
  };
  merchNear.inventory = [goods];

  const domReady: E.TobGameState = {
    ...s0,
    enemies: s0.enemies.map((e) => (e.id === merch.id ? merchNear : e)),
    player: {
      ...s0.player,
      attrs: { ...s0.player.attrs, ego: 30 },
      mutations: ['domination'],
      mutationRanks: { domination: 10 },
      abilities: [{ id: 'domination', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };

  let dommed = domReady;
  for (let k = 0; k < 40 && !dommed.domination; k++) {
    dommed = E.performUseAbility({ ...domReady, rngState: domReady.rngState + k * 7919 }, 'domination', px + 1, py);
  }
  check('Merchant can be dominated', Boolean(dommed.domination) && dommed.player.id === merch.id);

  const dropped = E.performDropItem(dommed, 'merch-goods-1');
  const floorGoods = dropped.groundItems.find((it) => it.id === 'merch-goods-1');
  check(
    'Stock dropped while piloting a merchant is stamped stolenFrom',
    floorGoods?.stolenFrom === 'merchants'
  );

  const repBefore = dropped.factionRep.merchants ?? 0;
  const home = E.performReleaseDomination(dropped);
  const merchAfter = home.enemies.find((e) => e.id === merch.id)!;
  check(
    'Snap-back from merchant sets tradeRefused, provoked, lowers Guild rep, and blocks canTradeWith',
    Boolean(merchAfter.tradeRefused) &&
      Boolean(merchAfter.provoked) &&
      (home.factionRep.merchants ?? 0) === repBefore - 25 &&
      !E.canTradeWith(home, merchAfter)
  );
}

// 4. Glimmer Hunter Ego payoff
{
  const s0 = E.createInitialTobState('MIND-GLIMMER');
  const baseEgo = s0.player.attrs.ego;
  const hunterTpl = E.ENEMY_TEMPLATES[0];
  let gained = false;
  for (let k = 0; k < 40 && !gained; k++) {
    const hunter = E.buildTemplateEnemy(s0, hunterTpl, s0.player.x + 1, s0.player.y, 0);
    hunter.id = `glimmer-hunter-${k}`;
    hunter.hp = 1;
    const probe: E.TobGameState = {
      ...s0,
      rngState: s0.rngState + k * 7919,
      enemies: [hunter],
    };
    const after = E.performMoveOrAttack(probe, 1, 0);
    if (after.player.attrs.ego === baseEgo + 1) gained = true;
  }
  check('Killing a Glimmer Hunter has a chance to grant +1 permanent Ego', gained);
}

// 5. A vision is put back exactly: a death two moves in, the charted maps of the zone cache, and no turn left over
{
  const s0 = E.createInitialTobState('MIND-ANCHOR');
  const gift = (id: E.MutationId): Partial<E.TobActor> => ({
    mutations: [id],
    mutationRanks: { [id]: 5 },
    abilities: [{ id, cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
  });
  const been = E.performEnterHere(E.performExitToOverworld(s0));
  const anchor: E.TobGameState = { ...been, player: { ...been.player, ...gift('precognition') } };
  const cast = E.performUseAbility(anchor, 'precognition', anchor.player.x, anchor.player.y);
  let s = cast;
  for (let i = 0; i < 6 && s.precog; i++) s = E.performWait({ ...s, player: { ...s.player, hp: 1, bleedTurns: 5 } });
  const maps = Object.values(s.zoneCache).map((z) => z.explored);
  check('A death inside a vision goes back to its first turn', !s.gameOver && !s.precog && s.turn === anchor.turn && s.rngState === anchor.rngState && s.player.hp === anchor.player.hp);
  check(
    'Every charted map comes back a map',
    s.explored instanceof Uint8Array && maps.every((m) => m === undefined || m instanceof Uint8Array) && maps.length === Object.keys(anchor.zoneCache).length
  );
  check('The vision is billed', (s.player.abilities.find((a) => a.id === 'precognition')?.cooldownLeft ?? 0) > 0);
  const next = E.performWait(s);
  check('The turn after it is an ordinary turn', next.turn === s.turn + 1 && !next.gameOver && next.timelineReverted === undefined);

  const back = E.performUseAbility(E.performWait(cast), 'precognition', anchor.player.x, anchor.player.y);
  check('Using Precognition again folds the vision shut', !back.precog && back.turn === anchor.turn);
}

// 6. Metamorphosis can be ended from the same button, and gear worn on the borrowed limbs is kept
{
  const s0 = E.createInitialTobState('MIND-MORPH');
  const p = s0.player;
  const ape = { ...E.buildTemplateEnemy(s0, E.ENEMY_TEMPLATES[0], p.x + 1, p.y, 0), id: 'model' };
  const ready: E.TobGameState = {
    ...s0,
    enemies: [ape],
    player: { ...p, mutations: ['metamorphosis'], mutationRanks: { metamorphosis: 5 }, abilities: [{ id: 'metamorphosis', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }] },
  };
  const morphed = E.performUseAbility(ready, 'metamorphosis', p.x + 1, p.y);
  const ring: E.TobItem = { id: 'morph-gear', name: 'Bone Charm', kind: 'armor', glyph: '"', color: '#fff', weight: 1, valueDrams: 1, description: '' };
  const worn: E.TobGameState = { ...morphed, player: { ...morphed.player, bodyParts: morphed.player.bodyParts.map((bp, i) => (i === 0 ? { ...bp, equipped: ring } : bp)) } };
  const home = E.performUseAbility(worn, 'metamorphosis', p.x, p.y);
  check('Metamorphosis takes a shape', Boolean(morphed.player.metamorphosis));
  check('Using it again gives the pilgrim their own back, with what the other shape wore', !home.player.metamorphosis && home.player.name === p.name && home.player.inventory.some((i) => i.id === ring.id));
}

console.log(`\nMind: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
