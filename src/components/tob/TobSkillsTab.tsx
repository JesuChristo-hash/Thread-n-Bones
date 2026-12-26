/**
 * Caverns of Tob: the Skills tab of the character window.
 */
import type React from 'react';
import { ARTS } from '../../utils/tob/tobArts';
import {
  MUTATION_DEFS, SKILL_DEFS, SKILL_TREE_LABELS, SKILL_TREE_ORDER, type SkillId, type TobActor, type TobGameState,
  getActorAmmoCount, getBaseMutationRank, getBearing, getBoughtMutationRank, getMutationRank, getOwnedMutationRank, getRapidAdvanceChoices, getSurgeRankLevel, getSurgeRankLimit, BOUGHT_RANK_MAX, RAPID_ADVANCE_BONUS, getWornAV, isSkillUnlockable, performCycleStance,
  applyWillpowerCooldown, performRapidAdvance, performSpendAttribute, performSwearVow, performUnlockSkill, performUpgradeOrLearnMutation,
} from '../../utils/tobEngine';
import { EXCESS_SHARE, VOWS, VOW_ORDER, type VowId, countWornAV, getVowRefusal, isLightVow } from '../../utils/tob/tobVows';
import { describeSkillNeeds, getSkillActions, meetsSkillNeeds } from '../../utils/tob/tobSkills';
import { ALL_MUTATIONS, ATTRIBUTE_ROWS } from './tobScreenShared';

interface TobSkillsTabProps {
  p: TobActor;
  setShowSkills: (v: boolean | ((open: boolean) => boolean)) => void;
  renderCharTabs: () => React.JSX.Element;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  game: TobGameState;
  /** The vow clicked once: swearing is for good, so it takes a second click. */
  vowConfirm: VowId | null;
  setVowConfirm: (v: VowId | null) => void;
}

