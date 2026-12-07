"""Connettori delle sorgenti audio (modulo 2).

Regole: solo metadati in blocco; download di UN file alla volta su richiesta, con verifica SHA-256;
URL ammessi solo da host in allowlist; timeout, retry con backoff; nessuna credenziale nei log.
L'indicizzazione di una fonte non è verifica dei diritti: gli asset importati restano pending_review
finché config/fonti.json non contiene una prova primaria per il pacchetto.
"""
from __future__ import annotations

import json
import os
import time
import urllib.parse
import urllib.request
from pathlib import Path

from . import core
from .search import parse_query, score

UA = "audiosys-catalog/0.1 (+local)"
MAX_BYTES = 50 * 1024 * 1024


def fonti() -> dict:
    return core.read_json(core.CONFIG / "fonti.json")


def _check_url(url: str) -> None:
    u = urllib.parse.urlparse(url)
    allowed = fonti()["allowedHosts"]
    if u.scheme != "https" or u.hostname not in allowed:
        raise ValueError(f"URL non ammesso: {url}")


def http_get(url: str, *, timeout: int = 30, retries: int = 3, headers: dict | None = None) -> bytes:
    _check_url(url)
    delay = 1.0
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read(MAX_BYTES + 1)
                if len(data) > MAX_BYTES:
                    raise ValueError("risposta oltre il limite di dimensione")
                return data
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(delay)
                delay *= 2
                continue
            raise RuntimeError(f"HTTP {e.code} da {urllib.parse.urlparse(url).hostname}") from None
        except urllib.error.URLError as e:
            if attempt < retries - 1:
                time.sleep(delay)
                delay *= 2
                continue
            raise RuntimeError(f"rete non raggiungibile: {e.reason}") from None
    raise RuntimeError("tentativi esauriti")


# ------------------------------------------------------------ Open Game SFX Index
def ogsfx_cache() -> Path:
    return core.CACHE / "ogsfx" / "index.json"


def ogsfx_refresh() -> dict:
    """Scarica solo il catalogo metadati (index.json, ~2,5 MB) e ne registra hash e data."""
    cfg = fonti()["ogsfx"]
    data = http_get(cfg["indexUrl"], timeout=60)
    idx = json.loads(data)
    if "sounds" not in idx:
        raise ValueError("index.json senza 'sounds'")
    out = ogsfx_cache()
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(data)
    meta = {"fetchedAt": core.now_iso(), "sha256": core.sha256_file(out), "count": len(idx["sounds"]),
            "version": idx.get("version"), "generatedAt": idx.get("generated_at"), "url": cfg["indexUrl"]}
    core.write_json(out.with_name("index.meta.json"), meta)
    return meta


def ogsfx_load() -> dict:
    p = ogsfx_cache()
    if not p.exists():
        raise FileNotFoundError("indice OGSFX non in cache: eseguire `audio sources refresh ogsfx`")
    return core.read_json(p)


def ogsfx_search(query: str, *, limit: int = 10, exclude_categories=("voiceover",)) -> list[dict]:
    parsed = parse_query(query)
    res = []
    for s in ogsfx_load()["sounds"]:
        if s.get("category") in exclude_categories:
            continue
        # i tag automatici sono rumorosi: titolo, pacchetto e use_cases pesano più dei tag
        hay = " ".join([s["title"], s["title"], s["pack"], s.get("category", ""), " ".join(s.get("use_cases", [])),
                        " ".join(s.get("mood", []))]).lower()
        sc, why = score(parsed, hay, s.get("duration_sec"), None)
        if sc > 0:
            res.append({"origin": "ogsfx", "sourceId": s["id"], "title": s["title"], "pack": s["pack"],
                        "score": round(sc, 2), "why": why, "durationSeconds": s.get("duration_sec"),
                        "license": s.get("license"), "source": s.get("source"),
                        "licenseStatusOnImport": pack_status(s["pack"])})
    res.sort(key=lambda r: (-r["score"], r["durationSeconds"] or 0))
    return res[:limit]


