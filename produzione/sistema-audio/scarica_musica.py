"""Cerca e scarica musica «no copyright» da YouTube (regole di William, 07/12/2026).

Uso (dalla cartella produzione/sistema-audio, qualunque Python 3.10+; serve yt-dlp nel PATH):
  python scarica_musica.py cerca "halloween spooky orchestra" [-n 10] [--max-sec 600]
  python scarica_musica.py scarica <url> [<url> ...] --dest <cartella> [--nome <file>] [--progetto <nome>]
  python scarica_musica.py info <url>
  python scarica_musica.py importa <cartella>   (reimporta nell'archivio i brani già scaricati)
  python scarica_musica.py esplora <canale> [--max 15] [--parole "spooky,dark"] [--dest <cartella>]
      (canali in config/canali-musica.json: infraction, mokka, macleod, breakingcopyright)

- `cerca` aggiunge sempre «no copyright» alla ricerca e stampa titolo, canale, durata e link.
- `scarica` salva l'mp3 (qualità massima) nella cartella indicata e accanto un .json con
  titolo, canale, link, data e le righe di credito trovate nella descrizione del video.
  Aggiunge una riga a `musica/registro.jsonl` e il credito a `crediti-musica.md` nella cartella,
  poi importa il brano nell'archivio (tipo music, licenza youtube-free-credit) per la ricerca per somiglianza
  (`audio.py musica-analizza`, `simili`, `cerca-musica`). `--no-archivio` salta l'importazione.
- Il credito va sempre in descrizione del post. Il brano non va venduto né monetizzato.
"""
import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

QUI = Path(__file__).resolve().parent
REGISTRO = QUI / "musica" / "registro.jsonl"
CHIAVI_CREDITO = re.compile(
    r"music|musica|track|song|licen|creative ?commons|cc[ -]?by|credit|artist|by |download|"
    r"inaudio|breakingcopyright|free|copyright|http", re.I)


def ytdlp(*args: str) -> str:
    exe = shutil.which("yt-dlp")
    if not exe:
        sys.exit("yt-dlp non trovato nel PATH (winget install yt-dlp.yt-dlp)")
    r = subprocess.run([exe, *args], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        sys.exit(f"yt-dlp ha dato errore:\n{r.stderr.strip()[-1500:]}")
    return r.stdout


def durata(sec) -> str:
    if not sec:
        return "?"
    sec = int(sec)
    return f"{sec // 60}:{sec % 60:02d}"


def nome_file(s: str) -> str:
    s = re.sub(r"[\[\(][^\]\)]*[\]\)]", "", s)          # toglie [No Copyright Music] e simili
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    return re.sub(r"[\s_]+", "-", s.strip()).strip("-")[:70] or "brano"


def righe_credito(descr: str) -> list[str]:
    out = []
    for r in (descr or "").splitlines():
        r = r.strip()
        if r and CHIAVI_CREDITO.search(r) and len(r) < 300:
            out.append(r)
    return out[:25]


def cmd_cerca(a):
    q = a.query if "no copyright" in a.query.lower() else f"{a.query} no copyright"
    dati = json.loads(ytdlp("--flat-playlist", "-J", f"ytsearch{a.n}:{q}"))
    print(f"Ricerca: {q}\n")
    for i, e in enumerate(dati.get("entries") or [], 1):
        d = e.get("duration")
        if a.max_sec and d and d > a.max_sec:
            continue
        url = e.get("url") or f"https://www.youtube.com/watch?v={e.get('id')}"
        print(f"{i:2d}. {e.get('title')}\n    {e.get('channel') or e.get('uploader')} · {durata(d)} · {url}")


def metadati(url: str) -> dict:
    return json.loads(ytdlp("-J", "--no-playlist", url))


def cmd_info(a):
    m = metadati(a.url)
    print(f"{m.get('title')}\n{m.get('channel')} · {durata(m.get('duration'))} · {m.get('webpage_url')}\n")
    print("\n".join(righe_credito(m.get("description"))))


def py_sistema() -> str:
    """Python 3.11 di uv con le dipendenze di audio-pipeline/.deps (lo stesso di audio.cmd)."""
    import os
    p = Path(os.environ.get("APPDATA", "")) / "uv/python/cpython-3.11-windows-x86_64-none/python.exe"
    return str(p) if p.exists() else sys.executable


def importa_archivio(mp3: Path, scheda: dict) -> str:
    cred = scheda["righeCredito"]
    attrib = scheda.get("credito") or " · ".join([f'"{scheda["titolo"]}" · {scheda["canale"]} · {scheda["url"]}'] + cred[:4])
    cmd = [py_sistema(), str(QUI / "audio.py"), "import", str(mp3), "--type", "music",
           "--title", scheda["titolo"] or mp3.stem, "--creator", scheda["canale"] or "sconosciuto",
           "--source-url", scheda["url"], "--license", "youtube-free-credit", "--license-status", "verified",
           "--attribution", attrib, "--tags", "youtube,no-copyright",
           "--evidence-url", scheda["url"],
           "--evidence-note", "William 07/12/2026: musica dei canali «no copyright» ammessa per uso hobby, credito in descrizione"]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace",
                       env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})
    if r.returncode != 0:
        return f"importazione fallita: {r.stderr.strip()[-300:]}"
    try:
        return json.loads(r.stdout).get("assetId", "?")
    except json.JSONDecodeError:
        return r.stdout.strip()[-200:]


