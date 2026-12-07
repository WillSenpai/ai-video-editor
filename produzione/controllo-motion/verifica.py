"""Controlla una scheda di scena senza dipendenze esterne."""

import argparse
from collections import Counter
from itertools import combinations
import json
from pathlib import Path


SCHEMA = Path(__file__).with_name("scena.schema.json")
TYPE = {"object": dict, "array": list, "string": str, "integer": int}


def validate(value, schema, path="$"):
    """Applica il sottoinsieme di JSON Schema usato nella scheda."""
    expected = schema.get("type")
    if expected and type(value) is not TYPE[expected]:
        return [f"{path}: tipo atteso {expected}"]
    if "enum" in schema and value not in schema["enum"]:
        return [f"{path}: valore ammesso tra {schema['enum']}"]
    if type(value) is int and value < schema.get("minimum", value):
        return [f"{path}: valore sotto il minimo"]
    if isinstance(value, str) and not value.strip():
        return [f"{path}: testo vuoto"]
    if isinstance(value, list):
        if not schema.get("minItems", 0) <= len(value) <= schema.get("maxItems", len(value)):
            return [f"{path}: cardinalità non valida"]
        return [
            error
            for index, entry in enumerate(value)
            for error in validate(entry, schema.get("items", {}), f"{path}[{index}]")
        ]
    if isinstance(value, dict):
        errors = [f"{path}.{key}: campo obbligatorio" for key in schema.get("required", []) if key not in value]
        for key, field in schema.get("properties", {}).items():
            if key in value:
                errors.extend(validate(value[key], field, f"{path}.{key}"))
        return errors
    return []


def intersects(first, second):
    return first["start_ms"] < second["end_ms"] and second["start_ms"] < first["end_ms"]


def boxes_overlap(a, b):
    x, y, width, height = a
    other_x, other_y, other_width, other_height = b
    return (
        x < other_x + other_width and other_x < x + width
        and y < other_y + other_height and other_y < y + height
    )


def check(data):
    errors, warnings = [], []
    sources = Counter()
    prior_scene = None
    family_run = 0
    for scene in data["scenes"]:
        scene_id = scene["id"]
        start, end = scene["start_ms"], scene["end_ms"]
        if end <= start:
            errors.append(f"{scene_id}: intervallo scena vuoto o invertito")
        if prior_scene and start < prior_scene["end_ms"]:
            errors.append(f"{scene_id}: scene sovrapposte o fuori ordine")
        family_run = (
            family_run + 1 if prior_scene and prior_scene["family"] == scene["family"] else 1
        )
        if family_run == 3:
            warnings.append(f"{scene_id}: tre scene consecutive con famiglia {scene['family']}")
        prior_scene = scene
        cues = {cue["id"]: cue for cue in scene["cues"]}
        sources.update(cue["source"] for cue in scene["cues"])
        for kind in ("cues", "events", "text"):
            entries = scene.get(kind, [])
            if len({item["id"] for item in entries}) != len(entries):
                errors.append(f"{scene_id}: identificatori duplicati in {kind}")
            for item in entries:
                if not start <= item["start_ms"] < item["end_ms"] <= end:
                    errors.append(f"{scene_id}/{item['id']}: intervallo fuori scena o invertito")
        for event in scene["events"]:
            label = f"{scene_id}/{event['id']}"
            cue = cues.get(event["cue"])
            if not cue:
                errors.append(f"{label}: cue assente ({event['cue']})")
                continue
            delta = event["start_ms"] - cue["start_ms"]
            if abs(delta) > 150 and not event.get("sync_reason"):
                warnings.append(f"{label}: inizio a {delta:+d} ms dal cue, motivazione assente")
        texts = scene.get("text", [])
        for item in texts:
            label = f"{scene_id}/{item['id']}"
            duration = item["end_ms"] - item["start_ms"]
            if duration > 0:
                cps = len(item["text"].strip()) * 1000 / duration
                if duration < 650 or cps > 20:
                    warnings.append(f"{label}: leggibilità temporale da verificare ({duration} ms, {cps:.1f} caratteri/s)")
            if "box" in item:
                x, y, width, height = item["box"]
                if not width or not height or x + width > data["width"] or y + height > data["height"]:
                    warnings.append(f"{label}: area dichiarata vuota o fuori fotogramma")
        for a, b in combinations(texts, 2):
            if "box" in a and "box" in b and intersects(a, b) and boxes_overlap(a["box"], b["box"]):
                if not (a.get("overlap_reason") and b.get("overlap_reason")):
                    warnings.append(f"{scene_id}: possibile collisione tra {a['id']} e {b['id']}")
    if len({scene["id"] for scene in data["scenes"]}) != len(data["scenes"]):
        errors.append("Identificatori di scena duplicati")
    manual = [
        "Riprodurre con audio per verificare sincronismo, ritmo e fluidità.",
        "Controllare fotogrammi effettivi su schermo piccolo, contrasto e collisioni.",
        "Valutare se il movimento chiarisce il contenuto e migliora la variante di riferimento.",
    ]
    return {
        "revision": data["revision"], "scene_count": len(data["scenes"]),
        "event_count": sum(len(scene["events"]) for scene in data["scenes"]),
        "text_blocks": sum(len(scene.get("text", [])) for scene in data["scenes"]),
        "text_blocks_with_box": sum(
            "box" in item for scene in data["scenes"] for item in scene.get("text", [])
        ),
        "cue_sources": dict(sources), "errors": errors, "warnings": warnings, "manual": manual,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path, help="Scheda JSON di produzione")
    args = parser.parse_args()
    try:
        data = json.loads(args.file.read_text(encoding="utf-8-sig"))
        schema = json.loads(SCHEMA.read_text(encoding="utf-8-sig"))
        errors = validate(data, schema)
        result = {"errors": errors} if errors else check(data)
    except (OSError, ValueError) as exc:
        result = {"errors": [str(exc)]}
    print(json.dumps(result, ensure_ascii=True, indent=2))
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
