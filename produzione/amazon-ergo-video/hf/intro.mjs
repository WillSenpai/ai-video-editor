// Intro cinematografica del reel Ergo (William, 03/12/2026): scena 01 «The Reveal» + scena 02 «The Presentation».
// Genera compositions/intro.html (sotto-composizione HyperFrames, 1080×1920 a 30 fps) dai livelli di ../intro:
//   livelli/sfondo.png      sfondo pulito (i due artwork hanno lo stesso fondo al pixel; il personaggio è rimosso)
//   livelli/personaggio.png personaggio dell'artwork IMG_4421 (RGBA, volto già nero nell'illustrazione)
//   livelli/busto.png       il personaggio senza avambraccio destro; avambraccio.png l'avambraccio (perno sul gomito)
//   livelli/retro.png       il fianco della giacca dietro l'avambraccio (ricostruito da A)
//   livelli/mano.png        avambraccio e mano aperta dall'artwork IMG_4422 (RGBA): la posa d'arrivo del braccio
//   livelli/nebbia.png      foschia procedurale (seme fisso)
//   cubo/f####.png          cubo ERGO di Blender (cubo-ergo.py) → assets/intro/cubo.webm (VP9 con alpha)
// Spazio «artwork»: i due artwork ingranditi a 1080 di larghezza (×1,40625, 1080×1935). La camera è (z, tx, ty):
// schermo = artwork × z + t. Il personaggio di A cresce verso la scala di B (×1,45, misurata sulle orecchie) mentre la
// camera avanza meno: è la parallasse di un dolly (il soggetto vicino cresce più del fondo lontano).
// I tempi sono quelli della voce montata: «regala» = 5,14 s.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export const INTRO_FINE = 6.3;          // la scena del download parte qui (la caption 3 resta a tempo con la voce)
export const T_REGALA = 5.14;

const f3 = (x) => Math.round(x * 1000) / 1000;
const EA = [520, 872], EB = [551, 689], K = 1.45;      // orecchie in A e in B (spazio artwork), rapporto di scala
const CUBO = {cx: 541, cy: 1212, lato: 680};             // il cubo di Blender (1000 px di render) nello spazio di B

export function preparaAsset(DIR) {
  const INTRO = path.resolve(DIR, '../intro'), A = path.join(DIR, 'assets/intro');
  fs.mkdirSync(A, {recursive: true});
  for (const n of ['sfondo', 'busto', 'bordo-busto', 'avambraccio', 'retro', 'mano', 'nebbia']) {
    const da = path.join(INTRO, 'livelli', n + '.png'), a = path.join(A, n + '.png');
    if (!fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(da).mtimeMs) fs.copyFileSync(da, a);
  }
  const prima = path.join(INTRO, 'cubo', 'f0001.png'), webm = path.join(A, 'cubo.webm');
  if (fs.existsSync(prima) && (!fs.existsSync(webm) || fs.statSync(webm).mtimeMs < fs.statSync(prima).mtimeMs)) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '60', '-i', path.join(INTRO, 'cubo', 'f%04d.png'),
      '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '18', '-row-mt', '1', '-auto-alt-ref', '0', webm]);
  }
  return fs.existsSync(webm);
}

