// Reel «iPhone 18 Pro Max a rate» (circa 110 s, 1080×1920, 30 fps), sulla voce montata di William (voce/voce-montata.wav).
// Stessa struttura del reel BMW (produzione/bmw-m3-video/hf/build.mjs): riprese Blender sul bianco, caption parola per
// parola, parlato animato, tracce separate (voce, musica, un clip per effetto). Uso: node build.mjs
// Dati verificati il 02/12/2026 nel carrello dell'Apple Store online (script-60s.md, verifica-apple/).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {creaPagine, CSS_PAGINE} from './pagine.mjs';
import {pezzi as pezziBilancia, CSS as CSS_BILANCIA, D as DUR_BILANCIA} from '../bilancia-hf/build.mjs';
import {pezziProve} from './apple-lo-sa.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const RIPRESE = path.resolve(DIR, process.env.RIPRESE || '../riprese');   // PNG con alfa di blender/iphone_clip.py
const W = 1080, H = 1920, FPS = 30;
const f3 = (x) => Math.round(x * 1000) / 1000;
// accento del video: rosso corallo (il debito; sta bene col borgogna del telefono). Proposta, da confermare con William.
const C = {avorio: '#f5efe6', accento: '#e5484d', pill: '#c4262e', nero: '#0b0b0e', grigio: '#9a968f', carta: '#f4f1ec', inchiostro: '#141414', giallo: '#f2c230', borgogna: '#5a1a26'};

// ---------------------------------------------------------------- riprese: PNG → MP4 sul fondo carta (+ ultimo fotogramma)
const DUR_CLIP = {};
if (fs.existsSync(RIPRESE)) for (const nome of fs.readdirSync(RIPRESE).filter((n) => fs.statSync(path.join(RIPRESE, n)).isDirectory())) {
  const png = fs.readdirSync(path.join(RIPRESE, nome)).filter((f) => f.endsWith('.png')).sort();
  if (!png.length) continue;
  const mp4 = path.join(DIR, 'assets/riprese', nome + '.mp4'), ultimo = path.join(DIR, 'assets/riprese', nome + '-fine.png');
  const piuNuovo = Math.max(...png.map((f) => fs.statSync(path.join(RIPRESE, nome, f)).mtimeMs));
  if (!fs.existsSync(mp4) || fs.statSync(mp4).mtimeMs < piuNuovo) {
    const fondo = ['-f', 'lavfi', '-i', `color=c=0x${C.carta.slice(1)}:s=${W}x${H}:r=${FPS}`];
    const sopra = `[1]scale=${W}:${H}:flags=lanczos[c];[0][c]overlay=shortest=1:format=auto`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...fondo, '-framerate', String(FPS), '-i', path.join(RIPRESE, nome, 'f%04d.png'),
      '-filter_complex', sopra, '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-g', '15', mp4]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...fondo, '-i', path.join(RIPRESE, nome, png.at(-1)), '-filter_complex', sopra, '-frames:v', '1', ultimo]);
  }
  DUR_CLIP[nome] = png.length / FPS;
}
// miniatura del telefono per la scheda prodotto e il carrello: ritaglio dell'ultimo fotogramma dell'orbita (fondo carta)
const THUMB = path.join(DIR, 'assets/iphone-thumb.png'), ORB = path.join(DIR, 'assets/riprese/p18_orbita-fine.png');
if (fs.existsSync(ORB) && (!fs.existsSync(THUMB) || fs.statSync(THUMB).mtimeMs < fs.statSync(ORB).mtimeMs))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', ORB, '-vf', 'crop=640:1440:220:40,scale=320:-1', THUMB]);

