"""Caption del film Dinoctor dai tempi veri della voce (hf/dati/caption.json): cue di max 3 parole, mai a cavallo di due frasi."""
import json, pathlib
QUI = pathlib.Path(__file__).parent
CAP = json.loads((QUI.parent / "hf/dati/caption.json").read_text(encoding="utf-8"))[:57]
cues = []
for i, g in enumerate(CAP):
    w = [{"word": x["t"].replace("*", ""), "start": round(x["start"], 3), "end": round(min(x["end"], 96.8), 3)} for x in g["words"]]
    n = 3 if len(w) > 4 else len(w)
    for j in range(0, len(w), n):
        pezzo = w[j:j + n]
        if len(pezzo) == 1 and cues and j > 0:
            cues[-1]["words"] += pezzo
        else:
            cues.append({"id": f"cue-{len(cues) + 1}", "words": pezzo})
capt = {"on": True, "cues": cues, "look": {"preset": "dc-cap-plain", "y": 70, "size": 1, "perScreen": 3, "lineWords": 2}}
calls = [{"name": "edit_project", "arguments": {"changes": [{"op": "add", "path": "/captions", "value": capt}], "label": "Claude: caption dai tempi della voce"}}]
(QUI / "c-caption.json").write_text(json.dumps(calls, ensure_ascii=False), encoding="utf-8")
print(len(cues), "cue")
