# Pagina di revisione (artifact privato): showcase + 22 video in versione web 720p, fasi, punteggi, storyboard.
# Uso: python lib/pagina-revisione.py   → previews/sito-revisione/{index.html, media/*.mp4, img/*.jpg}
import json, glob, os, subprocess, shutil, html, re

R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# python lib/pagina-revisione.py stili → pagina dei 20 stili combinati (previews/sito-stili)
STILI = len(os.sys.argv) > 1 and os.sys.argv[1] == 'stili'
OUT = os.path.join(R, 'previews', 'sito-stili' if STILI else 'sito-revisione')
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'media')); os.makedirs(os.path.join(OUT, 'img'))

def web(src, dst, crf='30', tetto=None):
    extra = ['-maxrate', tetto, '-bufsize', str(int(tetto[:-1]) * 2) + 'k'] if tetto else []
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', 'scale=1280:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, *extra,
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', dst], check=True)

def ultima(cart):
    p = sorted(glob.glob(os.path.join(cart, 'renders', 'prova-v*.mp4')), key=lambda x: [int(n) for n in re.findall(r'\d+', os.path.basename(x))])
    return p[-1] if p else None

concetti = []
for cj in sorted(glob.glob(os.path.join(R, 'combo-backgrounds' if STILI else '[23]d-backgrounds', '*', 'concept.json')), key=lambda p: os.path.basename(os.path.dirname(p))):
    c = json.load(open(cj, encoding='utf-8')); cart = os.path.dirname(cj)
    mp4 = ultima(cart)
    if not mp4: continue
    web(mp4, os.path.join(OUT, 'media', c['id'] + '.mp4'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(R, 'previews', c['id'] + '-hero.png'), '-vf', 'scale=960:-2', '-q:v', '4', os.path.join(OUT, 'img', c['id'] + '.jpg')], check=True)
    c['_prova'] = os.path.basename(mp4); concetti.append(c)

show = ultima(os.path.join(R, 'showcase-stili' if STILI else 'showcase'))
if show: web(show, os.path.join(OUT, 'media', 'showcase.mp4'), '28', '1150k')   # sotto i 15 MB per file
SB = os.path.join(R, 'documentation', 'storyboard-showcase-stili.md' if STILI else 'storyboard-showcase.md')
sb = open(SB, encoding='utf-8').read() if os.path.exists(SB) else ''
media = sum(c['punteggio']['totale'] for c in concetti) / max(1, len(concetti))

def e(s): return html.escape(str(s))
def fasi(c):
    return ''.join(f"<li><span class='t'>{f['da']:.2f}–{f['a']:.2f} s</span> <b>{e(f['nome'])}</b> · {e(f['cosa'])}</li>" for f in c['fasi'])
schede = ''.join(f"""
<article class="scheda" id="{c['id']}">
  <video src="media/{c['id']}.mp4" poster="img/{c['id']}.jpg" controls muted playsinline loop preload="none"></video>
  <div class="testo">
    <div class="riga"><span class="sigla">{c['id']} · {('3D' if re.search('three|blender', c['motore'], re.I) else '2D') if STILI else ('3D' if c['id'].startswith('A') else '2D')}{' · ' + e(c['combinazione']) if STILI else ''}</span><span class="voto">{str(c['punteggio']['totale']).replace('.', ',')}</span></div>
    <h3>{e(c['titolo'])}</h3>
    <p class="motore">{e(c['motore'])} · {e(c['_prova'])}</p>
    <p>{e(c['composizione'])}</p>
    <ul class="fasi">{fasi(c)}</ul>
    <p class="nota">{e(c['punteggio']['nota'])}</p>
  </div>
</article>""" for c in concetti)
righe_sb = ''
for r in sb.splitlines():
    if r.startswith('| 0') or r.startswith('| 1'):
        cel = [x.strip() for x in r.strip('|').split('|')]
        righe_sb += '<tr>' + ''.join(f'<td>{e(x)}</td>' for x in cel) + '</tr>'
if STILI:
    TIT, OCC, H1 = 'Stili combinati', 'Motion Design Challenge · 20 stili combinati · MP4 di prova', 'Venti stili combinati, ognuno animato'
    INTRO = f"16 combinazioni date e 4 originali (C17-C20), tutte a 1920 × 1080, 7 s e 60 fps, qui in versione web a 720p. Ogni concept ha un elemento principale e 5-8 secondari animati separatamente; nella scheda trovi combinazione, composizione e fasi, il resto (palette, elementi, potenziale di animazione) in documentation/stili-combinati.md. Controllo fotogramma per fotogramma: nessuno scatto, tranne un salto lieve in C02 quando la camera attraversa l'anello. Voto medio, dato da me sui video: {str(round(media, 2)).replace('.', ',')} / 10."
    SEZ = 'I 20 stili'
