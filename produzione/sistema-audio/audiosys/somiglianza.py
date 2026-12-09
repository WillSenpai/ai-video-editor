"""Somiglianza musicale con CLAP (fase 1 di PIANO-MUSICA.md, 08/12/2026).

Per ogni brano (scheda di tipo music) si calcola una volta l'«impronta»: vettori CLAP su finestre
di 10 s ogni 5 s, più la media. Le impronte stanno in archivio/impronte/<sha256>.npz.

- simili(rif): ordina i brani del catalogo per somiglianza al riferimento. Il punteggio è la
  finestra del candidato più vicina al riferimento: si usa un tratto del brano, non tutto il brano.
- cerca_testo(frase): ricerca a parole. CLAP è addestrato in inglese: le parole italiane più comuni
  sulla musica vengono tradotte (DIZIONARIO), le altre passano invariate.

Modello: laion/clap-htsat-unfused (~600 MB, scaricato al primo uso nella cache di Hugging Face);
laion/larger_clap_music è rotto con transformers 5.23 (testo collassato). Variabile AUDIOSYS_CLAP_MODEL.
Gira su CPU. AUDIOSYS_EMBEDDER=stub usa un'impronta finta deterministica (test, niente download).
"""
from __future__ import annotations

import hashlib
import os
import re

import numpy as np

from . import core, registry

# laion/larger_clap_music con transformers 5.23 dà vettori di testo tutti uguali (verificato l'08/12/2026):
# si usa il modello generale, che ha testo e audio allineati. Si può cambiare con AUDIOSYS_CLAP_MODEL.
MODELLO = os.environ.get("AUDIOSYS_CLAP_MODEL", "laion/clap-htsat-unfused")
VERSIONE = "clap-v1:" + MODELLO
SR_CLAP = 48000
FINESTRA, PASSO, MAX_FINESTRE = 10.0, 5.0, 60

DIZIONARIO = {
    "cupo": "dark", "cupa": "dark", "scuro": "dark", "oscuro": "dark", "inquietante": "creepy eerie",
    "spettrale": "spooky", "pauroso": "scary", "curioso": "curious playful", "curiosa": "curious playful",
    "misterioso": "mysterious", "mistero": "mystery", "giocoso": "playful", "allegro": "happy upbeat",
    "triste": "sad", "malinconico": "melancholic", "teso": "tense", "tesa": "tense", "tensione": "tension suspense",
    "epico": "epic", "calmo": "calm", "rilassato": "relaxed chill", "energico": "energetic", "veloce": "fast",
    "lento": "slow", "circo": "circus", "pagliaccio": "clown", "orchestra": "orchestra", "orchestrale": "orchestral",
    "archi": "strings", "fiati": "brass", "ottoni": "brass", "pianoforte": "piano", "chitarra": "guitar",
    "tamburi": "drums", "batteria": "drums", "elettronica": "electronic", "elettronico": "electronic",
    "indagine": "investigation detective", "investigativo": "detective", "rivelazione": "revelation climax",
    "trappola": "trap sneaky", "furbo": "sneaky", "ironico": "ironic quirky", "comico": "comedic funny",
    "cinematografico": "cinematic", "carillon": "music box", "pizzicato": "pizzicato", "valzer": "waltz",
    "senza voce": "instrumental", "strumentale": "instrumental", "halloween": "halloween",
}


# ---------------------------------------------------------------- modello
_cache: dict = {}


def _stub() -> bool:
    return os.environ.get("AUDIOSYS_EMBEDDER") == "stub"


def _clap():
    if "m" not in _cache:
        import torch
        from transformers import ClapModel, ClapProcessor
        torch.set_num_threads(max(1, (os.cpu_count() or 4) - 1))
        _cache["m"] = ClapModel.from_pretrained(MODELLO).eval()
        _cache["p"] = ClapProcessor.from_pretrained(MODELLO)
    return _cache["m"], _cache["p"]


def _norm(v: np.ndarray) -> np.ndarray:
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


def _stub_audio(finestre: list[np.ndarray]) -> np.ndarray:
    """Impronta finta: energia in 32 bande di frequenza (deterministica, senza modello)."""
    out = []
    for w in finestre:
        spec = np.abs(np.fft.rfft(w[: 1 << 15] if w.size >= 1 << 15 else np.pad(w, (0, (1 << 15) - w.size))))
        bande = np.array_split(spec, 32)
        out.append(np.log1p(np.array([b.mean() for b in bande])))
    return _norm(np.array(out, dtype=np.float32))


def _stub_testo(frasi: list[str]) -> np.ndarray:
    out = []
    for f in frasi:
        h = hashlib.sha256(f.encode()).digest()
        out.append(np.frombuffer(h, dtype=np.uint8)[:32].astype(np.float32))
    return _norm(np.array(out))


def emb_audio(finestre: list[np.ndarray]) -> np.ndarray:
    if _stub():
        return _stub_audio(finestre)
    import torch
    m, p = _clap()
    vett = []
    for i in range(0, len(finestre), 8):
        inp = p(audio=finestre[i:i + 8], sampling_rate=SR_CLAP, return_tensors="pt")
        with torch.inference_mode():
            o = m.get_audio_features(**inp, return_dict=True)
        vett.append(o.pooler_output.cpu().numpy())
    return _norm(np.concatenate(vett).astype(np.float32))


