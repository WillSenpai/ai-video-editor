"""Esegue in blocco chiamate a Dinoctor (MCP) da un file JSON, con output corto per risparmiare token.

uso:  python dino.py chiamate.json [--max 300] [--out cartella_immagini]
      chiamate.json = [{"name": "tool", "arguments": {...}}, ...]
Una chiamata con "as": "x" salva gli id del risultato (x.text, x.id, x.member...) da usare dopo come {{x.text}}.
Una chiamata con "save": "file.txt" salva il testo intero in quel file invece di stamparlo.
Si ferma al primo errore solo se la chiamata ha "stop": true.
"""
import json, os, subprocess, sys, base64, time, pathlib

PORTA = pathlib.Path(os.environ["LOCALAPPDATA"]) / "Packages/Dinoctor.Dinoctor-VideoMaker_h1mfanjp332qy/LocalCache/Roaming/Dinoctor/port"


def main():
    args = sys.argv[1:]
    file = args[0]
    mx = int(args[args.index("--max") + 1]) if "--max" in args else 300
    out = pathlib.Path(args[args.index("--out") + 1]) if "--out" in args else pathlib.Path(file).parent
    out.mkdir(parents=True, exist_ok=True)
    calls = json.loads(pathlib.Path(file).read_text(encoding="utf-8"))
    env = dict(os.environ, DINOCTOR_PORT=os.environ.get("DINOCTOR_PORT") or (PORTA.read_text().strip() if PORTA.exists() else "47323"))
    p = subprocess.Popen("npx -y dinoctor-mcp", shell=True, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.DEVNULL, text=True, encoding="utf-8")
    n = [0]

    def rq(method, params):
        n[0] += 1
        p.stdin.write(json.dumps({"jsonrpc": "2.0", "id": n[0], "method": method, "params": params}) + "\n")
        p.stdin.flush()
        while True:
            line = p.stdout.readline()
            if not line:
                raise RuntimeError("server chiuso")
            try:
                m = json.loads(line)
            except ValueError:
                continue
            if m.get("id") == n[0]:
                return m

    rq("initialize", {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "dino.py", "version": "1"}})
    p.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n")
    p.stdin.flush()
    errori = 0
    var = {}
    for i, c in enumerate(calls):
        a = json.dumps(c.get("arguments", {}), ensure_ascii=False)
        for k, v in var.items():
            a = a.replace("{{" + k + "}}", str(v))
        r = rq("tools/call", {"name": c["name"], "arguments": json.loads(a)})
        tag = c.get("tag", "")
        if "error" in r:
            errori += 1
            print(f"[{i}] {c['name']} {tag} ERRORE {json.dumps(r['error'])[:mx]}")
            if c.get("stop"):
                break
            continue
        res = r["result"]
        testo = "\n".join(x.get("text", "") for x in res.get("content", []) if x.get("type") == "text")
        for x in res.get("content", []):
            if x.get("type") == "image":
                f = out / f"{c.get('img', 'img')}-{int(time.time() * 1000)}.{x['mimeType'].split('/')[1]}"
                f.write_bytes(base64.b64decode(x["data"]))
                testo = f"IMMAGINE {f}\n" + testo
        if res.get("isError"):
            errori += 1
            print(f"[{i}] {c['name']} {tag} ERRORE {testo[:mx]}")
            if c.get("stop"):
                break
            continue
        if c.get("as"):
            try:
                d = json.loads(testo)
                for k in ("text", "id", "shot", "element", "member"):
                    if isinstance(d.get(k), str):
                        var[f"{c['as']}.{k}"] = d[k]
                if isinstance(d.get("text"), dict) and d["text"].get("id"):
                    var[f"{c['as']}.text"] = d["text"]["id"]
            except ValueError:
                pass
        if c.get("save"):
            pathlib.Path(c["save"]).write_text(testo, encoding="utf-8")
            print(f"[{i}] {c['name']} {tag} -> {c['save']} ({len(testo)} car.)")
        elif not c.get("quiet"):
            print(f"[{i}] {c['name']} {tag} {' '.join(testo.split())[:mx]}")
    p.kill()
    print(f"fatto: {len(calls)} chiamate, {errori} errori")


if __name__ == "__main__":
    main()
