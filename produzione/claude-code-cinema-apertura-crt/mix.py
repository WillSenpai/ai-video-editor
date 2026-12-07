"""Build the CRT listening mix from the approved voice edit and a local score."""

from array import array
from math import exp, pi, sin
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import wave

FOLDER = Path(__file__).resolve().parent
VOICE = FOLDER.parent / "claude-code-cinema-voce-v3/voce-montata.m4a"
SFX = FOLDER.parent / "audio-pipeline/vendor/real-sfx/vendor/node_modules/uisfx/sounds/cinematic"
OUTPUT = FOLDER / "hyperframes/voce-sfx-musica.m4a"
RATE = 48_000
DURATION = 86.710
END_FRAMES = round(RATE * DURATION)
CUES = (
    (0, "open", -20),
    (3590, "connect", -22),
    (30650, "complete", -22),
    (62065, "error", -23),
)


def score(path):
    left = array("f", [0.0]) * END_FRAMES
    right = array("f", [0.0]) * END_FRAMES

    def note(start, length, midi, level, pan, soft=False):
        first = round(start * RATE)
        frequency = 440 * 2 ** ((midi - 69) / 12)
        phase_step = 2 * pi * frequency / RATE
        left_gain = level * (1 - pan) ** 0.5
        right_gain = level * pan ** 0.5
        attack = 0.24 if soft else 0.016
        release = 0.5 if soft else 0.14
        for offset in range(min(round(length * RATE), END_FRAMES - first)):
            time = offset / RATE
            envelope = min(1, time / attack, (length - time) / release)
            phase = phase_step * offset
            if soft:
                signal = sin(phase) + 0.13 * sin(phase * 2)
            else:
                signal = (sin(phase) + 0.27 * exp(-7 * time) * sin(phase * 2)
                          + 0.08 * exp(-13 * time) * sin(phase * 3)) * exp(-3.7 * time)
            left[first + offset] += envelope * signal * left_gain
            right[first + offset] += envelope * signal * right_gain

    # The same short figure opens in suspension, walks under the explanation,
    # then resolves with fewer attacks as the closing question begins.
    for start, pitch, pan in ((0.60, 64, .43), (1.62, 71, .57), (3.00, 69, .49),
                              (3.63, 62, .42), (5.11, 66, .57), (7.33, 71, .47)):
        note(start, 1.05, pitch, .033, pan)
    note(0.12, 3.31, 40, .023, .50, soft=True)
    note(3.63, 4.18, 38, .023, .50, soft=True)

    chords = [(40, 64, 67, 71), (36, 62, 67, 71), (43, 62, 67, 69), (38, 62, 66, 69)]
    for bar in range(21):
        start = 9.45 + 3.0 * bar
        bass, low, mid, high = chords[bar % len(chords)]
        note(start, 2.72, bass, .028, .50, soft=True)
        note(start + .10, 2.65, low, .012, .60, soft=True)
        note(start + .30, .80, mid, .033, .36)
        note(start + 1.42, .90, high, .030, .63)
        if bar % 2 == 1:
            note(start + 2.16, .72, low, .022, .47)

    for start, length, bass, low, top in ((73.95, 2.65, 38, 62, 69),
                                         (76.80, 2.70, 36, 64, 67),
                                         (79.87, 2.50, 43, 62, 71),
                                         (82.50, 3.80, 40, 64, 71)):
        note(start, length, bass, .023, .5, soft=True)
        note(start + .04, length - .04, low, .013, .39, soft=True)
        note(start + .25, 1.13, top, .027, .61)

    pcm = array("h")
    for index, (sample_left, sample_right) in enumerate(zip(left, right)):
        remaining = (END_FRAMES - index) / RATE
        fade = min(1, remaining / 1.7)
        pcm.extend((round(32767 * sample_left * fade), round(32767 * sample_right * fade)))
    with wave.open(str(path), "wb") as stream:
        stream.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        stream.writeframes(pcm.tobytes())


def build():
    with TemporaryDirectory() as temporary:
        temp = Path(temporary)
        music = temp / "original-score.wav"
        score(music)
        command = ["ffmpeg", "-v", "error", "-y", "-i", str(VOICE), "-i", str(music)]
        filters = [
            "[0:a]aresample=48000,acompressor=threshold=0.11:ratio=2.4:attack=8:release=110,"
            "volume=6dB,asplit[voice][key]",
            "[1:a][key]sidechaincompress=threshold=0.022:ratio=2.8:attack=12:release=280[bed]",
        ]
        tracks = ["[voice]", "[bed]"]
        for index, (millisecond, name, gain) in enumerate(CUES, start=2):
            command.extend(("-i", str(SFX / f"{name}.mp3")))
            filters.append(f"[{index}:a]highpass=f=105,lowpass=f=5600,volume={gain}dB,"
                           f"adelay={millisecond}:all=1[s{index}]")
            tracks.append(f"[s{index}]")
        filters.append("".join(tracks) + f"amix=inputs={len(tracks)}:duration=first:normalize=0,"
                       f"alimiter=limit=0.78:level=0:latency=1,atrim=end_sample={END_FRAMES},asetpts=N/SR/TB[mix]")
        pending = temp / OUTPUT.name
        subprocess.run(command + ["-filter_complex", ";".join(filters), "-map", "[mix]",
                                  "-c:a", "aac", "-b:a", "192k", str(pending)], check=True)
        OUTPUT.write_bytes(pending.read_bytes())


if __name__ == "__main__":
    build()


