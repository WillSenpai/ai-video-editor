"""Build a review document from existing sources; never render/export a video."""
from pathlib import Path
from html.parser import HTMLParser
import json, re, html, hashlib, subprocess, csv, argparse

ROOT = Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--revision',type=int,default=1)
revision=parser.parse_args().revision
assert revision>0
OUT = ROOT / f'produzione/claude-code-revisione-v{revision}'
OUT.mkdir(exist_ok=True)
SOURCE = ROOT / 'videos/claude-code-hyperframes/index.html'

class Element:
    def __init__(self, tag, attrs, parent=None):
        self.tag, self.attrs, self.parent = tag, dict(attrs), parent
        self.children, self.parts = [], []
    def text(self):
        return ' '.join(' '.join(x.text() if isinstance(x, Element) else x for x in self.parts).split())

class Document(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.root = Element('root', [])
        self.current, self.nodes = self.root, []
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs, self.current)
        self.current.children.append(node)
        self.current.parts.append(node)
        self.nodes.append(node)
        if tag not in ('meta','link','br','img','input','hr','source'): self.current = node
    def handle_endtag(self, tag):
        node = self.current
        while node.parent:
            if node.tag == tag:
                self.current = node.parent
                break
            node = node.parent
    def handle_data(self, data): self.current.parts.append(data)

source = SOURCE.read_text(encoding='utf-8')
doc = Document(source)
segments = json.loads((ROOT / 'produzione/claude-code-trascrizione.json').read_text(encoding='utf-8'))
def ms(v): return round(float(v)*1000)
def stamp(v):
    return f'{v//60000:02d}:{v//1000%60:02d}.{v%1000:03d}'
def descendants(node):
    return [x for child in node.children for x in [child, *descendants(child)]]
def matches(node, token):
    if token.startswith('#'): return node.attrs.get('id') == token[1:]
    if token.startswith('.'): return token[1:] in node.attrs.get('class','').split()
    return node.tag == token
def select(selector):
    results = []
    for node in doc.nodes:
        for part in selector.split(','):
            tokens = part.strip().split()
            if not matches(node, tokens[-1]): continue
            ancestor = node.parent
            good = True
            for token in reversed(tokens[:-1]):
                while ancestor and not matches(ancestor, token): ancestor = ancestor.parent
                if not ancestor: good = False; break
                ancestor = ancestor.parent
            if good: results.append(node); break
    return results

def unique_selector(node, scene):
    parts = []
    while node is not scene:
        siblings = [x for x in node.parent.children if x.tag == node.tag]
        parts.insert(0, f'{node.tag}:nth-of-type({siblings.index(node)+1})')
        node = node.parent
    return '#'+scene.attrs['id']+' > '+' > '.join(parts)

animations = []
for match in re.finditer(r"\.(from|to)\('([^']+)',\{([^}]+)\},([\d.]+)\)", source):
    mode, selector, props, start = match.groups()
    duration = float(re.search(r'duration:([\d.]+)', props)[1])
    stagger = re.search(r'stagger:([\d.]+)', props)
    nodes = select(selector)
    assert nodes, selector
    for n, node in enumerate(nodes):
        begin = float(start) + n*(float(stagger[1]) if stagger else 0)
        animations.append(dict(node=node, start=ms(begin), end=ms(begin+duration), mode=mode, props=props))

