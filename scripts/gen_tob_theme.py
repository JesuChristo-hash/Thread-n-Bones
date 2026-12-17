import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_OGG = "public/assets/audio/tob_theme.ogg"
TMP_MID = "/tmp/tob_theme.mid"
TMP_WAV = "/tmp/tob_raw.wav"

BPM = 92
TPQ = 480
BARS = 32
BEATS_PER_BAR = 4
TOTAL_BEATS = BARS * BEATS_PER_BAR
LOOP_SEC = TOTAL_BEATS * 60.0 / BPM
TAIL_SEC = 4.0  # reverb wraparound tail

rng = random.Random(42)


def vlq(n: int) -> bytes:
    buf = [n & 0x7F]
    n >>= 7
    while n:
        buf.append((n & 0x7F) | 0x80)
        n >>= 7
    return bytes(reversed(buf))


class MidiBuilder:
    def __init__(self, bpm: int, tpq: int = 480):
        self.bpm = bpm
        self.tpq = tpq
        self.events = []  # (tick, order, bytes)

    def _t(self, beat: float) -> int:
        return max(0, int(round(beat * self.tpq)))

    def program(self, ch: int, prog: int, beat: float = 0.0):
        self.events.append((self._t(beat), 1, bytes([0xC0 | ch, prog & 0x7F])))

    def cc(self, ch: int, ctrl: int, val: int, beat: float = 0.0):
        self.events.append((self._t(beat), 1, bytes([0xB0 | ch, ctrl & 0x7F, val & 0x7F])))

    def pitch_bend(self, ch: int, offset: int, beat: float = 0.0):
        # offset in [-8192, 8191]
        v = max(0, min(16383, 8192 + offset))
        self.events.append((self._t(beat), 1, bytes([0xE0 | ch, v & 0x7F, (v >> 7) & 0x7F])))

    def note(self, ch: int, pitch: int, beat: float, dur: float, vel: int):
        vel = max(1, min(127, vel))
        p = max(0, min(127, pitch))
        t_on = self._t(beat)
        t_off = self._t(beat + dur)
        self.events.append((t_on, 2, bytes([0x90 | ch, p, vel])))
        self.events.append((t_off, 0, bytes([0x80 | ch, p, 0])))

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

        # Pad end of MIDI slightly so fluidsynth captures full release tail
        end_tick = self._t(TOTAL_BEATS + 8)
        track += vlq(max(0, end_tick - last_tick)) + b"\xFF\x2F\x00"

        header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, self.tpq)
        body = b"MTrk" + struct.pack(">I", len(track)) + bytes(track)
        with open(path, "wb") as f:
            f.write(header + body)