// ---------------------------------------------------------------- caption e tempi della voce
const righe = fs.readFileSync(path.join(DIR, 'dati/frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
const CAP = righe.map((r, gi) => {
  const words = r.trim().split(/\s+/).map((tok) => ({t: tok.replace(/^\*/, ''), k: tok.startsWith('*'), start: null, end: null}));
  return {id: 'c' + gi, testo: words.map((w) => w.t).join(' '), words};
});
// inserto «Apple lo sa benissimo» = prove (apple-lo-sa.mjs) + bilancia (../bilancia-hf); durata dai tempi della voce (o stima)
const ALS = JSON.parse(fs.readFileSync(path.resolve(DIR, '../bilancia-hf/dati/aggiunta-caption.json'), 'utf8'));
const INS_CAP = 47, INS = {a: 0, d: ALS.durata};   // INS.a = inizio dell'inserto (tempo della voce = tempo del video fin lì)
const VOCE = path.resolve(DIR, '../voce/voce-montata.wav'), PAROLE = path.resolve(DIR, '../voce/parole-fw.json');
{
  // parole che whisper scrive diversamente da come le scriviamo noi
  const ALIAS = {tanno: 'tan', tag: 'taeg', fiendomestic: 'findomestic', errata: 'rata', '24esima': 'ventiquattresima'};   // «ogni rata» detto di fila: whisper scrive «ogni errata»
  const norma = (s) => { const n = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); return ALIAS[n] ?? n; };
  const grezze = JSON.parse(fs.readFileSync(PAROLE, 'utf8')).transcription.map((s) => ({t: s.text.trim(), a: s.offsets.from / 1000, b: s.offsets.to / 1000}));
  const voce = [];   // «SmartLine» (una parola per whisper) diventa «smart» + «line» come nelle caption
  for (const w of grezze) {
    const eu = /^(.*[0-9])€[.,]?$/.exec(w.t);   // «1639€,»: whisper attacca il simbolo; nelle caption c'è «1.639 EURO»
    if (eu) { const m = w.a + (w.b - w.a) * 0.72; voce.push({t: eu[1], a: w.a, b: m}, {t: 'euro', a: m, b: w.b}); continue; }
    if (/^smartline/i.test(norma(w.t))) { const m = (w.a + w.b) / 2; voce.push({t: 'smart', a: w.a, b: m}, {t: 'line', a: m, b: w.b}); }
    else voce.push({...w});
  }
  const capW = CAP.flatMap((g) => g.words);
  const A = capW.map((w) => norma(w.t)), B = voce.map((w) => norma(w.t));
  const L = Array.from({length: A.length + 1}, () => new Int16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const abb = new Array(A.length).fill(-1);
  for (let i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) { abb[i++] = j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const nonAbb = capW.filter((_, i) => abb[i] < 0).map((w) => w.t);
  capW.forEach((w, i) => { if (abb[i] >= 0) { w.start = f3(voce[abb[i]].a); w.end = f3(voce[abb[i]].b); } });
  capW.forEach((w, i) => {   // parole non abbinate: tempo interpolato fra le vicine
    if (w.start !== null) return;
    let p = i - 1; while (p >= 0 && capW[p].start === null) p--;
    let n = i + 1; while (n < capW.length && capW[n].start === null) n++;
    const a = p >= 0 ? capW[p].end : 0, b = n < capW.length ? capW[n].start : a + 0.3;
    const k = (i - p) / (n - p); w.start = f3(a + (b - a) * k * 0.98); w.end = f3(Math.min(b, w.start + 0.25));
  });
  console.log(`voce: ${voce.length} parole, ${capW.length - nonAbb.length}/${capW.length} parole delle caption abbinate${nonAbb.length ? ' (interpolate: ' + nonAbb.join(', ') + ')' : ''}`);
  // inserto della bilancia (William, 02/12/2026): ${DUR_BILANCIA} s fra la caption INS_CAP-1 e la INS_CAP, dove andrà la parte
  // «Apple lo sa benissimo» (voce ancora da registrare); le parole dopo il taglio slittano, la voce si divide in due clip
  INS.a = f3((CAP[INS_CAP - 1].words.at(-1).end + CAP[INS_CAP].words[0].start) / 2);
  for (const g of CAP.slice(INS_CAP)) for (const w of g.words) { w.start = f3(w.start + INS.d); w.end = f3(w.end + INS.d); }
  // la caption compare 0,12 s prima della prima parola (fino a 0,5 s se la precedente ha tempo in più); la prima al fotogramma 0
  CAP.forEach((g, i) => {
    const prima = g.words[0].start, ultimaPrec = i > 0 ? CAP[i - 1].words.at(-1).end : 0;
    g.start = i === 0 ? 0 : f3(Math.min(Math.max(ultimaPrec + 0.08, prima - 0.5), Math.max(0, prima - 0.12)));
  });
}
const FINE_VOCE = CAP.at(-1).words.at(-1).end;
const DUR = f3(FINE_VOCE + 1.4);
CAP[INS_CAP].start = f3(Math.max(CAP[INS_CAP].start, INS.a + INS.d));   // la prima caption dopo l'inserto non si sovrappone all'ultima della parte nuova
CAP.forEach((g, i) => { g.end = i + 1 < CAP.length ? CAP[i + 1].start : f3(DUR - 0.3); if (g.start < INS.a && g.end > INS.a) g.end = INS.a; });
const corte = CAP.filter((g) => g.end - g.start < 1).map((g) => `${g.id} ${f3(g.end - g.start)} s`);
const veloci = CAP.filter((g) => g.testo.length / (g.end - g.start) > 20).map((g) => `${g.id} ${Math.round(g.testo.length / (g.end - g.start))} car/s`);
if (corte.length || veloci.length) console.warn('caption da rivedere:', [...corte, ...veloci].join(', '));
const T = (i) => CAP[i].start;                    // inizio della caption i
const TW = (i, j) => CAP[i].words[j].start;       // istante della parola j della caption i
let SCURI = [];
const suScuro = (t) => SCURI.some(([a, b]) => t >= a - 0.01 && t < b);
const testoSu = (t) => (suScuro(t) ? C.avorio : C.inchiostro);
fs.writeFileSync(path.join(DIR, 'dati/caption.json'), JSON.stringify(CAP, null, 1));

// ---------------------------------------------------------------- montaggio delle riprese (un clip per traccia)
// [caption da cui parte, ripresa]; null = tratto di parlato animato (grafica sul fondo carta o nero)
const MONTAGGIO = [[0, null], [1, 'p18_orbita'], [3, null], [12, null], [14, 'p17_orbita'], [15, 'duo'], [16, null], [28, 'p18_fotocamere'], [31, null], [47, 'p18_allontana']];
const media = [], regia = [];
let traccia = 1;
MONTAGGIO.forEach(([ci, nome], k) => {
  const a = T(ci), b = k + 1 < MONTAGGIO.length ? T(MONTAGGIO[k + 1][0]) : DUR;
  if (!nome) return;
  const d = DUR_CLIP[nome];
  if (!d) { if (process.env.SENZA_RIPRESE) { console.warn('manca la ripresa', nome); return; } throw new Error(`manca la ripresa ${nome} in ${RIPRESE}`); }
  const id = `v${k}-${nome}`, dv = f3(Math.min(d, b - a));
  media.push(`      <video id="${id}" class="clip media" src="assets/riprese/${nome}.mp4" muted playsinline data-start="${f3(a)}" data-duration="${dv}" data-track-index="${traccia++}" data-timeline-label="${nome}"></video>`);
  regia.push(`tl.fromTo('#${id}', {scale: 1.07}, {scale: 1, duration: 0.45, ease: 'power3.out'}, ${f3(a)});`);   // arrivo con spinta
  if (b - a - dv > 0.02) {
    media.push(`      <img id="${id}-fine" class="clip media" src="assets/riprese/${nome}-fine.png" data-start="${f3(a + dv)}" data-duration="${f3(b - a - dv)}" data-track-index="${traccia++}" data-timeline-label="${nome}: ultimo fotogramma">`);
    regia.push(`tl.fromTo('#${id}-fine', {scale: 1}, {scale: 1.05, duration: ${f3(b - a - dv)}, ease: 'none'}, ${f3(a + dv)});`);   // la camera non si ferma mai
  }
});

// ---------------------------------------------------------------- grafiche (ognuna su una propria traccia)
const grafiche = [];
let tg = 20;
const G = (id, a, b, html, cls = '', stile = '') => { if (a < INS.a - 0.01 && b > INS.a) b = INS.a; /* nessuna grafica del reel attraversa l'inserto */ grafiche.push(`      <div id="${id}" class="clip g ${cls}" data-start="${f3(a)}" data-duration="${f3(b - a)}" data-track-index="${tg++}" data-timeline-label="${id}"${stile ? ` style="${stile}"` : ''}>${html}</div>`); };
const entra = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, y: 60, scale: 0.9}, {opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)'}, ${f3(a)});`);
const esce = (sel, b) => regia.push(`tl.to('${sel}', {opacity: 0, y: -40, duration: 0.2, ease: 'power2.in'}, ${f3(b - 0.22)});`);
// capitoli neri e primo piano delle fotocamere (il borgogna riempie lo schermo): testo chiaro
SCURI = [[T(6), T(9)], [T(28), T(31)], [T(38), INS.a], [f3(INS.a + ALS.BIL0), f3(INS.a + INS.d)]];   // l'ultimo: la bilancia (fondo scuro sotto le caption)
const fmt = (v, dec, gruppi = true) => v.toLocaleString('it-IT', {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: gruppi});
// contatore: il testo si riscrive a ogni seek dal valore interpolato (stato funzione del tempo)
const CONTA = (sel, a, da, fino, {dec = 0, gruppi = true, durata = 1.0, ease = 'power2.out'} = {}) =>
  regia.push(`(() => { const o = {v: ${da}}, el = document.querySelector('${sel}'); tl.fromTo(o, {v: ${da}}, {v: ${fino}, duration: ${durata}, ease: '${ease}', immediateRender: false, onUpdate: () => { el.textContent = o.v.toLocaleString('it-IT', {minimumFractionDigits: ${dec}, maximumFractionDigits: ${dec}, useGrouping: ${gruppi}}); }}, ${f3(a)}); })();`);
const NUMERO = (id, a, b, {da = 0, a: fino, dec = 0, gruppi = true, prima = '', dopo = '', etichetta = '', nota = '', top = 300, size = 180, colore = null, targa = false}) => {
  G(id, a, b, `${targa ? '<div class="targa">' : ''}<div class="etichetta">${etichetta}</div><div class="numero" style="font-size:${size}px;color:${colore ?? testoSu(a)}"><span class="pre">${prima}</span><span id="${id}-n">${fmt(da, dec, gruppi)}</span><span class="suf">${dopo}</span></div>${nota ? `<div class="nota">${nota}</div>` : ''}${targa ? '</div>' : ''}`, 'blocco' + (suScuro(a) ? ' su-scuro' : ''));
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  entra('#' + id, a);
  CONTA(`#${id}-n`, a + 0.1, da, fino, {dec, gruppi});
  esce('#' + id, b);
};
const TITOLO = (id, a, b, testo, {colore = null, top = 640, size = 150, scossa = false} = {}) => {
  colore ??= testoSu(a);
  G(id, a, b, `<div class="titolo" style="color:${colore};font-size:${size}px">${testo}</div>`, 'blocco' + (suScuro(a) ? ' su-scuro' : ''));
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id}', {opacity: 0, scale: 1.35, filter: 'blur(10px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}, ${f3(a)});`);
  if (scossa) SCOSSA('#' + id, a + 0.35);
  esce('#' + id, b);
};
const SCOSSA = (sel, a) => regia.push(`tl.to('${sel}', {keyframes: [{x: -9, duration: 0.033}, {x: 9, duration: 0.033}, {x: -6, duration: 0.033}, {x: 0, duration: 0.04}]}, ${f3(a)});`);
const ETICHETTA = (id, a, b, testo, top = 250) => {
  G(id, a, b, `<span class="tag">${testo}</span>`, 'blocco');
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id} .tag', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'power3.out'}, ${f3(a)});`);
  esce('#' + id, b);
};
const SFONDO = (id, a, b, colore, griglia = false) => G(id, a, b, '', 'fondo' + (griglia ? ' griglia-f' : ''), `background-color:${colore}`);
const LUNG = (pt) => Math.ceil(pt.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pt[i][0], p[1] - pt[i][1]), 0));
const PERCORSO = (pt) => 'M ' + pt.map((p) => p.join(' ')).join(' L ');
const DISEGNA = (sel, a, d) => regia.push(`tl.fromTo('${sel}', {strokeDashoffset: (i, el) => +el.getAttribute('stroke-dasharray')}, {strokeDashoffset: 0, duration: ${f3(d)}, ease: 'power2.inOut'}, ${f3(a)});`);
const POP = (sel, a, scossa = false) => {
  regia.push(`tl.fromTo('${sel}', {opacity: 0, scale: 0.6}, {opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.2)'}, ${f3(a)});`);
  if (scossa) SCOSSA(sel, a + 0.3);
};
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
// cursore (freccia) che va su un punto e clicca: [x, y] in px del video
const CURSORE = (id, a, b, da, su, tClic) => {
  G(id, a, b, `<svg viewBox="0 0 40 52" width="64" height="83"><path d="M3 3 L3 44 L14 34 L22 50 L29 47 L21 31 L36 31 Z" fill="${C.inchiostro}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`, 'cursore', `left:0;top:0`);
  regia.push(`tl.fromTo('#${id}', {x: ${da[0]}, y: ${da[1]}, opacity: 0}, {x: ${su[0]}, y: ${su[1]}, opacity: 1, duration: ${f3(Math.max(0.3, tClic - a - 0.12))}, ease: 'power3.inOut'}, ${f3(a)});`,
    `tl.to('#${id} svg', {scale: 0.82, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.out', transformOrigin: '10% 10%'}, ${f3(tClic)});`);
};
const MINI = `<img class="mini" src="assets/iphone-thumb.png" alt="">`;   // miniatura del telefono (dal render Blender)
const CUSTODIA = `<div class="mini custodia"><i></i></div>`;              // custodia disegnata: blocco borgogna con il foro delle fotocamere
const FONTI = [
  'Prezzo iPhone 18 Pro Max 256 GB (1.639 €) e rata (68,29 € al mese per 24 mesi, TAN fisso 0%): Apple Store online Italia, pagina di acquisto e carrello, 02/12/2026 — https://www.apple.com/it/shop/buy-iphone/iphone-18-pro',
  'Carrello con custodia MagSafe in silicone (59 €, TAN fisso 10,83% per 12 mesi, 5,21 € al mese): totale 73,50 € al mese «interessi inclusi», totale dovuto 1.701,52 € (primi 12 mesi), Apple Store online, 02/12/2026',
  'Offerte «per i tuoi acquisti con Smart Line», 24 mesi a costo promozionale 0% dal 01/10/2026 al 12/01/2027; Smart Line: linea di credito privativa a tempo indeterminato di Findomestic, limite fino a 5.000 €, condizioni massime TAN fisso 14,88% e TAEG 15,93% — note legali dell\'Apple Store online e https://www.apple.com/it/shop/browse/financing/terms',
  'Prezzo di lancio iPhone 17 Pro Max 256 GB (1.489 €): Smartworld, 09/09/2025 — https://www.smartworld.it/news/prezzi-italiani-iphone-17-pro-air.html; TuttoTech, settembre 2025',
  'iPhone 19 e 20 a fine 2028: proiezione, se Apple continua a presentare un modello all\'anno (non è un annuncio di Apple)',
];

