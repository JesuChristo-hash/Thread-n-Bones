import React, { useEffect, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { getDesktopFullscreen, isDesktopApp, toggleDesktopFullscreen } from '../utils/desktopRuntime';
import { RitualBrassSlider } from './BattleFlankUI';

interface GameSettingsProps {
  musicVol: number;
  setMusicVol: (volume: number) => void;
  sfxVol: number;
  setSfxVol: (volume: number) => void;
  liteMode: boolean;
  toggleLiteMode: () => void;
  setAudioEnabled: (on: boolean) => void;
  /** Settings that belong to one place only */
  children?: React.ReactNode;
}

export function SettingSwitch({ label, note, on, onToggle }: { label: string; note: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-['Cinzel',_serif] text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#e6d2b1]">{label}</div>
        <div className="text-[11px] font-mono text-[#9d8b74] leading-tight mt-0.5">{note}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => {
          playSound('draw');
          onToggle();
        }}
        className={`shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-[2px] border font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.18em] transition-all cursor-pointer ${
          on
            ? 'bg-[#25120d] border-[#c99b56]/90 text-[#f5dfb3] shadow-[inset_0_0_10px_rgba(201,155,86,0.2)]'
            : 'bg-[#120b0a] border-[#4a372a]/85 text-[#9c8b78] hover:border-[#806342] hover:text-[#dfd0ba]'
        }`}
      >
        <span
          className={`w-2 h-2 rotate-45 border transition-colors ${
            on ? 'bg-[#f4d78b] border-[#fff4d6] shadow-[0_0_6px_rgba(244,215,139,0.8)]' : 'bg-transparent border-[#6e5c4a]'
          }`}
        />
        <span>{on ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  );
}

/** Sound and Lite Mode: the one panel of settings, in the pause menu and in the title's Options */
export default function GameSettings({ musicVol, setMusicVol, sfxVol, setSfxVol, liteMode, toggleLiteMode, setAudioEnabled, children }: GameSettingsProps) {
  const desktop = isDesktopApp();
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!desktop) return;
    let active = true;
    void getDesktopFullscreen().then((fs) => {
      if (active) setFullscreen(fs);
    });
    return () => {
      active = false;
    };
  }, [desktop]);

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

      <SettingSwitch
        label="Lite Mode"
        note={liteMode ? 'Still backdrops & 320×180 dungeon' : 'Full storm & ember FX'}
        on={liteMode}
        onToggle={toggleLiteMode}
      />

      {desktop && (
        <>
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#5c432c]/60 to-transparent" />
          <SettingSwitch
            label="Fullscreen"
            note={fullscreen ? 'Borderless fullscreen (F11)' : 'Windowed mode (F11)'}
            on={fullscreen}
            onToggle={() => void toggleDesktopFullscreen().then(setFullscreen)}
          />
        </>
      )}

      {children && (
        <>
          <div className="h-px w-full bg-gradient-to-r from-transparent via-[#5c432c]/60 to-transparent" />
          {children}
        </>
      )}
    </div>
  );
}
