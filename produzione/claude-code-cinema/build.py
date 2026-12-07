from pathlib import Path
import base64
import json
base = Path(__file__).resolve().parent
production = base.parent
def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))
scenes = load(base / "scene.json")
segments = load(production / "claude-code-trascrizione.json")
audio = base64.b64encode((production / "motion-system/apertura-camera/voce.m4a").read_bytes()).decode("ascii")
page = (base / "template.html").read_text(encoding="utf-8-sig")
for name, data in {"SCENES":json.dumps(scenes,ensure_ascii=False), "SEGMENTS":json.dumps(segments,ensure_ascii=False), "AUDIO":"data:audio/mp4;base64,"+audio}.items():
    page = page.replace(f"__{name}__",data)
(base / "index.html").write_text(page,encoding="utf-8")
