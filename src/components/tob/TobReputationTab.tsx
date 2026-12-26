/**
 * Caverns of Tob: the Reputation tab of the character window.
 */
import type React from 'react';
import { PATROL_HATRED_THRESHOLD } from '../../utils/tob/tobCrime';
import { GRUDGE_FADE_PER_DAY } from '../../utils/tob/tobFactions';
import {
  FACTION_RITUAL_PROTOCOLS, type TobGameState, buildEffectiveFactionRep, getCrimeRecord, getFactionDisplayName, isPlayerOathbreaker,
  REP_WRIT_BONUS, getWritRefusal, performUseRepWrit,
} from '../../utils/tobEngine';
import { DISPLAY_FACTIONS } from './tobScreenShared';

interface TobReputationTabProps {
  game: TobGameState;
  setShowFactions: (v: boolean | ((open: boolean) => boolean)) => void;
  renderCharTabs: () => React.JSX.Element;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
}

export function TobReputationTab({ game, setShowFactions, renderCharTabs, applyUpdate }: TobReputationTabProps) {
  const writs = game.player.inventory.filter((it) => it.isRepWrit);
  const effRep = buildEffectiveFactionRep(game.factionRep, game.player, game.sultans);
  const alliedCnt = DISPLAY_FACTIONS.filter((f) => (effRep[f] ?? 0) >= 100).length;
  const friendlyCnt = DISPLAY_FACTIONS.filter((f) => {
    const r = effRep[f] ?? 0;
    return r >= 50 && r < 100;
  }).length;
  const hostileCnt = DISPLAY_FACTIONS.filter((f) => (effRep[f] ?? 0) < 0).length;
  const crimes = getCrimeRecord(game);
  const oathbroken = isPlayerOathbreaker(game);
  const crimeTotal = crimes.assaults + crimes.thefts + crimes.murders;
  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
      onClick={() => setShowFactions(false)}
    >
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#fde047]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047]">
              Faction Standings ({DISPLAY_FACTIONS.length} Polities)
            </span>
            <span className="text-[10px] text-[#7fa4ad]">
              <strong className="text-[#4ade80]">{alliedCnt}</strong> Allied
              {' · '}
              <strong className="text-[#5eead4]">{friendlyCnt}</strong> Friendly
              {' · '}
              <strong className="text-[#f87171]">{hostileCnt}</strong> Hostile
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFactions(false)}
            className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC / F]
          </button>
        </div>

        {/* Phase 12.3: Oathbreaker brand & crime ledger */}
        {(oathbroken || crimeTotal > 0) && (
          <div className="px-3 py-1.5 border-b border-[#1f444f] bg-[#1a0a0d] flex items-center gap-3 flex-wrap text-[10px] shrink-0">
            {oathbroken && (
              <span
                title="You slew a water-sib. Water Rituals are refused, traders gouge you, and bounty wardens ride the roads."
                className="px-1.5 py-0.5 uppercase font-bold border border-[#ef4444] bg-[#2a0a0d] text-[#fca5a5] cursor-help"
              >
                Oathbreaker
              </span>
            )}
            {crimeTotal > 0 && (
              <span className="text-[#c9a3a3]">
                Crimes seen: <strong className="text-[#fca5a5]">{crimes.murders}</strong> murder{crimes.murders === 1 ? '' : 's'}
                {' · '}<strong className="text-[#fca5a5]">{crimes.assaults}</strong> assault{crimes.assaults === 1 ? '' : 's'}
                {' · '}<strong className="text-[#fca5a5]">{crimes.thefts}</strong> theft{crimes.thefts === 1 ? '' : 's'}
              </span>
            )}
            {oathbroken && (
              <span className="text-[#8f6f6f] italic">No one in Tob will share water with you.</span>
            )}
          </div>
        )}

        {writs.length > 0 && (
          <div className="px-3 py-1.5 border-b border-[#1f444f] bg-[#1a1606] text-[10px] text-[#e6dc9c] shrink-0" data-writs={writs.length}>
            You carry {writs.length === 1 ? 'a blank writ' : `${writs.length} blank writs`} of standing. Signing one over is worth +{REP_WRIT_BONUS}; no faction honours a second.
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            {DISPLAY_FACTIONS.map((fid) => {
              const rep = game.factionRep[fid] ?? 0;
              const eff = effRep[fid] ?? rep;
              const status = eff >= 100 ? 'Allied' : eff >= 50 ? 'Friendly' : eff >= 0 ? 'Neutral' : 'Hostile';
              const cls =
                eff >= 100
                  ? 'text-[#4ade80]'
                  : eff >= 50
                    ? 'text-[#5eead4]'
                    : eff >= 0
                      ? 'text-[#38bdf8]'
                      : 'text-[#f87171]';
              const barColor =
                eff >= 100 ? '#4ade80' : eff >= 50 ? '#5eead4' : eff >= 0 ? '#38bdf8' : '#f87171';
              const barPct = Math.max(0, Math.min(100, Math.round(((eff + 100) / 200) * 100)));
              const ritual = FACTION_RITUAL_PROTOCOLS[fid];
              return (
                <div
                  key={fid}
                  className="px-3 py-2 bg-[#0a181e] border border-[#1d3f49] flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#e4f1f3] truncate">
                      {getFactionDisplayName(fid, game.sultans)}
                    </span>
                    <span
                      className={`text-[11px] font-bold shrink-0 ${cls}`}
                      title={
                        eff !== rep
                          ? `Effective ${eff >= 0 ? `+${eff}` : eff} (base ${rep >= 0 ? `+${rep}` : rep}) — bent by rooted fungus, disguises, Sultan relics, or a ledger shard`
                          : undefined
                      }
                    >
                      {eff <= PATROL_HATRED_THRESHOLD && fid !== 'merchants' ? 'Hunting you' : status} (
                      {eff >= 0 ? `+${eff}` : eff}
                      {eff !== rep ? ` · base ${rep >= 0 ? `+${rep}` : rep}` : ''})
                    </span>
                  </div>
                  <div className="relative w-full h-1 bg-[#061013]">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#2f6370]" />
                    <div
                      className="h-full"
                      style={{ width: `${barPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[#7ea1aa] uppercase tracking-wider">
                    <span>
                      Water Ritual: <span className="text-[#b7d4dc]">{ritual?.liquid ?? 'water'}</span>
                    </span>
                    {writs.length > 0 && (
                      <button
                        type="button"
                        data-sign-writ={fid}
                        disabled={getWritRefusal(game, fid) !== null}
                        title={getWritRefusal(game, fid) ?? undefined}
                        onClick={() => applyUpdate((prev) => performUseRepWrit(prev, writs[0].id, fid))}
                        className="px-1.5 border border-[#8a7430] bg-[#1c1808] hover:bg-[#2e2810] text-[#fde047] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {getWritRefusal(game, fid) ? 'Will not honour it' : `Sign writ (+${REP_WRIT_BONUS})`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span title="Legendary kills, rituals, quests and crimes move standing. Killing those already hostile to you costs nothing.">
            Hostile &lt; 0 · Friendly 50+ · Allied 100+ · Hunted on the road at {PATROL_HATRED_THRESHOLD} · Grudges ease {GRUDGE_FADE_PER_DAY} a day
          </span>
          <span>[ESC / F] Close</span>
        </div>
      </div>
    </div>
  );
}
