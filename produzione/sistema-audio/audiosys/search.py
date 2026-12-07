"""Ricerca in linguaggio naturale (modulo 4/5): prima il catalogo locale, poi le fonti esterne in cache."""
from __future__ import annotations

import re
from functools import lru_cache

from . import core

INTENSITY_ORDER = {"low": 0, "medium": 1, "high": 2}


@lru_cache(maxsize=1)
def vocab() -> dict:
    return core.read_json(core.CONFIG / "vocabolario.json")


def parse_query(q: str) -> dict:
    """Estrae concetti canonici, intensità, durata desiderata e parole libere da una frase."""
    v = vocab()
    text = " " + q.lower().strip() + " "
    out = {"concepts": [], "intensity": None, "excludeIntensity": None, "duration": None, "words": []}
    # frasi più lunghe prima ("non aggressivo" prima di "aggressivo")
    for level, words in v["intensita"].items():
        for w in sorted(words, key=len, reverse=True):
            if f" {w} " in text:
                if w.startswith("non "):
                    out["excludeIntensity"] = "high"
                    out["intensity"] = out["intensity"] or "low"
                else:
                    out["intensity"] = out["intensity"] or level
                text = text.replace(f" {w} ", " ")
    for phrase, sec in sorted(v["durata"].items(), key=lambda kv: -len(kv[0])):
        if f" {phrase} " in text:
            out["duration"] = sec
            text = text.replace(f" {phrase} ", " ")
            break
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(s|sec|secondi|ms)\b", text)
    if m:
        val = float(m.group(1).replace(",", "."))
        out["duration"] = val / 1000 if m.group(2) == "ms" else val
    for canon, syns in v["sinonimi"].items():
        for s in sorted(syns, key=len, reverse=True):
            if f" {s} " in text:
                out["concepts"].append(canon)
                text = text.replace(f" {s} ", " ")
                break
    out["words"] = [w for w in re.findall(r"[a-zà-ù0-9]+", text) if w not in v["stopword"] and len(w) > 2]
    return out


def _concept_hits(concept: str, hay: str) -> bool:
    return any(re.search(r"(?<![a-z])" + re.escape(s) + r"(?![a-z])", hay) for s in vocab()["sinonimi"][concept])


def score(parsed: dict, hay: str, duration: float | None, intensity: str | None) -> tuple[float, list[str]]:
    """Punteggio spiegabile: restituisce (punteggio, motivazioni)."""
    s, why = 0.0, []
    for c in parsed["concepts"]:
        if _concept_hits(c, hay):
            s += 3
            why.append(f"concetto «{c}»")
        else:
            s -= 2
    for w in parsed["words"]:
        if re.search(r"(?<![a-z])" + re.escape(w), hay):
            s += 1
            why.append(f"parola «{w}»")
    if parsed["duration"] and duration:
        ratio = max(duration, 0.01) / parsed["duration"]
        if 0.5 <= ratio <= 2:
            s += 2 - abs(1 - ratio) * 2
            why.append(f"durata {duration:.2f}s vicina a {parsed['duration']}s")
        else:
            s -= 1
    if parsed["intensity"] and not intensity:
        # intensità dedotta dalle parole del titolo (es. «impactSoft», «heavy») quando manca il dato
        for level, words in vocab()["intensita"].items():
            if any(w in hay for w in words if " " not in w and len(w) > 3):
                intensity = level
                break
    if parsed["intensity"] and intensity:
        d = abs(INTENSITY_ORDER.get(intensity, 1) - INTENSITY_ORDER[parsed["intensity"]])
        s += 1.5 - d
        if d == 0:
            why.append(f"intensità {intensity}")
    if parsed["excludeIntensity"] and intensity == parsed["excludeIntensity"]:
        s -= 4
        why.append(f"penalità: intensità {intensity} esclusa")
    return s, why


def search_local(query: str, *, type: str | None = None, usage: str | None = None, limit: int = 10,
                 archive=None, evento: str | None = None) -> list[dict]:
    """Effetti: solo quelli ammessi dalla politica (pacchetto di William); lo storico degli esiti sposta il
    punteggio ed esclude i suoni «mai» o bocciati su questo tipo di evento."""
    from . import apprendimento, politica, registry
    from .licensing import verify_license
    parsed = parse_query(query)
    pol = politica.politica()
    storico = apprendimento._leggi("storico-suoni.json", {})
    con = registry.connect(archive)
    sql, args = "SELECT card FROM assets", []
    if type:
        sql += " WHERE type=?"
        args.append(type)
    import json
    res = []
    for (raw,) in con.execute(sql, args):
        card = json.loads(raw)
        if politica.fuori_pacchetto(card, pol):
            continue
        sc, why = score(parsed, registry.search_text(card), card["file"]["durationSeconds"], card.get("intensity"))
        if sc <= 0:
            continue
        kind = politica.tipo_speciale(card, pol)
        if kind and not ({"meme", "arma", "armi", "sparo", "pistola", "weapon"} & set(query.lower().split())):
            sc -= 3          # meme e armi solo se chiesti: la politica di tono decide poi nel piano
            why = why + [f"penalità: {kind} non richiesto"]
        delta, motivo, escluso = apprendimento.giudizio_storico(card["assetId"], evento, storico)
        if escluso:
            continue
        if delta:
            sc += delta
            why = why + [motivo]
        if sc <= 0:
            continue
        lic = verify_license(card, usage) if usage else None
        res.append({"origin": "local", "assetId": card["assetId"], "title": card["title"], "score": round(sc, 2),
                    "speciale": politica.tipo_speciale(card, pol),
                    "why": why, "durationSeconds": card["file"]["durationSeconds"],
                    "license": card["licensing"]["license"], "licenseStatus": card["licensing"]["licenseStatus"],
                    "usageCheck": lic})
    con.close()
    # a parità di punteggio, gli asset con licenza verificata vengono prima
    res.sort(key=lambda r: (-r["score"], r["licenseStatus"] != "verified", r["durationSeconds"]))
    return res[:limit]
