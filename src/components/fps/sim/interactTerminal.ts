import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaTerminal } from '../../../data/dungeonLayouts';
import { FpsMegaEnemy } from '../../../utils/fpsRenderer';
import { createMegaEnemyAiMap } from '../../../utils/megaCombat';
import { writeMegaStoryState, type MegaStoryState } from '../../../utils/megastructureLock';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer } from '../fpsGeo';

interface UseTerminalFrame {
  tgt: { kind: "TERMINAL"; id: string; title: string; subtitle: string; verb: string; terminal: MegaTerminal; };
}

/** Everything a terminal can be: logs, locks, lockers, stations and anchors. */
export function useTerminal(game: FpsGame, frame: UseTerminalFrame) {
  const {
    ARC_LANCE_MAX_CHARGE, S08_ANCHOR_CALIBRATION_SEC, adsHeldRef, camRef, layoutRef, liveGeoRef,
    medStationUsesRef, megaCombatRef, megaEnemiesRef, megaEnemyAiRef, megaProjectilesRef, megaStoryRef,
    megaWeaponRef, nachtGameOverRef, nachtMinimapHiddenRef, nachtStatsOpenRef, pushGvComm, rangeArmedRef,
    s06AmberRef, s06SurveyorRef, s07GantryRef, s08BreachTimerRef, s08BreachedRef, s08PendingBreachRef,
    s08VaultRef, seedMegaEnemiesForLayout, setActiveTerminal, setGvInstallAnim, setIsAds, setMegaStory,
    setNachtGameOver, setNachtMinimapHidden, setNachtStatsOpen, setRangeArmed, setS06AmberFlood,
    setS08HudState, setS09LiveClock, setS09LocalClock, setShowRangeMenu, setTerminalEntryIdx,
    showWhisper, simRef, stalkerRef, triggerS08LoopbackBreachRef, triggerSecurityEvent,
  } = game;
  const { tgt } = frame;

  const term = tgt.terminal;
  const curStory = megaStoryRef.current;
  const patch: Partial<MegaStoryState> = {
    readLogs: [...curStory.readLogs, term.id],
  };
  if (term.id === 'term-08-proof') {
    if (!curStory.s06BreachLogDecoded) {
      showWhisper('TERMINAL DEAD // SECTOR 06 BREACH TRACE NOT ON RECORD', 2800, 'CRITICAL');
      return;
    }
    if (!curStory.gvProofFound) {
      patch.gvProofFound = true;
      showWhisper('ARCHIVE COPIED // PROOF OF GREAT VENUTIAN DECEPTION ACQUIRED', 3800, 'CRITICAL');
    }
  } else if (term.id === 'term-09-core' || term.id === 'term-09-sever' || term.id === 'term-09-third') {
    if (term.id === 'term-09-third' && !curStory.s06BreachLogDecoded) {
      showWhisper('TERMINAL DEAD // SECTOR 06 BREACH TRACE NOT ON RECORD', 2800, 'CRITICAL');
      return;
    }
    setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
    setS09LocalClock(new Date().toLocaleTimeString());
  } else if (term.kind === 'GV_UPLOAD' && (!curStory.gvUploaded || (layoutRef.current.id === 'megastructure-02' && !curStory.hasMegaWeapon))) {
    if (layoutRef.current.id === 'megastructure-02') {
      patch.gvUploaded = true;
      patch.hasMegaWeapon = true;
      const nextStory = writeMegaStoryState(patch);
      megaStoryRef.current = nextStory;
      setMegaStory(nextStory);
      megaWeaponRef.current.equipped = true;
      megaWeaponRef.current.equipAnim = 0.001;
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.shield = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 1.35;
      megaCombatRef.current.weaponGraceTimer = 0;
      setGvInstallAnim(true);
      window.setTimeout(() => {
        setGvInstallAnim(false);
        if (layoutRef.current.id === 'megastructure-02' && liveGeoRef.current.layerId === '02-ARMED') {
          triggerSecurityEvent(
            'YELLOW',
            'SECURITY THREAT DETECTED',
            'UNAUTHORIZED VISOR CARRIER // SECTOR DEFENSE PRIMING',
            13,
            0.85
          );
        }
      }, 1350);
      if (liveGeoRef.current.layerId === '02-INIT' && layoutRef.current.megaLayers?.['02-ARMED']) {
        const armedGeo = buildLiveGeoForLayer(layoutRef.current, '02-ARMED');
        liveGeoRef.current = armedGeo;
        simRef.current.shiftStates = armedGeo.shiftStates;
        simRef.current.lastAutomapLayer = '';
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
      }
      try {
        ChiptuneAudio.playWeaponEquip?.();
      } catch {}
      showWhisper('GV UPLINK MOUNTED // ARC-LANCE MK-IV & SUIT SHIELD DISPENSED', 4200, 'CRITICAL');
      return;
    } else {
      patch.gvUploaded = true;
      setGvInstallAnim(true);
      window.setTimeout(() => setGvInstallAnim(false), 2600);
      try {
        ChiptuneAudio.playStructuralShift?.(0, 0.55);
      } catch {}
      pushGvComm('GV // "Link established! I am in your visor. Bulkhead 02-B is yours — keep descending."', 7600);
      showWhisper('HUD UPLINK // "GV" MODULE MOUNTED', 3400, 'CRITICAL');
    }
  } else if (term.id === 'term-range-respawn') {
    try {
      ChiptuneAudio.playTerminalBeep?.('open');
    } catch {}
    setShowRangeMenu(true);
    return;
  } else if (term.id === 'term-nacht-respawn') {
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    nachtStatsOpenRef.current = false;
    setNachtStatsOpen(false);
    nachtMinimapHiddenRef.current = false;
    setNachtMinimapHidden(false);
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.maxHp = 100;
    megaCombatRef.current.maxShield = 0;
    megaCombatRef.current.shield = 0;
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
    seedMegaEnemiesForLayout(layoutRef.current);
    megaCombatRef.current.weaponGraceTimer = 2.5;
    simRef.current.lastAutomapLayer = '';
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      ChiptuneAudio.playNachtBunker?.(0.8);
    } catch {}
    showWhisper('OUTPOST RESET // WAVE I INITIALIZED', 2200, 'CRITICAL');
    return;
  } else if (term.id === 'term-range-lance' || term.id === 'term-nacht-lance') {
    if (rangeArmedRef.current) {
      rangeArmedRef.current = false;
      setRangeArmed(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.equipAnim = 0;
      megaCombatRef.current.equipBoot = 0;
      megaCombatRef.current.weaponGraceTimer = 0;
      megaProjectilesRef.current = [];
      adsHeldRef.current = false;
      setIsAds(false);
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      showWhisper('TEST ARC-LANCE STOWED // WORK-LAMP ACTIVE', 2400, 'CRITICAL');
      return;
    }
    rangeArmedRef.current = true;
    setRangeArmed(true);
    megaWeaponRef.current.equipped = true;
    megaWeaponRef.current.equipAnim = 0.001;
    megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.manualVent = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.shield = 100;
    megaCombatRef.current.hpRegenDelay = 0;
    megaCombatRef.current.hpRegenerating = false;
    megaCombatRef.current.equipBoot = 1.25;
    megaCombatRef.current.weaponGraceTimer = 4.5;
    try {
      ChiptuneAudio.playWeaponEquip?.();
    } catch {}
    showWhisper('TEST ARC-LANCE EQUIPPED // 4.5s GRACE WINDOW', 2800, 'CRITICAL');
    return;
  } else if (term.kind === 'WEAPON_CACHE') {
    if (!curStory.hasMegaWeapon) {
      patch.hasMegaWeapon = true;
      const nextStory = writeMegaStoryState(patch);
      megaStoryRef.current = nextStory;
      setMegaStory(nextStory);
      megaWeaponRef.current.equipped = true;
      megaWeaponRef.current.equipAnim = 0.001;
      megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.manualVent = false;
      megaWeaponRef.current.overheatTimer = 0;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.shield = 100;
      megaCombatRef.current.hpRegenDelay = 0;
      megaCombatRef.current.hpRegenerating = false;
      megaCombatRef.current.equipBoot = 1.35;
      megaCombatRef.current.weaponGraceTimer = 4.5;
      try {
        ChiptuneAudio.playWeaponEquip?.();
      } catch {}
      pushGvComm('GV // "Good. An arc-lance. Clear any legacy maintenance interference in your path."', 6800);
      showWhisper('ARC-LANCE MK-IV EQUIPPED // LMB OR [F] TO FIRE', 3600, 'CRITICAL');
    } else {
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
    }
    return;
  } else if (term.kind === 'MED_STATION') {
    const maxUses = term.maxUses ?? 2;
    const remaining = medStationUsesRef.current[term.id] ?? maxUses;
    if (remaining <= 0) {
      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
      showWhisper('MED-STATION DEPLETED // NO CHARGES REMAINING', 2200);
      return;
    }
    const c = megaCombatRef.current;
    if (c.hp >= c.maxHp) {
      try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
      showWhisper('VITAL INTEGRITY ALREADY AT 100%', 2000);
      return;
    }
    c.hp = c.maxHp;
    const nextRem = remaining - 1;
    medStationUsesRef.current[term.id] = nextRem;
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    try { ChiptuneAudio.playTerminalBeep?.('open'); } catch {}
    showWhisper(`MED-GEL DISPENSED // VITAL 100% [${nextRem}/${maxUses} LEFT]`, 2600, 'CRITICAL');
    return;
  } else if (term.unlockLayerId && liveGeoRef.current.layerId !== term.unlockLayerId) {
    const nextGeo = buildLiveGeoForLayer(layoutRef.current, term.unlockLayerId);
    if (nextGeo) {
      liveGeoRef.current = nextGeo;
      simRef.current.shiftStates = nextGeo.shiftStates;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.55);
      } catch {}
      showWhisper('COUNTERWEIGHTS RELEASED // WEST RADIAL FOLD UNSEALED', 3600, 'CRITICAL');
    }
  }
  const S06_DISTRESS_IDS = ['term-06-d1', 'term-06-d2', 'term-06-d3', 'term-06-d4'];
  let openedTerm: MegaTerminal = term;

  if (S06_DISTRESS_IDS.includes(term.id)) {
    const readSet = new Set([...curStory.readLogs, term.id]);
    const seenCount = S06_DISTRESS_IDS.filter((id) => readSet.has(id)).length;
    const alreadyFinal = curStory.s06FinalTerminalId === term.id;
    const alreadyDecoded = Boolean(curStory.s06BreachLogDecoded);
    const becomingFinal = seenCount >= 4 && !alreadyDecoded;
    const isFinalLog = alreadyFinal || becomingFinal || alreadyDecoded;

    const nowDt = new Date();
    const sysClock = nowDt.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const sysMs = String(nowDt.getMilliseconds()).padStart(3, '0');
    const isoStamp = `${nowDt.toISOString().slice(0, 10)} ${sysClock}.${sysMs}`;

    if (isFinalLog) {
      patch.s06BreachLogDecoded = true;
      if (becomingFinal || !curStory.s06FinalTerminalId) {
        patch.s06FinalTerminalId = term.id;
      }
      openedTerm = {
        ...term,
        header: 'BREACH TRACE RECONSTRUCTED // OUTBOUND: OPEN',
        entries: [
          {
            stamp: `SYS_CLK ${isoStamp} // OUTBOUND: OPEN`,
            lines: [
              'PACKET STREAM ASSEMBLED (4/4 NODES) -- SECURITY DAEMON: DEAD',
              'HOST PORT 443 SOCKET STATUS: OUTBOUND: OPEN',
              '------------------------------------------------------------',
              'INCIDENT SUMMARY // QUARANTINE WARD BREACH:',
              'The Supra Firewall in Sector 05 was not isolating an intruder.',
              'It was sealing a parasitic visor-carrier payload ("GV") inside',
              'Cold Storage before an external handshake could complete.',
              'Every relay and core you bypassed re-indexed the outbound bridge.',
              '------------------------------------------------------------',
              `LIVE SYSTEM CLOCK MATCH: ${sysClock} (LOCAL HOST VERIFIED)`,
              'OVERRIDE TOKEN WRITTEN TO VISOR CACHE -- SECTOR 09 OPTIONS UNLOCKED.',
            ],
          },
        ],
      };
      if (becomingFinal) {
        showWhisper('BREACH LOG DECODED (4/4) // SECTOR 09 OVERRIDE TOKEN ACQUIRED', 4400, 'CRITICAL');
      } else {
        showWhisper('BREACH TRACE ON RECORD (4/4) // SECTOR 09 OVERRIDE READY', 3200, 'CRITICAL');
      }
    } else {
      const tracePct = seenCount === 1 ? 31 : seenCount === 2 ? 64 : 91;
      const hopLabel = seenCount === 1 ? 'HOP_04' : seenCount === 2 ? 'HOP_07' : 'HOP_11';
      const outState =
        seenCount === 1
          ? 'OUTBOUND: PENDING -> PROBING'
          : seenCount === 2
            ? 'OUTBOUND: HANDSHAKE -> CREEPING'
            : 'OUTBOUND: SYN_ACK -> ALMOST OPEN';
      const hexSeed = term.id.slice(-2).toUpperCase();
      openedTerm = {
        ...term,
        header: `UNFORMATTED DISTRESS STREAM // NODE ${seenCount}/4`,
        entries: [
          {
            stamp: `RAW_PKT // ${isoStamp}`,
            lines: [
              `0x4F${hexSeed}::ERR_NO_SEC_DAEMON  CLK=${sysClock}.${sysMs}  PID=443`,
              `TRACE_ROUTE [${tracePct}%] ${hopLabel} >> 10.6.44.3 -> EXT_GATEWAY`,
              `${outState}`,
              'raw://frg_01="...not keeping you in... keeping IT in..."',
              'raw://frg_02="...cold-storage faraday dead... visor carrier silent..."',
              `PKT_RING_BUFFER [${seenCount}/4 FRAGMENTS CAPTURED -- READ ALL NODES TO DECODE]`,
            ],
          },
        ],
      };
      showWhisper(`DISTRESS PACKET CAPTURED (${seenCount}/4) // TRACE ${tracePct}%`, 2800);
    }
    const svTerm = s06SurveyorRef.current;
    if (svTerm.noisePriority < 1) {
      svTerm.noiseX = camRef.current.x;
      svTerm.noiseY = camRef.current.y;
      svTerm.noisePriority = 1;
    }
  } else if (
    term.id === 'term-07-lock1' ||
    term.id === 'term-07-lock2' ||
    term.id === 'term-07-lock3'
  ) {
    const g7 = s07GantryRef.current;
    const geo7 = liveGeoRef.current;
    const stamp = Date.now();
    const spawnWave = (spawns: FpsMegaEnemy[]) => {
      megaEnemiesRef.current = [...megaEnemiesRef.current, ...spawns];
      const nextAi = createMegaEnemyAiMap(spawns);
      for (const k of Object.keys(nextAi)) {
        nextAi[k].aggroed = true;
        nextAi[k].lastSeenX = camRef.current.x;
        nextAi[k].lastSeenY = camRef.current.y;
        nextAi[k].memoryTimer = 55;
      }
      megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };
    };

    if (term.id === 'term-07-lock1' && g7.b1State === 'RETRACTED') {
      g7.b1State = 'EXTENDING';
      g7.b1Timer = 0;
      g7.b1Segs = 0;
      if (geo7.grid[33]) geo7.grid[33][17] = 14;
      // Wave 1: Specimens flush Island 1 while Constructs pin from Island 2's West rim
      spawnWave([
        { id: `s07-w1-sp1-${stamp}`, kind: 'SPECIMEN', x: 6.5, y: 31.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.1 },
        { id: `s07-w1-sp2-${stamp}`, kind: 'SPECIMEN', x: 8.5, y: 40.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.2 },
        { id: `s07-w1-sp3-${stamp}`, kind: 'SPECIMEN', x: 13.5, y: 29.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.0 },
        { id: `s07-w1-co1-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 29.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.5 },
        { id: `s07-w1-co2-${stamp}`, kind: 'CONSTRUCT', x: 28.5, y: 34.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.7 },
      ]);
      triggerSecurityEvent('RED', 'PURGE HOST', 'EAST SPAN EXTENDING // ANTIBODY WAVE DETECTED', 12, 0.7);
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.85);
      } catch {}
    } else if (term.id === 'term-07-lock2' && g7.b2State === 'RETRACTED') {
      g7.b2State = 'EXTENDING';
      g7.b2Timer = 0;
      g7.b2Segs = 0;
      if (geo7.grid[26]) geo7.grid[26][33] = 14;
      // Wave 2: Specimens flank Island 2 while Constructs hover over the central diagonal chasm
      spawnWave([
        { id: `s07-w2-sp1-${stamp}`, kind: 'SPECIMEN', x: 39.5, y: 27.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.3 },
        { id: `s07-w2-sp2-${stamp}`, kind: 'SPECIMEN', x: 38.5, y: 35.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4 },
        { id: `s07-w2-sp3-${stamp}`, kind: 'SPECIMEN', x: 30.5, y: 35.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.1 },
        { id: `s07-w2-co1-${stamp}`, kind: 'CONSTRUCT', x: 24.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.8 },
        { id: `s07-w2-co2-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 2.2 },
      ]);
      triggerSecurityEvent('RED', 'PURGE HOST', 'DIAGONAL SPAN EXTENDING // HEAVY ANTIBODY RESPONSE', 14, 0.8);
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.9);
      } catch {}
    } else if (term.id === 'term-07-lock3' && !g7.w3Spawned) {
      g7.w3Spawned = true;
      g7.b3State = 'EXTENDING_HALF';
      g7.b3Timer = 0;
      g7.b3Segs = 0;
      if (geo7.grid[10]) geo7.grid[10][19] = 14;
      // Wave 3: Larger final stand on Island 3 with Constructs hovering just off the NE rim
      spawnWave([
        { id: `s07-w3-sp1-${stamp}`, kind: 'SPECIMEN', x: 8.5, y: 9.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
        { id: `s07-w3-sp2-${stamp}`, kind: 'SPECIMEN', x: 9.5, y: 16.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.3 },
        { id: `s07-w3-sp3-${stamp}`, kind: 'SPECIMEN', x: 15.5, y: 17.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.4 },
        { id: `s07-w3-sp4-${stamp}`, kind: 'SPECIMEN', x: 7.5, y: 12.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.9 },
        { id: `s07-w3-sp5-${stamp}`, kind: 'SPECIMEN', x: 13.5, y: 6.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.8 },
        { id: `s07-w3-co1-${stamp}`, kind: 'CONSTRUCT', x: 23.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 0.6 },
        { id: `s07-w3-co2-${stamp}`, kind: 'CONSTRUCT', x: 24.5, y: 10.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.9 },
        { id: `s07-w3-co3-${stamp}`, kind: 'CONSTRUCT', x: 16.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 1.1 },
        { id: `s07-w3-co4-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 14.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.36, deathDropZ: 0, animPhase: 2.6 },
      ]);
      triggerSecurityEvent('RED', 'PURGE HOST // CRITICAL', 'FINAL SPAN EXTENDING // CLEAR PLATFORM 03 TO COMPLETE EXTENSION', 15, 0.9);
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.95);
      } catch {}
    }
    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    return;
  } else if (term.id === 'term-06-breaker') {
    const alreadyTripped = Boolean(curStory.relaysUnlocked?.['aux-breaker-06']);
    patch.relaysUnlocked = { 'aux-breaker-06': true };
    s06AmberRef.current = true;
    setS06AmberFlood(true);

    if (liveGeoRef.current.layerId !== '06-AMBER' && layoutRef.current.megaLayers?.['06-AMBER']) {
      const amberGeo = buildLiveGeoForLayer(layoutRef.current, '06-AMBER');
      liveGeoRef.current = amberGeo;
      simRef.current.shiftStates = amberGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
      simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    }

    const st = stalkerRef.current;
    if (st) {
      st.active = true;
      const distNow = Math.hypot(st.x - camRef.current.x, st.y - camRef.current.y);
      if (st.phase === 'DORMANT' || distNow < 5.5) {
        st.x = 21.5;
        st.y = 7.5;
      }
      st.phase = 'CHASE';
      st.alertMode = 'CHASE';
      st.agitation = 1.0;
      st.stareTimer = 1.0;
      megaCombatRef.current.stalkerStunTimer = 0;
      megaCombatRef.current.stalkerStunImmuneTimer = 0;
      s06SurveyorRef.current.mode = 'HUNT';
      s06SurveyorRef.current.nextBfsAt = 0;
      s06SurveyorRef.current.recoilPause = 0;
      s06SurveyorRef.current.searchPause = 0;
    }

    if (!alreadyTripped) {
      triggerSecurityEvent(
        'YELLOW',
        'COLD-STORAGE LOCKDOWN KILLED',
        'AMBER FLOODLIGHTING ONLINE // BULKHEAD 06-B UNSEALED (SW) -- SURVEYOR CONVERGING',
        15,
        0.95
      );
      showWhisper('AUXILIARY BREAKER TRIPPED // RUN BACK TO SW BULKHEAD 06-B', 4800, 'CRITICAL');
      try {
        ChiptuneAudio.playBulkheadClunk?.();
        ChiptuneAudio.playStructuralShift?.(0, 0.9);
        ChiptuneAudio.playStalkerStare?.(1.0);
      } catch {}
    }

    const nextStoryBreaker = writeMegaStoryState(patch);
    megaStoryRef.current = nextStoryBreaker;
    setMegaStory(nextStoryBreaker);
    return;
  } else if (term.id === 'term-08-core') {
    if (!s08BreachedRef.current && !s08PendingBreachRef.current) {
      s08PendingBreachRef.current = true;
      if (s08BreachTimerRef.current) window.clearTimeout(s08BreachTimerRef.current);
      s08BreachTimerRef.current = window.setTimeout(() => {
        triggerS08LoopbackBreachRef.current();
      }, 3400);
    }
  } else if (
    term.id === 'term-08-anchor-w' ||
    term.id === 'term-08-anchor-e' ||
    term.id === 'term-08-anchor-s'
  ) {
    const wing: 'W' | 'E' | 'S' =
      term.id === 'term-08-anchor-w' ? 'W' : term.id === 'term-08-anchor-e' ? 'E' : 'S';
    const wingName = wing === 'W' ? 'WEST' : wing === 'E' ? 'EAST' : 'SOUTH';
    const v8 = s08VaultRef.current;
    if (v8.killed[wing]) {
      showWhisper(`${wingName} SANDBOX ANCHOR ALREADY SEVERED`, 2000);
      return;
    }
    if (v8.activeWing === wing) {
      showWhisper(`${wingName} OVERLOAD IN PROGRESS // HOLD THE BAY`, 2200, 'CRITICAL');
      return;
    }
    if (v8.activeWing !== null) {
      const curName = v8.activeWing === 'W' ? 'WEST' : v8.activeWing === 'E' ? 'EAST' : 'SOUTH';
      showWhisper(`FINISH ${curName} ANCHOR OVERLOAD FIRST`, 2400, 'CRITICAL');
      return;
    }

    v8.activeWing = wing;
    v8.overloadProgress = 0;
    v8.overloadPaused = false;
    v8.midWaveSpawned = false;
    setS08HudState({
      killedCount: v8.killedCount,
      killedW: v8.killed.W,
      killedE: v8.killed.E,
      killedS: v8.killed.S,
      activeWing: wing,
      overloadPct: 0,
      overloadRemSec: S08_ANCHOR_CALIBRATION_SEC,
      overloadPaused: false,
      surveyorActive: v8.surveyorDropped,
    });

    // Spawn wing defense squad rushing the bay mouth
    const stamp = Date.now();
    const isFinalWing = v8.killedCount >= 2;
    const wingSpawns: typeof megaEnemiesRef.current =
      wing === 'W'
        ? [
            { id: `s08-w-sp1-${stamp}`, kind: 'SPECIMEN', x: 11.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
            { id: `s08-w-sp2-${stamp}`, kind: 'SPECIMEN', x: 11.5, y: 25.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.5 },
            { id: `s08-w-co1-${stamp}`, kind: 'CONSTRUCT', x: 14.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.8 },
            ...(isFinalWing
              ? [{ id: `s08-w-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 13.5, y: 17.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.2 }]
              : []),
          ]
        : wing === 'E'
          ? [
              { id: `s08-e-sp1-${stamp}`, kind: 'SPECIMEN', x: 32.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.3 },
              { id: `s08-e-sp2-${stamp}`, kind: 'SPECIMEN', x: 32.5, y: 25.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.7 },
              { id: `s08-e-co1-${stamp}`, kind: 'CONSTRUCT', x: 29.5, y: 22.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 1.1 },
              ...(isFinalWing
                ? [{ id: `s08-e-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 30.5, y: 27.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.4 }]
                : []),
            ]
          : [
              { id: `s08-s-sp1-${stamp}`, kind: 'SPECIMEN', x: 19.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.4 },
              { id: `s08-s-sp2-${stamp}`, kind: 'SPECIMEN', x: 25.5, y: 33.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.6 },
              { id: `s08-s-co1-${stamp}`, kind: 'CONSTRUCT', x: 22.5, y: 30.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.34, deathDropZ: 0, animPhase: 0.9 },
              ...(isFinalWing
                ? [{ id: `s08-s-sp3-${stamp}`, kind: 'SPECIMEN' as const, x: 17.5, y: 31.5, hp: 4, maxHp: 4, state: 'ALERT' as const, hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.5 }]
                : []),
            ];

    megaEnemiesRef.current = [...megaEnemiesRef.current, ...wingSpawns];
    const nextAi = createMegaEnemyAiMap(wingSpawns);
    for (const k of Object.keys(nextAi)) {
      nextAi[k].aggroed = true;
      nextAi[k].lastSeenX = camRef.current.x;
      nextAi[k].lastSeenY = camRef.current.y;
      nextAi[k].memoryTimer = 60;
    }
    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...nextAi };

    triggerSecurityEvent(
      'YELLOW',
      `${wingName} ANCHOR OVERLOADING`,
      'HOLD THE WING BAY FOR 18 SECONDS // ANTIBODIES CONVERGING',
      12,
      0.8
    );
    showWhisper(`${wingName} ANCHOR ARMED // HOLD BAY TO COMPLETE OVERLOAD`, 3200, 'CRITICAL');
    try {
      ChiptuneAudio.playBulkheadClunk?.();
      ChiptuneAudio.playTerminalBeep?.('open');
    } catch {}
    return;
  }

  const nextStory = writeMegaStoryState(patch);
  megaStoryRef.current = nextStory;
  setMegaStory(nextStory);
  setActiveTerminal(openedTerm);
  setTerminalEntryIdx(0);
  try {
    ChiptuneAudio.playTerminalBeep?.('open');
  } catch {}
}
