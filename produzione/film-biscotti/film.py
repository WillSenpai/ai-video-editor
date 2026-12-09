"""Film «Pasta frolla» (09/12/2026): montaggio delle clip girate da William e caricate in Dinoctor.

William: «editami tutto il video che trovi su Dinoctor come se fosse un film, usa tutte le clip»; poi «tieni i dialoghi».
Le sorgenti sono le tre clip iPhone (HEVC 10 bit, HLG) nella cartella asset di Dinoctor: non si toccano.

uso:  python film.py prepara     audio delle sorgenti in sorgenti/*.wav (una volta)
      python film.py taglia      clip/NN.mp4 (video graduato 24 fps, muto) + clip/NN.wav (dialogo) + dati/montaggio.json
      python film.py taglia 7    solo la clip 7

Ogni momento di dialogo è (sorgente, inizio, fine) presi dalla trascrizione; i tagli si agganciano alle pause vere
dell'audio (inviluppo RMS), così nessuna parola resta tagliata. I «ponti» sono inquadrature senza dialogo, accelerate,
che aprono i capitoli sotto la musica.
"""
import json, os, subprocess, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent / "audio-pipeline" / ".deps"))
import numpy as np

QUI = pathlib.Path(__file__).parent
ASSET = pathlib.Path(os.environ['LOCALAPPDATA']) / 'Packages/Dinoctor.Dinoctor-VideoMaker_h1mfanjp332qy/LocalCache/Roaming/Dinoctor/data/assets'
SRC = {'A': ASSET / 'mxfzb4ml-IMG_3901.MOV', 'B': ASSET / 'mxfzbns6-IMG_3903.MOV', 'C': ASSET / 'mxfzcr66-IMG_3904.MOV'}
FPS = 24
SR = 48000

# HLG → SDR Rec.709 (tonemap hable, provato a confronto con il clip semplice che brucia i bianchi), poi il «look»:
# bilanciamento caldo, S-curve morbida, saturazione contenuta, vignetta e grana leggera da pellicola.
LOOK = ("zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,"
        "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
        "eq=gamma=1.28:contrast=1.06:saturation=1.1,"        # tra tre varianti a confronto: la più calda e luminosa
        "colortemperature=temperature=4700:mix=0.5,"
        "curves=r='0/0.03 1/1':b='0/0 1/0.94',"
        "vignette=angle=PI/6,noise=alls=4:allf=t")

PAUSA_MAX = 2.2      # dentro un dialogo una pausa più lunga si toglie: la clip si spezza e cambia inquadratura
ALTERNA = {'pieno': 'stretto', 'stretto': 'pieno', 'mani': 'pieno'}

