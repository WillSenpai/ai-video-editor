# Archivia i 22 concept della challenge nel vault motion-knowledge come note di conoscenza (knowledge/bg-*.md)
# + nota indice, e aggiunge una domanda di recupero per concept a tests/recupero.json.
# Uso: python lib/archivia.py   (poi: node motion-knowledge/scripts/aggiorna.mjs)
import json, os, glob, datetime

R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
VAULT = os.path.normpath(os.path.join(R, '..', '..', 'motion-knowledge'))
OGGI = datetime.date.today().isoformat()

# per ogni concept: domanda di recupero (parole semplici, come la direbbe William), parole chiave in più, collegamenti
EXTRA = {
    'A01': ('metallo liquido cromato iridescente che si divide in gocce', ['metallo liquido', 'cromo', 'chrome', 'metaball', 'iridescente', 'film sottile', 'gocce'], ['forma-procedurale-3d']),
    'A02': ('lamine di gradiente traslucide che si fondono in una sola onda', ['gradient mesh', 'lamine', 'nastri di luce', 'traslucido', 'vertex shader', 'fusione'], ['animazione-secondaria-a-strati']),
    'A03': ('prisma di vetro che apre la luce in uno spettro', ['vetro', 'prisma', 'rifrazione', 'dispersione', 'spettro', 'caustiche', 'arcobaleno'], ['vetro-distorsione-displacement']),
    'A04': ('volo dentro un tunnel frattale raymarching', ['frattale', 'menger', 'raymarching', 'tunnel', 'fly-through', 'caleidoscopio'], ['tunnel-3d', 'corridoio-3d-volumetrico-webgl']),
    'A05': ('monolite di voxel che si frammenta con glitch digitale', ['glitch', 'voxel', 'pixel sort', 'separazione rgb', 'scanline', 'frammentazione'], ['glitch-displacement', 'chromatic-aberration']),
    'A06': ('nastri di seta che si intrecciano e diventano un nodo', ['seta', 'raso', 'nastri', 'treccia', 'nodo torico', 'anisotropo', 'ribbon'], ['animazione-secondaria-a-strati']),
    'A07': ('migliaia di particelle esplodono e formano un icosaedro', ['particelle', 'esplosione', 'icosaedro', 'attrazione', 'scie', 'polvere luminosa'], ['echo-scia-copie']),
    'A08': ('curve di livello topografiche che si sollevano in onde', ['topografico', 'curve di livello', 'isolinee', 'onde', 'rilievo', 'mappa'], []),
    'A09': ('forme gonfiabili che rimbalzano e si schiacciano', ['gonfiabile', 'inflatable', 'squash and stretch', 'rimbalzo', 'plastica lucida', 'pastello'], ['squash-and-stretch-principio', 'bounce-posizione-rotazione']),
    'A10': ('fasci di luce volumetrica che si incrociano su una griglia', ['luce volumetrica', 'fasci', 'spot', 'nebbia', 'griglia', 'god rays', 'glare'], ['corridoio-3d-volumetrico-webgl']),
    'B01': ('forme memphis che si incastrano in una griglia di piastrelle', ['memphis', 'squiggle', 'zigzag', 'piastrelle', 'pattern', 'ombra piena'], ['trim-path-draw', 'shape-pop']),
    'B02': ('illusione ottica op-art con anelli e tunnel a spirale', ['op art', 'illusione ottica', 'moire', 'anelli concentrici', 'spirale', 'bianco e nero'], []),
    'B03': ('quinte di carta ritagliata che si aprono a sipario', ['carta', 'paper cut', 'ritaglio', 'parallax', 'pop-up', 'sipario', 'texture carta'], ['feathered-mask-vignette']),
    'B04': ('retino pop art con esplosione a stella da fumetto', ['retino', 'halftone', 'ben-day', 'pop art', 'fumetto', 'stella'], []),
    'B05': ('griglia svizzera con blocchi che si ricompongono', ['griglia svizzera', 'swiss', 'modulare', 'tipografia', 'impaginazione', 'blocchi'], []),
    'B06': ('blob organici liquidi che si fondono e si separano', ['blob', 'gooey', 'organico', 'liquido', 'morph', 'gradiente'], []),
    'B07': ('blocchi neo brutalisti che piombano con scossa', ['neo brutalismo', 'brutalism', 'bordi spessi', 'ombra piena', 'slam', 'scossa'], ['directional-blur']),
    'B08': ('onde di gradiente a strati con tramonto che diventa notte', ['onde', 'gradiente', 'strati', 'tramonto', 'maschera circolare'], []),
    'B09': ('tessere bauhaus che ruotano e formano archi di truchet', ['bauhaus', 'truchet', 'tessere', 'forme primarie', 'quarti di cerchio'], ['trim-path-draw']),
    'B10': ('manifesto risograph con glitch fuori registro', ['risograph', 'poster', 'manifesto', 'fuori registro', 'slit-scan', 'glitch di stampa'], ['glitch-displacement']),
    'B11': ('migliaia di linee generative che diventano un mandala', ['linee generative', 'flow field', 'campo di flusso', 'mandala', 'caleidoscopio', 'line art'], []),
    'B12': ('griglia retro futurista synthwave con sole a bande', ['retro futurismo', 'synthwave', 'griglia prospettica', 'sole a bande', 'vhs', 'neon'], ['crt-tv-look']),
    # stili combinati (30/11/2026)
    'C01': ('griglia svizzera brutalista con blocchi che sbattono', ['neo brutalism', 'swiss design', 'griglia svizzera', 'blocchi', 'helvetica', 'ombre piene'], ['grid-background']),
    'C02': ('cromo y2k con cd iridescente e interfaccia millennium', ['y2k', 'futurismo digitale', 'cromo', 'cd iridescente', 'millennium', 'bolle'], ['forma-procedurale-3d']),
    'C03': ('vaporwave brutalista con finestre di errore e busto', ['vaporwave', 'neo brutalism', 'errore 404', 'finestre di sistema', 'palme', 'griglia rosa'], ['crt-tv-look']),
    'C04': ('rivista impaginata con capolettera e pagina che si volta', ['editorial', 'rivista', 'pagina che si volta', 'impaginazione', 'capolettera', 'sfogliare'], ['ritaglio-carta-contorno']),
    'C05': ('lenti op art psichedeliche che deformano anelli', ['op art', 'psichedelico', 'lenti', 'moiré', 'anelli concentrici', 'retina'], ['hypnotic-repeater-ellipses']),
    'C06': ('progetto tecnico blueprint che si accende al neon cyberpunk', ['blueprint', 'disegno tecnico', 'cyberpunk', 'neon', 'quote', 'tavola tecnica'], ['line-draw-text-reveal']),
    'C07': ('forme memphis di plastilina in blender', ['memphis', 'clay', 'plastilina', 'argilla', 'impronte', 'blender'], ['squash-and-stretch-principio']),
    'C08': ('collage surrealista con porta nel cielo', ['collage', 'massimalista', 'surrealismo', 'ritagli', 'porta', 'carta strappata'], ['ritaglio-carta-contorno']),
    'C09': ('carta topografica generativa con tinte ipsometriche', ['generative art', 'topografico', 'marching squares', 'tinte ipsometriche', 'curve di livello', 'mappa'], []),
    'C10': ('fumetto pop con scritta 3d boom', ['comic', 'pop art', 'fumetto', 'tipografia 3d', 'toon', 'contorno inverted hull'], ['halftone-retino']),
    'C11': ('monoliti brutalisti che levitano in un paesaggio surreale', ['brutalismo', 'architettura', 'surrealismo', 'monoliti', 'levitazione', 'cemento'], []),
    'C12': ('marmorizzazione a inchiostro ebru che si piuma', ['ink marbling', 'ebru', 'marmorizzazione', 'inchiostro', 'pettine', 'liquido'], []),
    'C13': ('tipografia risograph che si stira e cambia parola', ['tipografia risograph', 'risograph', 'tipografia sperimentale', 'lettere che si stirano', 'cambia parola', 'inchiostri in multiply', 'fuori registro'], ['halftone-retino']),
    'C14': ('piazza isometrica memphis con padiglione a gradoni', ['isometrico', 'isometric world', 'memphis', 'padiglione', 'pattern', 'proiezione isometrica'], []),
    'C15': ('still life di lusso con sfera d oro su marmo e impaginazione editoriale', ['luxury', 'editoriale', 'still life', 'oro', 'marmo', 'astratto 3d'], ['light-sweep-passaggio']),
    'C16': ('pagina web grezza che si guasta e cola', ['glitch art', 'digital brutalism', 'pagina web grezza', 'datamosh', 'html', 'negativo'], ['glitch-displacement', 'flash-invert-colori']),
    'C17': ('grattacielo art deco con neon che si accende', ['art deco', 'neon', 'sci-fi', 'grattacielo', 'raggiera', 'linee d oro'], ['glow-colorato']),
    'C18': ('girandola di carta origami con triangoli che si ribaltano', ['origami', 'carta piegata', 'kinetic geometry', 'girandola', 'tassellazione', 'cerniere'], ['card-flip-3d']),
    'C19': ('onda di stampa giapponese in vettoriale piatto', ['ukiyo-e', 'stampa giapponese', 'flat vector', 'onda', 'schiuma', 'indaco'], []),
    'C20': ('vetrata a rosone con celle di voronoi', ['vetrata', 'stained glass', 'voronoi', 'rosone', 'piombatura', 'vetro colorato'], []),
}

