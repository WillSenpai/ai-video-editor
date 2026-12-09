// Intro cinematografica del reel Ergo: scena 01 «The Reveal» + scena 02 «The Presentation».
// Versione 3D (William 07/12/2026): il personaggio è quello di Blender (intro/personaggio-3d.py, posa B di William in
// intro/posa-B-william.json), il cubo è intro/cubo-v2 (freccia del logo Amazon). Sostituisce la versione 2D a ritagli
// (busto, avambraccio e mano dagli artwork), usata fino alla prova v0.2.
// Genera compositions/intro.html (sotto-composizione HyperFrames, 1080×1920 a 30 fps) da:
//   intro/gesto3d-william/gesto-####.png  gesto A→B (45 fotogrammi, RGBA) → assets/intro/personaggio3d.webm
//                                         (tiene la posa A fino a G0, poi il gesto, poi tiene la posa B)
//   intro/cubo-v2/f####.png               cubo ERGO (60 fps, il fotogramma 1 è a 3,60 s della voce) → assets/intro/cubo.webm
//   intro/livelli/sfondo-amazon.png       fondo della prova approvata, sfocato con ffmpeg (sigma 2,5)
//   intro/livelli/carta-grande.png        grana di carta in soft-light al 55%, il ritaglio salta ogni 4 fotogrammi
// Spazio «scena» (dentro #in-cam): il render 3D sta in (0, 360) e misura 1080×1920. Con la camera in identità
// (scala 1, x 0, y −360) l'inquadratura è quella del render e della prova approvata (prova-cubo-3d-v2.mp4).
// La camera non scende mai sotto scala 1 e i bordi del render restano fuori dallo schermo.
// I tempi sono quelli della voce montata: «regala» = 5,14 s.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export const INTRO_FINE = 6.3;          // la scena del download parte qui (la caption 3 resta a tempo con la voce)
export const T_REGALA = 5.14;
const G0 = 2.7;                          // inizio del gesto: il palmo arriva a G0 + 1,0 s, il cubo nasce a 3,6 s

const f3 = (x) => Math.round(x * 1000) / 1000;
const OY = 360;                                                    // il render 3D nello spazio scena
const CUBO = {x: 140, y: OY + 844, lato: 600};                     // posizione della prova approvata (palmo a 360, 1494)
CUBO.cx = CUBO.x + CUBO.lato / 2; CUBO.cy = CUBO.y + CUBO.lato * 0.52;   // centro del corpo del cubo nel render

const nuovo = (da, a) => !fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(da).mtimeMs;
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);

export function preparaAsset(DIR) {
  const INTRO = path.resolve(DIR, '../intro'), A = path.join(DIR, 'assets/intro');
  fs.mkdirSync(A, {recursive: true});
  const VP9 = ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '18', '-row-mt', '1', '-auto-alt-ref', '0'];
  // personaggio: posa A ferma, gesto, posa B ferma, per tutta l'intro
  const g1 = path.join(INTRO, 'gesto3d-william', 'gesto-0045.png'), pers = path.join(A, 'personaggio3d.webm');
  if (nuovo(g1, pers)) ff(['-framerate', '30', '-i', path.join(INTRO, 'gesto3d-william', 'gesto-%04d.png'),
    '-vf', `tpad=start_mode=clone:start_duration=${G0}:stop_mode=clone:stop_duration=${f3(INTRO_FINE - G0 - 1.5 + 0.2)}`, ...VP9, '-r', '30', pers]);
  const c1 = path.join(INTRO, 'cubo-v2', 'f0178.png'), cubo = path.join(A, 'cubo.webm');
  if (nuovo(c1, cubo)) ff(['-framerate', '60', '-i', path.join(INTRO, 'cubo-v2', 'f%04d.png'), ...VP9, cubo]);
  const sf = path.join(INTRO, 'livelli', 'sfondo-amazon.png'), sfa = path.join(A, 'sfondo-3d.png');
  if (nuovo(sf, sfa)) ff(['-i', sf, '-vf', 'gblur=sigma=2.5,eq=brightness=-0.03', sfa]);
  for (const [n, a] of [['carta-grande', 'carta']]) {
    const da = path.join(INTRO, 'livelli', n + '.png'), q = path.join(A, a + '.png');
    if (nuovo(da, q)) fs.copyFileSync(da, q);
  }
  return fs.existsSync(cubo) && fs.existsSync(pers);
}

