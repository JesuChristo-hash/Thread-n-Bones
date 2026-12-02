const fs = require('fs');

// 1. Add build_parlor_theme() to scripts/gen_audio.py
let py = fs.readFileSync('scripts/gen_audio.py', 'utf8');

if (!py.includes('def build_parlor_theme():')) {
  const parlorBuilder = `

def build_parlor_theme():
    # 16 bars of 4/4 @ 86 BPM = exact 44.651s loop (smoky backroom occult poker parlor in A minor / Dorian)
    bpm = 86.0
    loop_beats = 64.0
    m = MidiBuilder(bpm)

    t_bass = m.add_track()
    t_rhodes = m.add_track()
    t_vibe = m.add_track()
    t_trumpet = m.add_track()
    t_perc = m.add_track()

    # Acoustic Upright Bass(32), Electric Piano Rhodes(4), Vibraphone(11), Muted Trumpet(59), Perc(9)
    m.program(t_bass, 0, 32);    m.cc(t_bass, 0, 7, 104);   m.cc(t_bass, 0, 91, 68);   m.cc(t_bass, 0, 10, 62)
    m.program(t_rhodes, 1, 4);   m.cc(t_rhodes, 1, 7, 86);  m.cc(t_rhodes, 1, 91, 98);  m.cc(t_rhodes, 1, 93, 42); m.cc(t_rhodes, 1, 10, 50)
    m.program(t_vibe, 2, 11);    m.cc(t_vibe, 2, 7, 74);    m.cc(t_vibe, 2, 91, 112);  m.cc(t_vibe, 2, 10, 78)
    m.program(t_trumpet, 3, 59); m.cc(t_trumpet, 3, 7, 86); m.cc(t_trumpet, 3, 91, 110); m.cc(t_trumpet, 3, 10, 56)
    m.cc(t_perc, 9, 7, 64);      m.cc(t_perc, 9, 91, 72)

    # 8 chords x 2 bars (8 beats each) = 64 beats in A minor / Dorian noir
    chords = [
        # (walking_bass_8_beats, rhodes_voicing, vibe_arp)
        ([45, 48, 52, 50, 45, 52, 50, 48], [57, 60, 64, 67], [64, 67, 71, 72]),  # Am9
        ([41, 45, 48, 52, 41, 48, 52, 47], [57, 60, 64, 67], [64, 67, 69, 72]),  # Fmaj9
        ([47, 50, 53, 57, 47, 53, 50, 48], [57, 60, 62, 65], [62, 65, 69, 71]),  # Bm7b5
        ([40, 44, 47, 52, 40, 47, 50, 44], [56, 59, 62, 68], [62, 64, 68, 71]),  # E7#9
        ([45, 48, 52, 54, 45, 52, 54, 52], [57, 60, 64, 66], [64, 66, 69, 72]),  # Am6 (Dorian lift)
        ([38, 42, 45, 50, 38, 45, 48, 42], [57, 60, 64, 66], [62, 66, 69, 72]),  # D9
        ([41, 45, 48, 52, 41, 48, 52, 47], [57, 60, 64, 67], [64, 67, 71, 74]),  # Fmaj7#11
        ([40, 44, 47, 50, 40, 47, 44, 40], [56, 59, 62, 65], [62, 65, 68, 71]),  # E7b9 turnaround
    ]

    # Sly, smoky muted-trumpet theme with swing syncopation
    trumpet_melody = [
        (1.5, 69, 1.5, 76), (3.0, 72, 1.0, 80), (4.0, 71, 2.5, 82), (6.5, 69, 1.0, 72),
        (9.5, 67, 1.5, 76), (11.0, 69, 1.0, 78), (12.0, 64, 3.0, 80),
        (17.5, 65, 1.5, 76), (19.0, 69, 1.0, 80), (20.0, 68, 2.0, 82), (22.0, 64, 1.5, 74),
        (24.0, 62, 2.5, 78), (27.0, 64, 1.0, 74), (28.0, 68, 3.0, 82),
        (33.5, 72, 1.5, 82), (35.0, 74, 1.0, 84), (36.0, 76, 2.5, 86), (38.5, 74, 1.0, 78),
        (41.5, 72, 1.5, 80), (43.0, 69, 1.0, 76), (44.0, 66, 3.0, 82),
        (49.5, 67, 1.5, 78), (51.0, 71, 1.0, 82), (52.0, 72, 2.5, 84), (54.5, 71, 1.0, 76),
        (56.0, 68, 2.5, 84), (59.0, 64, 1.0, 76), (60.0, 69, 3.2, 80),
    ]

    for p in range(2):
        base = p * loop_beats
        for idx, (walk, rhodes, vibe) in enumerate(chords):
            b0 = base + idx * 8.0
            # Walking upright bass on every quarter note + occasional triplet pickup
            for beat in range(8):
                vel = 84 if beat % 2 == 0 else 72
                m.note(t_bass, 0, walk[beat], vel, b0 + beat, 0.88)
                if beat in (3, 7):
                    m.note(t_bass, 0, walk[beat] - 1, 56, b0 + beat + 0.66, 0.28)

            # Warm Rhodes comping (syncopated barroom stabs)
            for bar in range(2):
                bb = b0 + bar * 4.0
                for n in rhodes:
                    m.note(t_rhodes, 1, n, 64, bb, 2.2)
                    m.note(t_rhodes, 1, n, 54, bb + 2.66, 1.25)

            # Shimmering vibraphone droplets
            for step, vp in enumerate(vibe):
                m.note(t_vibe, 2, vp, 56 - step * 3, b0 + step * 1.5 + 0.5, 1.8)

            # Late-night jazz swing ride & brush sidestick
            for bar in range(2):
                bb = b0 + bar * 4.0
                for beat in range(4):
                    bt = bb + beat
                    m.note(t_perc, 9, 51, 52 if beat % 2 == 0 else 42, bt, 0.35)
                    if beat in (1, 3):
                        m.note(t_perc, 9, 51, 38, bt + 0.66, 0.25)
                        m.note(t_perc, 9, 44, 40, bt, 0.15)
                        m.note(t_perc, 9, 37, 46, bt, 0.15)

        for beat, pitch, dur, vel in trumpet_melody:
            m.note(t_trumpet, 3, pitch, vel, base + beat, dur)

    m.note(t_bass, 0, 45, 1, loop_beats * 2 + 2.0, 1.0)
    mid = "/tmp/parlor_theme.mid"
    m.write(mid)
    render_seamless_ogg(mid, os.path.join(OUT_DIR, "parlor_theme.ogg"), loop_beats * (60.0 / bpm), gain="0.88")
`;

  py = py.replace(
    `BUILDERS = {`,
    parlorBuilder + `\n\nBUILDERS = {\n    "parlor": build_parlor_theme,`
  );
  fs.writeFileSync('scripts/gen_audio.py', py, 'utf8');
  console.log('Added build_parlor_theme to scripts/gen_audio.py');
}

