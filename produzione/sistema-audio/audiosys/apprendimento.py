"""Registro degli errori audio e sistema degli «alt» (William, 07/12/2026).

Ogni errore (voce registrata da William, oppure effetti sonori) finisce in apprendimento/errori.jsonl con
categoria e sottocategoria (config/categorie-errori.json). Quando la stessa sottocategoria sbaglia in più
progetti nasce un ALT: non un divieto, ma un segnale che ferma il lavoro e obbliga a ragionare (le domande
dell'alt) e a scrivere la decisione: «corretto» o «mantenuto» con il motivo. Se l'errore si ripete dopo,
l'alt sale di livello. Ogni effetto ha uno storico (approvato, bocciato in un contesto, «mai») che la ricerca
usa per ordinare i candidati.

File (cartella apprendimento/, AUDIOSYS_APPRENDIMENTO la sostituisce per i test):
  errori.jsonl         un errore per riga
  alt.json             gli alt attivi
  ragionamenti.jsonl   le decisioni prese quando un alt è scattato
  storico-suoni.json   esiti dei singoli effetti
  progetti.json        apertura, alt scattati, chiusura e conteggi per progetto
"""
from __future__ import annotations

import json
import os
from collections import Counter, defaultdict
from pathlib import Path

from . import core


def cartella() -> Path:
    return Path(os.environ.get("AUDIOSYS_APPRENDIMENTO", core.ROOT / "apprendimento"))


def categorie() -> dict:
    return core.read_json(core.CONFIG / "categorie-errori.json")


def _leggi(nome, vuoto):
    p = cartella() / nome
    return core.read_json(p) if p.exists() else vuoto


def _righe(nome) -> list[dict]:
    p = cartella() / nome
    if not p.exists():
        return []
    return [json.loads(r) for r in p.read_text(encoding="utf-8").splitlines() if r.strip()]


def _aggiungi(nome, voce: dict) -> None:
    p = cartella() / nome
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "a", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(voce, ensure_ascii=False) + "\n")


def _oggi() -> str:
    return core.now_iso()[:10]


def _sotto(categoria: str, sotto: str) -> dict:
    cat = categorie()["categorie"]
    if categoria not in cat:
        raise ValueError(f"categoria «{categoria}» sconosciuta: {', '.join(cat)}")
    if sotto not in cat[categoria]["sottocategorie"]:
        raise ValueError(f"sottocategoria «{sotto}» sconosciuta per {categoria}: "
                         f"{', '.join(cat[categoria]['sottocategorie'])} (aggiungila in config/categorie-errori.json)")
    return cat[categoria]["sottocategorie"][sotto]


# ------------------------------------------------------------------ errori e alt
def registra_errore(*, progetto: str, categoria: str, sotto: str, descrizione: str, trovato_da: str = "william",
                    causa: str | None = None, correzione: str | None = None, asset: str | None = None,
                    evento: str | None = None, data: str | None = None, crea_alt: bool = False) -> dict:
    _sotto(categoria, sotto)
    errori = _righe("errori.jsonl")
    voce = {"id": f"E{len(errori) + 1:03d}", "data": data or _oggi(), "progetto": progetto, "categoria": categoria,
            "sottocategoria": sotto, "descrizione": descrizione, "trovatoDa": trovato_da, "causa": causa,
            "correzione": correzione, "assetId": asset, "eventType": evento}
    _aggiungi("errori.jsonl", voce)
    if asset and categoria == "suoni":
        esito_suono(asset=asset, esito="bocciato", progetto=progetto, evento=evento, nota=descrizione, data=voce["data"])
    alt = _aggiorna_alt(voce, errori + [voce], crea_alt)
    return {"errore": voce, "alt": alt}


def _aggiorna_alt(voce: dict, errori: list[dict], forza: bool) -> dict | None:
    soglie = categorie()["altSoglie"]
    alts = _leggi("alt.json", [])
    chiave = (voce["categoria"], voce["sottocategoria"])
    esistente = next((a for a in alts if (a["categoria"], a["sottocategoria"]) == chiave), None)
    simili = [e for e in errori if (e["categoria"], e["sottocategoria"]) == chiave]
    progetti = {e["progetto"] for e in simili}
    precedente = {"id": voce["id"], "progetto": voce["progetto"], "data": voce["data"], "descrizione": voce["descrizione"],
                  "correzione": voce.get("correzione")}
    if esistente:
        esistente["precedenti"].append(precedente)
        if voce["data"] >= esistente["creato"]:
            esistente["livello"] = min(soglie["livelloMassimo"], esistente["livello"] + 1)
            esistente["nota"] = f"errore ripetuto il {voce['data']} ({voce['progetto']}) nonostante l'alt: livello alzato"
        esistente["aggiornato"] = voce["data"]
        core.write_json(cartella() / "alt.json", alts)
        return esistente
    if not forza and len(progetti) < soglie["progettiPerAlt"]:
        return None
    info = _sotto(*chiave)
    alt = {"id": f"A{len(alts) + 1:02d}", "categoria": chiave[0], "sottocategoria": chiave[1],
           "quandoScatta": info["descrizione"], "domande": info["domande"], "trigger": info.get("trigger"),
           "livello": 1, "creato": voce["data"], "aggiornato": voce["data"],
           "motivoNascita": "richiesto da William" if forza else f"errore in {len(progetti)} progetti: {', '.join(sorted(progetti))}",
           "precedenti": [{"id": e["id"], "progetto": e["progetto"], "data": e["data"], "descrizione": e["descrizione"],
                           "correzione": e.get("correzione")} for e in simili],
           "ragionamenti": {"corretto": 0, "mantenuto": 0}}
    alts.append(alt)
    core.write_json(cartella() / "alt.json", alts)
    return alt


