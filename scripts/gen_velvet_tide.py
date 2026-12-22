import os
import random
import struct
import subprocess

SF2_PATH = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT_OGG = "public/assets/audio/velvet_tide.ogg"
TMP_MID = "/tmp/velvet_tide.mid"
TMP_WAV = "/tmp/velvet_tide_raw.wav"

BPM = 75
TPQ = 480
BARS = 24
TOTAL_BEATS = BARS * 4
LOOP_SEC = TOTAL_BEATS * 60.0 / BPM  # 76.80s exact
TAIL_SEC = 4.2
T = 1.0 / 3.0  # 12/8 triplet subdivision

rng = random.Random(69)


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

        end_tick = self._t(self.total_beats + 8)
        track += vlq(max(0, end_tick - last_tick)) + b"\xFF\x2F\x00"

        header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, self.tpq)
        body = b"MTrk" + struct.pack(">I", len(track)) + bytes(track)
        with open(path, "wb") as f:
            f.write(header + body)


def build_velvet_tide_midi(path: str):
    m = MidiBuilder(BPM, TOTAL_BEATS, TPQ)

    # Channel setup (FluidR3_GM.sf2)
    # 0: Electric Piano 1 / Rhodes — warm swaying chord cushion
    # 1: Clean Electric Guitar — lowrider soul triplet arpeggios & double-stops
    # 2: Fingered Electric Bass — deep pillowy Motown/Daptone low end
    # 3: Drawbar Organ — smoky vintage organ pad swells
    # 4: Vibraphone — golden-hour bell glints on turnarounds
    # 5: Slow Strings — lush sweet-soul string cushion (Chorus & Bridge)
    # 6: Flute — soft reverb-washed falsetto lead melody
    setup = [
        (0,  4, 80, 50, 74, 34, -14),  # Rhodes
        (1, 27, 84, 78, 92, 46,  16),  # Clean Guitar
        (2, 33, 94, 64, 22,  0,  -8),  # Fingered Bass
        (3, 16, 48, 44, 88, 36, -12),  # Drawbar Organ
        (4, 11, 66, 86, 94, 24,  10),  # Vibraphone
        (5, 49, 50, 64, 96, 38,   8),  # Slow Strings
        (6, 73, 74, 58, 102, 28,  6),  # Flute (falsetto stand-in)
    ]
    for ch, prog, vol, pan, rev, cho, bend in setup:
        m.program(ch, prog)
        m.cc(ch, 7, vol)
        m.cc(ch, 10, pan)
        m.cc(ch, 91, rev)
        m.cc(ch, 93, cho)
        m.pitch_bend(ch, bend)

    m.cc(9, 7, 74)
    m.cc(9, 91, 28)

    # 24-bar progression in A Major / F# Minor (1 bar per chord, 3.2s each)
    # (bass_root, walk_note, chord_voicing, guitar_triplet_arp)
    progression = [
        # Section A (bars 0-7): Warm lowrider sway
        (45, 47, [57, 61, 64, 68], [57, 61, 64, 68, 64, 61]),  # 0: Amaj7
        (49, 48, [56, 59, 61, 64], [56, 61, 64, 68, 64, 61]),  # 1: C#m7
        (47, 45, [57, 59, 62, 66], [59, 62, 66, 69, 66, 62]),  # 2: Bm7
        (40, 44, [56, 59, 62, 66], [56, 59, 62, 66, 62, 59]),  # 3: E9
        (45, 44, [57, 61, 64, 68], [57, 61, 64, 68, 64, 61]),  # 4: Amaj7
        (42, 45, [56, 57, 61, 64], [57, 61, 64, 68, 64, 61]),  # 5: F#m9
        (47, 45, [57, 61, 62, 66], [59, 62, 66, 69, 66, 62]),  # 6: Bm9
        (40, 42, [57, 59, 62, 66], [57, 59, 62, 66, 64, 59]),  # 7: E9sus4
        # Section B (bars 8-15): Sweet soul chorus (IVmaj9 -> iv6 heartbreak drop)
        (38, 40, [54, 57, 61, 64], [54, 57, 61, 64, 61, 57]),  # 8: Dmaj9
        (38, 41, [53, 57, 59, 62], [53, 57, 59, 62, 59, 57]),  # 9: Dm6
        (49, 47, [56, 59, 61, 64], [56, 61, 64, 68, 64, 61]),  # 10: C#m7
        (42, 45, [56, 57, 61, 64], [57, 61, 64, 68, 64, 61]),  # 11: F#m9
        (47, 45, [57, 61, 62, 66], [59, 62, 66, 69, 66, 62]),  # 12: Bm9
        (40, 44, [56, 59, 62, 66], [56, 59, 62, 66, 62, 59]),  # 13: E9
        (45, 47, [56, 59, 61, 64], [57, 61, 64, 68, 64, 61]),  # 14: Amaj9
        (45, 43, [55, 59, 61, 66], [55, 61, 64, 66, 64, 61]),  # 15: A13
        # Section C (bars 16-23): Hazy beach-rock bridge -> cool-down to loop seam
        (38, 40, [54, 57, 61, 64], [54, 57, 61, 64, 61, 57]),  # 16: Dmaj9
        (37, 41, [53, 57, 59, 61], [53, 57, 61, 65, 61, 57]),  # 17: C#7#5
        (42, 45, [56, 57, 61, 64], [57, 61, 64, 68, 64, 61]),  # 18: F#m9
        (47, 45, [57, 61, 63, 66], [57, 61, 63, 66, 63, 61]),  # 19: B9
        (38, 40, [54, 57, 61, 64], [54, 57, 61, 64, 61, 57]),  # 20: Dmaj7
        (38, 41, [53, 57, 59, 62], [53, 57, 59, 62, 59, 57]),  # 21: Dm6
        (47, 45, [57, 61, 62, 66], [59, 62, 66, 69, 66, 62]),  # 22: Bm9
        (40, 44, [56, 59, 62, 66], [56, 59, 62, 66, 62, 59]),  # 23: E9 -> Amaj7
    ]

    for bar, (root, walk, chord, arp) in enumerate(progression):
        b0 = bar * 4.0
        intro_soft = bar < 4
        outro_soft = bar >= 22
        full_groove = 4 <= bar < 22
        chorus = 8 <= bar < 16
        bridge = 16 <= bar < 22

        # 1. Rhodes: gentle swaying 12/8 pulses on beats 1 and 3
        for off, dur, bv in [(0.0, 1.9, 58), (2.0, 1.85, 52)]:
            for i, p in enumerate(chord):
                m.note(0, p, b0 + off + i * 0.022 + rng.uniform(-0.008, 0.008), dur, bv + rng.randint(-4, 4))

        # 2. Clean Guitar: classic 60s Chicano soul 12/8 arpeggio bed
        arp_v = 56 if (intro_soft or outro_soft) else 50
        for half in (0.0, 2.0):
            for si, p in enumerate(arp):
                # Skip a beat occasionally during the bridge solo so the lead breathes
                if bridge and half == 2.0 and si >= 3:
                    continue
                accent = 6 if si == 0 else 0
                m.note(1, p, b0 + half + si * T + rng.uniform(-0.008, 0.008), T * 1.65, arp_v + accent + rng.randint(-4, 4))

        # 3. Fingered Electric Bass: pillowy root-fifth-walk pulse (enters bar 1)
        if bar >= 1:
            fifth = root + 7 if root <= 44 else root - 5
            if outro_soft:
                bass_pat = [(0.0, root, 2.2, 70), (2.0 + 2 * T, fifth, 0.65, 60), (3.0 + T, walk, 0.6, 58)]
            else:
                bass_pat = [
                    (0.0,         root,  1.25, 80),
                    (1.0 + 2 * T, root,  0.45, 66),
                    (2.0,         fifth, 0.95, 72),
                    (3.0,         root,  0.55, 70),
                    (3.0 + 2 * T, walk,  0.32, 66),
                ]
            for off, p, dur, vel in bass_pat:
                m.note(2, p, b0 + off + rng.uniform(-0.008, 0.008), dur, vel + rng.randint(-3, 3))

        # 4. Drawbar Organ: warm lowrider soul pad (bars 4..21)
        if full_groove:
            ov = 46 if chorus else 36
            for p in chord[:3]:
                m.note(3, p, b0, 3.85, ov)

        # 5. Slow Strings: sweeping sweet-soul cushion in Chorus & first half of Bridge
        if 8 <= bar < 20:
            sv = 48 if chorus else 38
            for p in chord[1:]:
                m.note(5, p + 12, b0 + 0.05, 3.85, sv)

        # 6. Vibraphone: dreamy golden-hour bell sparkles on turnarounds & Bridge
        if bar in (3, 7, 11, 15, 19, 21, 23):
            for si, p in enumerate(chord):
                m.note(4, p + 12, b0 + 2.0 + si * T, 1.5, 48 + rng.randint(-5, 5))

        # 7. Vintage 12/8 Soul Drums (enters bar 2 on rimshot, full kit bars 4..21, rimshot bar 22)
        if 2 <= bar <= 22:
            # 12/8 swaying hi-hat or warm ride cymbal
            cym = 51 if chorus else 42
            for step in range(12):
                pos = step * T
                if step % 3 == 0:
                    cv = 44
                elif step % 3 == 2:
                    cv = 34  # that classic "ding-da-ding" lilt
                else:
                    cv = 22
                m.note(9, cym, b0 + pos + rng.uniform(-0.006, 0.006), 0.2, cv + rng.randint(-4, 4))

            # Pillowy vintage kick
            m.note(9, 36, b0 + 0.0, 0.25, 74 if full_groove else 56)
            if full_groove:
                m.note(9, 36, b0 + 2.0 + 2 * T, 0.25, 62)
                if bar % 2 == 1:
                    m.note(9, 36, b0 + 3.0 + T, 0.22, 54)

            # Snare + Rimshot layer on 2 & 4
            if full_groove:
                m.note(9, 38, b0 + 1.0, 0.2, 66 + rng.randint(-4, 4))
                m.note(9, 37, b0 + 1.0, 0.12, 42)
                m.note(9, 38, b0 + 3.0, 0.2, 70 + rng.randint(-4, 4))
                m.note(9, 37, b0 + 3.0, 0.12, 44)
                # Gentle tambourine on the backbeat during Chorus
                if chorus:
                    m.note(9, 54, b0 + 1.0, 0.25, 50)
                    m.note(9, 54, b0 + 3.0, 0.25, 54)
                # Subtle triplet tom fill into Chorus & Bridge
                if bar in (7, 15):
                    m.note(9, 45, b0 + 3.0 + T, 0.25, 52)
                    m.note(9, 43, b0 + 3.0 + 2 * T, 0.25, 56)
            else:
                # Intimate rimshot sway on intro/outro
                m.note(9, 37, b0 + 1.0, 0.15, 44)
                m.note(9, 37, b0 + 3.0, 0.15, 48)

    # 8. Flute "Falsetto" Hook (Section B, bars 8..15, beats 32..64 + faint intro hint)
    flute_phrases = [
        # Subtle intro tease (bars 4..7)
        (16.0 + 2 * T, 73, 1.2, 54), (18.0, 76, 1.5, 58), (20.0, 73, 1.8, 52),
        (24.0 + 2 * T, 71, 1.2, 52), (26.0, 74, 1.5, 56), (28.0, 71, 2.0, 50),
        # Section B Chorus (beats 32..64)
        (32.0 + T, 73, 0.75, 62), (33.0, 76, 1.0, 66), (34.0, 78, 1.2, 70), (35.0 + T, 81, 0.65, 68),
        (36.0, 77, 1.6, 68), (37.0 + 2 * T, 76, 0.6, 62), (38.0 + T, 74, 1.1, 64), (39.0 + T, 71, 0.8, 58),
        (40.0 + T, 76, 1.2, 64), (41.0 + 2 * T, 73, 0.8, 60), (42.0 + 2 * T, 71, 1.2, 60),
        (44.0 + T, 69, 0.8, 58), (45.0, 71, 0.8, 62), (46.0, 73, 1.2, 66), (47.0 + T, 76, 0.8, 64),
        (48.0, 78, 1.3, 68), (49.0 + T, 76, 0.8, 64), (50.0 + T, 74, 1.2, 64), (51.0 + 2 * T, 73, 0.6, 60),
        (52.0, 71, 1.3, 62), (53.0 + T, 74, 0.8, 64), (54.0 + T, 78, 1.2, 66), (55.0 + 2 * T, 76, 0.6, 62),
        (56.0, 73, 1.2, 64), (57.0 + T, 76, 0.8, 66), (58.0 + T, 80, 1.3, 70), (59.0 + 2 * T, 78, 0.5, 64),
        (60.0, 79, 1.3, 68), (61.0 + T, 78, 1.0, 64), (62.0 + T, 76, 1.4, 62),
    ]
    for b, p, d, v in flute_phrases:
        m.note(6, p, b + rng.uniform(-0.01, 0.01), d, v)

    # 9. Weeping Beach-Rock / Soul Guitar Double-Stop Solo (Section C, bars 16..22, beats 64..92)
    guitar_solo = [
        (64.0 + T, 73, 0.9, 68, 69), (65.0 + T, 76, 1.3, 72, 73), (67.0, 73, 0.9, 64, 69),
        (68.0, 77, 1.4, 72, 73), (69.0 + 2 * T, 76, 0.7, 66, None), (70.0 + T, 73, 1.2, 66, 69),
        (72.0 + T, 69, 0.9, 64, None), (73.0 + T, 73, 1.0, 68, 69), (74.0 + T, 76, 1.4, 70, 73),
        (76.0, 75, 1.2, 70, 71), (77.0 + T, 78, 1.2, 72, 75), (78.0 + 2 * T, 76, 1.0, 66, None),
        (80.0, 73, 1.2, 68, 69), (81.0 + T, 69, 1.0, 64, 66), (82.0 + T, 66, 1.4, 62, None),
        (84.0, 77, 1.5, 70, 74), (85.0 + 2 * T, 74, 1.0, 66, 71), (86.0 + 2 * T, 71, 1.2, 62, None),
        (88.0 + T, 73, 1.1, 60, 69), (89.0 + 2 * T, 71, 1.0, 56, None), (90.0 + 2 * T, 69, 1.4, 54, None),
    ]
    for b, p, d, v, dbl in guitar_solo:
        t = b + rng.uniform(-0.01, 0.01)
        m.note(1, p, t, d, v)
        if dbl is not None:
            m.note(1, dbl, t + 0.015, d * 0.92, v - 14)

    m.write(path)


def render_seamless_ogg():
    os.makedirs(os.path.dirname(OUT_OGG), exist_ok=True)
    build_velvet_tide_midi(TMP_MID)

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

    # Phase-locked tape-wow LFO (40 exact cycles across 76.80s) + warm vintage soul EQ
    wow_hz = 40.0 / LOOP_SEC
    fx = (
        f"highpass=f=36,lowpass=f=6200,"
        f"equalizer=f=180:t=q:w=1.2:g=2.6,"
        f"equalizer=f=2800:t=q:w=1.5:g=-1.8,"
        f"vibrato=f={wow_hz:.6f}:d=0.05,"
        f"aecho=0.8:0.8:58|135:0.25|0.14"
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

    kb = os.path.getsize(OUT_OGG) / 1024.0
    print(f"[OK] {OUT_OGG} ({LOOP_SEC:.2f}s, {kb:.0f} KiB)")


if __name__ == "__main__":
    render_seamless_ogg()
