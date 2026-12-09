"""Costruisce il film «Pasta frolla» DENTRO Dinoctor (William, 09/12/2026: «io lo volevo su Dinoctor direttamente»).

Legge dati/timeline.json (stessi tagli, capitoli e durate del montaggio fatto con film.py) e scrive le chiamate MCP
per il driver dino.py:
- una scena per capitolo (più «Apertura» e «Fine»); il primo shot di ogni capitolo è il cartello (preset dc-chapter);
- ogni clip è uno shot con il video originale caricato in Dinoctor: kit.cutFrom = fotogramma d'inizio (30 fps),
  seconds = durata; l'inquadratura stretta o sulle mani è lo zoom dell'elemento video (size, x, y);
- dialoghi: audio del video acceso; ponti: audio spento, sotto c'è solo la musica;
- musica: un solo file (le tre parti unite, ducking già applicato sui dialoghi) caricato come musica con duck 0.

uso:  python dino_film.py   → dinoctor/chiamate-*.json, poi  python ../amazon-ergo-video/dinoctor/dino.py <file>
"""
import json, copy, pathlib, subprocess, sys

QUI = pathlib.Path(__file__).parent
TL = json.loads((QUI / 'dati' / 'timeline.json').read_text(encoding='utf-8'))
MEDIA = {'A': ('IMG_3901', '/assets/mxfzb4ml-IMG_3901.MOV', 833.108333),
         'B': ('IMG_3903', '/assets/mxfzbns6-IMG_3903.MOV', 1088.223333),
         'C': ('IMG_3904', '/assets/mxfzcr66-IMG_3904.MOV', 18.5017)}
# zoom dell'elemento video: stesse inquadrature di film.py (crop 1,25x in alto e 1,5x sul tavolo)
ZOOM = {'pieno': (100, 50, 50), 'stretto': (125, 50, 54.7), 'mani': (150, 50, 31.25)}
# look: caldo e contrastato come la versione HF (curva, vignetta, grana leggera)
LOOK = {'grain': {'on': True, 'amount': 14, 'size': 1},
        'vignette': {'on': True, 'amount': 45, 'softness': 62, 'tone': 'darker'},
        'curve': {'on': True, 'shadows': 0.03, 'mids': 0.04, 'highlights': 0.0, 'contrast': 18, 'brightness': 4}}

BASE = {  # copiato da get_shot dello shot originale (stile docu, studio neutro)
    'lens': {'target': 'lead', 'distance': 10, 'blur': 3.9, 'range': 2.6, 'show': False},
    'wiggle': 0, 'outro': {}, 'emotions': [], 'talks': [], 'paths': {'members': {}},
    'notes': {'strokes': [], 'labels': [], 'memo': ''},
    'place': {'id': 'dc-studio', 'name': 'Plain studio', 'sky': '#B9B3AA', 'horizon': '#A39D94', 'floor': '#8E887F',
              'dark': False, 'stars': False, 'clouds': False, 'orb': 'none', 'walls': False,
              'backdrop': {'url': '/docu/studio.jpg', 'w': 1080, 'h': 1936}, 'items': []},
    'lighting': {'preset': 'dc-plain', 'ambient': '#FFFFFF', 'level': 1, 'lights': []},
    'cast': [], 'camera': 'dc-push', 'strength': 0, 'actions': [], 'texts': [], 'transition': 'cut',
    'adjust': LOOK,
}


def shot_clip(v, n):
    nome, url, full = MEDIA[v['sorgente']]
    size, x, y = ZOOM[v['inquadratura']]
    s = copy.deepcopy(BASE)
    if v['tipo'] == 'ponte':      # in Dinoctor niente accelerazione: si prende il centro del tratto a velocità reale
        a = v['inizio'] + (v['fine'] - v['inizio']) / 2 - v['durata'] / 2
    else:
        a = v['inizio']
    s.update({'id': f'shot-film-{n:03d}', 'seconds': round(v['durata'], 4),
              'kit': {'blurIn': 0, 'soft': 1, 'tintPeople': True, 'cutFrom': round(a * 30), 'fullSeconds': round(full, 1)},
              'elements': [{'id': f'element-film-{n:03d}', 'type': 'video', 'name': nome, 'url': url, 'w': 1080, 'h': 1920,
                            'seconds': full, 'role': 'background', 'depth': 'front', 'x': x, 'y': y, 'size': size,
                            'sound': v['tipo'] == 'dialogo',
                            'key': {'on': False, 'color': '#00C040', 'amount': 40, 'softness': 30}, 'audio': 'clip'}]})
    return s


