import React from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualBrassSlider } from './BattleFlankUI';

interface GameSettingsProps {
  musicVol: number;
  setMusicVol: (volume: number) => void;
  sfxVol: number;
  setSfxVol: (volume: number) => void;
  liteMode: boolean;
  toggleLiteMode: () => void;
  setAudioEnabled: (on: boolean) => void;
}

/** Sound and Lite Mode: the one panel of settings, in the pause menu and in the title's Options */
export default function GameSettings({ musicVol, setMusicVol, sfxVol, setSfxVol, liteMode, toggleLiteMode, setAudioEnabled }: GameSettingsProps) {
  return (
    <div className="relative w-full py-3.5 px-4 flex flex-col gap-3.5 text-left bg-[#090505]/74 border border-[#4a3524]/70 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]">
      <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
      <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
      <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />

      <RitualBrassSlider
        label="Music Volume"
        value={musicVol}
        onChange={(val) => {
          setMusicVol(val);
          if (val > 0) setAudioEnabled(true);
          ChiptuneAudio.setMusicVolume(val);
        }}
      />

      <RitualBrassSlider
        label="Sound FX Volume"
        value={sfxVol}
        onChange={(val) => {
          setSfxVol(val);
          if (val > 0) setAudioEnabled(true);
          ChiptuneAudio.setSfxVolume(val);
        }}
        onPointerUp={() => ChiptuneAudio.playSfxPreview()}
      />

      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#5c432c]/60 to-transparent" />

      {/* Lite Mode (Weather & Ambient FX Density Toggle) */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-['Cinzel',_serif] text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#e6d2b1]">
            Lite Mode
          </div>
          <div className="text-[11px] font-mono text-[#9d8b74] leading-tight mt-0.5">
            {liteMode ? 'Still backdrops & 320×180 dungeon' : 'Full storm & ember FX'}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={liteMode}
          data-pause-lite-toggle="true"
          onClick={() => {
            playSound('draw');
            toggleLiteMode();
          }}
          className={`shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-[2px] border font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.18em] transition-all cursor-pointer ${
            liteMode
              ? 'bg-[#25120d] border-[#c99b56]/90 text-[#f5dfb3] shadow-[inset_0_0_10px_rgba(201,155,86,0.2)]'
              : 'bg-[#120b0a] border-[#4a372a]/85 text-[#9c8b78] hover:border-[#806342] hover:text-[#dfd0ba]'
          }`}
        >
          <span
            className={`w-2 h-2 rotate-45 border transition-colors ${
              liteMode
                ? 'bg-[#f4d78b] border-[#fff4d6] shadow-[0_0_6px_rgba(244,215,139,0.8)]'
                : 'bg-transparent border-[#6e5c4a]'
            }`}
          />
          <span>{liteMode ? 'ON' : 'OFF'}</span>
        </button>
      </div>
    </div>
  );
}
