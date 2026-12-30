import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { NACHT_PAP_COST, type NachtPerkDef, type NachtWallBuyDef } from '../../../data/dungeonLayouts';
import { WEAPON_DEFS, type MegaWeaponId } from '../../../data/megaWeapons';
import { createMegaEnemyAiMap } from '../../../utils/megaCombat';
import {
  NACHT_MYSTERY_BOX_COST,
  NACHT_PAP_NAMES,
  NACHT_WEAPON_STATS,
  buyNachtPerk,
  claimNachtMysteryBox,
  claimNachtPackAPunch,
  getNachtWeaponDisplayName,
  getNachtWeaponEffectiveStats,
  grantNachtWeapon,
  refillNachtWeaponAmmo,
  spendNachtPoints,
  startNachtMysteryBox,
  startNachtPackAPunch,
  unlockNachtDoor,
} from '../../../utils/nachtMode';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY } from '../fpsGeo';

interface BuyDoorFrame {
  tgt: { kind: "NACHT_DOOR"; id: string; title: string; subtitle: string; verb: string; doorId: string; };
}

/** Pays for a door or a staircase. */
export function buyDoor(game: FpsGame, frame: BuyDoorFrame) {
  const {
    liveGeoRef, megaEnemiesRef, megaEnemyAiRef, nachtCoopRef, nachtSessionRef, sendCoopHostEvent,
    sendCoopIntent, showWhisper, simRef,
  } = game;
  const { tgt } = frame;

  const ns = nachtSessionRef.current;
  const door = ns.doors.find((d) => d.id === tgt.doorId);
  if (!door || door.unlocked) return;
  if (!spendNachtPoints(ns, door.cost, door.label)) {
    try { ChiptuneAudio.playNachtDenied?.(); } catch {}
    showWhisper(`INSUFFICIENT POINTS // NEED ${door.cost} PTS`, 1500, 'CRITICAL');
    return;
  }
  const res = unlockNachtDoor(ns, tgt.doorId, liveGeoRef.current, megaEnemiesRef.current);
  if (res.door) {
    if (res.spawnedEnemies.length > 0) {
      megaEnemiesRef.current = [...megaEnemiesRef.current, ...res.spawnedEnemies];
      Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(res.spawnedEnemies));
    }
    simRef.current.lastAutomapLayer = '';
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playNachtPurchase?.();
      ChiptuneAudio.playBulkheadUnseal?.();
    } catch {}
    const spentDoorPts = ns.freePurchases ? 0 : door.cost;
    showWhisper(`UNSEALED // ${res.door.label} (-${spentDoorPts} PTS)`, 2200, 'CRITICAL');
    const cCfgD = nachtCoopRef.current;
    if (cCfgD && cCfgD.mode === 'COOP') {
      if (!cCfgD.isHost) {
        sendCoopIntent({ type: 'BUY_DOOR', doorId: tgt.doorId, senderId: cCfgD.playerId, senderName: cCfgD.playerName });
      } else {
        sendCoopHostEvent({ type: 'DOOR_OPENED', doorId: res.door.id, label: res.door.label, byName: cCfgD.playerName });
      }
    }
  }
  return;
}

interface BuyFromWallFrame {
  tgt: { kind: "NACHT_WALLBUY"; id: string; title: string; subtitle: string; verb: string; wallBuy: NachtWallBuyDef; };
}

