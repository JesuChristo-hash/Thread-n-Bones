/**
 * Caverns of Tob: the title menu: continue, new pilgrim, cloud save, sound, exit.
 *
 * The menu keeps to a column on the left so the painting is seen: the machine, the chasm, the pilgrim with the lamp.
 * One row is chosen at a time, whether by mouse, arrows or Tab, and the line at the foot says what it does.
 */
import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { playSound } from '../../audio/ChiptuneAudio';
import type { TobSaveMeta } from '../../utils/tobEngine';
import { getTobTime } from '../../utils/tob/tobTime';
import { isTobTitleArtReady, loadTobTitleArt, TOB_TITLE_ART } from '../../utils/tob/tobTitleArt';
import { holdTransition } from '../../utils/transitionGate';
import { ActorPortrait } from './tobScreenShared';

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

/** The title, drawn a block at a time: █ is a lit face, ▒ its shaded side */
const TITLE_BLOCKS = [
  '   █████████    █████████   █████   █████ ██████████ ███████████   ██████   █████  █████████           ███████    ███████████       ███████████    ███████    ███████████ ',
  '  ███▒▒▒▒▒███  ███▒▒▒▒▒███ ▒▒███   ▒▒███ ▒▒███▒▒▒▒▒█▒▒███▒▒▒▒▒███ ▒▒██████ ▒▒███  ███▒▒▒▒▒███        ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒▒█      ▒█▒▒▒███▒▒▒█  ███▒▒▒▒▒███ ▒▒███▒▒▒▒▒███',
  ' ███     ▒▒▒  ▒███    ▒███  ▒███    ▒███  ▒███  █ ▒  ▒███    ▒███  ▒███▒███ ▒███ ▒███    ▒▒▒        ███     ▒▒███ ▒███   █ ▒       ▒   ▒███  ▒  ███     ▒▒███ ▒███    ▒███',
  '▒███          ▒███████████  ▒███    ▒███  ▒██████    ▒██████████   ▒███▒▒███▒███ ▒▒█████████       ▒███      ▒███ ▒███████             ▒███    ▒███      ▒███ ▒██████████ ',
  '▒███          ▒███▒▒▒▒▒███  ▒▒███   ███   ▒███▒▒█    ▒███▒▒▒▒▒███  ▒███ ▒▒██████  ▒▒▒▒▒▒▒▒███      ▒███      ▒███ ▒███▒▒▒█             ▒███    ▒███      ▒███ ▒███▒▒▒▒▒███',
  '▒▒███     ███ ▒███    ▒███   ▒▒▒█████▒    ▒███ ▒   █ ▒███    ▒███  ▒███  ▒▒█████  ███    ▒███      ▒▒███     ███  ▒███  ▒              ▒███    ▒▒███     ███  ▒███    ▒███',
  ' ▒▒█████████  █████   █████    ▒▒███      ██████████ █████   █████ █████  ▒▒█████▒▒█████████        ▒▒▒███████▒   █████                █████    ▒▒▒███████▒   ███████████ ',
  '  ▒▒▒▒▒▒▒▒▒  ▒▒▒▒▒   ▒▒▒▒▒      ▒▒▒      ▒▒▒▒▒▒▒▒▒▒ ▒▒▒▒▒   ▒▒▒▒▒ ▒▒▒▒▒    ▒▒▒▒▒  ▒▒▒▒▒▒▒▒▒           ▒▒▒▒▒▒▒    ▒▒▒▒▒                ▒▒▒▒▒       ▒▒▒▒▒▒▒    ▒▒▒▒▒▒▒▒▒▒▒  ',
];
const CELL_W = 6;
const CELL_H = 11;
const TITLE_W = TITLE_BLOCKS[0].length * CELL_W;
const TITLE_H = TITLE_BLOCKS.length * CELL_H;

/** One path for every run of `glyph`. With `litTop`, only a thin edge along the blocks that have none above. */
function traceBlocks(glyph: string, litTop = false): string {
  let path = '';
  TITLE_BLOCKS.forEach((row, y) => {
    const has = (x: number) => row[x] === glyph && !(litTop && TITLE_BLOCKS[y - 1]?.[x] === glyph);
    for (let x = 0; x < row.length; x++) {
      if (!has(x)) continue;
      const from = x;
      while (has(x + 1)) x++;
      path += `M${from * CELL_W} ${y * CELL_H}h${(x + 1 - from) * CELL_W}v${litTop ? 2 : CELL_H}H${from * CELL_W}z`;
    }
  });
  return path;
}
const TITLE_FACE = traceBlocks('█');
const TITLE_SIDE = traceBlocks('▒');
const TITLE_EDGE = traceBlocks('█', true);

