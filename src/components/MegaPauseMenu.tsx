import GameSettings, { type GameSettingsProps } from './GameSettings';

interface MegaPauseMenuProps {
  /** Sector the expedition stands in, 0 to 9 */
  depth: number;
  settings: Omit<GameSettingsProps, 'children' | 'facility'>;
  onResume: () => void;
  onSuspend: () => void;
}

/** Keys that hold in every sector of the campaign */
const CONTROLS: ReadonlyArray<readonly [string, string]> = [
  ['WASD', 'Move'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump'],
  ['E', 'Interact'],
  ['LMB', 'Fire'],
  ['RMB', 'Aim'],
  ['R', 'Vent'],
  ['M', 'Sensor'],
];

const hasMouse = (): boolean => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

/** The pause menu down in the Megastructure campaign, in the facility's own steel */
export default function MegaPauseMenu({ depth, settings, onResume, onSuspend }: MegaPauseMenuProps) {
  const sector = String(depth).padStart(2, '0');
  const button = 'w-full px-4 py-2.5 border text-[12px] font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer';
  return (
    <div className="relative w-full bg-[#070b10] border border-[#2a3b4f] border-t-2 border-t-[#38bdf8] font-mono text-left shadow-[0_0_40px_rgba(0,0,0,0.95)]">
      <div className="px-5 pt-4 pb-3 border-b border-[#1e293b] flex items-end justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#38bdf8]">Expedition // Halted</div>
          <h2 className="mt-1 text-[17px] font-bold uppercase tracking-[0.16em] text-[#e2e8f0] leading-none">Sector {sector}</h2>
        </div>
        {/* How deep: one bar for each sector */}
        <div className="flex items-end gap-[3px] h-5" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className={`w-[5px] ${i === depth ? 'bg-[#38bdf8]' : i < depth ? 'bg-[#475569]' : 'bg-[#1e293b]'}`}
              style={{ height: 6 + i * 1.5 }}
            />
          ))}
        </div>
      </div>

      <div className="p-5 flex flex-col gap-3.5">
        <GameSettings {...settings} facility />

        {hasMouse() && (
          <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 px-4 py-3 bg-[#04070b] border border-[#1e293b]">
            {CONTROLS.map(([key, does]) => (
              <div key={key} className="flex items-center justify-between text-[11px] text-[#94a3b8]">
                <span>{does}</span>
                <span className="px-1.5 py-px border border-[#334155] bg-[#0a0e13] text-[10px] font-bold text-[#cbd5e1]">{key}</span>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onResume}
          className={`${button} bg-[#082f49] hover:bg-[#0c4a6e] border-[#38bdf8] text-[#e0f2fe]`}
        >
          Resume Expedition
        </button>
        <button
          type="button"
          onClick={onSuspend}
          className={`${button} bg-[#0a0e13] hover:bg-[#141c26] border-[#475569] hover:border-[#94a3b8] text-[#cbd5e1]`}
        >
          Save & Return to Title
        </button>
      </div>
    </div>
  );
}
