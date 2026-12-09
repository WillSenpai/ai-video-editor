"""Tavolozza dei suoni di un video (08/12/2026).

Problema (William): i suoni scelti uno per uno «non stanno insieme» e a volte sono «sbagliati». Soluzione: prima
del piano dei cue si sceglie una tavolozza, cioè per ogni ruolo (passaggio, comparsa, accento, impatto, cifra,
attesa, glitch, battuta) 2-3 suoni del pacchetto di William. Il punteggio di ogni suono somma:
  - ruolo:     CLAP sul suono pulito contro la descrizione del ruolo (sui suoni puliti CLAP è affidabile);
  - stile:     CLAP contro lo stile del tono del video (informativo = pulito, cinematografico = scuro, ...);
  - musica:    vicinanza al brano del video, se indicato;
  - coerenza:  vicinanza ai suoni già scelti, così la tavolozza è una famiglia sola;
  - storico:   giudizi di William (approvato su, bocciato giù, «mai» escluso).
Il piano dei cue (timeline.plan con tavolozza) pesca solo da qui: se il ruolo manca, silenzio.
"""
from __future__ import annotations

import os
from pathlib import Path

import numpy as np

from . import core, registry, somiglianza

PRE, POST = 0.12, 1.38
SR = 22050
VERSIONE = "tavolozza-v1"


def config() -> dict:
    return core.read_json(Path(os.environ.get("AUDIOSYS_TAVOLOZZA", core.CONFIG / "tavolozza.json")))


def attacco(y: np.ndarray, sr: int = SR) -> float:
    """Inizio udibile: primo punto oltre il 10% dell'inviluppo massimo (nei primi 4 s)."""
    env = np.sqrt(np.convolve(y[:sr * 4] ** 2, np.ones(512) / 512, "same"))
    return float(np.argmax(env > env.max() * 0.1)) / sr


def _tratto(y: np.ndarray, t: float) -> np.ndarray:
    a, b = int(max(t - PRE, 0) * SR), int((t + POST) * SR)
    seg = y[a:b]
    return np.pad(seg, (0, max(0, int((PRE + POST) * SR) - seg.size)))


def suoni(archive=None) -> list[dict]:
    from . import politica
    pol = politica.politica()
    return [c for c in registry.all_cards(archive) if c.get("type") == "sfx" and not politica.fuori_pacchetto(c, pol)]


