import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame } from '../fpsGame';
import { isGridWall } from '../fpsGeo';

interface SteerAloneFrame {
  cam: FpsCameraState;
  dt: number;
  forwardIn: number;
  isDeadNow: boolean;
  isDownedNow: boolean;
  strafeIn: number;
}

/** While the stealth page is up, somebody has to hold the wave off. */
export function steerAlone(game: FpsGame, frame: SteerAloneFrame) {
  const {
    combatRangeActionsRef, gamepadActionsRef, layout, liveGeoRef, megaEnemiesRef, megaWeaponRef,
    nachtGameOverRef, performNachtMeleeRef, remoteCoopPlayersRef, stealthBotRef, stealthModeRef,
  } = game;
  const { cam, dt, isDeadNow, isDownedNow } = frame;
  let { forwardIn, strafeIn } = frame;

  if (stealthModeRef.current) {
    forwardIn = 0;
    strafeIn = 0;
    if (layout.id === 'mega-nacht-test' && !isDeadNow && !nachtGameOverRef.current) {
      const gGrid = liveGeoRef.current.grid;
      const hasBotLos = (x0: number, y0: number, x1: number, y1: number) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(dist / 0.35));
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          if (isGridWall(gGrid, Math.floor(x0 + dx * t), Math.floor(y0 + dy * t), Boolean(layout.wrapAround))) {
            return false;
          }
        }
        return true;
      };

      const bot = stealthBotRef.current;
      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeDir = Math.random() < 0.5 ? -1 : 1;
        bot.strafeTimer = 1.1 + Math.random() * 1.1;
      }

      // Pick closest live enemy with LOS (fallback to closest nearby threat)
      let targetEn: (typeof megaEnemiesRef.current)[number] | null = null;
      let targetDist = Infinity;
      let targetHasLos = false;
      for (const en of megaEnemiesRef.current) {
        if (en.state === 'DEAD' || en.hp <= 0) continue;
        const d = Math.hypot(en.x - cam.x, en.y - cam.y);
        if (d > 16) continue;
        const los = hasBotLos(cam.x, cam.y, en.x, en.y);
        if (los && (!targetHasLos || d < targetDist)) {
          targetEn = en;
          targetDist = d;
          targetHasLos = true;
        } else if (!targetHasLos && d < targetDist && d < 9) {
          targetEn = en;
          targetDist = d;
        }
      }

      // Aim smoothly toward active threat and level pitch
      cam.pitch *= Math.max(0, 1 - dt * 6);
      if (targetEn) {
        const desiredAngle = Math.atan2(targetEn.y - cam.y, targetEn.x - cam.x);
        let diff = desiredAngle - cam.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 6.8 * dt;
        cam.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));

        const w = megaWeaponRef.current;
        if (!isDownedNow && targetDist < 2.15 && Math.abs(diff) < 0.55) {
          performNachtMeleeRef.current();
        } else if (targetHasLos && Math.abs(diff) < 0.24 && targetDist < 14) {
          if (w.charge < 1 && !w.overheated) {
            gamepadActionsRef.current.vent();
          } else {
            combatRangeActionsRef.current.fire();
          }
        }
      } else {
        const w = megaWeaponRef.current;
        if (!w.overheated && w.charge <= 2) {
          gamepadActionsRef.current.vent();
        }
      }

      // Movement: evade close threats, otherwise shadow nearest active human teammate
      if (!isDownedNow) {
        const fwdX = Math.cos(cam.angle);
        const fwdY = Math.sin(cam.angle);
        const rgtX = -fwdY;
        const rgtY = fwdX;

        if (targetEn && targetDist < 3.4) {
          forwardIn = -0.85;
          strafeIn = bot.strafeDir * 0.65;
        } else if (remoteCoopPlayersRef.current.size > 0) {
          let bestMate: { x: number; y: number } | null = null;
          let bestMateDist = Infinity;
          let foundHuman = false;
          for (const p of remoteCoopPlayersRef.current.values()) {
            if (p.dead || p.downed) continue;
            const isHuman = !String(p.name || '').includes('[AUTO]');
            const d = Math.hypot(p.x - cam.x, p.y - cam.y);
            if (isHuman && (!foundHuman || d < bestMateDist)) {
              bestMate = p;
              bestMateDist = d;
              foundHuman = true;
            } else if (!foundHuman && d < bestMateDist) {
              bestMate = p;
              bestMateDist = d;
            }
          }
          if (bestMate && bestMateDist > 3.5) {
            const mx = (bestMate.x - cam.x) / bestMateDist;
            const my = (bestMate.y - cam.y) / bestMateDist;
            forwardIn = mx * fwdX + my * fwdY;
            strafeIn = mx * rgtX + my * rgtY;
            if (!targetEn) {
              const mateAngle = Math.atan2(bestMate.y - cam.y, bestMate.x - cam.x);
              let diff = mateAngle - cam.angle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              cam.angle += Math.max(-3.5 * dt, Math.min(3.5 * dt, diff));
            }
          }
        }
      }
    }
  }

  return { forwardIn, strafeIn };
}
