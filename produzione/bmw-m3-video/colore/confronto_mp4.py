"""MP4 di confronto dell'abbinamento colore: riferimento | prima | dopo, una inquadratura dopo l'altra (1920×1080, 30 fps).
Uso: python confronto_mp4.py   (dalla cartella produzione/bmw-m3-video/colore)"""
import subprocess, tempfile, os
from pathlib import Path

QUI = Path(__file__).resolve().parent
RIP = QUI.parent / 'riprese'
RIF = 'm3_basso'
CLIP = ['m3_allontana', 'm3_retro', 's3_orbita']
FONT = 'C\\:/Windows/Fonts/arialbd.ttf'
TAG = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']


def esc(p): return str(p).replace('\\', '/').replace(':', '\\:')


def etichetta(testo, x):
    return (f"drawtext=fontfile='{FONT}':text='{testo}':x={x}+(540-text_w)/2:y=30:fontsize=34:fontcolor=white:"
            f"box=1:boxcolor=black@0.55:boxborderw=12")


pezzi = []
with tempfile.TemporaryDirectory() as td:
    for i, c in enumerate(CLIP):
        n = len(list((RIP / c).glob('f*.png')))
        lut = esc(QUI / f'{c}.cube')
        filtro = (
            f"[0:v]scale=540:960,setsar=1[r];"
            f"[1:v]split[a][b];[a]scale=540:960,setsar=1[p];"
            f"[b]format=gbrpf32le,lut3d=file='{lut}':interp=tetrahedral,format=rgb24,scale=540:960,setsar=1[d];"
            f"[r][p][d]hstack=inputs=3,pad=1920:1080:(ow-iw)/2:110:color=0x101114,"
            f"{etichetta('RIFERIMENTO', 150)},{etichetta('PRIMA', 690)},{etichetta('DOPO', 1230)},"
            f"drawtext=fontfile='{FONT}':text='{c}  abbinata a  {RIF}':x=(w-text_w)/2:y=1080-0:fontsize=1:fontcolor=black@0,"
            f"drawtext=fontfile='{FONT}':text='{i + 1}/3  {c}':x=40:y=1035:fontsize=28:fontcolor=0xd8d8d8,"
            f"scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[v]")
        out = os.path.join(td, f'{i}.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y',
                        '-framerate', '30', '-stream_loop', '-1', '-i', str(RIP / RIF / 'f%04d.png'),
                        '-framerate', '30', '-i', str(RIP / c / 'f%04d.png'),
                        '-filter_complex', filtro, '-map', '[v]', '-frames:v', str(n),
                        '-c:v', 'libx264', '-crf', '18', '-preset', 'slow'] + TAG + [out], check=True)
        pezzi.append(out)
    lista = os.path.join(td, 'lista.txt')
    Path(lista).write_text(''.join(f"file '{p}'\n" for p in pezzi), encoding='utf-8')
    finale = QUI / 'confronto-abbinamento.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', str(finale)], check=True)
    print('ok:', finale)
