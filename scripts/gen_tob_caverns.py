import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_OGG = "public/assets/audio/tob_caverns.ogg"
TMP_MID = "/tmp/tob_caverns.mid"
TMP_WAV = "/tmp/tob_caverns_raw.wav"

BPM = 78
TPQ = 480
BARS = 32
BEATS_PER_BAR = 4
TOTAL_BEATS = BARS * BEATS_PER_BAR
LOOP_SEC = TOTAL_BEATS * 60.0 / BPM
TAIL_SEC = 5.0  # deeper cavern reverb wraparound

rng = random.Random(108)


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

        end_tick = self._t(TOTAL_BEATS + 10)
        track += vlq(max(0, end_tick - last_tick)) + b"\xFF\x2F\x00"

        header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, self.tpq)
        body = b"MTrk" + struct.pack(">I", len(track)) + bytes(track)
        with open(path, "wb") as f:
            f.write(header + body)


def build_caverns_midi(path: str):
    m = MidiBuilder(BPM, TPQ)

    # Channel setup (FluidR3_GM.sf2)
    # 0: Electric Piano 2 (glassy subterranean chords)
    # 1: Halo Pad (distant cavern air)
    # 2: Kalimba (water-drop / crystal ostinato)
    # 3: Fretless Bass (hollow low-end drone)
    # 4: Cello (slow melancholic lead)
    # 5: Orchestral Harp (sparse dusty plucks)
    # 9: GM Drums (sparse deep toms, rimshots, muted metal)
    setup = [
        (0, 5,   78, 54, 92, 35, -32),  # EP 2, slight downward drift
        (1, 94,  48, 64, 108, 45, 16),  # Halo Pad
        (2, 108, 82, 78, 84, 20,   0),  # Kalimba
        (3, 35,  84, 62, 42, 10, -14),  # Fretless Bass
        (4, 42,  76, 48, 96, 25,  18),  # Cello
        (5, 46,  72, 82, 90, 20, -10),  # Orchestral Harp
    ]
    for ch, prog, vol, pan, rev, cho, bend in setup:
        m.program(ch, prog)
        m.cc(ch, 7, vol)
        m.cc(ch, 10, pan)
        m.cc(ch, 91, rev)
        m.cc(ch, 93, cho)
        m.pitch_bend(ch, bend)

    m.cc(9, 7, 64)
    m.cc(9, 91, 68)  # wetter cavern percussion

    # 32-bar harmonic map in F# Phrygian / Minor (each entry = 2 bars)
    prog_chords = [
        # Section A (bars 0-7): Hollow descent
        (42, [54, 57, 61, 64]),        # F#m7
        (43, [55, 59, 62, 66]),        # Gmaj7 (Phrygian bII)
        (40, [52, 55, 59, 62, 66]),    # Em9
        (49, [54, 59, 61, 64]),        # C#7sus4
        # Section B (bars 8-15): Cello enters
        (42, [54, 57, 61, 64]),        # F#m7
        (50, [54, 57, 61, 64]),        # Dmaj9
        (47, [54, 57, 61, 62]),        # Bm9
        (49, [52, 56, 59, 64]),        # C#m7
        # Section C (bars 16-23): C418-style crystalline drift
        (50, [54, 57, 61, 66]),        # Dmaj7
        (45, [52, 57, 59, 61]),        # Aadd9
        (43, [55, 59, 62, 66]),        # Gmaj7
        (42, [54, 57, 61, 64]),        # F#m7
        # Section D (bars 24-31): Dissolving back into bar 0
        (47, [54, 57, 59, 62]),        # Bm7
        (43, [55, 59, 62, 66]),        # Gmaj7
        (40, [52, 55, 59, 62]),        # Em7
        (49, [54, 59, 61, 64]),        # C#7sus4 -> loops to F#m7
    ]

    for idx, (bass_root, chord) in enumerate(prog_chords):
        bar_start = idx * 2
        b0 = bar_start * 4.0

        # 1. Electric Piano 2: slow, rolled cavern chords (every 4 beats)
        for half in range(2):
            hb = b0 + half * 4.0
            base_v = 52 if half == 0 else 42
            for i, note_p in enumerate(chord):
                stagger = i * 0.06 + rng.uniform(-0.015, 0.02)
                m.note(0, note_p, hb + stagger, 3.6, base_v + rng.randint(-4, 4))

        # 2. Halo Pad: quiet subterranean air throughout, swells in C
        pad_v = 30 if bar_start < 16 else (42 if bar_start < 24 else 28)
        for note_p in chord[:3]:
            m.note(1, note_p, b0, 7.8, pad_v)

        # 3. Fretless Bass: deep sustained root + occasional fifth
        m.note(3, bass_root, b0, 4.5, 70 + rng.randint(-4, 4))
        if bar_start < 28:
            fifth = bass_root + 7 if bass_root < 46 else bass_root - 5
            m.note(3, fifth, b0 + 5.0, 2.6, 56 + rng.randint(-4, 4))

        # 4. Kalimba: irregular echoing water-drop motif
        if 2 <= bar_start < 30:
            pattern = [0.0, 1.25, 2.0, 3.5, 4.5, 5.75, 6.75]
            for step_i, off in enumerate(pattern):
                if rng.random() < 0.22:
                    continue
                octave_up = 12 if (step_i % 2 == 0) else 24
                note_p = chord[(step_i + idx) % len(chord)] + octave_up
                vel = (56 if step_i % 3 == 0 else 42) + rng.randint(-6, 6)
                m.note(2, note_p, b0 + off + rng.uniform(-0.015, 0.015), 0.55, vel)

        # 5. Sparse subterranean percussion (enters bar 4, fades out in D)
        if 4 <= bar_start < 26:
            for bar_off in (0.0, 4.0):
                bb = b0 + bar_off
                # Deep muffled floor tom pulse
                m.note(9, 41, bb + 0.0, 0.35, 54 + rng.randint(-4, 4))
                if rng.random() < 0.6:
                    m.note(9, 43, bb + 2.75, 0.3, 42 + rng.randint(-4, 4))
                # Distant rimshot
                m.note(9, 37, bb + 2.0, 0.15, 44 + rng.randint(-5, 5))
                # Metallic cavern ping (muted triangle / soft ride)
                if rng.random() < 0.65:
                    m.note(9, 80, bb + 1.5, 0.2, 34 + rng.randint(-5, 5))
                if rng.random() < 0.45:
                    m.note(9, 80, bb + 3.5, 0.2, 28 + rng.randint(-4, 4))

    # 6. Cello: slow, mournful subterranean phrases (Sections B & D)
    cello_phrases = [
        # Section B (beats 32..63)
        (32.5, 61, 4.0, 62), (37.0, 64, 2.5, 64), (40.0, 66, 4.5, 60),
        (45.0, 64, 2.5, 56), (48.0, 61, 3.5, 58), (52.0, 59, 3.5, 54),
        (56.0, 56, 6.0, 52),
        # Section D (beats 96..125)
        (96.5, 62, 3.5, 58), (100.5, 61, 3.0, 54), (104.0, 59, 4.5, 56),
        (109.5, 62, 3.5, 52), (114.0, 59, 3.5, 48), (118.5, 55, 3.0, 46),
        (122.0, 54, 5.0, 44),
    ]
    for beat, pitch, dur, vel in cello_phrases:
        m.note(4, pitch, beat, dur, vel)

    # 7. Orchestral Harp: sparse crystalline counter-lines (Section C & tail of D)
    harp_notes = [
        (64.0, 73, 2.5, 56), (66.0, 78, 2.0, 52), (68.5, 76, 3.0, 54),
        (72.0, 73, 2.5, 50), (75.0, 71, 2.5, 48), (78.0, 69, 2.5, 50),
        (80.5, 71, 2.0, 54), (83.0, 74, 2.5, 52), (86.0, 78, 3.0, 50),
        (89.5, 76, 2.0, 48), (92.0, 73, 3.5, 50),
        # Faint closing echoes in D
        (106.0, 74, 3.5, 40), (114.0, 71, 3.5, 38), (121.0, 73, 4.5, 36),
    ]
    for beat, pitch, dur, vel in harp_notes:
        m.note(5, pitch, beat, dur, vel)

    m.write(path)


def render_seamless_ogg():
    os.makedirs(os.path.dirname(OUT_OGG), exist_ok=True)
    build_caverns_midi(TMP_MID)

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

    fx = (
        "highpass=f=32,lowpass=f=5800,"
        "equalizer=f=180:t=q:w=1.1:g=2.5,"
        "aecho=0.8:0.8:75|160:0.28|0.18"
    )
    filter_chain = (
        f"[0:a]{fx},atrim=start=0:end={LOOP_SEC:.6f},asetpts=PTS-STARTPTS[main];"
        f"[1:a]{fx},atrim=start={LOOP_SEC:.6f}:end={LOOP_SEC + TAIL_SEC:.6f},"
        f"asetpts=PTS-STARTPTS,afade=t=out:st={TAIL_SEC - 1.2:.6f}:d=1.2[tail];"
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
