/**
 * Caverns of Tob engine: skill actions, what the pilgrim does with what they know (table in ../tobSkills).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isChromePyramid } from '../tobEndgame';
import { findChargeLandingTile } from '../tobCombat';
import {
  BERSERK_TURNS,
  BLUR_TURNS,
  BRACE_TURNS,
  DRESSING_TURNS,
  HEW_CLEAVE,
  HEW_PV,
  JAB_COUNT,
  LUNGE_PV,
  PARLEY_TURNS,
  RALLY_RANGE,
  READ_GROUND_RANGE,
  SECOND_WIND_SHARE,
  SHOVE_TILES,
  SKILL_DEFS,
  TURRET_BITS,
  TURRET_TURNS,
  UNBROKEN_REST,
  getWillDice,
} from '../tobSkills';
import { FIGHT_NOISE } from '../tobStealth';
import type { SkillId, TobActor, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  attrMod,
  bindStateMap,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
} from './core';
import { hasSkill } from './defs';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import { ITEM_TEMPLATES } from './itemTemplates';
import {
  type WeaponProfile,
  applyWillpowerCooldown,
  computeFov,
  getActorAV,
  getActorEffectiveAgi,
  getActorEffectiveStr,
  getActorEffectiveWil,
  getActorWeapons,
  getMissileAmmoKind,
  getShotsLeft,
  getStateFovRadius,
  isOverburdened,
  resolveMentalContest,
  rollStrengthKnockbackResist,
  rollToughnessSave,
  rollWillpowerSave,
} from './stats';
import { createItemFromTemplate } from './items';
import { isZoneTileWalkable } from './joinery';
import { buildHashedEnemy, getBiomeForage } from './population';
import { endPhaseOnStrike, handleEnemyDeath, isOutOfPhaseWith, resolveMeleeAttack, resolveSingleWeaponSwing } from './combat';
import { checkShot, getPlayerMissileWeapon, performFireMissile } from './missiles';
import { noteQuarrySpared } from './contracts';
import { isTownElder } from './quests';
import { makeNoise } from './stealth';
import { advanceScheduler, hasVisibleHostile } from './scheduler';

const span = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Machines a surge runs through. */
const isMachine = (a: TobActor) => a.faction === 'robots' || a.aiRole === 'turret' || /\b(Chrome Pyramid|Turret|Drone|Automaton)\b/.test(a.name);

/** Whether a creature can be moved by force or put on its back at all. */
const isShiftable = (a: TobActor) => !a.isBoss && !a.isGuardian && a.aiRole !== 'turret' && !a.animated?.rooted;

/** The missile weapon counts as the "missile" hold; anything else is a weapon of that class in either hand. */
function getHeldWeapon(p: TobActor, id: SkillId): WeaponProfile | undefined {
  const cls = SKILL_DEFS[id].active?.wields;
  return getActorWeapons(p).find((w) => w.weaponClass === cls);
}

/** Whoever this skill could be aimed at now, nearest first. Render-safe. */
export function getSkillTargets(state: TobGameState, id: SkillId): TobActor[] {
  const act = SKILL_DEFS[id].active;
  if (!act || (act.target !== 'foe' && act.target !== 'peer')) return [];
  bindStateMap(state);
  const p = state.player;
  return state.enemies
    .filter((e) => {
      if (e.hp <= 0 || e.isFollower || e.isDormantBody || state.visible[idxOf(e.x, e.y)] !== 1 || span(e, p) > (act.range ?? 1)) return false;
      if (isHostileToPlayer(state, e) !== (act.target === 'foe')) return false;
      if (act.wields === 'missile') return ['clear', 'foe'].includes(checkShot(state, p, e.x, e.y).verdict);
      return id !== 'tk_overload' || isMachine(e);
    })
    .sort((a, b) => span(a, p) - span(b, p));
}