# ------------------------------------------------------------------ il film
# capitoli: (titolo, sottotitolo). Momenti: ('d', sorgente, inizio, fine, inquadratura) dialogo;
# ('p', sorgente, inizio, durata_sorgente, velocità, inquadratura) ponte muto sotto la musica.
# inquadratura: 'pieno' | 'stretto' (1,25x sui volti e le mani) | 'mani' (1,5x in basso) — alternate a ogni stacco.
FILM = [
    ('cap', 'I', 'Gli ingredienti'),
    ('p', 'A', 14, 16, 4, 'pieno'),
    ('d', 'A', 0.0, 11.9, 'pieno'),
    ('d', 'A', 123.4, 128.3, 'stretto'),
    ('d', 'A', 141.0, 154.7, 'pieno'),
    ('d', 'A', 202.7, 213.7, 'stretto'),
    ('cap', 'II', "L'impasto"),
    ('p', 'A', 380, 40, 5, 'mani'),
    ('d', 'A', 262.7, 280.7, 'pieno'),
    ('d', 'A', 282.7, 299.7, 'stretto'),
    ('d', 'A', 317.7, 361.7, 'pieno'),
    ('p', 'A', 420, 30, 5, 'mani'),
    ('d', 'A', 571.7, 586.7, 'stretto'),
    ('d', 'A', 600.7, 607.7, 'pieno'),
    ('d', 'A', 644.7, 653.0, 'stretto'),
    ('d', 'A', 675.7, 699.7, 'pieno'),
    ('p', 'A', 715, 45, 5, 'mani'),
    ('d', 'A', 765.7, 795.7, 'stretto'),
    ('cap', 'III', 'La sfoglia'),
    ('p', 'B', 0, 22, 4, 'mani'),
    ('d', 'B', 22.8, 32.7, 'pieno'),
    ('d', 'B', 44.3, 75.0, 'stretto'),
    ('d', 'B', 79.5, 104.8, 'pieno'),
    ('d', 'B', 105.1, 107.5, 'stretto'),
    ('d', 'B', 121.1, 122.7, 'stretto'),
    ('cap', 'IV', 'Le formine'),
    ('p', 'B', 125, 15, 3, 'mani'),
    ('d', 'B', 140.5, 144.8, 'pieno'),
    ('d', 'B', 151.3, 158.7, 'stretto'),
    ('d', 'B', 181.4, 183.2, 'pieno'),
    ('d', 'B', 200.0, 205.7, 'stretto'),
    ('p', 'B', 230, 50, 5, 'mani'),
    ('d', 'B', 285.5, 298.5, 'pieno'),
    ('d', 'B', 314.7, 322.5, 'stretto'),
    ('d', 'B', 362.3, 371.4, 'pieno'),
    ('p', 'B', 380, 100, 6, 'mani'),
    ('d', 'B', 487.6, 545.2, 'stretto'),
    ('d', 'B', 552.2, 554.8, 'pieno'),
    ('d', 'B', 573.6, 579.6, 'pieno'),
    ('p', 'B', 590, 60, 5, 'mani'),
    ('d', 'B', 725.9, 765.6, 'stretto'),
    ('d', 'B', 900.5, 904.7, 'pieno'),
    ('d', 'B', 919.3, 920.9, 'stretto'),
    ('d', 'B', 946.7, 967.5, 'pieno'),
    ('p', 'B', 990, 90, 6, 'mani'),
    ('cap', 'V', 'Il forno'),
    ('d', 'B', 658.6, 692.3, 'stretto'),
    ('p', 'C', 0, 18.4, 1, 'pieno'),
]

INQ = {  # crop sul fotogramma 1080x1920 (dopo la rotazione)
    'pieno': None,
    'stretto': (864, 1536, 108, 120),     # 1,25x, un po' alto: volti e mani
    'mani': (720, 1280, 180, 560),        # 1,5x in basso: il tavolo
}


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode:
        raise SystemExit(f'errore: {" ".join(map(str, cmd))[:300]}\n{r.stderr[-1500:]}')
    return r


def prepara():
    (QUI / 'sorgenti').mkdir(exist_ok=True)
    for k, p in SRC.items():
        out = QUI / 'sorgenti' / f'{k}.wav'
        if not out.exists():
            sh(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(p), '-vn', '-ac', '1', '-ar', str(SR), str(out)])
        print('audio', k, out)


def inviluppo(k):
    import soundfile as sf
    x, sr = sf.read(QUI / 'sorgenti' / f'{k}.wav', dtype='float32')
    h = sr // 100                                    # finestre da 10 ms
    n = len(x) // h
    rms = np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(rms)
    soglia = np.percentile(db, 30) + 9               # rumore di fondo + 9 dB
    return db > soglia


def aggancia(voce, a, b):
    """Allarga [a, b] fino alla pausa più vicina (almeno 0,25 s sotto soglia), massimo 1,2 s per lato."""
    i, j = int(a * 100), int(b * 100)
    def pausa_prima(i):
        for s in range(i, max(i - 120, 25), -1):
            if not voce[s - 25:s].any():
                return s - 8
        return i - 15
    def pausa_dopo(j):
        for s in range(j, min(j + 120, len(voce) - 25)):
            if not voce[s:s + 25].any():
                return s + 12
        return j + 25
    return max(0, pausa_prima(i)) / 100, pausa_dopo(j) / 100


def vf(inq, velocita=1):
    f = []
    if velocita != 1:
        f.append(f'setpts=PTS/{velocita}')
    c = INQ[inq]
    if c:
        f.append(f'crop={c[0]}:{c[1]}:{c[2]}:{c[3]},scale=1080:1920:flags=lanczos')
    f.append(LOOK)
    f.append(f'fps={FPS}')
    return ','.join(f)