def cmd_scarica(a):
    dest = Path(a.dest).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    if a.nome and len(a.url) > 1:
        sys.exit("--nome vale solo con un link alla volta")
    for url in a.url:
        m = metadati(url)
        base = a.nome or nome_file(m.get("title", "brano"))
        mp3 = dest / f"{base}.mp3"
        if mp3.exists() and not a.forza:
            print(f"già presente, salto: {mp3.name} (usa --forza per riscaricare)")
            continue
        ytdlp("--no-playlist", "-f", "bestaudio", "-x", "--audio-format", "mp3", "--audio-quality", "0",
              "--no-mtime", "-o", str(dest / f"{base}.%(ext)s"), url)
        scheda = {
            "file": mp3.name,
            "titolo": m.get("title"),
            "canale": m.get("channel") or m.get("uploader"),
            "canaleUrl": m.get("channel_url") or m.get("uploader_url"),
            "url": m.get("webpage_url") or url,
            "durata": m.get("duration"),
            "pubblicato": m.get("upload_date"),
            "scaricato": dt.date.today().isoformat(),
            "progetto": a.progetto,
            "fonte": "YouTube (estratto audio con yt-dlp)",
            "righeCredito": righe_credito(m.get("description")),
            "credito": (getattr(a, "credito", None) or "{titolo} · {canale} · {url}").format(
                titolo=nome_file(m.get("title") or "").replace("-", " "), canale=m.get("channel") or "",
                url=m.get("webpage_url") or url),
            "uso": "hobby, non monetizzato; credito sempre in descrizione",
        }
        (dest / f"{base}.json").write_text(json.dumps(scheda, ensure_ascii=False, indent=2), encoding="utf-8")
        REGISTRO.parent.mkdir(parents=True, exist_ok=True)
        with REGISTRO.open("a", encoding="utf-8") as f:
            f.write(json.dumps({**scheda, "percorso": str(mp3)}, ensure_ascii=False) + "\n")
        cred = dest / "crediti-musica.md"
        riga = f"- {scheda['titolo']} · {scheda['canale']} · {scheda['url']}"
        testo = cred.read_text(encoding="utf-8") if cred.exists() else "# Crediti musica (da mettere in descrizione)\n\n"
        if riga not in testo:
            cred.write_text(testo + riga + "\n", encoding="utf-8")
        arch = "" if a.no_archivio else f" · archivio: {importa_archivio(mp3, scheda)}"
        print(f"ok: {mp3.name} · {durata(scheda['durata'])} · {scheda['canale']}{arch}")


CANALI = QUI / "config" / "canali-musica.json"
DEST_CATALOGO = QUI / "musica" / "catalogo"


