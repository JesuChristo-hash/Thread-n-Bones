/**
 * Caverns of Tob: the plain menus: pause, Go To, key remapping, controls.
 */
import type React from 'react';
import { LogOut, Volume2 } from 'lucide-react';
import { REMAPPABLE_KEYS, type TobKeymap, keyForAction } from '../../utils/tob/tobKeymap';
import {
  type TobGameState, type TobSaveMeta, getTobSaveMeta, getTravelTargets, saveTobGame,
} from '../../utils/tobEngine';

interface TobPauseMenuProps {
  setShowPauseMenu: React.Dispatch<React.SetStateAction<boolean>>;
  cloudEnabled: boolean;
  cloudHandle: string;
  setCloudHandle: React.Dispatch<React.SetStateAction<string>>;
  cloudBusy: boolean;
  handleCloudPush: () => Promise<void>;
  handleCloudPull: () => Promise<void>;
  cloudStatus: string | null;
  bgmVol: number;
  updateBgmVol: (val: number) => void;
  sfxVol: number;
  updateSfxVol: (val: number) => void;
  toggleMotion: () => void;
  motionOn: boolean;
  toggleTerminalCrt: () => void;
  terminalCrt: boolean;
  setShowControlsGuide: React.Dispatch<React.SetStateAction<boolean>>;
  game: TobGameState;
  setSaveMeta: React.Dispatch<React.SetStateAction<TobSaveMeta | null>>;
  setPhase: React.Dispatch<React.SetStateAction<'TITLE' | 'CHARGEN' | 'PLAYING'>>;
  onExit: () => void;
}