def pack_status(pack: str) -> str:
    ev = fonti()["ogsfx"].get("packEvidence", {}).get(pack)
    return "verified" if ev and ev.get("licenseConfirmed") == "CC0-1.0" else "pending_review"


def ogsfx_import(source_id: str, *, type: str = "sfx", tags=(), intensity=None, functions=(), dry_run=False,
                 archive=None) -> dict:
    from . import registry
    entry = next((s for s in ogsfx_load()["sounds"] if s["id"] == source_id), None)
    if not entry:
        raise KeyError(f"id non presente nell'indice: {source_id}")
    fmt = next(f for f in ("wav", "flac", "ogg", "mp3") if entry.get(f"download_url_{f}"))
    url, expected = entry[f"download_url_{fmt}"], entry.get(f"sha256_{fmt}")
    if dry_run:
        return {"status": "dry-run", "url": url, "expectedSha256": expected}
    (core.CACHE / "download").mkdir(parents=True, exist_ok=True)
    dl = core.safe_child(core.CACHE / "download", f"{registry.slug(source_id)}.{fmt}")
    dl.parent.mkdir(parents=True, exist_ok=True)
    data = http_get(url)
    dl.write_bytes(data)
    got = core.sha256_file(dl)
    if expected and got != expected:
        dl.unlink()
        raise RuntimeError(f"checksum diverso dall'indice per {source_id}")
    status = pack_status(entry["pack"])
    pe = fonti()["ogsfx"].get("packEvidence", {}).get(entry["pack"])
    evidence = [{"type": "index_declaration", "url": f"https://github.com/{fonti()['ogsfx']['repo']}",
                 "date": core.now_iso()[:10], "note": f"index.json dichiara {entry.get('license')}; sha256 corrispondente"}]
    if pe:
        evidence.append({"type": "pack_page", "url": pe["url"], "date": pe["checkedAt"], "note": pe["method"]})
    r = registry.import_file(dl, type=type, title=entry["title"], tags=list(tags) + [entry["pack"], entry.get("category", "")],
                             mood=entry.get("mood", []), functions=functions, intensity=intensity,
                             source={"kind": "ogsfx", "sourceUrl": url, "sourceAssetId": source_id, "pack": entry["pack"],
                                     "pageUrl": entry.get("source"), "retrievedAt": core.now_iso()},
                             creator="Kenney" if "kenney" in (entry.get("source") or "") else None,
                             license=entry.get("license", "unknown"),
                             license_url="https://creativecommons.org/publicdomain/zero/1.0/",
                             license_status=status, evidence=evidence, archive=archive)
    return r


# ------------------------------------------------------------ Openverse (solo metadati)
def openverse_search(query: str, *, licenses: str = "cc0,by", page_size: int = 10, category: str | None = None) -> list[dict]:
    params = {"q": query, "license": licenses, "page_size": str(page_size)}
    if category:
        params["category"] = category
    url = "https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode(params)
    headers = {}
    tok = os.environ.get("OPENVERSE_TOKEN")  # opzionale, mai salvato su file
    if tok:
        headers["Authorization"] = f"Bearer {tok}"
    d = json.loads(http_get(url, headers=headers))
    out = []
    for r in d.get("results", []):
        out.append({"origin": "openverse", "sourceId": r["id"], "title": r.get("title"), "creator": r.get("creator"),
                    "license": f"CC-{r.get('license', '').upper()}-{r.get('license_version')}" if r.get("license") != "cc0" else "CC0-1.0",
                    "licenseUrl": r.get("license_url"), "landingUrl": r.get("foreign_landing_url"),
                    "fileUrl": r.get("url"), "provider": r.get("provider"),
                    "durationSeconds": (r.get("duration") or 0) / 1000 or None,
                    "attribution": r.get("attribution"),
                    "note": "metadati Openverse: verificare la pagina d'origine; il file può essere un'anteprima",
                    "licenseStatusOnImport": "pending_review"})
    return out
