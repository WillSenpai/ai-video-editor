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
                    evento: str | None = None, data: str | None = None, crea_alt: bool = False,
                    contesto: dict | None = None) -> dict:
    """contesto (musica): zEnergia, zIntonazione, deltaDb... servono a correggere da sole le regole."""
    _sotto(categoria, sotto)
    errori = _righe("errori.jsonl")
    voce = {"id": f"E{len(errori) + 1:03d}", "data": data or _oggi(), "progetto": progetto, "categoria": categoria,
            "sottocategoria": sotto, "descrizione": descrizione, "trovatoDa": trovato_da, "causa": causa,
            "correzione": correzione, "assetId": asset, "eventType": evento, "contesto": contesto}
    _aggiungi("errori.jsonl", voce)
    regole = correggi_da_errore(voce) if categoria == "musica" else []
    if asset and categoria in ("suoni", "musica"):
        esito_suono(asset=asset, esito="bocciato", progetto=progetto, evento=evento, nota=descrizione, data=voce["data"])
    alt = _aggiorna_alt(voce, errori + [voce], crea_alt)
    return {"errore": voce, "alt": alt, **({"regoleCorrette": regole} if categoria == "musica" else {})}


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
    elif not (evento or "").startswith("tavolozza:"):
        s[esito] += 1          # i voti della tavolozza valgono solo nel loro tono e ruolo (vedi tavolozza.giudizio)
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
                if c.get("gancio"):   # nella zona gancio la densità alta è voluta
                    continue
                vicini = [d for d in sfx if abs(d["timeSeconds"] - c["timeSeconds"]) <= 5 and not d.get("gancio")]
                if len(vicini) > tr["perDieciSecondi"]:
                    colpiti.append(c["cueId"])
        elif tipo == "gancio":
            primi = [c for c in sfx if c["timeSeconds"] < tr.get("secondi", 4)]
            if len(primi) < tr.get("minimo", 6) or not any(c["timeSeconds"] < 0.1 for c in primi):
                colpiti = [c["cueId"] for c in primi] or ["(nessun effetto nei primi secondi)"]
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
    media = {c: round(sum(v.get("errori", {}).get(c, 0) for v in altri) / len(altri), 1)
             for c in ("voce", "suoni", "musica")} if altri else None
    from . import momenti, parti
    cambiate = [h for m in (momenti, parti) for h in m.regole_doc().get("storico", []) if h.get("progetto") == progetto]
    return {"progetto": progetto, "errori": dict(conteggio), "dettaglio": p["sottocategorie"],
            "altScattati": sorted({s["alt"] for s in p["altScattati"]}), "altSenzaRagionamento": senza,
            "mediaProgettiPrecedenti": media,
            "regoleMusicaCambiate": [f"{h['id']} {h['regola']}: {h['da']} → {h['a']} ({h['motivo']})" for h in cambiate]}


def andamento() -> list[dict]:
    """Errori per progetto nel tempo (per vedere se calano)."""
    per = defaultdict(Counter)
    prima = {}
    for e in _righe("errori.jsonl"):
        per[e["progetto"]][e["categoria"]] += 1
        prima[e["progetto"]] = min(prima.get(e["progetto"], e["data"]), e["data"])
    studio = Counter(e["progetto"] for e in _righe("errori.jsonl") if e.get("trovatoDa") == "studio")
    return [{"progetto": k, "dal": prima[k], "voce": v["voce"], "suoni": v["suoni"], "musica": v["musica"],
             "spinteCorretteNelloStudio": studio[k]}
            for k, v in sorted(per.items(), key=lambda kv: prima[kv[0]])]


# ------------------------------------------------------------------ musica: regole che si correggono da sole
PASSO_MAX = 0.10   # al massimo il 10% del valore per regola e per progetto


def _passo(r: dict, base: float) -> float:
    return PASSO_MAX * (abs(base) if abs(base) > 1e-9 else (r["max"] - r["min"]))


def _insieme(nome: str):
    from . import momenti, parti
    return {"momenti": (momenti, "R"), "parti": (parti, "P")}[nome]


