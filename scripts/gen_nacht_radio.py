import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_OGG = "public/assets/audio/nacht_radio.ogg"
TMP_MID = "/tmp/nacht_radio.mid"
TMP_WAV = "/tmp/nacht_radio_raw.wav"

BPM = 156
TPQ = 480
BARS = 48
TOTAL_BEATS = BARS * 4
LOOP_SEC = TOTAL_BEATS * 60.0 / BPM  # 73.85s exact
TAIL_SEC = 4.0

rng = random.Random(156)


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


def build_nacht_radio_midi(path: str):
    m = MidiBuilder(BPM, TOTAL_BEATS, TPQ)

    # Channel setup (FluidR3_GM.sf2)
    # 0: Clean Guitar L — primary jangly arpeggio (slight sharp tape detune)
    # 1: Clean Guitar R — stereo shimmer counter-lead (slight flat tape detune)
    # 2: Picked Electric Bass — driving 8th-note post-punk / indie-surf pulse
    # 3: Pad 4 (Choir) — buried reverb-drenched vocal haze
    # 4: Jazz Guitar — warm midrange chord wash under the chorus
    setup = [
        (0, 27, 84, 42, 86, 68,  20),
        (1, 27, 78, 86, 92, 76, -20),
        (2, 34, 92, 64, 20, 14,  -6),
        (3, 91, 56, 64, 112, 64,  8),
        (4, 26, 60, 74, 82, 42, -12),
    ]
    for ch, prog, vol, pan, rev, cho, bend in setup:
        m.program(ch, prog)
        m.cc(ch, 7, vol)
        m.cc(ch, 10, pan)
        m.cc(ch, 91, rev)
        m.cc(ch, 93, cho)
        m.pitch_bend(ch, bend)

    m.cc(9, 7, 78)
    m.cc(9, 91, 30)

    # 8-bar Db Major / Bb Minor cycle (1 bar per chord, repeated 6 times = 48 bars)
    # (bass_root, walk_note, chord_voicing, 8th_note_arp)
    cycle = [
        (42, 41, [54, 61, 65, 70], [61, 66, 70, 73, 72, 70, 66, 61]),  # Gbmaj7
        (41, 44, [53, 60, 63, 68], [60, 65, 68, 72, 70, 68, 65, 60]),  # Fm7
        (46, 44, [58, 61, 65, 68], [58, 65, 68, 73, 72, 68, 65, 61]),  # Bbm7
        (37, 39, [49, 56, 60, 65], [61, 65, 68, 72, 73, 72, 68, 65]),  # Dbmaj7
        (42, 41, [54, 61, 65, 70], [61, 66, 70, 73, 72, 70, 66, 61]),  # Gbmaj7
        (41, 44, [53, 60, 63, 68], [60, 65, 68, 72, 70, 68, 65, 60]),  # Fm7
        (46, 42, [58, 61, 65, 68], [58, 65, 68, 73, 72, 68, 65, 61]),  # Bbm7
        (39, 41, [51, 58, 61, 66], [63, 66, 70, 73, 75, 73, 70, 66]),  # Ebm9 -> Gbmaj7
    ]

    for bar in range(BARS):
        b0 = bar * 4.0
        root, walk, chord, arp = cycle[bar % 8]

        # Sections:
        # 0..7   Intro (lone jangly guitar, subtle bass pickup on bar 7)
        # 8..15  Drop (full driving surf-gaze rhythm + stereo chime)
        # 16..23 Verse Haze (buried choir-pad vocal swell enters)
        # 24..31 Chorus Lift (ride cymbal + high shimmering lead hook)
        # 32..39 Second Haze (closed hats + interlocking guitars)
        # 40..47 Outro Coast (strips back down to lone guitar on bars 46..47)
        full_band = 8 <= bar < 44
        outro_pulse = 44 <= bar < 46
        chorus = 24 <= bar < 32
        haze_pad = 16 <= bar < 42

        # 1. Primary Jangly Guitar Arpeggio (continuous spinning anchor across all 48 bars)
        arp_base = 64 if (bar < 8 or bar >= 46) else 60
        for step, pitch in enumerate(arp):
            accent = 6 if step in (0, 3, 6) else 0
            vel = arp_base + accent + rng.randint(-4, 4)
            # Let notes ring into each other like open strings
            m.note(0, pitch, b0 + step * 0.5 + rng.uniform(-0.008, 0.008), 0.72, vel)

        # 2. Picked Bass: driving 8th-note indie-surf / post-punk lock
        if bar == 7:
            # Classic fuzzy pickup slide into the drop
            m.note(2, 39, b0 + 2.5, 0.45, 64)
            m.note(2, 41, b0 + 3.0, 0.9, 76)
        elif full_band or outro_pulse:
            bv_base = 76 if full_band else 64
            for step in range(8):
                p = root
                if step == 6 and bar % 2 == 1:
                    p = root + 7 if root <= 42 else root - 5
                elif step == 7:
                    p = walk
                vel = bv_base + (5 if step % 2 == 0 else -5) + rng.randint(-3, 3)
                m.note(2, p, b0 + step * 0.5 + rng.uniform(-0.006, 0.006), 0.44, vel)

        # 3. Warm Midrange Guitar Wash (adds shoegaze density in full band)
        if 8 <= bar < 42:
            wash_v = 50 if chorus else 42
            for i, p in enumerate(chord):
                m.note(4, p, b0 + i * 0.02, 3.8, wash_v + rng.randint(-3, 3))

        # 4. Buried Reverb-Soaked Vocal Haze (slow sustained dream-pop melody)
        if haze_pad:
            pad_v = 50 if chorus else 42
            # Two-voice ethereal cluster tucked behind the guitars
            m.note(3, chord[2] + 12, b0, 3.9, pad_v)
            m.note(3, chord[3] + 12, b0 + 0.04, 3.85, pad_v - 6)

        # 5. Driving Indie-Surf / Post-Punk Drums
        if bar == 7:
            # Short snare/tom lead-in at the end of the lone guitar intro
            m.note(9, 38, b0 + 3.0, 0.18, 62)
            m.note(9, 38, b0 + 3.5, 0.18, 70)
        elif full_band or outro_pulse:
            # Crash on major section downbeats
            if bar in (8, 16, 24, 32, 40):
                m.note(9, 49, b0, 1.5, 66 if chorus else 58)

            # Driving 8th hi-hat (or shimmering ride during Chorus Lift)
            cym = 51 if chorus else 42
            for s in range(8):
                cv = (46 if s % 2 == 0 else 32) + rng.randint(-4, 4)
                if not chorus and s == 7 and bar % 4 == 3:
                    m.note(9, 46, b0 + s * 0.5, 0.4, 42)  # quick open-hat lift
                else:
                    m.note(9, cym, b0 + s * 0.5, 0.18, cv)

            # Motorik indie kick + cracking backbeat snare
            m.note(9, 36, b0 + 0.0, 0.2, 80)
            m.note(9, 36, b0 + 2.5, 0.2, 74)
            if chorus:
                m.note(9, 36, b0 + 1.5, 0.2, 58)
            m.note(9, 38, b0 + 1.0, 0.18, 70 + rng.randint(-4, 4))
            m.note(9, 38, b0 + 3.0, 0.18, 74 + rng.randint(-4, 4))

            # Subtle tom turnaround into chorus & second haze
            if bar in (15, 23, 31, 39):
                m.note(9, 45, b0 + 3.5, 0.2, 58)
                m.note(9, 43, b0 + 3.75, 0.2, 62)

    # 6. High Shimmering Counter-Guitar Lead (Beach Fossils / Passion Mango ringing top line)
    lead_phrases = [
        # Drop chime echoes (bars 8..15, beats 32..63)
        (32.0, 77, 1.5, 62), (34.0, 73, 1.5, 58), (36.0, 72, 2.5, 60),
        (40.0, 73, 1.5, 62), (42.0, 77, 1.5, 64), (44.0, 75, 2.5, 58),
        (48.0, 77, 1.5, 64), (50.0, 80, 1.5, 66), (52.0, 77, 2.0, 62),
        (56.0, 73, 1.5, 60), (58.0, 72, 1.5, 58), (60.0, 70, 2.5, 58),
        # Chorus Lift ringing hook (bars 24..31, beats 96..127)
        (96.0, 82, 1.0, 68), (97.0, 80, 1.0, 64), (98.0, 77, 1.5, 66),
        (100.0, 75, 1.5, 64), (102.0, 72, 2.0, 62),
        (104.0, 77, 1.0, 66), (105.0, 80, 1.0, 68), (106.0, 82, 1.5, 70),
        (108.0, 80, 1.5, 66), (110.0, 77, 2.0, 64),
        (112.0, 85, 1.5, 70), (114.0, 84, 1.5, 66), (116.0, 80, 2.0, 66),
        (118.0, 77, 1.5, 64), (120.0, 80, 1.5, 66), (122.0, 77, 1.5, 64),
        (124.0, 75, 2.0, 64), (126.0, 73, 2.0, 62),
        # Second Haze dreamy answering notes (bars 32..41, beats 128..167)
        (130.0, 77, 2.0, 58), (134.0, 72, 2.0, 56),
        (138.0, 73, 2.0, 58), (142.0, 75, 2.5, 56),
        (146.0, 80, 2.0, 60), (150.0, 77, 2.0, 58),
        (154.0, 73, 2.0, 56), (158.0, 70, 3.0, 54),
        (162.0, 77, 2.5, 52), (166.0, 72, 3.0, 48),
    ]
    for b, p, d, v in lead_phrases:
        m.note(1, p, b + rng.uniform(-0.01, 0.01), d, v)

    m.write(path)


def render_seamless_ogg():
    os.makedirs(os.path.dirname(OUT_OGG), exist_ok=True)
    build_nacht_radio_midi(TMP_MID)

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

    # Warm tape-haze EQ: tames FluidR3's 3.2 kHz guitar pick spike and adds stereo shimmer
    fx = (
        "highpass=f=38,lowpass=f=7600,"
        "equalizer=f=180:t=q:w=1.2:g=2.2,"
        "equalizer=f=3200:t=q:w=1.4:g=-1.5,"
        "aecho=0.8:0.82:45|105:0.24|0.14"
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

    kb = os.path.getsize(OUT_OGG) / 1024.0
    print(f"[OK] {OUT_OGG} ({LOOP_SEC:.2f}s, {kb:.0f} KiB)")


if __name__ == "__main__":
    render_seamless_ogg()
