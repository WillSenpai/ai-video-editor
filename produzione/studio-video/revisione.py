"""Prepara il pacchetto di revisione per la pagina «Studio video» (claude.ai, da telefono).

Uso:
  python revisione.py <cartella-video> [--versione 1]

<cartella-video> è la cartella del video creata da nuovo_video.py; legge:
  video.json              {"pid": "...", ...}  (id del progetto nella pagina)
  revisione.json          [{"t": 1.2, "scena": "Gancio", "didascalia": "cosa guardare"}, ...]
                          fotogrammi chiave: gancio, ogni cambio di scena, numeri, caption lunghe
  hf/                     progetto HyperFrames
  voce/voce-montata.wav   voce montata

Fa: hyperframes snapshot --at <tempi> (solo quei fotogrammi), converte in JPEG 540 px,
codifica la voce in MP3, mette tutto in pagina/v/<pid>/ e scrive pagina/v/<pid>/revisione-vN.json
con il campo «revisione» pronto da scrivere nel db della pagina (db_write merge su progetti/<pid>).
Poi si pubblicano i file con publish_files (patch) e si scrive il db: vedi WORKFLOW.md, fase 7.
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

STUDIO = Path(__file__).resolve().parent
PAGINA = STUDIO / "pagina"


def mmss(t: float) -> str:
    m, s = divmod(t, 60)
    return f"{int(m):02d}:{s:04.1f}".replace(".", ",")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cartella", type=Path)
    ap.add_argument("--versione", type=int, default=1)
    ap.add_argument("--hf", type=Path, help="progetto HyperFrames, se non è <cartella>/hf")
    a = ap.parse_args()
    cart = a.cartella.resolve()
    pid = json.loads((cart / "video.json").read_text(encoding="utf-8"))["pid"]
    frames = json.loads((cart / "revisione.json").read_text(encoding="utf-8"))
    if not frames:
        sys.exit("revisione.json è vuoto")
    dest = PAGINA / "v" / pid
    dest.mkdir(parents=True, exist_ok=True)
    tmp = cart / ".snap-revisione"
    shutil.rmtree(tmp, ignore_errors=True)
    tempi = ",".join(f"{f['t']:g}" for f in frames)
    npx = "npx.cmd" if sys.platform == "win32" else "npx"
    subprocess.run([npx, "hyperframes", "snapshot", str((a.hf or cart / "hf").resolve()), "--at", tempi, "--no-end", "--keep",
                    "-o", str(tmp)], check=True)
    out = []
    for i, f in enumerate(frames, 1):
        png = tmp / f"at-{f['t']:g}s.png"
        if not png.exists():
            sys.exit(f"Manca il fotogramma {png.name}")
        nome = f"v{a.versione}-f{i:02d}.jpg"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-vf", "scale=540:-2", "-q:v", "4", str(dest / nome)], check=True)
        out.append({"id": f"f{i:02d}", "t": mmss(f["t"]), "scena": f.get("scena", ""), "didascalia": f.get("didascalia", ""),
                    "img": f"v/{pid}/{nome}"})
    voce = cart / "voce" / "voce-montata.wav"
    rev = {"versione": a.versione, "stato": "da-guardare", "fotogrammi": out}
    if voce.exists():
        mp3 = f"voce-v{a.versione}.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(voce), "-b:a", "128k", str(dest / mp3)], check=True)
        rev["voce"] = f"v/{pid}/{mp3}"
        d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(voce)],
                           capture_output=True, text=True).stdout.strip()
        rev["durata"] = f"{float(d):.1f} s".replace(".", ",") if d else ""
    shutil.rmtree(tmp, ignore_errors=True)
    (dest / f"revisione-v{a.versione}.json").write_text(json.dumps({"revisione": rev, "fase": "revisione", "aggiornato": int(__import__("time").time() * 1000)}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({"pid": pid, "file": sorted(p.name for p in dest.iterdir() if p.name.startswith(f"v{a.versione}-") or p.name == rev.get("voce", "").split("/")[-1]),
                      "db": f"progetti/{pid}", "dati": str(dest / f"revisione-v{a.versione}.json")}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