/** Why a creature at peace will not be won over, or null. Render-safe. */
export function getWinOverRefusal(state: TobGameState, npc: TobActor): string | null {
  if (npc.isMerchant || npc.faction === 'merchants' || npc.npcService || isTownElder(state, npc)) return `${npc.name} has a life here to get back to.`;
  if (npc.isBoss || npc.isGuardian || npc.auditTruce || isChromePyramid(npc)) return `${npc.name} answers to something older than you.`;
  if (npc.aiRole === 'turret' || npc.animated?.rooted) return `${npc.name} cannot follow anyone.`;
  const kept = state.enemies.find((e) => e.wonOver && e.isFollower && e.hp > 0);
  return kept ? `You already keep faith with ${kept.name}.` : null;
}

/** Why a skill action cannot be used now, or null when it can. Render-safe: no RNG, no `nextId`. */
export function getSkillRefusal(state: TobGameState, id: SkillId): string | null {
  const def = SKILL_DEFS[id];
  const p = state.player;
  if (!def?.active || !hasSkill(p, id)) return 'You have not learned that.';
  if (state.viewMode !== 'local') return 'Not on the open road.';
  const rest = p.skillCooldowns?.[id] ?? 0;
  if (rest > 0) return `${def.name} needs ${rest} more turn${rest === 1 ? '' : 's'}.`;
  const hold = def.active.wields;
  if (hold === 'missile') {
    const gun = getPlayerMissileWeapon(p);
    if (!gun) return `${def.name} needs a bow or gun.`;
    if (getShotsLeft(p, gun) <= 0) return `Nothing left to fire from ${gun.name} (${getMissileAmmoKind(gun)}s).`;
  } else if (hold && !getHeldWeapon(p, id)) {
    return `${def.name} needs ${{ long_blade: 'a long blade', axe: 'an axe', short_blade: 'a short blade', cudgel: 'a cudgel' }[hold]} in hand.`;
  }
  if ((def.active.bits ?? 0) > (p.bits ?? 0)) return `${def.name} takes ${def.active.bits} bits.`;
  switch (id) {
    case 'ac_vault':
      return isOverburdened(p) ? 'You are carrying too much to leap.' : null;
    case 'sv_last_stand':
      return p.hp >= p.maxHp && p.bleedTurns <= 0 ? 'You are not hurt.' : null;
    case 'cg_concussive':
      return state.enemies.some((e) => e.hp > 0 && span(e, p) <= 1 && isHostileToPlayer(state, e)) ? null : 'No foe stands beside you.';
    case 'ps_rally':
      return getRallied(state).length > 0 ? null : 'No companion is near enough to hear.';
    case 'wf_forage':
      if (state.depth !== 0) return 'Nothing to forage down here.';
      return hasVisibleHostile(state) ? 'Not with that watching you.' : null;
    case 'ph_dressing': {
      const who = getDressed(state);
      return who.hp >= who.maxHp && who.bleedTurns <= 0 ? 'Nobody here needs dressing.' : null;
    }
    case 'ph_bonesetter':
      if (!p.bodyParts.some((bp) => bp.severed)) return 'You are missing nothing.';
      return hasVisibleHostile(state) ? 'Not with that watching you.' : null;
    default:
      return null;
  }
}

function getRallied(state: TobGameState): TobActor[] {
  bindStateMap(state);
  return state.enemies.filter(
    (e) => e.isFollower && e.hp > 0 && e.aiRole !== 'decoy' && e.aiRole !== 'turret' && span(e, state.player) <= RALLY_RANGE && state.visible[idxOf(e.x, e.y)] === 1
  );
}

/** Whoever needs the dressing most: the pilgrim, or a companion beside them who is worse off. */
function getDressed(state: TobGameState): TobActor {
  return state.enemies
    .filter((e) => e.isFollower && !e.isTemporalClone && e.hp > 0 && span(e, state.player) <= 1)
    .reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), state.player);
}