def alt_attivi(categoria: str | None = None) -> list[dict]:
    a = [x for x in _leggi("alt.json", []) if not categoria or x["categoria"] == categoria]
    return sorted(a, key=lambda x: (-x["livello"], x["id"]))


def ragiona(*, progetto: str, alt: str, decisione: str, motivo: str, cue: str | None = None) -> dict:
    """Decisione presa quando un alt è scattato: «corretto» (ho cambiato) o «mantenuto» (vale la scelta, perché)."""
    if decisione not in ("corretto", "mantenuto"):
        raise ValueError("decisione: corretto oppure mantenuto")
    if len(motivo.strip()) < 15:
        raise ValueError("il motivo deve spiegare il ragionamento (almeno una frase)")
    alts = _leggi("alt.json", [])
    a = next((x for x in alts if x["id"] == alt), None)
    if not a:
        raise ValueError(f"alt {alt} inesistente")
    a["ragionamenti"][decisione] += 1
    core.write_json(cartella() / "alt.json", alts)
    voce = {"data": _oggi(), "progetto": progetto, "alt": alt, "cue": cue, "decisione": decisione, "motivo": motivo}
    _aggiungi("ragionamenti.jsonl", voce)
    return voce


# ------------------------------------------------------------------ storico dei suoni
def esito_suono(*, asset: str, esito: str, progetto: str, evento: str | None = None, nota: str | None = None,
                data: str | None = None) -> dict:
    """esito: approvato | bocciato | mai. «bocciato» con un evento esclude il suono da quel tipo di evento;
    «mai» lo esclude ovunque."""
    if esito not in ("approvato", "bocciato", "mai"):
        raise ValueError("esito: approvato, bocciato oppure mai")
    st = _leggi("storico-suoni.json", {})
    s = st.setdefault(asset, {"approvato": 0, "bocciato": 0, "mai": False, "contesti": []})
    if esito == "mai":
        s["mai"] = True
    else:
        s[esito] += 1
    s["contesti"].append({"data": data or _oggi(), "progetto": progetto, "eventType": evento, "esito": esito, "nota": nota})
    core.write_json(cartella() / "storico-suoni.json", st)
    return s


def giudizio_storico(asset: str, evento: str | None = None, storico: dict | None = None) -> tuple[float, str | None, bool]:
    """(variazione di punteggio, motivazione, escluso) per la ricerca e il piano."""
    st = storico if storico is not None else _leggi("storico-suoni.json", {})
    s = st.get(asset)
    if not s:
        return 0.0, None, False
    if s["mai"]:
        return 0.0, "William: mai", True
    if evento and any(c["esito"] == "bocciato" and c["eventType"] == evento for c in s["contesti"]):
        return 0.0, f"bocciato da William su «{evento}»", True
    delta = min(3.0, 1.0 * s["approvato"]) - 2.0 * s["bocciato"]
    motivo = f"storico: approvato {s['approvato']}, bocciato {s['bocciato']}" if delta else None
    return delta, motivo, False


# ------------------------------------------------------------------ alt sul piano dei cue
def alt_scattati(piano: dict, alts: list[dict] | None = None) -> list[dict]:
    """Gli alt con trigger riconoscibile che scattano sul piano: ciascuno va ragionato prima del mix."""
    from . import politica, registry
    alts = alts if alts is not None else alt_attivi("suoni")
    sfx = [c for c in piano.get("cues", []) if c.get("audioRole") == "sfx"]
    out = []
    for a in alts:
        tr = a.get("trigger") or {}
        tipo, colpiti = tr.get("tipo"), []
        if tipo == "sopraVoce":
            colpiti = [c["cueId"] for c in sfx if c.get("overSpeech") and c.get("gainDb", -99) > tr["gainMinDb"]]
        elif tipo == "densita":
            for c in sfx:
                vicini = [d for d in sfx if abs(d["timeSeconds"] - c["timeSeconds"]) <= 5]
                if len(vicini) > tr["perDieciSecondi"]:
                    colpiti.append(c["cueId"])
        elif tipo == "speciale":
            pol = politica.politica()
            for c in sfx:
                try:
                    if politica.tipo_speciale(registry.get(c["assetId"]), pol):
                        colpiti.append(c["cueId"])
                except FileNotFoundError:
                    pass
        elif tipo == "evento":
            colpiti = [c["cueId"] for c in sfx if c.get("eventType") in tr.get("eventi", [])]
        if colpiti:
            out.append({"alt": a["id"], "livello": a["livello"], "sottocategoria": a["sottocategoria"],
                        "cue": colpiti, "domande": a["domande"],
                        "ultimoPrecedente": a["precedenti"][-1]["descrizione"] if a["precedenti"] else None})
    return out


