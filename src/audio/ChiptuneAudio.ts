// Procedural Web Audio API Engine for Sacrificial Scales
// Architecture: Dark-Ambient Analog Tape / Haunted Music Box + Dry Tabletop Foley

export interface TrackInstance {
  name: string;
  bus: GainNode;
  nodes: (AudioNode & { stop?: (when?: number) => void })[];
  timers: (ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>)[];
  cleanup: () => void;
}

export interface ChiptuneAudioType {
  [key: string]: any;
  ctx: AudioContext | null;
  currentTrack: string | null;
  activeInstance: TrackInstance | null;
  init: () => void;
  transitionTo: (trackName: string, startFn: (inst: TrackInstance) => void, fadeTime?: number) => void;
  stop: (fadeTime?: number) => void;
  stopAll?: (fadeTime?: number) => void;
  playSynthPiano: (freqs: number[], bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playStrings: (chordFreqs: number[], bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playPluck: (freq: number, bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playMusicBox: (freq: number, bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playImpact: (pitch: number, bus: AudioNode, decay?: number, gainLevel?: number, when?: number) => void;
  playSwell: (freq: number, dest: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playOrgan: (freqs: number[], bus: AudioNode, duration?: number, gainLevel?: number, when?: number, cutoff?: number) => void;
  playBoneClick: (dest: AudioNode, gainLevel?: number, when?: number, centerFreq?: number) => void;
  playBell: (freq: number, bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playFleshGroan: (startFreq: number, endFreq: number, bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playFlute: (freq: number, bus: AudioNode, duration?: number, gainLevel?: number, when?: number) => void;
  playConcreteStep?: (pitchRatio?: number) => void;
  playStructuralShift?: (pan?: number, intensity?: number) => void;
  playBulkheadClunk?: () => void;
  playBulkheadUnseal?: () => void;
  playSecurityAlarm?: (mode: 'YELLOW' | 'RED' | 'GREEN') => void;
  playArcLanceFire?: (pitchMul?: number, gainMul?: number, highpassHz?: number) => void;
  playArcLanceDryFire?: (pitchMul?: number) => void;
  playArcLanceRecharge?: (pip?: number, maxPip?: number) => void;
  playArcLanceOverheat?: (pitchMul?: number, gainMul?: number) => void;
  playArcLanceVent?: (pitchMul?: number, gainMul?: number) => void;
  playArcLanceCoolComplete?: (pitchMul?: number) => void;
  playPistolFire?: () => void;
  playPistolReload?: () => void;
  playPistolOverheat?: () => void;
  playVoltStrikerFire?: () => void;
  playRailMagnumFire?: () => void;
  playDefragmenterFire?: () => void;
  playEdisonGunFire?: () => void;
  playEnemyHit?: (killed?: boolean) => void;
  playHeadshotHit?: (killed?: boolean) => void;
  playCyborgAttack?: (kind?: 'CYBORG_WALKER' | 'CYBORG_HOUND' | 'CYBORG_HEAVY') => void;
  playNachtRoundStart?: (round?: number, isHoundWave?: boolean) => void;
  playNachtRoundEnd?: () => void;
  playNachtGameOver?: () => void;
  playNachtPurchase?: () => void;
  playNachtDenied?: () => void;
  playMysteryBoxJingle?: () => void;
  playNachtPowerUp?: (kind?: 'MAX_AMMO' | 'INSTA_KILL' | 'DOUBLE_POINTS' | 'NUKE' | 'CARPENTER') => void;
  playNachtNuke?: () => void;
  playNachtPerkJingle?: (perkId?: 'VITAL_CORE' | 'SERVO_LOADER' | 'OVERDRIVE_AMP') => void;
  playPackAPunch?: (phase?: 'START' | 'READY' | 'CLAIM') => void;
  playPackAPunchShotLayer?: () => void;
  playCyborgAmbientGroan?: () => void;
  playNachtRadioToggle?: (on?: boolean) => void;
  playPlayerHurt?: () => void;
  playWeaponEquip?: () => void;
  playWeaponSwitch?: (pitchMul?: number) => void;
  playShieldRechargeStart?: () => void;
  playShieldFull?: () => void;
  playShieldLow?: () => void;
  playEnemyTelegraph?: (kind?: 'SPECIMEN' | 'CONSTRUCT') => void;
  playEnemyFire?: (kind?: 'SPECIMEN' | 'CONSTRUCT') => void;
  playStalkerStep?: (pan?: number, proximity?: number) => void;
  playStalkerStare?: (intensity?: number) => void;
  playTerminalBeep?: (variant?: 'open' | 'scroll' | 'close') => void;
  playSurveyorHum?: (pan?: number, proximity?: number) => void;
  playDirectiveCarrier?: (depth?: number) => void;
  playAmbient: (fadeTime?: number) => void;
  playCabin: (fadeTime?: number, act?: number) => void;
  playParlor: (fadeTime?: number) => void;
  playDungeon: (fadeTime?: number) => void;
  playDungeonPostBoss: (fadeTime?: number) => void;
  playDungeonSecret: (fadeTime?: number) => void;
  playNachtBunker?: (fadeTime?: number) => void;
  playNachtRadio?: (fadeTime?: number) => void;
  playVelvetTide?: (fadeTime?: number) => void;
  playArena: (fadeTime?: number) => void;
  playArenaBout: (fadeTime?: number) => void;
  playBattle: (fadeTime?: number) => void;
  playBoss: (fadeTime?: number) => void;
  playTheWeaver: (fadeTime?: number) => void;
  playTheZealot: (fadeTime?: number) => void;
  playTheBegotten: (fadeTime?: number) => void;
  playFinalBoss: (fadeTime?: number) => void;
  playFinalBossPhase3: (fadeTime?: number) => void;
  playMenu: (fadeTime?: number) => void;
  playTitle: (fadeTime?: number) => void;
  playGameOver: (fadeTime?: number) => void;
  playVictory: (fadeTime?: number) => void;
}

const MUSIC_VOL_KEY = 'sacrificial_scales_music_vol';
const SFX_VOL_KEY = 'sacrificial_scales_sfx_vol';
const MUSIC_HEADROOM = 0.55;
const SFX_HEADROOM = 0.48;
const SCENE_HEADROOM = 0.8;

let arcLanceBuf: AudioBuffer | null = null;
let arcLanceLoading = false;
let arcLanceOverheatBuf: AudioBuffer | null = null;
let arcLanceOverheatLoading = false;
let arcLanceCooldownBuf: AudioBuffer | null = null;
let arcLanceCooldownLoading = false;
function ensureArcLanceSample(ctx: AudioContext) {
  if (!arcLanceBuf && !arcLanceLoading) {
    arcLanceLoading = true;
    fetch('/assets/audio/arc_lance_fire.ogg')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        arcLanceBuf = buf;
      })
      .catch(() => {
        arcLanceLoading = false;
      });
  }
  if (!arcLanceOverheatBuf && !arcLanceOverheatLoading) {
    arcLanceOverheatLoading = true;
    fetch('/assets/audio/overheat.ogg')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        arcLanceOverheatBuf = buf;
      })
      .catch(() => {
        arcLanceOverheatLoading = false;
      });
  }
  if (!arcLanceCooldownBuf && !arcLanceCooldownLoading) {
    arcLanceCooldownLoading = true;
    fetch('/assets/audio/cooldown.ogg')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        arcLanceCooldownBuf = buf;
      })
      .catch(() => {
        arcLanceCooldownLoading = false;
      });
  }
}
const readSavedVol = (key: string, fallback: number): number => {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : fallback;
  } catch {
    return fallback;
  }
};

