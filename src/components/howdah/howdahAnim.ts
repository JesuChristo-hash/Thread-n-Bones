/**
 * Howdah: pure visual choreographer keyed off Fight state diffs (never mutates Fight or RNG).
 * Manages parallax scroll, hitstop, micro-shake, hit flashes, scab-shatter bone chips,
 * staggered floating-number lanes, collapse ramp, and future weather/hazard hooks.
 */
import { getRoom } from '../../utils/howdah/howdahEngine';
import type { Fight } from '../../utils/howdah/howdahEngine';
import { WEAPONS } from '../../utils/howdah/howdahDefs';
import type { Side, WeaponId } from '../../utils/howdah/howdahDefs';
import { MINERAL, PX_W, hash2 } from './howdahPixel';
import { PX_GROUND, pxMid } from './howdahRigs';

export type WeatherKind = 'ash_clear' | 'cinder_squall' | 'spore_drift' | 'blood_eclipse';

export interface WeatherSpec {
  kind: WeatherKind;
  intensity: number;
  windX: number;
}

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
  color: string;
  size: 1 | 2;
  kind: 'pixel' | 'scab_chip';
}

export interface CollapseState {
  side: Side | null;
  progress: number;
  dustTimer: number;
}

interface LaneEntry {
  lane: number;
  born: number;
}

export const COLLAPSE_DURATION = 1.0;

/**
 * Pure animation state machine owned per screen (or defaulted per fight inside howdahDraw).
 * Exposes read-only fields consumed by the renderer and trigger hooks for HowdahScreen.
 */
export class HowdahAnim {
  scrollDist = 0;
  groundStopped = false;
  hitstop = 0;
  shake = 0;
  weather: WeatherSpec = { kind: 'ash_clear', intensity: 0.35, windX: 1 };
  collapse: CollapseState = { side: null, progress: 0, dustTimer: 0 };
  particles: FxParticle[] = [];

  private lastNow = -1;
  private seenFxIds = new Set<number>();
  private seenShotIds = new Set<number>();
  private labelOffsets = new Map<number, { dx: number; dy: number }>();
  private roomLanes = new Map<string, LaneEntry>();
  private hitFlash: Record<Side, number> = { you: 0, foe: 0 };
  private scabShake: Record<Side, number> = { you: 0, foe: 0 };
  private recoil: Record<Side, number> = { you: 0, foe: 0 };
  private muzzleFlash: Record<Side, { t: number; weapon: WeaponId } | null> = { you: null, foe: null };
  private scabRipple: Record<Side, { t: number; y: number } | null> = { you: null, foe: null };

  reset(s?: Fight) {
    this.hitstop = 0;
    this.shake = 0;
    this.collapse = { side: null, progress: 0, dustTimer: 0 };
    this.particles = [];
    this.lastNow = -1;
    this.seenFxIds.clear();
    this.seenShotIds.clear();
    this.labelOffsets.clear();
    this.roomLanes.clear();
    this.hitFlash = { you: 0, foe: 0 };
    this.scabShake = { you: 0, foe: 0 };
    this.recoil = { you: 0, foe: 0 };
    this.muzzleFlash = { you: null, foe: null };
    this.scabRipple = { you: null, foe: null };
    if (s) {
      for (const f of s.fx) this.seenFxIds.add(f.id);
      for (const sh of s.shots) this.seenShotIds.add(sh.id);
    }
  }

  setWeather(kind: WeatherKind, intensity = 0.5, windX = 1) {
    this.weather = { kind, intensity: Math.max(0, Math.min(1, intensity)), windX };
  }

  requestHitstop(seconds: number) {
    this.hitstop = Math.max(this.hitstop, seconds);
  }

  triggerShake(amount: number) {
    this.shake = Math.max(this.shake, Math.min(1, amount));
  }

  getHitFlash(side: Side): number {
    return this.hitFlash[side];
  }

  getScabShake(side: Side): number {
    return this.scabShake[side];
  }

  getRecoil(side: Side): number {
    return this.recoil[side];
  }

  getMuzzleFlash(side: Side): { t: number; weapon: WeaponId } | null {
    return this.muzzleFlash[side];
  }

  getScabRipple(side: Side): { t: number; y: number } | null {
    return this.scabRipple[side];
  }

  getLabelOffset(fxId: number): { dx: number; dy: number } {
    return this.labelOffsets.get(fxId) ?? { dx: 0, dy: 0 };
  }