def slugify(s):
    import re
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

recupero_path = os.path.join(VAULT, 'tests', 'recupero.json')
recupero = json.load(open(recupero_path, encoding='utf-8'))
gia = {r['atteso'] if isinstance(r['atteso'], str) else r['atteso'][0] for r in recupero}
indice = []
for cj in sorted(glob.glob(os.path.join(R, '*-backgrounds', '*', 'concept.json'))):
    c = json.load(open(cj, encoding='utf-8'))
    cartella = os.path.dirname(cj)
    nome_cartella = os.path.basename(cartella)
    slug = 'bg-' + slugify(nome_cartella[4:])
    dom, kw, rel = EXTRA[c['id']]
    rel = [r for r in rel if os.path.exists(os.path.join(VAULT, 'techniques', r + '.md')) or os.path.exists(os.path.join(VAULT, 'knowledge', r + '.md'))]
    sorgente = os.path.relpath(cartella, os.path.join(R, '..', '..')).replace('\\', '/')
    file_src = 'scena.py' if os.path.exists(os.path.join(cartella, 'scena.py')) else 'scena.mjs'
    fasi = '\n'.join(f"- **{f['nome']}** ({f['da']:.2f}–{f['a']:.2f} s): {f['cosa']}" for f in c['fasi'])
    tec = '\n'.join(f'- {t}' for t in c['tecniche'])
    nota = f"\n## Nota\n{c['nota']}\n" if c.get('nota') else ''
    kws = json.dumps(sorted(set(kw + [c['titolo'].lower(), 'background', 'sfondo animato', 'motion design challenge'])), ensure_ascii=False)
    md = f"""---
id: knowledge-{slug}
slug: {slug}
name: "{c['titolo']} (background {c['id']})"
category: knowledge
type: knowledge
keywords: {kws}
related: {json.dumps(rel + ['motion-design-challenge'])}
source: "Motion Design Challenge di William ({'30/11/2026' if c['id'].startswith('C') else '28/11/2026'}): concept {c['id']}, costruito da zero; sorgente in {sorgente}/{file_src}"
updated: {OGGI}
---
# {c['titolo']} — background {c['id']}

## Ricerca · {dom}

## Regola
{('Combinazione di stili: ' + c['combinazione'] + chr(10) + chr(10)) if c.get('combinazione') else ''}{c['composizione']}

Tecniche:
{tec}

## Tempi ({c['durata_s']} s, {30 if c['id'] in ('A03', 'A10') else 60} fps)
{fasi}
{nota}
## Nel sistema
`{sorgente}/{file_src}` ({c['motore']}); direzione artistica e palette in `{sorgente}/concept.json`; MP4 di prova in `{sorgente}/renders/`. Render: `bash produzione/motion-design-challenge/lib/render.sh {sorgente.split('motion-design-challenge/')[1]} <versione>`.

## Collegamenti
### PART_OF
- [[motion-design-challenge]]
### RELATED_TO
""" + ''.join(f'- [[{r}]]\n' for r in rel + ['motion-design-challenge'])
    open(os.path.join(VAULT, 'knowledge', slug + '.md'), 'w', encoding='utf-8').write(md)
    indice.append((c['id'], c['titolo'], slug, c['motore']))
    if slug not in gia:
        recupero.append({'domanda': dom, 'atteso': slug, 'nota': f"motion design challenge {c['id']}"})

