"""Elaborazione vocale (modulo 8), missaggio (modulo 10) e controllo qualità (modulo 11).

Un solo motore di mix: FFmpeg. Bus Voice, Music, SFX, Ambience → Master. Ducking voce-prima con
inviluppo deterministico calcolato dalle finestre di parlato (attack, hold, release, riduzione massima),
oppure sidechaincompress come alternativa. Loudness a due passaggi sul master, poi misura indipendente
del file esportato (ebur128 + pyloudnorm). Gli originali non vengono mai modificati.
"""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

import numpy as np

from . import core

MIX_VERSION = 1


def profiles() -> dict:
    return core.read_json(core.CONFIG / "profili-loudness.json")


def resolve(ref: dict, archive=None) -> Path:
    from . import registry
    if ref.get("assetId"):
        return registry.store_path(registry.get(ref["assetId"], archive), archive)
    return core.from_workspace(ref["path"]).resolve(strict=True)


def merge_windows(windows, gap: float) -> list[list[float]]:
    out = []
    for s, e in sorted(windows):
        if out and s - out[-1][1] <= gap:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out


def curva_expression(punti: list[dict], guadagno_db: float = 0.0, offset: float = 0.0) -> str:
    """Espressione FFmpeg (volume=eval=frame) da una curva [{t, db}] lineare a tratti (momenti.curva).
    offset: secondo della curva che corrisponde a t=0 del file filtrato."""
    if not punti:
        return f"{10 ** (guadagno_db / 20):.6f}"
    pts = [(p["t"] - offset, 10 ** ((p["db"] + guadagno_db) / 20)) for p in punti]
    expr = f"{pts[-1][1]:.6f}"
    for (t0, v0), (t1, v1) in reversed(list(zip(pts, pts[1:]))):
        if t1 <= t0:
            continue
        seg = f"({v0:.6f}+({v1 - v0:.6f})*(t-({t0:.4f}))/{t1 - t0:.4f})"
        expr = f"if(lt(t,{t1:.4f}),{seg},{expr})"
    return f"if(lt(t,{pts[0][0]:.4f}),{pts[0][1]:.6f},{expr})"


def duck_expression(windows, reduction_db: float, attack: float, hold: float, release: float) -> str:
    """Espressione FFmpeg per volume=eval=frame: 1 fuori dal parlato, 10^(-rid/20) dentro, rampe lineari."""
    if not windows:
        return "1"
    g = 10 ** (-abs(reduction_db) / 20)
    # finestre vicine fuse: evita pompaggi tra parole
    w = merge_windows(windows, attack + release + hold)
    terms = []
    for s, e in w:
        a0, e1 = s - attack, e + hold
        terms.append(f"clip(min((t-{a0:.4f})/{attack:.4f},({e1 + release:.4f}-t)/{release:.4f}),0,1)")
    d = terms[0]
    for t in terms[1:]:
        d = f"max({d},{t})"
    return f"1-{1 - g:.6f}*{d}"


def voice_chain(proc: dict) -> str:
    """Catena vocale non distruttiva e configurabile: non tutto su ogni registrazione."""
    f = []
    if proc.get("highpassHz"):
        f.append(f"highpass=f={proc['highpassHz']}")
    if proc.get("denoiseDb"):
        # corso Envato (1:25:26, 2:02:45): riduzione conservativa, 6-8 dB, mai al massimo
        f.append(f"afftdn=nr={min(float(proc['denoiseDb']), 12):g}:nf=-50")
    if proc.get("expander"):
        # espansore verso il basso dolce (2:26:27): ratio 1,5, soglia intorno a -35 dB, abbassa i silenzi
        thr = 10 ** (float(proc.get("expanderThresholdDb", -35)) / 20)
        f.append(f"agate=threshold={thr:.5f}:ratio=1.5:attack=10:release=100:range=0.25")
    if proc.get("deesser"):
        f.append("deesser=i=0.4")
    if proc.get("compressor", True):
        f.append("acompressor=threshold=0.125:ratio=2.5:attack=15:release=180:makeup=1.5")
    if proc.get("gainDb"):
        f.append(f"volume={proc['gainDb']}dB")
    return ",".join(f) or "anull"


