import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { NachtCoopConfig } from '../../../utils/nachtCoop';
import { NACHT_PAP_NAMES, claimNachtPackAPunch, getNachtWeaponDisplayName, stepNachtWaveSystem } from '../../../utils/nachtMode';
import type { FpsGame, FpsSim } from '../fpsGame';
import { PROMPT_KEY_DIRTY } from '../fpsGeo';

interface EaseCoopEnemiesFrame {
  cCfgLoop: NachtCoopConfig | null;
  cam: FpsCameraState;
  dt: number;
  isCoopClient: boolean;
  isNacht: boolean;
}

/** On a guest's screen the host's enemies glide between two reports. */
export function easeCoopEnemies(game: FpsGame, frame: EaseCoopEnemiesFrame) {
  const { coopEnemyTargetsRef, megaEnemiesRef, nachtGameOverRef, nachtSessionRef, sendCoopIntent } = game;
  const { cCfgLoop, cam, dt, isCoopClient, isNacht } = frame;

  if (isNacht && isCoopClient && !nachtGameOverRef.current) {
    const nsC = nachtSessionRef.current;
    const enAlpha = Math.min(1, 1 - Math.exp(-16 * Math.min(0.1, dt)));
    for (const en of megaEnemiesRef.current) {
      const tgtPos = coopEnemyTargetsRef.current.get(en.id);
      if (tgtPos) {
        if (Math.hypot(tgtPos.x - en.x, tgtPos.y - en.y) > 4.0) {
          en.x = tgtPos.x;
          en.y = tgtPos.y;
        } else {
          en.x += (tgtPos.x - en.x) * enAlpha;
          en.y += (tgtPos.y - en.y) * enAlpha;
        }
      }
      if ((en.flinch ?? 0) > 0) en.flinch = Math.max(0, (en.flinch ?? 0) - dt * 2.8);
    }
    for (const dr of nsC.drops) {
      dr.bobPhase += dt * 3.4;
      if (Math.hypot(dr.x - cam.x, dr.y - cam.y) < 1.15) {
        sendCoopIntent({
          type: 'PICKUP_DROP',
          dropId: dr.id,
          senderId: cCfgLoop!.playerId,
          senderName: cCfgLoop!.playerName,
        });
        dr.x = -999;
      }
    }
  }
}

interface TickGuestMachinesFrame {
  dt: number;
  isCoopClient: boolean;
  isNacht: boolean;
}

/** On a guest's screen: forge, box and popups run down. */
export function tickGuestMachines(game: FpsGame, frame: TickGuestMachinesFrame) {
  const { nachtGameOverRef, nachtSessionRef, showWhisper, syncNachtWeaponToRef } = game;
  const { dt, isCoopClient, isNacht } = frame;

  if (isNacht && isCoopClient && !nachtGameOverRef.current) {
    const nsC = nachtSessionRef.current;
    const papC = nsC.packAPunch;
    if (papC.phase === 'FORGING') {
      papC.timer -= dt;
      if (papC.timer <= 0) {
        papC.phase = 'READY';
        papC.timer = 14.0;
        try { ChiptuneAudio.playNachtPapReady?.(); } catch {}
        showWhisper('OVERCLOCK FORGE // WEAPON READY // CLAIM AT BENCH', 2200, 'CRITICAL');
      }
    } else if (papC.phase === 'READY') {
      papC.timer -= dt;
      if (papC.timer <= 0) {
        const autoClaim = claimNachtPackAPunch(nsC);
        if (autoClaim.ok && autoClaim.weaponId) {
          syncNachtWeaponToRef(nsC, { equipAnimVal: 0.25 });
          showWhisper(`FORGE AUTO-RETURNED // ${getNachtWeaponDisplayName(nsC, autoClaim.weaponId)}`, 2000, 'DEFAULT');
        }
      }
    }
  }
}

interface TickRoundFrame {
  cCfgLoop: NachtCoopConfig | null;
  cam: FpsCameraState;
  combatActive: boolean;
  dt: number;
  isCoopClient: boolean;
  isCoopSession: boolean;
  isNacht: boolean;
  sim: FpsSim;
}