export const ChiptuneAudio: any = {
  ctx: null as AudioContext | null,
  currentTrack: null as string | null,
  activeInstance: null as TrackInstance | null,
  musicVolume: readSavedVol(MUSIC_VOL_KEY, 0.3),
  sfxVolume: readSavedVol(SFX_VOL_KEY, 0.5),
  musicGain: null as GainNode | null,
  musicToneFilter: null as BiquadFilterNode | null,
  musicDuckFilter: null as BiquadFilterNode | null,
  musicDuckGain: null as GainNode | null,
  isOverlayDucked: false,
  musicCompressor: null as DynamicsCompressorNode | null,
  reverbNode: null as ConvolverNode | null,
  reverbWetGain: null as GainNode | null,
  sfxBus: null as GainNode | null,
  sfxMasterGain: null as GainNode | null,
  noiseBuffer: null as AudioBuffer | null,
  whiteNoiseBuffer: null as AudioBuffer | null,
  liveInstances: new Set<TrackInstance>(),
  sampleMusicGain: null as GainNode | null,
  sampleBuffers: new Map<string, AudioBuffer>(),
  sampleFetches: new Map<string, Promise<AudioBuffer | null>>(), 

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && !this.musicGain) {
        const now = this.ctx.currentTime;
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicVolume * MUSIC_HEADROOM;
        this.musicGain.gain.setValueAtTime(this.musicVolume * MUSIC_HEADROOM, now);

        // Warm analog tape roll-off so upper partials never get piercing or brittle
        const tone = this.ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.setValueAtTime(4600, now);
        tone.Q.setValueAtTime(0.6, now);

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-18, now);
        comp.knee.setValueAtTime(14, now);
        comp.ratio.setValueAtTime(3.8, now);
        comp.attack.setValueAtTime(0.006, now);
        comp.release.setValueAtTime(0.22, now);

        // Shared dark-hall stereo convolution reverb for music space
        const reverb = this.ctx.createConvolver();
        reverb.buffer = this.buildDarkHallImpulse(2.6);
        const reverbWet = this.ctx.createGain();
        reverbWet.gain.setValueAtTime(0.36, now);

        const duckFilter = this.ctx.createBiquadFilter();
        duckFilter.type = 'lowpass';
        duckFilter.frequency.setValueAtTime(this.isOverlayDucked ? 900 : 22000, now);
        duckFilter.Q.setValueAtTime(0.65, now);

        const duckGain = this.ctx.createGain();
        duckGain.gain.value = 1.0;
        duckGain.gain.setValueAtTime(1.0, now);

        duckFilter.connect(duckGain);
        duckGain.connect(this.ctx.destination);
        this.musicDuckFilter = duckFilter;
        this.musicDuckGain = duckGain;

        this.musicGain.connect(tone);
        tone.connect(comp);
        tone.connect(reverb);
        reverb.connect(reverbWet);
        reverbWet.connect(comp);
        comp.connect(duckFilter);

        this.musicToneFilter = tone;
        this.musicCompressor = comp;
        this.reverbNode = reverb;
        this.reverbWetGain = reverbWet;
      }
      if (this.ctx && !this.sampleMusicGain) {
        const now = this.ctx.currentTime;
        const sampleBus = this.ctx.createGain();
        sampleBus.gain.value = this.musicVolume * MUSIC_HEADROOM;
        sampleBus.gain.setValueAtTime(this.musicVolume * MUSIC_HEADROOM, now);
        sampleBus.connect(this.musicDuckFilter || this.ctx.destination);
        this.sampleMusicGain = sampleBus;
        // Only the map theme up front; every other track fetches itself when first played
        void this.loadSampleBuffer('assets/audio/map_theme.ogg');
      }
      if (this.ctx && !this.sfxBus) {
        const now = this.ctx.currentTime;
        const sfxIn = this.ctx.createGain();
        sfxIn.gain.setValueAtTime(0.68, now);

        // Clear sub-95Hz rumble that triggers OS/driver AGC without thinning wood knock
        const sfxHp = this.ctx.createBiquadFilter();
        sfxHp.type = 'highpass';
        sfxHp.frequency.setValueAtTime(95, now);
        sfxHp.Q.setValueAtTime(0.7, now);

        // Strictly bounded soft-clipper (<= 0.885 peak) — no compressor auto-makeup gain
        const shaper = this.ctx.createWaveShaper();
        const curve = new Float32Array(1024);
        for (let i = 0; i < 1024; i++) {
          const x = (i * 2) / 1024 - 1;
          curve[i] = Math.tanh(x * 1.4);
        }
        shaper.curve = curve;
        shaper.oversample = '2x';

        const sfxOut = this.ctx.createGain();
        const outGain = this.sfxVolume * SFX_HEADROOM;
        sfxOut.gain.value = outGain;
        sfxOut.gain.setValueAtTime(outGain, now);

        sfxIn.connect(sfxHp);
        sfxHp.connect(shaper);
        shaper.connect(sfxOut);
        sfxOut.connect(this.ctx.destination);
        this.sfxBus = sfxIn;
        this.sfxMasterGain = sfxOut;
        ensureArcLanceSample(this.ctx);
      }
      if (this.ctx && !this.noiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.14 * white) / 1.14;
          data[i] = Math.max(-1, Math.min(1, last * 2.6));
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx && !this.whiteNoiseBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.whiteNoiseBuffer = buf;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch {}
  },

  buildDarkHallImpulse(seconds = 2.6): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * seconds);
    const impulse = ctx.createBuffer(2, length, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const decay = Math.pow(1 - t, 3.1);
        const raw = (Math.random() * 2 - 1) * decay;
        // 1-pole low-pass inside IR so reverb tail stays dark and velvety
        lp = lp + 0.16 * (raw - lp);
        data[i] = lp * 1.8;
      }
    }
    return impulse;
  },

  setMusicVolume(val: number) {
    const clamped = Math.max(0, Math.min(1, val));
    this.musicVolume = clamped;
    try { window.localStorage.setItem(MUSIC_VOL_KEY, String(clamped)); } catch {}
    this.init();
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.value = clamped * MUSIC_HEADROOM;
      this.musicGain.gain.setValueAtTime(clamped * MUSIC_HEADROOM, this.ctx.currentTime);
    }
    if (this.ctx && this.sampleMusicGain) {
      this.sampleMusicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.sampleMusicGain.gain.value = clamped * MUSIC_HEADROOM;
      this.sampleMusicGain.gain.setValueAtTime(clamped * MUSIC_HEADROOM, this.ctx.currentTime);
    }
  },

  setSfxVolume(val: number) {
    const clamped = Math.max(0, Math.min(1, val));
    this.sfxVolume = clamped;
    try { window.localStorage.setItem(SFX_VOL_KEY, String(clamped)); } catch {}
    if (this.ctx && this.sfxMasterGain) {
      this.sfxMasterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.sfxMasterGain.gain.value = clamped * SFX_HEADROOM;
      this.sfxMasterGain.gain.setValueAtTime(clamped * SFX_HEADROOM, this.ctx.currentTime);
    }
  },

  playSfxPreview() {
    playSound('bone');
  },

  setOverlayDuck(ducked: boolean) {
    this.isOverlayDucked = ducked;
    if (!this.ctx || !this.musicDuckFilter) return;
    const now = this.ctx.currentTime;
    const targetHz = ducked ? 900 : 22000;
    const freq = this.musicDuckFilter.frequency;
    try {
      freq.cancelScheduledValues(now);
      freq.setValueAtTime(Math.max(120, freq.value || (ducked ? 22000 : 900)), now);
      freq.exponentialRampToValueAtTime(targetHz, now + (ducked ? 0.16 : 0.22));
    } catch {
      freq.setValueAtTime(targetHz, now);
    }
  },

  duckMusic(targetGain = 0.62, releaseSec = 0.2) {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const g = this.musicDuckGain.gain;
    const clampedTarget = Math.max(0.25, Math.min(1.0, targetGain));
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.25, g.value || 1.0), now);
      g.linearRampToValueAtTime(clampedTarget, now + 0.014);
      g.exponentialRampToValueAtTime(1.0, now + 0.014 + Math.max(0.08, releaseSec));
    } catch {
      g.setValueAtTime(1.0, now);
    }
  },

  /** For a scene with a sound of its own: the music sinks away, and comes back slowly */
  hushMusic(hushed: boolean) {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    const g = this.musicDuckGain.gain;
    const from = g.value;
    g.cancelScheduledValues(now);
    g.setValueAtTime(from, now);
    g.linearRampToValueAtTime(hushed ? 0 : 1, now + (hushed ? 0.5 : 2.2));
  },

  /** Plays a scene's sound, mixed beforehand, from `offset` seconds in. It has its own way out, since the effects' one takes the low end off. Returns a hand to stop it. */
  playScene(sound: AudioBuffer, offset = 0, level = 1): (() => void) | null {
    if (!this.ctx || this.sfxVolume <= 0.001 || offset >= sound.duration) return null;
    const ctx: AudioContext = this.ctx;
    const out = ctx.createGain();
    out.gain.value = this.sfxVolume * SCENE_HEADROOM * level;
    out.connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = sound;
    source.connect(out);
    source.start(0, Math.max(0, offset));
    source.onended = () => out.disconnect();
    return () => {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      source.stop(ctx.currentTime + 0.4);
    };
  },

  /** Keeps a sound going round under a screen (the map's weather), at the effects' volume. `follow` takes a changed volume over; `stop` lets it die away. */
  playBed(sound: AudioBuffer, level = 1): { follow: () => void; stop: () => void } | null {
    if (!this.ctx) return null;
    const ctx: AudioContext = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = sound;
    source.loop = true;
    source.connect(out);
    source.start();
    source.onended = () => out.disconnect();
    let heard = -1;
    const follow = () => {
      if (heard === this.sfxVolume) return;
      heard = this.sfxVolume;
      out.gain.setTargetAtTime(heard * SCENE_HEADROOM * level, ctx.currentTime, 0.4);
    };
    follow();
    return {
      follow,
      stop: () => {
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        source.stop(ctx.currentTime + 1);
      },
    };
  },

  playWoodTick(pitchRatio = 1) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const clampedPitch = Math.max(0.7, Math.min(1.55, pitchRatio));

    // Short resonant tabletop wood tap
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = 520 * clampedPitch;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.032);

    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1150 * clampedPitch, now);
    filt.Q.setValueAtTime(2.4, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.044);
  },

  playConcreteStep(pitchRatio = 1) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const pitch = Math.max(0.75, Math.min(1.25, pitchRatio));

    // Heavy boot heel thud on poured concrete
    const osc = this.ctx.createOscillator();
    const lpf = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(38 * pitch, now + 0.065);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(260, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);

    // Grit scuff + distant cavernous slapback echo
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.055));
    const nBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = nBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }

    const playScuff = (startTime: number, level: number, cutoff: number) => {
      if (!this.ctx) return;
      const src = this.ctx.createBufferSource();
      src.buffer = nBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(cutoff * pitch, startTime);
      bp.Q.setValueAtTime(1.4, startTime);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(level, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(startTime);
    };

    playScuff(now, 0.13, 860);
    playScuff(now + 0.115, 0.045, 520);
  },

  playStructuralShift(pan = 0, intensity = 1) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const baseDest = this.sfxBus || this.ctx.destination;
    const dest = this.createPanNode(baseDest, pan);
    const now = this.ctx.currentTime;
    const dur = 2.6;
    const vol = Math.min(1.4, Math.max(0.25, intensity));

    // Distant sub-bass monolith settling groan (detuned low oscillators through tight LPF)
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(165, now);
    lpf.frequency.exponentialRampToValueAtTime(68, now + dur);
    lpf.Q.setValueAtTime(3.2, now);

    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.19 * vol, now + 0.42);
    master.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    lpf.connect(master);
    master.connect(dest);

    const freqs: Array<[number, number, OscillatorType]> = [
      [54, 33, 'sawtooth'],
      [81.5, 49, 'triangle'],
    ];
    for (const [f0, f1, type] of freqs) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, now);
      o.frequency.exponentialRampToValueAtTime(f1, now + dur);
      o.connect(lpf);
      o.start(now);
      o.stop(now + dur + 0.05);
    }

    // Muffled concrete-on-concrete drag rumble
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 1.4));
    const nBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(140, now);
    nFilt.Q.setValueAtTime(2.2, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.11 * vol, now + 0.35);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);
  },

  playArcLanceFire(pitchMul = 1.0, gainMul = 1.0, highpassHz = 0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (!arcLanceBuf) ensureArcLanceSample(this.ctx);
    if (arcLanceBuf) {
      const s = this.ctx.createBufferSource();
      s.buffer = arcLanceBuf;
      s.playbackRate.value = (0.96 + Math.random() * 0.08) * pitchMul;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.75 * gainMul, now);
      if (highpassHz > 0) {
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(highpassHz, now);
        hp.Q.setValueAtTime(0.7, now);
        s.connect(hp);
        hp.connect(g);
      } else {
        s.connect(g);
      }
      g.connect(dest);
      s.start(now);
      return;
    }

    // 1. Short wobbling electrical hum (trimmed sub-bass, clean low-mid body)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc3.type = 'sawtooth';
    osc1.frequency.setValueAtTime(95 * pitchMul, now);
    osc1.frequency.exponentialRampToValueAtTime(76 * pitchMul, now + 0.24);
    osc2.frequency.setValueAtTime(190 * pitchMul, now);
    osc2.frequency.exponentialRampToValueAtTime(152 * pitchMul, now + 0.24);
    osc3.frequency.setValueAtTime(285 * pitchMul, now);
    osc3.frequency.exponentialRampToValueAtTime(228 * pitchMul, now + 0.24);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.36, now);
    g2.gain.setValueAtTime(0.48, now);
    g3.gain.setValueAtTime(0.14, now);

    const shaper = this.ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      curve[i] = Math.tanh(x * 1.9);
    }
    shaper.curve = curve;

    const filterScale = Math.min(2.2, pitchMul);
    const humHp = this.ctx.createBiquadFilter();
    humHp.type = 'highpass';
    humHp.frequency.setValueAtTime(110 * filterScale, now);
    humHp.Q.setValueAtTime(0.7, now);

    const humLp = this.ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.setValueAtTime(1550 * filterScale, now);
    humLp.frequency.exponentialRampToValueAtTime(700 * filterScale, now + 0.24);
    humLp.Q.setValueAtTime(0.7, now);

    const wobbleVca = this.ctx.createGain();
    wobbleVca.gain.setValueAtTime(0.58, now);
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(28, now);
    lfo.frequency.linearRampToValueAtTime(20, now + 0.24);
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.setValueAtTime(0.42, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(wobbleVca.gain);

    const humEnv = this.ctx.createGain();
    humEnv.gain.setValueAtTime(0.0001, now);
    humEnv.gain.linearRampToValueAtTime(0.44 * gainMul, now + 0.01);
    humEnv.gain.setValueAtTime(0.38 * gainMul, now + 0.12);
    humEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc1.connect(g1); g1.connect(shaper);
    osc2.connect(g2); g2.connect(shaper);
    osc3.connect(g3); g3.connect(shaper);
    shaper.connect(humHp);
    humHp.connect(humLp);
    humLp.connect(wobbleVca);
    wobbleVca.connect(humEnv);
    humEnv.connect(dest);

    osc1.start(now); osc2.start(now); osc3.start(now); lfo.start(now);
    osc1.stop(now + 0.26); osc2.stop(now + 0.26); osc3.stop(now + 0.26); lfo.stop(now + 0.26);

    // 2. Controlled electric arc crack (headroom-safe, no speaker peaking)
    const crackStart = now + 0.048;
    const sr = this.ctx.sampleRate;
    const crackLen = Math.floor(sr * 0.085);
    const crackBuf = this.ctx.createBuffer(1, crackLen, sr);
    const ch = crackBuf.getChannelData(0);
    const arcOffsets = [0, Math.floor(sr * 0.008), Math.floor(sr * 0.019), Math.floor(sr * 0.033)];
    const arcAmps = [0.85, 0.65, 0.42, 0.24];
    for (let a = 0; a < arcOffsets.length; a++) {
      const base = arcOffsets[a];
      const amp = arcAmps[a];
      const burstLen = Math.floor(sr * 0.006);
      for (let j = 0; j < burstLen && base + j < crackLen; j++) {
        const env = Math.exp((-j / burstLen) * 4.0);
        const raw = Math.random() * 2 - 1;
        const snapped = Math.sign(raw) * Math.pow(Math.abs(raw), 0.75);
        ch[base + j] = Math.max(-0.85, Math.min(0.85, ch[base + j] + snapped * env * amp));
      }
    }

    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = crackBuf;

    const crackHp = this.ctx.createBiquadFilter();
    crackHp.type = 'highpass';
    crackHp.frequency.setValueAtTime(1100 * filterScale, crackStart);
    crackHp.Q.setValueAtTime(0.7, crackStart);

    const crackLp = this.ctx.createBiquadFilter();
    crackLp.type = 'lowpass';
    crackLp.frequency.setValueAtTime(Math.min(14000, 6500 * filterScale), crackStart);
    crackLp.Q.setValueAtTime(0.7, crackStart);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.38 * gainMul, crackStart);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, crackStart + 0.082);

    crackSrc.connect(crackHp);
    crackHp.connect(crackLp);
    crackLp.connect(crackGain);
    crackGain.connect(dest);
    crackSrc.start(crackStart);
  },

  playPistolFire() {
    this.playArcLanceFire(1.52, 0.90, 260);
  },

  playPistolOverheat() {
    this.playArcLanceOverheat(1.48, 0.96);
  },

  playPistolReload() {
    this.playArcLanceVent(1.48, 0.95);
  },

  playVoltStrikerFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1180 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.066);
    this.playArcLanceFire(1.88, 0.52, 520);
  },

  playRailMagnumFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.42, now + 0.004);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 0.25);
    const ping = this.ctx.createOscillator();
    const pg = this.ctx.createGain();
    ping.type = 'square';
    ping.frequency.setValueAtTime(1620, now);
    ping.frequency.exponentialRampToValueAtTime(540, now + 0.14);
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.12, now + 0.003);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    ping.connect(pg);
    pg.connect(dest);
    ping.start(now);
    ping.stop(now + 0.16);
    this.playArcLanceFire(0.66, 1.05, 0);
  },

  playDefragmenterFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(165, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.linearRampToValueAtTime(0.46, now + 0.006);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
    boom.connect(bg);
    bg.connect(dest);
    boom.start(now);
    boom.stop(now + 0.31);
    this.playArcLanceFire(0.54, 1.15, 0);
  },

    playEdisonGunFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(175, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.38, now + 0.005);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 0.27);
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.22);
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(42, now);
    lfoGain.gain.setValueAtTime(95, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.24);
    lfo.stop(now + 0.24);
    this.playArcLanceFire(0.62, 0.85, 0);
  },

  playWeaponSwitch(pitchMul = 1.0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((off, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime((idx === 0 ? 520 : 780) * pitchMul, now + off);
      osc.frequency.exponentialRampToValueAtTime((idx === 0 ? 240 : 420) * pitchMul, now + off + 0.045);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.12, now + off);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.05);
      osc.connect(g);
      g.connect(dest);
      osc.start(now + off);
      osc.stop(now + off + 0.055);
    });
  },

  playArcLanceDryFire(pitchMul = 1.0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400 * pitchMul, now);
    osc.frequency.exponentialRampToValueAtTime(320 * pitchMul, now + 0.028);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.036);
  },

  playArcLanceRecharge(pip = 1, maxPip = 4) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Quiet dry relay tick; subtle metallic lock-in when full
    const isFull = pip >= maxPip;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isFull ? 960 : 620 + pip * 65, now);
    osc.frequency.exponentialRampToValueAtTime(isFull ? 440 : 280, now + 0.024);
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(isFull ? 1600 : 1100, now);
    filt.Q.setValueAtTime(2.0, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isFull ? 0.036 : 0.022, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFull ? 0.045 : 0.026));
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + (isFull ? 0.05 : 0.03));
  },

  playArcLanceOverheat(pitchMul = 1.0, gainMul = 1.0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (!arcLanceOverheatBuf) ensureArcLanceSample(this.ctx);
    if (arcLanceOverheatBuf) {
      const s = this.ctx.createBufferSource();
      s.buffer = arcLanceOverheatBuf;
      s.playbackRate.value = pitchMul;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.26 * gainMul, now);
      s.connect(g);
      g.connect(dest);
      s.start(now);
      return;
    }

    // 1. Thermal breaker trip clunk + descending warning whine
    const trip = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    trip.type = 'sawtooth';
    trip.frequency.setValueAtTime(520 * pitchMul, now);
    trip.frequency.exponentialRampToValueAtTime(92 * pitchMul, now + 0.34);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.24 * gainMul, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    trip.connect(tGain);
    tGain.connect(dest);
    trip.start(now);
    trip.stop(now + 0.38);

    // 2. Pressurized steam vent hiss (~1.15s)
    const dur = 1.15;
    const nLen = Math.floor(this.ctx.sampleRate * dur);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      const env = Math.min(1, i / (nLen * 0.06)) * Math.exp(-i / (nLen * 0.45));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const filterScale = Math.min(2.2, pitchMul);
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(2800 * filterScale, now);
    nFilt.frequency.exponentialRampToValueAtTime(980 * filterScale, now + dur);
    nFilt.Q.setValueAtTime(1.1, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.28 * gainMul, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);
  },

  playArcLanceVent(pitchMul = 1.0, gainMul = 1.0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (!arcLanceCooldownBuf) ensureArcLanceSample(this.ctx);
    if (arcLanceCooldownBuf) {
      const s = this.ctx.createBufferSource();
      s.buffer = arcLanceCooldownBuf;
      s.playbackRate.value = pitchMul;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.36 * gainMul, now);
      s.connect(g);
      g.connect(dest);
      s.start(now);
      return;
    }
    this.playArcLanceRecharge?.(1, 12);
  },

  playArcLanceCoolComplete(pitchMul = 1.0) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Crisp mechanical relay latch
    const click = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1100 * pitchMul, now);
    click.frequency.exponentialRampToValueAtTime(360 * pitchMul, now + 0.028);
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(0.11, now + 0.002);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    click.connect(cGain);
    cGain.connect(dest);
    click.start(now);
    click.stop(now + 0.036);

    // Clean two-step capacitor online chime
    const notes = [520 * pitchMul, 780 * pitchMul];
    notes.forEach((freq, idx) => {
      const t0 = now + 0.035 + idx * 0.065;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t0 + 0.09);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    });
  },

  playEnemyHit(killed = false) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = killed ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(killed ? 340 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 58 : 190, now + (killed ? 0.28 : 0.09));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(killed ? 0.26 : 0.18, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (killed ? 0.3 : 0.11));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + (killed ? 0.32 : 0.12));

    // Crisp transient electric hit-confirm click
    const ping = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(killed ? 1560 : 1280, now);
    ping.frequency.exponentialRampToValueAtTime(killed ? 620 : 860, now + 0.04);
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(killed ? 0.16 : 0.12, now + 0.002);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    ping.connect(pGain);
    pGain.connect(dest);
    ping.start(now);
    ping.stop(now + 0.05);

    if (killed) {
      // Deep bio-rupture / chassis power-down thud
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(102, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.28, now + 0.006);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      sub.connect(sGain);
      sGain.connect(dest);
      sub.start(now);
      sub.stop(now + 0.31);
    }
  },

  playHeadshotHit(killed = false) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Crisp high-passed metallic visor shatter burst
    const nLen = Math.floor(this.ctx.sampleRate * (killed ? 0.095 : 0.055));
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.32));
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(killed ? 0.24 : 0.16, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + (killed ? 0.095 : 0.055));
    nSrc.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);

    // Sharp dual-harmonic metallic crit ping
    const tones: Array<[number, number, OscillatorType, number]> = [
      [1960, 980, 'triangle', 0.18],
      [2840, 1420, 'sine', 0.14],
    ];
    for (const [f0, f1, type, amp] of tones) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.085);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    if (killed) {
      // Crunchy sub-thud + sparking descend
      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.26);
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.3, now + 0.005);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      sub.connect(sGain);
      sGain.connect(dest);
      sub.start(now);
      sub.stop(now + 0.29);

      const spark = this.ctx.createOscillator();
      const spGain = this.ctx.createGain();
      spark.type = 'sawtooth';
      spark.frequency.setValueAtTime(920, now + 0.03);
      spark.frequency.exponentialRampToValueAtTime(160, now + 0.22);
      spGain.gain.setValueAtTime(0.0001, now + 0.03);
      spGain.gain.linearRampToValueAtTime(0.11, now + 0.04);
      spGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
      spark.connect(spGain);
      spGain.connect(dest);
      spark.start(now + 0.03);
      spark.stop(now + 0.24);
    }
  },

  playCyborgAttack(kind: 'CYBORG_WALKER' | 'CYBORG_HOUND' | 'CYBORG_HEAVY' = 'CYBORG_WALKER') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (kind === 'CYBORG_HOUND') {
      // Snappy electric snarling bark
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.16);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.2, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 0.18);

      const nLen = Math.floor(this.ctx.sampleRate * 0.11);
      const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.4));
      }
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = nBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.Q.setValueAtTime(2.0, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.004);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      nSrc.start(now);
      return;
    }

    if (kind === 'CYBORG_HEAVY') {
      // Deep hydraulic slam + metallic clang
      const punch = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(130, now);
      punch.frequency.exponentialRampToValueAtTime(36, now + 0.3);
      pGain.gain.setValueAtTime(0.0001, now);
      pGain.gain.linearRampToValueAtTime(0.32, now + 0.008);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      punch.connect(pGain);
      pGain.connect(dest);
      punch.start(now);
      punch.stop(now + 0.34);

      const clang = this.ctx.createOscillator();
      const cFilt = this.ctx.createBiquadFilter();
      const cGain = this.ctx.createGain();
      clang.type = 'square';
      clang.frequency.setValueAtTime(240, now);
      clang.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      cFilt.type = 'bandpass';
      cFilt.frequency.setValueAtTime(520, now);
      cFilt.Q.setValueAtTime(3.2, now);
      cGain.gain.setValueAtTime(0.0001, now);
      cGain.gain.linearRampToValueAtTime(0.16, now + 0.01);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      clang.connect(cFilt);
      cFilt.connect(cGain);
      cGain.connect(dest);
      clang.start(now);
      clang.stop(now + 0.26);
      return;
    }

    // CYBORG_WALKER: metallic servo swipe
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);

    const nLen = Math.floor(this.ctx.sampleRate * 0.1);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.45));
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now);
    bp.Q.setValueAtTime(1.5, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    nSrc.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);
  },

  playNachtRoundStart(_round = 1, isHoundWave = false) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (isHoundWave) {
      // Eerie rising/falling cyber-siren pulse + electric crackle
      const siren = this.ctx.createOscillator();
      const sFilt = this.ctx.createBiquadFilter();
      const sGain = this.ctx.createGain();
      siren.type = 'sawtooth';
      siren.frequency.setValueAtTime(320, now);
      siren.frequency.linearRampToValueAtTime(620, now + 0.42);
      siren.frequency.exponentialRampToValueAtTime(280, now + 1.05);
      sFilt.type = 'bandpass';
      sFilt.frequency.setValueAtTime(900, now);
      sFilt.Q.setValueAtTime(2.2, now);
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.22, now + 0.08);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);
      siren.connect(sFilt);
      sFilt.connect(sGain);
      sGain.connect(dest);
      siren.start(now);
      siren.stop(now + 1.15);

      const nLen = Math.floor(this.ctx.sampleRate * 0.25);
      const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * (i % 6 < 2 ? 1 : 0.25) * Math.exp(-i / (nLen * 0.5));
      }
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = nBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      nSrc.connect(hp);
      hp.connect(nGain);
      nGain.connect(dest);
      nSrc.start(now);
      return;
    }

    // Ominous two-note industrial brass/bell surge over 1.3s
    const notes: Array<[number, number]> = [
      [110.0, 0],
      [164.81, 0.22],
    ];
    for (const [freq, delay] of notes) {
      const t = now + delay;
      const saw = this.ctx.createOscillator();
      const tri = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      saw.type = 'sawtooth';
      tri.type = 'triangle';
      saw.frequency.setValueAtTime(freq, t);
      tri.frequency.setValueAtTime(freq * 2, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t);
      lp.frequency.exponentialRampToValueAtTime(1150, t + 0.35);
      lp.frequency.exponentialRampToValueAtTime(340, t + 1.1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.12);
      saw.connect(lp);
      tri.connect(lp);
      lp.connect(g);
      g.connect(dest);
      saw.start(t);
      tri.start(t);
      saw.stop(t + 1.15);
      tri.stop(t + 1.15);
    }

    // Metallic toll accent
    const bell = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(440, now + 0.22);
    bell.frequency.exponentialRampToValueAtTime(329.6, now + 1.25);
    bGain.gain.setValueAtTime(0.0001, now + 0.22);
    bGain.gain.linearRampToValueAtTime(0.11, now + 0.24);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.28);
    bell.connect(bGain);
    bGain.connect(dest);
    bell.start(now + 0.22);
    bell.stop(now + 1.3);
  },

  playNachtRoundEnd() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const triad: Array<[number, number]> = [
      [392.0, 0],
      [329.63, 0.14],
      [261.63, 0.28],
    ];
    for (const [freq, delay] of triad) {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.17, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  },

  playNachtGameOver() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const toll: Array<[number, number, number]> = [
      [146.83, 0, 0.62],
      [73.42, 0.45, 0.72],
      [55.0, 0.92, 0.9],
    ];
    for (const [freq, delay, dur] of toll) {
      const t = now + delay;
      const saw = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq, t);
      saw.frequency.exponentialRampToValueAtTime(freq * 0.88, t + dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, t);
      lp.frequency.exponentialRampToValueAtTime(160, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      saw.connect(lp);
      lp.connect(g);
      g.connect(dest);
      saw.start(t);
      saw.stop(t + dur + 0.04);
    }
  },

  playNachtPurchase() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const notes: Array<[number, number, number]> = [
      [660, 0, 0.075],
      [990, 0.065, 0.14],
    ];
    for (const [freq, delay, dur] of notes) {
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.20, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1480, now);
    click.frequency.exponentialRampToValueAtTime(880, now + 0.035);
    cg.gain.setValueAtTime(0.08, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    click.connect(cg);
    cg.connect(dest);
    click.start(now);
    click.stop(now + 0.045);
  },

  playNachtDenied() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    for (const [freq, off] of [
      [145, 0],
      [110, 0.09],
    ] as [number, number][]) {
      const t = now + off;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  },

  playMysteryBoxJingle() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    // Playful eerie 8-note music-box arpeggio (~2.7s)
    const seq = [523.25, 622.25, 783.99, 739.99, 622.25, 587.33, 493.88, 659.25];
    seq.forEach((freq, i) => {
      const t = now + i * 0.31;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.40);
    });
  },

  playNachtPowerUp(kind?: 'MAX_AMMO' | 'INSTA_KILL' | 'DOUBLE_POINTS' | 'NUKE' | 'CARPENTER') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const base =
      kind === 'INSTA_KILL'
        ? [392.0, 466.16, 587.33, 783.99]
        : kind === 'DOUBLE_POINTS'
          ? [523.25, 659.25, 783.99, 1046.5]
          : kind === 'MAX_AMMO'
            ? [440.0, 554.37, 659.25, 880.0]
            : [493.88, 659.25, 880.0, 1174.66];
    base.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.20, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  },

  playNachtNuke() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.85);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.42, now + 0.025);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    sub.connect(sg);
    sg.connect(dest);
    sub.start(now);
    sub.stop(now + 1.0);

    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(120, now + 0.85);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.32, now + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      nSrc.connect(lp);
      lp.connect(ng);
      ng.connect(dest);
      nSrc.start(now);
      nSrc.stop(now + 0.92);
    }

    const ring = this.ctx.createOscillator();
    const rg = this.ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(740, now + 0.05);
    ring.frequency.exponentialRampToValueAtTime(370, now + 0.85);
    rg.gain.setValueAtTime(0.0001, now + 0.05);
    rg.gain.linearRampToValueAtTime(0.11, now + 0.08);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    ring.connect(rg);
    rg.connect(dest);
    ring.start(now + 0.05);
    ring.stop(now + 0.88);
  },

  playNachtPerkJingle(perkId: 'VITAL_CORE' | 'SERVO_LOADER' | 'OVERDRIVE_AMP' = 'VITAL_CORE') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const seq =
      perkId === 'VITAL_CORE'
        ? [293.66, 369.99, 440.0, 587.33, 739.99]
        : perkId === 'SERVO_LOADER'
          ? [392.0, 493.88, 587.33, 783.99, 987.77]
          : [329.63, 415.30, 493.88, 659.25, 830.61];
    const wave: OscillatorType =
      perkId === 'VITAL_CORE' ? 'triangle' : perkId === 'SERVO_LOADER' ? 'sine' : 'sawtooth';
    seq.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = this.ctx!.createOscillator();
      const lp = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(perkId === 'OVERDRIVE_AMP' ? 1850 : 2400, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(perkId === 'OVERDRIVE_AMP' ? 0.14 : 0.18, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === seq.length - 1 ? 0.48 : 0.20));
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  },

  playPackAPunch(phase: 'START' | 'READY' | 'CLAIM' = 'START') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    if (phase === 'START') {
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.72);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(240, now + 0.05);
      osc2.frequency.exponentialRampToValueAtTime(1080, now + 0.78);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.84);
      osc.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now);
      osc2.start(now + 0.05);
      osc.stop(now + 0.86);
      osc2.stop(now + 0.86);
    } else if (phase === 'READY') {
      for (const [f, off] of [[587.33, 0], [880.0, 0.08], [1174.66, 0.16]] as [number, number][]) {
        const t = now + off;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.19, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.38);
      }
    } else {
      for (const [f, off] of [[293.66, 0], [440.0, 0.04], [587.33, 0.08], [880.0, 0.14]] as [number, number][]) {
        const t = now + off;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2100, t);
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);
        osc.connect(lp);
        lp.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.46);
      }
    }
  },

  playPackAPunchShotLayer() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1680, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.085);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);
  },

  playCyborgAmbientGroan() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const base = 98 + Math.random() * 28;
    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.48);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(24, now);
    modGain.gain.setValueAtTime(18, now);
    mod.connect(modGain);
    modGain.connect(osc.frequency);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.48);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(now);
    mod.start(now);
    osc.stop(now + 0.54);
    mod.stop(now + 0.54);
  },

  playNachtRadioToggle(on = true) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(on ? 1900 : 1200, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(dest);
      nSrc.start(now);
      nSrc.stop(now + 0.07);
    }
    const beep = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    beep.type = 'sine';
    beep.frequency.setValueAtTime(on ? 980 : 620, now + 0.04);
    beep.frequency.exponentialRampToValueAtTime(on ? 1320 : 410, now + 0.14);
    bg.gain.setValueAtTime(0.0001, now + 0.04);
    bg.gain.linearRampToValueAtTime(0.13, now + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    beep.connect(bg);
    bg.connect(dest);
    beep.start(now + 0.04);
    beep.stop(now + 0.17);
  },

  playPlayerHurt() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.34, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.28);

    // Deeper suit impact sub-thud
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.22);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.32, now + 0.006);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.25);

    // Brief visor static crackle
    const nLen = Math.floor(this.ctx.sampleRate * 0.09);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.4));
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(2200, now);
    nFilt.Q.setValueAtTime(1.2, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);
  },

  playWeaponEquip() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // 1. Heavy magnetic locker unlatch clunk
    const thud = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.38, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    thud.connect(tGain);
    tGain.connect(dest);
    thud.start(now);
    thud.stop(now + 0.18);

    // 2. Suit visor telemetry power-up sweep + capacitor rail spin-up
    const sweep = this.ctx.createOscillator();
    const sFilt = this.ctx.createBiquadFilter();
    const sGain = this.ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(190, now + 0.11);
    sweep.frequency.exponentialRampToValueAtTime(760, now + 0.62);
    sFilt.type = 'bandpass';
    sFilt.frequency.setValueAtTime(600, now + 0.11);
    sFilt.frequency.exponentialRampToValueAtTime(2400, now + 0.62);
    sFilt.Q.setValueAtTime(2.0, now + 0.11);
    sGain.gain.setValueAtTime(0.0001, now + 0.11);
    sGain.gain.linearRampToValueAtTime(0.18, now + 0.24);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    sweep.connect(sFilt);
    sFilt.connect(sGain);
    sGain.connect(dest);
    sweep.start(now + 0.11);
    sweep.stop(now + 0.74);

    // 3. Two-note visor online lock chime as barrel settles
    [587.33, 880].forEach((freq, i) => {
      const ch = this.ctx!.createOscillator();
      const cGain = this.ctx!.createGain();
      const st = now + 0.58 + i * 0.085;
      ch.type = 'sine';
      ch.frequency.setValueAtTime(freq, st);
      cGain.gain.setValueAtTime(0.0001, st);
      cGain.gain.linearRampToValueAtTime(0.14, st + 0.015);
      cGain.gain.exponentialRampToValueAtTime(0.0001, st + 0.24);
      ch.connect(cGain);
      cGain.connect(dest);
      ch.start(st);
      ch.stop(st + 0.26);
    });
  },

  playShieldRechargeStart() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.42);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.48);
  },

  playShieldFull() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.10, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.24);
  },

  playShieldLow() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    [0, 0.13].forEach((off) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(920, now + off);
      gain.gain.setValueAtTime(0.0001, now + off);
      gain.gain.linearRampToValueAtTime(0.065, now + off + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.085);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + off);
      osc.stop(now + off + 0.095);
    });
  },

  playEnemyTelegraph(kind: 'SPECIMEN' | 'CONSTRUCT' = 'CONSTRUCT') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (kind === 'SPECIMEN') {
      // Guttural Venusian hiss-growl
      const growl = this.ctx.createOscillator();
      const gGain = this.ctx.createGain();
      growl.type = 'sawtooth';
      growl.frequency.setValueAtTime(210, now);
      growl.frequency.exponentialRampToValueAtTime(105, now + 0.26);
      gGain.gain.setValueAtTime(0.0001, now);
      gGain.gain.linearRampToValueAtTime(0.16, now + 0.03);
      gGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      growl.connect(gGain);
      gGain.connect(dest);
      growl.start(now);
      growl.stop(now + 0.29);

      const nLen = Math.floor(this.ctx.sampleRate * 0.26);
      const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        const f = i / nLen;
        ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.min(1, f) * Math.PI);
      }
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = nBuf;
      const nFilt = this.ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.setValueAtTime(900, now);
      nFilt.frequency.exponentialRampToValueAtTime(2200, now + 0.24);
      nFilt.Q.setValueAtTime(2.0, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(dest);
      nSrc.start(now);
      return;
    }

    // CONSTRUCT: resonant rising metallic bio-capacitor charge sweep
    [1.0, 1.03].forEach((det, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(300 * det, now);
      osc.frequency.exponentialRampToValueAtTime(960 * det, now + 0.32);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.35);
    });
  },

  playEnemyFire(kind: 'SPECIMEN' | 'CONSTRUCT' = 'CONSTRUCT') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (kind === 'SPECIMEN') {
      // Pressurized wet bile spit / scythe whip
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.16);

      const nLen = Math.floor(this.ctx.sampleRate * 0.12);
      const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.45));
      }
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = nBuf;
      const nFilt = this.ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.setValueAtTime(1750, now);
      nFilt.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      nFilt.Q.setValueAtTime(1.4, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.15, now + 0.005);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(dest);
      nSrc.start(now);
      return;
    }

    // CONSTRUCT: crisp high-voltage shock zap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(170, now + 0.13);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.15);
  },

  playBulkheadClunk() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Heavy steel door latch drop
    const punch = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(138, now);
    punch.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(0.32, now + 0.008);
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    punch.connect(pGain);
    pGain.connect(dest);
    punch.start(now);
    punch.stop(now + 0.3);

    // Hollow industrial clang
    const clang = this.ctx.createOscillator();
    const cFilt = this.ctx.createBiquadFilter();
    const cGain = this.ctx.createGain();
    clang.type = 'square';
    clang.frequency.setValueAtTime(295, now + 0.02);
    clang.frequency.exponentialRampToValueAtTime(182, now + 0.38);
    cFilt.type = 'bandpass';
    cFilt.frequency.setValueAtTime(460, now + 0.02);
    cFilt.Q.setValueAtTime(4.5, now + 0.02);
    cGain.gain.setValueAtTime(0.0001, now + 0.02);
    cGain.gain.linearRampToValueAtTime(0.16, now + 0.028);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    clang.connect(cFilt);
    cFilt.connect(cGain);
    cGain.connect(dest);
    clang.start(now + 0.02);
    clang.stop(now + 0.45);
  },

  playBulkheadUnseal() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Stage 1: Heavy pneumatic lock-bolt crack
    const bolt = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bolt.type = 'sawtooth';
    bolt.frequency.setValueAtTime(210, now);
    bolt.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.42, now + 0.008);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    bolt.connect(bGain);
    bGain.connect(dest);
    bolt.start(now);
    bolt.stop(now + 0.24);

    // Stage 2: Loud metallic shutter retraction slam
    const slam = this.ctx.createOscillator();
    const sFilt = this.ctx.createBiquadFilter();
    const sGain = this.ctx.createGain();
    slam.type = 'square';
    slam.frequency.setValueAtTime(340, now + 0.14);
    slam.frequency.exponentialRampToValueAtTime(92, now + 0.62);
    sFilt.type = 'bandpass';
    sFilt.frequency.setValueAtTime(520, now + 0.14);
    sFilt.Q.setValueAtTime(3.0, now + 0.14);
    sGain.gain.setValueAtTime(0.0001, now + 0.14);
    sGain.gain.linearRampToValueAtTime(0.36, now + 0.155);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    slam.connect(sFilt);
    sFilt.connect(sGain);
    sGain.connect(dest);
    slam.start(now + 0.14);
    slam.stop(now + 0.7);

    // Stage 3: Deep sub-bass bulkhead thud
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(110, now + 0.16);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.56);
    subGain.gain.setValueAtTime(0.0001, now + 0.16);
    subGain.gain.linearRampToValueAtTime(0.48, now + 0.175);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now + 0.16);
    sub.stop(now + 0.62);
  },

  playSecurityAlarm(mode: 'YELLOW' | 'RED' | 'GREEN') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    if (mode === 'YELLOW') {
      const notes = [660, 520];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.22;
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } else if (mode === 'RED') {
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.34;
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(460, t);
        osc.frequency.exponentialRampToValueAtTime(270, t + 0.28);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(1400, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        osc.connect(filt);
        filt.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.32);
      }
    } else {
      const notes = [440, 554.37, 659.25];
      notes.forEach((f, idx) => {
        const t = now + 0.24 + idx * 0.11;
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(g);
        g.connect(dest);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
  },

  playStalkerStep(pan = 0, proximity = 0.5) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const baseDest = this.sfxBus || this.ctx.destination;
    const dest = this.createPanNode(baseDest, pan);
    const now = this.ctx.currentTime;
    const vol = Math.max(0.08, Math.min(1, proximity));

    // Heavy, slightly wet pacing thud from the dark
    const osc = this.ctx.createOscillator();
    const lpf = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(76 + Math.random() * 14, now);
    osc.frequency.exponentialRampToValueAtTime(29, now + 0.09);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(190 + vol * 160, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26 * vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.13);

    // Damp slapback drag
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.07));
    const nBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const d = nBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.4));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = nBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420 + vol * 280, now);
    bp.Q.setValueAtTime(1.8, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.11 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    src.start(now);
  },

  playStalkerStare(intensity = 0.8) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.2, Math.min(1.3, intensity));
    const dur = 0.85;

    // Tight dissonant tritone/semitone electrical hum
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(220, now);
    filt.frequency.exponentialRampToValueAtTime(460, now + dur * 0.6);
    filt.Q.setValueAtTime(4.2, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * vol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    filt.connect(g);
    g.connect(dest);

    for (const freq of [110, 116.54, 155.56]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, now);
      o.frequency.linearRampToValueAtTime(freq * 0.94, now + dur);
      o.connect(filt);
      o.start(now);
      o.stop(now + dur + 0.04);
    }
  },

  playTerminalBeep(variant: 'open' | 'scroll' | 'close' = 'open') {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Short dry clinical CRT relay click
    const clickBufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.012));
    const clickBuf = this.ctx.createBuffer(1, clickBufLen, this.ctx.sampleRate);
    const ch = clickBuf.getChannelData(0);
    for (let i = 0; i < clickBufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clickBufLen * 0.25));
    }
    const clickSrc = this.ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const clickBp = this.ctx.createBiquadFilter();
    clickBp.type = 'bandpass';
    clickBp.frequency.setValueAtTime(1950, now);
    clickBp.Q.setValueAtTime(2.6, now);
    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(0.08, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    clickSrc.connect(clickBp);
    clickBp.connect(clickGain);
    clickGain.connect(dest);
    clickSrc.start(now);

    // Subtle clinical square/triangle beep through tight bandpass
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(variant === 'scroll' ? 620 : 880, now);
    bp.Q.setValueAtTime(3.2, now);

    const g = this.ctx.createGain();
    const dur = variant === 'scroll' ? 0.028 : variant === 'close' ? 0.065 : 0.055;
    const peak = variant === 'scroll' ? 0.08 : 0.12;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    bp.connect(g);
    g.connect(dest);

    const osc = this.ctx.createOscillator();
    osc.type = variant === 'scroll' ? 'triangle' : 'square';
    if (variant === 'open') {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.setValueAtTime(920, now + 0.024);
    } else if (variant === 'close') {
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + dur);
    } else {
      osc.frequency.setValueAtTime(520, now);
    }
    osc.connect(bp);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  },

  playSurveyorHum(pan = 0, proximity = 0.4) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const baseDest = this.sfxBus || this.ctx.destination;
    const dest = this.createPanNode(baseDest, pan);
    const now = this.ctx.currentTime;
    const vol = Math.max(0.15, Math.min(1, proximity));
    const dur = 0.55;

    // Restrained mechanical cable tension groan (detuned 62Hz + 93Hz triangle through LPF 240Hz)
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(240, now);
    lpf.Q.setValueAtTime(2.0, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09 * vol, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    lpf.connect(g);
    g.connect(dest);

    for (const f of [62, 93]) {
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now);
      o.frequency.linearRampToValueAtTime(f * 0.96, now + dur);
      o.connect(lpf);
      o.start(now);
      o.stop(now + dur + 0.02);
    }

    // Tiny crisp high-Q optical servo click
    const tick = this.ctx.createOscillator();
    const tickBp = this.ctx.createBiquadFilter();
    const tickG = this.ctx.createGain();
    tick.type = 'square';
    tick.frequency.setValueAtTime(1420, now + 0.02);
    tickBp.type = 'bandpass';
    tickBp.frequency.setValueAtTime(1500, now + 0.02);
    tickBp.Q.setValueAtTime(6.0, now + 0.02);
    tickG.gain.setValueAtTime(0.0001, now + 0.02);
    tickG.gain.linearRampToValueAtTime(0.055 * vol, now + 0.023);
    tickG.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    tick.connect(tickBp);
    tickBp.connect(tickG);
    tickG.connect(dest);
    tick.start(now + 0.02);
    tick.stop(now + 0.05);
  },

  playDirectiveCarrier(depth = 0) {
    if (depth >= 3) return;
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const baseDest = this.sfxBus || this.ctx.destination;
    const dest = this.createPanNode(baseDest, 0.88);
    const now = this.ctx.currentTime;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.Q.setValueAtTime(8.0, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);

    let dur = 1.15;
    if (depth <= 0) {
      dur = 1.15;
      g.gain.linearRampToValueAtTime(0.026, now + 0.08);
      g.gain.setValueAtTime(0.026, now + 0.72);
      g.gain.linearRampToValueAtTime(0.011, now + 0.78);
      g.gain.linearRampToValueAtTime(0.024, now + 0.84);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else if (depth === 1) {
      dur = 1.05;
      g.gain.linearRampToValueAtTime(0.02, now + 0.07);
      g.gain.setValueAtTime(0.02, now + 0.36);
      g.gain.linearRampToValueAtTime(0.003, now + 0.38);
      g.gain.linearRampToValueAtTime(0.019, now + 0.43);
      g.gain.setValueAtTime(0.019, now + 0.70);
      g.gain.linearRampToValueAtTime(0.002, now + 0.72);
      g.gain.linearRampToValueAtTime(0.016, now + 0.78);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else {
      dur = 0.9;
      g.gain.linearRampToValueAtTime(0.014, now + 0.06);
      g.gain.setValueAtTime(0.014, now + 0.20);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      g.gain.setValueAtTime(0.0001, now + 0.30);
      g.gain.linearRampToValueAtTime(0.012, now + 0.34);
      g.gain.setValueAtTime(0.012, now + 0.48);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.50);
      g.gain.setValueAtTime(0.0001, now + 0.58);
      g.gain.linearRampToValueAtTime(0.008, now + 0.62);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }

    bp.connect(g);
    g.connect(dest);

    const oscMain = this.ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(418, now);
    if (depth === 1) {
      oscMain.frequency.linearRampToValueAtTime(412, now + dur);
    } else if (depth >= 2) {
      oscMain.frequency.linearRampToValueAtTime(404, now + dur);
    }
    oscMain.connect(bp);
    oscMain.start(now);
    oscMain.stop(now + dur + 0.02);

    const oscHarm = this.ctx.createOscillator();
    const harmG = this.ctx.createGain();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(836, now);
    if (depth === 1) {
      oscHarm.frequency.linearRampToValueAtTime(824, now + dur);
    } else if (depth >= 2) {
      oscHarm.frequency.linearRampToValueAtTime(808, now + dur);
    }
    harmG.gain.setValueAtTime(0.3, now);
    oscHarm.connect(harmG);
    harmG.connect(bp);
    oscHarm.start(now);
    oscHarm.stop(now + dur + 0.02);
  },

  createPanNode(dest: AudioNode, pan = 0): AudioNode {
    if (!this.ctx || pan === 0 || typeof this.ctx.createStereoPanner !== 'function') return dest;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
    panner.connect(dest);
    return panner;
  },

  createEchoBus(inst: TrackInstance, delayTime = 0.42, feedbackAmt = 0.34, filterCutoff = 1100): AudioNode {
    if (!this.ctx) return inst.bus;
    const input = this.ctx.createGain();
    const delayL = this.ctx.createDelay();
    const delayR = this.ctx.createDelay();
    const feedback = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    delayL.delayTime.value = delayTime;
    delayR.delayTime.value = delayTime * 1.33; // Subtle stereo tape offset
    feedback.gain.value = feedbackAmt;
    filter.type = 'lowpass';
    filter.frequency.value = filterCutoff;

    const panL = this.createPanNode(inst.bus, -0.45);
    const panR = this.createPanNode(inst.bus, 0.45);

    input.connect(inst.bus);
    input.connect(delayL);
    delayL.connect(filter);
    filter.connect(panL);
    filter.connect(delayR);
    delayR.connect(panR);
    delayR.connect(feedback);
    feedback.connect(delayL);

    inst.nodes.push(input, delayL, delayR, feedback, filter);
    return input;
  },

  scheduleLoop(
    inst: TrackInstance,
    stepSec: number,
    totalSteps: number,
    onStep: (step: number, when: number) => void
  ) {
    if (!this.ctx) return;
    let step = 0;
    let nextNoteTime = this.ctx.currentTime + 0.04;
    const lookahead = 0.14;

    const tick = () => {
      if (!this.ctx) return;
      while (nextNoteTime < this.ctx.currentTime + lookahead) {
        onStep(step, nextNoteTime);
        nextNoteTime += stepSec;
        step = (step + 1) % totalSteps;
      }
    };

    tick();
    const timer = setInterval(tick, 25);
    inst.timers.push(timer);
  },

  fadeOutInstance(old: TrackInstance, fadeOutSec: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.05, fadeOutSec);
    // Halt all scheduled timers immediately so fading tracks cannot spawn new chimes/swells
    old.timers.forEach((t) => {
      clearInterval(t as unknown as number);
      clearTimeout(t as unknown as number);
    });
    old.timers = [];

    try {
      const startGain = Math.max(0.0001, Math.min(1.0, old.bus.gain.value));
      const steps = 64;
      const curve = new Float32Array(steps);
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        curve[i] = Math.max(0.0001, startGain * Math.cos(t * Math.PI * 0.5));
      }
      old.bus.gain.cancelScheduledValues(now);
      old.bus.gain.setValueCurveAtTime(curve, now, dur);
    } catch {
      try {
        old.bus.gain.cancelScheduledValues(now);
        old.bus.gain.setValueAtTime(Math.max(0.0001, old.bus.gain.value), now);
        old.bus.gain.linearRampToValueAtTime(0.0001, now + dur);
      } catch {}
    }

    setTimeout(() => {
      try { old.cleanup(); } catch {}
      this.liveInstances.delete(old);
    }, Math.max(50, dur * 1000) + 60);
  },

  transitionTo(trackName: string, startFn: (inst: TrackInstance) => void, fadeTime = 1.4, useSampleBus = false) {
    this.init();
    if (!this.ctx) return;
    const state = this as unknown as { __txToken?: number; __pendingTrack?: string | null };
    if (this.currentTrack === trackName && !state.__pendingTrack) return;
    state.__txToken = (state.__txToken || 0) + 1;
    state.__pendingTrack = null;

    const now = this.ctx.currentTime;
    const dur = Math.max(0.05, fadeTime);

    // Crossfade out every prior instance over the full transition window
    Array.from(this.liveInstances as Set<TrackInstance>).forEach((old) => {
      this.fadeOutInstance(old, dur);
    });

    const bus = this.ctx.createGain();
    bus.gain.value = 0.0001;
    const inSteps = 64;
    const inCurve = new Float32Array(inSteps);
    for (let i = 0; i < inSteps; i++) {
      const t = i / (inSteps - 1);
      inCurve[i] = Math.max(0.0001, Math.sin(t * Math.PI * 0.5));
    }
    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(this.musicVolume * MUSIC_HEADROOM, now);
    }
    if (this.sampleMusicGain) {
      this.sampleMusicGain.gain.setValueAtTime(this.musicVolume * MUSIC_HEADROOM, now);
    }
    try {
      bus.gain.setValueCurveAtTime(inCurve, now, dur);
    } catch {
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.linearRampToValueAtTime(1.0, now + dur);
    }
    const targetBus = useSampleBus
      ? (this.sampleMusicGain || this.musicGain || this.ctx.destination)
      : (this.musicGain || this.ctx.destination);
    bus.connect(targetBus);

    const instance: TrackInstance = {
      name: trackName,
      bus,
      nodes: [],
      timers: [],
      cleanup() {
        this.timers.forEach((t) => {
          clearInterval(t as unknown as number);
          clearTimeout(t as unknown as number);
        });
        this.timers = [];
        this.nodes.forEach((n) => {
          try { if (n.stop) n.stop(); } catch {}
          try { n.disconnect(); } catch {}
        });
        this.nodes = [];
        try { this.bus.disconnect(); } catch {}
      },
    };

    this.liveInstances.add(instance);
    this.activeInstance = instance;
    this.currentTrack = trackName;
    startFn(instance);
  },

  async loadSampleBuffer(assetPath: string): Promise<AudioBuffer | null> {
    if (this.sampleBuffers.has(assetPath)) {
      return this.sampleBuffers.get(assetPath) || null;
    }
    if (this.sampleFetches.has(assetPath)) {
      return this.sampleFetches.get(assetPath)!;
    }
    const base = ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/').replace(/\/?$/, '/');
    const url = `${base}${assetPath.replace(/^\/+/, '')}`;
    const p = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        if (!this.ctx) this.init();
        if (!this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(arr.slice(0));
        this.sampleBuffers.set(assetPath, decoded);
        return decoded;
      } catch {
        return null;
      }
    })();
    this.sampleFetches.set(assetPath, p);
    return p;
  },

  transitionToSample(
    trackName: string,
    assetPath: string,
    fallbackFn: (inst: TrackInstance) => void,
    fadeTime = 1.4,
    connectSource?: (src: AudioBufferSourceNode, inst: TrackInstance) => void
  ) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    const state = this as unknown as { __txToken?: number; __pendingTrack?: string | null };
    if (state.__pendingTrack === trackName) return;
    // Whatever was still loading has been overtaken, also when the answer is "stay with what is playing"
    state.__txToken = (state.__txToken || 0) + 1;
    state.__pendingTrack = null;
    if (this.currentTrack === trackName) return;

    const playDecoded = (buf: AudioBuffer | null) => {
      if (buf) {
        this.transitionTo(
          trackName,
          (inst: TrackInstance) => {
            if (!this.ctx || this.activeInstance !== inst || !this.liveInstances.has(inst)) return;
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            if (connectSource) {
              connectSource(src, inst);
            } else {
              src.connect(inst.bus);
            }
            src.start(this.ctx.currentTime);
            inst.nodes.push(src);
          },
          fadeTime,
          true
        );
      } else {
        this.transitionTo(trackName, fallbackFn, fadeTime, false);
      }
    };

    const cached = this.sampleBuffers.get(assetPath);
    if (cached) {
      playDecoded(cached);
      return;
    }

    const token = (state.__txToken || 0) + 1;
    state.__txToken = token;
    state.__pendingTrack = trackName;

    void this.loadSampleBuffer(assetPath).then((buf: AudioBuffer | null) => {
      if (state.__txToken !== token) return;
      state.__pendingTrack = null;
      playDecoded(buf);
    });
  },

  stopAll(fadeTime = 0.5) {
    this.stop(fadeTime);
  },

  stop(fadeTime = 0.65) {
    const state = this as unknown as { __txToken?: number; __pendingTrack?: string | null };
    state.__txToken = (state.__txToken || 0) + 1;
    state.__pendingTrack = null;
    if (!this.ctx) return;
    Array.from(this.liveInstances as Set<TrackInstance>).forEach((old) => {
      this.fadeOutInstance(old, fadeTime);
    });
    this.activeInstance = null;
    this.currentTrack = null;
  },

  // =========================================================================
  // INSTRUMENT VOICES (Dark Analog Tape / Haunted Music Box / Chamber Strings)
  // =========================================================================

  // 1. Haunted Celesta / Dusty Music Box (Pure Bell Partials + Subtle Tape Drift)
  playMusicBox(freq: number, dest: AudioNode, duration = 2.6, gainLevel = 0.13, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;
    const tapeDetune = (Math.random() - 0.5) * 10; // +/- 5 cents dusty tape drift

    const body = this.ctx.createOscillator();
    const chime = this.ctx.createOscillator();
    const tine = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    const chimeGain = this.ctx.createGain();
    const tineGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();

    body.type = 'sine';
    chime.type = 'sine';
    tine.type = 'triangle';

    body.frequency.setValueAtTime(freq, now);
    body.detune.setValueAtTime(tapeDetune, now);
    // Subtle downward tape sag over the decay tail
    body.detune.linearRampToValueAtTime(tapeDetune - 6, now + duration);

    chime.frequency.setValueAtTime(freq * 2.003, now);
    tine.frequency.setValueAtTime(freq * 3.01, now);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3400, freq * 4.2), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.4), now + duration * 0.8);

    bodyGain.gain.setValueAtTime(0.0008, now);
    bodyGain.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    chimeGain.gain.setValueAtTime(0.0008, now);
    chimeGain.gain.linearRampToValueAtTime(gainLevel * 0.28, now + 0.005);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);

    tineGain.gain.setValueAtTime(0.0008, now);
    tineGain.gain.linearRampToValueAtTime(gainLevel * 0.14, now + 0.003);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    body.connect(bodyGain);
    chime.connect(chimeGain);
    tine.connect(tineGain);
    bodyGain.connect(lp);
    chimeGain.connect(lp);
    tineGain.connect(lp);
    lp.connect(dest);

    body.start(now);
    chime.start(now);
    tine.start(now);
    body.stop(now + duration + 0.02);
    chime.stop(now + duration * 0.5 + 0.02);
    tine.stop(now + 0.11);
  },

  // 2. Dark Felt Upright Piano (Warm Muted Hammer, High-Passed Above Sub Mud)
  playSynthPiano(freqs: number[], dest: AudioNode, duration = 2.0, gainLevel = 0.2, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;
    const perVoice = gainLevel / Math.max(1, Math.sqrt(freqs.length));

    freqs.forEach((freq) => {
      if (!this.ctx) return;
      const oscSine = this.ctx.createOscillator();
      const oscTri = this.ctx.createOscillator();
      const hp = this.ctx.createBiquadFilter();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      oscSine.type = 'sine';
      oscTri.type = 'triangle';
      const drift = (Math.random() - 0.5) * 7;
      oscSine.frequency.setValueAtTime(freq, now);
      oscTri.frequency.setValueAtTime(freq, now);
      oscSine.detune.setValueAtTime(drift, now);
      oscTri.detune.setValueAtTime(drift + 3, now);

      hp.type = 'highpass';
      hp.frequency.setValueAtTime(125, now);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now);
      lp.frequency.exponentialRampToValueAtTime(260, now + duration);

      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(perVoice, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(perVoice * 0.35, now + 0.38);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscSine.connect(hp);
      oscTri.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(dest);

      oscSine.start(now);
      oscTri.start(now);
      oscSine.stop(now + duration + 0.02);
      oscTri.stop(now + duration + 0.02);
    });
  },

  // 3. Mournful Bowed String Swell (Warm Low-Passed Detuned Cello Ensemble)
  playSwell(freq: number, dest: AudioNode, duration = 5.2, gainLevel = 0.085, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    [-6, 6].forEach((detuneCents) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * Math.pow(2, detuneCents / 1200), now);

      filter.type = 'lowpass';
      filter.Q.setValueAtTime(1.1, now);
      filter.frequency.setValueAtTime(150, now);
      filter.frequency.exponentialRampToValueAtTime(460, now + duration * 0.45);
      filter.frequency.exponentialRampToValueAtTime(135, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel * 0.5, now + duration * 0.42);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(now);
      osc.stop(now + duration + 0.03);
    });
  },

  playStrings(chordFreqs: number[], dest: AudioNode, duration = 3.2, gainLevel = 0.12, when?: number) {
    const perNote = gainLevel / Math.max(1, Math.sqrt(chordFreqs.length));
    chordFreqs.forEach((f) => this.playSwell(f, dest, duration, perNote, when));
  },

  // 4. Cold Minimalist Tension Pulse (MGS-Style Sub Pressure)
  playColdPulse(freq: number, dest: AudioNode, duration = 0.55, gainLevel = 0.22, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.4, now);
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + duration * 0.85);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.02);
    sub.stop(now + duration + 0.02);
  },

  // 5. Plucked Gut String (Warm Chamber Pluck for The Weaver & Ambient)
  playPluck(freq: number, dest: AudioNode, duration = 1.4, gainLevel = 0.12, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(-5, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.32, now);

    lp.type = 'lowpass';
    lp.Q.setValueAtTime(1.5, now);
    lp.frequency.setValueAtTime(Math.min(2600, freq * 4.5), now);
    lp.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.1), now + duration * 0.7);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(lp);
    osc2.connect(osc2Gain);
    osc2Gain.connect(lp);
    lp.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  },

  // 6. Distant Resonant Frame Drum / Sub Impact
  playImpact(pitch: number, dest: AudioNode, decay = 0.45, gainLevel = 0.32, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + decay);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + decay + 0.02);
  },

  // 7. Sanctuary Bronze Bell via Damped FM Synthesis
  playBell(freq: number, dest: AudioNode, duration = 2.8, gainLevel = 0.14, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    const subCarrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const mainGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();

    carrier.type = 'sine';
    subCarrier.type = 'triangle';
    modulator.type = 'sine';

    carrier.frequency.setValueAtTime(freq, now);
    subCarrier.frequency.setValueAtTime(freq * 0.5, now);
    modulator.frequency.setValueAtTime(freq * 2.756, now);

    modGain.gain.setValueAtTime(freq * 1.45, now);
    modGain.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.48);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(650, now + duration);

    mainGain.gain.setValueAtTime(0.0008, now);
    mainGain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.35, now);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(lp);
    subCarrier.connect(subGain);
    subGain.connect(lp);
    lp.connect(mainGain);
    mainGain.connect(dest);

    carrier.start(now);
    subCarrier.start(now);
    modulator.start(now);
    carrier.stop(now + duration + 0.02);
    subCarrier.stop(now + duration + 0.02);
    modulator.stop(now + duration + 0.02);
  },

  // 8. Subterranean Formant Groan (for The Begotten)
  playFleshGroan(startFreq: number, endFreq: number, dest: AudioNode, duration = 1.8, gainLevel = 0.2, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.85);
    sub.frequency.setValueAtTime(startFreq * 0.5, now);
    sub.frequency.exponentialRampToValueAtTime(endFreq * 0.5, now + duration * 0.85);

    filter.type = 'bandpass';
    filter.Q.value = 4.8;
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration * 0.44);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + duration * 0.25);
    gain.gain.setValueAtTime(gainLevel * 0.8, now + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(gain);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.02);
    sub.stop(now + duration + 0.02);
  },

  // 9. Dark Cathedral Pipe Organ (Warm Low-Passed Ranks, Zero Buzz)
  playOrgan(freqs: number[], dest: AudioNode, duration = 0.9, gainLevel = 0.17, when?: number, cutoff = 1050) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;
    const voiceGain = gainLevel / Math.max(1, Math.sqrt(freqs.length));

    freqs.forEach((freq) => {
      if (!this.ctx) return;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const hp = this.ctx.createBiquadFilter();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sawtooth';

      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);
      osc2.detune.setValueAtTime(4, now);

      const osc2Mix = this.ctx.createGain();
      osc2Mix.gain.setValueAtTime(0.45, now);

      hp.type = 'highpass';
      hp.frequency.setValueAtTime(135, now);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutoff, now);
      lp.Q.value = 1.2;

      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(voiceGain, now + 0.028);
      gain.gain.setValueAtTime(voiceGain * 0.86, now + duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(hp);
      osc2.connect(osc2Mix);
      osc2Mix.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration + 0.02);
    });
  },

  // 10. Dry Ossuary Bone-Click Percussion (Warm Pink-Noise High-Q Knock)
  playBoneClick(dest: AudioNode, gainLevel = 0.2, when?: number, centerFreq = 2150) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;
    if (!this.noiseBuffer) this.init();
    if (!this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(centerFreq + (Math.random() - 0.5) * 320, now);
    bandpass.Q.value = 12;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(dest);

    src.start(now, Math.random() * 0.8, 0.038);
  },

  // 11. Warm Dark Analog Bass Drive (Bosses Only)
  playBassSaw(freq: number, dest: AudioNode, duration = 0.3, gainLevel = 0.25, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';

    osc.frequency.setValueAtTime(freq, now);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.Q.value = 3.6;
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(72, now + duration * 0.9);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    sub.connect(gain);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.02);
    sub.stop(now + duration + 0.02);
  },

  // 12. Breathy Wooden Chamber Flute (for The Weaver — Warm Mid-Register, Zero Shrillness)
  playFlute(freq: number, dest: AudioNode, duration = 1.1, gainLevel = 0.17, when?: number) {
    if (!this.ctx) return;
    const now = when ?? this.ctx.currentTime;

    const fund = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const mainGain = this.ctx.createGain();

    // Gentle human pitch scoop into the note
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq * 0.988, now);
    fund.frequency.exponentialRampToValueAtTime(freq, now + 0.065);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    overtoneGain.gain.setValueAtTime(0.14, now);

    // Delayed gentle breath vibrato on held notes
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.7, now);
    vibGain.gain.setValueAtTime(0.0001, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0085, now + Math.min(0.35, duration * 0.5));
    vib.connect(vibGain);
    vibGain.connect(fund.frequency);
    vibGain.connect(overtone.frequency);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2200, freq * 3.2), now);
    lp.Q.setValueAtTime(0.9, now);

    mainGain.gain.setValueAtTime(0.0008, now);
    mainGain.gain.linearRampToValueAtTime(gainLevel, now + 0.075);
    mainGain.gain.setValueAtTime(gainLevel * 0.88, now + Math.max(0.09, duration * 0.72));
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    fund.connect(lp);
    overtone.connect(overtoneGain);
    overtoneGain.connect(lp);
    lp.connect(mainGain);
    mainGain.connect(dest);

    fund.start(now);
    overtone.start(now);
    vib.start(now);
    fund.stop(now + duration + 0.03);
    overtone.stop(now + duration + 0.03);
    vib.stop(now + duration + 0.03);

    // Soft warm wooden air-lip breath layer (pink noise, bandpass filtered)
    if (!this.noiseBuffer) this.init();
    if (this.noiseBuffer) {
      const breath = this.ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(2400, freq * 3.4), now);
      bp.Q.setValueAtTime(4.5, now);

      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.0005, now);
      bGain.gain.linearRampToValueAtTime(gainLevel * 0.34, now + 0.04);
      bGain.gain.exponentialRampToValueAtTime(gainLevel * 0.09, now + 0.16);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      breath.connect(bp);
      bp.connect(bGain);
      bGain.connect(dest);
      breath.start(now, Math.random() * 0.5, duration + 0.02);
    }
  },

  // Compatibility helpers
  playHarp(freq: number, dest: AudioNode, duration = 0.9, gainLevel = 0.11, when?: number) {
    this.playPluck(freq, dest, duration, gainLevel, when);
  },

  playBrass(freq: number, dest: AudioNode, duration = 0.8, gainLevel = 0.14, when?: number) {
    this.playSwell(freq, dest, duration, gainLevel, when);
  },

  playSlapBass(freq: number, dest: AudioNode, _isPop = false, duration = 0.35, gainLevel = 0.22, when?: number) {
    this.playColdPulse(freq, dest, duration, gainLevel, when);
  },

  // =========================================================================
  // 1. AMBIENT / MAP / EVENTS — Dusty Tape Drone & Haunted Celesta Chimes
  // =========================================================================
  playAmbient(fadeTime = 1.8) {
    this.playCabin(fadeTime);
  },

  playArenaBout(fadeTime = 1.0) {
    this.transitionToSample(
      'arena-bout',
      'assets/audio/arena_bout_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.36, 0.28, 1150);
        const bassOst = [73.42, 110.0, 146.83, 110.0, 65.41, 98.0, 130.81, 98.0];
        this.scheduleLoop(inst, 0.24, 64, (step: number, when: number) => {
          this.playPluck(bassOst[step % bassOst.length], inst.bus, 0.3, 0.14, when);
          if (step % 8 === 0) {
            this.playSynthPiano([146.83, 220.0, 293.66], echo, 1.8, 0.12, when);
          }
          if (step % 4 === 2) {
            this.playBoneClick(inst.bus, 0.1, when, 1650);
          }
        });
      },
      fadeTime
    );
  },

  playArena(fadeTime = 1.0) {
    void this.loadSampleBuffer('assets/audio/arena_bout_theme.ogg');
    this.transitionToSample(
      'arena',
      'assets/audio/arena_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.36, 0.3, 1200);
        const bassOst = [92.5, 138.59, 185.0, 138.59, 98.0, 146.83, 196.0, 146.83];
        this.scheduleLoop(inst, 0.27, 32, (step: number, when: number) => {
          this.playPluck(bassOst[step % bassOst.length], inst.bus, 0.34, 0.16, when);
          if (step % 8 === 0) {
            this.playImpact(68, inst.bus, 0.45, 0.24, when);
            this.playStrings([185.0, 220.0, 277.18], echo, 2.1, 0.1, when);
          }
          if (step % 4 === 2) {
            this.playBoneClick(inst.bus, 0.14, when, 920);
          }
        });
      },
      fadeTime
    );
  },

  playDungeon(fadeTime = 1.4) {
    this.transitionToSample(
      'dungeon',
      'assets/audio/dungeon_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.5, 0.36, 850);
        const roots = [73.42, 73.42, 58.27, 55.0];
        this.scheduleLoop(inst, 0.85, 16, (step: number, when: number) => {
          const bar = Math.floor(step / 4);
          if (step % 4 === 0) this.playStrings([roots[bar], roots[bar] * 1.5], inst.bus, 3.2, 0.14, when);
          if (step % 2 === 0) this.playPluck(roots[bar] * 2, echo, 0.5, 0.1, when);
        });
      },
      fadeTime
    );
  },

  playDungeonPostBoss(fadeTime = 1.6) {
    this.transitionToSample(
      'dungeon-postboss',
      'assets/audio/dungeon_postboss_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.6, 0.42, 900);
        const roots = [55.0, 43.65, 65.41, 49.0];
        this.scheduleLoop(inst, 1.05, 16, (step: number, when: number) => {
          const bar = Math.floor(step / 4);
          if (step % 4 === 0) this.playOrgan([roots[bar], roots[bar] * 2, roots[bar] * 2.5], inst.bus, 4.0, 0.12, when);
          if (step % 4 === 2) this.playBell(roots[bar] * 4, echo, 2.2, 0.08, when);
        });
      },
      fadeTime
    );
  },

  playDungeonSecret(fadeTime = 1.8) {
    this.transitionToSample(
      'dungeon-secret',
      'assets/audio/dungeon_secret_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTob(fadeTime = 1.8) {
    void this.loadSampleBuffer('assets/audio/tob_caverns.ogg');
    this.transitionToSample(
      'caverns-of-tob',
      'assets/audio/tob_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobDeep(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-deep',
      'assets/audio/tob_caverns.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobOasis(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-oasis',
      'assets/audio/tob_oasis.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playVelvetTide(fadeTime = 1.8) {
    this.transitionToSample(
      'velvet-tide',
      'assets/audio/velvet_tide.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobKiln(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-kiln',
      'assets/audio/tob_kiln.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobJungle(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-jungle',
      'assets/audio/tob_jungle.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobSpindle(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-spindle',
      'assets/audio/tob_spindle.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playCavernsOfTobAbyss(fadeTime = 1.8) {
    this.transitionToSample(
      'caverns-of-tob-abyss',
      'assets/audio/tob_abyss.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.72, 0.52, 750);
        const notes = [369.99, 523.25, 392.0, 554.37];
        this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
          if (step % 8 === 0) this.playSwell(92.5, inst.bus, 8.5, 0.12, when);
          if (step % 4 === 1) this.playMusicBox(notes[(step / 4) | 0], echo, 2.8, 0.09, when);
        });
      },
      fadeTime
    );
  },

  playNachtBunker(fadeTime = 1.4) {
    this.transitionTo(
      'nacht-bunker',
      (inst: TrackInstance) => {
        if (!this.ctx) return;
        const echo = this.createEchoBus(inst, 0.65, 0.45, 720);
        const sonarPan = this.createPanNode(echo, 0.28);
        const swellPan = this.createPanNode(inst.bus, -0.22);

        // Low turbine/ventilation bunker drone
        const drone = this.ctx.createOscillator();
        const droneSub = this.ctx.createOscillator();
        const droneLp = this.ctx.createBiquadFilter();
        const droneGain = this.ctx.createGain();
        drone.type = 'sawtooth';
        drone.frequency.value = 55.0; // A1 turbine hum
        droneSub.type = 'sine';
        droneSub.frequency.value = 41.2; // E1 sub rumble
        droneLp.type = 'lowpass';
        droneLp.frequency.value = 115;
        droneGain.gain.value = 0.055;
        drone.connect(droneLp);
        droneSub.connect(droneLp);
        droneLp.connect(droneGain);
        droneGain.connect(inst.bus);
        drone.start();
        droneSub.start();
        inst.nodes.push(drone, droneSub);

        const dissonantSwells: Record<number, number[]> = {
          0: [73.42, 110.0, 155.56], // Dm(add b9) dread
          12: [65.41, 103.83, 146.83],
          24: [58.27, 87.31, 138.59],
        };
        const sonarNotes: Record<number, number> = {
          4: 440.0,
          10: 466.16,
          19: 349.23,
          28: 523.25,
        };

        this.scheduleLoop(inst, 0.72, 32, (step: number, when: number) => {
          if (dissonantSwells[step]) {
            this.playStrings(dissonantSwells[step], swellPan, 5.5, 0.048, when);
          }
          if (step % 8 === 0) {
            this.playSwell(55.0, inst.bus, 4.4, 0.05, when);
          }
          if (sonarNotes[step]) {
            this.playBell(sonarNotes[step], sonarPan, 2.4, 0.032, when);
          }
          if (step % 16 === 6) {
            this.playBoneClick(sonarPan, 0.045, when, 1420);
          }
        });
      },
      fadeTime
    );
  },

  playNachtRadio(fadeTime = 0.9) {
    this.transitionToSample(
      'nacht-radio',
      'assets/audio/nacht_radio.ogg',
      (inst: TrackInstance) => {
        if (!this.ctx) return;
        const echo = this.createEchoBus(inst, 0.34, 0.24, 1500);
        const leadPan = this.createPanNode(echo, -0.18);
        const arpPan = this.createPanNode(echo, 0.22);

        // Dark industrial cyber-synth zombies anthem (~136 BPM, 16th/8th step = 0.22s)
        const bassSeq = [
          73.42, 73.42, 110.0, 73.42, 87.31, 87.31, 98.0, 82.41,
          73.42, 73.42, 110.0, 73.42, 65.41, 65.41, 82.41, 103.83,
        ];
        const leadSeq: Array<number | null> = [
          293.66, null, 349.23, 329.63, 293.66, null, 220.0, null,
          261.63, null, 293.66, 349.23, 440.0, null, 415.30, 349.23,
          293.66, null, 440.0, 466.16, 440.0, null, 349.23, 329.63,
          293.66, 261.63, 220.0, null, 277.18, null, 329.63, null,
        ];
        const arpNotes = [293.66, 349.23, 440.0, 587.33];

        this.scheduleLoop(inst, 0.22, 32, (step: number, when: number) => {
          const bassFreq = bassSeq[step % bassSeq.length];
          this.playColdPulse(bassFreq, inst.bus, 0.20, 0.14, when);

          if (step % 4 === 0) {
            this.playImpact(64, inst.bus, 0.26, 0.20, when);
          } else if (step % 4 === 2) {
            this.playBoneClick(inst.bus, 0.12, when, 1850);
          } else {
            this.playBoneClick(arpPan, 0.045, when, 3400);
          }

          const lead = leadSeq[step];
          if (lead) {
            this.playPluck(lead, leadPan, 0.36, 0.13, when);
          }
          if (step % 2 === 1) {
            this.playSynthPiano([arpNotes[(step >> 1) % arpNotes.length]], arpPan, 0.24, 0.055, when);
          }
          if (step % 8 === 0) {
            this.playOrgan([bassFreq * 2, bassFreq * 3], inst.bus, 1.5, 0.06, when, 900);
          }
        });
      },
      fadeTime
    );
  },

  playParlor(fadeTime = 1.2) {
    this.transitionToSample(
      'parlor',
      'assets/audio/parlor_theme.ogg',
      (inst: TrackInstance) => {
        const echo = this.createEchoBus(inst, 0.44, 0.32, 950);
        const bassNotes = [110.0, 87.31, 123.47, 82.41];
        const chords = [
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [246.94, 293.66, 349.23, 440.0],
          [164.81, 207.65, 246.94, 311.13],
        ];
        this.scheduleLoop(inst, 0.7, 32, (step: number, when: number) => {
          const bar = Math.floor(step / 8);
          const sub = step % 8;
          if (sub % 2 === 0) {
            this.playPluck(bassNotes[bar], inst.bus, 0.65, 0.16, when);
          }
          if (sub === 0) {
            this.playSynthPiano(chords[bar], echo, 2.4, 0.14, when);
          }
          if (sub === 3 || sub === 6) {
            const notes = chords[bar];
            this.playMusicBox(notes[sub % notes.length] * 2, echo, 1.8, 0.08, when);
          }
        });
      },
      fadeTime
    );
  },

  /** The map and its events: one tune, played by what each act's land has (scripts/build-map-music.mjs) */
  playCabin(fadeTime = 1.8, act = 1) {
    void this.loadSampleBuffer('assets/audio/duel_theme.ogg');
    const [track, file] = act > 1 && act <= 4 ? [`cabin-${act}`, `assets/audio/map_theme_${act}.ogg`] : ['cabin', 'assets/audio/map_theme.ogg'];
    this.transitionToSample(track, file, (inst: TrackInstance) => {
      if (!this.ctx) return;

      // Breathing low bowed chamber drone (D1 + detuned D2 + hollow A2)
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 135;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 42;
      lfo.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);
      lfo.start();
      inst.nodes.push(lfo, droneFilter, lfoGain);

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.13;
      droneFilter.connect(subGain);
      subGain.connect(inst.bus);
      inst.nodes.push(subGain);

      [
        { f: 36.71, type: 'sine' as OscillatorType },
        { f: 73.42, type: 'sawtooth' as OscillatorType },
        { f: 73.78, type: 'sawtooth' as OscillatorType },
        { f: 110.0, type: 'triangle' as OscillatorType },
      ].forEach((v) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = v.f;
        osc.connect(droneFilter);
        osc.start();
        inst.nodes.push(osc);
      });

      const chimeEcho = this.createEchoBus(inst, 0.56, 0.44, 1350);

      // Eerie, sparse D-minor / harmonic-minor music-box motifs (Lavender Town stillness)
      const motifs: number[][] = [
        [587.33, 440.0, 523.25],          // D5 -> A4 -> C5
        [659.25, 587.33, 554.37],         // E5 -> D5 -> C#5
        [440.0, 466.16, 349.23],          // A4 -> Bb4 -> F4
        [587.33, 698.46, 659.25, 440.0],  // D5 -> F5 -> E5 -> A4
        [349.23, 329.63, 293.66],         // F4 -> E4 -> D4
      ];

      const scheduleChime = () => {
        if (this.activeInstance !== inst || !this.ctx) return;
        const motif = motifs[Math.floor(Math.random() * motifs.length)];
        const panDest = this.createPanNode(chimeEcho, (Math.random() - 0.5) * 0.75);

        motif.forEach((freq, i) => {
          const delayMs = i * (560 + Math.random() * 240);
          const t = setTimeout(() => {
            if (this.activeInstance === inst) {
              this.playMusicBox(freq, panDest, 3.2, 0.085);
            }
          }, delayMs);
          inst.timers.push(t);
        });

        const next = 3600 + Math.random() * 3400;
        inst.timers.push(setTimeout(scheduleChime, next));
      };

      // Mournful bowed cello fifths & Dorian intervals swelling out of the dark
      const swellPairs: number[][] = [
        [146.83, 220.0],  // D3 + A3
        [130.81, 196.0],  // C3 + G3
        [174.61, 220.0],  // F3 + A3
        [146.83, 233.08], // D3 + Bb3
        [110.0, 164.81],  // A2 + E3
      ];

      const scheduleSwell = () => {
        if (this.activeInstance !== inst || !this.ctx) return;
        const pair = swellPairs[Math.floor(Math.random() * swellPairs.length)];
        const dur = 5.4 + Math.random() * 2.4;
        pair.forEach((freq) => this.playSwell(freq, inst.bus, dur, 0.07));
        inst.timers.push(setTimeout(scheduleSwell, 6200 + Math.random() * 4200));
      };

      inst.timers.push(setTimeout(scheduleChime, 900));
      scheduleSwell();
    }, fadeTime);
  },

  // =========================================================================
  // 2. STANDARD BATTLE — 68 BPM Cold Sub-Tension & Dark Felt Chamber Pulse
  // =========================================================================
  playBattle(fadeTime = 0.9) {
    this.transitionToSample('battle', 'assets/audio/duel_theme.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const midNotch = this.ctx.createBiquadFilter();
      midNotch.type = 'peaking';
      midNotch.frequency.setValueAtTime(780, this.ctx.currentTime);
      midNotch.Q.setValueAtTime(1.4, this.ctx.currentTime);
      midNotch.gain.setValueAtTime(-6.5, this.ctx.currentTime);
      midNotch.connect(inst.bus);
      inst.nodes.push(midNotch);

      const chamberEcho = this.createEchoBus({ ...inst, bus: midNotch }, 0.33, 0.24, 960);
      const pizzPanL = this.createPanNode(chamberEcho, -0.32);
      const pizzPanR = this.createPanNode(chamberEcho, 0.32);
      const bonePan = this.createPanNode(inst.bus, 0.26);

      // Muted dark felt piano chords (taut minor/Phrygian tension, zero celesta)
      const feltChords: Record<number, number[]> = {
        0:  [146.83, 220.0, 293.66],  // Dm
        16: [155.56, 220.0, 293.66],  // Dm(b9) / Eb tension
        32: [130.81, 196.0, 261.63],  // Cm
        48: [138.59, 220.0, 261.63],  // A7(b9)/C#
      };

      // Low-mid plucked cello pizzicato counter-figure (dark, dry, hypnotic)
      const celloPizz: Record<number, number> = {
        4:  220.0,  // A3
        10: 174.61, // F3
        14: 164.81, // E3
        20: 233.08, // Bb3
        26: 174.61, // F3
        36: 196.0,  // G3
        42: 155.56, // Eb3
        46: 146.83, // D3
        52: 220.0,  // A3
        58: 164.81, // E3
        62: 138.59, // C#3
      };

      // Steady cold MGS-style sub pulse driving combat tension without midrange clutter
      const coldPulseBass: (number | null)[] = [
        73.42, null, 73.42, null, null, 73.42, null, 87.31,
        73.42, null, 73.42, null, 65.41, null, 73.42, null,
        77.78, null, 77.78, null, null, 77.78, null, 73.42,
        77.78, null, 77.78, null, 65.41, null, 69.3,  null,
        65.41, null, 65.41, null, null, 65.41, null, 77.78,
        65.41, null, 65.41, null, 58.27, null, 65.41, null,
        55.0,  null, 55.0,  null, null, 69.3,  null, 73.42,
        55.0,  null, 69.3,  null, 55.0,  null, null,  null,
      ];

      // 68 BPM 16th-note grid (~0.2206s per step)
      this.scheduleLoop(inst, 0.2206, 64, (step: number, when: number) => {
        if (feltChords[step]) {
          this.playSynthPiano(feltChords[step], chamberEcho, 2.2, 0.17, when);
        }
        if (celloPizz[step]) {
          const pan = step % 16 < 8 ? pizzPanL : pizzPanR;
          this.playPluck(celloPizz[step], pan, 0.72, 0.14, when);
        }
        const bassNote = coldPulseBass[step];
        if (bassNote) {
          this.playColdPulse(bassNote, inst.bus, 0.34, 0.24, when);
        }
        // Tactile heartbeat frame drum + dry ossuary rim ticks
        if (step % 8 === 0) {
          this.playImpact(56, inst.bus, 0.38, 0.32, when);
        } else if (step % 16 === 6 || step % 16 === 14) {
          this.playImpact(48, inst.bus, 0.22, 0.18, when);
        }
        if (step % 8 === 4) {
          this.playBoneClick(bonePan, 0.18, when, 2100);
        } else if (step % 4 === 2) {
          this.playBoneClick(bonePan, 0.08, when, 2650);
        }
      });
    }, fadeTime);
  },

  // =========================================================================
  // 3. ACT BOSSES: THE GOTHIC TRIPTYCH
  // =========================================================================

  // 3A. THE ZEALOT — 72 BPM D Phrygian Liturgical Inquisition
  playTheZealot(fadeTime = 1.5) {
    this.transitionToSample('boss-Zealot', 'assets/audio/boss_zealot.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const cathedralEcho = this.createEchoBus(inst, 0.44, 0.36, 980);
      const bellPan = this.createPanNode(cathedralEcho, 0.3);
      const staffPan = this.createPanNode(inst.bus, -0.24);

      const liturgyChords: Record<number, number[]> = {
        0:  [146.83, 220.0, 293.66, 369.99],  // D (Phrygian Dominant)
        8:  [155.56, 233.08, 311.13, 392.0],  // Eb (bII dread)
        16: [130.81, 196.0, 261.63, 311.13],  // Cm
        24: [146.83, 220.0, 261.63, 369.99],  // D7(b9)
        32: [146.83, 220.0, 293.66, 369.99],  // D
        40: [196.0, 233.08, 293.66, 392.0],   // Gm
        48: [155.56, 233.08, 311.13, 369.99], // Eb(#9)
        56: [146.83, 220.0, 293.66, 369.99],  // D resolve
      };

      const steepleBells: Record<number, number> = {
        0:  587.33,
        12: 622.25,
        16: 523.25,
        28: 466.16,
        32: 739.99,
        44: 587.33,
        48: 622.25,
        56: 587.33,
      };

      const pedalMap: Record<number, number> = {
        0: 73.42, 6: 73.42,
        8: 77.78, 14: 77.78,
        16: 65.41, 22: 65.41,
        24: 73.42, 30: 77.78,
        32: 73.42, 38: 73.42,
        40: 98.0, 46: 77.78,
        48: 77.78, 54: 73.42,
        56: 73.42,
      };

      // 72 BPM 8th notes (~0.4167s)
      this.scheduleLoop(inst, 0.4167, 64, (step: number, when: number) => {
        if (liturgyChords[step]) {
          this.playOrgan(liturgyChords[step], cathedralEcho, 2.9, 0.21, when, 1020);
        }
        if (steepleBells[step]) {
          this.playBell(steepleBells[step], bellPan, 2.7, 0.13, when);
        }
        if (pedalMap[step]) {
          this.playBassSaw(pedalMap[step], inst.bus, 1.0, 0.23, when);
        }
        if (step % 8 === 0) {
          this.playImpact(52, inst.bus, 0.58, 0.36, when);
        } else if (step % 8 === 4) {
          this.playBoneClick(staffPan, 0.18, when, 2050);
        }
      });
    }, fadeTime);
  },

  // 3B. THE BEGOTTEN — 58 BPM Hollow Crypt Dirge (Clean, Stark, Uncluttered)
  playTheBegotten(fadeTime = 1.6) {
    this.transitionToSample('boss-The Begotten', 'assets/audio/boss_begotten.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const cryptEcho = this.createEchoBus(inst, 0.44, 0.22, 780);
      const melodyPan = this.createPanNode(cryptEcho, -0.2);
      const groanPan = this.createPanNode(inst.bus, 0.26);
      const bonePan = this.createPanNode(inst.bus, 0.22);

      // Slow, clean sub-pulse bassline (zero overlapping sawtooth mud)
      const subWalk: Record<number, number> = {
        0:  73.42, // D2
        6:  77.78, // Eb2
        8:  73.42, // D2
        14: 65.41, // C2
        16: 58.27, // Bb1
        22: 55.0,  // A1
        24: 51.91, // Ab1 (tritone gravity)
        28: 55.0,  // A1
      };

      // Stark single-octave felt piano downbeats (clear register separation, no muddy clusters)
      const octaveMarkers: Record<number, number[]> = {
        0:  [146.83, 293.66], // D
        8:  [155.56, 311.13], // Eb
        16: [116.54, 233.08], // Bb
        24: [110.0,  220.0],  // A
      };

      // Lonely, clearly audible mid-register plucked cello melody with breathing room
      const cryptMelody: Record<number, [number, number]> = {
        2:  [293.66, 1.15], // D4
        4:  [349.23, 0.95], // F4
        6:  [311.13, 1.25], // Eb4
        10: [293.66, 1.3],  // D4
        18: [233.08, 1.15], // Bb3
        20: [293.66, 0.95], // D4
        22: [277.18, 1.35], // C#4
        26: [220.0,  1.45], // A3
      };

      // Subtle subterranean groans placed strictly in the empty rests
      const groans: Record<number, [number, number, number]> = {
        12: [98.0, 73.42, 1.6],
        28: [87.31, 65.41, 1.7],
      };

      // 58 BPM 8th-note grid (~0.5172s per step; 32 steps = ~16.55s slow cycle)
      this.scheduleLoop(inst, 0.5172, 32, (step: number, when: number) => {
        if (subWalk[step]) {
          this.playColdPulse(subWalk[step], inst.bus, 0.95, 0.25, when);
        }
        if (octaveMarkers[step]) {
          this.playSynthPiano(octaveMarkers[step], cryptEcho, 2.2, 0.14, when);
        }
        if (cryptMelody[step]) {
          const [freq, dur] = cryptMelody[step];
          this.playPluck(freq, melodyPan, dur, 0.16, when);
        }
        if (groans[step]) {
          const [sFreq, eFreq, dur] = groans[step];
          this.playFleshGroan(sFreq, eFreq, groanPan, dur, 0.11, when);
        }

        // Slow hollow crypt heartbeat & sparse dry bone knock
        if (step % 8 === 0) {
          this.playImpact(42, inst.bus, 0.62, 0.36, when);
        } else if (step % 16 === 14) {
          this.playImpact(48, inst.bus, 0.34, 0.2, when);
        }
        if (step % 8 === 4) {
          this.playBoneClick(bonePan, 0.19, when, 1850);
        }
      });
    }, fadeTime);
  },

  // 3C. THE WEAVER — Slow Swaying 6/8 Wooden Chamber Flute & Dark-Folk Loom
  playTheWeaver(fadeTime = 1.5) {
    this.transitionToSample('boss-The Weaver', 'assets/audio/boss_weaver.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const loomEcho = this.createEchoBus(inst, 0.44, 0.34, 1300);
      const flutePan = this.createPanNode(loomEcho, -0.14);
      const arpPanL = this.createPanNode(loomEcho, -0.34);
      const arpPanR = this.createPanNode(loomEcho, 0.34);
      const shuttlePan = this.createPanNode(inst.bus, 0.24);

      // 8 bars of 6/8 (48 eighth-note steps): warm low-mid gut-string cradle (146–329 Hz)
      const loomArps: number[] = [
        // Bar 1 (Dm)
        146.83, 220.0, 293.66, 174.61, 220.0, 293.66,
        // Bar 2 (Dm/C)
        130.81, 220.0, 293.66, 174.61, 220.0, 261.63,
        // Bar 3 (Bb)
        116.54, 174.61, 233.08, 146.83, 174.61, 233.08,
        // Bar 4 (A7)
        110.0, 164.81, 220.0, 138.59, 164.81, 220.0,
        // Bar 5 (Gm)
        196.0, 233.08, 293.66, 196.0, 233.08, 329.63,
        // Bar 6 (Dm)
        146.83, 220.0, 293.66, 174.61, 220.0, 293.66,
        // Bar 7 (Em7b5 -> Bb)
        164.81, 196.0, 233.08, 146.83, 174.61, 233.08,
        // Bar 8 (A7 -> D turn)
        110.0, 164.81, 220.0, 138.59, 164.81, 196.0,
      ];

      // Warm middle-register wooden flute melody (D4–D5, hypnotic & unhurried)
      const fluteMelody: Record<number, [number, number]> = {
        0:  [293.66, 1.05], // D4
        3:  [349.23, 0.72], // F4
        5:  [329.63, 0.36], // E4
        6:  [440.0,  1.38], // A4
        10: [392.0,  0.72], // G4
        12: [349.23, 1.05], // F4
        15: [293.66, 0.72], // D4
        17: [329.63, 0.36], // E4
        18: [277.18, 1.42], // C#4 (hold + breath)
        24: [392.0,  1.05], // G4
        27: [466.16, 0.72], // Bb4
        29: [440.0,  0.36], // A4
        30: [587.33, 1.05], // D5 (peak)
        33: [523.25, 0.72], // C5
        35: [440.0,  0.36], // A4
        36: [466.16, 1.05], // Bb4
        39: [392.0,  0.72], // G4
        41: [349.23, 0.36], // F4
        42: [329.63, 1.05], // E4
        45: [277.18, 1.02], // C#4
      };

      const barBassRoots = [73.42, 65.41, 58.27, 55.0, 98.0, 73.42, 82.41, 55.0];

      // Slow swaying 6/8 eighth notes (0.36s per step; 48 steps = ~17.3s full lullaby cycle)
      this.scheduleLoop(inst, 0.36, 48, (step: number, when: number) => {
        const barIdx = Math.floor(step / 6);
        const inBar = step % 6;
        const root = barBassRoots[barIdx];

        // Gentle warm gut-string sway
        const arpNote = loomArps[step];
        if (arpNote) {
          const pan = step % 2 === 0 ? arpPanL : arpPanR;
          this.playPluck(arpNote, pan, 0.95, 0.11, when);
        }

        // Haunting wooden flute lead
        if (fluteMelody[step]) {
          const [freq, dur] = fluteMelody[step];
          this.playFlute(freq, flutePan, dur, 0.18, when);
        }

        // Deep bowed cello breath on even bars + warm sub pulse on every bar downbeat
        if (inBar === 0) {
          this.playColdPulse(root, inst.bus, 1.15, 0.22, when);
          this.playImpact(52, inst.bus, 0.42, 0.24, when);
          if (barIdx % 2 === 0) {
            this.playSwell(root * 2, inst.bus, 3.8, 0.08, when);
          }
        } else if (inBar === 3) {
          // Soft wooden loom shuttle tap on the 6/8 sway accent
          this.playBoneClick(shuttlePan, 0.12, when, 1850);
        }
      });
    }, fadeTime);
  },

  playBoss(fadeTime = 1.5) {
    return this.playTheZealot(fadeTime);
  },

  playBossTheme(type: 'Zealot' | 'The Begotten' | 'The Weaver', fadeTime = 1.5) {
    if (type === 'Zealot') return this.playTheZealot(fadeTime);
    if (type === 'The Begotten') return this.playTheBegotten(fadeTime);
    return this.playTheWeaver(fadeTime);
  },

  // =========================================================================
  // 4. THE OSSIFEX: DRAWN-OUT OSSUARY PROCESSION (52 BPM, 37s Full Arc)
  // =========================================================================
  playFinalBoss(fadeTime = 2.0) {
    void this.loadSampleBuffer('assets/audio/boss_bloodmoon.ogg');
    this.transitionToSample('finalboss', 'assets/audio/boss_bonelord.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const organEcho = this.createEchoBus(inst, 0.52, 0.26, 860);
      const bellPan = this.createPanNode(organEcho, -0.26);
      const pianoPan = this.createPanNode(organEcho, 0.24);
      const bonePan = this.createPanNode(inst.bus, 0.28);

      // 8-bar solemn cathedral progression (each chord holds for a full 4.6s measure)
      const funeralChords: Record<number, number[]> = {
        0:  [146.83, 220.0, 293.66, 349.23],  // Dm
        8:  [116.54, 174.61, 233.08, 293.66], // Bb
        16: [196.0,  233.08, 293.66, 392.0],  // Gm
        24: [138.59, 220.0, 277.18, 329.63],  // A7/C#
        32: [146.83, 220.0, 293.66, 349.23],  // Dm
        40: [155.56, 233.08, 311.13, 392.0],  // Eb (Neapolitan weight)
        48: [138.59, 174.61, 207.65, 277.18], // C#dim7
        56: [110.0,  164.81, 220.0, 277.18],  // A7
      };

      const pedalRoots: Record<number, number> = {
        0: 73.42, 8: 58.27, 16: 49.0, 24: 55.0,
        32: 73.42, 40: 77.78, 48: 69.3, 56: 55.0,
      };

      // Distant bronze bells tolling across the nave
      const steepleBells: Record<number, number> = {
        0:  587.33, // D5
        16: 466.16, // Bb4
        32: 587.33, // D5
        40: 622.25, // Eb5
        56: 554.37, // C#5
      };

      // Sparse B-section felt-piano lament (gives the 37s loop a slow emotional turn)
      const lamentNotes: Record<number, number[]> = {
        36: [293.66, 440.0],
        44: [311.13, 392.0],
        52: [277.18, 349.23],
        60: [220.0,  329.63],
      };

      // True 52 BPM 8th-note grid (~0.5769s per step; 64 steps = ~36.9s drawn-out procession)
      this.scheduleLoop(inst, 0.5769, 64, (step: number, when: number) => {
        if (funeralChords[step]) {
          this.playOrgan(funeralChords[step], organEcho, 4.1, 0.21, when, 920);
        }
        if (pedalRoots[step]) {
          this.playColdPulse(pedalRoots[step], inst.bus, 2.8, 0.27, when);
        }
        if (steepleBells[step]) {
          this.playBell(steepleBells[step], bellPan, 3.4, 0.12, when);
        }
        if (lamentNotes[step]) {
          this.playSynthPiano(lamentNotes[step], pianoPan, 2.6, 0.15, when);
        }
        if (step === 32 || step === 48) {
          this.playSwell(step === 32 ? 146.83 : 138.59, inst.bus, 4.4, 0.09, when);
        }

        // Measured, heavy funeral pace
        const inBar = step % 8;
        if (inBar === 0) {
          this.playImpact(40, inst.bus, 0.85, 0.44, when);
        } else if (inBar === 4) {
          this.playBoneClick(bonePan, 0.18, when, 2050);
        } else if (inBar === 6 && step >= 32) {
          this.playBoneClick(bonePan, 0.09, when, 2450);
        }
      });
    }, fadeTime);
  },

  // =========================================================================
  // 5. PHASE 3: THE BLOOD MOON (64 BPM Unified Slow-Burn Eclipse, 30s Arc)
  // =========================================================================
  playFinalBossPhase3(fadeTime = 0.8) {
    this.transitionToSample('bloodmoon-phase3', 'assets/audio/boss_bloodmoon.ogg', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const cathedralEcho = this.createEchoBus(inst, 0.46, 0.26, 1020);
      const leadPan = this.createPanNode(cathedralEcho, -0.18);
      const chimePan = this.createPanNode(cathedralEcho, 0.3);
      const bellPan = this.createPanNode(cathedralEcho, -0.32);
      const bonePan = this.createPanNode(inst.bus, 0.24);

      // 8-bar apocalyptic cathedral progression — one cohesive tempo, zero frantic layering
      const organWalls: Record<number, number[]> = {
        0:  [146.83, 220.0, 293.66, 349.23],  // Dm
        8:  [116.54, 174.61, 233.08, 293.66], // Bb
        16: [196.0,  233.08, 293.66, 392.0],  // Gm
        24: [110.0,  164.81, 233.08, 277.18], // A7(b9)
        32: [155.56, 196.0, 233.08, 311.13],  // Eb (Blood Moon lift)
        40: [130.81, 196.0, 233.08, 311.13],  // Cm7
        48: [138.59, 174.61, 207.65, 277.18], // C#dim7
        56: [110.0,  146.83, 220.0, 329.63],  // A7sus4
        60: [110.0,  138.59, 233.08, 277.18], // A7(b9) resolve
      };

      const barRoots = [73.42, 58.27, 49.0, 55.0, 77.78, 65.41, 69.3, 55.0];

      // Stately, mournful wooden-flute lead singing slowly above the organ
      const eclipseLead: Record<number, [number, number]> = {
        2:  [440.0,  1.25], // A4
        5:  [466.16, 0.85], // Bb4
        7:  [440.0,  0.48], // A4
        8:  [349.23, 1.55], // F4
        14: [329.63, 0.85], // E4
        16: [392.0,  1.45], // G4
        20: [466.16, 1.15], // Bb4
        24: [440.0,  1.4],  // A4
        28: [329.63, 1.1],  // E4
        32: [466.16, 1.45], // Bb4
        36: [622.25, 1.25], // Eb5 (climax peak)
        40: [587.33, 1.25], // D5
        44: [523.25, 1.15], // C5
        48: [554.37, 1.65], // C#5
        54: [440.0,  0.9],  // A4
        56: [587.33, 1.35], // D5
        60: [554.37, 1.35], // C#5
      };

      // Sparse haunted celesta answers echoing in the pauses
      const celestaEchoes: Record<number, number> = {
        12: 587.33, // D5
        22: 523.25, // C5
        30: 554.37, // C#5
        46: 622.25, // Eb5
        52: 698.46, // F5
      };

      // Heavy steeple bells on major harmonic shifts
      const eclipseBells: Record<number, number> = {
        0:  587.33,
        16: 392.0,
        32: 622.25,
        48: 554.37,
      };

      // Slow, deliberate 64 BPM 8th-note grid (~0.4688s per step; 64 steps = 30.0s full cycle)
      this.scheduleLoop(inst, 0.4688, 64, (step: number, when: number) => {
        const barIdx = Math.floor(step / 8);
        const inBar = step % 8;
        const root = barRoots[barIdx];

        if (organWalls[step]) {
          const wallDur = step === 56 || step === 60 ? 1.7 : 3.45;
          this.playOrgan(organWalls[step], cathedralEcho, wallDur, 0.22, when, 1040);
        }

        if (eclipseLead[step]) {
          const [freq, dur] = eclipseLead[step];
          this.playFlute(freq, leadPan, dur, 0.16, when);
        }

        if (celestaEchoes[step]) {
          this.playMusicBox(celestaEchoes[step], chimePan, 2.4, 0.095, when);
        }

        if (eclipseBells[step]) {
          this.playBell(eclipseBells[step], bellPan, 3.1, 0.12, when);
        }

        // Bowed low strings swelling in during the Blood Moon B-section
        if (step === 32 || step === 48) {
          this.playStrings([root * 2, root * 3], inst.bus, 4.2, 0.12, when);
        }

        // Steady, inexorable quarter-note sub-bass pulse (every 2 steps = 64 BPM)
        if (inBar % 2 === 0) {
          this.playColdPulse(root, inst.bus, 0.82, inBar === 0 ? 0.28 : 0.2, when);
        }

        // Heavy, unhurried ritual war-drums & dry ossuary bone cracks
        if (inBar === 0) {
          this.playImpact(40, inst.bus, 0.72, 0.46, when);
        } else if (inBar === 4) {
          this.playImpact(48, inst.bus, 0.46, 0.3, when);
          this.playBoneClick(bonePan, 0.24, when, 2150);
        } else if (inBar === 7 && (barIdx === 3 || barIdx === 7)) {
          // Single heavy pickup thud leading into the next 4-bar turn
          this.playImpact(44, inst.bus, 0.38, 0.34, when);
        } else if (inBar === 2 || inBar === 6) {
          this.playBoneClick(bonePan, 0.09, when, 2550);
        }
      });
    }, fadeTime);
  },

  // =========================================================================
  // THE TITLE — a flooded tomb (scripts/build-title-music.mjs). Nowhere else but on the main menu.
  // =========================================================================
  playTitle(fadeTime = 1.8) {
    this.transitionToSample('title', 'assets/audio/tomb_ambient.ogg', (inst: TrackInstance) => {
      [73.42, 110.0].forEach((freq) => this.playSwell(freq, inst.bus, 9, 0.09));
      this.scheduleLoop(inst, 1.15, 16, (step: number, when: number) => {
        if (step % 8 === 0) this.playSwell(step ? 77.78 : 73.42, inst.bus, 9, 0.09, when);
      });
    }, fadeTime);
  },

  // =========================================================================
  // MAIN MENU — Stripped-Down Map Theme (Heard Through the Cabin Threshold)
  // =========================================================================
  playMenu(fadeTime = 2.2) {
    this.transitionToSample(
      'menu',
      'assets/audio/map_theme.ogg',
      (inst: TrackInstance) => {
        if (!this.ctx) return;
        // Stripped-down fallback matching playCabin's D-minor stillness
        const droneFilter = this.ctx.createBiquadFilter();
        droneFilter.type = 'lowpass';
        droneFilter.frequency.value = 115;

        const subGain = this.ctx.createGain();
        subGain.gain.value = 0.085;
        droneFilter.connect(subGain);
        subGain.connect(inst.bus);
        inst.nodes.push(droneFilter, subGain);

        [73.42, 110.0].forEach((f) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = f;
          osc.connect(droneFilter);
          osc.start();
          inst.nodes.push(osc);
        });

        const chimeEcho = this.createEchoBus(inst, 0.58, 0.38, 980);
        const sparseNotes: Record<number, number> = {
          0: 587.33,
          10: 440.0,
          18: 523.25,
          26: 293.66,
        };
        this.scheduleLoop(inst, 0.62, 32, (step: number, when: number) => {
          if (sparseNotes[step]) {
            this.playMusicBox(sparseNotes[step], chimeEcho, 2.8, 0.055, when);
          }
        });
      },
      fadeTime,
      (src: AudioBufferSourceNode, inst: TrackInstance) => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Strip low-end weight and veil upper sheen so it reads as a sparser prelude to map_theme.ogg
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(155, now);
        hp.Q.setValueAtTime(0.6, now);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(820, now);
        lp.Q.setValueAtTime(0.75, now);

        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.07, now);
        lfoGain.gain.setValueAtTime(140, now);
        lfo.connect(lfoGain);
        lfoGain.connect(lp.frequency);
        lfo.start(now);

        const dryTrim = this.ctx.createGain();
        dryTrim.gain.setValueAtTime(0.78, now);

        const echo = this.createEchoBus(inst, 0.54, 0.32, 850);
        const wetSend = this.ctx.createGain();
        wetSend.gain.setValueAtTime(0.24, now);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(dryTrim);
        dryTrim.connect(inst.bus);

        lp.connect(wetSend);
        wetSend.connect(echo);

        inst.nodes.push(hp, lp, lfo, lfoGain, dryTrim, wetSend);
      }
    );
  },

  // =========================================================================
  // GAME OVER — Extinguished Candle (Minimal D Phrygian / Minor Dirge, ~48 BPM)
  // =========================================================================
  playGameOver(fadeTime = 2.0) {
    this.transitionTo('gameover', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const echo = this.createEchoBus(inst, 0.62, 0.45, 920);
      const pianoPan = this.createPanNode(echo, -0.18);
      const bellPan = this.createPanNode(inst.bus, 0.14);

      const darkPads: Record<number, number[]> = {
        0:  [73.42, 146.83, 174.61],  // Dm
        8:  [58.27, 116.54, 174.61],  // Bb
        16: [65.41, 130.81, 155.56],  // Cm
        24: [55.0, 110.0, 155.56],    // A(b5) hollow cadence
      };

      const fallingNotes: Record<number, number> = {
        2:  349.23, // F4
        5:  329.63, // E4
        10: 293.66, // D4
        14: 233.08, // Bb3
        18: 261.63, // C4
        21: 233.08, // Bb3
        25: 220.0,  // A3
        29: 146.83, // D3
      };

      this.scheduleLoop(inst, 0.625, 32, (step: number, when: number) => {
        if (darkPads[step]) {
          this.playStrings(darkPads[step], inst.bus, 5.4, 0.058, when);
        }
        if (fallingNotes[step]) {
          this.playSynthPiano([fallingNotes[step]], pianoPan, 3.2, 0.055, when);
        }
        if (step === 0) {
          this.playBell(146.83, bellPan, 4.8, 0.045, when);
        } else if (step === 16) {
          this.playBell(130.81, bellPan, 4.4, 0.032, when);
        }
      });
    }, fadeTime);
  },

  // =========================================================================
  // GAME WON — Ritual Concluded (Solemn D Major / Lydian Catharsis, ~66 BPM)
  // =========================================================================
  playVictory(fadeTime = 2.2) {
    this.transitionTo('victory', (inst: TrackInstance) => {
      if (!this.ctx) return;
      const echo = this.createEchoBus(inst, 0.48, 0.36, 1550);
      const chimePan = this.createPanNode(echo, 0.26);
      const flutePan = this.createPanNode(echo, -0.24);
      const bellPan = this.createPanNode(inst.bus, 0.08);

      const organChords: Record<number, number[]> = {
        0:  [146.83, 220.0, 293.66, 369.99],  // Dmaj
        8:  [138.59, 220.0, 277.18, 329.63],  // A/C#
        16: [123.47, 185.0, 246.94, 293.66],  // Bm
        24: [98.0, 196.0, 246.94, 369.99],    // Gmaj7
      };

      const stringPads: Record<number, number[]> = {
        0:  [146.83, 293.66, 440.0],          // D open fifth
        16: [123.47, 246.94, 369.99],         // Bm open fifth
        24: [110.0, 220.0, 329.63],           // A warm lift
      };

      const dawnFlute: Record<number, [number, number]> = {
        2:  [369.99, 2.2], // F#4
        6:  [440.0, 2.0],  // A4
        10: [554.37, 2.4], // C#5
        14: [493.88, 1.8], // B4
        18: [440.0, 2.4],  // A4
        22: [369.99, 2.0], // F#4
        26: [329.63, 2.2], // E4
        29: [293.66, 2.8], // D4
      };

      const harpArp: Record<number, number> = {
        0:  587.33, // D5
        4:  739.99, // F#5
        8:  659.25, // E5
        12: 554.37, // C#5
        16: 587.33, // D5
        20: 739.99, // F#5
        24: 783.99, // G5
        28: 659.25, // E5
      };

      this.scheduleLoop(inst, 0.454, 32, (step: number, when: number) => {
        if (organChords[step]) {
          this.playOrgan(organChords[step], inst.bus, 3.9, 0.048, when, 1450);
        }
        if (stringPads[step]) {
          this.playStrings(stringPads[step], inst.bus, 5.2, 0.056, when);
        }
        if (dawnFlute[step]) {
          const [freq, dur] = dawnFlute[step];
          this.playFlute(freq, flutePan, dur, 0.06, when);
        }
        if (harpArp[step]) {
          this.playMusicBox(harpArp[step], chimePan, 2.6, 0.042, when);
        }
        if (step === 0) {
          this.playBell(587.33, bellPan, 3.8, 0.036, when);
        } else if (step === 16) {
          this.playBell(440.0, bellPan, 3.6, 0.03, when);
        }
      });
    }, fadeTime);
  },
};

