// Reel «Tredicesima e regali di Natale» (08/12/2026): circa 126 s, 1080×1920, 30 fps, sulla voce montata di William
// (../voce/voce-montata.wav: ripresa intera + 4 ritocchi incollati da incolla_ritocchi.py, poi voce_montaggio.py --copione).
// Modello: amazon-ergo-video/hf/build.mjs (caption parola per parola, regia GSAP, emoji Telegram, audio su corsie separate,
// effetti scelti dal planner con la tavolozza ironica). Fonti dei numeri: ../dati/fonti.md. Uso: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {misura} from './audio-livelli.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const W = 1080, H = 1920, FPS = 30;
const LEGGERO = process.argv.includes('--leggero');   // resa 3D leggera per il render (vedi lib/set3d.mjs)
const f3 = (x) => Math.round(x * 1000) / 1000;
// palette natalizia: carta calda e inchiostro; rosso Natale come accento, oro sui fondi scuri, verde abete per i «sì»
const C = {carta: '#f6efe3', inchiostro: '#1a1412', rosso: '#c8102e', rossoScuro: '#5c0a16', oro: '#e0b13a', verde: '#1f6b45',
  nero: '#120c0c', grigio: '#8f857a', avorio: '#f8f1e4', seppia: '#ead9b8', seppiaInk: '#4a3520'};

// ---------------------------------------------------------------- caption e tempi della voce montata
const righe = fs.readFileSync(path.join(DIR, 'dati/frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
const CAP = righe.map((r, gi) => {
  const words = r.trim().split(/\s+/).map((tok) => ({t: tok.replace(/^\*/, ''), k: tok.startsWith('*'), start: null, end: null}));
  return {id: 'c' + gi, testo: words.map((w) => w.t).join(' '), words};
});
{
  const ALIAS = {cca: 'cgia', confcommercio: 'confcommercio'};   // whisper scrive «CCA» per CGIA
  const norma = (s) => { const n = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); return ALIAS[n] ?? n; };
  const voce = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/parole-voce.json'), 'utf8')).transcription.map((s) => ({t: s.text.trim(), a: s.offsets.from / 1000, b: s.offsets.to / 1000})).filter((w) => norma(w.t));
  const capW = CAP.flatMap((g) => g.words);
  const A = capW.map((w) => norma(w.t)), B = voce.map((w) => norma(w.t));
  const L = Array.from({length: A.length + 1}, () => new Int16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const abb = new Array(A.length).fill(-1);
  for (let i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) { abb[i++] = j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const nonAbb = capW.filter((_, i) => abb[i] < 0).map((w) => w.t);
  capW.forEach((w, i) => { if (abb[i] >= 0) { w.start = f3(voce[abb[i]].a); w.end = f3(voce[abb[i]].b); } });
  capW.forEach((w, i) => {
    if (w.start !== null) return;
    let p = i - 1; while (p >= 0 && capW[p].start === null) p--;
    let n = i + 1; while (n < capW.length && capW[n].start === null) n++;
    const a = p >= 0 ? capW[p].end : 0, b = n < capW.length ? capW[n].start : a + 0.3;
    const k = (i - p) / (n - p); w.start = f3(a + (b - a) * k * 0.98); w.end = f3(Math.min(b, w.start + 0.25));
  });
  console.log(`voce: ${voce.length} parole, ${capW.length - nonAbb.length}/${capW.length} parole delle caption abbinate${nonAbb.length ? ' (interpolate: ' + nonAbb.join(', ') + ')' : ''}`);
  if (nonAbb.length > 6) throw new Error('troppe parole delle caption non sono nella voce');
  CAP.forEach((g, i) => {
    const prima = g.words[0].start, ultimaPrec = i > 0 ? CAP[i - 1].words.at(-1).end : 0;
    g.start = i === 0 ? 0 : f3(Math.min(Math.max(ultimaPrec + 0.08, prima - 0.5), Math.max(0, prima - 0.12)));
  });
}
const FINE_VOCE = CAP.at(-1).words.at(-1).end;
const DUR = f3(FINE_VOCE + 2.1);
CAP.forEach((g, i) => { g.end = i + 1 < CAP.length ? CAP[i + 1].start : f3(DUR - 0.3); });
const corte = CAP.filter((g) => g.end - g.start < 1).map((g) => `${g.id} ${f3(g.end - g.start)} s`);
const veloci = CAP.filter((g) => g.testo.length / (g.end - g.start) > 20).map((g) => `${g.id} ${Math.round(g.testo.length / (g.end - g.start))} car/s`);
if (corte.length || veloci.length) console.warn('caption da rivedere:', [...corte, ...veloci].join(', '));
const T = (i) => CAP[i].start;
const TW = (i, j) => CAP[i].words[j].start;
const pulisci = (s) => s.toLowerCase().replace(/[^a-zà-ù0-9]/g, '');
const TP = (i, parola) => { const w = CAP[i].words.find((x) => pulisci(x.t) === pulisci(parola)); if (!w) throw new Error(`manca «${parola}» nella caption ${i}`); return w.start; };
fs.writeFileSync(path.join(DIR, 'dati/caption.json'), JSON.stringify(CAP, null, 1));
if (process.env.TEMPI) { CAP.forEach((g, i) => console.log(i, g.start, g.end, g.testo)); process.exit(0); }

// ---------------------------------------------------------------- strumenti di regia (come nei reel iPhone e Amazon)
const regia = [], grafiche = [], MODULI = [];   // MODULI: scene Three.js montate con kit.monta (set 3D)
let tg = 20;
// librerie del set 3D: Three.js r187 e kit3d/set3d dalla libreria motion-knowledge (copiate a ogni build)
{
  const MK = path.join(DIR, '..', '..', '..', 'motion-knowledge', 'runtimes');
  const LIB = path.join(DIR, 'lib');
  const THREE_SRC = path.join(DIR, '..', '..', 'iphone-rate-video', 'bilancia-hf', 'lib', 'three');
  if (!fs.existsSync(path.join(LIB, 'three'))) fs.cpSync(THREE_SRC, path.join(LIB, 'three'), {recursive: true});
  fs.writeFileSync(path.join(LIB, 'kit3d.mjs'), fs.readFileSync(path.join(MK, 'hyperframes', 'three', 'kit3d.mjs'), 'utf8').replace("'../../shared/easing.mjs'", "'./easing.mjs'"));
  fs.copyFileSync(path.join(MK, 'shared', 'easing.mjs'), path.join(LIB, 'easing.mjs'));
  fs.copyFileSync(path.join(MK, 'hyperframes', 'three', 'set3d.mjs'), path.join(LIB, 'set3d.mjs'));
}
const G = (id, a, b, html, cls = '', stile = '') => grafiche.push(`      <div id="${id}" class="clip g ${cls}" data-start="${f3(a)}" data-duration="${f3(b - a)}" data-track-index="${tg++}" data-timeline-label="${id}"${stile ? ` style="${stile}"` : ''}>${html}</div>`);
let SCURI = [];
const suScuro = (t) => SCURI.some(([a, b]) => t >= a - 0.01 && t < b);
const testoSu = (t) => (suScuro(t) ? C.avorio : C.inchiostro);
const entra = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, y: 60, scale: 0.9}, {opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)'}, ${f3(a)});`);
const SCOSSA = (sel, a) => regia.push(`tl.to('${sel}', {keyframes: [{x: -9, duration: 0.033}, {x: 9, duration: 0.033}, {x: -6, duration: 0.033}, {x: 0, duration: 0.04}]}, ${f3(a)});`);
const POP = (sel, a, scossa = false) => { regia.push(`tl.fromTo('${sel}', {opacity: 0, scale: 0.6}, {opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.2)'}, ${f3(a)});`); if (scossa) SCOSSA(sel, a + 0.3); };
const DA_SX = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, x: -90}, {opacity: 1, x: 0, duration: 0.32, ease: 'back.out(1.8)'}, ${f3(a)});`);
const VIA = (sel, a, d = 0.2) => regia.push(`tl.to('${sel}', {opacity: 0, scale: 0.9, duration: ${d}, ease: 'power2.in'}, ${f3(a)});`);
// sfondi per capitolo (William, 08/12: «effetti sui background in base allo stile»): carta con fibre e trama che scorre
// lentamente (parallasse), capitoli scuri con luci bokeh natalizie che fluttuano; posizioni da seme fisso, niente caso.
let nSf = 0;
const SFONDO = (id, a, b, colore, extra = '') => {
  const k = nSf++, rr = (i) => ((Math.sin((k + 1) * 91.7 + i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  let html = '';
  if (extra === 'carta') {
    html = `<i class="sf-fibre"></i><i id="${id}-trama" class="sf-trama"></i><i class="sf-luce"></i>`;
    regia.push(`tl.fromTo('#${id}-trama', {backgroundPosition: '0px 0px'}, {backgroundPosition: '${Math.round(40 + rr(1) * 60)}px ${Math.round(-90 - rr(2) * 60)}px', duration: ${f3(b - a)}, ease: 'none'}, ${f3(a)});`);
  } else if (extra.startsWith('radiale')) {
    const cols = extra === 'radiale' ? ['255,200,120', '255,90,90', '255,230,170'] : ['224,177,58', '255,214,140', '200,16,46'];
    html = [...Array(9)].map((_, i) => `<i id="${id}-b${i}" class="sf-bokeh" style="left:${Math.round(rr(i * 3) * 1000)}px;top:${Math.round(rr(i * 3 + 1) * 1800)}px;width:${Math.round(60 + rr(i * 3 + 2) * 170)}px;height:${Math.round(60 + rr(i * 3 + 2) * 170)}px;background:radial-gradient(circle, rgba(${cols[i % 3]},0.55) 0%, rgba(${cols[i % 3]},0.18) 55%, transparent 70%)"></i>`).join('');
    [...Array(9)].forEach((_, i) => regia.push(`tl.fromTo('#${id}-b${i}', {x: 0, y: 0, opacity: 0.25}, {x: ${Math.round((rr(i + 20) - 0.5) * 160)}, y: ${Math.round(-60 - rr(i + 30) * 160)}, opacity: ${(0.5 + rr(i + 40) * 0.5).toFixed(2)}, duration: ${f3(b - a)}, ease: 'sine.inOut'}, ${f3(a)});`));
  }
  G(id, a, b, html, 'fondo ' + extra, `background-color:${colore}`);
};
const CONTA = (sel, a, da, fino, {dec = 0, gruppi = true, durata = 1.0, ease = 'power2.out'} = {}) =>
  regia.push(`(() => { const o = {v: ${da}}, el = document.querySelector('${sel}'); tl.fromTo(o, {v: ${da}}, {v: ${fino}, duration: ${durata}, ease: '${ease}', immediateRender: false, onUpdate: () => { el.textContent = o.v.toLocaleString('it-IT', {minimumFractionDigits: ${dec}, maximumFractionDigits: ${dec}, useGrouping: ${gruppi}}); }}, ${f3(a)}); })();`);
const TITOLO = (id, a, b, testo, {colore = null, top = 640, size = 150, scossa = false} = {}) => {
  colore ??= testoSu(a);
  G(id, a, b, `<div class="titolo" style="color:${colore};font-size:${size}px">${testo}</div>`, 'blocco' + (suScuro(a) ? ' su-scuro' : ''));
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id}', {opacity: 0, scale: 1.35, filter: 'blur(10px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}, ${f3(a)});`);
  if (scossa) SCOSSA('#' + id, a + 0.35);
  regia.push(`tl.to('#${id}', {opacity: 0, y: -40, duration: 0.2, ease: 'power2.in'}, ${f3(b - 0.22)});`);
};
const FONTE = (id, a, b, testo, top = 1215) => {   // sigla della fonte, piccola, sotto il numero
  G(id, a, b, `<span class="fonte" style="color:${suScuro(a) ? 'rgba(248,241,228,0.62)' : 'rgba(26,20,18,0.55)'}">fonte: ${testo}</span>`, 'blocco', `top:${top}px" data-layout-allow-safe-zone data-x="`);
  regia.push(`tl.fromTo('#${id}', {opacity: 0}, {opacity: 1, duration: 0.3}, ${f3(a + 0.2)});`);
};
const TIMBRO = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, scale: 2.4, rotation: 16}, {opacity: 1, scale: 1, rotation: -8, duration: 0.18, ease: 'power4.in'}, ${f3(a - 0.08)});`);
const KINETICI = new Set();
const KINETICO = (gi, colore, accento, tieniUltima = false) => {   // una parola alla volta al centro (fa da caption)
  KINETICI.add(gi);
  const g = CAP[gi];
  G('k' + gi, g.start, g.end, g.words.map((w, j) => {
    const base = w.k ? 190 : 128, size = Math.round(Math.min(base, 900 / (w.t.length * 0.74)));
    return `<div id="k${gi}_${j}" class="kparola" style="color:${w.k ? accento : colore};font-size:${size}px">${w.t}</div>`;
  }).join(''), 'pieno-trasp');
  g.words.forEach((w, j) => {
    const a = Math.max(g.start, w.start - 0.03), b = Math.max(a + (w.k ? 0.13 : 0.07), j + 1 < g.words.length ? g.words[j + 1].start - 0.03 : g.end);
    regia.push(`tl.fromTo('#k${gi}_${j}', {opacity: 0, scale: ${w.k ? 0.7 : 0.86}}, {opacity: 1, scale: 1, duration: ${w.k ? 0.12 : 0.06}, ease: '${w.k ? 'back.out(3)' : 'power3.out'}'}, ${f3(a)});`);
    if (j + 1 < g.words.length || !tieniUltima) regia.push(`tl.set('#k${gi}_${j}', {opacity: 0}, ${f3(b)});`);
  });
};
const LOTTIE = [];
const EMOJI = (id, nome, a, b, {x, y, size = 200, fr = 0}) => {
  G(id, a, b, `<div id="${id}-l" class="lot"></div>`, 'emo', `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`);
  LOTTIE.push(nome);
  regia.push(`emoji('${id}-l', '${nome}'${fr ? ', ' + fr : ''});`);
  POP('#' + id, a);
  regia.push(`tl.to('#${id}', {opacity: 0, scale: 0.7, duration: 0.18, ease: 'power2.in'}, ${f3(b - 0.2)});`);
};
// icone di interfaccia theSVG (MIT), stile glass: colore con currentColor
const ICONE = JSON.parse(fs.readFileSync(path.resolve(DIR, '../../risorse/svg/thesvg/ui-looks/glass.json'), 'utf8'));
const REALE = (nome, size, extra = '') => `<img class="reale" src="assets/reali/${nome}.png" style="width:${size}px;height:auto;${extra}" alt="">`;   // oggetti veri (Fluent Emoji 3D, Blender)
const ICON = (nome, size, colore) => `<span class="ico" style="width:${size}px;height:${size}px;color:${colore}">${ICONE[nome].replace('<svg', `<svg width="${size}" height="${size}"`)}</span>`;
const AMAZON = fs.readFileSync(path.resolve(DIR, '../../risorse/svg/thesvg/marchi/amazon-default.svg'), 'utf8');
const rnd = (() => { let s = 20261208; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); })();
// neve sui capitoli scuri: fiocchi deterministici (ripetizioni finite, niente repeat infinito)
const NEVE = (id, a, b, n = 34) => {
  G(id, a, b, [...Array(n)].map((_, i) => `<i id="${id}f${i}" class="fiocco" style="left:${Math.round(rnd() * W)}px;width:${6 + Math.round(rnd() * 10)}px;height:${6 + Math.round(rnd() * 10)}px;opacity:${(0.25 + rnd() * 0.5).toFixed(2)}"></i>`).join(''), 'pieno-trasp neve');
  for (let i = 0; i < n; i++) {
    const d = 5 + rnd() * 6, fase = rnd() * d, rip = Math.ceil((b - a + fase) / d);
    regia.push(`tl.fromTo('#${id}f${i}', {y: -40, x: 0}, {y: ${H + 40}, x: ${Math.round((rnd() - 0.5) * 160)}, duration: ${f3(d)}, ease: 'none', repeat: ${rip}}, ${f3(a - fase)});`);
  }
};
// cursore del mouse: si muove con un arco e clicca (onda)
const CURSORE = (id, a, b, passi) => {
  G(id, a, b, `<div id="${id}-c" class="cursore"><svg width="64" height="64" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.5 15 L11.5 22 L14.5 20.8 L11.6 14 L18 14 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg><b id="${id}-o" class="onda"></b></div>`, 'pieno-trasp', 'z-index:45');
  const [p0, ...resto] = passi;
  regia.push(`tl.set('#${id}-c', {x: ${p0[1]}, y: ${p0[2]}}, ${f3(a)});`, `tl.fromTo('#${id}-c', {opacity: 0}, {opacity: 1, duration: 0.2}, ${f3(a)});`);
  resto.forEach(([t, x, y, clic]) => {
    regia.push(`tl.to('#${id}-c', {x: ${x}, y: ${y}, duration: 0.45, ease: 'power3.inOut'}, ${f3(t - 0.5)});`);
    if (clic) regia.push(`tl.to('#${id}-c svg', {scale: 0.82, duration: 0.06, yoyo: true, repeat: 1, transformOrigin: '20% 10%'}, ${f3(t - 0.05)});`, `tl.fromTo('#${id}-o', {scale: 0, opacity: 0.9}, {scale: 1.6, opacity: 0, duration: 0.4, ease: 'power2.out'}, ${f3(t - 0.02)});`);
  });
};
// momenti per gli effetti sonori: [tipo, tempo, livello, durata, nota]
const EFF = [];
const E = (k, t, nota, {liv = 'normale', dur = null, asset = null} = {}) => EFF.push([k, f3(t), liv, dur, nota, asset]);

// ================================================================ SCENE
const REC_FINE = T(12) + 0.6;   // «RECORD» resta leggibile dopo la parola
SCURI = [[0, T(2)], [T(10), T(16)], [T(25), T(28)], [T(38), T(41)], [T(41), T(44)], [T(50), T(58)], [T(58), DUR]];
const STORIA = [T(50), T(58)];   // capitolo storico: carta d'epoca scura

// ---- 0-1 «A dicembre ti arriva uno stipendio in più? E peccato che non sia un regalo.»
// Il regalo si apre e dalla scatola esce la busta paga (pacco3d.mjs, Three.js: pacco vero diviso in scatola e coperchio)
SFONDO('f-0', 0, T(2), C.rossoScuro, 'radiale');
NEVE('neve0', 0, T(2));
grafiche.push(`      <div id="pacco3d" class="clip" data-start="0" data-duration="${f3(T(2))}" data-track-index="${tg++}" data-timeline-label="regalo che si apre (pacco3d.mjs)" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"><canvas id="c-pacco" width="${W}" height="${H}"></canvas></div>`);
MODULI.push(`kit.monta({chiave: 'pacco3d', inizio: 0, durata: ${f3(T(2))}, finestra: [0, ${f3(T(2))}], costruisci: () => pacco3d({w: ${W}, h: ${H}, canvas: document.getElementById('c-pacco'), kit, TT: {piu: ${f3(TP(0, 'più') - 0.1)}, peccato: ${f3(TP(1, 'peccato') - 0.05)}, fine: ${f3(T(2))}}})});`);
TITOLO('t-in-piu', 0, TW(1, 0), 'UNO STIPENDIO<br>IN PIÙ?', {colore: C.avorio, top: 230, size: 104});
EMOJI('e-babbo', 'babbo', 0.1, TW(1, 0), {x: 870, y: 640, size: 190});
TITOLO('t-regalo', TP(1, 'non') - 0.05, T(2), 'NON È UN<br>REGALO', {colore: C.oro, top: 110, size: 92, scossa: true});
EMOJI('e-denti', 'denti', TP(1, 'regalo'), T(2), {x: 175, y: 1180, size: 180});
E('impatto', 0, 'apertura: pacco', {liv: 'accento', asset: 'sfx-continue-hit-222df3c1'}); E('pop', TP(0, 'stipendio'), 'uno stipendio'); E('pop', TP(0, 'più') - 0.05, 'in più');
E('whoosh', TP(1, 'peccato') - 0.1, 'il regalo si apre: esce la busta paga'); E('battuta', TP(1, 'regalo') - 0.05, 'non è un regalo', {liv: 'accento'});