export function TobPauseMenu({
  setShowPauseMenu, cloudEnabled, cloudHandle, setCloudHandle, cloudBusy, handleCloudPush, handleCloudPull,
  cloudStatus, bgmVol, updateBgmVol, sfxVol, updateSfxVol, toggleMotion, motionOn, toggleTerminalCrt, terminalCrt, setShowControlsGuide, game,
  setSaveMeta, setPhase, onExit,
}: TobPauseMenuProps) {
  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-30 p-6"
      onClick={() => setShowPauseMenu(false)}
    >
      <div
        className="w-[420px] bg-[#08151a] border-2 border-[#2f6370] p-5 flex flex-col gap-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
          <span className="text-base font-bold tracking-[0.16em] text-[#fde047]">
            SYSTEM MENU
          </span>
          <button
            type="button"
            onClick={() => setShowPauseMenu(false)}
            className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>

        {cloudEnabled && (
          <div className="bg-[#061013] border border-[#1d3f49] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
              <span>CLOUD SYNC (SUPABASE)</span>
              <span className="text-[10px] font-normal text-[#5eead4]">IDB + CLOUD</span>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={cloudHandle}
                onChange={(e) => setCloudHandle(e.target.value)}
                placeholder="handle (e.g. ken-tob)"
                className="flex-1 px-2 py-1 text-xs bg-[#030a0c] border border-[#244e59] text-[#d7eef2] focus:outline-none focus:border-[#5eead4]"
              />
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleCloudPush}
                className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#0d2a2e] hover:bg-[#134046] border border-[#2f6370] text-[#5eead4] disabled:opacity-50 cursor-pointer"
              >
                Push
              </button>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleCloudPull}
                className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-[#152414] hover:bg-[#1e381c] border border-[#2f6340] text-[#86efac] disabled:opacity-50 cursor-pointer"
              >
                Pull
              </button>
            </div>
            {cloudStatus && (
              <div className="text-[11px] text-[#9ec2cb] truncate">{cloudStatus}</div>
            )}
          </div>
        )}

        <div className="bg-[#061013] border border-[#1d3f49] p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
            <Volume2 className="w-3.5 h-3.5 text-[#5eead4]" /> Sound and Motion
          </div>
          <label className="flex items-center justify-between gap-3 text-xs text-[#e4f1f3]">
            <span className="w-24">Music ({Math.round(bgmVol * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={bgmVol}
              onChange={(e) => updateBgmVol(Number(e.target.value))}
              className="flex-1 accent-[#5eead4] cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-[#e4f1f3]">
            <span className="w-24">SFX ({Math.round(sfxVol * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sfxVol}
              onChange={(e) => updateSfxVol(Number(e.target.value))}
              className="flex-1 accent-[#fde047] cursor-pointer"
            />
          </label>
          <button
            type="button"
            onClick={toggleMotion}
            aria-pressed={motionOn}
            className="w-full flex items-center justify-between text-xs text-[#e4f1f3] cursor-pointer"
          >
            <span>Map animation (shots, hits, fire and water)</span>
            <strong className={motionOn ? 'text-[#5eead4]' : 'text-[#7fa4ad]'}>{motionOn ? 'ON' : 'OFF'}</strong>
          </button>
          <button
            type="button"
            onClick={toggleTerminalCrt}
            aria-pressed={terminalCrt}
            data-toggle-crt="1"
            className="w-full flex items-center justify-between text-xs text-[#e4f1f3] cursor-pointer"
          >
            <span>Terminal scanlines &amp; vignette</span>
            <strong className={terminalCrt ? 'text-[#5eead4]' : 'text-[#7fa4ad]'}>{terminalCrt ? 'ON' : 'OFF'}</strong>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowPauseMenu(false)}
            className="w-full py-2.5 bg-[#0f2e22] hover:bg-[#174533] border border-[#4ade80] text-xs font-bold uppercase tracking-[0.16em] text-[#bbf7d0] cursor-pointer"
          >
            Resume Pilgrimage
          </button>
          <button
            type="button"
            onClick={() => setShowControlsGuide(true)}
            className="w-full py-2.5 bg-[#122029] hover:bg-[#1b313f] border border-[#5eead4] text-xs font-bold uppercase tracking-[0.16em] text-[#ccfbf1] cursor-pointer"
          >
            Controls & Keybinds Guide [?]
          </button>
          <button
            type="button"
            onClick={() => {
              saveTobGame(game);
              setSaveMeta(getTobSaveMeta());
              setShowPauseMenu(false);
              setPhase('TITLE');
            }}
            className="w-full py-2.5 bg-[#0e2228] hover:bg-[#173640] border border-[#38bdf8] text-xs font-bold uppercase tracking-[0.16em] text-[#e0f2fe] cursor-pointer"
          >
            Save & Caverns Main Menu
          </button>
          <button
            type="button"
            onClick={() => {
              saveTobGame(game);
              onExit();
            }}
            className="w-full py-2.5 bg-[#1b1216] hover:bg-[#331a22] border border-[#6b3c46] text-xs font-bold uppercase tracking-[0.16em] text-[#f8d7dc] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Save & Exit to Splash
          </button>
        </div>
      </div>
    </div>
  );
}

interface TobDestinationsWindowProps {
  game: TobGameState;
  setShowDestinations: React.Dispatch<React.SetStateAction<boolean>>;
  travelTo: (x: number, y: number) => void;
}

export function TobDestinationsWindow({ game, setShowDestinations, travelTo }: TobDestinationsWindowProps) {
  const targets = getTravelTargets(game);
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowDestinations(false)}>
      <div
        className="w-full max-w-[460px] max-h-[520px] bg-[#08151a] border border-[#5eead4]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#99f6e4]">Go to</span>
          <button
            type="button"
            onClick={() => setShowDestinations(false)}
            className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-0.5 text-[11px]">
          {targets.length === 0 && (
            <div className="p-1 italic text-[#7fa4ad]">You know of nowhere to go yet. Explore a little first.</div>
          )}
          {targets.map((t, n) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setShowDestinations(false);
                travelTo(t.x, t.y);
              }}
              className="w-full flex items-center gap-2 px-2 py-1 text-left border border-transparent hover:border-[#2f6370] hover:bg-[#13303a] cursor-pointer"
            >
              <span className="w-3 text-[#fde047] font-bold">{n < 9 ? n + 1 : ''}</span>
              <span className="text-[#e4f1f3] flex-1 min-w-0 truncate">{t.label}</span>
              <span className="text-[#7fa4ad] shrink-0">{t.note}</span>
              <span className="w-8 text-right text-[#5eead4] shrink-0">{t.dist}</span>
            </button>
          ))}
        </div>
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex justify-between shrink-0">
          <span>[1-9] or click to set off</span>
          <span>Any key stops you on the way</span>
        </div>
      </div>
    </div>
  );
}

