/**
 * Caverns of Tob: the Pylon, the Verdict Console, victory and death.
 */
import type React from 'react';
import { useState } from 'react';
import { ENDING_CONSEQUENCES, FOURTH_NAME_PATH_LABELS } from '../../utils/tob/tobEndings';
import { QUIET_ENDING_PROMPT } from '../../utils/tob/tobCompanionArc';
import { BREACH_PROMPT, FUGITIVE_VERDICT_PROMPT } from '../../utils/tob/tobFugitive';
import type { PylonEnding } from '../../utils/tob/tobQuests';
import {
  FLOOD_VERDICT_PROMPT, type SumpVerdict, getVerdictConsequences, VERDICT_PROMPT,
} from '../../utils/tob/tobSump';
import {
  type LiquidKind, type MutationId, type SkillId, PYLON_DEAF_LINE, type TobActor, type TobGameState, getPylonMissing,
  getVerdictOutcomeOf, getVerdictRefusal, hasTobCheckpoint, isFloodRun, loadTobCheckpoint,
  performDismissPylonPrompt, performDismissVerdictPrompt, performDismissVictory, performResolvePylon,
  performResolveVerdict, getChronicleSummary, getGolemBar,
} from '../../utils/tobEngine';
import { DEATH_KIND_ICON, inferDeathKind } from '../../utils/tob/tobProps';
import { ModalPixelIcon, VERDICT_TONES, getVerdictChoices } from './tobScreenShared';
import { TobGolemWindow } from './TobGolemWindow';

interface TobPylonWindowProps {
  game: TobGameState;
  keyRef: React.MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
}

