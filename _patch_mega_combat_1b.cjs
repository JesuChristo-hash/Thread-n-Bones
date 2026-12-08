const fs = require('fs');

const filePath = 'src/components/FirstPersonTestScreen.tsx';
let src = fs.readFileSync(filePath, 'utf8');

function replaceAnchor(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Import FpsMegaEnemy & FpsMegaWeaponState
replaceAnchor(
  'fpsRenderer imports',
  `} from '../utils/fpsRenderer';`,
  `  FpsMegaEnemy,
  FpsMegaWeaponState,
} from '../utils/fpsRenderer';`
);

// 2. Add combat refs right before stalkerRef
replaceAnchor(
  'combat refs',
  `  const stalkerRef = useRef<FpsStalkerState>({`,
  `  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);
  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 4,
    maxCharge: 4,
  });
  const megaCombatRef = useRef({
    hp: 100,
    maxHp: 100,
    hurtFlash: 0,
    hitmarker: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    stalkerStunTimer: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const [megaHudCombat, setMegaHudCombat] = useState({ hp: 100, charge: 4, hurtFlash: 0, hitmarker: 0 });
  const megaHudSyncRef = useRef(0);

  const seedMegaEnemiesForLayout = useCallback((ly: DungeonLayout) => {
    if (!ly.megastructure) {
      megaEnemiesRef.current = [];
      return;
    }
    const depth = ly.megaDepth ?? 0;
    const list: FpsMegaEnemy[] = [];
    if (depth === 2) {
      list.push(
        { id: 's02-spec-1', kind: 'SPECIMEN', x: 9.5, y: 12.5, hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, animPhase: 0 },
        { id: 's02-cons-1', kind: 'CONSTRUCT', x: 22.5, y: 18.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, animPhase: 1.4 }
      );
    } else if (depth === 3) {
      list.push(
        { id: 's03-spec-1', kind: 'SPECIMEN', x: 10.5, y: 10.5, hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, animPhase: 0.2 },
        { id: 's03-spec-2', kind: 'SPECIMEN', x: 21.5, y: 21.5, hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, animPhase: 1.7 },
        { id: 's03-cons-1', kind: 'CONSTRUCT', x: 21.5, y: 10.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, animPhase: 0.9 },
        { id: 's03-cons-2', kind: 'CONSTRUCT', x: 10.5, y: 21.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, animPhase: 2.3 }
      );
    }
    megaEnemiesRef.current = list;
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.hurtFlash = 0;
    megaCombatRef.current.hitmarker = 0;
    megaCombatRef.current.stalkerStunTimer = 0;
    megaCombatRef.current.enemyTimers = {};
    megaWeaponRef.current.charge = 4;
    setMegaHudCombat({ hp: 100, charge: 4, hurtFlash: 0, hitmarker: 0 });
  }, []);

  const hasLineOfSight = useCallback((x0: number, y0: number, x1: number, y1: number, grid: number[][]) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.2) return true;
    const steps = Math.ceil(dist * 5);
    const mw = grid[0]?.length || 32;
    const mh = grid.length || 32;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const gx = Math.floor(x0 + dx * t);
      const gy = Math.floor(y0 + dy * t);
      if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) return false;
      const tile = grid[gy]?.[gx] ?? 1;
      if (tile === 1 || tile === 2 || tile === 6 || tile === 8 || tile === 9) return false;
    }
    return true;
  }, []);

  const fireMegaWeapon = useCallback(() => {
    if (!layoutRef.current.megastructure) return;
    if (!megaStoryRef.current.hasMegaWeapon) return;
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if (c.fireCooldown > 0 || w.charge < 1) return;

    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.28;
    try {
      ChiptuneAudio.playArcLanceFire?.();
    } catch {}

    const cam = camRef.current;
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
          'NORMAL'
        );
      } else {
        best.state = 'ALERT';
        try {
          ChiptuneAudio.playEnemyHit?.(false);
        } catch {}
      }
    }
  }, [hasLineOfSight, showWhisper]);

  const stalkerRef = useRef<FpsStalkerState>({`
);

// 3. Seed enemies whenever layout resets
replaceAnchor(
  'seed enemies on layout init',
  `    if (layout.megastructure && stalkerEnabledRef.current) {`,
  `    seedMegaEnemiesForLayout(layout);
    if (layout.megastructure && stalkerEnabledRef.current) {`
);

// 4. Wire WEAPON_CACHE terminal pickup
replaceAnchor(
  'WEAPON_CACHE pickup',
  `      } else if (term.unlockLayerId && liveGeoRef.current.layerId !== term.unlockLayerId) {`,
  `      } else if (term.kind === 'WEAPON_CACHE' && !curStory.hasMegaWeapon) {
        patch.hasMegaWeapon = true;
        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.charge = 4;
        try {
          ChiptuneAudio.playWeaponEquip?.();
        } catch {}
        pushGvComm('GV // "Good. An arc-lance. Clear any legacy maintenance interference in your path."', 6800);
        showWhisper('ARC-LANCE MK-IV EQUIPPED // LMB OR [F] TO FIRE', 3600, 'CRITICAL');
      } else if (term.unlockLayerId && liveGeoRef.current.layerId !== term.unlockLayerId) {`
);

// 5. Add [F] keybind for firing Arc-Lance
replaceAnchor(
  'F keybind to fire',
  `      if (k === 'e' || k === ' ' || k === 'enter') {`,
  `      if (k === 'f' && !e.repeat && layout.megastructure && megaStoryRef.current.hasMegaWeapon && !modalPausedRef.current) {
        e.preventDefault();
        fireMegaWeapon();
        return;
      }

      if (k === 'e' || k === ' ' || k === 'enter') {`
);

// 6. Tick weapon cooldown/recharge, enemy AI, player integrity, and Surveyor stun in main loop
replaceAnchor(
  'combat loop tick',
  `        if (layout.megastructure && stalkerEnabledRef.current && stalkerRef.current.active) {`,
  `        if (layout.megastructure) {
          const c = megaCombatRef.current;
          const w = megaWeaponRef.current;
          w.equipped = megaStoryRef.current.hasMegaWeapon;
          w.fireFlash = Math.max(0, w.fireFlash - dt * 5.5);
          w.recoil = Math.max(0, w.recoil - dt * 4.8);
          c.fireCooldown = Math.max(0, c.fireCooldown - dt);
          c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
          c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
          if (w.charge < w.maxCharge) {
            c.rechargeAcc += dt;
            if (c.rechargeAcc >= 1.15) {
              c.rechargeAcc = 0;
              w.charge = Math.min(w.maxCharge, w.charge + 1);
            }
          } else {
            c.rechargeAcc = 0;
          }

          // Enemy AI tick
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
          }

          // Emergency sector reboot at 0% Suit Integrity
          if (c.hp <= 0) {
            c.hp = 100;
            c.hurtFlash = 1.0;
            cam.x = layout.start.x + 0.5;
            cam.y = layout.start.y + 0.5;
            showWhisper('SUIT INTEGRITY CRITICAL // SECTOR REBOOT', 2800, 'CRITICAL');
            seedMegaEnemiesForLayout(layout);
          }

          // Throttled HUD sync (~15Hz)
          megaHudSyncRef.current += dt;
          if (megaHudSyncRef.current >= 0.065) {
            megaHudSyncRef.current = 0;
            setMegaHudCombat({
              hp: Math.round(c.hp),
              charge: w.charge,
              hurtFlash: c.hurtFlash,
              hitmarker: c.hitmarker,
            });
          }

          if (c.stalkerStunTimer > 0) {
            c.stalkerStunTimer = Math.max(0, c.stalkerStunTimer - dt);
          }
        }

        if (layout.megastructure && stalkerEnabledRef.current && stalkerRef.current.active && megaCombatRef.current.stalkerStunTimer <= 0) {`
);

// 7. Pass megaEnemies & megaWeapon into renderDungeonFrame
replaceAnchor(
  'renderDungeonFrame params',
  `            stalker: layout.megastructure && stalkerEnabledRef.current ? stalkerRef.current : null,`,
  `            stalker: layout.megastructure && stalkerEnabledRef.current ? stalkerRef.current : null,
            megaEnemies: layout.megastructure ? megaEnemiesRef.current : [],
            megaWeapon: layout.megastructure ? { ...megaWeaponRef.current, equipped: megaStoryRef.current.hasMegaWeapon } : null,`
);

// 8. Left-click fires Arc-Lance when pointer-locked and not interacting with a terminal/bulkhead
replaceAnchor(
  'pointerUp fire weapon',
  `    if (wasLocked && totalDist < 6 && interactTargetRef.current && !modalPausedRef.current) {
      interactWithCurrentTarget();
    }`,
  `    if (wasLocked && totalDist < 6 && !modalPausedRef.current) {
      if (interactTargetRef.current) {
        interactWithCurrentTarget();
      } else if (layout.megastructure && megaStoryRef.current.hasMegaWeapon) {
        fireMegaWeapon();
      }
    }`
);

// 9. Add Suit Integrity + Arc-Lance Charge HUD & hit vignette right after the top-left facility plaque
replaceAnchor(
  'mega combat HUD overlay',
  `      {/* Top-Left: Facility Telemetry Plaque vs Diegetic Location Plaque */}`,
  `      {/* Megastructure Combat Vignette & Hitmarker */}
      {isMega && megaHudCombat.hurtFlash > 0.02 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            boxShadow: \`inset 0 0 120px rgba(220, 38, 38, \${Math.min(0.85, megaHudCombat.hurtFlash * 0.75)})\`,
          }}
        />
      )}
      {isMega && megaStory.hasMegaWeapon && (
        <div className="absolute left-4 bottom-4 z-20 pointer-events-none font-mono bg-[#0a0e13]/90 border border-[#334155] border-l-2 border-l-[#38bdf8] px-3 py-2 min-w-[190px]">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-1">
            <span>SUIT INTEGRITY</span>
            <span className={megaHudCombat.hp <= 30 ? 'text-[#ef4444] font-bold' : 'text-[#e2e8f0]'}>
              {megaHudCombat.hp}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#1e293b] mb-2">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: \`\${megaHudCombat.hp}%\`,
                backgroundColor: megaHudCombat.hp <= 30 ? '#ef4444' : '#cbd5e1',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8]">
            <span>ARC-LANCE</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={
                    i < megaHudCombat.charge
                      ? 'inline-block w-3 h-1.5 bg-[#38bdf8]'
                      : 'inline-block w-3 h-1.5 bg-[#1e293b]'
                  }
                />
              ))}
            </div>
          </div>
        </div>
      )}
      {isMega && megaHudCombat.hitmarker > 0.05 && (
        <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-[#38bdf8] rotate-45 opacity-90" />
        </div>
      )}

      {/* Top-Left: Facility Telemetry Plaque vs Diegetic Location Plaque */}`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: Pass 1B patched into FirstPersonTestScreen.tsx');