righe = '\n'.join(f'| {i} | [[{s}]] | {t} | {m} |' for i, t, s, m in indice)
hub = f"""---
id: knowledge-motion-design-challenge
slug: motion-design-challenge
name: "Motion Design Challenge: 42 background 2D e 3D"
category: knowledge
type: knowledge
keywords: ["motion design challenge", "background animati", "sfondi animati", "22 background", "stili combinati", "portfolio", "3d backgrounds", "2d backgrounds", "blender", "hyperframes", "showcase"]
related: [{', '.join(json.dumps(s) for _, _, s, _ in indice)}]
source: "Richiesta di William del 28/11/2026 (master prompt «Ultimate Motion Design Challenge»)"
updated: {OGGI}
---
# Motion Design Challenge: 42 background 2D e 3D

## Ricerca · raccolta di sfondi animati professionali in 2D e 3D, ognuno con direzione artistica propria

## Regola
- Ogni background ha quattro fasi (introduzione, sviluppo, hero, conclusione), 7 s a 60 fps (A03 e A10 a 30), 1920 × 1080, e un hero diverso dagli altri.
- A01-A10 (3D) e B01-B12 (2D) dal master prompt del 28/11/2026; C01-C20 (30/11/2026) combinano due stili ciascuno (16 coppie date più 4 originali), con un elemento principale e 5-8 secondari animabili separatamente.
- I 3D che chiedono luce fisica (cromo, vetro, raso, gonfiabili, volumi) sono in Blender Cycles; quelli procedurali (shader, particelle, isolinee, glitch) sono in Three.js dentro HyperFrames; tutti i 2D sono in HyperFrames (SVG, canvas 2D o GLSL).
- Ogni stato è funzione del tempo t: deterministico anche con fotogrammi fuori ordine (seconda passata in ordine inverso).
- Strumenti: `produzione/motion-design-challenge/lib/` (render.sh, verifica.mjs, prova-hf.sh, prova-blender.sh, pagina-hf.mjs, pagina2d.mjs, bl_comune.py, monta2d.mjs, glsl.mjs).

## Concept
| # | Nota | Titolo | Motore |
|---|---|---|---|
{righe}

## Collegamenti
### RELATED_TO
""" + ''.join(f'- [[{s}]]\n' for _, _, s, _ in indice)
open(os.path.join(VAULT, 'knowledge', 'motion-design-challenge.md'), 'w', encoding='utf-8').write(hub)
if 'motion-design-challenge' not in gia:
    recupero.append({'domanda': 'sfondi animati della challenge in 2D e 3D', 'atteso': 'motion-design-challenge', 'nota': 'indice della challenge (28/11/2026)'})
json.dump(recupero, open(recupero_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('note scritte:', len(indice) + 1, '· domande di recupero:', len(recupero))
