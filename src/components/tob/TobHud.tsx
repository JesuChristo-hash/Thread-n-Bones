/**
 * Caverns of Tob: the fixed strips round the playfield: vitals, attributes, sidebar, inspect line and action bar.
 */
import type React from 'react';
import {
  ArrowDown, ArrowUp, BookOpen, Compass, Cpu, Droplets, Eye, Flame, Hand, HeartHandshake, Hourglass,
  Map as MapIcon, Menu, Shield, Swords, Users,
} from 'lucide-react';
import { EXCESS_SHARE, isLightVow } from '../../utils/tob/tobVows';
import { TURNS_PER_HOUR, type TobTime, formatClockReadout, getTobTime } from '../../utils/tob/tobTime';
import { SLEEP_WINDOW_END, SLEEP_WINDOW_START } from '../../utils/tob/tobStealth';
import {
  AMMO_LABELS, COMBAT_VERB_DEFS, MUTATION_DEFS, type MutationId, PLAY_MODE_DEFS, type TobActor,
  type TobGameState, type WeaponProfile, getActorEffectiveAgi, getActorEffectiveEgo, getActorEffectiveInt,
  getActorEffectiveQuickness, getActorEffectiveStr, getActorEffectiveTou, getActorEffectiveWil, getBearing, getCompanions,
  getLockedHostileTarget, getMissileAmmoKind, getPilgrimDetectionRadius, getPlayerMissileWeapon, getPsychicGlimmer, getShotsLeft, getWornAV,
  hasVisibleHostile, isAdjacentToBecomingNook, isOverburdened, performAttackNearest, performCycleStance,
  performCycleTargetLock, performEnterHere, performExitToOverworld, performPassBy, performPickup, performRest,
  performToggleSprint, performWait,
  performCommitPrecognition, performRevertPrecognition,
  SKILL_DEFS, type SkillId, getSkillRefusal,
} from '../../utils/tobEngine';
import { getSkillActions } from '../../utils/tob/tobSkills';
import { ABILITY_SLOTS, type ActionCellSpec, TobActionBar, formatDice, shortWeaponName } from '../TobActionBar';
import {
  ABILITY_BAR_LABELS, type CharTab, EffectChips, KeyHint, LOG_TONE_CLASS, NavPill,
  PilgrimPortrait, Stat, shotsText,
} from './tobScreenShared';
import { type EffectRow } from './tobEffectRows';

interface TobVitalsRibbonProps {
  p: TobActor;
  game: TobGameState;
  hpPct: number;
  av: number;
  dv: number;
  ma: number;
  moveSpeed: number;
  bodyTemp: number;
  heatStress: number;
  ambientTemp: number | null;
  chilled: boolean;
  thirstColor: 'text-[#5eead4]' | 'text-[#fbbf24]' | 'text-[#f87171]';
  thirstLabel: 'Quenched' | 'Thirsty' | 'Parched';
  clk: TobTime;
  clockTip: string;
  setShowPauseMenu: React.Dispatch<React.SetStateAction<boolean>>;
  openEffects: (key: string | null) => void;
}