def correggi_regola(nome: str, obiettivo: float, *, motivo: str, progetto: str, errore: str | None = None,
                    insieme: str = "momenti") -> dict | None:
    """Sposta la regola verso `obiettivo`: per progetto al massimo il 10% del valore che aveva all'inizio del
    progetto, sempre dentro [min, max]. Scrive lo storico (annullabile).
    insieme: «momenti» (volume dinamico) o «parti» (dove cambia il brano)."""
    mod, pref = _insieme(insieme)
    doc = mod.regole_doc()
    r = doc["regole"][nome]
    storico = doc.setdefault("storico", [])
    attivi = [h for h in storico if h["regola"] == nome and h["progetto"] == progetto and not h.get("annullato")]
    base = attivi[0]["da"] if attivi else r["valore"]
    p = _passo(r, base)
    lo, hi = max(r["min"], base - p), min(r["max"], base + p)
    nuovo = round(min(hi, max(lo, obiettivo)), 3)
    if abs(nuovo - r["valore"]) < 1e-6:
        return None
    voce = {"id": f"{pref}{len(storico) + 1:03d}", "data": _oggi(), "progetto": progetto, "regola": nome,
            "da": r["valore"], "a": nuovo, "obiettivo": round(obiettivo, 3), "motivo": motivo, "errore": errore}
    r["valore"] = nuovo
    storico.append(voce)
    core.write_json(mod.percorso_regole(), doc)
    return voce


def annulla_regola(id_: str) -> dict:
    mod, _ = _insieme("parti" if id_.startswith("P") else "momenti")
    doc = mod.regole_doc()
    h = next((h for h in doc.get("storico", []) if h["id"] == id_), None)
    if not h:
        raise ValueError(f"modifica {id_} non trovata")
    if h.get("annullato"):
        raise ValueError(f"{id_} è già annullata")
    doc["regole"][h["regola"]]["valore"] = h["da"]
    h["annullato"] = _oggi()
    core.write_json(mod.percorso_regole(), doc)
    return h


def correggi_da_errore(e: dict) -> list[dict]:
    """Traduce un errore della categoria musica in correzioni delle regole (config/momenti-musica.json)."""
    from . import momenti
    regola = (_sotto("musica", e["sottocategoria"]).get("regola") or {})
    tipo, c = regola.get("tipo"), e.get("contesto") or {}
    r = momenti.valori()
    out = []
    kw = dict(progetto=e["progetto"], errore=e["id"])
    if tipo == "soglieGiu" and c.get("zEnergia") is not None and c.get("zIntonazione") is not None:
        # la frase avrebbe dovuto essere una spinta: le soglie scendono fino a lei
        for nome, z in (("zEnergia", c["zEnergia"]), ("zIntonazione", c["zIntonazione"])):
            if z < r[nome]:
                out.append(correggi_regola(nome, z - 0.05, motivo=f"spinta mancata ({nome} della frase {z:+.2f})", **kw))
    elif tipo == "soglieSu" and c.get("zEnergia") is not None and c.get("zIntonazione") is not None:
        # basta alzare la soglia che richiede lo spostamento minore per escludere la frase
        nome, z = min((("zEnergia", c["zEnergia"]), ("zIntonazione", c["zIntonazione"])), key=lambda kv: kv[1] - r[kv[0]])
        if z >= r[nome]:
            out.append(correggi_regola(nome, z + 0.05, motivo=f"spinta sbagliata ({nome} della frase {z:+.2f})", **kw))
    elif tipo == "distanza":
        delta = abs(c.get("deltaDb") or 2.0)
        out.append(correggi_regola("distanzaVoceDb", r["distanzaVoceDb"] + regola["verso"] * delta,
                                   motivo=f"{e['sottocategoria']} ({regola['verso'] * delta:+.1f} dB di distanza)", **kw))
    elif tipo in ("cambioGiu", "cambioSu") and c.get("punteggio") is not None:
        from . import parti
        soglia = parti.valori()["sogliaCambio"]
        x, giu = float(c["punteggio"]), tipo == "cambioGiu"
        if (giu and x < soglia) or (not giu and x >= soglia):
            out.append(correggi_regola("sogliaCambio", x - 0.05 if giu else x + 0.05, insieme="parti",
                                       motivo=f"{e['sottocategoria']} (punteggio del punto {x:+.2f})", **kw))
    elif tipo == "partiLunghe":
        from . import parti
        v = parti.valori()["parteMinS"]
        out.append(correggi_regola("parteMinS", v * 1.1, insieme="parti", motivo="troppi cambi", **kw))
    return [o for o in out if o]


