"""Prepare a local voice A/B. The caller chooses which track to use."""
import argparse
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import re
import subprocess
import uuid
import wave


def capture(*command):
    return subprocess.check_output(command, text=True, encoding="utf-8", errors="replace").strip()


def wav_geometry(path):
    with wave.open(str(path), "rb") as audio:
        return audio.getframerate(), audio.getnchannels(), audio.getnframes()


def convert(source, destination, *options):
    subprocess.run(["ffmpeg", "-v", "error", "-i", str(source), "-map", "0:a:0",
                    *options, "-c:a", "pcm_s16le", str(destination)], check=True)


def loudness(path):
    result = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af",
                             "loudnorm=print_format=json", "-f", "null", "-"],
                            capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
    return json.loads(re.findall(r"\{[^{}]+\}", result.stderr)[-1])



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--exe", default="deep-filter")
    parser.add_argument("--output", type=Path, default=Path("runs"))
    args = parser.parse_args()
    original = args.original.resolve(strict=True)
    model = args.model.resolve(strict=True)
    version = capture(args.exe, "--version")
    with model.open("rb") as archive:
        digest = sha256()
        for chunk in iter(lambda: archive.read(1024 * 1024), bytes()):
            digest.update(chunk)
        checksum = digest.hexdigest()
    run = args.output.resolve() / ("voice-" + uuid.uuid4().hex)
    generated = run / "generated"
    generated.mkdir(parents=True)
    reference = run / "reference.wav"
    report = {"original": str(original), "model": str(model), "model_sha256": checksum,
              "version": version, "selected": str(original), "status": "pending"}
    try:
        convert(original, reference, "-ar", "48000")
        sample_rate, channels, frames = wav_geometry(reference)
        padded = run / "padded.wav"
        convert(reference, padded, "-af", "apad=pad_dur=0.25")
        subprocess.run([args.exe, "--compensate-delay", "--atten-lim-db", "15",
                        "--model", str(model), "--output-dir", str(generated), str(padded)], check=True)
        candidates = list(generated.glob("*.wav"))
        if len(candidates) != 1:
            raise ValueError(f"Atteso un WAV generato, trovati {len(candidates)}.")
        filtered = candidates[0]
        filtered_rate, filtered_channels, filtered_frames = wav_geometry(filtered)
        if (filtered_rate, filtered_channels) != (sample_rate, channels) or filtered_frames < frames:
            raise ValueError("Geometria incompatibile dopo compensazione.")
        treated = run / "treated.wav"
        convert(filtered, treated, "-af", f"atrim=end_sample={frames}")
        source_level = loudness(reference)
        processed_level = loudness(treated)
        comparison = run / "comparison.wav"
        gain_db = float(source_level["input_i"]) - float(processed_level["input_i"])
        if not isfinite(gain_db):
            raise ValueError("Loudness non misurabile per il confronto.")
        # Attenuate the louder version rather than clipping the quieter version.
        if gain_db > 0:
            compare_reference = run / "comparison-reference.wav"
            convert(reference, compare_reference, "-af", f"volume={-gain_db}dB")
            comparison = treated
        else:
            compare_reference = reference
            convert(treated, comparison, "-af", f"volume={gain_db}dB")
        if wav_geometry(treated) != (sample_rate, channels, frames):
            raise ValueError("La versione trattata non conserva tutti i campioni.")
        report.update(reference=str(compare_reference), treated=str(comparison),
                      sample_rate=sample_rate, channels=channels, sample_frames=frames,
                      reference_lufs=float(source_level["input_i"]),
                      treated_lufs=float(processed_level["input_i"]), attenuation_limit_db=15,
                      compensate_delay=True, appended_padding_seconds=0.25,
                      alignment_listening="pending")
        report["status"] = "listening_pending"
    except Exception as error:
        report.update(status="failed", error=str(error))
        raise
    finally:
        (run / "voice-review.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(run)


if __name__ == "__main__":
    main()


