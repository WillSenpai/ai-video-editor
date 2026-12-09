"""Crea la cartella di un nuovo video dal modello standard.

Uso:
  python nuovo_video.py <pid> "<titolo>"

<pid> è l'id del progetto nella pagina «Studio video» (es. iphone-rate-20261209): la cartella diventa
produzione/<pid>/ con i file del modello (studio-video/modello) e video.json. Non sovrascrive nulla.
"""
import json, shutil, sys, datetime
from pathlib import Path

STUDIO = Path(__file__).resolve().parent
PRODUZIONE = STUDIO.parent


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    pid, titolo = sys.argv[1], sys.argv[2]
    dest = PRODUZIONE / pid
    if dest.exists():
        sys.exit(f"Esiste già: {dest}")
    shutil.copytree(STUDIO / "modello", dest)
    oggi = datetime.date.today().strftime("%d/%m/%Y")
    for f in dest.rglob("*"):
        if f.is_file() and f.suffix in {".md", ".txt", ".json"}:
            t = f.read_text(encoding="utf-8")
            f.write_text(t.replace("{{PID}}", pid).replace("{{TITOLO}}", titolo).replace("{{DATA}}", oggi), encoding="utf-8")
    (dest / "video.json").write_text(json.dumps({"pid": pid, "titolo": titolo, "creato": oggi,
        "fasi": {"idea": "ricevuta", "script": None, "voce": None, "montaggio": None, "revisione": None, "export": None}},
        ensure_ascii=False, indent=1), encoding="utf-8")
    print(dest)


if __name__ == "__main__":
    main()
