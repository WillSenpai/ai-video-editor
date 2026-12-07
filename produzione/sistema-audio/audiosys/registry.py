"""Registro centrale delle risorse audio (modulo 1) e acquisizione locale (modulo 3).

- Originali immutabili, indirizzati per contenuto: archivio/originali/<sha[:2]>/<sha>.<ext>
- Una scheda JSON per asset (fonte di verità): archivio/schede/<assetId>.json
- Indice SQLite ricostruibile: archivio/catalogo.sqlite (rebuild_index)
"""
from __future__ import annotations

import json
import re
import shutil
import sqlite3
import stat
from pathlib import Path

from . import core
from .licensing import LICENSE_STATUSES, PERMISSION_VALUES, PERMISSIONS, permissions_for

SCHEMA_VERSION = 1
TYPES = ("sfx", "music", "voice", "ambience", "derived")
AUDIO_EXT = {".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac", ".aif", ".aiff", ".opus"}


def paths(archive: Path | None = None) -> dict:
    a = Path(archive or core.ARCHIVE)
    return {"root": a, "originals": a / "originali", "cards": a / "schede", "db": a / "catalogo.sqlite",
            "derived": a / "derivati"}


def slug(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:40] or "asset"


# ---------------------------------------------------------------- validazione
def validate(card: dict) -> list[str]:
    """Validazione dello schema v1 (vedi schema/asset.schema.json). Restituisce gli errori."""
    err = []
    for k in ("schemaVersion", "assetId", "type", "title", "source", "licensing", "file", "createdAt"):
        if k not in card:
            err.append(f"campo mancante: {k}")
    if err:
        return err
    if card["schemaVersion"] != SCHEMA_VERSION:
        err.append(f"schemaVersion {card['schemaVersion']} non supportata")
    if card["type"] not in TYPES:
        err.append(f"type non valido: {card['type']}")
    lic = card["licensing"]
    if lic.get("licenseStatus") not in LICENSE_STATUSES:
        err.append(f"licenseStatus non valido: {lic.get('licenseStatus')}")
    for p in PERMISSIONS:
        v = lic.get("permissions", {}).get(p)
        if v not in PERMISSION_VALUES:
            err.append(f"permesso {p} non valido: {v}")
    if lic.get("licenseStatus") == "verified" and not lic.get("evidence"):
        err.append("licenseStatus=verified senza prove (evidence)")
    f = card["file"]
    if not re.fullmatch(r"[0-9a-f]{64}", f.get("sha256", "")):
        err.append("sha256 non valido")
    if not isinstance(f.get("durationSeconds"), (int, float)) or f["durationSeconds"] <= 0:
        err.append("durationSeconds non valido")
    if not isinstance(card.get("tags", []), list):
        err.append("tags deve essere una lista")
    return err


# ---------------------------------------------------------------- indice SQLite
DDL = """
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS assets(
  assetId TEXT PRIMARY KEY, sha256 TEXT UNIQUE NOT NULL, type TEXT NOT NULL, title TEXT,
  license TEXT, licenseStatus TEXT, durationSeconds REAL, intensity TEXT,
  searchText TEXT, card TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ix_type ON assets(type);
"""


def connect(archive: Path | None = None) -> sqlite3.Connection:
    p = paths(archive)
    p["root"].mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p["db"])
    con.executescript(DDL)
    con.execute("INSERT OR REPLACE INTO meta VALUES('schemaVersion', ?)", (str(SCHEMA_VERSION),))
    return con


def search_text(card: dict) -> str:
    parts = [card.get("title", ""), card["type"], " ".join(card.get("tags", [])), " ".join(card.get("mood", [])),
             " ".join(card.get("functions", [])), card.get("description", ""),
             card.get("source", {}).get("pack") or ""]
    return " ".join(parts).lower()


def _index(con: sqlite3.Connection, card: dict) -> None:
    con.execute("INSERT OR REPLACE INTO assets VALUES(?,?,?,?,?,?,?,?,?,?)", (
        card["assetId"], card["file"]["sha256"], card["type"], card["title"],
        card["licensing"].get("license"), card["licensing"].get("licenseStatus"),
        card["file"]["durationSeconds"], card.get("intensity"), search_text(card),
        json.dumps(card, ensure_ascii=False)))


def save_card(card: dict, archive: Path | None = None, con: sqlite3.Connection | None = None) -> None:
    errors = validate(card)
    if errors:
        raise ValueError(f"scheda {card.get('assetId')} non valida: {errors}")
    card["updatedAt"] = core.now_iso()
    core.write_json(paths(archive)["cards"] / f"{card['assetId']}.json", card)
    own = con is None
    con = con or connect(archive)
    _index(con, card)
    con.commit()
    if own:
        con.close()


def rebuild_index(archive: Path | None = None) -> dict:
    """Ricostruisce SQLite dalle schede JSON (le schede sono la fonte di verità)."""
    p = paths(archive)
    if p["db"].exists():
        p["db"].unlink()
    con = connect(archive)
    n, bad = 0, []
    for f in sorted(p["cards"].glob("*.json")):
        card = core.read_json(f)
        e = validate(card)
        if e:
            bad.append({"card": f.name, "errors": e})
            continue
        _index(con, card)
        n += 1
    con.commit()
    con.close()
    return {"indexed": n, "invalid": bad}


def get(asset_id: str, archive: Path | None = None) -> dict:
    f = paths(archive)["cards"] / f"{asset_id}.json"
    if not f.exists():
        raise KeyError(f"asset non trovato: {asset_id}")
    return core.read_json(f)


