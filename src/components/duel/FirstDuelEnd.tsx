import React from 'react';
import { FIRST_DUEL_PARTING } from '../../utils/firstDuel';

const BUTTON =
  "bg-[#1e1510] hover:bg-[#2b1e17] active:bg-[#140e0a] border border-[#593d25] rounded-sm shadow-[0_2px_0_#0a0807] font-['Cinzel',_serif] font-bold text-xs uppercase tracking-widest text-[#ebd9bf] hover:text-white px-6 py-2 cursor-pointer";

/** The end of the first duel. Won, it says what the table could not show; lost, it offers the same hand again. */
export const FirstDuelEnd: React.FC<{ won: boolean; onLeave: () => void; onAgain: () => void }> = ({ won, onLeave, onAgain }) => (
  <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 pointer-events-auto select-none animate-menu-fade-in">
    <div className="w-[92%] max-w-[560px] px-7 pt-5 pb-6 rounded-[3px] border border-[#8c6747]/80 bg-[#120c08] shadow-[0_8px_25px_rgba(0,0,0,0.95)] flex flex-col items-center text-center font-mono">
      <div className="text-[11.5px] tracking-[0.26em] uppercase mb-3 font-bold text-amber-600/90">
        {won ? '+-- THE DUEL IS WON --+' : '+-- THE DUEL IS LOST --+'}
      </div>
      {(won ? FIRST_DUEL_PARTING : ['The runnel sank too low. Here that costs you nothing: the same hand waits.']).map((line) => (
        <p key={line} className="text-[16px] italic text-amber-100 text-balance leading-snug mb-3">{line}</p>
      ))}
      <div className="flex gap-3 mt-2">
        {!won && <button type="button" onClick={onAgain} className={BUTTON}>Again</button>}
        <button type="button" onClick={onLeave} className={BUTTON}>{won ? 'Continue' : 'Leave'}</button>
      </div>
    </div>
  </div>
);
