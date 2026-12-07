"""Effetti sonori per «ore-libere-v0» (senza voce né musica): solo Kenney CC0 verificati.

Uso:  python sfx_ore_libere.py [--render]
Senza --render scrive solo il piano e lo storyboard audio. Con --render fa il mix audio (FFmpeg)
in ./mix/. L'unione con il video si fa solo dopo l'approvazione di William (AGENTS.md).
I fotogrammi vengono da ../remotion/index.tsx (30 fps, 1410 fotogrammi).
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

QUI = Path(__file__).resolve().parent
sys.path.insert(0, str(QUI.parents[1] / "sistema-audio"))
sys.path.append(str(QUI.parents[1] / "audio-pipeline" / ".deps"))
from audiosys import core, mix, registry, sources, timeline  # noqa: E402

FPS = 30
DURATA_FRAME = 1410

# livello di riferimento: Kenney ha livelli diversi da file a file; si porta il PICCO di ogni effetto
# al suo «livello» (la loudness integrata non si misura sotto 0,4 s) e poi il master va al profilo.
LIVELLI = {"tenue": -16, "normale": -11, "accento": -7}

# (fotogramma, id OGSFX, livello, intensità, evento a schermo)
CUE = [
    (0,    "impact-sounds_impactSoft_heavy_001", "accento", "medium", "«40 ORE» entra con la maschera (gancio)"),
    (95,   "interface-sounds_maximize_003",      "normale", "low",    "«QUANTE NE» entra"),
    (175,  "interface-sounds_scroll_002",        "tenue",   "low",    "compaiono a cascata i 168 blocchi"),
    (215,  "interface-sounds_pluck_001",         "normale", "low",    "il contatore arriva a 168"),
    (265,  "interface-sounds_minimize_001",      "normale", "low",    "«−40 LAVORO»: 40 blocchi diventano grigi"),
    (305,  "impact-sounds_impactSoft_medium_002", "normale", "low",   "i blocchi del lavoro si spengono, contatore 128"),
    (355,  "interface-sounds_minimize_003",      "normale", "low",    "«−56 SONNO»: 56 blocchi blu"),
    (395,  "impact-sounds_impactSoft_medium_003", "normale", "low",   "i blocchi del sonno si spengono, contatore 72"),
    (445,  "interface-sounds_minimize_005",      "normale", "low",    "«−25 TRAGITTO E FACCENDE»"),
    (485,  "impact-sounds_impactSoft_medium_004", "normale", "low",   "i blocchi si spengono, contatore 47"),
    (565,  "interface-sounds_confirmation_002",  "accento", "low",    "i 47 blocchi liberi diventano arancioni"),
    (648,  "interface-sounds_bong_001",          "tenue",   "low",    "lo sfondo passa alla notte"),
    (745,  "interface-sounds_glitch_001",        "tenue",   "low",    "«E LE NOTIFICHE…»"),
    (757,  "interface-sounds_glass_002",         "tenue",   "low",    "prima notifica: i blocchi tremano"),
    (772,  "interface-sounds_glass_004",         "tenue",   "low",    "seconda notifica"),
    (790,  "impact-sounds_impactGlass_light_000", "tenue",  "low",    "i blocchi si sgretolano"),
    (835,  "interface-sounds_glass_005",         "normale", "low",    "«ORE PIENE»: la luce attraversa la parola"),
    (875,  "impact-sounds_impactSoft_medium_000", "tenue",  "low",    "«MOLTE MENO»"),
    (1005, "interface-sounds_maximize_006",      "normale", "low",    "ritorno all'avorio, «NON È»"),
    (1035, "interface-sounds_scratch_002",       "accento", "low",    "«PIGRIZIA» viene barrata"),
    (1115, "interface-sounds_select_004",        "normale", "low",    "«PERSONE»"),
    (1150, "interface-sounds_select_005",        "normale", "low",    "«CORPO»"),
    (1185, "interface-sounds_confirmation_004",  "normale", "low",    "«IDEE»"),
    (1230, "interface-sounds_maximize_009",      "accento", "low",    "pannello arancione da una macchia, «PIÙ ORE LIBERE»"),
    (1338, "interface-sounds_question_002",      "normale", "low",    "«HAI AVUTO?» (domanda finale)"),
]


def mmss(frame: int) -> str:
    ms = round(frame * 1000 / FPS)
    return f"{ms // 60000:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}"


def asset_per(source_id: str) -> dict:
    """Importa da OGSFX se manca (idempotente: lo SHA-256 riconosce il duplicato)."""
    for c in registry.all_cards():
        if (c.get("source") or {}).get("sourceAssetId") == source_id:
            return c
    r = sources.ogsfx_import(source_id)
    return registry.get(r["assetId"])


def main(render: bool) -> None:
    fps = timeline.parse_fps(FPS)
    righe, sfx = [], []
    for frame, sid, livello, intens, evento in CUE:
        card = asset_per(sid)
        assert card["licensing"]["licenseStatus"] == "verified", sid
        offset = (card.get("timing") or {}).get("transientSeconds") or 0.0
        start = max(0, timeline.frame_to_sample(frame, fps) - timeline.seconds_to_sample(offset))
        picco = card["analysis"]["technical"]["peakDbfs"]
        gain = max(min(round(LIVELLI[livello] - picco, 1), 18.0), -30.0)
        sfx.append({"assetId": card["assetId"], "startSample": start, "gainDb": gain, "cueId": f"F{frame}"})
        righe.append((frame, card, livello, gain, evento, card["file"]["durationSeconds"]))
    plan = {"projectId": "ore-libere-v0", "durationSeconds": DURATA_FRAME / FPS, "profile": "anteprima_solo_sfx",
            "sfx": sfx}
    core.write_json(QUI / "audio-plan.json", plan)

    md = ["# Storyboard audio «ore-libere-v0» (solo effetti, nessuna voce né musica)", "",
          "Video: `../export/ore-libere-v0-senza-voce.mp4` (immagini già approvate, invariate). Effetti: Kenney CC0, "
          "licenza verificata pacchetto per pacchetto. Musica: nessuna (fonte da scegliere). Tempi dai fotogrammi della "
          "composizione (30 fps); il transiente di ogni effetto è allineato al fotogramma.", "",
          "| # | Tempo | Evento a schermo | Effetto (Kenney) | Durata | Livello |", "|---|---|---|---|---|---|"]
    for i, (frame, card, livello, gain, evento, dur) in enumerate(righe, 1):
        md.append(f"| {i} | {mmss(frame)} | {evento} | {card['source']['sourceAssetId'].split('_', 1)[1]} "
                  f"({card['source']['pack']}) | {dur:.2f} s | {livello} |")
    md += ["", f"Totale: {len(righe)} effetti in 47 s. Master normalizzato a -20 LUFS, true peak ≤ -1 dBTP "
           "(profilo `anteprima_solo_sfx`). Nessun ascolto umano finora.", "",
           "**Approvazione richiesta prima di unire audio e video (AGENTS.md):** stato = in attesa."]
    (QUI / "storyboard-audio.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))
    if render:
        rep = mix.render_mix(plan, QUI / "mix")
        print(json.dumps({k: rep.get(k) for k in ("automaticPass", "checks", "master")}, ensure_ascii=False, indent=1,
                         default=str)[:3000])


if __name__ == "__main__":
    main("--render" in sys.argv)