def shot_cartello(sid, sec):
    s = copy.deepcopy(BASE)
    s.update({'id': sid, 'seconds': sec, 'elements': [], 'kit': {'blurIn': 0, 'soft': 1, 'tintPeople': True},
              'adjust': {'vignette': {'on': True, 'amount': 60, 'softness': 60, 'tone': 'darker'},
                         'grain': {'on': True, 'amount': 14, 'size': 1}}})
    return s


def main():
    scene, cur, n = [], None, 0
    cartelli = []   # (shot id, parole)
    ap = shot_cartello('shot-film-apertura', TL['apertura'])
    scene.append({'id': 'scene-film-apertura', 'name': 'Apertura', 'shots': [ap]})
    cartelli.append(('shot-film-apertura', 'UN FILM FATTO IN CASA', 'Pasta frolla'))
    for v in TL['voci']:
        if v['tipo'] == 'capitolo':
            sid = f"shot-film-cap-{v['numero']}"
            cur = {'id': f"scene-film-{v['numero']}", 'name': f"{v['numero']}. {v['titolo']}",
                   'shots': [shot_cartello(sid, v['durata'])]}
            scene.append(cur)
            cartelli.append((sid, f"CAPITOLO {v['numero']}", v['titolo']))
            continue
        n += 1
        cur['shots'].append(shot_clip(v, n))
    fine = shot_cartello('shot-film-fine', TL['fine'])
    scene.append({'id': 'scene-film-fine', 'name': 'Fine', 'shots': [fine]})
    cartelli.append(('shot-film-fine', '11 · 10 · 2026', 'Fine'))
    # transizioni: dissolvenza al nero prima di ogni cartello, dissolvenza morbida dopo
    for i, sc in enumerate(scene[:-1]):
        sc['shots'][-1]['transition'] = 'fade-black-blur'
        sc['shots'][-1]['transitionSeconds'] = 1.0
        if len(sc['shots']) > 1 or i == 0:
            sc['shots'][0]['transition'] = 'fade'

    chiamate = [{'name': 'edit_project', 'arguments': {'label': 'Claude ha montato il film «Pasta frolla».',
                 'changes': [{'op': 'replace', 'path': '/scenes', 'value': scene}]}, 'stop': True}]
    for sid, etichetta, titolo in cartelli:
        chiamate.append({'name': 'add_preset', 'arguments': {'shot_id': sid, 'id': 'dc-chapter', 'words': titolo}})
    (QUI / 'dinoctor').mkdir(exist_ok=True)
    (QUI / 'dinoctor' / 'chiamate-film.json').write_text(json.dumps(chiamate, ensure_ascii=False), encoding='utf-8')
    (QUI / 'dinoctor' / 'cartelli.json').write_text(json.dumps(cartelli, ensure_ascii=False), encoding='utf-8')

    # musica: le tre parti (ducking già fatto) in un file solo, dall'inizio del film
    parti = TL['musiche']
    ing, fil = [], []
    for j, m in enumerate(parti):
        ing += ['-i', str(QUI / m['file'])]
        fil.append(f"[{j}]adelay={int(m['start'] * 1000)}|{int(m['start'] * 1000)}[m{j}]")
    fil.append(''.join(f'[m{j}]' for j in range(len(parti))) + f'amix=inputs={len(parti)}:normalize=0,atrim=0:{TL["totale"]}')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ing, '-filter_complex', ';'.join(fil),
                    '-ar', '48000', str(QUI / 'dinoctor' / 'musica-film.wav')], check=True)
    print(f'{len(scene)} scene, {n} clip, {len(cartelli)} cartelli; durata {TL["totale"] / 60:.2f} min')


if __name__ == '__main__':
    main()
