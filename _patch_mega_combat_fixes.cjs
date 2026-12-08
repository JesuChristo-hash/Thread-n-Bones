const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (!src.includes(find)) {
      throw new Error(`[${filePath}] Anchor not found: ${name}`);
    }
    src = src.replace(find, replace);
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

// 1. dungeonLayouts.ts — use tile 10 for WEAPON_CACHE locker
patchFile('src/data/dungeonLayouts.ts', [
  {
    name: 'tile 10 for term02W',
    find: `    gB.g[15][13] = 6; // TERM-02W (WEAPON_CACHE)`,
    replace: `    gB.g[15][13] = 10; // TERM-02W (WEAPON_CACHE locker)`,
  },
]);

// 2. fpsRenderer.ts — tile 10 texture + FpsMegaProjectile sprites & rendering
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'BiomeTextureSet weaponLocker',
    find: `  terminal?: ProceduralTexture;`,
    replace: `  terminal?: ProceduralTexture;
  weaponLocker?: ProceduralTexture;`,
  },
  {
    name: 'FramePassContext megaProjectiles',
    find: `  megaEnemies: FpsMegaEnemy[];
  megaWeapon: FpsMegaWeaponState | null;`,
    replace: `  megaEnemies: FpsMegaEnemy[];
  megaProjectiles: FpsMegaProjectile[];
  megaWeapon: FpsMegaWeaponState | null;`,
  },
  {
    name: 'build weaponLocker texture',
    find: `  // 4. RELIC (tile === 7): oversized rusted structural steel card-frame relief bolted into concrete bay`,
    replace: `  // 3B. WEAPON LOCKER (tile === 10): cyan-lit recessed industrial tooling cabinet with hazard stripes
  const weaponLocker = cloneWallABase();
  for (let y = 18; y <= 116; y++) {
    for (let x = 20; x <= 107; x++) {
      const inFrame = x <= 26 || x >= 101 || y <= 24 || y >= 110;
      const isHazard = (y >= 20 && y <= 24) || (y >= 110 && y <= 114);
      let r = 24;
      let g = 34;
      let b = 46;
      let em = 0;
      if (isHazard) {
        const stripe = ((x + y) >> 3) & 1;
        r = stripe ? 215 : 22;
        g = stripe ? 160 : 24;
        b = stripe ? 28 : 28;
        em = stripe ? 45 : 0;
      } else if (inFrame) {
        r = 58; g = 72; b = 88;
      } else {
        // Interior recessed bay with cyan backlight
        r = 16; g = 42; b = 58; em = 35;
        // Glowing cyan vertical light strips
        if (x <= 30 || x >= 97) {
          r = 56; g = 189; b = 248; em = 210;
        }
        // Arc-Lance silhouette mounted diagonally in center
        const dx = x - 64;
        const dy = y - 66;
        if (Math.abs(dx - dy * 0.45) < 7 && y >= 40 && y <= 92) {
          r = 148; g = 163; b = 184; em = 30;
          if (y >= 42 && y <= 56) {
            r = 201; g = 118; b = 61; em = 40; // copper coil
          }
          if (y >= 38 && y <= 43) {
            r = 224; g = 242; b = 254; em = 230; // prong tip glow
          }
        }
      }
      setTexPx(weaponLocker, x, y, r, g, b, em, 0);
    }
  }

  // 4. RELIC (tile === 7): oversized rusted structural steel card-frame relief bolted into concrete bay`,
  },
  {
    name: 'export weaponLocker in texture set',
    find: `    obsWindow,
    terminal,`,
    replace: `    obsWindow,
    terminal,
    weaponLocker,`,
  },
  {
    name: 'MegaPixelSpriteBank projectile sprites',
    find: `  constructDeadRaw: MegaRawSprite;`,
    replace: `  constructDeadRaw: MegaRawSprite;
  arcBoltRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;`,
  },
  {
    name: 'build projectile sprites',
    find: `        constructDeadRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'DEAD')),`,
    replace: `        constructDeadRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'DEAD')),
        arcBoltRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#0284c7';
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#38bdf8';
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#e0f2fe';
          g.fillRect(6, 6, 4, 4);
        }),
        enemyPulseRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#b91c1c';
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#f59e0b';
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#fef08a';
          g.fillRect(6, 6, 4, 4);
        }),`,
  },
  {
    name: 'export FpsMegaProjectile',
    find: `export interface FpsMegaWeaponState {`,
    replace: `export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface FpsMegaWeaponState {`,
  },
  {
    name: 'RenderDungeonFrameParams megaProjectiles',
    find: `  megaEnemies?: FpsMegaEnemy[];
  megaWeapon?: FpsMegaWeaponState | null;`,
    replace: `  megaEnemies?: FpsMegaEnemy[];
  megaProjectiles?: FpsMegaProjectile[];
  megaWeapon?: FpsMegaWeaponState | null;`,
  },
  {
    name: 'renderDungeonFrame destructure megaProjectiles',
    find: `  megaEnemies = [],
  megaWeapon = null,`,
    replace: `  megaEnemies = [],
  megaProjectiles = [],
  megaWeapon = null,`,
  },
  {
    name: 'fc object megaProjectiles',
    find: `    megaEnemies,
    megaWeapon,`,
    replace: `    megaEnemies,
    megaProjectiles,
    megaWeapon,`,
  },
  {
    name: 'dispatch cell === 10 to weaponLocker',
    find: `  else if (cell === 9) featTex = texSet.bulkheadB || null;`,
    replace: `  else if (cell === 9) featTex = texSet.bulkheadB || null;
  else if (cell === 10) featTex = texSet.weaponLocker || null;`,
  },
  {
    name: 'bufProps destructure megaProjectiles',
    find: `    stalker,
    megaEnemies,
    BUF_W,`,
    replace: `    stalker,
    megaEnemies,
    megaProjectiles,
    BUF_W,`,
  },
  {
    name: 'BufPropItem add MEGA_PROJ',
    find: `    kind: 'MEGA_CHAIN' | 'CONDUIT_STACK' | 'SIGNAL_PYLON' | 'STALKER' | 'MEGA_ENEMY';
    megaEnemy?: FpsMegaEnemy;`,
    replace: `    kind: 'MEGA_CHAIN' | 'CONDUIT_STACK' | 'SIGNAL_PYLON' | 'STALKER' | 'MEGA_ENEMY' | 'MEGA_PROJ';
    megaEnemy?: FpsMegaEnemy;
    megaProj?: FpsMegaProjectile;`,
  },
  {
    name: 'push megaProjectiles into bufProps',
    find: `  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {`,
    replace: `  for (const pr of megaProjectiles) {
    const rx = wrapRel(pr.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(pr.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.18 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.2) {
        const pgx = Math.floor(pr.x);
        const pgy = Math.floor(pr.y);
        const fh = getCellFloorH(floorHGrid, pgx, pgy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, pgx, pgy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, pgx, pgy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_PROJ',
          megaProj: pr,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {`,
  },
  {
    name: 'draw MEGA_PROJ in bufProps loop',
    find: `    } else if (bp.kind === 'STALKER' && stalker) {`,
    replace: `    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const spr = pr.owner === 'PLAYER' ? megaSprites.arcBoltRaw : megaSprites.enemyPulseRaw;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + 1.15,
        0.42,
        0.42,
        projScale,
        dist,
        1.6,
        1.6,
        1.6,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'STALKER' && stalker) {`,
  },
]);