interface TobRemapWindowProps {
  setShowRemap: React.Dispatch<React.SetStateAction<boolean>>;
  setBindingAction: React.Dispatch<React.SetStateAction<string | null>>;
  saveKeymap: (next: TobKeymap) => void;
  bindingAction: string | null;
  keymap: TobKeymap;
  kc: (action: string) => string;
}

export function TobRemapWindow({ setShowRemap, setBindingAction, saveKeymap, bindingAction, keymap, kc }: TobRemapWindowProps) {
  return (
    <div className="absolute inset-0 bg-black/85 flex items-center justify-center z-50 p-3" onClick={() => setShowRemap(false)}>
      <div
        className="w-full max-w-[680px] max-h-[560px] bg-[#08151a] border border-[#fde047]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047]">Remap keys</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBindingAction(null);
                saveKeymap({});
              }}
              className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
            >
              Restore defaults
            </button>
            <button
              type="button"
              onClick={() => setShowRemap(false)}
              className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
            >
              [ESC]
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-3 grid grid-cols-2 gap-1 content-start text-[11px]">
          {REMAPPABLE_KEYS.map(({ key, label }) => {
            const waiting = bindingAction === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setBindingAction(waiting ? null : key)}
                className={`flex items-center justify-between gap-2 px-2 py-1 border cursor-pointer ${
                          waiting ? 'bg-[#2a220a] border-[#fde047]' : 'bg-[#0a181e] border-[#1f444f] hover:border-[#5eead4]'
                        }`}
              >
                <span className="text-[#d7eef2]">{label}</span>
                <span className={`font-bold ${keymap[keyForAction(keymap, key)] ? 'text-[#5eead4]' : 'text-[#fde047]'}`}>
                  {waiting ? 'press a key' : kc(key)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] shrink-0">
          Taking a key already in use swaps the two. Shift commands move with their letter. The pack and trade windows keep their own keys.
        </div>
      </div>
    </div>
  );
}

interface TobControlsGuideProps {
  setShowControlsGuide: React.Dispatch<React.SetStateAction<boolean>>;
  keymap: TobKeymap;
  setBindingAction: React.Dispatch<React.SetStateAction<string | null>>;
  setShowRemap: React.Dispatch<React.SetStateAction<boolean>>;
}