export function TobVitalsRibbon({
  p, game, hpPct, av, dv, ma, moveSpeed, bodyTemp, heatStress, ambientTemp, chilled, thirstColor, thirstLabel,
  clk, clockTip, setShowPauseMenu, openEffects,
}: TobVitalsRibbonProps) {
  const longName = p.name.length > 20;
  const rawZone = game.viewMode === 'overworld' ? 'Overworld Salt Wastes' : game.zoneName;
  const cleanZone =
    game.viewMode === 'overworld'
      ? rawZone
      : rawZone
          .replace(/\s*\(Surface\)\s*$/i, '')
          .replace(/\s*—\s*Stratum\s*-\d+\s*$/i, '')
          .trim() || rawZone;
  const longZone = cleanZone.length > 20;
  const depthBadge = game.viewMode === 'overworld' ? 'MAP' : game.depth > 0 ? `-D${game.depth}` : 'SURF';
  const fullZoneTitle = game.viewMode === 'overworld' ? 'Overworld Salt Wastes (50×25)' : `${game.zoneName} · Depth ${game.depth}`;
  return (
    <div className="h-[26px] px-2 border-b border-[#16333b] flex items-center gap-2 text-[11px] leading-none whitespace-nowrap overflow-hidden">
      <div className="flex items-center gap-1.5 flex-[1.15_1_130px] min-w-[84px] max-w-[260px]">
        <span className="shrink-0" title={p.cybernetic ? 'True Kin' : 'Mutant Pilgrim'}>
          <PilgrimPortrait actor={p} size={18} />
        </span>
        <span
          data-hud-player-name="1"
          className={`min-w-0 font-bold text-[#fde047] truncate leading-[16px] ${longName ? 'text-[10px] tracking-[-0.02em]' : 'text-[11px]'}`}
          title={`${p.name}${game.playMode ? ` · ${PLAY_MODE_DEFS[game.playMode].name} mode` : ''}`}
        >
          {p.name}
        </span>
      </div>
      <div className="relative shrink-0 w-[116px] h-[16px] bg-[#1c1012] border border-[#2f5f6b] overflow-hidden" title={`HP ${p.hp} / ${p.maxHp}`}>
        <div
          className="h-full transition-all duration-100"
          style={{ width: `${hpPct}%`, background: hpPct > 50 ? '#15803d' : hpPct > 25 ? '#a16207' : '#b91c1c' }}
        />
        <div className="absolute inset-0 flex items-center justify-center font-bold text-[#f0fdf4] drop-shadow whitespace-nowrap" data-combat-label="hp">
          HP {p.hp}/{p.maxHp}
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-1.5">
        <Stat k="AV" tone="#5eead4" title={`Armor Value. Bearing ${getBearing(p)}, wearing ${getWornAV(p)} AV: ${isLightVow(p.vow) ? 'none' : `one point in ${EXCESS_SHARE}`} counts past it`}>{av}</Stat>
        <Stat k="DV" tone="#4ade80" title="Dodge Value">{dv}</Stat>
        <Stat k="MA" tone="#c084fc" title="Mental Armor (4 + WIL mod + Esper/gear bonuses)">{ma}</Stat>
      </div>
      <div className="shrink-0 flex items-center gap-1.5">
        <Stat k="QN" tone="#fde047" title="Quickness (action speed)">
          {getActorEffectiveQuickness(p, { turn: game.turn, depth: game.depth })}
        </Stat>
        <Stat k="MS" tone={moveSpeed > 100 ? '#5eead4' : moveSpeed < 100 ? '#f87171' : '#38bdf8'} title="Move Speed (walking energy cost)">
          {moveSpeed}
        </Stat>
      </div>
      <div className="shrink-0 flex items-center gap-1.5">
        <Stat k="LV" title="Level">{p.level}</Stat>
        <Stat k="XP" tone="#d8f3dc" title="Experience to next level">
          {p.xp}/{p.level * 100}
        </Stat>
      </div>
      <span className="shrink-0 flex items-center gap-1 font-bold" title={`Body temperature ${bodyTemp}°C`}>
        <span className={bodyTemp >= 60 ? 'text-[#fb923c]' : bodyTemp <= 0 ? 'text-[#67e8f9]' : 'text-[#e4f1f3]'}>{bodyTemp}°C</span>
        {heatStress > 1.01 && (
          <button type="button" data-combat-label="vital-badge" onClick={() => openEffects('heat')} className="cursor-pointer whitespace-nowrap shrink-0 px-1 py-px border border-[#fb923c]/60 bg-[#fb923c]/15 text-[10px] text-[#fb923c]" title={`Hot air (${ambientTemp}°C), not your body: you thirst x${heatStress.toFixed(2)} until the day cools or you wear thermal gear.`}>
            THIRST x{heatStress.toFixed(1)}
          </button>
        )}
        {chilled && (
          <button type="button" data-combat-label="vital-badge" onClick={() => openEffects('cold')} className="cursor-pointer whitespace-nowrap shrink-0 px-1 py-px border border-[#67e8f9]/60 bg-[#67e8f9]/15 text-[10px] text-[#67e8f9]" title="Chilled: no passive healing until warmer or insulated.">
            COLD
          </button>
        )}
      </span>
      <span className="shrink-0 flex items-center gap-1 font-bold text-[#38bdf8]" title={`Water: ${p.waterDrams} drams (also your coin)`}>
        <Droplets className="w-3 h-3" /> {p.waterDrams}$ <span className={thirstColor}>{thirstLabel}</span>
        {p.hungerState === 'hungry' && (
          <button type="button" data-combat-label="vital-badge" onClick={() => openEffects('hunger')} className="cursor-pointer whitespace-nowrap shrink-0 px-1 py-px border border-[#f59e0b]/60 bg-[#f59e0b]/15 text-[10px] text-[#fbbf24]" title="Hungry: cook a meal at a campfire (C) or eat rations.">
            HUNGRY
          </button>
        )}
        {p.hungerState === 'famished' && (
          <button type="button" data-combat-label="vital-badge" onClick={() => openEffects('hunger')} className="cursor-pointer whitespace-nowrap shrink-0 px-1 py-px border border-[#ef4444]/70 bg-[#ef4444]/20 text-[10px] text-[#f87171]" title="Famished (-1 STR, -1 AGI): eat or cook at a campfire (C).">
            FAMISHED
          </button>
        )}
      </span>
      <span className="shrink-0 font-bold" style={{ color: clk.color }} title={clockTip}>
        {clk.icon} {formatClockReadout(clk)}
      </span>
      <div className="flex-[1.35_1_150px] min-w-[96px] flex items-center justify-end gap-1.5" data-hud-zone="1" title={fullZoneTitle}>
        <span
          data-hud-zone-name="1"
          className={`min-w-0 truncate text-right font-bold text-[#5eead4] leading-[16px] ${longZone ? 'text-[10px] tracking-[-0.02em]' : 'text-[11px]'}`}
          title={fullZoneTitle}
        >
          {cleanZone}
        </span>
        <span className="shrink-0 whitespace-nowrap px-1 py-px border border-[#244e59] bg-[#081519] text-[9px] font-bold tracking-wider text-[#8cb0b8]">
          {depthBadge}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setShowPauseMenu((v) => !v)}
        title="System Menu & Audio (Esc)"
        className="shrink-0 h-[18px] px-1.5 bg-[#0e2228] hover:bg-[#173640] border border-[#2f6370] hover:border-[#5eead4] text-[10px] font-bold uppercase text-[#e4f1f3] flex items-center gap-1 cursor-pointer"
      >
        <Menu className="w-3 h-3" /> Menu
      </button>
    </div>
  );
}

