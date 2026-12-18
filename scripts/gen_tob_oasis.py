import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_OGG = "public/assets/audio/tob_oasis.ogg"
TMP_MID = "/tmp/tob_oasis.mid"
TMP_WAV = "/tmp/tob_oasis_raw.wav"

BPM = 96
TPQ = 480
BARS = 32
BEATS_PER_BAR = 4
TOTAL_BEATS = BARS * BEATS_PER_BAR
LOOP_SEC = TOTAL_BEATS * 60.0 / BPM  # 80.00s exact
TAIL_SEC = 4.0

rng = random.Random(77)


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

        end_tick = self._t(TOTAL_BEATS + 8)
        track += vlq(max(0, end_tick - last_tick)) + b"\xFF\x2F\x00"

        header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, self.tpq)
        body = b"MTrk" + struct.pack(">I", len(track)) + bytes(track)
        with open(path, "wb") as f:
            f.write(header + body)


def build_oasis_midi(path: str):
    m = MidiBuilder(BPM, TPQ)

    # Channel setup (FluidR3_GM.sf2)
    # 0: Electric Piano 1 / Rhodes (shared warm chord bed)
    # 1: Celesta (Snowpoint City midnight bells)
    # 2: Electric Bass - Finger (Paper Machine 70s funk pocket)
    # 3: Jazz Electric Guitar (Paper Machine laid-back lead)
    # 4: Clavinet (soft syncopated fusion comping)
    # 5: Slow Strings (Snowpoint nostalgic swell)
    # 9: GM Drums (dry 70s studio pocket)
    setup = [
        (0, 4,  84, 52, 68, 30, -24),  # Rhodes
        (1, 8,  78, 76, 86, 22,  10),  # Celesta
        (2, 33, 92, 64, 22,  0, -10),  # Fingered Bass
        (3, 26, 80, 44, 62, 18,  14),  # Jazz Guitar
        (4, 7,  52, 84, 34, 12,   0),  # Clavinet (tucked back)
        (5, 49, 54, 64, 92, 35,  12),  # Slow Strings
    ]
    for ch, prog, vol, pan, rev, cho, bend in setup:
        m.program(ch, prog)
        m.cc(ch, 7, vol)
        m.cc(ch, 10, pan)
        m.cc(ch, 91, rev)
        m.cc(ch, 93, cho)
        m.pitch_bend(ch, bend)

    m.cc(9, 7, 74)
    m.cc(9, 91, 20)  # tight, dry 70s studio kit

    # 32-bar harmonic map in Eb Major / C Minor (each entry = 2 bars)
    # A (0-7): Snowpoint celesta + Rhodes, Paper Machine groove eases in
    # B (8-15): Full 1977 jazz-funk pocket + clean jazz guitar lead
    # C (16-23): Lush winter string swell + chromatic city-pop turnarounds
    # D (24-31): Cool-down into rimshot/celesta loop seam
    prog_chords = [
        # Section A (bars 0-7)
        (44, [56, 60, 63, 67, 70]),  # Abmaj9
        (43, [55, 58, 62, 65]),      # Gm7
        (48, [58, 62, 63, 67]),      # Cm9
        (46, [56, 60, 62, 67]),      # Bb13
        # Section B (bars 8-15)
        (44, [56, 60, 63, 67, 70]),  # Abmaj9
        (43, [55, 59, 63, 65]),      # G7#5 (fusion tension)
        (48, [58, 62, 63, 67]),      # Cm9
        (41, [56, 60, 63, 67]),      # Fm9
        # Section C (bars 16-23)
        (44, [56, 60, 63, 67, 70]),  # Abmaj9
        (46, [56, 60, 62, 67]),      # Bb13
        (39, [55, 58, 62, 65]),      # Ebmaj9
        (48, [58, 62, 63, 67]),      # Cm9
        # Section D (bars 24-31)
        (41, [56, 60, 63, 67]),      # Fm9
        (43, [55, 58, 62, 65]),      # Gm7
        (44, [56, 60, 63, 67]),      # Abmaj7
        (46, [56, 60, 62, 65]),      # Bb9sus4 -> loops to Abmaj9
    ]

    for idx, (bass_root, chord) in enumerate(prog_chords):
        bar_start = idx * 2
        b0 = bar_start * 4.0

        # 1. Rhodes: warm syncopated 70s comping (Snowpoint pulse + fusion push)
        rhodes_hits = [(0.0, 2.3, 60), (2.5, 1.4, 48), (4.0, 2.2, 56), (6.5, 1.3, 46)]
        for off, dur, base_v in rhodes_hits:
            for i, p in enumerate(chord):
                stagger = i * 0.018 + rng.uniform(-0.008, 0.012)
                m.note(0, p, b0 + off + stagger, dur, base_v + rng.randint(-4, 4))

        # 2. Fingered Electric Bass: Paper Machine pocket (enters bar 2)
        if bar_start >= 2:
            oct_up = bass_root + 12
            fifth = bass_root + 7 if bass_root <= 44 else bass_root - 5
            flat_seven = bass_root + 10 if bass_root <= 43 else bass_root - 2
            if bar_start < 28:
                bass_line = [
                    (0.0,  bass_root,  0.85, 76),
                    (1.5,  bass_root,  0.40, 64),
                    (2.0,  fifth,      0.65, 68),
                    (2.75, flat_seven, 0.45, 62),
                    (3.5,  oct_up,     0.35, 66),
                    (4.0,  bass_root,  0.90, 74),
                    (5.5,  fifth,      0.45, 64),
                    (6.0,  flat_seven, 0.60, 66),
                    (7.0,  oct_up,     0.35, 68),
                    (7.5,  fifth,      0.35, 60),
                ]
            else:
                # Sparse closing bass
                bass_line = [
                    (0.0, bass_root, 2.5, 68),
                    (4.0, fifth,     2.0, 58),
                    (6.5, bass_root, 1.2, 54),
                ]
            for off, p, dur, vel in bass_line:
                m.note(2, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-4, 4))

        # 3. Clavinet: subtle muted funk-fusion comping (Sections B & C)
        if 8 <= bar_start < 24:
            clav_offs = [0.75, 1.5, 2.75, 3.5, 4.75, 5.75, 6.75]
            for step_i, off in enumerate(clav_offs):
                if rng.random() < 0.25:
                    continue
                p = chord[(step_i + idx) % len(chord)]
                m.note(4, p, b0 + off, 0.16, 44 + rng.randint(-6, 6))

        # 4. Slow Strings: Snowpoint winter swell (Section C & gentle fade in D)
        if 16 <= bar_start < 28:
            str_v = 48 if bar_start < 24 else 34
            for p in chord[:3]:
                m.note(5, p + 12, b0, 7.8, str_v)

        # 5. Dry 70s Studio Drums (hats/rimshot at bar 2, full pocket bars 4..25, cool-down 26..29)
        if 2 <= bar_start < 30:
            full_groove = 4 <= bar_start < 26
            for bar_off in (0.0, 4.0):
                bb = b0 + bar_off
                # Tight 8th/16th closed hi-hat with human swing
                for step in range(8):
                    h_off = step * 0.5
                    h_vel = (44 if step % 2 == 0 else 30) + rng.randint(-4, 4)
                    if full_groove and step == 7 and rng.random() < 0.35:
                        m.note(9, 46, bb + h_off, 0.35, 38)  # subtle open hat lift
                    else:
                        m.note(9, 42, bb + h_off, 0.12, h_vel)
                    if full_groove and step in (1, 5) and rng.random() < 0.5:
                        m.note(9, 42, bb + h_off + 0.25, 0.08, 24)  # 16th ghost tick

                if full_groove:
                    # Syncopated Paper Machine kick
                    m.note(9, 36, bb + 0.0,  0.2, 72 + rng.randint(-4, 4))
                    m.note(9, 36, bb + 1.75, 0.2, 54 + rng.randint(-4, 4))
                    m.note(9, 36, bb + 2.5,  0.2, 66 + rng.randint(-4, 4))
                    # Crisp backbeat snare + rim layer
                    m.note(9, 38, bb + 1.0, 0.18, 62 + rng.randint(-5, 5))
                    m.note(9, 38, bb + 3.0, 0.18, 66 + rng.randint(-5, 5))
                    if rng.random() < 0.45:
                        m.note(9, 38, bb + 3.75, 0.1, 30)  # ghost snare
                else:
                    # Intro / outro rimshot pocket
                    m.note(9, 37, bb + 1.0, 0.15, 42 + rng.randint(-4, 4))
                    m.note(9, 37, bb + 3.0, 0.15, 46 + rng.randint(-4, 4))
                    if bar_start < 4:
                        m.note(9, 36, bb + 0.0, 0.2, 52)

    # 6. Celesta: Snowpoint City (Night) crystalline bell melody (Sections A, C, D)
    celesta_notes = [
        # Section A (beats 0..31) — delicate winter chime motif
        (0.0, 79, 1.2, 60), (1.5, 82, 1.0, 54), (2.5, 84, 1.5, 62),
        (4.5, 82, 1.2, 56), (6.0, 79, 1.8, 52),
        (8.0, 77, 1.2, 58), (9.5, 79, 1.0, 54), (10.5, 82, 1.8, 60),
        (13.0, 79, 1.5, 52), (15.0, 75, 1.0, 48),
        (16.0, 79, 1.2, 62), (17.5, 82, 1.0, 56), (18.5, 86, 1.8, 64),
        (21.0, 84, 1.5, 58), (23.0, 82, 1.2, 54),
        (24.5, 79, 1.5, 56), (26.5, 77, 1.5, 52), (28.5, 74, 2.5, 50),
        # Sparse glassy sparkles during Section B guitar lead
        (36.0, 84, 1.5, 44), (44.0, 82, 1.5, 42), (52.0, 86, 1.5, 44), (60.0, 84, 1.8, 42),
        # Section C (beats 64..95) — cascading high snow chimes
        (64.0, 84, 1.0, 62), (65.0, 82, 1.0, 56), (66.0, 79, 1.5, 58), (68.0, 86, 2.0, 64),
        (72.0, 84, 1.2, 58), (73.5, 82, 1.0, 54), (75.0, 79, 1.5, 56), (77.0, 77, 2.0, 52),
        (80.0, 82, 1.2, 60), (81.5, 86, 1.2, 62), (83.0, 87, 2.0, 64), (86.0, 84, 2.0, 58),
        (88.5, 82, 1.5, 56), (90.5, 79, 1.5, 54), (92.5, 77, 2.5, 50),
        # Section D (beats 96..126) — echoing intro back into bar 0
        (96.5, 79, 1.5, 54), (98.5, 82, 1.5, 52), (101.0, 84, 2.0, 56),
        (104.5, 82, 1.5, 50), (107.0, 79, 2.0, 48),
        (112.0, 77, 1.5, 48), (114.0, 79, 1.5, 46), (116.5, 82, 2.5, 50),
        (121.0, 79, 2.0, 44), (124.0, 77, 3.0, 42),
    ]
    for beat, pitch, dur, vel in celesta_notes:
        m.note(1, pitch, beat + rng.uniform(-0.008, 0.008), dur, vel)

    # 7. Jazz Guitar: Paper Machine smoky 70s fusion lead (Sections B & D)
    guitar_phrases = [
        # Section B (beats 32..63)
        (32.5, 67, 0.75, 66), (33.5, 70, 0.5, 68), (34.0, 72, 1.5, 72),
        (36.0, 70, 0.75, 64), (37.0, 67, 1.25, 66), (38.75, 63, 1.0, 60),
        (40.5, 65, 0.75, 66), (41.5, 67, 0.5, 68), (42.0, 71, 1.75, 72),  # G7#5 color tone
        (44.5, 72, 1.0, 68), (46.0, 70, 1.5, 64),
        (48.5, 72, 0.75, 70), (49.5, 74, 0.5, 72), (50.0, 75, 1.5, 74),
        (52.0, 74, 0.75, 68), (53.0, 72, 1.25, 66), (54.5, 70, 1.0, 64),
        (56.5, 68, 1.0, 66), (58.0, 67, 0.75, 64), (59.0, 65, 1.5, 62),
        (61.0, 63, 2.0, 58),
        # Warm answering licks in Section C & D
        (70.5, 70, 0.75, 60), (71.5, 72, 1.5, 64),
        (86.5, 72, 0.75, 62), (87.5, 70, 1.5, 60),
        (100.5, 67, 1.0, 56), (102.0, 70, 1.5, 58), (104.0, 67, 2.0, 54),
        (110.0, 65, 1.5, 52), (112.0, 63, 2.5, 50),
    ]
    for beat, pitch, dur, vel in guitar_phrases:
        m.note(3, pitch, beat + rng.uniform(-0.012, 0.012), dur, vel)

    m.write(path)


def render_seamless_ogg():
    os.makedirs(os.path.dirname(OUT_OGG), exist_ok=True)
    build_oasis_midi(TMP_MID)

    subprocess.run(
        [
            "fluidsynth", "-ni",
            "-g", "1.15",
            "-r", "44100",
            "-F", TMP_WAV,
            SF2_PATH, TMP_MID,
        ],
        check=True,
    )

    fx = (
        "highpass=f=35,lowpass=f=7200,"
        "equalizer=f=220:t=q:w=1.2:g=2.0,"
        "aecho=0.8:0.75:40|85:0.18|0.10"
    )
    filter_chain = (
        f"[0:a]{fx},atrim=start=0:end={LOOP_SEC:.6f},asetpts=PTS-STARTPTS[main];"
        f"[1:a]{fx},atrim=start={LOOP_SEC:.6f}:end={LOOP_SEC + TAIL_SEC:.6f},"
        f"asetpts=PTS-STARTPTS,afade=t=out:st={TAIL_SEC - 1.0:.6f}:d=1.0[tail];"
        f"[main][tail]amix=inputs=2:duration=first:normalize=0,"
        f"volume=1.85,alimiter=limit=0.95[out]"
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