# ------------------------------------------------------------------ inizio e fine progetto
def lezioni(progetto: str | None = None, categoria: str | None = None) -> dict:
    """Da leggere PRIMA di lavorare sull'audio di un progetto: regole ferree, alt, errori recenti, suoni esclusi."""
    errori = _righe("errori.jsonl")
    recenti = defaultdict(list)
    for e in reversed(errori):
        if (not categoria or e["categoria"] == categoria) and len(recenti[e["categoria"]]) < 8:
            recenti[e["categoria"]].append(f"{e['data']} {e['progetto']} [{e['sottocategoria']}] {e['descrizione']}"
                                           + (f" → {e['correzione']}" if e.get("correzione") else ""))
    st = _leggi("storico-suoni.json", {})
    if progetto:
        prog = _leggi("progetti.json", {})
        prog.setdefault(progetto, {"aperto": _oggi(), "altScattati": [], "chiuso": None})
        core.write_json(cartella() / "progetti.json", prog)
    return {
        "regoleFerree": categorie()["regoleFerree"],
        "alt": [{"id": a["id"], "livello": a["livello"], "categoria": a["categoria"], "sottocategoria": a["sottocategoria"],
                 "quandoScatta": a["quandoScatta"], "domande": a["domande"],
                 "precedenti": [f"{p['data']} {p['progetto']}: {p['descrizione']}" for p in a["precedenti"][-3:]]}
                for a in alt_attivi(categoria)],
        "erroriRecenti": dict(recenti),
        "suoniMai": sorted(k for k, v in st.items() if v["mai"]),
        "suoniBocciati": {k: [c["eventType"] for c in v["contesti"] if c["esito"] == "bocciato"]
                          for k, v in st.items() if v["bocciato"]},
    }


def segna_alt_scattati(progetto: str, scattati: list[dict]) -> None:
    prog = _leggi("progetti.json", {})
    p = prog.setdefault(progetto, {"aperto": _oggi(), "altScattati": [], "chiuso": None})
    for s in scattati:
        p["altScattati"].append({"data": _oggi(), "alt": s["alt"], "cue": s["cue"]})
    core.write_json(cartella() / "progetti.json", prog)


def chiudi_progetto(progetto: str, nota: str | None = None) -> dict:
    """Riepilogo di fine progetto: errori per categoria, alt scattati e ragionati, confronto con i progetti precedenti."""
    errori = _righe("errori.jsonl")
    miei = [e for e in errori if e["progetto"] == progetto]
    ragionati = {r["alt"] for r in _righe("ragionamenti.jsonl") if r["progetto"] == progetto}
    prog = _leggi("progetti.json", {})
    p = prog.setdefault(progetto, {"aperto": None, "altScattati": [], "chiuso": None})
    senza = sorted({s["alt"] for s in p["altScattati"]} - ragionati)
    conteggio = Counter(e["categoria"] for e in miei)
    p.update({"chiuso": _oggi(), "nota": nota, "errori": dict(conteggio),
              "sottocategorie": dict(Counter(f"{e['categoria']}/{e['sottocategoria']}" for e in miei)),
              "altSenzaRagionamento": senza})
    core.write_json(cartella() / "progetti.json", prog)
    altri = [v for k, v in prog.items() if k != progetto and v.get("chiuso")]
    media = {c: round(sum(v.get("errori", {}).get(c, 0) for v in altri) / len(altri), 1) for c in ("voce", "suoni")} if altri else None
    return {"progetto": progetto, "errori": dict(conteggio), "dettaglio": p["sottocategorie"],
            "altScattati": sorted({s["alt"] for s in p["altScattati"]}), "altSenzaRagionamento": senza,
            "mediaProgettiPrecedenti": media}


def andamento() -> list[dict]:
    """Errori per progetto nel tempo (per vedere se calano)."""
    per = defaultdict(Counter)
    prima = {}
    for e in _righe("errori.jsonl"):
        per[e["progetto"]][e["categoria"]] += 1
        prima[e["progetto"]] = min(prima.get(e["progetto"], e["data"]), e["data"])
    return [{"progetto": k, "dal": prima[k], "voce": v["voce"], "suoni": v["suoni"]}
            for k, v in sorted(per.items(), key=lambda kv: prima[kv[0]])]