/** Damage from a skill that no weapon rolls. Shields and phase turn it; a death is the pilgrim's. */
function hurt(state: TobGameState, foe: TobActor, dmg: number, tag: string, color: string): boolean {
  if ((foe.forceBubbleTurns ?? 0) > 0 || isOutOfPhaseWith(foe, state.player)) {
    pushLog(state, `It breaks on the ${foe.name}'s ${(foe.forceBubbleTurns ?? 0) > 0 ? 'forcefield' : 'absence'}.`, 'info');
    state.recentPopups.push({ x: foe.x, y: foe.y, text: 'NO EFFECT', color: '#94a3b8' });
    return false;
  }
  foe.struck = true;
  foe.hp -= dmg;
  foe.hitFlash = 1;
  state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} ${tag}`, color });
  if (foe.hp <= 0) handleEnemyDeath(state, foe, state.player);
  return true;
}

const stun = (foe: TobActor, turns: number) => {
  foe.stunTurns = Math.max(foe.stunTurns ?? 0, turns);
};

/** One swing of one weapon, with a fight's noise. */
function strikeOnce(state: TobGameState, foe: TobActor, weapon: WeaponProfile, bonusPV = 0): void {
  foe.struck = true;
  if (state.depth === 0) makeNoise(state, foe.x, foe.y, FIGHT_NOISE, false);
  resolveSingleWeaponSwing(state, state.player, foe, weapon, false, bonusPV);
}

/** Moves the pilgrim and looks about from the new ground. */
function moveTo(state: TobGameState, x: number, y: number): void {
  state.player.x = x;
  state.player.y = y;
  computeFov(state.tiles, x, y, getStateFovRadius(state), state.visible, state.explored);
}

const isOpenGround = (state: TobGameState, x: number, y: number) =>
  inBounds(x, y) && isZoneTileWalkable(state.tiles[idxOf(x, y)]) && !getActorAt(state, x, y);

/** Drive Back: sends a foe tile by tile until something stops it. */
function driveBack(state: TobGameState, foe: TobActor): void {
  const p = state.player;
  if (!isShiftable(foe)) return pushLog(state, `${foe.name} does not give an inch.`, 'info');
  if (rollStrengthKnockbackResist(foe, p, () => nextRand(state), 3).resisted) return pushLog(state, `${foe.name} digs in and holds.`, 'combat');
  const dx = Math.sign(foe.x - p.x);
  const dy = Math.sign(foe.y - p.y);
  let moved = 0;
  while (moved < SHOVE_TILES && isOpenGround(state, foe.x + dx, foe.y + dy)) {
    foe.x += dx;
    foe.y += dy;
    moved += 1;
  }
  if (moved === SHOVE_TILES) return pushLog(state, `You drive the ${foe.name} back ${moved} tiles!`, 'combat');
  const other = getActorAt(state, foe.x + dx, foe.y + dy);
  const dmg = randInt(state, 4, 10) + moved * 2;
  pushLog(state, `You drive the ${foe.name} into ${other ? `the ${other.name}` : 'something harder than it is'} (-${dmg} HP)!`, 'crit');
  stun(foe, 2);
  hurt(state, foe, dmg, 'IMPACT', '#fb923c');
  if (other && !other.isPlayer && other.hp > 0 && isHostileToPlayer(state, other)) {
    if (!other.isBoss) stun(other, 1);
    hurt(state, other, Math.ceil(dmg / 2), 'IMPACT', '#fb923c');
  }
}

/** Cut and Slip: a step to the open tile furthest from every foe in reach. */
function slipOut(state: TobGameState): void {
  const p = state.player;
  const foes = state.enemies.filter((e) => e.hp > 0 && span(e, p) <= 4 && isHostileToPlayer(state, e));
  if (foes.length === 0) return;
  const room = (x: number, y: number) => Math.min(...foes.map((e) => span(e, { x, y }))) * 10 + Math.min(...foes.map((e) => Math.hypot(e.x - x, e.y - y)));
  let best = { x: p.x, y: p.y, s: room(p.x, p.y) };
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = p.x + dx;
      const y = p.y + dy;
      if ((!dx && !dy) || !isOpenGround(state, x, y)) continue;
      const t = state.tiles[idxOf(x, y)];
      if ((t.fireTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava') continue;
      if (room(x, y) > best.s) best = { x, y, s: room(x, y) };
    }
  }
  if (best.x === p.x && best.y === p.y) return;
  moveTo(state, best.x, best.y);
  state.recentPopups.push({ x: p.x, y: p.y, text: 'SLIP', color: '#38bdf8' });
}

function say(state: TobGameState, text: string, popup: string, color = '#fde047'): void {
  const p = state.player;
  pushLog(state, text, 'mutation');
  state.recentPopups.push({ x: p.x, y: p.y, text: popup, color });
  state.pendingAudio.push('mutation');
}

function healBy(state: TobGameState, a: TobActor, n: number): number {
  const got = Math.max(0, Math.min(a.maxHp - a.hp, n));
  a.hp += got;
  if (got) state.recentPopups.push({ x: a.x, y: a.y, text: `+${got} HP`, color: '#4ade80' });
  return got;
}

/** Sets down the turret: it holds its tile, shoots for the pilgrim, and falls to scrap when its spring runs out. */
function raiseTurret(state: TobGameState, x: number, y: number): void {
  const p = state.player;
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === 'Eater Laser Turret')!;
  const t = buildHashedEnemy(state, tpl, idxOf(x, y), 0);
  const mind = Math.max(0, attrMod(p.attrs.int));
  Object.assign(t, {
    name: 'Field Turret', color: '#fbbf24', faction: 'player', isFollower: true, teeth: undefined, level: p.level,
    maxHp: 18 + p.level * 2, hp: 18 + p.level * 2, xpValue: 0, drams: 0, rangedRange: 8, holdZone: state.zoneName,
    bolt: { name: 'spring bolt', dice: 1 + Math.floor(p.level / 6), sides: 6, bonus: Math.floor(mind / 2) },
    energy: 0, naturalWeapon: { name: 'swinging barrel', diceCount: 1, diceSides: 4, basePV: 3, maxPV: 5 },
    isTemporalClone: true, temporalTurnsLeft: TURRET_TURNS, inventory: [],
  });
  state.enemies.push(t);
}

/**
 * Uses a skill action. Foe and peer skills take the creature on (x, y), or the nearest they could be aimed at
 * when no tile is given; tile skills need one. A refusal says why and costs nothing.
 */
export function performUseSkill(prev: TobGameState, id: SkillId, x?: number, y?: number): TobGameState {
  if (prev.gameOver || !SKILL_DEFS[id]?.active) return prev;
  const act = SKILL_DEFS[id].active!;
  const refuse = (why: string): TobGameState => {
    const s = cloneForMutation(prev);
    pushLog(s, why, 'info');
    return s;
  };
  const bar = getSkillRefusal(prev, id);
  if (bar) return refuse(bar);
  let markId: string | undefined;
  if (act.target === 'foe' || act.target === 'peer') {
    const marks = getSkillTargets(prev, id);
    const mark = x === undefined || y === undefined ? marks.find((e) => e.id === prev.lockedTargetId) ?? marks[0] : marks.find((e) => e.x === x && e.y === y);
    if (!mark) return refuse(`${SKILL_DEFS[id].name}: nobody it would work on ${act.range === 1 ? 'beside you' : `within ${act.range} tiles`}${x === undefined ? '' : ' there'}.`);
    const no = id === 'ps_convert' ? getWinOverRefusal(prev, mark) : null;
    if (no) return refuse(no);
    markId = mark.id;
  } else if (act.target === 'tile') {
    if (x === undefined || y === undefined || !inBounds(x, y) || prev.visible[idxOf(x, y)] !== 1) return refuse('You cannot see that ground.');
    if (span({ x, y }, prev.player) > (act.range ?? 1)) return refuse(`${SKILL_DEFS[id].name} reaches ${act.range} tiles.`);
    if (!isOpenGround(prev, x, y)) return refuse('That ground is taken.');
    if (checkShot(prev, prev.player, x, y, 'lob').verdict === 'wall') return refuse('A wall is in the way.');
  }

  // A pinning shot is a shot: the firing code owns its ammunition, noise and line.
  if (id === 'ar_deep_draw') {
    const m = prev.enemies.find((e) => e.id === markId)!;
    return performFireMissile(prev, m.x, m.y, true);
  }

  const state = cloneForMutation(prev);
  const p = state.player;
  const foe = state.enemies.find((e) => e.id === markId)!;
  const wil = attrMod(getActorEffectiveWil(p));
  const int = attrMod(p.attrs.int);
  if (act.target === 'foe') state.lockedTargetId = markId ?? null;
  let free = false;

  switch (id) {
    case 'lb_discipline': {
      if (span(foe, p) > 1) {
        const land = findChargeLandingTile(p.x, p.y, foe.x, foe.y, (lx, ly) => isOpenGround(state, lx, ly));
        if (!land) return refuse(`No room to step in on ${foe.name}.`);
        moveTo(state, land.x, land.y);
      }
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'LUNGE', color: '#93c5fd' });
      strikeOnce(state, foe, getHeldWeapon(p, id)!, LUNGE_PV);
      endPhaseOnStrike(state, p);
      break;
    }
    case 'axe_hew': {
      const before = foe.hp;
      strikeOnce(state, foe, getHeldWeapon(p, id)!, HEW_PV);
      endPhaseOnStrike(state, p);
      if (foe.hp > 0 && foe.hp < before) {
        foe.cleavePenalty = Math.min(hasSkill(p, 'axe_headsman') ? 8 : 5, (foe.cleavePenalty ?? 0) + HEW_CLEAVE);
        state.recentPopups.push({ x: foe.x, y: foe.y, text: `HEWN -${foe.cleavePenalty} AV`, color: '#f97316' });
      }
      break;
    }
    case 'axe_berserk':
    case 'ac_blur':
    case 'tac_steel_skin':
      p.skillTurns = { ...p.skillTurns, [id]: { axe_berserk: BERSERK_TURNS, ac_blur: BLUR_TURNS, tac_steel_skin: BRACE_TURNS }[id] };
      if (id === 'axe_berserk') say(state, 'You stop guarding yourself and start swinging.', 'BERSERK', '#f87171');
      else if (id === 'ac_blur') say(state, 'You are never quite where they are looking.', 'BLUR', '#a7f3d0');
      else say(state, 'You set your feet and wait for it.', 'BRACED', '#cbd5e1');
      free = id !== 'tac_steel_skin';
      break;
    case 'sb_quick_hands':
      resolveMeleeAttack(state, p, foe);
      if (!state.gameOver) slipOut(state);
      break;
    case 'sb_rapid_jab': {
      const blade = getHeldWeapon(p, id)!;
      for (let i = 0; i < JAB_COUNT && foe.hp > 0; i++) strikeOnce(state, foe, blade);
      endPhaseOnStrike(state, p);
      break;
    }
    case 'cg_bonecrusher':
      strikeOnce(state, foe, getHeldWeapon(p, id)!);
      endPhaseOnStrike(state, p);
      // A Slam may have sent it off already; what is still in reach is driven.
      if (foe.hp > 0 && span(foe, p) <= 1) driveBack(state, foe);
      break;
    case 'cg_concussive': {
      if (state.depth === 0) makeNoise(state, p.x, p.y, FIGHT_NOISE, false);
      say(state, 'You bring the weight down on the ground itself.', 'SLAM', '#fde047');
      const str = attrMod(getActorEffectiveStr(p));
      for (const e of state.enemies.filter((h) => h.hp > 0 && span(h, p) <= 1 && isHostileToPlayer(state, h))) {
        const dmg = Math.max(1, randInt(state, 2, 12) + str + Math.floor(p.level / 3) - Math.floor(getActorAV(e) / 3));
        const held = e.isBoss || rollToughnessSave(e, 12 + str, () => nextRand(state)).success;
        if (hurt(state, e, dmg, 'SLAM', '#fde047') && e.hp > 0 && !held) stun(e, 2);
      }
      break;
    }
    case 'ar_steady_aim':
      p.skillTurns = { ...p.skillTurns, ar_steady_aim: 12 };
      p.aimedFrom = `${p.x},${p.y}`;
      say(state, 'You let your breath out and hold the sight steady.', 'AIMED', '#67e8f9');
      break;
    case 'tac_trip': {
      const mine = randInt(state, 1, 20) + Math.max(attrMod(getActorEffectiveStr(p)), attrMod(getActorEffectiveAgi(p))) + 3;
      const dc = 10 + attrMod(getActorEffectiveStr(foe)) + Math.floor(foe.level / 3);
      if (!isShiftable(foe) || mine < dc) {
        pushLog(state, isShiftable(foe) ? `${foe.name} keeps its feet (${mine} vs ${dc}).` : `Nothing about ${foe.name} is going to fall over.`, 'info');
        state.pendingAudio.push('miss');
      } else {
        stun(foe, 2);
        pushLog(state, `You sweep the legs from under ${foe.name}!`, 'crit');
        state.recentPopups.push({ x: foe.x, y: foe.y, text: 'DOWN!', color: '#fde047' });
        state.pendingAudio.push('hit');
      }
      break;
    }
    case 'ac_vault':
      moveTo(state, x!, y!);
      pushLog(state, 'You go over it.', 'combat');
      state.recentPopups.push({ x: x!, y: y!, text: 'VAULT', color: '#38bdf8' });
      state.pendingAudio.push('step');
      break;
    case 'sv_last_stand': {
      p.bleedTurns = 0;
      const got = healBy(state, p, Math.round(p.maxHp * SECOND_WIND_SHARE));
      say(state, `You find you are not finished after all (+${got} HP).`, 'SECOND WIND', '#4ade80');
      break;
    }
    case 'rs_centre': {
      p.bleedTurns = 0;
      p.poisonTurns = 0;
      p.burnTurns = 0;
      p.freezeTurns = 0;
      p.temp = 25;
      const got = healBy(state, p, Math.max(2, 4 + wil * 2));
      say(state, `You go still, and what ails you lets go (+${got} HP).`, 'CENTRED', '#c4b5fd');
      break;
    }
    case 'rs_weight': {
      const dice = getWillDice(p.level);
      let dmg = 0;
      for (let i = 0; i < dice; i++) dmg += Math.max(1, randInt(state, 1, 6) + wil);
      const held = rollWillpowerSave(foe, 11 + wil, () => nextRand(state)).success;
      if (held) dmg = Math.max(1, Math.ceil(dmg / 2));
      pushLog(state, `You bear down on the ${foe.name}, and it ${held ? 'half holds' : 'buckles'} (-${dmg} HP).`, 'mutation');
      state.pendingAudio.push('mutation');
      hurt(state, foe, dmg, 'WILL', '#c4b5fd');
      break;
    }
    case 'ps_parley':
    case 'ps_convert': {
      const spoke = id === 'ps_parley' && (foe.isBoss || foe.isGuardian || foe.aiRole === 'turret' || isChromePyramid(foe));
      const check = resolveMentalContest(p, foe, () => nextRand(state), { bonus: 1, defenseBonus: Math.floor(Math.max(0, foe.level - 1) / 2) });
      if (spoke || !check.success) {
        pushLog(state, spoke ? `${foe.name} was not made to listen.` : `${foe.name} hears you out and is not moved (${check.attackScore} vs MA ${check.defenseMA}).`, 'info');
        state.recentPopups.push({ x: foe.x, y: foe.y, text: 'UNMOVED', color: '#94a3b8' });
        break;
      }
      foe.aiState = 'idle';
      foe.lastSeenPlayer = null;
      state.pendingAudio.push('drink');
      if (state.lockedTargetId === foe.id) state.lockedTargetId = null;
      if (id === 'ps_parley') {
        foe.calmTurns = Math.max(foe.calmTurns ?? 0, PARLEY_TURNS);
        pushLog(state, `You talk, and the ${foe.name} finds it would rather not (${PARLEY_TURNS} turns).`, 'mutation');
        state.recentPopups.push({ x: foe.x, y: foe.y, text: 'PARLEY', color: '#86efac' });
        break;
      }
      noteQuarrySpared(state, foe);
      foe.isFollower = true;
      foe.wonOver = true;
      foe.faction = 'player';
      foe.provoked = undefined;
      foe.calmTurns = 0;
      pushLog(state, `The ${foe.name} thinks it over and comes along. Press ' to see to its gear.`, 'mutation');
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'WON OVER', color: '#38bdf8' });
      break;
    }
    case 'ps_rally': {
      const band = getRallied(state);
      for (const c of band) {
        healBy(state, c, Math.round(c.maxHp * 0.3));
        c.stunTurns = 0;
        c.freezeTurns = 0;
        c.energy += 100;
      }
      say(state, `You raise your voice, and ${band.length === 1 ? `${band[0].name} straightens` : `${band.length} companions straighten`} up.`, 'RALLY', '#fbbf24');
      break;
    }
    case 'wf_forage': {
      const ow = state.overworld[owIdxOf(state.owX, state.owY)];
      const kinds = getBiomeForage(ow?.originBiome ?? ow?.biome ?? '');
      const tpl = kinds.length > 0 ? ITEM_TEMPLATES.find((t) => t.ingredientKind === pickOne(state, kinds)) : undefined;
      if (tpl) {
        const item = createItemFromTemplate(state, tpl);
        p.inventory = [...p.inventory, item];
        pushLog(state, `You turn over what grows here and come away with ${item.name}.`, 'loot');
      } else {
        p.waterDrams += 2;
        pushLog(state, 'Nothing here worth cooking. You find a seep instead, and fill up (+2 drams).', 'water');
      }
      state.pendingAudio.push('pickup');
      break;
    }
    case 'wf_read_ground':
      readGround(state);
      say(state, 'Draughts, slope, the way sound comes back. You mark down the lie of the place.', 'CHARTED', '#5eead4');
      break;
    case 'ph_dressing': {
      const who = getDressed(state);
      const live = who.isPlayer ? p : state.enemies.find((e) => e.id === who.id)!;
      live.bleedTurns = 0;
      const got = healBy(state, live, Math.max(3, 4 + int * 2));
      if (live.isPlayer) p.salveTurns = Math.max(p.salveTurns, DRESSING_TURNS);
      else healBy(state, live, DRESSING_TURNS * 3);
      say(state, `You clean and bind ${live.isPlayer ? 'your wounds' : `${live.name}'s wounds`} (+${got} HP${live.isPlayer ? ', and more to come' : ''}).`, 'DRESSED', '#86efac');
      break;
    }
    case 'ph_bonesetter': {
      const lost = p.bodyParts.find((bp) => bp.severed)!;
      const pair = lost.label.replace(/Hand$/, 'Arm').replace(/Arm$/, '');
      const back = p.bodyParts.filter((bp) => bp.severed && (bp.id === lost.id || (/(Hand|Arm)$/.test(lost.label) && bp.label.replace(/(Hand|Arm)$/, '') === pair)));
      for (const bp of back) {
        bp.severed = false;
        bp.regrowTurns = 0;
      }
      say(state, `Splint, stitch and patience: your ${back.map((bp) => bp.label).join(' and ')} will serve again.`, 'WHOLE', '#86efac');
      break;
    }
    case 'tk_overload': {
      const dmg = randInt(state, 3, 18) + p.level + Math.max(0, int) * 2;
      pushLog(state, `You find the wrong wire in the ${foe.name}, from here (-${dmg} HP).`, 'mutation');
      state.pendingAudio.push('fire');
      if (hurt(state, foe, dmg, 'SURGE', '#38bdf8') && foe.hp > 0 && !foe.isBoss) stun(foe, 2);
      break;
    }
    case 'tk_turret':
      p.bits = (p.bits ?? 0) - TURRET_BITS;
      raiseTurret(state, x!, y!);
      pushLog(state, `You unfold a turret and wind it tight (-${TURRET_BITS} bits, ${TURRET_TURNS} turns).`, 'mutation');
      state.recentPopups.push({ x: x!, y: y!, text: 'TURRET', color: '#fbbf24' });
      state.pendingAudio.push('pickup');
      break;
    default:
      return prev;
  }

  restSkill(p, id);
  if (!free) {
    p.energy -= 100;
    advanceScheduler(state);
  }
  return state;
}

