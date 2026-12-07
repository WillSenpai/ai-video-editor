from pathlib import Path
import json, html

root = Path(__file__).resolve().parent
segments = json.loads((root.parent.parent / 'produzione' / 'claude-code-trascrizione.json').read_text(encoding='utf-8'))

# ASR is provisional. Do not silently rewrite speech or remove repeated words.
words = []
for segment in segments:
    for w in segment.get('words', []):
        if w.get('start') is not None and w.get('end') is not None:
            words.append(dict(w))
for i, w in enumerate(words[:-1]):
    if w['word'].strip().lower() in ('cloud', 'cloud,') and words[i + 1]['word'].strip().lower().startswith('code'):
        w['word'] = w['word'].replace('Cloud', 'Claude').replace('cloud', 'Claude')

groups, current = [], []
for w in words:
    if current and (len(current) >= 4 or w['start'] - current[-1]['end'] > .24 or current[-1]['word'].strip().endswith(('.', '?', '!'))):
        groups.append(current); current=[]
    current.append(w)
if current: groups.append(current)

captions = []
for i, group in enumerate(groups):
    start = group[0]['start']
    end = max(start + .04, group[-1]['end'] + .08)
    if i + 1 < len(groups): end = min(end, groups[i + 1][0]['start'])
    if end <= start: continue
    text = ''.join(w['word'] for w in group).strip()
    captions.append(f'<div id="cap{i}" class="cap clip" data-start="{start:.3f}" data-duration="{end-start:.3f}" data-track-index="8"><span>{html.escape(text)}</span></div>')

scenes = [
  (0, 10.4, 's1', '''<div class="micro">LA DOMANDA</div><div class="hook"><div class="question-lead">È davvero</div><div class="question-end">il <em>migliore?</em></div></div><div class="answer">DIPENDE<span> DAL COMPITO</span></div><div class="orbit"><div class="dot d1"></div><div class="dot d2"></div><div class="dot d3"></div><div class="center">Claude<br>Code</div></div><div class="product-title"><div class="word-claude">Claude</div><div class="word-code">Code</div></div>'''),
  (10.4, 12.9, 's2', '''<div class="micro">DALLA RISPOSTA ALL'AZIONE</div><div class="heading">Un'idea<br>diventa <em>lavoro.</em></div><div class="bubble">«Puoi aiutarmi?»<div class="cursor" aria-label="Freccia del mouse"><svg viewBox="0 0 40 54" width="40" height="54" aria-hidden="true"><path d="M4 3 L4 39 L14 30 L23 49 L31 45 L22 27 L36 26 Z" fill="#171814" stroke="#fffaf2" stroke-width="3" stroke-linejoin="round"/></svg></div></div><div class="flowline"></div><div class="folder f1">FILE</div><div class="folder f2">PROGETTO</div><div class="folder f3">RISULTATO</div>'''),
  (23.3, 13.8, 's3', '''<div class="micro">UN ESEMPIO CONCRETO</div><div class="heading">Una pagina<br><em>prende forma.</em></div><div class="page"><div class="pagehead"><i></i><i></i><i></i></div><div class="pagehero"></div><div class="pagetitle"></div><div class="pagenav"></div><div class="pagebody"><b></b><b></b><b></b></div></div><div class="side-label lab1">ESPLORA</div><div class="side-label lab2">MODIFICA</div><div class="side-label lab3">CONTROLLA</div>'''),
  (37.1, 17.6, 's4', '''<div class="micro">OLTRE IL CODICE</div><div class="heading">Gli strumenti<br>si <em>collegano.</em></div><div class="node core">IDEA</div><div class="link l1"></div><div class="link l2"></div><div class="link l3"></div><div class="node n1">MATERIALI</div><div class="node n2">ANIMAZIONE</div><div class="node n3">VIDEO</div><div class="footnote">CAPACITÀ E PERMESSI DIPENDONO DAGLI STRUMENTI</div>'''),
  (54.7, 12.8, 's5', '''<div class="micro">UN PROGETTO, PIÙ RUOLI</div><div class="heading">Le idee<br>si <em>dividono.</em></div><div class="stack a">RICERCA</div><div class="stack b">SCRITTURA</div><div class="stack c">GRAFICA</div><div class="stack d">REVISIONE</div><div class="assembly">UN SOLO PROGETTO</div>'''),
  (67.5, 13.3, 's6', '''<div class="micro">IL PUNTO IMPORTANTE</div><div class="heading">Non tutto<br>è <em>automatico.</em></div><div class="paper"><span class="err">RISULTATO</span><div class="strike"></div><div class="correct">DA VERIFICARE</div><div class="paperline"></div><div class="paperline short"></div></div><div class="meter-label">LIMITI DI UTILIZZO</div><div class="meter"><div class="fill"></div></div><div class="supervision">SERVE SEMPRE REVISIONE</div>'''),
  (80.8, 14.58, 's7', '''<div class="micro">LA RISPOSTA ONESTA</div><div class="ending"><div class="final-question">Il migliore?</div><div class="final-answer"><em>Provalo.</em></div></div><div class="compare"><div class="metric m1"><span>01</span> TEMPO</div><div class="metric m2"><span>02</span> COSTI</div><div class="metric m3"><span>03</span> QUALITÀ</div></div><div class="endline">SUL TUO PROGETTO.</div>'''),
]
scenehtml = ''.join(f'<section id="{id}" class="scene clip" data-start="{start}" data-duration="{dur}" data-track-index="{i}"><div class="stage">{content}</div></section>' for i, (start, dur, id, content) in enumerate(scenes))

