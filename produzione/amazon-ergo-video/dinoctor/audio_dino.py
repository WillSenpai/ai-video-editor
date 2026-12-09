"""Musica ed effetti del reel HyperFrames (hf/index.html) portati in Dinoctor.

- Le tre musiche (già a -30 LUFS, fade inclusi) diventano un'unica traccia `audio/musica-unica.wav` lunga quanto la voce.
- Ogni effetto (solo pacchetto UR.FASTEDITOR, gli stessi già approvati nel reel) viene «cotto» con volume, durata e fade
  del clip HF in `audio/sfx-NN.wav`, così in Dinoctor va solo posizionato (upload as sound, at = inizio).
- Mix di riferimento (voce 0,95 + musica + effetti) per misurare loudness e true peak come nel reel.
Scrive f-audio.json per dino.py.
"""
import json, pathlib, re, subprocess
QUI = pathlib.Path(__file__).parent
HF = QUI.parent / "hf"
OUT = QUI / "audio"
OUT.mkdir(exist_ok=True)
FINE = 96.82
html = (HF / "index.html").read_text(encoding="utf-8")
clip = []
for tag in re.findall(r"<audio [^>]*>", html):
    a = dict(re.findall(r'([a-z-]+)="([^"]*)"', tag))
    clip.append({"id": a["id"], "src": HF / a["src"], "start": float(a["data-start"]), "dur": float(a["data-duration"]),
                 "vol": float(a.get("data-volume", 1)), "fo": float(a.get("data-fade-out", 0)), "nome": a.get("data-timeline-label", "")})
musiche = [c for c in clip if c["id"].startswith("musica")]
sfx = [c for c in clip if c["id"].startswith("sfx") and c["start"] < FINE]
voce = next(c for c in clip if c["id"] == "voce")


def ff(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


def cotto(c, dest):
    d = min(c["dur"], FINE - c["start"])
    af = f"volume={c['vol']}"
    if c["fo"]:
        af += f",afade=t=out:st={max(0, d - c['fo']):.3f}:d={c['fo']}"
    ff("-t", f"{d:.3f}", "-i", c["src"], "-af", af, "-ar", 48000, "-ac", 2, dest)


# musica unica
ing, fil = [], []
for i, c in enumerate(musiche):
    ing += ["-i", c["src"]]
    ms = int(round(c["start"] * 1000))
    fil.append(f"[{i}]atrim=0:{c['dur']},volume={c['vol']},adelay={ms}|{ms}[m{i}]")
fil.append("".join(f"[m{i}]" for i in range(len(musiche))) + f"amix=inputs={len(musiche)}:normalize=0,apad,atrim=0:{FINE}[o]")
mus = OUT / "musica-unica.wav"
ff(*ing, "-filter_complex", ";".join(fil), "-map", "[o]", "-ar", 48000, "-ac", 2, mus)

# effetti cotti
calls = [{"name": "music", "arguments": {"path": str(mus.resolve()), "name": "musica (Solaris, Grieg, Beethoven)", "duck": 0, "gain": 0}}]
for n, c in enumerate(sfx):
    dest = OUT / f"sfx-{n:02d}.wav"
    cotto(c, dest)
    etichetta = c["nome"].split("·")[-1].strip()[:40] or c["src"].stem
    calls.append({"name": "upload", "arguments": {"path": str(dest.resolve()), "as": "sound", "sound_kind": "sfx",
                                                   "at": round(c["start"], 3), "name": f"{n:02d} {etichetta}"}, "quiet": True})
calls.append({"name": "sound_effects", "arguments": {"on": False}})
calls.append({"name": "save_project", "arguments": {}})
(QUI / "f-audio.json").write_text(json.dumps(calls, ensure_ascii=False, indent=0), encoding="utf-8")

# mix di riferimento per la misura
ing = ["-i", voce["src"], "-i", mus]
fil = [f"[0]volume={voce['vol']},atrim=0:{FINE}[v]"]
lab = ["[v]", "[1]"]
for n, c in enumerate(sfx):
    ing += ["-i", OUT / f"sfx-{n:02d}.wav"]
    ms = int(round(c["start"] * 1000))
    fil.append(f"[{n + 2}]adelay={ms}|{ms}[s{n}]")
    lab.append(f"[s{n}]")
fil.append("".join(lab) + f"amix=inputs={len(lab)}:normalize=0,atrim=0:{FINE}[o]")
rif = OUT / "mix-riferimento.wav"
ff(*ing, "-filter_complex", ";".join(fil), "-map", "[o]", "-ar", 48000, "-ac", 2, rif)
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", rif, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", m)[-1]
TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", m)[-1]
print(f"musica: {len(musiche)} brani -> {mus.name}; effetti: {len(sfx)}; mix di riferimento {I} LUFS, true peak {TP} dBTP")
