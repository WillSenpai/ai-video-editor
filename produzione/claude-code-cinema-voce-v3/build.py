from pathlib import Path
import base64
import hashlib
import json
import subprocess

directory = Path(__file__).resolve().parent
production = directory.parent
cinema = production / 'claude-code-cinema'
original = production / 'motion-system/apertura-camera/voce.m4a'
original_end = 95378
# Inizio e fine sul file originale, in millisecondi.
cuts = [
    (0, 900, 'Silenzio prima della prima parola'),
    (4515, 4815, 'Pausa prima della risposta'),
    (15935, 16195, 'Pausa tra frasi'),
    (32920, 33410, 'Pausa tra frasi'),
    (46130, 50535, 'False partenze e ripetizione prima del passaggio completo sulle capacità'),
    (66800, 67310, 'Pausa prima dei limiti'),
    (83530, 83815, 'Pausa dopo la domanda finale'),
    (93860, original_end, 'Silenzio in coda'),
]

def mapped(ms):
    return ms - sum(max(0, min(ms, end) - start) for start, end, _ in cuts)

kept = []
cursor = 0
for start, stop, _ in cuts:
    assert cursor <= start < stop <= original_end
    if start > cursor:
        kept.append((cursor, start))
    cursor = stop
if cursor < original_end:
    kept.append((cursor, original_end))

def json_from(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

filters = [f'[0:a]atrim=start={a/1000:.3f}:end={b/1000:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={(b-a-6)/1000:.3f}:d=0.006[a{i}]'
           for i, (a,b) in enumerate(kept)]
filters.append(''.join(f'[a{i}]' for i in range(len(kept))) + f'concat=n={len(kept)}:v=0:a=1[out]')
audio_path = directory / 'voce-montata.m4a'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(original),
                '-filter_complex',';'.join(filters),'-map','[out]','-c:a','aac',
                '-b:a','192k','-movflags','+faststart',str(audio_path)],check=True)

scenes = json_from(cinema / 'scene.json')
for scene in scenes:
    scene['from'], scene['to'] = mapped(scene['from']), mapped(scene['to'])
    for element in scene['elements']:
        anchor = 53330 if element[0] == 46270 else element[0]
        element[0] = mapped(anchor)

segments = json_from(production / 'claude-code-trascrizione.json')
for segment in segments:
    source_words = segment['words']
    if round(segment['start']*1000) == 46270:
        # Riallineamento locale del terzo tentativo nel solo estratto 50,55–54,85.
        source_words = [
            {'start': a, 'end': b, 'word': word}
            for a,b,word in [
                (50.55,50.73,' Le'), (50.73,51.31,' capacità'), (51.31,51.75,' dipendono'),
                (51.75,51.91,' da'), (51.91,52.17,' ciò'), (52.17,52.19,' che'),
                (52.19,52.35,' gli'), (52.35,52.87,' colleghi'), (52.87,53.05,' e'),
                (53.05,53.33,' dalle'), (53.33,54.11,' autorizzazioni'),
            ]
        ]
    if round(segment['start']*1000) == 54110:
        source_words = [
            {'start': a,'end': b,'word': word}
            for a,b,word in [(54.11,54.23,' che'), (54.23,54.35,' gli'), (54.35,54.55,' dai.')]
        ]
    words = []
    for word in source_words:
        a, b = round(word['start']*1000), round(word['end']*1000)
        if any(start <= a and b <= end for start,end,_ in cuts):
            continue
        if a == 690 and word['word'].strip() == 'Cloud':
            a = 1020
        word['start'], word['end'] = mapped(a)/1000, mapped(b)/1000
        if word['start'] < word['end']:
            words.append(word)
    segment['words'] = words
    segment['start'], segment['end'] = words[0]['start'], words[-1]['end']
    segment['text'] = ''.join(w['word'] for w in words)
# Mantiene l'entrata del primo titolo sull'attacco reale stimato.
scenes[0]['elements'][0][0] = mapped(1020)
duration = mapped(original_end)
assert scenes[-1]['to'] == duration
assert all(0 <= w['start'] < w['end'] <= duration/1000 for s in segments for w in s['words'])
assert all(s['from'] <= e[0] < s['to'] for s in scenes for e in s['elements'])
dump(directory/'scene.json',scenes)
dump(directory/'trascrizione-montata.json',segments)
dump(directory/'tagli.json',{'original_sha256':hashlib.sha256(original.read_bytes()).hexdigest(),
                             'duration_ms':duration,'cuts':[{'from_ms':a,'to_ms':b,'at_ms':mapped(a),'reason':r}
                                                            for a,b,r in cuts]})
audio = 'data:audio/mp4;base64,' + base64.b64encode(audio_path.read_bytes()).decode('ascii')
page = (cinema / 'template.html').read_text(encoding='utf-8-sig')
page = page.replace('95370',str(duration-8)).replace('95378',str(duration))
page = page.replace('01:35.378',f'{duration//60000:02d}:{duration//1000%60:02d}.{duration%1000:03d}')
page = page.replace('(ms-93800)/1578',f'(ms-{duration-500})/500')
page = page.replace('<main>','<main><p>Revisione voce V3 · rimossi i tentativi ripetuti nel passaggio sulle capacità. Tempi stimati dopo i tagli.</p>',1)
for name, data in {'SCENES':json.dumps(scenes,ensure_ascii=False),'SEGMENTS':json.dumps(segments,ensure_ascii=False),'AUDIO':audio}.items():
    page = page.replace(f'__{name}__',data)
(directory/'index.html').write_text(page,encoding='utf-8')
print(f'Durata {duration} ms, {len(cuts)} intervalli rimossi.')