def pezzi(voce, a, b):
    """Parti parlate di [a, b]: si spezza dove c'è una pausa più lunga di PAUSA_MAX (ne restano 0,35 s per lato)."""
    m = voce[int(a * 100):int(b * 100)]
    out, inizio, s = [], 0, 0
    while s < len(m):
        if not m[s]:
            e = s
            while e < len(m) and not m[e]:
                e += 1
            if (e - s) / 100 > PAUSA_MAX and s > 0 and e < len(m):
                out.append((a + inizio / 100, a + (s + 35) / 100))
                inizio = e - 35
            s = e
        else:
            s += 1
    out.append((a + inizio / 100, b))
    return [(x, y) for x, y in out if y - x > 0.6]


def codifica(job):
    k, a, b, inq, vel, nome, audio = job
    sh(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', str(SRC[k]),
        '-an', '-vf', vf(inq, vel), '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', str(QUI / 'clip' / f'{nome}.mp4')])
    if audio:   # dialogo: passa-alto per il rimbombo del tavolo, riduzione del fruscio, livello -20 LUFS
        sh(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', str(SRC[k]),
            '-vn', '-af', 'highpass=f=90,afftdn=nf=-30,loudnorm=I=-20:TP=-3:LRA=9,afade=t=in:d=0.04,'
            f'afade=t=out:st={max(0, b - a - 0.08):.3f}:d=0.08', '-ac', '2', '-ar', str(SR), str(QUI / 'clip' / f'{nome}.wav')])
    return nome


def taglia(solo=None):
    from concurrent.futures import ThreadPoolExecutor
    (QUI / 'clip').mkdir(exist_ok=True)
    (QUI / 'dati').mkdir(exist_ok=True)
    env, montaggio, jobs, n = {}, [], [], 0
    for m in FILM:
        if m[0] == 'cap':
            montaggio.append({'tipo': 'capitolo', 'numero': m[1], 'titolo': m[2]})
            continue
        if m[0] == 'd':
            _, k, a, b, inq = m
            if k not in env:
                env[k] = inviluppo(k)
            a2, b2 = aggancia(env[k], a, b)
            for x, y in pezzi(env[k], a2, b2):
                n += 1
                nome = f'{n:02d}'
                montaggio.append({'tipo': 'dialogo', 'clip': nome, 'sorgente': k, 'inizio': round(x, 2), 'fine': round(y, 2),
                                  'durata': round(y - x, 2), 'inquadratura': inq})
                jobs.append((k, x, y, inq, 1, nome, True))
                inq = ALTERNA[inq]
        else:
            _, k, a, dur, vel, inq = m
            n += 1
            nome = f'{n:02d}'
            montaggio.append({'tipo': 'ponte', 'clip': nome, 'sorgente': k, 'inizio': a, 'fine': a + dur, 'velocita': vel,
                              'durata': round(dur / vel, 2), 'inquadratura': inq})
            jobs.append((k, a, a + dur, inq, vel, nome, False))
    (QUI / 'dati' / 'montaggio.json').write_text(json.dumps(montaggio, indent=1, ensure_ascii=False), encoding='utf-8')
    tot = sum(v['durata'] for v in montaggio if 'durata' in v)
    print(f'montaggio: {n} clip, {tot / 60:.1f} min senza titoli', flush=True)
    if solo == 0:
        return
    jobs = [j for j in jobs if solo is None or int(j[5]) == solo]
    with ThreadPoolExecutor(4) as ex:
        for nome in ex.map(codifica, jobs):
            print('ok', nome, flush=True)



# ------------------------------------------------------------------ timeline e musica
APERTURA = 4.0       # titolo del film su nero
CARTELLO = 2.4       # cartello di capitolo su nero
FINE = 4.0           # «Fine»
BRANI = [('Carefree', 'musica/Carefree.mp3'), ('Easy Lemon', 'musica/Easy-Lemon.mp3'), ('Wholesome', 'musica/Wholesome.mp3')]
DIALOGO_DB = 8.5     # le clip di dialogo sono a -20 LUFS: +7 dB con limitatore a -3 dBFS → circa -14
MUSICA_PIENA_DB = -2.5
MUSICA_SOTTO_DB = -15.5


def leggi_audio(percorso):
    import soundfile as sf
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(percorso), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                       capture_output=True)
    return np.frombuffer(r.stdout, dtype=np.float32).reshape(-1, 2).copy()