// ---- 2-7 «un dodicesimo… matura ogni mese… un pezzetto alla volta… tutta insieme a Natale… sei mesi, metà»
// Calendario vero (immagine scelta da William, assets/reali/calendario-frontale.png) con i fogli dei mesi che si strappano:
// ogni foglio strappato è un dodicesimo che cade nel salvadanaio.
const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
SFONDO('f-cal', T(2), T(10), C.carta, 'carta');
const CAL_FINE = T(8) + 0.1;
G('cal', T(2), CAL_FINE, `<div id="calw" class="calw"><img class="cal-img" src="assets/reali/calendario-frontale.png" alt="">` +
  `<div class="pagine" data-layout-allow-overlap>${MESI.map((m, i) => `<div id="pg${i}" class="pag" style="z-index:${20 - i}${i ? ';visibility:hidden' : ''}"><span>${m}</span><em>+ 1/12</em></div>`).join('')}` +
  `<div id="pg-sei" class="pag pag-sei" style="z-index:30;opacity:0"><span>6/12</span><em>MESI LAVORATI</em></div></div></div>` +
  `<div id="frazione" class="frazione2">1<i>/</i>12</div>` +
  `<div id="monete" data-layout-ignore>${MESI.map((_, i) => `<i id="mo${i}" class="moneta">${REALE('coin', 78)}</i>`).join('')}</div>` +
  `<div id="salvadanaio" class="salvadanaio2">${REALE('salvadanaio-3d', 330, 'margin:0 auto')}<b><span id="sv-n">0</span><small>/12</small></b></div>` +
  `<div id="meta-tag" class="meta-tag2">= METÀ TREDICESIMA</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#calw', {opacity: 0, y: -260, rotationX: -55, transformPerspective: 1400, transformOrigin: '50% 0%'}, {opacity: 1, y: 0, rotationX: 0, duration: 0.6, ease: 'back.out(1.5)'}, ${f3(T(2))});`);
POP('#frazione', TP(2, 'dodicesimo') - 0.05, true);
regia.push(`tl.to('#frazione', {opacity: 0, scale: 0.6, x: -120, y: 260, duration: 0.25, ease: 'power2.in'}, ${f3(Math.min(T(4) - 0.1, TP(3, 'matura') - 0.3))});`);
// «matura ogni mese, un pezzetto alla volta»: undici fogli si strappano (GEN…NOV) e ogni mese una moneta cade nel salvadanaio
const riempi0 = TP(3, 'matura') - 0.05, riempi1 = T(5) + 0.2, passo = (riempi1 - riempi0) / 12;
POP('#salvadanaio', riempi0 - 0.25);
MESI.forEach((_, i) => {
  const a = riempi0 + i * passo;
  if (i < 11) regia.push(`tl.set('#pg${i + 1}', {visibility: 'visible'}, ${f3(a)});`);
  if (i < 11) regia.push(`tl.to('#pg${i}', {keyframes: [{rotation: ${i % 2 ? 4 : -4}, y: 14, duration: 0.07, ease: 'power1.out'}, {y: 330, rotation: ${i % 2 ? 16 : -16}, opacity: 0, duration: 0.26, ease: 'power2.in'}], transformOrigin: '${i % 2 ? '0% 0%' : '100% 0%'}'}, ${f3(a)});`);
  regia.push(`tl.fromTo('#mo${i}', {opacity: 0, x: ${(i % 3 - 1) * 46}, y: 0, rotation: ${i * 37 % 90 - 45}, scale: 0.7}, {keyframes: [{opacity: 1, y: -40, scale: 1, duration: 0.12, ease: 'power2.out'}, {y: 430, rotation: ${i * 53 % 180 - 90}, scale: 0.7, duration: 0.36, ease: 'power2.in'}, {opacity: 0, duration: 0.04}]}, ${f3(a + 0.04)});`,
    `tl.to('#salvadanaio .reale', {scaleY: 0.92, scaleX: 1.05, duration: 0.06, yoyo: true, repeat: 1, transformOrigin: '50% 100%'}, ${f3(a + 0.5)});`);
});
CONTA('#sv-n', riempi0 + 0.5, 0, 12, {durata: f3(riempi1 - riempi0), ease: 'none'});
E('contatore', riempi0, 'i fogli dei mesi si strappano: una moneta al mese', {dur: f3(riempi1 - riempi0)});
// «te la danno tutta insieme a Natale»: il salvadanaio pieno vola sul foglio di dicembre, che si accende
regia.push(`tl.to('#salvadanaio', {x: 0, y: -560, scale: 0.35, opacity: 0, duration: 0.45, ease: 'power3.in'}, ${f3(TP(6, 'tutta') - 0.05)});`);
regia.push(`tl.to('#pg11', {background: 'linear-gradient(180deg, #ffe9a8, #e0b13a)', boxShadow: '0 0 60px rgba(224,177,58,0.9)', duration: 0.3, ease: 'power2.out'}, ${f3(TP(6, 'tutta') + 0.35)});`);
regia.push(`tl.fromTo('#calw', {scale: 1}, {scale: 1.08, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out'}, ${f3(TP(6, 'tutta') + 0.35)});`);
EMOJI('e-albero', 'albero', TP(6, 'natale') - 0.05, T(7), {x: 540, y: 1060, size: 240});
E('whoosh', TP(6, 'tutta') - 0.1, 'tutta insieme sul foglio di dicembre'); E('cifra', TP(6, 'natale') - 0.05, 'Natale: dicembre si accende');
// «se hai lavorato sei mesi, ne prendi metà»: sul calendario compare 6/12, il salvadanaio torna mezzo
regia.push(`tl.to('#pg-sei', {opacity: 1, duration: 0.2}, ${f3(TP(7, 'sei') - 0.1)});`, `tl.fromTo('#pg-sei span', {scale: 0.5}, {scale: 1, duration: 0.3, ease: 'back.out(2.4)'}, ${f3(TP(7, 'sei') - 0.1)});`);
regia.push(`tl.set('#sv-n', {textContent: '6'}, ${f3(TP(7, 'sei') - 0.1)});`);
regia.push(`tl.fromTo('#salvadanaio', {opacity: 0, x: 0, y: 0, scale: 0.6}, {opacity: 1, scale: 1, x: 0, y: 0, duration: 0.35, ease: 'back.out(2)', immediateRender: false}, ${f3(TP(7, 'sei'))});`);
POP('#meta-tag', TP(7, 'metà') - 0.06, true);
E('pop', TP(7, 'sei'), 'sei mesi'); E('impatto', TP(7, 'metà') - 0.05, 'METÀ');
regia.push(`tl.to('#calw, #salvadanaio, #meta-tag', {opacity: 0, y: -80, duration: 0.3, ease: 'power2.in', stagger: 0.04}, ${f3(T(8) - 0.25)});`);

// ---- 8-9 «se hai cambiato lavoro, la prendi a pezzi: un pezzo dal vecchio capo e uno dal nuovo»
// I due capi (Fluent 3D) e i soldi della tredicesima che passano dall'uno all'altro lungo un arco morbido,
// poi un pezzo da ciascuno arriva a te. (Sostituisce le valigette con le date, bocciate da William come «AI slop».)
const P1 = [250, 640], P2 = [830, 640], PT = [540, 1110], CTRL = [540, 330];
const ARCO = (sel, p0, pc, p2, a, durata, ease = 'sine.inOut', {giro = true, scala = [1, 1]} = {}) => regia.push(`(() => { const o = {u: 0}, el = document.querySelector('${sel}');
  tl.fromTo(o, {u: 0}, {u: 1, duration: ${f3(durata)}, ease: '${ease}', immediateRender: false, onUpdate: () => { const u = o.u, v = 1 - u;
    const x = v * v * ${p0[0]} + 2 * v * u * ${pc[0]} + u * u * ${p2[0]}, y = v * v * ${p0[1]} + 2 * v * u * ${pc[1]} + u * u * ${p2[1]};
    const dx = 2 * v * (${pc[0]} - ${p0[0]}) + 2 * u * (${p2[0]} - ${pc[0]}), dy = 2 * v * (${pc[1]} - ${p0[1]}) + 2 * u * (${p2[1]} - ${pc[1]});
    gsap.set(el, {x, y, xPercent: -50, yPercent: -50, rotation: ${giro ? 'Math.atan2(dy, dx) * 57.3 * 0.35' : 0}, scale: ${scala[0]} + (${scala[1]} - ${scala[0]}) * u, opacity: Math.min(1, u / 0.08, (1 - u) / 0.08 + (${p2 === PT ? 1 : 0}))}); }}, ${f3(a)}); })();`);