export function TobControlsGuide({ setShowControlsGuide, keymap, setBindingAction, setShowRemap }: TobControlsGuideProps) {
  return (
    <div
      className="absolute inset-0 bg-black/85 flex items-center justify-center z-40 p-4"
      onClick={() => setShowControlsGuide(false)}
    >
      <div
        className="w-full max-w-[740px] max-h-[88vh] overflow-y-auto bg-[#071318] border-2 border-[#5eead4] p-5 flex flex-col gap-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
          <div>
            <div className="text-sm font-bold tracking-[0.16em] text-[#fde047]">
              PILGRIM FIELD MANUAL // CONTROLS
            </div>
            <div className="text-[11px] text-[#7fa4ad]">
              {Object.keys(keymap).length > 0
                ? 'Default keys are shown below. Your own are under Remap Keys.'
                : 'Press [?] anytime in play to toggle this reference'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBindingAction(null);
                setShowRemap(true);
              }}
              className="px-2 py-1 text-xs font-bold text-[#fde047] hover:text-white border border-[#244e59] hover:border-[#5eead4] cursor-pointer"
            >
              REMAP KEYS
            </button>
            <button
              type="button"
              onClick={() => setShowControlsGuide(false)}
              className="px-2 py-1 text-xs font-bold text-[#9ab7be] hover:text-white border border-[#244e59] hover:border-[#5eead4] cursor-pointer"
            >
              CLOSE [ESC]
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5eead4] border-b border-[#15313a] pb-1">
              Movement & Exploration
            </div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">WASD / Arrows / Num 1-9</span><span className="text-[#d7eef2] text-right">Move / Bump-Attack</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Click</span><span className="text-[#d7eef2] text-right">Walk or Travel There / Hit Adjacent Foe</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Backspace</span><span className="text-[#d7eef2] text-right">Go To: Pick a Known Place</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Y / U / B / N</span><span className="text-[#d7eef2] text-right">Diagonal Steps ↖ ↗ ↙ ↘</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">. / Space / Num 5</span><span className="text-[#d7eef2] text-right">Wait 1 Turn</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">O</span><span className="text-[#d7eef2] text-right">Auto-Explore, Gather Loot, Search Chests</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">G / ,</span><span className="text-[#d7eef2] text-right">Pick Up / Harvest Underfoot</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">H</span><span className="text-[#d7eef2] text-right">Shut an Open Door Beside You</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">&gt; / &lt;</span><span className="text-[#d7eef2] text-right">Walk to Known Stairs, Then Take Them</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">M</span><span className="text-[#d7eef2] text-right">Exit to Overworld</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">L</span><span className="text-[#d7eef2] text-right">Look Cursor (Enter confirms)</span></div>
          </div>

          <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f472b6] border-b border-[#15313a] pb-1">
              Tactical Combat & Verbs
            </div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Tab</span><span className="text-[#d7eef2] text-right">Lock Target (Companions Attack It)</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">; / '</span><span className="text-[#d7eef2] text-right">Companions: Hold or Follow / Health &amp; Gear</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">X / Shift+X</span><span className="text-[#d7eef2] text-right">Fire at Lock / Manual Aim</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">T</span><span className="text-[#d7eef2] text-right">Throw Grenade</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift+A / Ctrl+A</span><span className="text-[#d7eef2] text-right">Attack Nearest / Auto-Attack</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Ctrl + Dir / -</span><span className="text-[#d7eef2] text-right">Dig a wall / Force-Attack</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift+C / J / D</span><span className="text-[#d7eef2] text-right">Charge / Juke / Disarm</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">P / V</span><span className="text-[#d7eef2] text-right">Sprint (+100 MS) / Blade Stance</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">1–9</span><span className="text-[#d7eef2] text-right">Powers</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Shift + 1–9 / \</span><span className="text-[#d7eef2] text-right">Skill Actions / Turn the Bar</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">R</span><span className="text-[#d7eef2] text-right">Return to Own Body (Dominating)</span></div>
          </div>

          <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#38bdf8] border-b border-[#15313a] pb-1">
              Character, Gear & World
            </div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">I</span><span className="text-[#d7eef2] text-right">Inventory, Anatomy & Tinker</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">K</span><span className="text-[#d7eef2] text-right">Skills & Weapon Trees</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">C</span><span className="text-[#d7eef2] text-right">Campfire & Cooking</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Z / Shift+Z</span><span className="text-[#d7eef2] text-right">Wait 1 Hour / Rest Until Dawn</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">` (Backquote)</span><span className="text-[#d7eef2] text-right">Rest Until Healed</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">J / F</span><span className="text-[#d7eef2] text-right">Journal / Factions & Rituals</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">N</span><span className="text-[#d7eef2] text-right">Becoming Nook (when adjacent)</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Hold Alt</span><span className="text-[#d7eef2] text-right">Outline Foes, Friends & Loot</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#fde047] font-mono">Esc</span><span className="text-[#d7eef2] text-right">Cancel Mode / System Menu</span></div>
          </div>

          <div className="bg-[#050e11] border border-[#1d3f49] p-3 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#a78bfa] border-b border-[#15313a] pb-1">
              Systems Quick Notes
            </div>
            <p className="text-[11px] text-[#b9d7de] leading-relaxed">
              <strong className="text-[#5eead4]">QN vs MS:</strong> Quickness governs all action speed; Move Speed only lowers walking energy cost (Sprint grants +100 MS).
            </p>
            <p className="text-[11px] text-[#b9d7de] leading-relaxed">
              <strong className="text-[#22d3ee]">Penetration & Vibro:</strong> Excess STR bleeds off before weapon PV caps on multi-pen rolls. Vibro blades auto-match enemy AV.
            </p>
            <p className="text-[11px] text-[#b9d7de] leading-relaxed">
              <strong className="text-[#f472b6]">Anatomy & Ego:</strong> Severed enemy faces can be worn on Face slots for +EGO, recursively boosting mental ranks and Psychic Glimmer.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
