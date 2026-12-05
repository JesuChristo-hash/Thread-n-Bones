import React, { useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { BOT_ROSTER } from './blackjackEngine';
import type { BjConfig } from './blackjackEngine';

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BONE-';
  for (let i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

export default function BlackjackLobby({ onStart }: { onStart: (c: BjConfig) => void }) {
  const [bots, setBots] = useState<0 | 1 | 2>(2);
  const [selectedRivals, setSelectedRivals] = useState<number[]>([2, 1]);
  const [name, setName] = useState<string>(() => {
    try {
      return localStorage.getItem('bone_stud_alias') || '';
    } catch {
      return '';
    }
  });
  const [joinInput, setJoinInput] = useState<string>('');

  const saveName = (v: string) => {
    setName(v);
    try {
      localStorage.setItem('bone_stud_alias', v);
    } catch {}
  };
  const who = name.trim() || 'Guest';

  const toggleRival = (idx: number) => {
    if (bots === 0) return;
    setSelectedRivals((prev) => {
      if (prev.includes(idx)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== idx);
      }
      if (bots === 1) return [idx];
      if (prev.length >= 2) return [prev[1], idx];
      return [...prev, idx];
    });
  };

  const handleSetBots = (n: 0 | 1 | 2) => {
    setBots(n);
    if (n === 1) {
      setSelectedRivals((prev) => [prev[0] ?? 2]);
    } else if (n === 2) {
      setSelectedRivals((prev) => {
        if (prev.length >= 2) return prev.slice(0, 2);
        const fallback = [2, 1, 0].filter((x) => !prev.includes(x));
        return [...prev, ...fallback].slice(0, 2);
      });
    }
  };

  return (
    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
      <div className="p-4 bg-[#120a0b]/94 border border-[#8c6438]/90 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300">
              Solo Table
            </span>
            <span className="text-[9px] px-1.5 py-0.5 border border-amber-700/80 bg-amber-950/50 text-amber-200 font-bold">
              3:2 · S17
            </span>
          </div>
          <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
            Beat The Dealer To 21
          </div>
          <p className="text-[10.5px] text-[#cbb69d] mt-1.5 leading-relaxed">
            Natural 21 pays 3:2. Dealer stands on all 17s. Double down, split equal-value pairs (even K+Q), or surrender for half back.
          </p>

          <div className="mt-3 flex gap-1.5">
            {([0, 1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => handleSetBots(n)}
                className={
                  "flex-1 py-1.5 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer transition-colors " +
                  (bots === n
                    ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                    : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992] hover:border-[#8c6438]')
                }
              >
                {n === 0 ? 'Heads-Up' : n === 1 ? '+1 Rival' : '+2 Rivals'}
              </button>
            ))}
          </div>

          {bots > 0 && (
            <div className="mt-2.5 space-y-1.5">
              <div className="text-[9px] uppercase tracking-[0.2em] text-[#cbb89d]">
                Select {bots === 1 ? 'Table Rival' : '2 Table Rivals'}:
              </div>
              {BOT_ROSTER.map((b, idx) => {
                const active = selectedRivals.slice(0, bots).includes(idx);
                return (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => toggleRival(idx)}
                    className={
                      'w-full px-2.5 py-1.5 border text-left transition-colors cursor-pointer ' +
                      (active
                        ? 'bg-[#211214] border-amber-400 text-[#fef0c7]'
                        : 'bg-[#090506] border-[#3d2527] text-[#9c8789] hover:border-[#7c5c3e]')
                    }
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-bold">
                      <span className="font-['Cinzel',_serif]">
                        {active ? '✦ ' : ''}
                        {b.name}
                      </span>
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-[#160d0e] border border-[#5e3c2c] text-amber-200">
                        {b.title}
                      </span>
                    </div>
                    <div className="text-[9.5px] text-[#bfa992] leading-tight mt-0.5">{b.blurb}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onStart({ kind: 'SOLO', bots, botIndices: selectedRivals.slice(0, bots) })}
          className="mt-4 w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
        >
          Sit at the Table
        </button>
      </div>

      <div className="p-4 bg-[#12090a]/94 border border-red-900/80 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400">
              2–3 Player Link
            </span>
            <span
              className={
                'text-[9px] px-1.5 py-0.5 border ' +
                (isSupabaseConfigured
                  ? 'border-emerald-600/80 text-emerald-300 bg-emerald-950/50'
                  : 'border-amber-700/80 text-amber-300 bg-amber-950/40')
              }
            >
              {isSupabaseConfigured ? 'Relay Ready' : 'Needs .env Keys'}
            </span>
          </div>
          <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
            Private Blackjack Room
          </div>
          <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
            Host a room code for up to 3 players against one Dealer, or enter a friend&apos;s code to join.
          </p>
        </div>
        <div className="mt-3 space-y-2">
          <div>
            <label className="block text-[9px] uppercase tracking-[0.2em] text-[#cbb89d] mb-1">
              Your Table Name
            </label>
            <input
              type="text"
              maxLength={14}
              placeholder="Enter your name..."
              value={name}
              onChange={(e) => saveName(e.target.value)}
              className="w-full bg-[#090506] border border-[#6e5238] px-2.5 py-1.5 text-xs text-[#fef0c7] placeholder-[#6f5d5f] focus:outline-none focus:border-[#f4d78b]"
            />
          </div>
          <button
            type="button"
            disabled={!isSupabaseConfigured}
            onClick={() => onStart({ kind: 'ONLINE', role: 'HOST', room: makeRoomCode(), name: who })}
            className="w-full py-2 bg-[#230e10] hover:bg-[#331417] disabled:opacity-40 border border-red-700/85 font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.16em] text-red-100 cursor-pointer"
          >
            Host New Room (Up to 3)
          </button>
          <div className="flex gap-1.5">
            <input
              type="text"
              maxLength={9}
              placeholder="BONE-XXXX"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
              className="flex-1 bg-[#090506] border border-[#4a2b2e] px-2.5 py-1.5 text-xs text-[#f5e6c8] placeholder-[#6f5d5f] uppercase tracking-widest focus:outline-none focus:border-[#c49a5c]"
            />
            <button
              type="button"
              disabled={!isSupabaseConfigured || joinInput.trim().length < 4}
              onClick={() =>
                onStart({ kind: 'ONLINE', role: 'JOIN', room: joinInput.trim().toUpperCase(), name: who })
              }
              className="px-3.5 py-1.5 bg-[#1b1112] hover:bg-[#2a191b] disabled:opacity-40 border border-[#b08749] font-['Cinzel',_serif] text-[10.5px] font-bold uppercase tracking-wider text-[#f3dfb8] cursor-pointer"
            >
              Join
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
