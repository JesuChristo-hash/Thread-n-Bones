/**
 * Caverns of Tob: the Journal and Quests tabs of the character window.
 * Pass C: two-column Quests tab with embedded overworld map + Chronicle column with 11x7 tile snapshots.
 */
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  CHRONICLE_KIND_META,
  type ChronicleSnapshot,
  getChronicleSummary,
} from '../../utils/tob/tobChronicle';
import { LOCAL_BIOME_PALETTES, getStrataPalette } from '../../utils/tob/tobLocalTiles';
import {
  type OverworldArtView,
  artSeedFromString,
  drawOverworldMarkers,
  drawOverworldTerrain,
} from '../../utils/tob/tobOverworldArt';
import {
  ACT2_STEP_DONE, CONTRACT_ABANDON_REP, MAIN_STEP, MAIN_STEP_DONE, describeWay,
} from '../../utils/tob/tobQuests';
import { ROAD_KIT_MAX_LEVEL } from '../../utils/tob/tobRoadKit';
import { SECRET_KINDS } from '../../utils/tob/tobSecrets';
import { getAct3StepsDone } from '../../utils/tob/tobSump';
import {
  LEGACY_OW_W, OW_H, OW_W, type TobActor, type TobGameState, type TobQuest, getFactionDisplayName, getKnownCounterSignatory,
  getKnownNames, getQuestMarkers, getQuestPlace, getQuestTask, getRoadKit, getSultanSecretsIn, isFloodRun, isQuestReady,
  performAbandonQuest, performToggleQuestMarker,
} from '../../utils/tobEngine';
import { ModalPixelIcon } from './tobScreenShared';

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

const SNAP_CELL = 8;

