// Parte «Apple lo sa benissimo» (William, 02/12/2026), prima metà: le prove. Sfondo carta; «LO SA.» in grande, poi le
// pagine vere dei due articoli (MacRumors 29/01/2019, 9to5Mac 03/05/2024: ../pagine-vere/cattura-articoli.mjs) dentro
// una scheda: la camera scorre sulla pagina e un evidenziatore si apre sulla frase quando la voce la dice.
// Tempi: ../bilancia-hf/dati/aggiunta-caption.json (voce vera o stima). La seconda metà è la bilancia (../bilancia-hf).
// pezziProve(off) → {html, regia, eff, css, cap, durata, bil0}; eff = effetti per la lista EFF del reel ([nome, t, livello, durata, nota]).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const f3 = (x) => +x.toFixed(3);
const norma = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// scheda della pagina: 860 px di larghezza = 430 px CSS × 2
const SX = 110, SY = 380, SW = 860, SH = 950, K = 2;
const ARTICOLI = {
  'art-2019': {taglio: 1700, etichetta: 'Tim Cook, CEO Apple · call con gli investitori, 29/01/2019'},
  'art-2024': {taglio: 1400, etichetta: 'Luca Maestri, CFO Apple · call con gli investitori, 02/05/2024'},
};

export const CSS = `
  #als-fondo { background: #f4f1ec; height: 1920px; }
  .als-grande { position: absolute; left: 0; width: 1080px; text-align: center; color: #141414; font-family: 'Archivo Black', sans-serif; }
  .als-riga { overflow: hidden; }
  .als-r { display: inline-block; }
  .als-anno { position: absolute; left: 0; top: 120px; width: 1080px; text-align: center; font-family: 'Archivo Black', sans-serif; font-size: 150px; line-height: 1; color: #e5484d; }
  .als-eti { position: absolute; left: 60px; top: 300px; width: 960px; text-align: center; font-family: Arial, sans-serif; font-weight: 700; font-size: 30px; color: rgba(20,20,20,0.7); }
  .als-scheda { position: absolute; left: ${SX}px; top: ${SY}px; width: ${SW}px; height: ${SH}px; overflow: hidden; border-radius: 30px; background: #fff;
    box-shadow: 0 30px 80px rgba(40,30,20,0.28), 0 6px 18px rgba(40,30,20,0.18); }
  .als-pagina { position: absolute; left: 0; top: 0; width: ${SW}px; }
  .als-pagina img { display: block; width: ${SW}px; }
  .als-ev { position: absolute; background: rgba(242,194,48,0.55); mix-blend-mode: multiply; border-radius: 6px; transform-origin: 0 50%; }
  .als-tag { position: absolute; left: 0; width: 1080px; text-align: center; }
  .als-tag span { display: inline-block; padding: 16px 34px; border-radius: 999px; background: #c4262e; color: #f5efe6; font-family: 'Archivo Black', sans-serif; font-size: 44px; letter-spacing: 0.06em; }`;

