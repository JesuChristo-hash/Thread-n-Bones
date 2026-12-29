import React from 'react';
import type { BackId, FeltId } from '../../utils/parlor/parlorProgress';

/** Felts and card backs a player has earned. Looks only: each player sees their own. */
export const FELTS: Record<FeltId, { name: string; swatch: string; cloth: [string, string, string]; room: string }> = {
  crimson: { name: 'Crimson', swatch: '#7a1a1f', cloth: ['rgba(118,18,24,0.62)', 'rgba(44,8,10,0.88)', 'rgba(14,3,4,0.97)'], room: 'rgba(135,28,24,0.34)' },
  moss: { name: 'Moss', swatch: '#2c5a38', cloth: ['rgba(34,86,50,0.7)', 'rgba(11,34,20,0.9)', 'rgba(3,11,6,0.97)'], room: 'rgba(38,84,48,0.3)' },
  midnight: { name: 'Midnight', swatch: '#2a417c', cloth: ['rgba(32,52,112,0.7)', 'rgba(11,18,46,0.91)', 'rgba(3,5,15,0.97)'], room: 'rgba(38,56,120,0.3)' },
  ash: { name: 'Ash', swatch: '#6b6660', cloth: ['rgba(96,90,84,0.62)', 'rgba(36,33,32,0.9)', 'rgba(10,9,9,0.97)'], room: 'rgba(96,88,80,0.24)' },
  gilt: { name: 'Gilt', swatch: '#a37a2c', cloth: ['rgba(136,96,30,0.66)', 'rgba(52,34,10,0.9)', 'rgba(15,9,3,0.97)'], room: 'rgba(150,104,34,0.3)' },
};

export const BACKS: Record<BackId, { name: string; swatch: string; top: string; bottom: string; edge: string; emblem?: string }> = {
  blood: { name: 'Blood', swatch: '#4a1014', top: 'rgba(48,11,14,0.92)', bottom: 'rgba(16,5,6,0.97)', edge: '#a8824c' },
  bone: { name: 'Bone', swatch: '#c9b892', top: 'rgba(206,190,156,0.95)', bottom: 'rgba(140,120,88,0.97)', edge: '#5e442c', emblem: 'brightness(0.32) saturate(0.6)' },
  ink: { name: 'Ink', swatch: '#1b2c5c', top: 'rgba(20,32,72,0.93)', bottom: 'rgba(6,10,26,0.97)', edge: '#8fa4d8', emblem: 'hue-rotate(218deg) brightness(1.5)' },
  gilt: { name: 'Gilt', swatch: '#8a6420', top: 'rgba(110,76,20,0.94)', bottom: 'rgba(36,22,6,0.97)', edge: '#f0cf82', emblem: 'hue-rotate(42deg) brightness(1.9)' },
};

export interface Look {
  felt: FeltId;
  back: BackId;
}

export const LookContext = React.createContext<Look>({ felt: 'crimson', back: 'blood' });