G('capi', T(8) - 0.15, T(10), `<svg class="capi-arco" width="${W}" height="${H}"><path id="arco" d="M${P1[0]},${P1[1] - 40} Q${CTRL[0]},${CTRL[1] - 40} ${P2[0]},${P2[1] - 40}" pathLength="1"/></svg>` +
  `<div id="capo1" class="capo2" style="left:${P1[0] - 170}px">${REALE('capo-vecchio', 270)}<span>VECCHIO CAPO</span><b>GEN → GIU</b></div>` +
  `<div id="capo2" class="capo2" style="left:${P2[0] - 170}px">${REALE('capo-nuovo', 270)}<span>NUOVO CAPO</span><b>LUG → DIC</b></div>` +
  [...Array(6)].map((_, i) => `<i id="bn${i}" class="volante">${REALE('euro-banknote', 130)}</i>`).join('') +
  `<i id="mezzo1" class="volante">${REALE('money-bag', 150)}</i><i id="mezzo2" class="volante">${REALE('money-bag', 150)}</i>` +
  `<div id="tu" class="tu2">${REALE('tu', 200)}<span>TU</span><b id="tu-n">0/12</b></div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#capo1', {opacity: 0, x: -260}, {opacity: 1, x: 0, duration: 0.45, ease: 'back.out(1.5)'}, ${f3(T(8) - 0.1)});`);
regia.push(`tl.fromTo('#capo2', {opacity: 0, x: 260}, {opacity: 1, x: 0, duration: 0.45, ease: 'back.out(1.5)'}, ${f3(TP(8, 'cambiato') - 0.1)});`);
regia.push(`tl.fromTo('#arco', {strokeDashoffset: 1}, {strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut'}, ${f3(TP(8, 'cambiato') + 0.1)});`);
// i soldi passano dal vecchio al nuovo capo, uno dietro l'altro
const flusso = TP(8, 'pezzi') - 0.55;
[...Array(6)].forEach((_, i) => ARCO(`#bn${i}`, [P1[0], P1[1] - 40], [CTRL[0], CTRL[1] - 40], [P2[0], P2[1] - 40], flusso + i * 0.11, 0.85, 'sine.inOut', {scala: [0.8, 1.05]}));
regia.push(`tl.to('#capo2 .reale', {scale: 1.08, duration: 0.1, yoyo: true, repeat: 3, ease: 'power1.inOut'}, ${f3(flusso + 0.8)});`);
// «un pezzo dal vecchio capo e uno dal nuovo»: mezza tredicesima da ciascuno arriva a te
POP('#tu', T(9) - 0.1);
ARCO('#mezzo1', P1, [P1[0] - 40, PT[1] - 60], PT, TP(9, 'vecchio') - 0.05, 0.6, 'power2.inOut', {giro: false, scala: [0.7, 1]});
ARCO('#mezzo2', P2, [P2[0] + 40, PT[1] - 60], PT, TP(9, 'nuovo') - 0.05, 0.6, 'power2.inOut', {giro: false, scala: [0.7, 1]});
regia.push(`tl.set('#tu-n', {textContent: '6/12'}, ${f3(TP(9, 'vecchio') + 0.55)});`, `tl.set('#tu-n', {textContent: '12/12'}, ${f3(TP(9, 'nuovo') + 0.55)});`);
regia.push(`tl.to('#mezzo1, #mezzo2', {opacity: 0, scale: 0.4, duration: 0.15}, ${f3(TP(9, 'nuovo') + 0.6)});`);
regia.push(`tl.fromTo('#tu .reale', {scale: 1}, {scale: 1.12, duration: 0.12, yoyo: true, repeat: 1}, ${f3(TP(9, 'nuovo') + 0.55)});`);
E('click', TP(8, 'cambiato'), 'cambio lavoro'); E('whoosh', flusso - 0.05, 'i soldi passano dal vecchio al nuovo capo');
E('pop', TP(9, 'vecchio') - 0.05, 'mezza dal vecchio capo'); E('pop', TP(9, 'nuovo') - 0.05, 'mezza dal nuovo capo');

// ---- 10-15 «57,4 miliardi netti… un record. 36,4 milioni di persone… 1.200 euro a testa»
SFONDO('f-rec', T(10), REC_FINE, C.nero, 'radiale-nero');
NEVE('neve1', T(10), REC_FINE, 22);
G('record', T(10), REC_FINE, `<div class="etichetta-g" style="color:${C.oro}">TREDICESIME NETTE 2026</div><div class="numero" style="font-size:230px;color:${C.avorio}"><span id="rec-n">0</span></div><div class="numero" style="font-size:92px;color:${C.oro}">MILIARDI</div>` +
  `<div id="timbro-rec" class="timbro" style="border-color:${C.rosso};color:${C.rosso}">RECORD</div>`, 'blocco', 'top:470px');
entra('#record', T(10));
CONTA('#rec-n', TP(10, '57,4') - 0.15, 0, 57.4, {dec: 1, durata: 1.1});
TIMBRO('#timbro-rec', TP(11, 'record'));
SCOSSA('#record', TP(11, 'record') + 0.12);
EMOJI('e-ricco', 'ricco', TP(11, 'record') + 0.1, REC_FINE, {x: 860, y: 330, size: 190});
E('whoosh', T(10) - 0.1, 'stacco al nero', {liv: 'accento'}); E('contatore', TP(10, '57,4') - 0.15, '57,4 miliardi', {dur: 1.1, asset: 'sfx-contatore-20-99f7c803'}); E('timbro', TP(11, 'record') - 0.08, 'RECORD', {liv: 'accento', asset: 'sfx-continue-hit-222df3c1'});
SFONDO('f-pers', REC_FINE, T(16), C.nero, 'radiale-nero');
NEVE('neve1b', REC_FINE, T(16), 22);
G('persone', REC_FINE - 0.05, T(16), `<div class="omini">${[...Array(40)].map((_, i) => `<i id="om${i}">${ICON('user', 78, i % 9 === 4 ? C.grigio : C.oro)}</i>`).join('')}</div>` +
  `<div class="numero pers-n" style="color:${C.avorio}"><span id="pers-n">0</span> <small>MILIONI</small></div><div id="pers-sub" class="pers-sub">dipendenti + pensionati</div>` +
  `<div id="media" class="media"><span>IN MEDIA</span><b>≈ <em id="media-n">0</em> €</b><span>A TESTA</span></div>`, 'pieno-trasp');
regia.push(`tl.fromTo('.omini i', {opacity: 0, scale: 0.3}, {opacity: 1, scale: 1, duration: 0.22, stagger: 0.025, ease: 'back.out(2)'}, ${f3(TP(12, '36,4') - 0.2)});`);
CONTA('#pers-n', TP(12, '36,4') - 0.15, 0, 36.4, {dec: 1, durata: 1.0});
POP('#pers-sub', TP(13, 'dipendenti') - 0.05);
regia.push(`tl.to('.omini', {y: -120, scale: 0.8, opacity: 0.35, duration: 0.4, ease: 'power2.inOut'}, ${f3(TP(14, 'media') - 0.1)});`);
POP('#media', TP(14, 'media') - 0.05);
CONTA('#media-n', TP(14, 'media'), 0, 1200, {durata: f3(TP(14, '1200') + 0.3 - TP(14, 'media'))});
E('contatore', TP(12, '36,4') - 0.15, '36,4 milioni', {dur: 1.0}); E('pop', TP(13, 'dipendenti'), 'dipendenti e pensionati'); E('cifra', TP(14, '1200') - 0.1, '1.200 euro');

// ---- 16-24 «apri la busta paga… più bassa… non è un errore… detrazioni… 9,19%… IRPEF dal 23%… tutta in una volta»
SFONDO('f-busta', T(16), T(25), C.carta, 'carta');
const RIGHE_B = [['Retribuzione lorda', 'tredicesima', 'r-lordo'], ['Contributi INPS', '9,19%', 'r-inps'], ['IRPEF', 'dal 23%', 'r-irpef'], ['Detrazioni lavoro dip.', '—', 'r-detr'], ['NETTO IN BUSTA', '', 'r-netto']];
G('bustapaga', T(16), T(25), `<div id="cedolino" class="cedolino"><div class="ced-t"><b>BUSTA PAGA</b><span>DICEMBRE · 13ª MENSILITÀ</span></div>` +
  RIGHE_B.map(([l, v, id]) => `<div id="${id}" class="ced-r${id === 'r-netto' ? ' netto' : ''}"><span>${l}</span><b id="${id}-v">${v}</b><i class="barra-x"></i><em class="evid"></em></div>`).join('') +
  `</div><div id="confronto" class="confronto"><div><span>STIPENDIO NORMALE</span><i><b id="cf1"></b></i></div><div><span>TREDICESIMA</span><i><b id="cf2"></b></i></div></div>` +
  `<div id="ok-err" class="timbro" style="border-color:${C.verde};color:${C.verde};top:600px;left:220px;font-size:72px">NON È UN ERRORE</div>` +
  `<div id="gia-usate" class="nota-mano">già usate negli altri 11 mesi</div><div id="tutta" class="tutta">TUTTA IN UNA VOLTA</div>`, 'pieno-trasp');
regia.push(`tl.set('.evid', {scaleX: 0}, 0);`);
CURSORE('cur1', T(16), TP(17, 'sembra'), [[T(16), 900, 1180], [TP(16, 'apri') + 0.15, 560, 640, true]]);
regia.push(`tl.fromTo('#cedolino', {opacity: 0, y: 120, rotationX: 50, transformPerspective: 900}, {opacity: 1, y: 0, rotationX: 0, duration: 0.5, ease: 'back.out(1.4)'}, ${f3(TP(16, 'busta') - 0.1)});`);
// «ti sembra più bassa di uno stipendio normale»: confronto di barre
regia.push(`tl.to('#cedolino', {scale: 0.62, y: -210, duration: 0.4, ease: 'power3.inOut'}, ${f3(TP(17, 'sembra') - 0.1)});`);
regia.push(`tl.fromTo('#confronto', {opacity: 0}, {opacity: 1, duration: 0.25}, ${f3(TP(17, 'sembra'))});`,
  `tl.fromTo('#cf1', {scaleX: 0}, {scaleX: 1, duration: 0.45, ease: 'power2.out'}, ${f3(TP(17, 'sembra') + 0.1)});`,
  `tl.fromTo('#cf2', {scaleX: 0}, {scaleX: 0.78, duration: 0.6, ease: 'power2.out'}, ${f3(TP(17, 'bassa') - 0.1)});`);
EMOJI('e-mono', 'monocolo', TP(17, 'bassa'), T(18) + 0.3, {x: 880, y: 1190, size: 170});
TIMBRO('#ok-err', TP(18, 'errore'));
regia.push(`tl.to('#confronto, #ok-err', {opacity: 0, duration: 0.2}, ${f3(TP(19, 'detrazioni') - 0.35)});`);
regia.push(`tl.to('#cedolino', {scale: 1, y: 0, duration: 0.4, ease: 'power3.inOut'}, ${f3(TP(19, 'detrazioni') - 0.35)});`);
// «non ci sono le detrazioni… te le hanno già date negli altri mesi»: la riga si barra
regia.push(`tl.to('#r-detr .evid', {scaleX: 1, duration: 0.25, ease: 'power2.out'}, ${f3(TP(19, 'detrazioni') - 0.1)});`);
regia.push(`tl.fromTo('#r-detr .barra-x', {scaleX: 0}, {scaleX: 1, duration: 0.3, ease: 'power2.inOut'}, ${f3(TP(20, 'dipendente'))});`);
regia.push(`tl.to('#r-detr', {opacity: 0.45, duration: 0.2}, ${f3(TP(20, 'dipendente') + 0.3)});`);
POP('#gia-usate', TP(21, 'già') - 0.05);
regia.push(`tl.to('#r-detr .evid, #gia-usate', {opacity: 0, duration: 0.2}, ${f3(T(22) - 0.05)});`);
// «paghi i contributi, il 9,19%, e poi l'IRPEF piena, dal 23% in su»: righe evidenziate, i valori si scrivono
regia.push(`tl.to('#r-inps .evid', {scaleX: 1, duration: 0.25}, ${f3(TP(22, 'contributi') - 0.1)});`);
regia.push(`tl.fromTo('#r-inps-v', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'steps(6)'}, ${f3(TP(22, '9,19%') - 0.15)});`);
regia.push(`tl.to('#r-irpef .evid', {scaleX: 1, duration: 0.25}, ${f3(TP(23, "l'IRPEF") - 0.1)});`);
regia.push(`tl.fromTo('#r-irpef-v', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'steps(7)'}, ${f3(TP(23, '23%') - 0.15)});`);
E('click', TP(16, 'apri') + 0.12, 'apri la busta'); E('pop', TP(17, 'bassa') - 0.05, 'più bassa'); E('timbro', TP(18, 'errore') - 0.08, 'NON È UN ERRORE', {liv: 'accento', asset: 'sfx-continue-hit-222df3c1'});
E('glitch', TP(20, 'dipendente'), 'detrazioni barrate'); E('typing', TP(22, '9,19%') - 0.2, 'scrive 9,19%', {dur: 0.6}); E('typing', TP(23, '23%') - 0.2, 'scrive 23%', {dur: 0.6});
// «tutta in una volta»: il netto scende di colpo
regia.push(`tl.to('#r-netto .evid', {scaleX: 1, duration: 0.2}, ${f3(T(24))});`);
POP('#tutta', TP(24, 'volta') - 0.25, true);
E('impatto', TP(24, 'volta') - 0.25, 'tutta in una volta');

