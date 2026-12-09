"""Dove cambia il brano e quale brano va in ogni parte (PIANO-MUSICA.md punto 4, 08/12/2026).

Criterio di William: la musica cambia quando il copione cambia argomento, per riprendere l'attenzione.
Limiti: non troppi cambi (parti di almeno 15 s), il cambio cade tra due frasi, i brani restano della stessa
famiglia (stesso riferimento) ma con un'energia diversa.

1. dividi(): ogni confine tra due frasi riceve un punteggio = cambio di argomento (distanza semantica fra le
   frasi prima e dopo, modello multilingue) + pausa (le pause volute: la voce montata ha pause corte) +
   ripartenza della voce (energia e intonazione salgono) + frase gancio («Ma», «Ecco», «Facci caso», domande).
   Si tengono i migliori sopra sogliaCambio che rispettano i limiti.
2. scegli_brani(): per ogni parte il brano più simile al riferimento del video con un tratto che copre la parte
   senza loop, diverso dal precedente, con l'energia nel verso giusto, il crescendo sul climax, lo storico dei
   giudizi di William e una penalità se usato negli ultimi video.
3. passaggi: il brano nuovo entra sul suo primo battito, il vecchio sfuma (o si ferma secco nelle pause lunghe).

Regole in config/parti-musica.json (AUDIOSYS_PARTI per i test), corrette da apprendimento.correggi_regola.
"""
from __future__ import annotations

import os
import re
import zlib
from pathlib import Path

import numpy as np

from . import core, momenti, registry, somiglianza

MODELLO_FRASI = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
_cache: dict = {}


# ---------------------------------------------------------------- regole
def percorso_regole() -> Path:
    return Path(os.environ.get("AUDIOSYS_PARTI", core.CONFIG / "parti-musica.json"))


def regole_doc() -> dict:
    return core.read_json(percorso_regole())


def valori(doc: dict | None = None) -> dict:
    doc = doc or regole_doc()
    return {k: float(v["valore"]) for k, v in doc["regole"].items()}


# ---------------------------------------------------------------- testo
def _parole_testo(t: str) -> list[str]:
    return re.findall(r"[a-zàèéìòù0-9']+", t.lower())


def emb_frasi(testi: list[str]) -> np.ndarray:
    if os.environ.get("AUDIOSYS_EMBEDDER") == "stub":      # test: sacchetto di parole con hash
        out = np.zeros((len(testi), 256), np.float32)
        for i, t in enumerate(testi):
            for w in _parole_testo(t):
                out[i, zlib.crc32(w.encode()) % 256] += 1
        return out / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9)
    import torch
    from transformers import AutoModel, AutoTokenizer
    if "frasi" not in _cache:
        _cache["frasi"] = (AutoTokenizer.from_pretrained(MODELLO_FRASI), AutoModel.from_pretrained(MODELLO_FRASI).eval())
    tok, mod = _cache["frasi"]
    b = tok(testi, padding=True, truncation=True, return_tensors="pt")
    with torch.no_grad():
        o = mod(**b).last_hidden_state
    e = (o * b["attention_mask"][..., None]).sum(1) / b["attention_mask"].sum(1, keepdim=True)
    return torch.nn.functional.normalize(e, dim=1).numpy()


def gancio(testo: str, ganci: list[str]) -> bool:
    t = " ".join(_parole_testo(testo))
    return any(t == g or t.startswith(g + " ") for g in ganci)


def _z(a: np.ndarray) -> np.ndarray:
    s = a.std()
    return (a - a.mean()) / s if s > 1e-6 else np.zeros_like(a)


