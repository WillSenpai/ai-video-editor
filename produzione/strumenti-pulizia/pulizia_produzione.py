"""Pulizia settimanale di «produzione»: elimina solo file intermedi, copie e cache che si possono rigenerare
(regole scelte da William il 02/12/2026).

Uso:
  python pulizia_produzione.py            → prova: elenca cosa eliminerebbe, non tocca niente
  python pulizia_produzione.py --esegui   → elimina e scrive il registro in strumenti-pulizia/registro/AAAA-MM-GG_HHMM.txt

Regole (solo dentro produzione/):
 1. Fotogrammi Blender: le cartelle frames/ dei concept della Motion Design Challenge, se nella stessa cartella
    c'è un MP4 di prova più recente dell'ultimo fotogramma (il render è finito).
 2. Copie rigenerabili: i clip e i fotogrammi hero copiati in motion-design-challenge/showcase*/assets
    (li ricrea «node showcase/build.mjs»), i siti di revisione in motion-design-challenge/previews/sito-*
    (li ricrea «python lib/pagina-revisione.py»).
 3. Cache: .hyperframes/artifacts, .hyperframes/cache, .hyperframes/preview, __pycache__, i log dei render
    (renders/render-*.log).
 4. Prove MP4: in ogni cartella renders/ restano le ultime due prova-vX.Y.mp4 (con le loro copie -web e i
    .verifica.json); le più vecchie vengono eliminate.
 5. Cartelle rimaste vuote.
Protezioni: niente che sia stato modificato nelle ultime 24 ore (lavori in corso); mai toccati lo stato di
HyperFrames Studio (.hyperframes/video-state*, history-id, backup), originali, sorgenti, voci, ambienti Python.
"""
import argparse, os, re, shutil, sys, time
from datetime import datetime
from pathlib import Path

PROD = Path(__file__).resolve().parents[1]
RECENTE = 24 * 3600
SALTA = {'node_modules', '.venv', '.deps', '.pylib', 'site-packages', 'vendor', '.git'}
ora = time.time()


def ultima_modifica(p: Path) -> float:
    if p.is_file():
        return p.stat().st_mtime
    m = p.stat().st_mtime
    for r, ds, fs in os.walk(p):
        for f in fs:
            try:
                m = max(m, os.path.getmtime(os.path.join(r, f)))
            except OSError:
                pass
    return m


def peso(p: Path) -> int:
    if p.is_file():
        return p.stat().st_size
    return sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(p) for f in fs if os.path.exists(os.path.join(r, f)))


def cammina(radice: Path):
    for r, ds, fs in os.walk(radice):
        ds[:] = [d for d in ds if d not in SALTA]
        yield Path(r), ds, fs


def versione(nome: str):
    m = re.match(r'prova-v([\d.]+?)(-web)?\.(mp4|verifica\.json)$', nome)
    return tuple(int(x) for x in m.group(1).split('.')) if m else None


def candidati():
    out = []   # (percorso, motivo)
    mdc = PROD / 'motion-design-challenge'
    # 1. fotogrammi Blender con render finito
    for fr in mdc.glob('*-backgrounds/*/frames'):
        mp4 = list((fr.parent / 'renders').glob('prova-v*.mp4'))
        if mp4 and max(p.stat().st_mtime for p in mp4) > ultima_modifica(fr):
            out.append((fr, 'fotogrammi Blender: MP4 già fatto'))
    # 2. copie rigenerabili
    for a in mdc.glob('showcase*/assets/*'):
        if a.suffix in ('.mp4', '.png'):
            out.append((a, 'copia per lo showcase (la ricrea build.mjs)'))
    for s in (mdc / 'previews').glob('sito-*'):
        out.append((s, 'sito di revisione (lo ricrea pagina-revisione.py)'))
    # 3. cache e log, 4. prove vecchie
    for r, ds, fs in cammina(PROD):
        if r.name == '.hyperframes':
            for d in ('artifacts', 'cache', 'preview'):
                if (r / d).exists():
                    out.append((r / d, 'cache di HyperFrames'))
            ds[:] = []
            continue
        if r.name == '__pycache__':
            out.append((r, 'cache di Python')); ds[:] = []; continue
        if r.name == 'renders':
            for f in fs:
                if re.match(r'render-.*\.log$', f):
                    out.append((r / f, 'log di render'))
            vers = sorted({versione(f) for f in fs if versione(f)}, reverse=True)
            tenute = set(vers[:2])
            for f in fs:
                v = versione(f)
                if v and v not in tenute:
                    out.append((r / f, 'prova oltre le ultime due'))
    # protezione: niente di recente
    return [(p, m) for p, m in out if p.exists() and ora - ultima_modifica(p) > RECENTE]


def vuote():
    out = []
    for r, ds, fs in cammina(PROD):
        if r.name == '.hyperframes' or '.hyperframes' in r.parts:
            continue
        if r != PROD and not any(r.iterdir()):
            out.append(r)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--esegui', action='store_true', help='elimina davvero (senza: solo elenco)')
    a = ap.parse_args()
    righe, totale = [], 0
    for p, motivo in candidati():
        b = peso(p); totale += b
        righe.append(f'{b / 1048576:9.1f} MB  {p.relative_to(PROD)}  ({motivo})')
        if a.esegui:
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    if a.esegui:
        for _ in range(3):   # anche le cartelle che si svuotano dopo
            for v in vuote():
                righe.append(f'{0:9.1f} MB  {v.relative_to(PROD)}  (cartella vuota)'); v.rmdir()
    else:
        righe += [f'{0:9.1f} MB  {v.relative_to(PROD)}  (cartella vuota)' for v in vuote()]
    testo = f"Pulizia di produzione · {datetime.now():%d/%m/%Y %H:%M} · {'ESEGUITA' if a.esegui else 'PROVA (niente eliminato)'}\n" \
            f"{len(righe)} elementi · {totale / 1073741824:.2f} GB\n\n" + '\n'.join(righe) + '\n'
    if a.esegui:
        reg = PROD / 'strumenti-pulizia' / 'registro'; reg.mkdir(parents=True, exist_ok=True)
        (reg / f'{datetime.now():%Y-%m-%d_%H%M}.txt').write_text(testo, encoding='utf-8')
    if sys.stdout:   # con pythonw (attività pianificata) non c'è console
        sys.stdout.reconfigure(encoding='utf-8')
        print(testo)


if __name__ == '__main__':
    main()