// ---------------------------------------------------------------- pagine vere dell'Apple Store (pagine.mjs, catture in ../pagine-vere)
const {PAGINA, leggi, inquadra} = creaPagine({G, regia, f3, W, C, DIR, SORGENTE: path.resolve(DIR, '../pagine-vere')});
const PT = leggi('iphone-testa').parole, PCF = leggi('iphone-config'), PCU = leggi('custodia'), PP = leggi('piano').parole, PB = leggi('borsa-con-custodia').parole, PF = leggi('borsa-righe-piccole').parole;
// istanti delle mosse (usati anche dagli effetti sonori): il clic sulla pillola dopo «68,29», la finestra, «Esplora», il piano
const TP = {prezzo: TW(12, 7) + 0.55, pillola: Math.max(TW(17, 3) - 0.1, TW(17, 1) + 0.9), scorri1: TW(20, 2), scorri2: TW(20, 3) + 0.05};
TP.esplora = TP.pillola + 0.62; TP.piano = TP.esplora + 0.15;

// ---- 0-1 «Immagina: è la fine del 2028»: l'anno che scorre
SFONDO('f-anno', 0, T(1), C.carta);
G('anno', 0, T(1), `<div class="etichetta scura">TRA DUE ANNI</div><div class="numero" style="font-size:300px;color:${C.inchiostro}"><span id="anno-n">2026</span></div>`, 'blocco');
regia.push(`tl.set('#anno', {top: 600}, 0);`); entra('#anno', 0.05);
CONTA('#anno-n', TW(0, 7) - 0.35, 2026, 2028, {gruppi: false, durata: 0.6, ease: 'steps(2)'});
regia.push(`tl.to('#anno-n', {color: '${C.accento}', duration: 0.1}, ${f3(TW(0, 7) + 0.25)});`); SCOSSA('#anno', TW(0, 7) + 0.28);
esce('#anno', T(1));
// ---- 2-3 la ventiquattresima rata, sull'orbita del Pro Max
ETICHETTA('tag-rata', TW(1, 3) - 0.1, T(3), 'RATA <b id="rata-n">1</b> DI 24', 1610);
CONTA('#rata-n', TW(1, 3), 1, 24, {durata: 0.9});
ETICHETTA('tag-18', TW(2, 5) - 0.1, T(3), 'IPHONE 18 PRO MAX', 1690);
// ---- 4-6 un modello all'anno: 18 (2026), 19 (2027), 20 (2028) sulla linea del tempo
SFONDO('f-anni', T(3), T(6), C.carta);
const CX = [210, 540, 870], AX = [[120, 1150], [960, 1150]];
G('anni', T(3), T(6), `<svg class="svg" viewBox="0 0 ${W} ${H}"><path id="anni-l" d="${PERCORSO(AX)}" stroke="${C.inchiostro}" stroke-width="6" stroke-linecap="round" fill="none" stroke-dasharray="${LUNG(AX)}"/></svg>` +
  [['18', 'SET 2026'], ['19', 'SET 2027'], ['20', 'SET 2028']].map(([n, anno], i) => `<div id="tel${n}" class="tel${i ? ' fantasma' : ''}" style="left:${CX[i] - 140}px">${i ? `<b>${n}</b>` : MINI}</div>` +
    `<div id="pt${n}" class="punto" style="left:${CX[i] - 14}px"></div><div id="an${n}" class="anno" style="left:${CX[i] - 150}px"><span>IPHONE ${n}</span>${anno}</div>`).join('') +
  `<div id="ritmo" class="nota-g">SE ESCE UN MODELLO ALL'ANNO</div>`, 'pieno-trasp');
POP('#tel18', T(3)); POP('#pt18', T(3) + 0.1); POP('#an18', T(3) + 0.15);
POP('#ritmo', TW(3, 7)); DISEGNA('#anni-l', TW(4, 2), 0.9);
POP('#tel19', TW(5, 1) - 0.08); POP('#pt19', TW(5, 1)); POP('#an19', TW(5, 1));
POP('#tel20', TW(5, 4) - 0.08, true); POP('#pt20', TW(5, 4)); POP('#an20', TW(5, 4));
// ---- 7-9 capitolo nero: «Come ci sei arrivato?»; una riga grande e due righe piccole
SFONDO('f-nero1', T(6), T(9), C.nero, true);
KINETICO(6, C.avorio, C.accento);
G('righe', T(7), T(9), `<div id="riga-g" class="riga-g">TASSO ZERO</div><div id="riga-p1" class="riga-p" style="top:1000px">Offerte attuali per i tuoi acquisti con Smart Line…</div><div id="riga-p2" class="riga-p" style="top:1050px">…dal giorno 2026-10-01 fino al giorno 2027-01-12</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#riga-g', {opacity: 0, scale: 1.3, filter: 'blur(10px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}, ${f3(TW(7, 5) - 0.1)});`);
regia.push(`tl.fromTo(['#riga-p1', '#riga-p2'], {opacity: 0, y: 14}, {opacity: 1, y: 0, duration: 0.3, stagger: 0.12, ease: 'power2.out'}, ${f3(TW(8, 5) - 0.1)});`);
// ---- 10-11 «le ho lette mettendo davvero un iPhone nel carrello»: scheda prodotto, cursore, clic
SFONDO('f-scheda', T(9), T(12), C.carta);
G('scheda', T(9), T(11), `<div class="carta-ui" style="top:420px">${MINI}<div class="ui-testo"><b>iPhone 18 Pro Max</b><span>256 GB · borgogna</span><em>1.639,00 €</em></div></div>` +
  `<div id="bottone" class="bottone" style="top:780px">Aggiungi al carrello</div><div id="aggiunto" class="bottone ok" style="top:780px">✓ Aggiunto</div>` +
  `<div id="cestino" class="cestino">CARRELLO <b>1</b></div>`, 'pieno-trasp');
entra('#scheda .carta-ui', T(9)); POP('#bottone', T(9) + 0.2);
CURSORE('cur1', T(9) + 0.4, T(11), [900, 1300], [560, 820], TW(10, 5));
regia.push(`tl.fromTo('#aggiunto', {opacity: 0}, {opacity: 1, duration: 0.08}, ${f3(TW(10, 5) + 0.08)});`);
POP('#cestino', TW(10, 5) + 0.15, true);
// ---- 12 «La riga grande dice: tasso zero»
TITOLO('t-zero', TW(11, 4) - 0.1, T(12), 'TASSO<br>ZERO', {colore: C.accento, top: 560, size: 210, scossa: true});
// ---- 13-14 la pagina vera del Pro Max: clic sul modello, la camera sale sul prezzo (pagine.mjs)
SFONDO('f-pg1', T(12), T(14), C.carta);
PAGINA({id: 'pg1', a: T(12), b: T(14), nome: 'iphone-testa',
  cam: [[T(12), 215, 960, 1.0], [TP.prezzo, ...inquadra([PT.p1639, PT.p6829, PT.tan0]), 0.65]],
  clic: [[TW(12, 6), PT.proMax]], evid: [[TW(13, 1), PT.p1639, 'giallo']]});
