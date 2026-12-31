import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import { createMegaEnemyAiMap } from '../../../utils/megaCombat';
import { writeMegaStoryState } from '../../../utils/megastructureLock';
import type { FpsGame, FpsSim, MegaCombat, S08Vault } from '../fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer, type LiveGeoState } from '../fpsGeo';

/** The white room gives way to the vault. */
export function breachLoopback(game: FpsGame) {
  const {
    camRef, interactTargetRef, layoutRef, liveGeoRef, megaEnemiesRef, megaEnemyAiRef, megaStoryRef,
    pushGvComm, s08BreachTimerRef, s08BreachedRef, s08PendingBreachRef, setActiveTerminal,
    setInteractTarget, setS08Breached, showWhisper, simRef, triggerSecurityEvent, wantResumeLockRef,
  } = game;

  if (s08BreachedRef.current || layoutRef.current.id !== 'megastructure-08') return;
  if (s08BreachTimerRef.current) {
    window.clearTimeout(s08BreachTimerRef.current);
    s08BreachTimerRef.current = null;
  }
  s08PendingBreachRef.current = false;
  s08BreachedRef.current = true;
  setS08Breached(true);
  setActiveTerminal(null);
  wantResumeLockRef.current = true;

  if (layoutRef.current.megaLayers?.['08-B']) {
    const breachGeo = buildLiveGeoForLayer(layoutRef.current, '08-B');
    if (!megaStoryRef.current.s06BreachLogDecoded && breachGeo.grid[38]) {
      breachGeo.grid[38][5] = 12;
    }
    liveGeoRef.current = breachGeo;
    simRef.current.shiftStates = breachGeo.shiftStates;
    simRef.current.lastAutomapLayer = '';
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    interactTargetRef.current = null;
    setInteractTarget(null);
  }

  const stamp = Date.now();
  const ambush: typeof megaEnemiesRef.current = [
    { id: `s08-amb-sp1-${stamp}`, kind: 'SPECIMEN', x: 14.5, y: 18.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
    { id: `s08-amb-sp2-${stamp}`, kind: 'SPECIMEN', x: 14.5, y: 26.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.1 },
    { id: `s08-amb-sp3-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 18.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
    { id: `s08-amb-sp4-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 26.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.7 },
    { id: `s08-amb-co1-${stamp}`, kind: 'CONSTRUCT', x: 13.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.6 },
    { id: `s08-amb-co2-${stamp}`, kind: 'CONSTRUCT', x: 31.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.8 },
  ];
  megaEnemiesRef.current = ambush;
  const nextAi = createMegaEnemyAiMap(ambush);
  for (const k of Object.keys(nextAi)) {
    nextAi[k].aggroed = true;
    nextAi[k].lastSeenX = camRef.current.x;
    nextAi[k].lastSeenY = camRef.current.y;
    nextAi[k].memoryTimer = 60;
  }
  megaEnemyAiRef.current = nextAi;

  pushGvComm('GV // "Loopback. It\'s a cage. Tear it open."', 7600);
  triggerSecurityEvent(
    'RED',
    'LOOPBACK TRAP // 127.0.0.1',
    'FALSE WALLS SHEARED // OVERLOAD ALL 3 WING ANCHORS (W / E / S) TO BREAK THE CAGE',
    15,
    0.95
  );
  showWhisper('CONTAINMENT VAULT EXPOSED // OVERLOAD 3 SANDBOX ANCHORS (WEST / EAST / SOUTH)', 4600, 'CRITICAL');
  try {
    ChiptuneAudio.playStructuralShift?.(0, 1.0);
    ChiptuneAudio.playBulkheadClunk?.();
  } catch {}
}

interface HoldAnchorFrame {
  activeGeo: LiveGeoState;
  aiFrozen: boolean;
  cam: FpsCameraState;
  dt: number;
  sim: FpsSim;
  v8: S08Vault;
}

/** An anchor being overloaded, and who comes to stop it. */
export function holdAnchor(game: FpsGame, frame: HoldAnchorFrame) {
  const {
    S08_ANCHOR_CALIBRATION_SEC, megaCombatRef, megaEnemiesRef, megaEnemyAiRef, megaStoryRef, pushGvComm,
    s08AnchorKilledRef, setMegaStory, setS08AnchorKilled, showWhisper, stalkerEnabledRef, stalkerRef,
    triggerSecurityEvent,
  } = game;
  const { activeGeo, aiFrozen, cam, dt, sim, v8 } = frame;

  if (v8.activeWing !== null) {
    const w = v8.activeWing;
    const ax = w === 'W' ? 3.5 : w === 'E' ? 40.5 : 22.5;
    const ay = w === 'S' ? 40.5 : 22.5;
    const distToAnchor = Math.hypot(cam.x - ax, cam.y - ay);
    const inBay = distToAnchor <= 9.2;
    v8.overloadPaused = !inBay;
    if (inBay) {
      v8.overloadProgress = Math.min(S08_ANCHOR_CALIBRATION_SEC, v8.overloadProgress + dt);
    }

    if (
      !aiFrozen &&
      !v8.midWaveSpawned &&
      v8.overloadProgress >= S08_ANCHOR_CALIBRATION_SEC * 0.5
    ) {
      v8.midWaveSpawned = true;
      const midStamp = Date.now();
      const midSpawns: typeof megaEnemiesRef.current =
        w === 'W'
          ? [
              { id: `s08-w-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 12.5, y: 22.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
              { id: `s08-w-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 14.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.5 },
            ]
          : w === 'E'
            ? [
                { id: `s08-e-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 32.5, y: 22.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.5 },
                { id: `s08-e-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 29.5, y: 25.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.6 },
              ]
            : [
                { id: `s08-s-mid-sp-${midStamp}`, kind: 'SPECIMEN', x: 22.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.6 },
                { id: `s08-s-mid-co-${midStamp}`, kind: 'CONSTRUCT', x: 19.5, y: 30.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.7 },
              ];
      megaEnemiesRef.current = [...megaEnemiesRef.current, ...midSpawns];
      const midAi = createMegaEnemyAiMap(midSpawns);
      for (const k of Object.keys(midAi)) {
        midAi[k].aggroed = true;
        midAi[k].lastSeenX = cam.x;
        midAi[k].lastSeenY = cam.y;
        midAi[k].memoryTimer = 60;
      }
      megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...midAi };
      showWhisper('WING REINFORCEMENTS INBOUND // HOLD CALIBRATION BAY', 3000, 'CRITICAL');
    }

    if (v8.overloadProgress >= S08_ANCHOR_CALIBRATION_SEC) {
      v8.killed[w] = true;
      v8.killedCount =
        (v8.killed.W ? 1 : 0) + (v8.killed.E ? 1 : 0) + (v8.killed.S ? 1 : 0);
      v8.activeWing = null;
      v8.overloadProgress = 0;
      v8.overloadPaused = false;
      v8.midWaveSpawned = false;

      // Flip anchor console tile to green/severed
      if (w === 'W' && activeGeo.grid[22]) activeGeo.grid[22][3] = 14;
      if (w === 'E' && activeGeo.grid[22]) activeGeo.grid[22][40] = 14;
      if (w === 'S' && activeGeo.grid[40]) activeGeo.grid[40][22] = 14;
      sim.lastAutomapLayer = '';
      sim.lastPromptKey = PROMPT_KEY_DIRTY;

      const wingLabel = w === 'W' ? 'WEST' : w === 'E' ? 'EAST' : 'SOUTH';
      const stamp = Date.now();

      if (v8.killedCount === 1) {
        // Anchor 1 Down: Shedding the Mask -> SW & SE Overlook Constructs deploy
        const esc1: typeof megaEnemiesRef.current = [
          { id: `s08-esc1-co1-${stamp}`, kind: 'CONSTRUCT', x: 13.5, y: 33.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.3 },
          { id: `s08-esc1-co2-${stamp}`, kind: 'CONSTRUCT', x: 31.5, y: 33.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.9 },
        ];
        megaEnemiesRef.current = [...megaEnemiesRef.current, ...esc1];
        const ai1 = createMegaEnemyAiMap(esc1);
        for (const k of Object.keys(ai1)) {
          ai1[k].aggroed = true;
          ai1[k].lastSeenX = cam.x;
          ai1[k].lastSeenY = cam.y;
          ai1[k].memoryTimer = 60;
        }
        megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...ai1 };
        triggerSecurityEvent(
          'YELLOW',
          `${wingLabel} ANCHOR SEVERED (1/3)`,
          'LIGHTING GRID FAILING // OVERLOOK CONSTRUCTS DEPLOYED',
          13,
          0.85
        );
        pushGvComm('GV // "One anchor down. Lighting grid\'s dying — push the next wing."', 6800);
      } else if (v8.killedCount === 2) {
        // Anchor 2 Down: Immune Panic -> Drop physical Surveyor into the vault
        v8.surveyorDropped = true;
        const svX = cam.y < 16 ? 22.5 : 22.5;
        const svY = cam.y < 16 ? 30.5 : 13.5;
        v8.surveyorStepX = svX;
        v8.surveyorStepY = svY;
        v8.surveyorNextBfsAt = 0;
        v8.surveyorContactCd = 0;
        v8.surveyorRecoilPause = 0;
        if (stalkerEnabledRef.current && stalkerRef.current) {
          stalkerRef.current.active = true;
          stalkerRef.current.x = svX;
          stalkerRef.current.y = svY;
          stalkerRef.current.phase = 'CHASE';
          stalkerRef.current.alertMode = 'CHASE';
          stalkerRef.current.agitation = 1.0;
          stalkerRef.current.stareTimer = 0.8;
          stalkerRef.current.dirX = 0;
          stalkerRef.current.dirY = 1;
          megaCombatRef.current.stalkerStunTimer = 0;
          megaCombatRef.current.stalkerStunImmuneTimer = 0;
        }
        triggerSecurityEvent(
          'RED',
          `${wingLabel} ANCHOR SEVERED (2/3)`,
          'IMMUNE PANIC // SURVEYOR DEPLOYED INTO CONTAINMENT VAULT',
          16,
          1.0
        );
        showWhisper('SURVEYOR IN THE CHAMBER // BREAK THE FINAL ANCHOR', 4400, 'CRITICAL');
        pushGvComm('GV // "Surveyor in the chamber. Two down — break the last anchor."', 7200);
        try { ChiptuneAudio.playStalkerStare?.(1.0); } catch {}
      } else if (v8.killedCount >= 3) {
        // Anchor 3 Down: Cage Collapse -> Unlock Bulkhead 08-B & final causeway guard + endless waves
        s08AnchorKilledRef.current = true;
        setS08AnchorKilled(true);
        v8.endlessCd = 4.2;
        const nextStoryDone = writeMegaStoryState({
          relaysUnlocked: { 'sandbox-anchor-08': true },
        });
        megaStoryRef.current = nextStoryDone;
        setMegaStory(nextStoryDone);

        const esc3: typeof megaEnemiesRef.current = [
          { id: `s08-esc3-sp1-${stamp}`, kind: 'SPECIMEN', x: 20.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
          { id: `s08-esc3-sp2-${stamp}`, kind: 'SPECIMEN', x: 24.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.8 },
        ];
        megaEnemiesRef.current = [...megaEnemiesRef.current, ...esc3];
        const ai3 = createMegaEnemyAiMap(esc3);
        for (const k of Object.keys(ai3)) {
          ai3[k].aggroed = true;
          ai3[k].lastSeenX = cam.x;
          ai3[k].lastSeenY = cam.y;
          ai3[k].memoryTimer = 60;
        }
        megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...ai3 };

        triggerSecurityEvent(
          'GREEN',
          'LOOPBACK CAGE COLLAPSED (3/3)',
          '127.0.0.1 REDIRECT DEAD // ENDLESS HOSTILES CONVERGING — PUSH NORTH TO BULKHEAD 08-B',
          16,
          0.95
        );
        showWhisper('LOOPBACK DEAD // ENDLESS HOSTILES CONVERGING — PUSH NORTH TO BULKHEAD 08-B', 4800, 'CRITICAL');
        pushGvComm('GV // "Loopback\'s dead. North causeway is real — get to the bulkhead."', 7600);
      }

      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.95);
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
    }
  }
}

