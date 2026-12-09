"""Politica degli effetti (William, 07/12/2026): solo il suo pacchetto (dal 08/12 più i suoni YouTube che ha scelto lui); meme e armi solo con criterio di tono.

La configurazione è in config/politica-audio.json (AUDIOSYS_POLITICA la sostituisce, per i test).
"""
from __future__ import annotations

import os
from pathlib import Path

from . import core


def politica() -> dict:
    return core.read_json(Path(os.environ.get("AUDIOSYS_POLITICA", core.CONFIG / "politica-audio.json")))


def fuori_pacchetto(card: dict, pol: dict | None = None) -> str | None:
    """Motivo per cui un effetto non è ammesso (fonte diversa dal pacchetto di William), altrimenti None.
    Voce e musica non sono effetti: la regola vale solo per type=sfx."""
    pol = pol or politica()
    sp = pol.get("soloPacchetto") or {}
    if not sp.get("attivo") or card.get("type") != "sfx":
        return None
    pack = (card.get("source") or {}).get("pack")
    ammessi = [sp["pack"]] + [f["pack"] for f in sp.get("altreFonti", [])]
    if pack not in ammessi:
        return f"fonte non ammessa ({pack or 'sconosciuta'}): si usano solo {', '.join('«' + a + '»' for a in ammessi)}"
    return None


def ruoli_riservati(pol: dict | None = None) -> dict[str, str]:
    """Ruoli della tavolozza che William ha riservato a una fonte scelta da lui: {ruolo: pack}."""
    pol = pol or politica()
    return {r: f["pack"] for f in (pol.get("soloPacchetto") or {}).get("altreFonti", []) for r in f.get("ruoli", [])}


def tipo_speciale(card: dict, pol: dict | None = None) -> str | None:
    """'meme', 'armi' o None, dalle funzioni della scheda."""
    pol = pol or politica()
    funzioni = set(card.get("functions") or []) | set(card.get("tags") or [])
    for nome, regola in pol["suoniSpeciali"].items():
        if isinstance(regola, dict) and funzioni & set(regola.get("funzioni", [])):
            return nome
    return None


def motivo_speciale(card: dict, *, tono: str, evento: str, usati: list[tuple[str, float]], t: float,
                    pol: dict | None = None) -> str | None:
    """Perché un suono speciale (meme, armi) non va usato qui; None se il criterio lo consente.
    usati: [(tipo_speciale, tempo)] già piazzati nel video."""
    pol = pol or politica()
    kind = tipo_speciale(card, pol)
    if not kind:
        return None
    sp = pol["suoniSpeciali"]
    regola = sp[kind]
    if tono in sp.get("toniVietati", []):
        return f"{kind}: vietato nei video con tono «{tono}»"
    if tono not in regola["toni"]:
        return f"{kind}: ammesso solo con tono {', '.join(regola['toni'])} (questo video: {tono})"
    if evento not in regola["eventi"]:
        return f"{kind}: ammesso solo sugli eventi {', '.join(regola['eventi'])} (questo: {evento})"
    stessi = [u for k, u in usati if k == kind]
    if regola.get("maxPerVideo") is not None and len(stessi) >= regola["maxPerVideo"]:
        return f"{kind}: già usato {len(stessi)} volta/e (massimo {regola['maxPerVideo']} per video)"
    if regola.get("minGapSeconds") and stessi and t - max(stessi) < regola["minGapSeconds"]:
        return f"{kind}: meno di {regola['minGapSeconds']} s dal precedente"
    return None


def tono_valido(tono: str, pol: dict | None = None) -> str:
    pol = pol or politica()
    if tono not in pol["toni"]:
        raise ValueError(f"tono sconosciuto «{tono}»: usa uno di {', '.join(pol['toni'])}")
    return tono