// ---- 25-27 «Così lo Stato ha un guadagno totale di circa 14,5 miliardi di IRPEF. Un bel biglietto d'augurio per il Natale.»
SFONDO('f-stato', T(25), T(28), C.nero, 'radiale-nero');
NEVE('neve2', T(25), T(28), 26);
G('stato', T(25), T(28), `<div class="etichetta-g" style="color:${C.oro}">IL GUADAGNO DELLO STATO</div><div class="numero" style="font-size:220px;color:${C.avorio}"><span id="stato-n">0</span></div><div class="numero" style="font-size:80px;color:${C.oro}">MILIARDI DI IRPEF</div>`, 'blocco', 'top:420px');
entra('#stato', T(25));
CONTA('#stato-n', TP(26, '14,5') - 0.15, 0, 14.5, {dec: 1, durata: 1.0});
G('stato-ico', T(25) + 0.15, T(27), `<div id="stato-img" style="position:absolute;left:430px;top:190px">${REALE('classical-building', 220)}</div>`, 'pieno-trasp');   // l'emoji Telegram «stato» usciva come riquadro bianco
POP('#stato-img', T(25) + 0.15);
regia.push(`tl.to('#stato-img', {opacity: 0, y: -60, duration: 0.25}, ${f3(T(27) - 0.15)});`);
// il biglietto d'auguri firmato «lo Stato»
G('biglietto', T(27) - 0.1, T(28), `<div id="bigl" class="biglietto"><div class="bigl-f">Buon Natale!</div><div class="bigl-n">−14,5 mld</div><div class="bigl-s">con affetto,<br><b>lo Stato</b></div></div>`, 'pieno-trasp');
regia.push(`tl.to('#stato', {opacity: 0, y: -60, duration: 0.25}, ${f3(T(27) - 0.15)});`);
regia.push(`tl.fromTo('#bigl', {opacity: 0, rotationY: -90, transformPerspective: 1200, scale: 0.7}, {opacity: 1, rotationY: 0, scale: 1, duration: 0.55, ease: 'back.out(1.4)'}, ${f3(TP(27, 'biglietto') - 0.15)});`);
EMOJI('e-diavolo', 'diavolo', TP(27, "d'augurio"), T(28), {x: 830, y: 1080, size: 200});
E('whoosh', T(25) - 0.1, 'stacco al nero', {liv: 'accento'}); E('contatore', TP(26, '14,5') - 0.15, '14,5 miliardi', {dur: 1.0}); E('cifra', TP(26, 'irpef'), 'IRPEF allo Stato');
E('battuta', TP(27, "d'augurio") - 0.05, 'biglietto d\'auguri dello Stato', {liv: 'accento'});

// ---- 28-37 «E i regali? 209 euro… 8,4 miliardi… 8 su 10… 3 su 4… un terzo in meno di dieci anni fa»
SFONDO('f-reg', T(28), T(38), C.carta, 'carta');
KINETICO(28, C.inchiostro, C.rosso);
EMOJI('e-albero2', 'albero', T(28) + 0.05, T(29), {x: 540, y: 520, size: 260});
G('procapite', T(29), T(31), `<div class="etichetta-g" style="color:${C.rosso}">REGALI, A TESTA</div><div class="numero" style="font-size:200px;color:${C.inchiostro}"><span id="pc-n">211</span> €</div>` +
  `<div id="pc-prima" class="pc-prima">2025: <s>211 €</s></div>`, 'blocco', 'top:470px');
entra('#procapite', T(29));
CONTA('#pc-n', TP(29, '209') - 0.2, 211, 209, {durata: 0.7, ease: 'power1.inOut'});
POP('#pc-prima', TP(30, '211') - 0.1);
EMOJI('e-calo', 'calo', TP(29, '209') + 0.3, T(31), {x: 870, y: 380, size: 170});
G('totale', T(31), T(34), `<div class="etichetta-g" style="color:${C.rosso}">SPESA TOTALE IN REGALI</div>` +
  `<div class="barre2"><div><span>2025</span><i><b id="b25"></b></i><em>8,9 mld</em></div><div><span>2026</span><i><b id="b26"></b></i><em id="b26-e">8,4 mld</em></div></div>` +
  `<div id="meno05" class="meno05">−0,5 MILIARDI</div>`, 'blocco', 'top:470px');
entra('#totale', T(31));
regia.push(`tl.fromTo('#b25', {scaleX: 0}, {scaleX: 0.89, duration: 0.5, ease: 'power2.out'}, ${f3(T(31) + 0.1)});`,
  `tl.fromTo('#b26', {scaleX: 0}, {scaleX: 0.84, duration: 0.6, ease: 'power2.out'}, ${f3(TP(31, '8,4') - 0.15)});`);
POP('#meno05', TP(32, 'mezzo') - 0.05, true);
G('ottosu10', T(34), T(36), `<div class="dieci">${[...Array(10)].map((_, i) => `<i id="d${i}">${REALE('wrapped-gift', 120, i < 8 ? '' : 'filter:grayscale(1) opacity(0.35)')}</i>`).join('')}</div><div id="dieci-t" class="dieci-t"><b style="color:${C.rosso}">8 SU 10</b> fanno ancora i regali</div>` +
  `<div class="quattro">${[...Array(4)].map((_, i) => `<i id="q${i}" class="faccia">${REALE(i < 3 ? 'frowning-face' : 'slightly-smiling-face', 130)}</i>`).join('')}</div><div id="quattro-t" class="dieci-t" style="top:1020px"><b style="color:${C.rosso}">3 SU 4</b> si aspettano un Natale più dimesso</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('.dieci i', {opacity: 0, y: 40, scale: 0.6}, {opacity: 1, y: 0, scale: 1, duration: 0.25, stagger: 0.05, ease: 'back.out(2)'}, ${f3(T(34))});`);
POP('#dieci-t', TP(34, 'italiani'));
regia.push(`tl.fromTo('.quattro i', {opacity: 0, scale: 0.4}, {opacity: 1, scale: 1, duration: 0.25, stagger: 0.08, ease: 'back.out(2)'}, ${f3(TP(35, '3') - 0.1)});`);
POP('#quattro-t', TP(35, 'aspettano') - 0.1);
EMOJI('e-sciolto', 'sciolto', TP(35, 'dimesso') - 0.1, T(36), {x: 880, y: 1150, size: 160});
G('dieci-anni', T(36), T(38), `<div class="etichetta-g" style="color:${C.rosso}">SPESA PER I REGALI</div>` +
  `<div class="barre2"><div><span>10 ANNI FA</span><i><b id="b10"></b></i><em>100%</em></div><div><span>OGGI</span><i><b id="b0"></b></i><em id="b0-e">−⅓</em></div></div>`, 'blocco', 'top:520px');
entra('#dieci-anni', T(36));
regia.push(`tl.fromTo('#b10', {scaleX: 0}, {scaleX: 1, duration: 0.5, ease: 'power2.out'}, ${f3(T(36) + 0.15)});`,
  `tl.fromTo('#b0', {scaleX: 1}, {scaleX: 0.667, duration: 0.6, ease: 'power3.inOut'}, ${f3(TP(37, 'terzo') - 0.15)});`);
SCOSSA('#dieci-anni', TP(37, 'terzo') + 0.4);
E('pop', T(28), 'e i regali?'); E('contatore', TP(29, '209') - 0.2, '211 → 209 euro', {dur: 0.7}); E('pop', TP(30, '211') - 0.1, '2025: 211');
E('whoosh', T(31) - 0.1, 'spesa totale'); E('cifra', TP(31, '8,4') - 0.1, '8,4 miliardi'); E('impatto', TP(32, 'mezzo') - 0.05, '−0,5 miliardi');
E('pop', T(34), '8 su 10'); E('pop', TP(35, '3') - 0.1, '3 su 4'); E('whoosh', T(36) - 0.1, 'dieci anni fa'); E('impatto', TP(37, 'terzo') - 0.1, 'un terzo in meno');

// ---- 38-43 «Vuoi sapere il motivo? Apri bene le orecchie: mutui, carburanti e bollette… 6,5 miliardi al Black Friday»
SFONDO('f-motivo', T(38), T(41), C.nero, 'radiale-nero');
KINETICO(38, C.avorio, C.oro); KINETICO(39, C.avorio, C.oro);
EMOJI('e-occhi', 'occhi', T(38) + 0.05, T(40), {x: 540, y: 520, size: 220});
G('spese', T(40), T(41), [['MUTUI', 'house', 'mutui'], ['CARBURANTI', 'fuel-gauge', 'carburanti'], ['BOLLETTE', 'plug-zap', 'bollette']].map(([s, ic], i) =>
  `<div id="sp${i}" class="spesa" style="top:${420 + i * 260}px">${ICON(ic, 130, C.oro)}<b>${s}</b></div>`).join(''), 'pieno-trasp');
['mutui', 'carburanti', 'bollette'].forEach((p, i) => { DA_SX(`#sp${i}`, TP(40, p) - 0.08); E('impatto', TP(40, p) - 0.06, p.toUpperCase(), {liv: i === 2 ? 'accento' : 'normale', asset: i === 2 ? 'sfx-continue-hit-222df3c1' : null}); });
E('whoosh', T(38) - 0.1, 'stacco al nero', {liv: 'accento'}); E('pop', TP(39, 'orecchie') - 0.1, 'apri le orecchie');
SFONDO('f-bf', T(41), T(44), C.carta, 'carta');
// negozio 3D renderizzato in Blender (template strumenti/blender/template/negozio-black-friday): carrello vero che si
// riempie di pacchi, cartelli -50%, insegne dei marchi sfocate sul fondo. Sopra: etichetta e contatore.
grafiche.push(`      <video id="bf-video" class="clip" src="assets/blender/negozio-bf.mp4" muted playsinline data-start="${f3(T(41) - 0.1)}" data-duration="${f3(T(44) - T(41) + 0.1)}" data-track-index="${tg++}" data-timeline-label="Black Friday 3D (Blender)" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover"></video>`);
G('blackfriday', T(41), T(44), `<div id="bf-tag" class="bf-tag">BLACK FRIDAY</div>` +
  `<div class="numero bf-n" style="color:${C.avorio};text-shadow:0 6px 30px rgba(0,0,0,0.7)"><span class="bf-box"><span id="bf-n">0</span> <small style="color:#ff4d5e">MILIARDI</small></span></div><div class="bf-gia" style="color:${C.avorio}">già spesi a novembre</div>`, 'pieno-trasp');
POP('#bf-tag', T(41));
CONTA('#bf-n', TP(42, '6,5') - 0.15, 0, 6.5, {dec: 1, durata: 0.9});
E('whoosh', T(41) - 0.1, 'Black Friday');
E('contatore', TP(42, '6,5') - 0.15, '6,5 miliardi', {dur: 0.9}); E('cifra', TP(43, 'black') - 0.05, 'Black Friday');

// ---- 44-49 «una famiglia spende in media 1.922 euro… sotto l'albero ne finisce sempre meno… arrivi proprio adesso»
SFONDO('f-fam', T(44), T(50), C.carta, 'carta');
G('famiglia', T(44), T(47), `<div class="etichetta-g" style="color:${C.rosso}">UNA FAMIGLIA, A DICEMBRE</div><div class="numero" style="font-size:170px;color:${C.inchiostro}"><span id="fam-n">0</span> €</div>` +
  `<div id="fam-ug" class="fam-ug"><b>= 2025</b> al netto dell'inflazione</div><div class="fam-nota">tutte le spese, non solo i regali</div>`, 'blocco', 'top:470px');
entra('#famiglia', T(44));
CONTA('#fam-n', TP(45, '1922') - 0.15, 0, 1922, {durata: 1.0});
POP('#fam-ug', TP(46, "l'anno") - 0.1);
G('albero', T(47), T(50), `<div class="albero-w"><div id="alb" class="alb-lot"></div>${[...Array(6)].map((_, i) => `<i id="pk${i}" class="pk" style="left:${200 + i * 115}px">${REALE('wrapped-gift', 104)}</i>`).join('')}</div>` +
  `<div id="dic-tag" class="dic-tag"><span>DIC</span><b>TREDICESIMA</b></div>`, 'pieno-trasp');
LOTTIE.push('albero'); regia.push(`emoji('alb', 'albero');`);
regia.push(`tl.fromTo('.albero-w', {opacity: 0, scale: 0.8}, {opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.7)'}, ${f3(T(47))});`);
[5, 2, 4, 0].forEach((k, i) => regia.push(`tl.to('#pk${k}', {y: 80, opacity: 0, scale: 0.4, duration: 0.25, ease: 'power2.in'}, ${f3(TP(47, 'sempre') - 0.2 + i * 0.16)});`));
regia.push(`tl.to('.albero-w', {y: -160, scale: 0.7, duration: 0.4, ease: 'power3.inOut'}, ${f3(T(48))});`);
POP('#dic-tag', TP(48, 'tredicesima') - 0.05, true);
E('contatore', TP(45, '1922') - 0.15, '1.922 euro', {dur: 1.0}); E('pop', TP(46, "l'anno") - 0.1, '= 2025'); E('whoosh', T(47) - 0.1, 'albero');
E('pop', TP(47, 'meno') - 0.1, 'i pacchi spariscono'); E('impatto', TP(48, 'tredicesima'), 'DIC: tredicesima');