interface TickVaultFrame {
  activeGeo: LiveGeoState;
  aiFrozen: boolean;
  c: MegaCombat;
  cam: FpsCameraState;
  dt: number;
  sim: FpsSim;
}

/** The vault behind the white room. */
export function tickVault(game: FpsGame, frame: TickVaultFrame) {
  const {
    S08_ANCHOR_CALIBRATION_SEC, layout, megaEnemiesRef, megaEnemyAiRef, pushGvComm, s08BreachedRef,
    s08VaultRef, setS08HudState, showWhisper, stalkerRef, triggerSecurityEvent,
  } = game;
  const { activeGeo, aiFrozen, c, cam, dt, sim } = frame;

  if (layout.id === 'megastructure-08' && s08BreachedRef.current) {
    const v8 = s08VaultRef.current;
    if (v8.loopbackCd > 0) v8.loopbackCd = Math.max(0, v8.loopbackCd - dt);

    // Live 127.0.0.1 loopback redirect when attempting North causeway early
    if (
      v8.killedCount < 3 &&
      v8.loopbackCd <= 0 &&
      cam.y < 10.2 &&
      cam.x >= 19.2 &&
      cam.x <= 25.8
    ) {
      v8.loopbackCd = 1.65;
      v8.loopbackHits += 1;
      cam.x = 22.5;
      cam.y = 24.4;
      cam.angle = -Math.PI / 2;
      cam.eyeZ = (activeGeo.floorH?.[24]?.[22] ?? 0) + 0.5;
      sim.velX = 0;
      sim.velY = 0;
      sim.velZ = 0;
      sim.lastSafeX = cam.x;
      sim.lastSafeY = cam.y;
      sim.lastSafeZ = cam.eyeZ;
      c.hurtFlash = Math.max(c.hurtFlash, 0.72);
      if (stalkerRef.current) {
        stalkerRef.current.blackoutAlpha = Math.max(stalkerRef.current.blackoutAlpha, 0.55);
      }
      triggerSecurityEvent(
        'RED',
        '127.0.0.1 // LOOPBACK REDIRECT',
        `ROUTE LOCKED TO ORIGIN // ${3 - v8.killedCount} ANCHOR${3 - v8.killedCount === 1 ? '' : 'S'} STILL HOLDING CAGE`,
        12,
        0.85
      );
      showWhisper('127.0.0.1 // LOOPBACK REDIRECT — DESTROY ALL 3 WING ANCHORS', 3400, 'CRITICAL');
      if (v8.loopbackHits === 1) {
        pushGvComm('GV // "Loopback caught you. Kill all three anchors first."', 6400);
      }
      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.95);
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
    }

    // Active Wing Anchor 18.0s Overload Holdout
    holdAnchor(game, { activeGeo, aiFrozen, cam, dt, sim, v8 });

    // Endless pursuing waves once all 3 wing breakers are calibrated
    if (v8.killedCount >= 3 && !aiFrozen) {
      v8.endlessCd -= dt;
      if (v8.endlessCd <= 0) {
        const alive8 = megaEnemiesRef.current.filter(
          (e) => e.state !== 'DEAD' && e.hp > 0
        ).length;
        if (alive8 < 6) {
          const groundPts: Array<{ x: number; y: number }> = [
            { x: 11.5, y: 19.5 },
            { x: 11.5, y: 25.5 },
            { x: 32.5, y: 19.5 },
            { x: 32.5, y: 25.5 },
            { x: 19.5, y: 33.5 },
            { x: 25.5, y: 33.5 },
            { x: 20.5, y: 12.5 },
            { x: 24.5, y: 12.5 },
          ];
          const overlookPts: Array<{ x: number; y: number }> = [
            { x: 13.5, y: 10.5 },
            { x: 31.5, y: 10.5 },
            { x: 13.5, y: 33.5 },
            { x: 31.5, y: 33.5 },
          ];
          const pickFar = (pts: Array<{ x: number; y: number }>, idx: number) => {
            const far = pts.filter((pt) => Math.hypot(pt.x - cam.x, pt.y - cam.y) >= 6.5);
            const pool =
              far.length > 0
                ? far
                : [...pts].sort(
                    (a, b) =>
                      Math.hypot(b.x - cam.x, b.y - cam.y) -
                      Math.hypot(a.x - cam.x, a.y - cam.y)
                  );
            return pool[idx % pool.length];
          };

          v8.endlessSerial += 1;
          const seq = v8.endlessSerial;
          const stamp = Date.now();
          const g1 = pickFar(groundPts, seq);
          const endSpawns: typeof megaEnemiesRef.current = [
            {
              id: `s08-end-${seq}-a-${stamp}`,
              kind: 'SPECIMEN',
              x: g1.x,
              y: g1.y,
              hp: 4,
              maxHp: 4,
              state: 'ALERT',
              hurtFlash: 0,
              flinch: 0,
              telegraphCharge: 0,
              animPhase: (seq * 0.7) % (Math.PI * 2),
            },
          ];
          if (seq % 2 === 1) {
            const o1 = pickFar(overlookPts, seq);
            endSpawns.push({
              id: `s08-end-${seq}-b-${stamp}`,
              kind: 'CONSTRUCT',
              x: o1.x,
              y: o1.y,
              hp: 5,
              maxHp: 5,
              state: 'ALERT',
              hurtFlash: 0,
              flinch: 0,
              telegraphCharge: 0,
              hoverOffset: 0.36,
              deathDropZ: 0,
              animPhase: (seq * 1.4) % (Math.PI * 2),
            });
          } else {
            const g2 = pickFar(groundPts, seq + 3);
            endSpawns.push({
              id: `s08-end-${seq}-b-${stamp}`,
              kind: 'SPECIMEN',
              x: g2.x,
              y: g2.y,
              hp: 4,
              maxHp: 4,
              state: 'ALERT',
              hurtFlash: 0,
              flinch: 0,
              telegraphCharge: 0,
              animPhase: (seq * 1.4) % (Math.PI * 2),
            });
          }

          megaEnemiesRef.current = [...megaEnemiesRef.current, ...endSpawns];
          const endAi = createMegaEnemyAiMap(endSpawns);
          for (const k of Object.keys(endAi)) {
            endAi[k].aggroed = true;
            endAi[k].lastSeenX = cam.x;
            endAi[k].lastSeenY = cam.y;
            endAi[k].memoryTimer = 60;
          }
          megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...endAi };
          v8.endlessCd = 5.2;
        } else {
          v8.endlessCd = 1.6;
        }
      }
    }

    v8.hudTick += dt;
    if (v8.hudTick >= 0.12) {
      v8.hudTick = 0;
      setS08HudState({
        killedCount: v8.killedCount,
        killedW: v8.killed.W,
        killedE: v8.killed.E,
        killedS: v8.killed.S,
        activeWing: v8.activeWing,
        overloadPct: Math.min(100, Math.round((v8.overloadProgress / S08_ANCHOR_CALIBRATION_SEC) * 100)),
        overloadRemSec: v8.activeWing !== null ? Math.ceil(Math.max(0, S08_ANCHOR_CALIBRATION_SEC - v8.overloadProgress)) : 0,
        overloadPaused: v8.overloadPaused,
        surveyorActive: v8.surveyorDropped,
      });
    }
  }
}