const chiptuneAudio = ChiptuneAudio;

// =========================================================================
// DRY, PUNCHY CLOSE-MIC TABLETOP FOLEY ENGINE (Dedicated Saturated SFX Bus)
// =========================================================================
export type SoundEffectType =
  | 'draw'
  | 'sacrifice'
  | 'play'
  | 'hit'
  | 'heavy_hit'
  | 'gut_punch'
  | 'drive_home'
  | 'bell'
  | 'bone'
  | 'defeat'
  | 'victory'
  | 'armor'
  | 'blood_fill'
  | 'blood_drain'
  | 'flip'
  | 'cauldron_boil'
  | 'needle_stitch'
  | 'whoosh'
  | 'talisman_prick'
  | 'stamp_press'
  | 'stone_move'
  | 'pawn_land'
  | 'curtain_draw'
  | 'curtain_part'
  | 'velvet_draw'
  | 'velvet_slam'
  | 'velvet_part'
  | 'door_grind'
  | 'door_slam'
  | 'door_open'
  | 'sheep_baa'
  | 'cauldron_devour'
  | 'overkill'
  | 'glass_shunt'
  | 'weaver_stitch'
  | 'ritual_begin'
  | 'item_hat_rabbit'
  | 'item_hat_stone'
  | 'item_bone_horn'
  | 'item_joker_stamp'
  | 'item_matchbook_fire'
  | 'item_matchbook_stone'
  | 'item_coin_purse'
  | 'item_crucifix_sever'
  | 'item_crucifix_eclipse'
  | 'item_crucifix_inert'
  | 'item_loaded_die'
  | 'item_bronze_acorn'
  // An event's arrival (components/event/eventArrivals.ts)
  | 'basin_fill'
  | 'bubble_burst'
  | 'candle_catch'
  | 'slab_grind'
  | 'anvil_drop'
  | 'thread_snap'
  | 'thread_pull'
  | 'cloth_pull'
  | 'press_creak'
  | 'hooves'
  | 'set_down'
  | 'slab_drop'
  | 'cloth_drop'
  | 'seal_press'
  | 'eyes_open'
  // One stitch of the poppet's seams (components/event/PoppetSewing.tsx) or of the Weaver's name
  | 'stitch_once'
  // A boss's entrance (components/boss/bossEntrances.ts)
  | 'church_bell'
  | 'brand_burn'
  | 'candles_out'
  | 'shears_cut'
  | 'bone_grip'
  | 'bones_roll'
  // The picture breaks and mends (components/GlitchCut.tsx)
  | 'glitch_break'
  | 'glitch_mend';

