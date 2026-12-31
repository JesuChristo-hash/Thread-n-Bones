import React, { useEffect, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { getDesktopFullscreen, isDesktopApp, toggleDesktopFullscreen } from '../utils/desktopRuntime';
import { RitualBrassSlider } from './BattleFlankUI';

export interface GameSettingsProps {
  musicVol: number;
  setMusicVol: (volume: number) => void;
  sfxVol: number;
  setSfxVol: (volume: number) => void;
  liteMode: boolean;
  toggleLiteMode: () => void;
  setAudioEnabled: (on: boolean) => void;
  /** Drawn in the Megastructure's steel instead of brass */
  facility?: boolean;
  /** Settings that belong to one place only */
  children?: React.ReactNode;
}

export function SettingSwitch({ label, note, on, onToggle, facility = false }: { label: string; note: string; on: boolean; onToggle: () => void; facility?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className={facility ? 'font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1]' : "font-['Cinzel',_serif] text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#e6d2b1]"}>{label}</div>
        <div className={`text-[11px] font-mono leading-tight mt-0.5 ${facility ? 'text-[#7c8ba1]' : 'text-[#9d8b74]'}`}>{note}</div>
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
        className={`shrink-0 flex items-center gap-2 px-2.5 py-1 border text-[11px] font-bold uppercase tracking-[0.18em] transition-all cursor-pointer ${
          facility ? 'font-mono' : "rounded-[2px] font-['Cinzel',_serif]"
        } ${
          facility
            ? on
              ? 'bg-[#082f49] border-[#38bdf8] text-[#e0f2fe]'
              : 'bg-[#0a0e13] border-[#334155] text-[#94a3b8] hover:border-[#64748b]'
            : on
            ? 'bg-[#25120d] border-[#c99b56]/90 text-[#f5dfb3] shadow-[inset_0_0_10px_rgba(201,155,86,0.2)]'
            : 'bg-[#120b0a] border-[#4a372a]/85 text-[#9c8b78] hover:border-[#806342] hover:text-[#dfd0ba]'
        }`}
      >
        <span
          className={`w-2 h-2 border transition-colors ${facility ? '' : 'rotate-45'} ${
            facility ? (on ? 'bg-[#7dd3fc] border-[#e0f2fe]' : 'bg-transparent border-[#475569]') : on ? 'bg-[#f4d78b] border-[#fff4d6] shadow-[0_0_6px_rgba(244,215,139,0.8)]' : 'bg-transparent border-[#6e5c4a]'
          }`}
        />
        <span>{on ? 'ON' : 'OFF'}</span>
      </button>
    </div>
  );
}

/** A volume in twenty steel cells, over the browser's own slider */
function FacilitySlider({ label, value, onChange, onPointerUp }: { label: string; value: number; onChange: (volume: number) => void; onPointerUp?: () => void }) {
  const pct = Math.min(100, Math.max(0, Math.round(value * 100)));
  return (
    <div className="flex flex-col gap-1.5 font-mono">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em]">
        <span className="font-bold text-[#cbd5e1]">{label}</span>
        <span className="font-bold text-[#7dd3fc]">{pct}%</span>
      </div>
      <div className="relative h-5 flex items-center gap-[3px] focus-within:outline focus-within:outline-1 focus-within:outline-offset-2 focus-within:outline-[#38bdf8]">
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} className={`flex-1 h-2.5 ${pct >= (i + 1) * 5 ? 'bg-[#38bdf8]' : pct > i * 5 ? 'bg-[#0369a1]' : 'bg-[#16202c]'}`} />
        ))}
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerUp={onPointerUp}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

/** Sound and Lite Mode: the one panel of settings, in the pause menu and in the title's Options */
export default function GameSettings({ musicVol, setMusicVol, sfxVol, setSfxVol, liteMode, toggleLiteMode, setAudioEnabled, facility = false, children }: GameSettingsProps) {
  const Slider = facility ? FacilitySlider : RitualBrassSlider;
  const rule = <div className={`h-px w-full ${facility ? 'bg-[#1e293b]' : 'bg-gradient-to-r from-transparent via-[#5c432c]/60 to-transparent'}`} />;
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
    <div
      className={`relative w-full py-3.5 px-4 flex flex-col gap-3.5 text-left border ${
        facility ? 'bg-[#04070b] border-[#1e293b]' : 'bg-[#090505]/74 border-[#4a3524]/70 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]'
      }`}
    >
      {!facility && (
        <>
          <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
          <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
          <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
          <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />
        </>
      )}

      <Slider
        label="Music Volume"
        value={musicVol}
        onChange={(val) => {
          setMusicVol(val);
          if (val > 0) setAudioEnabled(true);
          ChiptuneAudio.setMusicVolume(val);
        }}
      />

      <Slider
        label="Sound FX Volume"
        value={sfxVol}
        onChange={(val) => {
          setSfxVol(val);
          if (val > 0) setAudioEnabled(true);
          ChiptuneAudio.setSfxVolume(val);
        }}
        onPointerUp={() => ChiptuneAudio.playSfxPreview()}
      />

      {rule}

      <SettingSwitch
        facility={facility}
        label="Lite Mode"
        note={liteMode ? 'Still backdrops & 320×180 dungeon' : 'Full storm & ember FX'}
        on={liteMode}
        onToggle={toggleLiteMode}
      />

      {desktop && (
        <>
          {rule}
          <SettingSwitch
        facility={facility}
            label="Fullscreen"
            note={fullscreen ? 'Borderless fullscreen (F11)' : 'Windowed mode (F11)'}
            on={fullscreen}
            onToggle={() => void toggleDesktopFullscreen().then(setFullscreen)}
          />
        </>
      )}

      {children && (
        <>
          {rule}
          {children}
        </>
      )}
    </div>
  );
}