export function TobPylonWindow({ game, applyUpdate, keyRef }: TobPylonWindowProps) {
  const [forging, setForging] = useState(false);
  const golemBar = getGolemBar(game);
  const pylonMissing = getPylonMissing(game);
  const canWeir = pylonMissing.length === 0;
  const choose = (c: PylonEnding) => applyUpdate((prev) => performResolvePylon(prev, c));
  if (forging && !golemBar) return <TobGolemWindow game={game} applyUpdate={applyUpdate} onBack={() => setForging(false)} keyRef={keyRef} />;
  keyRef.current = (e) => {
    if (e.key === 'Escape') applyUpdate((prev) => performDismissPylonPrompt(prev));
    else if ((e.key === 'g' || e.key === 'G') && !golemBar) setForging(true);
    return true;
  };
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3">
      <div className="w-[520px] bg-[#08151b] border-2 border-[#38bdf8] p-5 shadow-2xl space-y-3">
        <div className="flex items-center justify-between border-b border-[#1b3d4a] pb-2">
          <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
            <ModalPixelIcon id="pylon" size={24} />
            Ascension Pylon · Stratum -{game.depth}
          </span>
          <button
            type="button"
            onClick={() => applyUpdate((prev) => performDismissPylonPrompt(prev))}
            className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>
        <p className="text-xs text-[#cfe3e8] leading-relaxed">
          The Fourth Sultan’s counterweight hums in the dark, balancing Tob’s deep aquifer against the upper firmament.
        </p>
        {game.pylonEnding && (
          <p className="text-[11px] text-[#a7f3d0] leading-relaxed">You have answered it. It asks nothing more.</p>
        )}
        {!canWeir && !game.pylonEnding && (
          <p className="text-[11px] text-[#fca5a5] leading-relaxed border border-[#4b1d1d] bg-[#1a0b0b] px-2 py-1.5">
            {PYLON_DEAF_LINE} Missing: {pylonMissing.join(', ')}.
          </p>
        )}
        {game.pylonEnding ? null : game.fugitive ? (
          <button
            type="button"
            disabled={!canWeir}
            onClick={() => choose('breach')}
            className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#1a1230] hover:bg-[#271b47] border-[#a78bfa] text-[#ddd6fe] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
          >
            <div className="text-xs font-bold uppercase tracking-wider">{BREACH_PROMPT.title}</div>
            <div className="text-[11px] mt-0.5">{canWeir ? BREACH_PROMPT.text : BREACH_PROMPT.needs}</div>
          </button>
        ) : (
        <div className="space-y-2">
          <button
            type="button"
            disabled={!canWeir}
            onClick={() => choose('weir')}
            className={`w-full text-left p-2.5 border ${
                        canWeir
                          ? 'bg-[#0b241b] hover:bg-[#12382b] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                          : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'
                      }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider">1. Re-key the Weir (Save Tob)</div>
            <div className="text-[11px] mt-0.5">
              {canWeir
                ? 'Fit the Regulator & Filter-Heart and speak the Fourth Name. Sweet water rises forever.'
                : 'Requires Chrome-Lined Regulator, Mycelial Filter-Heart, and the Fourth Name.'}
            </div>
          </button>
          <button
            type="button"
            disabled={!canWeir}
            onClick={() => choose('ascend')}
            className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
          >
            <div className="text-xs font-bold uppercase tracking-wider">2. Ride the Spindle Beam (Ascend)</div>
            <div className={`text-[11px] mt-0.5 ${canWeir ? 'text-[#e6dc9c]' : ''}`}>
              Lock onto the Spindle signal and rise above the salt-crusted heavens of Tob. Ends the run.
            </div>
          </button>
          <button
            type="button"
            disabled={!canWeir}
            onClick={() => choose('flood')}
            className={`w-full text-left p-2.5 border ${canWeir ? 'bg-[#0d1c2b] hover:bg-[#142c44] border-[#38bdf8] text-[#bae6fd] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'}`}
          >
            <div className="text-xs font-bold uppercase tracking-wider">3. Shatter the Counterweight (The Deep Flood)</div>
            <div className={`text-[11px] mt-0.5 ${canWeir ? 'text-[#9fd3f0]' : ''}`}>
              Break the fourth Sultan’s machine completely, drowning the old chrome order in a wild tide. The surface floods and grows wilder.
            </div>
          </button>
        </div>
        )}
        <button
          type="button"
          data-pylon-golem="1"
          disabled={Boolean(golemBar)}
          onClick={() => setForging(true)}
          className={`w-full text-left p-2.5 border ${golemBar ? 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed' : 'bg-[#1c1408] hover:bg-[#2b1f0c] border-[#fbbf24] text-[#fde68a] cursor-pointer'}`}
        >
          <div className="text-xs font-bold uppercase tracking-wider">[G] Raise a Golem</div>
          <div className="text-[11px] mt-0.5">
            {golemBar
              ? `${golemBar}.`
              : 'The lattice will hold one shape for you: a frame, a liquid, a weapon and a heart, all out of your own pack. It answers no question and ends nothing.'}
          </div>
        </button>
      </div>
    </div>
  );
}

interface TobVerdictWindowProps {
  game: TobGameState;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
}

export function TobVerdictWindow({ game, applyUpdate }: TobVerdictWindowProps) {
  const verdicts = getVerdictChoices(game);
  const words = game.fugitive ? FUGITIVE_VERDICT_PROMPT : isFloodRun(game) ? FLOOD_VERDICT_PROMPT : VERDICT_PROMPT;
  const texts: Record<SumpVerdict, string> = {
    ratify: words.ratify,
    shatter: words.shatter,
    usurp: FUGITIVE_VERDICT_PROMPT.usurp,
    amend: QUIET_ENDING_PROMPT,
  };
  const choose = (v: SumpVerdict) => applyUpdate((prev) => performResolveVerdict(prev, v));
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3">
      <div className="w-[540px] bg-[#08151a] border-2 border-[#38bdf8] shadow-2xl">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f]">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#7dd3fc]">
            <ModalPixelIcon id="verdict" size={22} />
            Verdict Console · The Cistern Sanctum
          </span>
          <button
            type="button"
            onClick={() => applyUpdate((prev) => performDismissVerdictPrompt(prev))}
            className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-xs text-[#cfe3e8] leading-relaxed">{words.intro}</p>
          {verdicts.map((v, n) => {
            const why = getVerdictRefusal(game, v);
            const tone = VERDICT_TONES[v];
            return (
              <button
                key={v}
                type="button"
                disabled={Boolean(why)}
                onClick={() => choose(v)}
                className={`w-full text-left p-2.5 border ${why ? 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed' : `${tone.box} cursor-pointer`}`}
              >
                <div className="text-xs font-bold uppercase tracking-wider">
                  {n + 1}. {tone.label}
                </div>
                <div className="text-[11px] mt-0.5">{why ?? texts[v]}</div>
                {!why && (
                  <ul className={`text-[10px] mt-1 space-y-0.5 ${tone.list}`}>
                    {getVerdictConsequences(getVerdictOutcomeOf(game, v), Boolean(game.fugitive)).map((line) => (
                      <li key={line}>· {line}</li>
                    ))}
                  </ul>
                )}
              </button>
            );
          })}
        </div>
        <div className="px-3 py-1.5 border-t border-[#1f444f] text-[10px] text-[#6e929c]">
          {verdicts.map((v, n) => `[${n + 1}] ${v[0].toUpperCase()}${v.slice(1)}`).join(' · ')} · [ESC] Step back (no time passes)
        </div>
      </div>
    </div>
  );
}

interface TobVictoryWindowProps {
  game: TobGameState;
  p: TobActor;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  setPhase: React.Dispatch<React.SetStateAction<'TITLE' | 'CHARGEN' | 'PLAYING'>>;
}

export function TobVictoryWindow({ game, p, applyUpdate, setPhase }: TobVictoryWindowProps) {
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
      <div className="w-[480px] bg-[#09161b] border-2 border-[#facc15] p-6 text-center shadow-2xl">
        <div className="flex justify-center mb-2">
          <ModalPixelIcon id="trophy" size={44} />
        </div>
        <div className="text-xs tracking-[0.28em] text-[#fde047] uppercase mb-1">
          {game.pylonEnding === 'weir'
            ? 'The Souring Tide · Restored'
            : game.pylonEnding === 'breach'
              ? 'The Souring Tide · Overruled'
            : game.pylonEnding === 'flood'
              ? 'The Souring Tide · Unbound'
              : game.pylonEnding === 'ascend' || game.victorySummary?.includes('Ascension Pylon')
                ? 'Spindle Ascension'
                : 'Stratum -5 Sanctum Cleared'}
        </div>
        <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
          {game.pylonEnding === 'weir'
            ? 'THE WEIR HOLDS'
            : game.pylonEnding === 'breach'
              ? 'THE BREACH IS FORCED'
            : game.pylonEnding === 'flood'
              ? 'THE DEEP FLOOD'
              : game.pylonEnding === 'ascend' || game.victorySummary?.includes('Ascension Pylon')
                ? 'RISEN FROM TOB'
                : 'SULTAN VAULT CONQUERED'}
        </div>
        <div className="text-sm text-[#e4f1f3] mb-4">
          {game.victorySummary || 'The Chrome Cherub lies shattered and the Vault of Tob is yours.'}
        </div>
        {game.pylonEnding && (
          <ul className="text-[11px] text-left text-[#bfe3ea] mb-4 space-y-1 border-t border-[#1f444f] pt-2">
            {ENDING_CONSEQUENCES[game.pylonEnding].map((line) => (
              <li key={line}>· {line}</li>
            ))}
            {game.fourthNamePath && game.pylonEnding !== 'ascend' && (
              <li className="text-[#8cb0b8]">· The Fourth Name was {FOURTH_NAME_PATH_LABELS[game.fourthNamePath]}.</li>
            )}
          </ul>
        )}
        <div className="text-xs text-[#92b8c2] mb-2">
          Level {p.level} &middot; Turn {game.turn} &middot; Water: {p.waterDrams}$
        </div>
        {(() => {
          const sum = getChronicleSummary(game.chronicle);
          if (sum.milestones === 0) return null;
          return (
            <div className="text-[10px] text-[#7fa4ad] mb-4" data-chronicle-summary="1">
              Chronicle: {sum.milestones} milestone{sum.milestones === 1 ? '' : 's'}
              {sum.deepestDepth > 0 ? ` · Deepest -${sum.deepestDepth}` : ''}
              {sum.bosses > 0 ? ` · ${sum.bosses} felled` : ''}
            </div>
          );
        })()}
        <div className="flex items-center justify-center gap-3">
          {game.pylonEnding !== 'ascend' && (
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performDismissVictory(prev))}
              className="px-4 py-2 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[#bbf7d0] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Continue Delving
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('CHARGEN')}
            className="px-4 py-2 bg-[#2b220c] hover:bg-[#403212] border border-[#facc15] text-[#fef08a] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            New Pilgrim
          </button>
        </div>
      </div>
    </div>
  );
}

interface TobGameOverWindowProps {
  game: TobGameState;
  p: TobActor;
  setGame: React.Dispatch<React.SetStateAction<TobGameState>>;
  setLookCursor: React.Dispatch<React.SetStateAction<{ x: number; y: number; } | null>>;
  setTargetingAbility: React.Dispatch<React.SetStateAction<MutationId | SkillId | null>>;
  setTargetingMissile: React.Dispatch<React.SetStateAction<boolean>>;
  setTargetingGrenadeId: React.Dispatch<React.SetStateAction<string | null>>;
  setTargetingPour: React.Dispatch<React.SetStateAction<LiquidKind | null>>;
  setTargetingSplashId: React.Dispatch<React.SetStateAction<string | null>>;
  setAutoExploring: React.Dispatch<React.SetStateAction<boolean>>;
  setPhase: React.Dispatch<React.SetStateAction<'TITLE' | 'CHARGEN' | 'PLAYING'>>;
  onExit: () => void;
}

export function TobGameOverWindow({
  game, p, setGame, setLookCursor, setTargetingAbility, setTargetingMissile, setTargetingGrenadeId,
  setTargetingPour, setTargetingSplashId, setAutoExploring, setPhase, onExit,
}: TobGameOverWindowProps) {
  const cause = game.deathProvenance?.cause ?? game.deathCause ?? 'Claimed by the caverns';
  const kind = game.deathProvenance?.kind ?? inferDeathKind(cause);
  const iconId = DEATH_KIND_ICON[kind];
  const epitaph = game.deathProvenance?.epitaph ?? `Here lies ${p.name}\n${cause}\nTurn ${game.turn} · ${game.zoneName}`;
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
      <div
        className="w-[460px] bg-[#0a1316] border-2 border-[#ef4444] p-6 text-center shadow-2xl"
        data-death-card="1"
        data-death-kind={kind}
      >
        <div className="flex justify-center mb-2">
          <ModalPixelIcon id={iconId} size={48} />
        </div>
        <div className="text-xs tracking-[0.28em] text-[#f87171] uppercase mb-1">
          Life Extinguished
        </div>
        <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
          YOU HAVE PERISHED
        </div>
        <div className="mx-auto mb-4 max-w-[412px] border border-[#334155] bg-[#060c0f] px-4 py-3 text-xs leading-relaxed text-[#cbd5e1] whitespace-pre-line break-words font-mono">
          {epitaph}
        </div>
        <div className="text-[11px] text-[#92b8c2] mb-2">
          {game.deathProvenance?.killerName ? <>Felled by <strong className="text-[#fca5a5]">{game.deathProvenance.killerName}</strong> · </> : null}
          Stratum {game.depth} · Level {p.level} · Turn {game.turn}
        </div>
        {(() => {
          const sum = getChronicleSummary(game.chronicle);
          if (sum.milestones === 0) return null;
          return (
            <div className="text-[10px] text-[#7fa4ad] mb-4" data-chronicle-summary="1">
              Chronicle: {sum.milestones} milestone{sum.milestones === 1 ? '' : 's'}
              {sum.deepestDepth > 0 ? ` · Deepest -${sum.deepestDepth}` : ''}
              {sum.bosses > 0 ? ` · ${sum.bosses} felled` : ''}
            </div>
          );
        })()}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          {game.playMode === 'roleplay' && hasTobCheckpoint() && (
            <button
              type="button"
              onClick={async () => {
                const restored = await loadTobCheckpoint();
                if (restored) {
                  setGame(restored);
                  setLookCursor(null);
                  setTargetingAbility(null);
                  setTargetingMissile(false);
                  setTargetingGrenadeId(null);
                  setTargetingPour(null);
                  setTargetingSplashId(null);
                  setAutoExploring(false);
                }
              }}
              className="px-4 py-2 bg-[#0b2a36] hover:bg-[#124154] border border-[#22d3ee] text-[#a5f3fc] text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reload Settlement Checkpoint
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('CHARGEN')}
            className="px-4 py-2 bg-[#231515] hover:bg-[#3a1d1d] border border-[#f87171] text-[#fee2e2] text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            New Pilgrim (R)
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-[#e4f1f3] text-xs uppercase tracking-wider cursor-pointer"
          >
            Exit to Splash
          </button>
        </div>
      </div>
    </div>
  );
}
