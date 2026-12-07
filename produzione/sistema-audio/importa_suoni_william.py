"""Importa lo zip Suoni_sfx.zip (estratto in fonti/suoni-william) nel registro.
I suoni sono di William (sua dichiarazione dell'01/12/2026): licenza owned-by-william, stato verified."""
import sys, re, json, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT)); sys.path.append(str(ROOT.parent / "audio-pipeline" / ".deps"))
from audiosys import registry
SRC = ROOT / "fonti" / "suoni-william"
FUNC = [("whoosh|swoosh|swish", "transition", ["whoosh"]), ("riser", "build-up", ["riser"]),
        ("sub ?drop|subdrop|impact|hit", "impact", ["impact"]), ("click|button|hud|interface", "ui", ["ui"]),
        ("glitch", "glitch", ["glitch"]), ("camera|shutter", "camera", ["camera"]),
        ("horror|tension", "tension", ["tension"]), ("gun|pistol|rifle|shotgun|sniper|smg|machinegun|rocket", "weapon", ["gun"]),
        ("meme|famous|faaaaaah", "meme", ["meme"]), ("fire|water|train|subway|element", "ambience", ["ambience"]),
        ("bell|horn", "tonal", ["bell"]), ("slow", "slow-motion", ["slowmo"])]
ok = dup = 0; err = []
t0 = time.time()
files = sorted(p for p in SRC.rglob("*") if p.suffix.lower() in (".wav", ".mp3"))
for i, f in enumerate(files):
    rel = f.relative_to(SRC).as_posix()
    low = rel.lower()
    tags, funcs = ["pack-ur-fasteditor"], []
    for pat, fn, tg in FUNC:
        if re.search(pat, low):
            funcs.append(fn); tags += tg
    try:
        r = registry.import_file(f, type="sfx", title=f.stem, tags=tags, functions=funcs,
            description=f"Pack gratuito UR.FASTEDITOR, cartella: {Path(rel).parent.as_posix()}",
            source={"kind": "local", "pack": "1000+UR.FASTEDITOR SFX", "zip": "Suoni_sfx.zip", "path": rel,
                    "sourceUrl": "https://www.youtube.com/@UrFastEditor"},
            license="owned-by-william", license_status="verified", content_id_risk="unknown",
            evidence=[{"type": "owner_declaration", "url": None, "date": "2026-12-01", "note": "William dichiara che gli effetti del pacchetto sono suoi"}],
            creator="UR.FASTEDITOR (raccolta, autori originali non indicati)")
        if r["status"] == "duplicate": dup += 1
        else: ok += 1
    except Exception as e:
        err.append((rel, str(e)[:120]))
    if i % 100 == 0: print(i, len(files), round(time.time() - t0), "s", flush=True)
print("importati", ok, "duplicati", dup, "errori", len(err))
for e in err[:20]: print(e)
