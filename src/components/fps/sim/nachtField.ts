import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaPortalSwap } from '../../../data/dungeonLayouts';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import { filterSameLayerPortals, tryCrossSameLayerPortal } from '../../../utils/megaCombat';
import type { NachtCoopConfig } from '../../../utils/nachtCoop';
import {
  addNachtPoints,
  findNachtBarrierTarget,
  recordNachtHit,
  repairNachtBarrier,
  saveNachtBestRound,
  type NachtSessionState,
} from '../../../utils/nachtMode';
import type { FpsGame, MegaCombat } from '../fpsGame';
import { PROMPT_KEY_DIRTY, isGridWall } from '../fpsGeo';

interface FlyGrenadesFrame {
  cCfg4: NachtCoopConfig | null;
  dt: number;
  gGrid: number[][];
  gPortals: MegaPortalSwap[];
  isClient4: boolean;
  ns4: NachtSessionState;
}

/** Grenades in the air and on the floor. */
export function flyGrenades(game: FpsGame, frame: FlyGrenadesFrame) {
  const {
    camRef, layout, liveGrenadesRef, megaCombatRef, megaEnemiesRef, megaProjectilesRef, screenShakeRef,
    sendCoopIntent,
  } = game;
  const { cCfg4, dt, gGrid, gPortals, isClient4, ns4 } = frame;

  for (let gi = liveGrenadesRef.current.length - 1; gi >= 0; gi--) {
    const gr = liveGrenadesRef.current[gi];
    gr.fuse -= dt;
    gr.vz -= 9.8 * dt;
    const nx = gr.x + gr.vx * dt;
    const ny = gr.y + gr.vy * dt;
    const gCross = gPortals.length > 0 ? tryCrossSameLayerPortal(gr.x, gr.y, nx, ny, gPortals, 0.025) : null;
    if (gCross?.crossed) {
      gr.x = gCross.x;
      gr.y = gCross.y;
      if (gCross.offsetZ) gr.z = Math.max(0.14, gr.z + gCross.offsetZ);
    } else {
      if (isGridWall(gGrid, Math.floor(nx), Math.floor(gr.y), Boolean(layout.wrapAround))) {
        gr.vx = -gr.vx * 0.45;
      } else {
        gr.x = nx;
      }
      if (isGridWall(gGrid, Math.floor(gr.x), Math.floor(ny), Boolean(layout.wrapAround))) {
        gr.vy = -gr.vy * 0.45;
      } else {
        gr.y = ny;
      }
    }
    gr.z += gr.vz * dt;
    if (gr.z < 0.14) {
      gr.z = 0.14;
      gr.vz = Math.abs(gr.vz) > 0.7 ? -gr.vz * 0.42 : 0;
      gr.vx *= 0.78;
      gr.vy *= 0.78;
    }
    const sp = megaProjectilesRef.current.find((p) => p.id === gr.sparkId);
    if (sp) {
      sp.x = gr.x;
      sp.y = gr.y;
      sp.z = gr.z;
      sp.life = Math.max(0.15, gr.fuse);
    }
    if (gr.fuse <= 0) {
      liveGrenadesRef.current.splice(gi, 1);
      if (sp) sp.life = 0;
      const camDistG = Math.hypot(gr.x - camRef.current.x, gr.y - camRef.current.y);
      if (camDistG < 7.5) {
        screenShakeRef.current = { timer: 0.34, duration: 0.34, intensity: Math.max(3, Math.round(11 * (1 - camDistG / 8.5))) };
      }
      try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
      for (let k = 0; k < 6; k++) {
        const angK = (Math.PI * 2 * k) / 6;
        megaProjectilesRef.current.push({
          id: `sp-boom-${performance.now()}-${k}-${Math.random()}`,
          owner: 'SPARK',
          kind: 'HEADSHOT_SPARK',
          x: gr.x + Math.cos(angK) * 0.55,
          y: gr.y + Math.sin(angK) * 0.55,
          z: 0.45 + (k % 2) * 0.25,
          vx: Math.cos(angK) * 2.4,
          vy: Math.sin(angK) * 2.4,
          vz: 1.2,
          life: 0.32,
        });
      }
      if (!gr.remote) for (const en of megaEnemiesRef.current) {
        if (en.state === 'DEAD' || en.hp <= 0) continue;
        if ((en.x < 32 ? 1 : 2) !== (gr.x < 32 ? 1 : 2)) continue;
        const d = Math.hypot(en.x - gr.x, en.y - gr.y);
        if (d > 3.6) continue;
        const dmg = ns4.instaKillTimer > 0 ? en.hp + 999 : Math.round(360 * Math.max(0.25, 1 - d / 4.2));
        en.hp = Math.max(0, en.hp - dmg);
        en.flinch = 1.0;
        const killed = en.hp <= 0;
        if (killed) en.state = 'DEAD';
        megaCombatRef.current.hitmarker = 1.0;
        const remAlive = megaEnemiesRef.current.reduce(
          (cnt, e) => cnt + (e.state !== 'DEAD' && e.hp > 0 ? 1 : 0),
          0
        );
        recordNachtHit(ns4, { enemy: en, headshot: false, killed, damage: dmg }, remAlive);
        if (isClient4) {
          sendCoopIntent({
            type: 'HIT_ENEMY',
            enemyId: en.id,
            damage: dmg,
            headshot: false,
            senderId: cCfg4!.playerId,
          });
        }
      }
    }
  }
}