export function TobSkillsTab({ p, setShowSkills, renderCharTabs, applyUpdate, game, vowConfirm, setVowConfirm }: TobSkillsTabProps) {
  const isMutant = p.genotype === 'mutant';
  const skillIds = Object.keys(SKILL_DEFS) as SkillId[];
  const bearing = getBearing(p);
  const worn = getWornAV(p);
  const actions = getSkillActions(p.skills);
  /** The key a known action sits on. */
  const slotOf = (sid: SkillId) => {
    const i = actions.indexOf(sid);
    return i < 0 || i > 8 ? '' : `${p.abilities.length > 0 ? '⇧' : ''}${i + 1}`;
  };
  const restOf = (turns: number) => applyWillpowerCooldown(p, turns);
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
          <div className="flex items-baseline gap-3 min-w-0 flex-wrap">
            <span data-char-sheet-name="1" className="text-xs font-bold text-[#fde047] break-words leading-tight">
              {p.name}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#93c5fd] shrink-0">
              {isMutant ? 'Weapon Styles & Mutations' : 'Weapon Styles & Discipline'}
            </span>
            <span className="text-[11px] font-bold text-[#fde047] shrink-0">
              SP: {p.skillPoints ?? 0}
            </span>
            {isMutant && (
              <span className="text-[11px] font-bold text-[#e879f9] shrink-0">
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
              Skill Trees · deeper costs and asks more
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* Buildcrafting: what the body can carry, and the one vow it swears. */}
              <div data-vows="1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047] mb-1">
                  <span>Vows &middot; one, for the whole run</span>
                  <span className={`font-normal normal-case tracking-normal ${worn > bearing ? 'text-[#fdba74]' : 'text-[#7fa4ad]'}`}>
                    Bearing {bearing} &middot; wearing {worn} AV, {countWornAV(worn, bearing, p.vow)} counts
                  </span>
                </div>
                <div className="text-[11px] text-[#9ec2cb] leading-snug mb-1.5">
                  Worn armour counts in full up to your Bearing; past it, {isLightVow(p.vow) ? 'none of it does' : `one point in ${EXCESS_SHARE} does`}.
                  Strength and the Tactics skills raise it.
                </div>
                <div className={isMutant ? 'space-y-1.5' : 'grid grid-cols-2 gap-1.5'}>
                  {VOW_ORDER.filter((id) => !p.vow || p.vow === id).map((id) => {
                    const refusal = getVowRefusal(id, p);
                    const sworn = p.vow === id;
                    return (
                      <div
                        key={id}
                        className={`p-2.5 border flex items-center justify-between gap-2.5 ${sworn ? 'bg-[#2a220a]/70 border-[#fde047]/60' : 'bg-[#0a181e] border-[#1f444f]'}`}
                      >
                        <div className="min-w-0">
                          <div className={`text-xs font-bold ${sworn ? 'text-[#fef08a]' : 'text-[#fde047]'}`}>{VOWS[id].name}</div>
                          <div className="text-[11px] text-[#9ec2cb] mt-1 leading-snug">{VOWS[id].gives}</div>
                          <div className="text-[11px] text-[#fca5a5] mt-0.5 leading-snug">{VOWS[id].costs}</div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(refusal)}
                          onClick={() => {
                            if (vowConfirm !== id) return setVowConfirm(id);
                            setVowConfirm(null);
                            applyUpdate((prev) => performSwearVow(prev, id));
                          }}
                          className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                            sworn
                              ? 'bg-[#1c1706] border-[#fde047]/50 text-[#fef08a] cursor-default'
                              : refusal
                                ? 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                                : 'bg-[#173640] hover:bg-[#1f4a57] border-[#fde047] text-[#fef08a] cursor-pointer'
                          }`}
                        >
                          {sworn ? 'Sworn' : refusal ? `Needs ${refusal}` : vowConfirm === id ? 'For good?' : 'Swear'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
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
                        {def.active && (
                          <span
                            className="text-[9px] uppercase px-1.5 py-0.5 bg-[#0d2430] border border-[#2d6270] text-[#93c5fd]"
                            title={`Something you do. Rests ${restOf(def.active.cooldown)} turns at your Willpower.`}
                          >
                            {slotOf(sid) ? `action · ${slotOf(sid)}` : 'action'} · {restOf(def.active.cooldown)}t
                          </span>
                        )}
                        {!owned && (
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] ${meetsSkillNeeds(p.attrs, sid) ? 'text-[#7fa4ad]' : 'text-[#f87171]'}`}>
                            {describeSkillNeeds(sid)}
                          </span>
                        )}
                        {def.requires && !owned && (
                          <span className={`text-[9px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] ${!p.skills?.includes(def.requires) ? 'text-[#f87171]' : 'text-[#7fa4ad]'}`}>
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
              {isMutant && (p.rapidAdvancePending ?? 0) > 0 && (() => {
                const rapidChoices = getRapidAdvanceChoices(game);
                return (
                  <div className="mx-3 mt-2 p-2 border border-[#f59e0b]/80 bg-[#2a1808] flex flex-col gap-1.5 shrink-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#fde047]">
                      Rapid Advancement (+{RAPID_ADVANCE_BONUS} ranks) · {p.rapidAdvancePending} pending
                    </div>
                    <div className="text-[10px] text-[#fcd34d] leading-snug">
                      Comes at level 5 and every 10 levels after. Surged ranks work up to Rank {getSurgeRankLimit(p.level)} at your level, and the rest wake as you grow.
                    </div>
                    {rapidChoices.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {rapidChoices.map((mid) => {
                          const baseRank = getOwnedMutationRank(p, mid);
                          const nextRank = baseRank + RAPID_ADVANCE_BONUS;
                          return (
                            <button
                              key={mid}
                              type="button"
                              onClick={() => applyUpdate((prev) => performRapidAdvance(prev, mid))}
                              className="px-2 py-1 border border-[#e879f9] bg-[#2b1240] hover:bg-[#3f1b5e] text-[10px] font-bold text-[#fae8ff] cursor-pointer"
                            >
                              {MUTATION_DEFS[mid].name} (R{baseRank} → R{nextRank})
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#fcd34d]">You have no physical mutation to surge. It is kept until you manifest one.</div>
                    )}
                  </div>
                );
              })()}
              <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2 content-start">
                {ALL_MUTATIONS.map((mid) => {
                  const def = MUTATION_DEFS[mid];
                  // Rank-ups buy base rank; Ego then bends mental mutations above or below it.
                  const rank = getOwnedMutationRank(p, mid);
                  const effRank = getMutationRank(p, mid);
                  // Ranks a surge gave ahead of the pilgrim's level: held, and not working yet.
                  const held = rank > getBaseMutationRank(p, mid);
                  const owned = rank > 0;
                  const maxed = getBoughtMutationRank(p, mid) >= BOUGHT_RANK_MAX;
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
                            title={
                              held
                                ? `Rank ${rank} from Rapid Advancement, working as Rank ${effRank}. All of it works from level ${getSurgeRankLevel(rank)}`
                                : owned && effRank !== rank
                                  ? `Base rank ${rank}, effective rank ${effRank} from Ego`
                                  : undefined
                            }
                          >
                            {owned ? (rank > getBoughtMutationRank(p, mid) ? `R${rank}` : `R${rank}/${BOUGHT_RANK_MAX}`) : 'Latent'}
                            {owned && !held && effRank !== rank && <span className="text-[#e879f9]"> (eff {effRank})</span>}
                          </span>
                        </div>
                        {held && (
                          <div className="text-[10px] text-[#fcd34d]" data-rank-held={mid}>
                            Works as R{effRank} for now; all of it from level {getSurgeRankLevel(rank)}
                          </div>
                        )}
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
                        {morphLocked ? 'Morph Locked' : maxed ? 'All Bought' : owned ? 'Rank Up (1 MP)' : 'Manifest (2 MP)'}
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
