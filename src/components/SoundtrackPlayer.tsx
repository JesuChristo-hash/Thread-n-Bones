import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  ArrowRight,
  Volume2,
  VolumeX,
  Check,
  Music,
  ScrollText,
  Swords,
  Flame,
  Skull,
  Crown,
  Moon,
  Shield,
  Cpu,
  Radio,
  Mountain,
  Compass,
  Sparkles,
  Ghost,
  Crosshair,
} from 'lucide-react';

export type SoundtrackIconKey =
  | 'map'
  | 'duel'
  | 'zealot'
  | 'begotten'
  | 'weaver'
  | 'bonelord'
  | 'bloodmoon'
  | 'parlor'
  | 'arena'
  | 'arena_bout'
  | 'dungeon'
  | 'dungeon_postboss'
  | 'dungeon_secret'
  | 'tob'
  | 'tob_deep' | 'tob_oasis' | 'tob_kiln' | 'tob_jungle' | 'tob_spindle' | 'tob_abyss' | 'nacht_radio' | 'velvet_tide';

export interface SoundtrackEntry {
  id: string;
  title: string;
  subtitle?: string;
  src: string;
  icon?: SoundtrackIconKey;
}

type RepeatMode = 'PLAYTHROUGH' | 'PLAYLIST' | 'SINGLE';

interface SoundtrackPlayerProps {
  tracks: SoundtrackEntry[];
  initialVolume?: number;
  onTakeoverBgm?: () => void;
  onRestoreBgm?: () => void;
}

const fmt = (sec: number) => {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const renderTrackIcon = (icon?: SoundtrackIconKey, active = false) => {
  const cls = `w-3.5 h-3.5 shrink-0 ${active ? 'text-[#f0c56b]' : 'text-[#8e839c]'}`;
  switch (icon) {
    case 'map': return <ScrollText className={cls} />;
    case 'duel': return <Swords className={cls} />;
    case 'zealot': return <Flame className={cls} />;
    case 'begotten': return <Ghost className={cls} />;
    case 'weaver': return <Sparkles className={cls} />;
    case 'bonelord': return <Skull className={cls} />;
    case 'bloodmoon': return <Moon className={cls} />;
    case 'parlor': return <Crown className={cls} />;
    case 'arena': return <Shield className={cls} />;
    case 'arena_bout': return <Crosshair className={cls} />;
    case 'dungeon': return <Cpu className={cls} />;
    case 'dungeon_postboss': return <Radio className={cls} />;
    case 'dungeon_secret': return <Sparkles className={cls} />;
    case 'tob': return <Compass className={cls} />;
    case 'tob_kiln':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="10" r="4" />
          <path d="M3 18c3-2 6 2 9 0s6 2 9 0" />
          <path d="M5 21h14" />
        </svg>
      );
    case 'tob_jungle':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21V9" />
          <path d="M12 13C7 13 5 9 5 5c4 0 7 2 7 8z" />
          <path d="M12 11c5 0 7-4 7-7-4 0-7 2-7 7z" />
        </svg>
      );
    case 'tob_spindle':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2l2.5 18h-5L12 2z" />
          <ellipse cx="12" cy="11" rx="7" ry="2.5" />
        </svg>
      );
    case 'tob_abyss':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="7" rx="8" ry="3" />
          <path d="M6 12c1.5 1.2 3.6 2 6 2s4.5-.8 6-2" />
          <path d="M8.5 16.5c1 .8 2.2 1.2 3.5 1.2s2.5-.4 3.5-1.2" />
          <path d="M12 10v11" />
        </svg>
      );
    case 'tob_oasis':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.5C12 3.5 6.5 10 6.5 14a5.5 5.5 0 0 0 11 0C17.5 10 12 3.5 12 3.5z" />
          <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
        </svg>
      );
    case 'tob_deep': return <Mountain className={cls} />;
    case 'velvet_tide':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.2" />
          <path d="M7.5 12a4.5 4.5 0 0 1 4.5-4.5" />
          <path d="M16.5 12a4.5 4.5 0 0 1-4.5 4.5" />
        </svg>
      );
    case 'nacht_radio':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 9l12-4" />
          <rect x="3" y="9" width="18" height="11" rx="1.5" />
          <circle cx="16.5" cy="14.5" r="2.2" />
          <path d="M7 13h4M7 16h4" />
        </svg>
      );
    default: return <Music className={cls} />;
  }
};

