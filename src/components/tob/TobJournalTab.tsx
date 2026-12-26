/**
 * Caverns of Tob: the Journal and Quests tabs of the character window.
 */
import type React from 'react';
import {
  ACT2_STEP_DONE, CONTRACT_ABANDON_REP, MAIN_STEP, MAIN_STEP_DONE, describeWay,
} from '../../utils/tob/tobQuests';
import { ROAD_KIT_MAX_LEVEL } from '../../utils/tob/tobRoadKit';
import { SECRET_KINDS } from '../../utils/tob/tobSecrets';
import { getAct3StepsDone } from '../../utils/tob/tobSump';
import {
  type TobActor, type TobGameState, type TobQuest, getFactionDisplayName, getKnownCounterSignatory,
  getKnownNames, getQuestPlace, getQuestTask, getRoadKit, getSultanSecretsIn, isFloodRun, isQuestReady,
  performAbandonQuest, performToggleQuestMarker,
} from '../../utils/tobEngine';

interface TobJournalTabProps {
  game: TobGameState;
  p: TobActor;
  setAbandonConfirmId: React.Dispatch<React.SetStateAction<string | null>>;
  setShowJournal: (v: boolean | ((open: boolean) => boolean)) => void;
  travelTo: (x: number, y: number) => void;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  renderCharTabs: () => React.JSX.Element;
  journalView: 'quests' | 'chronicle';
  abandonConfirmId: string | null;
}

