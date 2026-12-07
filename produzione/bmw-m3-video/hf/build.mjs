// Reel «BMW M3 a rate» (60 s circa, 1080×1920, 30 fps). Anteprima MUTA: i tempi delle parole sono stimati dalla
// velocità dei reel di Ariele (circa 212 parole al minuto), finché non c'è la voce di William.
// Tracce separate (regola di William): riprese Blender, caption, numeri, titoli, overlay. Uso: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
// fotogrammi di strumenti/blender/reel_bmw_clip.py; riprese-bianco = solo il modellino (PNG con alfa), composto sul fondo carta
const RIPRESE = path.resolve(DIR, process.env.RIPRESE || '../riprese-bianco');
const W = 1080, H = 1920, FPS = 30;
const f3 = (x) => Math.round(x * 1000) / 1000;
const C = {avorio: '#f5efe6', arancio: '#ff7a2f', pill: '#e8590c', nero: '#0b0b0e', grigio: '#9a968f', carta: '#f4f1ec', inchiostro: '#141414', giallo: '#f2c230'};

// ---------------------------------------------------------------- riprese: PNG → MP4 (+ ultimo fotogramma)
const DUR_CLIP = {};
for (const nome of fs.readdirSync(RIPRESE).filter((n) => fs.statSync(path.join(RIPRESE, n)).isDirectory())) {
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

// ---------------------------------------------------------------- caption e tempi stimati
const PAROLA = 0.235, PAUSA = {'.': 0.14, '?': 0.16, ':': 0.1, ',': 0.05};
const righe = fs.readFileSync(path.join(DIR, 'dati/frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
let t = 0.15;
const CAP = righe.map((r, gi) => {
  const words = r.trim().split(/\s+/).map((tok) => {
    const k = tok.startsWith('*'), m = /\{(\d+)\}/.exec(tok), peso = m ? +m[1] : 1;
    const testo = tok.replace(/^\*/, '').replace(/\{\d+\}/, '');
    const start = t; t += PAROLA * peso; const end = t;
    t += PAUSA[testo.at(-1)] || 0;
    return {t: testo, k, start: f3(start), end: f3(end)};
  });
  return {id: 'c' + gi, testo: words.map((w) => w.t).join(' '), words, start: words[0].start};
});
// ogni caption resta fino all'inizio della successiva (niente buchi), compare 0,12 s prima, almeno 1 s a schermo
if (!fs.existsSync(path.resolve(DIR, '../voce/parole-fw.json'))) CAP.forEach((g, i) => {
  g.start = f3(Math.max(0, g.start - 0.12));
  if (i > 0 && g.start - CAP[i - 1].start < 1) {   // la precedente era troppo breve: si sposta tutto in avanti
    const sposta = 1 - (g.start - CAP[i - 1].start);
    for (const h of CAP.slice(i)) { h.start = f3(h.start + sposta); h.words.forEach((w) => { w.start = f3(w.start + sposta); w.end = f3(w.end + sposta); }); }
  }
});
// ---- con la voce montata: tempi veri di ogni parola (voce/parole-fw.json, faster-whisper), abbinati alle caption
const VOCE = path.resolve(DIR, '../voce/voce-montata.wav'), PAROLE = path.resolve(DIR, '../voce/parole-fw.json');
const CON_VOCE = fs.existsSync(VOCE) && fs.existsSync(PAROLE);
if (CON_VOCE) {
  const NUM = {zero: '0', cento: '100', tre: '3', sei: '6', quattro: '4', cinque: '5', otto: '8', dieci: '10', km: 'chilometri'};
  const norma = (s) => { const n = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); return NUM[n] ?? n; };
  const grezze = JSON.parse(fs.readFileSync(PAROLE, 'utf8')).transcription.map((s) => ({t: s.text.trim(), a: s.offsets.from / 1000, b: s.offsets.to / 1000}));
  const voce = [];   // «120» + «.000», «c» + «'è», «40» + «%» diventano una parola
  for (const w of grezze) { if (voce.length && /^[.'%,]/.test(w.t)) { voce.at(-1).t += w.t; voce.at(-1).b = w.b; } else voce.push({...w}); }
  const capW = CAP.flatMap((g) => g.words);
  // allineamento per programmazione dinamica (come difflib): parole uguali dopo la normalizzazione
  const A = capW.map((w) => norma(w.t)), B = voce.map((w) => norma(w.t));
  const L = Array.from({length: A.length + 1}, () => new Int16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const abb = new Array(A.length).fill(-1);
  for (let i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) { abb[i++] = j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const nonAbb = capW.filter((_, i) => abb[i] < 0).map((w) => w.t);
  capW.forEach((w, i) => { if (abb[i] >= 0) { w.start = f3(voce[abb[i]].a); w.end = f3(voce[abb[i]].b); } else w.start = null; });
  // parole non abbinate (es. «lasci» detto «lascia»): tempo interpolato fra le vicine
  capW.forEach((w, i) => {
    if (w.start !== null) return;
    let p = i - 1; while (p >= 0 && capW[p].start === null) p--;
    let n = i + 1; while (n < capW.length && capW[n].start === null) n++;
    const a = p >= 0 ? capW[p].end : 0, b = n < capW.length ? capW[n].start : a + 0.3;
    const k = (i - p) / (n - p); w.start = f3(a + (b - a) * k * 0.98); w.end = f3(Math.min(b, w.start + 0.25));
  });
  console.log(`voce: ${voce.length} parole, ${capW.length - nonAbb.length}/${capW.length} parole delle caption abbinate${nonAbb.length ? ' (interpolate: ' + nonAbb.join(', ') + ')' : ''}`);
  // ogni caption compare 0,12 s prima della prima parola (fino a 0,5 s se la precedente ha tempo in più)
  CAP.forEach((g, i) => {
    const prima = g.words[0].start, ultimaPrec = i > 0 ? CAP[i - 1].words.at(-1).end : 0;
    g.start = f3(Math.max(0, i > 0 ? Math.max(ultimaPrec + 0.08, prima - 0.5) : 0, prima - 0.5));
    g.start = f3(Math.min(g.start, Math.max(0, prima - 0.12)));
  });
}
const FINE_VOCE = CAP.at(-1).words.at(-1).end;
const DUR = f3(FINE_VOCE + (CON_VOCE ? 1.4 : 1.6));
CAP.forEach((g, i) => { g.end = i + 1 < CAP.length ? CAP[i + 1].start : f3(DUR - 0.3); });
const T = (i) => CAP[i].start;                    // inizio della caption i
let SCURI = [];   // intervalli su fondo nero (definiti più sotto); altrove il fondo è bianco
const suScuro = (t) => SCURI.some(([a, b]) => t >= a - 0.01 && t < b);
const testoSu = (t) => (suScuro(t) ? C.avorio : C.inchiostro);
const TW = (i, j) => CAP[i].words[j].start;       // istante della parola j della caption i
fs.writeFileSync(path.join(DIR, 'dati/caption-stimate.json'), JSON.stringify(CAP, null, 1));

// ---------------------------------------------------------------- montaggio delle riprese (un clip per traccia)
// [caption da cui parte, ripresa]; la ripresa dura fino alla successiva, poi tiene l'ultimo fotogramma
// null = tratto senza riprese: lì il parlato è animato come fa Ariele (parole al centro, diagrammi che si disegnano)
// {dissolvenza: d} = la ripresa entra in dissolvenza morbida di d secondi, centrata sul suo inizio (William, 30/11)
const MONTAGGIO = [[0, 's3_orbita'], [1, 'm3_orbita', {dissolvenza: 0.5}], [3, 'm3_basso'], [4, null], [8, 'm3_cofano'], [11, 'm3_ruota'], [12, 'm3_fianco'],
  [14, null], [17, 'm3_retro'], [19, null], [22, 'm3_specchietto'], [24, 'm3_diffusore'], [26, null], [31, 'm3_allontana'], [35, 'm3_finale']];
const media = [], regia = [];
let traccia = 1;
MONTAGGIO.forEach(([ci, nome, opz = {}], k) => {
  const dis = opz.dissolvenza || 0, coda = (MONTAGGIO[k + 1]?.[2]?.dissolvenza || 0) / 2;
  const a = T(ci) - dis / 2, b = (k + 1 < MONTAGGIO.length ? T(MONTAGGIO[k + 1][0]) : DUR) + coda;   // la clip uscente resta sotto la dissolvenza
  if (!nome) return;                                // tratto nero (la rata)
  const d = DUR_CLIP[nome];
  if (!d) { if (process.env.SENZA_RIPRESE) { console.warn('manca la ripresa', nome); return; } throw new Error(`manca la ripresa ${nome} in ${RIPRESE}`); }
  const id = `v${k}-${nome}`, dv = f3(Math.min(d, b - a));
  media.push(`      <video id="${id}" class="clip media" src="assets/riprese/${nome}.mp4" muted playsinline data-start="${f3(a)}" data-duration="${dv}" data-track-index="${traccia++}" data-timeline-label="${nome}"></video>`);
  if (dis) regia.push(`tl.fromTo('#${id}', {opacity: 0, scale: 1.03, filter: 'blur(8px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: ${dis}, ease: 'power2.inOut'}, ${f3(a)});`);   // dissolvenza morbida
  else regia.push(`tl.fromTo('#${id}', {scale: 1.07}, {scale: 1, duration: 0.45, ease: 'power3.out'}, ${f3(a)});`);   // arrivo con spinta
  if (b - a - dv > 0.02) {
    media.push(`      <img id="${id}-fine" class="clip media" src="assets/riprese/${nome}-fine.png" data-start="${f3(a + dv)}" data-duration="${f3(b - a - dv)}" data-track-index="${traccia++}" data-timeline-label="${nome}: ultimo fotogramma">`);
    regia.push(`tl.fromTo('#${id}-fine', {scale: 1}, {scale: 1.05, duration: ${f3(b - a - dv)}, ease: 'none'}, ${f3(a + dv)});`);   // la camera non si ferma mai
  }
});

// ---------------------------------------------------------------- grafiche (ognuna su una propria traccia)
const grafiche = [];
let tg = 20;
const G = (id, a, b, html, cls = '', stile = '') => { grafiche.push(`      <div id="${id}" class="clip g ${cls}" data-start="${f3(a)}" data-duration="${f3(b - a)}" data-track-index="${tg++}" data-timeline-label="${id}"${stile ? ` style="${stile}"` : ''}>${html}</div>`); };
const entra = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, y: 60, scale: 0.9}, {opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)'}, ${f3(a)});`);
const esce = (sel, b) => regia.push(`tl.to('${sel}', {opacity: 0, y: -40, duration: 0.2, ease: 'power2.in'}, ${f3(b - 0.22)});`);
// capitoli neri e primi piani in cui la carrozzeria riempie lo schermo (cofano, ruota, specchietto): testo chiaro
SCURI = [[T(5), T(8)], [T(8), T(12)], [T(19), T(22)], [T(22), T(24)], [T(26), T(31)]];   // il diffusore (da T(24)) è un campo largo sul bianco
const fmt = (v, dec) => v.toLocaleString('it-IT', {minimumFractionDigits: dec, maximumFractionDigits: dec});
// numero che conta (stato ricalcolato a ogni seek: onUpdate scrive il testo dal valore interpolato)
const NUMERO = (id, a, b, {da = 0, a: fino, dec = 0, prima = '', dopo = '', etichetta = '', nota = '', top = 300, size = 180}) => {
  G(id, a, b, `<div class="etichetta">${etichetta}</div><div class="numero${suScuro(a) ? '' : ' chiaro'}" style="font-size:${size}px;color:${testoSu(a)}"><span class="pre">${prima}</span><span id="${id}-n">${fmt(da, dec)}</span><span class="suf">${dopo}</span></div>${nota ? `<div class="nota">${nota}</div>` : ''}`, 'blocco');
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  entra('#' + id, a);
  regia.push(`(() => { const o = {v: ${da}}, el = document.getElementById('${id}-n'); tl.to(o, {v: ${fino}, duration: 1.0, ease: 'power2.out', onUpdate: () => { el.textContent = o.v.toLocaleString('it-IT', {minimumFractionDigits: ${dec}, maximumFractionDigits: ${dec}}); }}, ${f3(a + 0.1)}); })();`);
  esce('#' + id, b);
};
const TITOLO = (id, a, b, testo, {colore = null, top = 640, size = 150, scossa = false} = {}) => {
  colore ??= testoSu(a);
  G(id, a, b, `<div class="titolo" style="color:${colore};font-size:${size}px">${testo}</div>`, 'blocco');
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id}', {opacity: 0, scale: 1.35, filter: 'blur(10px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}, ${f3(a)});`);
  if (scossa) [0, 1, 2, 3].forEach((k) => regia.push(`tl.to('#${id}', {x: ${k % 2 ? 9 : -9}, duration: 0.033, ease: 'none'}, ${f3(a + 0.35 + k * 0.033)});`)), regia.push(`tl.to('#${id}', {x: 0, duration: 0.05}, ${f3(a + 0.49)});`);
  esce('#' + id, b);
};
const ETICHETTA = (id, a, b, testo, top = 250) => {
  G(id, a, b, `<span class="tag">${testo}</span>`, 'blocco');
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id} .tag', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'power3.out'}, ${f3(a)});`);
  esce('#' + id, b);
};
// le fonti vanno nella descrizione del video, non a schermo (William, 30/11): si raccolgono in dati/descrizione-fonti.md
const FONTI = [];
const FONTE = (id, a, b, testo) => { if (!FONTI.includes(testo)) FONTI.push(testo); };
// ---- parlato animato come Ariele (riferimento: reel IKEA, telegram-emoji-dl/output/studio-ariele/montaggio-e-motion.md)
const SFONDO = (id, a, b, colore, griglia = false) => G(id, a, b, '', 'fondo' + (griglia ? ' griglia-f' : ''), `background-color:${colore}`);
const LUNG = (pt) => Math.ceil(pt.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pt[i][0], p[1] - pt[i][1]), 0));
const PERCORSO = (pt) => 'M ' + pt.map((p) => p.join(' ')).join(' L ');
const DISEGNA = (sel, a, d) => regia.push(`tl.fromTo('${sel}', {strokeDashoffset: (i, el) => +el.getAttribute('stroke-dasharray')}, {strokeDashoffset: 0, duration: ${f3(d)}, ease: 'power2.inOut'}, ${f3(a)});`);
const POP = (sel, a, scossa = false) => {
  regia.push(`tl.fromTo('${sel}', {opacity: 0, scale: 0.6}, {opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.2)'}, ${f3(a)});`);
  if (scossa) regia.push(`tl.to('${sel}', {keyframes: [{x: -8, duration: 0.033}, {x: 8, duration: 0.033}, {x: -5, duration: 0.033}, {x: 0, duration: 0.04}]}, ${f3(a + 0.3)});`);
};
// emoji animata di Telegram (Lottie locale, assets/emoji/<nome>.js); il seek lo fa l'adattatore Lottie di HyperFrames.
const LOTTIE = [];
const EMOJI = (id, nome, a, b, {x, y, size, fr = 0}) => {
  G(id, a, b, `<div id="${id}-l" class="lot"></div>`, 'emo', `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`);
  LOTTIE.push(nome);
  regia.push(`emoji('${id}-l', '${nome}'${fr ? ', ' + fr : ''});`);
};
// una parola alla volta al centro, nell'istante in cui viene detta; le parole chiave più grandi e colorate.
// In questi tratti la parola al centro fa da caption: la caption in basso non c'è (KINETICI).
const KINETICI = new Set();
const KINETICO = (gi, colore, accento, tieniUltima = false) => {
  KINETICI.add(gi);
  const g = CAP[gi];
  G('k' + gi, g.start, g.end, g.words.map((w, j) => {
    const base = w.k ? 190 : 128, size = Math.round(Math.min(base, 900 / (w.t.length * 0.74)));
    return `<div id="k${gi}_${j}" class="kparola" style="color:${w.k ? accento : colore};font-size:${size}px">${w.t}</div>`;
  }).join(''), 'pieno-trasp');
  g.words.forEach((w, j) => {
    const a = Math.max(g.start, w.start - 0.03), b = j + 1 < g.words.length ? g.words[j + 1].start - 0.03 : g.end;
    regia.push(`tl.fromTo('#k${gi}_${j}', {opacity: 0, scale: ${w.k ? 0.7 : 0.86}}, {opacity: 1, scale: 1, duration: ${w.k ? 0.12 : 0.06}, ease: '${w.k ? 'back.out(3)' : 'power3.out'}'}, ${f3(a)});`);
    if (j + 1 < g.words.length || !tieniUltima) regia.push(`tl.set('#k${gi}_${j}', {opacity: 0}, ${f3(b)});`);
  });
};

// gancio
ETICHETTA('tag-s3', TW(0, 3), T(1), 'BMW SERIE 3 · 320i');
ETICHETTA('tag-m3', TW(1, 4), T(2), 'BMW M3 COMPETITION');
// «sembrano quasi uguali»: le due auto una sopra l'altra
G('confronto', T(2), T(3), `<div class="meta su"><img src="assets/riprese/s3_orbita-fine.png"><span class="tag piccolo">SERIE 3</span></div><div class="meta giu"><img src="assets/riprese/m3_orbita-fine.png"><span class="tag piccolo">M3</span></div>`, 'pieno');
regia.push(`tl.fromTo('#confronto .su', {xPercent: -100}, {xPercent: 0, duration: 0.4, ease: 'power3.out'}, ${f3(T(2))});`,
  `tl.fromTo('#confronto .giu', {xPercent: 100}, {xPercent: 0, duration: 0.4, ease: 'power3.out'}, ${f3(T(2) + 0.06)});`,
  `tl.fromTo('#confronto img', {scale: 1.0}, {scale: 1.08, duration: ${f3(T(3) - T(2))}, ease: 'none'}, ${f3(T(2))});`);
NUMERO('prezzo', TW(3, 3) - 0.15, T(4), {a: 120000, dopo: ' €', etichetta: 'PREZZO DI LISTINO, CIRCA', top: 330, size: 160});
FONTE('f-prezzo', TW(3, 3), T(4), 'listino BMW Italia (M3 Competition M xDrive)');
// «E c'è chi la compra / anche se non può permettersela»: una parola alla volta, bianco poi nero (inversione)
SFONDO('f-bianco1', T(4), T(5), C.carta); SFONDO('f-nero1', T(5), T(6), C.nero);
KINETICO(4, C.inchiostro, C.pill); KINETICO(5, C.avorio, C.arancio);
// «Il motivo? Un colpo di genio di BMW. E una trappola»: i due punti promessi, uniti dalla linea a gradini (IKEA «1 2 3»).
// Scena della v0.8 (William, 30/11: la versione con ragnatela non gli è piaciuta) + 💡 sotto GENIO e il logo BMW su «BMW».
SFONDO('f-passi', T(6), T(8), C.nero, true);
const PL = [[330, 690], [560, 690], [560, 1010], [700, 1010]];
G('passi', T(6), T(8), `<svg class="svg" viewBox="0 0 ${W} ${H}"><path id="passi-l" d="${PERCORSO(PL)}" fill="none" stroke="${C.giallo}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${LUNG(PL)}"/></svg>` +
  `<div id="p1" class="passo" style="left:150px;top:560px"><b>1</b><span>GENIO</span></div><div id="p2" class="passo" style="left:690px;top:880px"><b style="color:${C.arancio}">2</b><span style="color:${C.arancio}">TRAPPOLA</span></div>`, 'pieno-trasp');
POP('#p1', TW(6, 5) - 0.06); DISEGNA('#passi-l', TW(7, 0), TW(7, 2) - TW(7, 0)); POP('#p2', TW(7, 2) - 0.04, true);
// 💡 sotto GENIO, insieme al punto 1 (fr 1,4: l'adattatore usa il tempo del video e la 💡 resta sui fotogrammi accesi)
EMOJI('e-idea', 'idea', TW(6, 5) - 0.02, T(8), {x: 255, y: 905, size: 210, fr: 1.4});
POP('#e-idea', TW(6, 5) - 0.02);
// logo BMW su «BMW», in alto al centro: solo per identificare la casa, mosso come blocco
G('logo-bmw', TW(6, 7) - 0.06, T(8), `<div class="disco"><img src="assets/bmw.svg" alt="BMW"></div>`, 'logo', `left:${540 - 110}px;top:${330 - 110}px;width:220px;height:220px`);
POP('#logo-bmw', TW(6, 7) - 0.06);
// punto 1
ETICHETTA('cap1', T(8), T(10), '1 · LA SUPERCAR TRAVESTITA');
NUMERO('cavalli', TW(10, 1) - 0.2, T(11), {a: 530, dopo: ' CV', etichetta: 'SEI CILINDRI BITURBO · 650 NM', top: 330});
NUMERO('scatto', TW(11, 5) - 0.2, T(12), {da: 9.9, a: 3.5, dec: 1, dopo: ' s', etichetta: '0-100 KM/H', top: 330});
FONTE('f-scheda', TW(10, 1), T(12), 'scheda tecnica M3 Competition M xDrive (2024)');
TITOLO('t-porte', TW(12, 1) - 0.1, T(14), '4 PORTE<br>5 POSTI', {top: 300, size: 120});
// «BMW ti vende una supercar / con la scusa della macchina di famiglia / così te la giustifichi»: la supercar travestita
SFONDO('f-bianco2', T(14), T(17), C.carta);
KINETICO(14, C.inchiostro, C.pill, true);
G('travestita', T(15), T(17), `<div class="parolone" style="color:${C.pill}">SUPERCAR</div><div id="nastro" class="nastro">macchina di famiglia</div><div id="timbro" class="timbro">GIUSTIFICATA</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#nastro', {xPercent: -160, rotation: -14}, {xPercent: 0, rotation: -6, duration: 0.32, ease: 'back.out(1.4)'}, ${f3(TW(15, 4) - 0.06)});`,
  `tl.fromTo('#timbro', {opacity: 0, scale: 2.4, rotation: 18}, {opacity: 1, scale: 1, rotation: 9, duration: 0.18, ease: 'power4.in'}, ${f3(TW(16, 3) - 0.08)});`,
  `tl.to('#travestita', {keyframes: [{x: -10, duration: 0.03}, {x: 8, duration: 0.03}, {x: 0, duration: 0.04}]}, ${f3(TW(16, 3) + 0.1)});`);
NUMERO('consegne', TW(18, 5) - 0.2, T(19), {a: 206582, etichetta: 'AUTO BMW M CONSEGNATE NEL 2024', top: 330, size: 150});
FONTE('f-consegne', TW(18, 5), T(19), 'BMW M GmbH, vendite 2024');
// punto 2: la rata
G('buio', T(19), T(22), '', 'nero');
TITOLO('t-rata', TW(19, 0), T(20), 'LA PARTE<br>PEGGIORE', {top: 640, size: 120});
TITOLO('t-rata2', TW(20, 1) - 0.08, T(21), 'LA RATA', {colore: C.arancio, top: 760, size: 190, scossa: true});
G('auto10', T(21), T(22), `<div class="etichetta">AUTO COMPRATE A RATE IN ITALIA</div><div class="griglia">${[...Array(10)].map((_, i) => `<i id="a${i}"></i>`).join('')}</div><div class="numero" style="font-size:150px">8 su 10</div>`, 'blocco');
regia.push(`tl.set('#auto10', {top: 420}, ${f3(T(21))});`); entra('#auto10', T(21));
for (let i = 0; i < 8; i++) regia.push(`tl.to('#a${i}', {backgroundColor: '${C.arancio}', scale: 1.08, duration: 0.12, ease: 'power2.out'}, ${f3(T(21) + 0.35 + i * 0.09)});`);
esce('#auto10', T(22)); FONTE('f-8', T(21), T(22), 'Osservatorio Experian-UNRAE 2026');
NUMERO('conc', TW(22, 1) - 0.2, T(24), {a: 4, dopo: ' su 10', etichetta: 'CONCESSIONARI CHE PROPONGONO LA MAXI RATA', top: 330});
NUMERO('quaranta', TW(24, 5) - 0.2, T(25), {a: 40, dopo: '%', etichetta: 'MAXI RATA FINALE, IN MEDIA', top: 330});
FONTE('f-alt', TW(22, 1), T(25), 'inchiesta Altroconsumo sulle auto a rate');
NUMERO('maxirata', TW(25, 6) - 0.2, T(26), {a: 48000, dopo: ' €', etichetta: 'DA PAGARE ALLA SCADENZA', nota: 'esempio: 40% di 120.000 €', top: 330, size: 160});
// «Tutti insieme fra tre o quattro anni / oggi la rata ti sembra fattibile / poi arriva la scadenza»: le rate piccole
// crescono una dopo l'altra, poi la maxi rata spunta enorme; «o la restituisci, o rifinanzi»: il bivio, con il debito
// che torna indietro (lo schema a due percorsi del reel IKEA)
SFONDO('f-rate', T(26), T(31), C.nero, true);
const NB = 36, B0 = 110, BW = 15, BG = 5, BASE = 1150;
G('rate', T(26), T(29), `<div class="etichetta" style="position:absolute;left:${B0}px;top:${BASE + 30}px;text-align:left">${NB} RATE MENSILI</div>` +
  [...Array(NB)].map((_, i) => `<i id="r${i}" class="barra" style="left:${B0 + i * (BW + BG)}px;top:${BASE - 110}px;width:${BW}px;height:110px"></i>`).join('') +
  `<i id="rmaxi" class="barra maxi" style="left:840px;top:${BASE - 760}px;width:130px;height:760px"></i><div id="rmaxi-l" class="numero" style="position:absolute;right:240px;top:${BASE - 760}px;font-size:110px">48.000 €</div>` +
  `<div id="rmaxi-e" class="etichetta" style="position:absolute;right:120px;top:${BASE + 30}px">MAXI RATA</div>`, 'pieno-trasp');
const dr = TW(28, 4) - 0.35 - (T(26) + 0.15);
for (let i = 0; i < NB; i++) regia.push(`tl.fromTo('#r${i}', {scaleY: 0}, {scaleY: 1, duration: 0.14, ease: 'back.out(2)'}, ${f3(T(26) + 0.15 + i * dr / NB)});`);
regia.push(`tl.to('.barra:not(.maxi)', {backgroundColor: '${C.avorio}', duration: 0.12, yoyo: true, repeat: 1}, ${f3(TW(27, 2))});`);
regia.push(`tl.fromTo('#rmaxi', {scaleY: 0}, {scaleY: 1, duration: 0.42, ease: 'back.out(1.3)'}, ${f3(TW(28, 4) - 0.08)});`);
POP('#rmaxi-l', TW(28, 4) + 0.2, true); POP('#rmaxi-e', TW(28, 4) + 0.1);
// bivio
const RA = [[540, 560], [540, 700], [260, 700], [260, 860]], RB = [[540, 700], [820, 700], [820, 860]], RC = [[990, 1010], [1010, 1010], [1010, 500], [650, 500]];
G('bivio', T(29), T(31), `<svg class="svg" viewBox="0 0 ${W} ${H}"><defs><marker id="freccia" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${C.arancio}"/></marker></defs>` +
  `<path id="ba" d="${PERCORSO(RA)}" fill="none" stroke="${C.grigio}" stroke-width="10" stroke-linejoin="round" stroke-dasharray="${LUNG(RA)}"/>` +
  `<path id="bb" d="${PERCORSO(RB)}" fill="none" stroke="${C.arancio}" stroke-width="10" stroke-linejoin="round" stroke-dasharray="${LUNG(RB)}"/>` +
  `<path id="bc" d="${PERCORSO(RC)}" fill="none" stroke="${C.arancio}" stroke-width="8" stroke-dasharray="${LUNG(RC)}" stroke-linejoin="round" marker-end="url(#freccia)"/></svg>` +
  `<div id="bn" class="nodo" style="left:440px;top:470px">SCADENZA</div>` +
  `<div id="bl-a" class="ramo" style="left:90px;top:890px;width:340px;color:${C.grigio}">LA RESTITUISCI</div>` +
  `<div id="bl-b" class="ramo" style="left:650px;top:890px;width:340px;color:${C.arancio}">RIFINANZI</div>` +
  `<div id="bl-c" class="ramo piccolo" style="left:650px;top:960px;width:340px;color:${C.avorio}">+ ALTRI INTERESSI</div>`, 'pieno-trasp');
regia.push(`tl.to('#rate', {opacity: 0.12, duration: 0.25}, ${f3(T(29) - 0.25)});`);
POP('#bn', T(29)); DISEGNA('#ba', TW(29, 1), 0.35); POP('#bl-a', TW(29, 3));
DISEGNA('#bb', TW(30, 0), 0.35); POP('#bl-b', TW(30, 1), true); POP('#bl-c', TW(30, 6)); DISEGNA('#bc', TW(30, 6), 0.6);
TITOLO('t-cappio', TW(31, 6) - 0.1, T(32), 'COL CAPPIO<br>AL COLLO', {colore: C.arancio, top: 420, size: 120, scossa: true});
NUMERO('litri', TW(33, 1) - 0.2, T(35), {a: 10, dopo: ' l', etichetta: 'OGNI 100 KM', top: 330});
TITOLO('t-domanda', T(35), DUR, 'LA PRENDERESTI<br>A RATE?', {top: 520, size: 72});

// scuro sotto le caption e vignettatura solo nei capitoli neri; sul bianco il fondo resta pulito
regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 0}, 0);`);
for (const [a, b] of SCURI) regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 1}, ${f3(a)});`, `tl.set(['#scrim', '#vignetta'], {opacity: 0}, ${f3(b)});`);
// ---------------------------------------------------------------- caption: frase in fantasma, parole che atterrano, evidenziatore
const capHTML = [];
CAP.forEach((g, gi) => {
  if (KINETICI.has(gi)) return;   // la parola al centro fa da caption
  const chiaro = !suScuro(g.start), testo = chiaro ? C.inchiostro : C.avorio;
  const size = g.testo.length <= 20 ? 64 : g.testo.length <= 34 ? 56 : 50;
  capHTML.push(`      <div id="${g.id}" class="clip cap" data-start="${g.start}" data-duration="${f3(g.end - g.start)}" data-track-index="12" data-timeline-label="caption" data-layout-allow-safe-zone style="font-size:${size}px"${chiaro ? ' data-chiaro' : ''}><div class="ci">${g.words.map((w, j) => `<span id="${g.id}w${j}" class="cw"><span id="${g.id}h${j}" class="hl"></span><span id="${g.id}t${j}" class="tx" style="color:${w.k ? C.pill : testo}">${w.t}</span></span>`).join('')}</div></div>`);
  g.words.forEach((w, j) => {
    const Wd = `#${g.id}w${j}`, ws = Math.max(g.start, w.start - 0.04);
    const ultima = j + 1 === g.words.length, we = ultima ? g.end - 0.18 : Math.max(ws + 0.12, g.words[j + 1].start - 0.04);
    regia.push(`tl.set('${Wd}', {opacity: 0.38, y: 16, scale: 0.92, rotationX: -28, transformPerspective: 520}, ${g.start});`,
      `tl.set('#${g.id}h${j}', {scaleX: 0, opacity: 1}, ${g.start});`,
      `tl.to('${Wd}', {opacity: 1, y: 0, scale: ${w.k ? 1.16 : 1}, rotationX: 0, duration: 0.28, ease: '${w.k ? 'back.out(3)' : 'back.out(1.6)'}'}, ${f3(ws)});`,
      `tl.to('#${g.id}h${j}', {scaleX: 1, duration: 0.16, ease: 'power3.out'}, ${f3(ws)});`,
      `tl.to('#${g.id}t${j}', {color: '#ffffff', duration: 0.1, ease: 'none'}, ${f3(ws)});`,
      `tl.to('#${g.id}h${j}', {opacity: 0, scaleX: 1.04, duration: 0.12, ease: 'power2.in'}, ${f3(we)});`,
      `tl.to('#${g.id}t${j}', {color: '${w.k ? (chiaro ? C.pill : C.arancio) : testo}', duration: 0.1, ease: 'none'}, ${f3(we + 0.06)});`);
    if (w.k) regia.push(`tl.to('${Wd}', {scale: 1, duration: 0.22, ease: 'power2.out'}, ${f3(ws + 0.28)});`);
    if (g.end < DUR - 0.35) regia.push(`tl.to('${Wd}', {opacity: 0, y: -22, filter: 'blur(4px)', duration: 0.16, ease: 'power2.in'}, ${f3(g.end - 0.18 + j * 0.02)});`);
  });
});