labels = {'micro':'Etichetta di sezione','hook':'Titolo di apertura','heading':'Titolo', 'ending':'Titolo finale','answer':'Risposta', 'orbit':'Orbita','dot':'Punto','center':'Nome prodotto','bubble':'Fumetto','cursor':'Cursore','flowline':'Linea percorso','folder':'Cartella','page':'Pagina illustrata','pagehead':'Barra finestra','pagehero':'Riquadro principale','pagetitle':'Riga titolo illustrata','pagenav':'Riga navigazione','pagebody':'Corpo pagina','side-label':'Azione laterale','node':'Nodo','link':'Collegamento','footnote':'Avvertenza','stack':'Scheda ruolo','assembly':'Ricomposizione','paper':'Foglio','err':'Risultato da correggere','strike':'Barratura','correct':'Correzione','paperline':'Riga illustrata','meter-label':'Etichetta risorse','meter':'Indicatore risorse','fill':'Riempimento','supervision':'Nota revisione','compare':'Confronto','metric':'Criterio di confronto','endline':'Chiusura'}
scenes, components, visible_words = [], [], []
for scene in [x for x in doc.nodes if x.tag=='section']:
    sid = scene.attrs['id'].upper()
    start = ms(scene.attrs['data-start']); end = start + ms(scene.attrs['data-duration'])
    nodes = [x for x in descendants(scene) if x.attrs.get('class') != 'stage' and x.tag != 'br']
    headings = [x.text() for x in nodes if any(c in x.attrs.get('class','').split() for c in ['hook','heading','ending'])]
    snap = min(end-200, start+ms(float(scene.attrs['data-duration'])*.8))
    scenes.append(dict(id=sid,start=start,end=end,title=headings[0],image=f'{sid}.jpg',image_time=snap,frames=[dict(image=f'{sid}-inizio.jpg',time=start+100,label='Inizio'),dict(image=f'{sid}-sviluppo.jpg',time=round((start+end)/2),label='Sviluppo'),dict(image=f'{sid}-fine.jpg',time=end-100,label='Finale')]))
    components.append(dict(id=f'{sid}-BG',scene=sid,start=start,end=end,text='',label='Sfondo e composizione',motion='Presente nella scena; cambio netto al confine.',selector='#'+scene.attrs['id']))
    for n, node in enumerate(nodes,1):
        classes = node.attrs.get('class','').split()
        label = next((labels[c] for c in classes if c in labels), {'em':'Enfasi tipografica','span':'Testo interno','i':'Punto finestra','b':'Riquadro pagina'}.get(node.tag, 'Elemento grafico'))
        own = [a for a in animations if a['node'] is node]
        inherited = []
        ancestor = node.parent
        while ancestor is not scene and ancestor:
            inherited += [a for a in animations if a['node'] is ancestor]
            ancestor = ancestor.parent
        events = []
        for a in own+inherited:
            p = a['props']
            keys = re.findall(r'(?:^|,)\s*([A-Za-z]\w*):',p)
            kinds = [name for token,name in [('opacity','opacità'),('scale','scala'),('rotation','rotazione'),('x','movimento orizzontale'),('y','movimento verticale')] if token in keys or (token=='scale' and any(k.startswith('scale') for k in keys))]
            events.append(f"{stamp(a['start'])}–{stamp(a['end'])}: {'ingresso' if a['mode']=='from' else 'trasformazione'} ({', '.join(kinds) or 'animazione'})" + (' · ereditata dal gruppo' if a in inherited else ''))
        selector = unique_selector(node,scene)
        ancestors = own+inherited
        preview_time = max([start+100]+[a['end']+100 for a in ancestors])
        components.append(dict(id=f'{sid}-E{n:02}',scene=sid,start=start,end=end,text=node.text(),label=label,motion='; '.join(events) or 'Nessuna animazione propria; segue la scena.',selector=selector,preview_time=min(end-100,preview_time),events=[{k:v for k,v in a.items() if k!='node'} for a in own]))
        direct_text = ' '.join(p for p in node.parts if isinstance(p,str)).strip()
        visible_start=max([start]+[a['start'] for a in ancestors if a['mode']=='from' and re.search(r'(?:^|,)opacity:0(?:,|$)',a['props'])])
        for j,word in enumerate(direct_text.split(),1):
            visible_words.append(dict(id=f'V-{sid}-E{n:02}-{j:02}',scene=sid,component=f'{sid}-E{n:02}',start=visible_start,end=end,text=word,note='Testo grafico; tempo del blocco e delle sue entrate, non allineamento vocale. Visibilità percettiva da verificare.'))

captions = []
for node in doc.nodes:
    if 'cap' not in node.attrs.get('class','').split(): continue
    start = ms(node.attrs['data-start']); end=start+ms(node.attrs['data-duration'])
    captions.append(dict(id='C'+str(len(captions)+1).zfill(3),source_id=node.attrs['id'],start=start,end=end,text=node.text()))
    for j,word in enumerate(node.text().split(),1):
        visible_words.append(dict(id=f"V-{captions[-1]['id']}-{j:02}",component=captions[-1]['id'],start=start,end=end,text=word,note='Sottotitolo: tutte le parole condividono il tempo del blocco.'))