interface TobAttributeBarProps {
  p: TobActor;
  carryWt: number;
  carryCap: number;
  effectChips: EffectRow[];
  openEffects: (key: string | null) => void;
  game: TobGameState;
  kc: (action: string) => string;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  showInventory: boolean;
  toggleCharTab: (tab: CharTab, alsoClosesOn?: CharTab[]) => void;
  showFactions: boolean;
  showJournal: boolean;
  openQuests: number;
  showSkills: boolean;
  buildPoints: number;
  showCampfire: boolean;
  setShowCampfire: (v: boolean | ((open: boolean) => boolean)) => void;
  showBand: boolean;
  setShowBand: (v: boolean | ((open: boolean) => boolean)) => void;
  showNook: boolean;
  setShowNook: (v: boolean | ((open: boolean) => boolean)) => void;
  lookCursor: { x: number; y: number; } | null;
  targetPrompt: { target: string; hp: string; range: string; bad: boolean; verb: string; detail: string; go: string; max?: number; min?: number; square?: boolean; } | null;
  setTargetingAbility: React.Dispatch<React.SetStateAction<MutationId | SkillId | null>>;
  setLookCursor: React.Dispatch<React.SetStateAction<{ x: number; y: number; } | null>>;
  autoExploring: boolean;
  setAutoExploring: React.Dispatch<React.SetStateAction<boolean>>;
  takeStairs: (dir: 'up' | 'down') => void;
}

