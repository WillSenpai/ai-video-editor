from pathlib import Path
import json
import re

folder = Path(__file__).resolve().parent
production = folder.parent
source = production / 'claude-code-cinema-voce-v3'
lemo = production / 'repertorio-lemo-opuscar/sorgenti'
freefield = production / 'repertorio-motion-freefield'

def read(path):
    return path.read_text(encoding='utf-8-sig')

page = read(source / 'index.html')
offline_path = folder / 'index.html'
if offline_path.is_file():
    current_audio = re.search(r'data:audio/mp4;base64,[A-Za-z0-9+/=]+', read(offline_path))
    if current_audio:
        page = re.sub(r'data:audio/mp4;base64,[A-Za-z0-9+/=]+', lambda _: current_audio.group(), page, count=1)
scenes = json.loads(read(source / 'scene.json'))
scenes[0]['name'] = 'Avvio del terminale'
scenes[0]['elements'] = [
    [0, 'Accensione CRT', 'Il monitor si accende da un punto a una linea. Lo shader della demo Lemo costruisce la luce e la grana del display.'],
    [120, 'Claude', 'Il primo blocco entra sull’attacco della voce. È il testo principale del terminale.'],
    [310, 'Code', 'Il secondo blocco completa il nome sull’accento successivo.'],
    [650, 'È davvero il migliore?', 'Il Crash zoom Freefield avvicina leggermente il display quando inizia la domanda. Il testo della domanda resta fermo dopo l’avvicinamento.'],
    [3590, 'Dipende dal compito', 'Il fosforo vira al blu e la risposta sostituisce la domanda sul cue «dipende».'],
    [3590, 'Dal terminale ai file', 'Un comando si dirama verso tre file quando entra la risposta. Il movimento anticipa il lavoro sul progetto, spiegato subito dopo.'],
]
# Il primo elemento è l’accensione. I cue della voce sono gli indici 1–4.
opening = read(folder / 'apertura.js')
crt = read(lemo / 'styles/ascii-crt/demo/crt.js').replace('export function makeCRT', 'function makeCRT')
motion = re.sub(r'^export (function|const) ', r'\1 ', read(freefield/'motion.mjs'), flags=re.M)
motion = 'const freefieldOpening = (()=>{\n' + motion + '\nreturn {sampleMotion};\n})();\n'
mit_lemo = read(lemo/'LICENSES/MIT.txt').replace('*/', '* /')
mit_freefield = read(freefield/'LICENSE-Freefield.txt').replace('*/', '* /')
page, count = re.subn(r'const scenes = .*?;\r?\nconst segments = ', lambda _: 'const scenes = '+json.dumps(scenes,ensure_ascii=False)+';\nconst segments = ', page, count=1, flags=re.S)
assert count == 1
opening_block = '/* Lemo-Opuscar CRT demo: '+mit_lemo+' */\n'+crt+'\n/* Freefield: '+mit_freefield+' */\n'+motion+opening+'\n'
captions_block = read(folder / 'didascalie.js')+'\n'
page, count = re.subn(r'function shot0\(ms,s\)\{.*?(?=function shot1\(ms,s\))',
                      lambda _: opening_block,
                      page,count=1,flags=re.S)
assert count == 1
page, count = re.subn(r'function captions\(ms\)\{.*?(?=function show\(ms\))',
                      lambda _: captions_block, page, count=1, flags=re.S)
assert count == 1
page = page.replace('95,378 s · voce originale', '86,710 s · registrazione di William, montaggio voce V3')
page = page.replace('<main>','<main><p>Apertura CRT · Lemo-Opuscar e Freefield</p>',1)
# Keep playback, timecode and seek controls with the canvas in fullscreen.
page = page.replace('<article><div>', '<article><div id="player">', 1)
page = page.replace('<output id="clock"></output>', '<output id="clock"></output><button type="button" id="fullscreen" aria-pressed="false">Schermo intero</button>', 1)
page = page.replace('</style>', '''
#player .controls{flex-wrap:wrap}
#player:fullscreen,#player.player-expanded{box-sizing:border-box;background:#0b0b0b;color:#fff;padding:8px 16px;display:grid;grid-template-rows:minmax(0,1fr) auto auto auto;justify-items:center;gap:4px;width:100%;height:100%}
#player.player-expanded{position:fixed;inset:0;z-index:100}
#player:fullscreen canvas,#player.player-expanded canvas{width:auto;height:100%;max-width:100%;object-fit:contain;border:0;min-height:0}
#player:fullscreen input,#player.player-expanded input{width:min(90vw,40rem)}
</style>''', 1)
page += '''<script>
(() => {
  const player = document.getElementById('player');
  const button = document.getElementById('fullscreen');
  const expanded = () => document.fullscreenElement === player || player.classList.contains('player-expanded');
  const update = () => {
    button.textContent = expanded() ? 'Esci da schermo intero' : 'Schermo intero';
    button.setAttribute('aria-pressed', String(expanded()));
  };
  button.addEventListener('click', async () => {
    if (document.fullscreenElement === player) await document.exitFullscreen();
    else if (player.classList.contains('player-expanded')) player.classList.remove('player-expanded');
    else {
      try { await player.requestFullscreen(); }
      catch { player.classList.add('player-expanded'); }
    }
    update();
  });
  document.addEventListener('fullscreenchange', update);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && player.classList.contains('player-expanded')) {
      player.classList.remove('player-expanded');
      button.focus();
      update();
    }
  });
})();
</script>'''
(folder / 'index.html').write_text(page,encoding='utf-8')
(folder / 'scene.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

studio_path = folder / 'hyperframes/index.html'
studio_page = read(studio_path)
studio_page, count = re.subn(r'/\* Lemo-Opuscar CRT demo: .*?(?=function shot1\(ms,s\))',
                            lambda _: opening_block, studio_page, count=1, flags=re.S)
assert count == 1
studio_page, count = re.subn(r'(?:const captionLooks = .*?|function captions\(ms\)\{.*?)'
                            r'(?=function show\(ms\))',
                            lambda _: captions_block, studio_page, count=1, flags=re.S)
assert count == 1
studio_path.write_text(studio_page, encoding='utf-8')