// ---- 50-57 capitolo storico: 1937, 1946, 1960… «farti spendere… eccoti i tuoi soldi, ora spendili»
SFONDO('f-storia', STORIA[0], STORIA[1], C.nero, 'seppia');
// set 3D (lib/set3d.mjs, stile archivio): foto d'epoca vere su un filo, camera che viaggia da un anno all'altro
const S3 = [T(50) - 0.12, T(56)];
const TT3 = {a1946: TP(52, '1946') - S3[0], a1960: TP(53, '1960') - S3[0], raffica: T(54) - S3[0], fine: S3[1] - S3[0], passoRaffica: 0.34};
grafiche.push(`      <div id="storia3d" class="clip" data-start="${f3(S3[0])}" data-duration="${f3(S3[1] - S3[0])}" data-track-index="${tg++}" data-timeline-label="storia 3D (storia3d.mjs + lib/set3d.mjs)" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"><canvas id="c3d" width="${W}" height="${H}"></canvas></div>`);
MODULI.push(`kit.monta({chiave: 'storia3d', inizio: ${f3(S3[0])}, durata: ${f3(S3[1] - S3[0])}, finestra: [${f3(S3[0])}, ${f3(S3[1])}], costruisci: () => storia3d({w: ${W}, h: ${H}, canvas: document.getElementById('c3d'), kit, TT: ${JSON.stringify(Object.fromEntries(Object.entries(TT3).map(([k, v]) => [k, +v.toFixed(3)])))}})});`);
// anni in serif dorato con bagliore + riga a macchina da scrivere (stile documentario), uno per volta
const ANNI = [['1937', 'NASCE LA GRATIFICA NATALIZIA', TP(50, '1937'), TP(52, '1946')], ['1946', 'SI ESTENDE AGLI OPERAI', TP(52, '1946'), TP(53, '1960')], ['1960', 'DIVENTA LEGGE PER TUTTI', TP(53, '1960'), T(54)]];
ANNI.forEach(([anno, riga, a, b], i) => {
  G(`doc${i}`, a - 0.2, b, `<div class="doc-anno" id="doc-a${i}">${anno}</div><div class="doc-riga"><span id="doc-r${i}">${riga}</span></div>`, 'pieno-trasp');
  regia.push(`tl.fromTo('#doc-a${i}', {opacity: 0, scale: 1.25, filter: 'blur(14px) brightness(2.2)'}, {opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)', duration: 0.45, ease: 'power3.out'}, ${f3(a - 0.15)});`);
  regia.push(`tl.fromTo('#doc-r${i}', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: ${f3(riga.length * 0.035)}, ease: 'steps(${riga.length})'}, ${f3(a + 0.3)});`);
  regia.push(`tl.to('#doc${i}', {opacity: 0, duration: 0.2, ease: 'power2.in'}, ${f3(b - 0.22)});`);
  E('timbro', a - 0.1, `anno ${anno}`); E('typing', a + 0.3, `macchina da scrivere: ${riga}`, {dur: +(riga.length * 0.035).toFixed(2), liv: 'tenue'});
});
E('attesa', T(50) - 2.0, 'riser prima della storia', {dur: 2.0, asset: 'sfx-riser-metallico-fb563c8e'}); E('whoosh', T(50) - 0.1, 'stacco: la storia', {liv: 'accento'});
G('spendere', T(54), T(56), `<div id="perche" class="perche">TRA I MOTIVI PER CUI ESISTE…</div><div id="timbro-sp" class="timbro grande" style="border-color:${C.rosso};color:${C.rosso}">FARTI<br>SPENDERE</div>`, 'pieno-trasp');
POP('#perche', T(54) + 0.05);
TIMBRO('#timbro-sp', TP(55, 'spendere'));
SCOSSA('#spendere', TP(55, 'spendere') + 0.12);
EMOJI('e-furbo', 'diavolo', TP(55, 'spendere') + 0.15, T(56), {x: 840, y: 1060, size: 190});
E('pop', T(54) + 0.05, 'tra i motivi'); E('timbro', TP(55, 'spendere') - 0.08, 'FARTI SPENDERE', {liv: 'accento', asset: 'sfx-it-s-time-3ff191bc'});
KINETICO(56, C.avorio, C.oro);
G('spendili', T(57), T(58), `<div class="soldi-pioggia">${[...Array(9)].map((_, i) => `<i id="bn${i}" class="banconota" style="left:${80 + (i * 113) % 900}px">${REALE(i % 3 === 2 ? 'money-with-wings' : 'euro-banknote', 150)}</i>`).join('')}</div>` +
  `<div id="spendili-t" class="titolo spendili">ORA<br><span style="color:${C.oro}">SPENDILI.</span></div>`, 'pieno-trasp');
regia.push(`tl.fromTo('.banconota', {y: -300, rotation: -30, opacity: 0}, {y: 980, rotation: 30, opacity: 1, duration: 1.4, stagger: 0.08, ease: 'power1.in'}, ${f3(T(57))});`);
POP('#spendili-t', TP(57, 'spendili') - 0.08, true);
EMOJI('e-borse', 'borse', TP(57, 'soldi') - 0.1, T(58), {x: 540, y: 380, size: 200});
E('cifra', TP(57, 'soldi') - 0.05, 'eccoti i tuoi soldi'); E('impatto', TP(57, 'spendili') - 0.06, 'SPENDILI', {liv: 'accento', asset: 'sfx-continue-hit-222df3c1'});

// ---- 58-60 «fatti tu un regalo. Mettine da parte una fetta. Tanto lo Stato la sua l'ha già presa.»
SFONDO('f-fine', T(58), DUR, C.rossoScuro, 'radiale');
NEVE('neve3', T(58), DUR, 30);
G('fine', T(58), DUR, `<div id="fetta-w" class="torta"><svg viewBox="0 0 200 200" width="420" height="420"><circle cx="100" cy="100" r="92" fill="${C.oro}"/><path d="M100 100 L100 8 A92 92 0 0 1 179.7 54 Z" fill="#2a0608" opacity="0.85"/><path id="buco-stato" d="M100 100 L179.7 54 A92 92 0 0 1 179.7 146 Z" fill="#2a0608" opacity="0"/><path id="fetta" d="M100 100 L100 8 A92 92 0 0 1 179.7 54 Z" fill="${C.rosso}" stroke="${C.avorio}" stroke-width="3"/></svg></div>` +
  `<div id="porcello" class="porcello">${REALE('salvadanaio-3d', 270)}<em id="lucchetto">${REALE('locked-with-key', 110)}</em></div>` +
  `<div id="fetta-stato" class="fetta-stato"><svg viewBox="0 0 200 200" width="420" height="420"><path d="M100 100 L179.7 54 A92 92 0 0 1 179.7 146 Z" fill="${C.oro}" stroke="${C.avorio}" stroke-width="3"/></svg></div>` +
  `<div id="t-regalo-tu" class="titolo fine-t">FATTI TU<br><span style="color:${C.oro}">UN REGALO</span></div>`, 'pieno-trasp');
POP('#t-regalo-tu', T(58) + 0.05);
regia.push(`tl.fromTo('#fetta-w', {opacity: 0, scale: 0.5, rotation: -40}, {opacity: 1, scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(1.6)'}, ${f3(T(59) - 0.05)});`);
regia.push(`tl.to('#t-regalo-tu', {opacity: 0, y: -40, duration: 0.2}, ${f3(T(59) - 0.1)});`);
POP('#porcello', TP(59, 'parte') - 0.2);
regia.push(`tl.to('#fetta', {x: 120, y: 470, scale: 0.4, duration: 0.5, ease: 'power3.in', transformOrigin: '50% 50%'}, ${f3(TP(59, 'fetta') - 0.1)});`);
regia.push(`tl.fromTo('#lucchetto', {opacity: 0, scale: 2}, {opacity: 1, scale: 1, duration: 0.2, ease: 'power4.in'}, ${f3(TP(59, 'fetta') + 0.42)});`);
// «lo Stato la sua l'ha già presa»: un'altra fetta sparisce verso lo Stato
EMOJI('e-stato2', 'soldivia', TP(60, 'stato') - 0.1, DUR, {x: 860, y: 330, size: 190});
regia.push(`tl.fromTo('#fetta-stato', {opacity: 0}, {opacity: 1, duration: 0.1}, ${f3(TP(60, 'presa') - 0.32)});`, `tl.set('#buco-stato', {opacity: 0.85}, ${f3(TP(60, 'presa') - 0.3)});`);
regia.push(`tl.to('#fetta-stato', {x: 300, y: -420, scale: 0.3, opacity: 0, duration: 0.5, ease: 'power3.in'}, ${f3(TP(60, 'presa') - 0.3)});`);
regia.push(`tl.to('#fine', {opacity: 0, duration: 0.5}, ${f3(DUR - 0.6)});`);
E('whoosh', T(58) - 0.1, 'stacco: il regalo per te', {liv: 'accento'}); E('pop', TP(58, 'regalo') - 0.1, 'fatti tu un regalo');
E('whoosh', TP(59, 'fetta') - 0.1, 'la fetta vola nel salvadanaio'); E('click', TP(59, 'fetta') + 0.4, 'lucchetto'); E('battuta', TP(60, 'presa') - 0.3, 'lo Stato se la prende', {liv: 'accento'});

// scuro sotto le caption e vignettatura solo sui capitoli scuri
regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 0}, 0);`);
for (const [a, b] of SCURI) regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 1}, ${f3(a)});`, `tl.set(['#scrim', '#vignetta'], {opacity: 0}, ${f3(b)});`);
regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 1}, ${f3(T(58))});`);

// ---------------------------------------------------------------- caption: frase in fantasma, parole che atterrano, evidenziatore
const capHTML = [];
CAP.forEach((g, gi) => {
  if (KINETICI.has(gi)) return;
  const chiaro = !suScuro(g.start), testo = chiaro ? C.inchiostro : C.avorio;
  const size = g.testo.length <= 20 ? 56 : g.testo.length <= 34 ? 50 : 46;
  const kCol = (ch) => (ch ? C.rosso : C.oro);
  capHTML.push(`      <div id="${g.id}" class="clip cap" data-start="${g.start}" data-duration="${f3(g.end - g.start)}" data-track-index="12" data-timeline-label="caption" data-layout-allow-safe-zone style="font-size:${size}px"${chiaro ? ' data-chiaro' : ''}><div class="ci">${g.words.map((w, j) => `<span id="${g.id}w${j}" class="cw"><span id="${g.id}h${j}" class="hl"></span><span id="${g.id}t${j}" class="tx" style="color:${w.k ? kCol(chiaro) : testo}">${w.t}</span></span>`).join('')}</div></div>`);
  const colore = (w, ch) => w.k ? kCol(ch) : (ch ? C.inchiostro : C.avorio);
  const cambio = suScuro(g.start) !== suScuro(g.end - 0.02) ? SCURI.flat().find((t) => t > g.start && t < g.end) ?? null : null;
  if (cambio !== null) regia.push(`tl.set('#${g.id} .tx', {textShadow: '${!suScuro(cambio) ? 'none' : '0 3px 0 rgba(0,0,0,0.35), 0 10px 26px rgba(0,0,0,0.55)'}'}, ${f3(cambio)});`);
  g.words.forEach((w, j) => {
    const Wd = `#${g.id}w${j}`, ws = Math.max(g.start, w.start - 0.04);
    const ultima = j + 1 === g.words.length, we = ultima ? Math.max(ws + 0.17, g.end - 0.18) : Math.max(ws + 0.17, g.words[j + 1].start - 0.04);
    const esceA = g.end - 0.18 + j * 0.02, atterra = f3(Math.max(0.1, Math.min(0.28, esceA - ws)));
    regia.push(`tl.set('${Wd}', {opacity: 0.38, y: 16, scale: 0.92, rotationX: -28, transformPerspective: 520}, ${g.start});`,
      `tl.set('#${g.id}h${j}', {scaleX: 0, opacity: 1}, ${g.start});`,
      `tl.to('${Wd}', {opacity: 1, y: 0, scale: ${w.k ? 1.16 : 1}, rotationX: 0, duration: ${atterra}, ease: '${w.k ? 'back.out(3)' : 'back.out(1.6)'}'}, ${f3(ws)});`,
      `tl.to('#${g.id}h${j}', {scaleX: 1, duration: 0.16, ease: 'power3.out'}, ${f3(ws)});`,
      `tl.to('#${g.id}t${j}', {color: '#ffffff', duration: 0.1, ease: 'none'}, ${f3(ws)});`,
      `tl.to('#${g.id}h${j}', {opacity: 0, scaleX: 1.04, duration: 0.12, ease: 'power2.in'}, ${f3(we)});`,
      `tl.to('#${g.id}t${j}', {color: '${colore(w, !suScuro(we + 0.06))}', duration: 0.1, ease: 'none'}, ${f3(we + 0.06)});`);
    if (cambio !== null && (we + 0.16 <= cambio || ws >= cambio)) regia.push(`tl.set('#${g.id}t${j}', {color: '${colore(w, !suScuro(cambio))}'}, ${f3(cambio)});`);
    if (w.k && esceA - ws > 0.4) regia.push(`tl.to('${Wd}', {scale: 1, duration: ${f3(Math.min(0.22, esceA - ws - 0.28))}, ease: 'power2.out'}, ${f3(ws + 0.28)});`);
    if (g.end < DUR - 0.35) regia.push(`tl.to('${Wd}', {opacity: 0, y: -22, filter: 'blur(4px)', duration: 0.16, ease: 'power2.in'}, ${f3(g.end - 0.18 + j * 0.02)});`);
  });
});

