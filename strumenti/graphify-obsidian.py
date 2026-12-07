"""Vault Obsidian filtrato del grafo del workspace (graphify-out/graph.json).

Tiene solo il lavoro di William (produzione/, strumenti/, script di motion-knowledge) e scarta librerie di terzi,
backup, materiali scaricati e asset: il grafo intero (~76.000 nodi) è troppo grande da aprire in Obsidian.
Il vault è separato da motion-knowledge e si rigenera da zero a ogni esecuzione.

Uso (dalla radice del workspace, dopo `strumenti\\graphify.cmd update .`):
    "%APPDATA%\\uv\\tools\\graphifyy\\Scripts\\python.exe" strumenti\\graphify-obsidian.py
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent
GRAFO = RADICE / 'graphify-out' / 'graph.json'
VAULT = RADICE / 'graphify-obsidian'
FILTRATO = RADICE / 'graphify-out' / 'graph-obsidian.json'

INCLUDI = re.compile(r'^(produzione/|strumenti/|motion-knowledge/scripts/)')
ESCLUDI = re.compile(r'(/vendor/|/lib/|node_modules|backup|/repertorio-|studio-riferimenti|/assets/|\.min\.js|/renders/|/cache/)')


def tenuto(nodo):
    s = (nodo.get('source_file') or '').replace('\\', '/')
    return bool(INCLUDI.search(s)) and not ESCLUDI.search(s)


def main():
    g = json.loads(GRAFO.read_text(encoding='utf-8'))
    nodi = [n for n in g['nodes'] if tenuto(n)]
    ids = {n['id'] for n in nodi}
    archi = [e for e in g['links'] if e['source'] in ids and e['target'] in ids]
    iper = [h for h in g.get('hyperedges', []) if all(x in ids for x in (h.get('nodes') or []))]
    FILTRATO.write_text(json.dumps({**g, 'nodes': nodi, 'links': archi, 'hyperedges': iper}, ensure_ascii=False), encoding='utf-8')
    print(f'filtrato: {len(nodi)} nodi, {len(archi)} archi (su {len(g["nodes"])} nodi)')

    # conserva le impostazioni di Obsidian (.obsidian/) se il vault esiste già; rigenera tutte le note
    if VAULT.exists():
        for p in VAULT.iterdir():
            if p.name != '.obsidian':
                shutil.rmtree(p) if p.is_dir() else p.unlink()
    r = subprocess.run([sys.executable, '-m', 'graphify', 'export', 'obsidian', '--graph', str(FILTRATO), '--dir', str(VAULT)])
    sys.exit(r.returncode)


if __name__ == '__main__':
    main()