// ---- 15-16 un anno fa 1.489 €: +150 € (i due telefoni affiancati: 17 Pro Max a sinistra, 18 Pro Max a destra)
NUMERO('prezzo17', TW(14, 5) - 0.25, T(15), {a: 1489, dopo: ' €', etichetta: 'IPHONE 17 PRO MAX · LANCIO 2025', top: 1610, size: 120, targa: true});
G('prezzi-duo', T(15), T(16), `<div id="pd17" class="prezzo-tel" style="left:70px"><span>17 PRO MAX · 2025</span><b id="pd17-n">1.489 €</b></div>` +
  `<div id="pd18" class="prezzo-tel" style="left:570px"><span>18 PRO MAX · 2026</span><b>1.639 €</b></div><div id="piu150" class="piu">+150 €</div>`, 'pieno-trasp');
POP('#pd17', T(15)); POP('#pd18', T(15) + 0.1); POP('#piu150', TW(15, 1) - 0.05, true);
// ---- 17-18 l'altro numero sulla pagina vera; clic su «Pagamento a rate mensili», poi «Esplora le opzioni»: il piano
SFONDO('f-pg2', T(16), T(18), C.carta);
PAGINA({id: 'pg2', a: T(16), b: TP.piano, nome: 'iphone-testa',
  cam: [[T(16), ...inquadra([PT.p1639, PT.p6829, PT.tan0])], [TW(16, 4) + 0.6, ...inquadra([PT.p6829], 1.75), 0.6], [TP.pillola - 0.3, 215, 400, 1.1, 0.55]],
  evid: [[T(16) + 0.1, PT.p1639, 'giallo'], [TW(17, 1), PT.p6829, 'giallo']], clic: [[TP.pillola, PT.pillola]],
  foglio: {nome: 'piano', t: TP.pillola + 0.12, clic: [[TP.esplora, PP.esplora]]}});
PAGINA({id: 'pg3', a: TP.piano, b: T(18), nome: 'opzioni', cam: [[TP.piano, 215, 745, 1.2]], evid: [[TW(17, 6), {x: 42, y: 607, w: 344, h: 30}, 'giallo']]});
// ---- 19-20 «il prezzo è salito, ma guardi solo il numero piccolo»
SFONDO('f-rate', T(18), T(20), C.carta);
G('piccolo', T(18), T(20), `<div id="pp-1639" class="numero pp-alto" style="color:${C.inchiostro}">1.639 € <small style="color:${C.accento}">▲ +150</small></div><div id="pp-6829" class="numero pp-basso" style="color:${C.accento}">68,29 €</div>`, 'pieno-trasp');
entra('#pp-1639', T(18)); regia.push(`tl.fromTo('#pp-6829', {opacity: 0, scale: 0.3}, {opacity: 0.5, scale: 0.3, duration: 0.2}, ${f3(T(18) + 0.3)});`);
regia.push(`tl.to('#pp-1639', {scale: 0.4, opacity: 0.3, y: -120, duration: 0.45, ease: 'power3.inOut'}, ${f3(TW(19, 3) - 0.15)});`,
  `tl.to('#pp-6829', {scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.6)'}, ${f3(TW(19, 3) - 0.15)});`);
// ---- 21-28 la prova nel carrello, sulle pagine vere: configurazione → «Aggiungi», la custodia da 59 € → «Aggiungi», la borsa
SFONDO('f-pg4', T(20), T(28), C.carta);
PAGINA({id: 'pg4', a: T(20), b: T(21), nome: 'iphone-config',
  cam: [[T(20), 215, 1700, 1.1], [TP.scorri1, 215, 2900, 1.1, 0.5], [TP.scorri2, 215, 4560, 1.1, 0.35]], clic: [[TW(20, 4), PCF.aggiungi]]});
PAGINA({id: 'pg5', a: T(21), b: T(24), nome: 'custodia',
  cam: [[T(21), 215, 420, 1.0], [TW(22, 1) + 0.45, ...inquadra([PCU.parole.titolo, PCU.parole.p59]), 0.5], [TW(23, 0) + 0.45, 215, 960, 1.0, 0.55]],
  evid: [[TW(22, 3), PCU.parole.p59, 'giallo']], clic: [[TW(23, 3), PCU.aggiungi]]});
PAGINA({id: 'pg6', a: T(24), b: T(28), nome: 'borsa-con-custodia',
  cam: [[T(24), 215, 330, 1.0], [TW(24, 4) - 0.1, ...inquadra([PB.rata7350, PB.inclusi, PB.dovuto]), 0.8], [TW(26, 1) + 0.3, ...inquadra([PB.iphone, PB.tanIphoneRiga, PB.rata6829]), 0.6], [TW(27, 1) + 0.4, ...inquadra([PB.custodia, PB.tanCustodiaRiga, PB.p59]), 0.6]],
  evid: [[TW(24, 4), PB.rata7350, 'giallo'], [TW(25, 3), PB.inclusi, 'rosso'], [TW(26, 4), PB.tanIphone, 'giallo'], [TW(27, 6), PB.tanCustodia, 'rosso']]});
// ---- 29-31 primo piano delle fotocamere (cioè, il tasso zero vale per il telefono)
ETICHETTA('tag-zero', TW(28, 2) - 0.1, T(29), 'TASSO ZERO = SOLO IL TELEFONO', 170);
ETICHETTA('tag-intorno', TW(30, 5) - 0.1, T(31), 'TUTTO IL RESTO: CON GLI INTERESSI', 170);
// ---- 32-38 le righe piccole vere, in fondo alla borsa: Smart Line, a tempo indeterminato, fino a 5.000 €
SFONDO('f-pg7', T(31), T(38), C.carta);
PAGINA({id: 'pg7', a: T(31), b: T(38), nome: 'borsa-righe-piccole',
  cam: [[T(31), 215, 5110, 1.0], [TW(32, 1) + 0.5, 215, 5620, 1.0, 0.5], [TW(33, 1) + 0.5, ...inquadra([PF.esempio, PF.offerte]), 0.6], [T(35) + 0.45, ...inquadra([PF.smartline, PF.linea]), 0.55], [T(37) + 0.3, ...inquadra([PF.limite, {x: 27, y: 5640, w: 376, h: 30}]), 0.45]],
  evid: [[TW(34, 3), PF.offerte, 'giallo'], [TW(35, 4), PF.linea[0], 'giallo'], [TW(36, 3), PF.linea[1], 'rosso'], [TW(37, 2), PF.limite, 'rosso']]});
// ---- 39-48 capitolo nero
SFONDO('f-nero2', T(38), T(47), C.nero, true);
// 39-41 ogni rata libera di nuovo il credito, pronto per il prossimo acquisto
G('credito', T(38), T(40), `<div class="etichetta cr-e">CREDITO DISPONIBILE</div><div class="barra-cr"><i id="cr-fill"></i></div><div class="cr-num"><span id="cr-n">5.000</span> €</div>` +
  `<div id="cr-tel" class="cr-chip" style="left:640px">IPHONE −1.639 €</div><div id="cr-rate" class="cr-nota">OGNI RATA PAGATA TORNA DISPONIBILE</div><div id="cr-pross" class="cr-chip prossimo">PROSSIMO ACQUISTO →</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#credito .barra-cr', {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.3}, ${f3(T(38))});`);