def confronta_parti(*, progetto: str, generati: list[dict], studio: list[float], candidati: list[dict] = (),
                    tolleranza: float = 1.0, registra: bool = True) -> list[dict]:
    """Cambi di brano generati (dati/parti-musica.json → candidati scelti) contro gli inizi dei clip di musica che
    William ha lasciato nello Studio. Un cambio tolto è «cambio-sbagliato», uno aggiunto «cambio-mancato»."""
    trovati = []
    for g in generati:
        if not any(abs(g["t"] - t) <= tolleranza for t in studio):
            trovati.append(("cambio-sbagliato", f"cambio tolto nello Studio a {g['t']:.1f} s", {"punteggio": g["punteggio"], "t": g["t"]}))
    for t in studio:
        if t > tolleranza and not any(abs(g["t"] - t) <= tolleranza for g in generati):
            vicino = min(candidati, key=lambda c: abs(c["t"] - t), default=None)
            ctx = {"t": t}
            if vicino and abs(vicino["t"] - t) <= 1.5:
                ctx.update(punteggio=vicino["punteggio"], testo=vicino["testo"])
            trovati.append(("cambio-mancato", f"cambio aggiunto nello Studio a {t:.1f} s", ctx))
    out = []
    for sotto, descr, ctx in trovati:
        out.append(registra_errore(progetto=progetto, categoria="musica", sotto=sotto, descrizione=descr,
                                   trovato_da="studio", contesto=ctx) if registra
                   else {"sottocategoria": sotto, "descrizione": descr, "contesto": ctx})
    return out


def confronta_studio(*, progetto: str, generata: list[dict], modificata: list[dict], frasi: list[dict],
                     momenti_: list[dict], soglia_db: float = 1.5, registra: bool = True) -> list[dict]:
    """Correzioni implicite: confronta la curva generata con quella che William ha lasciato nello Studio
    (data-automation). Le differenze diventano errori della categoria musica, trovati dallo «studio»."""
    from . import momenti
    import numpy as np
    diff = lambda a, b: float(np.mean([momenti.db_a(modificata, t) - momenti.db_a(generata, t)
                                       for t in np.linspace(a, b, 6)]))
    trovati, scelti = [], {round(m["a"], 2) for m in momenti_}
    d_frasi = [(f, diff(f["a"], f["b"])) for f in frasi]
    # spostamento generale sotto la voce: distanza sbagliata
    medio = float(np.median([d for _, d in d_frasi])) if d_frasi else 0.0
    if abs(medio) >= soglia_db:
        trovati.append(("troppo-alta" if medio < 0 else "troppo-bassa",
                        f"nello Studio la musica sotto la voce è stata spostata di {medio:+.1f} dB",
                        {"deltaDb": round(medio, 2)}))
    for f, d in d_frasi:
        d -= medio
        ctx = {"zEnergia": f.get("zEnergia"), "zIntonazione": f.get("zIntonazione"), "a": f["a"], "testo": f["testo"][:80],
               "deltaDb": round(d, 2)}
        if round(f["a"], 2) in scelti and d <= -soglia_db:
            trovati.append(("spinta-sbagliata", f"spinta tolta nello Studio su «{f['testo'][:50]}»", ctx))
        elif round(f["a"], 2) not in scelti and d >= soglia_db:
            trovati.append(("spinta-mancata", f"spinta aggiunta nello Studio su «{f['testo'][:50]}»", ctx))
    out = []
    for sotto, descr, ctx in trovati:
        if registra:
            out.append(registra_errore(progetto=progetto, categoria="musica", sotto=sotto, descrizione=descr,
                                       trovato_da="studio", contesto=ctx))
        else:
            out.append({"sottocategoria": sotto, "descrizione": descr, "contesto": ctx})
    return out
