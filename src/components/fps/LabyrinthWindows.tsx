import React from 'react';
import { getCardArtUrl, getCardDisplayName, getCardTribeLabel, getSigilDisplayName } from '../../data/gameData';
import { RitualReliquaryShell } from '../BattleFlankUI';
import { MenuFade } from '../MenuFade';
import type { FpsGame } from './fpsGame';

/** The bone altar. */
export function ShrineWindow({ game }: { game: FpsGame }) {
  const {
    activeShrine, handleBestowSigilOnCard, handleGrantBones, masterDeck, resumePointerLock,
    setActiveShrine,
  } = game;

  return (
    <>
      <MenuFade>{activeShrine && (
        <div
          onClick={() => {
            setActiveShrine(null);
            resumePointerLock();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.26em] text-amber-300">
                  ◆ Subterranean Bone Altar ◆
                </div>
                <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                  Claim One Ritual Boon
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveShrine(null);
                  resumePointerLock();
                }}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleGrantBones}
                className="w-full p-3.5 bg-[#16100c] hover:bg-[#241912] border border-amber-700/80 hover:border-amber-400 text-left transition-colors cursor-pointer"
              >
                <div className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.16em] text-amber-200">
                  I. Harvest Marrow (+2 Starting Bones)
                </div>
                <div className="text-xs text-stone-300 mt-0.5">
                  Begin your next duel with 2 extra Bones already resting in your dish.
                </div>
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              II. Or select a vessel from your deck to carve a random sigil into its flesh:
            </div>
            <div className="mt-2.5 max-h-52 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {masterDeck.map((card, idx) => (
                <button
                  key={(card as any).masterId || `${card.id}-${idx}`}
                  type="button"
                  onClick={() => handleBestowSigilOnCard(idx)}
                  className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                >
                  <img
                    src={getCardArtUrl(card)}
                    alt={card.name}
                    className="w-10 h-10 object-contain bg-[#090708] border border-stone-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                      {getCardDisplayName(card.name)}
                    </div>
                    <div className="text-[10px] text-stone-400">
                      {card.attack} ATK / {card.health} HP
                    </div>
                    {card.sigils?.length > 0 && (
                      <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.map(getSigilDisplayName).join(', ')}</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>
    </>
  );
}

/** A creature that offers itself for one of yours. */
export function OfferingWindow({ game }: { game: FpsGame }) {
  const { handleConfirmSwap, masterDeck, offeringEntity, resumePointerLock, setOfferingEntity, theme } = game;

  return (
    <>
      <MenuFade>{offeringEntity && (
        <div
          onClick={() => {
            setOfferingEntity(null);
            resumePointerLock();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/84 backdrop-blur-[3px] flex items-center justify-center p-6"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={getCardArtUrl(offeringEntity.card)}
                  alt={offeringEntity.card.name}
                  className="w-20 h-20 object-contain bg-[#141012] border border-stone-700 p-1.5"
                />
                <div>
                  <div
                    className="text-[10px] uppercase tracking-[0.26em]"
                    style={{ color: offeringEntity.featured ? '#fbbf24' : theme.accentHex }}
                  >
                    {offeringEntity.featured ? '◆ Threshold Guardian Offering ◆' : '◆ Subterranean Vessel Offering ◆'}
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-0.5">
                    Claim {getCardDisplayName(offeringEntity.card.name)}
                  </h3>
                  <div className="text-xs text-stone-300 mt-1">
                    {getCardTribeLabel(offeringEntity.card)} · {offeringEntity.card.attack} ATK / {offeringEntity.card.health} HP
                    {offeringEntity.card.sigils?.length > 0 && (
                      <span className="text-amber-300"> · {offeringEntity.card.sigils.map(getSigilDisplayName).join(', ')}</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOfferingEntity(null);
                  resumePointerLock();
                }}
                className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
              >
                Step Back [ESC]
              </button>
            </div>

            <div className="mt-4 text-xs text-[#bfa992]">
              Select a vessel from your deck to surrender in exchange for{' '}
              <span className="text-[#f5e6c8] font-bold">{getCardDisplayName(offeringEntity.card.name)}</span>:
            </div>

            {masterDeck.length === 0 ? (
              <div className="mt-4 p-4 bg-[#140e10] border border-stone-800 text-xs text-stone-400 text-center">
                Your deck holds no vessels to trade.
              </div>
            ) : (
              <div className="mt-3 max-h-64 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {masterDeck.map((card, idx) => (
                  <button
                    key={(card as any).masterId || `${card.id}-${idx}`}
                    type="button"
                    onClick={() => handleConfirmSwap(idx)}
                    className="flex items-center gap-2.5 p-2 bg-[#140e10] hover:bg-[#221619] border border-stone-700 hover:border-[#e2be7d] text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={getCardArtUrl(card)}
                      alt={card.name}
                      className="w-11 h-11 object-contain bg-[#090708] border border-stone-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-xs font-bold uppercase text-[#f5e6c8] truncate">
                        {getCardDisplayName(card.name)}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {card.attack} ATK / {card.health} HP
                      </div>
                      {card.sigils?.length > 0 && (
                        <div className="text-[9px] text-amber-300/90 truncate">{card.sigils.map(getSigilDisplayName).join(', ')}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>
    </>
  );
}