regia.push(`tl.fromTo('#cr-fill', {scaleX: 1}, {scaleX: 0.672, duration: 0.35, ease: 'power3.inOut'}, ${f3(TW(38, 3))});`); POP('#cr-tel', TW(38, 3));
CONTA('#cr-n', TW(38, 3), 5000, 3361, {durata: 0.35});
const ric = Math.max(TW(38, 4), TW(38, 3) + 0.4);
regia.push(`tl.to('#cr-fill', {scaleX: 1, duration: ${f3(T(39) - ric)}, ease: 'steps(12)'}, ${f3(ric)});`);
CONTA('#cr-n', ric, 3361, 5000, {durata: f3(T(39) - ric), ease: 'steps(12)'});
regia.push(`tl.to('#cr-tel', {opacity: 0, duration: 0.2}, ${f3(TW(38, 4))});`); POP('#cr-rate', TW(38, 4) + 0.1);
POP('#cr-pross', TW(39, 5) - 0.1, true);
// 42-44 la seconda riga: il tasso zero è una promozione, fino al 12 gennaio
ETICHETTA('tag-riga2', T(40) + 0.05, TW(41, 5) - 0.1, 'LA SECONDA RIGA', 560);
G('promo', T(40), TW(44, 5) - 0.2, `<div id="promo-t" class="sl-titolo" style="top:520px">PROMOZIONE</div><div id="timbro" class="timbro">FINO AL<br><b>12/01/2027</b></div>`, 'pieno-trasp');
POP('#promo-t', TW(41, 5) - 0.1);
regia.push(`tl.fromTo('#timbro', {opacity: 0, scale: 2.4, rotation: 18}, {opacity: 1, scale: 1, rotation: -8, duration: 0.18, ease: 'power4.in'}, ${f3(TW(42, 4) - 0.1)});`);
SCOSSA('#promo', TW(42, 4) + 0.1);
regia.push(`tl.to('#promo', {opacity: 0, duration: 0.2}, ${f3(TW(44, 5) - 0.42)});`);
// 45-46 fuori dalle promozioni: TAEG 15,93%
NUMERO('taeg', TW(44, 5) - 0.15, T(45), {a: 15.93, dec: 2, dopo: '%', prima: 'TAEG ', etichetta: 'CONDIZIONI MASSIME DELLA LINEA', top: 560, size: 170, colore: C.accento});
// 47-48 la promozione scade, la linea di credito no
const LP = [[120, 760], [620, 760]], LC = [[120, 1060], [990, 1060]];
G('due-linee', T(45), T(47), `<svg class="svg" viewBox="0 0 ${W} ${H}"><defs><marker id="frc" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${C.accento}"/></marker></defs>` +
  `<path id="lp" d="${PERCORSO(LP)}" stroke="${C.grigio}" stroke-width="14" stroke-linecap="round" fill="none" stroke-dasharray="${LUNG(LP)}"/>` +
  `<path id="lc" d="${PERCORSO(LC)}" stroke="${C.accento}" stroke-width="14" stroke-linecap="round" fill="none" stroke-dasharray="${LUNG(LC)}"/></svg>` +
  `<div class="linea-e" style="top:670px">PROMOZIONE</div><div id="lp-stop" class="stop" style="left:${LP[1][0] - 8}px;top:715px"></div><div id="lp-x" class="linea-fine" style="left:660px;top:725px;color:${C.grigio}">SCADE 12/01/2027</div>` +
  `<div class="linea-e" style="top:970px;color:${C.accento}">LINEA DI CREDITO</div><div id="lc-inf" class="linea-fine" style="left:760px;top:1100px;color:${C.accento}">NON SCADE ∞</div>`, 'pieno-trasp');
DISEGNA('#lp', T(45) + 0.05, 0.5); POP('#lp-stop', TW(45, 3) - 0.1, true); POP('#lp-x', TW(45, 3));
DISEGNA('#lc', T(46) + 0.05, Math.max(0.6, TW(46, 6) - T(46) - 0.1)); POP('#lc-inf', TW(46, 6) - 0.05, true);
// ---- 49-51 chiusura: il telefono si allontana; il 2028 torna
TITOLO('t-2028', TW(47, 5) - 0.15, DUR, '2028', {colore: C.accento, top: 150, size: 200});

// scuro sotto le caption e vignettatura solo sul nero e sui primi piani
regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 0}, 0);`);
for (const [a, b] of SCURI) regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 1}, ${f3(a)});`, `tl.set(['#scrim', '#vignetta'], {opacity: 0}, ${f3(b)});`);
// ---------------------------------------------------------------- caption: frase in fantasma, parole che atterrano, evidenziatore
// caption della parte nuova (tempi dell'inserto); dopo il calcolo delle fini, così le caption del reel non cambiano
const PR = pezziProve(INS.a);
CAP.push(...PR.cap);
const capHTML = [];
CAP.forEach((g, gi) => {
  if (KINETICI.has(gi)) return;
  const chiaro = !suScuro(g.start), testo = chiaro ? C.inchiostro : C.avorio;
  const size = g.testo.length <= 20 ? 64 : g.testo.length <= 34 ? 56 : 50;
  capHTML.push(`      <div id="${g.id}" class="clip cap" data-start="${g.start}" data-duration="${f3(g.end - g.start)}" data-track-index="12" data-timeline-label="caption" data-layout-allow-safe-zone style="font-size:${size}px"${chiaro ? ' data-chiaro' : ''}><div class="ci">${g.words.map((w, j) => `<span id="${g.id}w${j}" class="cw"><span id="${g.id}h${j}" class="hl"></span><span id="${g.id}t${j}" class="tx" style="color:${w.k ? C.pill : testo}">${w.t}</span></span>`).join('')}</div></div>`);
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
      `tl.to('#${g.id}t${j}', {color: '${w.k ? (chiaro ? C.pill : C.accento) : testo}', duration: 0.1, ease: 'none'}, ${f3(we + 0.06)});`);
    if (w.k && esceA - ws > 0.4) regia.push(`tl.to('${Wd}', {scale: 1, duration: ${f3(Math.min(0.22, esceA - ws - 0.28))}, ease: 'power2.out'}, ${f3(ws + 0.28)});`);
    if (g.end < DUR - 0.35) regia.push(`tl.to('${Wd}', {opacity: 0, y: -22, filter: 'blur(4px)', duration: 0.16, ease: 'power2.in'}, ${f3(g.end - 0.18 + j * 0.02)});`);
  });
});

