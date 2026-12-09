#!/usr/bin/env python3
"""Immagini reali per i video: Wikimedia Commons, worldvectorlogo (marchi) e Fluent Emoji 3D (Microsoft, MIT).

Ogni file scaricato viene registrato in <cartella>/SOURCES.jsonl (fonte, autore, licenza, pagina), da cui
`crediti` genera il testo per la descrizione del post. Solo libreria standard. Esempi:

  python fonti_immagini.py cerca commons "Lingotto 1930" [-n 15]
  python fonti_immagini.py prendi commons "File:Xxx.jpg" --nome lingotto --out <cartella> [--larghezza 1600]
  python fonti_immagini.py prendi marchio zalando --out <cartella>          # cdn.worldvectorlogo.com/logos/<slug>.svg
  python fonti_immagini.py cerca fluent "gift"                              # nomi degli emoji 3D
  python fonti_immagini.py prendi fluent "Wrapped gift" --out <cartella>    # PNG 3D 256x256
  python fonti_immagini.py crediti <cartella>                               # righe di credito per la descrizione

Regole: niente materiale con licenza non chiara (il comando si ferma); i marchi solo per identificare il negozio,
sfocati, senza suggerire affiliazione. Le foto di Commons in pubblico dominio non richiedono credito ma lo scriviamo.
"""
import argparse, json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

UA = "AIVideoEditor-immagini/1.0 (uso personale)"
FLUENT_RAW = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets"
FLUENT_TREE = "https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/main?recursive=1"
CACHE = Path(__file__).with_name("fluent-indice.json")


def get(url, timeout=90):
    # Commons risponde 429 se le richieste sono troppo fitte: aspetta (Retry-After o attesa crescente) e riprova
    for prova in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or prova == 5:
                raise
            attesa = int(e.headers.get("Retry-After") or 0) or 5 * 2 ** prova
            print(f"  … {e.code}, riprovo tra {attesa} s", file=sys.stderr)
            time.sleep(min(attesa, 120))


def getjson(url):
    return json.loads(get(url).decode("utf-8", "replace"))