def gia_scaricati() -> set[str]:
    if not REGISTRO.exists():
        return set()
    out = set()
    for r in REGISTRO.read_text(encoding="utf-8").splitlines():
        try:
            out.add(json.loads(r).get("url", ""))
        except json.JSONDecodeError:
            pass
    return out


def candidati(voci: list[dict], conf: dict, parole: list[str], gia: set[str], massimo: int) -> list[dict]:
    """Filtra l'elenco del canale: durata, titoli esclusi, parole chiave; ordina per parole trovate."""
    escl = [e.lower() for e in conf.get("escludiTitoli", [])]
    out = []
    for v in voci:
        t = (v.get("title") or "").lower()
        d = v.get("duration") or 0
        url = v.get("url") or f"https://www.youtube.com/watch?v={v.get('id')}"
        if not (conf.get("durataMin", 60) <= d <= conf.get("durataMax", 480)):
            continue
        if any(e in t for e in escl) or url in gia or f"https://www.youtube.com/watch?v={v.get('id')}" in gia:
            continue
        hit = sum(1 for p in parole if p in t)
        if hit:
            out.append({**v, "url": f"https://www.youtube.com/watch?v={v.get('id')}", "punti": hit})
    out.sort(key=lambda v: -v["punti"])
    return out[:massimo]


def cmd_esplora(a):
    conf = json.loads(CANALI.read_text(encoding="utf-8"))
    ch = conf["canali"].get(a.canale)
    if not ch:
        sys.exit(f"canale sconosciuto: {a.canale} (validi: {', '.join(conf['canali'])})")
    parole = [p.strip().lower() for p in (a.parole.split(",") if a.parole else conf["paroleChiave"]) if p.strip()]
    elenco = json.loads(ytdlp("--flat-playlist", "-J", "--playlist-end", str(a.scorri), ch["url"]))
    scelti = candidati(elenco.get("entries") or [], conf, parole, gia_scaricati(), a.max)
    print(f"{ch['nome']}: {len(elenco.get('entries') or [])} video letti, {len(scelti)} scelti")
    dest = Path(a.dest) if a.dest else DEST_CATALOGO / a.canale
    for v in scelti:
        ns = argparse.Namespace(url=[v["url"]], dest=str(dest), nome=None, progetto=None, forza=False,
                                no_archivio=a.no_archivio, credito=ch.get("credito"))
        try:
            cmd_scarica(ns)
        except SystemExit as e:   # un brano che non si scarica non ferma gli altri
            print(f"saltato {v['url']}: {str(e)[:200]}")


def cmd_importa(a):
    """Importa nell'archivio i brani già scaricati (mp3 + json) di una cartella, anche in sottocartelle."""
    for j in sorted(Path(a.cartella).rglob("*.json")):
        mp3 = j.with_suffix(".mp3")
        if not mp3.exists():
            continue
        scheda = json.loads(j.read_text(encoding="utf-8"))
        print(f"{mp3.name[:60]} → {importa_archivio(mp3, scheda)}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    c = s.add_parser("cerca"); c.add_argument("query"); c.add_argument("-n", type=int, default=10)
    c.add_argument("--max-sec", type=int, default=0); c.set_defaults(f=cmd_cerca)
    i = s.add_parser("info"); i.add_argument("url"); i.set_defaults(f=cmd_info)
    d = s.add_parser("scarica"); d.add_argument("url", nargs="+"); d.add_argument("--dest", required=True)
    d.add_argument("--nome"); d.add_argument("--progetto"); d.add_argument("--forza", action="store_true")
    d.add_argument("--no-archivio", action="store_true")
    d.set_defaults(f=cmd_scarica)
    e = s.add_parser("esplora"); e.add_argument("canale"); e.add_argument("--max", type=int, default=15)
    e.add_argument("--parole"); e.add_argument("--dest"); e.add_argument("--scorri", type=int, default=400,
                                                                         help="quanti video del canale leggere")
    e.add_argument("--no-archivio", action="store_true"); e.set_defaults(f=cmd_esplora)
    m = s.add_parser("importa"); m.add_argument("cartella"); m.set_defaults(f=cmd_importa)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