def emb_testo(frasi: list[str]) -> np.ndarray:
    if _stub():
        return _stub_testo(frasi)
    import torch
    m, p = _clap()
    inp = p(text=frasi, return_tensors="pt", padding=True)
    with torch.inference_mode():
        o = m.get_text_features(**inp, return_dict=True)
    return _norm(o.pooler_output.cpu().numpy().astype(np.float32))


# ---------------------------------------------------------------- impronte
def _dir(archive=None):
    d = registry.paths(archive)["root"] / "impronte"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _versione() -> str:
    return "stub-v1" if _stub() else VERSIONE


def finestre_di(path) -> tuple[list[np.ndarray], list[float]]:
    y = core.decode(path, SR_CLAP, mono=True)
    n, h = int(FINESTRA * SR_CLAP), int(PASSO * SR_CLAP)
    if y.size <= n:
        return [y], [0.0]
    inizi = list(range(0, y.size - n + 1, h))
    if len(inizi) > MAX_FINESTRE:  # brani lunghi: finestre distribuite su tutto il brano
        inizi = [int(x) for x in np.linspace(0, y.size - n, MAX_FINESTRE)]
    return [y[s:s + n] for s in inizi], [round(s / SR_CLAP, 2) for s in inizi]


def impronta_file(path) -> dict:
    fin, tempi = finestre_di(path)
    v = emb_audio(fin)
    return {"finestre": v, "tempi": np.array(tempi, dtype=np.float32), "media": _norm(v.mean(axis=0))}


def impronta(card: dict, archive=None, forza: bool = False) -> dict:
    f = _dir(archive) / f"{card['file']['sha256']}.npz"
    if f.exists() and not forza:
        z = np.load(f, allow_pickle=False)
        if str(z["versione"]) == _versione():
            return {k: z[k] for k in ("finestre", "tempi", "media")}
    imp = impronta_file(registry.store_path(card, archive))
    np.savez(f, versione=_versione(), **imp)
    return imp


def brani(archive=None) -> list[dict]:
    return [c for c in registry.all_cards(archive) if c.get("type") == "music"]


def analizza_tutti(archive=None, forza: bool = False) -> list[str]:
    fatti = []
    for c in brani(archive):
        impronta(c, archive, forza)
        fatti.append(c["assetId"])
    return fatti


# ---------------------------------------------------------------- ricerca
def _classifica(rif_vett: np.ndarray, archive=None, escludi: str | None = None, n: int = 10) -> list[dict]:
    """rif_vett: (k, d) vettori di riferimento. Punteggio = finestra del candidato più vicina."""
    from . import apprendimento
    storico = apprendimento._leggi("storico-suoni.json", {})
    out = []
    for c in brani(archive):
        if c["assetId"] == escludi:
            continue
        delta, motivo, escluso = apprendimento.giudizio_storico(c["assetId"], None, storico)
        if escluso:
            continue
        imp = impronta(c, archive)
        sim = rif_vett @ imp["finestre"].T          # (k, finestre)
        per_fin = sim.max(axis=0)
        i = int(per_fin.argmax())
        out.append({"assetId": c["assetId"], "titolo": c.get("title"), "creatore": (c.get("source") or {}).get("creator"),
                    "punteggio": round(float(per_fin[i]) + 0.02 * delta, 4), "storico": motivo,
                    "mediaBrano": round(float((rif_vett @ imp["media"]).max()), 4),
                    "tratto": float(imp["tempi"][i]), "durata": (c.get("file") or {}).get("durationSeconds")})
    out.sort(key=lambda r: -r["punteggio"])
    return out[:n]


def trova_brano(rif: str, archive=None) -> dict | None:
    """Riferimento per assetId esatto, oppure per parola contenuta nel titolo (una sola corrispondenza)."""
    tutti = brani(archive)
    for c in tutti:
        if c["assetId"] == rif:
            return c
    trovati = [c for c in tutti if rif.lower() in (c.get("title") or "").lower()]
    return trovati[0] if len(trovati) == 1 else None


def simili(rif: str, archive=None, n: int = 10, da: float | None = None, a: float | None = None) -> dict:
    """rif: assetId, parte del titolo o percorso di un file audio. da/a: usa solo quel tratto del riferimento."""
    from pathlib import Path
    card = trova_brano(rif, archive)
    if card:
        imp = impronta(card, archive)
        escludi, nome = None, card["assetId"]
    elif Path(rif).exists():
        imp, escludi, nome = impronta_file(Path(rif)), None, rif
    else:
        raise ValueError(f"riferimento non trovato nel catalogo né come file: {rif}")
    vett = imp["finestre"]
    if da is not None or a is not None:
        t = imp["tempi"]
        sel = (t >= (da or 0) - 0.01) & (t + FINESTRA <= (a if a is not None else 1e9) + 0.01)
        vett = vett[sel] if sel.any() else vett
    rif_vett = np.vstack([_norm(vett.mean(axis=0))[None], vett]) if len(vett) > 1 else vett
    return {"riferimento": nome, "risultati": _classifica(rif_vett, archive, escludi, n)}


def traduci(frase: str) -> str:
    s = frase.lower()
    for it, en in sorted(DIZIONARIO.items(), key=lambda kv: -len(kv[0])):
        s = re.sub(rf"\b{re.escape(it)}\b", en, s)
    return s


def cerca_testo(frase: str, archive=None, n: int = 10) -> dict:
    en = traduci(frase)
    vett = emb_testo([en, f"{en} music"])
    return {"query": frase, "inglese": en, "risultati": _classifica(vett, archive, None, n)}
