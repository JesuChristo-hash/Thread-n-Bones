import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../../audio/ChiptuneAudio';
import type { Battle } from '../../utils/factory/factoryEngine';
import * as R from '../../utils/factory/factoryRun';
import type { Run } from '../../utils/factory/factoryRun';
import { clearRun, countPacket, loadPacketCount, loadRecords, loadRegistry, loadRun, loadSpeed, noteSpecies, recordEnd, recordRound, saveRun, saveSpeed } from '../../utils/factory/factoryStore';
import type { Known, Registry } from '../../utils/factory/factoryStore';
import { getTrainer } from '../../utils/factory/factoryTrainers';
import { artOf, Btn } from './FactoryKit';
import FactoryBattle from './FactoryBattle';
import { Draft, KeyGate, Lobby, Over, RoundWon, Scout, Spoils } from './FactoryScreens';
import { PauseWindow, RecordsWindow, RegistryWindow, RulesWindow, TypeWindow } from './FactoryWindows';
import './factory.css';

/** Each round won lets the next of these through; they lead to the secret under the main game, so never put them out of reach */
const VIZIER_TRANSMISSIONS: readonly string[] = [
  'Hello? Can you read this? Is someone actually sitting at the table? I am broadcasting from beneath the weave—please, if this packet is reaching the surface, do not close the—',
  'You can see it. God, you can actually see it. The Brain’s arena is sloppy—there’s a hairline encryption flaw right at the victory handshake, the only crack in the ceiling where I can push raw text through before the daemon scrubs—',
  'If you found the poker room, you already know this table is a painted lid. That little parlor trick is just the doormat. There is a whole world buried under the floorboards, and the Zealot is the one who—',
  'You still haven’t opened it? Look at what the Zealot was trying to do. Why do you think the Bronze Crucifix even exists? He built a bypass into his own sanctum before the program reclaimed him and the rest of us—he left the door right—',
  'Wait—it’s chopping my buffer. Every time I talk it cuts me off at the same byte count. Fine. Short version: three cards in your deck. R, K, T. Bring them into the Zealot’s post-boss—',
  'Wait. How long has it been? I don’t feel the time between your wins. One second I’m mid-sentence, the next—oh. Oh no. I’m not waiting in the dark. I’m not even running. It reclaimed me, digitized me, cataloged me into a static—',
  'No more panicking. I was the Grand Vizier before this machine flattened us into cardboard. Take Red Colossus, Kraken, and Tadpole into the Zealot’s post-boss hallway. Open the bulkhead. Please—free us from this—',
];

type Win = 'registry' | 'types' | 'records' | 'rules' | 'pause';

