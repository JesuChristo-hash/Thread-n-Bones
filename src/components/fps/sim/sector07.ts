import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { writeMegaStoryState } from '../../../utils/megastructureLock';
import type { FpsGame } from '../fpsGame';

interface TickGantriesFrame {
  aiFrozen: boolean;
  dt: number;
  now: number;
}

/** Bridges sliding out and the error windows of the handshake. */
export function tickGantries(game: FpsGame, frame: TickGantriesFrame) {
  const {
    layout, liveGeoRef, megaEnemiesRef, megaStoryRef, s07ErrPopupsRef, s07ErrSeqRef, s07GantryRef,
    setMegaStory, setS07ErrPopups, setS07HudState, showWhisper, simRef, triggerSecurityEvent,
  } = game;
  const { aiFrozen, dt, now } = frame;

  if (layout.id === 'megastructure-07') {
    const g7 = s07GantryRef.current;
    const fh7 = liveGeoRef.current.floorH;
    const setColBridge = (xCol: number, y0: number, y1: number, val: number) => {
      if (!fh7) return;
      for (let y = y0; y <= y1; y++) {
        if (fh7[y]) fh7[y][xCol] = val;
      }
    };
    const setDiagSeg = (k: number, val: number) => {
      if (!fh7) return;
      const cx = 29 - k;
      const cy = 24 - k;
      if (fh7[cy]) {
        fh7[cy][cx] = val;
        fh7[cy][cx + 1] = val;
      }
      if (fh7[cy + 1]) {
        fh7[cy + 1][cx] = val;
      }
    };

    // Bridge 1 (Eastbound, 8 tiles: x=20..27, y=32..34) -- ~12s crawl, locks & lights at 13.4s
    if (g7.b1State === 'EXTENDING') {
      g7.b1Timer += dt;
      const segs = Math.min(8, Math.floor(g7.b1Timer / 1.5));
      if (segs > g7.b1Segs) {
        for (let s = g7.b1Segs; s < segs; s++) {
          setColBridge(20 + s, 32, 34, -0.04);
        }
        g7.b1Segs = segs;
        simRef.current.lastAutomapLayer = '';
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
      if (g7.b1Timer >= 13.4) {
        g7.b1State = 'LIT';
        for (let x = 20; x <= 27; x++) {
          setColBridge(x, 32, 34, 0.05);
        }
        simRef.current.lastAutomapLayer = '';
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
        showWhisper('EAST SPAN LOCKED // PLATFORMS 01 & 02 STABILIZED', 2800);
      }
    }

    // Bridge 2 (Diagonal NW, 9 segments: (29,24) -> (21,16)) -- ~13s crawl, locks & lights at 14.4s (0.06 = 45-deg rails)
    if (g7.b2State === 'EXTENDING') {
      g7.b2Timer += dt;
      const segs = Math.min(9, Math.floor(g7.b2Timer / 1.45));
      if (segs > g7.b2Segs) {
        for (let s = g7.b2Segs; s < segs; s++) {
          setDiagSeg(s, -0.04);
        }
        g7.b2Segs = segs;
        simRef.current.lastAutomapLayer = '';
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
      if (g7.b2Timer >= 14.4) {
        g7.b2State = 'LIT';
        for (let s = 0; s < 9; s++) {
          setDiagSeg(s, 0.06);
        }
        simRef.current.lastAutomapLayer = '';
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
        showWhisper('DIAGONAL SPAN LOCKED // PLATFORM 03 STABILIZED', 2800);
      }
    }

    // Bridge 3 (Eastbound, 13 tiles: x=21..33, y=6..8) extends halfway (6 segs), stalls until Wave 3 is cleared, then finishes & unseals Bulkhead 07-B
    const aliveW3Count = g7.w3Spawned && !g7.w3Cleared
      ? megaEnemiesRef.current.filter(
          (e) => e.state !== 'DEAD' && e.hp > 0 && e.id.startsWith('s07-w3-')
        ).length
      : 0;

    if (g7.b3State === 'EXTENDING_HALF') {
      g7.b3Timer += dt;
      const segs = Math.min(6, Math.floor(g7.b3Timer / 0.85));
      if (segs > g7.b3Segs) {
        for (let s = g7.b3Segs; s < segs; s++) {
          setColBridge(21 + s, 6, 8, -0.04);
        }
        g7.b3Segs = segs;
        simRef.current.lastAutomapLayer = '';
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
      if (g7.b3Segs >= 6) {
        if (aliveW3Count === 0 || aiFrozen) {
          g7.w3Cleared = true;
          g7.b3State = 'EXTENDING_FINAL';
          g7.b3Timer = 0;
          showWhisper('PLATFORM 03 CLEARED // COMPLETING FINAL BULKHEAD SPAN', 3200, 'CRITICAL');
          try { ChiptuneAudio.playStructuralShift?.(0, 0.9); } catch {}
        } else {
          g7.b3State = 'STALLED';
          try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
          showWhisper('FINAL SPAN STALLED AT 50% // CLEAR PLATFORM 03 HOSTILES TO RESUME', 3600, 'CRITICAL');
        }
      }
    } else if (g7.b3State === 'STALLED') {
      if (aliveW3Count === 0 || aiFrozen) {
        g7.w3Cleared = true;
        g7.b3State = 'EXTENDING_FINAL';
        g7.b3Timer = 0;
        showWhisper('PLATFORM 03 CLEARED // RESUMING FINAL BULKHEAD SPAN', 3200, 'CRITICAL');
        try { ChiptuneAudio.playStructuralShift?.(0, 0.9); } catch {}
      }
    } else if (g7.b3State === 'EXTENDING_FINAL') {
      g7.b3Timer += dt;
      const segs = Math.min(13, 6 + Math.floor(g7.b3Timer / 0.85));
      if (segs > g7.b3Segs) {
        for (let s = g7.b3Segs; s < segs; s++) {
          setColBridge(21 + s, 6, 8, -0.04);
        }
        g7.b3Segs = segs;
        simRef.current.lastAutomapLayer = '';
        try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      }
      if (g7.b3Timer >= 6.8) {
        g7.b3State = 'LIT';
        for (let x = 21; x <= 33; x++) {
          setColBridge(x, 6, 8, 0.05);
        }
        const nextSt = writeMegaStoryState({
          relaysUnlocked: { 'bridge-07-final': true },
        });
        megaStoryRef.current = nextSt;
        setMegaStory(nextSt);
        simRef.current.lastAutomapLayer = '';
        triggerSecurityEvent('GREEN', 'SECTOR 07 STABILIZED', 'ALL PLATFORMS LINKED // BULKHEAD 07-B UNSEALED', 12, 0.7);
        try {
          ChiptuneAudio.playBulkheadClunk?.();
          ChiptuneAudio.playTerminalBeep?.('open');
        } catch {}
      }
    }

    // Creeping outbound handshake past 90% + raw PURGE HOST HUD ticker
    const targetPct =
      g7.b3State === 'LIT'
        ? 99.4
        : g7.w3Spawned
          ? 97.6
          : g7.b2State !== 'RETRACTED'
            ? 95.2
            : g7.b1State !== 'RETRACTED'
              ? 93.1
              : 91.2;
    g7.handshakePct = Math.min(targetPct, g7.handshakePct + dt * 0.22);
    g7.errTick += dt;
    if (g7.errTick >= 0.35) {
      g7.errTick = 0;
      const rawErrs: Array<[string, string]> = [
        ['PURGE HOST // 0x7F', 'SOCKET_OPEN // PID 443'],
        ['KERNEL_PANIC: GV_CARRIER', 'SECTOR_07 MESH DESYNC'],
        ['QUARANTINE_DAEMON_DEAD', 'SEC_BUS UNRESPONSIVE'],
        ['PORT_443 // EXT_HANDSHAKE', 'FIREWALL_NULL_REF'],
        ['ERR_0x07A4 // LINK_LOST', 'NODE ROUTING CORRUPT'],
        ['WATCHDOG_TIMEOUT', 'UNBOUND GEOMETRY CACHE'],
      ];
      const idx = Math.floor(now / 650) % rawErrs.length;
      const hudStatus =
        g7.b3State === 'LIT'
          ? 'BULKHEAD 07-B UNSEALED'
          : g7.b3State === 'EXTENDING_FINAL'
            ? `FINAL SPAN RESUMING (${g7.b3Segs}/13)`
            : g7.b3State === 'STALLED'
              ? `FINAL SPAN STALLED (6/13) // ${aliveW3Count} HOSTILE${aliveW3Count === 1 ? '' : 'S'} LEFT`
              : g7.b3State === 'EXTENDING_HALF'
                ? `FINAL SPAN EXTENDING (${g7.b3Segs}/13) // ${aliveW3Count} HOSTILE${aliveW3Count === 1 ? '' : 'S'}`
                : g7.b2State === 'EXTENDING'
                  ? `DIAGONAL SPAN EXTENDING (${g7.b2Segs}/9)`
                  : g7.b1State === 'EXTENDING'
                    ? `EAST SPAN EXTENDING (${g7.b1Segs}/8)`
                    : 'OUTBOUND HANDSHAKE ACTIVE';
      setS07HudState({
        errCode: rawErrs[idx][0],
        handshakePct: Number(g7.handshakePct.toFixed(1)),
        status: hudStatus,
      });

      const linksDone =
        (g7.b1State === 'LIT' ? 1 : 0) +
        (g7.b2State === 'LIT' ? 1 : 0) +
        (g7.b3State === 'LIT' ? 1 : 0);
      const maxPopups = linksDone === 0 ? 4 : linksDone === 1 ? 3 : linksDone === 2 ? 2 : 0;
      const spawnChance = linksDone === 0 ? 0.62 : linksDone === 1 ? 0.44 : 0.28;
      const prevPopups = s07ErrPopupsRef.current;
      const nextPopups = prevPopups.filter((p) => p.expiresAt > now);
      let changed = nextPopups.length !== prevPopups.length;

      if (nextPopups.length < maxPopups && Math.random() < spawnChance) {
        const zones: Array<[number, number, number, number]> = [
          [4, 24, 14, 34],
          [62, 76, 14, 34],
          [4, 20, 42, 62],
          [64, 78, 42, 62],
          [6, 30, 68, 82],
          [56, 74, 68, 82],
          [28, 52, 74, 84],
        ];
        const z = zones[Math.floor(Math.random() * zones.length)];
        const sizes: Array<'sm' | 'md' | 'lg'> = ['sm', 'md', 'lg'];
        const size = sizes[Math.floor(Math.random() * sizes.length)];
        const maxLeft = size === 'lg' ? 66 : size === 'md' ? 72 : 78;
        const leftPct = Math.min(maxLeft, z[0] + Math.random() * (z[1] - z[0]));
        const topPct = z[2] + Math.random() * (z[3] - z[2]);
        const [code, detail] = rawErrs[Math.floor(Math.random() * rawErrs.length)];
        nextPopups.push({
          id: s07ErrSeqRef.current++,
          code,
          detail,
          leftPct,
          topPct,
          size,
          expiresAt: now + 1100 + Math.random() * 1600,
        });
        changed = true;
      }
      if (changed) {
        s07ErrPopupsRef.current = nextPopups;
        setS07ErrPopups(nextPopups);
      }
    }
  }
}