export const playSound = (type: SoundEffectType) => {
  try {
    const sfxMult = typeof ChiptuneAudio.sfxVolume === 'number' ? ChiptuneAudio.sfxVolume : 0.5;
    if (sfxMult <= 0) return;

    if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
    const ctx: AudioContext | null = ChiptuneAudio.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const dest: AudioNode = ChiptuneAudio.sfxBus || ctx.destination;
    const now = ctx.currentTime;
    const jitter = 0.95 + Math.random() * 0.1;

    const crispNoise = (
      dur: number,
      filterType: BiquadFilterType,
      freqStart: number,
      freqEnd: number,
      q: number,
      vol: number,
      delay = 0,
      useBrown = false,
      attack = 0.002
    ) => {
      if (!ChiptuneAudio.whiteNoiseBuffer || !ChiptuneAudio.noiseBuffer) ChiptuneAudio.init();
      const buf = useBrown ? ChiptuneAudio.noiseBuffer : ChiptuneAudio.whiteNoiseBuffer;
      if (!buf) return;

      const srcNode = ctx.createBufferSource();
      srcNode.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, now + delay);
      filter.frequency.setValueAtTime(freqStart, now + delay);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + delay + dur);

      const gain = ctx.createGain();
      const atk = Math.min(attack, dur * 0.45);
      gain.gain.setValueAtTime(0.0008, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      srcNode.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      const maxOffset = Math.max(0.01, buf.duration - dur - 0.02);
      srcNode.start(now + delay, Math.random() * maxOffset, dur + 0.02);
    };

    const dryTone = (
      wave: OscillatorType,
      freqStart: number,
      freqEnd: number,
      dur: number,
      vol: number,
      delay = 0,
      lpCutoff?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + delay + dur);

      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

      if (lpCutoff) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(lpCutoff, now + delay);
        osc.connect(lp);
        lp.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(dest);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.012);
    };

    if (type === 'draw') {
      // Dry card-stock slide pulled off a deck (pure paper friction + crisp edge release)
      crispNoise(0.055, 'bandpass', 1800 * jitter, 3100 * jitter, 1.4, 0.58, 0, false, 0.008);
      crispNoise(0.032, 'highpass', 3200 * jitter, 2400 * jitter, 0.8, 0.36, 0.022, false, 0.002);
    } else if (type === 'flip') {
      // Dry 350gsm playing-card bend & paper flick (low-Q broadband paper, zero metallic ring)
      crispNoise(0.042, 'bandpass', 980 * jitter, 1950 * jitter, 0.72, 0.62, 0, false, 0.009);
      crispNoise(0.028, 'bandpass', 1750 * jitter, 1150 * jitter, 0.85, 0.56, 0.024, false, 0.002);
      crispNoise(0.034, 'lowpass', 2100 * jitter, 900 * jitter, 0.7, 0.26, 0.032, true, 0.004);
    } else if (type === 'whoosh') {
      // Heavy billowing smoke curtain roll (subdued volume, pure low-passed brown noise swell)
      crispNoise(0.64, 'lowpass', 140 * jitter, 370 * jitter, 0.7, 0.46, 0, true, 0.22);
      crispNoise(0.52, 'lowpass', 340 * jitter, 125 * jitter, 0.7, 0.38, 0.18, true, 0.14);
      crispNoise(0.40, 'bandpass', 230 * jitter, 420 * jitter, 0.65, 0.2, 0.08, true, 0.16);
    } else if (type === 'talisman_prick') {
      // Sharp needle prick + taut wet snap + stone bezel lock (no chiptune sweep)
      ChiptuneAudio.duckMusic?.(0.62, 0.22);
      crispNoise(0.018, 'bandpass', 4100 * jitter, 2200 * jitter, 3.8, 0.85, 0, false, 0.001);
      crispNoise(0.048, 'bandpass', 880 * jitter, 340 * jitter, 2.2, 0.68, 0.014, true, 0.002);
      dryTone('sine', 135 * jitter, 78 * jitter, 0.075, 0.72, 0.014);
      crispNoise(0.035, 'bandpass', 1550 * jitter, 900 * jitter, 3.4, 0.48, 0.055, false, 0.002);
    } else if (type === 'cauldron_boil') {
      // Wet boiling blood cauldron: Minnaert liquid bubble bursts + wet splash & simmer steam
      ChiptuneAudio.duckMusic?.(0.58, 0.68);
      const bubble = (fStart: number, fEnd: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fEnd * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.01);
      };
      // Wet plunge splash + simmering steam bed
      crispNoise(0.14, 'bandpass', 1400 * jitter, 3200 * jitter, 1.6, 0.56, 0, false, 0.008);
      crispNoise(0.58, 'bandpass', 2200 * jitter, 3600 * jitter, 1.4, 0.24, 0.04, false, 0.08);
      // Staggered rolling liquid boil bubbles
      bubble(210, 490, 0.055, 0.42, 0.02);
      bubble(320, 740, 0.042, 0.36, 0.09);
      bubble(185, 440, 0.062, 0.44, 0.16);
      bubble(410, 880, 0.036, 0.32, 0.24);
      bubble(250, 590, 0.052, 0.4, 0.31);
      bubble(360, 790, 0.044, 0.34, 0.41);
      bubble(230, 520, 0.058, 0.38, 0.50);
    } else if (type === 'stamp_press') {
      // Heavy iron platen slam + wet Goobert slime/ink squelch & viscous bubble squeeze
      ChiptuneAudio.duckMusic?.(0.56, 0.42);
      const squelchBubble = (fStart: number, fEnd: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fEnd * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.01);
      };
      // 1. Iron press clunk
      crispNoise(0.045, 'bandpass', 1200 * jitter, 420 * jitter, 2.2, 0.68, 0, false, 0.002);
      dryTone('sine', 138 * jitter, 68 * jitter, 0.075, 0.72, 0);
      // 2. Wet viscous ooze squelch (formant sweep + wet splatter + bubble pops)
      crispNoise(0.24, 'bandpass', 520 * jitter, 1850 * jitter, 4.8, 0.68, 0.035, false, 0.025);
      crispNoise(0.18, 'bandpass', 2400 * jitter, 980 * jitter, 3.6, 0.54, 0.09, false, 0.02);
      squelchBubble(190, 540, 0.065, 0.44, 0.05);
      squelchBubble(340, 820, 0.048, 0.38, 0.11);
      squelchBubble(260, 660, 0.055, 0.4, 0.18);
      squelchBubble(440, 960, 0.04, 0.32, 0.25);
    } else if (type === 'needle_stitch') {
      // 3-pass bone-needle pierce & taut sinew draw spanning the ~950ms Weaver stitching animation
      ChiptuneAudio.duckMusic?.(0.54, 0.92);
      const stitchStarts = [0, 0.27, 0.55];
      stitchStarts.forEach((t, idx) => {
        const pitchStep = 1 + idx * 0.08;
        // 1. Sharp bone-needle puncture through taut hide/fabric
        crispNoise(0.022, 'bandpass', 2200 * jitter * pitchStep, 1150 * jitter, 1.4, 0.9, t, false, 0.001);
        crispNoise(0.042, 'bandpass', 480 * jitter, 210 * jitter, 1.6, 0.78, t + 0.002, true, 0.002);
        // 2. Audible sinew/thread zip pulled tight across the canvas
        crispNoise(0.145, 'bandpass', 1350 * jitter * pitchStep, 2950 * jitter * pitchStep, 1.5, 0.72, t + 0.032, false, 0.018);
        crispNoise(0.11, 'bandpass', 720 * jitter * pitchStep, 1380 * jitter, 1.4, 0.44, t + 0.04, true, 0.015);
      });
      // Final knot cinch snap as the effigy locks together
      crispNoise(0.028, 'bandpass', 2650 * jitter, 1400 * jitter, 1.8, 0.85, 0.79, false, 0.001);
      crispNoise(0.052, 'lowpass', 420 * jitter, 180 * jitter, 1.0, 0.72, 0.792, true, 0.002);
    } else if (type === 'play') {
      // Flat card-stock slap onto a felt/wood table (trapped-air paper smack + dry edge slide, zero axe/wood thwack)
      crispNoise(0.024, 'bandpass', 1350 * jitter, 2350 * jitter, 0.8, 0.68, 0, false, 0.003);
      crispNoise(0.018, 'bandpass', 2200 * jitter, 1180 * jitter, 0.9, 0.82, 0.012, false, 0.001);
      crispNoise(0.032, 'lowpass', 680 * jitter, 260 * jitter, 0.75, 0.58, 0.014, true, 0.002);
    } else if (type === 'sacrifice') {
      // Visceral ritual sever & blood splash (sits squarely above 95Hz HPF so it cuts through cleanly)
      ChiptuneAudio.duckMusic?.(0.52, 0.32);
      // 1. Sharp blade / parchment tear
      crispNoise(0.042, 'bandpass', 3600 * jitter, 1250 * jitter, 2.0, 0.96, 0, false, 0.001);
      // 2. Heavy meaty sever thud (brown noise body + short punch above HPF)
      crispNoise(0.16, 'bandpass', 460 * jitter, 165 * jitter, 1.4, 1.0, 0.018, true, 0.002);
      dryTone('sine', 158 * jitter, 82 * jitter, 0.095, 0.85, 0.018);
      // 3. Wet blood spatter & ritual drain tail
      crispNoise(0.14, 'bandpass', 1850 * jitter, 520 * jitter, 2.6, 0.72, 0.042, false, 0.008);
      crispNoise(0.09, 'bandpass', 1150 * jitter, 380 * jitter, 4.5, 0.56, 0.11, true, 0.006);
    } else if (type === 'hit') {
      // Meaty flesh slap + crisp dry bone snap + subtle wet sinew crunch
      ChiptuneAudio.duckMusic?.(0.62, 0.2);
      // 1. Heavy meat thud (low flesh punch + damped low-mid body)
      dryTone('sine', 155 * jitter, 68 * jitter, 0.085, 0.96, 0);
      crispNoise(0.095, 'lowpass', 360 * jitter, 130 * jitter, 0.9, 1.0, 0, true, 0.002);
      // 2. Wet flesh smack (mid-band formant slap)
      crispNoise(0.042, 'bandpass', 920 * jitter, 380 * jitter, 2.1, 0.88, 0.003, true, 0.002);
      // 3. Sharp dry bone crack (tight calcium transient + micro-splinter)
      crispNoise(0.015, 'bandpass', 2450 * jitter, 1550 * jitter, 4.2, 0.84, 0.006, false, 0.001);
      crispNoise(0.024, 'bandpass', 1720 * jitter, 940 * jitter, 3.4, 0.62, 0.019, false, 0.001);
      // 4. Short wet tissue settle
      crispNoise(0.055, 'bandpass', 1280 * jitter, 540 * jitter, 3.8, 0.36, 0.026, false, 0.006);
    } else if (type === 'heavy_hit') {
      // Brutal visceral flesh impact + two-stage bone fracture + deep wet crunch
      ChiptuneAudio.duckMusic?.(0.46, 0.3);
      // 1. Deep heavy flesh slam
      dryTone('sine', 138 * jitter, 56 * jitter, 0.135, 1.0, 0);
      crispNoise(0.16, 'lowpass', 320 * jitter, 110 * jitter, 0.85, 1.0, 0, true, 0.002);
      // 2. Wet visceral meat slap
      crispNoise(0.072, 'bandpass', 840 * jitter, 310 * jitter, 2.2, 0.96, 0.004, true, 0.002);
      // 3. Primary bone break + staggered secondary splinter
      crispNoise(0.018, 'bandpass', 2350 * jitter, 1350 * jitter, 4.0, 0.95, 0.007, false, 0.001);
      crispNoise(0.022, 'bandpass', 2950 * jitter, 1680 * jitter, 4.6, 0.78, 0.028, false, 0.001);
      crispNoise(0.036, 'bandpass', 1480 * jitter, 680 * jitter, 3.2, 0.74, 0.034, false, 0.002);
      // 4. Wet gore/sinew tear tail
      crispNoise(0.095, 'bandpass', 1380 * jitter, 440 * jitter, 4.2, 0.48, 0.038, false, 0.008);
    } else if (type === 'gut_punch') {
      // Laid under a hit that reaches the player: a deep body blow, the breath knocked out, one hard heartbeat after
      ChiptuneAudio.duckMusic?.(0.3, 0.42);
      dryTone('sine', 148 * jitter, 62 * jitter, 0.26, 0.95, 0); // the bus cuts below 95Hz, so the weight sits just above
      dryTone('triangle', 190 * jitter, 62 * jitter, 0.09, 0.5, 0, 420);
      crispNoise(0.2, 'lowpass', 240 * jitter, 90 * jitter, 0.8, 0.85, 0, true, 0.002);
      crispNoise(0.15, 'bandpass', 620 * jitter, 260 * jitter, 1.3, 0.22, 0.05, false, 0.03);
      dryTone('sine', 118 * jitter, 78 * jitter, 0.13, 0.7, 0.27);
    } else if (type === 'drive_home') {
      // Laid under the player's own direct hit: shorter and tighter, a stake struck into hard ground
      ChiptuneAudio.duckMusic?.(0.42, 0.26);
      dryTone('sine', 150 * jitter, 52 * jitter, 0.17, 0.9, 0);
      dryTone('triangle', 330 * jitter, 120 * jitter, 0.05, 0.42, 0, 900);
      crispNoise(0.11, 'lowpass', 420 * jitter, 130 * jitter, 0.9, 0.8, 0, true, 0.001);
      crispNoise(0.03, 'bandpass', 1900 * jitter, 900 * jitter, 2.6, 0.4, 0.004, false, 0.001);
    } else if (type === 'blood_fill') {
      // Wet liquidy/bubbling blood pulse surging up the glass tube (Minnaert bubbles + wet fizz, zero woody knock)
      ChiptuneAudio.duckMusic?.(0.76, 0.1);
      const bPop = (fStart: number, fEnd: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fEnd * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.008);
      };
      bPop(290, 680, 0.038, 0.56, 0);
      bPop(460, 960, 0.032, 0.44, 0.022);
      crispNoise(0.055, 'bandpass', 2200 * jitter, 3800 * jitter, 2.8, 0.36, 0.004, false, 0.006);
    } else if (type === 'blood_drain') {
      // Wet gurgling negative-pressure siphon draining down the glass tube (falling bubble cluster + wet slurp)
      ChiptuneAudio.duckMusic?.(0.76, 0.12);
      const bDrain = (fStart: number, fEnd: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fEnd * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.008);
      };
      // Each bubble detaches upward slightly while the sequence drops in pitch like an emptying drain
      bDrain(520, 740, 0.028, 0.46, 0);
      bDrain(310, 490, 0.036, 0.54, 0.024);
      bDrain(195, 310, 0.042, 0.44, 0.048);
      crispNoise(0.068, 'bandpass', 2800 * jitter, 1150 * jitter, 2.6, 0.34, 0.005, false, 0.008);
    } else if (type === 'glass_shunt') {
      // Turn 1 (+4) Arterial Shunt: forged-brass clamp snap + blown-glass crystalline fracture + pressurized arterial vent hiss
      ChiptuneAudio.duckMusic?.(0.66, 0.22);
      // 1. Forged-brass latch snap thump
      const latchOsc = ctx.createOscillator();
      const latchGain = ctx.createGain();
      latchOsc.type = 'triangle';
      latchOsc.frequency.setValueAtTime(195 * jitter, now);
      latchOsc.frequency.exponentialRampToValueAtTime(62 * jitter, now + 0.055);
      latchGain.gain.setValueAtTime(0.001, now);
      latchGain.gain.linearRampToValueAtTime(0.46, now + 0.003);
      latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      latchOsc.connect(latchGain);
      latchGain.connect(dest);
      latchOsc.start(now);
      latchOsc.stop(now + 0.072);

      // 2. Staggered blown-glass crystalline crack & shard tinkles
      const glassPing = (freq: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.94 * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.0018);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.008);
      };
      glassPing(2680, 0.085, 0.34, 0.0);
      glassPing(4120, 0.072, 0.28, 0.008);
      glassPing(5480, 0.058, 0.22, 0.017);
      glassPing(3340, 0.095, 0.16, 0.044);
      glassPing(4890, 0.065, 0.13, 0.078);

      // 3. Sharp fracture crack + pressurized arterial blood mist spray
      crispNoise(0.032, 'highpass', 3200 * jitter, 5800 * jitter, 1.4, 0.42, 0.002, false, 0.0);
      crispNoise(0.145, 'bandpass', 4100 * jitter, 1350 * jitter, 2.2, 0.36, 0.006, false, 0.014);
    } else if (type === 'weaver_stitch') {
      // Multi-beat Sanguine Stitching choreography (2.05s):
      // Beat 1 (0.00s): Loom warp tension creak & sinew guide-thread lash
      // Beat 2 (0.68s): Razor-sharp shears SNIP bisecting the converging twins
      // Beat 3 (0.92s..1.64s): 5 crisp rhythmic bone-needle pierces & taut sinew zip pulls
      // Beat 4 (1.80s): Visceral final knot cinch thud & occult harmonic resonance
      ChiptuneAudio.duckMusic?.(0.55, 2.15);

      // Beat 1: Taut warp-string pull & low wood creak
      const tensionOsc = ctx.createOscillator();
      const tensionGain = ctx.createGain();
      tensionOsc.type = 'sawtooth';
      const tensionLp = ctx.createBiquadFilter();
      tensionLp.type = 'lowpass';
      tensionLp.frequency.setValueAtTime(340, now);
      tensionLp.frequency.exponentialRampToValueAtTime(920, now + 0.62);
      tensionOsc.frequency.setValueAtTime(92 * jitter, now);
      tensionOsc.frequency.exponentialRampToValueAtTime(148 * jitter, now + 0.62);
      tensionGain.gain.setValueAtTime(0.001, now);
      tensionGain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      tensionGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      tensionOsc.connect(tensionLp);
      tensionLp.connect(tensionGain);
      tensionGain.connect(dest);
      tensionOsc.start(now);
      tensionOsc.stop(now + 0.72);
      crispNoise(0.18, 'bandpass', 950, 2100, 3.0, 0.22, 0.015, false, 0.04);

      // Beat 2 (0.68s): Metallic shears SNIP
      const snipAt = now + 0.68;
      crispNoise(0.065, 'highpass', 3600 * jitter, 6400 * jitter, 1.8, 0.44, 0.002, false, 0.68);
      [2320, 3780].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * jitter, snipAt + idx * 0.01);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72 * jitter, snipAt + 0.085);
        g.gain.setValueAtTime(0.001, snipAt + idx * 0.01);
        g.gain.linearRampToValueAtTime(0.24 - idx * 0.05, snipAt + idx * 0.01 + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, snipAt + 0.095);
        osc.connect(g);
        g.connect(dest);
        osc.start(snipAt + idx * 0.01);
        osc.stop(snipAt + 0.11);
      });

      // Beat 3 (0.92s..1.64s): 5 crisp bone-needle pierces & sinew thread-pull zips
      const stitchTimes = [0.92, 1.09, 1.26, 1.43, 1.60];
      stitchTimes.forEach((delay, idx) => {
        const t = now + delay;
        const pitchRise = 1 + idx * 0.085;
        // Bone puncture click
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(620 * pitchRise * jitter, t);
        clickOsc.frequency.exponentialRampToValueAtTime(190 * jitter, t + 0.036);
        clickGain.gain.setValueAtTime(0.001, t);
        clickGain.gain.linearRampToValueAtTime(0.32, t + 0.002);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
        clickOsc.connect(clickGain);
        clickGain.connect(dest);
        clickOsc.start(t);
        clickOsc.stop(t + 0.048);
        // Taut sinew zip through flesh/parchment
        crispNoise(0.085, 'bandpass', 1800 * pitchRise, 3900 * pitchRise, 3.2, 0.26, 0.004, false, delay + 0.018);
      });

      // Beat 4 (1.79s): Final knot cinch thump + taut crimson cord snap
      const cinchAt = now + 1.79;
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(165, cinchAt);
      thudOsc.frequency.exponentialRampToValueAtTime(44, cinchAt + 0.19);
      thudGain.gain.setValueAtTime(0.001, cinchAt);
      thudGain.gain.linearRampToValueAtTime(0.55, cinchAt + 0.004);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, cinchAt + 0.22);
      thudOsc.connect(thudGain);
      thudGain.connect(dest);
      thudOsc.start(cinchAt);
      thudOsc.stop(cinchAt + 0.24);
      crispNoise(0.11, 'bandpass', 2400, 950, 2.0, 0.34, 0.003, false, 1.79);
    } else if (type === 'armor') {
      ChiptuneAudio.duckMusic?.(0.62, 0.2);
      // Heavy iron plate deflection & shatter (low-mid metal clunk + staggered plate crunch)
      const metalClank = (freq: number, modRatio: number, dur: number, vol: number, delay = 0) => {
        const car = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();

        car.type = 'triangle';
        mod.type = 'sine';
        car.frequency.setValueAtTime(freq, now + delay);
        mod.frequency.setValueAtTime(freq * modRatio, now + delay);

        modGain.gain.setValueAtTime(freq * 2.4, now + delay);
        modGain.gain.exponentialRampToValueAtTime(1, now + delay + dur * 0.55);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1950, now + delay);
        lp.frequency.exponentialRampToValueAtTime(420, now + delay + dur);

        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);

        mod.connect(modGain);
        modGain.connect(car.frequency);
        car.connect(lp);
        lp.connect(g);
        g.connect(dest);

        car.start(now + delay);
        mod.start(now + delay);
        car.stop(now + delay + dur + 0.02);
        mod.stop(now + delay + dur + 0.02);
      };

      crispNoise(0.045, 'bandpass', 1450 * jitter, 620 * jitter, 2.1, 0.72, 0, false, 0.001);
      dryTone('sine', 155 * jitter, 74 * jitter, 0.085, 0.72, 0);
      metalClank(295 * jitter, 2.37, 0.14, 0.52, 0);
      metalClank(442 * jitter, 3.14, 0.11, 0.34, 0.028);
      crispNoise(0.065, 'bandpass', 980 * jitter, 390 * jitter, 2.4, 0.52, 0.032, true, 0.002);
    } else if (type === 'bone') {
      // Crisp, dry skeletal clack: twin tight knocks with calcium wood resonance
      crispNoise(0.018, 'bandpass', 2450 * jitter, 1850 * jitter, 6.2, 0.78, 0, false, 0.001);
      crispNoise(0.022, 'bandpass', 1550 * jitter, 1180 * jitter, 5.5, 0.52, 0.002, true, 0.001);
      crispNoise(0.018, 'bandpass', 3250 * jitter, 2550 * jitter, 6.8, 0.62, 0.022, false, 0.001);
    } else if (type === 'stone_move') {
      // Lighter carved figurine stone-on-stone slide for board map movement
      ChiptuneAudio.duckMusic?.(0.72, 0.22);
      const grainOffsets = [0, 0.022, 0.048, 0.071, 0.098, 0.128, 0.156, 0.184];
      grainOffsets.forEach((off, idx) => {
        const fHi = (1150 + (idx % 3) * 420) * jitter;
        const fLo = (340 + (idx % 2) * 140) * jitter;
        crispNoise(0.026, 'bandpass', fHi, fHi * 0.82, 4.2, 0.36, off, false, 0.003);
        crispNoise(0.032, 'bandpass', fLo, fLo * 0.88, 3.0, 0.46, off, true, 0.004);
      });
      crispNoise(0.21, 'bandpass', 580 * jitter, 760 * jitter, 2.2, 0.42, 0.005, true, 0.015);
      crispNoise(0.022, 'bandpass', 1680 * jitter, 980 * jitter, 4.5, 0.68, 0.205, false, 0.001);
      crispNoise(0.042, 'bandpass', 460 * jitter, 220 * jitter, 2.8, 0.72, 0.206, true, 0.002);
    } else if (type === 'pawn_land') {
      // The map pawn set down hard on the slab: a stone knock with weight under it and a breath of grit after
      ChiptuneAudio.duckMusic?.(0.62, 0.2);
      dryTone('sine', 168 * jitter, 96 * jitter, 0.13, 0.85, 0);
      dryTone('triangle', 410 * jitter, 170 * jitter, 0.04, 0.4, 0, 1100);
      crispNoise(0.1, 'lowpass', 520 * jitter, 160 * jitter, 0.9, 0.8, 0, true, 0.001);
      crispNoise(0.02, 'bandpass', 1650 * jitter, 980 * jitter, 3.6, 0.55, 0.001, false, 0.001);
      crispNoise(0.12, 'bandpass', 2300 * jitter, 1500 * jitter, 1.1, 0.1, 0.035, false, 0.02);
    } else if (type === 'curtain_draw' || type === 'curtain_part') {
      // Duel drapes: a quick sweep of cloth, brass rings skipping along the rail, a soft pat as the hems meet
      const drawing = type === 'curtain_draw';
      const dur = drawing ? 0.32 : 0.38;
      crispNoise(dur, 'bandpass', (drawing ? 520 : 1250) * jitter, (drawing ? 1500 : 480) * jitter, 0.8, 0.5, 0, false, dur * 0.4);
      crispNoise(dur, 'lowpass', 260 * jitter, 420 * jitter, 0.7, 0.42, 0, true, dur * 0.3);
      (drawing ? [0.05, 0.11, 0.16, 0.205, 0.24, 0.27] : [0.03, 0.06, 0.1, 0.15, 0.215, 0.3]).forEach((off, i) => {
        const ring = (2350 + (i % 3) * 330) * jitter;
        dryTone('sine', ring, ring * 0.985, 0.045, 0.075, off);
        crispNoise(0.012, 'highpass', 3400 * jitter, 3000 * jitter, 0.8, 0.16, off, false, 0.001);
      });
      if (drawing) {
        crispNoise(0.09, 'lowpass', 460 * jitter, 150 * jitter, 0.8, 0.62, 0.3, true, 0.004);
        dryTone('sine', 150 * jitter, 100 * jitter, 0.08, 0.34, 0.3);
      }
    } else if (type === 'velvet_draw') {
      // Boss drapes: a great weight of velvet gathering speed, so the swell peaks just as it slams
      ChiptuneAudio.duckMusic?.(0.6, 0.56);
      crispNoise(0.58, 'lowpass', 130 * jitter, 520 * jitter, 0.8, 0.6, 0, true, 0.26);
      crispNoise(0.36, 'lowpass', 220 * jitter, 660 * jitter, 0.8, 1.1, 0.28, true, 0.16);
      crispNoise(0.36, 'bandpass', 320 * jitter, 980 * jitter, 0.9, 0.55, 0.3, false, 0.16);
      dryTone('triangle', 98 * jitter, 168 * jitter, 0.56, 0.16, 0, 420);
      [0.12, 0.25, 0.35, 0.43, 0.49, 0.53].forEach((off, i) => {
        const ring = (1180 + (i % 2) * 210) * jitter;
        dryTone('sine', ring, ring * 0.97, 0.06, 0.07 + i * 0.012, off);
      });
    } else if (type === 'velvet_slam') {
      // The drapes meet: one deep blow, the rail shuddering above it and the hall answering
      ChiptuneAudio.duckMusic?.(0.3, 0.6);
      dryTone('sine', 172 * jitter, 64 * jitter, 0.36, 1.0, 0);
      dryTone('triangle', 240 * jitter, 88 * jitter, 0.1, 0.5, 0, 700);
      crispNoise(0.26, 'lowpass', 520 * jitter, 110 * jitter, 0.9, 1.0, 0, true, 0.002);
      crispNoise(0.05, 'bandpass', 940 * jitter, 420 * jitter, 1.4, 0.55, 0.002, false, 0.001);
      [0.05, 0.085, 0.13, 0.19].forEach((off, i) => dryTone('sine', (1260 - i * 60) * jitter, 1120 * jitter, 0.07, 0.06 - i * 0.011, off));
      crispNoise(0.62, 'lowpass', 300 * jitter, 110 * jitter, 0.7, 0.62, 0.07, true, 0.05);
    } else if (type === 'velvet_part') {
      // Slow and heavy, dragging along the boards
      crispNoise(0.88, 'lowpass', 210 * jitter, 380 * jitter, 0.7, 0.62, 0, true, 0.3);
      crispNoise(0.56, 'bandpass', 620 * jitter, 290 * jitter, 0.8, 0.2, 0.16, false, 0.25);
      [0.16, 0.34, 0.5, 0.68].forEach((off, i) => dryTone('sine', (1150 + (i % 2) * 190) * jitter, 1080 * jitter, 0.055, 0.055, off));
    } else if (type === 'door_grind' || type === 'door_open') {
      // The dungeon's slabs dragged over grit; they have to be shouldered into motion when they open
      const opening = type === 'door_open';
      const dur = opening ? 0.42 : 0.33;
      ChiptuneAudio.duckMusic?.(0.6, dur);
      if (opening) {
        crispNoise(0.05, 'bandpass', 420 * jitter, 210 * jitter, 2, 0.8, 0, true, 0.002);
        dryTone('sine', 128 * jitter, 98 * jitter, 0.09, 0.5, 0);
      }
      const grains = Math.round(dur / 0.034);
      for (let i = 0; i < grains; i++) {
        const off = i * 0.034 + (i % 2) * 0.006;
        const strength = opening ? 1 - (i / grains) * 0.6 : 0.6 + (i / grains) * 0.4;
        crispNoise(0.044, 'bandpass', (270 + (i % 3) * 95) * jitter, (225 + (i % 2) * 60) * jitter, 2.6, 1.35 * strength, off, true, 0.006);
        crispNoise(0.026, 'bandpass', (760 + (i % 4) * 210) * jitter, 620 * jitter, 3.4, 0.46 * strength, off + 0.009, false, 0.004);
      }
      crispNoise(dur, 'lowpass', 190 * jitter, 240 * jitter, 0.8, 0.5, 0, true, 0.05);
    } else if (type === 'door_slam') {
      // Stone meets stone, and the passage beyond takes a while to stop saying so
      ChiptuneAudio.duckMusic?.(0.4, 0.45);
      dryTone('sine', 142 * jitter, 78 * jitter, 0.24, 0.9, 0);
      dryTone('triangle', 520 * jitter, 210 * jitter, 0.045, 0.42, 0, 1300);
      crispNoise(0.15, 'lowpass', 640 * jitter, 150 * jitter, 0.9, 0.92, 0, true, 0.001);
      crispNoise(0.028, 'bandpass', 1500 * jitter, 820 * jitter, 3.2, 0.62, 0, false, 0.001);
      crispNoise(0.2, 'bandpass', 430 * jitter, 210 * jitter, 1.2, 0.26, 0.13, true, 0.01);
      crispNoise(0.24, 'bandpass', 360 * jitter, 180 * jitter, 1.2, 0.13, 0.29, true, 0.012);
    } else if (type === 'bell') {
      // Heavy monolithic stone plinth scraping & slamming home (deeper, slower, weightier than stone_move)
      ChiptuneAudio.duckMusic?.(0.52, 0.38);
      const heavyGrains = [0, 0.032, 0.068, 0.104, 0.145, 0.186, 0.228, 0.268];
      heavyGrains.forEach((off, idx) => {
        const fHi = (780 + (idx % 3) * 260) * jitter;
        const fLo = (210 + (idx % 2) * 85) * jitter;
        crispNoise(0.038, 'bandpass', fHi, fHi * 0.78, 3.4, 0.48, off, false, 0.005);
        crispNoise(0.046, 'bandpass', fLo, fLo * 0.84, 2.4, 0.72, off, true, 0.006);
      });
      // Deep granite grinding mass
      crispNoise(0.32, 'lowpass', 420 * jitter, 240 * jitter, 1.2, 0.88, 0.005, true, 0.025);
      crispNoise(0.28, 'bandpass', 540 * jitter, 380 * jitter, 1.9, 0.52, 0.015, true, 0.02);
      // Heavy monolith socket lock thud
      dryTone('sine', 118 * jitter, 54 * jitter, 0.14, 0.92, 0.295);
      crispNoise(0.095, 'lowpass', 310 * jitter, 115 * jitter, 0.9, 0.98, 0.295, true, 0.003);
      crispNoise(0.034, 'bandpass', 1120 * jitter, 560 * jitter, 3.8, 0.72, 0.296, false, 0.001);
    } else if (type === 'victory') {
      ChiptuneAudio.duckMusic?.(0.45, 1.45);
      // Deliberate 3-note ascending gothic brass/organ jingle (D3 -> F3 -> A3)
      const brassNote = (freq: number, delay: number, dur: number, vol: number, cutoffPeak: number) => {
        [1, 1.005].forEach((detune, idx) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * detune * jitter, now + delay);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(220, now + delay);
          lp.frequency.linearRampToValueAtTime(cutoffPeak, now + delay + 0.14);
          lp.frequency.exponentialRampToValueAtTime(200, now + delay + dur);
          g.gain.setValueAtTime(0.0008, now + delay);
          g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.82, now + delay + 0.09);
          g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
          osc.connect(lp);
          lp.connect(g);
          g.connect(dest);
          osc.start(now + delay);
          osc.stop(now + delay + dur + 0.03);
        });
      };
      // Subtle low chamber strike on note 1
      crispNoise(0.18, 'lowpass', 220 * jitter, 105 * jitter, 0.8, 0.4, 0, true, 0.015);
      brassNote(146.83, 0.0, 0.42, 0.15, 620);   // D3
      brassNote(174.61, 0.28, 0.44, 0.16, 700);  // F3
      brassNote(220.00, 0.56, 0.95, 0.18, 840);  // A3 (held resolve)
      brassNote(293.66, 0.58, 0.88, 0.08, 760);  // D4 subtle octave harmonic
    } else if (type === 'defeat') {
      ChiptuneAudio.duckMusic?.(0.42, 1.55);
      // Mirror-opposite deliberate 3-note descending gothic brass/organ jingle (A3 -> F3 -> D3 with somber sag)
      const dirgeNote = (freq: number, freqEnd: number, delay: number, dur: number, vol: number, cutoffPeak: number) => {
        [1, 0.995].forEach((detune, idx) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * detune * jitter, now + delay);
          if (freqEnd !== freq) {
            osc.frequency.linearRampToValueAtTime(freqEnd * detune * jitter, now + delay + dur);
          }
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(200, now + delay);
          lp.frequency.linearRampToValueAtTime(cutoffPeak, now + delay + 0.14);
          lp.frequency.exponentialRampToValueAtTime(150, now + delay + dur);
          g.gain.setValueAtTime(0.0008, now + delay);
          g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.82, now + delay + 0.1);
          g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
          osc.connect(lp);
          lp.connect(g);
          g.connect(dest);
          osc.start(now + delay);
          osc.stop(now + delay + dur + 0.03);
        });
      };
      // Snuffed-candle air sigh on entry
      crispNoise(0.24, 'lowpass', 240 * jitter, 100 * jitter, 0.8, 0.36, 0, true, 0.02);
      dirgeNote(220.00, 218.5, 0.0, 0.44, 0.16, 660);  // A3
      dirgeNote(174.61, 173.0, 0.30, 0.46, 0.16, 560); // F3
      dirgeNote(146.83, 141.5, 0.60, 1.05, 0.18, 460); // D3 sagging resolve
    } else if (type === 'overkill') {
      ChiptuneAudio.duckMusic?.(0.5, 1.0);
      // Punchy 2-note ascending variant of the victory brass/organ cue (F3 -> A3)
      const okNote = (freq: number, delay: number, dur: number, vol: number, cutoffPeak: number) => {
        [1, 1.005].forEach((detune, idx) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * detune * jitter, now + delay);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(240, now + delay);
          lp.frequency.linearRampToValueAtTime(cutoffPeak, now + delay + 0.12);
          lp.frequency.exponentialRampToValueAtTime(220, now + delay + dur);
          g.gain.setValueAtTime(0.0008, now + delay);
          g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.82, now + delay + 0.075);
          g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
          osc.connect(lp);
          lp.connect(g);
          g.connect(dest);
          osc.start(now + delay);
          osc.stop(now + delay + dur + 0.03);
        });
      };
      okNote(220.00, 0.0, 0.34, 0.16, 840);  // A3
      okNote(174.61, 0.24, 0.72, 0.19, 720); // F3
      okNote(349.23, 0.26, 0.64, 0.07, 760); // F4 sheen
    } else if (type === 'ritual_begin') {
      ChiptuneAudio.duckMusic?.(0.68, 1.1);
      // Softened ceremonial 2-note gothic fifth (A2 -> D3) for pressing Begin Ritual
      const ritualNote = (freq: number, delay: number, dur: number, vol: number, cutoffPeak: number) => {
        [1, 1.004].forEach((detune, idx) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = idx === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * detune * jitter, now + delay);
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(160, now + delay);
          lp.frequency.linearRampToValueAtTime(cutoffPeak, now + delay + 0.2);
          lp.frequency.exponentialRampToValueAtTime(150, now + delay + dur);
          g.gain.setValueAtTime(0.0008, now + delay);
          g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.8, now + delay + 0.13);
          g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
          osc.connect(lp);
          lp.connect(g);
          g.connect(dest);
          osc.start(now + delay);
          osc.stop(now + delay + dur + 0.03);
        });
      };
      crispNoise(0.16, 'lowpass', 190 * jitter, 95 * jitter, 0.8, 0.22, 0, true, 0.025);
      ritualNote(110.00, 0.0, 0.44, 0.125, 450); // A2
      ritualNote(146.83, 0.28, 0.92, 0.135, 580); // D3
      ritualNote(220.00, 0.30, 0.82, 0.065, 510); // A3 fifth overtone
    } else if (type === 'cauldron_devour') {
      // Lower-pitched, heavier viscous boiling submergence when a card is consumed
      ChiptuneAudio.duckMusic?.(0.48, 0.85);
      const deepBubble = (fStart: number, fEnd: number, dur: number, vol: number, delay: number) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fStart * jitter, now + delay);
        osc.frequency.exponentialRampToValueAtTime(fEnd * jitter, now + delay + dur);
        g.gain.setValueAtTime(0.0005, now + delay);
        g.gain.linearRampToValueAtTime(vol, now + delay + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
        osc.connect(g);
        g.connect(dest);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.012);
      };
      // Heavy plunge + thick low simmer
      crispNoise(0.22, 'bandpass', 780 * jitter, 1650 * jitter, 1.5, 0.64, 0, true, 0.01);
      crispNoise(0.75, 'bandpass', 1200 * jitter, 2100 * jitter, 1.4, 0.26, 0.05, false, 0.1);
      // Slower, deeper liquid glugs (~0.62x pitch of cauldron_boil)
      deepBubble(130, 290, 0.075, 0.52, 0.02);
      deepBubble(195, 420, 0.062, 0.44, 0.11);
      deepBubble(118, 255, 0.085, 0.56, 0.21);
      deepBubble(240, 480, 0.055, 0.4, 0.32);
      deepBubble(150, 325, 0.078, 0.48, 0.44);
      deepBubble(125, 240, 0.095, 0.46, 0.58);
    } else if (type === 'sheep_baa') {
      // Short formant-filtered sheep bleat with wide per-click pitch variation & vocal vibrato
      const sheepPitch = 0.78 + Math.random() * 0.52;
      const dur = 0.25 + Math.random() * 0.08;
      const baseFreq = 255 * sheepPitch;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq * 1.06, now);
      osc.frequency.linearRampToValueAtTime(baseFreq, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + dur);

      // Fast bleating vocal flutter (vibrato LFO)
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(17 + Math.random() * 6, now);
      lfoGain.gain.setValueAtTime(baseFreq * 0.065, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      // Dual nasal formant resonators ("baa" vowel)
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(740 * Math.pow(sheepPitch, 0.45), now);
      f1.Q.setValueAtTime(4.2, now);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(1720 * Math.pow(sheepPitch, 0.45), now);
      f2.Q.setValueAtTime(5.5, now);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0008, now);
      env.gain.linearRampToValueAtTime(0.42, now + 0.022);
      env.gain.setValueAtTime(0.38, now + dur * 0.62);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(env);
      f2.connect(env);
      env.connect(dest);

      // Soft breathy lip onset
      crispNoise(0.032, 'bandpass', 1400 * sheepPitch, 2200 * sheepPitch, 2.2, 0.18, 0, false, 0.004);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + dur + 0.02);
      lfo.stop(now + dur + 0.02);
    } else if (type === 'item_hat_rabbit') {
      // Silk whoosh + bright ascending conjuring sparkle
      crispNoise(0.22, 'bandpass', 900 * jitter, 2800 * jitter, 1.8, 0.28, 0, false, 0.015);
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        const t0 = now + 0.04 + idx * 0.048;
        o.frequency.setValueAtTime(freq * jitter, t0);
        g.gain.setValueAtTime(0.0008, t0);
        g.gain.linearRampToValueAtTime(0.22, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
        o.connect(g); g.connect(dest);
        o.start(t0); o.stop(t0 + 0.26);
      });
    } else if (type === 'item_hat_stone') {
      // Heavy stone drop thud + gravelly crumble
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(145 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.55, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      o.connect(g); g.connect(dest);
      o.start(now); o.stop(now + 0.32);
      crispNoise(0.26, 'lowpass', 1200, 260, 1.4, 0.42, 0.01, true, 0.005);
    } else if (type === 'item_bone_horn') {
      // Hollow bone war-horn blast + dry skeletal rattle tail
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'triangle';
      o1.frequency.setValueAtTime(138 * jitter, now);
      o1.frequency.linearRampToValueAtTime(154 * jitter, now + 0.14);
      o1.frequency.linearRampToValueAtTime(146 * jitter, now + 0.62);
      o2.frequency.setValueAtTime(207 * jitter, now);
      o2.frequency.linearRampToValueAtTime(231 * jitter, now + 0.14);
      filt.type = 'bandpass'; filt.frequency.setValueAtTime(520, now); filt.Q.setValueAtTime(2.4, now);
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.06);
      g.gain.setValueAtTime(0.36, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      o1.connect(filt); o2.connect(filt); filt.connect(g); g.connect(dest);
      o1.start(now); o2.start(now); o1.stop(now + 0.75); o2.stop(now + 0.75);
      crispNoise(0.18, 'bandpass', 2200, 1400, 4.0, 0.18, 0.12, false, 0.01);
    } else if (type === 'item_joker_stamp') {
      // Heavy stamp thump + mischievous tritone chime
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(170 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      g.gain.setValueAtTime(0.5, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      o.connect(g); g.connect(dest);
      o.start(now); o.stop(now + 0.16);
      crispNoise(0.07, 'bandpass', 1100, 480, 2.0, 0.3, 0.01, false, 0.003);
      [440, 622.25].forEach((freq, idx) => {
        const p = ctx.createOscillator();
        const pg = ctx.createGain();
        p.type = 'square';
        const t0 = now + 0.06 + idx * 0.07;
        p.frequency.setValueAtTime(freq * jitter, t0);
        pg.gain.setValueAtTime(0.12, t0);
        pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        p.connect(pg); pg.connect(dest);
        p.start(t0); p.stop(t0 + 0.24);
      });
    } else if (type === 'item_matchbook_fire') {
      // Crisp match strike + roaring flame whoosh + ember crackle
      crispNoise(0.065, 'highpass', 3200, 1800, 1.6, 0.42, 0, false, 0.002);
      crispNoise(0.55, 'bandpass', 420, 1350, 0.9, 0.52, 0.045, true, 0.04);
      crispNoise(0.32, 'highpass', 2600, 1100, 2.5, 0.22, 0.16, false, 0.01);
    } else if (type === 'item_matchbook_stone') {
      // Match strike + dull stone deflection ping
      crispNoise(0.055, 'highpass', 3000, 1600, 1.6, 0.32, 0, false, 0.002);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(310 * jitter, now + 0.04);
      o.frequency.exponentialRampToValueAtTime(195, now + 0.18);
      g.gain.setValueAtTime(0.32, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      o.connect(g); g.connect(dest);
      o.start(now + 0.04); o.stop(now + 0.24);
    } else if (type === 'item_coin_purse') {
      // Cascading metallic coin clinks
      [2350, 2890, 2120, 3180, 2640].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        const t0 = now + idx * 0.048;
        o.frequency.setValueAtTime(freq * jitter, t0);
        o.frequency.exponentialRampToValueAtTime(freq * 1.03 * jitter, t0 + 0.12);
        g.gain.setValueAtTime(0.0008, t0);
        g.gain.linearRampToValueAtTime(0.2, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
        o.connect(g); g.connect(dest);
        o.start(t0); o.stop(t0 + 0.2);
      });
    } else if (type === 'item_crucifix_sever') {
      // Resonant bronze bell toll + sharp sever shimmer
      [293.66, 440, 880, 1318.5].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = idx < 2 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq * jitter, now);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.14, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        o.connect(g); g.connect(dest);
        o.start(now); o.stop(now + 0.75);
      });
      crispNoise(0.16, 'highpass', 3800, 1400, 3.0, 0.26, 0.02, false, 0.004);
    } else if (type === 'item_crucifix_eclipse') {
      // Deep ominous sub-swell + dark dissonant bronze toll
      [110, 155.56, 311.13].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = idx === 0 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(freq * jitter, now);
        o.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.85);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.18, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
        o.connect(g); g.connect(dest);
        o.start(now); o.stop(now + 0.9);
      });
    } else if (type === 'item_crucifix_inert') {
      // Muted bronze clunk
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(140, now + 0.12);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      o.connect(g); g.connect(dest);
      o.start(now); o.stop(now + 0.16);
    } else if (type === 'item_loaded_die') {
      // Rapid wooden/bone dice tumble clicks settling on a crisp tap
      [0, 0.065, 0.125, 0.195, 0.285].forEach((delay, idx) => {
        crispNoise(0.032, 'bandpass', (1500 + idx * 180) * jitter, 750, 3.2, idx === 4 ? 0.42 : 0.26, delay, false, 0.002);
      });
    } else if (type === 'item_bronze_acorn') {
      // Warm resonant bronze chime + woody swell
      [392, 587.33, 783.99].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        const t0 = now + idx * 0.035;
        o.frequency.setValueAtTime(freq * jitter, t0);
        g.gain.setValueAtTime(0.0008, t0);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.3 : 0.16, t0 + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.52);
        o.connect(g); g.connect(dest);
        o.start(t0); o.stop(t0 + 0.55);
      });
    } else if (type === 'basin_fill') {
      // Blood welling up into a stone bowl: a low wet swell, bubbles coming faster and higher as it fills
      crispNoise(0.62, 'lowpass', 170 * jitter, 620 * jitter, 0.8, 0.5, 0, true, 0.22);
      [0.06, 0.17, 0.26, 0.34, 0.41, 0.47, 0.53].forEach((off, i) => {
        const f = (150 + i * 34) * jitter;
        dryTone('sine', f, f * 1.7, 0.06, 0.2, off);
      });
    } else if (type === 'bubble_burst') {
      // One thick bubble gives way
      dryTone('sine', 210 * jitter, 620 * jitter, 0.075, 0.5, 0);
      crispNoise(0.05, 'bandpass', 900 * jitter, 380 * jitter, 1.4, 0.5, 0.06, true, 0.002);
    } else if (type === 'candle_catch') {
      // A wick takes: a small soft puff and two ticks
      crispNoise(0.24, 'bandpass', 300 * jitter, 760 * jitter, 0.8, 0.5, 0, true, 0.03);
      crispNoise(0.012, 'highpass', 3600 * jitter, 2600 * jitter, 1, 0.16, 0.07, false, 0.001);
      crispNoise(0.01, 'highpass', 4200 * jitter, 3000 * jitter, 1, 0.1, 0.15, false, 0.001);
    } else if (type === 'slab_grind') {
      // An altar's weight dragged over flagstones, sticking once on the way
      for (let i = 0; i < 15; i++) {
        const off = i * 0.036 + (i > 6 ? 0.03 : 0);
        const strength = i === 6 ? 0.25 : 0.7 + (i % 3) * 0.15;
        crispNoise(0.05, 'bandpass', (190 + (i % 3) * 70) * jitter, (160 + (i % 2) * 50) * jitter, 2.2, 1.2 * strength, off, true, 0.008);
        crispNoise(0.028, 'bandpass', (640 + (i % 4) * 150) * jitter, 520 * jitter, 3, 0.28 * strength, off + 0.01, false, 0.005);
      }
      crispNoise(0.56, 'lowpass', 120 * jitter, 170 * jitter, 0.8, 0.6, 0, true, 0.08);
    } else if (type === 'anvil_drop') {
      // Iron on stone: the floor takes it, then the horn rings dully
      ChiptuneAudio.duckMusic?.(0.5, 0.4);
      dryTone('sine', 118 * jitter, 44 * jitter, 0.3, 1.0, 0);
      crispNoise(0.16, 'lowpass', 700 * jitter, 130 * jitter, 0.8, 1.1, 0, true, 0.001);
      crispNoise(0.03, 'bandpass', 2100 * jitter, 1200 * jitter, 2.4, 0.7, 0, false, 0.001);
      [523, 1187, 1874].forEach((f, i) => dryTone('sine', f * jitter, f * 0.994 * jitter, 0.42 - i * 0.1, 0.13 - i * 0.035, 0.004));
      crispNoise(0.3, 'bandpass', 1500 * jitter, 700 * jitter, 0.8, 0.09, 0.08, false, 0.04);
    } else if (type === 'thread_snap') {
      // One thread shot across and pulled taut
      crispNoise(0.07, 'bandpass', 1500 * jitter, 3300 * jitter, 1.6, 0.42, 0, false, 0.01);
      dryTone('triangle', 236 * jitter, 208 * jitter, 0.16, 0.3, 0.055, 1300);
      crispNoise(0.014, 'bandpass', 2500 * jitter, 1500 * jitter, 2.4, 0.4, 0.055, false, 0.001);
    } else if (type === 'thread_pull') {
      // The needle carried once across the loom
      crispNoise(0.26, 'bandpass', 1050 * jitter, 2700 * jitter, 1.5, 0.5, 0, false, 0.05);
      crispNoise(0.03, 'bandpass', 2400 * jitter, 1300 * jitter, 1.6, 0.5, 0.25, false, 0.001);
    } else if (type === 'cloth_pull') {
      // Heavy cloth whipped away
      crispNoise(0.36, 'bandpass', 460 * jitter, 1700 * jitter, 0.75, 0.6, 0, false, 0.13);
      crispNoise(0.32, 'lowpass', 230 * jitter, 480 * jitter, 0.7, 0.5, 0, true, 0.1);
      crispNoise(0.045, 'bandpass', 1500 * jitter, 600 * jitter, 0.9, 0.45, 0.31, false, 0.002);
    } else if (type === 'press_creak') {
      // The press hauled open in three pulls of its rusted screw
      [0, 0.19, 0.38].forEach((off, i) => {
        const f = (188 + i * 26) * jitter;
        dryTone('sawtooth', f, f * 1.32, 0.13, 0.1, off, 1150);
        crispNoise(0.12, 'bandpass', (560 + i * 90) * jitter, (820 + i * 90) * jitter, 5.5, 0.6, off, false, 0.03);
        crispNoise(0.03, 'bandpass', 330 * jitter, 180 * jitter, 2, 0.8, off + 0.12, true, 0.001);
      });
    } else if (type === 'hooves') {
      // A dozen small hooves over straw and mud
      for (let i = 0; i < 20; i++) {
        const off = i * 0.045 + ((i * 7) % 5) * 0.008;
        const near = Math.sin((Math.PI * (i + 1)) / 21);
        crispNoise(0.034, 'lowpass', (430 + (i % 4) * 60) * jitter, 170 * jitter, 0.9, 0.42 * near, off, true, 0.002);
        if (i % 3 === 0) crispNoise(0.03, 'bandpass', 2300 * jitter, 1500 * jitter, 1, 0.07 * near, off, false, 0.008);
      }
    } else if (type === 'set_down') {
      // Something small and heavy for its size, put down on wood
      dryTone('sine', 205 * jitter, 118 * jitter, 0.07, 0.5, 0);
      crispNoise(0.04, 'bandpass', 720 * jitter, 380 * jitter, 2.2, 0.6, 0, true, 0.001);
      crispNoise(0.012, 'bandpass', 2700 * jitter, 1900 * jitter, 3, 0.3, 0, false, 0.001);
    } else if (type === 'slab_drop') {
      // A heavy board let down onto stone, and the dust it moves
      dryTone('sine', 96 * jitter, 41 * jitter, 0.26, 0.85, 0);
      crispNoise(0.12, 'lowpass', 520 * jitter, 120 * jitter, 0.8, 0.9, 0, true, 0.001);
      crispNoise(0.03, 'bandpass', 1300 * jitter, 700 * jitter, 2, 0.4, 0, false, 0.001);
      crispNoise(0.34, 'bandpass', 700 * jitter, 340 * jitter, 0.7, 0.1, 0.06, false, 0.05);
    } else if (type === 'cloth_drop') {
      // A folded pelt thrown on a table
      crispNoise(0.09, 'lowpass', 420 * jitter, 140 * jitter, 0.8, 0.8, 0, true, 0.003);
      crispNoise(0.12, 'bandpass', 900 * jitter, 420 * jitter, 0.8, 0.22, 0, false, 0.02);
    } else if (type === 'seal_press') {
      // A stamp driven into warm wax
      dryTone('sine', 138 * jitter, 72 * jitter, 0.1, 0.7, 0);
      crispNoise(0.07, 'lowpass', 560 * jitter, 190 * jitter, 0.9, 0.7, 0, true, 0.002);
      crispNoise(0.06, 'bandpass', 1150 * jitter, 640 * jitter, 1.3, 0.2, 0.045, false, 0.015);
    } else if (type === 'eyes_open') {
      // Something breathes in, close by, in the dark
      crispNoise(0.5, 'bandpass', 260 * jitter, 720 * jitter, 1.1, 0.42, 0, true, 0.3);
      crispNoise(0.42, 'bandpass', 1300 * jitter, 2100 * jitter, 0.9, 0.07, 0.06, false, 0.26);
      dryTone('sine', 58 * jitter, 47 * jitter, 0.55, 0.42, 0);
    } else if (type === 'stitch_once') {
      // The needle through burlap, and its thread drawn after it
      crispNoise(0.016, 'bandpass', 2300 * jitter, 1250 * jitter, 1.5, 0.5, 0, false, 0.001);
      crispNoise(0.03, 'bandpass', 500 * jitter, 230 * jitter, 1.6, 0.5, 0.001, true, 0.002);
      crispNoise(0.09, 'bandpass', 1450 * jitter, 2900 * jitter, 1.5, 0.26, 0.026, false, 0.018);
    } else if (type === 'church_bell') {
      // A cracked bronze bell struck once, high up in the steeple: its hum, strike note and the dull clapper
      ChiptuneAudio.duckMusic?.(0.6, 0.9);
      const strike = 146;
      [[0.5, 2.6, 0.5], [1, 1.9, 0.42], [1.19, 1.5, 0.26], [1.51, 1.1, 0.18], [2.01, 0.9, 0.2], [2.74, 0.5, 0.1], [3.76, 0.32, 0.07]].forEach(([ratio, dur, vol]) => {
        dryTone('sine', strike * ratio, strike * ratio * 0.997, dur, vol, 0);
        dryTone('sine', strike * ratio * 1.006, strike * ratio * 1.002, dur * 0.8, vol * 0.4, 0);
      });
      crispNoise(0.05, 'bandpass', 900 * jitter, 420 * jitter, 1.6, 0.6, 0, true, 0.001);
      crispNoise(0.5, 'lowpass', 260 * jitter, 90 * jitter, 0.8, 0.35, 0.01, true, 0.01);
    } else if (type === 'brand_burn') {
      // Red iron drawn along wood
      crispNoise(0.62, 'highpass', 3600 * jitter, 5200 * jitter, 0.7, 0.2, 0, false, 0.02);
      crispNoise(0.5, 'bandpass', 1500 * jitter, 700 * jitter, 0.9, 0.24, 0, true, 0.03);
      for (let i = 0; i < 9; i++) crispNoise(0.012, 'bandpass', (1700 + (i * 613) % 1900) * jitter, 1200, 3, 0.3, 0.05 + i * 0.062, false, 0.001);
    } else if (type === 'candles_out') {
      // One breath, and every flame is gone
      crispNoise(0.34, 'bandpass', 900 * jitter, 260 * jitter, 0.7, 0.55, 0, true, 0.05);
      crispNoise(0.3, 'highpass', 2600 * jitter, 1800 * jitter, 0.6, 0.1, 0.02, false, 0.05);
      dryTone('sine', 74, 48, 0.4, 0.35, 0.05);
    } else if (type === 'shears_cut') {
      // Two long blades close on a taut thread
      crispNoise(0.09, 'bandpass', 3400 * jitter, 5200 * jitter, 3.2, 0.42, 0, false, 0.03);
      crispNoise(0.02, 'bandpass', 2600 * jitter, 1500 * jitter, 3, 0.7, 0.09, false, 0.001);
      dryTone('triangle', 2350 * jitter, 2280 * jitter, 0.13, 0.12, 0.092);
      dryTone('triangle', 320 * jitter, 150 * jitter, 0.09, 0.24, 0.1, 1400);
    } else if (type === 'bone_grip') {
      // A hand of bone comes down on a ledge, one finger after another
      dryTone('sine', 104 * jitter, 46 * jitter, 0.24, 0.9, 0);
      crispNoise(0.1, 'lowpass', 480 * jitter, 130 * jitter, 0.9, 0.85, 0, true, 0.001);
      [0, 0.026, 0.05, 0.083].forEach((off, i) => {
        crispNoise(0.022, 'bandpass', (1050 + i * 240) * jitter, 640 * jitter, 5, 0.6, off, false, 0.001);
        dryTone('triangle', (430 + i * 70) * jitter, (300 + i * 50) * jitter, 0.035, 0.2, off, 1900);
      });
    } else if (type === 'bones_roll') {
      // Loose bones tumbling over stone, slowing
      for (let i = 0, off = 0; i < 17; i++, off += 0.022 + i * 0.0036) {
        const f = (560 + ((i * 397) % 620)) * jitter;
        crispNoise(0.024, 'bandpass', f * 1.7, f, 5.5, 0.46 - i * 0.014, off, false, 0.001);
        dryTone('triangle', f, f * 0.78, 0.03, 0.16 - i * 0.005, off, 2100);
      }
    } else if (type === 'glitch_break') {
      // The signal drops out twice, then jams: the same scraps over and over. Times are those of GlitchCut's beats.
      ChiptuneAudio.duckMusic?.(0.75, 1.1);
      const scrap = (off: number, dur: number, pitch: number, vol: number) => {
        crispNoise(dur, 'bandpass', 2600 * pitch, 2500 * pitch, 1.1, vol, off, false, 0.001);
        dryTone('square', 116 * pitch, 116 * pitch, dur, vol * 0.3, off, 1900);
        dryTone('sine', 62, 60, dur, vol * 0.8, off);
      };
      scrap(0, 0.06, 1, 0.34);
      scrap(0.2, 0.05, 1.5, 0.4);
      scrap(0.26, 0.04, 0.75, 0.34);
      [0.52, 0.58, 0.64, 0.7].forEach((off, i) => scrap(off, 0.045, [1, 1.5, 1, 0.5][i], 0.36 + i * 0.04));
      for (let i = 0; i < 5; i++) scrap(0.76 + i * 0.09, 0.075, i % 2 ? 0.5 : 0.66, 0.36 - i * 0.045);
    } else if (type === 'glitch_mend') {
      // Scraps thinning out, one last tick
      [0, 0.06, 0.12, 0.29, 0.48].forEach((off, i) => {
        crispNoise(0.04, 'bandpass', (2600 - i * 240) * jitter, 2100 * jitter, 1.2, 0.3 - i * 0.045, off, false, 0.001);
        dryTone('square', 116 * [1, 0.5, 1.5, 1, 1][i], 100, 0.04, 0.08 - i * 0.012, off, 1700);
      });
    }
  } catch {
    // Audio context may require user gesture
  }
};

// Universal audio reference bridge
export const getAudioEngine = () => {
  try {
    if (typeof chiptuneAudio !== 'undefined') return chiptuneAudio;
    if (typeof (window as any).chiptuneAudio !== 'undefined') return (window as any).chiptuneAudio;
  } catch {}
  return null;
};
