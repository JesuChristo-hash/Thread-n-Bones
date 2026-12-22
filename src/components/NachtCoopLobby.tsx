import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { NACHT_MAP_LIST, getNachtMapConfig, type NachtMapId } from '../data/dungeonLayouts';
import {
  NACHT_COOP_COLORS,
  NACHT_COOP_MAX_PLAYERS,
  createNachtPlayerId,
  generateNachtRoomCode,
  getNachtChannelName,
  loadSavedCallsign,
  saveCallsign,
  type NachtCoopConfig,
  type NachtCoopPlayer,
} from '../utils/nachtCoop';

interface NachtCoopLobbyProps {
  onExit: () => void;
  onLaunch: (config: NachtCoopConfig) => void;
}

interface PresenceMeta {
  id: string;
  name: string;
  isHost: boolean;
  ready: boolean;
  joinedAt: number;
  mapId?: NachtMapId;
}

export default function NachtCoopLobby({ onExit, onLaunch }: NachtCoopLobbyProps) {
  const [callsign, setCallsign] = useState<string>(() => loadSavedCallsign());
  const [joinInput, setJoinInput] = useState<string>('');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [selectedMapId, setSelectedMapId] = useState<NachtMapId>('OUTPOST_NACHT');
  const [roster, setRoster] = useState<NachtCoopPlayer[]>([]);
  const [status, setStatus] = useState<string>(
    isSupabaseConfigured ? 'RELAY STANDBY ? SELECT DEPLOYMENT' : 'RELAY OFFLINE ? MISSING SUPABASE ENV KEYS'
  );
  const [copied, setCopied] = useState<boolean>(false);

  const playerIdRef = useRef<string>(createNachtPlayerId());
  const joinedAtRef = useRef<number>(Date.now());
  const channelRef = useRef<RealtimeChannel | null>(null);
  const launchedRef = useRef<boolean>(false);
  const selectedMapIdRef = useRef<NachtMapId>(selectedMapId);
  selectedMapIdRef.current = selectedMapId;

  const cleanupChannel = useCallback(() => {
    const ch = channelRef.current;
    channelRef.current = null;
    if (ch && supabase) {
      try {
        supabase.removeChannel(ch);
      } catch {}
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupChannel();
    };
  }, [cleanupChannel]);

  const rebuildRosterFromPresence = useCallback((ch: RealtimeChannel): NachtCoopPlayer[] => {
    const state = ch.presenceState<PresenceMeta>();
    const raw: PresenceMeta[] = [];
    for (const key of Object.keys(state)) {
      const entries = state[key];
      if (entries && entries.length > 0) {
        const latest = entries[entries.length - 1];
        if (latest && latest.id) raw.push(latest);
      }
    }
    raw.sort((a, b) => {
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      return (a.joinedAt || 0) - (b.joinedAt || 0);
    });
    const trimmed = raw.slice(0, NACHT_COOP_MAX_PLAYERS);
    return trimmed.map((p, idx) => ({
      id: p.id,
      name: (p.name || 'OPERATIVE').slice(0, 14),
      slot: idx,
      color: NACHT_COOP_COLORS[idx] || NACHT_COOP_COLORS[0],
      isHost: Boolean(p.isHost),
      ready: Boolean(p.ready),
      joinedAt: p.joinedAt || 0,
    }));
  }, []);

  const connectToRoom = useCallback(
    (code: string, hostFlag: boolean) => {
      if (!supabase || !isSupabaseConfigured) {
        setStatus('SUPABASE RELAY NOT CONFIGURED');
        return;
      }
      const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (cleanCode.length < 4) {
        setStatus('ENTER A 4-CHARACTER ROOM CODE');
        return;
      }

      cleanupChannel();
      launchedRef.current = false;
      const cleanName = callsign.trim().toUpperCase().slice(0, 14) || 'OPERATIVE';
      saveCallsign(cleanName);
      joinedAtRef.current = Date.now();
      setRoomCode(cleanCode);
      setIsHost(hostFlag);
      setIsReady(hostFlag);
      setRoster([]);
      setStatus(`LINKING TO CHANNEL ${cleanCode}...`);

      const ch = supabase.channel(getNachtChannelName(cleanCode), {
        config: {
          presence: { key: playerIdRef.current },
          broadcast: { self: false },
        },
      });
      channelRef.current = ch;

      ch.on('presence', { event: 'sync' }, () => {
        const nextRoster = rebuildRosterFromPresence(ch);
        setRoster(nextRoster);
        if (!hostFlag) {
          const pState = ch.presenceState<PresenceMeta>();
          for (const key of Object.keys(pState)) {
            const latest = pState[key]?.[pState[key].length - 1];
            if (latest?.isHost && latest.mapId) {
              setSelectedMapId(latest.mapId);
              break;
            }
          }
        }
        const meInRoster = nextRoster.some((p) => p.id === playerIdRef.current);
        if (!meInRoster && nextRoster.length >= NACHT_COOP_MAX_PLAYERS) {
          setStatus('SQUAD FULL (4/4) ? DISCONNECTING');
          cleanupChannel();
          setRoomCode(null);
          return;
        }
        setStatus(`CHANNEL ${cleanCode} LOCKED ? ${nextRoster.length}/${NACHT_COOP_MAX_PLAYERS} OPERATIVES`);
      });

      ch.on('broadcast', { event: 'MAP_SELECT' }, ({ payload }) => {
        if (!hostFlag && payload?.mapId) {
          setSelectedMapId(payload.mapId as NachtMapId);
        }
      });

      ch.on('broadcast', { event: 'NACHT_START' }, ({ payload }) => {
        if (launchedRef.current) return;
        const incomingRoster = (payload?.roster as NachtCoopPlayer[] | undefined) || rebuildRosterFromPresence(ch);
        const me = incomingRoster.find((p) => p.id === playerIdRef.current);
        if (!me) return;
        launchedRef.current = true;
        cleanupChannel();
        onLaunch({
          mode: incomingRoster.length > 1 ? 'COOP' : 'SOLO',
          roomCode: cleanCode,
          playerId: me.id,
          playerName: me.name,
          slot: me.slot,
          isHost: me.isHost,
          roster: incomingRoster,
          mapId: (payload?.mapId as NachtMapId | undefined) ?? selectedMapIdRef.current,
        });
      });

      ch.subscribe(async (subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          await ch.track({
            id: playerIdRef.current,
            name: cleanName,
            isHost: hostFlag,
            ready: hostFlag,
            joinedAt: joinedAtRef.current,
            ...(hostFlag ? { mapId: selectedMapIdRef.current } : {}),
          } satisfies PresenceMeta);
        } else if (subStatus === 'CHANNEL_ERROR' || subStatus === 'TIMED_OUT') {
          setStatus(`RELAY ERROR (${subStatus}) ? RETRY OR DEPLOY SOLO`);
        }
      });
    },
    [callsign, cleanupChannel, onLaunch, rebuildRosterFromPresence]
  );

  const handleToggleReady = useCallback(async () => {
    const ch = channelRef.current;
    if (!ch) return;
    const nextReady = !isReady;
    setIsReady(nextReady);
    const cleanName = callsign.trim().toUpperCase().slice(0, 14) || 'OPERATIVE';
    await ch.track({
      id: playerIdRef.current,
      name: cleanName,
      isHost,
      ready: nextReady,
      joinedAt: joinedAtRef.current,
    } satisfies PresenceMeta);
  }, [callsign, isHost, isReady]);

  const handleSelectMap = useCallback(
    async (nextMapId: NachtMapId) => {
      setSelectedMapId(nextMapId);
      const ch = channelRef.current;
      if (ch && isHost) {
        const cleanName = callsign.trim().toUpperCase().slice(0, 14) || 'OPERATIVE';
        try {
          await ch.track({
            id: playerIdRef.current,
            name: cleanName,
            isHost: true,
            ready: true,
            joinedAt: joinedAtRef.current,
            mapId: nextMapId,
          } satisfies PresenceMeta);
          await ch.send({
            type: 'broadcast',
            event: 'MAP_SELECT',
            payload: { mapId: nextMapId },
          });
        } catch {}
      }
    },
    [callsign, isHost]
  );

  const handleHostLaunch = useCallback(async () => {
    if (!roomCode || !channelRef.current || launchedRef.current) return;
    const finalRoster =
      roster.length > 0
        ? roster
        : [
            {
              id: playerIdRef.current,
              name: callsign.trim().toUpperCase().slice(0, 14) || 'OPERATIVE',
              slot: 0,
              color: NACHT_COOP_COLORS[0],
              isHost: true,
              ready: true,
              joinedAt: joinedAtRef.current,
            },
          ];
    launchedRef.current = true;
    await channelRef.current.send({
      type: 'broadcast',
      event: 'NACHT_START',
      payload: { roomCode, roster: finalRoster, mapId: selectedMapId },
    });
    const me = finalRoster.find((p) => p.id === playerIdRef.current) || finalRoster[0];
    cleanupChannel();
    onLaunch({
      mode: finalRoster.length > 1 ? 'COOP' : 'SOLO',
      roomCode,
      playerId: me.id,
      playerName: me.name,
      slot: me.slot,
      isHost: true,
      roster: finalRoster,
      mapId: selectedMapId,
    });
  }, [callsign, cleanupChannel, onLaunch, roomCode, roster, selectedMapId]);

  const handleSoloDeploy = useCallback(() => {
    const cleanName = callsign.trim().toUpperCase().slice(0, 14) || 'OPERATIVE';
    saveCallsign(cleanName);
    cleanupChannel();
    const soloPlayer: NachtCoopPlayer = {
      id: playerIdRef.current,
      name: cleanName,
      slot: 0,
      color: NACHT_COOP_COLORS[0],
      isHost: true,
      ready: true,
      joinedAt: Date.now(),
    };
    onLaunch({
      mode: 'SOLO',
      roomCode: 'SOLO',
      playerId: soloPlayer.id,
      playerName: soloPlayer.name,
      slot: 0,
      isHost: true,
      roster: [soloPlayer],
      mapId: selectedMapId,
    });
  }, [callsign, cleanupChannel, onLaunch, selectedMapId]);

  const handleLeaveRoom = useCallback(() => {
    cleanupChannel();
    setRoomCode(null);
    setRoster([]);
    setIsHost(false);
    setIsReady(false);
    setStatus(isSupabaseConfigured ? 'RELAY STANDBY ? SELECT DEPLOYMENT' : 'RELAY OFFLINE ? MISSING SUPABASE ENV KEYS');
  }, [cleanupChannel]);

  const handleCopyCode = useCallback(() => {
    if (!roomCode) return;
    try {
      navigator.clipboard?.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {}
  }, [roomCode]);

  const allReady = roster.length > 0 && roster.every((p) => p.ready || p.isHost);

  return (
    <div className="fixed inset-0 z-50 bg-[#09080a] text-stone-200 flex items-center justify-center p-4 select-none overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(153,27,27,0.22) 0%, rgba(12,10,12,0.92) 60%, rgba(4,4,6,0.99) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.7) 0px, rgba(0,0,0,0.7) 1px, transparent 1px, transparent 3px)',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl border border-red-900/60 bg-[#110d10]/95 shadow-[0_0_50px_rgba(127,29,29,0.35)] p-6 font-mono">
        <div className="flex items-start justify-between gap-4 border-b border-red-900/40 pb-4 mb-5">
          <div>
            <div className="text-[10px] tracking-[0.3em] text-red-400/80 uppercase">
              BLACKSITE UPLINK // SECRET FREQUENCY
            </div>
            <h1 className="text-2xl font-bold tracking-[0.14em] text-red-100 mt-1">
              {getNachtMapConfig(selectedMapId).name}
            </h1>
            <div className="text-[11px] text-stone-400 mt-1">
              1?4 PLAYER CO-OP SURVIVAL ? NACHT DER UNTOTEN PROTOCOL
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`px-2 py-0.5 text-[10px] tracking-widest border ${
                isSupabaseConfigured
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-950/50 text-amber-300'
              }`}
            >
              {isSupabaseConfigured ? 'RELAY READY' : 'OFFLINE ONLY'}
            </span>
            <button
              onClick={() => {
                cleanupChannel();
                onExit();
              }}
              className="px-3 py-1 text-[11px] tracking-wider border border-stone-700 hover:border-red-500/70 text-stone-300 hover:text-red-200 bg-black/40 transition-colors cursor-pointer"
            >
              EXIT TO TITLE
            </button>
          </div>
        </div>

        <div className="mb-5 px-3 py-2 bg-black/50 border border-stone-800 text-[11px] text-red-300/90 tracking-wider">
          STATUS: {status}
        </div>

        {!roomCode ? (
          <div className="space-y-5">
            <div>
              <label className="block text-[10px] tracking-[0.22em] text-stone-400 uppercase mb-1.5">
                OPERATIVE CALLSIGN
              </label>
              <input
                type="text"
                maxLength={14}
                value={callsign}
                onChange={(e) => setCallsign(e.target.value.toUpperCase())}
                placeholder="OPERATIVE"
                className="w-full px-3 py-2 bg-black/70 border border-stone-700 focus:border-red-500 focus:outline-none text-sm tracking-widest text-stone-100"
              />
            </div>

            <div>
              <div className="text-[10px] tracking-[0.22em] text-stone-400 uppercase mb-1.5">
                DEPLOYMENT MAP
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NACHT_MAP_LIST.map((m) => {
                  const active = selectedMapId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMapId(m.id)}
                      className={`text-left p-3 border transition-colors cursor-pointer ${
                        active
                          ? 'border-red-500 bg-red-950/35 shadow-[0_0_18px_rgba(220,38,38,0.2)]'
                          : 'border-stone-800 bg-black/45 hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold tracking-[0.16em] ${active ? 'text-red-100' : 'text-stone-200'}`}>
                          {m.shortName}
                        </span>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 border tracking-widest ${
                            active
                              ? 'border-red-400/70 bg-red-900/50 text-red-200'
                              : 'border-stone-700 bg-stone-900/60 text-stone-400'
                          }`}
                        >
                          {m.tag}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400 mt-1 leading-relaxed">{m.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border border-red-900/50 bg-black/40 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-bold tracking-widest text-red-200">HOST 4-PLAYER SQUAD</div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Open a private Supabase Realtime bunker channel and share the 4-char code.
                  </p>
                </div>
                <button
                  disabled={!isSupabaseConfigured}
                  onClick={() => connectToRoom(generateNachtRoomCode(4), true)}
                  className="w-full py-2.5 text-xs font-bold tracking-[0.2em] border border-red-600/80 bg-red-950/60 hover:bg-red-900/70 disabled:opacity-40 disabled:cursor-not-allowed text-red-100 transition-colors cursor-pointer"
                >
                  CREATE SQUAD ROOM
                </button>
              </div>

              <div className="p-4 border border-stone-800 bg-black/40 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-bold tracking-widest text-stone-200">JOIN SQUAD BY CODE</div>
                  <input
                    type="text"
                    maxLength={6}
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="CODE (E.G. K7M2)"
                    className="w-full mt-2 px-3 py-1.5 bg-black/70 border border-stone-700 focus:border-red-500 focus:outline-none text-sm tracking-[0.25em] text-stone-100"
                  />
                </div>
                <button
                  disabled={!isSupabaseConfigured || joinInput.trim().length < 4}
                  onClick={() => connectToRoom(joinInput, false)}
                  className="w-full py-2.5 text-xs font-bold tracking-[0.2em] border border-stone-600 bg-stone-900/70 hover:border-red-500/70 hover:text-red-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-200 transition-colors cursor-pointer"
                >
                  JOIN CHANNEL
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between gap-3">
              <span className="text-[11px] text-stone-500">
                No squad? Drop straight into {getNachtMapConfig(selectedMapId).shortName} solo.
              </span>
              <button
                onClick={handleSoloDeploy}
                className="px-4 py-2 text-xs font-bold tracking-[0.18em] border border-stone-700 hover:border-amber-500/70 text-amber-200 bg-black/50 transition-colors cursor-pointer"
              >
                DEPLOY SOLO
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 p-3.5 border border-red-900/50 bg-black/50">
              <div>
                <div className="text-[10px] tracking-[0.22em] text-stone-400">ROOM FREQUENCY CODE</div>
                <div className="text-2xl font-bold tracking-[0.35em] text-red-300 mt-0.5">{roomCode}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 text-[11px] tracking-widest border border-stone-700 hover:border-red-500/70 text-stone-200 bg-black/60 cursor-pointer"
                >
                  {copied ? 'COPIED' : 'COPY CODE'}
                </button>
                <button
                  onClick={handleLeaveRoom}
                  className="px-3 py-1.5 text-[11px] tracking-widest border border-stone-700 hover:border-red-500/70 text-stone-400 hover:text-red-200 bg-black/60 cursor-pointer"
                >
                  LEAVE
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] tracking-[0.22em] text-stone-400 uppercase mb-1.5">
                <span>DEPLOYMENT MAP</span>
                {!isHost && <span className="text-stone-500">HOST CONTROLLED</span>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {NACHT_MAP_LIST.map((m) => {
                  const active = selectedMapId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => handleSelectMap(m.id)}
                      className={`text-left px-3 py-2 border transition-colors ${
                        isHost ? 'cursor-pointer' : 'cursor-default opacity-85'
                      } ${
                        active
                          ? 'border-red-500 bg-red-950/35'
                          : 'border-stone-800 bg-black/40 hover:border-stone-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-bold tracking-[0.16em] ${active ? 'text-red-100' : 'text-stone-300'}`}>
                          {m.shortName}
                        </span>
                        <span className="text-[9px] text-stone-400 tracking-widest">{m.tag}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((slotIdx) => {
                const p = roster[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className={`p-3 border ${
                      p ? 'border-stone-700 bg-black/55' : 'border-stone-800/60 bg-black/25 opacity-60'
                    } flex items-center justify-between`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p ? p.color : '#3f3f46' }}
                      />
                      <div className="truncate">
                        <div className="text-xs font-bold tracking-wider text-stone-100 truncate">
                          {p ? p.name : `SLOT 0${slotIdx + 1} ? OPEN`}
                        </div>
                        <div className="text-[10px] text-stone-400">
                          {p ? (p.isHost ? 'SQUAD HOST' : 'OPERATIVE') : 'AWAITING UPLINK'}
                        </div>
                      </div>
                    </div>
                    {p && (
                      <span
                        className={`text-[10px] px-2 py-0.5 border tracking-wider ${
                          p.ready || p.isHost
                            ? 'border-emerald-500/50 text-emerald-300 bg-emerald-950/40'
                            : 'border-amber-500/40 text-amber-300 bg-amber-950/40'
                        }`}
                      >
                        {p.isHost ? 'HOST' : p.ready ? 'READY' : 'STANDBY'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-800">
              {isHost ? (
                <>
                  <span className="text-[11px] text-stone-400">
                    {allReady ? 'Squad ready. Host controls deployment.' : 'Waiting on operatives (host may force drop).'}
                  </span>
                  <button
                    onClick={handleHostLaunch}
                    className="px-5 py-2.5 text-xs font-bold tracking-[0.22em] border border-red-500 bg-red-900/70 hover:bg-red-800/80 text-red-50 cursor-pointer"
                  >
                    INITIATE DROP ({roster.length || 1}/4)
                  </button>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-stone-400">Waiting for host to initiate bunker drop...</span>
                  <button
                    onClick={handleToggleReady}
                    className={`px-5 py-2.5 text-xs font-bold tracking-[0.22em] border cursor-pointer ${
                      isReady
                        ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                        : 'border-amber-500/70 bg-amber-950/50 text-amber-200'
                    }`}
                  >
                    {isReady ? 'READY LOCKED' : 'MARK READY'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
