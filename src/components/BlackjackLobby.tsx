import React, { useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import type { BjConfig } from './blackjackEngine';

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BONE-';
  for (let i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

export default function BlackjackLobby({ onStart }: { onStart: (c: BjConfig) => void }) {
  const [bots, setBots] = useState<0 | 1 | 2>(2);
  const [onlineBots, setOnlineBots] = useState<0 | 1 | 2>(0);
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

  return (
    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
      <div className="p-4 bg-[#120a0b]/92 border border-[#6e5238]/85 flex flex-col justify-between">
        <div>
          <div className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300">Solo Table</div>
          <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">Beat The Dealer To 21</div>
          <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
            Blackjack pays 3 to 2. The Dealer stands on 17. Double down or split a pair. Sit alone or with up to two AI rivals.
          </p>
          <div className="mt-3 flex gap-2">
            {([0, 1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setBots(n)}
                className={
                  "flex-1 py-1.5 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer " +
                  (bots === n ? 'bg-amber-950/80 border-amber-400 text-amber-200' : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]')
                }
              >
                {n === 0 ? 'Alone' : n === 1 ? '+1 Rival' : '+2 Rivals'}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onStart({ kind: 'SOLO', bots })}
          className="mt-4 w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
        >
          Sit at the Table
        </button>
      </div>

      <div className="p-4 bg-[#12090a]/92 border border-red-900/80 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400">2–3 Player Link</span>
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
          <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">Private Blackjack Room</div>
          <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
            Host a room code for up to 3 players against one Dealer, or enter a friend&apos;s code to join.
          </p>
        </div>
        <div className="mt-3 space-y-2">
          <div>
            <label className="block text-[9px] uppercase tracking-[0.2em] text-[#cbb89d] mb-1">Your Table Name</label>
            <input
              type="text"
              maxLength={14}
              placeholder="Enter your name..."
              value={name}
              onChange={(e) => saveName(e.target.value)}
              className="w-full bg-[#090506] border border-[#6e5238] px-2.5 py-1.5 text-xs text-[#fef0c7] placeholder-[#6f5d5f] focus:outline-none focus:border-[#f4d78b]"
            />
          </div>
          <div className="flex gap-1.5">
            {([0, 1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setOnlineBots(n)}
                className={
                  "flex-1 py-1 border text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer " +
                  (onlineBots === n ? 'bg-red-950/80 border-red-400 text-red-100' : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]')
                }
              >
                {n === 0 ? 'No Bots' : n === 1 ? '+1 Bot' : '+2 Bots'}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!isSupabaseConfigured}
            onClick={() => onStart({ kind: 'ONLINE', role: 'HOST', room: makeRoomCode(), name: who, bots: onlineBots })}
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
              onClick={() => onStart({ kind: 'ONLINE', role: 'JOIN', room: joinInput.trim().toUpperCase(), name: who })}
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
