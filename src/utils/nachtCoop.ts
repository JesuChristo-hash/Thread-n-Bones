import type { NachtMapId } from '../data/dungeonLayouts';

export const NACHT_COOP_MAX_PLAYERS = 4;

export const NACHT_COOP_COLORS = [
  '#38bdf8', // P1 Cyan
  '#f59e0b', // P2 Amber
  '#a78bfa', // P3 Violet
  '#34d399', // P4 Emerald
] as const;

export interface NachtCoopPlayer {
  id: string;
  name: string;
  slot: number;
  color: string;
  isHost: boolean;
  ready: boolean;
  joinedAt: number;
}

export interface NachtCoopConfig {
  mode: 'SOLO' | 'COOP';
  roomCode: string;
  playerId: string;
  playerName: string;
  slot: number;
  isHost: boolean;
  roster: NachtCoopPlayer[];
  mapId?: NachtMapId;
}

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateNachtRoomCode(len = 4): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

export function createNachtPlayerId(): string {
  return 'op_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function getNachtChannelName(roomCode: string): string {
  return 'nacht-coop:' + roomCode.trim().toUpperCase();
}

export function loadSavedCallsign(): string {
  try {
    const raw = localStorage.getItem('tnb_nacht_callsign');
    if (raw && raw.trim()) return raw.trim().slice(0, 14);
  } catch {}
  return 'OPERATIVE';
}

export interface NachtCoopPlayerStatePacket {
  id: string;
  name: string;
  slot: number;
  color: string;
  x: number;
  y: number;
  angle: number;
  weaponId: string;
  hp: number;
  maxHp: number;
  firing: boolean;
  downed: boolean;
  dead?: boolean;
}

export interface NachtCoopEnemySnap {
  id: string;
  kind: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: string;
  flinch: number;
  hoverOffset: number;
  telegraphCharge: number;
  attackMode?: string;
}

export interface NachtCoopWorldSnap {
  round: number;
  wavePhase: 'INTRO' | 'ACTIVE' | 'INTERMISSION' | 'GAME_OVER';
  phaseTimer: number;
  isHoundWave: boolean;
  remainingToSpawn: number;
  totalInRound: number;
  bannerText: string;
  bannerSub: string;
  bannerTimer: number;
  bannerTone: 'NORMAL' | 'HOUND' | 'CLEAR';
  doublePointsTimer: number;
  instaKillTimer: number;
  nukeFlashTimer: number;
  radioOn: boolean;
  barriers: Array<{ id: string; planks: number }>;
  doors: Array<{ id: string; unlocked: boolean }>;
  unlockedZones: Record<'SPAWN' | 'HELP_ROOM' | 'UPSTAIRS', boolean>;
  mysteryBox: {
    phase: 'IDLE' | 'ROLLING' | 'READY' | 'COOLDOWN';
    timer: number;
    displayWeapon: string | null;
    resultWeapon: string | null;
  };
  drops: Array<{
    id: string;
    kind: string;
    x: number;
    y: number;
    life: number;
    bobPhase: number;
  }>;
  enemies: NachtCoopEnemySnap[];
}

export type NachtCoopClientIntent =
  | { type: 'HIT_ENEMY'; enemyId: string; damage: number; headshot: boolean; senderId: string }
  | { type: 'REPAIR_BARRIER'; barrierIdx: number; senderId: string }
  | { type: 'BUY_DOOR'; doorId: string; senderId: string; senderName: string }
  | { type: 'ROLL_BOX'; senderId: string; senderName: string }
  | { type: 'CLAIM_BOX'; senderId: string }
  | { type: 'TOGGLE_RADIO'; senderId: string }
  | { type: 'PICKUP_DROP'; dropId: string; senderId: string; senderName: string };

export type NachtCoopHostEvent =
  | { type: 'ROUND_START'; round: number; isHoundWave: boolean }
  | { type: 'ROUND_END' }
  | { type: 'POWER_UP'; kind: string; byName?: string }
  | { type: 'DOOR_OPENED'; doorId: string; label: string; byName?: string }
  | { type: 'PLAYER_HIT'; targetId: string; damage: number; fromX: number; fromY: number };

export function saveCallsign(name: string): void {
  try {
    localStorage.setItem('tnb_nacht_callsign', name.trim().slice(0, 14) || 'OPERATIVE');
  } catch {}
}