def build_graph(plan: dict, archive=None) -> tuple[list[str], str, dict]:
    """Restituisce (argomenti di input, filter_complex, mappa delle uscite)."""
    from . import politica, registry
    pol = politica.politica()
    for c in plan.get("sfx", []):
        # politica di William (07/12/2026): un effetto fuori dal suo pacchetto blocca il mix
        if not c.get("assetId"):
            raise ValueError(f"effetto senza assetId ({c.get('path')}): solo effetti dell'archivio, pacchetto di William")
        fuori = politica.fuori_pacchetto(registry.get(c["assetId"], archive), pol)
        if fuori:
            raise ValueError(f"{c['assetId']}: {fuori}")
    dur = float(plan["durationSeconds"])
    args, chains, n = [], [], 0
    fmt = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    pad = f"apad=whole_dur={dur:.6f},atrim=0:{dur:.6f}"
    buses = {}
    # --- voce
    v = plan.get("voice")
    if v:
        args += ["-i", str(resolve(v, archive))]
        st = int(round(float(v.get("startSeconds", 0)) * core.SR))
        chains.append(f"[{n}:a]{fmt},{voice_chain(v.get('process', {}))},adelay=delays={st}S:all=1,{pad}[vbus]")
        buses["voice"] = "vbus"
        n += 1
    # --- musica
    mus_labels, dry_out = [], None
    duck = plan.get("ducking", {})
    for i, m in enumerate(plan.get("music", [])):
        if m.get("loop"):
            args += ["-stream_loop", "-1"]
        args += ["-i", str(resolve(m, archive))]
        start, end = float(m.get("startSeconds", 0)), float(m.get("endSeconds", dur))
        length = end - start
        parts = [fmt, f"atrim=0:{length:.6f}", "asetpts=N/SR/TB"]
        if m.get("fadeInSeconds"):
            parts.append(f"afade=t=in:st=0:d={m['fadeInSeconds']}")
        if m.get("fadeOutSeconds"):
            parts.append(f"afade=t=out:st={length - m['fadeOutSeconds']:.4f}:d={m['fadeOutSeconds']}")
        parts.append(f"volume={m.get('gainDb', -18)}dB")
        if m.get("carveDb"):
            # EQ sottrattivo sulla musica nella zona dell'intelligibilità del parlato (corso 4:18:59, 5:03:11):
            # 1,5-7 kHz, centro geometrico ~3,2 kHz, larghezza ~2,2 ottave, circa -5 dB
            parts.append(f"equalizer=f=3240:width_type=o:width=2.2:g={-abs(float(m['carveDb'])):g}")
        parts.append(f"adelay=delays={int(round(start * core.SR))}S:all=1")
        # automazione d'intensità (cambi d'energia): punti {t, gainDb} relativi alla timeline, rampe lineari
        auto = m.get("automation") or []
        if auto:
            expr = _automation_expr(auto)
            parts.append(f"asetnsamples=n=256,volume=eval=frame:volume='{expr}'")
        chains.append(f"[{n}:a]{','.join(parts)},{pad}[m{i}]")
        mus_labels.append(f"[m{i}]")
        n += 1
    if mus_labels:
        mix_m = f"{mus_labels[0]}anull" if len(mus_labels) == 1 else f"{''.join(mus_labels)}amix=inputs={len(mus_labels)}:normalize=0"
        mode = duck.get("mode", "envelope") if duck else None
        if mode in ("envelope", "sidechain"):
            # copia "asciutta" (senza ducking) per misurare la riduzione effettiva sullo stem
            chains.append(f"{mix_m},asplit=2[mpre][mdry]")
            dry_out = "mdry"
        else:
            chains.append(f"{mix_m}[mpre]")
            dry_out = None
        if mode == "envelope" and duck.get("windows"):
            expr = duck_expression(duck["windows"], duck.get("reductionDb", 10), duck.get("attackSeconds", 0.12),
                                   duck.get("holdSeconds", 0.15), duck.get("releaseSeconds", 0.45))
            chains.append(f"[mpre]asetnsamples=n=256,volume=eval=frame:volume='{expr}'[mbus]")
        elif mode == "sidechain" and "voice" in buses:
            chains.append("[vbus]asplit=2[vbus2][vsc]")
            buses["voice"] = "vbus2"
            chains.append("[mpre][vsc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[mbus]")
        else:
            chains.append("[mpre]anull[mbus]")
        buses["music"] = "mbus"
    # --- SFX
    sfx_labels = []
    for c in plan.get("sfx", []):
        args += ["-i", str(resolve(c, archive))]
        taglio = ""
        if c.get("lengthSeconds"):        # contatore, typing: il suono dura quanto l'evento
            L = float(c["lengthSeconds"]); fo = float(c.get("fadeOutSeconds") or 0.08)
            taglio = f",atrim=0:{L:.6f},asetpts=N/SR/TB,afade=t=out:st={max(0.0, L - fo):.4f}:d={fo}"
        chains.append(f"[{n}:a]{fmt}{taglio},volume={c.get('gainDb', -18)}dB,adelay=delays={int(c['startSample'])}S:all=1,{pad}[s{n}]")
        sfx_labels.append(f"[s{n}]")
        n += 1
    if sfx_labels:
        chains.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:normalize=0[sbus]" if len(sfx_labels) > 1
                      else f"{sfx_labels[0]}anull[sbus]")
        buses["sfx"] = "sbus"
    # --- ambience
    amb = plan.get("ambience")
    if amb:
        args += ["-stream_loop", "-1", "-i", str(resolve(amb, archive))]
        chains.append(f"[{n}:a]{fmt},volume={amb.get('gainDb', -30)}dB,{pad}[abus]")
        buses["ambience"] = "abus"
        n += 1
    # --- stem + master (pre-loudness). Limiter di sicurezza sul master, non come correttivo del mix.
    outs, mlabels = {}, []
    for name, lab in buses.items():
        chains.append(f"[{lab}]asplit=2[{lab}_st][{lab}_m]")
        outs[f"stem_{name}"] = f"{lab}_st"
        mlabels.append(f"[{lab}_m]")
    chains.append(f"{''.join(mlabels)}amix=inputs={len(mlabels)}:normalize=0,"
                  f"alimiter=limit=0.7:attack=5:release=60:level=disabled[pre]")
    outs["premaster"] = "pre"
    if dry_out:
        outs["stem_music_dry"] = dry_out
    return args, ";".join(chains), outs