export function TobAttributeBar({
  p, carryWt, carryCap, effectChips, openEffects, game, kc, applyUpdate, showInventory, toggleCharTab, showFactions,
  showJournal, openQuests, showSkills, buildPoints, showCampfire, setShowCampfire, showBand, setShowBand,
  showNook, setShowNook, lookCursor, targetPrompt, setTargetingAbility, setLookCursor, autoExploring,
  setAutoExploring, takeStairs,
}: TobAttributeBarProps) {
  return (
    <div className="h-[22px] px-2 flex items-center gap-3 text-[10px] leading-none whitespace-nowrap overflow-hidden">
      <div className="shrink-0 flex items-center gap-2">
        {/* Effective values: worn gear and implants move these */}
        {([
          ['STR', p.attrs.str, getActorEffectiveStr(p)],
          ['AGI', p.attrs.agi, getActorEffectiveAgi(p)],
          ['TOU', p.attrs.tou, getActorEffectiveTou(p)],
          ['INT', p.attrs.int, getActorEffectiveInt(p)],
          ['WIL', p.attrs.wil, getActorEffectiveWil(p)],
          ['EGO', p.attrs.ego, getActorEffectiveEgo(p)],
        ] as const).map(([k, base, eff]) => (
          <Stat
            key={k}
            k={k}
            tone={eff > base ? '#e879f9' : eff < base ? '#f87171' : undefined}
            title={eff === base ? `Base ${k} ${base}` : `Base ${k} ${base} ${eff > base ? '+' : '-'} ${Math.abs(eff - base)} from gear & implants`}
          >
            {eff}
          </Stat>
        ))}
      </div>
      <div className="shrink-0 flex items-center gap-2">
        <Stat
          k="WT"
          tone={isOverburdened(p) ? '#f87171' : carryWt >= carryCap * 0.8 ? '#fde68a' : '#9ec2cb'}
          title={`Carry Weight: ${carryWt} / ${carryCap} lbs (water 0.25 lbs a dram, ammunition weighs nothing). Overburdened halves Move Speed and rules out Sprint, Charge and Juke.`}
        >
          {Math.round(carryWt)}/{carryCap}
        </Stat>
        <Stat k="BITS" tone="#c084fc" title="Tinkering bits">{p.bits ?? 0}</Stat>
        {getPsychicGlimmer(p) > 0 && (
          <Stat k="GLIM" tone="#e879f9" title="Psychic Glimmer: grows with your mental mutations & Ego. At 20 or more, hunters may come for you underground from level 6 on">
            {getPsychicGlimmer(p)}
          </Stat>
        )}
      </div>
      <div className="flex-1 min-w-0 h-[16px] flex">
        <EffectChips chips={effectChips} onOpen={openEffects} />
      </div>
      <div className="shrink-0 flex items-center gap-[3px]">
        <NavPill
          icon={<MapIcon className="w-3 h-3" />}
          k={game.viewMode === 'overworld' ? '⏎' : kc('m')}
          tone="#38bdf8"
          title={game.viewMode === 'overworld' ? 'Enter Zone (Enter)' : 'Overworld Map (M)'}
          onClick={() =>
            game.viewMode === 'overworld'
              ? applyUpdate(performEnterHere)
              : applyUpdate((prev) => performExitToOverworld(prev))
          }
        />
        <NavPill icon={<Shield className="w-3 h-3" />} k={kc('i')} tone="#fde68a" active={showInventory} title="Equipment, Limbs & Gear (I)" onClick={() => toggleCharTab('equipment', ['tinkering'])} />
        <NavPill icon={<Users className="w-3 h-3" />} k={kc('f')} tone="#fbbf24" active={showFactions} title="Faction Reputation (F)" onClick={() => toggleCharTab('reputation')} />
        <NavPill
          icon={<BookOpen className="w-3 h-3" />}
          k={kc('j')}
          tone="#c084fc"
          active={showJournal}
          badge={openQuests}
          title={`Quests & Journal (J)${openQuests > 0 ? ` · ${openQuests} open` : ''}`}
          onClick={() => toggleCharTab('quests', ['journal'])}
        />
        <NavPill
          icon={<Swords className="w-3 h-3" />}
          k={kc('k')}
          tone="#93c5fd"
          active={showSkills}
          badge={buildPoints}
          className={buildPoints > 0 && !showSkills ? '!bg-[#2a220a] !border-[#fde047]' : ''}
          title={`Attributes, Skills, Mutations & Stances (K)${buildPoints > 0 ? ` · ${buildPoints} points to spend` : ''}`}
          onClick={() => toggleCharTab('skills')}
        />
        <NavPill icon={<Flame className="w-3 h-3" />} k={kc('c')} tone="#fb923c" active={showCampfire} title="Campfire Cooking & Flasks (C)" onClick={() => setShowCampfire((v) => !v)} />
        {game.viewMode === 'local' && getCompanions(game).length > 0 && (
          <NavPill
            icon={<HeartHandshake className="w-3 h-3" />}
            k={kc("'")}
            tone="#38bdf8"
            active={showBand}
            badge={getCompanions(game).length}
            title={`Companions: health and gear (${kc("'")}) · ${kc(';')} follow, hold or yield`}
            onClick={() => setShowBand((v) => !v)}
          />
        )}
        {isAdjacentToBecomingNook(game) && (
          <NavPill
            icon={<Cpu className="w-3 h-3" />}
            k={kc('n')}
            tone="#22d3ee"
            active={showNook}
            className="!border-[#22d3ee] animate-pulse"
            title="Open Becoming Nook (N)"
            onClick={() => setShowNook((v) => !v)}
          />
        )}
        <NavPill
          icon={<Eye className="w-3 h-3" />}
          k={kc('l')}
          tone="#5eead4"
          active={Boolean(lookCursor) && !targetPrompt}
          title="Look / Inspect (L)"
          onClick={() => {
            setTargetingAbility(null);
            setLookCursor((cur) => (cur ? null : { x: p.x, y: p.y }));
          }}
        />
        <NavPill icon={<Hand className="w-3 h-3" />} k={kc('g')} tone="#4ade80" title="Pick up loot, harvest or scoop liquid (G)" onClick={() => applyUpdate((prev) => performPickup(prev))} />
        <NavPill
          icon={<Compass className="w-3 h-3" />}
          k={kc('o')}
          tone="#a3e635"
          active={autoExploring}
          className={autoExploring ? 'animate-pulse' : ''}
          title="Auto-Explore (O)"
          onClick={() => setAutoExploring((v) => !v)}
        />
        <NavPill
          icon={<Hourglass className="w-3 h-3" />}
          k={kc('z')}
          tone="#9ab7be"
          title="Wait one hour (Z) · Shift: rest until dawn · Backquote: rest until healed"
          onClick={(e) => {
            if (game.viewMode !== 'local') return;
            const untilDawn = e.shiftKey;
            applyUpdate((prev) => performRest(prev, untilDawn ? { kind: 'phase', phase: 'dawn' } : { kind: 'turns', turns: TURNS_PER_HOUR }));
          }}
        />
        <NavPill icon={<ArrowUp className="w-3 h-3" />} k="<" tone="#fde047" title="Go up: walk to the stairs, then climb; on the surface, leave for the overworld (<)" onClick={() => takeStairs('up')} />
        <NavPill icon={<ArrowDown className="w-3 h-3" />} k=">" tone="#22d3ee" title="Go down: walk to known stairs, then descend (>)" onClick={() => takeStairs('down')} />
      </div>
    </div>
  );
}

interface TobSidebarProps {
  game: TobGameState;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  nearbyObjects: { key: string; glyph: string; color: string; arrow: string; label: string; x: number; y: number; }[];
  setShowDestinations: React.Dispatch<React.SetStateAction<boolean>>;
  travelTo: (x: number, y: number) => void;
  openCharTab: (tab: CharTab | null) => void;
  logContainerRef: React.RefObject<HTMLDivElement | null>;
}

