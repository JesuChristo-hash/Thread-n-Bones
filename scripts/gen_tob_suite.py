import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_DIR = "public/assets/audio"
TPQ = 480


def vlq(n: int) -> bytes:
    buf = [n & 0x7F]
    n >>= 7
    while n:
        buf.append((n & 0x7F) | 0x80)
        n >>= 7
    return bytes(reversed(buf))


class MidiBuilder:
    def __init__(self, bpm: int, total_beats: int, tpq: int = 480):
        self.bpm = bpm
        self.total_beats = total_beats
        self.tpq = tpq
        self.events = []

    def _t(self, beat: float) -> int:
        return max(0, int(round(beat * self.tpq)))

    def program(self, ch: int, prog: int, beat: float = 0.0):
        self.events.append((self._t(beat), 1, bytes([0xC0 | ch, prog & 0x7F])))

    def cc(self, ch: int, ctrl: int, val: int, beat: float = 0.0):
        self.events.append((self._t(beat), 1, bytes([0xB0 | ch, ctrl & 0x7F, val & 0x7F])))

    def pitch_bend(self, ch: int, offset: int, beat: float = 0.0):
        v = max(0, min(16383, 8192 + offset))
        self.events.append((self._t(beat), 1, bytes([0xE0 | ch, v & 0x7F, (v >> 7) & 0x7F])))

    def note(self, ch: int, pitch: int, beat: float, dur: float, vel: int):
        vel = max(1, min(127, int(vel)))
        p = max(0, min(127, int(pitch)))
        t_on = self._t(beat)
        t_off = self._t(beat + dur)
        self.events.append((t_on, 2, bytes([0x90 | ch, p, vel])))
        self.events.append((t_off, 0, bytes([0x80 | ch, p, 0])))

    def setup_channels(self, specs, drum_vol=74, drum_rev=24):
        for ch, prog, vol, pan, rev, cho, bend in specs:
            self.program(ch, prog)
            self.cc(ch, 7, vol)
            self.cc(ch, 10, pan)
            self.cc(ch, 91, rev)
            self.cc(ch, 93, cho)
            self.pitch_bend(ch, bend)
        self.cc(9, 7, drum_vol)
        self.cc(9, 91, drum_rev)

    def write(self, path: str):
        tempo_us = int(round(60_000_000 / self.bpm))
        track = bytearray()
        track += vlq(0) + b"\xFF\x51\x03" + tempo_us.to_bytes(3, "big")

        self.events.sort(key=lambda e: (e[0], e[1]))
        last_tick = 0
        for tick, _, data in self.events:
            delta = max(0, tick - last_tick)
            track += vlq(delta) + data
            last_tick = tick

        end_tick = self._t(self.total_beats + 10)
        track += vlq(max(0, end_tick - last_tick)) + b"\xFF\x2F\x00"

        header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, self.tpq)
        body = b"MTrk" + struct.pack(">I", len(track)) + bytes(track)
        with open(path, "wb") as f:
            f.write(header + body)


def render_seamless_ogg(
    name: str,
    build_fn,
    bpm: int,
    bars: int,
    tail_sec: float,
    fx: str,
    fs_gain: str = "1.15",
    out_vol: str = "1.85",
):
    total_beats = bars * 4
    loop_sec = total_beats * 60.0 / bpm
    mid_path = f"/tmp/{name}.mid"
    wav_path = f"/tmp/{name}_raw.wav"
    out_ogg = os.path.join(OUT_DIR, f"{name}.ogg")
    os.makedirs(OUT_DIR, exist_ok=True)

    build_fn(mid_path, bpm, total_beats)

    subprocess.run(
        [
            "fluidsynth", "-ni",
            "-g", fs_gain,
            "-r", "44100",
            "-F", wav_path,
            SF2_PATH, mid_path,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
    )

    filter_chain = (
        f"[0:a]{fx},atrim=start=0:end={loop_sec:.6f},asetpts=PTS-STARTPTS[main];"
        f"[1:a]{fx},atrim=start={loop_sec:.6f}:end={loop_sec + tail_sec:.6f},"
        f"asetpts=PTS-STARTPTS,afade=t=out:st={tail_sec - 1.0:.6f}:d=1.0[tail];"
        f"[main][tail]amix=inputs=2:duration=first:normalize=0,"
        f"volume={out_vol},alimiter=limit=0.95[out]"
    )

    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", wav_path,
            "-i", wav_path,
            "-filter_complex", filter_chain,
            "-map", "[out]",
            "-c:a", "libvorbis",
            "-q:a", "5",
            out_ogg,
        ],
        check=True,
    )

    for p in (mid_path, wav_path):
        if os.path.exists(p):
            os.remove(p)

    kb = os.path.getsize(out_ogg) / 1024.0
    print(f"[OK] {out_ogg} ({loop_sec:.2f}s, {kb:.0f} KiB)")


