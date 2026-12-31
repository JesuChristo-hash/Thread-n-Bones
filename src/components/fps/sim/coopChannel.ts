import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaWeaponId } from '../../../data/megaWeapons';
import { supabase } from '../../../lib/supabaseClient';
import { createMegaEnemyAiMap } from '../../../utils/megaCombat';
import {
  NACHT_COOP_COLORS,
  getNachtChannelName,
  type NachtCoopClientIntent,
  type NachtCoopHostEvent,
  type NachtCoopPlayerStatePacket,
  type NachtCoopWorldSnap,
} from '../../../utils/nachtCoop';
import {
  NACHT_MYSTERY_BOX_COST,
  applyNachtCoopWorldSnap,
  buildNachtCoopWorldSnap,
  refillNachtWeaponAmmo,
  repairNachtBarrier,
  startNachtMysteryBox,
  toggleNachtRadio,
  unlockNachtDoor,
} from '../../../utils/nachtMode';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY } from '../fpsGeo';

/** The squad's channel: who is there, what they do and, from the host, the state of the world. */
export function openCoopChannel(game: FpsGame) {
  const {
    camRef, combatRangeActionsRef, coopChannelRef, coopEnemyTargetsRef, downedStateRef, grenadesRef,
    layoutRef, liveGeoRef, liveGrenadesRef, megaCombatRef, megaEnemiesRef, megaEnemyAiRef,
    megaProjectilesRef, megaWeaponRef, nachtCoop, nachtGameOverRef, nachtSessionRef, nachtTestActive,
    remoteCoopPlayersRef, setNachtGameOver, showWhisper, simRef, stealthModeRef, syncNachtWeaponToRef,
    triggerSafeExit,
  } = game;

  const cfg = nachtCoop;
  if (!nachtTestActive || !cfg || cfg.mode !== 'COOP' || !supabase) {
    remoteCoopPlayersRef.current.clear();
    return;
  }

  const ch = supabase.channel(getNachtChannelName(cfg.roomCode) + ':game', {
    config: {
      presence: { key: cfg.playerId },
      broadcast: { self: false },
    },
  });
  coopChannelRef.current = ch;

  const channelMountedAt = performance.now();
  const everSeenInPresence = new Set<string>();

  ch.on('presence', { event: 'sync' }, () => {
    const pState = ch.presenceState<{ id: string }>();
    const activeIds = new Set<string>();
    for (const k of Object.keys(pState)) {
      const list = pState[k];
      if (list && list.length > 0 && list[0]?.id) {
        activeIds.add(list[0].id);
        everSeenInPresence.add(list[0].id);
      }
    }
    const nowMs = performance.now();
    if (nowMs - channelMountedAt < 5000) return;
    let someoneDisconnected = false;
    for (const [id, rp] of Array.from(remoteCoopPlayersRef.current.entries())) {
      if (!everSeenInPresence.has(id)) continue;
      if (!activeIds.has(id) && nowMs - rp.lastSeen > 3000) {
        remoteCoopPlayersRef.current.delete(id);
        someoneDisconnected = true;
      }
    }
    if (someoneDisconnected && !simRef.current.exited) {
      showWhisper('SQUADMATE DISCONNECTED // RETURNING TO MENU', 1800, 'CRITICAL');
      window.setTimeout(() => {
        if (!simRef.current.exited) triggerSafeExit();
      }, 650);
    }
  });

  ch.on('broadcast', { event: 'MATCH_RESTART' }, () => {
    downedStateRef.current.downed = false;
    downedStateRef.current.dead = false;
    downedStateRef.current.bleedTimer = 0;
    downedStateRef.current.reviveProgress = 0;
    downedStateRef.current.prevWeaponId = null;
    grenadesRef.current.count = 4;
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    combatRangeActionsRef.current.enterNacht(true);
  });

  ch.on('broadcast', { event: 'PLAYER_STATE' }, ({ payload }) => {
    const pkt = payload as NachtCoopPlayerStatePacket | undefined;
    if (!pkt || !pkt.id || pkt.id === cfg.playerId) return;
    const existing = remoteCoopPlayersRef.current.get(pkt.id);
    const nowMs = performance.now();
    if (!existing) {
      remoteCoopPlayersRef.current.set(pkt.id, {
        id: pkt.id,
        name: pkt.name || 'OPERATIVE',
        slot: pkt.slot ?? 1,
        color: pkt.color || NACHT_COOP_COLORS[pkt.slot ?? 1] || '#f59e0b',
        x: pkt.x,
        y: pkt.y,
        angle: pkt.angle,
        weaponId: (pkt.weaponId as MegaWeaponId) || 'PISTOL',
        hp: pkt.hp ?? 100,
        maxHp: pkt.maxHp ?? 100,
        firing: Boolean(pkt.firing),
        downed: Boolean(pkt.downed),
        dead: Boolean(pkt.dead),
        tx: pkt.x,
        ty: pkt.y,
        tangle: pkt.angle,
        lastSeen: nowMs,
      });
    } else {
      existing.name = pkt.name || existing.name;
      existing.slot = pkt.slot ?? existing.slot;
      existing.color = pkt.color || existing.color;
      existing.tx = pkt.x;
      existing.ty = pkt.y;
      existing.tangle = pkt.angle;
      existing.weaponId = (pkt.weaponId as MegaWeaponId) || existing.weaponId;
      existing.hp = pkt.hp ?? existing.hp;
      existing.maxHp = pkt.maxHp ?? existing.maxHp;
      existing.firing = Boolean(pkt.firing);
      existing.downed = Boolean(pkt.downed);
      existing.dead = Boolean(pkt.dead);
      existing.lastSeen = nowMs;
    }
  });

  ch.on('broadcast', { event: 'REVIVE_PLAYER' }, ({ payload }) => {
    const rp = payload as { targetId?: string; reviverName?: string } | undefined;
    if (!rp || rp.targetId !== cfg.playerId) return;
    const ds = downedStateRef.current;
    if (!ds.downed) return;
    ds.downed = false;
    ds.dead = false;
    ds.bleedTimer = 0;
    const c = megaCombatRef.current;
    c.hp = c.maxHp;
    c.hpRegenDelay = 0;
    c.hpRegenerating = false;
    c.hurtFlash = 0;
    try { ChiptuneAudio.playNachtPowerUp?.('MAX_AMMO'); } catch {}
    if (ds.prevWeaponId) {
      syncNachtWeaponToRef(nachtSessionRef.current, { equipAnimVal: 0.25 });
      ds.prevWeaponId = null;
    }
    showWhisper(`REVIVED BY ${rp.reviverName || 'SQUAD'}`, 2600, 'CRITICAL');
  });

  ch.on('broadcast', { event: 'CQC_FX' }, ({ payload }) => {
    const fx = payload as
      | { kind: 'MELEE'; x: number; y: number; angle: number }
      | { kind: 'FRAG_THROW'; x: number; y: number; vx: number; vy: number; vz: number }
      | undefined;
    if (!fx) return;
    if (fx.kind === 'MELEE') {
      for (let k = -1; k <= 1; k++) {
        const a = fx.angle + k * 0.28;
        megaProjectilesRef.current.push({
          id: `sp-rmel-${performance.now()}-${k}-${Math.random()}`,
          owner: 'SPARK',
          kind: 'HEADSHOT_SPARK',
          x: fx.x + Math.cos(a) * 0.72,
          y: fx.y + Math.sin(a) * 0.72,
          z: 0.56 + k * 0.08,
          vx: Math.cos(a) * 1.4,
          vy: Math.sin(a) * 1.4,
          vz: 0,
          life: 0.18,
        });
      }
      if (Math.hypot(fx.x - camRef.current.x, fx.y - camRef.current.y) < 10) {
        try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
      }
    } else if (fx.kind === 'FRAG_THROW') {
      const gid = `rfrag-${performance.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const sparkId = `sp-${gid}`;
      liveGrenadesRef.current.push({
        id: gid,
        x: fx.x,
        y: fx.y,
        z: 0.56,
        vx: fx.vx,
        vy: fx.vy,
        vz: fx.vz,
        fuse: 2.2,
        sparkId,
        remote: true,
      });
      megaProjectilesRef.current.push({
        id: sparkId,
        owner: 'SPARK',
        kind: 'HEADSHOT_SPARK',
        x: fx.x,
        y: fx.y,
        z: 0.56,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 2.4,
      });
    }
  });

  if (!cfg.isHost) {
    ch.on('broadcast', { event: 'WORLD_SNAP' }, ({ payload }) => {
      const snap = payload as NachtCoopWorldSnap | undefined;
      if (!snap) return;
      const res = applyNachtCoopWorldSnap(
        nachtSessionRef.current,
        snap,
        liveGeoRef.current,
        megaEnemiesRef.current,
        coopEnemyTargetsRef.current
      );
      if (res.dirtyAutomap) simRef.current.lastAutomapLayer = '';
      if (res.dirtyPrompt) simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      if (res.radioChanged) {
        try {
          ChiptuneAudio.playNachtRadioToggle?.(snap.radioOn);
          if (snap.radioOn) ChiptuneAudio.playNachtRadio?.(0.9);
          else ChiptuneAudio.playNachtBunker?.(1.1);
        } catch {}
      }
    });

    ch.on('broadcast', { event: 'HOST_EVENT' }, ({ payload }) => {
      const ev = payload as NachtCoopHostEvent | undefined;
      if (!ev) return;
      const ns = nachtSessionRef.current;
      if (ev.type === 'ROUND_START') {
        try { ChiptuneAudio.playNachtRoundStart?.(ev.round, ev.isHoundWave); } catch {}
        // Client round-start grenade refill + respawn
        grenadesRef.current.count = Math.min(4, grenadesRef.current.count + 2);
        if (downedStateRef.current.dead) {
          downedStateRef.current.dead = false;
          downedStateRef.current.downed = false;
          downedStateRef.current.bleedTimer = 0;
          megaCombatRef.current.hp = megaCombatRef.current.maxHp;
          camRef.current.x = layoutRef.current.start.x + 0.5;
          camRef.current.y = layoutRef.current.start.y + 0.5;
          camRef.current.eyeZ = 0.5;
          showWhisper('REDEPLOYED // NEW ROUND', 2400, 'CRITICAL');
        }
      } else if (ev.type === 'ROUND_END') {
        try { ChiptuneAudio.playNachtRoundEnd?.(); } catch {}
      } else if (ev.type === 'DOOR_OPENED') {
        try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
        showWhisper(`${ev.byName || 'SQUAD'} UNSEALED // ${ev.label}`, 2200, 'CRITICAL');
      } else if (ev.type === 'POWER_UP') {
        try { ChiptuneAudio.playNachtPowerUp?.(ev.kind as any); } catch {}
        if (ev.kind === 'MAX_AMMO') {
          for (const wid of ns.weapons) {
            refillNachtWeaponAmmo(ns, wid);
          }
          syncNachtWeaponToRef(ns, { preserveAim: true });
          showWhisper('MAX AMMO // SQUAD RESUPPLIED', 2000, 'CRITICAL');
        } else if (ev.kind === 'NUKE') {
          ns.nukeFlashTimer = 0.85;
          try { ChiptuneAudio.playNachtNuke?.(); } catch {}
          showWhisper('NUKE DETONATED // SECTOR CLEARED', 2200, 'CRITICAL');
        } else if (ev.kind === 'CARPENTER') {
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          showWhisper('CARPENTER // ALL BARRIERS RESTORED', 2000, 'CRITICAL');
        } else if (ev.kind === 'DOUBLE_POINTS') {
          showWhisper('DOUBLE POINTS // 2X ACTIVE', 2000, 'CRITICAL');
        } else if (ev.kind === 'INSTA_KILL') {
          showWhisper('INSTA-KILL // LETHAL ROUNDS ACTIVE', 2000, 'CRITICAL');
        }
      } else if (ev.type === 'PLAYER_HIT' && ev.targetId === cfg.playerId) {
        const c = megaCombatRef.current;
        c.hp = Math.max(0, c.hp - ev.damage);
        c.hpRegenDelay = 4.2;
        c.hpRegenerating = false;
        c.hurtFlash = Math.min(1, c.hurtFlash + 0.72);
        c.hurtDirAngle = Math.atan2(ev.fromY - camRef.current.y, ev.fromX - camRef.current.x);
        c.hurtDirTimer = 0.85;
        try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
      }
    });
  } else {
    ch.on('broadcast', { event: 'CLIENT_INTENT' }, ({ payload }) => {
      const intent = payload as NachtCoopClientIntent | undefined;
      if (!intent) return;
      const ns = nachtSessionRef.current;
      if (intent.type === 'HIT_ENEMY') {
        const en = megaEnemiesRef.current.find((e) => e.id === intent.enemyId);
        if (!en || en.state === 'DEAD') return;
        const dmg = ns.instaKillTimer > 0 ? en.hp + 999 : intent.damage;
        en.hp = Math.max(0, en.hp - dmg);
        en.hurtFlash = 1.0;
        en.flinch = Math.min(1, (en.flinch ?? 0) + 0.65);
        if (en.hp <= 0) {
          en.state = 'DEAD';
          en.deathTimer = 4.5;
          en.headshotKilled = Boolean(intent.headshot);
        }
      } else if (intent.type === 'REPAIR_BARRIER') {
        const prevPts = ns.points;
        const prevTot = ns.totalPointsEarned;
        const prevRep = ns.repairPointsThisRound;
        if (repairNachtBarrier(ns, intent.barrierIdx, liveGeoRef.current, megaEnemiesRef.current)) {
          ns.points = prevPts;
          ns.totalPointsEarned = prevTot;
          ns.repairPointsThisRound = prevRep;
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
        }
      } else if (intent.type === 'BUY_DOOR') {
        const door = ns.doors.find((d) => d.id === intent.doorId);
        if (!door || door.unlocked) return;
        const res = unlockNachtDoor(ns, intent.doorId, liveGeoRef.current, megaEnemiesRef.current);
        if (res.door) {
          if (res.spawnedEnemies.length > 0) {
            megaEnemiesRef.current = [...megaEnemiesRef.current, ...res.spawnedEnemies];
            Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(res.spawnedEnemies));
          }
          simRef.current.lastAutomapLayer = '';
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
          try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
          showWhisper(`${intent.senderName} UNSEALED // ${res.door.label}`, 2200, 'CRITICAL');
          ch.send({
            type: 'broadcast',
            event: 'HOST_EVENT',
            payload: {
              type: 'DOOR_OPENED',
              doorId: res.door.id,
              label: res.door.label,
              byName: intent.senderName,
            } satisfies NachtCoopHostEvent,
          });
        }
      } else if (intent.type === 'ROLL_BOX') {
        if (ns.mysteryBox.phase === 'IDLE') {
          const prevPts = ns.points;
          ns.points = Math.max(ns.points, NACHT_MYSTERY_BOX_COST);
          const roll = startNachtMysteryBox(ns);
          ns.points = prevPts;
          if (roll.ok) {
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
            try { ChiptuneAudio.playMysteryBoxJingle?.(); } catch {}
            showWhisper(`${intent.senderName} // MYSTERY BOX ROLLING`, 2200, 'CRITICAL');
          }
        }
      } else if (intent.type === 'CLAIM_BOX') {
        if (ns.mysteryBox.phase === 'READY') {
          ns.mysteryBox.phase = 'IDLE';
          ns.mysteryBox.timer = 0;
          ns.mysteryBox.displayWeapon = null;
          ns.mysteryBox.resultWeapon = null;
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        }
      } else if (intent.type === 'TOGGLE_RADIO') {
        const on = toggleNachtRadio(ns);
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        try {
          ChiptuneAudio.playNachtRadioToggle?.(on);
          if (on) ChiptuneAudio.playNachtRadio?.(0.9);
          else ChiptuneAudio.playNachtBunker?.(1.1);
        } catch {}
      } else if (intent.type === 'PICKUP_DROP') {
        const idx = ns.drops.findIndex((d) => d.id === intent.dropId);
        if (idx < 0) return;
        const dr = ns.drops[idx];
        ns.drops.splice(idx, 1);
        if (dr.kind === 'MAX_AMMO') {
          for (const wid of ns.weapons) refillNachtWeaponAmmo(ns, wid);
          syncNachtWeaponToRef(ns, { preserveAim: true });
        } else if (dr.kind === 'DOUBLE_POINTS') {
          ns.doublePointsTimer = 30;
        } else if (dr.kind === 'INSTA_KILL') {
          ns.instaKillTimer = 30;
        } else if (dr.kind === 'NUKE') {
          ns.nukeFlashTimer = 0.85;
          for (const en of megaEnemiesRef.current) {
            if (en.state !== 'DEAD') {
              en.hp = 0;
              en.state = 'DEAD';
            }
          }
        } else if (dr.kind === 'CARPENTER') {
          for (const b of ns.barriers) b.planks = b.maxPlanks;
          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        }
        try { ChiptuneAudio.playNachtPowerUp?.(dr.kind); } catch {}
        ch.send({
          type: 'broadcast',
          event: 'HOST_EVENT',
          payload: { type: 'POWER_UP', kind: dr.kind, byName: intent.senderName } satisfies NachtCoopHostEvent,
        });
      }
    });
  }

  let subscribed = false;
  ch.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      subscribed = true;
      await ch.track({
        id: cfg.playerId,
        name: cfg.playerName,
        slot: cfg.slot,
        color: NACHT_COOP_COLORS[cfg.slot] || '#38bdf8',
        isHost: cfg.isHost,
      });
    }
  });

  const txInterval = window.setInterval(() => {
    if (!subscribed) return;
    const pkt: NachtCoopPlayerStatePacket = {
      id: cfg.playerId,
      name: stealthModeRef.current ? `${cfg.playerName} [AUTO]` : cfg.playerName,
      slot: cfg.slot,
      color: stealthModeRef.current ? '#f59e0b' : (NACHT_COOP_COLORS[cfg.slot] || '#38bdf8'),
      x: camRef.current.x,
      y: camRef.current.y,
      angle: camRef.current.angle,
      weaponId: megaWeaponRef.current.weaponId ?? 'PISTOL',
      hp: Math.round(megaCombatRef.current.hp),
      maxHp: Math.round(megaCombatRef.current.maxHp),
      firing: megaWeaponRef.current.fireFlash > 0.01,
      downed: nachtGameOverRef.current || downedStateRef.current.downed || downedStateRef.current.dead,
      dead: downedStateRef.current.dead,
    };
    ch.send({ type: 'broadcast', event: 'PLAYER_STATE', payload: pkt });
    if (cfg.isHost) {
      ch.send({
        type: 'broadcast',
        event: 'WORLD_SNAP',
        payload: buildNachtCoopWorldSnap(nachtSessionRef.current, megaEnemiesRef.current),
      });
    }
  }, 50);

  return () => {
    window.clearInterval(txInterval);
    subscribed = false;
    coopChannelRef.current = null;
    remoteCoopPlayersRef.current.clear();
    try {
      supabase?.removeChannel(ch);
    } catch {}
  };
}
