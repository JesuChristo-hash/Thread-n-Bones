import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { getWardStage, setWardStage } from '../../../data/megaLooks';
import { createMegaEnemyAiMap } from '../../../utils/megaCombat';
import type { FpsGame } from '../fpsGame';

/** A wave of antibodies round the core of Sector 05. */
export function spawnAntibodies(game: FpsGame, waveNum: 1 | 2) {
  const { camRef, liveGeoRef, megaEnemiesRef, megaEnemyAiRef, simRef } = game;

  const g = liveGeoRef.current.grid;
  for (let y = 15; y <= 17; y++) {
    if (g[y]) {
      g[y][5] = 0;
      g[y][26] = 0;
    }
  }
  simRef.current.lastAutomapLayer = '';
  const stamp = Date.now();
  const spawns: typeof megaEnemiesRef.current =
    waveNum === 1
      ? [
          { id: `s05-w1-a-${stamp}`, kind: 'SPECIMEN', x: 3.5, y: 16.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
          { id: `s05-w1-b-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 16.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.1 },
          { id: `s05-w1-c-${stamp}`, kind: 'SPECIMEN', x: 28.5, y: 15.2, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
        ]
      : [
          { id: `s05-w2-a-${stamp}`, kind: 'CONSTRUCT', x: 3.5, y: 15.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.4 },
          { id: `s05-w2-b-${stamp}`, kind: 'SPECIMEN', x: 3.5, y: 17.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.3 },
          { id: `s05-w2-c-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 15.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.1 },
          { id: `s05-w2-d-${stamp}`, kind: 'SPECIMEN', x: 28.5, y: 17.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.8 },
        ];
  megaEnemiesRef.current = [...megaEnemiesRef.current, ...spawns];
  const nextAi = createMegaEnemyAiMap(spawns);
  for (const k of Object.keys(nextAi)) {
    nextAi[k].aggroed = true;
    nextAi[k].lastSeenX = camRef.current.x;
    nextAi[k].lastSeenY = camRef.current.y;
    nextAi[k].memoryTimer = 35;
  }
  megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };
}