export function creaIntro({DIR, W = 1080, H = 1920}) {
  const conCubo = preparaAsset(DIR);
  const r = [];   // regia GSAP della scena
  const T = (sel, da, a, t, d, ease = 'power2.inOut') => r.push(`tl.fromTo('${sel}', ${JSON.stringify(da)}, {...${JSON.stringify(a)}, duration: ${f3(d)}, ease: '${ease}', immediateRender: false}, ${f3(t)});`);
  const S = (sel, v, t) => r.push(`tl.set('${sel}', ${JSON.stringify(v)}, ${f3(t)});`);

  for (const s of ['#in-palmo', '#in-alone', '#in-mano', '#in-luce', '#in-alone-cubo', '#in-onda', '#in-onda2', '#in-lampo', '#in-stacco', '#in-impulso']) S(s, {opacity: 0}, 0);
  // ---------------------------------------------------------------- camera (zoom, panoramica) e dolly del personaggio
  const CAM = [   // [t, z, tx, ty, ease del tratto che arriva qui]
    [0.0, 0.94, 32, -56],
    [0.8, 0.945, 30, -70, 'sine.inOut'],
    [2.6, 0.99, -6, -280, 'power2.inOut'],     // dolly-in con una piccola deriva laterale
    [3.15, 0.86, 58, -267, 'power2.inOut'],    // si allarga: si vede tutto il braccio che si alza
    [3.9, 0.88, 50, -280, 'power2.out'],       // segue la mano
    [5.1, 1.0, -4, -360, 'power2.inOut'],      // avanza mentre il cubo si assembla
    [6.08, 1.035, -20, -415, 'sine.inOut'],    // si stringe piano sul cubo
    [6.3, 2.4, -758, -2049, 'power3.in'],      // spinta dentro il cubo: stacco sulla scena del download
  ];
  S('#in-cam', {x: CAM[0][2], y: CAM[0][3], scale: CAM[0][1]}, 0);
  for (let i = 1; i < CAM.length; i++) {
    const [t0, z0, x0, y0] = CAM[i - 1], [t, z, x, y, e] = CAM[i];   // fromTo: la scena viene ricercata avanti e indietro
    T('#in-cam', {x: x0, y: y0, scale: z0}, {x, y, scale: z}, t0, t - t0, e);
  }
  // il personaggio di A passa dalla sua scala a quella di B (origine 0 0: x = EA·(1−k) + (EB−EA)·p, con p = (k−1)/(K−1))
  const pers = (kc) => { const p = (kc - 1) / (K - 1); return {x: f3(EA[0] * (1 - kc) + (EB[0] - EA[0]) * p), y: f3(EA[1] * (1 - kc) + (EB[1] - EA[1]) * p), scale: kc}; };
  S('#in-pers', pers(1), 0);
  T('#in-pers', pers(1), pers(1.02), 0, 0.8, 'sine.in');
  T('#in-pers', pers(1.02), pers(K), 0.8, 1.8, 'power2.inOut');
  // fondo: parallasse laterale (il fondo lontano scorre meno della camera) e profondità di campo quando arriva il cubo
  T('#in-fondo', {x: -14, scale: 1.2}, {x: 10, scale: 1.2}, 0, 3.0, 'sine.inOut');   // il fondo è più grande della camera: copre anche quando si allarga
  // micro-movimenti naturali: respiro (scaleY), spalle e busto (rotazione minima attorno ai fianchi)
  r.push(`tl.fromTo('#in-respiro', {scaleY: 1, rotation: -0.25}, {scaleY: 1.006, rotation: 0.3, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: false}, 0.6);`);

  // ---------------------------------------------------------------- scena 01: impulso, rivelazione con la luce, ambiente
  T('#in-impulso', {x: -1500, opacity: 0}, {x: 1300, opacity: 1}, 0.1, 0.75, 'power2.inOut');
  S('#in-impulso', {opacity: 0}, 0.86);
  // il personaggio emerge: la luce scende dalla testa alle spalle, alla giacca, al busto (il buio scivola verso il basso)
  T('#in-buio', {y: 640}, {y: 2150}, 0.45, 1.7, 'power2.inOut');
  T('#in-pers-img, #in-avb-img, #in-retro', {filter: 'brightness(0.05) saturate(0.6)'}, {filter: 'brightness(1) saturate(1)'}, 0.3, 1.6, 'power2.out');
  // il bordo arancione si accende come un riflesso di luce che passa
  T('#in-alone', {opacity: 0}, {opacity: 0.85}, 0.5, 0.5, 'power2.out');
  T('#in-alone', {opacity: 0.85}, {opacity: 0.35}, 1.0, 1.4, 'sine.inOut');
  // ambiente: il fondo si accende tra 1,8 e 3,0 s; luci dei rack, connessioni arancioni, foschia
  T('#in-fondo-img', {opacity: 0, filter: 'brightness(0.3) blur(0px)'}, {opacity: 1, filter: 'brightness(0.55) blur(0px)'}, 0.5, 1.3, 'sine.inOut');
  T('#in-fondo-img', {filter: 'brightness(0.55) blur(0px)'}, {filter: 'brightness(1) blur(0px)'}, 1.8, 1.2, 'power2.out');
  T('#in-fondo-img', {filter: 'brightness(1) blur(0px)'}, {filter: 'brightness(0.8) blur(3px)'}, 3.3, 0.9, 'sine.inOut');   // fuoco sul primo piano
  T('#in-nebbia1', {opacity: 0, x: -120}, {opacity: 0.32, x: 60}, 1.6, 4.7, 'none');
  T('#in-nebbia2', {opacity: 0, x: 80}, {opacity: 0.22, x: -90}, 2.0, 4.3, 'none');
  T('#in-linee path', {strokeDashoffset: 900}, {strokeDashoffset: 0}, 2.0, 1.0, 'power2.inOut');
  T('#in-linee', {opacity: 0}, {opacity: 1}, 1.95, 0.2, 'none');

  // luci dei rack: punti fissi sui due palazzi dello sfondo, ognuno con il suo ritmo (deterministico)
  let seme = 20261203; const rnd = () => ((seme = (seme * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const led = [];
  for (let i = 0; i < 46; i++) {
    const sx = rnd() < 0.5;
    const x = sx ? 25 + rnd() * 140 : 830 + rnd() * 215, y = 500 + rnd() * 820, col = rnd() < 0.35 ? '#ff9900' : '#f2f2f2';
    led.push(`<i id="in-led${i}" class="in-led" style="left:${f3(x)}px;top:${f3(y)}px;background:${col};box-shadow:0 0 8px ${col}"></i>`);
    const t0 = 1.9 + rnd() * 1.1;
    T(`#in-led${i}`, {opacity: 0}, {opacity: 0.9}, t0, 0.12, 'none');
    for (let k = 0; k < 3; k++) { const tk = t0 + 0.4 + rnd() * 3.4; T(`#in-led${i}`, {opacity: 0.9}, {opacity: 0.15}, tk, 0.08, 'none'); T(`#in-led${i}`, {opacity: 0.15}, {opacity: 0.9}, tk + 0.1 + rnd() * 0.2, 0.08, 'none'); }
  }
  // connessioni digitali: percorsi a gradini sui palazzi (spazio artwork)
  const linee = [
    'M 20 1180 L 120 1180 L 120 980 L 190 980 L 190 760', 'M 60 1300 L 60 1100 L 160 1100 L 160 640',
    'M 1060 1250 L 950 1250 L 950 1010 L 880 1010 L 880 700', 'M 1010 1330 L 1010 1140 L 905 1140 L 905 860 L 860 860',
    'M 230 1290 L 300 1290 L 300 1210', 'M 840 1300 L 780 1300 L 780 1215',
  ];

  // ---------------------------------------------------------------- scena 02: il braccio sale, il cubo si materializza
  // la mano parte dal buio sotto l'inquadratura: anticipazione (scende un po'), salita con accelerazione, assestamento
  // il braccio di A si alza fino alla posa di B (rig a ritagli, William 03/12): l'avambraccio ruota sul gomito
  // anticipazione (scende e torna indietro), salita veloce con scorcio (scaleY lungo l'avambraccio) e mosso; nel punto più
  // veloce passa alla mano aperta di B, che si assesta con un piccolo rimbalzo. Il braccio superiore resta quello di A.
  S('#in-avb', {rotation: 0, scaleY: 1}, 0);
  T('#in-avb', {rotation: 0, scaleY: 1}, {rotation: 6, scaleY: 1.01}, 3.0, 0.22, 'sine.inOut');
  T('#in-avb', {rotation: 6, scaleY: 1.01}, {rotation: -128, scaleY: 0.55}, 3.22, 0.4, 'none');   // lineare: allo scambio (3,52 s) il braccio è a circa −95°, già dissolto prima della fine
  T('#in-avb-img', {filter: 'blur(0px)'}, {filter: 'blur(3px)'}, 3.44, 0.14, 'power2.in');
  T('#in-palmo', {opacity: 0, scale: 0.4}, {opacity: 0.95, scale: 1}, 3.12, 0.36, 'power2.out');   // la luce nasce nel palmo
  T('#in-palmo', {opacity: 0.95}, {opacity: 0}, 3.46, 0.08, 'none');
  S('#in-avb', {opacity: 1}, 0);
  T('#in-avb', {opacity: 1}, {opacity: 0}, 3.52, 0.1, 'none');
  S('#in-mano', {y: 70, x: -40, rotation: 10, scale: 0.92}, 0);
  T('#in-mano', {opacity: 0, y: 70, x: -40, rotation: 10, scale: 0.92}, {opacity: 1, y: -16, x: 0, rotation: -1.5, scale: 1}, 3.5, 0.3, 'power3.out');
  T('#in-mano', {y: -16, rotation: -1.5, opacity: 1}, {y: 0, rotation: 0, opacity: 1}, 3.8, 0.34, 'sine.inOut');
  T('#in-mano-img', {filter: 'blur(6px) brightness(0.36)'}, {filter: 'blur(0px) brightness(0.42)'}, 3.5, 0.3, 'power2.out');
  T('#in-mano-img', {filter: 'blur(0px) brightness(0.42)'}, {filter: 'blur(0px) brightness(1)'}, 4.45, 0.6, 'power2.inOut');   // la luce del cubo la accende
  // luce del cubo sulla mano e sulla parte bassa del personaggio, picco su «regala»
  T('#in-luce', {opacity: 0}, {opacity: 0.55}, 3.42, 1.5, 'power2.inOut');
  T('#in-luce', {opacity: 0.55}, {opacity: 1}, T_REGALA - 0.02, 0.06, 'power4.out');
  T('#in-luce', {opacity: 1}, {opacity: 0.6}, T_REGALA + 0.04, 0.5, 'power2.out');
  T('#in-alone-cubo', {opacity: 0, scale: 0.5}, {opacity: 0.7, scale: 1}, 4.0, 1.0, 'power2.out');
  // impatto su «regala»: lampo, onda luminosa, scossa di camera (tecnica camera-shake-wiggle-poi della libreria)
  T('#in-onda', {scale: 0.25, opacity: 0.95}, {scale: 3.4, opacity: 0}, T_REGALA, 0.62, 'power2.out');
  T('#in-onda2', {scale: 0.2, opacity: 0.6}, {scale: 2.2, opacity: 0}, T_REGALA + 0.05, 0.5, 'power2.out');
  T('#in-lampo', {opacity: 0}, {opacity: 0.5}, T_REGALA - 0.01, 0.05, 'power4.out');
  T('#in-lampo', {opacity: 0.5}, {opacity: 0}, T_REGALA + 0.04, 0.4, 'power2.out');
  r.push(`tl.to('#in-scossa', {keyframes: [{x: -11, y: 6, duration: 0.03}, {x: 9, y: -7, duration: 0.035}, {x: -7, y: 4, duration: 0.035}, {x: 5, y: -3, duration: 0.04}, {x: -2, y: 2, duration: 0.05}, {x: 0, y: 0, duration: 0.06}]}, ${T_REGALA});`);
  // stacco: lampo caldo mentre la camera entra nel cubo
  T('#in-stacco', {opacity: 0}, {opacity: 1}, INTRO_FINE - 0.12, 0.12, 'power2.in');

  // ---------------------------------------------------------------- markup
  const ART = 'width:1080px;height:1935px';
  const html = `<template>
  <style>
    #intro { position: absolute; inset: 0; overflow: hidden; background: #080808; }
    #intro .in-strato { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
    #intro .in-strato img { position: absolute; left: 0; top: 0; display: block; }
    #in-scossa, #in-cam { position: absolute; left: 0; top: 0; width: 1080px; height: 1935px; transform-origin: 0 0; }
    #in-respiro { position: absolute; inset: 0; transform-origin: 520px 1935px; }
    #in-alone { position: absolute; left: 0; top: 0; ${ART}; filter: blur(10px) brightness(1.6); mix-blend-mode: screen; }
    #in-buio { position: absolute; left: -200px; top: 0; width: 1480px; height: 2600px; background: linear-gradient(to bottom, rgba(8,8,8,0) 0px, rgba(8,8,8,0.97) 260px, #080808 420px); }
    .in-led { position: absolute; width: 4px; height: 4px; border-radius: 1px; opacity: 0; }
    #in-linee { position: absolute; left: 0; top: 0; ${ART}; opacity: 0; filter: drop-shadow(0 0 5px rgba(255,153,0,0.9)); }
    #in-nebbia1, #in-nebbia2 { position: absolute; left: -260px; width: 1600px; height: 900px; opacity: 0; mix-blend-mode: screen; }
    #in-nebbia1 { top: 700px; } #in-nebbia2 { top: 1100px; transform: scaleX(-1); }
    #in-mano { position: absolute; left: 0; top: 0; ${ART}; transform-origin: 230px 1700px; }
    #in-avb { position: absolute; left: 0; top: 0; ${ART}; transform-origin: 351.6px 1499.1px; }
    #in-palmo { position: absolute; left: 212px; top: 1672px; width: 200px; height: 200px; border-radius: 50%; mix-blend-mode: screen; background: radial-gradient(circle, rgba(255,190,110,0.85) 0%, rgba(255,153,0,0.45) 30%, rgba(255,153,0,0) 70%); }
    #in-fondo { transform-origin: 540px 967px; }
    #in-luce { position: absolute; left: ${CUBO.cx - 520}px; top: ${CUBO.cy - 380}px; width: 1040px; height: 1000px; mix-blend-mode: screen;
      background: radial-gradient(ellipse at 50% 52%, rgba(255,153,0,0.42) 0%, rgba(255,120,0,0.16) 34%, rgba(255,120,0,0) 64%); }
    #in-alone-cubo { position: absolute; left: ${CUBO.cx - 330}px; top: ${CUBO.cy - 330}px; width: 660px; height: 660px; mix-blend-mode: screen;
      background: radial-gradient(circle, rgba(255,153,0,0.35) 0%, rgba(255,153,0,0.08) 45%, rgba(255,153,0,0) 70%); }
    #in-cubo { position: absolute; left: ${CUBO.cx - CUBO.lato / 2}px; top: ${CUBO.cy - CUBO.lato / 2}px; width: ${CUBO.lato}px; height: ${CUBO.lato}px; }
    #in-onda, #in-onda2 { position: absolute; left: ${CUBO.cx - 200}px; top: ${CUBO.cy - 200}px; width: 400px; height: 400px; border-radius: 50%;
      border: 10px solid rgba(255,153,0,0.9); box-shadow: 0 0 40px rgba(255,153,0,0.8), inset 0 0 40px rgba(255,153,0,0.5); }
    #in-onda2 { border-width: 4px; border-color: rgba(242,242,242,0.85); }
    #in-impulso { position: absolute; left: 0; top: 0; width: 900px; height: 1920px; mix-blend-mode: screen;
      background: linear-gradient(90deg, rgba(255,153,0,0) 0%, rgba(255,153,0,0.16) 40%, rgba(255,190,90,0.38) 50%, rgba(255,153,0,0.16) 60%, rgba(255,153,0,0) 100%); }
    #in-lampo { position: absolute; inset: 0; mix-blend-mode: screen; background: radial-gradient(circle at 50% 45%, rgba(255,214,150,0.9), rgba(255,153,0,0.35) 45%, rgba(255,153,0,0) 75%); }
    #in-stacco { position: absolute; inset: 0; background: #f4f1ec; }
    #in-fondale { position: absolute; left: 0; top: 1620px; width: 1080px; height: 420px; background: linear-gradient(to bottom, rgba(8,8,8,0), #080808 70%); }
  </style>
  <div id="intro" data-composition-id="intro" data-width="${W}" data-height="${H}">
    <div id="in-scossa"><div id="in-cam">
      <div id="in-fondo" class="in-strato" style="${ART}">
        <img id="in-fondo-img" src="assets/intro/sfondo.png" alt="" style="${ART};opacity:0">
        ${led.join('')}
        <svg id="in-linee" viewBox="0 0 1080 1935">${linee.map((d) => `<path d="${d}" fill="none" stroke="#ff9900" stroke-width="2.4" stroke-dasharray="900"/>`).join('')}</svg>
        <img id="in-nebbia1" src="assets/intro/nebbia.png" alt="">
        <img id="in-nebbia2" src="assets/intro/nebbia.png" alt="">
      </div>
      <div id="in-pers" class="in-strato" style="${ART}"><div id="in-respiro">
        <img id="in-alone" src="assets/intro/bordo-busto.png" alt="">
        <img id="in-retro" src="assets/intro/retro.png" alt="" style="position:absolute;left:0;top:0;${ART}">
        <img id="in-pers-img" src="assets/intro/busto.png" alt="" style="${ART}">
        <div id="in-avb"><img id="in-avb-img" src="assets/intro/avambraccio.png" alt="" style="position:absolute;left:0;top:0;${ART}"><div id="in-palmo"></div></div>
        <div id="in-buio"></div>
      </div></div>
      <div id="in-luce"></div>
      <div id="in-mano"><img id="in-mano-img" src="assets/intro/mano.png" alt="" style="position:absolute;left:0;top:0;${ART}"></div>
      <div id="in-alone-cubo"></div>
      ${conCubo ? `<video id="in-cubo" class="clip" src="assets/intro/cubo.webm" muted playsinline data-start="3.6" data-duration="${f3(INTRO_FINE - 3.6)}" data-track-index="2" data-timeline-label="cubo ERGO (Blender)"></video>` : ''}
      <div id="in-onda"></div><div id="in-onda2"></div>
    </div></div>
    <div id="in-fondale"></div>
    <div id="in-impulso"></div>
    <div id="in-lampo"></div>
    <div id="in-stacco"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${r.join('\n    ')}
    tl.to({}, {duration: ${INTRO_FINE}}, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines['intro'] = tl;
  </script>
</template>
`;
  fs.mkdirSync(path.join(DIR, 'compositions'), {recursive: true});
  fs.writeFileSync(path.join(DIR, 'compositions/intro.html'), html);
  // effetti sonori dell'intro (pacchetto di William, dati/sfx.json): [chiave, t, livello, durata max, nota]
  const EFF = [
    ['rumble', 0.0, 'tenue', 3.2, 'intro: rombo grave'], ['hud01', 0.12, 'tenue', null, 'intro: impulso elettronico'],
    ['windy', 0.6, 'tenue', 2.6, 'intro: tessitura metallica d\'ambiente'], ['riser', 1.7, 'tenue', 1.4, 'intro: riser cinematografico'],
    ['swoosh-2', 3.28, 'tenue', 0.6, 'intro: il braccio si alza'], ['sparkle', 3.62, 'tenue', 0.6, 'intro: i frammenti si raccolgono'],
    ...[4.06, 4.14, 4.22, 4.3].map((t, i) => [['switch16', 'click02', 'select02', 'switch16'][i], t, 'tenue', null, `intro: struttura ${i + 1}`]),
    ['glass002', 4.34, 'tenue', 0.6, 'intro: pannelli di vetro'], ['colpo', 4.44, 'tenue', 0.5, 'intro: impatto metallico 1'], ['colpo', 4.58, 'tenue', 0.5, 'intro: impatto metallico 2'],
    ['hud03', 4.56, 'normale', null, 'intro: attivazione dei circuiti'], ['revriser', 4.4, 'tenue', 0.75, 'intro: energia'],
    ['sparkle', 4.92, 'normale', 0.8, 'intro: shimmer su ERGO'],
    ['subdrop02', T_REGALA - 0.03, 'accento', 1.4, 'intro: impatto di bassi su «regala»'], ['colpo', T_REGALA - 0.02, 'normale', 1.0, 'intro: colpo su «regala»'],
    ['whoosh-cine-1', INTRO_FINE - 0.4, 'normale', 0.9, 'intro: dentro il cubo'],
  ];
  return {EFF, INTRO_FINE, conCubo};
}