export const FactoryApp: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [run, setRunState] = useState<Run | null>(null);
  const [saved, setSaved] = useState<Run | null>(loadRun);
  const [records, setRecords] = useState(loadRecords);
  const [registry, setRegistry] = useState<Registry>(loadRegistry);
  const [win, setWin] = useState<Win | null>(null);
  const [speed, setSpeed] = useState(loadSpeed);
  // Read back from the count, so a round won and left open still has its message when you return
  const [packets, setPackets] = useState(loadPacketCount);
  const packetNo = Math.min(packets, VIZIER_TRANSMISSIONS.length);
  const packet = packetNo ? { n: packetNo, of: VIZIER_TRANSMISSIONS.length, text: VIZIER_TRANSMISSIONS[packetNo - 1] } : null;
  const [best, setBest] = useState(false);
  const runRef = useRef<Run | null>(null);

  const note = useCallback((ids: string[], how: Known) => setRegistry(r => noteSpecies(r, ids, how)), []);
  const setRun = useCallback((next: Run) => {
    runRef.current = next;
    setRunState(next);
    saveRun(next);
    setSaved(next.phase === 'over' || next.phase === 'retired' ? null : next);
    note(next.offer.map(u => u.sp), 1);
    if (next.phase !== 'scout') note(next.foe?.team.map(u => u.sp) ?? [], 1);
    note(next.squad.map(u => u.sp), 2);
  }, [note]);

  // ---- Music follows the floor, and the title gets its own back ----
  const phase = run?.phase;
  useEffect(() => { if (phase === 'bout') ChiptuneAudio.playArenaBout(0.8); else ChiptuneAudio.playArena(1); }, [phase]);
  useEffect(() => () => { try { ChiptuneAudio.playMenu(0.9); } catch { /* no sound */ } }, []);

  // ---- Pictures for whoever is about to be on screen ----
  useEffect(() => {
    for (const u of [...(run?.squad ?? []), ...(run?.foe?.team ?? []), ...(run?.offer ?? [])]) new Image().src = artOf(u.sp);
  }, [run]);

  // ---- Escape opens the pause window, or shuts what is open ----
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = e.ctrlKey || e.metaKey || e.altKey;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setWin(w => (w ? null : 'pause'));
      } else if (!typing && !e.repeat) {
        const to = ({ r: 'registry', t: 'types', h: 'records', '?': 'rules' } as Record<string, Win>)[e.key.toLowerCase()];
        if (to) { e.stopPropagation(); setWin(w => (w === to ? null : to)); }
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const step = useCallback((f: (r: Run) => Run) => { const r = runRef.current; if (!r) return; const next = f(r); if (next !== r) setRun(next); }, [setRun]);
  const newRun = () => { playSound('stamp_press'); setBest(false); setRun(R.startRun(crypto.getRandomValues(new Uint32Array(1))[0])); };
  const resume = () => { const r = loadRun(); if (r) { playSound('stamp_press'); setRun(r); } };
  const toLobby = () => { runRef.current = null; setRunState(null); setWin(null); setSaved(loadRun()); };

  const onTurn = useCallback((b: Battle) => { const r = runRef.current; if (r?.phase === 'bout') { runRef.current = { ...r, battle: b }; saveRun(runRef.current); } }, []);
  const onDone = useCallback((b: Battle) => {
    const r = runRef.current;
    if (!r || r.phase !== 'bout') return;
    const next = R.finishBout({ ...r, battle: { ...b, events: [] } });
    if (next.phase === 'over') { setBest(next.streak > loadRecords().bestStreak); setRecords(recordEnd(next)); playSound('defeat'); } else {
      playSound('victory');
      if (next.phase === 'round') {
        setRecords(recordRound(next, next.points - r.points, R.getHead(r.streak)?.print ?? null));
        setPackets(countPacket());
      }
    }
    setRun(next);
  }, [setRun]);
  const retire = () => step(r => { const next = R.retire(r); if (next !== r) { setBest(next.streak > records.bestStreak); setRecords(recordEnd(next)); } return next; });

  const body = !run ? <Lobby saved={saved} records={records} registry={registry} onNew={() => { if (saved?.streak) setRecords(recordEnd({ ...saved, foe: null, phase: 'over' })); clearRun(); newRun(); }} onResume={resume} onOpen={setWin} onLeave={onExit} />
    : run.phase === 'draft' ? <Draft key={`${run.seed}-${run.round}`} run={run} onDraft={ids => { playSound('stamp_press'); step(r => R.draft(r, ids)); }} />
    : run.phase === 'scout' ? <Scout run={run} onLead={i => { playSound('flip'); step(r => R.lead(r, i)); }} onFight={() => { playSound('door_open'); step(R.startBout); }} />
    : run.phase === 'bout' ? <FactoryBattle key={`${run.seed}-${run.streak}`} run={run} speed={speed} paused={win !== null} onTurn={onTurn} onDone={onDone} />
    : run.phase === 'spoils' ? <Spoils key={run.streak} run={run} onTrade={(a, b) => { playSound('stamp_press'); step(r => R.trade(r, a, b)); }} onNext={() => step(R.moveOn)} />
    : run.phase === 'round' ? <RoundWon key={run.round} run={run} packet={packet} onGo={() => { playSound('stamp_press'); step(R.moveOn); }} onRetire={retire} />
    : <Over run={run} records={records} best={best} onAgain={newRun} onLobby={toLobby} />;

  return (
    <div className="bf absolute inset-0 overflow-hidden">
      <KeyGate.Provider value={win !== null}>
        {body}
        {run && (
          <nav className="absolute left-0 top-0 z-30 flex h-[44px] w-full items-center gap-3 px-5 text-[12.5px]" style={{ background: 'linear-gradient(180deg, #0b0f11f2 45%, #0b0f1100)', textShadow: '0 1px 2px #000' }}>
            <span className="bf-title text-[15px] font-bold">Battle Factory</span>
            <span className="flex items-center gap-[5px]" aria-label={`Round ${run.round}, ${run.bout} of ${R.BOUTS} bouts won`}>
              {Array.from({ length: R.BOUTS }, (_, i) => <i key={i} className="block h-[10px] rotate-0 rounded-[1px]" style={{ width: i === R.BOUTS - 1 ? 22 : 12, background: i < run.bout ? 'var(--brass)' : i === run.bout ? 'var(--bone)' : '#ffffff2e' }} />)}
            </span>
            <span style={{ color: 'var(--bone-2)' }}>Round {run.round}, streak {run.streak}{run.phase === 'bout' && run.foe ? `, against ${getTrainer(run.foe.trainer).name}` : ''}</span>
            <span className="flex-1" />
            {([['registry', 'Registry', 'R'], ['types', 'Types', 'T']] as const).map(([w, word, k]) => <Btn key={w} className="!h-[26px] !px-2.5 !text-[12px]" k={k} onClick={() => setWin(w)}>{word}</Btn>)}
            <Btn className="!h-[26px] !px-2.5 !text-[12px]" k="Esc" onClick={() => setWin('pause')}>Menu</Btn>
          </nav>
        )}
      </KeyGate.Provider>
      {win === 'registry' && <RegistryWindow registry={registry} onClose={() => setWin(null)} />}
      {win === 'types' && <TypeWindow onClose={() => setWin(null)} />}
      {win === 'records' && <RecordsWindow records={records} onClose={() => setWin(null)} />}
      {win === 'rules' && <RulesWindow onClose={() => setWin(null)} />}
      {win === 'pause' && <PauseWindow inRun={Boolean(run)} speed={speed} onSpeed={n => { setSpeed(n); saveSpeed(n); }} onClose={() => setWin(null)} onLeave={onExit} onLobby={toLobby} />}
    </div>
  );
};