// ---------------------------------------------------------------- audio: voce, musica per capitolo, un clip per effetto
// Tracce separate (regola di William): voce 70, musica 71-73, effetti dalla 74 in su (una corsia per sovrapposizione).
const audioHTML = [], CREDITI_MUSICA = [];
{
  const MUS = path.resolve(DIR, '../audio/musica'), AUD = path.join(DIR, 'assets/audio');
  const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  fs.copyFileSync(VOCE, path.join(AUD, 'voce.wav'));
  const VOCE_VOL = +(process.env.VOCE_VOL || 0.95);
  const ripresa = f3(INS.a + INS.d);
  audioHTML.push(`      <audio id="voce" class="clip" src="assets/audio/voce.wav" data-start="0" data-duration="${INS.a}" data-track-index="70" data-volume="${VOCE_VOL}" data-timeline-label="voce di William (fino all'inserto della bilancia)"></audio>`,
    `      <audio id="voce-apple" class="clip" src="assets/audio/voce-apple.wav" data-start="${f3(INS.a + ALS.inizio)}" data-duration="${f3(ALS.durataVoce)}" data-track-index="70" data-volume="${VOCE_VOL}" data-timeline-label="voce di William: Apple lo sa benissimo (voce/aggiunta-montata.wav, +4,5 dB)"></audio>`,
    `      <audio id="voce-2" class="clip" src="assets/audio/voce.wav" data-start="${ripresa}" data-media-start="${INS.a}" data-duration="${f3(FINE_VOCE + 0.3 - ripresa)}" data-track-index="70" data-volume="${VOCE_VOL}" data-timeline-label="voce di William (dopo la bilancia)"></audio>`);
  // Musica scelta da William il 07/12/2026 (YouTube «no copyright», scaricata con sistema-audio/scarica_musica.py): crediti in dati/descrizione-fonti.md.
  // [nome, file, inizio nel brano, inizio, fine, LUFS, fade-in, fade-out, titolo, credito]
  const TRATTI = [
    ['curiosa', 'Halloween-Cinematic-Infraction.mp3', 0, 0, T(20) + 0.4, -30, 0.05, 0.5, 'Halloween Cinematic (Infraction)',
      'Music from #InAudio: https://inaudio.org/ · "Halloween 2024" by Infraction: https://inaudio.org/track/halloween-2024/'],
    ['indagine', 'Creepy-Bensound.mp3', 0, T(20), T(31) + 0.4, -30, 0.4, 0.5, 'Creepy (Bensound)',
      'Music provided by FMS-Future Music Studio · Youtube: https://youtu.be/MkCVe1mAIts · Song: Bensound - CREEPY (Bensound.com)'],
    ['tesa', 'Dark-Fog.mp3', 0, T(31), DUR, -30, 0.6, 1.2, 'Dark Fog',
      '"Dark Fog" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/'],
  ];
  TRATTI.forEach(([nome, file, da, a, b, lufs, fi, fo, titolo, credito], k) => {
    const out = path.join(AUD, `musica-${nome}.wav`), d = f3(b - a);
    const src = path.join(MUS, file), stamp = out + '.src';
    const chiave = JSON.stringify([da, d, lufs, fi, fo, fs.statSync(src).mtimeMs]);
    if (!fs.existsSync(out) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== chiave) {
      ff(['-ss', String(da), '-t', String(d), '-i', src, '-af', `loudnorm=I=${lufs}:TP=-3:LRA=11,afade=t=in:d=${fi},afade=t=out:st=${f3(d - fo)}:d=${fo}`, '-ar', '48000', '-ac', '2', out]);
      fs.writeFileSync(stamp, chiave);
    }
    if (a < INS.a && b > INS.a) {
      const d1 = f3(INS.a + ALS.BIL0 + 0.4 - a);   // la musica tesa continua sotto le prove e sfuma quando entra la bilancia (che ha la sua)
      audioHTML.push(`      <audio id="musica-${nome}" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(a)}" data-duration="${d1}" data-track-index="${71 + k}" data-volume="1" data-fade-out="0.5" data-timeline-label="musica ${nome}: ${titolo} (fino alla bilancia, sotto le prove)"></audio>`,
        `      <audio id="musica-${nome}-2" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(INS.a + INS.d)}" data-media-start="${d1}" data-duration="${f3(b - INS.a - INS.d)}" data-track-index="${71 + k}" data-volume="1" data-fade-in="0.6" data-timeline-label="musica ${nome}: ${titolo} (dopo la bilancia)"></audio>`);
    } else audioHTML.push(`      <audio id="musica-${nome}" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(a)}" data-duration="${d}" data-track-index="${71 + k}" data-volume="1" data-timeline-label="musica ${nome}: ${titolo}"></audio>`);
    CREDITI_MUSICA.push(credito);
  });
  const LIV = {accento: -9, normale: -14, tenue: -20};
  const SFXL = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/sfx.json'), 'utf8'));
  const ticks = (t0, n, durata, nota) => [...Array(n)].map((_, i) => [['tick001', 'tick002', 'tick004'][i % 3], t0 + durata * (1 - Math.sqrt(1 - (i + 1) / n)), 'normale', null, `${nota} ${i + 1}`]);
  // William, 02/12/2026: whoosh sui tagli, swoosh sugli elementi che entrano, poi gli effetti più diffusi (pop, clic, cassa, campanello, colpo)
  const W = ['whoosh-corto-1', 'whoosh-corto-4', 'whoosh-corto-8'], SW = ['swoosh-1', 'swoosh-2', 'swoosh-7'];
  let nw = 0, ns = 0;
  const taglio = (t, nota, liv = 'normale') => [W[nw++ % 3], t - 0.22, liv, 0.9, nota];          // whoosh: il soffio cade sul taglio
  const entra = (t, nota, liv = 'tenue') => [SW[ns++ % 3], t - 0.08, liv, 0.7, nota];           // swoosh: un elemento che arriva
  const EFF = [
    ['pop-bolla', 0.05, 'tenue', null, 'anno'], ...ticks(TW(0, 7) - 0.35, 2, 0.6, 'anno'), ['colpo', TW(0, 7) + 0.25, 'accento', 1.2, '2028'],
    taglio(T(1), "taglio sull'orbita"), entra(TW(1, 3) - 0.1, 'etichetta rata'), ...ticks(TW(1, 3), 12, 0.9, 'rata'),
    entra(TW(2, 5) - 0.1, 'etichetta 18 Pro Max'),
    taglio(T(3), 'stacco sulla linea del tempo'), ['pop-bolla', TW(3, 7), 'tenue', null, "un modello all'anno"],
    entra(TW(4, 2), 'la linea del tempo'), ['pop-bolla', TW(5, 1) - 0.08, 'normale', null, 'iPhone 19'], ['pop-bolla', TW(5, 4) - 0.08, 'normale', null, 'iPhone 20'],
    ['whoosh-profondo', T(6) - 0.3, 'accento', 1.8, 'stacco al nero'], ['swish-veloce', TW(7, 5) - 0.12, 'normale', null, 'riga grande'], entra(TW(8, 5) - 0.1, 'righe piccole'),
    taglio(T(9), 'stacco sul bianco'), ['clic-mouse', TW(10, 5), 'normale', 0.5, 'clic: aggiungi al carrello'], ['campanello', TW(10, 5) + 0.15, 'tenue', 1.2, 'nel carrello'],
    ['colpo', TW(11, 4) - 0.05, 'normale', 1.2, 'TASSO ZERO'], taglio(T(12), 'taglio sulla pagina vera'), ['clic-mouse', TW(12, 6), 'normale', 0.5, 'clic: iPhone 18 Pro Max'], entra(TP.prezzo - 0.6, 'la camera sale sul prezzo'),
    ['cassa', TW(13, 1) - 0.05, 'normale', null, '1.639 €'], taglio(T(14), 'taglio sul 17 Pro Max'),
    ...ticks(TW(14, 5) - 0.15, 14, 1.0, 'prezzo 17'), taglio(T(15), 'taglio sui due telefoni'), ['swish-veloce', TW(15, 1) - 0.1, 'accento', null, '+150 €'],
    taglio(T(16), 'stacco sul bianco'), entra(TW(16, 4), 'panoramica sulla rata'),
    ['cassa', TW(17, 1) - 0.1, 'normale', null, '68,29 €'], ['clic-mouse', TP.pillola, 'normale', 0.5, 'clic: Pagamento a rate mensili'], entra(TP.pillola + 0.1, 'sale la finestra', 'normale'), ['clic-mouse', TP.esplora, 'normale', 0.5, 'clic: Esplora le opzioni'], taglio(TP.piano + 0.2, 'il piano', 'tenue'), ['pop-bolla', TW(17, 6), 'normale', null, '24 mesi 0%'], entra(TW(19, 3) - 0.15, 'il numero piccolo cresce', 'normale'),
    taglio(T(20), 'la configurazione'), entra(TP.scorri1 - 0.4, 'scorre la pagina'), ['clic-mouse', TW(20, 4), 'normale', 0.5, 'clic: Aggiungi'], ['campanello', TW(20, 4) + 0.12, 'tenue', 1.0, 'aggiunto'], taglio(T(21), 'la custodia'), entra(TW(22, 1), 'sul prezzo'), ['cassa', TW(22, 3) - 0.05, 'tenue', null, '59 €'],
    ['clic-mouse', TW(23, 3), 'normale', 0.5, 'clic: aggiungi la custodia'], ['campanello', TW(23, 3) + 0.12, 'tenue', 1.0, 'custodia nella borsa'],
    taglio(T(24), 'la borsa'), entra(TW(24, 4) - 0.85, 'scorre al totale', 'normale'), ['pop-bolla', TW(24, 4), 'normale', null, '73,50 €'], ['colpo', TW(25, 3) - 0.08, 'normale', 1.4, 'interessi inclusi'],
    entra(T(26), 'TAN 0%'), ['swish-veloce', TW(27, 6) - 0.12, 'accento', null, 'TAN 10,83%'],
    taglio(T(28), 'taglio sulle fotocamere'), entra(TW(28, 2) - 0.1, 'etichetta'), entra(TW(30, 5) - 0.1, 'etichetta'),
    taglio(T(31), 'le righe piccole'), entra(TW(32, 1), 'scorre in fondo al carrello', 'normale'),
    entra(TW(33, 1) - 0.1, 'la camera sulla prima riga'), ['swish-veloce', TW(34, 5) - 0.12, 'normale', null, 'Smart Line'],
    entra(TW(35, 2) - 0.1, 'linea di credito'), ['colpo', TW(36, 3) - 0.05, 'normale', 1.2, 'a tempo indeterminato'], ['pop-bolla', TW(37, 2), 'normale', null, '5.000 €'], ['whoosh-profondo', T(38) - 0.3, 'accento', 1.8, 'stacco al nero'],
    entra(TW(38, 3), 'il telefono usa il credito', 'normale'), ...[...Array(6)].map((_, i) => ['tick004', ric + (i + 1) * (T(39) - ric) / 6, 'tenue', null, `credito ${i + 1}`]),
    ['campanello', TW(39, 5) - 0.1, 'tenue', 1.2, 'prossimo acquisto'],
    entra(T(40) + 0.05, 'la seconda riga'), ['pop-bolla', TW(41, 5) - 0.1, 'normale', null, 'promozione'], ['colpo', TW(42, 4) - 0.1, 'accento', 1.4, 'timbro 12/01/2027'],
    ...ticks(TW(44, 5) - 0.1, 12, 1.0, 'TAEG'), entra(T(45) + 0.05, 'linea promozione'), ['swish-veloce', TW(45, 3) - 0.12, 'normale', null, 'scade'],
    ['riser', T(46) + 0.05, 'tenue', 1.4, 'la linea di credito continua'], ['colpo', TW(46, 6) - 0.05, 'normale', 1.4, 'no'],
    ['whoosh-cine-1', T(47) - 0.3, 'normale', 1.4, 'taglio: il telefono si allontana'], ['swish-veloce', TW(47, 5) - 0.15, 'normale', null, '2028'],
  ];
  const corsie = [];
  EFF.push(...PR.eff);
  EFF.sort((x, y) => x[1] - y[1]).forEach(([k, t, liv, dmax, nota], i) => {
    const s = SFXL[k]; if (!s) throw new Error('effetto sconosciuto ' + k);
    const dur = f3(Math.min(s.dur, dmax ?? s.dur, DUR - t));
    let lane = corsie.findIndex((fine) => fine <= t); if (lane < 0) { corsie.push(0); lane = corsie.length - 1; }
    corsie[lane] = t + dur;
    const vol = Math.min(1, 10 ** ((LIV[liv] - (s.peak ?? -3)) / 20));
    audioHTML.push(`      <audio id="sfx${String(i).padStart(3, '0')}-${k}" class="clip" src="assets/sfx/${path.basename(s.file)}" data-start="${f3(Math.max(0, t))}" data-duration="${dur}" data-track-index="${74 + lane}" data-volume="${vol.toFixed(3)}"${dmax ? ' data-fade-out="0.25"' : ''} data-timeline-label="${nota}"></audio>`);
  });
  console.log(`audio: voce, ${TRATTI.length} tratti di musica, ${EFF.length} effetti su ${corsie.length} corsie`);
}

