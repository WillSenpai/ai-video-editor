"""Pianificatore della timeline audio (modulo 9) e selezione SFX (modulo 5).

Tempo: fps come frazione esatta (es. 30000/1001); ogni evento ha frame visivo, secondi esatti e
campione intero a 48 kHz. Il file SFX viene anticipato del suo offset (transiente o picco), così il
punto di sync cade sul frame visivo. Nessun errore cumulativo: ogni posizione è calcolata dal frame.
"""
from __future__ import annotations

from fractions import Fraction

from . import core

PLAN_VERSION = 1


def parse_fps(fps) -> Fraction:
    if isinstance(fps, Fraction):
        return fps
    s = str(fps)
    if "/" in s:
        n, d = s.split("/")
        return Fraction(int(n), int(d))
    return Fraction(s)


def ms_to_frame(ms: int, fps: Fraction) -> int:
    return int(round(Fraction(ms, 1000) * fps))


def frame_to_seconds(frame: int, fps: Fraction) -> Fraction:
    return Fraction(frame) / fps


def seconds_to_sample(sec, sr: int = core.SR) -> int:
    return int(round(Fraction(sec) * sr))


def frame_to_sample(frame: int, fps: Fraction, sr: int = core.SR) -> int:
    return seconds_to_sample(frame_to_seconds(frame, fps), sr)


def rules() -> dict:
    return core.read_json(core.CONFIG / "regole-sfx.json")


def _overlaps(t: float, dur: float, windows) -> bool:
    return any(s < t + dur and t < e for s, e in windows)


def _expected_duration(rule: dict, dens: dict) -> float:
    """Durata attesa dell'effetto: valore esplicito della regola, poi la durata nella query («breve» = 0,6 s),
    infine il default per intensità."""
    from .search import parse_query
    if rule.get("durataPrevistaSeconds"):
        return float(rule["durataPrevistaSeconds"])
    d = parse_query(rule.get("query") or "")["duration"]
    return float(d or dens["durataPrevistaPerIntensita"].get(rule.get("intensity") or "medium", 1.0))


def _card_intensity(card: dict) -> str | None:
    """Intensità della scheda; se manca, dedotta dal titolo come fa la ricerca (es. «impactSoft», «heavy»)."""
    from .search import vocab
    if card.get("intensity"):
        return card["intensity"]
    hay = (card.get("title") or "").lower()
    for level, words in vocab()["intensita"].items():
        if any(w in hay for w in words if " " not in w and len(w) > 3):
            return level
    return None


def _incompatible(card: dict, rule: dict, dens: dict) -> str | None:
    """Motivo per cui un candidato non è adatto all'evento (E09: whoosh lungo e forte su un ingresso morbido)."""
    from .search import INTENSITY_ORDER
    want, have = rule.get("intensity"), _card_intensity(card)
    if want in INTENSITY_ORDER and have in INTENSITY_ORDER:
        if abs(INTENSITY_ORDER[want] - INTENSITY_ORDER[have]) >= dens["maxIntensityGap"]:
            return f"intensità {have} contro {want} richiesta"
    if rule.get("durataDaEvento"):
        return None                       # si taglia alla durata dell'evento (contatore, typing)
    exp = _expected_duration(rule, dens)
    dur = card["file"]["durationSeconds"]
    if dur > exp * dens["maxDurationRatio"]:
        return f"durata {dur:.2f} s oltre {dens['maxDurationRatio']}× la prevista ({exp:.2f} s)"
    return None


