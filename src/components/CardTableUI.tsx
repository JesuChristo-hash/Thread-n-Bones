import React from 'react';

const BASE: string = (import.meta as any).env?.BASE_URL || './';

export function TableRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full h-full bg-[#070405] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      <style>{`
        @keyframes tblBetPulse {
          0% { transform: scale(1.35); color: #fef0c7; }
          100% { transform: scale(1); }
        }
        @keyframes tblPop {
          0% { opacity: 0; transform: translateY(8px); }
          20% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-30px); }
        }
        @keyframes tblDisc {
          0% { opacity: 0; transform: translateY(-14px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(135,28,24,0.34) 0%, rgba(28,8,9,0.88) 58%, #040203 100%)',
        }}
      />
      {children}
    </div>
  );
}

export function TableHeader({
  kicker,
  title,
  pill,
  onAgentView,
  onExit,
  exitLabel = 'Altar [ESC]',
}: {
  kicker: string;
  title: string;
  pill?: string;
  onAgentView?: () => void;
  onExit: () => void;
  exitLabel?: string;
}) {
  return (
    <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-[#0d0708]/95 border-b border-[#593326]/85 shrink-0">
      <div className="flex items-center gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.24em] text-[#c49a5c]">{kicker}</div>
          <h2 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.2em] text-[#f5e6c8]">
            {title}
          </h2>
        </div>
        {pill && (
          <div className="px-3 py-1 bg-[#170c0d] border border-[#7c5c3e] text-xs font-bold text-[#f4d78b]">{pill}</div>
        )}
      </div>
      <div className="flex items-center gap-2.5">
        {onAgentView && (
          <button
            type="button"
            onClick={onAgentView}
            title="Switch to Agent Dashboard (~ key)"
            className="px-3 py-1.5 bg-[#120d0e] hover:bg-[#1f1618] border border-stone-600 hover:border-amber-400 text-xs font-bold uppercase tracking-wider text-stone-200 cursor-pointer"
          >
            Agent View [~]
          </button>
        )}
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-1.5 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-600 hover:border-stone-300 text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-stone-200 hover:text-white cursor-pointer"
        >
          {exitLabel}
        </button>
      </div>
    </div>
  );
}

export function FeltOval() {
  return (
    <div
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(28,15,10,0.74) 0%, rgba(14,7,5,0.88) 100%), url(${BASE}assets/text/wood.jpg)`,
        backgroundRepeat: 'repeat',
        backgroundSize: '240px 240px',
      }}
      className="pointer-events-none absolute inset-x-10 inset-y-4 rounded-[140px] border-[6px] border-[#523522] shadow-[inset_0_0_55px_rgba(0,0,0,0.96),0_20px_50px_rgba(0,0,0,0.95)]"
    >
      <div className="absolute inset-[3px] rounded-[134px] border border-[#d4aa6a]/35" />
      <div
        style={{
          backgroundImage: `
            radial-gradient(ellipse at 50% 48%, rgba(114,18,22,0.58) 0%, rgba(46,8,10,0.86) 64%, rgba(14,3,4,0.97) 100%),
            repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 4px),
            repeating-linear-gradient(-45deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 4px),
            url(${BASE}assets/text/cloth.jpg)
          `,
          backgroundRepeat: 'no-repeat, repeat, repeat, repeat',
          backgroundSize: '100% 100%, 8px 8px, 8px 8px, 160px 160px',
        }}
        className="absolute inset-4 rounded-[124px] border-2 border-[#c49a5c]/75 shadow-[inset_0_0_50px_rgba(0,0,0,0.94)] overflow-hidden flex items-center justify-center"
      >
        <div className="absolute inset-3 rounded-[112px] border border-[#e2be7d]/30" />
        <div className="absolute inset-[18px] rounded-[106px] border border-dashed border-[#c49a5c]/25" />
        <img
          src={`${BASE}assets/text/pentagram.png`}
          alt=""
          draggable={false}
          className="w-72 h-72 object-contain opacity-[0.08]"
          style={{ mixBlendMode: 'screen' }}
        />
      </div>
    </div>
  );
}

export interface SeatTag {
  label: string;
  tone?: 'gold' | 'red' | 'stone';
}

export function SeatPlate({
  name,
  title,
  chips,
  tags = [],
  active = false,
  winner = false,
  dim = false,
}: {
  name: string;
  title?: string;
  chips?: number | null;
  tags?: SeatTag[];
  active?: boolean;
  winner?: boolean;
  dim?: boolean;
}) {
  const tone = (t?: string) =>
    t === 'red'
      ? 'bg-red-950 border-red-400 text-red-200'
      : t === 'stone'
        ? 'bg-stone-900 border-stone-600 text-stone-400'
        : 'bg-amber-950/90 border-amber-600/80 text-amber-200';
  return (
    <div
      className={
        'px-3 py-1.5 bg-[#12090a]/95 border-2 flex flex-wrap items-center justify-center gap-2 text-xs shadow-[0_6px_18px_rgba(0,0,0,0.9)] ' +
        (winner
          ? 'border-amber-300 ring-2 ring-amber-400/60 bg-[#26160e] text-amber-100'
          : active
            ? 'border-amber-400 ring-2 ring-amber-400/35 text-[#f5e6c8]'
            : 'border-[#6e5238] text-[#f5e6c8]') +
        (dim ? ' opacity-50' : '')
      }
    >
      <span className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.1em]">{name}</span>
      {title && (
        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#1c1012] border border-[#5e3c2c] text-[#cbb69d]">
          {title}
        </span>
      )}
      {typeof chips === 'number' && <span className="text-[#f4d78b] font-black text-sm">🦴 {chips}</span>}
      {tags.map((t, i) => (
        <span key={i} className={'px-1.5 py-0.5 border text-[10px] font-bold ' + tone(t.tone)}>
          {t.label}
        </span>
      ))}
    </div>
  );
}

export function PotPanel({
  label,
  status,
  amount,
  pill,
  line,
  discs = 0,
  pulseKey,
  pop,
}: {
  label: string;
  status: string;
  amount: number;
  pill?: string;
  line?: string;
  discs?: number;
  pulseKey?: number | string;
  pop?: { id: number; text: string; up: boolean } | null;
}) {
  return (
    <div className="flex-1 relative p-3.5 bg-[#0e0708]/95 border-2 border-[#8c6438] shadow-[0_12px_30px_rgba(0,0,0,0.95)] text-center rounded-[4px] flex flex-col justify-center">
      <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.22em] text-[#c49a5c] font-bold">
        <span>{label}</span>
        <span>·</span>
        <span className="text-amber-300">{status}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5 font-['Cinzel',_serif] text-2xl lg:text-3xl font-black text-[#f4d78b]">
        {discs > 0 && (
          <div className="flex flex-col-reverse items-center w-10 h-12 justify-start">
            {Array.from({ length: discs }).map((_, i) => (
              <div
                key={i}
                className="w-9 h-1.5 -mt-px rounded-full border border-amber-300/90 bg-gradient-to-b from-[#7a5320] to-[#3b2410]"
                style={{ animation: 'tblDisc 0.25s ease-out' }}
              />
            ))}
          </div>
        )}
        <span key={pulseKey} style={{ animation: 'tblBetPulse 0.35s ease-out' }}>
          🦴 {amount} Bones
        </span>
        {pill && (
          <span className="text-sm px-2.5 py-0.5 bg-amber-950/90 border border-amber-500/80 text-amber-200">{pill}</span>
        )}
      </div>
      {pop && (
        <div
          key={pop.id}
          className={'absolute top-3 right-6 text-lg font-black ' + (pop.up ? 'text-emerald-300' : 'text-red-300')}
          style={{ animation: 'tblPop 0.9s ease-out forwards' }}
        >
          {pop.text}
        </div>
      )}
      {line && <div className="text-sm text-[#f5e6c8] mt-1.5 font-bold leading-snug">{line}</div>}
    </div>
  );
}

export function LedgerPanel({ lines }: { lines: string[] }) {
  return (
    <div className="xl:w-80 p-2.5 bg-[#0a0506]/95 border border-[#4a282a] text-[11.5px] leading-snug text-[#d8c7ae] space-y-1 rounded-[4px] flex flex-col justify-center">
      <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-red-400 font-bold">
        Parlor Ledger
      </div>
      {lines.slice(0, 3).map((line, i) => (
        <div key={i} className={i === 0 ? 'text-[#fef0c7] font-bold break-words' : 'opacity-80 break-words'}>
          › {line}
        </div>
      ))}
    </div>
  );
}

export function ActionButton({
  label,
  onClick,
  disabled = false,
  tone = 'bet',
  wide = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'call' | 'bet' | 'pot' | 'allin' | 'fold';
  wide?: boolean;
}) {
  const tones: Record<string, string> = {
    call: 'bg-[#261611] hover:bg-[#382018] border-amber-400 text-amber-200',
    bet: 'bg-[#2e1113] hover:bg-[#44181b] border-[#c49a5c] text-[#fef0c7]',
    pot: 'bg-[#361316] hover:bg-[#4d1b1f] border-amber-300 text-amber-100',
    allin:
      'bg-gradient-to-b from-[#591519] to-[#2b090b] hover:from-[#731c21] hover:to-[#3b0d10] border-red-400 text-red-100 shadow-[0_0_14px_rgba(239,68,68,0.4)]',
    fold: 'bg-[#1d090b] hover:bg-[#2c0e11] border-red-800 text-red-200',
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={
        "px-2 xl:px-3 py-2 xl:py-2.5 border-2 font-['Cinzel',_serif] text-xs xl:text-base font-black uppercase tracking-wide xl:tracking-wider whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-default " +
        tones[tone] +
        (wide ? ' col-span-2' : '')
      }
    >
      {label}
    </button>
  );
}

export function TableLayout({
  top,
  left,
  right,
  center,
  ledger,
  bottomLeft,
  bottomCenter,
  bottomRight,
}: {
  top?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  center?: React.ReactNode;
  ledger?: React.ReactNode;
  bottomLeft?: React.ReactNode;
  bottomCenter?: React.ReactNode;
  bottomRight?: React.ReactNode;
}) {
  return (
    <div className="relative z-10 flex-1 min-h-0 grid grid-rows-[168px_minmax(0,1fr)_184px] px-6 py-2 overflow-hidden">
      <FeltOval />
      <div className="relative z-10 h-[168px] flex items-start justify-center overflow-visible">{top}</div>
      <div className="relative z-10 min-h-0 flex items-center justify-between gap-2 lg:gap-4 px-2 lg:px-4">
        <div className="w-[260px] shrink-0 flex justify-start items-center">{left}</div>
        <div className="flex-1 max-w-[600px] h-[164px] flex flex-row items-stretch justify-center gap-2.5 overflow-hidden">
          {center}
          {ledger}
        </div>
        <div className="w-[260px] shrink-0 flex justify-end items-center">{right}</div>
      </div>
      <div className="relative z-10 h-[184px] w-full flex flex-row items-center justify-between gap-3 px-5 pb-1">
        <div className="w-[215px] h-full shrink-0 flex flex-col items-stretch justify-center gap-1.5">{bottomLeft}</div>
        <div className="flex-1 h-full min-w-0 flex items-center justify-center gap-3 overflow-visible">{bottomCenter}</div>
        <div className="w-[420px] h-full shrink-0 grid grid-cols-2 content-center gap-2">{bottomRight}</div>
      </div>
    </div>
  );
}

export function StackPlate({ name, chips, active = false }: { name: string; chips: number; active?: boolean }) {
  return (
    <div
      className={
        'px-3.5 py-2.5 bg-[#140c0b]/95 border-2 text-sm xl:text-base font-bold text-[#fef0c7] flex items-center justify-between gap-2 shadow-[0_8px_20px_rgba(0,0,0,0.85)] ' +
        (active ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-[#6e5238]')
      }
    >
      <span className="font-['Cinzel',_serif] font-black">{name}</span>
      <span className="text-[#f4d78b]">🦴 {chips}</span>
    </div>
  );
}

export function InfoPlate({ text }: { text: string }) {
  return (
    <div className="px-3 py-2 bg-[#0e0708]/95 border-2 border-[#8c6438] text-center font-['Cinzel',_serif] text-sm xl:text-base font-black uppercase tracking-wider text-amber-300">
      {text}
    </div>
  );
}