export function TobJournalTab({
  game, p, setAbandonConfirmId, setShowJournal, travelTo, applyUpdate, renderCharTabs, journalView,
  abandonConfirmId,
}: TobJournalTabProps) {
  const quests = game.quests || [];
  const mainQuest = quests.find((q) => q.kind === 'main');
  // The acts have cards of their own above the work list.
  const isAct = (q: TobQuest) => q.kind === 'main' || q.kind === 'act2' || q.kind === 'act3';
  const openWork = quests.filter((q) => !isAct(q) && !q.completed);
  const doneWork = quests.filter((q) => !isAct(q) && q.completed);
  const roadKit = p.level <= ROAD_KIT_MAX_LEVEL ? getRoadKit(game) : [];
  const kitDone = roadKit.filter((s) => s.done).length;
  const knownNames = getKnownNames(game);
  const here = { x: game.owX, y: game.owY };
  const closeJournal = () => {
    setAbandonConfirmId(null);
    setShowJournal(false);
  };
  /** Where the next step is, and the two things that can be done about it. */
  const questFooter = (q: TobQuest) => {
    const place = getQuestPlace(game, q);
    return (
      <>
        {place && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px]">
            <span className="text-[#67e8f9]">
              {place.name} ({place.x}, {place.y})
              {(place.depth ?? 0) > 0 ? ` · Stratum -${place.depth}` : ''} · {describeWay(here, place)}
            </span>
            <span className="flex gap-1 shrink-0">
              {game.viewMode === 'overworld' && (place.x !== here.x || place.y !== here.y) && (
                <button
                  type="button"
                  onClick={() => {
                    closeJournal();
                    travelTo(place.x, place.y);
                  }}
                  className="px-1.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] font-bold text-[#99f6e4] cursor-pointer"
                >
                  Travel
                </button>
              )}
              <button
                type="button"
                title="Show or hide this quest's pennant on the overworld"
                onClick={() => applyUpdate((prev) => performToggleQuestMarker(prev, q.id))}
                className={`px-1.5 border font-bold cursor-pointer ${
                            q.unmarked
                              ? 'bg-[#0a171c] border-[#264b54] text-[#5e828a] hover:text-[#9ab7be]'
                              : 'bg-[#0c2a2b] border-[#5eead4]/70 text-[#ccfbf1] hover:bg-[#134244]'
                          }`}
              >
                {q.unmarked ? 'Off map' : 'On map'}
              </button>
            </span>
          </div>
        )}
      </>
    );
  };
  const sultans = game.sultans || [];
  // Lore = each Sultan's two deeds and its secrets.
  const loreFound = (game.discoveredLoreIds || []).filter((k) => k.startsWith('sultan-') || k.startsWith('secret-')).length;
  const loreTotal = sultans.length * (2 + SECRET_KINDS.length);
  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
      onClick={closeJournal}
    >
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#c084fc]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e9d5ff]">
              {journalView === 'quests' ? 'Quests' : 'Journal · Chronicle of Sultans'}
            </span>
            <span className="text-[10px] text-[#7fa4ad]">
              Open <strong className="text-[#fde047]">{openWork.length + (mainQuest && !mainQuest.completed ? 1 : 0)}</strong>
              {' · '}
              Finished <strong className="text-[#86efac]">{doneWork.length + (mainQuest?.completed ? 1 : 0)}</strong>
              {' · '}
              Lore <strong className="text-[#c084fc]">{loreFound}/{loreTotal}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={closeJournal}
            className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC / J]
          </button>
        </div>

        {/* Body: the Quests tab or the Journal tab (chronicle of the Sultans) */}
        <div className="grid grid-cols-1 flex-1 min-h-0">
          {/* Quests Column */}
          {journalView === 'quests' && (
          <div className="flex flex-col min-h-0">
            <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] shrink-0">
              Quests
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {(game.sidePerks?.saltWellFreeService || game.sidePerks?.farShoreFreeRest) && (
                <div className="p-2 border border-[#38bdf8]/50 bg-[#081d26] text-[10px] text-[#bae6fd] flex flex-wrap gap-2">
                  <span className="font-bold uppercase tracking-wider text-[#38bdf8]">Town Perks:</span>
                  {game.sidePerks?.saltWellFreeService && (
                    <span>Salt-Well Outpost — free purgation &amp; rust scouring</span>
                  )}
                  {game.sidePerks?.farShoreFreeRest && (
                    <span>Far Shore hamlet — free rest &amp; cistern refill</span>
                  )}
                </div>
              )}
              {(() => {
                const act3 = quests.find((q) => q.kind === 'act3');
                if (!act3) return null;
                const who = getKnownCounterSignatory(game);
                return (
                  <div className={`p-2.5 border ${act3.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0b1d1f] border-[#2dd4bf]/60'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${act3.completed ? 'text-[#86efac]' : 'text-[#5eead4]'}`}>{act3.title}</span>
                      <span className="text-[10px] uppercase tracking-wider text-[#99f6e4] shrink-0">
                        Act III{act3.completed ? ' · done' : ''}
                      </span>
                    </div>
                    {getAct3StepsDone(act3.progress, isFloodRun(game) || Boolean(game.fugitive)).map((line) => (
                      <div key={line} className="text-[10px] leading-snug text-[#7aa89e] mt-1">✓ {line}</div>
                    ))}
                    <div className="text-[11px] leading-snug text-[#e2f1f8] mt-1">{getQuestTask(game, act3)}</div>
                    {who && <div className="text-[10px] text-[#fde68a] mt-1">The other party to the lease: {who}</div>}
                    {questFooter(act3)}
                  </div>
                );
              })()}
              {(() => {
                const act2 = quests.find((q) => q.kind === 'act2');
                if (!act2) return null;
                return (
                  <div className={`p-2.5 border ${act2.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0d1924] border-[#38bdf8]/60'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${act2.completed ? 'text-[#86efac]' : 'text-[#38bdf8]'}`}>
                        {act2.title}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-[#7dd3fc] shrink-0">
                        Act II{act2.completed ? ' · done' : ''}
                      </span>
                    </div>
                    {ACT2_STEP_DONE.slice(0, act2.progress).map((line) => (
                      <div key={line} className="text-[10px] leading-snug text-[#7aa89e] mt-1">✓ {line}</div>
                    ))}
                    <div className="text-[11px] leading-snug text-[#e2f1f8] mt-1">{getQuestTask(game, act2)}</div>
                    {questFooter(act2)}
                  </div>
                );
              })()}
              {mainQuest && (
                <div className={`p-2.5 border ${mainQuest.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#191607] border-[#fde047]/60'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${mainQuest.completed ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                      {mainQuest.title}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#bfa94a] shrink-0">
                      Main quest{mainQuest.completed ? ' · done' : ''}
                    </span>
                  </div>
                  {MAIN_STEP_DONE.slice(0, mainQuest.progress).map((line) => (
                    <div key={line} className="text-[10px] leading-snug text-[#8c9a6e] mt-1">✓ {line}</div>
                  ))}
                  <div className="text-[11px] leading-snug text-[#f1ead0] mt-1">{getQuestTask(game, mainQuest)}</div>
                  {mainQuest.progress >= MAIN_STEP.NAMES && !mainQuest.completed && (
                    <div className="mt-1.5 flex gap-1 flex-wrap text-[10px]">
                      {sultans.filter((s) => s.historicSiteCoords).map((s) => {
                        const known = knownNames.includes(s.index);
                        return (
                          <span
                            key={s.index}
                            className={`px-1.5 border ${known ? 'border-[#fde047]/70 text-[#fef08a]' : 'border-[#3a3a28] text-[#77785c]'}`}
                          >
                            {known ? `✓ ${s.name}` : 'Name unread'}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {questFooter(mainQuest)}
                </div>
              )}
              {kitDone < roadKit.length && (
                <div className="p-2.5 border border-[#1f444f] bg-[#0a181e]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#7dd3fc]">Road kit</span>
                    <span className="text-[10px] text-[#7fa4ad]">{kitDone}/{roadKit.length} before a long road</span>
                  </div>
                  {roadKit.map((s) => (
                    <div key={s.id} className={`mt-1 text-[11px] leading-snug ${s.done ? 'text-[#5f8f78]' : 'text-[#b7d4dc]'}`}>
                      {s.done ? '✓' : '·'} {s.label} <span className="text-[10px] text-[#7fa4ad]">({s.status})</span>
                      {s.offer && (
                        <span className="block pl-3 text-[10px] text-[#67e8f9]">
                          {s.offer.seller}: {s.offer.item}, {s.offer.cost} dr
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {openWork.map((q) => {
                const ready = isQuestReady(q);
                return (
                  <div key={q.id} className={`p-2.5 border bg-[#0a181e] ${ready ? 'border-[#4ade80]/60' : 'border-[#1f444f]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#99f6e4]">{q.title}</span>
                      <span className={`text-[10px] font-bold shrink-0 ${ready ? 'text-[#86efac]' : 'text-[#5eead4]'}`}>
                        {ready ? 'RETURN' : q.targetCount > 1 && q.kind !== 'errand' ? `${q.progress}/${q.targetCount}` : ''}
                      </span>
                    </div>
                    <div className="text-[11px] leading-snug text-[#b7d4dc] mt-1">{getQuestTask(game, q)}</div>
                    {questFooter(q)}
                    <div className="text-[10px] text-[#7fa4ad] mt-1.5 flex items-center justify-between gap-2">
                      <span>For {q.giver}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        {q.kind === 'side' ? (
                          <span className="text-[#5eead4]">Varies by fork</span>
                        ) : q.rewardDrams > 0 || q.rewardXp > 0 ? (
                          <span className="text-[#38bdf8]">
                            {[q.rewardDrams > 0 ? `+${q.rewardDrams} dr` : '', q.rewardXp > 0 ? `+${q.rewardXp} XP` : '']
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        ) : null}
                        {q.contract && (
                          <button
                            type="button"
                            title={`Hand the work back: -${CONTRACT_ABANDON_REP} Water Guild rep`}
                            onClick={() => {
                              if (abandonConfirmId !== q.id) {
                                setAbandonConfirmId(q.id);
                                return;
                              }
                              setAbandonConfirmId(null);
                              applyUpdate((prev) => performAbandonQuest(prev, q.id));
                            }}
                            className="px-1.5 bg-[#0a171c] hover:bg-[#2a1214] border border-[#7f3a3f] text-[#fca5a5] cursor-pointer"
                          >
                            {abandonConfirmId === q.id ? `Sure? (-${CONTRACT_ABANDON_REP} rep)` : 'Give up'}
                          </button>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
              {openWork.length === 0 && (
                <div className="text-[11px] text-[#6e929c] italic">
                  No other work. Townspeople with a teal pip have some to give.
                </div>
              )}
              {doneWork.length > 0 && (
                <div className="pt-1 space-y-0.5 text-[10px] text-[#5f8f78]">
                  <div className="uppercase tracking-wider">Finished</div>
                  {doneWork.map((q) => (
                    <div key={q.id}>✓ {q.title}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}

          {/* Sultan History Column */}
          {journalView === 'chronicle' && (
          <div className="flex flex-col min-h-0">
            <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#c084fc] shrink-0">
              Seeded Sultan History
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {sultans.map((s) => {
                const has0 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-0`);
                const has1 = (game.discoveredLoreIds || []).includes(`sultan-${s.index}-1`);
                return (
                  <div
                    key={s.index}
                    className="p-2.5 bg-[#0a181e] border border-[#243d4f] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#fde047] truncate">
                        {s.name} {s.epithet}
                      </span>
                      <span className="text-[10px] uppercase text-[#5eead4] shrink-0">{s.era}</span>
                    </div>
                    <div className="text-[10px] text-[#8cb0b8]">
                      Cult: <strong className="text-[#e4f1f3]">{getFactionDisplayName(s.faction, game.sultans)}</strong>
                      {' · '}
                      Relic: <span className="text-[#facc15]">{s.relicName}</span>
                      {s.historicSiteName && s.historicSiteCoords && (() => {
                        const siteTile = game.overworld.find(
                          (ot) => ot.x === s.historicSiteCoords!.x && ot.y === s.historicSiteCoords!.y
                        );
                        const charted = Boolean(siteTile?.historicSiteRevealed || siteTile?.visited);
                        return (
                          <span className="block text-[10px] text-[#67e8f9] mt-0.5">
                            {charted
                              ? `Historic Site Ω: ${s.historicSiteName} (${s.historicSiteCoords.x}, ${s.historicSiteCoords.y})`
                              : 'Historic Site Ω: Uncharted — inspect Sultan Shrines or Codices to locate'}
                            {s.domains?.length ? ` · ${s.domains.join(' / ')}` : ''}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-[11px] leading-snug text-[#cfe4e8] pt-1 border-t border-[#16313a]">
                      {has0 ? s.deeds[0] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage I]</span>}
                    </div>
                    <div className="text-[11px] leading-snug text-[#cfe4e8]">
                      {has1 ? s.deeds[1] : <span className="text-[#5d828a] italic">[Inspect a Sultan Shrine (&amp;) to uncover passage II]</span>}
                    </div>
                    {(() => {
                      const secrets = getSultanSecretsIn(game, s);
                      const known = secrets.filter((x) => (game.discoveredLoreIds || []).includes(x.key));
                      return (
                        <div className="pt-1 border-t border-[#16313a] space-y-0.5">
                          <div className="text-[10px] uppercase tracking-wider text-[#c084fc]">
                            Secrets {known.length}/{secrets.length}
                            {known.length < secrets.length && (
                              <span className="normal-case tracking-normal text-[#5d828a] italic"> · bought from those you share water with</span>
                            )}
                          </div>
                          {known.map((x) => (
                            <div key={x.key} className="text-[11px] leading-snug text-[#e9d5ff]">
                              {x.text}
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>Inspect Sultan Shrines (&amp;) and Codices to chart Historic Sites (Ω) on the overworld.</span>
          <span>[ESC / J] Close</span>
        </div>
      </div>
    </div>
  );
}