def plan(scene_card: dict, *, fps, voice_windows=(), usage: str = "review_preview", archive=None,
         pins: dict | None = None, disabled: tuple = (), progetto: str | None = None, tavolozza: dict | None = None) -> dict:
    """Dalla scheda di scena (controllo-motion/scena.schema.json) alla lista di cue audio.

    pins: {visualEventId: assetId} forza un asset (correzione manuale senza rifare la produzione).
    disabled: id di eventi visivi da lasciare in silenzio (cue off).
    Tono del video: scene_card["tono"] (config/politica-audio.json), decide se meme e armi sono ammessi.
    progetto: se indicato, gli alt scattati vengono annotati nel registro del progetto (apprendimento).
    tavolozza: (audiosys.tavolozza.crea) se indicata, ogni evento pesca solo dai suoni del suo ruolo, a rotazione;
    un ruolo assente dalla tavolozza diventa silenzio (meglio del suono di un'altra famiglia).
    """
    from . import apprendimento, politica, registry
    from .search import search_local
    fps = parse_fps(fps)
    R = rules()
    dens = R["densita"]
    pins = pins or {}
    pol = politica.politica()
    tono = politica.tono_valido(scene_card.get("tono") or pol["tonoPredefinito"], pol)
    speciali_usati: list[tuple[str, float]] = []
    visual = []
    for sc in scene_card["scenes"]:
        for ev in sc.get("events", []):
            visual.append((sc["id"], ev))
    visual.sort(key=lambda p: p[1]["start_ms"])
    cues, log = [], []
    last_by_asset: dict[str, float] = {}
    placed_times: list[float] = []
    # GANCIO (William 08/12/2026: «i primi secondi sono fondamentali, chi scorre se ne va»): nella zona iniziale
    # scene_card["gancio"] = {"fino_ms", "minGapSeconds", "maxPerTenSeconds", "gainDb"} la densità è più permissiva
    # e il volume più alto; i suoni del gancio non contano per la densità dei secondi successivi.
    gancio = scene_card["gancio"] if "gancio" in scene_card else R.get("gancioPredefinito", {})
    gancio = {k: v for k, v in (gancio or {}).items() if not k.startswith("_")}
    fino_gancio = gancio.get("fino_ms", 0) / 1000
    placed_gancio: list[float] = []
    for scene_id, ev in visual:
        etype = ev.get("eventType") or R["mappaTecniche"].get(ev.get("technique", ""), "text_enter")
        rule = R["eventi"].get(etype, {"query": None, "priority": 0, "motivo": "tipo evento sconosciuto"})
        frame = ms_to_frame(ev["start_ms"], fps)
        t = frame_to_seconds(frame, fps)
        base = {"cueId": f"A-{ev['id']}", "visualEventId": ev["id"], "sceneId": scene_id, "eventType": etype,
                "frame": frame, "timeSeconds": round(float(t), 6), "audioRole": "sfx"}
        if ev["id"] in disabled:
            cues.append({**base, "audioRole": "silence", "reason": "cue disattivato manualmente"})
            continue
        if not rule.get("query") and ev["id"] not in pins:
            cues.append({**base, "audioRole": "silence", "reason": rule.get("motivo", "nessun effetto previsto")})
            continue
        tf = float(t)
        prio = rule.get("priority", 1)
        nel_gancio = tf < fino_gancio
        posti = placed_gancio if nel_gancio else placed_times
        min_gap = gancio.get("minGapSeconds", dens["minGapSeconds"]) if nel_gancio else dens["minGapSeconds"]
        max_10 = gancio.get("maxPerTenSeconds", dens["maxPerTenSeconds"]) if nel_gancio else dens["maxPerTenSeconds"]
        recent = [p for p in posti if tf - p < 10]
        if posti and tf - posti[-1] < min_gap and prio < 3:
            cues.append({**base, "audioRole": "silence", "reason": f"densità: a meno di {min_gap} s dal cue precedente"})
            continue
        if len(recent) >= max_10 and prio < 3:
            cues.append({**base, "audioRole": "silence", "reason": "densità: troppi effetti nei 10 s precedenti"})
            continue
        speech = _overlaps(tf, 0.3, voice_windows)
        if speech and not rule.get("voiceSafe", True):
            cues.append({**base, "audioRole": "silence", "reason": "evento non voice-safe sopra il parlato"})
            continue
        if ev["id"] in pins:
            card = registry.get(pins[ev["id"]], archive)
            fuori = politica.fuori_pacchetto(card, pol)
            if fuori:
                raise ValueError(f"{ev['id']}: {card['assetId']} {fuori}")
            spec = politica.motivo_speciale(card, tono=tono, evento=etype, usati=speciali_usati, t=tf, pol=pol)
            if spec:
                raise ValueError(f"{ev['id']}: {card['assetId']} non ammesso: {spec}")
            chosen, why = card, ["asset fissato manualmente"]
        else:
            if tavolozza is not None:
                from . import tavolozza as tv
                from .licensing import verify_license
                ruolo, ids = tv.candidati(tavolozza, etype)
                if not ids:
                    cues.append({**base, "audioRole": "silence",
                                 "reason": f"nessun ruolo della tavolozza per «{etype}»" if not ruolo else f"ruolo «{ruolo}» vuoto nella tavolozza"})
                    continue
                ids = sorted(ids, key=lambda a: last_by_asset.get(a, -1e9))      # a rotazione: il meno usato prima
                if rule.get("durataDaEvento") and ev.get("end_ms"):
                    serve = (ev["end_ms"] - ev["start_ms"]) / 1000      # prima i suoni che coprono tutto l'evento
                    ids = sorted(ids, key=lambda a: registry.get(a, archive)["file"]["durationSeconds"] < serve)
                cands = [{"assetId": a, "why": [f"tavolozza: {ruolo}"],
                          "usageCheck": verify_license(registry.get(a, archive), usage)} for a in ids]
            else:
                cands = search_local(rule["query"], type="sfx", usage=usage, limit=12, archive=archive, evento=etype)
            cands = [c for c in cands if c["usageCheck"]["ok"]]
            chosen = why = None
            scartati = []
            for c in cands:
                if tf - last_by_asset.get(c["assetId"], -1e9) < dens["repeatWindowSeconds"]:
                    scartati.append(f"{c['assetId']}: ripetuto entro {dens['repeatWindowSeconds']} s")
                    continue
                card = registry.get(c["assetId"], archive)
                motivo = _incompatible(card, rule, dens) or politica.motivo_speciale(
                    card, tono=tono, evento=etype, usati=speciali_usati, t=tf, pol=pol)
                if motivo:
                    scartati.append(f"{c['assetId']}: {motivo}")
                    continue
                chosen, why = card, c["why"]
                break
            if chosen is None:
                # meglio un silenzio motivato che un effetto sbagliato (difetto E09)
                cues.append({**base, "audioRole": "silence",
                             "reason": "nessun candidato adatto (licenza, ripetizione, intensità o durata)",
                             "discarded": scartati})
                continue
        sync = rule.get("syncPoint", "transient")
        offset = (chosen.get("timing") or {}).get(f"{sync}Seconds") or 0.0
        gain = rule.get("gainDb", -18) + (dens["voiceOverlapExtraDb"] if speech else 0) + (gancio.get("gainDb", 0) if nel_gancio else 0)
        start_sample = frame_to_sample(frame, fps) - seconds_to_sample(offset)
        warn = None
        if start_sample < 0:
            warn, start_sample = "offset oltre l'inizio: anticipo troncato", 0
        taglio = {}
        if rule.get("durataDaEvento") and ev.get("end_ms"):
            L = (ev["end_ms"] - ev["start_ms"]) / 1000 + offset + 0.05
            if chosen["file"]["durationSeconds"] > L:
                taglio = {"lengthSeconds": round(L, 4), "fadeOutSeconds": round(min(0.12, L / 4), 4)}
        cues.append({**base, **taglio, "assetId": chosen["assetId"], "intensity": rule.get("intensity"), "priority": prio,
                     "syncPoint": sync, "syncOffsetSeconds": offset, "startSample": start_sample,
                     "durationSeconds": chosen["file"]["durationSeconds"], "gainDb": gain,
                     "voiceSafe": rule.get("voiceSafe", True), "overSpeech": speech, "why": why, "warning": warn,
                     **({"gancio": True} if nel_gancio else {})})
        last_by_asset[chosen["assetId"]] = tf
        posti.append(tf)
        kind = politica.tipo_speciale(chosen, pol)
        if kind:
            speciali_usati.append((kind, tf))
    sfx = [c for c in cues if c["audioRole"] == "sfx"]
    out = {"planVersion": PLAN_VERSION, "fps": f"{fps.numerator}/{fps.denominator}", "sampleRate": core.SR,
           "revision": scene_card.get("revision"), "tono": tono, "cues": cues,
           **({"tavolozza": {k: [x["assetId"] for x in v] for k, v in tavolozza["ruoli"].items()}} if tavolozza else {}),
           "summary": {"visualEvents": len(visual), "sfx": len(sfx), "silences": len(cues) - len(sfx),
                       "distinctAssets": len({c["assetId"] for c in sfx})}, "createdAt": core.now_iso()}
    # alt: segnali che fermano il lavoro finché non si ragiona (audio.cmd ragiona), non divieti
    out["alt"] = apprendimento.alt_scattati(out)
    if progetto and out["alt"]:
        apprendimento.segna_alt_scattati(progetto, out["alt"])
    return out


def validate_plan(p: dict) -> list[str]:
    err = []
    if p.get("planVersion") != PLAN_VERSION:
        err.append("planVersion non supportata")
    ids = set()
    for c in p.get("cues", []):
        for k in ("cueId", "sceneId", "eventType", "timeSeconds", "audioRole"):
            if k not in c:
                err.append(f"{c.get('cueId')}: manca {k}")
        if c.get("cueId") in ids:
            err.append(f"cueId duplicato {c['cueId']}")
        ids.add(c.get("cueId"))
        if c.get("audioRole") == "sfx" and (c.get("startSample", -1) < 0 or not c.get("assetId")):
            err.append(f"{c['cueId']}: sfx senza asset o startSample")
    return err