/** Starts a skill's rest. */
export function restSkill(p: TobActor, id: SkillId): void {
  p.skillCooldowns = { ...p.skillCooldowns, [id]: applyWillpowerCooldown(p, SKILL_DEFS[id].active!.cooldown) };
}

/** Marks open ground within reach, and the walls that face it. Sealed solid rock stays unmarked. */
function readGround(state: TobGameState): void {
  const p = state.player;
  const open = (cx: number, cy: number) => inBounds(cx, cy) && (isWalkableTile(state.tiles[idxOf(cx, cy)].kind) || state.tiles[idxOf(cx, cy)].kind === 'door');
  for (let cy = Math.max(0, p.y - READ_GROUND_RANGE); cy <= Math.min(MAP_H - 1, p.y + READ_GROUND_RANGE); cy++) {
    for (let cx = Math.max(0, p.x - READ_GROUND_RANGE); cx <= Math.min(MAP_W - 1, p.x + READ_GROUND_RANGE); cx++) {
      let faces = false;
      for (let dy = -1; dy <= 1 && !faces; dy++) for (let dx = -1; dx <= 1 && !faces; dx++) faces = open(cx + dx, cy + dy);
      if (faces) state.explored[idxOf(cx, cy)] = 1;
    }
  }
}

/** Whether a steadied aim still holds: it is lost with the first step. */
export function isAimed(actor: TobActor): boolean {
  return actor.isPlayer && (actor.skillTurns?.ar_steady_aim ?? 0) > 0 && actor.aimedFrom === `${actor.x},${actor.y}`;
}

