/**
 * Caverns of Tob: the title menu: continue, new pilgrim, cloud save, audio.
 */
import type React from 'react';
import { LogOut, Volume2 } from 'lucide-react';
import type { TobSaveMeta } from '../../utils/tobEngine';

interface TobTitleScreenProps {
  saveMeta: TobSaveMeta | null;
  continueSavedRun: () => Promise<void>;
  cloudEnabled: boolean;
  cloudHandle: string;
  setCloudHandle: React.Dispatch<React.SetStateAction<string>>;
  cloudBusy: boolean;
  handleCloudPull: () => Promise<void>;
  cloudStatus: string | null;
  setPhase: React.Dispatch<React.SetStateAction<'TITLE' | 'CHARGEN' | 'PLAYING'>>;
  setShowTitleAudio: React.Dispatch<React.SetStateAction<boolean>>;
  bgmVol: number;
  sfxVol: number;
  showTitleAudio: boolean;
  updateBgmVol: (val: number) => void;
  updateSfxVol: (val: number) => void;
  onExit: () => void;
}

export function TobTitleScreen({
  saveMeta, continueSavedRun, cloudEnabled, cloudHandle, setCloudHandle, cloudBusy, handleCloudPull, cloudStatus,
  setPhase, setShowTitleAudio, bgmVol, sfxVol, showTitleAudio, updateBgmVol, updateSfxVol, onExit,
}: TobTitleScreenProps) {
  const titleAscii = "   █████████    █████████   █████   █████ ██████████ ███████████   ██████   █████  █████████           ███████    ███████████       ███████████    ███████    ███████████ \n  ███▒▒▒▒▒███  ███▒▒▒▒▒███ ▒▒███   ▒▒███ ▒▒███▒▒▒▒▒█▒▒███▒▒▒▒▒███ ▒▒██████ ▒▒███  ███▒▒▒▒▒███        ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒▒█      ▒█▒▒▒███▒▒▒█  ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒███\n ███     ▒▒▒  ▒███    ▒███  ▒███    ▒███  ▒███  █ ▒  ▒███    ▒███  ▒███▒███ ▒███ ▒███    ▒▒▒        ███     ▒▒███ ▒███   █ ▒       ▒   ▒███  ▒  ███     ▒▒███ ▒███    ▒███\n▒███          ▒███████████  ▒███    ▒███  ▒██████    ▒██████████   ▒███▒▒███▒███ ▒▒█████████       ▒███      ▒███ ▒███████             ▒███    ▒███      ▒███ ▒██████████ \n▒███          ▒███▒▒▒▒▒███  ▒▒███   ███   ▒███▒▒█    ▒███▒▒▒▒▒███  ▒███ ▒▒██████  ▒▒▒▒▒▒▒▒███      ▒███      ▒███ ▒███▒▒▒█             ▒███    ▒███      ▒███ ▒███▒▒▒▒▒███\n▒▒███     ███ ▒███    ▒███   ▒▒▒█████▒    ▒███ ▒   █ ▒███    ▒███  ▒███  ▒▒█████  ███    ▒███      ▒▒███     ███  ▒███  ▒              ▒███    ▒▒███     ███  ▒███    ▒███\n ▒▒█████████  █████   █████    ▒▒███      ██████████ █████   █████ █████  ▒▒█████▒▒█████████        ▒▒▒███████▒   █████                █████    ▒▒▒███████▒   ███████████ \n  ▒▒▒▒▒▒▒▒▒  ▒▒▒▒▒   ▒▒▒▒▒      ▒▒▒      ▒▒▒▒▒▒▒▒▒▒ ▒▒▒▒▒   ▒▒▒▒▒ ▒▒▒▒▒    ▒▒▒▒▒  ▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒    ▒▒▒▒▒                ▒▒▒▒▒       ▒▒▒▒▒▒▒    ▒▒▒▒▒▒▒▒▒▒▒  ";
  const DOT = '\u00b7';
  const DASH = '\u2014';
  const DIAMOND = '\u25c8';
  return (
    <div
      className="w-full h-full bg-[#050c0f] bg-cover bg-center text-[#e4f1f3] font-mono flex flex-col items-center justify-center gap-6 px-6 pb-8 select-none overflow-hidden relative"
      style={{ backgroundImage: "url('./assets/backgrounds/tob_bg.jpeg')" }}
    >
      {/* Atmospheric radial vignette so cavern art stays visible */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(4,10,12,0.28) 0%, rgba(4,10,12,0.78) 72%, rgba(2,6,8,0.94) 100%)',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#03080a]/90 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#03080a]/90 to-transparent pointer-events-none" />

      {/* ASCII Banner */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <pre
          className="font-mono whitespace-pre leading-[1.06] text-[#fde047] text-center"
          style={{
            fontSize: 'clamp(4.6px, 0.78vw, 10.2px)',
            textShadow: '0 2px 0 #422006, 0 0 22px rgba(253, 224, 71, 0.28)',
          }}
        >
          {titleAscii}
        </pre>
        <div className="flex items-center gap-3 w-[320px] opacity-60">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#5eead4]/70 to-[#5eead4]" />
          <span className="text-[10px] text-[#fde047]">{DIAMOND}</span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#5eead4]/70 to-[#5eead4]" />
        </div>
      </div>

      {/* Sleek Terminal Command Frame */}
      <div className="relative z-10 w-[372px] max-w-[92vw] bg-[#050e12]/76 backdrop-blur-[4px] border border-[#2a5660]/80 shadow-[0_20px_60px_rgba(0,0,0,0.85)] p-1.5">
        {/* Inner hairline border + corner ticks */}
        <div className="relative border border-[#193842]/90 px-4 py-3.5 flex flex-col gap-1.5">
          <span className="pointer-events-none absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 border-[#5eead4]/80" />
          <span className="pointer-events-none absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 border-[#5eead4]/80" />
          <span className="pointer-events-none absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 border-[#5eead4]/80" />
          <span className="pointer-events-none absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 border-[#5eead4]/80" />

          {saveMeta && (
            <button
              type="button"
              onClick={continueSavedRun}
              className="group w-full px-3 py-2.5 bg-[#0a231c]/70 hover:bg-[#10362a]/90 border-l-2 border-l-[#4ade80] border-y border-r border-[#1f4d3b]/80 hover:border-[#4ade80]/70 text-left cursor-pointer transition-all"
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.18em] text-[#bbf7d0]">
                <span className="flex items-center gap-2">
                  <span className="text-[#4ade80] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-transform">
                    &gt;
                  </span>
                  Continue
                </span>
                <span className="text-[11px] font-normal tracking-wider text-[#fde047]">
                  LVL {saveMeta.level} {DOT} T:{saveMeta.turn}
                </span>
              </div>
              <div className="text-[11px] text-[#86efac]/85 mt-1 pl-4 truncate">
                {saveMeta.name} {DASH} {saveMeta.zoneName}
              </div>
            </button>
          )}

          {cloudEnabled && (
            <div className="w-full px-3 py-2 bg-[#07151b]/80 border border-[#1e434d] space-y-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#7fa4ad] font-bold">
                <span>Cloud Save Sync</span>
                <span className="text-[#5eead4]/80 font-normal">Supabase</span>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={cloudHandle}
                  onChange={(e) => setCloudHandle(e.target.value)}
                  placeholder="sync handle..."
                  className="flex-1 px-2 py-1 text-xs bg-[#040c0f] border border-[#214852] text-[#d7eef2] focus:outline-none focus:border-[#5eead4]"
                />
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={handleCloudPull}
                  className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#0b2620] hover:bg-[#113b31] border border-[#245949] text-[#86efac] disabled:opacity-50 cursor-pointer"
                >
                  Pull Cloud Save
                </button>
              </div>
              {cloudStatus && (
                <div className="text-[11px] text-[#9ec2cb] truncate">{cloudStatus}</div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setPhase('CHARGEN')}
            className="group w-full px-3 py-2.5 bg-[#08171d]/55 hover:bg-[#102b35]/90 border border-transparent hover:border-[#38bdf8]/60 text-left cursor-pointer transition-all flex items-center justify-between"
          >
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#e0f2fe]">
              <span className="text-[#38bdf8] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                &gt;
              </span>
              New Pilgrim
            </span>
            <span className="text-[10px] uppercase tracking-widest text-[#648a94] group-hover:text-[#7dd3fc]">
              Enter
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowTitleAudio((v) => !v)}
            className="group w-full px-3 py-2.5 bg-[#08171d]/55 hover:bg-[#102b35]/90 border border-transparent hover:border-[#5eead4]/50 text-left cursor-pointer transition-all flex items-center justify-between"
          >
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#cfe4e8]">
              <span className="text-[#5eead4] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                &gt;
              </span>
              Audio
            </span>
            <span className="flex items-center gap-1.5 text-[10px] tracking-wider text-[#7fa4ad]">
              <Volume2 className="w-3 h-3 text-[#5eead4]" />
              {Math.round(bgmVol * 100)}% / {Math.round(sfxVol * 100)}%
            </span>
          </button>

          {showTitleAudio && (
            <div className="mx-1 my-1 px-3 py-2.5 bg-[#040b0e]/90 border border-[#1d3f49] space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#9ec2cb]">
                  <span className="uppercase tracking-widest">Music</span>
                  <span className="text-[#5eead4]">{Math.round(bgmVol * 100)}%</span>
                </div>
                <div className="relative h-2 bg-[#0c2026] border border-[#1f444f]">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#5eead4]"
                    style={{ width: `${Math.round(bgmVol * 100)}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={bgmVol}
                    onChange={(e) => updateBgmVol(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#9ec2cb]">
                  <span className="uppercase tracking-widest">SFX</span>
                  <span className="text-[#fde047]">{Math.round(sfxVol * 100)}%</span>
                </div>
                <div className="relative h-2 bg-[#0c2026] border border-[#1f444f]">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#fde047]"
                    style={{ width: `${Math.round(sfxVol * 100)}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={sfxVol}
                    onChange={(e) => updateSfxVol(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="h-px bg-[#193842]/80 my-1" />

          <button
            type="button"
            onClick={onExit}
            className="group w-full px-3 py-2 bg-transparent hover:bg-[#241217]/80 border border-transparent hover:border-[#6b3c46]/80 text-left cursor-pointer transition-all flex items-center justify-between"
          >
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#cfa8b0] group-hover:text-[#f8d7dc]">
              <span className="text-[#f87171] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                &gt;
              </span>
              Exit
            </span>
            <LogOut className="w-3 h-3 text-[#7d525c] group-hover:text-[#f87171]" />
          </button>
        </div>
      </div>

    </div>
  );
}