// ---------------------------------------------------------------- transizioni tra le scene (William, 09/12/2026: «0 transizioni, brutto»)
// Tecniche del vault: «Oggetto che copre lo schermo per cambiare scena» (cover-object-swap-transition) e «Wipe Color Reveal»:
// una lastra inclinata del colore della scena nuova, con il bordo d'accento, copre lo schermo nell'istante del taglio e
// prosegue rivelando la scena nuova (il cambio dei contenuti avviene sotto la lastra). «Light Sweep» tra due scene scure
// dello stesso colore; lampo d'archivio (seppia, flicker) per entrare nella storia. Sopra la grafica, sotto le caption.
const TRANS = (n, t, tipo, {colore = C.carta, accento = C.rosso, dir = 'dx'} = {}) => {
  const id = `tr${n}`, a = t - 0.3, b = t + 0.34;
  if (tipo === 'lastra') {
    const orizz = dir === 'dx' || dir === 'sx', s = dir === 'dx' || dir === 'giu' ? 1 : -1;
    const bordo = orizz ? `linear-gradient(${s > 0 ? 90 : 270}deg, ${accento} 0 34px, ${colore} 34px calc(100% - 22px), ${accento} calc(100% - 22px))`
      : `linear-gradient(${s > 0 ? 180 : 0}deg, ${accento} 0 34px, ${colore} 34px calc(100% - 22px), ${accento} calc(100% - 22px))`;
    const dim = orizz ? 'width:1700px;height:2700px;left:-310px;top:-390px' : 'width:1700px;height:2500px;left:-310px;top:-290px';
    G(id, a, b, `<div id="${id}-l" class="lastra" style="${dim};background:${bordo};transform:rotate(${orizz ? 10 : -7}deg)"></div>`, 'pieno-trasp transiz');
    const via = orizz ? 'x' : 'y', L = orizz ? 1900 : 2700;
    regia.push(`tl.fromTo('#${id}-l', {${via}: ${-s * L}}, {${via}: 0, duration: 0.3, ease: 'power3.in'}, ${f3(a)});`,
      `tl.to('#${id}-l', {${via}: ${s * L}, duration: 0.34, ease: 'power3.out'}, ${f3(t)});`);
  } else if (tipo === 'luce') {
    G(id, a, b, `<div id="${id}-l" class="lastra" style="width:700px;height:2800px;left:190px;top:-440px;transform:rotate(14deg);background:linear-gradient(90deg, transparent, rgba(255,226,160,0.0) 20%, rgba(255,226,160,0.55) 50%, rgba(255,226,160,0) 80%, transparent);filter:blur(18px)"></div>`, 'pieno-trasp transiz');
    regia.push(`tl.fromTo('#${id}-l', {x: -1300}, {x: 1300, duration: 0.64, ease: 'power2.inOut'}, ${f3(a)});`);
  } else if (tipo === 'archivio') {
    G(id, a, b + 0.2, `<div id="${id}-l" class="lastra" style="inset:0;background:radial-gradient(ellipse at 50% 45%, #fff6df 0%, #e8c98e 55%, #8a5a2b 100%)"></div>`, 'pieno-trasp transiz');
    regia.push(`tl.fromTo('#${id}-l', {opacity: 0}, {keyframes: [{opacity: 1, duration: 0.3, ease: 'power2.in'}, {opacity: 0.55, duration: 0.06}, {opacity: 0.9, duration: 0.05}, {opacity: 0.35, duration: 0.07}, {opacity: 0, duration: 0.3, ease: 'power2.out'}]}, ${f3(a)});`);
  }
};
let nTr = 0;
TRANS(nTr++, T(2), 'lastra', {colore: C.carta, accento: C.rosso, dir: 'dx'});
TRANS(nTr++, T(10), 'lastra', {colore: C.nero, accento: C.oro, dir: 'sx'});
TRANS(nTr++, REC_FINE, 'luce');
TRANS(nTr++, T(16), 'lastra', {colore: C.carta, accento: C.rosso, dir: 'su'});
TRANS(nTr++, T(25), 'lastra', {colore: C.nero, accento: C.oro, dir: 'dx'});
TRANS(nTr++, T(28), 'lastra', {colore: C.carta, accento: C.rosso, dir: 'giu'});
TRANS(nTr++, T(38), 'lastra', {colore: C.nero, accento: C.oro, dir: 'sx'});
TRANS(nTr++, T(41), 'lastra', {colore: C.rosso, accento: C.nero, dir: 'dx'});
TRANS(nTr++, T(44), 'lastra', {colore: C.carta, accento: C.rosso, dir: 'su'});
TRANS(nTr++, STORIA[0], 'archivio');
TRANS(nTr++, STORIA[1], 'lastra', {colore: C.rossoScuro, accento: C.oro, dir: 'giu'});

// ---------------------------------------------------------------- audio: voce, musica per parte, un clip per effetto
// Tracce separate (regola di William): voce 70, musica 71-73, effetti dalla 74 in su (una corsia per sovrapposizione).
const audioHTML = [], CREDITI_MUSICA = [];
let nEff = 0, nCorsie = 0, sfxAvvisi = [];
const AUD = path.join(DIR, 'assets/audio');
{
  // voce: copia normalizzata a -15 LUFS (true peak -2) della voce montata, rifatta solo se la sorgente cambia
  const SRC = path.resolve(DIR, '../voce/voce-montata.wav'), out = path.join(AUD, 'voce.wav'), stamp = out + '.src';
  const chiave = String(fs.statSync(SRC).mtimeMs) + ':st-14.6';
  if (!fs.existsSync(out) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== chiave) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', SRC, '-af', 'loudnorm=I=-14.6:TP=-2:LRA=11', '-ar', '48000', '-ac', '2', out]);
    fs.writeFileSync(stamp, chiave);
  }
  audioHTML.push(`      <audio id="voce" class="clip" src="assets/audio/voce.wav" data-start="0" data-duration="${f3(Math.min(DUR, FINE_VOCE + 0.4))}" data-fade-out="0.04" data-track-index="70" data-volume="${+(process.env.VOCE_VOL || 1)}" data-timeline-label="voce (../voce/voce-montata.wav, stereo -14,6 LUFS)"></audio>`);
  // musica: brani già nell'archivio (licenze verificate), uno per parte; il cambio cade nelle pause dei capitoli
  const CAT = path.resolve(DIR, '../../sistema-audio/musica/catalogo');
  // [nome, file, inizio nel brano, inizio, fine, LUFS, fade-in, fade-out, titolo, credito]
  const TRATTI = [
    ['fate', 'macleod/Dance-of-the-Sugar-Plum-Fairies.mp3', 0, 0, T(28) + 0.3, -31, 0.05, 0.5, 'Dance of the Sugar Plum Fairies (Kevin MacLeod)',   // scelta di William 09/12 al posto di Tuba Plum Fairy
      '"Dance of the Sugar Plum Fairies" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/'],
    ['buffa', 'mokka/Funny-Playful-Quirky-Cartoon-no-copyright-music-by-MokkaMusic-Elephant.mp3', 0, T(28), T(50) + 0.2, -31, 0.3, 0.8, 'Elephant in the Room (MokkaMusic)',
      'Music: Funny Playful Quirky Cartoon by MokkaMusic / Elephant in the Room · https://www.youtube.com/watch?v=0gqi5QA7wIc'],
    ['natale', 'mokka/Cinematic-Christmas-Fairy-Tale-no-copyright-music-by-MokkaMusic-Christ.mp3', 0, T(50) - 0.6, DUR, -30, 1.0, 1.0, 'Christmas Town (MokkaMusic)',
      'Music: Cinematic Christmas Fairy Tale by MokkaMusic / Christmas Town · https://www.youtube.com/watch?v=uFfEHGijGfw'],
  ];
  TRATTI.forEach(([nome, file, da, a, b, lufs, fi, fo, titolo, credito], k) => {
    const out = path.join(AUD, `musica-${nome}.wav`), d = f3(b - a), src = path.join(CAT, file), stamp = out + '.src';
    const lungo = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).toString().trim();
    if (lungo - da < d) console.warn(`musica ${nome}: il brano (${lungo.toFixed(1)} s) è più corto della parte (${d} s)`);
    const chiave = JSON.stringify([da, d, lufs, fi, fo, fs.statSync(src).mtimeMs]);
    if (!fs.existsSync(out) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== chiave) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(da), '-t', String(d), '-i', src, '-af', `loudnorm=I=${lufs}:TP=-3:LRA=11,afade=t=in:d=${fi},afade=t=out:st=${f3(d - fo)}:d=${fo}`, '-ar', '48000', '-ac', '2', out]);
      fs.writeFileSync(stamp, chiave);
    }
    audioHTML.push(`      <audio id="musica-${nome}" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(a)}" data-duration="${d}" data-track-index="${71 + k}" data-volume="1" data-timeline-label="musica ${nome}: ${titolo}"></audio>`);
    CREDITI_MUSICA.push(credito);
  });
  // effetti: i momenti visivi diventano eventi semantici; il planner sceglie dalla tavolozza ironica (dati/tavolozza.json)
  const SFX_GAIN = 10 ** ((process.env.SFX_DB != null ? +process.env.SFX_DB : 10) / 20);   // planner tarato su voce a -25 LUFS, qui -15
  // la voce qui è quasi continua: solo eventi «voiceSafe» (cinematic_impact e section_change sopra il parlato vengono scartati),
  // quindi i colpi forti diventano scene_reveal (ruolo impatto) e i passaggi camera_transition (whoosh cinematici di William)
  const tipo = ([k, , liv]) => ({impatto: liv === 'accento' ? 'scene_reveal' : 'emphasis', pop: 'object_appear', whoosh: 'camera_transition',
    battuta: 'battuta', cifra: 'cifra_forte', contatore: 'counter_run', typing: 'typing', click: 'ui_click', timbro: 'scene_reveal', glitch: 'glitch', attesa: 'scale_up'})[k] ?? 'text_enter';
  const EVENTI = EFF.sort((x, y) => x[1] - y[1]).map((e) => ({et: tipo(e), t: e[1], dur: e[3], nota: e[4], asset: e[5]}));
  const GANCIO_FINE = TP(1, 'regalo') + 0.3;
  const scheda = {revision: 'tredicesima-natale-v0.1', width: W, height: H, tono: 'ironico',
    gancio: {fino_ms: Math.round(GANCIO_FINE * 1000), minGapSeconds: 0.12, maxPerTenSeconds: 14, gainDb: 3},
    scenes: [{id: 'S1', start_ms: 0, end_ms: Math.round(DUR * 1000), objective: 'reel tredicesima e regali', composition: 'reel 9:16', family: 'reel', acceptance: 'suoni sotto la voce',
      events: EVENTI.map(({et, t, dur, nota}, i) => ({id: 'E' + String(i + 1).padStart(3, '0'), eventType: et, target: nota, start_ms: Math.max(0, Math.round(t * 1000)), end_ms: Math.max(0, Math.round(t * 1000)) + Math.round((dur || 0.3) * 1000)}))}]};
  const fin = [];
  CAP.flatMap((g) => g.words).forEach((w) => { if (fin.length && w.start - fin.at(-1)[1] < 0.25) fin.at(-1)[1] = Math.max(fin.at(-1)[1], w.end); else fin.push([w.start, w.end]); });
  const SCH = path.join(DIR, 'dati/scheda-audio.json'), FIN_V = path.join(DIR, 'dati/finestre-voce.json'), PIANO = path.join(DIR, 'dati/piano-sfx.json');
  const schedaTxt = JSON.stringify(scheda, null, 1), finTxt = JSON.stringify(fin.map(([a, b]) => [f3(a), f3(b)]));
  const cambiata = !fs.existsSync(SCH) || fs.readFileSync(SCH, 'utf8') !== schedaTxt || !fs.existsSync(FIN_V) || fs.readFileSync(FIN_V, 'utf8') !== finTxt;
  fs.writeFileSync(SCH, schedaTxt); fs.writeFileSync(FIN_V, finTxt);
  const SA = path.resolve(DIR, '../../sistema-audio');
  // pin: suoni fissati nella lista (6° campo, per nota) + correzioni manuali in dati/pins-sfx.json {eventId: assetId}
  const PINS_MANO = path.join(DIR, 'dati/pins-sfx.json'), PINS = path.join(DIR, 'dati/pins-auto.json');
  const pinsTot = {...Object.fromEntries(scheda.scenes[0].events.map((e, i) => [e.id, EVENTI[i].asset]).filter(([, a]) => a)),
    ...(fs.existsSync(PINS_MANO) ? JSON.parse(fs.readFileSync(PINS_MANO, 'utf8')) : {})};
  const pinsTxt = JSON.stringify(pinsTot, null, 1), pinsCambiati = !fs.existsSync(PINS) || fs.readFileSync(PINS, 'utf8') !== pinsTxt;
  fs.writeFileSync(PINS, pinsTxt);
  if (cambiata || pinsCambiati || !fs.existsSync(PIANO) || process.env.RIPIANIFICA) {
    const arg = [path.join(SA, 'audio.py'), 'plan', SCH, '--fps', String(FPS), '--voice-windows', FIN_V, '--progetto', 'tredicesima-natale', '--tavolozza', path.join(DIR, 'dati/tavolozza.json'), '--out', PIANO];
    if (fs.existsSync(PINS)) arg.push('--pins', PINS);
    execFileSync(path.join(process.env.APPDATA, 'uv/python/cpython-3.11-windows-x86_64-none/python.exe'), arg,
      {stdio: ['ignore', 'ignore', 'inherit'], env: {...process.env, PYTHONIOENCODING: 'utf-8', HF_HUB_OFFLINE: '1', PYTHONPATH: path.resolve(DIR, '../../audio-pipeline/.deps')}});
  }
  const piano = JSON.parse(fs.readFileSync(PIANO, 'utf8'));
  const corsie = [], AS = path.join(DIR, 'assets/sfx'), usati = {};
  const nomeEv = Object.fromEntries(scheda.scenes[0].events.map((e) => [e.id, e.target]));
  piano.cues.filter((c) => c.audioRole === 'sfx').forEach((c, i) => {
    const card = JSON.parse(fs.readFileSync(path.join(SA, 'archivio/schede', c.assetId + '.json'), 'utf8'));
    const file = c.assetId + '.' + card.file.format, dst = path.join(AS, file);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(SA, 'archivio', card.file.storePath), dst);
    usati[c.assetId] = {file: 'assets/sfx/' + file, titolo: card.title, license: card.license?.id ?? card.license, source: card.source?.pack ?? card.source};
    const t = c.startSample / 48000;
    // durata: quella del cue se il planner l'ha tagliata sull'evento (contatore, typing), altrimenti il file fino a 2,5 s
    const L = c.lengthSeconds ?? Math.min(card.file.durationSeconds, 2.5), dur = f3(Math.min(L, DUR - t));
    const fo = c.fadeOutSeconds ?? (card.file.durationSeconds > 2.5 ? 0.3 : 0);
    let lane = corsie.findIndex((fine) => fine <= t); if (lane < 0) { corsie.push(0); lane = corsie.length - 1; }
    corsie[lane] = t + dur;
    const vol = Math.min(1, 10 ** (c.gainDb / 20) * SFX_GAIN);
    if (10 ** (c.gainDb / 20) * SFX_GAIN > 1) sfxAvvisi.push(nomeEv[c.visualEventId]);
    audioHTML.push(`      <audio id="sfx${String(i).padStart(3, '0')}" class="clip" src="assets/sfx/${file}" data-start="${f3(t)}" data-duration="${dur}" data-track-index="${74 + lane}" data-volume="${vol.toFixed(3)}"${fo ? ` data-fade-out="${f3(fo)}"` : ''} data-timeline-label="${c.eventType}: ${nomeEv[c.visualEventId]} · ${card.title}"></audio>`);
  });
  fs.writeFileSync(path.join(DIR, 'dati/sfx-usati.json'), JSON.stringify(usati, null, 1));
  nEff = piano.cues.filter((c) => c.audioRole === 'sfx').length; nCorsie = corsie.length;
  if (piano.alt?.length) console.log('ALT scattati nel piano audio:', JSON.stringify(piano.alt));
  if (sfxAvvisi.length) console.warn('effetti al volume massimo (guadagno oltre 1):', sfxAvvisi.join(', '));
}