# ==============================================================================
# 1. TOB_KILN — Desert / Kiln Ruins (Maria También / Iranian psych-surf DNA)
#    104 BPM, E Natural & Harmonic Minor (Phrygian Dominant B7b9 tension)
# ==============================================================================
def build_kiln_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(208)
    m = MidiBuilder(bpm, total_beats, TPQ)
    # 0: Clean Guitar (spring surf lead), 1: Fingered Bass (hypnotic lock),
    # 2: Muted Guitar (offbeat surf scratch), 3: Drawbar Organ (heat shimmer),
    # 4: Nylon Guitar (Persian/oud harmonic minor cadence)
    m.setup_channels(
        [
            (0, 27, 86, 48, 92, 24,  12),
            (1, 33, 94, 64, 24,  0, -10),
            (2, 28, 62, 82, 46, 10,   0),
            (3, 16, 48, 64, 86, 30, -16),
            (4, 24, 74, 76, 78, 16,  14),
        ],
        drum_vol=76,
        drum_rev=28,
    )

    chords = [
        # A (0-7): Dusty entrance
        (40, [52, 55, 59, 62]),      # Em7
        (45, [52, 55, 57, 60]),      # Am7
        (48, [52, 55, 59, 60]),      # Cmaj7
        (47, [51, 57, 59, 60]),      # B7b9 (D# + C Hijaz pull)
        # B (8-15): Driving surf-psych pocket
        (40, [52, 55, 59, 64]),      # Em
        (43, [55, 59, 62, 66]),      # Gmaj7
        (45, [52, 55, 57, 60]),      # Am7
        (47, [51, 57, 59, 60]),      # B7b9
        # C (16-23): Desert shimmer lift
        (48, [52, 55, 59, 64]),      # Cmaj7
        (47, [51, 57, 59, 60]),      # B7b9
        (40, [52, 55, 59, 62]),      # Em7
        (45, [52, 55, 57, 60]),      # Am7
        # D (24-31): Riding back into Em7
        (40, [52, 55, 59, 64]),      # Em
        (38, [54, 57, 59, 62]),      # D6
        (48, [52, 55, 59, 60]),      # Cmaj7
        (47, [51, 57, 59, 60]),      # B7b9 -> loops cleanly to Em7
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Bass: steady Khruangbin root-fifth-octave hypnotic pulse
        fifth = root + 7 if root <= 45 else root - 5
        oct_up = root + 12
        bass_hits = [
            (0.0, root, 0.85, 78), (1.5, root, 0.4, 66), (2.0, fifth, 0.75, 72),
            (3.0, oct_up, 0.45, 68), (3.5, fifth, 0.35, 62),
            (4.0, root, 0.85, 76), (5.5, root, 0.4, 66), (6.0, fifth, 0.75, 70),
            (7.0, root, 0.45, 68), (7.5, fifth, 0.35, 62),
        ]
        for off, p, dur, vel in bass_hits:
            m.note(1, p, b0 + off + rng.uniform(-0.008, 0.008), dur, vel + rng.randint(-3, 3))

        # Muted guitar offbeat surf-dub skanks
        if bar >= 2:
            for step in (0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5):
                if rng.random() < 0.18:
                    continue
                for i, p in enumerate(chord[1:]):
                    m.note(2, p, b0 + step + i * 0.01, 0.14, 48 + rng.randint(-5, 5))

        # Organ desert shimmer (Sections B & C)
        if 8 <= bar < 24:
            org_v = 36 if bar < 16 else 48
            for p in chord[:3]:
                m.note(3, p + 12, b0, 7.7, org_v)

        # Nylon / oud turnaround pluck on every B7b9 bar
        if root == 47:
            turn = [(4.0, 71, 0.5), (4.5, 72, 0.5), (5.0, 75, 0.5), (5.5, 76, 0.75),
                    (6.5, 75, 0.5), (7.0, 72, 0.5), (7.5, 71, 0.45)]
            for off, p, dur in turn:
                m.note(4, p, b0 + off, dur, 62 + rng.randint(-4, 4))

        # Drums: tight punchy surf-funk groove
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            for s in range(8):
                hv = (46 if s % 2 == 0 else 32) + rng.randint(-4, 4)
                m.note(9, 42, bb + s * 0.5, 0.1, hv)
            m.note(9, 36, bb + 0.0, 0.2, 76)
            m.note(9, 36, bb + 2.5, 0.2, 68)
            if bar >= 4:
                m.note(9, 38, bb + 1.0, 0.18, 68 + rng.randint(-4, 4))
                m.note(9, 38, bb + 3.0, 0.18, 72 + rng.randint(-4, 4))
                if bar_off == 4.0 and (idx % 4 == 3):
                    # Surf tom fill into next section
                    for ti, (to, tp) in enumerate([(3.0, 45), (3.25, 45), (3.5, 43), (3.75, 41)]):
                        m.note(9, tp, bb + to, 0.2, 58 + ti * 3)
            else:
                m.note(9, 37, bb + 1.0, 0.14, 48)
                m.note(9, 37, bb + 3.0, 0.14, 52)

    # Clean Electric Guitar: Maria También-inspired natural/harmonic minor trills & tremolo bursts
    def tremolo(beat: float, pitch: int, count: int, step: float = 0.25, vel: int = 72):
        for i in range(count):
            m.note(0, pitch, beat + i * step, step * 0.85, vel + rng.randint(-5, 4))

    # Section A motif (beats 4..31)
    a_lead = [
        (4.0, 76, 0.75, 70), (5.0, 74, 0.5, 66), (5.5, 72, 0.5, 68), (6.0, 71, 1.5, 72),
        (8.5, 69, 0.5, 66), (9.0, 71, 0.5, 68), (9.5, 72, 1.0, 70), (11.0, 71, 0.75, 64),
        (12.0, 69, 1.5, 66), (16.5, 72, 0.5, 68), (17.0, 74, 0.5, 70), (17.5, 76, 1.25, 74),
        (19.0, 74, 0.75, 66), (20.0, 72, 1.5, 68),
        (24.5, 75, 0.5, 72), (25.0, 76, 0.5, 74), (25.5, 75, 0.5, 70), (26.0, 72, 0.75, 68),
        (27.0, 71, 1.5, 70), (29.0, 69, 0.75, 64), (30.0, 67, 1.25, 62),
    ]
    for b, p, d, v in a_lead:
        m.note(0, p, b, d, v)

    # Section B (beats 32..63): rapid surf tremolo bursts + Persian trill
    tremolo(32.0, 76, 6, 0.25, 74)
    for b, p, d, v in [
        (33.75, 74, 0.25, 68), (34.0, 72, 0.5, 70), (34.5, 71, 0.5, 72), (35.0, 72, 0.5, 70),
        (35.5, 71, 1.5, 72), (38.0, 67, 1.0, 66), (39.0, 69, 0.75, 68),
        (40.0, 71, 1.25, 72), (41.5, 74, 0.5, 70), (42.0, 76, 1.5, 74),
        (44.0, 74, 0.5, 68), (44.5, 71, 1.25, 70),
    ]:
        m.note(0, p, b, d, v)
    tremolo(48.0, 72, 6, 0.25, 72)
    for b, p, d, v in [
        (49.5, 71, 0.5, 70), (50.0, 69, 1.25, 70), (52.0, 72, 0.75, 68), (53.0, 74, 1.25, 72),
        (56.0, 75, 0.75, 74), (57.0, 76, 0.5, 76), (57.5, 75, 0.5, 72), (58.0, 72, 0.5, 70),
        (58.5, 71, 1.5, 72), (61.0, 75, 1.0, 68), (62.5, 76, 1.25, 72),
    ]:
        m.note(0, p, b, d, v)

    # Section C & D (beats 64..125): wide octave-climbing run, then cooling back to bar 0
    for b, p, d, v in [
        (64.5, 79, 1.0, 74), (66.0, 76, 0.75, 70), (67.0, 74, 1.0, 68), (68.5, 72, 1.5, 70),
        (72.0, 75, 1.0, 74), (73.5, 72, 0.5, 68), (74.0, 71, 1.5, 72), (76.5, 75, 1.5, 70),
        (80.0, 76, 1.5, 74), (82.0, 79, 1.0, 76), (83.5, 76, 0.5, 70), (84.0, 74, 1.5, 70),
        (88.0, 72, 1.0, 70), (89.5, 71, 0.5, 66), (90.0, 69, 1.5, 68), (92.5, 71, 1.5, 66),
        (96.5, 76, 1.0, 68), (98.0, 74, 0.75, 64), (99.0, 71, 1.5, 66),
        (104.5, 74, 1.0, 66), (106.0, 71, 0.75, 62), (107.0, 69, 1.5, 64),
        (112.5, 72, 1.0, 64), (114.0, 71, 1.0, 62), (116.0, 67, 1.5, 60),
        (120.0, 75, 1.0, 68), (121.5, 72, 0.75, 64), (122.5, 71, 2.0, 64),
    ]:
        m.note(0, p, b, d, v)

    m.write(path)


# ==============================================================================
# 2. TOB_JUNGLE — Bone Jungle (Mumbo Sugar / Arc De Soleil psych-groove DNA)
#    94 BPM, C# Dorian / Minor
# ==============================================================================
def build_jungle_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(94)
    m = MidiBuilder(bpm, total_beats, TPQ)
    # 0: Clean Guitar (sun-baked surf-psych lead), 1: Fingered Bass (bouncy dub pocket),
    # 2: Rhodes EP (tropical syncopated comping), 3: Steel Guitar (dry dusty skank),
    # 4: Marimba (woody jungle accents)
    m.setup_channels(
        [
            (0, 27, 84, 46, 84, 24,  10),
            (1, 33, 94, 64, 26,  0, -10),
            (2,  4, 72, 78, 72, 28, -14),
            (3, 25, 58, 38, 48, 12,   0),
            (4, 12, 74, 84, 68, 18,   8),
        ],
        drum_vol=76,
        drum_rev=30,
    )

    chords = [
        # A (0-7): C#m7 <-> F#9 hypnotic jungle strut
        (37, [56, 59, 61, 64]),      # C#m7
        (42, [56, 58, 61, 64]),      # F#9 (Dorian A# sparkle)
        (37, [56, 59, 61, 64]),      # C#m7
        (44, [56, 59, 63, 66]),      # G#m7
        # B (8-15): Full percussion + psychedelic double-stops
        (37, [56, 59, 61, 64]),      # C#m7
        (42, [56, 58, 61, 64]),      # F#9
        (40, [56, 59, 63, 66]),      # Emaj9
        (44, [56, 59, 63, 66]),      # G#m7
        # C (16-23): Shimmering hazy bridge + marimba
        (45, [56, 61, 64, 68]),      # Amaj7
        (44, [56, 59, 63, 66]),      # G#m7
        (42, [57, 61, 64, 66]),      # F#m7
        (44, [56, 61, 63, 66]),      # G#7sus4
        # D (24-31): Dubbed-out return
        (37, [56, 59, 61, 64]),      # C#m7
        (42, [56, 58, 61, 64]),      # F#9
        (47, [54, 59, 61, 63]),      # Badd9
        (44, [56, 59, 63, 66]),      # G#m7 -> loops to C#m7
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Bouncy Arc De Soleil bassline
        fifth = root + 7 if root <= 44 else root - 5
        b7 = root + 10 if root <= 42 else root - 2
        oct_up = root + 12
        bass_pat = [
            (0.0, root, 0.75, 78), (1.0, oct_up, 0.35, 64), (1.5, root, 0.45, 70),
            (2.25, fifth, 0.55, 72), (3.0, b7, 0.45, 68), (3.5, oct_up, 0.35, 66),
            (4.0, root, 0.80, 76), (5.5, fifth, 0.45, 68),
            (6.0, b7, 0.55, 70), (7.0, fifth, 0.45, 66), (7.5, root, 0.35, 64),
        ]
        for off, p, dur, vel in bass_pat:
            m.note(1, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-4, 4))

        # Rhodes warm syncopated stabs
        for off, dur, bv in [(0.0, 1.6, 56), (2.5, 1.1, 48), (4.5, 1.5, 52), (6.75, 0.9, 44)]:
            for i, p in enumerate(chord):
                m.note(2, p, b0 + off + i * 0.015, dur, bv + rng.randint(-4, 4))

        # Steel guitar dusty rhythmic skanks (Sections B & D)
        if 8 <= bar < 16 or 24 <= bar < 30:
            for off in (0.75, 1.5, 2.75, 3.5, 4.75, 5.5, 6.75):
                for i, p in enumerate(chord[:3]):
                    m.note(3, p, b0 + off + i * 0.012, 0.16, 46 + rng.randint(-5, 5))

        # Woody marimba jungle pulse (Sections B & C)
        if 8 <= bar < 24:
            for step_i, off in enumerate([0.0, 1.5, 2.25, 3.5, 4.5, 5.75, 6.5]):
                if rng.random() < 0.2:
                    continue
                p = chord[(step_i + idx) % len(chord)] + 12
                m.note(4, p, b0 + off, 0.35, 56 + rng.randint(-6, 6))

        # Kit + Congas + Bongos + Cabasa/Shakers
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            # Continuous 8th shaker/cabasa dust
            for s in range(8):
                sv = (38 if s % 2 == 0 else 26) + rng.randint(-4, 4)
                m.note(9, 70, bb + s * 0.5, 0.12, sv)
            # Conga / Bongo syncopation (enters bar 2)
            if bar >= 2:
                for co, cp, cv in [(0.5, 63, 52), (1.25, 62, 42), (2.25, 64, 54), (3.5, 60, 48)]:
                    if rng.random() > 0.15:
                        m.note(9, cp, bb + co, 0.2, cv + rng.randint(-5, 5))
            # Tight psychedelic groove kit
            m.note(9, 36, bb + 0.0, 0.2, 74)
            m.note(9, 36, bb + 1.75, 0.2, 58)
            m.note(9, 36, bb + 2.5, 0.2, 68)
            if bar >= 4 and bar < 28:
                m.note(9, 38, bb + 1.0, 0.18, 62 + rng.randint(-4, 4))
                m.note(9, 38, bb + 3.0, 0.18, 66 + rng.randint(-4, 4))
                for s in range(8):
                    m.note(9, 42, bb + s * 0.5, 0.1, 36 if s % 2 == 0 else 24)
            else:
                m.note(9, 37, bb + 1.0, 0.14, 48)
                m.note(9, 37, bb + 3.0, 0.14, 50)

    # Clean Electric Guitar: Mumbo Sugar hypnotic pentatonic / Dorian hooks & double-stops
    guitar_lines = [
        # Section A (beats 4..31)
        (4.0, 73, 0.75, 68), (5.0, 76, 0.5, 72), (5.5, 78, 1.0, 74), (7.0, 76, 0.75, 66),
        (8.5, 73, 0.5, 68), (9.0, 70, 0.75, 70), (10.0, 73, 1.5, 72),
        (16.0, 76, 0.75, 70), (17.0, 78, 0.5, 72), (17.5, 80, 1.25, 74), (19.5, 78, 0.75, 68),
        (20.5, 76, 1.25, 68), (24.5, 75, 0.75, 66), (25.5, 73, 0.75, 68), (26.5, 71, 1.5, 66),
        # Section B (beats 32..63) — call & response with higher surf shimmer
        (32.5, 80, 0.75, 74), (33.5, 78, 0.5, 70), (34.0, 76, 1.0, 72), (35.5, 73, 1.5, 70),
        (40.0, 78, 0.75, 72), (41.0, 80, 0.5, 74), (41.5, 82, 1.25, 76), (43.5, 80, 1.0, 70),
        (44.5, 78, 1.25, 68), (48.5, 76, 0.75, 70), (49.5, 78, 0.5, 72), (50.0, 80, 1.5, 74),
        (52.5, 78, 0.75, 68), (53.5, 76, 1.25, 68), (56.5, 75, 1.0, 68), (58.0, 73, 1.5, 66),
        (60.0, 71, 2.0, 64),
        # Section C (beats 64..95) — warm spaced-out bends
        (64.5, 80, 1.5, 70), (66.5, 78, 1.0, 66), (68.0, 76, 2.0, 68),
        (72.5, 75, 1.5, 68), (74.5, 73, 1.0, 64), (76.0, 71, 2.0, 66),
        (80.5, 73, 1.0, 68), (82.0, 76, 1.5, 70), (84.0, 78, 2.0, 72),
        (88.5, 76, 1.0, 66), (90.0, 75, 1.5, 66), (92.0, 73, 2.5, 64),
        # Section D (beats 96..125) — winding down
        (96.5, 76, 1.0, 64), (98.0, 73, 1.5, 64), (104.5, 70, 1.0, 62), (106.0, 73, 1.5, 64),
        (112.5, 75, 1.0, 62), (114.0, 73, 1.5, 60), (120.5, 71, 1.5, 60), (122.5, 68, 2.5, 58),
    ]
    for b, p, d, v in guitar_lines:
        m.note(0, p, b + rng.uniform(-0.01, 0.01), d, v)
        # Subtle surf double-stop (a 4th/3rd underneath) on strong Section B hits
        if 32.0 <= b < 56.0 and v >= 72:
            m.note(0, p - 5, b, d * 0.9, v - 16)

    m.write(path)


# ==============================================================================
# 3. TOB_SPINDLE — Spindle Spire (Summoning the Monkey God / Ethio-jazz DNA)
#    97 BPM, Bb Tizita Minor (Bb C Db F Gb)
# ==============================================================================
def build_spindle_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(97)
    m = MidiBuilder(bpm, total_beats, TPQ)
    # 0: Vibraphone (Ethio-jazz modal shimmer), 1: Baritone Sax (dark low riff),
    # 2: Flute (haunted upper octave unison/counter), 3: Percussive Organ (Farfisa pulse),
    # 4: Acoustic Upright Bass (brooding ostinato), 5: Jazz Guitar (sparse minor-9 comp)
    m.setup_channels(
        [
            (0, 11, 84, 74, 92, 26,  10),
            (1, 67, 82, 46, 76, 14, -14),
            (2, 73, 74, 58, 94, 24,  12),
            (3, 17, 58, 82, 82, 32, -18),
            (4, 32, 92, 62, 34,  0,  -8),
            (5, 26, 62, 38, 70, 16,   6),
        ],
        drum_vol=72,
        drum_rev=42,
    )

    chords = [
        # A (0-7): Hypnotic Ethio-jazz incantation
        (46, [58, 61, 65, 68]),      # Bbm7
        (42, [58, 61, 65, 66]),      # Gbmaj7 (F/Gb rub)
        (46, [58, 61, 65, 68]),      # Bbm7
        (41, [56, 60, 63, 65]),      # Fm7
        # B (8-15): Baritone Sax & Flute ritual unison
        (46, [58, 61, 65, 68]),      # Bbm7
        (39, [58, 61, 63, 66]),      # Ebm7
        (42, [58, 61, 65, 66]),      # Gbmaj7
        (41, [58, 60, 63, 65]),      # F7sus4
        # C (16-23): Farfisa organ swell & shimmering vibes
        (42, [58, 61, 65, 66]),      # Gbmaj7
        (41, [56, 60, 63, 65]),      # Fm7
        (39, [58, 61, 63, 66]),      # Ebm7
        (46, [58, 60, 61, 65]),      # Bbm(add9)
        # D (24-31): Dissolving back into the spire
        (46, [58, 61, 65, 68]),      # Bbm7
        (42, [58, 61, 65, 66]),      # Gbmaj7
        (39, [58, 61, 63, 66]),      # Ebm7
        (41, [57, 60, 63, 66]),      # F7b9 (A + Gb dramatic pull to Bbm)
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Upright bass: taut, brooding Ethio-jazz ostinato
        fifth = root - 5 if root >= 42 else root + 7
        m2 = root - 1 if root == 42 else root + 2
        bass_pat = [
            (0.0, root, 1.3, 78), (1.5, fifth, 0.9, 68), (2.5, root, 1.1, 72),
            (4.0, root, 1.3, 76), (5.5, fifth, 0.85, 68), (6.5, m2, 0.65, 66), (7.25, root, 0.6, 68),
        ]
        for off, p, dur, vel in bass_pat:
            m.note(4, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-4, 4))

        # Sparse jazz guitar chord hits
        for off, dur, bv in [(0.0, 2.2, 50), (4.5, 2.0, 44)]:
            for i, p in enumerate(chord):
                m.note(5, p, b0 + off + i * 0.025, dur, bv + rng.randint(-4, 4))

        # Farfisa percussive organ pulse (enters bar 4, peaks in Section C)
        if 4 <= bar < 28:
            ov = 48 if 16 <= bar < 24 else 34
            for off, dur in [(0.0, 3.6), (4.0, 3.6)]:
                for p in chord[:3]:
                    m.note(3, p + 12, b0 + off, dur, ov)

        # Vibraphone: haunted Ethio-jazz arpeggiated ripples
        vibe_offs = [0.0, 0.75, 1.5, 2.5, 3.25, 4.0, 5.0, 6.0, 7.0]
        for si, off in enumerate(vibe_offs):
            if rng.random() < 0.25:
                continue
            p = chord[(si + idx) % len(chord)] + (12 if si % 2 == 0 else 24)
            m.note(0, p, b0 + off + rng.uniform(-0.01, 0.01), 1.4, 54 + rng.randint(-6, 6))

        # Hypnotic Ethio-jazz drums: rolling ride, low toms, rimshots, shakers
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            for s in range(8):
                m.note(9, 70, bb + s * 0.5, 0.1, 32 if s % 2 == 0 else 20)
            # Rolling ride cymbal pattern
            for ro, rv in [(0.0, 52), (1.0, 42), (1.5, 38), (2.0, 50), (3.0, 44), (3.5, 40)]:
                m.note(9, 51, bb + ro, 0.4, rv + rng.randint(-4, 4))
            m.note(9, 36, bb + 0.0, 0.25, 70)
            m.note(9, 36, bb + 2.5, 0.25, 60)
            m.note(9, 37, bb + 1.0, 0.15, 50)
            m.note(9, 37, bb + 3.0, 0.15, 54)
            # Deep tribal tom rumble in B & C
            if 8 <= bar < 24:
                m.note(9, 41, bb + 1.75, 0.3, 52)
                m.note(9, 45, bb + 3.5, 0.3, 46)

    # Baritone Sax + Flute: Sorcerers-style dark modal ritual theme (Sections B & D)
    ritual_theme = [
        # Section B (beats 32..63) — Tizita minor phrasing (Bb, C, Db, F, Gb)
        (32.0, 58, 1.5, 70), (33.5, 61, 1.0, 68), (34.5, 65, 1.5, 74), (36.5, 66, 2.0, 72),
        (39.0, 65, 1.0, 66), (40.0, 61, 1.5, 68), (42.0, 60, 1.5, 66), (44.0, 58, 2.5, 68),
        (48.0, 65, 1.25, 72), (49.5, 66, 1.0, 74), (50.5, 70, 1.5, 76), (52.5, 66, 1.5, 70),
        (54.5, 65, 1.5, 68), (56.5, 61, 1.5, 66), (58.5, 60, 1.5, 64), (60.5, 58, 2.5, 64),
        # Section D (beats 96..125) — slower eerie recapitulation
        (96.5, 58, 2.0, 64), (99.0, 61, 1.5, 62), (101.0, 65, 2.0, 66),
        (104.5, 66, 2.5, 68), (107.5, 65, 2.0, 62),
        (112.0, 63, 2.0, 62), (114.5, 61, 1.5, 60), (116.5, 60, 2.0, 60),
        (120.0, 57, 2.5, 62), (123.0, 58, 3.0, 58),
    ]
    for b, p, d, v in ritual_theme:
        m.note(1, p - 12, b, d, v)          # Baritone Sax deep growl
        m.note(2, p + 12, b + 0.02, d, v - 8)  # Flute eerie two-octave shadow

    # Flute solo haunting echoes over Section C (beats 64..95)
    flute_c = [
        (64.5, 78, 2.0, 62), (67.0, 77, 1.5, 58), (69.0, 73, 2.5, 60),
        (72.5, 72, 1.5, 58), (74.5, 73, 1.5, 60), (76.5, 77, 2.5, 62),
        (80.5, 75, 1.5, 58), (82.5, 73, 1.5, 56), (84.5, 70, 2.5, 58),
        (88.5, 72, 2.0, 56), (91.0, 70, 3.0, 54),
    ]
    for b, p, d, v in flute_c:
        m.note(2, p, b, d, v)

    m.write(path)


# ==============================================================================
# 4. TOB_ABYSS — Golgotha Pit & Deep Strata (The Traitor / Menahan Street Band)
#    101 BPM, Bb Minor (A# Minor) Daptone Noir Soul
# ==============================================================================
def build_abyss_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(101)
    m = MidiBuilder(bpm, total_beats, TPQ)
    # 0: Trumpet (Daptone noir horn lead), 1: Tenor Sax (warm unison/harmony horn),
    # 2: Fingered Bass (heavy brooding Brooklyn low-end), 3: Jazz Guitar (spaghetti-soul tremolo),
    # 4: Drawbar Organ (dark gospel-noir pad), 5: Acoustic Piano (stark low stabs)
    m.setup_channels(
        [
            (0, 56, 78, 48, 82, 18,  10),
            (1, 66, 80, 74, 82, 18, -10),
            (2, 33, 96, 64, 24,  0, -12),
            (3, 26, 72, 42, 76, 22,  14),
            (4, 16, 54, 64, 88, 30, -16),
            (5,  0, 74, 78, 68, 10,   0),
        ],
        drum_vol=82,
        drum_rev=24,
    )

    chords = [
        # A (0-7): Heavy stalking noir intro
        (34, [53, 58, 61, 65]),      # Bbm7
        (42, [53, 58, 61, 66]),      # Gbmaj7
        (41, [53, 56, 60, 63]),      # Fm7
        (34, [53, 58, 61, 65]),      # Bbm7
        # B (8-15): Horns enter with Menahan Street Band weight
        (34, [53, 58, 61, 65]),      # Bbm7
        (39, [54, 58, 61, 63]),      # Ebm7
        (42, [53, 58, 61, 66]),      # Gbmaj7
        (41, [57, 60, 63, 68]),      # F7#9 (cinematic tension)
        # C (16-23): Organ & tambourine swell
        (42, [53, 58, 61, 66]),      # Gbmaj7
        (37, [53, 56, 61, 63]),      # Dbadd9
        (39, [54, 58, 61, 63]),      # Ebm7
        (41, [57, 60, 63, 68]),      # F7#9
        # D (24-31): Stripping back down to dark breakbeat
        (34, [53, 58, 61, 65]),      # Bbm7
        (42, [53, 58, 61, 66]),      # Gbmaj7
        (39, [54, 58, 61, 63]),      # Ebm7
        (41, [57, 60, 63, 65]),      # F7 -> resolves heavy to Bbm7
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Heavy brooding Daptone bassline locked to the kick
        fifth = root + 7 if root <= 40 else root - 5
        b7 = root + 10 if root <= 37 else root - 2
        bass_pat = [
            (0.0, root, 1.35, 84), (1.5, root, 0.45, 70), (2.25, fifth, 0.85, 74),
            (3.5, b7, 0.4, 68),
            (4.0, root, 1.4, 82), (5.5, fifth, 0.6, 72), (6.5, b7, 0.65, 70), (7.5, root, 0.4, 68),
        ]
        for off, p, dur, vel in bass_pat:
            m.note(2, p, b0 + off + rng.uniform(-0.008, 0.008), dur, vel + rng.randint(-3, 3))

        # Dusty piano low-octave stabs on bar downbeats
        m.note(5, root + 12, b0, 1.6, 66)
        for p in chord[:3]:
            m.note(5, p, b0 + 0.015, 1.4, 56 + rng.randint(-4, 4))
        m.note(5, root + 12, b0 + 4.0, 1.4, 58)

        # Noir guitar chord washes & gritty low pick-ups
        for off, dur, gv in [(0.0, 2.4, 56), (4.0, 2.4, 52)]:
            for i, p in enumerate(chord):
                m.note(3, p, b0 + off + i * 0.03, dur, gv + rng.randint(-4, 4))
        if bar % 4 == 2:
            for off, p in [(6.5, root + 24), (7.0, root + 22), (7.5, root + 19)]:
                m.note(3, p, b0 + off, 0.45, 62)

        # Dark gospel-noir organ pad (Sections B & C)
        if 8 <= bar < 26:
            ov = 46 if 16 <= bar < 24 else 34
            for p in chord[:3]:
                m.note(4, p, b0, 7.8, ov)

        # Heavy Daptone soul breakbeat
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            # Slightly swung tight 8th hats
            for s in range(8):
                swing = 0.035 if s % 2 == 1 else 0.0
                hv = (46 if s % 2 == 0 else 30) + rng.randint(-4, 4)
                m.note(9, 42, bb + s * 0.5 + swing, 0.12, hv)
            # Deep thudding kick
            m.note(9, 36, bb + 0.0, 0.25, 82)
            m.note(9, 36, bb + 1.5, 0.25, 62)
            m.note(9, 36, bb + 2.25, 0.25, 76)
            # Cracking dry snare on 2 & 4 + ghost notes
            m.note(9, 38, bb + 1.0, 0.2, 74 + rng.randint(-4, 4))
            m.note(9, 38, bb + 3.0, 0.2, 78 + rng.randint(-4, 4))
            if rng.random() < 0.55:
                m.note(9, 38, bb + 2.75, 0.1, 32)
            if rng.random() < 0.4:
                m.note(9, 38, bb + 3.75, 0.1, 30)
            # Tambourine backbeat lift in Sections B & C
            if 8 <= bar < 24:
                m.note(9, 54, bb + 1.0, 0.25, 50)
                m.note(9, 54, bb + 3.0, 0.25, 54)

    # Trumpet + Tenor Sax: The Traitor smoky, mournful minor-key horn swells
    horn_phrases = [
        # Section B (beats 32..63)
        (32.5, 70, 2.5, 68), (35.5, 68, 1.0, 62), (37.0, 65, 2.5, 66),
        (40.5, 66, 2.0, 66), (43.0, 65, 1.5, 62), (45.0, 63, 2.5, 64),
        (48.5, 65, 1.5, 66), (50.5, 66, 1.5, 68), (52.5, 70, 2.5, 72),
        (56.5, 69, 2.5, 70), (59.5, 68, 1.5, 64), (61.5, 65, 2.0, 64),
        # Section C (beats 64..95) — swelling cinematic horn chords/counter-line
        (64.0, 73, 2.5, 72), (67.0, 70, 1.5, 66), (69.0, 66, 2.5, 68),
        (72.5, 68, 2.0, 68), (75.0, 65, 2.5, 66),
        (80.5, 66, 2.0, 68), (83.0, 68, 1.5, 70), (85.0, 70, 2.5, 72),
        (88.5, 69, 3.0, 72), (92.0, 65, 3.0, 66),
        # Section D (beats 96..124) — lonely dying echo
        (97.0, 70, 2.5, 60), (105.0, 66, 2.5, 56), (113.0, 63, 2.5, 54), (120.5, 65, 3.0, 54),
    ]
    for b, p, d, v in horn_phrases:
        m.note(0, p, b, d, v)               # Trumpet
        m.note(1, p - 12, b + 0.015, d, v)  # Tenor Sax warm octave below

    m.write(path)


if __name__ == "__main__":
    render_seamless_ogg(
        "tob_kiln",
        build_kiln_midi,
        bpm=104,
        bars=32,
        tail_sec=4.0,
        fx="highpass=f=36,lowpass=f=6800,equalizer=f=240:t=q:w=1.2:g=1.8,aecho=0.8:0.8:55|120:0.26|0.14",
        fs_gain="1.15",
        out_vol="1.85",
    )
    render_seamless_ogg(
        "tob_jungle",
        build_jungle_midi,
        bpm=94,
        bars=32,
        tail_sec=4.0,
        fx="highpass=f=35,lowpass=f=7000,equalizer=f=200:t=q:w=1.2:g=2.0,aecho=0.8:0.78:65|145:0.24|0.12",
        fs_gain="1.15",
        out_vol="1.85",
    )
    render_seamless_ogg(
        "tob_spindle",
        build_spindle_midi,
        bpm=97,
        bars=32,
        tail_sec=4.5,
        fx="highpass=f=34,lowpass=f=6000,equalizer=f=200:t=q:w=1.1:g=2.4,aecho=0.8:0.8:60|130:0.25|0.15",
        fs_gain="1.15",
        out_vol="1.85",
    )
    render_seamless_ogg(
        "tob_abyss",
        build_abyss_midi,
        bpm=101,
        bars=32,
        tail_sec=4.0,
        fx="highpass=f=34,lowpass=f=5600,equalizer=f=160:t=q:w=1.1:g=2.8,aecho=0.8:0.78:50|110:0.22|0.12",
        fs_gain="1.15",
        out_vol="1.9",
    )