/** A weapon off the wall, or its ammunition. */
export function buyFromWall(game: FpsGame, frame: BuyFromWallFrame) {
  const {
    adsBlendRef, megaWeaponRef, nachtSessionRef, rangeArmedRef, setIsAds, setRangeArmed, showWhisper,
    simRef, syncNachtWeaponToRef,
  } = game;
  const { tgt } = frame;

  const ns = nachtSessionRef.current;
  const wb = tgt.wallBuy;
  const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
  if (ns.ammo[curId]) {
    ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
  }
  const owned = ns.weapons.includes(wb.weaponKey);
  if (owned) {
    const isPap = Boolean(ns.upgradedWeapons[wb.weaponKey]);
    const effStats = getNachtWeaponEffectiveStats(ns, wb.weaponKey);
    const effAmmoCost = isPap ? Math.max(1500, wb.ammoCost * 2) : wb.ammoCost;
    const dispLabel = isPap ? getNachtWeaponDisplayName(ns, wb.weaponKey) : wb.label;
    const curAmmo = ns.ammo[wb.weaponKey];
    const isFull = curAmmo ? curAmmo.mag >= effStats.magSize && curAmmo.reserve >= effStats.maxReserve : false;
    if (isFull) {
      try { ChiptuneAudio.playNachtDenied?.(); } catch {}
      showWhisper(`${dispLabel} // AMMO ALREADY FULL`, 1200, 'DEFAULT');
      return;
    }
    if (!spendNachtPoints(ns, effAmmoCost, 'AMMO')) {
      try { ChiptuneAudio.playNachtDenied?.(); } catch {}
      showWhisper(`INSUFFICIENT POINTS // NEED ${effAmmoCost} PTS`, 1500, 'CRITICAL');
      return;
    }
    refillNachtWeaponAmmo(ns, wb.weaponKey);
    if (curId === wb.weaponKey) {
      syncNachtWeaponToRef(ns, { preserveAim: true });
    }
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try { ChiptuneAudio.playNachtPurchase?.(); } catch {}
    const spentAmmoPts = ns.freePurchases ? 0 : effAmmoCost;
    showWhisper(`AMMO RESUPPLIED // ${dispLabel} (-${spentAmmoPts} PTS)`, 1800, 'DEFAULT');
    return;
  }
  if (!spendNachtPoints(ns, wb.cost, wb.label)) {
    try { ChiptuneAudio.playNachtDenied?.(); } catch {}
    showWhisper(`INSUFFICIENT POINTS // NEED ${wb.cost} PTS`, 1500, 'CRITICAL');
    return;
  }
  grantNachtWeapon(ns, wb.weaponKey);
  rangeArmedRef.current = true;
  setRangeArmed(true);
  syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
  adsBlendRef.current = 0;
  setIsAds(false);
  simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
  try {
    ChiptuneAudio.playNachtPurchase?.();
    ChiptuneAudio.playWeaponEquip?.();
  } catch {}
  const spentBuyPts = ns.freePurchases ? 0 : wb.cost;
  showWhisper(`PURCHASED // ${wb.label} (-${spentBuyPts} PTS)`, 2200, 'DEFAULT');
  return;
}

/** The box: roll it, or take what it shows. */
export function useBox(game: FpsGame) {
  const {
    adsBlendRef, megaWeaponRef, nachtCoopRef, nachtSessionRef, rangeArmedRef, sendCoopIntent, setIsAds,
    setRangeArmed, showWhisper, simRef, syncNachtWeaponToRef,
  } = game;

  const ns = nachtSessionRef.current;
  if (ns.mysteryBox.phase === 'IDLE') {
    const roll = startNachtMysteryBox(ns);
    if (!roll.ok) {
      if (roll.reason === 'INSUFFICIENT_POINTS') {
        try { ChiptuneAudio.playNachtDenied?.(); } catch {}
        showWhisper(`INSUFFICIENT POINTS // NEED ${NACHT_MYSTERY_BOX_COST} PTS`, 1500, 'CRITICAL');
      }
      return;
    }
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playNachtPurchase?.();
      ChiptuneAudio.playMysteryBoxJingle?.();
    } catch {}
    const spentBoxPts = ns.freePurchases ? 0 : NACHT_MYSTERY_BOX_COST;
    showWhisper(`MYSTERY BOX // ROLLING (-${spentBoxPts} PTS)`, 2600, 'CRITICAL');
    const cCfgBox = nachtCoopRef.current;
    if (cCfgBox && cCfgBox.mode === 'COOP' && !cCfgBox.isHost) {
      sendCoopIntent({ type: 'ROLL_BOX', senderId: cCfgBox.playerId, senderName: cCfgBox.playerName });
    }
    return;
  }
  if (ns.mysteryBox.phase === 'READY') {
    const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
    if (ns.ammo[curId]) {
      ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
    }
    const claimed = claimNachtMysteryBox(ns);
    if (claimed.ok && claimed.weaponId) {
      rangeArmedRef.current = true;
      setRangeArmed(true);
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
      adsBlendRef.current = 0;
      setIsAds(false);
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
      const def = WEAPON_DEFS[claimed.weaponId];
      const isWonder = Boolean(NACHT_WEAPON_STATS[claimed.weaponId].isWonder);
      showWhisper(`MYSTERY BOX // EQUIPPED ${def.equipLabel}`, 2600, isWonder ? 'CRITICAL' : 'DEFAULT');
      const cCfgClaim = nachtCoopRef.current;
      if (cCfgClaim && cCfgClaim.mode === 'COOP' && !cCfgClaim.isHost) {
        sendCoopIntent({ type: 'CLAIM_BOX', senderId: cCfgClaim.playerId });
      }
    }
  }
  return;
}