// camera: scala z con il punto P dello schermo fermo (P è ciò che in identità sta in P)
const cam = (z, px, py) => ({x: f3(px - px * z), y: f3(py - (py + OY) * z), scale: z});

export function creaIntro({DIR, W = 1080, H = 1920}) {
  const conCubo = preparaAsset(DIR);
  const r = [];   // regia GSAP della scena
  const T = (sel, da, a, t, d, ease = 'power2.inOut') => r.push(`tl.fromTo('${sel}', ${JSON.stringify(da)}, {...${JSON.stringify(a)}, duration: ${f3(d)}, ease: '${ease}', immediateRender: false}, ${f3(t)});`);
  const S = (sel, v, t) => r.push(`tl.set('${sel}', ${JSON.stringify(v)}, ${f3(t)});`);

  // ---------------------------------------------------------------- camera
  const CAM = [   // [t, stato, ease del tratto che arriva qui]
    [0.0, cam(1.10, 540, 560)],                        // stretta sul busto mentre la luce lo rivela
    [2.5, cam(1.14, 540, 620), 'sine.inOut'],          // dolly-in lento
    [3.2, cam(1.0, 540, 960), 'power2.inOut'],         // si allarga mentre il braccio sale: si vede tutto il gesto
    [3.9, cam(1.03, 440, 1300), 'power2.out'],         // segue la mano
    [5.1, cam(1.08, 440, 1380), 'power2.inOut'],       // avanza mentre il cubo si assembla
    [6.08, cam(1.12, 440, 1380), 'sine.inOut'],        // si stringe piano sul cubo
    [6.3, {x: f3(540 - CUBO.cx * 2.4), y: f3(960 - CUBO.cy * 2.4), scale: 2.4}, 'power3.in'],   // dentro il cubo: stacco sul download
  ];
  S('#in-cam', CAM[0][1], 0);
  for (let i = 1; i < CAM.length; i++) T('#in-cam', CAM[i - 1][1], CAM[i][1], CAM[i - 1][0], CAM[i][0] - CAM[i - 1][0], CAM[i][2]);
  // fondo: parallasse laterale e profondità di campo quando arriva il cubo
  T('#in-fondo', {x: -14, scale: 1.2}, {x: 10, scale: 1.2}, 0, 3.0, 'sine.inOut');
  // respiro: micro-scala verticale dal basso (il palmo si sposta di 2-3 px, il cubo resta dov'è)
  r.push(`tl.fromTo('#in-respiro', {scaleY: 1}, {scaleY: 1.005, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: 1, immediateRender: false}, 0.2);`);

  // ---------------------------------------------------------------- scena 01: impulso, rivelazione con la luce, ambiente
  T('#in-impulso', {x: -1500, opacity: 0}, {x: 1300, opacity: 1}, 0.1, 0.75, 'power2.inOut');
  S('#in-impulso', {opacity: 0}, 0.86);
  T('#in-buio', {y: -300}, {y: 2150}, 0.45, 1.7, 'power2.inOut');   // il buio scivola via dalla testa ai piedi
  T('#in-fondo-img', {opacity: 0, filter: 'brightness(0.3) blur(0px)'}, {opacity: 1, filter: 'brightness(0.55) blur(0px)'}, 0.5, 1.3, 'sine.inOut');
  T('#in-fondo-img', {filter: 'brightness(0.55) blur(0px)'}, {filter: 'brightness(1) blur(0px)'}, 1.8, 1.2, 'power2.out');
  T('#in-fondo-img', {filter: 'brightness(1) blur(0px)'}, {filter: 'brightness(0.8) blur(3px)'}, 3.3, 0.9, 'sine.inOut');   // fuoco sul primo piano

  // ---------------------------------------------------------------- scena 02: il gesto (nel video 3D), il cubo, «regala»
  T('#in-luce', {opacity: 0}, {opacity: 0.5}, 3.42, 1.5, 'power2.inOut');
  T('#in-luce', {opacity: 0.5}, {opacity: 0.9}, T_REGALA - 0.02, 0.06, 'power4.out');
  T('#in-luce', {opacity: 0.9}, {opacity: 0.55}, T_REGALA + 0.04, 0.5, 'power2.out');
  T('#in-alone-cubo', {opacity: 0, scale: 0.5}, {opacity: 0.6, scale: 1}, 4.0, 1.0, 'power2.out');
  // impatto su «regala»: lampo, onda luminosa, scossa di camera (tecnica camera-shake-wiggle-poi della libreria)
  T('#in-onda', {scale: 0.25, opacity: 0.95}, {scale: 3.4, opacity: 0}, T_REGALA, 0.62, 'power2.out');
  T('#in-onda2', {scale: 0.2, opacity: 0.6}, {scale: 2.2, opacity: 0}, T_REGALA + 0.05, 0.5, 'power2.out');
  T('#in-lampo', {opacity: 0}, {opacity: 0.45}, T_REGALA - 0.01, 0.05, 'power4.out');
  T('#in-lampo', {opacity: 0.45}, {opacity: 0}, T_REGALA + 0.04, 0.4, 'power2.out');
  r.push(`tl.to('#in-scossa', {keyframes: [{x: -11, y: 6, duration: 0.03}, {x: 9, y: -7, duration: 0.035}, {x: -7, y: 4, duration: 0.035}, {x: 5, y: -3, duration: 0.04}, {x: -2, y: 2, duration: 0.05}, {x: 0, y: 0, duration: 0.06}]}, ${T_REGALA});`);
  T('#in-stacco', {opacity: 0}, {opacity: 1}, INTRO_FINE - 0.12, 0.12, 'power2.in');
  // grana di carta: il ritaglio salta ogni 4 fotogrammi (come nella prova approvata)
  for (let k = 0; k * 4 / 30 < INTRO_FINE; k++) S('#in-carta-img', {x: -60 * (k % 3), y: -40 * (k % 2)}, k * 4 / 30);

  // ---------------------------------------------------------------- markup
  const R3D = `left:0;top:${OY}px;width:1080px;height:1920px`;
  const html = `<template>
  <style>
    #intro { position: absolute; inset: 0; overflow: hidden; background: #080808; }
    #in-scossa, #in-cam { position: absolute; left: 0; top: 0; width: 1080px; height: 2280px; transform-origin: 0 0; }
    #in-fondo { position: absolute; ${R3D}; transform-origin: 540px 960px; }
    #in-fondo-img { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; display: block; }
    #in-pers { position: absolute; ${R3D}; overflow: hidden; }
    #in-respiro { position: absolute; inset: 0; transform-origin: 540px 1920px; }
    #in-p3d { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #in-buio { position: absolute; left: -200px; top: 0; width: 1480px; height: 2600px; background: linear-gradient(to bottom, rgba(8,8,8,0) 0px, rgba(8,8,8,0.97) 260px, #080808 420px); }
    #in-luce { position: absolute; left: ${CUBO.cx - 520}px; top: ${CUBO.cy - 380}px; width: 1040px; height: 1000px; mix-blend-mode: screen;
      background: radial-gradient(ellipse at 50% 52%, rgba(255,153,0,0.36) 0%, rgba(255,120,0,0.13) 34%, rgba(255,120,0,0) 64%); }
    #in-alone-cubo { position: absolute; left: ${CUBO.cx - 330}px; top: ${CUBO.cy - 330}px; width: 660px; height: 660px; mix-blend-mode: screen;
      background: radial-gradient(circle, rgba(255,153,0,0.3) 0%, rgba(255,153,0,0.07) 45%, rgba(255,153,0,0) 70%); }
    #in-cubo { position: absolute; left: ${CUBO.x}px; top: ${CUBO.y}px; width: ${CUBO.lato}px; height: ${CUBO.lato}px; }
    #in-onda, #in-onda2 { position: absolute; left: ${CUBO.cx - 200}px; top: ${CUBO.cy - 200}px; width: 400px; height: 400px; border-radius: 50%;
      border: 10px solid rgba(255,153,0,0.9); box-shadow: 0 0 40px rgba(255,153,0,0.8), inset 0 0 40px rgba(255,153,0,0.5); }
    #in-onda2 { border-width: 4px; border-color: rgba(242,242,242,0.85); }
    #in-impulso { position: absolute; left: 0; top: 0; width: 900px; height: 1920px; mix-blend-mode: screen;
      background: linear-gradient(90deg, rgba(255,153,0,0) 0%, rgba(255,153,0,0.16) 40%, rgba(255,190,90,0.38) 50%, rgba(255,153,0,0.16) 60%, rgba(255,153,0,0) 100%); }
    #in-lampo { position: absolute; inset: 0; mix-blend-mode: screen; background: radial-gradient(circle at 41% 62%, rgba(255,214,150,0.9), rgba(255,153,0,0.35) 45%, rgba(255,153,0,0) 75%); }
    #in-carta { position: absolute; inset: 0; overflow: hidden; mix-blend-mode: soft-light; opacity: 0.55; }
    #in-carta-img { position: absolute; left: 0; top: 0; width: 1200px; height: 2040px; display: block; }
    #in-stacco { position: absolute; inset: 0; background: #f4f1ec; }
    #in-luce, #in-alone-cubo, #in-onda, #in-onda2, #in-lampo, #in-stacco, #in-impulso { opacity: 0; }   /* stato iniziale nel CSS: il tl.set a 0 non si vede al fotogramma 0 */
  </style>
  <div id="intro" data-composition-id="intro" data-width="${W}" data-height="${H}">
    <div id="in-scossa"><div id="in-cam">
      <div id="in-fondo">
        <img id="in-fondo-img" src="assets/intro/sfondo-3d.png" alt="" style="opacity:0">
      </div>
      <div id="in-pers"><div id="in-respiro">
        ${conCubo ? `<video id="in-p3d" class="clip" src="assets/intro/personaggio3d.webm" muted playsinline data-start="0" data-duration="${INTRO_FINE}" data-track-index="1" data-timeline-label="personaggio 3D (Blender): posa A, gesto, posa B"></video>` : ''}
        <div id="in-buio"></div>
      </div></div>
      <div id="in-luce"></div>
      <div id="in-alone-cubo"></div>
      ${conCubo ? `<video id="in-cubo" class="clip" src="assets/intro/cubo.webm" muted playsinline data-start="3.6" data-duration="${f3(INTRO_FINE - 3.6)}" data-track-index="2" data-timeline-label="cubo ERGO (Blender)"></video>` : ''}
      <div id="in-onda"></div><div id="in-onda2"></div>
    </div></div>
    <div id="in-impulso"></div>
    <div id="in-lampo"></div>
    <div id="in-carta"><img id="in-carta-img" src="assets/intro/carta.png" alt=""></div>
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
  // GANCIO (William 08/12): i primi secondi devono tenere chi scorre. Il 6° campo fissa un suono del pacchetto
  // (pin per nota, vedi build.mjs); il pianificatore usa la zona gancio (densità permissiva, +3 dB) fino a «regala».
  const EFF = [
    ['rumble', 0.0, 'tenue', 3.2, 'intro: rombo grave', 'sfx-cinematic-sub-drop-04-91084ce8'], ['hud01', 0.12, 'tenue', null, 'intro: impulso elettronico'],
    ['windy', 0.6, 'tenue', 2.6, 'intro: tessitura metallica d\'ambiente', 'sfx-sound-design-sweeper-shimmer-sparkle-air-bee0aa54'], ['riser', 1.7, 'tenue', 1.4, 'intro: riser cinematografico', 'sfx-quick-riser-7-d77cb26a'],
    ['colpo', 2.5, 'normale', 0.6, 'intro: colpo su «forte»', 'sfx-solid-hit-one-d332c84d'],
    ['swoosh-2', G0 + 0.32, 'tenue', 0.6, 'intro: il braccio si alza', 'sfx-swoosh-low-7965eb28'], ['sparkle', 3.62, 'tenue', 0.6, 'intro: i frammenti si raccolgono', 'sfx-whoosh-delay-sparkle-blastwavefx-18828-7c6b32f0'],
    ...[4.06, 4.14, 4.22, 4.3].map((t, i) => [['switch16', 'click02', 'select02', 'switch16'][i], t, 'tenue', null, `intro: struttura ${i + 1}`]),
    ['glass002', 4.34, 'tenue', 0.6, 'intro: pannelli di vetro'], ['colpo', 4.44, 'tenue', 0.5, 'intro: impatto metallico 1'], ['colpo', 4.58, 'tenue', 0.5, 'intro: impatto metallico 2'],
    ['hud03', 4.56, 'normale', null, 'intro: attivazione dei circuiti'], ['revriser', 4.4, 'tenue', 0.75, 'intro: energia'],
    ['sparkle', 4.92, 'normale', 0.8, 'intro: shimmer su ERGO'],
    ['subdrop02', T_REGALA - 0.03, 'accento', 1.4, 'intro: impatto di bassi su «regala»'], ['colpo', T_REGALA - 0.02, 'normale', 1.0, 'intro: colpo su «regala»', 'sfx-cinematic-sub-drop-02-f7f0101a'],
    ['whoosh-cine-1', INTRO_FINE - 0.4, 'normale', 0.9, 'intro: dentro il cubo'],
  ];
  return {EFF, INTRO_FINE, conCubo, GANCIO_FINE: T_REGALA + 0.25};
}