// ---------------------------------------------------------------- pagina
const index = `<!doctype html>
<html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/lottie.min.js"></script>
${[...new Set(LOTTIE)].map((n) => `    <script src="assets/emoji/${n}.js"></script>`).join('\n')}
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.carta}; font-family: 'Archivo Black', sans-serif; }
      .g { position: absolute; left: 0; top: 0; width: ${W}px; }
      .cap { z-index: 40; }
      .transiz { z-index: 35; pointer-events: none; overflow: hidden; } .lastra { position: absolute; will-change: transform; }
      .blocco { text-align: center; padding: 0 170px; }
      .fondo { height: ${H}px; }
      .fondo.radiale { background-image: radial-gradient(ellipse at 50% 38%, rgba(200,16,46,0.55) 0%, transparent 62%); }
      .fondo.radiale-nero { background-image: radial-gradient(ellipse at 50% 35%, rgba(224,177,58,0.16) 0%, transparent 60%); }
      .fondo { overflow: hidden; } .fondo > i { position: absolute; display: block; pointer-events: none; }
      .sf-fibre { inset: 0; opacity: 0.32; mix-blend-mode: multiply; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='0.012 0.09' numOctaves='4' seed='7'/><feColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.3  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>"); }
      .sf-trama { inset: -200px; background-image: radial-gradient(rgba(26,20,18,0.08) 2px, transparent 2.5px); background-size: 46px 46px; }
      .sf-luce { inset: 0; background: radial-gradient(ellipse at 30% 18%, rgba(255,255,255,0.55) 0%, transparent 55%), radial-gradient(ellipse at 50% 120%, rgba(120,80,40,0.16) 0%, transparent 60%); }
      .sf-bokeh { border-radius: 50%; filter: blur(6px); mix-blend-mode: screen; }
      .fondo.seppia { background: radial-gradient(ellipse at 50% 40%, #3a2a1c 0%, #140d08 75%); }
      .pieno-trasp { height: ${H}px; }
      .neve { z-index: 8; pointer-events: none; } .fiocco { position: absolute; top: 0; border-radius: 50%; background: #fff; filter: blur(1px); }
      .emo { position: absolute; z-index: 30; } .lot { width: 100%; height: 100%; }
      .ico { display: inline-block; } .ico svg { display: block; }
      .kparola { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; line-height: 1; letter-spacing: -0.01em; opacity: 0; text-align: center; }
      .etichetta-g { font-size: 36px; letter-spacing: 0.06em; margin-bottom: 10px; }
      .numero { line-height: 1; letter-spacing: -0.02em; white-space: nowrap; }
      .numero small { font-size: 0.4em; }
      .titolo { line-height: 0.95; }
      .su-scuro .titolo { text-shadow: 0 10px 40px rgba(0,0,0,0.55); }
      .fonte { font: 700 28px Arial, sans-serif; letter-spacing: 0.02em; }
      .timbro { position: absolute; left: 300px; top: 560px; padding: 10px 34px; border: 12px solid; border-radius: 20px; font-size: 92px; background: rgba(255,255,255,0.04); opacity: 0; }
      #record .timbro { position: relative; left: 0; top: 0; display: inline-block; margin-top: 40px; }
      .timbro.grande { left: 200px; top: 640px; font-size: 104px; line-height: 0.95; text-align: center; }
      .cursore { position: absolute; left: 0; top: 0; width: 64px; height: 64px; opacity: 0; filter: drop-shadow(0 6px 10px rgba(0,0,0,0.35)); }
      .onda { position: absolute; left: -24px; top: -24px; width: 60px; height: 60px; border-radius: 50%; border: 5px solid ${C.rosso}; opacity: 0; }
      .reale { display: block; filter: drop-shadow(0 18px 26px rgba(0,0,0,0.35)); }
      .pacco-img { position: absolute; left: 20px; top: 0; z-index: 3; }
      .pk { background: none !important; box-shadow: none !important; width: 104px !important; height: auto !important; }
      .banconota { background: none !important; border: none !important; width: 150px !important; height: auto !important; }
      /* pacco */
      .pacco { position: absolute; left: 290px; top: 640px; width: 500px; height: 460px; }
      .scatola { position: absolute; left: 20px; top: 130px; width: 460px; height: 330px; border-radius: 26px; background: ${C.rosso}; box-shadow: 0 30px 70px rgba(0,0,0,0.45); z-index: 2; }
      .scatola i { position: absolute; left: 200px; top: 0; width: 60px; height: 100%; background: ${C.oro}; }
      .coperchio { position: absolute; left: 0; top: 60px; width: 500px; height: 100px; border-radius: 22px; background: #e0213f; transform-origin: 80% 100%; z-index: 3; }
      .coperchio i { position: absolute; left: 220px; top: 0; width: 60px; height: 100%; background: ${C.oro}; }
      .coperchio i::before, .coperchio i::after { content: ''; position: absolute; top: -70px; width: 90px; height: 80px; border: 18px solid ${C.oro}; border-radius: 50%; }
      .coperchio i::before { left: -80px; } .coperchio i::after { left: 50px; }
      .busta { position: absolute; left: 40px; top: 120px; width: 420px; height: 290px; border-radius: 18px; background: #fff; padding: 28px 30px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); z-index: 1; opacity: 0; font-family: Arial, sans-serif; }
      .busta-t { font: 400 40px 'Archivo Black', sans-serif; color: ${C.inchiostro}; }
      .busta-r { margin-top: 14px; display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; color: ${C.grigio}; font-size: 28px; }
      .busta-r b { color: ${C.rosso}; font-size: 30px; }
      .busta-l { margin-top: 22px; height: 16px; border-radius: 8px; background: #e9e1d4; } .busta-l.corta { width: 60%; }
      /* calendario */
      .cal { position: absolute; left: 170px; top: 330px; width: 730px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; }
      .mese { position: relative; height: 150px; border-radius: 24px; background: #fff; color: ${C.inchiostro}; box-shadow: 0 12px 30px rgba(26,20,18,0.1); overflow: hidden; display: flex; align-items: flex-start; justify-content: center; padding-top: 18px; font-size: 40px; }
      .mese span { position: relative; z-index: 2; } .mese.dic span { color: inherit; }
      .mese b { position: absolute; left: 0; right: 0; bottom: 0; height: 52%; background: ${C.rosso}; transform-origin: 50% 100%; transform: scaleY(0); }
      .frazione { position: absolute; left: 0; top: 860px; width: ${W}px; text-align: center; font-size: 200px; color: ${C.inchiostro}; opacity: 0; } .frazione i { color: ${C.rosso}; font-style: normal; }
      .salvadanaio { position: absolute; left: 350px; top: 860px; width: 380px; text-align: center; opacity: 0; } .salvadanaio b { display: block; font-size: 64px; color: ${C.rosso}; margin-top: -10px; } .salvadanaio b::after { content: '/12'; color: ${C.grigio}; font-size: 40px; }
      .meta-tag { position: absolute; left: 190px; top: 930px; width: 700px; padding: 18px 0; border-radius: 24px; background: ${C.inchiostro}; color: ${C.oro}; text-align: center; font-size: 72px; opacity: 0; }
      .capi { position: absolute; left: 90px; top: 880px; width: 900px; display: flex; justify-content: space-between; opacity: 0; }
      .capo { width: 420px; text-align: center; } .capo span { display: block; font-size: 38px; color: ${C.inchiostro}; margin-top: 8px; } .capo b { display: block; font: 700 34px Arial, sans-serif; color: ${C.grigio}; margin-top: 6px; }
      /* calendario vero con i fogli dei mesi (09/12) */
      .calw { position: absolute; left: 230px; top: 150px; width: 620px; height: 610px; opacity: 0; }
      .cal-img { position: absolute; left: 0; top: 0; width: 620px; height: auto; filter: drop-shadow(0 24px 30px rgba(26,20,18,0.18)); }
      .pagine { position: absolute; left: 38px; top: 222px; width: 544px; height: 334px; }
      .pag { position: absolute; inset: 0; border-radius: 0 0 26px 26px; background: linear-gradient(180deg, #f4f6fb 0%, #e5e9f1 100%); box-shadow: inset 0 3px 0 rgba(0,0,0,0.05), 0 2px 0 rgba(0,0,0,0.04); display: flex; flex-direction: column; align-items: center; justify-content: center; backface-visibility: hidden; }
      .pag span { font-size: 170px; line-height: 1; color: #d42a2f; letter-spacing: 0.02em; }
      .pag em { margin-top: 10px; font: 700 34px Arial, sans-serif; font-style: normal; color: ${C.verde}; }
      .pag-sei span { font-size: 190px; color: ${C.inchiostro}; } .pag-sei em { color: ${C.grigio}; }
      .frazione2 { position: absolute; left: 720px; top: 90px; padding: 6px 30px 14px; border-radius: 30px; background: ${C.rosso}; color: #fff; font-size: 110px; transform: rotate(8deg); opacity: 0; box-shadow: 0 16px 30px rgba(200,16,46,0.35); } .frazione2 i { font-style: normal; opacity: 0.7; }
      #monete .moneta { position: absolute; left: 501px; top: 720px; opacity: 0; }
      .salvadanaio2 { position: absolute; left: 355px; top: 960px; width: 370px; text-align: center; opacity: 0; }
      .salvadanaio2 b { display: block; font-size: 70px; color: ${C.rosso}; margin-top: -6px; } .salvadanaio2 small { font-size: 44px; color: ${C.grigio}; }
      .meta-tag2 { position: absolute; left: 170px; top: 800px; width: 740px; padding: 16px 0; border-radius: 26px; background: ${C.inchiostro}; color: ${C.oro}; text-align: center; font-size: 60px; opacity: 0; }
      /* i due capi e i soldi che passano (09/12) */
      .capi-arco { position: absolute; left: 0; top: 0; } .capi-arco path { fill: none; stroke: ${C.grigio}; stroke-width: 6; stroke-dasharray: 1; stroke-dashoffset: 1; stroke-linecap: round; opacity: 0.45; }
      .capo2 { position: absolute; top: 470px; width: 340px; white-space: nowrap; text-align: center; opacity: 0; }
      .capo2 span { display: block; font-size: 36px; color: ${C.inchiostro}; margin-top: 4px; } .capo2 b { display: block; font: 700 34px Arial, sans-serif; color: ${C.grigio}; margin-top: 4px; }
      .volante { position: absolute; left: 0; top: 0; opacity: 0; filter: drop-shadow(0 14px 16px rgba(26,20,18,0.25)); }
      .tu2 { position: absolute; left: 390px; top: 1010px; width: 300px; text-align: center; opacity: 0; }
      .tu2 span { display: block; font-size: 44px; color: ${C.inchiostro}; } .tu2 b { display: block; font-size: 56px; color: ${C.rosso}; }
      /* persone */
      .omini { position: absolute; left: 110px; top: 250px; width: 860px; display: grid; grid-template-columns: repeat(10, 1fr); gap: 8px; transform-origin: 50% 0; }
      .omini i { display: block; }
      .pers-n { position: absolute; left: 0; top: 720px; width: ${W}px; text-align: center; font-size: 170px; }
      .pers-sub { position: absolute; left: 0; top: 900px; width: ${W}px; text-align: center; font: 700 40px Arial, sans-serif; color: ${C.grigio}; opacity: 0; }
      .media { position: absolute; left: 190px; top: 960px; width: 700px; padding: 20px 0 26px; border-radius: 30px; background: ${C.rosso}; color: ${C.avorio}; text-align: center; opacity: 0; }
      .media span { display: block; font-size: 32px; letter-spacing: 0.1em; color: ${C.oro}; } .media b { display: block; font-size: 110px; line-height: 1.05; font-weight: 400; } .media em { font-style: normal; }
      /* busta paga */
      .cedolino { position: absolute; left: 160px; top: 300px; width: 740px; padding: 34px 40px 20px; border-radius: 30px; background: #fff; box-shadow: 0 30px 70px rgba(26,20,18,0.16); font-family: Arial, sans-serif; transform-origin: 50% 0; }
      .ced-t { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 18px; border-bottom: 4px solid ${C.inchiostro}; margin-bottom: 8px; }
      .ced-t b { font: 400 50px 'Archivo Black', sans-serif; color: ${C.inchiostro}; } .ced-t span { font-weight: 700; font-size: 28px; color: ${C.grigio}; }
      .ced-r { position: relative; display: flex; justify-content: space-between; align-items: center; padding: 22px 10px; border-bottom: 2px dashed #e4dbcc; font-weight: 700; font-size: 38px; color: ${C.inchiostro}; isolation: isolate; }
      .ced-r b { margin-right: 20px; font: 400 40px 'Archivo Black', sans-serif; color: ${C.rosso}; } .ced-r.netto { border-bottom: none; font-size: 42px; } .ced-r.netto b { color: ${C.verde}; }
      .barra-x { position: absolute; left: 0; right: 0; top: 50%; height: 7px; background: ${C.rosso}; transform-origin: 0 50%; transform: scaleX(0); }
      .evid { position: absolute; left: -10px; right: -10px; top: 6px; bottom: 6px; border-radius: 12px; background: rgba(224,177,58,0.35); z-index: -1; transform-origin: 0 50%; }
      .confronto { position: absolute; left: 110px; top: 900px; width: 860px; opacity: 0; } .confronto > div { margin-bottom: 34px; }
      .confronto span { display: block; font-size: 38px; color: ${C.inchiostro}; margin-bottom: 12px; } .confronto i { display: block; height: 66px; border-radius: 18px; background: rgba(26,20,18,0.07); overflow: hidden; }
      .confronto b { display: block; height: 100%; background: ${C.verde}; transform-origin: 0 50%; } #cf2 { background: ${C.rosso}; }
      .nota-mano { position: absolute; left: 330px; top: 1020px; padding: 10px 24px; border-radius: 16px; background: ${C.inchiostro}; color: ${C.oro}; font: 700 38px Arial, sans-serif; transform: rotate(-3deg); opacity: 0; }
      .tutta { position: absolute; left: 0; top: 1080px; width: ${W}px; text-align: center; font-size: 66px; color: ${C.rosso}; opacity: 0; }
      /* Stato e biglietto */
      .biglietto { position: absolute; left: 170px; top: 360px; width: 740px; height: 700px; border-radius: 26px; background: ${C.avorio}; border: 14px solid ${C.rosso}; box-shadow: 0 40px 90px rgba(0,0,0,0.5); text-align: center; padding-top: 70px; opacity: 0; }
      .bigl-f { font: italic 700 92px Georgia, serif; color: ${C.rosso}; } .bigl-n { margin-top: 60px; font-size: 96px; color: ${C.inchiostro}; }
      .bigl-s { margin-top: 60px; font: italic 40px Georgia, serif; color: ${C.grigio}; } .bigl-s b { font: 400 60px 'Archivo Black', sans-serif; color: ${C.inchiostro}; font-style: normal; }
      /* regali */
      .pc-prima { margin-top: 30px; font-size: 56px; color: ${C.grigio}; opacity: 0; } .pc-prima s { text-decoration-color: ${C.rosso}; text-decoration-thickness: 6px; }
      .barre2 { margin-top: 50px; text-align: left; } .barre2 > div { margin-bottom: 44px; position: relative; }
      .barre2 span { display: block; font-size: 40px; color: ${C.inchiostro}; margin-bottom: 12px; } .barre2 i { display: block; width: 100%; height: 90px; border-radius: 22px; background: rgba(26,20,18,0.07); overflow: hidden; }
      .barre2 b { display: block; height: 100%; background: ${C.grigio}; transform-origin: 0 50%; } #b26, #b0 { background: ${C.rosso}; }
      .barre2 em { position: absolute; right: 60px; top: 0; font-style: normal; font-size: 40px; color: ${C.inchiostro}; }
      .meno05 { margin-top: 20px; display: inline-block; padding: 12px 30px; border-radius: 20px; background: ${C.rosso}; color: #fff; font-size: 64px; opacity: 0; }
      .dieci { position: absolute; left: 90px; top: 300px; width: 900px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 30px 0; justify-items: center; }
      .dieci-t { position: absolute; left: 0; top: 640px; width: ${W}px; text-align: center; font: 700 46px Arial, sans-serif; color: ${C.inchiostro}; opacity: 0; } .dieci-t b { font: 400 64px 'Archivo Black', sans-serif; }
      .quattro { position: absolute; left: 240px; top: 820px; width: 600px; display: flex; justify-content: space-between; } .faccia { font-style: normal; font-size: 130px; line-height: 1; color: ${C.inchiostro}; } .faccia:last-child { color: ${C.verde}; }
      /* motivo e black friday */
      .spesa { position: absolute; left: 150px; width: 780px; display: flex; align-items: center; gap: 36px; opacity: 0; } .spesa b { font-size: 76px; color: ${C.avorio}; }
      .bf-tag { position: absolute; left: 240px; top: 140px; width: 600px; padding: 16px 0; border-radius: 18px; background: #c8102e; color: #fff; text-align: center; font-size: 64px; letter-spacing: 0.04em; opacity: 0; }
      .carrello { position: absolute; left: 390px; top: 700px; }
      .marchi { position: absolute; left: 110px; top: 400px; width: 860px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; }
      .marchio { height: 120px; border-radius: 22px; background: #fff; box-shadow: 0 12px 30px rgba(26,20,18,0.12); display: flex; align-items: center; justify-content: center; filter: blur(7px); opacity: 0; }
      .marchio b { font: 900 48px Arial, sans-serif; letter-spacing: -0.02em; } .mk-svg svg { width: 210px; height: auto; display: block; }
      .bf-box { display: inline-block; padding: 0 40px 14px; border-radius: 30px; background: rgba(10, 4, 6, 0.78); box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
      .bf-n { position: absolute; left: 0; top: 270px; width: ${W}px; text-align: center; font-size: 170px; }
      .bf-gia { position: absolute; left: 0; top: 450px; width: ${W}px; text-align: center; font: 700 40px Arial, sans-serif; color: ${C.grigio}; }
      /* famiglia e albero */
      .fam-ug { margin-top: 40px; font: 700 44px Arial, sans-serif; color: ${C.inchiostro}; opacity: 0; } .fam-ug b { display: inline-block; padding: 6px 20px; border-radius: 16px; background: ${C.verde}; color: #fff; font: 400 54px 'Archivo Black', sans-serif; margin-right: 12px; }
      .fam-nota { margin-top: 20px; font: 700 32px Arial, sans-serif; color: ${C.grigio}; }
      .albero-w { position: absolute; left: 0; top: 260px; width: ${W}px; height: 900px; transform-origin: 50% 0; }
      .alb-lot { position: absolute; left: 240px; top: 0; width: 600px; height: 600px; }
      .pk { position: absolute; top: 640px; width: 100px; height: 100px; border-radius: 16px; box-shadow: inset 0 0 0 0 transparent, 0 12px 24px rgba(26,20,18,0.2); }
      .pk::before { content: ''; position: absolute; left: 42px; top: 0; width: 16px; height: 100%; background: rgba(255,255,255,0.7); }
      .dic-tag { position: absolute; left: 290px; top: 960px; width: 500px; padding: 20px 0; border-radius: 30px; background: ${C.rosso}; color: #fff; text-align: center; opacity: 0; } .dic-tag span { display: block; font-size: 44px; color: ${C.oro}; } .dic-tag b { font-size: 62px; font-weight: 400; }
      /* storia */
      .linea { position: absolute; left: 196px; top: 330px; width: 8px; height: 880px; } .linea i { display: block; width: 100%; height: 100%; background: ${C.oro}; transform-origin: 50% 0; }
      .anno { position: absolute; left: 150px; width: 790px; display: flex; align-items: center; gap: 40px; opacity: 0; }
      .anno em { width: 100px; height: 100px; border-radius: 50%; background: ${C.seppia}; border: 10px solid ${C.oro}; flex: none; }
      .anno b { font-size: 96px; color: ${C.seppia}; font-weight: 400; width: 270px; flex: none; }
      .anno span { display: block; font: 700 40px Georgia, serif; color: ${C.seppia}; line-height: 1.15; } .anno span b { font: 700 40px Georgia, serif; color: ${C.oro}; width: auto; }
      .anno small { display: block; margin-top: 8px; font: 700 28px Arial, sans-serif; color: rgba(234,217,184,0.6); }
      .perche { position: absolute; left: 0; top: 400px; width: ${W}px; text-align: center; font-size: 54px; color: ${C.seppia}; opacity: 0; }
      .banconota { position: absolute; top: 0; width: 140px; height: 76px; border-radius: 10px; background: #7fb07a; border: 5px solid #4d7b48; color: #2f5a2b; font: 400 46px 'Archivo Black', sans-serif; display: flex; align-items: center; justify-content: center; opacity: 0; }
      .spendili { position: absolute; left: 0; top: 640px; width: ${W}px; text-align: center; font-size: 136px; color: ${C.avorio}; opacity: 0; text-shadow: 0 12px 40px rgba(0,0,0,0.6); }
      /* fine */
      .torta { position: absolute; left: 330px; top: 330px; width: 420px; height: 420px; opacity: 0; }
      .fetta-stato { position: absolute; left: 330px; top: 330px; width: 420px; height: 420px; opacity: 0; }
      .porcello { position: absolute; left: 410px; top: 830px; width: 260px; text-align: center; opacity: 0; } .porcello em { position: absolute; left: 170px; top: 150px; font-style: normal; font-size: 90px; opacity: 0; }
      .fine-t { position: absolute; left: 0; top: 520px; width: ${W}px; text-align: center; font-size: 100px; color: ${C.avorio}; opacity: 0; text-shadow: 0 12px 40px rgba(0,0,0,0.5); }
      /* caption */
      .doc-anno { position: absolute; left: 0; right: 0; top: 95px; text-align: center; font: italic 700 170px Georgia, 'Times New Roman', serif; color: #e9c46a; letter-spacing: 4px;
        text-shadow: 0 0 18px rgba(255, 196, 90, 0.75), 0 0 60px rgba(255, 150, 40, 0.45), 0 6px 0 rgba(60, 30, 5, 0.6); opacity: 0; }
      .doc-riga { position: absolute; left: 0; right: 0; top: 300px; text-align: center; }
      .doc-riga span { display: inline-block; padding: 10px 22px; background: rgba(239, 230, 210, 0.92); color: #2b2218; font: 700 38px 'Courier New', Courier, monospace; letter-spacing: 1px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45); transform: rotate(-1deg); }
      .cap { position: absolute; left: 70px; top: 1390px; width: 940px; height: 190px; line-height: 1.12; overflow: visible; }
      .ci { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; text-align: center; row-gap: 6px; }
      .cw { position: relative; display: inline-block; margin: 0 0.13em; transform-origin: 50% 80%; isolation: isolate; }
      .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.02em; bottom: -0.02em; border-radius: 0.2em; background: ${C.rosso}; transform-origin: 0% 50%; z-index: -1; }
      .tx { position: relative; display: inline-block; text-shadow: 0 3px 0 rgba(0,0,0,0.35), 0 10px 26px rgba(0,0,0,0.55); }
      #scrim { position: absolute; left: 0; top: 1240px; width: ${W}px; height: 680px; pointer-events: none; background: linear-gradient(to bottom, rgba(5,5,7,0) 0%, rgba(5,5,7,0.62) 38%, rgba(5,5,7,0.8) 100%); }
      .cap[data-chiaro] .tx { text-shadow: none; }
      #vignetta { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%); }
      #grana { position: absolute; inset: -60px; pointer-events: none; opacity: 0.07; mix-blend-mode: overlay;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="${W}" data-height="${H}" data-fps="${FPS}">
      <div id="scrim" class="clip" data-start="0" data-duration="${DUR}" data-track-index="11" data-timeline-label="fondo delle caption"></div>
${grafiche.join('\n')}
${capHTML.join('\n')}
      <div id="vignetta" class="clip" data-start="0" data-duration="${DUR}" data-track-index="60" data-timeline-label="vignetta"></div>
      <div id="grana" class="clip" data-start="0" data-duration="${DUR}" data-track-index="61" data-timeline-label="grana"></div>
${audioHTML.join('\n')}
    </div>
    <script>
      function emoji(id, nome, fr) {
        const d = fr ? Object.assign({}, window.EMO[nome], {fr}) : window.EMO[nome];
        lottie.loadAnimation({ container: document.getElementById(id), renderer: 'svg', loop: true, autoplay: false, animationData: d });
      }
      const tl = gsap.timeline({ paused: true });
      for (let k = 0; k < ${Math.round(DUR * 12)}; k++) tl.set('#grana', {x: ((k * 37) % 60) - 30, y: ((k * 53) % 60) - 30}, k / 12);
      ${regia.join('\n      ')}
      tl.to({}, {duration: ${DUR}}, 0);
      window.__timelines = window.__timelines || {};
      window.__timelines['main'] = tl;
    </script>
    <script type="importmap">{"imports":{"three":"./lib/three/three.module.js","three/addons/":"./lib/three/addons/"}}</script>
    ${LEGGERO ? '<script>window.__RESA_LEGGERA = true;</script>' : ''}
    <script type="module">
      import kit from './lib/kit3d.mjs';
      import storia3d from './storia3d.mjs';
      import pacco3d from './pacco3d.mjs';
      ${MODULI.join(' ')}
    </script>
  </body>
</html>`;
fs.writeFileSync(path.join(DIR, 'index.html'), index);
const CREDITI_FOTO = fs.readFileSync(path.join(DIR, 'assets/storia/SOURCES.jsonl'), 'utf8').trim().split(String.fromCharCode(10)).map((l) => JSON.parse(l))
  .filter((f) => fs.existsSync(path.join(DIR, 'assets/storia', f.file)))
  .map((f) => `- ${f.titolo.replace(/^File:/, '')}: ${String(f.autore).replace(/(Unknown author)+/, 'autore sconosciuto')}, ${f.licenza}${f.licenza_url ? ` (${f.licenza_url})` : ''}, ${f.pagina}`);
