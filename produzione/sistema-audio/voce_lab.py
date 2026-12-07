"""Laboratorio voce: confronta catene di pulizia della voce (FFmpeg, DeepFilterNet3) con un riferimento (Auphonic).

Uso:
  python voce_lab.py <originale.m4a> <cartella-uscita> [--auphonic file.mp3] [--auphonic-rate 1.0884]

Principi: l'originale non si tocca; tutte le uscite sono copie portate a -14 LUFS e true peak -1 dBTP,
così il confronto non favorisce chi è «più forte». Le misure sono oggettive; l'ascolto è di William.
Uscite: <cartella>/<versione>.wav, ascolto-cieco/ (A.mp3, B.mp3, ...), chiave.json, confronto.json, confronto.md.
"""
import argparse, json, random, re, subprocess, sys, tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
sys.path.append(str(ROOT.parent / "audio-pipeline" / ".deps"))
import numpy as np
import soundfile as sf
import pyloudnorm as pyln
from scipy.signal import welch
from audiosys import analysis

DFN_DIR = ROOT.parent / "audio-pipeline" / "tools" / "deepfilter"
SR = 48000
TARGET_LUFS, TARGET_TP = -14.0, -1.8   # limite di campione a -1,8 dBFS: lascia margine al true peak (<= -1 dBTP)

# ---- catene ------------------------------------------------------------------------------------
# denoise: None | "afftdn" | "dfn" | "dfn_light"; eq: dict; leveler: "speechnorm" | "dynaudnorm"
VARIANTI = {
    "V1_ffmpeg":        dict(denoise="afftdn",    eq=dict(mud=-3.0, presence=4.5, air=2.0), lev=dict(strength=0.85, up=12, down=8), gate=24.0),
    "V2_dfn":           dict(denoise="dfn",       eq=dict(mud=-3.0, presence=4.5, air=2.0), lev=dict(strength=0.85, up=12, down=8), gate=24.0),
    "V3_dfn_leggero":   dict(denoise="dfn_light", eq=dict(mud=-3.0, presence=4.5, air=2.0), lev=dict(strength=0.85, up=12, down=8), gate=18.0),
    "V4_dfn_deciso":    dict(denoise="dfn",       eq=dict(mud=-4.5, presence=7.0, air=3.0), lev=dict(strength=0.95, up=14, down=10), gate=32.0),
}



def run(*cmd, **kw):
    return subprocess.run([str(c) for c in cmd], check=True, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def prepare_source(original: Path, out: Path) -> Path:
    """Mono 48 kHz, livello portato a -23 LUFS (guadagno lineare): le soglie dei filtri lavorano su un livello normale."""
    tmp = out / "_src_raw.wav"
    run("ffmpeg", "-y", "-v", "error", "-i", original, "-map", "0:a:0", "-ac", "1", "-ar", SR, "-c:a", "pcm_f32le", tmp)
    x, sr = sf.read(tmp, dtype="float32")
    lufs = pyln.Meter(sr).integrated_loudness(x)
    g = 10 ** ((-23.0 - lufs) / 20)
    y = np.clip(x * g, -1, 1)
    dst = out / "_src_23lufs.wav"
    sf.write(dst, y, sr, subtype="FLOAT")
    tmp.unlink()
    return dst


def dfn(src: Path, out: Path, atten: float | None, name: str) -> Path:
    """DeepFilterNet3 (ONNX, locale). Padding finale di 0,25 s per non perdere la coda, poi rimosso."""
    work = out / f"_dfn_{name}"
    final = out / f"_dfn_{name}.wav"
    if final.exists():
        return final
    work.mkdir(exist_ok=True)
    pad = work / "in.wav"
    run("ffmpeg", "-y", "-v", "error", "-i", src, "-af", "apad=pad_dur=0.25", "-c:a", "pcm_s16le", pad)
    cmd = [DFN_DIR / "deep-filter.exe", "-m", DFN_DIR / "DeepFilterNet3_onnx.tar.gz", "-D", "-o", work / "out"]
    if atten is not None:
        cmd += ["-a", atten]
    run(*cmd, pad)
    res = work / "out" / "in.wav"
    final = out / f"_dfn_{name}.wav"
    run("ffmpeg", "-y", "-v", "error", "-i", res, "-af", "atrim=0:%f" % (len(sf.read(src)[0]) / SR), "-c:a", "pcm_f32le", final)
    return final


def eq_chain(eq: dict) -> str:
    return ",".join([
        "highpass=f=80",
        f"equalizer=f=280:t=q:w=1.0:g={eq['mud']}",           # fango/scatola, 200-350 Hz
        f"equalizer=f=3500:t=q:w=0.9:g={eq['presence']}",     # presenza e intelligibilità, 2-5 kHz
        f"equalizer=f=9500:t=q:w=0.7:g={eq['air']}",          # aria dolce
    ])


def leveler(x, strength=0.85, up=12.0, down=8.0, sr=SR):
    """Livellatore adattivo offline (stile Adaptive Leveler): guadagno lento calcolato SOLO sul parlato e tenuto
    nelle pause, cosi' non alza il rumore. Porta ogni frase verso il livello mediano del parlato."""
    from scipy.ndimage import gaussian_filter1d
    fr = int(0.05 * sr)
    n = len(x) // fr
    r = 20 * np.log10(np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(1)) + 1e-9)
    speech = r > np.percentile(r, 90) - 20
    idx = np.where(speech)[0]
    held = np.interp(np.arange(n), idx, r[idx])               # nelle pause resta l'ultimo livello del parlato
    smooth = gaussian_filter1d(held, sigma=8)                  # circa 0,4 s: segue la frase, non la sillaba
    target = float(np.median(r[idx]))
    g = np.clip((target - smooth) * strength, -down, up)
    g = gaussian_filter1d(g, sigma=4)
    t = (np.arange(len(x)) / fr) - 0.5
    return (x * 10 ** (np.interp(t, np.arange(n), g) / 20)).astype(np.float32)