def all_cards(archive: Path | None = None) -> list[dict]:
    return [core.read_json(f) for f in sorted(paths(archive)["cards"].glob("*.json"))]


def find_by_sha(sha: str, archive: Path | None = None) -> dict | None:
    con = connect(archive)
    row = con.execute("SELECT card FROM assets WHERE sha256=?", (sha,)).fetchone()
    con.close()
    return json.loads(row[0]) if row else None


def store_path(card: dict, archive: Path | None = None) -> Path:
    return paths(archive)["root"] / card["file"]["storePath"]


# ---------------------------------------------------------------- importazione
def import_file(src: Path, *, type: str, title: str | None = None, tags=(), mood=(), functions=(),
                intensity: str | None = None, description: str = "", source: dict | None = None,
                license: str = "unknown", license_url: str | None = None, license_status: str = "unknown",
                evidence: list | None = None, attribution_text: str | None = None,
                content_id_risk: str = "unknown", creator: str | None = None, analyze: bool = True,
                dry_run: bool = False, archive: Path | None = None) -> dict:
    """Importa un file locale: copia immutabile, scheda, indice. Idempotente (dedup su SHA-256)."""
    src = Path(src).resolve(strict=True)
    if src.suffix.lower() not in AUDIO_EXT:
        raise ValueError(f"estensione non audio: {src.suffix}")
    if type not in TYPES:
        raise ValueError(f"type non valido: {type}")
    sha = core.sha256_file(src)
    existing = find_by_sha(sha, archive)
    loc = core.rel_to_workspace(src)
    if existing:
        if loc not in existing.get("locations", []):
            existing.setdefault("locations", []).append(loc)
            if not dry_run:
                save_card(existing, archive)
        return {"status": "duplicate", "assetId": existing["assetId"], "card": existing}
    probe = core.ffprobe(src)
    p = paths(archive)
    rel_store = f"originali/{sha[:2]}/{sha}{src.suffix.lower()}"
    perms = permissions_for(license)
    attribution_required = perms.pop("attributionRequired")
    card = {
        "schemaVersion": SCHEMA_VERSION,
        "assetId": f"{type}-{slug(title or src.stem)}-{sha[:8]}",
        "type": type, "title": title or src.stem, "description": description,
        "tags": sorted(set(t.lower() for t in tags)), "mood": list(mood), "functions": list(functions),
        "intensity": intensity,
        "source": {"kind": "local", "creator": creator, **(source or {})},
        "licensing": {
            "license": license, "licenseUrl": license_url, "licenseStatus": license_status,
            "permissions": perms, "attributionRequired": attribution_required,
            "attributionText": attribution_text, "contentIdRisk": content_id_risk,
            "evidence": evidence or [], "verifiedAt": None, "restrictions": [],
        },
        "file": {"sha256": sha, "storePath": rel_store, "originalName": src.name,
                 "sizeBytes": src.stat().st_size, **probe},
        "locations": [loc],
        "analysis": None, "timing": None,
        "usage": [], "ratings": [], "rejectedReasons": [],
        "createdAt": core.now_iso(),
    }
    if license_status == "verified":
        card["licensing"]["verifiedAt"] = core.now_iso()
    if dry_run:
        return {"status": "dry-run", "assetId": card["assetId"], "card": card}
    dest = p["root"] / rel_store
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        shutil.copy2(src, dest)
        dest.chmod(stat.S_IREAD)  # originale immutabile (sola lettura)
    if core.sha256_file(dest) != sha:
        raise RuntimeError("copia corrotta: checksum diverso")
    if analyze:
        card = analyze_card(card, archive)
    save_card(card, archive)
    return {"status": "imported", "assetId": card["assetId"], "card": card}


def analyze_card(card: dict, archive: Path | None = None, music: bool | None = None) -> dict:
    from . import analysis
    f = store_path(card, archive)
    tech = analysis.technical(f)
    card["analysis"] = {"technical": tech, "analyzedAt": core.now_iso()}
    card["timing"] = {k + "Seconds": v for k, v in tech["onset"].items()}
    if music if music is not None else card["type"] == "music":
        card["analysis"]["musical"] = analysis.musical(f)
    return card


def integrity_check(archive: Path | None = None) -> dict:
    """Ricalcola gli SHA-256 degli originali e segnala file mancanti o alterati."""
    bad, ok = [], 0
    for card in all_cards(archive):
        f = store_path(card, archive)
        if not f.exists():
            bad.append({"assetId": card["assetId"], "problem": "file mancante"})
        elif core.sha256_file(f) != card["file"]["sha256"]:
            bad.append({"assetId": card["assetId"], "problem": "checksum diverso"})
        else:
            ok += 1
    return {"ok": ok, "problems": bad}


def set_license(asset_id: str, *, status: str, evidence: dict | None = None, note: str | None = None,
                archive: Path | None = None) -> dict:
    if status not in LICENSE_STATUSES:
        raise ValueError(f"stato non valido: {status}")
    card = get(asset_id, archive)
    lic = card["licensing"]
    if evidence:
        lic["evidence"].append(evidence)
    lic["licenseStatus"] = status
    if status == "verified":
        lic["verifiedAt"] = core.now_iso()
    if note:
        lic.setdefault("notes", []).append({"at": core.now_iso(), "note": note})
    save_card(card, archive)
    return card


def record_usage(asset_id: str, production: str, role: str, archive: Path | None = None) -> None:
    card = get(asset_id, archive)
    card["usage"].append({"production": production, "role": role, "at": core.now_iso()})
    save_card(card, archive)