fs.writeFileSync(path.join(DIR, 'dati/descrizione-fonti.md'), ['# Fonti da mettere nella descrizione del post', '',
  '- Tredicesime nette 57,4 miliardi (record), 209 € a testa per i regali (211 € nel 2025), 8,4 miliardi in regali (8,9 nel 2025), 8 italiani su 10 fanno regali, 3 su 4 prevedono un Natale più dimesso, 1.922 € di spesa media per famiglia a dicembre: Confcommercio · Format Research, 05/12/2026 (ANSA, Adnkronos)',
  '- 36,4 milioni di beneficiari, poco più di 1.200 € netti a testa in media, 14,5 miliardi di IRPEF, spesa per i regali un terzo inferiore a dieci anni fa, 6,5 miliardi al Black Friday: CGIA di Mestre, 07/12/2026',
  '- Tassazione della tredicesima senza detrazioni per lavoro dipendente: art. 23 DPR 600/1973; contributi del dipendente 9,19% (aliquota più comune), IRPEF dal 23%',
  '- Storia: 1937 gratifica natalizia per gli impiegati dell\'industria, 1946 accordo CGIL-Confindustria, DPR n. 1070/1960: Geopop, 04/12/2026', '',
  '## Musica', '', ...CREDITI_MUSICA.map((f) => '- ' + f), '',
  '## Marchi', '', '- I loghi dei negozi nella scena del Black Friday sono sfocati e servono solo come esempio: nessuna affiliazione.', '',
  "## Foto d'epoca (Wikimedia Commons)", '', ...CREDITI_FOTO, '',
  '## Modelli 3D e icone', '', '- Carrello «Shopping cart» di Poly by Google (CC-BY 3.0), pacchi «Tubed Christmas Gifts» e «Squared Christmas Gifts» di Jarlan Perez (CC-BY 3.0), «Christmas Presents» di Alex Safayan (CC-BY 3.0), «Xmas Gift» di Jeff Larson (CC-BY 3.0), via Poly Pizza; salvadanaio e pacco di CreativeTrio (CC0). Icone 3D: Microsoft Fluent Emoji (MIT).', '',
  '## Effetti ed emoji', '', '- Effetti sonori: pacchetto di William e suoni scelti da William da YouTube (credito in descrizione). Emoji animate: Telegram. Icone: theSVG (MIT).', ''].join('\n'));
console.log(`ok: ${DUR} s, ${CAP.length} caption, ${grafiche.length} grafiche, ${nEff} effetti su ${nCorsie} corsie; voce fino a ${FINE_VOCE} s`);
