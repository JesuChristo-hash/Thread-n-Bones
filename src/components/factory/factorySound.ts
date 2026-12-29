import { ChiptuneAudio, playSound } from '../../audio/ChiptuneAudio';
import boxes from '../../data/cardArtBoxes.json';
import { DEX } from '../../utils/factory/factoryDex';
import type { Ev } from '../../utils/factory/factoryEngine';
import { getMove } from '../../utils/factory/factoryMoves';
import type { TypeId } from '../../utils/factory/factoryTypes';

/** Every creature's call: pitch from its size, voice from its type, the rest from its name. Falls when it does. */
export const playCry = (sp: string, fallen = false) => {
  try {
    if (ChiptuneAudio.sfxVolume <= 0) return;
    if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
    const ctx = ChiptuneAudio.ctx as AudioContext | null;
    if (!ctx) return;
    const out = (ChiptuneAudio.sfxBus as AudioNode | null) ?? ctx.destination;
    let h = 7;
    for (const c of sp) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pick = (n: number) => ((h = (h * 1103515245 + 12345) >>> 0) >>> 8) % n;
    const box = (boxes as Record<string, { w: number; h: number }>)[sp] ?? { w: 120, h: 120 };
    const size = Math.sqrt(box.w * box.h) / 170;
    const low = 1 - 0.5 * ((DEX[sp].bst - 300) / 320);
    const base = (150 + 420 * low * (1.25 - size)) * (fallen ? 0.72 : 1);
    const wave: OscillatorType = (['sawtooth', 'square', 'triangle'] as const)[pick(3)];
    const notes = 1 + pick(3);
    let t = ctx.currentTime + 0.01;
    for (let i = 0; i < notes; i++) {
      const len = (0.12 + pick(12) / 100) * (fallen ? 1.7 : 1);
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const depth = ctx.createGain();
      const tone = ctx.createBiquadFilter();
      const amp = ctx.createGain();
      const from = base * (0.85 + pick(50) / 100);
      osc.type = wave;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, from * (fallen ? 0.4 : 0.6 + pick(90) / 100)), t + len);
      mod.frequency.value = 18 + pick(60);
      depth.gain.value = from * (0.05 + pick(22) / 100);
      tone.type = 'lowpass';
      tone.frequency.value = from * 5 + 500;
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
      mod.connect(depth).connect(osc.frequency);
      osc.connect(tone).connect(amp).connect(out);
      osc.start(t); mod.start(t);
      osc.stop(t + len + 0.02); mod.stop(t + len + 0.02);
      t += len * 0.8;
    }
  } catch { /* no sound is no reason to stop */ }
};

const HIT: Partial<Record<TypeId, Parameters<typeof playSound>[0]>> = {
  Fire: 'cauldron_boil', Water: 'whoosh', Flying: 'whoosh', Steel: 'armor', Rock: 'stone_move', Ground: 'stone_move', Ghost: 'ritual_begin', Psychic: 'bell', Ice: 'glass_shunt', Electric: 'glass_shunt',
};
/** The sound of one thing happening */
export const playEvent = (e: Ev, sp: string) => {
  if (e.k === 'move') playSound(HIT[getMove(e.move!).type] ?? 'whoosh');
  else if (e.k === 'hit') playSound(e.crit || (e.eff ?? 1) > 1 ? 'heavy_hit' : (e.eff ?? 1) < 1 ? 'gut_punch' : 'hit');
  else if (e.k === 'in') playCry(sp);
  else if (e.k === 'faint') playCry(sp, true);
  else if (e.k === 'status' || e.k === 'drop') playSound('gut_punch');
  else if (e.k === 'heal' || e.k === 'boost') playSound('bell');
  else if (e.k === 'out') playSound('door_slam');
  else if (e.k === 'miss' || e.k === 'immune' || e.k === 'block') playSound('flip');
};
