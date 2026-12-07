"""Selezione musicale (modulo 6) e crediti/report (modulo 13). Candidati multipli, punteggi spiegati."""
from __future__ import annotations

from . import core, registry
from .licensing import verify_license

ENERGY = {"low": 0, "medium": 1, "high": 2}


def recommend_music(ctx: dict, *, usage: str = "review_preview", limit: int = 5, archive=None) -> list[dict]:
    """ctx: {mood:[...], energy: low|medium|high, bpmRange:[a,b], durationSeconds, voiceOver: bool, notes}.
    Nessun genere preferito predefinito: il punteggio usa solo il contesto passato."""
    out = []
    for card in registry.all_cards(archive):
        if card["type"] != "music":
            continue
        s, why, warn = 0.0, [], []
        mus = ((card.get("analysis") or {}).get("musical")) or {}
        moods = set(m.lower() for m in card.get("mood", []))
        for m in ctx.get("mood", []):
            if m.lower() in moods:
                s += 2
                why.append(f"mood «{m}»")
        if ctx.get("energy") and card.get("intensity"):
            d = abs(ENERGY.get(card["intensity"], 1) - ENERGY[ctx["energy"]])
            s += 2 - d
            if d == 0:
                why.append(f"energia {card['intensity']}")
        if ctx.get("bpmRange") and mus.get("bpm"):
            a, b = ctx["bpmRange"]
            bpm = mus["bpm"]
            # tolleranza su metà/doppio tempo (errore tipico dei beat tracker)
            if any(a <= x <= b for x in (bpm, bpm / 2, bpm * 2)):
                s += 1.5
                why.append(f"BPM stimato {bpm} nel range")
        dur = card["file"]["durationSeconds"]
        if ctx.get("durationSeconds") and dur < ctx["durationSeconds"] and "loop" not in card.get("tags", []):
            warn.append("più corta del video e non marcata come loop")
            s -= 1
        if ctx.get("voiceOver") and "vocals" in card.get("tags", []):
            warn.append("contiene voce cantata: rischia di coprire la narrazione")
            s -= 3
        lic = verify_license(card, usage)
        if not lic["ok"]:
            warn.append("licenza non idonea: " + "; ".join(lic["reasons"]))
            s -= 5
        out.append({"assetId": card["assetId"], "title": card["title"], "score": round(s, 2), "why": why,
                    "warnings": warn, "bpm": mus.get("bpm"), "durationSeconds": dur, "license": lic})
    out.sort(key=lambda r: -r["score"])
    return out[:limit]


def credits(plan: dict, usage: str, archive=None) -> dict:
    """Manifest asset + attribuzioni + verifica licenze di tutto ciò che entra nel mix."""
    refs = []
    if plan.get("voice"):
        refs.append(("voice", plan["voice"]))
    refs += [("music", m) for m in plan.get("music", [])]
    refs += [("sfx", c) for c in plan.get("sfx", [])]
    if plan.get("ambience"):
        refs.append(("ambience", plan["ambience"]))
    rows, attributions, blocked = [], [], []
    seen = set()
    for role, ref in refs:
        if not ref.get("assetId"):
            rows.append({"role": role, "path": ref.get("path"), "license": "non catalogato", "ok": False})
            blocked.append(ref.get("path"))
            continue
        if ref["assetId"] in seen:
            continue
        seen.add(ref["assetId"])
        card = registry.get(ref["assetId"], archive)
        chk = verify_license(card, usage, modified=True)
        lic = card["licensing"]
        rows.append({"role": role, "assetId": card["assetId"], "title": card["title"], "license": lic["license"],
                     "licenseStatus": lic["licenseStatus"], "source": card["source"].get("sourceUrl") or card["source"].get("kind"),
                     "sha256": card["file"]["sha256"], "ok": chk["ok"], "reasons": chk["reasons"]})
        if chk["attribution"]:
            attributions.append(chk["attribution"])
        if not chk["ok"]:
            blocked.append(card["assetId"])
    return {"usage": usage, "assets": rows, "attributions": attributions, "blocked": blocked,
            "exportAllowed": not blocked, "createdAt": core.now_iso()}
