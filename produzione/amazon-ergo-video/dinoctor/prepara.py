"""Divide la voce montata del reel (senza CTA) in un file per inquadratura e scrive righe.json.

Inquadrature = gruppi di frasi (indici 0-based di hf/dati/caption.json). Il taglio cade a metà della pausa tra l'ultima
parola di un gruppo e la prima del successivo, con 5 ms di dissolvenza per non avere click.
"""
import json, pathlib, subprocess

QUI = pathlib.Path(__file__).parent
HF = QUI.parent / "hf"
CAP = json.loads((HF / "dati/caption.json").read_text(encoding="utf-8"))
VOCE = HF / "assets/audio/voce.wav"
FINE_VOCE = 96.82            # taglio prima della CTA (pausa misurata 96,78-96,84 s)
GRUPPI = [(0, 2), (3, 4), (5, 6), (7, 10), (11, 12), (13, 16), (17, 19), (20, 23), (24, 26), (27, 28), (29, 32), (33, 33),
          (34, 38), (39, 40), (41, 42), (43, 44), (45, 48), (49, 51), (52, 53), (54, 56)]

def testo(i):
    return " ".join(w["t"] for w in CAP[i]["words"]).replace("*", "")

righe, tagli = [], [0.0]
for k, (a, b) in enumerate(GRUPPI):
    if k + 1 < len(GRUPPI):
        fine = CAP[b]["words"][-1]["end"]; inizio = CAP[GRUPPI[k + 1][0]]["words"][0]["start"]
        tagli.append(round((fine + inizio) / 2, 3) if inizio > fine else round(inizio - 0.01, 3))
    else:
        tagli.append(FINE_VOCE)
(QUI / "voce").mkdir(exist_ok=True)
for k, (a, b) in enumerate(GRUPPI):
    t0, t1 = tagli[k], tagli[k + 1]
    f = QUI / f"voce/s{k + 1:02d}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0}", "-to", f"{t1}", "-i", str(VOCE), "-af",
                    f"afade=t=in:d=0.005,afade=t=out:st={t1 - t0 - 0.005:.3f}:d=0.005", str(f)], check=True)
    righe.append({"shot": k + 1, "frasi": [a, b], "da": t0, "a": t1, "secondi": round(t1 - t0, 3),
                  "testo": " ".join(testo(i) for i in range(a, b + 1)), "file": str(f)})
(QUI / "righe.json").write_text(json.dumps(righe, ensure_ascii=False, indent=1), encoding="utf-8")
for r in righe:
    print(r["shot"], r["secondi"], r["testo"][:70])
print("totale", round(sum(r["secondi"] for r in righe), 2), "s")
