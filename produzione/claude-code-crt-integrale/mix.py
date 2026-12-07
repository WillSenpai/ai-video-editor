"""Audible score and visual cues for the full CRT review. Produces audio only."""
import importlib.util
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

FOLDER = Path(__file__).resolve().parent
PRODUCTION = FOLDER.parent
SOURCE = PRODUCTION / "claude-code-cinema-apertura-crt/mix.py"
spec = importlib.util.spec_from_file_location("crt_score", SOURCE)
crt_score = importlib.util.module_from_spec(spec)
spec.loader.exec_module(crt_score)
VOICE = PRODUCTION / "claude-code-cinema-voce-v3/voce-montata.m4a"
SFX = PRODUCTION / "audio-pipeline/vendor/real-sfx/vendor/node_modules/uisfx/sounds/cinematic"
OUTPUT = FOLDER / "hyperframes/voce-sfx-musica.m4a"
CUES = (
    # Scene event in milliseconds, sample name, gain in dB, tail length in seconds.
    (0, "open", -10, 0.32),
    (3590, "connect", -12, 0.48),
    (14850, "select", -14, 0.30),
    (30650, "complete", -12, 0.56),
    (41700, "forward", -13, 0.38),
    (59715, "check", -13, 0.38),
    (62065, "error", -14, 0.50),
    (85160, "sleep", -13, 0.55),
)


def build():
    with TemporaryDirectory() as directory:
        temp = Path(directory)
        score = temp / "original-score.wav"
        crt_score.score(score)
        command = ["ffmpeg", "-v", "error", "-y", "-i", str(VOICE), "-i", str(score)]
        filters = [
            "[0:a]aresample=48000,acompressor=threshold=0.11:ratio=2.4:attack=8:release=110,"
            "volume=6dB,asplit[voice][key]",
            "[1:a][key]sidechaincompress=threshold=0.032:ratio=2:attack=12:release=250,"
            "volume=7dB[bed]",
        ]
        tracks = ["[voice]", "[bed]"]
        for index, (millisecond, name, gain, length) in enumerate(CUES, start=2):
            command.extend(("-i", str(SFX / f"{name}.mp3")))
            filters.append(
                f"[{index}:a]aresample=48000,highpass=f=105,lowpass=f=6100,atrim=duration={length},"
                f"afade=t=out:st={length - 0.09:.2f}:d=0.09,volume={gain}dB,"
                f"adelay={millisecond}:all=1[s{index}]"
            )
            tracks.append(f"[s{index}]")
        filters.append(
            "".join(tracks)
            + f"amix=inputs={len(tracks)}:duration=first:normalize=0,aresample=48000,"
            + f"alimiter=limit=0.78:level=0:latency=1,"
            + f"atrim=end_sample={crt_score.END_FRAMES},asetpts=N/SR/TB[mix]"
        )
        pending = temp / OUTPUT.name
        subprocess.run(command + ["-filter_complex", ";".join(filters), "-map", "[mix]",
                                  "-c:a", "aac", "-b:a", "192k", str(pending)], check=True)
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_bytes(pending.read_bytes())


if __name__ == "__main__":
    build()

