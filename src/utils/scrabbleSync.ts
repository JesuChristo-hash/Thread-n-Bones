import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import type { ScrabbleGameState } from './scrabbleEngine';

export interface ScrabbleRoomSnapshot {
  id: string;
  state: ScrabbleGameState;
  version: number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 4): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export async function createScrabbleRoom(
  initialState: ScrabbleGameState
): Promise<{ data?: ScrabbleRoomSnapshot; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { error: 'Supabase relay is not configured (.env keys missing).' };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateRoomCode(4);
    const { data, error } = await supabase
      .from('scrabble_games')
      .insert({ id, state: initialState, version: 1 })
      .select('id, state, version')
      .single();

    if (!error && data) {
      return {
        data: {
          id: data.id as string,
          state: data.state as ScrabbleGameState,
          version: data.version as number,
        },
      };
    }

    if (error && error.code !== '23505') {
      return { error: error.message };
    }
  }

  return { error: 'Could not allocate a unique room code. Try again.' };
}

export async function fetchScrabbleRoom(
  roomCode: string
): Promise<{ data?: ScrabbleRoomSnapshot; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { error: 'Supabase relay is not configured.' };
  }

  const clean = roomCode.trim().toUpperCase();
  const { data, error } = await supabase
    .from('scrabble_games')
    .select('id, state, version')
    .eq('id', clean)
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return { error: `Room "${clean}" not found.` };

  return {
    data: {
      id: data.id as string,
      state: data.state as ScrabbleGameState,
      version: data.version as number,
    },
  };
}

export async function commitScrabbleState(
  roomCode: string,
  nextState: ScrabbleGameState,
  expectedVersion: number
): Promise<{ data?: ScrabbleRoomSnapshot; conflict?: boolean; error?: string }> {
  if (!supabase || !isSupabaseConfigured) {
    return { error: 'Supabase relay is not configured.' };
  }

  const clean = roomCode.trim().toUpperCase();
  const { data, error } = await supabase
    .from('scrabble_games')
    .update({
      state: nextState,
      version: expectedVersion + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('id', clean)
    .eq('version', expectedVersion)
    .select('id, state, version')
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return { conflict: true };

  return {
    data: {
      id: data.id as string,
      state: data.state as ScrabbleGameState,
      version: data.version as number,
    },
  };
}

export function subscribeScrabbleRoom(
  roomCode: string,
  onUpdate: (snapshot: ScrabbleRoomSnapshot) => void
): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};

  const clean = roomCode.trim().toUpperCase();
  const channel: RealtimeChannel = supabase
    .channel(`scrabble-db:${clean}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'scrabble_games',
        filter: `id=eq.${clean}`,
      },
      (payload) => {
        const row = payload.new as { id?: string; state?: ScrabbleGameState; version?: number };
        if (row?.id && row?.state && typeof row.version === 'number') {
          onUpdate({ id: row.id, state: row.state, version: row.version });
        }
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}