def _automation_expr(points) -> str:
    pts = sorted(points, key=lambda p: p["t"])
    lin = [(p["t"], 10 ** (p["gainDb"] / 20)) for p in pts]
    expr = f"{lin[-1][1]:.6f}"
    for (t0, g0), (t1, g1) in reversed(list(zip(lin, lin[1:]))):
        seg = f"{g0:.6f}+({g1 - g0:.6f})*(t-{t0:.4f})/{max(t1 - t0, 1e-3):.4f}"
        expr = f"if(lt(t,{t1:.4f}),{seg},{expr})"
    return f"if(lt(t,{lin[0][0]:.4f}),{lin[0][1]:.6f},{expr})"


def render_mix(plan: dict, out_dir: Path, *, dry_run: bool = False, archive=None) -> dict:
    """Esegue il mix: stem + premaster, poi loudness a due passaggi sul master, poi audit."""
    out_dir = Path(out_dir)
    args, graph, outs = build_graph(plan, archive)
    cmd = ["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", graph]
    files = {}
    for name, lab in outs.items():
        f = out_dir / f"{name}.wav"
        files[name] = f
        cmd += ["-map", f"[{lab}]", "-ar", "48000", "-c:a", "pcm_f32le", str(f)]
    if dry_run:
        return {"dryRun": True, "command": cmd}
    out_dir.mkdir(parents=True, exist_ok=True)
    r = core.run(cmd)
    if r.returncode != 0:
        raise RuntimeError(f"FFmpeg mix fallito: {r.stderr[-2000:]}")
    prof = profiles()[plan.get("profile", "preview")]
    master = out_dir / "master.wav"
    ln = loudnorm_two_pass(files["premaster"], master, prof)
    files["master"] = master
    report = audit_mix(master, prof, stems=files, voice_windows=plan.get("ducking", {}).get("windows"))
    report["loudnorm"] = ln
    report["files"] = {k: core.rel_to_workspace(v) for k, v in files.items()}
    report["mixVersion"] = MIX_VERSION
    core.write_json(out_dir / "report-tecnico.json", report)
    core.write_json(out_dir / "audio-plan.json", plan)
    return report


def loudnorm_two_pass(src: Path, dst: Path, prof: dict, max_iter: int = 3) -> dict:
    """Normalizzazione: guadagno lineare + limiter sul master, ripetuta finché la loudness misurata
    rientra (±0,2 LU). Si evita loudnorm in modalità dinamica, che ricomprime il mix intero.
    Il risultato viene comunque rimisurato in audit_mix con ebur128 e pyloudnorm."""
    I, TP = prof["integratedLufs"], prof["truePeakDbtp"]
    # limiter a campione con margine: il true peak (sovracampionato) supera il picco campione
    ceiling = 10 ** ((TP - 1.0) / 20)
    pre = core.ebur128(src)
    gain = I - pre["integratedLufs"]
    steps = []
    for _ in range(max_iter):
        af = (f"volume={gain:.3f}dB,aresample=192000,alimiter=limit={ceiling:.5f}:attack=1:release=50:level=disabled,"
              f"aresample=48000")
        r = core.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", af, "-c:a", "pcm_s24le", str(dst)])
        if r.returncode != 0:
            raise RuntimeError(r.stderr[-1500:])
        m = core.ebur128(dst)
        steps.append({"gainDb": round(gain, 3), **m})
        err = I - m["integratedLufs"]
        if abs(err) <= 0.2:
            break
        gain += err
    return {"method": "gain+limiter (sovracampionato 4x)", "input": pre, "steps": steps,
            "normalizationType": "linear gain + limiter"}