def pause_gate(x, depth_db=24.0, sr=SR):
    """Abbassa le pause di depth_db con transizioni morbide che seguono il parlato (stile 'noise reduction amount'
    di Auphonic): il parlato viene allargato di 300 ms per non tagliare code e respiri brevi."""
    from scipy.ndimage import gaussian_filter1d, maximum_filter1d
    fr = int(0.05 * sr)
    n = len(x) // fr
    r = 20 * np.log10(np.sqrt((x[:n * fr].reshape(n, fr) ** 2).mean(1)) + 1e-9)
    speech = (r > np.percentile(r, 90) - 24).astype(float)
    open_ = maximum_filter1d(speech, size=13)                 # +-300 ms
    g = gaussian_filter1d(open_, sigma=1.5)                   # attacco e rilascio morbidi
    gain_db = -(1 - np.clip(g, 0, 1)) * depth_db
    t = (np.arange(len(x)) / fr) - 0.5
    return (x * 10 ** (np.interp(t, np.arange(n), gain_db) / 20)).astype(np.float32)


def render(variant: dict, src23: Path, out: Path, name: str) -> Path:
    d = variant["denoise"]
    base, pre = src23, ""
    if d == "afftdn":
        pre = "afftdn=nr=8:nf=-50,"
    elif d == "dfn":
        base = dfn(src23, out, None, name)
    elif d == "dfn_light":
        base = dfn(src23, out, 12.0, name)
    af_a = pre + eq_chain(variant["eq"]) + ",agate=threshold=0.006:ratio=1.5:attack=10:release=120:range=0.25"
    ta, tl, tb = out / f"_{name}_a.wav", out / f"_{name}_l.wav", out / f"_{name}_b.wav"
    run("ffmpeg", "-y", "-v", "error", "-i", base, "-af", af_a, "-ar", SR, "-c:a", "pcm_f32le", ta)
    x, _ = sf.read(ta, dtype="float32")
    y = leveler(x, **variant["lev"])
    sf.write(tl, pause_gate(y, variant.get("gate", 24.0)), SR, subtype="FLOAT")
    run("ffmpeg", "-y", "-v", "error", "-i", tl, "-af", "deesser=i=0.4,acompressor=threshold=-22dB:ratio=2:attack=12:release=160:makeup=1.5",
        "-ar", SR, "-c:a", "pcm_f32le", tb)
    res = normalize(tb, out / f"{name}.wav")
    for p in (ta, tl, tb):
        p.unlink(missing_ok=True)
    return res