// ---------------------------------------------------------------- inserto della bilancia 3D (../bilancia-hf): clip video + scritte + suoni separati
const BIL = path.resolve(DIR, '../bilancia-hf');
{
  const dst = path.join(DIR, 'assets/bilancia');
  for (const sub of ['', 'assets/sfx', 'assets/audio']) fs.mkdirSync(path.join(dst, sub), {recursive: true});
  const copia = (da, a) => { if (!fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(da).mtimeMs) fs.copyFileSync(da, a); };
  copia(path.join(BIL, 'renders/bilancia-3d.mp4'), path.join(dst, 'bilancia-3d.mp4'));
  copia(path.join(BIL, 'assets/audio/musica.wav'), path.join(dst, 'assets/audio/musica.wav'));
  for (const f of fs.readdirSync(path.join(BIL, 'assets/sfx'))) copia(path.join(BIL, 'assets/sfx', f), path.join(dst, 'assets/sfx', f));
}
const B0 = f3(INS.a + PR.bil0);   // inizio della bilancia nel reel
const pb = pezziBilancia(B0, {base: 'assets/bilancia/', traccia: 90, musica: 0.5, sfx: 0.7});
grafiche.push(...PR.html.map((x) => '      ' + x));
regia.push(...PR.regia);
media.push(`      <video id="bil-3d" class="clip media" src="assets/bilancia/bilancia-3d.mp4" muted playsinline data-start="${B0}" data-duration="${DUR_BILANCIA}" data-track-index="${traccia++}" data-timeline-label="bilancia 3D (bilancia-hf)" style="z-index:30"></video>`);
regia.push(`tl.fromTo('#bil-3d', {scale: 1.06, opacity: 0}, {scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out'}, ${B0});`, ...pb.regia);
// uscita: la bilancia sfuma prima che compaia la caption successiva (0,12 s prima della voce)
regia.push(`tl.to('#bil-3d', {opacity: 0, duration: 0.25, ease: 'power2.in'}, ${f3(INS.a + INS.d - 0.42)});`);
regia.push(`tl.set('#bil-3d', {opacity: 0}, ${f3(INS.a + INS.d - 0.17)});`);
grafiche.push('      ' + pb.scritte.replace('z-index:6', 'z-index:31'));
audioHTML.push(...pb.audio.map((x) => '      ' + x));

