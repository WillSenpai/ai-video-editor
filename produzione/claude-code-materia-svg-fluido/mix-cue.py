"""Build the local review mix using the previous voice/music processing."""

import importlib.util
import json
from pathlib import Path

folder = Path(__file__).resolve().parent
source = folder.parent / "claude-code-crt-integrale" / "mix.py"
spec = importlib.util.spec_from_file_location("previous_audio_mix", source)
mix = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mix)

def build():
    cues = json.loads((folder / "sfx-cues.json").read_text(encoding="utf-8"))
    mix.CUES = tuple((cue["at"], cue["sample"], cue["gain"], cue["duration"]) for cue in cues)
    mix.OUTPUT = folder / "voce-sfx-cue.m4a"
    mix.build()

if __name__ == "__main__":
    build()