def normalize(src: Path, dst: Path, rate_fix: float | None = None) -> Path:
    """Guadagno lineare verso -14 LUFS e limiter a -1 dBFS (sovracampionato). Opzionale correzione di velocità."""
    tmp = dst.with_suffix(".tmp.wav")
    af = "aformat=channel_layouts=mono" if rate_fix is None else f"asetrate=44100*{rate_fix},aresample={SR},aformat=channel_layouts=mono"
    run("ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, "-ar", SR, "-c:a", "pcm_f32le", tmp)
    x, sr = sf.read(tmp, dtype="float32")
    meter = pyln.Meter(sr)
    for _ in range(3):  # il limiter toglie un po' di loudness: si ricalcola
        g = 10 ** ((TARGET_LUFS - meter.integrated_loudness(x)) / 20)
        y = x * g
        sf.write(tmp, y, sr, subtype="FLOAT")
        lim = dst.with_suffix(".lim.wav")
        run("ffmpeg", "-y", "-v", "error", "-i", tmp, "-af", f"alimiter=limit={10 ** (TARGET_TP / 20):.4f}:attack=3:release=60:level=disabled", "-c:a", "pcm_f32le", lim)
        x2, _ = sf.read(lim, dtype="float32")
        got = meter.integrated_loudness(x2)
        if abs(got - TARGET_LUFS) < 0.15:
            break
        x = x * 10 ** ((TARGET_LUFS - got) / 20) if got > -90 else x
    sf.write(dst, x2, sr, subtype="PCM_24")
    for p in (tmp, lim):
        p.unlink(missing_ok=True)
    return dst


# ---- misure -----------------------------------------------------------------------------------
FR = int(0.05 * SR)


def frames_db(x):
    n = len(x) // FR
    return 20 * np.log10(np.sqrt((x[:n * FR].reshape(n, FR) ** 2).mean(1)) + 1e-9)


def masks_from(ref):
    """Parlato e pause definiti UNA volta sull'originale e usati per tutte le versioni (stessa linea temporale)."""
    r = frames_db(ref)
    sp = r > np.percentile(r, 90) - 18
    s2 = sp.copy()
    for k in range(1, 4):          # il parlato si allarga di 150 ms: code e respiri non contano come pausa
        s2[k:] |= sp[:-k]
        s2[:-k] |= sp[k:]
    return s2, ~s2


def align(ref, x, lo_s=0.0, hi_s=12.0):
    """Allinea x a ref con la correlazione degli inviluppi (dinamica limitata a 35 dB, cosi' un gate profondo non
    falsa la ricerca), cercando solo scarti tra lo_s e hi_s secondi (es. introduzione pubblicitaria di Auphonic).
    Restituisce (x allineato, scarto s, correlazione)."""
    def env(y):
        d = frames_db(y)
        return np.maximum(d, np.percentile(d, 90) - 35)
    A, B = env(ref), env(x)
    A = (A - A.mean()) / A.std()
    B = (B - B.mean()) / B.std()
    best = (-9.0, 0)
    for lag in range(int(lo_s / 0.05), int(hi_s / 0.05) + 1):
        seg = B[lag:lag + len(A)]
        if len(seg) < len(A) // 2:
            break
        c = float(np.dot(A[:len(seg)], seg) / len(A))
        if c > best[0]:
            best = (c, lag)
    lag = best[1]
    shift = lag * FR
    y = x[shift:]
    y = y[:len(ref)] if len(y) >= len(ref) else np.concatenate([y, np.zeros(len(ref) - len(y), dtype=x.dtype)])
    return y, lag * 0.05, best[0]


def estimate_rate(ref, x):
    """Stima di quanto x e' stato rallentato rispetto a ref (rapporto di velocita' r>=1): massimizza la correlazione
    tra inviluppi dopo aver compresso il tempo di x di r. Restituisce (r, qualita' 0-1)."""
    A = frames_db(ref)
    B = frames_db(x)
    A = (A - A.mean()) / A.std()
    best = (1.0, -1.0)
    for r in np.arange(1.0, 1.13, 0.002):
        m = int(len(B) / r)
        Bs = np.interp(np.arange(m) * r, np.arange(len(B)), B)
        Bs = (Bs - Bs.mean()) / Bs.std()
        c = np.correlate(Bs, A, mode="full").max() / len(A)
        if c > best[1]:
            best = (float(r), float(c))
    return best


def measure(path: Path, masks, ref) -> dict:
    x = analysis.decode(path, SR, mono=True)
    x = x[:len(ref)] if len(x) >= len(ref) else np.concatenate([x, np.zeros(len(ref) - len(x), dtype=x.dtype)])
    sp, pause = masks
    meter = pyln.Meter(SR)
    lufs = meter.integrated_loudness(x.astype(np.float64))
    r = frames_db(x)
    m = min(len(r), len(sp))
    speech = float(np.median(r[:m][sp[:m]]))
    noise = float(np.median(r[:m][pause[:m]]))
    f, P = welch(x, SR, nperseg=8192)
    band = lambda lo, hi: 10 * np.log10(P[(f >= lo) & (f < hi)].sum() + 1e-20)
    blocks = []
    for i in range(0, len(x) - 3 * SR, SR):   # loudness a breve termine (3 s) dove c'e' parlato
        seg = x[i:i + 3 * SR].astype(np.float64)
        if sp[i // FR:(i + 3 * SR) // FR].mean() > 0.9:
            blocks.append(meter.integrated_loudness(seg))
    ebu = run("ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    summ = ebu[ebu.rfind("Summary"):]
    lra = float(re.search(r"LRA:\s+([\d.]+)", summ).group(1))
    tp = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summ).group(1))
    return {
        "durata_s": round(len(x) / SR, 2), "lufs": round(float(lufs), 1), "lra": round(lra, 1), "true_peak_dbfs": tp,
        "parlato_dbfs": round(speech, 1), "rumore_pause_dbfs": round(noise, 1), "snr_db": round(speech - noise, 1),
        "presenza_su_corpo_db": round(float(band(2000, 5000) - band(200, 500)), 1),
        "aria_su_corpo_db": round(float(band(8000, 12000) - band(200, 500)), 1),
        "variazione_3s_lu": round(float(np.std(blocks)), 2) if blocks else None,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("original", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--auphonic", type=Path)
    ap.add_argument("--auphonic-rate", type=float, default=None,
                    help="solo se la velocità dell'uscita Auphonic è davvero diversa (di norma NON serve)")
    ap.add_argument("--only", nargs="*", help="solo queste versioni")
    a = ap.parse_args()
    out = a.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    orig = a.original.resolve(strict=True)
    src23 = prepare_source(orig, out)
    results, files = {}, {}
    # originale a pari livello (riferimento «prima»)
    files["Originale"] = normalize(src23, out / "Originale.wav")
    for name, v in VARIANTI.items():
        if a.only and name not in a.only:
            continue
        print("versione", name, flush=True)
        files[name] = render(v, src23, out, name)
    ref = analysis.decode(files["Originale"], SR, mono=True)
    masks = masks_from(ref)
    align_info = None
    if a.auphonic:
        rate = a.auphonic_rate
        ap_ = normalize(a.auphonic.resolve(strict=True), out / "Auphonic.wav", rate)
        y, off, corr = align(ref, analysis.decode(ap_, SR, mono=True), 0.0, 12.0)
        sf.write(ap_, y, SR, subtype="PCM_24")
        align_info = {"scarto_s": round(off, 2), "correlazione": round(corr, 3),
                      "nota": "i primi secondi di Auphonic sono l'introduzione parlata del piano gratuito, tagliata"}
        print("allineamento Auphonic", align_info, flush=True)
        files["Auphonic"] = ap_
    for k, p in files.items():
        results[k] = measure(p, masks, ref)
        print(k, results[k], flush=True)
    json.dump({"variants": VARIANTI, "auphonic_rate_fix": rate if a.auphonic else None, "auphonic_allineamento": align_info, "misure": results}, open(out / "confronto.json", "w"), indent=1, ensure_ascii=False)
    # ascolto cieco: etichette casuali (seme fisso), chiave in un file a parte
    ascolto = out / "ascolto-cieco"
    ascolto.mkdir(exist_ok=True)
    names = [k for k in files if k != "Originale"]
    rnd = random.Random(2026)
    rnd.shuffle(names)
    chiave = {}
    for i, k in enumerate(names):
        lab = chr(65 + i)
        run("ffmpeg", "-y", "-v", "error", "-i", files[k], "-ac", "2", "-b:a", "192k", ascolto / f"{lab}.mp3")
        chiave[lab] = k
    run("ffmpeg", "-y", "-v", "error", "-i", files["Originale"], "-ac", "2", "-b:a", "192k", ascolto / "0-originale.mp3")
    json.dump(chiave, open(out / "chiave.json", "w"), indent=1)
    cols = ["lufs", "lra", "true_peak_dbfs", "snr_db", "rumore_pause_dbfs", "presenza_su_corpo_db", "aria_su_corpo_db", "variazione_3s_lu", "durata_s"]
    md = ["# Confronto voce (misure oggettive, tutte a -14 LUFS)\n", "| Versione | " + " | ".join(cols) + " |", "|---|" + "---|" * len(cols)]
    for k, m in results.items():
        md.append(f"| {k} | " + " | ".join(str(m[c]) for c in cols) + " |")
    md.append("\nLettura: più alti `snr_db` e `presenza_su_corpo_db` = voce più pulita e nitida; `lra` e `variazione_3s_lu` bassi = voce più uniforme. Le misure non sostituiscono l'ascolto.")
    (out / "confronto.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("ok", out)


if __name__ == "__main__":
    main()
