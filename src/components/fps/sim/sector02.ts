import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { FpsMegaEnemy } from '../../../utils/fpsRenderer';
import type { FpsGame } from '../fpsGame';

/** One more guard for the lockdown in Sector 02. */
export function spawnCoreGuard(game: FpsGame, preferredKind?: 'SPECIMEN' | 'CONSTRUCT', slotIdx?: number) {
  const { camRef, megaEnemiesRef, megaEnemyAiRef, sector02SpawnerRef } = game;

  const spots: Array<{ x: number; y: number }> = [
    { x: 7.5, y: 16.5 },
    { x: 23.5, y: 16.5 },
    { x: 7.5, y: 19.5 },
    { x: 23.5, y: 19.5 },
    { x: 7.5, y: 22.5 },
    { x: 23.5, y: 22.5 },
    { x: 13.5, y: 13.5 },
    { x: 17.5, y: 13.5 },
    { x: 13.5, y: 25.5 },
    { x: 17.5, y: 25.5 },
  ];
  const cam = camRef.current;
  const ranked = spots
    .map((s) => ({ ...s, d: Math.hypot(s.x - cam.x, s.y - cam.y) }))
    .sort((a, b) => b.d - a.d);
  const farPool = ranked.slice(0, 6);
  const pick =
    (slotIdx !== undefined
      ? farPool[slotIdx % farPool.length]
      : farPool[Math.floor(Math.random() * farPool.length)]) || ranked[0];

  const serial = ++sector02SpawnerRef.current.serial;
  const kind: 'SPECIMEN' | 'CONSTRUCT' =
    preferredKind ?? (serial % 3 === 0 ? 'CONSTRUCT' : 'SPECIMEN');
  const id = `s02-sec-${kind.toLowerCase()}-${serial}-${Date.now().toString(36)}`;
  const enemy: FpsMegaEnemy = {
    id,
    kind,
    x: pick.x,
    y: pick.y,
    hp: kind === 'CONSTRUCT' ? 5 : 4,
    maxHp: kind === 'CONSTRUCT' ? 5 : 4,
    state: 'IDLE',
    hurtFlash: 0,
    flinch: 0,
    telegraphCharge: 0,
    hoverOffset: kind === 'CONSTRUCT' ? 0.32 : undefined,
    deathDropZ: kind === 'CONSTRUCT' ? 0 : undefined,
    animPhase: (serial * 0.73) % (Math.PI * 2),
  };
  megaEnemiesRef.current = [...megaEnemiesRef.current, enemy];
  megaEnemyAiRef.current[id] = {
    attackCd: 0.55 + (serial % 3) * 0.2,
    telegraphTimer: 0,
    telegraphMax: 0.6,
    strafeDir: serial % 2 === 0 ? 1 : -1,
    strafeSwapTimer: 1.5,
    lastSeenX: cam.x,
    lastSeenY: cam.y,
    memoryTimer: 16,
    stuckTimer: 0,
    volleyCount: 0,
    aggroed: true,
  };
}

/** The lockdown round the core begins. */
export function beginCoreLockdown(game: FpsGame) {
  const {
    megaCombatRef, megaEnemiesRef, megaEnemyAiRef, megaProjectilesRef, pushGvComm, sector02SpawnerRef,
    showWhisper, spawnSector02SingleEnemy,
  } = game;

  sector02SpawnerRef.current = { breatherCd: 0, inBreather: false, waveNum: 1, serial: 0 };
  megaEnemiesRef.current = [];
  megaEnemyAiRef.current = {};
  megaProjectilesRef.current = [];
  const wave1Kinds: Array<'SPECIMEN' | 'CONSTRUCT'> = [
    'SPECIMEN',
    'CONSTRUCT',
    'SPECIMEN',
    'CONSTRUCT',
    'SPECIMEN',
  ];
  wave1Kinds.forEach((k, i) => spawnSector02SingleEnemy(k, i));
  megaCombatRef.current.weaponGraceTimer = 0;
  try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
  showWhisper('CORRIDOR SEALED // CLEAR WAVE TO OPEN CORE OVERRIDE WINDOW', 4200, 'CRITICAL');
  pushGvComm('GV // "Antibodies. You\'ll have to fend them off in order to finish the packet transfer."', 7600);
}

/** Keeps guards coming while the core is worked on. */
export function tickCoreLockdown(game: FpsGame, dt: number, aiFrozen: boolean) {
  const {
    layoutRef, liveGeoRef, megaEnemiesRef, megaStoryRef, sector02SpawnerRef, showWhisper,
    spawnSector02SingleEnemy,
  } = game;

  if (
    aiFrozen ||
    layoutRef.current.id !== 'megastructure-02' ||
    liveGeoRef.current.layerId !== '02-COMBAT-LOCKED' ||
    megaStoryRef.current.relaysUnlocked['core-02']
  ) {
    return;
  }
  let alive = 0;
  for (const en of megaEnemiesRef.current) {
    if (en.state !== 'DEAD') alive += 1;
  }
  const sp = sector02SpawnerRef.current;
  if (alive === 0) {
    if (!sp.inBreather) {
      sp.inBreather = true;
      sp.breatherCd = 14.0;
      showWhisper('DECK CLEAR // BREATHER WINDOW OPEN — ACCESS CORE TERMINAL', 3600, 'CRITICAL');
    } else {
      sp.breatherCd -= dt;
      if (sp.breatherCd <= 0) {
        sp.inBreather = false;
        sp.waveNum += 1;
        const waveCount = Math.min(10, 4 + sp.waveNum);
        const waveKinds: Array<'SPECIMEN' | 'CONSTRUCT'> = [];
        for (let i = 0; i < waveCount; i++) {
          const isConstruct =
            sp.waveNum % 2 === 0
              ? i % 5 === 0 || i % 5 === 2
              : i % 5 === 1 || i % 5 === 3;
          waveKinds.push(isConstruct ? 'CONSTRUCT' : 'SPECIMEN');
        }
        waveKinds.forEach((k, i) => spawnSector02SingleEnemy(k, i));
        showWhisper(
          `SECURITY WAVE ${sp.waveNum} INBOUND (${waveCount} HOSTILES) // CLEAR DECK FOR NEXT WINDOW`,
          3200,
          'CRITICAL'
        );
      }
    }
  } else if (sp.inBreather) {
    sp.inBreather = false;
    sp.breatherCd = 0;
  }
}
