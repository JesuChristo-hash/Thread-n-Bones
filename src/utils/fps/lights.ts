import { isSolidDungeonTile, type DungeonLayout } from '../../data/dungeonLayouts';
import { parseCsvRgb } from '../fpsTextures';
import type { DynamicLight, FpsBiomeTheme } from './types';

export function buildStaticWallLightsFromParts(
  grid: number[][],
  scenery: DungeonLayout['scenery'] | undefined,
  bulkheads: DungeonLayout['bulkheads'] | undefined,
  theme: FpsBiomeTheme,
  customLights?: Array<{ x: number; y: number; r: number; g: number; b: number; radius: number; intensity: number }>
): DynamicLight[] {
  const lights: DynamicLight[] = [];
  const h = grid.length;
  const w = grid[0]?.length || 0;

  if (theme.megastructure) {
    const dirs: Array<[number, number]> = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cell = grid[y][x];
        if (cell !== 4 && cell !== 6 && cell !== 8 && cell !== 9 && cell !== 11 && cell !== 16 && cell !== 17) continue;
        for (let d = 0; d < 4; d++) {
          const nx = ((x + dirs[d][0]) % w + w) % w;
          const ny = ((y + dirs[d][1]) % h + h) % h;
          if (grid[ny]?.[nx] === 0) {
            if (cell === 4) {
              // 0xA Surface/Ascent bulkhead: bright clinical floodlight
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.86,
                g: 0.94,
                b: 1.0,
                radius: 6.8,
                invRadiusSq: 1 / (6.8 * 6.8),
                intensity: 0.95,
              });
            } else if (cell === 9) {
              // 0xB Descent bulkhead: dim security crimson interlock
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.88,
                g: 0.20,
                b: 0.22,
                radius: 4.0,
                invRadiusSq: 1 / (4.0 * 4.0),
                intensity: 0.56,
              });
            } else if (cell === 6) {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.24,
                g: 0.72,
                b: 0.54,
                radius: 3.6,
                invRadiusSq: 1 / (3.6 * 3.6),
                intensity: 0.58,
              });
            } else if (cell === 11) {
              // Med-Station: clinical emerald/cyan corridor beacon
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.16,
                g: 0.92,
                b: 0.68,
                radius: 4.2,
                invRadiusSq: 1 / (4.2 * 4.2),
                intensity: 0.68,
              });
            } else if (cell === 16) {
              // Buyable Door / Debris: warm amber hazard glow
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.96,
                g: 0.44,
                b: 0.14,
                radius: 3.4,
                invRadiusSq: 1 / (3.4 * 3.4),
                intensity: 0.54,
              });
            } else if (cell === 17) {
              // Wall Buy station: crisp cyber-cyan beacon
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.24,
                g: 0.82,
                b: 0.98,
                radius: 3.6,
                invRadiusSq: 1 / (3.6 * 3.6),
                intensity: 0.58,
              });
            } else {
              lights.push({
                x: x + 0.5 + dirs[d][0] * 0.62,
                y: y + 0.5 + dirs[d][1] * 0.62,
                r: 0.86,
                g: 0.92,
                b: 0.98,
                radius: 4.4,
                invRadiusSq: 1 / (4.4 * 4.4),
                intensity: 0.54,
              });
            }
            break;
          }
        }
      }
    }
    if (scenery) {
      for (const sc of scenery) {
        if (sc.kind === 'SIGNAL_PYLON') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.85,
            g: 0.20,
            b: 0.24,
            radius: 3.0,
            invRadiusSq: 1 / (3.0 * 3.0),
            intensity: 0.44,
          });
        } else if (sc.kind === 'PERK_VITAL') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.95,
            g: 0.22,
            b: 0.24,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PERK_RELOAD') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.20,
            g: 0.92,
            b: 0.42,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PERK_OVERDRIVE') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.98,
            g: 0.68,
            b: 0.18,
            radius: 4.2,
            invRadiusSq: 1 / (4.2 * 4.2),
            intensity: 0.64,
          });
        } else if (sc.kind === 'PAP_MACHINE') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.76,
            g: 0.28,
            b: 1.0,
            radius: 5.2,
            invRadiusSq: 1 / (5.2 * 5.2),
            intensity: 0.78,
          });
        } else if (sc.kind === 'MYSTERY_BOX') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.28,
            g: 0.82,
            b: 1.0,
            radius: 4.8,
            invRadiusSq: 1 / (4.8 * 4.8),
            intensity: 0.68,
          });
        } else if (sc.kind === 'NACHT_RADIO') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.25,
            g: 0.92,
            b: 0.55,
            radius: 3.2,
            invRadiusSq: 1 / (3.2 * 3.2),
            intensity: 0.48,
          });
        } else if (sc.kind === 'CARD_MONUMENT') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.24,
            g: 0.78,
            b: 0.94,
            radius: 3.6,
            invRadiusSq: 1 / (3.6 * 3.6),
            intensity: 0.52,
          });
        } else if (sc.kind === 'OBS_BOOTH') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.22,
            g: 0.72,
            b: 0.54,
            radius: 2.8,
            invRadiusSq: 1 / (2.8 * 2.8),
            intensity: 0.34,
          });
        } else if (sc.kind === 'MEGA_VENT') {
          lights.push({
            x: sc.x + 0.5,
            y: sc.y + 0.5,
            r: 0.26,
            g: 0.68,
            b: 0.86,
            radius: 1.8,
            invRadiusSq: 1 / (1.8 * 1.8),
            intensity: 0.20,
          });
        }
      }
    }
    if (customLights && customLights.length > 0) {
    for (const cl of customLights) {
      lights.push({
        x: cl.x,
        y: cl.y,
        r: cl.r,
        g: cl.g,
        b: cl.b,
        radius: cl.radius,
        invRadiusSq: 1 / Math.max(0.25, cl.radius * cl.radius),
        intensity: cl.intensity,
      });
    }
  }
  return lights;
  }

  const isSanctum = theme.isBossSanctum || theme.biome === 'SANCTUM';

  let [fr, fg, fb] = parseCsvRgb(theme.flameRgb, [248, 194, 112]);
  let radius = 3.8;
  let intensity = 0.72;
  if (isSanctum) {
    radius = 4.5;
    intensity = 0.68;
  } else if (theme.biome === 'FOREST') {
    [fr, fg, fb] = [78, 224, 165];
    radius = 3.4;
    intensity = 0.54;
  } else if (theme.biome === 'CEMETERY') {
    [fr, fg, fb] = [244, 210, 145];
    radius = 3.6;
    intensity = 0.58;
  } else if (theme.biome === 'FLESH') {
    [fr, fg, fb] = [232, 118, 92];
    radius = 3.5;
    intensity = 0.56;
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (grid[y][x] !== 1) continue;
      // Matches wallC luminous fixture placement rule
      if (((x * 3 + y * 5) & 7) !== 2) continue;

      const dirs: Array<[number, number]> = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ];
      for (let d = 0; d < 4; d++) {
        const nx = x + dirs[d][0];
        const ny = y + dirs[d][1];
        if (grid[ny]?.[nx] === 0) {
          lights.push({
            x: x + 0.5 + dirs[d][0] * 0.62,
            y: y + 0.5 + dirs[d][1] * 0.62,
            r: fr / 255,
            g: fg / 255,
            b: fb / 255,
            radius,
            invRadiusSq: 1 / (radius * radius),
            intensity,
          });
          break;
        }
      }
    }
  }
  if (theme.megastructure) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tile = grid[y][x];
        if (tile === 13 || tile === 14) {
          let ox = x + 0.5;
          let oy = y + 0.5;
          for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && !isSolidDungeonTile(grid[ny][nx])) {
              ox = x + 0.5 + dx * 0.72;
              oy = y + 0.5 + dy * 0.72;
              break;
            }
          }
          lights.push({
            x: ox,
            y: oy,
            r: tile === 14 ? 1.0 : 0.98,
            g: tile === 14 ? 0.66 : 0.24,
            b: tile === 14 ? 0.16 : 0.14,
            radius: tile === 14 ? 6.4 : 4.8,
            invRadiusSq: 1 / ((tile === 14 ? 6.4 : 4.8) * (tile === 14 ? 6.4 : 4.8)),
            intensity: tile === 14 ? 1.25 : 0.96,
          });
        }
      }
    }
  }
  if (bulkheads) {
    for (const bh of bulkheads) {
      lights.push({
        x: bh.x + 0.5 + (bh.wallX - bh.x) * 0.28,
        y: bh.y + 0.5 + (bh.wallY - bh.y) * 0.28,
        r: 0.92,
        g: 0.16,
        b: 0.18,
        radius: 3.4,
        invRadiusSq: 1 / (3.4 * 3.4),
        intensity: 0.72,
      });
    }
  }
  return lights;
}

// Add a light unless one already sits at the same spot (the +/-16 wrap copies can land on existing lights)
export function pushUniqueLight(list: DynamicLight[], nl: DynamicLight): void {
  for (let i = 0; i < list.length; i++) {
    if (Math.abs(list[i].x - nl.x) < 0.01 && Math.abs(list[i].y - nl.y) < 0.01) return;
  }
  list.push(nl);
}

export function buildStaticWallLights(layout: DungeonLayout, theme: FpsBiomeTheme): DynamicLight[] {
  return buildStaticWallLightsFromParts(layout.grid, layout.scenery, layout.bulkheads, theme, layout.customLights);
}