// 2. Wire playParlor() into src/audio/ChiptuneAudio.ts
let audioTs = fs.readFileSync('src/audio/ChiptuneAudio.ts', 'utf8');

if (!audioTs.includes('playParlor:')) {
  audioTs = audioTs.replace(
    `  playCabin: (fadeTime?: number) => void;`,
    `  playCabin: (fadeTime?: number) => void;\n  playParlor: (fadeTime?: number) => void;`
  );
}

if (!audioTs.includes(`'assets/audio/parlor_theme.ogg'`)) {
  audioTs = audioTs.replace(
    `        void this.loadSampleBuffer('assets/audio/duel_theme.ogg');`,
    `        void this.loadSampleBuffer('assets/audio/duel_theme.ogg');\n        void this.loadSampleBuffer('assets/audio/parlor_theme.ogg');`
  );
}

if (!audioTs.includes('playParlor(fadeTime')) {
  const cabinIdx = audioTs.indexOf('playCabin(');
  if (cabinIdx === -1) throw new Error('Could not find playCabin in ChiptuneAudio.ts');

  const playParlorMethod = `playParlor(fadeTime = 1.2) {
    this.transitionToSample(
      'parlor',
      'assets/audio/parlor_theme.ogg',
      (inst: TrackInstance) => {
        // Fallback procedural smoky parlor loop if .ogg is unavailable
        const echo = this.createEchoBus(inst, 0.44, 0.32, 950);
        const bassNotes = [110.0, 87.31, 123.47, 82.41]; // A2, F2, B2, E2
        const chords = [
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 329.63],
          [246.94, 293.66, 349.23, 440.0],
          [164.81, 207.65, 246.94, 311.13],
        ];
        this.scheduleLoop(inst, 0.7, 32, (step, when) => {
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

  `;

  audioTs = audioTs.slice(0, cabinIdx) + playParlorMethod + audioTs.slice(cabinIdx);
  fs.writeFileSync('src/audio/ChiptuneAudio.ts', audioTs, 'utf8');
  console.log('Added ChiptuneAudio.playParlor() to src/audio/ChiptuneAudio.ts');
}

// 3. Switch BoneStudScreen.tsx to playParlor() and auto-mute in stealthMode
let boneTs = fs.readFileSync('src/components/BoneStudScreen.tsx', 'utf8');

const oldAudioEffect = `  useEffect(() => {
    try {
      ChiptuneAudio.playCabin();
    } catch {}
    return () => {
      clearScheduledTimers();
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, [clearScheduledTimers]);`;

if (!boneTs.includes(oldAudioEffect)) {
  throw new Error('Could not anchor audio effect in BoneStudScreen.tsx');
}

const newAudioEffect = `  useEffect(() => {
    return () => {
      clearScheduledTimers();
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, [clearScheduledTimers]);

  useEffect(() => {
    try {
      if (stealthMode) {
        ChiptuneAudio.stop(0.15);
      } else {
        ChiptuneAudio.playParlor(1.1);
      }
    } catch {}
  }, [stealthMode]);`;

boneTs = boneTs.replace(oldAudioEffect, newAudioEffect);
fs.writeFileSync('src/components/BoneStudScreen.tsx', boneTs, 'utf8');
console.log('Wired BoneStudScreen.tsx to ChiptuneAudio.playParlor() with stealth auto-mute.');