// ---------------------------------------------------------------- pagina
const index = `<!doctype html>
<html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="lib/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.carta}; font-family: 'Archivo Black', sans-serif; }
      .media { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      .g { position: absolute; left: 0; top: 0; width: ${W}px; }${CSS_BILANCIA}${PR.css}
      .cap { z-index: 40; }
      .blocco { text-align: center; padding: 0 90px; }
      .fondo { height: ${H}px; }
      .griglia-f { background-image: linear-gradient(rgba(245,239,230,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(245,239,230,0.05) 2px, transparent 2px); background-size: 90px 90px; }
      .pieno-trasp { height: ${H}px; }
      .svg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; }
      .kparola { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; line-height: 1; letter-spacing: -0.01em; opacity: 0; }
      .etichetta { color: ${C.accento}; font-size: 34px; letter-spacing: 0.06em; }
      .etichetta.scura { color: ${C.pill}; }
      .numero { line-height: 1; letter-spacing: -0.02em; white-space: nowrap; }
      .su-scuro .numero, .su-scuro .titolo { text-shadow: 0 10px 40px rgba(0,0,0,0.55); }
      .numero .suf, .numero .pre, .numero small { font-size: 0.45em; }
      .nota { margin-top: 14px; color: ${C.grigio}; font-size: 32px; font-family: Arial, sans-serif; font-weight: 700; }
      .titolo { line-height: 0.95; }
      .tag { display: inline-block; padding: 14px 26px 12px; background: rgba(11,11,14,0.78); color: ${C.avorio}; font-size: 36px; letter-spacing: 0.08em; border-left: 8px solid ${C.accento}; }
      .tag b { color: ${C.accento}; }
      .targa { display: inline-block; padding: 18px 44px 22px; border-radius: 28px; background: rgba(244,241,236,0.94); box-shadow: 0 16px 40px rgba(20,20,20,0.12); }
      .targa .etichetta { font-size: 28px; color: ${C.pill}; }
      .cursore { position: absolute; width: 64px; height: 83px; filter: drop-shadow(0 6px 10px rgba(0,0,0,0.25)); }
      /* linea del tempo dei modelli */
      .tel { position: absolute; top: 560px; width: 280px; height: 520px; border-radius: 46px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
      .tel .mini { width: 100%; height: 100%; object-fit: cover; }
      .tel.fantasma { border: 6px dashed ${C.grigio}; background: rgba(154,150,143,0.08); }
      .tel.fantasma b { font-size: 150px; color: ${C.grigio}; }
      .punto { position: absolute; top: 1136px; width: 28px; height: 28px; border-radius: 50%; background: ${C.inchiostro}; }
      .anno { position: absolute; top: 1185px; width: 300px; text-align: center; font-size: 34px; color: ${C.grigio}; line-height: 1.2; }
      .anno span { display: block; color: ${C.inchiostro}; font-size: 40px; }
      .nota-g { position: absolute; left: 0; top: 400px; width: ${W}px; text-align: center; font-size: 38px; color: ${C.pill}; letter-spacing: 0.05em; }
      /* righe grandi e piccole */
      .riga-g { position: absolute; left: 0; top: 720px; width: ${W}px; text-align: center; font-size: 124px; color: ${C.avorio}; line-height: 1; }
      .riga-p { position: absolute; left: 0; width: ${W}px; text-align: center; font-family: Arial, sans-serif; font-weight: 400; font-size: 24px; color: rgba(245,239,230,0.55); filter: blur(1.4px); }
      /* interfacce ricomposte (scheda, carrello): carattere neutro, non quello di Apple */
      .carta-ui, .riga-ui { position: absolute; left: 90px; width: 900px; background: #fff; border-radius: 34px; box-shadow: 0 24px 60px rgba(20,20,20,0.12); display: flex; align-items: center; gap: 34px; padding: 30px 40px; font-family: Arial, sans-serif; color: ${C.inchiostro}; }
      .carta-ui .mini, .riga-ui .mini { width: 150px; height: 220px; object-fit: cover; border-radius: 20px; flex: none; }
      .riga-ui .mini { width: 110px; height: 160px; }
      .ui-testo { display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .ui-testo b { font-size: 44px; } .ui-testo span { font-size: 32px; color: #666; font-weight: 700; } .ui-testo em { font-style: normal; font-size: 46px; font-weight: 700; }
      .riga-ui .ui-testo b { font-size: 36px; } .riga-ui .ui-testo span { font-size: 28px; }
      .ui-prezzo { text-align: right; font-size: 38px; font-weight: 700; display: flex; flex-direction: column; gap: 8px; }
      .ui-prezzo small { font-size: 28px; color: #666; }
      .ui-titolo { position: absolute; left: 90px; top: 170px; font-family: Arial, sans-serif; font-weight: 700; font-size: 66px; color: ${C.inchiostro}; }
      .ui-sopra { position: absolute; left: 40px; top: -46px; font-size: 28px; color: ${C.pill}; font-family: 'Archivo Black', sans-serif; letter-spacing: 0.06em; }
      .consiglio { border: 4px solid ${C.accento}; }
      .bottone { position: absolute; left: 240px; width: 600px; padding: 30px 0; border-radius: 60px; background: ${C.inchiostro}; color: #fff; text-align: center; font-family: Arial, sans-serif; font-weight: 700; font-size: 44px; }
      .bottone.ok { background: #2f9e5a; opacity: 0; }
      .bottone.piccolo { position: static; width: 220px; padding: 20px 0; font-size: 34px; flex: none; }
      .cestino { position: absolute; left: 640px; top: 1010px; padding: 18px 30px; border-radius: 40px; background: ${C.inchiostro}; color: #fff; font-size: 34px; letter-spacing: 0.06em; }
      .cestino b { display: inline-block; margin-left: 12px; padding: 2px 16px; border-radius: 30px; background: ${C.accento}; }
      .custodia { width: 110px; height: 160px; border-radius: 26px; background: linear-gradient(140deg, #7a2a38, ${C.borgogna}); position: relative; flex: none; }
      .custodia i { position: absolute; left: 12px; top: 12px; width: 52px; height: 52px; border-radius: 16px; background: ${C.carta}; }
      .totale-ui { position: absolute; left: 90px; top: 900px; width: 900px; padding: 34px 40px; border-radius: 34px; background: ${C.inchiostro}; color: #fff; font-family: Arial, sans-serif; display: flex; flex-direction: column; gap: 10px; }
      .totale-ui span { font-size: 30px; color: #bbb; font-weight: 700; } .totale-ui b { font-size: 70px; font-family: 'Archivo Black', sans-serif; } .totale-ui b i { font-style: normal; }
      .incl { align-self: flex-start; padding: 8px 22px; border-radius: 14px; background: ${C.accento}; color: ${C.nero}; font-size: 40px; font-weight: 700; }
      .totale-ui small { font-size: 28px; color: #bbb; font-weight: 700; }
      /* prezzi sui due telefoni */
      .prezzo-tel { position: absolute; top: 100px; width: 440px; text-align: center; color: ${C.inchiostro}; }
      .prezzo-tel span { display: block; font-size: 32px; color: ${C.pill}; letter-spacing: 0.05em; } .prezzo-tel b { font-size: 96px; font-weight: 400; }
      .piu { position: absolute; left: 0; top: 300px; width: ${W}px; text-align: center; font-size: 110px; color: ${C.accento}; }
      /* il prezzo diviso in 24 rate */
      .grande-c { position: absolute; left: 0; top: 620px; width: ${W}px; text-align: center; font-size: 220px; }
      .tessere { position: absolute; left: 110px; top: 460px; width: 860px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; }
      .tessere i { display: block; padding: 18px 0; border-radius: 14px; background: ${C.inchiostro}; color: ${C.avorio}; font-style: normal; font-size: 30px; text-align: center; }
      .rata-c { position: absolute; left: 0; top: 960px; width: ${W}px; text-align: center; font-size: 168px; }
      .rata-e { position: absolute; left: 0; top: 1170px; width: ${W}px; text-align: center; }
      .pp-alto { position: absolute; left: 0; top: 520px; width: ${W}px; text-align: center; font-size: 170px; }
      .pp-basso { position: absolute; left: 0; top: 860px; width: ${W}px; text-align: center; font-size: 250px; }
      /* TAN a confronto */
      .tan-carta { position: absolute; left: 140px; width: 800px; padding: 40px 0; border-radius: 34px; background: #fff; text-align: center; box-shadow: 0 24px 60px rgba(20,20,20,0.12); color: ${C.inchiostro}; }
      .tan-carta span { display: block; font-size: 40px; color: ${C.grigio}; letter-spacing: 0.06em; } .tan-carta b { font-size: 130px; font-weight: 400; }
      .tan-carta.accento { background: ${C.accento}; color: ${C.nero}; } .tan-carta.accento span { color: rgba(11,11,14,0.65); }
      /* le righe piccole sul nero */
      .citazione { position: absolute; left: 110px; top: 640px; width: 860px; font-family: Georgia, 'Times New Roman', serif; font-size: 50px; line-height: 1.45; color: ${C.avorio}; }
      .citazione span { display: inline-block; padding: 0 10px; border-radius: 10px; transform-origin: 50% 60%; }
      .lente { position: absolute; left: 0; top: 0; width: 320px; height: 320px; }
      .sl-titolo { position: absolute; left: 0; top: 420px; width: ${W}px; text-align: center; font-size: 130px; color: ${C.avorio}; }
      .sl-riga { position: absolute; left: 0; width: ${W}px; text-align: center; font-size: 66px; color: ${C.avorio}; }
      #sl1 { top: 640px; } #sl2 { top: 770px; font-size: 54px; } #sl3 { top: 900px; }
      .inf { font-family: Arial, sans-serif; font-size: 1.2em; }
      .cr-e { position: absolute; left: 110px; top: 560px; }
      .barra-cr { position: absolute; left: 110px; top: 620px; width: 860px; height: 110px; border-radius: 24px; background: rgba(245,239,230,0.12); overflow: hidden; }
      .barra-cr i { display: block; width: 100%; height: 100%; background: ${C.avorio}; transform-origin: 0% 50%; }
      .cr-num { position: absolute; left: 110px; top: 760px; font-size: 110px; color: ${C.avorio}; }
      .cr-chip { position: absolute; top: 780px; padding: 16px 26px; border-radius: 40px; background: ${C.accento}; color: ${C.nero}; font-size: 36px; }
      .cr-chip.prossimo { left: 410px; top: 1060px; }
      .cr-nota { position: absolute; left: 0; top: 960px; width: ${W}px; text-align: center; font-size: 40px; color: ${C.grigio}; }
      .timbro { position: absolute; left: 200px; top: 780px; width: 680px; padding: 26px 0 22px; border: 12px solid ${C.accento}; border-radius: 20px; color: ${C.accento}; font-size: 56px; text-align: center; line-height: 1.1; letter-spacing: 0.05em; }
      .timbro b { font-size: 88px; font-weight: 400; }
      .linea-e { position: absolute; left: 120px; font-size: 44px; color: ${C.grigio}; }
      .linea-fine { position: absolute; font-size: 38px; }
      .stop { position: absolute; width: 16px; height: 90px; border-radius: 8px; background: ${C.grigio}; }
      ${CSS_PAGINE(C, W)}
      .cap { position: absolute; left: 70px; top: 1390px; width: 940px; height: 190px; line-height: 1.12; overflow: visible; }
      .ci { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; text-align: center; row-gap: 6px; }
      .cw { position: relative; display: inline-block; margin: 0 0.13em; transform-origin: 50% 80%; isolation: isolate; }
      .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.02em; bottom: -0.02em; border-radius: 0.2em; background: ${C.pill}; transform-origin: 0% 50%; z-index: -1; }
      .tx { position: relative; display: inline-block; text-shadow: 0 3px 0 rgba(0,0,0,0.35), 0 10px 26px rgba(0,0,0,0.55); }
      #scrim { position: absolute; left: 0; top: 1240px; width: ${W}px; height: 680px; pointer-events: none; background: linear-gradient(to bottom, rgba(5,5,7,0) 0%, rgba(5,5,7,0.62) 38%, rgba(5,5,7,0.8) 100%); }
      .cap[data-chiaro] .tx { text-shadow: none; }
      #vignetta { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%); }
      #grana { position: absolute; inset: -60px; pointer-events: none; opacity: 0.08; mix-blend-mode: overlay;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="${W}" data-height="${H}" data-fps="${FPS}">
${media.join('\n')}
      <div id="scrim" class="clip" data-start="0" data-duration="${DUR}" data-track-index="11" data-timeline-label="fondo delle caption"></div>
${grafiche.join('\n')}
${capHTML.join('\n')}
      <div id="vignetta" class="clip" data-start="0" data-duration="${DUR}" data-track-index="60" data-timeline-label="vignetta"></div>
      <div id="grana" class="clip" data-start="0" data-duration="${DUR}" data-track-index="61" data-timeline-label="grana"></div>
${audioHTML.join('\n')}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      for (let k = 0; k < ${Math.round(DUR * 12)}; k++) tl.set('#grana', {x: ((k * 37) % 60) - 30, y: ((k * 53) % 60) - 30}, k / 12);
      ${regia.join('\n      ')}
      tl.to({}, {duration: ${DUR}}, 0);
      window.__timelines = window.__timelines || {};
      window.__timelines['main'] = tl;
    </script>
  </body>
</html>`;
fs.writeFileSync(path.join(DIR, 'index.html'), index);
fs.writeFileSync(path.join(DIR, 'dati/descrizione-fonti.md'), ['# Fonti da mettere nella descrizione del post', '', ...FONTI.map((f) => '- ' + f), '', '## Musica', '', ...CREDITI_MUSICA.map((f) => '- ' + f), '',
  '## Modelli 3D', '', '- "iPhone 17 Pro Max" by MajdyModels (sketchfab.com/MG990), CC BY 4.0 — https://sketchfab.com/3d-models/iphone-17-pro-max-87fc1df741384124a8ce0226d2b2058d', '- "Apple iPhone 18 Pro Max Burgundy 2026" by extraakash (sketchfab.com/AakashMansukhani), licenza Sketchfab Standard', '',
  '## Marchi', '', '- Apple e iPhone sono marchi di Apple Inc.; Findomestic e Smart Line sono marchi di Findomestic Banca. Sono nominati solo per identificare i prodotti di cui parla il video: nessuna affiliazione o sponsorizzazione. Le pagine dell’Apple Store mostrate nel video sono schermate reali del sito (versione da telefono), catturate il 02/12/2026 durante la simulazione d’acquisto, citate come documentazione dei prezzi e delle condizioni.', '',
  '## Effetti', '', '- Effetti sonori: pacchetto di William e CC0 (Kenney, Juhani Junkala).', ''].join('\n'));
console.log(`ok: ${DUR} s, ${CAP.length} caption, ${media.length} media, ${grafiche.length} grafiche; voce fino a ${FINE_VOCE} s`);