// 3. FirstPersonTestScreen.tsx — GV comm fix, projectiles, grace timer, void floor guard, tile 10 solid/map
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'import FpsMegaProjectile',
    find: `  FpsMegaEnemy,
  FpsMegaWeaponState,`,
    replace: `  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsMegaWeaponState,`,
  },
  {
    name: 'fix GV_SECTOR_COMMS[2] pre-uplink line',
    find: `  2: 'GV // "Link established! I am in your visor. Find the Calibration hardware and push deeper."',`,
    replace: `  2: 'GV // "[STATIC] ...calibration gallery... find the uplink terminal in the scaled core..."',`,
  },
  {
    name: 'add megaProjectilesRef and weaponGraceTimer',
    find: `  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);`,
    replace: `  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);
  const megaProjectilesRef = useRef<FpsMegaProjectile[]>([]);`,
  },
  {
    name: 'add weaponGraceTimer to megaCombatRef',
    find: `    stalkerStunTimer: 0,
    enemyTimers: {} as Record<string, number>,`,
    replace: `    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    enemyTimers: {} as Record<string, number>,`,
  },
  {
    name: 'clear projectiles on seedMegaEnemiesForLayout',
    find: `    megaEnemiesRef.current = list;`,
    replace: `    megaEnemiesRef.current = list;
    megaProjectilesRef.current = [];`,
  },
  {
    name: 'tile 10 solid in hasLineOfSight',
    find: `      if (tile === 1 || tile === 2 || tile === 6 || tile === 8 || tile === 9) return false;`,
    replace: `      if (tile === 1 || tile === 2 || tile === 6 || tile === 8 || tile === 9 || tile === 10) return false;`,
  },
  {
    name: 'set 4.5s grace window on WEAPON_CACHE pickup',
    find: `        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.charge = 4;`,
    replace: `        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.charge = 4;
        megaCombatRef.current.weaponGraceTimer = 4.5;`,
  },
  {
    name: 'fireMegaWeapon spawns visible PLAYER_ARC projectile',
    find: `    const cam = camRef.current;
    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    const grid = liveGeoRef.current.grid;

    // Check Surveyor optic stagger first
    if (stalkerEnabledRef.current && stalkerRef.current.active && stalkerRef.current.phase !== 'DORMANT') {
      const st = stalkerRef.current;
      const rx = st.x - cam.x;
      const ry = st.y - cam.y;
      const dist = Math.hypot(rx, ry);
      if (dist > 0.3 && dist < 14) {
        const dot = (rx * dirX + ry * dirY) / dist;
        if (dot > 0.965 && hasLineOfSight(cam.x, cam.y, st.x, st.y, grid)) {
          c.stalkerStunTimer = 2.5;
          st.phase = 'FROZEN';
          st.alertMode = 'LENS';
          st.agitation = Math.min(1, st.agitation + 0.18);
          c.hitmarker = 1.0;
          try {
            ChiptuneAudio.playEnemyHit?.(false);
          } catch {}
          showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
          return;
        }
      }
    }

    // Hitscan against closest living Megastructure enemy in cone
    let best: FpsMegaEnemy | null = null;
    let bestDist = 16;
    for (const en of megaEnemiesRef.current) {
      if (en.state === 'DEAD') continue;
      const rx = en.x - cam.x;
      const ry = en.y - cam.y;
      const dist = Math.hypot(rx, ry);
      if (dist < 0.25 || dist >= bestDist) continue;
      const dot = (rx * dirX + ry * dirY) / dist;
      const cone = dist < 2.2 ? 0.92 : 0.965;
      if (dot > cone && hasLineOfSight(cam.x, cam.y, en.x, en.y, grid)) {
        best = en;
        bestDist = dist;
      }
    }

    if (best) {
      best.hp = Math.max(0, best.hp - 1);
      best.hurtFlash = 1.0;
      c.hitmarker = 1.0;
      if (best.hp <= 0) {
        best.state = 'DEAD';
        try {
          ChiptuneAudio.playEnemyHit?.(true);
        } catch {}
        showWhisper(
          best.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
          1400,
          'DEFAULT'
        );
      } else {
        best.state = 'ALERT';
        try {
          ChiptuneAudio.playEnemyHit?.(false);
        } catch {}
      }
    }`,
    replace: `    const cam = camRef.current;
    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: cam.x + dirX * 0.45,
      y: cam.y + dirY * 0.45,
      vx: dirX * 16.5,
      vy: dirY * 16.5,
      life: 1.4,
    });`,
  },
  {
    name: 'automap color for tile 10',
    find: `              else if (cell === 6) mctx.fillStyle = '#2dd4bf';`,
    replace: `              else if (cell === 6) mctx.fillStyle = '#2dd4bf';
              else if (cell === 10) mctx.fillStyle = '#38bdf8';`,
  },
  {
    name: 'grace window, void floor guard, and projectile tick',
    find: `          // Enemy AI tick
          const curGrid = liveGeoRef.current.grid;
          const mw = curGrid[0]?.length || 32;
          const mh = curGrid.length || 32;
          const godhoodActive = megaStoryRef.current.megaEnding === 'GODHOOD';
          for (const en of megaEnemiesRef.current) {
            en.animPhase += dt * (en.state === 'ALERT' ? 2.4 : 1.0);
            en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.5);
            if (en.state === 'DEAD' || godhoodActive) continue;

            const dx = cam.x - en.x;
            const dy = cam.y - en.y;
            const dist = Math.hypot(dx, dy);
            const canSee = dist < 13.5 && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid);
            const timer = (c.enemyTimers[en.id] ?? 0) - dt;

            if (canSee) {
              if (en.state === 'IDLE') en.state = 'ALERT';
              if (en.kind === 'SPECIMEN') {
                if (dist > 1.25) {
                  const spd = 2.05 * dt;
                  const nx = en.x + (dx / dist) * spd;
                  const ny = en.y + (dy / dist) * spd;
                  const gx = Math.floor(nx);
                  const gy = Math.floor(ny);
                  if (gx > 0 && gy > 0 && gx < mw - 1 && gy < mh - 1 && curGrid[gy][gx] === 0) {
                    en.x = nx;
                    en.y = ny;
                  }
                } else if (timer <= 0) {
                  c.enemyTimers[en.id] = 1.25;
                  c.hp = Math.max(0, c.hp - 18);
                  c.hurtFlash = 1.0;
                  try {
                    ChiptuneAudio.playPlayerHurt?.();
                  } catch {}
                }
              } else {
                // CONSTRUCT: keeps mid-range, telegraphs, then fires shock pulse
                if (dist > 5.5) {
                  const spd = 1.25 * dt;
                  const nx = en.x + (dx / dist) * spd;
                  const ny = en.y + (dy / dist) * spd;
                  const gx = Math.floor(nx);
                  const gy = Math.floor(ny);
                  if (gx > 0 && gy > 0 && gx < mw - 1 && gy < mh - 1 && curGrid[gy][gx] === 0) {
                    en.x = nx;
                    en.y = ny;
                  }
                }
                if (en.state !== 'TELEGRAPH' && timer <= 0 && dist < 10.5) {
                  en.state = 'TELEGRAPH';
                  c.enemyTimers[en.id] = 0.75;
                  try {
                    ChiptuneAudio.playEnemyTelegraph?.();
                  } catch {}
                } else if (en.state === 'TELEGRAPH' && timer <= 0) {
                  en.state = 'ALERT';
                  c.enemyTimers[en.id] = 2.2;
                  if (hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid) && dist < 11) {
                    c.hp = Math.max(0, c.hp - 14);
                    c.hurtFlash = 0.9;
                    try {
                      ChiptuneAudio.playPlayerHurt?.();
                    } catch {}
                  }
                }
              }
            } else if (en.state === 'TELEGRAPH') {
              en.state = 'ALERT';
            }
            if (timer > 0) c.enemyTimers[en.id] = timer;
          }`,
    replace: `          if (c.weaponGraceTimer > 0) {
            c.weaponGraceTimer = Math.max(0, c.weaponGraceTimer - dt);
          }

          // Projectile simulation & collision
          const curGrid = liveGeoRef.current.grid;
          const curFloorH = liveGeoRef.current.floorH;
          const mw = curGrid[0]?.length || 32;
          const mh = curGrid.length || 32;
          const nextProjs: FpsMegaProjectile[] = [];
          for (const pr of megaProjectilesRef.current) {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            pr.life -= dt;
            if (pr.life <= 0) continue;
            const gx = Math.floor(pr.x);
            const gy = Math.floor(pr.y);
            if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
            const tile = curGrid[gy]?.[gx] ?? 1;
            if (tile !== 0 && tile !== 3) continue;

            let hit = false;
            if (pr.owner === 'PLAYER') {
              // Check Surveyor stagger
              if (stalkerEnabledRef.current && stalkerRef.current.active && stalkerRef.current.phase !== 'DORMANT') {
                const st = stalkerRef.current;
                if (Math.hypot(st.x - pr.x, st.y - pr.y) < 0.7) {
                  c.stalkerStunTimer = 2.5;
                  st.phase = 'FROZEN';
                  st.alertMode = 'LENS';
                  st.agitation = Math.min(1, st.agitation + 0.18);
                  c.hitmarker = 1.0;
                  try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                  showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
                  hit = true;
                }
              }
              if (!hit) {
                for (const en of megaEnemiesRef.current) {
                  if (en.state === 'DEAD') continue;
                  if (Math.hypot(en.x - pr.x, en.y - pr.y) < 0.65) {
                    en.hp = Math.max(0, en.hp - 1);
                    en.hurtFlash = 1.0;
                    c.hitmarker = 1.0;
                    if (en.hp <= 0) {
                      en.state = 'DEAD';
                      try { ChiptuneAudio.playEnemyHit?.(true); } catch {}
                      showWhisper(
                        en.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
                        1400,
                        'DEFAULT'
                      );
                    } else {
                      en.state = 'ALERT';
                      try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                    }
                    hit = true;
                    break;
                  }
                }
              }
            } else {
              // ENEMY shock orb vs player
              if (Math.hypot(cam.x - pr.x, cam.y - pr.y) < 0.55) {
                c.hp = Math.max(0, c.hp - 14);
                c.hurtFlash = 0.9;
                try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
                hit = true;
              }
            }
            if (!hit) nextProjs.push(pr);
          }
          megaProjectilesRef.current = nextProjs;

          // Enemy AI tick (dormant until player has Arc-Lance + 4.5s grace window)
          const godhoodActive = megaStoryRef.current.megaEnding === 'GODHOOD';
          const combatActive = !godhoodActive && megaStoryRef.current.hasMegaWeapon && c.weaponGraceTimer <= 0;
          for (const en of megaEnemiesRef.current) {
            en.animPhase += dt * (en.state === 'ALERT' ? 2.4 : 1.0);
            en.hurtFlash = Math.max(0, en.hurtFlash - dt * 4.5);
            if (en.state === 'DEAD' || !combatActive) continue;

            const dx = cam.x - en.x;
            const dy = cam.y - en.y;
            const dist = Math.hypot(dx, dy);
            const canSee = dist < 13.5 && hasLineOfSight(en.x, en.y, cam.x, cam.y, curGrid);
            const timer = (c.enemyTimers[en.id] ?? 0) - dt;

            if (canSee) {
              if (en.state === 'IDLE') en.state = 'ALERT';
              if (en.kind === 'SPECIMEN') {
                if (dist > 1.25) {
                  const spd = 2.05 * dt;
                  const nx = en.x + (dx / dist) * spd;
                  const ny = en.y + (dy / dist) * spd;
                  const gx = Math.floor(nx);
                  const gy = Math.floor(ny);
                  const floorOk = !curFloorH || (curFloorH[gy]?.[gx] ?? 0) > -5.0;
                  if (gx > 0 && gy > 0 && gx < mw - 1 && gy < mh - 1 && curGrid[gy][gx] === 0 && floorOk) {
                    en.x = nx;
                    en.y = ny;
                  }
                } else if (timer <= 0) {
                  c.enemyTimers[en.id] = 1.25;
                  c.hp = Math.max(0, c.hp - 18);
                  c.hurtFlash = 1.0;
                  try {
                    ChiptuneAudio.playPlayerHurt?.();
                  } catch {}
                }
              } else {
                // CONSTRUCT: hovers (can cross voids), telegraphs, then fires dodgeable shock orb
                if (dist > 5.5) {
                  const spd = 1.25 * dt;
                  const nx = en.x + (dx / dist) * spd;
                  const ny = en.y + (dy / dist) * spd;
                  const gx = Math.floor(nx);
                  const gy = Math.floor(ny);
                  if (gx > 0 && gy > 0 && gx < mw - 1 && gy < mh - 1 && curGrid[gy][gx] === 0) {
                    en.x = nx;
                    en.y = ny;
                  }
                }
                if (en.state !== 'TELEGRAPH' && timer <= 0 && dist < 10.5) {
                  en.state = 'TELEGRAPH';
                  c.enemyTimers[en.id] = 0.75;
                  try {
                    ChiptuneAudio.playEnemyTelegraph?.();
                  } catch {}
                } else if (en.state === 'TELEGRAPH' && timer <= 0) {
                  en.state = 'ALERT';
                  c.enemyTimers[en.id] = 2.2;
                  if (dist > 0.3) {
                    megaProjectilesRef.current.push({
                      id: \`e-\${performance.now()}-\${Math.random()}\`,
                      owner: 'ENEMY',
                      x: en.x + (dx / dist) * 0.45,
                      y: en.y + (dy / dist) * 0.45,
                      vx: (dx / dist) * 7.5,
                      vy: (dy / dist) * 7.5,
                      life: 2.2,
                    });
                  }
                }
              }
            } else if (en.state === 'TELEGRAPH') {
              en.state = 'ALERT';
            }
            if (timer > 0) c.enemyTimers[en.id] = timer;
          }`,
  },
  {
    name: 'pass megaProjectiles to renderDungeonFrame',
    find: `            megaEnemies: layout.megastructure ? megaEnemiesRef.current : [],`,
    replace: `            megaEnemies: layout.megastructure ? megaEnemiesRef.current : [],
            megaProjectiles: layout.megastructure ? megaProjectilesRef.current : [],`,
  },
]);