def _rms_db(x):
    return 20 * math.log10(float(np.sqrt(np.mean(np.square(x, dtype=np.float64)))) + 1e-12) if x.size else None


def audit_mix(path: Path, prof: dict, *, stems: dict | None = None, voice_windows=None) -> dict:
    """Controlli automatici sul file esportato. Non sostituiscono l'ascolto."""
    import pyloudnorm as pyln
    path = Path(path)
    eb = core.ebur128(path)
    x = core.decode(path, core.SR, mono=False)
    x = x.reshape(-1, 2) if x.ndim == 1 else x
    pl = float(pyln.Meter(core.SR).integrated_loudness(x.astype(np.float64)))
    clipped = int(np.sum(np.abs(x) >= 0.9999))
    checks = []

    def chk(name, ok, value, target):
        checks.append({"check": name, "ok": bool(ok), "value": value, "target": target})
    chk("loudness integrata (ebur128)", eb["integratedLufs"] is not None and abs(eb["integratedLufs"] - prof["integratedLufs"]) <= prof["tolleranzaLu"],
        eb["integratedLufs"], f"{prof['integratedLufs']} ±{prof['tolleranzaLu']} LU")
    chk("loudness integrata (pyloudnorm, controllo incrociato)", abs(pl - eb["integratedLufs"]) <= 0.5 if eb["integratedLufs"] is not None else False,
        round(pl, 2), "scarto ≤ 0,5 LU da ebur128")
    chk("true peak", eb["truePeakDbtp"] is not None and eb["truePeakDbtp"] <= prof["truePeakDbtp"], eb["truePeakDbtp"], f"≤ {prof['truePeakDbtp']} dBTP")
    chk("campioni in clipping", clipped == 0, clipped, "0")
    rep = {"file": core.rel_to_workspace(path), "profile": prof, "ebur128": eb, "pyloudnormLufs": round(pl, 2),
           "durationSeconds": round(x.shape[0] / core.SR, 4)}
    if stems and voice_windows and "stem_music" in stems and "stem_voice" in stems:
        mus = core.decode(stems["stem_music"], core.SR, mono=True)
        voc = core.decode(stems["stem_voice"], core.SR, mono=True)
        dry = core.decode(stems["stem_music_dry"], core.SR, mono=True) if "stem_music_dry" in stems else None
        merged = merge_windows(voice_windows, 0.0)

        def cut(sig):
            return np.concatenate([sig[int(s * core.SR):int(e * core.SR)] for s, e in merged]) if merged else np.array([])
        inside, vin = cut(mus), cut(voc)
        duck_db = (_rms_db(cut(dry)) - _rms_db(inside)) if dry is not None and inside.size else None
        vtm = (_rms_db(vin) - _rms_db(inside)) if vin.size and inside.size else None
        speech_ratio = sum(e - s for s, e in merged) / (mus.size / core.SR)
        rep["ducking"] = {"musicInsideSpeechDb": _rms_db(inside),
                          "musicDryInsideSpeechDb": None if dry is None else _rms_db(cut(dry)),
                          "reductionMeasuredDb": None if duck_db is None else round(duck_db, 2),
                          "voiceToMusicDb": None if vtm is None else round(vtm, 2),
                          "speechCoverage": round(speech_ratio, 3)}
        chk("ducking misurato (stem musica vs copia asciutta, nel parlato)", duck_db is not None and duck_db >= 4,
            rep["ducking"]["reductionMeasuredDb"], "≥ 4 dB")
        chk("voce sopra la musica nel parlato (euristica)", vtm is not None and vtm >= 10, rep["ducking"]["voiceToMusicDb"], "≥ 10 dB")
    rep["checks"] = checks
    rep["automaticPass"] = all(c["ok"] for c in checks)
    rep["humanListening"] = "pendente"
    rep["status"] = "prova tecnica, non approvata"
    return rep