/** The siege of the Supra Firewall, one step. */
export function tickFirewallSiege(game: FpsGame, dt: number, aiFrozen: boolean) {
  const {
    camRef, layoutRef, liveGeoRef, megaCombatRef, megaEnemiesRef, megaEnemyAiRef, megaProjectilesRef,
    pushGvComm, s05SiegeRef, screenShakeRef, setS05HudState, showWhisper, simRef, spawnS05AntibodyWave,
    triggerBulkheadOrExit,
  } = game;

  if (layoutRef.current.id !== 'megastructure-05') return;
  const st = s05SiegeRef.current;
  const cam = camRef.current;
  const sim = simRef.current;
  const c = megaCombatRef.current;

  const core = megaEnemiesRef.current.find((e) => e.kind === 'FIREWALL_CORE');

  // Apply decaying radial knockback velocity from shockwave impact (wall-safe via sim.vel)
  if (st.pushTimer > 0) {
    st.pushTimer = Math.max(0, st.pushTimer - dt);
    const frac = st.pushTimer / 0.28;
    sim.velX += st.pushVx * frac * Math.min(1, dt * 16);
    sim.velY += st.pushVy * frac * Math.min(1, dt * 16);
  }

  // Delayed GV comm plays cleanly right after the first shockwave emits
  if (!st.gvIntroPlayed && st.gvIntroDelay >= 0) {
    st.gvIntroDelay -= dt;
    if (st.gvIntroDelay <= 0) {
      st.gvIntroPlayed = true;
      st.gvIntroDelay = -1;
      pushGvComm('GV // "It knows I\u2019m here too, its trying to Quarantine us. Get that Defense Core offline, quickly.."', 7200);
    }
  }

  // Start hydraulic lift of central 3x3 platform + Supra Firewall Core as player walks in
  if (!st.rising && !st.breached && cam.y <= 25.4) {
    st.rising = true;
    try {
      ChiptuneAudio.playStructuralShift?.(0, 0.72);
    } catch {}
  }

  if (st.rising && !st.riseLocked && !st.breached) {
    st.riseT = Math.min(1, st.riseT + dt / 1.75);
    const ease = st.riseT * st.riseT * (3 - 2 * st.riseT);
    const padH = -2.55 + ease * (0.35 - -2.55);
    const fh = liveGeoRef.current.floorH;
    if (fh) {
      for (let y = 15; y <= 17; y++) {
        for (let x = 15; x <= 17; x++) {
          if (fh[y]) fh[y][x] = padH;
        }
      }
    }
    if (core) {
      core.flinch = Math.max(core.flinch ?? 0, 0.14);
    }
    if (st.riseT >= 1) {
      st.riseLocked = true;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
    }
  }

  // Keep player physically outside the central Supra Firewall Core until collapse drops it
  const coreSolid = Boolean(core && core.state !== 'DEAD' && !st.breached && (!st.destroying || st.destroyT < 0.72));
  if (coreSolid && core) {
    const dx = cam.x - core.x;
    const dy = cam.y - core.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.15 && dist > 1e-4) {
      cam.x = core.x + (dx / dist) * 1.15;
      cam.y = core.y + (dy / dist) * 1.15;
    }
  }

  // Keep core invulnerable until its first shockwave discharges
  if (core && !st.destroying && !st.breached) {
    const preFirstWave = !st.firstWaveEmitted;
    core.invulnerable = preFirstWave;
    if (preFirstWave && core.hp < core.maxHp) {
      core.hp = core.maxHp;
    }
  }

  // Stepping onto main ward floor slams entry bulkhead shut & initiates Port 443 quarantine
  if (!st.lockedIn && cam.y <= 23.2) {
    st.lockedIn = true;
    st.stage = 1;
    const g = liveGeoRef.current.grid;
    for (let x = 15; x <= 17; x++) {
      if (g[24]) g[24][x] = 1;
    }
    sim.lastAutomapLayer = '';
    st.alarmTimer = 2.0;
    st.shockCd = 0.85;
    showWhisper('HOST CONTAMINATED // ISOLATING OUTBOUND PORT 443', 4200, 'CRITICAL');
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      (ChiptuneAudio as any).playShieldLow?.();
    } catch {}
  }

  // Once core is destroyed, let the player fall into the open central shaft briefly before Sector 06 loads
  if (st.breached) {
    setWardStage(layoutRef.current, 'SPENT');
    if (
      !st.hatchTriggered &&
      !sim.exited &&
      Math.abs(cam.x - 16.5) < 2.2 &&
      Math.abs(cam.y - 16.5) < 2.2 &&
      (cam.eyeZ ?? 0.5) <= -1.95
    ) {
      st.hatchTriggered = true;
      triggerBulkheadOrExit({
        id: 'bh-05-hatch',
        x: 16,
        y: 18,
        wallX: 16,
        wallY: 16,
        label: 'CENTRAL FLOOR HATCH // SECTOR 06 DESCENT',
        role: 'DESCENT_B',
        targetDepth: 6,
      });
    }
    return;
  }

  if (!st.lockedIn || !core) return;

  if (!aiFrozen) {
    st.alarmTimer -= dt;
    if (st.alarmTimer <= 0) {
      st.alarmTimer = 3.2;
      try {
        (ChiptuneAudio as any).playShieldLow?.();
      } catch {}
    }
  }

  // Active expanding shockwave front check (damages & pushes player if in line-of-sight)
  if (st.waveActive && !aiFrozen) {
    const waveSpeed = 10.5;
    st.waveRadius += waveSpeed * dt;
    if (!st.waveHitPlayer) {
      const dx = cam.x - core.x;
      const dy = cam.y - core.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dist - st.waveRadius) <= 0.72) {
        // Check cover-pillar LOS from core to player
        const g = liveGeoRef.current.grid;
        let blocked = false;
        const steps = Math.max(4, Math.ceil(dist * 3.5));
        for (let s = 1; s < steps; s++) {
          const frac = s / steps;
          const rx = core.x + dx * frac;
          const ry = core.y + dy * frac;
          const tile = g[Math.floor(ry)]?.[Math.floor(rx)] ?? 1;
          if (tile !== 0 && tile !== 3) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          st.waveHitPlayer = true;
          const dmg = st.stage >= 3 ? 36 : 30;
          const prevShield = c.shield;
          const prevHp = c.hp;
          const absorb = Math.min(c.shield, dmg);
          c.shield = Math.max(0, c.shield - absorb);
          const overflow = dmg - absorb;
          if (overflow > 0) c.hp = Math.max(0, c.hp - overflow);
          c.hpRegenDelay = 4.2;
          c.hpRegenerating = false;
          c.hurtFlash = Math.max(c.hurtFlash, overflow > 0 ? 0.92 : 0.65);
          c.hurtDirAngle = Math.atan2(core.y - cam.y, core.x - cam.x);
          c.hurtDirTimer = 1.0;

          const invD = dist > 0.01 ? 1 / dist : 1;
          const nx = dist > 0.01 ? dx * invD : 0;
          const ny = dist > 0.01 ? dy * invD : 1;
          sim.velX += nx * 9.5;
          sim.velY += ny * 9.5;
          sim.velZ = Math.max(sim.velZ, 2.35);
          st.pushVx = nx * 14.0;
          st.pushVy = ny * 14.0;
          st.pushTimer = 0.28;
          cam.landingRecoil = Math.max(cam.landingRecoil ?? 0, 0.72);
          try {
            ChiptuneAudio.playPlayerHurt?.();
            if ((prevShield > 0 && c.shield <= 0) || (c.hp > 0 && c.hp <= 35 && prevHp > 35)) {
              (ChiptuneAudio as any).playShieldLow?.();
            }
          } catch {}
        }
      }
    }
    if (st.waveRadius >= 15.0) {
      st.waveActive = false;
    }
  }

  // Shockwave charge & pulse cadence (ONLY while platform is locked in and shield is NOT active)
  if (!aiFrozen && st.riseLocked && !st.shielded) {
    if (st.shockCharge > 0) {
      st.shockCharge += dt / (st.stage >= 3 ? 0.55 : 0.75);
      core.state = 'TELEGRAPH';
      core.telegraphCharge = Math.min(1, st.shockCharge);
      if (st.shockCharge >= 1) {
        st.shockCharge = 0;
        core.state = 'ALERT';
        core.telegraphCharge = 0;
        core.flinch = 0.85;
        st.shockCd = st.stage >= 3 ? 1.85 : 4.0;
        st.waveActive = true;
        st.waveRadius = 0.9;
        st.waveHitPlayer = false;

        // Emit 28 radial shockwave ring sprites that clip cleanly against cover pillars
        const ringCount = 28;
        const waveSpeed = 10.5;
        const stamp = Date.now();
        const ringProjs: typeof megaProjectilesRef.current = [];
        for (let i = 0; i < ringCount; i++) {
          const ang = (i / ringCount) * Math.PI * 2;
          const ux = Math.cos(ang);
          const uy = Math.sin(ang);
          ringProjs.push({
            id: `fw-wave-${stamp}-${i}`,
            owner: 'SPARK',
            kind: 'FIREWALL_WAVE',
            x: core.x + ux * 0.95,
            y: core.y + uy * 0.95,
            z: 0.56,
            vx: ux * waveSpeed,
            vy: uy * waveSpeed,
            vz: 0,
            life: 1.35,
          });
        }
        megaProjectilesRef.current = [...megaProjectilesRef.current, ...ringProjs];
        try {
          ChiptuneAudio.playStructuralShift?.(0, 0.85);
          ChiptuneAudio.playBulkheadClunk?.();
        } catch {}

        if (!st.firstWaveEmitted) {
          st.firstWaveEmitted = true;
          core.invulnerable = false;
          st.gvIntroDelay = 0.45;
        }
      }
    } else {
      core.state = 'ALERT';
      core.telegraphCharge = 0;
      st.shockCd -= dt;
      if (st.shockCd <= 0) {
        st.shockCharge = 0.01;
        try {
          (ChiptuneAudio as any).playShieldLow?.();
        } catch {}
      }
    }
  } else if (st.shielded) {
    st.shockCharge = 0;
    st.shockCd = 1.6;
    core.state = 'ALERT';
    core.telegraphCharge = 0;
  }

  const stage2Hp = Math.round((core.maxHp * 2) / 3);
  const stage3Hp = Math.round(core.maxHp / 3);

  if (st.stage === 1 && core.hp <= stage2Hp && core.hp > 0) {
    core.hp = stage2Hp;
    st.stage = 2;
    st.shielded = true;
    core.shielded = true;
    st.shockCharge = 0;
    core.state = 'ALERT';
    core.telegraphCharge = 0;
    spawnS05AntibodyWave(1);
    showWhisper('SUPRA FIREWALL 66% // HARD SHIELD ENGAGED -- PURGE ANTIBODIES', 3600, 'CRITICAL');
    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
  }

  if (st.stage === 2 && core.hp <= stage3Hp && core.hp > 0) {
    core.hp = stage3Hp;
    st.stage = 3;
    st.shielded = true;
    core.shielded = true;
    st.shockCharge = 0;
    core.state = 'ALERT';
    core.telegraphCharge = 0;
    screenShakeRef.current = { timer: 0.45, duration: 0.45, intensity: 11 };
    spawnS05AntibodyWave(2);
    showWhisper('SUPRA FIREWALL 33% // HARD SHIELD ENGAGED -- PURGE ANTIBODIES', 3600, 'CRITICAL');
    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
  }

  // The ward gives way with its core: amber at two thirds, red at one, and coming apart at the last sixth
  setWardStage(layoutRef.current, getWardStage(st.stage, core.hp / core.maxHp));

  const addsLeft = megaEnemiesRef.current.filter(
    (e) => e.kind !== 'FIREWALL_CORE' && e.state !== 'DEAD'
  ).length;

  if (st.shielded && addsLeft === 0) {
    st.shielded = false;
    core.shielded = false;
    st.shockCd = st.stage >= 3 ? 0.9 : 1.4;
    if (st.stage >= 3) {
      st.endlessCd = 2.6;
      showWhisper('SHIELD DOWN // ANTIBODIES WILL NOT STOP -- DESTROY THE CORE', 4000, 'CRITICAL');
    } else {
      showWhisper('ANTIBODIES PURGED // FIREWALL SHIELD DROPPED', 2800);
    }
    try { ChiptuneAudio.playStructuralShift?.(0, 0.55); } catch {}
  }

  if (!aiFrozen && st.stage >= 3 && !st.shielded && !st.destroying && !st.breached && core.hp > 0) {
    st.endlessCd -= dt;
    if (addsLeft <= 1) {
      st.endlessCd = Math.min(st.endlessCd, 2.8);
    }
    if (st.endlessCd <= 0) {
      if (addsLeft < 5) {
        const g5 = liveGeoRef.current.grid;
        for (let y = 15; y <= 17; y++) {
          if (g5[y]) {
            g5[y][5] = 0;
            g5[y][26] = 0;
          }
        }
        st.endlessSerial += 1;
        const seq = st.endlessSerial;
        const useWest = seq % 2 === 1;
        const spawnX = useWest ? 3.5 : 28.5;
        const stamp = Date.now();
        const endlessSpawns: typeof megaEnemiesRef.current = [
          {
            id: `s05-end-${seq}-a-${stamp}`,
            kind: 'SPECIMEN',
            x: spawnX,
            y: 15.5,
            hp: 4,
            maxHp: 4,
            state: 'ALERT',
            hurtFlash: 0,
            flinch: 0,
            telegraphCharge: 0,
            animPhase: (seq * 0.7) % (Math.PI * 2),
          },
          {
            id: `s05-end-${seq}-b-${stamp}`,
            kind: 'CONSTRUCT',
            x: spawnX,
            y: 17.5,
            hp: 5,
            maxHp: 5,
            state: 'ALERT',
            hurtFlash: 0,
            flinch: 0,
            telegraphCharge: 0,
            hoverOffset: 0.32,
            deathDropZ: 0,
            animPhase: (seq * 1.3 + 0.5) % (Math.PI * 2),
          },
        ];
        megaEnemiesRef.current = [...megaEnemiesRef.current, ...endlessSpawns];
        const endAi = createMegaEnemyAiMap(endlessSpawns);
        for (const k of Object.keys(endAi)) {
          endAi[k].aggroed = true;
          endAi[k].lastSeenX = cam.x;
          endAi[k].lastSeenY = cam.y;
          endAi[k].memoryTimer = 45;
        }
        megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...endAi };
        st.endlessCd = 6.2;
      } else {
        st.endlessCd = 1.5;
      }
    }
  }

  // Trigger 1.85s meltdown & collapse animation when core reaches 0 HP
  if ((core.hp <= 0 || st.destroying) && !st.breached) {
    if (!st.destroying) {
      st.destroying = true;
      st.destroyT = 0;
      st.destroySparkCd = 0;
      st.destroyBlastDone = false;
      st.shielded = false;
      st.waveActive = false;
      st.shockCharge = 0;
      core.hp = 0;
      core.shielded = false;
      core.invulnerable = true;
      core.state = 'ALERT';
      core.telegraphCharge = 0;
      core.destroyProgress = 0;
      showWhisper('SUPRA FIREWALL // CRITICAL CONTAINMENT FAILURE', 2200, 'CRITICAL');
      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.95);
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
    }

    if (!aiFrozen) {
      st.destroyT = Math.min(1, st.destroyT + dt / 1.85);
      core.destroyProgress = st.destroyT;

      // Escalating meltdown arc bursts across the core chassis
      st.destroySparkCd -= dt;
      if (st.destroyT < 0.74 && st.destroySparkCd <= 0) {
        st.destroySparkCd = 0.095;
        const stamp = Date.now();
        const bursts: typeof megaProjectilesRef.current = [];
        for (let i = 0; i < 3; i++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.25 + Math.random() * 0.72;
          bursts.push({
            id: `fw-melt-${stamp}-${i}-${Math.random()}`,
            owner: 'SPARK',
            kind: 'SPARK',
            x: core.x + Math.cos(ang) * rad,
            y: core.y + Math.sin(ang) * rad,
            z: 0.45 + Math.random() * 1.95,
            vx: 0,
            vy: 0,
            vz: 0,
            life: 0.18 + Math.random() * 0.08,
          });
        }
        megaProjectilesRef.current = [...megaProjectilesRef.current, ...bursts];
        if (Math.random() < 0.55) {
          try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
        }
      }

      // Subtle platform shudder during meltdown, then rapid drop into shaft during collapse
      const fh = liveGeoRef.current.floorH;
      if (fh) {
        let padH = 0.35;
        if (st.destroyT < 0.72) {
          const p = st.destroyT / 0.72;
          padH = 0.35 - p * 0.28 + Math.sin(st.destroyT * 75) * 0.03;
        } else {
          const cFrac = (st.destroyT - 0.72) / 0.28;
          padH = 0.07 - cFrac * cFrac * 9.57;
        }
        for (let y = 15; y <= 17; y++) {
          for (let x = 15; x <= 17; x++) {
            if (fh[y]) fh[y][x] = padH;
          }
        }
      }

      // Final collapse detonation burst at 72%
      if (!st.destroyBlastDone && st.destroyT >= 0.72) {
        st.destroyBlastDone = true;
        cam.landingRecoil = Math.max(cam.landingRecoil ?? 0, 0.72);
        for (const en of megaEnemiesRef.current) {
          if (en.kind !== 'FIREWALL_CORE' && en.state !== 'DEAD') {
            en.hp = 0;
            en.state = 'DEAD';
            en.hurtFlash = 1.0;
          }
        }
        const stamp = Date.now();
        const blastRing: typeof megaProjectilesRef.current = [];
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          const ux = Math.cos(ang);
          const uy = Math.sin(ang);
          blastRing.push({
            id: `fw-blast-${stamp}-${i}`,
            owner: 'SPARK',
            kind: 'FIREWALL_WAVE',
            x: core.x + ux * 0.75,
            y: core.y + uy * 0.75,
            z: 0.75 + (i % 3) * 0.32,
            vx: ux * 13.5,
            vy: uy * 13.5,
            vz: 0,
            life: 0.42,
          });
        }
        megaProjectilesRef.current = [...megaProjectilesRef.current, ...blastRing];
        try {
          ChiptuneAudio.playEnemyHit?.(true);
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playStructuralShift?.(0, 1.0);
        } catch {}
      }

      // Animation complete -> finalize breach, drop hatch fully, flash local time + Port 443 open
      if (st.destroyT >= 1) {
        st.destroying = false;
        st.breached = true;
        core.state = 'DEAD';
        megaEnemiesRef.current = megaEnemiesRef.current.filter((e) => e.kind !== 'FIREWALL_CORE');
        const fhDone = liveGeoRef.current.floorH;
        if (fhDone) {
          for (let y = 15; y <= 17; y++) {
            for (let x = 15; x <= 17; x++) {
              if (fhDone[y]) fhDone[y][x] = -9.5;
            }
          }
        }
        liveGeoRef.current.bulkheads = [];
        sim.lastAutomapLayer = '';
        const localTime = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const breachText = `OUTBOUND PORT 443 // CONNECTION OPEN [${localTime}] -- DROP THROUGH CENTER HATCH`;
        setS05HudState({
          banner: breachText,
          tone: 'BREACH',
          coreHp: 0,
          coreMaxHp: core.maxHp,
          shielded: false,
          invulnerable: false,
          destroying: false,
          addsLeft: 0,
        });
        showWhisper(breachText, 5200);
        pushGvComm("GV // \"Good. Keep going. We're past the outer wall now.\"", 7200);
        try {
          ChiptuneAudio.playWeaponEquip?.();
        } catch {}
        return;
      }
    }

    const dKey = `DESTROY:${Math.floor(st.destroyT * 10)}`;
    if (dKey !== st.lastHudKey) {
      st.lastHudKey = dKey;
      setS05HudState({
        banner: 'SUPRA FIREWALL // CORE MELTDOWN IN PROGRESS',
        tone: 'LOCKDOWN',
        coreHp: 0,
        coreMaxHp: core.maxHp,
        shielded: false,
        invulnerable: true,
        destroying: true,
        addsLeft: 0,
      });
    }
    return;
  }

  const isInvuln = Boolean(core.invulnerable);
  const hudKey = `${core.hp}:${st.stage}:${st.shielded ? 1 : 0}:${isInvuln ? 1 : 0}:${addsLeft}`;
  if (hudKey !== st.lastHudKey) {
    st.lastHudKey = hudKey;
    setS05HudState({
      banner: st.shielded
        ? `HOST CONTAMINATED // PORT 443 LOCKDOWN -- SHIELD ACTIVE (${addsLeft} ANTIBODIES)`
        : isInvuln
          ? 'HOST CONTAMINATED // SUPRA FIREWALL INITIALIZING'
          : st.stage >= 3
            ? 'HOST CONTAMINATED // CORE OVERDRIVE'
            : 'HOST CONTAMINATED // ISOLATING OUTBOUND PORT 443',
      tone: 'LOCKDOWN',
      coreHp: core.hp,
      coreMaxHp: core.maxHp,
      shielded: st.shielded,
      invulnerable: isInvuln,
      destroying: false,
      addsLeft,
    });
  }
}