document = '''<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=1080,height=1920"><script src="gsap.min.js"></script><style>
*{box-sizing:border-box}html,body{margin:0;width:1080px;height:1920px;background:#f5f1e9;font-family:Arial,sans-serif;overflow:hidden;color:#171814}#main{position:relative;width:1080px;height:1920px;overflow:hidden}.scene{position:absolute;inset:0;background:#f5f1e9;overflow:hidden}.scene:nth-of-type(even){background:#191a19;color:#f8f2e7}.stage{position:absolute;inset:0}.micro{position:absolute;left:114px;top:203px;font-size:22px;font-weight:800;letter-spacing:5px;color:#cc613e}.heading,.hook,.ending{position:absolute;left:105px;top:290px;font-size:100px;line-height:.98;font-weight:800;letter-spacing:-5px}.hook{font-size:110px}.heading em,.hook em,.ending em{font-family:Georgia,serif;font-weight:400;color:#d26d46}.answer{position:absolute;top:623px;left:110px;font-size:86px;font-weight:900;letter-spacing:-5px;color:#ce6742}.answer span{display:block;font-size:22px;letter-spacing:6px;color:#171814;margin-top:16px}.orbit{position:absolute;left:250px;top:805px;width:550px;height:375px;border:2px solid #d7c9b9;border-radius:50%}.center{position:absolute;left:170px;top:112px;width:210px;height:145px;background:#171814;color:#f9f2e7;border-radius:50%;display:grid;place-content:center;text-align:center;font-size:34px;font-weight:800;line-height:1}.dot{position:absolute;width:26px;height:26px;border-radius:50%;background:#d96b43}.d1{left:32px;top:115px}.d2{right:30px;top:70px}.d3{left:286px;bottom:-13px}.bubble{position:absolute;top:610px;left:120px;width:730px;padding:38px;background:#eee8dc;color:#29251e;border-radius:22px;font-size:43px;font-family:Georgia,serif}.cursor{display:inline-block;width:40px;height:54px;margin-left:18px;vertical-align:middle;line-height:0}.product-title{position:absolute;left:150px;top:825px;width:780px;text-align:center;font-size:112px;font-weight:800;line-height:.95;letter-spacing:-5px;transform-origin:50% 50%}.product-title .word-code{color:#d26d46}.product-title>div,.hook>div{transform-origin:50% 50%}.flowline{position:absolute;left:153px;top:838px;width:5px;height:295px;background:#df754b}.folder{position:absolute;left:200px;width:490px;height:87px;border:2px solid #77766f;border-radius:10px;padding:23px 30px;font-size:27px;letter-spacing:4px}.f1{top:800px}.f2{top:925px}.f3{top:1050px}.page{position:absolute;top:630px;left:132px;width:640px;height:535px;border:5px solid #252622;background:#fffefa;border-radius:18px;overflow:hidden;box-shadow:20px 25px 0 #e8d8c6}.pagehead{height:50px;background:#292b29;padding:18px}.pagehead i{display:inline-block;margin-right:8px;width:13px;height:13px;border-radius:50%;background:#df7451}.pagehero{height:185px;background:#d36a46;margin:20px;border-radius:10px}.pagetitle{height:30px;background:#252622;width:300px;margin:28px 35px}.pagenav{height:12px;background:#cabba9;width:200px;margin:10px 35px}.pagebody{display:flex;gap:14px;margin:35px}.pagebody b{width:150px;height:95px;background:#e9ddce}.side-label{position:absolute;right:65px;color:#b55130;font-size:20px;font-weight:bold;letter-spacing:2px}.lab1{top:800px}.lab2{top:935px}.lab3{top:1080px}.node{position:absolute;display:grid;place-content:center;border-radius:50%;font-size:23px;letter-spacing:2px;font-weight:bold}.core{left:370px;top:765px;width:235px;height:235px;background:#ed7950;color:#161716;font-size:39px}.n1,.n2,.n3{background:#f5efe4;color:#242321;width:180px;height:180px}.n1{left:115px;top:630px}.n2{left:680px;top:680px}.n3{left:565px;top:1020px}.link{position:absolute;background:#a77b69;height:3px;transform-origin:left center}.l1{width:220px;left:260px;top:767px;transform:rotate(18deg)}.l2{width:215px;left:550px;top:825px;transform:rotate(-15deg)}.l3{width:180px;left:540px;top:965px;transform:rotate(46deg)}.footnote{position:absolute;left:110px;top:1215px;font-size:18px;letter-spacing:2px;opacity:.75}.stack{position:absolute;left:158px;width:590px;height:91px;border:2px solid #292b28;border-radius:4px;font-weight:800;letter-spacing:4px;font-size:28px;padding:28px 35px;background:#f8f3e8;box-shadow:12px 12px 0 #e1cdb9}.a{top:665px}.b{top:780px}.c{top:895px}.d{top:1010px}.assembly{position:absolute;left:160px;top:1160px;font-size:25px;color:#b85535;font-weight:800;letter-spacing:3px}.paper{position:absolute;left:150px;top:650px;width:630px;height:470px;background:#f5efe4;color:#20211e;border-radius:7px;padding:60px;transform:rotate(-2deg)}.err{font-size:54px;font-weight:900}.strike{height:8px;background:#da6244;width:380px;margin-top:-26px}.correct{margin-top:75px;font-size:32px;letter-spacing:4px;color:#c35d3c;font-weight:900}.paperline{margin-top:35px;width:380px;height:12px;background:#d8cbb9}.paperline.short{width:260px}.meter-label{position:absolute;left:150px;top:1190px;font-size:22px;letter-spacing:3px}.meter{position:absolute;left:150px;top:1234px;width:525px;height:20px;background:#5a5b55}.fill{width:100%;height:100%;background:#d9724f;transform-origin:left}.supervision{position:absolute;left:150px;top:1290px;font-size:18px;letter-spacing:2px}.ending{top:380px;font-size:135px}.compare{position:absolute;left:130px;top:800px;width:700px}.metric{height:100px;border-bottom:2px solid #beb5a8;font-weight:900;font-size:48px;padding:21px 10px}.metric span{font-size:20px;letter-spacing:3px;color:#c96540;margin-right:65px}.endline{position:absolute;left:140px;top:1230px;font-size:24px;font-weight:bold;letter-spacing:5px;color:#c96540}.cap{position:absolute;top:1350px;left:100px;width:800px;text-align:center;z-index:20;font-size:48px;line-height:1.25;font-weight:800;color:white;overflow:visible}.cap span{background:rgba(20,20,19,.92);padding:8px 16px;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
</style></head><body><div id="main" data-composition-id="main" data-start="0" data-duration="95.38" data-width="1080" data-height="1920">
<audio id="voce" class="clip" data-start="0" data-duration="95.378" data-track-index="9" src="voce.m4a"></audio>__SCENES____CAPTIONS__
</div><script>
const tl=gsap.timeline({paused:true});
tl.from('#s1 .micro',{opacity:0,duration:0.25},0.69);
tl.from('#s1 .word-claude',{scale:.78,y:32,opacity:0,ease:'power4.out',duration:0.42},0.69);
tl.from('#s1 .word-code',{scale:.78,y:32,opacity:0,ease:'power4.out',duration:0.42},1.21);
tl.from('#s1 .question-lead',{y:24,opacity:0,ease:'power4.out',duration:0.38},1.55);
tl.from('#s1 .question-end',{scale:.93,y:24,opacity:0,ease:'power4.out',duration:0.38},2.19);
tl.from('#s1 .answer',{scale:.9,opacity:0,ease:'power4.out',duration:0.5},4.49);
tl.to('#s1 .product-title',{opacity:0,duration:0.4},6.33);
tl.from('#s1 .orbit',{scale:.85,opacity:0,ease:'power4.out',duration:0.55},8.67);
tl.from('#s2 .heading',{x:-50,opacity:0,ease:'power4.out',duration:0.45},10.43);
tl.from('#s2 .bubble',{scale:.9,opacity:0,ease:'power4.out',duration:0.45},11.89);
tl.from('#s2 .flowline',{scaleY:0,transformOrigin:'top',ease:'power2.inOut',duration:0.55},18.85);
tl.from('#s2 .f1',{x:-60,opacity:0,ease:'power4.out',duration:0.4},21.67);
tl.from('#s2 .f2',{x:-60,opacity:0,ease:'power4.out',duration:0.4},22.09);
tl.from('#s2 .f3',{x:-60,opacity:0,ease:'power4.out',duration:0.4},22.09);
tl.from('#s3 .heading',{y:28,opacity:0,ease:'power4.out',duration:0.45},23.31);
tl.from('#s3 .page',{scale:.9,opacity:0,ease:'power4.out',duration:0.5},24.83);
tl.from('#s3 .pagehero',{scaleX:0,transformOrigin:'left',ease:'power3.out',duration:0.55},25.51);
tl.from('#s3 .lab1',{y:28,opacity:0,ease:'power4.out',duration:0.35},26.77);
tl.from('#s3 .lab2',{y:28,opacity:0,ease:'power4.out',duration:0.35},27.89);
tl.from('#s3 .pagetitle',{scaleX:0,transformOrigin:'left',ease:'power3.out',duration:0.45},27.89);
tl.from('#s3 .pagebody b',{y:25,opacity:0,stagger:.08,ease:'power4.out',duration:0.4},29.41);
tl.from('#s3 .lab3',{y:28,opacity:0,ease:'power4.out',duration:0.35},30.93);
tl.from('#s4 .heading',{y:28,opacity:0,ease:'power4.out',duration:0.4},37.1);
tl.from('#s4 .core',{scale:.8,opacity:0,ease:'power4.out',duration:0.5},39.37);
tl.from('#s4 .l1',{scale:0,opacity:0,ease:'power3.out',duration:0.4},42.49);
tl.from('#s4 .n1',{scale:0,opacity:0,ease:'power3.out',duration:0.4},42.49);
tl.from('#s4 .l2',{scale:0,opacity:0,ease:'power3.out',duration:0.4},43.65);
tl.from('#s4 .n2',{scale:0,opacity:0,ease:'power3.out',duration:0.4},43.65);
tl.from('#s4 .l3',{scale:0,opacity:0,ease:'power3.out',duration:0.4},45.27);
tl.from('#s4 .n3',{scale:0,opacity:0,ease:'power3.out',duration:0.4},45.27);
tl.from('#s4 .footnote',{opacity:0,duration:0.4},48.41);
tl.from('#s5 .heading',{y:28,opacity:0,ease:'power4.out',duration:0.45},54.7);
tl.from('#s5 .a',{y:42,opacity:0,ease:'power4.out',duration:0.4},63.71);
tl.from('#s5 .b',{y:42,opacity:0,ease:'power4.out',duration:0.4},64.57);
tl.from('#s5 .c',{y:42,opacity:0,ease:'power4.out',duration:0.4},65.39);
tl.from('#s5 .d',{y:42,opacity:0,ease:'power4.out',duration:0.4},66.07);
tl.from('#s5 .assembly',{opacity:0,duration:0.4},61.53);
tl.from('#s6 .heading',{y:28,opacity:0,ease:'power4.out',duration:0.4},67.53);
tl.from('#s6 .paper',{y:60,opacity:0,ease:'power4.out',duration:0.5},68.93);
tl.from('#s6 .strike',{scaleX:0,transformOrigin:'left',ease:'power3.out',duration:0.4},68.93);
tl.from('#s6 .meter-label, #s6 .meter',{opacity:0,duration:0.3},69.93);
tl.to('#s6 .fill',{scaleX:.34,ease:'power2.inOut',duration:1.65},69.93);
tl.from('#s6 .correct',{scale:.9,opacity:0,ease:'power4.out',duration:0.4},73.41);
tl.from('#s6 .supervision',{opacity:0,duration:0.4},73.41);
tl.from('#s7 .final-question',{scale:.92,opacity:0,ease:'power4.out',duration:0.45},81.75);
tl.from('#s7 .final-answer',{scale:.88,y:25,opacity:0,ease:'power4.out',duration:0.45},87.47);
tl.from('#s7 .m1',{x:-45,opacity:0,ease:'power4.out',duration:0.4},89.65);
tl.from('#s7 .m2',{x:-45,opacity:0,ease:'power4.out',duration:0.4},90.21);
tl.from('#s7 .m3',{x:-45,opacity:0,ease:'power4.out',duration:0.4},90.65);
tl.from('#s7 .endline',{opacity:0,duration:0.45},92.31);
window.__timelines['main']=tl;
</script></body></html>'''
(root / 'index.html').write_text(document.replace('__SCENES__', scenehtml).replace('__CAPTIONS__', '\n'.join(captions)), encoding='utf-8')
print('Generated',len(captions),'caption groups')