# ---------------------------------------------------------------- 1. dove cambia
def punteggi(fr: list[dict], doc: dict) -> list[dict]:
    """Un candidato per ogni confine tra frasi (prima della frase i), con le sue componenti."""
    if len(fr) < 2:
        return []
    p, w = doc["pesi"], float(doc["pesi"]["finestraS"])
    e = emb_frasi([f["testo"] for f in fr])
    dur = np.array([max(f["b"] - f["a"], 0.1) for f in fr])[:, None]
    sem = []
    for i in range(1, len(fr)):
        # argomento = media pesata per durata delle frasi negli w secondi prima e dopo (le caption corte sono rumorose)
        t = fr[i]["a"]
        A = [j for j in range(i) if fr[j]["b"] >= t - w] or [i - 1]
        B = [j for j in range(i, len(fr)) if fr[j]["a"] < t + w] or [i]
        a, b = (e[A] * dur[A]).sum(0), (e[B] * dur[B]).sum(0)
        sem.append(1 - float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9)))
    zs = _z(np.array(sem))
    out = []
    for i in range(1, len(fr)):
        pausa = fr[i]["a"] - fr[i - 1]["b"]
        rip = np.clip(((fr[i].get("zEnergia") or 0) - (fr[i - 1].get("zEnergia") or 0)
                       + (fr[i].get("zIntonazione") or 0) - (fr[i - 1].get("zIntonazione") or 0)) / 2, -1.5, 1.5)
        g = gancio(fr[i]["testo"], doc["ganci"]) or fr[i - 1]["testo"].rstrip().endswith("?")
        c = {"pausa": round(pausa, 3), "semantica": round(sem[i - 1], 4), "zSemantica": round(float(zs[i - 1]), 3),
             "ripartenza": round(float(rip), 3), "gancio": bool(g)}
        c["punteggio"] = round(p["semantica"] * c["zSemantica"] + p["pausa"] * min(max(pausa - 0.2, 0) / 0.8, 1.5)
                               + p["ripartenza"] * c["ripartenza"] + p["gancio"] * g, 3)
        out.append({"t": round(fr[i]["a"], 3), "fineFrasePrima": round(fr[i - 1]["b"], 3), "testo": fr[i]["testo"][:80], **c})
    return out


def _ammesso(t: float, scelti: list[dict], durata: float, r: dict, momenti_) -> bool:
    if t < r["parteMinS"] or t > durata - max(r["fineLiberaS"], r["parteMinS"]):
        return False
    if any(abs(t - s["t"]) < r["parteMinS"] for s in scelti):
        return False
    # vicino a una spinta: solo se coincide con il suo inizio (il brano nuovo fa da spinta)
    return not any(abs(t - m["a"]) > 0.15 and m["a"] - r["distanzaMomentiS"] < t < m["b"] + r["distanzaMomentiS"]
                   for m in momenti_)


def scegli_cambi(cand: list[dict], durata: float, r: dict, momenti_: list[dict] = ()) -> list[dict]:
    n_max = int(min(r["partiMassime"], max(1, round(durata / r["secondiPerParte"]))))
    scelti: list[dict] = []
    # 1) i veri cambi di argomento, dal più forte
    for c in sorted(cand, key=lambda c: -c["punteggio"]):
        if len(scelti) + 1 >= n_max or c["punteggio"] < r["sogliaCambio"]:
            break
        if _ammesso(c["t"], scelti, durata, r, momenti_):
            scelti.append({**c, "motivo": "cambio di argomento"})
    # 2) parti troppo lunghe: si spezzano nel punto migliore al loro interno, anche sotto soglia
    while len(scelti) + 1 < n_max:
        bordi = [0.0] + sorted(s["t"] for s in scelti) + [durata]
        lunghe = [(b - a, a, b) for a, b in zip(bordi, bordi[1:]) if b - a > r["parteMaxS"]]
        if not lunghe:
            break
        _, a, b = max(lunghe)
        dentro = [c for c in cand if a < c["t"] < b and _ammesso(c["t"], scelti, durata, r, momenti_)]
        if not dentro:
            break
        # punto migliore, preferendo quelli che lasciano due metà sotto parteMaxS (a parità: il centro)
        def valore(c):
            corte = max(c["t"] - a, b - c["t"]) <= r["parteMaxS"]
            return c["punteggio"] + (1.0 if corte else 0.0) - abs((c["t"] - a) / (b - a) - 0.5)
        scelti.append({**max(dentro, key=valore), "motivo": f"parte di {b - a:.0f} s troppo lunga"})
    return sorted(scelti, key=lambda c: c["t"])


