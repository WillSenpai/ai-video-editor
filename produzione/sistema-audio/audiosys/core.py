"""Utility condivise: percorsi, FFmpeg, hash, JSON. Nessuna dipendenza oltre numpy."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # produzione/sistema-audio
WORKSPACE = ROOT.parent.parent                          # AI Video Editor
ARCHIVE = Path(os.environ.get("AUDIOSYS_ARCHIVE", ROOT / "archivio"))
CACHE = Path(os.environ.get("AUDIOSYS_CACHE", ROOT / "cache"))
CONFIG = ROOT / "config"
SCHEMA = ROOT / "schema"
SR = 48000  # frequenza di lavoro di tutto il sistema


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_json(path: Path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def rel_to_workspace(path: Path) -> str:
    """Percorso portabile (relativo al workspace, separatore /) quando possibile."""
    p = Path(path).resolve()
    try:
        return p.relative_to(WORKSPACE).as_posix()
    except ValueError:
        return p.as_posix()


def from_workspace(rel: str) -> Path:
    p = Path(rel)
    return p if p.is_absolute() else WORKSPACE / p


def safe_child(base: Path, *parts: str) -> Path:
    """Protegge da path traversal: il risultato deve restare dentro base."""
    target = (base.joinpath(*parts)).resolve()
    if base.resolve() not in target.parents and target != base.resolve():
        raise ValueError(f"percorso fuori dalla cartella consentita: {target}")
    return target


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                          errors="replace", check=False, **kw)


def ffprobe(path: Path) -> dict:
    r = run(["ffprobe", "-v", "error", "-show_entries",
             "format=duration,format_name,bit_rate:stream=codec_name,sample_rate,channels,bits_per_sample,bits_per_raw_sample,sample_fmt",
             "-select_streams", "a:0", "-of", "json", str(path)])
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe fallito su {path}: {r.stderr.strip()}")
    d = json.loads(r.stdout)
    st = (d.get("streams") or [{}])[0]
    fmt = d.get("format", {})
    bits = st.get("bits_per_raw_sample") or st.get("bits_per_sample")
    return {
        "durationSeconds": float(fmt.get("duration", 0) or 0),
        "format": fmt.get("format_name"),
        "codec": st.get("codec_name"),
        "sampleRate": int(st.get("sample_rate", 0) or 0),
        "channels": int(st.get("channels", 0) or 0),
        "bitDepth": int(bits) if bits and str(bits).isdigit() and int(bits) > 0 else None,
        "sampleFormat": st.get("sample_fmt"),
    }


def decode(path: Path, sr: int = SR, mono: bool = True):
    """Decodifica con FFmpeg in float32 (numpy). Stessa catena usata dal mix: offset coerenti."""
    import numpy as np
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a:0", "-ar", str(sr)]
    if mono:
        cmd += ["-ac", "1"]
    cmd += ["-f", "f32le", "-acodec", "pcm_f32le", "-"]
    p = subprocess.run(cmd, capture_output=True, check=False)
    if p.returncode != 0:
        raise RuntimeError(f"decodifica fallita: {p.stderr.decode('utf-8', 'replace')}")
    data = np.frombuffer(p.stdout, dtype=np.float32)
    if not mono:
        ch = ffprobe(path)["channels"] or 1
        data = data.reshape(-1, ch)
    return data


def ebur128(path: Path) -> dict:
    """Misura indipendente EBU R128 (integrata, LRA, true peak) sul file esportato."""
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-filter_complex",
             "ebur128=peak=true:framelog=quiet", "-f", "null", "-"])
    txt = r.stderr
    summary = txt[txt.rfind("Summary:"):] if "Summary:" in txt else txt

    def grab(label):
        m = re.search(label + r":\s+(-?[\d.]+|-inf)", summary)
        if not m:
            return None
        return float("-inf") if m.group(1) == "-inf" else float(m.group(1))
    return {"integratedLufs": grab(r"I"), "lra": grab(r"LRA"), "truePeakDbtp": grab(r"Peak")}