def build_tob_midi(path: str):
    m = MidiBuilder(BPM, TPQ)

    # Channel setup (FluidR3_GM.sf2)
    # 0: Rhodes (Onward chord pulse)
    # 1: Warm Pad (cavernous bed)
    # 2: Marimba (Blocks woody ostinato)
    # 3: Acoustic Bass (hollow low end)
    # 4: French Horn (Onward melancholic lead)
    # 5: Vibraphone (Blocks glassy chimes)
    # 9: GM Drums (Blocks dry quirky groove)
    setup = [
        (0, 4,  86, 56, 78, 25, -45),   # Rhodes, slightly flat for tape drift
        (1, 89, 54, 64, 96, 40,  18),   # Warm Pad
        (2, 12, 76, 74, 48, 10,   0),   # Marimba
        (3, 32, 82, 62, 30,  0, -15),   # Acoustic Bass
        (4, 60, 72, 50, 92, 20,  22),   # French Horn
        (5, 11, 66, 80, 88, 30,  12),   # Vibraphone
    ]
    for ch, prog, vol, pan, rev, cho, bend in setup:
        m.program(ch, prog)
        m.cc(ch, 7, vol)
        m.cc(ch, 10, pan)
        m.cc(ch, 91, rev)
        m.cc(ch, 93, cho)
        m.pitch_bend(ch, bend)

    m.cc(9, 7, 68)
    m.cc(9, 91, 24)  # dry percussion

    # 32-bar harmonic map (each entry = 2 bars)
    # A (0-7): Onward foundation + Blocks marimba/percussion entry
    # B (8-15): Lonely French horn drifts over the pulse
    # C (16-23): Blocks nostalgic lift + vibraphone chimes
    # D (24-31): Sparse cavernous return, dissolving cleanly into bar 0
    prog_chords = [
        # Section A (bars 0-7)
        (50, [50, 53, 57, 60, 64]),  # Dm9
        (43, [47, 50, 52, 57, 62]),  # G6/9
        (46, [46, 50, 53, 57, 60]),  # Bbmaj9
        (45, [45, 50, 52, 55, 60]),  # A7sus4
        # Section B (bars 8-15)
        (50, [50, 53, 57, 60, 64]),  # Dm9
        (43, [47, 50, 52, 57, 62]),  # G6/9
        (46, [46, 50, 53, 57, 60]),  # Bbmaj9
        (45, [45, 48, 52, 55, 60]),  # Am7
        # Section C (bars 16-23)
        (41, [48, 52, 57, 60, 64]),  # Fmaj7
        (40, [47, 50, 55, 59, 62]),  # Em7
        (50, [50, 53, 57, 60, 64]),  # Dm9
        (48, [48, 52, 55, 59, 64]),  # Cmaj7
        # Section D (bars 24-31)
        (46, [46, 50, 53, 57, 62]),  # Bbmaj7
        (45, [45, 48, 52, 55, 60]),  # Am7
        (43, [43, 46, 50, 53, 57]),  # Gm9
        (45, [45, 50, 52, 55, 60]),  # A7sus4 -> loops to Dm9
    ]

    for idx, (bass_root, chord) in enumerate(prog_chords):
        bar_start = idx * 2
        b0 = bar_start * 4.0

        # 1. Rhodes: Onward rocking chord pulse (every 2 beats, gentle stagger)
        for half in range(4):
            hb = b0 + half * 2.0
            base_v = 56 if half % 2 == 0 else 44
            for i, note_p in enumerate(chord):
                jitter = rng.uniform(-0.015, 0.025) + i * 0.02
                vel = base_v + rng.randint(-5, 5)
                m.note(0, note_p, hb + jitter, 1.85, vel)

        # 2. Warm Pad: enters in B, swells in C, lingers in D
        if bar_start >= 8:
            pad_v = 36 if bar_start < 16 else (46 if bar_start < 24 else 34)
            for note_p in chord[:3]:
                m.note(1, note_p, b0, 7.8, pad_v)

        # 3. Acoustic Bass: slow, hollow root + fifth
        m.note(3, bass_root, b0, 3.6, 72 + rng.randint(-4, 4))
        fifth = bass_root + 7 if bass_root < 48 else bass_root - 5
        m.note(3, fifth, b0 + 4.0, 2.5, 60 + rng.randint(-4, 4))
        if bar_start < 28:
            m.note(3, bass_root, b0 + 6.5, 1.3, 54 + rng.randint(-4, 4))

        # 4. Marimba: Blocks-style woody syncopated ostinato
        if 2 <= bar_start < 28:
            pattern = [0.0, 0.75, 1.5, 2.5, 3.25, 4.0, 5.0, 5.75, 6.5, 7.25]
            for step_i, off in enumerate(pattern):
                if rng.random() < 0.14:
                    continue
                note_p = chord[(step_i + idx) % len(chord)] + 12
                vel = (58 if step_i % 3 == 0 else 44) + rng.randint(-6, 6)
                m.note(2, note_p, b0 + off + rng.uniform(-0.01, 0.01), 0.35, vel)

        # 5. Dry quirky percussion (Blocks pocket), thins out in Section D
        if 4 <= bar_start < 26:
            for bar_off in (0.0, 4.0):
                bb = b0 + bar_off
                # Soft kick
                m.note(9, 36, bb + 0.0, 0.2, 62 + rng.randint(-4, 4))
                m.note(9, 36, bb + 2.5, 0.2, 50 + rng.randint(-4, 4))
                # Rimshot / side stick
                m.note(9, 37, bb + 1.0, 0.15, 48 + rng.randint(-5, 5))
                m.note(9, 37, bb + 3.0, 0.15, 52 + rng.randint(-5, 5))
                # Woodblock syncopation
                if rng.random() < 0.75:
                    m.note(9, 77, bb + 1.75, 0.1, 40 + rng.randint(-5, 5))
                if rng.random() < 0.55:
                    m.note(9, 76, bb + 3.5, 0.1, 34 + rng.randint(-4, 4))
                # Light shaker / closed hat on off-beats
                for s in (0.5, 1.5, 2.5, 3.5):
                    m.note(9, 82, bb + s, 0.1, 28 + rng.randint(-5, 5))

    # 6. French Horn: lonely Onward-style drifting melody (Sections B & D)
    horn_phrases = [
        # Section B (beats 32..63)
        (33.0, 62, 3.5, 58), (37.0, 65, 2.5, 62), (40.0, 64, 5.0, 56),
        (48.5, 62, 2.5, 54), (51.5, 60, 3.5, 58), (56.0, 57, 6.0, 52),
        # Section D (beats 96..123)
        (98.0, 65, 4.0, 56), (103.0, 64, 3.0, 52), (107.0, 62, 4.5, 54),
        (113.0, 60, 3.5, 48), (118.0, 57, 5.5, 44),
    ]
    for beat, pitch, dur, vel in horn_phrases:
        m.note(4, pitch, beat, dur, vel)

    # 7. Vibraphone: Blocks-style warm chimes (Sections C & tail of D)
    vibe_notes = [
        (64.0, 72, 2.5, 54), (66.5, 76, 1.5, 48), (68.0, 79, 3.0, 56),
        (72.0, 74, 2.5, 52), (75.0, 71, 2.0, 46), (78.0, 72, 2.5, 50),
        (80.5, 74, 2.0, 54), (83.0, 76, 2.5, 52), (86.0, 72, 3.0, 48),
        (89.5, 71, 2.0, 46), (92.0, 72, 3.5, 50),
        # Quiet closing sparkle in D
        (104.0, 76, 3.0, 40), (112.0, 74, 3.5, 38), (120.0, 72, 4.0, 36),
    ]
    for beat, pitch, dur, vel in vibe_notes:
        m.note(5, pitch, beat, dur, vel)

    m.write(path)