export const SoundtrackPlayer: React.FC<SoundtrackPlayerProps> = ({
  tracks,
  initialVolume = 0.65,
  onTakeoverBgm,
  onRestoreBgm,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('PLAYLIST');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [trackRepeats, setTrackRepeats] = useState<Record<string, number>>({});
  const [currentPass, setCurrentPass] = useState<number>(1);
  const [volume, setVolume] = useState<number>(() => Math.max(0, Math.min(1, initialVolume)));
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const takeoverRef = useRef(onTakeoverBgm);
  const restoreRef = useRef(onRestoreBgm);
  takeoverRef.current = onTakeoverBgm;
  restoreRef.current = onRestoreBgm;

  const repeatModeRef = useRef<RepeatMode>(repeatMode);
  repeatModeRef.current = repeatMode;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;
  const mutedRef = useRef<boolean>(muted);
  mutedRef.current = muted;
  const selectedIdsRef = useRef<string[]>(selectedIds);
  selectedIdsRef.current = selectedIds;
  const trackRepeatsRef = useRef<Record<string, number>>(trackRepeats);
  trackRepeatsRef.current = trackRepeats;
  const currentPassRef = useRef<number>(1);

  const effectiveQueue = useMemo(() => {
    if (selectedIds.length === 0) return tracks;
    const set = new Set(selectedIds);
    const filtered = tracks.filter((t) => set.has(t.id));
    return filtered.length > 0 ? filtered : tracks;
  }, [tracks, selectedIds]);

  const queueRef = useRef<SoundtrackEntry[]>(effectiveQueue);
  queueRef.current = effectiveQueue;

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeId) ?? null,
    [tracks, activeId]
  );

  // Silence menu BGM on mount; restore strictly on unmount
  useEffect(() => {
    takeoverRef.current?.();
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
      restoreRef.current?.();
    };
  }, []);

  // Sync volume & mute to active element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const playTrackById = useCallback((id: string) => {
    const track = tracks.find((t) => t.id === id);
    if (!track) return;

    takeoverRef.current?.();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
    }

    currentPassRef.current = 1;
    setCurrentPass(1);

    const audio = new Audio(track.src);
    audio.volume = mutedRef.current ? 0 : volumeRef.current;
    audio.loop = false;

    audio.onloadedmetadata = () => {
      setProgress({ current: 0, duration: audio.duration || 0 });
    };
    audio.ontimeupdate = () => {
      setProgress({ current: audio.currentTime, duration: audio.duration || 0 });
    };
    audio.onended = () => {
      const mode = repeatModeRef.current;
      if (mode === 'SINGLE') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      const isSel = selectedIdsRef.current.includes(id);
      const targetRepeats = isSel ? Math.max(1, trackRepeatsRef.current[id] ?? 1) : 1;
      if (currentPassRef.current < targetRepeats) {
        currentPassRef.current += 1;
        setCurrentPass(currentPassRef.current);
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      const q = queueRef.current;
      const curIdx = q.findIndex((t) => t.id === id);
      const nextIdx = curIdx + 1;

      if (nextIdx < q.length) {
        playTrackById(q[nextIdx].id);
      } else if (mode === 'PLAYLIST' && q.length > 0) {
        playTrackById(q[0].id);
      } else {
        setIsPlaying(false);
        setProgress((p) => ({ ...p, current: 0 }));
      }
    };

    audio.play().catch(() => {});
    audioRef.current = audio;
    setActiveId(track.id);
    setIsPlaying(true);
  }, [tracks]);

  const stepTrack = (dir: -1 | 1) => {
    const q = effectiveQueue;
    if (q.length === 0) return;
    const idx = q.findIndex((t) => t.id === activeId);
    if (idx === -1) {
      playTrackById(q[0].id);
      return;
    }
    const nextIdx = (idx + dir + q.length) % q.length;
    playTrackById(q[nextIdx].id);
  };

  const togglePlay = () => {
    if (!audioRef.current || !activeId) {
      if (effectiveQueue[0]) playTrackById(effectiveQueue[0].id);
      return;
    }
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      takeoverRef.current?.();
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const adjustTrackRepeat = (id: string, delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setTrackRepeats((prev) => {
      const next = Math.max(1, Math.min(20, (prev[id] ?? 1) + delta));
      return { ...prev, [id]: next };
    });
  };

  const cycleRepeatMode = () => {
    setRepeatMode((m) =>
      m === 'PLAYTHROUGH' ? 'PLAYLIST' : m === 'PLAYLIST' ? 'SINGLE' : 'PLAYTHROUGH'
    );
  };

  const repeatLabel =
    repeatMode === 'PLAYTHROUGH'
      ? 'Playthrough'
      : repeatMode === 'PLAYLIST'
        ? selectedIds.length > 0
          ? 'Repeat Selected'
          : 'Repeat Playlist'
        : 'Repeat Track';

  return (
    <div className="flex flex-col gap-3 text-[#e8e0f0]">
      {/* Queue Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0d0a12]/90 border border-[#3c3448]/80 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-['Cinzel',_serif] uppercase tracking-[0.16em] text-[#9c92a8]">
            {activeTrack ? 'Now Playing:' : 'Idle'}
          </span>
          {activeTrack && (
            <span className="text-[#f5d58c] font-medium truncate">
              {activeTrack.title}
            </span>
          )}
          {activeTrack &&
            repeatMode !== 'SINGLE' &&
            selectedIds.includes(activeTrack.id) &&
            (trackRepeats[activeTrack.id] ?? 1) > 1 && (
              <span className="px-1.5 py-0.5 border border-[#f0c56b]/45 bg-[#2b1a09]/70 text-[#f0c56b] text-[10px] tabular-nums shrink-0">
                {currentPass}/{trackRepeats[activeTrack.id] ?? 1}
              </span>
            )}
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 ? (
            <>
              <span className="px-2 py-0.5 border border-[#f0c56b]/50 bg-[#2b1a09]/70 text-[#fef0c7] font-['Cinzel',_serif] text-[10px] uppercase tracking-[0.14em]">
                {selectedIds.length} Selected
              </span>
              <button
                type="button"
                onClick={() => { setSelectedIds([]); setTrackRepeats({}); }}
                className="px-2 py-0.5 border border-[#4a3f57] bg-[#14101c] text-[#bfb5cc] hover:text-white hover:border-[#7c6d91] text-[10px] uppercase tracking-[0.12em] cursor-pointer"
              >
                Clear
              </button>
            </>
          ) : (
            <span className="text-[10px] text-[#7f758d] uppercase tracking-[0.12em]">
              Check tracks to loop a custom subset
            </span>
          )}
        </div>
      </div>

      {/* Track List */}
      <div className="max-h-[260px] overflow-y-auto divide-y divide-[#2a2433]/80 border border-[#3c3448]/80 bg-[#09070d]/85 shadow-[inset_0_3px_14px_rgba(0,0,0,0.85)]">
        {tracks.map((t) => {
          const isActive = activeId === t.id;
          const isSelected = selectedIds.includes(t.id);
          const repeatCount = trackRepeats[t.id] ?? 1;
          return (
            <div
              key={t.id}
              onClick={() => playTrackById(t.id)}
              className={`w-full px-3 py-2 flex items-center justify-between gap-3 transition-colors cursor-pointer select-none ${
                isActive
                  ? 'bg-[#2b1712]/80 text-[#fef0c7] shadow-[inset_3px_0_0_#f0c56b]'
                  : isSelected
                    ? 'bg-[#1a1524]/75 text-[#ebe3f5] hover:bg-[#221c30]/85'
                    : 'text-[#bfb5cc] hover:bg-[#171320]/70 hover:text-[#f0eaf7]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={(e) => toggleSelect(t.id, e)}
                  title={isSelected ? 'Remove from repeat selection' : 'Add to repeat selection'}
                  className={`w-4 h-4 flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-[#f0c56b] bg-[#3b240c] text-[#f0c56b]'
                      : 'border-[#4a4059] bg-[#0e0b14] text-transparent hover:border-[#8e7ea6]'
                  }`}
                >
                  <Check className="w-3 h-3" />
                </button>
                {renderTrackIcon(t.icon, isActive)}
                <span className="font-['Cinzel',_serif] text-xs tracking-[0.08em] truncate">
                  {t.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isSelected && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center border border-[#f0c56b]/45 bg-[#120d1a] text-[10px] tabular-nums"
                    title="Plays before moving to the next selected track"
                  >
                    <button
                      type="button"
                      onClick={(e) => adjustTrackRepeat(t.id, -1, e)}
                      disabled={repeatCount <= 1}
                      className="px-1.5 py-0.5 text-[#bfb5cc] hover:text-[#fef0c7] hover:bg-[#2b1a09]/80 disabled:opacity-30 cursor-pointer"
                      title="Decrease repeats"
                    >
                      -
                    </button>
                    <span className="px-1 text-[#f5d58c] min-w-[24px] text-center">
                      {repeatCount}x
                    </span>
                    <button
                      type="button"
                      onClick={(e) => adjustTrackRepeat(t.id, 1, e)}
                      disabled={repeatCount >= 20}
                      className="px-1.5 py-0.5 text-[#bfb5cc] hover:text-[#fef0c7] hover:bg-[#2b1a09]/80 disabled:opacity-30 cursor-pointer"
                      title="Increase repeats"
                    >
                      +
                    </button>
                  </div>
                )}
                {t.subtitle && (
                  <span
                    className={`text-[10.5px] tracking-wide shrink-0 ${
                      isActive ? 'text-[#d9b873]' : 'text-[#7e748c]'
                    }`}
                  >
                    {t.subtitle}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transport & Volume Console */}
      <div className="flex flex-col gap-2.5 p-3 bg-[#0d0a12]/90 border border-[#3c3448]/80">
        {/* Scrubber */}
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] tabular-nums text-[#9c92a8] w-9 text-right">
            {fmt(progress.current)}
          </span>
          <input
            type="range"
            min={0}
            max={progress.duration || 1}
            step={0.1}
            value={progress.current}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (audioRef.current) audioRef.current.currentTime = val;
              setProgress((p) => ({ ...p, current: val }));
            }}
            className="flex-1 h-1.5 accent-[#c49a5c] cursor-pointer"
          />
          <span className="text-[11px] tabular-nums text-[#9c92a8] w-9">
            {fmt(progress.duration)}
          </span>
        </div>

        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Play / Skip */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepTrack(-1)}
              className="p-1.5 border border-[#3c3448] bg-[#14101c] text-[#d4cde0] hover:border-[#c49a5c] hover:text-[#fef0c7] transition-colors cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="px-3 py-1.5 border border-[#c49a5c]/80 bg-[#2b1a09]/90 text-[#fef0c7] hover:bg-[#3d250d] transition-colors cursor-pointer flex items-center gap-1.5 font-['Cinzel',_serif] text-[10.5px] uppercase tracking-[0.14em]"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => stepTrack(1)}
              className="p-1.5 border border-[#3c3448] bg-[#14101c] text-[#d4cde0] hover:border-[#c49a5c] hover:text-[#fef0c7] transition-colors cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Repeat Mode */}
          <button
            type="button"
            onClick={cycleRepeatMode}
            className={`px-2.5 py-1.5 border flex items-center gap-1.5 font-['Cinzel',_serif] text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
              repeatMode === 'PLAYTHROUGH'
                ? 'border-[#3c3448] bg-[#14101c] text-[#9c92a8] hover:text-[#e5dcf0]'
                : 'border-[#f0c56b]/70 bg-[#2b1a09]/80 text-[#fef0c7]'
            }`}
            title="Cycle Playback Mode: Playthrough / Playlist Repeat / Single Track Repeat"
          >
            {repeatMode === 'PLAYTHROUGH' && <ArrowRight className="w-3.5 h-3.5" />}
            {repeatMode === 'PLAYLIST' && <Repeat className="w-3.5 h-3.5" />}
            {repeatMode === 'SINGLE' && <Repeat1 className="w-3.5 h-3.5" />}
            <span>{repeatLabel}</span>
          </button>

          {/* Player Volume */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-1 text-[#bfb5cc] hover:text-[#fef0c7] cursor-pointer"
              title={muted ? 'Unmute Player' : 'Mute Player'}
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-[#b91c1c]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#d9b873]" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              className="w-24 h-1.5 accent-[#c49a5c] cursor-pointer"
              title="Soundtrack Volume"
            />
            <span className="text-[10px] tabular-nums text-[#8e839c] w-7 text-right">
              {Math.round((muted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