/** Once a turn, for everyone: rests run down, what lasts runs out. */
export function tickSkills(state: TobGameState, a: TobActor): void {
  if ((a.pinnedTurns ?? 0) > 0) a.pinnedTurns = (a.pinnedTurns ?? 1) - 1;
  for (const id of Object.keys(a.skillCooldowns ?? {}) as SkillId[]) {
    const left = (a.skillCooldowns![id] ?? 0) - 1;
    if (left > 0) a.skillCooldowns![id] = left;
    else delete a.skillCooldowns![id];
  }
  for (const id of Object.keys(a.skillTurns ?? {}) as SkillId[]) {
    const left = (a.skillTurns![id] ?? 0) - 1;
    if (left > 0) a.skillTurns![id] = left;
    else {
      delete a.skillTurns![id];
      if (a.isPlayer && id !== 'ar_steady_aim') pushLog(state, `${SKILL_DEFS[id].name} passes.`, 'info');
    }
  }
}

/** Unbroken: the blow that should have ended the pilgrim leaves them standing. True when it did. */
export function refuseToDie(state: TobGameState, cause: string): boolean {
  const p = state.player;
  if (!hasSkill(p, 'rs_unbroken') || (p.skillCooldowns?.rs_unbroken ?? 0) > 0) return false;
  p.skillCooldowns = { ...p.skillCooldowns, rs_unbroken: UNBROKEN_REST };
  p.hp = 1;
  p.bleedTurns = 0;
  p.poisonTurns = 0;
  p.burnTurns = 0;
  say(state, `${cause}. No. Not yet.`, 'UNBROKEN', '#c4b5fd');
  return true;
}