def timeline():
    """Posizioni assolute di cartelli e clip (dati/timeline.json), dialoghi a livello, musica con ducking già applicato."""
    import soundfile as sf
    m = json.loads((QUI / 'dati' / 'montaggio.json').read_text(encoding='utf-8'))
    (QUI / 'audio').mkdir(exist_ok=True)
    t, voci, capitoli = APERTURA, [], [0.0]
    for v in m:
        if v['tipo'] == 'capitolo':
            voci.append({**v, 'start': round(t, 3), 'durata': CARTELLO})
            capitoli.append(t)
            t += CARTELLO
        else:
            dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                        str(QUI / 'clip' / f"{v['clip']}.mp4")], capture_output=True, text=True).stdout)
            dur = round(dur * 30) / 30         # a fotogrammi da 30: così la stessa timeline vale anche in Dinoctor
            voci.append({**v, 'start': round(t, 4), 'durata': round(dur, 4)})
            if v['tipo'] == 'ponte':
                capitoli.append(t)           # anche l'inizio di un ponte (senza dialogo) è un buon punto di cambio brano
            if v['tipo'] == 'dialogo':
                sh(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(QUI / 'clip' / f"{v['clip']}.wav"), '-af',
                    f'volume={DIALOGO_DB}dB,alimiter=limit=0.7:attack=2:release=60:level=disabled', str(QUI / 'audio' / f"d{v['clip']}.wav")])
            t += dur
    fine_clip = t
    totale = t + FINE
    # musica: un brano per parte; il cambio cade sull'ultimo cartello o ponte prima della fine naturale del brano
    sezioni, inizio = [], 0.0
    for i, (titolo, f) in enumerate(BRANI):
        x = leggi_audio(QUI / f)
        lun = len(x) / SR
        if i == len(BRANI) - 1 or inizio + lun >= totale:
            fine = totale
        else:
            cand = [c for c in capitoli if inizio + 30 < c <= inizio + lun - 1]
            fine = max(cand) if cand else inizio + lun - 1
        sezioni.append((titolo, f, inizio, min(fine, inizio + lun)))
        inizio = sezioni[-1][3]
        if inizio >= totale - 0.1:
            break
    # inviluppo del ducking (10 ms): pieno su cartelli e ponti, sotto i dialoghi; 0,35 s prima e 0,6 s dopo
    n = int(totale * 100) + 1
    g = np.full(n, MUSICA_PIENA_DB, dtype=np.float32)
    for v in voci:
        if v['tipo'] == 'dialogo':
            a, b = int((v['start'] - 0.35) * 100), int((v['start'] + v['durata'] + 0.6) * 100)
            g[max(0, a):min(n, b)] = MUSICA_SOTTO_DB
    k = np.ones(40, dtype=np.float32) / 40          # rampe morbide da 0,4 s
    g = np.convolve(np.pad(g, (20, 19), mode='edge'), k, mode='valid')
    musiche = []
    for j, (titolo, f, a, b) in enumerate(sezioni):
        x = leggi_audio(QUI / f)[:int((b - a) * SR)]
        tt = a + np.arange(len(x)) / SR
        gain = 10 ** (np.interp(tt, np.arange(n) / 100, g[:n]) / 20)
        dur = len(x) / SR
        fi, fo = (0.0 if j == 0 else 1.2), (2.5 if j == len(sezioni) - 1 else 1.2)
        env = np.clip(np.minimum((np.arange(len(x)) / SR) / max(fi, 1e-3) if fi else 1, (dur - np.arange(len(x)) / SR) / fo), 0, 1)
        y = x * (gain * env)[:, None]
        nome = f'musica-{j + 1}.wav'
        sf.write(QUI / 'audio' / nome, y, SR, subtype='PCM_16')
        musiche.append({'titolo': titolo, 'file': f'audio/{nome}', 'start': round(a, 3), 'durata': round(dur, 3)})
    out = {'totale': round(totale, 3), 'fine_clip': round(fine_clip, 3), 'apertura': APERTURA, 'fine': FINE,
           'voci': voci, 'musiche': musiche}
    (QUI / 'dati' / 'timeline.json').write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f'timeline: {totale / 60:.2f} min; musica: ' + ', '.join(f"{x['titolo']} {x['start']:.0f}-{x['start'] + x['durata']:.0f} s" for x in musiche))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'taglia'
    if cmd == 'prepara':
        prepara()
    elif cmd == 'timeline':
        timeline()
    else:
        taglia(int(sys.argv[2]) if len(sys.argv) > 2 else None)
