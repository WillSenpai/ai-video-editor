"""Import one selected Openverse result with attribution into a local library."""
import argparse
import hashlib
import json
from pathlib import Path
import urllib.parse
import urllib.request
import uuid
parser = argparse.ArgumentParser()
parser.add_argument("candidates", type=Path)
parser.add_argument("id")
parser.add_argument("library", type=Path)
args = parser.parse_args()
data = json.loads(args.candidates.read_text(encoding="utf-8"))
matches = [r for s in data["searches"] for r in s["results"] if r["id"] == args.id]
if not matches:
    raise SystemExit("ID non trovato nel report.")
record = matches[0]
url = record["url"]
if urllib.parse.urlparse(url).scheme not in ("http", "https"):
    raise SystemExit("URL audio non supportato.")
folder = args.library.resolve() / uuid.uuid4().hex
folder.mkdir(parents=True)
extension = Path(urllib.parse.urlparse(url).path).suffix.lower()
if extension not in (".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aiff"):
    extension = ".audio"
temporary = folder / ("source" + extension + ".part")
try:
    with urllib.request.urlopen(url, timeout=60) as source, temporary.open("wb") as target:
        while chunk := source.read(1024 * 1024):
            target.write(chunk)
    final = folder / ("source" + extension)
    temporary.rename(final)
    record["local_file"] = final.name
    record["sha256"] = hashlib.sha256(final.read_bytes()).hexdigest()
    (folder / "credits.json").write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
    print(final)
except Exception:
    temporary.unlink(missing_ok=True)
    raise