/** Motes rising out of the chasm: left and top in stage pixels, size, seconds to rise, seconds already risen */
const SPORES = [
  [612, 560, 3, 15, 2], [648, 470, 2, 19, 9], [676, 620, 3, 17, 13], [702, 520, 2, 22, 4], [724, 400, 3, 16, 8],
  [741, 585, 2, 18, 1], [768, 480, 3, 21, 15], [690, 350, 2, 20, 6], [596, 660, 2, 23, 17], [1006, 560, 3, 19, 11],
  [1064, 470, 2, 24, 3], [566, 600, 3, 18, 7],
];

type RowId = 'continue' | 'new' | 'cloud' | 'handle' | 'pull' | 'sound' | 'music' | 'sfx' | 'exit';
/** How long the menu takes to go dark before the next screen opens */
const LEAVE_MS = 170;

/** "just now", "3 hours ago", "12 days ago" */
function describeAgo(then: number, now: number): string {
  const min = Math.floor((now - then) / 60000);
  if (min < 1) return 'just now';
  const [n, unit] = min < 60 ? [min, 'minute'] : min < 1440 ? [Math.floor(min / 60), 'hour'] : [Math.floor(min / 1440), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

const Key: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="px-1.5 py-px border border-[#2f6370] bg-[#08151a] text-[#d7eef2]">{children}</span>
);

export function TobTitleScreen({
  saveMeta, continueSavedRun, cloudEnabled, cloudHandle, setCloudHandle, cloudBusy, handleCloudPull, cloudStatus,
  setPhase, setShowTitleAudio, bgmVol, sfxVol, showTitleAudio, updateBgmVol, updateSfxVol, onExit,
}: TobTitleScreenProps) {
  const [artReady, setArtReady] = useState(isTobTitleArtReady);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [selected, setSelected] = useState<RowId>(saveMeta ? 'continue' : 'new');
  const [leaving, setLeaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const leavingRef = useRef(false);
  const rowsRef = useRef<Partial<Record<RowId, HTMLElement | null>>>({});

  // The cover stays down until the painting can be shown with the menu
  useLayoutEffect(() => {
    if (artReady) return;
    let gone = false;
    const release = holdTransition();
    void loadTobTitleArt().then(() => { if (!gone) setArtReady(true); });
    return () => {
      gone = true;
      release();
    };
  }, [artReady]);

  const rows: RowId[] = [
    ...(saveMeta ? ['continue' as const] : []),
    'new',
    ...(cloudEnabled ? ['cloud' as const, ...(cloudOpen ? ['handle' as const, 'pull' as const] : [])] : []),
    'sound',
    ...(showTitleAudio ? ['music' as const, 'sfx' as const] : []),
    'exit',
  ];
  const chosen = rows.includes(selected) ? selected : rows[0];
  useEffect(() => {
    if (chosen !== 'continue') setLoadFailed(false);
  }, [chosen]);

  /** Goes dark, then runs `next`, which opens another screen */
  const leave = (next: () => void) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    try { playSound('stone_move'); } catch {}
    window.setTimeout(next, LEAVE_MS);
  };

  const activate = (id: RowId) => {
    if (leavingRef.current) return;
    setSelected(id);
    if (id === 'continue') {
      setLoadFailed(false);
      leave(async () => {
        await continueSavedRun();
        // Only seen if the save could not be read: otherwise the run is open and this menu is gone
        leavingRef.current = false;
        setLeaving(false);
        setLoadFailed(true);
      });
    } else if (id === 'new') {
      leave(() => setPhase('CHARGEN'));
    } else if (id === 'exit') {
      leavingRef.current = true;
      onExit();
    } else if (id === 'cloud') {
      try { playSound('bone'); } catch {}
      setCloudOpen((v) => !v);
    } else if (id === 'sound') {
      try { playSound('bone'); } catch {}
      setShowTitleAudio((v) => !v);
    } else if (id === 'pull') {
      if (!cloudBusy) void handleCloudPull();
    } else if (id === 'handle') {
      choose('pull');
    }
  };

  const choose = (id: RowId) => {
    setSelected(id);
    rowsRef.current[id]?.focus({ preventScroll: true });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || leavingRef.current) return;
    const el = e.target as HTMLElement | null;
    const typing = el instanceof HTMLInputElement && el.type === 'text';
    const step = e.key === 'ArrowDown' || (!typing && (e.key === 's' || e.key === 'j')) ? 1
      : e.key === 'ArrowUp' || (!typing && (e.key === 'w' || e.key === 'k')) ? -1 : 0;
    if (step) {
      e.preventDefault();
      choose(rows[(rows.indexOf(chosen) + step + rows.length) % rows.length]);
    } else if (e.key === 'Enter' || (e.key === ' ' && !typing)) {
      e.preventDefault();
      if (!e.repeat) activate(chosen);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (chosen === 'handle' || chosen === 'pull' || (chosen === 'cloud' && cloudOpen)) {
        setCloudOpen(false);
        choose('cloud');
      } else if (chosen === 'music' || chosen === 'sfx' || (chosen === 'sound' && showTitleAudio)) {
        setShowTitleAudio(false);
        choose('sound');
      } else {
        choose('exit');
      }
    }
  };
  const onKeyRef = useRef(onKey);
  onKeyRef.current = onKey;
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyRef.current(e);
    // Space presses a focused button as it is let go, after the menu has already answered it
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ' && e.target instanceof HTMLButtonElement) e.preventDefault();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const hints: Record<RowId, string> = {
    continue: 'Take up the road where you left it.',
    new: saveMeta
      ? `Make someone new. ${saveMeta.name} is lost once they set out.`
      : 'Choose a body, a calling and a town to start from.',
    cloud: 'Carry a run between machines under a name of your choosing.',
    handle: 'The name your run is kept under.',
    pull: 'Fetches the run kept under this name and plays it in place of the one saved here.',
    sound: 'Music and effects.',
    music: 'Left and right to change.',
    sfx: 'Left and right to change.',
    exit: 'Leave the caverns.',
  };

  /** What every row shares: where it is in the list, and how it is chosen */
  const rowProps = (id: RowId) => ({
    ref: (el: HTMLElement | null) => { rowsRef.current[id] = el; },
    onMouseMove: () => { if (selected !== id) setSelected(id); },
    onFocus: () => setSelected(id),
    'data-chosen': chosen === id || undefined,
  });

  const menuRow = (id: RowId, label: string, note?: React.ReactNode, open?: boolean) => (
    <button type="button" {...rowProps(id)} onClick={() => activate(id)} aria-expanded={open} className="tob-title-row">
      <span className="tob-title-mark" aria-hidden="true" />
      <span className="flex-1">{label}</span>
      {note && <span className="text-[12px] font-normal tracking-normal normal-case text-[#9ec2cb] truncate max-w-[150px]">{note}</span>}
    </button>
  );

  const slider = (id: 'music' | 'sfx', label: string, value: number, update: (v: number) => void) => (
    <label
      onMouseMove={() => { if (selected !== id) setSelected(id); }}
      data-chosen={chosen === id || undefined}
      className="tob-title-sub flex items-center gap-3"
    >
      <span className="w-14">{label}</span>
      <span className="relative flex-1 h-2 bg-[#0c2026] border border-[#2f6370]">
        <span className="absolute inset-y-0 left-0 bg-[#fde047]" style={{ width: `${Math.round(value * 100)}%` }} />
        <input
          ref={(el) => { rowsRef.current[id] = el; }}
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={value}
          onFocus={() => setSelected(id)}
          onChange={(e) => update(Number(e.target.value))}
          className="absolute -inset-y-2 inset-x-0 w-full opacity-0 cursor-pointer"
        />
      </span>
      <span className="w-10 text-right text-[#fde68a]">{Math.round(value * 100)}%</span>
    </label>
  );

  const saveTime = saveMeta ? getTobTime(saveMeta.turn) : null;

  return (
    <div className="w-full h-full bg-[#050c0f] text-[#e4f1f3] font-mono select-none overflow-hidden relative">
      <img
        src={TOB_TITLE_ART}
        alt=""
        draggable={false}
        decoding="sync"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${artReady ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* What lives in the painting: the machine's eye, the lamp, mist in the chasm, spores rising out of it */}
      <div className={`absolute inset-0 pointer-events-none ${artReady ? '' : 'invisible'}`} aria-hidden="true">
        <div className="tob-title-mist lite-still" />
        <div className="tob-title-eye" />
        <div className="tob-title-lamp" />
        {SPORES.map(([left, top, size, rise, risen]) => (
          <span
            key={`${left}-${top}`}
            className="tob-title-spore lite-hide"
            style={{ left, top, width: size, height: size, animationDuration: `${rise}s`, animationDelay: `-${risen}s` }}
          />
        ))}
      </div>

      {/* Shade only where there is text to read */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(3,8,10,0.94) 0%, rgba(3,8,10,0.84) 24%, rgba(3,8,10,0.34) 40%, transparent 54%), linear-gradient(180deg, rgba(3,8,10,0.82) 0%, rgba(3,8,10,0.5) 20%, transparent 34%), linear-gradient(0deg, rgba(3,8,10,0.85) 0%, transparent 13%)',
        }}
      />

      <div className="absolute left-[56px] top-[46px] tob-title-in">
        <svg
          role="img"
          aria-label="Caverns of Tob"
          width={TITLE_W}
          height={TITLE_H + 5}
          viewBox={`0 0 ${TITLE_W} ${TITLE_H + 5}`}
          shapeRendering="crispEdges"
        >
          <defs>
            <linearGradient id="tob-title-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={TITLE_H}>
              <stop offset="0" stopColor="#fdeb8b" />
              <stop offset="0.5" stopColor="#f2c23c" />
              <stop offset="1" stopColor="#b9741c" />
            </linearGradient>
          </defs>
          <path d={TITLE_FACE + TITLE_SIDE} fill="#020506" transform="translate(0 5)" />
          <path d={TITLE_SIDE} fill="#4d2d10" />
          <path d={TITLE_FACE} fill="url(#tob-title-gold)" />
          <path d={TITLE_EDGE} fill="#fffbe0" />
        </svg>
      </div>

      <nav className="absolute left-[56px] top-[190px] w-[356px] flex flex-col" aria-label="Main menu">
        {saveMeta && saveTime && (
          <button
            type="button"
            {...rowProps('continue')}
            onClick={() => activate('continue')}
            className="tob-title-row tob-title-in !items-start !py-3 mb-2"
            style={{ animationDelay: '90ms' }}
          >
            <span className="tob-title-mark mt-[7px]" aria-hidden="true" />
            <span className="flex-1 min-w-0">
              <span className="block">Continue</span>
              <span className="block mt-2 text-[14px] font-normal tracking-normal normal-case text-[#fde68a] truncate">
                {saveMeta.name}, level {saveMeta.level}
              </span>
              <span className="block mt-0.5 text-[13px] font-normal tracking-normal normal-case text-[#b9d6dc] truncate">
                {saveMeta.zoneName}
              </span>
              <span className="block mt-0.5 text-[12px] font-normal tracking-normal normal-case text-[#86a9b2] truncate">
                Day {saveTime.day}, {saveTime.hhmm}. Saved {describeAgo(saveMeta.savedAt, Date.now())}
              </span>
            </span>
            {saveMeta.look && <ActorPortrait actor={saveMeta.look} size={84} />}
          </button>
        )}

        <div className="tob-title-in" style={{ animationDelay: '150ms' }}>
          {menuRow('new', 'New Pilgrim')}
        </div>

        {cloudEnabled && (
          <div className="tob-title-in" style={{ animationDelay: '200ms' }}>
            {menuRow('cloud', 'Cloud Save', cloudHandle.trim() || 'Not set up', cloudOpen)}
            {cloudOpen && (
              <div className="tob-title-sub flex gap-2">
                <input
                  {...rowProps('handle')}
                  type="text"
                  value={cloudHandle}
                  onChange={(e) => setCloudHandle(e.target.value)}
                  placeholder="your save name"
                  aria-label="Cloud save name"
                  className="flex-1 min-w-0 px-2 py-1.5 bg-[#040c0f] border border-[#2f6370] text-[#e4f1f3] placeholder:text-[#64868f] focus:outline-none data-[chosen]:border-[#fde047]"
                />
                <button
                  {...rowProps('pull')}
                  type="button"
                  disabled={cloudBusy}
                  onClick={() => activate('pull')}
                  className="px-3 py-1.5 bg-[#0b2620] border border-[#2f6370] text-[#bbf7d0] focus:outline-none data-[chosen]:border-[#fde047] data-[chosen]:bg-[#113b31] disabled:opacity-50 cursor-pointer"
                >
                  {cloudBusy ? 'Fetching' : 'Fetch run'}
                </button>
              </div>
            )}
            {cloudStatus && <div className="tob-title-sub !pt-0 text-[#9ec2cb]" role="status">{cloudStatus}</div>}
          </div>
        )}

        <div className="tob-title-in" style={{ animationDelay: '250ms' }}>
          {menuRow('sound', 'Sound', `${Math.round(bgmVol * 100)}% / ${Math.round(sfxVol * 100)}%`, showTitleAudio)}
          {showTitleAudio && slider('music', 'Music', bgmVol, updateBgmVol)}
          {showTitleAudio && slider('sfx', 'Effects', sfxVol, updateSfxVol)}
        </div>

        <div className="tob-title-in" style={{ animationDelay: '300ms' }}>
          {menuRow('exit', 'Exit')}
        </div>
      </nav>

      <div className="absolute inset-x-[56px] bottom-[22px] flex items-center justify-between text-[13px] text-[#cfe4e8]">
        <span role="status" className={loadFailed ? 'text-[#fca5a5]' : ''}>
          {loadFailed ? 'That save could not be read. It has been left as it was.' : hints[chosen]}
        </span>
        <span className="flex items-center gap-2 text-[12px] text-[#9ec2cb]">
          <Key>&uarr;</Key><Key>&darr;</Key> choose
          <span className="ml-3"><Key>Enter</Key></span> select
          <span className="ml-3"><Key>Esc</Key></span> back
        </span>
      </div>

      <div
        className={`absolute inset-0 bg-[#050c0f] transition-opacity ease-in ${leaving ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        style={{ transitionDuration: `${LEAVE_MS}ms` }}
      />
    </div>
  );
}