def render_seamless_ogg():
    os.makedirs(os.path.dirname(OUT_OGG), exist_ok=True)
    build_tob_midi(TMP_MID)

    # Render MIDI -> WAV with FluidSynth
    subprocess.run(
        [
            "fluidsynth", "-ni",
            "-g", "1.2",
            "-r", "44100",
            "-F", TMP_WAV,
            SF2_PATH, TMP_MID,
        ],
        check=True,
    )

    # Weather the mix + wrap reverb tail seamlessly onto bar 1
    fx = (
        "highpass=f=35,lowpass=f=6600,"
        "equalizer=f=240:t=q:w=1.2:g=2.0,"
        "aecho=0.8:0.75:45|90:0.22|0.14"
    )
    filter_chain = (
        f"[0:a]{fx},atrim=start=0:end={LOOP_SEC:.6f},asetpts=PTS-STARTPTS[main];"
        f"[1:a]{fx},atrim=start={LOOP_SEC:.6f}:end={LOOP_SEC + TAIL_SEC:.6f},"
        f"asetpts=PTS-STARTPTS,afade=t=out:st={TAIL_SEC - 1.0:.6f}:d=1.0[tail];"
        f"[main][tail]amix=inputs=2:duration=first:normalize=0,"
        f"volume=1.9,alimiter=limit=0.95[out]"
    )

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", TMP_WAV,
            "-i", TMP_WAV,
            "-filter_complex", filter_chain,
            "-map", "[out]",
            "-c:a", "libvorbis",
            "-q:a", "5",
            OUT_OGG,
        ],
        check=True,
    )

    for p in (TMP_MID, TMP_WAV):
        if os.path.exists(p):
            os.remove(p)

    print(f"Rendered seamless loop ({LOOP_SEC:.2f}s) -> {OUT_OGG}")


if __name__ == "__main__":
    render_seamless_ogg()
