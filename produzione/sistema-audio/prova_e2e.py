"""Prova tecnica end-to-end SOLO AUDIO su fixture (nessun video, nessun render di produzione).

Voce: estratto 25 s di una registrazione di William (copia). Cue: tempi di
produzione/claude-code-cinema-voce-v3/scene.json (stime ASR di quella produzione). Le tecniche visive
assegnate ai cue sono DEMO, scelte qui per esercitare il planner. Musica: letto generato (test).
Uscita: prove/e2e-fixture/ — prova tecnica, non approvata, ascolto umano pendente.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.append(str(HERE.parent / "audio-pipeline" / ".deps"))

from audiosys import analysis, core, mix, registry, timeline  # noqa: E402
from audiosys.recommend import credits, recommend_music  # noqa: E402

OUT = HERE / "prove" / "e2e-fixture"
DUR = 25.0
# tecnica demo per ciascun elemento della scena (ms dal file scene.json)
DEMO_TECH = {120: "rivelazione", 310: "rivelazione", 650: "rivelazione", 3590: "enfasi", 9230: "sezione",
             10690: "trasformazione", 14110: "dissolvenza", 14850: "transizione", 20210: "contatore",
             21850: "zoom", 24050: "rivelazione"}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    voice = next(c for c in registry.all_cards() if c["type"] == "voice")
    music = next(c for c in registry.all_cards() if c["type"] == "music")
    src = core.from_workspace(voice["source"]["derivedFrom"])
    sha_before = core.sha256_file(src)
    # 1. VAD sulla voce
    vx = core.decode(registry.store_path(voice))
    windows = analysis.speech_windows(vx)
    core.write_json(OUT / "voce-finestre.json", windows)
    # 2. scheda di scena demo dai cue reali
    scenes = core.read_json(core.WORKSPACE / "produzione/claude-code-cinema-voce-v3/scene.json")
    events, cues = [], []
    starts = sorted({s["from"] for s in scenes if s["from"] < DUR * 1000} - {0})
    for s in scenes:
        for ms, text, _ in s["elements"]:
            if ms >= DUR * 1000:
                continue
            i = len(events) + 1
            cues.append({"id": f"C{i:02d}", "text": text, "start_ms": ms, "end_ms": ms + 400, "source": "estimated"})
            events.append({"id": f"E{i:02d}", "cue": f"C{i:02d}", "technique": DEMO_TECH.get(ms, "rivelazione"),
                           "target": text, "start_ms": ms, "end_ms": ms + 400})
    for k, ms in enumerate(starts):  # cambi di sezione dalla struttura della scena
        events.append({"id": f"X{k+1}", "cue": cues[0]["id"], "technique": DEMO_TECH.get(ms, "sezione"),
                       "target": "sezione", "start_ms": ms, "end_ms": ms + 400})
    card = {"revision": "e2e-fixture-demo", "width": 1080, "height": 1920, "scenes": [
        {"id": "S1", "start_ms": 0, "end_ms": int(DUR * 1000), "objective": "prova tecnica", "composition": "demo",
         "family": "demo", "acceptance": "demo", "cues": cues, "events": events}]}
    core.write_json(OUT / "scena-demo.json", card)
    # 3. piano SFX (anteprima di revisione: ammessi asset pending_review, NON per la pubblicazione)
    plan_sfx = timeline.plan(card, fps="30", voice_windows=windows, usage="review_preview")
    assert not timeline.validate_plan(plan_sfx), timeline.validate_plan(plan_sfx)
    core.write_json(OUT / "piano-sfx.json", plan_sfx)
    # 4. scelta musica (candidati spiegati) e piano audio
    rec = recommend_music({"mood": ["steady"], "energy": "medium", "bpmRange": [90, 110], "durationSeconds": DUR,
                           "voiceOver": True})
    core.write_json(OUT / "musica-candidati.json", rec)
    audio_plan = {
        "projectId": "e2e-fixture", "durationSeconds": DUR, "profile": "preview",
        "voice": {"assetId": voice["assetId"], "startSeconds": 0,
                  "process": {"highpassHz": 80, "compressor": True, "deesser": False}},
        "music": [{"assetId": music["assetId"], "startSeconds": 0, "endSeconds": DUR, "gainDb": -14,
                   "fadeInSeconds": 1.0, "fadeOutSeconds": 2.5,
                   # cambio d'intensità: +3 dB dal cambio di sezione a 9,23 s
                   "automation": [{"t": 9.0, "gainDb": 0}, {"t": 9.6, "gainDb": 3}]}],
        "ducking": {"mode": "envelope", "windows": windows, "reductionDb": 10, "attackSeconds": 0.12,
                    "holdSeconds": 0.15, "releaseSeconds": 0.45},
        "sfx": [{"assetId": c["assetId"], "startSample": c["startSample"], "gainDb": c["gainDb"], "cueId": c["cueId"]}
                for c in plan_sfx["cues"] if c["audioRole"] == "sfx"],
    }
    core.write_json(OUT / "audio-plan.json", audio_plan)
    rep = mix.render_mix(audio_plan, OUT)
    # 5. crediti e controllo diritti per due contesti d'uso
    core.write_json(OUT / "crediti-review_preview.json", credits(audio_plan, "review_preview"))
    core.write_json(OUT / "crediti-commercial_publish.json", credits(audio_plan, "commercial_publish"))
    rep["voiceOriginalUnchanged"] = core.sha256_file(src) == sha_before
    rep["sfxSummary"] = plan_sfx["summary"]
    core.write_json(OUT / "report-tecnico.json", rep)
    print(json.dumps({"checks": rep["checks"], "automaticPass": rep["automaticPass"], "ducking": rep.get("ducking"),
                      "sfx": plan_sfx["summary"], "voiceOriginalUnchanged": rep["voiceOriginalUnchanged"],
                      "loudnorm": rep["loudnorm"]["normalizationType"]}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