/** Pass B: compact horizon/moon strip tied directly to Batch 6 clock (21:00–05:00 sleep window) and 5/9t detection radius. */
function TobSkyWidget({ game }: { game: TobGameState }) {
  const clk = getTobTime(game.turn);
  const det = getPilgrimDetectionRadius(game);
  const sleeping = clk.hourFloat >= SLEEP_WINDOW_START || clk.hourFloat < SLEEP_WINDOW_END;
  const pct = Math.max(0, Math.min(1, clk.hourFloat / 24));
  const orbX = 8 + pct * 224;
  const daylight = Math.sin(((clk.hourFloat - 6) / 12) * Math.PI);
  const orbY = clk.hourFloat >= 6 && clk.hourFloat <= 18 ? 24 - Math.max(0, daylight) * 16 : 10 + Math.abs(Math.cos((clk.hourFloat / 24) * Math.PI * 2)) * 4;
  const isSun = clk.hourFloat >= 6 && clk.hourFloat < 19;
  const sleepLeftW = (SLEEP_WINDOW_END / 24) * 240;
  const sleepRightX = (SLEEP_WINDOW_START / 24) * 240;
  const sleepRightW = 240 - sleepRightX;
  const stealthText = det.dark ? (det.lit ? `LIT ${det.radius}t` : `SHADOW ${det.radius}t`) : `DAY ${det.radius}t`;
  return (
    <div className="px-1.5 pt-1.5 pb-1 border-b border-[#1c3d47] bg-[#050d10] shrink-0" data-sky-widget="1">
      <svg viewBox="0 0 240 28" className="w-full h-[28px] border border-[#1d3e47] block bg-[#061016]">
        {/* Sleep window shading: 00:00–05:00 and 21:00–24:00 */}
        <rect x={0} y={0} width={sleepLeftW} height={28} fill="rgba(99, 102, 241, 0.24)" />
        <rect x={sleepRightX} y={0} width={sleepRightW} height={28} fill="rgba(99, 102, 241, 0.24)" />
        <line x1={sleepLeftW} y1={0} x2={sleepLeftW} y2={28} stroke="rgba(165, 180, 252, 0.45)" strokeWidth={1} strokeDasharray="2 2" />
        <line x1={sleepRightX} y1={0} x2={sleepRightX} y2={28} stroke="rgba(165, 180, 252, 0.45)" strokeWidth={1} strokeDasharray="2 2" />
        {/* Horizon silhouette */}
        <path d="M0 24 L26 20 L54 23 L88 18 L122 22 L158 17 L194 22 L222 19 L240 23 L240 28 L0 28 Z" fill="#0d2229" />
        {/* Current time vertical tick */}
        <line x1={orbX} y1={0} x2={orbX} y2={28} stroke={isSun ? 'rgba(253, 224, 71, 0.35)' : 'rgba(165, 243, 252, 0.35)'} strokeWidth={1} />
        {/* Sun / Moon orb */}
        <circle cx={orbX} cy={orbY} r={isSun ? 4 : 3.5} fill={isSun ? '#fde047' : '#e0f2fe'} />
        {!isSun && <circle cx={orbX + 1.5} cy={orbY - 0.8} r={2.8} fill="#061016" />}
      </svg>
      <div className="flex items-center justify-between gap-1 text-[9px] leading-tight mt-0.5 font-mono">
        <span className={sleeping ? 'text-[#c7d2fe] font-bold' : 'text-[#7fa4ad]'}>
          {sleeping ? 'TOWNS ASLEEP (21–05)' : `D${clk.day} · ${formatClockReadout(clk)}`}
        </span>
        <span className={det.dark && !det.lit ? 'text-[#5eead4] font-bold' : det.lit ? 'text-[#fde68a] font-bold' : 'text-[#7fa4ad]'}>
          {stealthText}
        </span>
      </div>
    </div>
  );
}

