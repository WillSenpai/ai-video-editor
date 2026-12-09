"""Impronta a costellazione (stile Shazam) per trovare suoni noti del pacchetto dentro un mix (08/12/2026).

Picchi locali dello spettrogramma → coppie (f1, f2, dt) come chiavi. Un suono del pacchetto è presente in un
reel se molte chiavi coincidono con lo stesso scarto di tempo: robusto a musica e voce sopra.
"""
from __future__ import annotations

from collections import defaultdict

import numpy as np

SR = 11025
NFFT, HOP = 1024, 128              # 11,6 ms per frame
VICINI = (15, 7)                   # area del massimo locale (frame, bande)
FAN = 6                            # coppie per ancora
DT = (1, 45)                       # distanza in frame tra ancora e bersaglio
DF = 60                            # distanza massima in bande


def picchi(y: np.ndarray, quantile: float = 0.7) -> list[tuple[int, int]]:
    import librosa
    from scipy.ndimage import maximum_filter
    S = np.abs(librosa.stft(y, n_fft=NFFT, hop_length=HOP))
    d = librosa.amplitude_to_db(S, ref=np.max)
    d = d[: NFFT // 2 * 9 // 10]                       # fino a ~5 kHz: sopra è soprattutto rumore
    m = maximum_filter(d, size=(VICINI[1], VICINI[0])) == d
    soglia = np.quantile(d, quantile)
    f, t = np.nonzero(m & (d > soglia) & (d > -60))
    o = np.argsort(t)
    return list(zip(t[o].tolist(), f[o].tolist()))


def chiavi(pk: list[tuple[int, int]]):
    for i, (t1, f1) in enumerate(pk):
        n = 0
        for t2, f2 in pk[i + 1:]:
            dt = t2 - t1
            if dt > DT[1]:
                break
            if dt < DT[0] or abs(f2 - f1) > DF:
                continue
            yield (f1 << 18) | (f2 << 7) | dt, t1
            n += 1
            if n >= FAN:
                break


class Indice:
    def __init__(self):
        self.tab: dict[int, list[tuple[int, int]]] = defaultdict(list)
        self.n: list[int] = []

    def aggiungi(self, y: np.ndarray) -> int:
        sid = len(self.n)
        k = 0
        for h, t in chiavi(picchi(y)):
            self.tab[h].append((sid, t))
            k += 1
        self.n.append(k)
        return sid

    def cerca(self, y: np.ndarray, minimo: int = 6, frazione: float = 0.12) -> list[dict]:
        """Suoni del pacchetto presenti in y: (sid, istante in s, voti, frazione delle chiavi del suono)."""
        voti: dict[tuple[int, int], int] = defaultdict(int)
        for h, t in chiavi(picchi(y)):
            for sid, ts in self.tab.get(h, ()):
                voti[(sid, (t - ts) // 4)] += 1           # scarto quantizzato a 4 frame (46 ms)
        out = []
        for (sid, o), v in voti.items():
            v2 = v + voti.get((sid, o - 1), 0) + voti.get((sid, o + 1), 0)
            if v2 >= minimo and v2 / max(self.n[sid], 1) >= frazione:
                out.append({"sid": sid, "t": round(o * 4 * HOP / SR, 3), "voti": v2, "frazione": round(v2 / self.n[sid], 3)})
        out.sort(key=lambda r: -r["voti"])
        tenuti = []
        for r in out:                                      # un solo risultato per suono ogni 1 s
            if not any(r["sid"] == x["sid"] and abs(r["t"] - x["t"]) < 1.0 for x in tenuti):
                tenuti.append(r)
        return sorted(tenuti, key=lambda r: r["t"])
