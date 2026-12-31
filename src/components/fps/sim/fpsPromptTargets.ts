import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaBulkhead } from '../../../data/dungeonLayouts';
import { getCardDisplayName, getCardTribeLabel } from '../../../data/gameData';
import type { FpsCameraState } from '../../../utils/fpsRenderer';
import { getNachtTerminalPrompt } from '../../../utils/nachtMode';
import type { FpsGame, FpsSim } from '../fpsGame';
import type { InteractTarget, LiveGeoState } from '../fpsGeo';
import { buildMegaPropLogTerminal } from '../fpsWords';

interface FindMegaTargetFrame {
  activeGeo: LiveGeoState;
  bestScore: number;
  bestTarget: InteractTarget | null;
  cam: FpsCameraState;
  dirX: number;
  dirY: number;
  exDist: number;
  hasValidExit: boolean;
  wrapDelta: (d: number, size: number) => number;
}

/** Terminals, props, bulkheads and stations under the sight. */
export function findMegaTarget(game: FpsGame, frame: FindMegaTargetFrame) {
  const {
    entitiesRef, layout, layoutRef, medStationUsesRef, megaCombatRef, megaStoryRef, rangeArmedRef,
    s05SiegeRef, s07GantryRef, uplinkGameRef, usedShrinesRef,
  } = game;
  const { activeGeo, cam, dirX, dirY, exDist, hasValidExit, wrapDelta } = frame;
  let { bestScore, bestTarget } = frame;

  if (layout.megastructure) {
    const mw = activeGeo.grid[0].length;
    const mh = activeGeo.grid.length;

    for (const term of activeGeo.terminals) {
      if (
        (term.id === 'term-07-lock1' && s07GantryRef.current.b1State !== 'RETRACTED') ||
        (term.id === 'term-07-lock2' && s07GantryRef.current.b2State !== 'RETRACTED') ||
        (term.id === 'term-07-lock3' && s07GantryRef.current.w3Spawned) ||
        ((term.id === 'term-08-proof' || term.id === 'term-09-third') && !megaStoryRef.current.s06BreachLogDecoded)
      ) {
        continue;
      }
      const dx = wrapDelta(term.x + 0.5 - cam.x, mw);
      const dy = wrapDelta(term.y + 0.5 - cam.y, mh);
      const dist = Math.hypot(dx, dy);
      if (dist < 1.9) {
        const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
        if (dot > 0.32 && dist < bestScore) {
          bestScore = dist;
          const nachtPrompt = getNachtTerminalPrompt(term.id, rangeArmedRef.current);
          const medMax = term.maxUses ?? 2;
          const medUses = medStationUsesRef.current[term.id] ?? medMax;
          const s06Ids = ['term-06-d1', 'term-06-d2', 'term-06-d3', 'term-06-d4'];
          const isS06Distress = s06Ids.includes(term.id);
          const s06Seen = isS06Distress
            ? s06Ids.filter((id) => megaStoryRef.current.readLogs.includes(id)).length
            : 0;
          const s06TermRead = isS06Distress && megaStoryRef.current.readLogs.includes(term.id);
          const s06Decoded = Boolean(megaStoryRef.current.s06BreachLogDecoded);
          bestTarget = {
            kind: 'TERMINAL',
            id: term.id,
            title: term.label,
            subtitle:
              isS06Distress
                ? s06Decoded
                  ? 'BREACH TRACE // DECODED (4/4)'
                  : s06TermRead
                    ? `DISTRESS NODE // LOGGED (${s06Seen}/4)`
                    : `DISTRESS NODE // UNREAD (${s06Seen}/4)`
                : term.id === 'term-06-breaker'
                  ? (megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']
                      ? 'HIGH-VOLTAGE BUS // AMBER FLOOD ACTIVE'
                      : 'HIGH-VOLTAGE BUS // COLD-STORAGE LOCKDOWN')
                  : nachtPrompt?.subtitle ??
              (term.id === 'term-range-lance'
                ? 'WEAPON LOCKER // TEST ISSUE'
                : term.id === 'term-range-respawn'
                  ? 'RANGE CONSOLE // TARGET CONTROLLER'
                  : term.kind === 'MED_STATION'
                    ? medUses <= 0
                      ? 'MED-STATION // DEPLETED'
                      : 'MED-STATION // BIO-GEL DISPENSER'
                    : term.kind === 'GV_UPLOAD'
                      ? megaStoryRef.current.gvUploaded
                        ? 'VISOR UPLINK // GV ONLINE'
                        : 'CRITICAL UPLINK // INSTALL GV'
                      : term.kind === 'RELAY_LOCK' && term.relayId === 'sysadmin-00'
                        ? megaStoryRef.current.relaysUnlocked[term.relayId]
                          ? 'SYSADMIN SPOOF // BULKHEAD UNLOCKED'
                          : 'ACCESS TERMINAL // SYSADMIN OVERRIDE'
                        : term.kind === 'RELAY_LOCK' && term.relayId === 'loop-01'
                          ? megaStoryRef.current.relaysUnlocked[term.relayId]
                            ? 'ROUTING LOCK // BULKHEAD 01-B EXPOSED'
                            : 'ACCESS TERMINAL // ROUTING LOCK'
                          : term.kind === 'RELAY_LOCK' && term.relayId === 'core-02'
                            ? megaStoryRef.current.relaysUnlocked[term.relayId]
                              ? 'SECURITY STANDBY // CORRIDORS OPEN'
                              : `CORE OVERRIDE // STAGE ${uplinkGameRef.current.stage}/3`
                        : term.kind === 'RELAY_LOCK' && term.relayId
                          ? megaStoryRef.current.relaysUnlocked[term.relayId]
                            ? 'MANUAL RELAY // OVERRIDDEN'
                            : 'MANUAL RELAY // CALIBRATION REQUIRED'
                          : 'WALL CONSOLE // CRT'),
            verb:
              isS06Distress
                ? s06Decoded
                  ? 'REVIEW BREACH LOG'
                  : s06TermRead
                    ? 'RE-READ LOG'
                    : 'ACCESS LOG'
                : nachtPrompt?.verb ??
              (term.id === 'term-range-lance'
                ? rangeArmedRef.current
                  ? 'STOW ARC-LANCE'
                  : 'EQUIP ARC-LANCE'
                : term.id === 'term-range-respawn'
                  ? 'RESET TARGETS'
                  : term.kind === 'MED_STATION'
                    ? medUses <= 0
                      ? 'DISPENSER DEPLETED'
                      : megaCombatRef.current.hp >= megaCombatRef.current.maxHp
                        ? 'VITAL AT 100%'
                        : `DISPENSE MED-GEL [${medUses}/${medMax}]`
                    : term.kind === 'GV_UPLOAD'
                      ? megaStoryRef.current.gvUploaded
                        ? 'INSPECT UPLINK'
                        : 'MOUNT GV MODULE'
                      : term.kind === 'RELAY_LOCK' && term.relayId === 'sysadmin-00'
                        ? megaStoryRef.current.relaysUnlocked[term.relayId]
                          ? 'INSPECT TERMINAL'
                          : 'SPOOF SYSADMIN'
                        : term.kind === 'RELAY_LOCK' && term.relayId === 'loop-01'
                          ? megaStoryRef.current.relaysUnlocked[term.relayId]
                            ? 'INSPECT TERMINAL'
                            : 'OVERRIDE ROUTING'
                          : term.kind === 'RELAY_LOCK' && term.relayId === 'core-02'
                            ? megaStoryRef.current.relaysUnlocked[term.relayId]
                              ? 'INSPECT CORE'
                              : 'OVERRIDE CORE'
                        : term.kind === 'RELAY_LOCK' && term.relayId
                          ? megaStoryRef.current.relaysUnlocked[term.relayId]
                            ? 'INSPECT RELAY'
                            : 'CALIBRATE BREAKER'
                          : 'ACCESS LOG'),
            terminal: term,
          };
        }
      }
    }

    const activeProps =
      (activeGeo.layerId && layoutRef.current.megaLayers?.[activeGeo.layerId]?.scenery) ||
      layoutRef.current.scenery ||
      [];
    if (activeProps.length > 0) {
      const curDepth = layoutRef.current.megaDepth ?? 0;
      for (const prop of activeProps) {
        if (
          prop.kind !== 'OBS_BOOTH' &&
          prop.kind !== 'SIGNAL_PYLON' &&
          prop.kind !== 'CARD_MONUMENT'
        ) {
          continue;
        }
        if (layoutRef.current.id === 'mega-nacht-test' && prop.kind === 'SIGNAL_PYLON') {
          continue;
        }
        const pDx = wrapDelta(prop.x + 0.5 - cam.x, mw);
        const pDy = wrapDelta(prop.y + 0.5 - cam.y, mh);
        const pDist = Math.hypot(pDx, pDy);
        if (pDist < 1.85) {
          const dot = (pDx * dirX + pDy * dirY) / Math.max(0.01, pDist);
          if (dot > 0.35 && pDist < bestScore) {
            bestScore = pDist;
            const synthTerm = buildMegaPropLogTerminal(prop, curDepth);
            bestTarget = {
              kind: 'TERMINAL',
              id: synthTerm.id,
              title: synthTerm.label,
              subtitle: 'VENUTIAN TELEMETRY // INSPECT',
              verb: 'READ TELEMETRY',
              terminal: synthTerm,
            };
          }
        }
      }
    }

    const bhList: MegaBulkhead[] =
      activeGeo.bulkheads.length > 0
        ? activeGeo.bulkheads
        : hasValidExit
          ? (() => {
              if (activeGeo.exit.x < 0 || activeGeo.exit.y < 0) return [];
              let bx = activeGeo.exit.x;
              let by = activeGeo.exit.y;
              let foundBulkheadWall = false;
              const dirs: Array<[number, number]> = [
                [0, -1],
                [1, 0],
                [0, 1],
                [-1, 0],
              ];
              for (const [ox, oy] of dirs) {
                const nx = (((activeGeo.exit.x + ox) % mw) + mw) % mw;
                const ny = (((activeGeo.exit.y + oy) % mh) + mh) % mh;
                if (activeGeo.grid[ny]?.[nx] === 4 || activeGeo.grid[ny]?.[nx] === 9) {
                  bx = nx;
                  by = ny;
                  foundBulkheadWall = true;
                  break;
                }
              }
              if (!foundBulkheadWall) return [];
              return [
                {
                  id: 'exit-portal',
                  x: activeGeo.exit.x,
                  y: activeGeo.exit.y,
                  wallX: bx,
                  wallY: by,
                  label: activeGeo.exit.label,
                  role: 'SURFACE_A' as const,
                },
              ];
            })()
          : [];

    const footZ = (cam.eyeZ ?? 0.5) - 0.5;
    for (const bh of bhList) {
      const standFloorH = activeGeo.floorH ? activeGeo.floorH[bh.y]?.[bh.x] ?? 0 : 0;
      if (Math.abs(footZ - standFloorH) >= 0.85) continue;
      const bDx = wrapDelta(bh.wallX + 0.5 - cam.x, mw);
      const bDy = wrapDelta(bh.wallY + 0.5 - cam.y, mh);
      const bDist = Math.hypot(bDx, bDy);
      if (bDist < 1.85) {
        const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
        if (dot > 0.32 && bDist < bestScore) {
          bestScore = bDist;
          bestTarget = {
            kind: 'EXIT',
            id: bh.id,
            title: bh.label,
            subtitle: bh.role === 'DESCENT_B' ? 'DESCENT INTERLOCK // 0xB' : 'SURFACE BULKHEAD // 0xA',
            verb: bh.role === 'DESCENT_B' ? 'CYCLE INTERLOCK' : 'DISENGAGE LATCH',
            bulkhead: bh,
          };
        }
      }
    }

    // Sector 05 open center pit edge descent prompt
    if (
      layout.id === 'megastructure-05' &&
      s05SiegeRef.current.breached &&
      !s05SiegeRef.current.hatchTriggered &&
      (cam.eyeZ ?? 0.5) > -0.6
    ) {
      const pDx = 16.5 - cam.x;
      const pDy = 16.5 - cam.y;
      const edgeDist = Math.hypot(
        Math.max(0, Math.abs(pDx) - 1.5),
        Math.max(0, Math.abs(pDy) - 1.5)
      );
      const centerDist = Math.hypot(pDx, pDy);
      const dot = (pDx * dirX + pDy * dirY) / Math.max(0.01, centerDist);
      if (edgeDist < 1.35 && (dot > 0.12 || (cam.pitch ?? 0) < -0.22)) {
        bestScore = edgeDist;
        bestTarget = {
          kind: 'EXIT',
          id: 'bh-05-hatch',
          title: 'CENTRAL FLOOR HATCH // SECTOR 06',
          subtitle: 'PORT 443 BREACHED // DROP SHAFT OPEN',
          verb: 'DESCEND TO SECTOR 06',
          bulkhead: {
            id: 'bh-05-hatch',
            x: 16,
            y: 18,
            wallX: 16,
            wallY: 16,
            label: 'CENTRAL FLOOR HATCH // SECTOR 06 DESCENT',
            role: 'DESCENT_B',
            targetDepth: 6,
          },
        };
      }
    }
  } else {
    for (const ent of entitiesRef.current) {
      const dx = ent.x + 0.5 - cam.x;
      const dy = ent.y + 0.5 - cam.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1.38) {
        const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
        if (dot > 0.35 && dist < bestScore) {
          bestScore = dist;
          bestTarget = {
            kind: 'ENTITY',
            id: ent.id,
            title: getCardDisplayName(ent.card.name),
            subtitle: `${ent.featured ? 'Threshold Guardian · ' : ''}${getCardTribeLabel(ent.card)} · ${ent.card.attack} ATK / ${ent.card.health} HP`,
            verb: 'Offer Vessel Swap',
            featured: ent.featured,
            entity: ent,
          };
        }
      }
    }

    for (const sh of layout.shrines || []) {
      if (usedShrinesRef.current.has(sh.id)) continue;
      const dx = sh.x + 0.5 - cam.x;
      const dy = sh.y + 0.5 - cam.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1.38) {
        const dot = (dx * dirX + dy * dirY) / Math.max(0.01, dist);
        if (dot > 0.3 && dist < bestScore) {
          bestScore = dist;
          const isWayfinder = sh.kind === 'WAYFINDER_BRAZIER';
          bestTarget = {
            kind: 'SHRINE',
            id: sh.id,
            title: isWayfinder ? 'Wayfinder Brazier' : 'Altar of Marrow & Sigils',
            subtitle: isWayfinder ? 'Cartography Brazier' : 'Subterranean Bone Altar',
            verb: isWayfinder ? 'Ignite Brazier' : 'Commune at Altar',
            shrine: sh,
          };
        }
      }
    }

    if (exDist < 1.48) {
      const dx = layout.exit.x + 0.5 - cam.x;
      const dy = layout.exit.y + 0.5 - cam.y;
      const dot = (dx * dirX + dy * dirY) / Math.max(0.01, exDist);
      if (dot > 0.28 && exDist < bestScore) {
        bestScore = exDist;
        bestTarget = {
          kind: 'EXIT',
          id: 'exit-portal',
          title: layout.exit.label,
          subtitle: 'Threshold Archway',
          verb: 'Step Through',
        };
      }
    }

    for (const bh of activeGeo.bulkheads) {
      const bDx = bh.wallX + 0.5 - cam.x;
      const bDy = bh.wallY + 0.5 - cam.y;
      const bDist = Math.hypot(bDx, bDy);
      if (bDist < 1.85) {
        const dot = (bDx * dirX + bDy * dirY) / Math.max(0.01, bDist);
        if (dot > 0.30 && bDist < bestScore) {
          bestScore = bDist;
          bestTarget = {
            kind: 'EXIT',
            id: bh.id,
            title: bh.label,
            subtitle: 'UNMAPPED BREACH // 00',
            verb: 'DESCEND INTO SHAFT',
            bulkhead: bh,
          };
        }
      }
    }
  }

  return { bestScore, bestTarget };
}