export function TobSidebar({ game, minimapRef, nearbyObjects, setShowDestinations, travelTo, openCharTab, logContainerRef }: TobSidebarProps) {
  return (
    <div className="w-[256px] shrink-0 h-full bg-[#081519] flex flex-col min-h-0">
      {game.viewMode === 'local' && (
        <>
          <TobSkyWidget game={game} />
          {/* Live Zone Minimap */}
          <div className="p-1.5 border-b border-[#1c3d47] bg-[#050d10] shrink-0">
            <canvas
              ref={minimapRef}
              className="w-full h-[112px] border border-[#1d3e47] block"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Nearby Objects Radar */}
          <div className="px-2 py-1 border-b border-[#1c3d47] bg-[#0a191e] shrink-0">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[#7fa4ad] font-bold">
              <span>Nearby ({nearbyObjects.length})</span>
              <button
                type="button"
                onClick={() => setShowDestinations(true)}
                title="Walk to a place you know (Backspace)"
                className="text-[#5eead4] hover:text-white uppercase tracking-[0.08em] cursor-pointer"
              >
                Go to [⌫]
              </button>
            </div>
            <div className="max-h-[92px] overflow-y-auto text-[11px] leading-[15px]">
              {nearbyObjects.length === 0 ? (
                <div className="text-[#5a7f87] italic">Nothing notable in sight.</div>
              ) : (
                nearbyObjects.slice(0, 8).map((obj) => (
                  <div
                    key={obj.key}
                    onClick={() => travelTo(obj.x, obj.y)}
                    className="flex items-center gap-1 cursor-pointer hover:bg-[#13303a]"
                    title={`${obj.label} (click to walk there)`}
                  >
                    <span style={{ color: obj.color }} className="font-bold w-3 text-center">
                      {obj.glyph}
                    </span>
                    <span className="text-[#5eead4] w-3 text-center">{obj.arrow}</span>
                    <span className="text-[#e4f1f3] truncate">{obj.label}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Message Log */}
      <div className="flex-1 flex flex-col min-h-0 px-2 py-1">
        <button
          type="button"
          title="Open the full Message Log"
          onClick={() => openCharTab('log')}
          className="text-left text-[10px] uppercase tracking-[0.12em] text-[#7fa4ad] hover:text-[#d7eef2] font-bold mb-0.5 shrink-0 cursor-pointer"
        >
          Message log ›
        </button>
        <div
          ref={logContainerRef}
          className="flex-1 overflow-y-auto space-y-[3px] text-[11px] leading-[14px]"
        >
          {game.logs.map((entry) => (
            <div key={entry.id} className={`pl-2 -indent-2 ${LOG_TONE_CLASS[entry.tone]}`}>
              <span className="text-[#4a7c87]">{'› '}</span>
              {entry.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface TobInspectLineProps {
  targetPrompt: { target: string; hp: string; range: string; bad: boolean; verb: string; detail: string; go: string; max?: number; min?: number; square?: boolean; } | null;
  game: TobGameState;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  inspectedLore: string;
  inspectedText: string;
  lookCursor: { x: number; y: number; } | null;
  weaponsTitle: string;
  weapons: WeaponProfile[];
}

export function TobInspectLine({ targetPrompt, game, applyUpdate, inspectedLore, inspectedText, lookCursor, weaponsTitle, weapons }: TobInspectLineProps) {
  return (
    <div
      className={`h-[20px] px-2 border-b flex items-center justify-between gap-4 text-[11px] leading-none whitespace-nowrap ${
            targetPrompt ? 'border-[#7f2d42] bg-[#1a0d12]' : 'border-[#16333b]'
          }`}
    >
      {game.viewMode === 'overworld' && game.roadOffer ? (
        <div className="flex-1 min-w-0 flex items-center gap-3 overflow-hidden" data-road-offer={game.roadOffer.kind}>
          <span className="shrink-0 px-1 py-0.5 bg-[#fde68a] text-[#1a1608] font-bold">SIGHTED</span>
          <span className="min-w-0 truncate leading-[16px] text-[#e4f1f3]" title={game.roadOffer.line}>{game.roadOffer.line}</span>
          <span className="shrink-0 flex items-center gap-2 text-[10px]">
            <button type="button" className="cursor-pointer" onClick={() => applyUpdate(performEnterHere)}>
              <KeyHint k="⏎">Investigate</KeyHint>
            </button>
            <button type="button" className="cursor-pointer" onClick={() => applyUpdate(performPassBy)}>
              <KeyHint k="SPC">Pass by</KeyHint>
            </button>
          </span>
        </div>
      ) : targetPrompt ? (
        <div className="flex-1 min-w-0 flex items-center gap-3 overflow-hidden">
          <span data-combat-label="target-verb" className="whitespace-nowrap shrink-0 px-1 py-0.5 bg-[#fda4af] text-[#1a0d12] font-bold">{targetPrompt.verb}</span>
          <span className="min-w-0 truncate leading-[16px] text-[#e4f1f3]">{targetPrompt.detail}</span>
          {targetPrompt.target && (
            <span className="shrink-0 flex items-center gap-1.5">
              <span className="text-[#7fa4ad]">›</span>
              <strong className="text-[#fde68a]">{targetPrompt.target}</strong>
              {targetPrompt.hp && <span data-combat-label="target-hp" className="whitespace-nowrap shrink-0 text-[#f87171]">HP {targetPrompt.hp}</span>}
            </span>
          )}
          {targetPrompt.range && (
            <span data-combat-label="target-range" className={`whitespace-nowrap shrink-0 font-bold ${targetPrompt.bad ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{targetPrompt.range}</span>
          )}
          <span className="shrink-0 flex items-center gap-2 text-[10px]">
            {targetPrompt.go && <KeyHint k="Click / ⏎">{targetPrompt.go}</KeyHint>}
            <KeyHint k="Esc">Cancel</KeyHint>
          </span>
        </div>
      ) : (
        <div
          className="flex-1 min-w-0 truncate leading-[16px] text-[#e4f1f3]"
          title={inspectedLore ? `${inspectedText} — ${inspectedLore}` : inspectedText}
        >
          <span className="text-[#7fa4ad] mr-1.5 font-bold">
            {game.viewMode === 'overworld' ? 'MAP:' : lookCursor ? 'LOOK:' : 'HERE:'}
          </span>
          {inspectedText}
          {inspectedLore && <span className="ml-2 italic text-[#7aa4af]">— {inspectedLore}</span>}
        </div>
      )}
      <div className="shrink-0 flex items-center gap-2 text-[10px] text-[#a3c6cf]" title={weaponsTitle}>
        <Swords className="shrink-0 w-3.5 h-3.5 text-[#fde68a]" />
        {weapons.slice(0, 3).map((w, i) => (
          <span key={i} className="whitespace-nowrap shrink-0" data-weapon={i} data-combat-label="weapon">
            <strong className={i === 0 ? 'text-[#fde68a]' : 'text-[#c9b27a]'}>{shortWeaponName(w.name)}</strong>{' '}
            PV<strong className="text-[#5eead4]">{w.pv}</strong> {formatDice(w)}
          </span>
        ))}
        {weapons.length > 3 && (
          <span className="whitespace-nowrap shrink-0 px-1 border border-[#244e59] text-[#8cb0b8]" data-combat-label="weapon-more" title={weaponsTitle}>
            +{weapons.length - 3}
          </span>
        )}
      </div>
    </div>
  );
}

interface TobActionCellsProps {
  game: TobGameState;
  p: TobActor;
  targetingVerb: 'charge' | 'juke' | 'disarm' | 'dig' | 'lift' | 'spray' | null;
  targetingAbility: MutationId | SkillId | null;
  beginTargeting: (abId: MutationId) => void;
  beginSkill: (id: SkillId) => void;
  /** Which nine of the powers and skills to show; wraps round. */
  barPage: number;
  turnBar: () => void;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  autoAttacking: boolean;
  toggleAutoAttack: () => void;
  kc: (action: string) => string;
  targetingMissile: boolean;
  beginMissileTargeting: () => void;
  triggerChargeVerb: () => void;
  triggerJukeVerb: () => void;
  triggerDisarmVerb: () => void;
}

export function TobActionCells({
  game, p, targetingVerb, targetingAbility, beginTargeting, beginSkill, barPage, turnBar, applyUpdate, autoAttacking, toggleAutoAttack, kc,
  targetingMissile, beginMissileTargeting, triggerChargeVerb, triggerJukeVerb, triggerDisarmVerb,
}: TobActionCellsProps) {
  const local = game.viewMode === 'local' && !game.gameOver;
  const lockedT = local ? getLockedHostileTarget(game) : null;
  const hostileSeen = local && hasVisibleHostile(game);
  const heavy = isOverburdened(p);
  const heavyTip = 'Overburdened: drop, sell or scrap weight first.';
  const missile = getPlayerMissileWeapon(p);
  const ammoKind = getMissileAmmoKind(missile);
  const ammo = getShotsLeft(p, missile);
  const stance = p.stance ?? 'dueling';
  const hasStance = Boolean(p.skills?.includes('long_blade_stance'));
  const verb = (
    id: 'charge' | 'juke' | 'disarm',
    label: string,
    k: string,
    idle: string,
    onClick: () => void
  ): ActionCellSpec => {
    const cd = p.combatCooldowns?.[id] ?? 0;
    const tooHeavy = heavy && id !== 'disarm';
    const aiming = targetingVerb === id;
    return {
      id,
      k,
      label,
      status: tooHeavy ? 'heavy' : aiming ? 'aim' : cd > 0 ? `${cd}t` : idle,
      state: !local || tooHeavy ? 'off' : aiming ? 'active' : cd > 0 ? 'cooling' : 'ready',
      title: `${COMBAT_VERB_DEFS[id].summary}${tooHeavy ? ` ${heavyTip}` : ''} (${k})`,
      onClick,
    };
  };
  const abilities: ActionCellSpec[] = p.abilities.map((ab, i) => {
    const def = MUTATION_DEFS[ab.id];
    const cooling = ab.cooldownLeft > 0 || (ab.maxCharges > 0 && ab.charges <= 0);
    return {
      id: ab.id,
      k: i < ABILITY_SLOTS ? String(i + 1) : '',
      label: ABILITY_BAR_LABELS[ab.id] ?? def.name,
      status: ab.cooldownLeft > 0 ? `${ab.cooldownLeft}t` : ab.maxCharges > 0 ? `${ab.charges}/${ab.maxCharges}` : '',
      state: !local ? 'off' : targetingAbility === ab.id ? 'active' : cooling ? 'cooling' : 'ready',
      kind: 'ability',
      title: `${def.name}: ${def.summary}`,
      onClick: () => beginTargeting(ab.id),
    };
  });
  const skills: ActionCellSpec[] = getSkillActions(p.skills).map((id, i) => {
    const def = SKILL_DEFS[id];
    const act = def.active!;
    const rest = p.skillCooldowns?.[id] ?? 0;
    const lasting = p.skillTurns?.[id] ?? 0;
    const bar = local ? getSkillRefusal(game, id) : 'Not here.';
    const k = i < ABILITY_SLOTS ? `${p.abilities.length > 0 ? '⇧' : ''}${i + 1}` : '';
    return {
      id,
      k,
      label: act.label,
      status: rest > 0 ? `${rest}t` : lasting > 0 ? 'on' : '',
      state: targetingAbility === id || lasting > 0 ? 'active' : !bar ? 'ready' : rest > 0 ? 'cooling' : 'off',
      title: `${def.name}: ${def.summary}${bar ? ` ${bar}` : ''}${k ? ` (${k})` : ''}`,
      onClick: () => beginSkill(id),
    };
  });
  // Nine slots: powers first, then skills. More than nine, and the last slot turns the page.
  const all = [...abilities, ...skills];
  const paged = all.length > ABILITY_SLOTS;
  const per = paged ? ABILITY_SLOTS - 1 : ABILITY_SLOTS;
  const pages = Math.max(1, Math.ceil(all.length / per));
  const page = barPage % pages;
  const slots = all.slice(page * per, page * per + per);
  if (paged) {
    for (let i = slots.length; i < per; i++) slots.push({ id: `gap-${i}`, k: '', label: '', state: 'empty', title: '' });
    slots.push({
      id: 'more', k: '\\', label: 'More', status: `${page + 1}/${pages}`, state: 'ready',
      title: 'Show the next powers and skills (\\). The first nine of each keep their keys on any page.', onClick: turnBar,
    });
  }
  const commands: ActionCellSpec[] = [
    {
      id: 'target',
      k: 'TAB',
      span: 2,
      label: lockedT ? lockedT.name : 'No target',
      status: lockedT ? `${lockedT.hp}/${lockedT.maxHp}` : '',
      state: lockedT || hostileSeen ? 'ready' : 'off',
      kind: lockedT ? 'target' : undefined,
      gauge: lockedT ? lockedT.hp / Math.max(1, lockedT.maxHp) : undefined,
      title: lockedT
        ? `Target: ${lockedT.name} ${lockedT.hp}/${lockedT.maxHp}. Next target (Tab), overlay (Alt)`
        : 'No target locked. Cycle targets (Tab), overlay (Alt)',
      onClick: () => applyUpdate((prev) => performCycleTargetLock(prev)),
    },
    {
      id: 'attack',
      k: '⇧A',
      label: 'Attack',
      state: hostileSeen ? 'ready' : 'off',
      title: 'Attack or close on the nearest visible hostile (Shift+A)',
      onClick: () => applyUpdate((prev) => performAttackNearest(prev)),
    },
    {
      id: 'auto',
      k: '^A',
      label: 'Auto',
      status: autoAttacking ? 'on' : '',
      state: autoAttacking ? 'active' : hostileSeen ? 'ready' : 'off',
      title: 'Keep attacking the locked target until something changes (Ctrl+A)',
      onClick: toggleAutoAttack,
    },
    {
      id: 'fire',
      k: kc('x'),
      label: 'Fire',
      status: missile ? shotsText(ammo) : '',
      state: !local || !missile || ammo <= 0 ? 'off' : targetingMissile ? 'active' : 'ready',
      title: missile
        ? `Fire ${missile.name}: PV${missile.basePV ?? 5} ${formatDice(missile)}, ${shotsText(ammo)} ${AMMO_LABELS[ammoKind]} (${kc('x')})`
        : 'No missile weapon equipped',
      onClick: beginMissileTargeting,
    },
    {
      id: 'stance',
      k: kc('v'),
      label: hasStance ? stance.charAt(0).toUpperCase() + stance.slice(1) : 'Stance',
      state: local && hasStance ? 'ready' : 'off',
      title: hasStance
        ? `${stance} stance: ${stance === 'defensive' ? '+1 AV, +2 DV' : stance === 'dueling' ? '+2 Hit, +1 PV' : '+2 PV, +2 damage, -2 DV'} with long blades. Next stance (${kc('v')})`
        : 'Learn Long Blade Stances in Skills to use this',
      onClick: () => applyUpdate((prev) => performCycleStance(prev)),
    },
    verb('charge', 'Charge', '⇧C', '+2PV', triggerChargeVerb),
    verb('juke', 'Juke', '⇧J', 'free', triggerJukeVerb),
    verb('disarm', 'Disarm', '⇧D', '', triggerDisarmVerb),
    {
      id: 'sprint',
      k: kc('p'),
      label: 'Sprint',
      status: heavy ? 'heavy' : p.sprintTurns > 0 ? `${p.sprintTurns}t` : p.sprintCooldown > 0 ? `${p.sprintCooldown}t` : '',
      state: !local || heavy ? 'off' : p.sprintTurns > 0 ? 'active' : p.sprintCooldown > 0 ? 'cooling' : 'ready',
      title: heavy ? `Sprint. ${heavyTip}` : `Sprint: +100 Move Speed for a few turns (${kc('p')})`,
      onClick: () => applyUpdate((prev) => performToggleSprint(prev)),
    },
  ];
  const wait: ActionCellSpec = {
    id: 'wait',
    k: 'SPC',
    label: 'Wait',
    state: local ? 'ready' : 'off',
    title: 'Pass one turn (Space)',
    onClick: () => applyUpdate((prev) => performWait(prev)),
  };
  return <TobActionBar abilities={slots} wait={wait} commands={commands} />;
}

/** Floats over the top of the playfield while a vision runs: the HUD's rows keep their heights and the map its scale. Narrow enough to sit between the inspect card's two corners. */
export function TobPrecogBar({
  game,
  applyUpdate,
}: {
  game: TobGameState;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
}) {
  if (!game.precog) return null;
  return (
    <div
      data-precog-bar="1"
      className="absolute top-2.5 left-1/2 -translate-x-1/2 z-10 h-[24px] px-2 border border-[#7e22ce] bg-[#1a0d2e]/95 shadow-lg flex items-center gap-4 text-[10px] leading-none whitespace-nowrap"
    >
      <div
        className="flex items-center gap-2 font-bold text-[#d8b4fe]"
        title={`None of this has happened yet. Return to turn ${game.precog.anchorTurn}, or commit and make it real; it becomes real by itself when the turns run out.`}
      >
        <Eye className="w-3 h-3 text-[#c084fc]" />
        <span>PRECOGNITION · {game.precog.turnsLeft}t left</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => applyUpdate((prev) => performRevertPrecognition(prev))}
          className="px-2 py-0.5 border border-[#c084fc] bg-[#2e1065] hover:bg-[#4c1d95] text-[#f3e8ff] font-bold uppercase cursor-pointer"
        >
          Return to Anchor
        </button>
        <button
          type="button"
          onClick={() => applyUpdate((prev) => performCommitPrecognition(prev))}
          className="px-2 py-0.5 border border-[#22d3ee]/80 bg-[#0c2a33] hover:bg-[#164e63] text-[#cffafe] font-bold uppercase cursor-pointer"
        >
          Commit Vision
        </button>
      </div>
    </div>
  );
}
