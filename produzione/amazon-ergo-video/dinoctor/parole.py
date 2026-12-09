"""Scrive in Dinoctor durata esatta e tempi delle parole (da hf/dati/caption.json) per le inquadrature indicate."""
import json, pathlib, sys
QUI = pathlib.Path(__file__).parent
CAP = json.loads((QUI.parent / "hf/dati/caption.json").read_text(encoding="utf-8"))
R = json.loads((QUI / "righe.json").read_text(encoding="utf-8"))
quali = [int(x) for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else range(len(R))
ch = []
for k in quali:
    r = R[k]; a, b = r["frasi"]; t0 = r["da"]
    w = [{"word": x["t"].replace("*", ""), "start": round(max(0, x["start"] - t0), 3), "end": round(min(r["secondi"], x["end"] - t0), 3)}
         for i in range(a, b + 1) for x in CAP[i]["words"]]
    ch += [{"op": "replace", "path": f"/scenes/0/shots/{k}/seconds", "value": r["secondi"]},
           {"op": "replace", "path": f"/scenes/0/shots/{k}/voiceWords", "value": w}]
calls = [{"name": "edit_project", "arguments": {"changes": ch, "label": "Claude: tempi delle parole dalla voce montata"}}]
(QUI / "c-parole.json").write_text(json.dumps(calls, ensure_ascii=False), encoding="utf-8")
print(len(ch), "modifiche")
