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

    def setup_channels(self, specs, drum_vol=70, drum_rev=34):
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

        end_tick = self._t(self.total_beats + 12)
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
    out_vol: str = "1.9",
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
        f"asetpts=PTS-STARTPTS,afade=t=out:st={tail_sec - 1.2:.6f}:d=1.2[tail];"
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
# 1. TOB_KILN — Desert Noir / Dub Heat-Haze (88 BPM, D Dorian / Phrygian)
#    Sparse fretless bass, phased organ shimmer, lone nylon echoes, muted trumpet
# ==============================================================================
def build_kiln_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(88)
    m = MidiBuilder(bpm, total_beats, TPQ)

    # 0: Fretless Bass (deep gliding desert floor)
    # 1: Drawbar Organ (slow rotary mirage drone)
    # 2: Nylon Guitar (sparse single ringing notes — never chugging)
    # 3: Vibraphone (open hollow fourths/fifths)
    # 4: Muted Trumpet (dry noir-western ghost phrases)
    # 5: Warm Pad (barely audible horizon air)
    m.setup_channels(
        [
            (0, 35, 96, 64, 30,  8, -10),
            (1, 16, 46, 52, 92, 34, -14),
            (2, 24, 78, 78, 96, 20,  12),
            (3, 11, 70, 44, 102, 24,  8),
            (4, 59, 74, 60, 94, 16,  -6),
            (5, 89, 36, 64, 108, 30,  6),
        ],
        drum_vol=68,
        drum_rev=38,
    )

    # 12 two-bar harmonic slabs = 24 bars (96 beats)
    chords = [
        # A (bars 0..7): Sun-bleached spacious intro
        (38, [53, 57, 60, 64]),  # Dm9
        (43, [53, 57, 59, 64]),  # G13
        (38, [53, 57, 60, 64]),  # Dm9
        (39, [55, 57, 62, 65]),  # Ebmaj7#11 (Phrygian heat mirage)
        # B (bars 8..15): Muted trumpet enters over slow groove
        (38, [53, 57, 60, 64]),  # Dm9
        (45, [55, 57, 60, 64]),  # Am7
        (43, [53, 57, 59, 64]),  # G13
        (39, [55, 57, 62, 65]),  # Ebmaj7#11
        # C (bars 16..23): Drifting out into glass steppe, resolving back to Dm9
        (46, [53, 57, 62, 65]),  # Bbmaj7
        (45, [55, 57, 60, 64]),  # Am7
        (43, [53, 57, 58, 62]),  # Gm9
        (39, [55, 57, 62, 65]),  # Ebmaj7#11 -> melts into Dm9 at bar 0
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Fretless Bass: hypnotic, wide-open, deeply unhurried
        fifth = root + 7 if root <= 41 else root - 5
        oct_up = root + 12
        bass_pat = [
            (0.0, root, 2.6, 80),
            (3.0, fifth, 0.9, 66),
            (4.0, root, 2.2, 76),
            (6.5, oct_up if idx % 2 == 0 else fifth, 1.2, 64),
        ]
        for off, p, dur, vel in bass_pat:
            m.note(0, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-3, 3))

        # Organ heat-haze drone (breathes in softly, rests on bar 0 so bass opens bare)
        if bar >= 2:
            org_v = 38 if bar < 16 else 44
            for p in chord[:3]:
                m.note(1, p, b0 + 0.05, 7.6, org_v)

        # Warm horizon pad (Sections B & C only)
        if 8 <= bar < 22:
            m.note(5, chord[0], b0, 7.8, 36)
            m.note(5, chord[2], b0 + 0.06, 7.7, 32)

        # Vibraphone: hollow open intervals ringing into the tape delay
        vibe_hits = [
            (0.5, chord[1] + 12, 2.8, 52),
            (4.5, chord[3] + 12, 2.8, 48),
        ]
        if idx % 2 == 1:
            vibe_hits.append((6.0, chord[2] + 12, 2.2, 44))
        for off, p, dur, vel in vibe_hits:
            m.note(3, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-4, 4))

        # Nylon guitar: 2-3 lonely, slow, ringing notes per 2 bars — let the delay do the rest
        nylon_pool = [
            (2.0, chord[3], 2.2, 62),
            (3.5, chord[2], 1.8, 54),
            (6.0, chord[1] + 12, 2.4, 58),
        ]
        for off, p, dur, vel in nylon_pool:
            if rng.random() < 0.2:
                continue
            m.note(2, p, b0 + off + rng.uniform(-0.012, 0.012), dur, vel + rng.randint(-4, 4))

        # Ultra-dry, unhurried desert kit (no busy 8th-note hats)
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            # Slow dusty pulse: kick on 1 and a lazy 2.5 pickup, dry rimshot on 2 & 4
            m.note(9, 36, bb + 0.0, 0.25, 72)
            if bar >= 2:
                m.note(9, 37, bb + 1.0, 0.16, 48 + rng.randint(-4, 4))
                m.note(9, 37, bb + 3.0, 0.16, 54 + rng.randint(-4, 4))
            if bar >= 4 and bar < 22:
                m.note(9, 36, bb + 2.5, 0.25, 56)
                # Quarter-note brushed ride whisper, wide open
                for q in range(4):
                    m.note(9, 51, bb + q * 1.0 + rng.uniform(-0.008, 0.008), 0.5, (34 if q % 2 == 0 else 24) + rng.randint(-3, 3))
            if bar_off == 4.0 and idx in (3, 7, 11):
                # Single deep floor tom echo at section turns
                m.note(9, 41, bb + 3.5, 0.5, 50)

    # Muted Trumpet: dry, unhurried desert-noir statements (Sections B & C, tons of air)
    trumpet_lines = [
        # Section B (beats 32..63)
        (33.5, 69, 2.2, 62), (36.0, 67, 1.4, 56), (37.5, 65, 2.6, 58),
        (41.5, 64, 1.8, 56), (44.0, 62, 3.0, 60),
        (49.5, 67, 2.0, 60), (52.0, 69, 1.5, 64), (53.5, 72, 2.6, 62),
        (57.5, 70, 2.2, 64), (60.0, 69, 1.6, 58), (62.0, 65, 2.8, 56),
        # Section C (beats 64..95) — drifting slowly away before the seam
        (66.0, 74, 2.4, 62), (69.0, 72, 1.8, 56), (71.5, 69, 2.6, 56),
        (76.0, 67, 2.0, 56), (78.5, 64, 2.8, 54),
        (82.0, 65, 2.2, 56), (84.5, 69, 2.4, 58),
        (89.5, 70, 2.6, 58), (92.5, 69, 3.2, 52),
    ]
    for b, p, d, v in trumpet_lines:
        m.note(4, p, b + rng.uniform(-0.015, 0.015), d, v)

    m.write(path)