interface ReadInscriptionsFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  now: number;
  sim: FpsSim;
  wrapDelta: (d: number, size: number) => number;
}

/** Words on the floor speak up when they are walked over. */
export function readInscriptions(game: FpsGame, frame: ReadInscriptionsFrame) {
  const { layout, showWhisper, triggeredLoreRef } = game;
  const { activeGeo, cam, now, sim, wrapDelta } = frame;

  for (const ins of activeGeo.inscriptions) {
    const lk = `${activeGeo.layerId}:${ins.x},${ins.y}`;
    if (triggeredLoreRef.current.has(lk)) continue;
    let dx = cam.x - (ins.x + 0.5);
    let dy = cam.y - (ins.y + 0.5);
    if (layout.wrapAround) {
      const mw = activeGeo.grid[0].length;
      const mh = activeGeo.grid.length;
      dx = wrapDelta(dx, mw);
      dy = wrapDelta(dy, mh);
    }
    if (dx * dx + dy * dy < 0.65 * 0.65) {
      triggeredLoreRef.current.add(lk);
      sim.lastFloorLoreKey = lk;
      if (ins.gaslightCompassKick) {
        sim.compassBias += ins.gaslightCompassKick;
      }
      if (ins.gaslightElevOverride) {
        sim.elevOverrideText = ins.gaslightElevOverride;
        sim.elevOverrideUntil = now + 8500;
      }
      if (layout.megastructure && ins.kind === 'GASLIGHT' && (layout.megaDepth ?? 0) < 3) {
        try {
          ChiptuneAudio.playDirectiveCarrier?.(layout.megaDepth ?? 0);
        } catch {}
      }
      showWhisper(ins.text, 5600, ins.kind || 'DEFAULT');
      break;
    }
  }
}