def dividi(fr: list[dict], durata: float, momenti_: list[dict] = (), doc: dict | None = None) -> dict:
    doc = doc or regole_doc()
    r = valori(doc)
    cand = punteggi(fr, doc)
    cambi = scegli_cambi(cand, durata, r, list(momenti_))
    bordi = [0.0] + [c["t"] for c in cambi] + [durata]
    parti = []
    for i in range(len(bordi) - 1):
        a, b = bordi[i], bordi[i + 1]
        dentro = [m for m in momenti_ if a <= m["a"] < b]
        frs = [f for f in fr if a <= f["a"] < b]
        parti.append({"n": i + 1, "a": round(a, 3), "b": round(b, 3), "durata": round(b - a, 3),
                      "spinte": len(dentro), "climax": next((round(m["a"] - a, 3) for m in dentro if m.get("tipo") == "climax"), None),
                      "energiaMedia": round(float(np.mean([f.get("zEnergia") or 0 for f in frs])), 3) if frs else 0.0,
                      "inizio": frs[0]["testo"][:60] if frs else "",
                      "cambio": cambi[i - 1] if i else None})
    return {"regole": r, "candidati": cand, "cambi": cambi, "parti": parti}


# ---------------------------------------------------------------- 2. quale brano
SR_E = 8000


