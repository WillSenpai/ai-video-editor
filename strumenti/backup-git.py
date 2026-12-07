"""Backup su GitHub (repository privato) del codice e dei testi del workspace.

Uso:  python strumenti/backup-git.py            sceglie i file, controlla, fa commit e push
      python strumenti/backup-git.py --prova    mostra soltanto cosa entrerebbe

La cartella git sta FUORI dal workspace (~/.backup-git), così il workspace non diventa un repository:
i lavori in background continuano a lavorare sul posto, con node_modules, Blender e gli asset.
Entrano solo file di testo (codice, configurazioni, copioni, note) fino a 2 MB. Niente media, modelli,
programmi, librerie di terzi, archivi di suoni con licenza, libri. Un file che sembra contenere una chiave resta fuori.
"""
import os, re, subprocess, sys, datetime

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GITDIR = os.path.join(os.path.expanduser('~'), '.backup-git', 'ai-video-editor.git')
REPO = 'WillSenpai/ai-video-editor'

CARTELLE_MAI = {'node_modules', '.git', '.pylib', '.deps', 'vendor', 'upstream', '__pycache__', '.hyperframes', 'graphify-out',
                'graphify-obsidian', '.playwright-mcp', '.venv', 'venv', '.cache', 'cache', 'dist', 'build', 'renders', 'runs',
                '.thumbnails', 'emoji', 'lottie'}
PERCORSI_MAI = ('telegram-emoji-dl', 'motion-knowledge', 'produzione/ore-libere-hf', 'produzione/showreel-hf',
                'strumenti/blender/blender-', 'strumenti/whisper', 'strumenti/realesrgan', 'strumenti/ritaglio',
                'strumenti/allineamento', 'produzione/risorse/libri', 'produzione/risorse/svg',
                'produzione/repertorio-lemo-opuscar/sorgenti', 'produzione/sistema-audio/archivio',
                'produzione/sistema-audio/fonti')
EST_SI = {'.py', '.mjs', '.cjs', '.js', '.ts', '.tsx', '.jsx', '.sh', '.ps1', '.cmd', '.bat', '.vbs', '.html', '.css', '.scss',
          '.md', '.txt', '.json', '.yaml', '.yml', '.toml', '.glsl', '.frag', '.vert', '.srt', '.ass', '.vtt', '.cube', '.csv'}
MAX_FILE = 2 * 1024 * 1024
MAX_TOTALE = 600 * 1024 * 1024
SEGRETI = re.compile(
    r"(sk-ant-[A-Za-z0-9_-]{20,}|\bsk-[A-Za-z0-9]{32,}|ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AIza[0-9A-Za-z_-]{35}"
    r"|\bAKIA[0-9A-Z]{16}\b|BEGIN [A-Z ]*PRIVATE KEY|\b\d{8,10}:AA[A-Za-z0-9_-]{30,}|xox[baprs]-[A-Za-z0-9-]{20,}"
    r"|eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}"
    r"|(?i:(api[_-]?key|api[_-]?hash|secret|token|password|passwd)[\"']?\s*[:=]\s*[\"'][A-Za-z0-9_\-\.\/+]{16,}[\"']))")


def scegli():
    scelti, sospetti, grandi = [], [], []
    for base, cartelle, file in os.walk(RADICE):
        rel = os.path.relpath(base, RADICE).replace('\\', '/')
        rel = '' if rel == '.' else rel + '/'
        cartelle[:] = [c for c in cartelle
                       if c not in CARTELLE_MAI and not (rel + c).startswith(PERCORSI_MAI)
                       and not os.path.exists(os.path.join(base, c, '.git'))          # altri repository
                       and not (rel.rstrip('/').split('/')[-1] == 'lib' and c in ('three', 'gsap'))   # copie di librerie
                       and not os.path.islink(os.path.join(base, c)) and not os.path.isjunction(os.path.join(base, c))]
        if rel.startswith('.claude/') or rel == '.claude/':          # di .claude entrano solo le skill
            if rel == '.claude/':
                cartelle[:] = [c for c in cartelle if c == 'skills']
                file = []
        libreria = rel.rstrip('/').split('/')[-1] == 'lib'
        for f in file:
            r, p, n = rel + f, os.path.join(base, f), f.lower()
            if r.startswith(PERCORSI_MAI) or (libreria and re.search(r'(\.min\.|three\.|gsap|lottie)', n)):
                continue
            if n.startswith('.env') or n == 'settings.local.json' or n.endswith(('.pem', '.key', '.session')) or 'credential' in n:
                sospetti.append(r); continue
            if os.path.splitext(n)[1] not in EST_SI and n not in ('.gitignore', '.graphifyignore'):
                continue
            s = os.path.getsize(p)
            if s > MAX_FILE:
                grandi.append(r); continue
            if SEGRETI.search(open(p, encoding='utf-8', errors='ignore').read()):
                sospetti.append(r); continue
            scelti.append((s, r))
    return sorted(scelti, key=lambda x: x[1]), sospetti, grandi


def git(*args, **kw):
    return subprocess.run(['git', f'--git-dir={GITDIR}', f'--work-tree={RADICE}', *args], check=True,
                          text=True, encoding='utf-8', **kw)


def main():
    scelti, sospetti, grandi = scegli()
    totale = sum(s for s, _ in scelti)
    print(f'{len(scelti)} file, {totale / 1e6:.1f} MB; fuori perché troppo grandi: {len(grandi)}')
    for r in sospetti:
        print('  escluso (possibile chiave):', r)
    if totale > MAX_TOTALE:
        sys.exit('Totale oltre il limite: controlla le esclusioni.')
    if '--prova' in sys.argv:
        for s, r in sorted(scelti, reverse=True)[:20]:
            print(f'  {s / 1e3:8.0f} KB  {r}')
        return

    if not os.path.isdir(GITDIR):
        os.makedirs(os.path.dirname(GITDIR), exist_ok=True)
        subprocess.run(['git', 'init', '-q', '--bare', '-b', 'main', GITDIR], check=True)
        git('config', 'core.bare', 'false')
        git('config', 'core.autocrlf', 'false')
        git('config', 'core.longpaths', 'true')
        git('remote', 'add', 'origin', f'https://github.com/{REPO}.git')

    visibilita = subprocess.run(['gh', 'repo', 'view', REPO, '--json', 'visibility', '-q', '.visibility'],
                                capture_output=True, text=True).stdout.strip()
    if visibilita != 'PRIVATE':
        sys.exit(f'Il repository {REPO} non risulta privato ({visibilita or "non trovato"}): non invio nulla.')

    git('read-tree', '--empty')          # l'indice riparte da zero: i file tolti o esclusi spariscono dal backup
    git('--literal-pathspecs', 'add', '-f', '--pathspec-from-file=-', input=''.join(r + '\n' for _, r in scelti))
    cambiato = subprocess.run(['git', f'--git-dir={GITDIR}', f'--work-tree={RADICE}', 'diff', '--cached', '--quiet'],
                              capture_output=True).returncode != 0
    if cambiato:
        git('commit', '-q', '-m', f'Backup del workspace {datetime.datetime.now():%d/%m/%Y %H:%M}')
    git('push', '-q', '-u', 'origin', 'main')
    print('Backup inviato.' if cambiato else 'Nessuna novità; remoto allineato.')


if __name__ == '__main__':
    main()