export function pezziProve(off, {traccia = 120} = {}) {
  const J = JSON.parse(fs.readFileSync(path.resolve(DIR, '../bilancia-hf/dati/aggiunta-caption.json'), 'utf8'));
  const CAP = J.caption, T = (t) => f3(off + t);
  const W = (c, testo, n = 0) => { const w = CAP[c].words.filter((x) => norma(x.t) === norma(testo))[n]; if (!w) throw new Error(`manca «${testo}» nella caption ${c}`); return w.start; };
  // immagini delle pagine: ritaglio della parte utile, JPEG di qualità alta
  const PV = path.resolve(DIR, '../pagine-vere'), AS = path.join(DIR, 'assets/articoli');
  fs.mkdirSync(AS, {recursive: true});
  const pag = {};
  for (const [nome, a] of Object.entries(ARTICOLI)) {
    const src = path.join(PV, nome + '.png'), dst = path.join(AS, nome + '.jpg');
    if (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(src).mtimeMs)
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', `crop=1720:${a.taglio * 4}:0:0,scale=${SW * 2}:-1:flags=lanczos`, '-q:v', '2', dst]);
    pag[nome] = JSON.parse(fs.readFileSync(path.join(PV, nome + '.json'), 'utf8')).parole;
  }
  const regia = [], eff = [], html = [];
  const fine = f3(J.BIL0 + 0.4);                     // la scena resta sotto la bilancia mentre questa entra in dissolvenza
  let tr = traccia;
  const clip = (id, a, b, inner, stile = '') => html.push(`<div id="${id}" class="clip" data-start="${T(a)}" data-duration="${f3(b - a)}" data-track-index="${tr++}" data-timeline-label="Apple lo sa: ${id}" style="position:absolute;left:0;top:0;width:1080px;z-index:29;${stile}">${inner}</div>`);

  // ── fondo e «LO SA.»
  clip('als-fondo', 0, fine, '', 'height:1920px;background:#f4f1ec');
  const t0 = CAP[0].start, tB = W(0, 'benissimo'), t1 = CAP[1].start, tInv = W(1, 'investitori'), t2 = CAP[2].start;
  clip('als-losa', t0, t2, `<div class="als-grande" style="top:430px;font-size:76px;color:rgba(20,20,20,0.55)"><div class="als-riga"><span class="als-r" id="als-l1">APPLE</span></div></div>
    <div class="als-grande" style="top:520px;font-size:230px;line-height:1"><div class="als-riga"><span class="als-r" id="als-l2">LO SA.</span></div></div>
    <svg style="position:absolute;left:170px;top:770px" width="740" height="40"><path id="als-sott" d="M10 22 C 200 8, 520 34, 730 16" stroke="#e5484d" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="760" stroke-dashoffset="760"/></svg>
    <div class="als-tag" style="top:880px"><span id="als-tag">L'HA DETTO AGLI INVESTITORI</span></div>`);
  regia.push(`tl.fromTo('#als-l1', {yPercent: 110}, {yPercent: 0, duration: 0.45, ease: 'power4.out'}, ${T(t0)});`,
    `tl.fromTo('#als-l2', {yPercent: 110, scale: 1.1}, {yPercent: 0, scale: 1, duration: 0.55, ease: 'power4.out'}, ${T(t0 + 0.12)});`,
    `tl.to('#als-sott', {strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut'}, ${T(tB)});`,
    `tl.fromTo('#als-tag', {opacity: 0, scale: 0.6, y: 30}, {opacity: 1, scale: 1, y: 0, duration: 0.4, ease: 'back.out(2.2)'}, ${T(tInv - 0.05)});`,
    `tl.to(['#als-l1', '#als-l2'], {yPercent: -110, duration: 0.3, ease: 'power3.in'}, ${T(t2 - 0.32)});`,
    `tl.to(['#als-sott', '#als-tag'], {opacity: 0, duration: 0.25}, ${T(t2 - 0.3)});`);
  eff.push(['colpo', off + t0 + 0.1, 'tenue', 1.2, 'LO SA.'], ['swoosh-1', off + tB - 0.08, 'tenue', null, 'sottolineatura'], ['pop-bolla', off + tInv - 0.05, 'normale', null, 'agli investitori']);

  // ── le due pagine
  // camera: [istante, y della pagina (px CSS) da mettere in cima alla scheda]; ev: [chiave del riquadro, istante]
  const t5 = CAP[5].start;
  const PAGINE = [
    {nome: 'art-2019', anno: '2019', a: t2, b: t5, cam: [[t2, 180], [W(3, 'Tim') - 0.1, 180], [W(3, 'rate') - 0.15, 1240]],
      ev: [['calo', W(2, 'calo')], ['rate', W(3, 'rate')], ['permute', W(4, 'permute')]]},
    {nome: 'art-2024', anno: '2024', a: t5, b: fine, cam: [[t5, 40], [CAP[6].start - 0.1, 40], [CAP[6].start + 0.35, 1000]],
      ev: [['installment', W(6, 'collegato')], ['soglia', W(6, 'Pro')], ['top', W(7, 'finanziamenti')]]},
  ];
  PAGINE.forEach((P, i) => {
    const id = 'als-' + P.anno, r = pag[P.nome];
    const ev = P.ev.flatMap(([k, t], j) => (r[k] || []).map((q, n) => ({id: `${id}-ev${j}-${n}`, t: t + n * 0.18, q})));
    clip(id, P.a, P.b, `<div class="als-anno"><div class="als-riga"><span class="als-r" id="${id}-anno">${P.anno}</span></div></div>
      <div class="als-eti" id="${id}-eti">${ARTICOLI[P.nome].etichetta}</div>
      <div class="als-scheda" id="${id}-scheda"><div class="als-pagina" id="${id}-pag"><img src="assets/articoli/${P.nome}.jpg" alt="">${ev.map((e) => `<div class="als-ev" id="${e.id}" style="left:${e.q.x * K - 4}px;top:${e.q.y * K - 2}px;width:${e.q.w * K + 8}px;height:${e.q.h * K + 4}px"></div>`).join('')}</div></div>`);
    const tAnno = W(i ? 5 : 2, P.anno);
    regia.push(`tl.fromTo('#${id}-anno', {yPercent: 110}, {yPercent: 0, duration: 0.5, ease: 'power4.out'}, ${T(Math.max(P.a, tAnno - 0.15))});`,
      `tl.fromTo('#${id}-eti', {opacity: 0, y: 14}, {opacity: 1, y: 0, duration: 0.35, ease: 'power2.out'}, ${T(P.a + 0.25)});`,
      `tl.fromTo('#${id}-scheda', {y: 900, rotation: ${i ? 4 : -4}, scale: 0.92}, {y: 0, rotation: 0, scale: 1, duration: 0.7, ease: 'expo.out'}, ${T(P.a)});`,
      `tl.fromTo('#${id}-scheda', {rotationX: 0}, {rotationX: 0, scale: 1.035, duration: ${f3(P.b - P.a - 0.7)}, ease: 'none', transformPerspective: 1400, immediateRender: false}, ${T(P.a + 0.7)});`,
      `tl.set('#${id}-pag', {y: ${-P.cam[0][1] * K}}, ${T(P.a)});`);
    for (let k = 1; k < P.cam.length; k++) {
      const [ta, ya] = P.cam[k - 1], [tb, yb] = P.cam[k];
      if (ya !== yb) regia.push(`tl.fromTo('#${id}-pag', {y: ${-ya * K}}, {y: ${-yb * K}, duration: ${f3(tb - ta)}, ease: 'power3.inOut', immediateRender: false}, ${T(ta)});`);
      if (ya !== yb) eff.push(['swish-veloce', off + ta + 0.05, 'tenue', null, `${P.anno}: la pagina scorre`]);
    }
    ev.forEach((e) => regia.push(`tl.fromTo('#${e.id}', {scaleX: 0}, {scaleX: 1, duration: 0.32, ease: 'power2.out'}, ${T(e.t)});`));
    P.ev.forEach(([k, t]) => eff.push(['select02', off + t, 'tenue', null, `${P.anno}: evidenzia ${k}`]));
    eff.push([i ? 'whoosh-corto-4' : 'whoosh-corto-1', off + P.a - 0.12, 'normale', null, `${P.anno}: entra la pagina`], ['colpo', off + tAnno - 0.1, 'tenue', 1.0, P.anno]);
    if (i === 0) regia.push(`tl.to(['#${id}-anno', '#${id}-eti'], {yPercent: -110, opacity: 0, duration: 0.3, ease: 'power3.in'}, ${T(P.b - 0.3)});`, `tl.to('#${id}-scheda', {y: -1400, rotation: -6, duration: 0.45, ease: 'power3.in'}, ${T(P.b - 0.35)});`);
  });
  // caption della parte nuova, nel tempo del reel
  const cap = CAP.map((g) => ({...g, start: T(g.start), end: T(g.end), words: g.words.map((w) => ({...w, start: T(w.start), end: T(w.end)}))}));
  return {html, regia, eff, css: CSS, cap, durata: J.durata, bil0: J.BIL0, fonte: J.fonte};
}