def impronte(archive=None, forza: bool = False) -> dict:
    """Vettori CLAP del tratto d'attacco di ogni suono del pacchetto (cache unica, aggiornata se cambia l'elenco)."""
    cards = suoni(archive)
    f = somiglianza._dir(archive) / "sfx-tavolozza.npz"
    ver = VERSIONE + ":" + somiglianza._versione()
    sha = [c["file"]["sha256"] for c in cards]
    vecchi = {}
    if f.exists() and not forza:
        z = np.load(f, allow_pickle=False)
        if str(z["versione"]) == ver:
            vecchi = dict(zip(z["sha"].tolist(), z["vett"]))
    mancano = [c for c in cards if c["file"]["sha256"] not in vecchi]
    if mancano:
        import librosa
        segs = []
        for c in mancano:
            y = core.decode(registry.store_path(c, archive), SR, mono=True).astype(np.float32)
            y = y if y.size else np.zeros(SR // 10, np.float32)
            segs.append(librosa.resample(_tratto(y, attacco(y)), orig_sr=SR, target_sr=somiglianza.SR_CLAP))
        nuovi = np.concatenate([somiglianza.emb_audio(segs[i:i + 32]) for i in range(0, len(segs), 32)])
        vecchi.update(zip([c["file"]["sha256"] for c in mancano], nuovi))
        np.savez(f, versione=ver, sha=np.array(sha), vett=np.stack([vecchi[s] for s in sha]))
    return {"cards": cards, "vett": np.stack([vecchi[s] for s in sha])}


def _z(x: np.ndarray) -> np.ndarray:
    s = x.std()
    return (x - x.mean()) / s if s > 1e-9 else np.zeros_like(x)


def _vett_musica(musica: list[str], archive=None) -> np.ndarray | None:
    vv = []
    for m in musica or []:
        card = somiglianza.trova_brano(m, archive)
        imp = somiglianza.impronta(card, archive) if card else (somiglianza.impronta_file(Path(m)) if Path(m).exists() else None)
        if imp is None:
            raise ValueError(f"brano non trovato: {m}")
        vv.append(imp["media"])
    return somiglianza._norm(np.mean(vv, axis=0)) if vv else None


def crea(tono: str, musica: list[str] | None = None, archive=None, cfg: dict | None = None,
         escludi: tuple = ()) -> dict:
    from . import apprendimento, politica
    cfg = cfg or config()
    pol = politica.politica()
    tono = politica.tono_valido(tono, pol)
    w = cfg["pesi"]
    imp = impronte(archive)
    cards, V = imp["cards"], imp["vett"]
    durate = np.array([c["file"]["durationSeconds"] or 0 for c in cards])
    speciale = np.array([bool(politica.tipo_speciale(c, pol)) for c in cards])
    storico = apprendimento._leggi("storico-suoni.json", {})
    riservati = politica.ruoli_riservati(pol)
    stile_t = somiglianza.emb_testo([cfg["stili"].get(tono, cfg["stili"]["informativo"])])[0]
    z_stile = _z(V @ stile_t)
    mv = _vett_musica(musica, archive)
    z_mus = _z(V @ mv) if mv is not None else np.zeros(len(cards))
    centro = somiglianza._norm(stile_t + (mv if mv is not None else 0))
    ruoli = {k: {**r, **(r.get("perTono") or {}).get(tono, {})} for k, r in cfg["ruoli"].items()
             if not r.get("soloToni") or tono in r["soloToni"]}
    testi = somiglianza.emb_testo([r["testo"] for r in ruoli.values()])
    scelti_tutti: list[int] = []
    out = {}
    for (nome, r), tv in zip(ruoli.items(), testi):
        z_ruolo = _z(V @ tv)
        nomi_l = [((c.get("source") or {}).get("path") or c.get("title") or "").lower() for c in cards]
        nome_ok = np.array([any(p in n for p in r.get("parole", [])) for n in nomi_l])
        lo, hi = r["durata"]
        ok = (durate >= lo) & (durate <= hi) & (speciale == bool(r.get("speciali", False)))
        famiglie = [p for f in cfg.get("famiglieEscluse", []) for p in f["parole"]]
        riservato = riservati.get(nome)
        if riservato:                                      # William: per questo ruolo solo i suoni che ha scelto lui
            ok &= np.array([(c.get("source") or {}).get("pack") == riservato for c in cards]) & nome_ok   # e del ruolo giusto
        else:                                              # i suoni delle fonti scelte valgono solo per i loro ruoli
            ok &= np.array([(c.get("source") or {}).get("pack") not in set(riservati.values()) for c in cards])
        for i, c in enumerate(cards):
            if c["assetId"] in escludi or any(p in nomi_l[i] for p in famiglie):
                ok[i] = False                              # suoni esclusi o famiglie bocciate da William
        # il ruolo è un filtro: solo i suoni più adatti al ruolo; stile, musica e coerenza ordinano al loro interno
        if riservato:
            pass                                           # la fonte riservata è già il filtro del ruolo
        elif (ok & nome_ok).sum() >= int(r["n"]):
            ok &= nome_ok                                  # il nome del file dice il ruolo: si usano solo quelli
        else:
            idx_ok = np.flatnonzero(ok)
            if idx_ok.size > w["ruoloTop"]:
                soglia = np.sort(z_ruolo[idx_ok])[-int(w["ruoloTop"])]
                ok &= (z_ruolo >= soglia) | nome_ok
        scelti: list[int] = []
        for _ in range(int(r["n"])):
            z_coer = _z(V @ centro)
            punti = w["ruolo"] * z_ruolo + w["nome"] * nome_ok + w["stile"] * z_stile + w["musica"] * z_mus + w["coerenza"] * z_coer
            best, best_p, best_m = None, -1e9, None
            for i in np.argsort(-np.where(ok, punti, -1e9))[:60]:
                if not ok[i] or i in scelti_tutti:
                    continue
                if any(float(V[i] @ V[j]) >= w["doppioneCos"] for j in scelti):
                    continue                                   # niente quasi-doppioni nello stesso ruolo
                delta, motivo, escluso = giudizio(cards[i]["assetId"], tono, nome, storico)
                if escluso:
                    continue
                p = float(punti[i]) + w["storico"] * delta
                if p > best_p:
                    best, best_p, best_m = int(i), p, motivo
            if best is None:
                break
            scelti.append(best)
            scelti_tutti.append(best)
            centro = somiglianza._norm(np.mean([V[j] for j in scelti_tutti], axis=0) + 0.5 * stile_t)
            c = cards[best]
            out.setdefault(nome, []).append({
                "assetId": c["assetId"], "nome": (c.get("source") or {}).get("path") or c.get("title"),
                "durata": round(float(durate[best]), 2), "punteggio": round(best_p, 3),
                "motivi": [f"ruolo {z_ruolo[best]:+.1f}"] + (["nome del file"] if nome_ok[best] else []) + [f"stile {z_stile[best]:+.1f}"]
                          + ([f"musica {z_mus[best]:+.1f}"] if mv is not None else []) + ([best_m] if best_m else [])})
    coes = float(np.mean([V[i] @ V[j] for a, i in enumerate(scelti_tutti) for j in scelti_tutti[a + 1:]])) if len(scelti_tutti) > 1 else 1.0
    return {"versione": VERSIONE, "tono": tono, "musica": musica or [], "ruoli": out,
            "eventi": {e: k for k, r in ruoli.items() for e in r["eventi"]}, "coesione": round(coes, 3),
            "creata": core.now_iso()}


def contesto(tono: str, ruolo: str) -> str:
    """Chiave con cui si registrano i voti della pagina di ascolto: tavolozza:<tono>:<ruolo>."""
    return f"tavolozza:{tono}:{ruolo}"


def giudizio(asset: str, tono: str, ruolo: str, storico: dict) -> tuple[float, str | None, bool]:
    """Voto di William per la tavolozza: conta prima il suo stesso tono e ruolo, poi lo stesso ruolo negli altri toni,
    poi lo storico generale. «mai» esclude ovunque; «no» esclude solo in quel tono e ruolo."""
    from . import apprendimento
    s = storico.get(asset)
    if not s:
        return 0.0, None, False
    if s.get("mai"):
        return 0.0, "William: mai", True
    qui = [c["esito"] for c in s["contesti"] if c.get("eventType") == contesto(tono, ruolo)]
    if qui:
        if qui[-1] == "bocciato":
            return 0.0, f"bocciato da William ({tono}, {ruolo})", True
        return 3.0, f"approvato da William ({tono}, {ruolo})", False
    altrove = [c["esito"] for c in s["contesti"]
               if (c.get("eventType") or "").startswith("tavolozza:") and c["eventType"].endswith(":" + ruolo)]
    delta = 0.5 * altrove.count("approvato") - 0.5 * altrove.count("bocciato")
    d2, m2, escl = apprendimento.giudizio_storico(asset, None, storico)
    if escl:
        return 0.0, m2, True
    delta += d2
    motivo = (f"altri toni: sì {altrove.count('approvato')}, no {altrove.count('bocciato')}" if altrove else m2)
    return float(np.clip(delta, -3, 2.5)), motivo, False


def candidati(tav: dict, evento: str) -> tuple[str | None, list[str]]:
    """Ruolo e suoni della tavolozza per un tipo di evento del piano."""
    ruolo = tav.get("eventi", {}).get(evento)
    return ruolo, [s["assetId"] for s in tav.get("ruoli", {}).get(ruolo, [])]
