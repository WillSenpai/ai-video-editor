from pathlib import Path
import base64
import json
import re
import shutil

folder = Path(__file__).resolve().parent
source = folder.parent / 'claude-code-cinema-apertura-crt'
studio = folder / 'hyperframes'
studio.mkdir(exist_ok=True)

def read(path):
    return path.read_text(encoding='utf-8-sig')

scenes = json.loads(read(source/'scene.json'))
reasons = [
    None,
    ['La cronologia ASCII mostra la domanda e la risposta come battute separate.', 'La riga sospesa distingue il consiglio dal lavoro rimasto.', 'Un comando apre il progetto e dirama le tracce in tre file.', 'Lo stato finale conferma dove interviene l’agente.'],
    ['Tre tag ASCII rappresentano la struttura della pagina.', 'I tag si separano mentre entrano le modifiche.', 'Una scansione verticale attraversa il codice sul cue dei comandi.', 'Il riquadro inferiore mostra una pagina stilizzata e collega la modifica al risultato.'],
    ['Il terminale cambia modalità mantenendo la stessa luminosità di fondo.', 'Una riga di comando introduce l’integrazione.', 'I fotogrammi ASCII scorrono mentre la voce passa al video.', 'Una cornice isola i permessi e chiarisce che definiscono il perimetro.'],
    ['Il prompt smista un compito in quattro righe.', 'La prima traccia si accende sul nome del reparto.', 'Le due tracce centrali si attivano sul passaggio tra scrittura e grafica.', 'L’ultima conferma chiude il percorso.'],
    ['Il diff sfasa temporaneamente la riga errata.', 'L’indicatore si accorcia senza quantificare un piano.', 'La riga rivista compare in blu nel diff.', 'Il prompt riapre la scelta agli strumenti alternativi.'],
    ['La domanda torna a occupare da sola il centro del monitor.', 'Un prompt trasforma il dubbio in un confronto.', 'Tre righe CRT rivelano i criteri mentre la voce li introduce.', 'Un’ultima domanda prepara lo spegnimento del segnale.'],
]
for scene, notes in zip(scenes,reasons):
    if notes:
        for element, reason in zip(scene['elements'],notes,strict=True):
            element[2] = reason
caption_data = json.loads(read(folder/'caption.json'))
assert all(0 <= a < b <= scenes[-1]['to'] for a,b,_ in caption_data)
assert all(left[1] <= right[0] for left,right in zip(caption_data,caption_data[1:]))
scene_js = read(folder/'scene-crt.js')
caption_js = 'const editorial = '+json.dumps(caption_data,ensure_ascii=False)+';\n'+read(folder/'caption.js')+'\n'
mix = studio/'voce-sfx-musica.m4a'
assert mix.is_file(), 'Traccia audio mancante'
audio = 'data:audio/mp4;base64,'+base64.b64encode(mix.read_bytes()).decode('ascii')

for entry, destination in [(source/'index.html',folder/'index.html'), (source/'hyperframes/index.html',studio/'index.html')]:
    page = read(entry)
    page, count = re.subn(r'const scenes = .*?;\r?\nconst segments = ', lambda _: 'const scenes = '+json.dumps(scenes,ensure_ascii=False)+';\nconst segments = ',page,count=1,flags=re.S)
    assert count == 1
    page, count = re.subn(r'function shot1\(ms,s\)\{.*?(?=const shots)',lambda _: scene_js+'\n',page,count=1,flags=re.S)
    assert count == 1
    page, count = re.subn(r'(?:const captionLooks = .*?|function captions\(ms\)\{.*?)(?=function show\(ms\))',lambda _:caption_js,page,count=1,flags=re.S)
    assert count == 1
    page = page.replace('Apertura CRT · Lemo-Opuscar e Freefield','Claude Code · CRT integrale')
    page = page.replace('montaggio voce V3','montaggio voce V3 con musica ed effetti')
    page = page.replace('>Schermo intero</button>','>Schermo intero</button><button type="button" id="captions" aria-pressed="true">Sottotitoli attivi</button>',1)
    page = page.replace('updateStoryboard();show(0);', """const subtitlesButton=$('captions');
subtitlesButton.addEventListener('click',()=>{
  editorialVisible=!editorialVisible;
  subtitlesButton.textContent=editorialVisible?'Sottotitoli attivi':'Sottotitoli disattivati';
  subtitlesButton.setAttribute('aria-pressed',String(editorialVisible));
  show(Number($('seek').value));
});
updateStoryboard();show(0);""",1)
    page = page.replace('Tempi automatici da verificare all’ascolto.', 'La tabella conserva la trascrizione parola per parola. I sottotitoli sono frasi editoriali e si possono disattivare.')
    if destination.parent == studio:
        page,n = re.subn(r'src="voce(?:-sfx(?:-musica)?)?\.m4a"', f'src="{mix.name}"',page,count=1)
    else:
        page,n = re.subn(r'data:audio/mp4;base64,[A-Za-z0-9+/=]+',lambda _:audio,page,count=1)
    assert n == 1
    assert 'id="captions"' in page
    destination.write_text(page,encoding='utf-8')

for filename in ('gsap.min.js','hyperframes.json'):
    shutil.copyfile(source/'hyperframes'/filename,studio/filename)
(folder/'scene.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