# ==============================================================================
# 2. TOB_JUNGLE — Subterranean Swamp-Dub (84 BPM, G Dorian / Minor)
#    Heavy dub bass, one-drop pocket, Rhodes echo stabs, shakuhachi bone-flute
# ==============================================================================
def build_jungle_midi(path: str, bpm: int, total_beats: int):
    rng = random.Random(84)
    m = MidiBuilder(bpm, total_beats, TPQ)

    # 0: Fingered Bass (deep King-Tubby dub anchor)
    # 1: Rhodes EP (dark offbeat stabs fed into tape delay)
    # 2: Shakuhachi (breathy bone-flute canopy gusts)
    # 3: Vibraphone (sparse wet bioluminescent droplets)
    # 4: Warm Pad (humid undergrowth low swell)
    m.setup_channels(
        [
            (0, 33, 100, 64, 24,  0,  -8),
            (1,  4,  76, 46, 86, 36, -12),
            (2, 77,  74, 72, 104, 20,  10),
            (3, 11,  66, 84, 110, 28,  14),
            (4, 89,  42, 64, 106, 34,  -6),
        ],
        drum_vol=72,
        drum_rev=36,
    )

    # 12 two-bar slabs in G Dorian / Minor = 24 bars (96 beats)
    chords = [
        # A (bars 0..7): Deep hypnotic dub groove establishes the floor
        (43, [57, 58, 62, 65]),  # Gm9
        (36, [55, 58, 62, 63]),  # Cm9
        (43, [57, 58, 62, 65]),  # Gm9
        (41, [57, 60, 62, 63]),  # F13
        # B (bars 8..15): Shakuhachi enters, deeper nocturnal swell
        (43, [57, 58, 62, 65]),  # Gm9
        (39, [55, 58, 62, 65]),  # Ebmaj9
        (38, [53, 57, 60, 62]),  # Dm7
        (36, [55, 58, 62, 63]),  # Cm9
        # C (bars 16..23): Humid twilight bridge -> drops back into Gm9
        (39, [55, 58, 62, 65]),  # Ebmaj9
        (38, [53, 57, 60, 62]),  # Dm7
        (36, [55, 58, 62, 63]),  # Cm9
        (38, [55, 57, 60, 62]),  # D7sus4 -> resolves seamlessly to Gm9
    ]

    for idx, (root, chord) in enumerate(chords):
        bar = idx * 2
        b0 = bar * 4.0

        # Thick, elastic dub bassline with deliberate gaps of silence
        fifth = root + 7 if root <= 40 else root - 5
        b7 = root + 10 if root <= 39 else root - 2
        oct_up = root + 12
        bass_pat = [
            (0.0,  root,   1.4, 84),
            (1.75, root,   0.45, 70),
            (2.5,  fifth,  1.1, 74),
            (4.0,  root,   1.3, 82),
            (5.5,  oct_up, 0.5, 68),
            (6.0,  b7,     0.75, 72),
            (7.0,  fifth,  0.65, 68),
        ]
        for off, p, dur, vel in bass_pat:
            m.note(0, p, b0 + off + rng.uniform(-0.008, 0.008), dur, vel + rng.randint(-3, 3))

        # Rhodes dark dub stabs: hit once per bar on the offbeat and let the tape echo bounce them
        stab_offs = [(1.5, 0.35, 60), (5.5, 0.35, 56)]
        if idx % 2 == 1:
            stab_offs.append((7.5, 0.3, 48))
        for off, dur, vel in stab_offs:
            for i, p in enumerate(chord):
                m.note(1, p, b0 + off + i * 0.016, dur, vel + rng.randint(-4, 4))

        # Warm undergrowth pad (fades in during B & C)
        if 6 <= bar < 22:
            pv = 42 if 8 <= bar < 20 else 32
            m.note(4, chord[0], b0, 7.8, pv)
            m.note(4, chord[2], b0 + 0.05, 7.7, pv - 4)

        # Sparse wet vibraphone droplets (wide-spaced high pings echoing in the canopy)
        drops = [
            (0.75, chord[3] + 12, 1.8, 46),
            (3.25, chord[2] + 24, 1.6, 40),
            (6.25, chord[1] + 12, 1.8, 44),
        ]
        for off, p, dur, vel in drops:
            if rng.random() < 0.3:
                continue
            m.note(3, p, b0 + off + rng.uniform(-0.01, 0.01), dur, vel + rng.randint(-5, 5))

        # Half-time one-drop dub drums: deep kick + rimshot on beat 2, low floor tom, airy shaker
        for bar_off in (0.0, 4.0):
            bb = b0 + bar_off
            # Soft, hypnotic shaker mist on 8ths
            for s in range(8):
                sv = (28 if s % 2 == 0 else 18) + rng.randint(-3, 3)
                m.note(9, 70, bb + s * 0.5, 0.12, sv)
            # Subtle downbeat kick on bar 1 of each pair
            if bar_off == 0.0:
                m.note(9, 36, bb + 0.0, 0.25, 66)
            # Signature dub one-drop: kick + crisp rimshot landing together on beat 2 (offset 2.0)
            m.note(9, 36, bb + 2.0, 0.28, 82)
            m.note(9, 37, bb + 2.0, 0.16, 60 + rng.randint(-4, 4))
            # Soft ghost hat on offbeats (bars 4..21)
            if 4 <= bar < 22:
                for ho in (0.5, 1.5, 2.5, 3.5):
                    m.note(9, 42, bb + ho + rng.uniform(-0.008, 0.008), 0.12, 32 + rng.randint(-4, 4))
            # Resonant floor tom dub drop at end of every 2nd bar
            if bar_off == 4.0 and bar >= 2:
                m.note(9, 43, bb + 3.25, 0.35, 50)
                m.note(9, 41, bb + 3.75, 0.45, 56)

    # Shakuhachi: breathy, haunting bone-flute gusts drifting across the canopy
    flute_gusts = [
        # Subtle intro breath (bars 4..7)
        (17.0, 67, 2.4, 52), (20.0, 65, 2.6, 48),
        (25.5, 69, 2.0, 50), (28.0, 67, 2.8, 48),
        # Section B (beats 32..63)
        (33.0, 70, 2.4, 60), (36.0, 69, 1.6, 56), (38.0, 67, 2.8, 56),
        (41.5, 65, 2.2, 58), (44.5, 62, 3.0, 54),
        (49.5, 67, 1.8, 58), (51.5, 69, 2.0, 60), (54.0, 74, 2.8, 62),
        (58.0, 72, 2.2, 58), (60.5, 70, 2.8, 54),
        # Section C (beats 64..95)
        (65.0, 74, 2.6, 60), (68.5, 70, 2.0, 56), (71.0, 67, 2.6, 54),
        (74.5, 69, 2.2, 56), (77.5, 65, 2.8, 52),
        (82.0, 67, 2.4, 54), (85.0, 63, 2.6, 52),
        (89.5, 65, 2.6, 52), (92.5, 62, 3.2, 48),
    ]
    for b, p, d, v in flute_gusts:
        m.note(2, p, b + rng.uniform(-0.015, 0.015), d, v)

    m.write(path)