def inviluppo(card: dict, archive=None) -> np.ndarray:
    """RMS in dB ogni 0,5 s del brano (cache accanto alle impronte)."""
    f = somiglianza._dir(archive) / f"{card['file']['sha256']}-rms.npy"
    if f.exists():
        return np.load(f)
    y = core.decode(registry.store_path(card, archive), SR_E, mono=True).astype(np.float32)
    h = SR_E // 2
    n = max(1, y.size // h)
    env = np.array([20 * np.log10(np.sqrt(np.mean(y[i * h:(i + 1) * h] ** 2)) + 1e-9) for i in range(n)], np.float32)
    np.save(f, env)
    return env


def _db(env: np.ndarray, a: float, b: float) -> float:
    s = env[int(a * 2):max(int(b * 2), int(a * 2) + 1)]
    return float(10 * np.log10(np.mean(10 ** (s / 10)) + 1e-12)) if s.size else -90.0


def usati_di_recente(progetto: str | None, n: int, archive=None) -> set[str]:
    usi = sorted(((u["at"], u["production"], c["assetId"]) for c in somiglianza.brani(archive) for u in c.get("usage", [])
                  if u["production"] != progetto), reverse=True)
    progetti = []
    for _, p, _ in usi:
        if p not in progetti:
            progetti.append(p)
    recenti = set(progetti[:n])
    return {a for _, p, a in usi if p in recenti}


def scegli_brani(parti: list[dict], riferimento: str, progetto: str | None = None, archive=None,
                 doc: dict | None = None, n: int = 3) -> list[dict]:
    from . import apprendimento
    doc = doc or regole_doc()
    s = doc["scelta"]
    rif = somiglianza.trova_brano(riferimento, archive)
    rif_imp = somiglianza.impronta(rif, archive) if rif else somiglianza.impronta_file(Path(riferimento))
    rif_v = np.vstack([rif_imp["media"][None], rif_imp["finestre"]])
    storico = apprendimento._leggi("storico-suoni.json", {})
    recenti = usati_di_recente(progetto, int(s["progettiRecenti"]), archive)
    cards = [c for c in somiglianza.brani(archive) if not apprendimento.giudizio_storico(c["assetId"], None, storico)[2]]
    dati = {c["assetId"]: (c, somiglianza.impronta(c, archive)) for c in cards}
    usati, prec, out = set(), None, []
    for p in parti:
        verso = 0
        if prec is not None:
            pp = parti[p["n"] - 2]
            if p["climax"] is not None or p["spinte"] > pp["spinte"] or p["energiaMedia"] > pp["energiaMedia"] + 0.3:
                verso = 1
            elif p["spinte"] < pp["spinte"] and p["energiaMedia"] < pp["energiaMedia"] - 0.3:
                verso = -1
        classifica = []
        for aid, (c, imp) in dati.items():
            if aid in usati:
                continue
            dur = (c.get("file") or {}).get("durationSeconds") or 0
            ok = imp["tempi"] + p["durata"] <= dur + 0.01
            if not ok.any():
                continue                                    # il brano è più corto della parte: niente loop
            sim = (rif_v @ imp["finestre"].T).max(axis=0)
            if prec is not None:
                vicino = prec["vett"] @ imp["finestre"].T
                ok &= vicino < s["simMaxPrecedente"]
                if not ok.any():
                    continue
            env = inviluppo(c, archive)
            best = None
            for i in np.flatnonzero(ok):
                t = float(imp["tempi"][i])
                livello = _db(env, t, t + p["durata"])
                punti, motivi = float(sim[i]), [f"somiglianza {sim[i]:.3f}"]
                if verso and prec is not None:
                    d = livello - prec["livello"]
                    if d * verso >= 1.0:
                        punti += s["pesoEnergia"]
                        motivi.append(f"energia {'su' if verso > 0 else 'giù'} ({d:+.1f} dB)")
                attacco = _db(env, t, t + 2) - livello
                if attacco < -10:
                    punti -= s["pesoCrescendo"]
                    motivi.append(f"entra quasi muto ({attacco:.0f} dB)")
                if p["climax"] is not None and p["climax"] >= 2:
                    cc = t + p["climax"]
                    cresc = _db(env, cc, cc + 4) - _db(env, max(t, cc - 8), cc)
                    if cresc > 1.0:
                        punti += s["pesoCrescendo"] * min(cresc / 4, 1.5)
                        motivi.append(f"crescendo sul climax (+{cresc:.1f} dB)")
                if best is None or punti > best[0]:
                    best = (punti, t, livello, motivi, i)
            delta, mot, _ = apprendimento.giudizio_storico(aid, None, storico)
            punti, t, livello, motivi, i = best
            punti += s["pesoStorico"] * delta
            if mot:
                motivi.append(mot)
            if aid in recenti:
                punti -= s["penalitaRecente"]
                motivi.append("usato di recente")
            classifica.append({"assetId": aid, "titolo": c.get("title"), "punteggio": round(punti, 4), "tratto": t,
                               "livelloDb": round(livello, 2), "motivi": motivi, "_vett": imp["finestre"][i]})
        classifica.sort(key=lambda x: -x["punteggio"])
        top = classifica[:n]
        if top:
            usati.add(top[0]["assetId"])
            prec = {"vett": top[0]["_vett"], "livello": top[0]["livelloDb"]}
        for x in top:
            x.pop("_vett", None)
        out.append({**{k: p[k] for k in ("n", "a", "b", "durata")}, "verso": verso, "brani": top})
    return out


# ---------------------------------------------------------------- 3. passaggi
def primo_battito(card: dict, t: float, archive=None) -> float:
    """Il primo battito del brano a partire da t (entro 4 s); t se non se ne trovano."""
    import librosa
    y = core.decode(registry.store_path(card, archive), 22050, mono=True).astype(np.float32)
    seg = y[int(t * 22050): int((t + 8) * 22050)]
    if seg.size < 22050:
        return t
    _, beats = librosa.beat.beat_track(y=seg, sr=22050, units="time")
    beats = [b for b in beats if b <= 4.0]
    return round(t + float(beats[0]), 3) if beats else t


def clip(scelte: list[dict], parti: list[dict], doc: dict | None = None, archive=None) -> list[dict]:
    """Clip della corsia musica: inizio nel video, punto del brano, durata, dissolvenza d'uscita."""
    doc = doc or regole_doc()
    r, s = valori(doc), doc["scelta"]
    out = []
    for sc, p in zip(scelte, parti):
        if not sc["brani"]:
            continue
        b = sc["brani"][0]
        card = registry.get(b["assetId"], archive)
        media = primo_battito(card, b["tratto"], archive)
        nxt = parti[p["n"]] if p["n"] < len(parti) else None
        secco = bool(nxt and nxt["cambio"] and nxt["cambio"]["pausa"] >= r["pausaSeccaS"])
        fine = (nxt["cambio"]["fineFrasePrima"] + 0.15) if secco else p["b"]
        out.append({"parte": p["n"], "assetId": b["assetId"], "titolo": b["titolo"], "file": str(registry.store_path(card, archive)),
                    "inizio": p["a"], "mediaStart": media, "durata": round(fine - p["a"], 3),
                    "fadeOut": 0.0 if secco or not nxt else s["dissolvenzaS"], "uscita": "secca" if secco else "dissolvenza"})
    return out
