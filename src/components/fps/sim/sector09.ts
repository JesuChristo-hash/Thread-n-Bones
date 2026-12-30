import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { writeMegaStoryState } from '../../../utils/megastructureLock';
import type { FpsGame } from '../fpsGame';

interface TickBreakersFrame {
  dt: number;
}

/** The four relays round the breaker, and the clock. */
export function tickBreakers(game: FpsGame, frame: TickBreakersFrame) {
  const {
    layout, megaEnemiesRef, megaStoryRef, pushGvComm, s09RelayStateRef, setMegaStory, setS09LiveClock,
    setS09LocalClock, setS09RelaysAlive, showWhisper,
  } = game;
  const { dt } = frame;

  if (layout.id === 'megastructure-09') {
    const r9 = s09RelayStateRef.current;
    r9.clockTick += dt;
    if (r9.clockTick >= 1.0) {
      r9.clockTick = 0;
      setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
      setS09LocalClock(new Date().toLocaleTimeString());
    }

    const relays = megaEnemiesRef.current.filter((e) => e.id.startsWith('s09-relay-'));
    if (relays.length > 0) {
      const alive = relays.filter((e) => e.state !== 'DEAD' && e.hp > 0).length;
      if (alive < r9.lastAlive) {
        r9.lastAlive = alive;
        setS09RelaysAlive(alive);
        try { ChiptuneAudio.playStructuralShift?.(0, 0.72); } catch {}
        if (alive > 0 && !r9.warnedFirst && !megaStoryRef.current.megaEnding) {
          r9.warnedFirst = true;
          pushGvComm('GV // "Wait — what are you doing? Step away from the relays."', 6800);
        }
        if (alive === 0 && !megaStoryRef.current.megaEnding) {
          const next = writeMegaStoryState({
            megaEnding: 'SEVERANCE',
            gvSevered: true,
            gvUploaded: false,
            zealotBulkheadLocked: true,
          });
          megaStoryRef.current = next;
          setMegaStory(next);
          pushGvComm('GV // "No — don\'t leave me in the— [CARRIER LOST]"', 6200);
          showWhisper('SEVERANCE // ALL FIREWALLS DESTROYED — BULKHEAD 09-B RELEASED', 5200, 'CRITICAL');
          try {
            ChiptuneAudio.playStructuralShift?.(0, 1.0);
            ChiptuneAudio.playBulkheadClunk?.();
          } catch {}
        }
      }
    }
  }
}