// ---------------------------------------------------------------- audio: voce, musica per capitolo, un clip per effetto
// Tracce separate (regola di William): voce 70, musica 71-73, effetti dalla 74 in su (una corsia per sovrapposizione).
// Musica (William, 30/11): energica, tesa e minimale secondo i punti dello script. Kevin MacLeod (incompetech.com),
// CC BY 4.0: crediti in dati/descrizione-fonti.md. I tratti si tagliano e si normalizzano qui con FFmpeg.
const audioHTML = [];
const CREDITI_MUSICA = [];
if (CON_VOCE) {
  const MUS = path.resolve(DIR, '../audio/musica'), AUD = path.join(DIR, 'assets/audio');
  const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  // voce: copia del file montato (mono 48 kHz); il volume si regola con data-volume dopo la misura del mix
  fs.copyFileSync(VOCE, path.join(AUD, 'voce.wav'));
  const VOCE_VOL = +(process.env.VOCE_VOL || 0.95);   // misurato 30/11: con 1 il mix fa -13,9 LUFS e -1,0 dBTP
  audioHTML.push(`      <audio id="voce" class="clip" src="assets/audio/voce.wav" data-start="0" data-duration="${f3(FINE_VOCE + 0.3)}" data-track-index="70" data-volume="${VOCE_VOL}" data-timeline-label="voce di William"></audio>`);
  // [nome, file, inizio nel brano, inizio nel video, fine nel video, LUFS del tratto, fade-in, fade-out, titolo]
  const tDrop = TW(14, 5);                         // il drop di «Volatile Reaction» (29,884 s) cade su «supercar»
  const TRATTI = [
    ['energica', 'Volatile-Reaction.mp3', f3(29.884 - tDrop), 0, T(19), -29, 0.05, 0.12, 'Volatile Reaction'],
    ['tesa', 'Dark-Fog.mp3', 0, T(19) + 0.9, T(31) + 0.6, -30, 0.6, 1.0, 'Dark Fog'],
    ['minimale', 'Lightless-Dawn.mp3', 8, T(31) - 0.4, DUR, -31, 1.0, 1.2, 'Lightless Dawn'],
  ];
  TRATTI.forEach(([nome, file, da, a, b, lufs, fi, fo, titolo], k) => {
    const out = path.join(AUD, `musica-${nome}.wav`), d = f3(b - a);
    ff(['-ss', String(da), '-t', String(d), '-i', path.join(MUS, file), '-af',
      `loudnorm=I=${lufs}:TP=-3:LRA=11,afade=t=in:d=${fi},afade=t=out:st=${f3(d - fo)}:d=${fo}`, '-ar', '48000', '-ac', '2', out]);
    audioHTML.push(`      <audio id="musica-${nome}" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(a)}" data-duration="${d}" data-track-index="${71 + k}" data-volume="1" data-timeline-label="musica ${nome}: ${titolo}"></audio>`);
    CREDITI_MUSICA.push(`"${titolo}" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/`);
  });
  // effetti: [suono, istante, livello, durata massima, nota]; livello = picco del clip in dBFS
  const LIV = {accento: -9, normale: -14, tenue: -20};
  const SFXL = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/sfx.json'), 'utf8'));
  const EFF = [
    ['hud01', TW(0, 3), 'tenue', 0.8, 'etichetta Serie 3'], ['lowfly', T(1) - 0.3, 'tenue', 0.9, 'dissolvenza sulla M3'],
    ['hud01', TW(1, 4), 'tenue', 0.8, 'etichetta M3'], ['sharpswoosh', T(2) - 0.05, 'normale', null, 'le due auto si affiancano'],
    // prezzo: solo un contatore (William, 30/11: niente monete). Il numero parte a TW(3,3) - 0,05 e conta per 1 s con power2.out:
    // 24 tick, uno ogni 5.000 € (p = 1 - √(1 - k/24)), quindi fitti all'inizio e sempre più radi, come un contatore che rallenta
    ...[...Array(24)].map((_, i) => [['tick001', 'tick002', 'tick004'][i % 3], TW(3, 3) - 0.05 + (1 - Math.sqrt(1 - (i + 1) / 24)), 'normale', null, `prezzo: ${(i + 1) * 5}.000`]),
    ['whip', T(4) - 0.05, 'tenue', null, 'stacco sul bianco'],
    ['switch16', T(5) - 0.02, 'normale', null, 'inversione sul nero'], ['popup', TW(6, 5) - 0.06, 'normale', null, '1 · genio'],
    ['hud01', TW(6, 7) - 0.06, 'tenue', 0.8, 'logo BMW'], ['sharpswoosh', TW(7, 0), 'tenue', null, 'la linea a gradini'], ['glass002', TW(7, 2) - 0.04, 'normale', null, '2 · trappola'],
    ['whoosh03', T(8) - 0.15, 'tenue', 0.8, 'taglio sul cofano'], ['hud01', T(8) + 0.05, 'tenue', 0.8, 'etichetta del capitolo'],
    ['ticchettio', TW(10, 1) - 0.15, 'tenue', 1.0, '530 cavalli'], ['whip', T(11) - 0.05, 'tenue', null, 'taglio sulla ruota'],
    ['ticchettio', TW(11, 5) - 0.15, 'tenue', 1.0, '0-100 in 3,5 s'], ['whoosh03', T(12) - 0.15, 'tenue', 0.8, 'taglio sulla fiancata'],
    ['popup', TW(12, 1) - 0.1, 'tenue', null, '4 porte 5 posti'], ['switch16', T(14) - 0.02, 'tenue', null, 'stacco sul bianco'],
    ['whip', TW(15, 4) - 0.06, 'normale', null, 'il nastro «macchina di famiglia»'], ['switch16', TW(16, 3) - 0.08, 'accento', null, 'timbro GIUSTIFICATA'],
    ['whoosh03', T(17) - 0.15, 'tenue', 0.8, 'taglio sul retro'], ['ticchettio', TW(18, 5) - 0.15, 'tenue', 1.0, '206.582 consegne'],
    ['subdrop02', T(19), 'accento', 2.4, 'stacco al nero: la parte peggiore'], ['rumble', TW(20, 1) - 0.05, 'normale', 1.6, 'LA RATA'],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['sel003', T(21) + 0.35 + i * 0.09, 'tenue', null, `auto a rate ${i + 1}`]),
    ['whoosh03', T(22) - 0.15, 'tenue', 0.8, 'taglio sullo specchietto'], ['ticchettio', TW(22, 1) - 0.15, 'tenue', 1.0, '4 su 10'],
    ['whoosh03', T(24) - 0.15, 'tenue', 0.8, 'taglio sul diffusore'], ['ticchettio', TW(24, 5) - 0.15, 'tenue', 1.0, '40%'],
    ['ticchettio', TW(25, 6) - 0.15, 'tenue', 1.0, '48.000 €'], ['switch16', T(26) - 0.02, 'tenue', null, 'stacco sul grafico'],
    ['ticchettio', T(26) + 0.15, 'tenue', f3(TW(28, 4) - T(26) - 0.6), 'le rate crescono'],
    ['subdrop02', TW(28, 4) - 0.08, 'accento', 2.0, 'la maxi rata'], ['hud03', T(29), 'tenue', 0.8, 'il bivio'],
    ['sharpswoosh', TW(29, 1), 'tenue', null, 'ramo restituisci'], ['sharpswoosh', TW(30, 0), 'tenue', null, 'ramo rifinanzi'],
    ['revriser', TW(30, 6), 'tenue', 1.4, 'il debito torna indietro'], ['whoosh03', T(31) - 0.15, 'tenue', 0.8, 'taglio: l\'auto si allontana'],
    ['rumble', TW(31, 6) - 0.05, 'normale', 1.6, 'col cappio al collo'], ['ticchettio', TW(33, 1) - 0.15, 'tenue', 0.8, '10 litri'],
    ['whoosh03', T(35) - 0.15, 'tenue', 0.8, 'taglio finale'], ['popup', T(35) + 0.05, 'tenue', null, 'la domanda'],
  ];
  const corsie = [];
  EFF.sort((x, y) => x[1] - y[1]).forEach(([k, t, liv, dmax, nota], i) => {
    const s = SFXL[k]; if (!s) throw new Error('effetto sconosciuto ' + k);
    const dur = f3(Math.min(s.dur, dmax ?? s.dur, DUR - t));
    let lane = corsie.findIndex((fine) => fine <= t); if (lane < 0) { corsie.push(0); lane = corsie.length - 1; }
    corsie[lane] = t + dur;
    const vol = Math.min(1, 10 ** ((LIV[liv] - (s.peak ?? -3)) / 20));
    audioHTML.push(`      <audio id="sfx${String(i).padStart(2, '0')}-${k}" class="clip" src="assets/sfx/${path.basename(s.file)}" data-start="${f3(Math.max(0, t))}" data-duration="${dur}" data-track-index="${74 + lane}" data-volume="${vol.toFixed(3)}"${dmax ? ' data-fade-out="0.25"' : ''} data-timeline-label="${nota}"></audio>`);
  });
  console.log(`audio: voce, ${TRATTI.length} tratti di musica, ${EFF.length} effetti su ${corsie.length} corsie`);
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
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.nero}; font-family: 'Archivo Black', sans-serif; }
      .media { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      .g { position: absolute; left: 0; top: 0; width: ${W}px; }
      .blocco { text-align: center; padding: 0 100px; }
      .fondo { height: ${H}px; }
      .griglia-f { background-image: linear-gradient(rgba(245,239,230,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(245,239,230,0.05) 2px, transparent 2px); background-size: 90px 90px; }
      .pieno-trasp { height: ${H}px; }
      .svg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; }
      .kparola { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; line-height: 1; letter-spacing: -0.01em; opacity: 0; }
      .passo { position: absolute; display: flex; flex-direction: column; align-items: flex-start; color: ${C.avorio}; }
      .passo b { font-size: 170px; line-height: 0.9; }
      .passo span { font-size: 64px; margin-top: 6px; }
      .parolone { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; font-size: 160px; }
      .nastro { position: absolute; left: 90px; top: 870px; width: 900px; padding: 26px 0 30px; background: ${C.inchiostro}; color: ${C.carta}; text-align: center; font-family: Georgia, 'Times New Roman', serif; font-style: italic; font-weight: 700; font-size: 72px; box-shadow: 0 18px 40px rgba(0,0,0,0.25); }
      .timbro { position: absolute; left: 300px; top: 1110px; padding: 14px 28px 10px; border: 8px solid #c0392b; color: #c0392b; font-size: 64px; letter-spacing: 0.06em; border-radius: 12px; }
      .barra { position: absolute; display: block; background: rgba(245,239,230,0.55); border-radius: 4px 4px 0 0; transform-origin: 50% 100%; }
      .barra.maxi { background: ${C.arancio}; }
      .nodo { position: absolute; width: 200px; padding: 14px 0; background: ${C.avorio}; color: ${C.nero}; font-size: 32px; text-align: center; border-radius: 10px; }
      .ramo { position: absolute; text-align: center; font-size: 60px; line-height: 1.05; }
      .ramo.piccolo { font-size: 38px; }
      .emo .lot { width: 100%; height: 100%; }
      .alone { border-radius: 50%; background: radial-gradient(circle, rgba(242,194,48,0.95) 0%, rgba(242,194,48,0.45) 35%, rgba(242,194,48,0) 70%); filter: blur(18px); }
      .logo .disco { width: 100%; height: 100%; border-radius: 50%; background: #fff; padding: 6px; box-shadow: 0 0 0 10px rgba(255,255,255,0.08), 0 20px 60px rgba(0,0,0,0.6); }
      .logo .disco img { width: 100%; height: 100%; display: block; }
      .pieno { height: ${H}px; overflow: hidden; background: ${C.nero}; }
      .nero { height: ${H}px; background: radial-gradient(ellipse at 50% 45%, #1a1410 0%, #050506 70%); }
      .meta { position: absolute; left: 0; width: ${W}px; height: ${H / 2}px; overflow: hidden; }
      .meta img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 64%; transform-origin: 50% 64%; }
      .su { top: 0; border-bottom: 6px solid ${C.nero}; } .giu { top: ${H / 2}px; }
      .meta .tag { position: absolute; left: 110px; top: 260px; }
      .etichetta { color: ${C.arancio}; font-size: 34px; letter-spacing: 0.06em; text-shadow: 0 4px 20px rgba(0,0,0,0.6); }
      .numero.chiaro { text-shadow: none; }
      .numero { color: ${C.avorio}; line-height: 1; letter-spacing: -0.02em; text-shadow: 0 10px 40px rgba(0,0,0,0.55); white-space: nowrap; }
      .numero .suf, .numero .pre { font-size: 0.45em; }
      .nota { margin-top: 14px; color: ${C.grigio}; font-size: 32px; font-family: Arial, sans-serif; font-weight: 700; }
      .titolo { line-height: 0.95; text-shadow: 0 12px 50px rgba(0,0,0,0.6); }
      .tag { display: inline-block; padding: 14px 26px 12px; background: rgba(11,11,14,0.72); color: ${C.avorio}; font-size: 36px; letter-spacing: 0.08em; border-left: 8px solid ${C.arancio}; }
      .tag.piccolo { font-size: 30px; }
      .piede { top: 1220px; padding: 0 100px; }
      .fonte { text-align: center; color: rgba(245,239,230,0.62); font-family: Arial, sans-serif; font-size: 28px; font-weight: 700; }
      .griglia { display: grid; grid-template-columns: repeat(5, 120px); gap: 22px; justify-content: center; margin: 40px 0; }
      .griglia i { display: block; height: 70px; border-radius: 18px; background: rgba(245,239,230,0.16); }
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
      // Lottie senza clock proprio (autoplay spento): l'adattatore di HyperFrames la trova da sé e la porta al fotogramma
      // del seek. Serve loop: true, altrimenti oltre i 3 s dell'emoji resta ferma sull'ultimo fotogramma.
      function emoji(id, nome, fr) {
        const d = fr ? Object.assign({}, window.EMO[nome], {fr}) : window.EMO[nome];   // fr più basso = l'emoji resta nella prima parte della sua animazione
        lottie.loadAnimation({ container: document.getElementById(id), renderer: 'svg', loop: true, autoplay: false, animationData: d });
      }
      for (let k = 0; k < ${Math.round(DUR * 12)}; k++) tl.set('#grana', {x: ((k * 37) % 60) - 30, y: ((k * 53) % 60) - 30}, k / 12);
      ${regia.join('\n      ')}
      tl.to({}, {duration: ${DUR}}, 0);
      window.__timelines = window.__timelines || {};
      window.__timelines['main'] = tl;
    </script>
  </body>
</html>`;
fs.writeFileSync(path.join(DIR, 'index.html'), index);
fs.writeFileSync(path.join(DIR, 'dati/descrizione-fonti.md'), ['# Fonti da mettere nella descrizione del post', '', ...FONTI.map((f) => '- ' + f), '', '## Musica', '', ...CREDITI_MUSICA.map((f) => '- ' + f), '', '## Modelli 3D', '', '- "BMW M3 Competition G80" by Sloftm_Carz (sketchfab.com/SLBofficial), CC BY 4.0, modificato', '- "2023 bmw 3 series" by solid3DDD (sketchfab.com/solid3ddd), CC BY 4.0, modificato', '', '## Marchi', '', '- Il logo BMW è un marchio di BMW AG, mostrato solo per identificare la casa di cui parla il video (SVG da theSVG / Simple Icons). Nessuna affiliazione o approvazione.', '', '## Emoji ed effetti', '', '- Emoji animate di Telegram.', '- Effetti sonori CC0: Kenney (Interface Sounds), Juhani Junkala (The Essential Retro Video Game Sound Effects Collection).', ''].join('\n'));
console.log(`ok: ${DUR} s, ${CAP.length} caption, ${media.length} media, ${grafiche.length} grafiche; voce stimata fino a ${FINE_VOCE} s`);
