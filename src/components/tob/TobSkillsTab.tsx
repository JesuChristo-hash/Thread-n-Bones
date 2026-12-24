/**
 * Caverns of Tob: the Skills tab of the character window.
 */
import type React from 'react';
import { ARTS } from '../../utils/tob/tobArts';
import {
  MUTATION_DEFS, SKILL_DEFS, SKILL_TREE_LABELS, SKILL_TREE_ORDER, type SkillId, type TobActor, type TobGameState,
  getActorAmmoCount, getBaseMutationRank, getMutationRank, isSkillUnlockable, performCycleStance,
  performSpendAttribute, performUnlockSkill, performUpgradeOrLearnMutation,
} from '../../utils/tobEngine';
import { ALL_MUTATIONS, ATTRIBUTE_ROWS } from './tobScreenShared';

interface TobSkillsTabProps {
  p: TobActor;
  setShowSkills: (v: boolean | ((open: boolean) => boolean)) => void;
  renderCharTabs: () => React.JSX.Element;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  game: TobGameState;
}

export function TobSkillsTab({ p, setShowSkills, renderCharTabs, applyUpdate, game }: TobSkillsTabProps) {
  const isMutant = p.genotype === 'mutant';
  const skillIds = Object.keys(SKILL_DEFS) as SkillId[];
  const learnedCount = skillIds.filter((sid) => p.skills?.includes(sid)).length;

  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
      onClick={() => setShowSkills(false)}
    >
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#60a5fa]/75 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#93c5fd]">
              {isMutant ? 'Weapon Styles & Mutations' : 'Weapon Styles & Discipline'}
            </span>
            <span className="text-[11px] font-bold text-[#fde047]">
              SP: {p.skillPoints ?? 0}
            </span>
            {isMutant && (
              <span className="text-[11px] font-bold text-[#e879f9]">
                MP: {p.mutationPoints ?? 0}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {p.skills?.includes('long_blade_stance') && (
              <button
                type="button"
                onClick={() => applyUpdate((prev) => performCycleStance(prev))}
                className="px-2 py-0.5 bg-[#13293d] hover:bg-[#1d3f5e] border border-[#60a5fa] text-[10px] font-bold uppercase text-[#dbeafe] cursor-pointer"
              >
                Stance: {p.stance ?? 'dueling'} [V]
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSkills(false)}
              className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
            >
              [ESC / K]
            </button>
          </div>
        </div>

        {/* Attributes: points from levelling are placed here */}
        <div className="px-3 py-1.5 border-b border-[#183640] text-[11px] flex items-center gap-2 shrink-0">
          <span className={`font-bold ${p.attributePoints ? 'text-[#fde047]' : 'text-[#7fa4ad]'}`}>
            {p.attributePoints ? `Attributes: ${p.attributePoints} to place` : 'Attributes'}
          </span>
          {ATTRIBUTE_ROWS.map(([key, hint]) => (
            <button
              key={key}
              type="button"
              disabled={!p.attributePoints}
              title={hint}
              onClick={() => applyUpdate((prev) => performSpendAttribute(prev, key))}
              className={`px-2 py-0.5 border font-bold ${
                          p.attributePoints
                            ? 'border-[#fde047]/70 bg-[#2a220a] text-[#fef08a] hover:bg-[#443710] cursor-pointer'
                            : 'border-[#1f444f] text-[#b7d4dc]'
                        }`}
            >
              {key.toUpperCase()} {p.attrs[key]}
              {p.attributePoints ? ' +' : ''}
            </button>
          ))}
        </div>

        {/* Ammo Bar */}
        <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] text-[#9ec2cb] flex items-center justify-between shrink-0">
          <span>
            Ammo Reserves &middot; Arrows: <strong className="text-[#fde047]">{getActorAmmoCount(p, 'arrow')}</strong>
            {' · '}Slugs: <strong className="text-[#e2e8f0]">{getActorAmmoCount(p, 'slug')}</strong>
            {' · '}Cells: <strong className="text-[#38bdf8]">{getActorAmmoCount(p, 'cell')}</strong>
          </span>
          <span className="text-[#7fa4ad]">
            Learned Styles: <strong className="text-[#86efac]">{learnedCount}/{skillIds.length}</strong>
          </span>
        </div>

        {/* Body */}
        <div className={`${isMutant ? 'grid grid-cols-2 divide-x divide-[#1f444f]' : 'flex flex-col'} flex-1 min-h-0`}>
          {/* Weapon Styles Column */}
          <div className="flex flex-col min-h-0">
            <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] text-[#93c5fd] shrink-0">
              Skill Trees · costs rise deeper in each tree
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {SKILL_TREE_ORDER.map((tree) => {
                const ids = skillIds.filter((sid) => SKILL_DEFS[sid].tree === tree);
                const have = ids.filter((sid) => p.skills?.includes(sid)).length;
                return (
                  <div key={tree}>
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#5eead4] mb-1">
                      <span>{SKILL_TREE_LABELS[tree]}</span>
                      <span className="text-[#7fa4ad] font-normal">{have}/{ids.length}</span>
                    </div>
                    <div className={isMutant ? 'space-y-1.5' : 'grid grid-cols-2 gap-1.5'}>
              {ids.map((sid) => {
                const def = SKILL_DEFS[sid];
                const owned = Boolean(p.skills?.includes(sid));
                const locked = !owned && !isSkillUnlockable(p, sid);
                const canBuy = !owned && !locked && (p.skillPoints ?? 0) >= def.cost;
                return (
                  <div
                    key={sid}
                    className={`p-2.5 border flex items-center justify-between gap-2.5 ${
                                owned
                                  ? 'bg-[#0b241b]/80 border-[#4ade80]/60'
                                  : 'bg-[#0a181e] border-[#1f444f]'
                              }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#fde047]'}`}>
                          {def.name}
                        </span>
                        {def.requires && !owned && (
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] ${locked ? 'text-[#f87171]' : 'text-[#7fa4ad]'}`}>
                            needs {SKILL_DEFS[def.requires].name}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#9ec2cb] mt-1 leading-snug">{def.summary}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => applyUpdate((prev) => performUnlockSkill(prev, sid))}
                      className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                                  owned
                                    ? 'bg-[#0a1f18] border-[#4ade80]/50 text-[#86efac] cursor-default'
                                    : canBuy
                                      ? 'bg-[#173640] hover:bg-[#1f4a57] border-[#fde047] text-[#fef08a] cursor-pointer'
                                      : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                                }`}
                    >
                      {owned ? 'Learned' : locked ? `Locked · ${def.cost} SP` : `${def.cost} SP`}
                    </button>
                  </div>
                );
              })}
                    </div>
                  </div>
                );
              })}
              {/* Arts: taught only by their masters, after a trial (tobArts). */}
              <div data-arts="1">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] mb-1">
                  Arts · taught by masters, never bought
                </div>
                {ARTS.map((art) => {
                  const known = p.arts?.includes(art.id);
                  const trial = game.quests.find((q) => q.kind === 'trial' && q.artId === art.id);
                  return (
                    <div key={art.id} className={`text-[11px] leading-snug py-0.5 ${known ? 'text-[#fef08a]' : 'text-[#5e8089]'}`}>
                      <span className="font-bold">{known ? art.name : trial ? art.name : '? ? ?'}</span>
                      {known
                        ? ` · ${art.rule}`
                        : trial
                          ? ` · ${trial.completed ? `trial done: return to ${trial.giver}` : `trial ${trial.progress}/${trial.targetCount} for ${trial.giver}`}`
                          : ' · a master somewhere knows it'}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Genome Evolution Column (Mutants Only) */}
          {isMutant && (
            <div className="flex flex-col min-h-0">
              <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#e879f9] shrink-0">
                <span>Genome Evolution</span>
                <span className="text-[#9ec2cb] normal-case tracking-normal font-normal">Rank Up: 1 MP · Manifest: 2 MP</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2 content-start">
                {ALL_MUTATIONS.map((mid) => {
                  const def = MUTATION_DEFS[mid];
                  // Rank-ups buy base rank; Ego then bends mental mutations above or below it.
                  const rank = getBaseMutationRank(p, mid);
                  const effRank = getMutationRank(p, mid);
                  const owned = rank > 0;
                  const maxed = rank >= 5;
                  const morphLocked =
                    !owned &&
                    ((p.morphotype === 'chimera' && def.category !== 'physical') ||
                      (p.morphotype === 'esper' && def.category !== 'mental'));
                  const cost = owned ? 1 : 2;
                  const canSpend = !maxed && !morphLocked && (p.mutationPoints ?? 0) >= cost;
                  return (
                    <div
                      key={mid}
                      className={`p-2 border flex flex-col justify-between gap-2 ${
                                  owned
                                    ? 'bg-[#191026] border-[#c084fc]/70'
                                    : 'bg-[#09151b] border-[#1f3e47]'
                                }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[11px] font-bold truncate ${owned ? 'text-[#f0abfc]' : 'text-[#cbd5e1]'}`}>
                            {def.name}
                          </span>
                          <span
                            className="text-[10px] font-bold text-[#fde047] shrink-0"
                            title={owned && effRank !== rank ? `Base rank ${rank}, effective rank ${effRank} from Ego` : undefined}
                          >
                            {owned ? `R${rank}/5` : 'Latent'}
                            {owned && effRank !== rank && <span className="text-[#e879f9]"> (eff {effRank})</span>}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#9ec2cb] mt-0.5 leading-snug">{def.summary}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canSpend}
                        onClick={() => applyUpdate((prev) => performUpgradeOrLearnMutation(prev, mid))}
                        className={`w-full py-1 border text-[10px] font-bold uppercase ${
                                    maxed
                                      ? 'bg-[#120b1c] border-[#581c87] text-[#a855f7] cursor-default'
                                      : canSpend
                                        ? 'bg-[#2b1240] hover:bg-[#3f1b5e] border-[#e879f9] text-[#fae8ff] cursor-pointer'
                                        : 'bg-[#071115] border-[#1a343c] text-[#4d6e75] cursor-not-allowed'
                                  }`}
                      >
                        {morphLocked ? 'Morph Locked' : maxed ? 'Max Rank' : owned ? 'Rank Up (1 MP)' : 'Manifest (2 MP)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>Gain Skill Points &amp; Mutation Points on level-up or via Water-Sib instruction.</span>
          <span>[ESC / K] Close</span>
        </div>
      </div>
    </div>
  );
}