def pulisci(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", str(s or ""))).strip()


def registra(out, rec):
    with open(Path(out) / "SOURCES.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")


# ---------------------------------------------------------------- Commons
def commons_info(titolo, larghezza=None):
    p = {"action": "query", "titles": titolo, "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "format": "json"}
    if larghezza:
        p["iiurlwidth"] = larghezza
    pg = next(iter(getjson("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p))["query"]["pages"].values()))
    if "imageinfo" not in pg:
        sys.exit(f"non trovato su Commons: {titolo}")
    return pg["imageinfo"][0]


def cerca_commons(q, n):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": n,
        "prop": "imageinfo", "iiprop": "size|extmetadata", "format": "json"})
    pagine = getjson(url).get("query", {}).get("pages", {})
    for p in sorted(pagine.values(), key=lambda p: p.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {})
        data = pulisci(em.get("DateTimeOriginal", {}).get("value", ""))[:20]
        print(f"{p['title']}\t{ii.get('width')}x{ii.get('height')}\t{em.get('LicenseShortName', {}).get('value', '?')}\t{data}")


def prendi_commons(titolo, nome, out, larghezza):
    titolo = titolo if titolo.startswith("File:") else "File:" + titolo
    ii = commons_info(titolo, larghezza)
    em = {k: pulisci(v.get("value")) for k, v in ii.get("extmetadata", {}).items()}
    lic = em.get("LicenseShortName")
    if not lic:
        sys.exit(f"licenza non chiara per {titolo}: non lo uso")
    url = ii.get("thumburl") or ii["url"]
    ext = Path(urllib.parse.urlparse(url).path).suffix.lower()
    dest = Path(out) / f"{nome}{ext}"
    dest.write_bytes(get(url))
    registra(out, {"file": dest.name, "fonte": "Wikimedia Commons", "titolo": titolo, "pagina": ii.get("descriptionurl"),
                   "autore": em.get("Artist") or em.get("Credit") or "sconosciuto", "licenza": lic, "licenza_url": em.get("LicenseUrl"),
                   "attribuzione": em.get("AttributionRequired"), "data": em.get("DateTimeOriginal"), "descrizione": (em.get("ImageDescription") or "")[:200]})
    print(f"{dest}  [{lic}] {em.get('Artist', '')[:60]}")


# ---------------------------------------------------------------- worldvectorlogo
def prendi_marchio(slug, nome, out):
    url = f"https://cdn.worldvectorlogo.com/logos/{slug}.svg"
    dati = get(url)
    if b"<svg" not in dati[:2000]:
        sys.exit(f"logo non trovato: {url} (cerca lo slug su https://worldvectorlogo.com/search/...)")
    dest = Path(out) / f"{nome or slug}.svg"
    dest.write_bytes(dati)
    registra(out, {"file": dest.name, "fonte": "worldvectorlogo", "pagina": f"https://worldvectorlogo.com/logo/{slug}", "autore": "titolare del marchio",
                   "licenza": "marchio registrato: solo per identificare, sfocato, nessuna affiliazione", "marchio": True})
    print(dest)


# ---------------------------------------------------------------- Fluent Emoji 3D
def fluent_indice():
    if not CACHE.exists():
        alb = getjson(FLUENT_TREE)["tree"]
        png = sorted(t["path"] for t in alb if re.search(r"/3D/[^/]+_3d\.png$", t["path"]))
        CACHE.write_text(json.dumps(png, indent=0), encoding="utf-8")
    return json.loads(CACHE.read_text(encoding="utf-8"))


def cerca_fluent(q):
    for p in fluent_indice():
        if q.lower() in p.lower():
            print(p.split("/")[1], "\t", p)


def prendi_fluent(nome_emoji, nome, out):
    trovati = [p for p in fluent_indice() if p.split("/")[1].lower() == nome_emoji.lower()]
    trovati = [p for p in trovati if "Default" in p] or trovati
    if not trovati:
        sys.exit(f"emoji Fluent non trovato: {nome_emoji} (usa `cerca fluent`)")
    p = trovati[0]
    dest = Path(out) / f"{nome or re.sub(r'[^a-z0-9]+', '-', nome_emoji.lower()).strip('-')}.png"
    dest.write_bytes(get(f"{FLUENT_RAW}/{urllib.parse.quote(p[len('assets/'):])}"))
    registra(out, {"file": dest.name, "fonte": "Microsoft Fluent Emoji 3D", "pagina": "https://github.com/microsoft/fluentui-emoji",
                   "autore": "Microsoft", "licenza": "MIT"})
    print(dest)


# ---------------------------------------------------------------- crediti
def crediti(cartella):
    righe, visti = [], set()
    for r in map(json.loads, open(Path(cartella) / "SOURCES.jsonl", encoding="utf-8")):
        if r["file"] in visti:
            continue
        visti.add(r["file"])
        if r["fonte"] == "Wikimedia Commons":
            righe.append(f"- {r['titolo'][5:]}: {r['autore']}, {r['licenza']}, via Wikimedia Commons ({r['pagina']})")
    if any(json.loads(l)["fonte"].startswith("Microsoft") for l in open(Path(cartella) / "SOURCES.jsonl", encoding="utf-8")):
        righe.append("- Emoji 3D: Microsoft Fluent Emoji (MIT)")
    print("\n".join(righe))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    c = sp.add_parser("cerca"); c.add_argument("fonte", choices=["commons", "fluent"]); c.add_argument("q"); c.add_argument("-n", type=int, default=12)
    p = sp.add_parser("prendi"); p.add_argument("fonte", choices=["commons", "marchio", "fluent"]); p.add_argument("id")
    p.add_argument("--nome"); p.add_argument("--out", required=True); p.add_argument("--larghezza", type=int, default=1600)
    k = sp.add_parser("crediti"); k.add_argument("cartella")
    a = ap.parse_args()
    if a.cmd == "cerca":
        cerca_commons(a.q, a.n) if a.fonte == "commons" else cerca_fluent(a.q)
    elif a.cmd == "prendi":
        Path(a.out).mkdir(parents=True, exist_ok=True)
        {"commons": lambda: prendi_commons(a.id, a.nome or re.sub(r"\W+", "-", a.id.lower())[:40], a.out, a.larghezza),
         "marchio": lambda: prendi_marchio(a.id, a.nome, a.out), "fluent": lambda: prendi_fluent(a.id, a.nome, a.out)}[a.fonte]()
    else:
        crediti(a.cartella)