interface BuyPerkFrame {
  tgt: { kind: "NACHT_PERK"; id: string; title: string; subtitle: string; verb: string; perk: NachtPerkDef; };
}

/** A perk from its machine. */
export function buyPerk(game: FpsGame, frame: BuyPerkFrame) {
  const { megaCombatRef, nachtSessionRef, showWhisper, simRef, syncNachtWeaponToRef } = game;
  const { tgt } = frame;

  const ns = nachtSessionRef.current;
  const pk = tgt.perk;
  const res = buyNachtPerk(ns, pk.id);
  if (!res.ok) {
    try { ChiptuneAudio.playNachtDenied?.(); } catch {}
    if (res.reason === 'OWNED') {
      showWhisper(`${pk.name} // MODULE ALREADY INSTALLED`, 1400, 'DEFAULT');
    } else {
      showWhisper(`INSUFFICIENT POINTS // NEED ${pk.cost} PTS`, 1500, 'CRITICAL');
    }
    return;
  }
  if (pk.id === 'VITAL_CORE') {
    megaCombatRef.current.maxHp = 200;
    megaCombatRef.current.hp = 200;
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
  } else if (pk.id === 'SERVO_LOADER' || pk.id === 'OVERDRIVE_AMP') {
    syncNachtWeaponToRef(ns, { preserveAim: true });
  }
  simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
  try {
    ChiptuneAudio.playNachtPurchase?.();
    ChiptuneAudio.playNachtPerkJingle?.(pk.id);
  } catch {}
  const spentPerkPts = ns.freePurchases ? 0 : pk.cost;
  showWhisper(`${pk.name} // ${pk.subtitle} (-${spentPerkPts} PTS)`, 2600, 'CRITICAL');
  return;
}

/** The forge: hand the weapon in, or take it back better. */
export function useForge(game: FpsGame) {
  const {
    adsBlendRef, adsHeldRef, megaWeaponRef, nachtSessionRef, rangeArmedRef, setIsAds, setRangeArmed,
    showWhisper, simRef, syncNachtWeaponToRef,
  } = game;

  const ns = nachtSessionRef.current;
  if (ns.packAPunch.phase === 'IDLE') {
    const activeWid = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
    if (ns.ammo[activeWid]) {
      ns.ammo[activeWid]!.mag = Math.max(0, megaWeaponRef.current.charge);
    }
    if (ns.upgradedWeapons[activeWid]) {
      try { ChiptuneAudio.playNachtDenied?.(); } catch {}
      showWhisper(`${getNachtWeaponDisplayName(ns, activeWid)} // ALREADY UPGRADED`, 1400, 'DEFAULT');
      return;
    }
    const res = startNachtPackAPunch(ns, activeWid);
    if (!res.ok) {
      try { ChiptuneAudio.playNachtDenied?.(); } catch {}
      if (res.reason === 'INSUFFICIENT_POINTS') {
        showWhisper(`INSUFFICIENT POINTS // NEED ${NACHT_PAP_COST} PTS`, 1500, 'CRITICAL');
      } else {
        showWhisper('OVERCLOCK FORGE // BUSY OR UNAVAILABLE', 1400, 'CRITICAL');
      }
      return;
    }
    if (ns.weapons.length >= 2) {
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.25 });
    } else {
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
    }
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playNachtPurchase?.();
      ChiptuneAudio.playPackAPunch?.('START');
    } catch {}
    const upName = NACHT_PAP_NAMES[activeWid] ?? getNachtWeaponDisplayName(ns, activeWid);
    showWhisper(`OVERCLOCK FORGE // UPGRADING TO ${upName}`, 2600, 'CRITICAL');
    return;
  }
  if (ns.packAPunch.phase === 'READY') {
    const curId = (megaWeaponRef.current.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
    if (ns.ammo[curId]) {
      ns.ammo[curId]!.mag = Math.max(0, megaWeaponRef.current.charge);
    }
    const claimed = claimNachtPackAPunch(ns);
    if (claimed.ok && claimed.weaponId) {
      rangeArmedRef.current = true;
      setRangeArmed(true);
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.2 });
      adsBlendRef.current = 0;
      setIsAds(false);
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      try {
        ChiptuneAudio.playWeaponEquip?.();
        ChiptuneAudio.playPackAPunch?.('CLAIM');
      } catch {}
      showWhisper(`CLAIMED // ${getNachtWeaponDisplayName(ns, claimed.weaponId)}`, 2600, 'CRITICAL');
    }
  }
  return;
}
