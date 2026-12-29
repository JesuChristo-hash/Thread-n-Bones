import React, { useEffect } from 'react';
import { isBrowserKey } from '../../hooks/useScreenTransition';

interface EventNoteProps {
  lines: string[];
  onClose: () => void;
}

/** What this place does, in the tutorial's own box and voice. Any click or key puts it away. */
export const EventNote: React.FC<EventNoteProps> = ({ lines, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isBrowserKey(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div
      data-event-note
      role="dialog"
      aria-modal="true"
      aria-label="Rules"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 select-none cursor-pointer"
    >
      <div className="w-[92%] max-w-[520px] px-7 py-5 rounded-[3px] border border-[#8c6747]/80 bg-[#120c08] shadow-[0_8px_25px_rgba(0,0,0,0.95)] flex flex-col items-center text-center font-mono">
        <div className="text-[11.5px] tracking-[0.26em] uppercase mb-3 font-bold text-amber-600/90">+-- THEMS THE RULES --+</div>
        {lines.map((line) => (
          <p key={line} className="text-base italic text-amber-100 mb-3 leading-snug">{line}</p>
        ))}
        <button
          type="button"
          autoFocus
          className="mt-1 bg-[#1e1510] hover:bg-[#2b1e17] active:bg-[#140e0a] border border-[#593d25] rounded-sm shadow-[0_2px_0_#0a0807] transition-colors font-['Cinzel',_serif] font-bold text-xs uppercase tracking-widest text-[#ebd9bf] hover:text-white px-6 py-1.5 cursor-pointer"
        >
          Understood
        </button>
      </div>
    </div>
  );
};
