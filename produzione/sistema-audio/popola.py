"""Popola il catalogo con il set iniziale (idempotente: rieseguibile senza duplicati).

1. SFX della skill media-use (3 copie identiche → dedup) — Pixabay dichiarato, pending_review.
2. SFX selezionati dall'Open Game SFX Index (Kenney CC0, pacchetti con prova in config/fonti.json).
3. Fixture voce: estratto su COPIA di una registrazione di William (originale non toccato, hash verificato).
4. Letto musicale GENERATO (toni e impulsi a 100 BPM noti), dichiarato come generato per test.
"""
from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.append(str(HERE.parent / "audio-pipeline" / ".deps"))

from audiosys import core, registry, sources  # noqa: E402

MEDIA_USE = [".agents/skills/media-use/audio/assets/sfx", ".claude/skills/media-use/audio/assets/sfx",
             "produzione/backup-skill-2026-11-19/media-use/audio/assets/sfx"]
# intensità e funzione ricavate dal manifest della skill (descrizioni) e dal nome
MEDIA_META = {
    "chime": ("low", ["notification", "success"]), "click-soft": ("low", ["click", "ui"]), "click": ("medium", ["click", "ui"]),
    "error": ("medium", ["error"]), "glitch-1": ("high", ["glitch", "digital"]), "glitch-2": ("high", ["glitch", "digital"]),
    "glitch-3": ("low", ["glitch", "digital"]), "impact-bass-1": ("high", ["impact", "sub", "cinematic"]),
    "impact-bass-2": ("high", ["impact", "sub", "cinematic"]), "key-press": ("low", ["typing", "click"]),
    "notification": ("medium", ["notification"]), "ping": ("low", ["notification"]), "pop": ("low", ["pop"]),
    "riser": ("medium", ["riser", "cinematic"]), "sparkle": ("low", ["digital", "success"]), "typing": ("low", ["typing"]),
    "whoosh": ("medium", ["whoosh", "transition"]), "whoosh-short": ("low", ["whoosh", "transition"]),
    "whoosh-cinematic": ("high", ["whoosh", "cinematic", "transition"]),
}
OGSFX = [  # (id, intensità, tag)
    ("interface-sounds_select_003", "low", ["click", "ui", "select"]),
    ("interface-sounds_confirmation_003", "low", ["pop", "success", "counter"]),
    ("impact-sounds_impactSoft_medium_001", "low", ["impact", "soft"]),
    ("impact-sounds_impactSoft_heavy_000", "medium", ["impact", "cinematic"]),
    ("ui-audio_switch16", "low", ["click", "ui", "switch"]),
    ("sci-fi-sounds_laserSmall_002", "low", ["digital"]),
]
VOICE_SRC = "produzione/claude-code-cinema-voce-v3/voce-montata.m4a"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    log = {"mediaUse": [], "ogsfx": [], "voice": None, "music": None}
    manifest = core.read_json(core.WORKSPACE / MEDIA_USE[0] / "manifest.json")
    for folder in MEDIA_USE:
        for name, (inten, tags) in MEDIA_META.items():
            f = core.WORKSPACE / folder / f"{name}.mp3"
            r = registry.import_file(
                f, type="sfx", title=name, tags=tags, intensity=inten, functions=tags,
                description=manifest.get(name, {}).get("description", ""),
                source={"kind": "skill-bundle", "pack": "media-use", "sourceUrl": "https://pixabay.com/sound-effects/"},
                license="Pixabay-Content-License", license_url="https://pixabay.com/service/license-summary/",
                license_status="pending_review",
                evidence=[{"type": "third_party_declaration", "url": None, "date": "2026-11-23",
                           "note": "CREDITS.md della skill media-use: Pixabay; manca la pagina d'origine per file"}])
            log["mediaUse"].append((folder.split("/")[0], name, r["status"]))
    for sid, inten, tags in OGSFX:
        try:
            r = sources.ogsfx_import(sid, intensity=inten, tags=tags, functions=tags)
            log["ogsfx"].append((sid, r["status"], r["assetId"]))
        except Exception as e:
            log["ogsfx"].append((sid, "ERRORE", str(e)))
    # --- fixture voce (copia)
    src = core.WORKSPACE / VOICE_SRC
    before = core.sha256_file(src)
    fx = HERE / "fixture" / "voce-estratto-25s.wav"
    fx.parent.mkdir(exist_ok=True)
    if not fx.exists():
        core.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-t", "25", "-ar", "48000", "-ac", "1",
                  "-c:a", "pcm_s24le", str(fx)])
    after = core.sha256_file(src)
    r = registry.import_file(fx, type="voice", title="voce William estratto 25s (fixture)", tags=["narration", "fixture"],
                             source={"kind": "original", "derivedFrom": VOICE_SRC, "note": "estratto 0-25 s su copia"},
                             creator="William Casotto", license="original", license_status="verified",
                             evidence=[{"type": "original_recording", "url": None, "date": "2026-11-23",
                                        "note": "registrazione propria di William; uso interno di test"}])
    log["voice"] = {"assetId": r["assetId"], "originalUnchanged": before == after, "originalSha256": before}
    # --- letto musicale generato (BPM noto = 100)
    bed = HERE / "fixture" / "letto-generato-100bpm.wav"
    if not bed.exists():
        k = "mod(t,0.6)"
        expr = (f"0.55*sin(2*PI*(48+90*exp(-{k}*30))*{k})*exp(-{k}*10)"
                "+0.07*(sin(2*PI*220*t)+sin(2*PI*261.63*t)+sin(2*PI*329.63*t))*(0.75+0.25*sin(2*PI*0.25*t))"
                "+gte(t,15)*0.12*sin(2*PI*2800*t)*exp(-mod(t,0.3)*70)")
        rr = core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                       f"aevalsrc='{expr}|{expr}':s=48000:d=32", "-c:a", "pcm_s24le", str(bed)])
        if rr.returncode:
            raise RuntimeError(rr.stderr)
    r = registry.import_file(bed, type="music", title="letto generato 100 BPM (test)", tags=["loop", "test", "generated"],
                             mood=["neutral", "steady"], intensity="medium",
                             source={"kind": "generated", "note": "aevalsrc FFmpeg in popola.py: impulsi a 0,6 s (100 BPM), accordo La minore, tick da 15 s"},
                             license="generated-test", license_status="verified",
                             evidence=[{"type": "generated", "url": None, "date": "2026-11-23", "note": "sintetizzato localmente"}])
    card = registry.analyze_card(registry.get(r["assetId"]), music=True)
    registry.save_card(card)
    log["music"] = {"assetId": r["assetId"], "bpm": card["analysis"]["musical"]["bpm"]}
    import json
    print(json.dumps(log, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