if __name__ == "__main__":
    kiln_loop = 24 * 4 * 60.0 / 88.0
    kiln_phaser_hz = 16.0 / kiln_loop  # exact 16 phase cycles across the loop
    render_seamless_ogg(
        "tob_kiln",
        build_kiln_midi,
        bpm=88,
        bars=24,
        tail_sec=5.0,
        fx=(
            f"highpass=f=34,lowpass=f=4800,"
            f"equalizer=f=180:t=q:w=1.1:g=2.4,"
            f"aphaser=in_gain=0.75:out_gain=0.85:delay=2.5:decay=0.32:speed={kiln_phaser_hz:.6f}:type=s,"
            f"aecho=0.82:0.78:511|1023:0.26|0.13"
        ),
        fs_gain="1.15",
        out_vol="1.95",
    )

    jungle_loop = 24 * 4 * 60.0 / 84.0
    jungle_wow_hz = 32.0 / jungle_loop  # exact 32 tape-wow cycles across the loop
    render_seamless_ogg(
        "tob_jungle",
        build_jungle_midi,
        bpm=84,
        bars=24,
        tail_sec=5.0,
        fx=(
            f"highpass=f=32,lowpass=f=5200,"
            f"equalizer=f=130:t=q:w=1.1:g=3.0,"
            f"vibrato=f={jungle_wow_hz:.6f}:d=0.04,"
            f"aecho=0.82:0.78:536|1071:0.28|0.14"
        ),
        fs_gain="1.15",
        out_vol="1.95",
    )