  getShakeOffset(now: number): { x: number; y: number } {
    if (this.shake <= 0.01) return { x: 0, y: 0 };
    const amp = this.shake * 4;
    return {
      x: Math.round(Math.sin(now * 92) * amp),
      y: Math.round(Math.cos(now * 117) * amp * 0.65),
    };
  }

  private assignLane(side: Side, room: string, id: number, now: number) {
    const key = `${side}:${room}`;
    const prev = this.roomLanes.get(key);
    const lane = prev && now - prev.born < 1.15 ? (prev.lane + 1) % 3 : 0;
    this.roomLanes.set(key, { lane, born: now });
    // Spread up to 3 rapid hits horizontally & vertically in hi-res coordinates
    this.labelOffsets.set(id, { dx: (lane - 1) * 20, dy: -lane * 15 });
  }

  private spawnBurst(x: number, y: number, fxId: number, kind: Fight['fx'][number]['kind']) {
    if (kind === 'scab') {
      const count = 7;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + hash2(fxId, i, 3) * 0.5;
        const spd = 22 + hash2(fxId, i, 11) * 28;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 14,
          gravity: 82,
          age: 0,
          life: 0.52 + hash2(fxId, i, 17) * 0.18,
          color: MINERAL.boneLight,
          size: 2,
          kind: 'scab_chip',
        });
      }
      return;
    }

    const count = kind === 'heavy' ? 10 : kind === 'ticks' ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash2(fxId, i, 23) * 0.45;
      const spd = (kind === 'heavy' ? 26 : 16) + hash2(fxId, i, 29) * 24;
      const color =
        kind === 'ticks'
          ? i % 2 === 0 ? MINERAL.tickBright : MINERAL.tickMid
          : i % 3 === 0 ? MINERAL.goldSpec : MINERAL.bloodBright;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        gravity: 68,
        age: 0,
        life: 0.36 + hash2(fxId, i, 37) * 0.18,
        color,
        size: kind === 'heavy' && i % 2 === 0 ? 2 : 1,
        kind: 'pixel',
      });
    }
  }

  tick(s: Fight, now: number, still: boolean) {
    const dt = this.lastNow >= 0 ? Math.max(0, Math.min(0.1, now - this.lastNow)) : 0;
    this.lastNow = now;

    // Track new Fight FX entries for staggered labels, bursts, flashes & shudders
    for (const f of s.fx) {
      if (this.seenFxIds.has(f.id)) continue;
      this.seenFxIds.add(f.id);
      if (f.text) this.assignLane(f.side, f.room, f.id, now);
      if (still) continue;
      if (f.kind === 'hit' || f.kind === 'heavy' || f.kind === 'scab' || f.kind === 'ticks') {
        const room = getRoom(s[f.side], f.room);
        const m = pxMid(f.side, room);
        const burstX = f.kind === 'scab' ? (f.side === 'you' ? 324 : 386) : m.x;
        this.spawnBurst(burstX, m.y, f.id, f.kind);
        if (f.kind === 'heavy') {
          this.hitFlash[f.side] = 0.08;
          this.triggerShake(0.68);
        } else if (f.kind === 'scab') {
          this.scabShake[f.side] = 1;
          this.scabRipple[f.side] = { t: 1, y: m.y };
          this.triggerShake(0.24);
        } else if (f.kind === 'hit') {
          this.triggerShake(0.22);
        }
      } else if (f.kind === 'feed') {
        this.triggerShake(0.85);
      }
    }

    // Track newly fired shots for beast recoil, muzzle flash, and directional maw sparks
    for (const sh of s.shots) {
      if (this.seenShotIds.has(sh.id)) continue;
      this.seenShotIds.add(sh.id);
      if (still) continue;
      this.recoil[sh.from] = 1;
      this.muzzleFlash[sh.from] = { t: 1, weapon: sh.weapon };
      const f = sh.from === 'you' ? 1 : -1;
      const mawMid = pxMid(sh.from, getRoom(s[sh.from], 'maw'));
      const def = WEAPONS[sh.weapon];
      const sparkCol = def.ticks
        ? MINERAL.tickBright
        : def.rot
          ? MINERAL.rotBright
          : def.pierce
            ? MINERAL.bloodFlare
            : MINERAL.goldSpec;
      for (let i = 0; i < 4; i++) {
        const ang = (hash2(sh.id, i, 53) - 0.5) * 0.9;
        const spd = 34 + hash2(sh.id, i, 59) * 32;
        this.particles.push({
          x: mawMid.x + f * 12,
          y: mawMid.y,
          vx: Math.cos(ang) * spd * f,
          vy: Math.sin(ang) * spd - 8,
          gravity: 54,
          age: 0,
          life: 0.22 + hash2(sh.id, i, 61) * 0.12,
          color: i === 0 ? MINERAL.boneSpec : sparkCol,
          size: i === 0 ? 2 : 1,
          kind: 'pixel',
        });
      }
    }

    // Prune stale FX tracking caches
    if (this.seenFxIds.size > 96) {
      const liveIds = new Set(s.fx.map((f) => f.id));
      for (const id of this.seenFxIds) {
        if (!liveIds.has(id)) {
          this.seenFxIds.delete(id);
          this.labelOffsets.delete(id);
        }
      }
    }
    if (this.seenShotIds.size > 96) {
      const liveShots = new Set(s.shots.map((sh) => sh.id));
      for (const id of this.seenShotIds) {
        if (!liveShots.has(id)) this.seenShotIds.delete(id);
      }
    }

    if (still || dt <= 0) return;

    // Parallax scroll follows Mother Tallow's powered legs (and stops on collapse!)
    const legPulse = s.outcome ? 0 : getRoom(s.you, 'legs').pulse;
    this.groundStopped = legPulse === 0;
    const speed = legPulse > 0 ? 12 + legPulse * 4.5 : 0;
    this.scrollDist = (this.scrollDist + dt * speed) % PX_W;

    // Decay transient choreography timers
    this.shake = Math.max(0, this.shake - dt * 4.2);
    this.hitstop = Math.max(0, this.hitstop - dt);
    this.hitFlash.you = Math.max(0, this.hitFlash.you - dt);
    this.hitFlash.foe = Math.max(0, this.hitFlash.foe - dt);
    this.scabShake.you = Math.max(0, this.scabShake.you - dt * 6);
    this.scabShake.foe = Math.max(0, this.scabShake.foe - dt * 6);
    this.recoil.you = Math.max(0, this.recoil.you - dt * 6.5);
    this.recoil.foe = Math.max(0, this.recoil.foe - dt * 6.5);
    for (const side of ['you', 'foe'] as const) {
      const mf = this.muzzleFlash[side];
      if (mf) {
        mf.t -= dt * 7.5;
        if (mf.t <= 0) this.muzzleFlash[side] = null;
      }
      const sr = this.scabRipple[side];
      if (sr) {
        sr.t -= dt * 3.8;
        if (sr.t <= 0) this.scabRipple[side] = null;
      }
    }

    // Advance death/victory collapse sequence once Fight concludes
    if (s.outcome) {
      const falling: Side = s.outcome === 'won' ? 'foe' : 'you';
      this.collapse.side = falling;
      this.collapse.progress = Math.min(1, this.collapse.progress + dt / COLLAPSE_DURATION);
      this.collapse.dustTimer += dt;
      if (this.collapse.progress < 0.95 && this.collapse.dustTimer > 0.055) {
        this.collapse.dustTimer = 0;
        const baseX = falling === 'you' ? 128 : 512;
        const spread = (hash2(Math.floor(now * 60), this.particles.length, 41) - 0.5) * 140;
        this.particles.push({
          x: baseX + spread,
          y: PX_GROUND - 2,
          vx: (hash2(Math.floor(now * 60), this.particles.length, 43) - 0.5) * 14,
          vy: -8 - hash2(Math.floor(now * 60), this.particles.length, 47) * 14,
          gravity: -4,
          age: 0,
          life: 0.7,
          color: this.particles.length % 2 === 0 ? MINERAL.umberLight : MINERAL.boneMid,
          size: 2,
          kind: 'pixel',
        });
      }
    }

    // Advance active debris particles
    if (this.particles.length) {
      const keep: FxParticle[] = [];
      for (const p of this.particles) {
        p.age += dt;
        if (p.age >= p.life) continue;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > PX_GROUND + 1 && p.gravity > 0) {
          p.y = PX_GROUND + 1;
          p.vy *= -0.25;
          p.vx *= 0.6;
        }
        keep.push(p);
      }
      this.particles = keep;
    }
  }
}
