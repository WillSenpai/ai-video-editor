"""Genera documentation/stili-combinati.md dai concept.json di combo-backgrounds/ (nome, combinazione, palette,
elementi, potenziale di animazione, fasi, tecniche, render e punteggio). Uso: python lib/doc-stili.py"""
import json, os, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# punteggio provvisorio (10 = livello da studio) e problema residuo dichiarato
VOTI = {
 'C01': (8.5, 'il rullo di cifre è il momento più forte; la griglia potrebbe avere una seconda ricomposizione'),
 'C02': (8.0, 'nell\'hero la camera passa dentro l\'anello: un salto di 4,7 su 1,8 a 4,33 s (oggetto vicino alla camera), percepibile solo a fotogramma singolo'),
 'C03': (8.5, 'la cascata di finestre d\'errore è leggibile e ironica; il busto è statico'),
 'C04': (8.5, 'la pagina che si volta è credibile dopo la correzione del retro'),
 'C05': (8.0, 'molto ipnotico; a schermo piccolo il moiré può affaticare'),
 'C06': (8.5, 'il passaggio da progetto a neon con colore interpolato è morbido'),
 'C07': (8.5, 'plastilina con impronte credibile in Cycles; meno elementi secondari rispetto agli altri'),
 'C08': (8.0, 'composizione ricca; la porta nel cielo potrebbe aprirsi con più profondità'),
 'C09': (8.5, 'tinte ipsometriche e marching squares danno una carta vera'),
 'C10': (8.5, 'toon e contorno inverted hull funzionano; molto energico'),
 'C11': (8.0, 'atmosfera surreale riuscita; a 7 s il render Blender è il più lento'),
 'C12': (9.0, 'marmorizzazione matematicamente esatta, il motivo a piuma è il migliore hero del set'),
 'C13': (8.5, 'multiply e fuori registro rendono il risograph; il cambio RITMO→FORMA in dissolvenza sotto le barre'),
 'C14': (8.0, 'mondo isometrico pulito; le facce Memphis potrebbero animare il pattern'),
 'C15': (8.5, 'impaginazione e oro PBR eleganti; lama di luce discreta'),
 'C16': (8.0, 'il crollo a colature è il momento forte; il glitch è volutamente aggressivo (picco di diff 43 nei battiti)'),
 'C17': (8.5, 'simmetria Déco e neon a rampa; la corona a ventaglio chiude bene'),
 'C18': (8.5, 'le cerniere vere rendono la carta credibile; l\'onda sui triangoli scopre il retro pastello'),
 'C19': (9.0, 'v2 sui riferimenti di William: onda monumentale a nastro, artigli di schiuma ramificati, seigaiha, carta e fuori registro; gli artigli potrebbero variare ancora di più'),
 'C20': (9.0, 'rosone a 12 spicchi con Voronoi polare molto ricco; onda di luce e raddoppio delle celle'),
}
out = ['# Stili combinati: 20 concept grafici per il motion design', '',
       'Richiesta di William del 30/11/2026: 16 combinazioni date e 4 originali (C17-C20), 1920 × 1080, composizioni a più livelli con un elemento principale e 5-8 secondari animabili separatamente. Costruiti con il metodo della challenge (HyperFrames: SVG, canvas 2D, GLSL, Three.js; Blender Cycles per C07 e C11), 7 s a 60 fps, quattro fasi ciascuno.', '',
       '| # | Stile | Combinazione | Motore | Voto |', '|---|---|---|---|---|']
cs = []
for cj in sorted(glob.glob(os.path.join(R, 'combo-backgrounds', '*', 'concept.json'))):
    c = json.load(open(cj, encoding='utf-8')); c['_dir'] = os.path.basename(os.path.dirname(cj)); cs.append(c)
    out.append(f"| {c['id']} | {c['titolo']} | {c['combinazione']} | {c['motore'].split(' (')[0]} | {VOTI[c['id']][0]} |")
media = sum(VOTI[c['id']][0] for c in cs) / len(cs)
out += ['', f'Media provvisoria: **{media:.2f}/10**. Tutti i render passano la verifica (formato, 420 fotogrammi, 0 scatti isolati tranne C02, motivato sotto).', '']
for c in cs:
    rd = os.path.join(R, 'combo-backgrounds', c['_dir'], 'renders')
    prove = sorted([f for f in os.listdir(rd) if f.startswith('prova-v') and f.endswith('.mp4')], key=lambda f: [int(x) for x in f[7:-4].split('.')])
    pal = ' · '.join(f"{k} `{v}`" if isinstance(v, str) else f"{k} " + ', '.join(f'`{x}`' for x in v) for k, v in c['palette'].items())
    sec = '\n'.join(f'  - {s}' for s in c['elementi']['secondari'])
    fasi = '\n'.join(f"- **{f['nome']}** ({f['da']:.2f}–{f['a']:.2f} s): {f['cosa']}" for f in c['fasi'])
    voto, nota = VOTI[c['id']]
    out += [f"## {c['id']} · {c['titolo']}", '', f"**Combinazione:** {c['combinazione']}  ", f"**Motore:** {c['motore']}  ",
            f"**Render:** `combo-backgrounds/{c['_dir']}/renders/{prove[-1]}` · anteprima `previews/{c['id']}-hero.png`", '',
            f"**Palette:** {pal}", '', f"**Composizione:** {c['composizione']}", '',
            f"**Elemento principale:** {c['elementi']['principale']}", '', '**Elementi secondari:**', sec, '',
            f"**Potenziale di animazione:** {c['animazione_possibile']}", '', '**Fasi:**', fasi, '',
            '**Tecniche:** ' + '; '.join(c['tecniche']), '', f"**Voto:** {voto}/10 · {nota}", '']
open(os.path.join(R, 'documentation', 'stili-combinati.md'), 'w', encoding='utf-8').write('\n'.join(out))
print('stili-combinati.md:', len(cs), 'concept · media', round(media, 2))