words = [dict(id=f'P{i+1:03}',start=ms(w['start']),end=ms(w['end']),text=w['word'].strip(),scene=next((s['id'] for s in scenes if s['start']<=ms(w['start'])<s['end']),''),component='A01',type='voce',timing='ASR stimato',verified=False) for i,w in enumerate(w for s in segments for w in s.get('words',[]))]
audio = [dict(id='A01',start=0,end=95378,text='Voce originale di William',note='Copia voce.m4a; nessuna musica o effetto sonoro presente nel sorgente. Ascolto umano da effettuare.')]
transitions = [dict(id=f'T{i:02}',start=s['start'],end=s['start'],text=f"{scenes[i-1]['id']} → {s['id']}: taglio netto; nessuna dissolvenza tra scene nel sorgente.") for i,s in enumerate(scenes) if i]
issues = []
for a,b in zip(captions,captions[1:]):
    if a['end']>b['start']: issues.append(f"{a['id']} / {b['id']}: sovrapposizione di {a['end']-b['start']} ms.")
for c in captions:
    if c['end']-c['start']<500: issues.append(f"{c['id']}: durata {c['end']-c['start']} ms, controllare leggibilità.")
for w in words:
    if w['end']<=w['start']: issues.append(f"{w['id']}: intervallo ASR nullo o invertito, riallineare.")

files = [SOURCE, ROOT/'videos/claude-code-hyperframes/generate.py', ROOT/'videos/claude-code-hyperframes/voce.m4a', ROOT/'produzione/claude-code-trascrizione.json', ROOT/'export/claude-code-voce-william.mp4']
fingerprints = {str(f.relative_to(ROOT)):hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
if (OUT/'approvazione.json').exists():
    previous=json.loads((OUT/'approvazione.json').read_text(encoding='utf-8'))
    if previous['sources'] != fingerprints or previous.get('approved_by') or previous.get('export_video') or previous.get('export_project'):
        raise SystemExit('Revisione conservata: sorgenti cambiati o versione approvata. Usa --revision con un nuovo numero.')
fingerprint=hashlib.sha256(json.dumps(fingerprints,sort_keys=True).encode()).hexdigest()[:16]
data = dict(version=f'claude-code-revisione-v{revision}',fingerprint=fingerprint,status='DA_REVISIONARE',export_approved=False,scenes=scenes,components=components,captions=captions,words=words,visible_words=visible_words,audio=audio,transitions=transitions,issues=issues,sources=fingerprints)
(OUT/'storyboard.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
for title, rows in [('trascrizione-parole',words),('sottotitoli',captions),('parole-a-schermo',visible_words)]:
    with (OUT/(title+'.csv')).open('w',newline='',encoding='utf-8-sig') as f:
        writer=csv.writer(f,delimiter=';'); writer.writerow(['ID','Scena','Componente','Inizio','Fine','Testo','Stato'])
        for r in rows: writer.writerow([r['id'],r.get('scene',''),r.get('component',r['id']),stamp(r['start']),stamp(r['end']),r['text'],'DA VERIFICARE'])
for s in scenes:
    for frame in [dict(image=s['image'],time=s['image_time']),*s['frames']]:
        target = OUT/frame['image']
        if not target.exists():
            subprocess.run(['ffmpeg','-v','error','-ss',str(frame['time']/1000),'-i',str(files[-1]),'-frames:v','1','-vf','scale=270:480','-update','1',str(target)],check=True)

template = (ROOT/'produzione/revisione-template.html').read_text(encoding='utf-8')
data['composition_source'] = source
(OUT/'index.html').write_text(template.replace('VERSIONE 1 ·',f'VERSIONE {revision} ·').replace('__REVIEW_DATA__',json.dumps(data,ensure_ascii=False).replace('</','<\\/')),encoding='utf-8')
manifest = dict(version=data['version'],status='AWAITING_USER_REVIEW',approved_by=None,approval_message=None,approved_sources=None,export_video=False,export_project=False,sources=fingerprints)
# Never overwrite an approval record if the review builder is run again.
if not (OUT/'approvazione.json').exists():
    (OUT/'approvazione.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'scenes':len(scenes),'components':len(components),'captions':len(captions),'words':len(words),'issues':len(issues),'review':str(OUT/'index.html')},ensure_ascii=False))