else:
    TIT, OCC, H1 = 'Motion Design Challenge', 'Motion Design Challenge · 22 background · MP4 di prova', 'Ventidue background animati, 2D e 3D'
    INTRO = f"Tutti a 1920 × 1080 e 7 s, a 60 fps (A03 e A10, renderizzati in Blender, restano a 30), qui in versione web a 720p. Ogni video è stato controllato fotogramma per fotogramma: nessuno scatto. I 3D sono in Blender Cycles o Three.js, i 2D in HyperFrames (SVG, canvas, GLSL). Voto medio, dato da me sui video: {str(round(media, 2)).replace('.', ',')} / 10."
    SEZ = 'I 22 background'
pagina = f"""<title>{TIT}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500&family=JetBrains+Mono&display=swap">
<style>
/* Layout: sala di proiezione. Testata con lo showcase, poi una griglia di schede video (2 colonne, 1 su telefono). Tema unico scuro, scelto. */
:root {{ --bg:#0d0c12; --pan:#16141d; --fg:#ece8f2; --ten:#9b95a8; --lin:#2a2633; --acc:#ff8a3d;
  --display:"Space Grotesk","Segoe UI",system-ui,sans-serif; --testo:"Inter","Segoe UI",system-ui,sans-serif; --mono:"JetBrains Mono",ui-monospace,Consolas,monospace; color-scheme: dark; }}
body {{ background:var(--bg); color:var(--fg); font-family:var(--testo); font-size:15px; line-height:1.55; }}
.pagina {{ max-width:1280px; margin:0 auto; padding-block:36px 64px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; gap:40px; }}
.occhiello {{ font-family:var(--mono); font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:var(--ten); }}
h1 {{ font-family:var(--display); font-size:clamp(28px,5vw,46px); line-height:1.08; margin:6px 0 10px; text-wrap:balance; }}
h2 {{ font-family:var(--display); font-weight:500; font-size:24px; margin:0 0 12px; }}
.intro {{ color:var(--ten); max-width:70ch; margin:0; }}
.richiesta {{ border-left:3px solid var(--acc); background:var(--pan); padding:14px 18px; max-width:72ch; }}
.richiesta b {{ color:var(--fg); }}
video {{ width:100%; aspect-ratio:16/9; display:block; background:#000; border-radius:4px; }}
.griglia {{ display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:28px 24px; }}
.scheda {{ display:grid; gap:12px; min-width:0; }}
.riga {{ display:flex; justify-content:space-between; align-items:baseline; }}
.sigla {{ font-family:var(--mono); font-size:12px; letter-spacing:.06em; color:var(--ten); }}
.voto {{ font-family:var(--mono); font-size:13px; font-variant-numeric:tabular-nums; border:1px solid var(--lin); border-radius:999px; padding:2px 10px; }}
h3 {{ font-family:var(--display); font-weight:500; font-size:21px; margin:2px 0; }}
.motore {{ font-family:var(--mono); font-size:12px; color:var(--ten); margin:0; }}
.testo p {{ margin:6px 0; }}
.fasi {{ list-style:none; padding:0; margin:8px 0; display:grid; gap:4px; font-size:13.5px; }}
.fasi .t {{ font-family:var(--mono); font-size:12px; color:var(--ten); font-variant-numeric:tabular-nums; }}
.nota {{ color:var(--ten); font-size:13.5px; }}
.sb {{ overflow-x:auto; border:1px solid var(--lin); border-radius:4px; }}
table {{ border-collapse:collapse; font-size:12.5px; min-width:900px; }}
td {{ border-bottom:1px solid var(--lin); padding:6px 8px; vertical-align:top; }}
td:first-child, td:nth-child(2) {{ font-family:var(--mono); white-space:nowrap; font-variant-numeric:tabular-nums; }}
@media (max-width:760px) {{ .griglia {{ grid-template-columns:minmax(0,1fr); }} }}
</style>
<div class="pagina">
<header>
  <div class="occhiello">{OCC}</div>
  <h1>{H1}</h1>
  <p class="intro">{INTRO}</p>
</header>
<section>
  <h2>Showcase (muto)</h2>
  {'<video src="media/showcase.mp4" controls muted playsinline preload="metadata"></video>' if show else '<p class="nota">Showcase non ancora renderizzato.</p>'}
  <div class="richiesta" style="margin-top:14px"><b>Serve il tuo ok sullo storyboard qui sotto</b> per l'export finale dello showcase e il confezionamento. Se un background non ti convince, dimmi quale e cosa cambiare: lo correggo e rifaccio la prova.</div>
</section>
<section>
  <h2>{SEZ}</h2>
  <div class="griglia">{schede}</div>
</section>
<section>
  <h2>Storyboard dello showcase</h2>
  <div class="sb"><table><tbody>{righe_sb}</tbody></table></div>
</section>
</div>
"""
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(pagina)
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
print('pagina pronta:', len(concetti), 'concept ·', round(tot / 1e6, 1), 'MB')
