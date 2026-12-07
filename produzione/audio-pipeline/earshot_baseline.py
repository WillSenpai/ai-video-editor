"""Collect the fast, model-free Earshot metrics before the sound design pass."""
import json
from pathlib import Path
import sys

from earshot.features import measure

source, destination = sys.argv[1:]
report = {
    "mode": "light",
    "skipped": ["onsets", "tonality", "pitch"],
    "metrics": measure(source, light=True),
}
Path(destination).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