/** The wave itself, on the machine that owns it. */
export function tickRound(game: FpsGame, frame: TickRoundFrame) {
  const {
    downedStateRef, grenadesRef, layoutRef, liveGeoRef, megaCombatRef, megaDebugFlagsRef, megaEnemiesRef,
    megaEnemyAiRef, megaProjectilesRef, nachtGameOverRef, nachtSessionRef, sendCoopHostEvent,
    showWhisper, syncNachtWeaponToRef,
  } = game;
  const { cCfgLoop, cam, combatActive, dt, isCoopClient, isCoopSession, isNacht, sim } = frame;

  if (isNacht && !isCoopClient && !nachtGameOverRef.current) {
    const ns = nachtSessionRef.current;
    ns.freePurchases = Boolean(megaDebugFlagsRef.current.freePurchases);
    const waveRes = stepNachtWaveSystem({
      session: ns,
      dt,
      camX: cam.x,
      camY: cam.y,
      geo: liveGeoRef.current,
      enemies: megaEnemiesRef.current,
      enemyAi: megaEnemyAiRef.current,
      combatActive,
    });
    try {
      if (waveRes.playRoundStart) {
        // Host round-start grenade refill + respawn
        grenadesRef.current.count = Math.min(4, grenadesRef.current.count + 2);
        if (downedStateRef.current.dead) {
          downedStateRef.current.dead = false;
          downedStateRef.current.downed = false;
          downedStateRef.current.bleedTimer = 0;
          megaCombatRef.current.hp = megaCombatRef.current.maxHp;
          cam.x = layoutRef.current.start.x + 0.5;
          cam.y = layoutRef.current.start.y + 0.5;
          cam.eyeZ = 0.5;
          showWhisper('REDEPLOYED // NEW ROUND', 2400, 'CRITICAL');
        }
        ChiptuneAudio.playNachtRoundStart?.(
          waveRes.newRound ?? ns.round,
          waveRes.isHoundWave
        );
        if (isCoopSession) {
          sendCoopHostEvent({
            type: 'ROUND_START',
            round: waveRes.newRound ?? ns.round,
            isHoundWave: Boolean(waveRes.isHoundWave),
          });
        }
      }
      if (waveRes.playRoundEnd) {
        ChiptuneAudio.playNachtRoundEnd?.();
        if (isCoopSession) sendCoopHostEvent({ type: 'ROUND_END' });
      }
      if (waveRes.playBoxReady) {
        ChiptuneAudio.playArcLanceCoolComplete?.(1.25);
        sim.lastPromptKey = PROMPT_KEY_DIRTY;
      }
      if (waveRes.playPapReady) {
        ChiptuneAudio.playPackAPunch?.('READY');
        sim.lastPromptKey = PROMPT_KEY_DIRTY;
      }
      if (waveRes.playAmbientGroan) {
        ChiptuneAudio.playCyborgAmbientGroan?.();
      }
    } catch {}
    if (waveRes.papAutoReturnedWeapon) {
      syncNachtWeaponToRef(ns, { equipAnimVal: 0.25 });
      try { ChiptuneAudio.playPackAPunch?.('CLAIM'); } catch {}
      showWhisper(`OVERCLOCKED // ${NACHT_PAP_NAMES[waveRes.papAutoReturnedWeapon]} RETURNED`, 2400, 'CRITICAL');
      sim.lastPromptKey = PROMPT_KEY_DIRTY;
    }
    for (const pu of waveRes.pickedUpDrops) {
      try {
        ChiptuneAudio.playNachtPowerUp?.(pu.kind);
        if (isCoopSession) {
          sendCoopHostEvent({ type: 'POWER_UP', kind: pu.kind, byName: cCfgLoop?.playerName });
        }
      } catch {}
      if (pu.kind === 'MAX_AMMO') {
        syncNachtWeaponToRef(ns, { preserveAim: true });
      } else if (pu.kind === 'NUKE') {
        try {
          ChiptuneAudio.playNachtNuke?.();
        } catch {}
        for (const p of pu.nukeKilledPositions) {
          megaProjectilesRef.current.push({
            id: `sp-nuke-${performance.now()}-${Math.random()}`,
            owner: 'SPARK',
            kind: 'HEADSHOT_SPARK',
            x: p.x,
            y: p.y,
            z: 0.65,
            vx: 0,
            vy: 0,
            vz: 0,
            life: 0.28,
          });
        }
      } else if (pu.kind === 'CARPENTER') {
        sim.lastPromptKey = PROMPT_KEY_DIRTY;
      }
    }
    if (waveRes.whisper) {
      showWhisper(waveRes.whisper.text, 2200, waveRes.whisper.tone);
    }
  }
}