interface TickFieldFrame {
  c: MegaCombat;
  cam: FpsCameraState;
  dt: number;
  now: number;
}

/** Knife, grenades, boards, drops and squadmates on the ground. */
export function tickField(game: FpsGame, frame: TickFieldFrame) {
  const {
    barrierHoldTimerRef, camRef, coopChannelRef, coopHudLastPushRef, downedStateRef, grenadesRef, layout,
    liveGeoRef, liveGrenadesRef, megaCombatRef, megaEnemiesRef, megaProjectilesRef, meleeStateRef,
    modalPausedRef, nachtCoopRef, nachtGameOverRef, nachtSessionRef, nachtStatsOpenRef,
    performNachtMeleeRef, remoteCoopPlayersRef, reviveKeyHeldRef, sendCoopIntent, setCoopCombatHud,
    setNachtGameOver, setNachtStatsOpen, showWhisper, simRef, throwNachtGrenadeRef,
  } = game;
  const { c, cam, dt, now } = frame;

  if (layout.id === 'mega-nacht-test') {
    const ns4 = nachtSessionRef.current;
    const cCfg4 = nachtCoopRef.current;
    const isCoop4 = Boolean(cCfg4 && cCfg4.mode === 'COOP');
    const isClient4 = Boolean(isCoop4 && !cCfg4!.isHost);

    performNachtMeleeRef.current = () => {
      if (downedStateRef.current.dead || nachtGameOverRef.current) return;
      if (meleeStateRef.current.cooldown > 0) return;
      meleeStateRef.current.cooldown = 0.55;
      meleeStateRef.current.slashFlash = 1.0;
      try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
      const dxF = Math.cos(camRef.current.angle);
      const dyF = Math.sin(camRef.current.angle);
      let bestEn: (typeof megaEnemiesRef.current)[number] | null = null;
      let bestD = 2.35;
      for (const en of megaEnemiesRef.current) {
        if (en.state === 'DEAD' || en.hp <= 0) continue;
        if ((en.x < 32 ? 1 : 2) !== (camRef.current.x < 32 ? 1 : 2)) continue;
        const ex = en.x - camRef.current.x;
        const ey = en.y - camRef.current.y;
        const d = Math.hypot(ex, ey);
        if (d > bestD || d < 0.05) continue;
        const dot = (ex * dxF + ey * dyF) / d;
        if (dot < 0.52) continue;
        bestD = d;
        bestEn = en;
      }
      if (bestEn) {
        const dmg = ns4.instaKillTimer > 0 ? bestEn.hp + 999 : 140;
        bestEn.hp = Math.max(0, bestEn.hp - dmg);
        bestEn.flinch = 0.95;
        const killed = bestEn.hp <= 0;
        if (killed) bestEn.state = 'DEAD';
        megaCombatRef.current.hitmarker = 1.0;
        megaProjectilesRef.current.push({
          id: `sp-melee-${performance.now()}-${Math.random()}`,
          owner: 'SPARK',
          kind: 'HEADSHOT_SPARK',
          x: bestEn.x,
          y: bestEn.y,
          z: 0.62,
          vx: 0,
          vy: 0,
          vz: 0,
          life: 0.22,
        });
        const remAlive = megaEnemiesRef.current.reduce(
          (cnt, e) => cnt + (e.state !== 'DEAD' && e.hp > 0 ? 1 : 0),
          0
        );
        recordNachtHit(ns4, { enemy: bestEn, headshot: false, killed, damage: dmg }, remAlive);
        if (killed) addNachtPoints(ns4, 70, 'MELEE');
        if (isClient4) {
          sendCoopIntent({
            type: 'HIT_ENEMY',
            enemyId: bestEn.id,
            damage: dmg,
            headshot: false,
            senderId: cCfg4!.playerId,
          });
        }
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
    };

    throwNachtGrenadeRef.current = () => {
      if (downedStateRef.current.downed || downedStateRef.current.dead || nachtGameOverRef.current) return;
      if (grenadesRef.current.count <= 0 || grenadesRef.current.cooldown > 0) return;
      grenadesRef.current.count -= 1;
      grenadesRef.current.cooldown = 0.65;
      const dxF = Math.cos(camRef.current.angle);
      const dyF = Math.sin(camRef.current.angle);
      const gid = `frag-${performance.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const sparkId = `sp-${gid}`;
      const gx = camRef.current.x + dxF * 0.42;
      const gy = camRef.current.y + dyF * 0.42;
      liveGrenadesRef.current.push({
        id: gid,
        x: gx,
        y: gy,
        z: 0.56,
        vx: dxF * 8.4,
        vy: dyF * 8.4,
        vz: 2.3,
        fuse: 2.2,
        sparkId,
      });
      megaProjectilesRef.current.push({
        id: sparkId,
        owner: 'SPARK',
        kind: 'HEADSHOT_SPARK',
        x: gx,
        y: gy,
        z: 0.56,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 2.4,
      });
      try { ChiptuneAudio.playWeaponEquip?.(); } catch {}
    };

    meleeStateRef.current.cooldown = Math.max(0, meleeStateRef.current.cooldown - dt);
    meleeStateRef.current.slashFlash = Math.max(0, meleeStateRef.current.slashFlash - dt * 5.2);
    grenadesRef.current.cooldown = Math.max(0, grenadesRef.current.cooldown - dt);

    // Step thrown frag grenades
    const gGrid = liveGeoRef.current.grid;
    const gPortals = filterSameLayerPortals(liveGeoRef.current.portalSwaps, liveGeoRef.current.layerId);
    flyGrenades(game, { cCfg4, dt, gGrid, gPortals, isClient4, ns4 });

    // Downed 30s bleed-out, squad wipe check & teammate revive
    const ds = downedStateRef.current;
    if (isCoop4 && !nachtGameOverRef.current) {
      if (ds.downed) {
        ds.bleedTimer = Math.max(0, ds.bleedTimer - dt);
        c.hurtFlash = Math.max(c.hurtFlash, 0.22 + 0.16 * Math.sin(now * 0.008));
        if (ds.bleedTimer <= 0) {
          ds.downed = false;
          ds.dead = true;
          showWhisper('BLED OUT // SPECTATING UNTIL NEXT ROUND', 3200, 'CRITICAL');
        }
      }
      if (ds.downed || ds.dead) {
        const remotes = Array.from(remoteCoopPlayersRef.current.values());
        const anyStanding = remotes.some((rp) => !rp.downed && !rp.dead);
        if (!anyStanding) {
          ns4.wavePhase = 'GAME_OVER';
          if (ns4.round > ns4.bestRound) ns4.bestRound = ns4.round;
          saveNachtBestRound(ns4.bestRound);
          nachtGameOverRef.current = true;
          nachtStatsOpenRef.current = false;
          setNachtStatsOpen(false);
          setNachtGameOver({
            round: ns4.round,
            kills: ns4.kills,
            headshots: ns4.headshots,
            barriersRepaired: ns4.barriersRepaired,
            bestRound: ns4.bestRound,
            totalPointsEarned: ns4.totalPointsEarned,
          });
          try { ChiptuneAudio.playNachtGameOver?.(); } catch {}
        }
      } else {
        const myFloor = cam.x < 32 ? 1 : 2;
        let nearDown: { id: string; name: string } | null = null;
        let nearD = 2.15;
        for (const rp of remoteCoopPlayersRef.current.values()) {
          if (!rp.downed || rp.dead) continue;
          if ((rp.x < 32 ? 1 : 2) !== myFloor) continue;
          const d = Math.hypot(rp.x - cam.x, rp.y - cam.y);
          if (d < nearD) {
            nearD = d;
            nearDown = { id: rp.id, name: rp.name };
          }
        }
        if (nearDown) {
          ds.reviveTargetId = nearDown.id;
          ds.reviveTargetName = nearDown.name;
          if (reviveKeyHeldRef.current) {
            ds.reviveProgress = Math.min(1, ds.reviveProgress + dt / 3.0);
            if (ds.reviveProgress >= 1) {
              coopChannelRef.current?.send({
                type: 'broadcast',
                event: 'REVIVE_PLAYER',
                payload: { targetId: nearDown.id, reviverName: cCfg4!.playerName },
              });
              addNachtPoints(ns4, 100, 'REVIVE');
              try { ChiptuneAudio.playNachtPowerUp?.('MAX_AMMO'); } catch {}
              showWhisper(`REVIVED // ${nearDown.name} (+100 PTS)`, 2200, 'CRITICAL');
              ds.reviveProgress = 0;
              ds.reviveTargetId = null;
              ds.reviveTargetName = null;
            }
          } else {
            ds.reviveProgress = 0;
          }
        } else {
          ds.reviveTargetId = null;
          ds.reviveTargetName = null;
          ds.reviveProgress = 0;
        }
      }
    }

    if (reviveKeyHeldRef.current && !modalPausedRef.current && !ds.downed && !ds.dead && !nachtGameOverRef.current) {
      const barMatch = findNachtBarrierTarget(ns4, cam.x, cam.y, 0, 0, Infinity);
      if (barMatch) {
        barrierHoldTimerRef.current += dt;
        if (barrierHoldTimerRef.current >= 0.62) {
          barrierHoldTimerRef.current = 0;
          if (repairNachtBarrier(ns4, barMatch.target.barrierIdx, liveGeoRef.current, megaEnemiesRef.current)) {
            if (isClient4 && cCfg4) {
              sendCoopIntent({ type: 'REPAIR_BARRIER', barrierIdx: barMatch.target.barrierIdx, senderId: cCfg4.playerId });
            }
            simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
            try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          }
        }
      } else {
        barrierHoldTimerRef.current = 0;
      }
    } else {
      barrierHoldTimerRef.current = 0;
    }

    if (now - coopHudLastPushRef.current > 65) {
      coopHudLastPushRef.current = now;
      setCoopCombatHud({
        downed: ds.downed,
        dead: ds.dead,
        bleedTimer: ds.bleedTimer,
        reviveTargetName: ds.reviveTargetName,
        reviveProgress: ds.reviveProgress,
        grenades: grenadesRef.current.count,
        meleeSlash: meleeStateRef.current.slashFlash,
      });
    }
  }
}