function ChronicleMiniMap({ snap }: { snap: ChronicleSnapshot }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pal = snap.depth > 0 ? getStrataPalette(snap.depth) : LOCAL_BIOME_PALETTES[snap.biome] ?? LOCAL_BIOME_PALETTES.salt_dunes;
    ctx.fillStyle = '#040a0d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < snap.h; y++) {
      for (let x = 0; x < snap.w; x++) {
        const ch = snap.cells[y * snap.w + x] ?? ' ';
        if (ch === ' ') continue;
        const px = x * SNAP_CELL;
        const py = y * SNAP_CELL;
        switch (ch) {
          case '#':
            ctx.fillStyle = pal.wallMid;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = pal.wallHi;
            ctx.fillRect(px, py, SNAP_CELL, 2);
            break;
          case ':':
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = pal.rubbleMid;
            ctx.fillRect(px + 2, py + 2, 4, 4);
            break;
          case '+':
            ctx.fillStyle = '#b45309';
            ctx.fillRect(px + 1, py + 1, SNAP_CELL - 2, SNAP_CELL - 2);
            break;
          case '>':
            ctx.fillStyle = '#0b1c22';
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px + 1, py + 2, 6, 2);
            ctx.fillRect(px + 2, py + 4, 4, 2);
            break;
          case '<':
            ctx.fillStyle = '#0b1c22';
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#67e8f9';
            ctx.fillRect(px + 2, py + 2, 4, 2);
            ctx.fillRect(px + 1, py + 4, 6, 2);
            break;
          case '&':
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#c084fc';
            ctx.fillRect(px + 2, py + 1, 4, 6);
            break;
          case '=':
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(px + 1, py + 2, 6, 4);
            break;
          case '~':
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            break;
          case '!':
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            break;
          case 'E':
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#f87171';
            ctx.fillRect(px + 1, py + 1, 6, 6);
            break;
          case '@':
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(px + 1, py + 1, 6, 6);
            break;
          default:
            ctx.fillStyle = pal.ground;
            ctx.fillRect(px, py, SNAP_CELL, SNAP_CELL);
            ctx.fillStyle = pal.speckA;
            ctx.fillRect(px + 3, py + 3, 2, 2);
        }
      }
    }
  }, [snap]);

  return (
    <canvas
      ref={ref}
      width={snap.w * SNAP_CELL}
      height={snap.h * SNAP_CELL}
      data-chronicle-canvas="1"
      className="block shrink-0 border border-[#1f444f] bg-[#040a0d]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

const QUEST_MAP_W = 400;
const QUEST_MAP_H = 200;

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
  const markers = getQuestMarkers(game);
  const mapCols = game.overworld.length === LEGACY_OW_W * OW_H ? LEGACY_OW_W : OW_W;
  const visibleMarkers = markers.filter((m) => m.x >= 0 && m.x < mapCols && m.y >= 0 && m.y < OW_H);
  const [focusedQuestId, setFocusedQuestId] = useState<string | null>(visibleMarkers[0]?.questId ?? null);
  const [pickedTile, setPickedTile] = useState<{ x: number; y: number } | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const closeJournal = () => {
    setAbandonConfirmId(null);
    setShowJournal(false);
  };

  const focusedMarker = visibleMarkers.find((m) => m.questId === focusedQuestId) ?? null;
  const activeCoord = pickedTile ?? (focusedMarker ? { x: focusedMarker.x, y: focusedMarker.y } : here);
  const activeOwTile =
    activeCoord.x >= 0 && activeCoord.x < mapCols && activeCoord.y >= 0 && activeCoord.y < OW_H
      ? game.overworld[activeCoord.y * mapCols + activeCoord.x]
      : undefined;

  useEffect(() => {
    if (journalView !== 'quests') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const view: OverworldArtView = {
      tiles: game.overworld,
      cols: mapCols,
      rows: OW_H,
      width: QUEST_MAP_W,
      height: QUEST_MAP_H,
      seed: artSeedFromString(game.seed),
    };
    drawOverworldTerrain(ctx, view);
    drawOverworldMarkers(ctx, view, { x: game.owX, y: game.owY }, activeCoord, visibleMarkers);
    if (focusedMarker) {
      const cw = QUEST_MAP_W / mapCols;
      const ch = QUEST_MAP_H / OW_H;
      const rx = focusedMarker.x * cw;
      const ry = focusedMarker.y * ch;
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx - 2, ry - 2, cw + 4, ch + 4);
      ctx.restore();
    }
  }, [journalView, game.overworld, game.seed, game.owX, game.owY, mapCols, visibleMarkers, activeCoord, focusedMarker]);

  const handleMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tx = Math.max(0, Math.min(mapCols - 1, Math.floor(((e.clientX - rect.left) / rect.width) * mapCols)));
    const ty = Math.max(0, Math.min(OW_H - 1, Math.floor(((e.clientY - rect.top) / rect.height) * OW_H)));
    setPickedTile({ x: tx, y: ty });
    const hit = visibleMarkers.find((m) => m.x === tx && m.y === ty);
    if (hit) setFocusedQuestId(hit.questId);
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
                  onClick={(e) => {
                    e.stopPropagation();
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
                onClick={(e) => {
                  e.stopPropagation();
                  applyUpdate((prev) => performToggleQuestMarker(prev, q.id));
                }}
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
  const focusProps = (id: string) => ({
    onMouseMove: focusedQuestId === id ? undefined : () => {
      setFocusedQuestId(id);
      setPickedTile(null);
    },
    onClick: () => {
      setFocusedQuestId(id);
      setPickedTile(null);
    },
  });
  const sultans = game.sultans || [];
  // Lore = each Sultan's two deeds and its secrets.
  const loreFound = (game.discoveredLoreIds || []).filter((k) => k.startsWith('sultan-') || k.startsWith('secret-')).length;
  const loreTotal = sultans.length * (2 + SECRET_KINDS.length);
  const chronicle = [...(game.chronicle ?? [])].reverse();
  const chrSum = getChronicleSummary(game.chronicle);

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
              {journalView === 'quests' ? 'Quests' : 'Journal · Chronicle'}
            </span>
            <span className="text-[10px] text-[#7fa4ad]">
              Open <strong className="text-[#fde047]">{openWork.length + (mainQuest && !mainQuest.completed ? 1 : 0)}</strong>
              {' · '}
              Finished <strong className="text-[#86efac]">{doneWork.length + (mainQuest?.completed ? 1 : 0)}</strong>
              {' · '}
              Lore <strong className="text-[#c084fc]">{loreFound}/{loreTotal}</strong>
              {chrSum.milestones > 0 && (
                <>
                  {' · '}
                  Milestones <strong className="text-[#67e8f9]">{chrSum.milestones}</strong>
                </>
              )}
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

        {/* Body: two-column Quests tab or two-column Chronicle/Sultans Journal tab */}
        {journalView === 'quests' ? (
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_420px] flex-1 min-h-0">
            {/* Quests Column */}
            <div className="flex flex-col min-h-0 border-r border-[#183640]">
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
                  const focused = focusedQuestId === act3.id;
                  return (
                    <div
                      {...focusProps(act3.id)}
                      className={`p-2.5 border cursor-pointer ${focused ? 'ring-1 ring-[#fde047]/80' : ''} ${act3.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0b1d1f] border-[#2dd4bf]/60'}`}
                    >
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
                  const focused = focusedQuestId === act2.id;
                  return (
                    <div
                      {...focusProps(act2.id)}
                      className={`p-2.5 border cursor-pointer ${focused ? 'ring-1 ring-[#fde047]/80' : ''} ${act2.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#0d1924] border-[#38bdf8]/60'}`}
                    >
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
                  <div
                    {...focusProps(mainQuest.id)}
                    className={`p-2.5 border cursor-pointer ${focusedQuestId === mainQuest.id ? 'ring-1 ring-[#fde047]' : ''} ${mainQuest.completed ? 'bg-[#0b241b]/80 border-[#4ade80]/60' : 'bg-[#191607] border-[#fde047]/60'}`}
                  >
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
                    <div
                      key={q.id}
                      {...focusProps(q.id)}
                      className={`p-2.5 border bg-[#0a181e] cursor-pointer ${focusedQuestId === q.id ? 'ring-1 ring-[#fde047]/80' : ''} ${ready ? 'border-[#4ade80]/60' : 'border-[#1f444f]'}`}
                    >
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
                              onClick={(e) => {
                                e.stopPropagation();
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

            {/* Embedded Regional Overworld Map */}
            <div className="flex flex-col min-h-0 bg-[#061115]" data-quest-map="1">
              <div className="px-3 py-1.5 border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#67e8f9] flex items-center justify-between shrink-0">
                <span>Regional Map</span>
                <span className="font-normal normal-case tracking-normal text-[#7fa4ad]">
                  {visibleMarkers.length} marker{visibleMarkers.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="p-2.5 flex flex-col gap-2 min-h-0 overflow-y-auto">
                <canvas
                  ref={mapCanvasRef}
                  width={QUEST_MAP_W}
                  height={QUEST_MAP_H}
                  data-quest-map-canvas="1"
                  onClick={handleMapClick}
                  className="w-full h-auto border border-[#244e59] bg-[#0f2428] cursor-crosshair block"
                />
                <div className="border border-[#1a3a44] bg-[#08151a] p-2.5 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#fde047] truncate">
                      {activeOwTile?.name ?? `Sector (${activeCoord.x}, ${activeCoord.y})`}
                    </span>
                    <span className="text-[#67e8f9] shrink-0">({activeCoord.x}, {activeCoord.y})</span>
                  </div>
                  <div className="text-[#8cb0b8]">
                    {activeOwTile ? activeOwTile.biome.replace(/_/g, ' ') : 'uncharted'} · {describeWay(here, activeCoord)}
                  </div>
                  {focusedMarker && focusedMarker.x === activeCoord.x && focusedMarker.y === activeCoord.y && (
                    <div className="text-[#99f6e4] pt-1 border-t border-[#16313a]">
                      Pinned: <strong>{focusedMarker.title}</strong>
                      {(focusedMarker.depth ?? 0) > 0 ? ` · Stratum -${focusedMarker.depth}` : ''}
                      {focusedMarker.ready ? ' · Ready to turn in' : ''}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 pt-1">
                    {game.viewMode === 'overworld' && (activeCoord.x !== here.x || activeCoord.y !== here.y) ? (
                      <button
                        type="button"
                        onClick={() => {
                          closeJournal();
                          travelTo(activeCoord.x, activeCoord.y);
                        }}
                        className="px-2 py-0.5 bg-[#0e2a33] hover:bg-[#164250] border border-[#38bdf8] text-[#bae6fd] font-bold cursor-pointer"
                      >
                        Travel here
                      </button>
                    ) : (
                      <span className="text-[#6e929c] italic">
                        {activeCoord.x === here.x && activeCoord.y === here.y ? 'You are here' : 'Surface/Overworld [M] to travel'}
                      </span>
                    )}
                    {focusedMarker && (
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performToggleQuestMarker(prev, focusedMarker.questId))}
                        className="ml-auto px-2 py-0.5 border border-[#5eead4]/60 bg-[#0c2a2b] text-[#ccfbf1] font-bold cursor-pointer"
                      >
                        Hide pin
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-[9px] text-[#5e8089] leading-snug">
                  Click a quest card or map tile to focus its pennant. Gold markers track the main quest; teal marks errands, contracts, and side arcs.
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 flex-1 min-h-0">
            {/* Pilgrim's Chronicle (11x7 tile snapshots) */}
            <div className="flex flex-col min-h-0 border-r border-[#183640]" data-chronicle-list="1">
              <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#67e8f9] flex items-center justify-between shrink-0">
                <span>Pilgrim&apos;s Chronicle</span>
                <span className="font-normal normal-case tracking-normal text-[#7fa4ad]">
                  {chronicle.length}/20 saved{chrSum.deepestDepth > 0 ? ` · Deepest -${chrSum.deepestDepth}` : ''}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {chronicle.length === 0 ? (
                  <div className="text-[11px] text-[#6e929c] italic p-2 border border-dashed border-[#1f444f]">
                    No milestones recorded yet — descend a shaft, read a codex, install chrome, or fell a legendary to ink your chronicle.
                  </div>
                ) : (
                  chronicle.map((entry) => {
                    const meta = CHRONICLE_KIND_META[entry.kind];
                    return (
                      <div
                        key={entry.id}
                        data-chronicle-entry={entry.id}
                        className="flex gap-2.5 p-2 bg-[#0a181e] border border-[#1f444f]"
                      >
                        <ChronicleMiniMap snap={entry.snap} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <ModalPixelIcon id={meta.icon} size={14} />
                            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: meta.accent }}>
                              {meta.label}
                            </span>
                            <span className="ml-auto text-[9px] text-[#6e929c] shrink-0">
                              T:{entry.turn}{entry.depth > 0 ? ` · -${entry.depth}` : ''}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-[#e4f1f3] truncate">{entry.title}</div>
                          {entry.detail && (
                            <div className="text-[10px] leading-snug text-[#9ec2cb] line-clamp-2">{entry.detail}</div>
                          )}
                          <div className="text-[9px] text-[#5e8089] break-words leading-snug">{entry.zoneName}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Sultan History Column */}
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
          </div>
        )}

        {/* Footer */}
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>Inspect Sultan Shrines (&amp;) and Codices to chart Historic Sites (Ω) on the overworld.</span>
          <span>[ESC / J] Close</span>
        </div>
      </div>
    </div>
  );
}
