// Reel «La scommessa bitcoin di Trump Media» (09/12/2026): circa 147 s, 1080×1920, 30 fps, voce generata con Voice Studio
// (../voce/voce-montata.wav, voce_studio.py + voce_montaggio). Modello: tredicesima-natale/hf/build.mjs (caption parola per parola,
// regia GSAP, audio su corsie separate, effetti scelti dal planner). Fonti: ../script.md. Uso: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {misura} from './audio-livelli.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const W = 1080, H = 1920, FPS = 30;
const LEGGERO = process.argv.includes('--leggero');   // resa 3D leggera per il render (vedi lib/set3d.mjs)
const f3 = (x) => Math.round(x * 1000) / 1000;
// palette: notte da redazione finanziaria, carta per i capitoli spiegati, arancio bitcoin come accento, rosso per le perdite
const C = {notte: '#10131a', terminale: '#0b1410', carta: '#f3ede2', inchiostro: '#17181c', avorio: '#f6f1e7', btc: '#f7931a', btcScuro: '#b86a0c',
  rosso: '#e0393e', verde: '#1f8a5b', grigio: '#8a8f99'};

// ---------------------------------------------------------------- caption e tempi della voce montata
const righe = fs.readFileSync(path.join(DIR, 'dati/frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
const CAP = righe.map((r, gi) => {
  const words = r.trim().split(/\s+/).map((tok) => ({t: tok.replace(/^\*/, ''), k: tok.startsWith('*'), start: null, end: null}));
  return {id: 'c' + gi, testo: words.map((w) => w.t).join(' '), words};
});
{
  const ALIAS = {};
  const norma = (s) => { const n = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); return ALIAS[n] ?? n; };
  const voce = JSON.parse(fs.readFileSync(path.resolve(DIR, '../voce/voce-montata.json'), 'utf8')).transcription.map((s) => ({t: s.text.trim(), a: s.offsets.from / 1000, b: s.offsets.to / 1000})).filter((w) => norma(w.t));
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
const regia = [], grafiche = [];
let tg = 20;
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
    const cols = extra === 'radiale' ? ['247,147,26', '255,196,120', '224,57,62'] : ['247,147,26', '120,140,170', '224,57,62'];
    html = [...Array(9)].map((_, i) => `<i id="${id}-b${i}" class="sf-bokeh" style="left:${Math.round(rr(i * 3) * 1000)}px;top:${Math.round(rr(i * 3 + 1) * 1800)}px;width:${Math.round(60 + rr(i * 3 + 2) * 170)}px;height:${Math.round(60 + rr(i * 3 + 2) * 170)}px;background:radial-gradient(circle, rgba(${cols[i % 3]},0.55) 0%, rgba(${cols[i % 3]},0.18) 55%, transparent 70%)"></i>`).join('');
    [...Array(9)].forEach((_, i) => regia.push(`tl.fromTo('#${id}-b${i}', {x: 0, y: 0, opacity: 0.25}, {x: ${Math.round((rr(i + 20) - 0.5) * 160)}, y: ${Math.round(-60 - rr(i + 30) * 160)}, opacity: ${(0.5 + rr(i + 40) * 0.5).toFixed(2)}, duration: ${f3(b - a)}, ease: 'sine.inOut'}, ${f3(a)});`));
  } else if (extra === 'griglia') {
    html = `<i id="${id}-gr" class="sf-griglia"></i>`;
    regia.push(`tl.fromTo('#${id}-gr', {backgroundPosition: '0px 0px'}, {backgroundPosition: '0px 240px', duration: ${f3(b - a)}, ease: 'none'}, ${f3(a)});`);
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
const REALE = (nome, size, extra = '') => `<img class="reale" src="assets/reali/${nome}.png" style="width:${size}px;height:auto;${extra}" alt="">`;   // oggetti veri (Fluent Emoji 3D, Blender)
// momenti per gli effetti sonori: [tipo, tempo, livello, durata, nota]
const EFF = [];
const E = (k, t, nota, {liv = 'normale', dur = null, asset = null} = {}) => EFF.push([k, f3(t), liv, dur, nota, asset]);



// ================================================================ SCENE
// Nessun volto: niente foto di Trump né del figlio, solo oggetti veri (Fluent Emoji 3D, MIT) e tipografia. Il logo Bitcoin è CC0;
// Truth Social e Trump Media compaiono solo come nomi scritti. Grafici: solo i numeri dello script approvato; le forme senza
// numeri (soglia, linea del titolo) sono schemi e lo dicono.
const BTC_SVG = fs.readFileSync(path.join(DIR, 'assets/marchi/bitcoin.svg'), 'utf8').replace(/width="32" height="32"/, 'width="100%" height="100%"');
const MONETA = (id, size, extra = '') => `<div id="${id}" class="btc" style="width:${size}px;height:${size}px;${extra}">${BTC_SVG}</div>`;
const IMG = (id, nome, size, stile = '') => `<img id="${id}" class="reale" src="assets/reali/${nome}.png" style="position:absolute;width:${size}px;height:auto;${stile}" alt="">`;
const BOX = (id, stile, html, cls = '') => `<div id="${id}" class="box ${cls}" style="${stile}">${html}</div>`;
const SU = (sel, a, d = 0.4, dy = 70) => regia.push(`tl.fromTo('${sel}', {opacity: 0, y: ${dy}}, {opacity: 1, y: 0, duration: ${d}, ease: 'power3.out'}, ${f3(a)});`);
const BARRA = (sel, a, fino, d = 0.7) => regia.push(`tl.fromTo('${sel}', {scaleX: 0}, {scaleX: ${fino}, duration: ${d}, ease: 'power3.out'}, ${f3(a)});`);
const TRATTO = (sel, a, d = 0.8, ease = 'power2.inOut') => regia.push(`tl.fromTo('${sel}', {strokeDashoffset: 1, opacity: 0}, {strokeDashoffset: 0, opacity: 1, duration: ${d}, ease: '${ease}'}, ${f3(a)});`);   // opacità: niente puntino del cappuccio tondo prima del tratto
const CADE = (sel, a, dy = -1300, d = 0.42) => regia.push(`tl.fromTo('${sel}', {y: ${dy}, opacity: 1}, {y: 0, duration: ${d}, ease: 'bounce.out'}, ${f3(a)});`);

SCURI = [[0, T(4)], [T(8), T(11)], [T(22), T(29)], [T(34), T(52)], [T(71), DUR]];
const CAPI = [0, T(4), T(8), T(11), T(15), T(22), T(29), T(34), T(41), T(52), T(60), T(71), T(78), DUR];
const SF = [[C.notte, 'radiale-nero'], [C.carta, 'carta'], [C.notte, 'radiale'], [C.carta, 'carta'], [C.carta, 'carta'], [C.notte, 'radiale-nero'],
  [C.carta, 'carta'], [C.notte, 'radiale'], [C.terminale, 'griglia'], [C.carta, 'carta'], [C.carta, 'carta'], [C.notte, 'radiale-nero'], [C.notte, 'radiale']];
SF.forEach(([col, ex], i) => SFONDO('sf' + i, CAPI[i], CAPI[i + 1], col, ex));

// pila di monete (gancio e finale): 10 monete a piramide
const PILA = [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2], [1.5, 3]];
const pila = (pre, x0, y0, s) => PILA.map(([c, r], i) => MONETA(`${pre}${i}`, s, `position:absolute;left:${Math.round(x0 + c * s * 0.98)}px;top:${Math.round(y0 - r * s * 0.86)}px`)).join('');

// ---- A 0-3 «due miliardi e mezzo di dollari in bitcoin… appartiene a chi le ha prestato i soldi»
{
  const a = 0, b = T(4);
  G('a-cifra', a, b, `<div class="cifra-top" style="top:230px"><b id="a-n">0</b><small> MILIARDI $</small><span>in bitcoin</span></div>`);
  G('a-pila', a, b, pila('am', 250, 980, 150) + IMG('a-lucchetto', 'locked', 300, 'left:390px;top:430px;opacity:0'));
  PILA.forEach((_, i) => CADE(`#am${i}`, 0.04 + i * 0.13));
  // gancio (primi 4 s): un suono a ogni atterraggio di gruppo di monete e su ogni parola chiave
  E('pop', 0.0, 'monete che cadono (gancio)', {liv: 'accento'});
  E('pop', 0.45, 'prime monete atterrano');
  E('cifra', TP(0, 'speso'), 'speso');
  E('click', 0.04 + 9 * 0.13 + 0.2, 'la pila è completa');
  E('pop', TP(1, 'dollari'), 'dollari');
  E('click', TP(2, 'oggi'), 'e oggi');
  SU('#a-cifra', TP(1, 'due') - 0.1);
  CONTA('#a-n', TP(1, 'due'), 0, 2.5, {dec: 1, durata: 1.1});
  E('contatore', TP(1, 'due'), '2,5 miliardi', {dur: 1.1});
  E('pop', TP(1, 'bitcoin'), 'bitcoin');
  regia.push(`tl.fromTo('#a-lucchetto', {opacity: 0, y: -700, rotation: -12}, {opacity: 1, y: 0, rotation: 0, duration: 0.38, ease: 'power4.in'}, ${f3(TP(3, 'prestato') - 0.38)});`);
  SCOSSA('#a-pila', TP(3, 'prestato'));
  VIA('#a-cifra', TP(3, 'prestato') - 0.6, 0.25);
  E('impatto', TP(3, 'prestato'), 'il lucchetto chiude la pila', {liv: 'accento'});
  G('a-tag', TP(3, 'prestato'), b, `<div class="pill" style="left:290px;top:1180px;background:${C.rosso}">DI CHI HA PRESTATO</div>`);
  POP('#a-tag .pill', TP(3, 'prestato') + 0.1);
}

// ---- B 4-7 «Trump Media possiede Truth Social… Donald Trump ha circa il 40%»
{
  const a = T(4), b = T(8);
  G('b-tmtg', a, b, BOX('b-card', `left:140px;top:250px;width:800px;padding:34px 0;text-align:center`, `<span class="etich">LA SOCIETÀ</span><b class="nome">TRUMP MEDIA</b><span class="sub">&amp; Technology Group · quotata in borsa</span>`));
  SU('#b-card', a + 0.1);
  E('pop', a + 0.15, 'scheda Trump Media');
  G('b-truth', TP(5, 'truth'), b, IMG('b-tel', 'mobile_phone', 250, 'left:170px;top:690px') + `<div id="b-tl" class="etich-scura" style="left:110px;top:1000px;width:380px">possiede<br><b>TRUTH SOCIAL</b></div>`
    + `<svg class="freccia" style="left:300px;top:575px" width="80" height="100"><path d="M40 0 L40 80 M14 56 L40 84 L66 56" pathLength="1"/></svg>`);
  POP('#b-tel', TP(5, 'truth'));
  SU('#b-tl', TP(5, 'truth') + 0.15);
  TRATTO('#b-truth .freccia path', TP(5, 'truth') - 0.2, 0.35);
  E('pop', TP(5, 'truth'), 'Truth Social');
  const r = 130, circ = 2 * Math.PI * r;
  G('b-quota', TP(7, '40%') - 0.3, b, `<svg id="b-ciambella" style="position:absolute;left:560px;top:600px" width="360" height="360" viewBox="0 0 360 360"><circle cx="180" cy="180" r="${r}" fill="none" stroke="#e7dfcf" stroke-width="56"/><circle id="b-arco" cx="180" cy="180" r="${r}" fill="none" stroke="${C.btc}" stroke-width="56" stroke-dasharray="${f3(circ * 0.4)} ${f3(circ)}" stroke-dashoffset="${f3(circ * 0.4)}" transform="rotate(-90 180 180)"/></svg>`
    + `<div id="b-pct" class="pct" style="left:560px;top:745px;width:360px">~<b id="b-n">0</b>%</div><div id="b-chi" class="etich-scura" style="left:540px;top:1000px;width:400px">di <b>DONALD TRUMP</b></div>`);
  POP('#b-ciambella', TP(7, '40%') - 0.3);
  regia.push(`tl.fromTo('#b-arco', {strokeDashoffset: ${f3(circ * 0.4)}}, {strokeDashoffset: 0, duration: 0.7, ease: 'power3.out'}, ${f3(TP(7, '40%'))});`);
  CONTA('#b-n', TP(7, '40%'), 0, 40, {durata: 0.7});
  SU('#b-pct', TP(7, '40%') - 0.2, 0.3, 30);
  SU('#b-chi', TP(7, '40%') + 0.2);
  E('cifra', TP(7, '40%'), '40% della società');
}

// ---- C 8-10 «A metà del 2025 decide di riempirsi di bitcoin, quando un bitcoin costa più di 100.000 dollari»
{
  const a = T(8), b = T(11);
  G('c-cal', a, b, IMG('c-calimg', 'spiral_calendar', 330, 'left:375px;top:250px') + `<div id="c-anno" class="anno-big">metà <b>2025</b></div>`);
  POP('#c-calimg', a + 0.05);
  SU('#c-anno', TP(8, '2025') - 0.1, 0.35, 40);
  E('pop', TP(8, '2025'), 'calendario 2025');
  G('c-moneta', TP(9, 'bitcoin') - 0.2, b, MONETA('c-m', 300, 'position:absolute;left:390px;top:740px') + `<div id="c-prezzo" class="prezzo">1 BTC &gt; <b id="c-n">0</b> $</div>`);
  regia.push(`tl.fromTo('#c-m', {opacity: 0, scale: 0.3, rotationY: 180}, {opacity: 1, scale: 1, rotationY: 0, duration: 0.6, ease: 'back.out(1.8)'}, ${f3(TP(9, 'bitcoin') - 0.2)});`);
  E('pop', TP(9, 'bitcoin') - 0.1, 'moneta bitcoin');
  SU('#c-prezzo', TP(10, 'bitcoin'), 0.3, 30);
  CONTA('#c-n', TP(10, '100.000') - 0.3, 0, 100000, {durata: 0.9});
  E('contatore', TP(10, '100.000') - 0.3, '100.000 dollari', {dur: 0.9});
}

// ---- D 11-14 «Donald Trump Jr., nel consiglio di amministrazione… diceva: sarà fantastico, restate dentro, tenete duro»
{
  const a = T(11), b = T(15);
  G('d-targa', a, b, `<div id="d-t" class="targa"><span>CONSIGLIO DI AMMINISTRAZIONE</span><b>DONALD TRUMP JR.</b></div>`);
  SU('#d-t', TP(11, 'donald') - 0.1);
  E('pop', TP(11, 'donald'), 'targa del consigliere');
  KINETICI.add(14);
  const g = CAP[14];
  G('d-cit', T(13), b, `<div id="d-c" class="cit"><i class="virg">«</i>${g.words.map((w, j) => `<span id="q${j}" class="qw${w.k ? ' k' : ''}">${w.t}</span>`).join(' ')}<i class="virg">»</i><div class="cit-chi">Donald Trump Jr., 2025</div></div>`);
  SU('#d-c', T(13), 0.4, 50);
  g.words.forEach((w, j) => {
    regia.push(`tl.set('#q${j}', {opacity: 0.16}, ${f3(T(13))});`, `tl.fromTo('#q${j}', {opacity: 0.16, y: 14}, {opacity: 1, y: 0, duration: 0.14, ease: 'power3.out'}, ${f3(Math.max(T(13), w.start - 0.03))});`);
    E('typing', w.start, 'citazione ' + w.t, {dur: 0.12});
  });
}

// ---- E 15-21 «I soldi arrivarono in due modi: 1,5 miliardi da nuove azioni, 1 miliardo da obbligazioni convertibili…»
{
  const a = T(15), b = T(22);
  G('e-tot', a, b, `<div id="e-t" class="cifra-top dark" style="top:190px"><b>2,5</b><small> MILIARDI $</small><span>da dove arrivano</span></div>`
    + `<div class="barra2" style="top:540px"><i id="e-b1" style="width:60%;background:${C.btc}"></i><i id="e-b2" style="width:40%;left:60%;background:${C.inchiostro}"></i></div>`
    + `<div id="e-l1" class="leg" style="left:90px;top:690px;color:${C.btcScuro}"><b>1,5 MLD</b>nuove azioni</div>`
    + `<div id="e-l2" class="leg" style="left:600px;top:690px;width:420px;color:${C.inchiostro}"><b>1 MLD</b>obbligazioni convertibili</div>`);
  SU('#e-t', a + 0.05);
  E('pop', a + 0.1, 'totale 2,5 miliardi');
  regia.push(`tl.set(['#e-b1', '#e-b2'], {transformOrigin: '0% 50%'}, ${f3(a)});`);
  BARRA('#e-b1', TP(16, 'miliardo'), 1); SU('#e-l1', TP(16, 'miliardo') + 0.2, 0.3, 30);
  BARRA('#e-b2', TP(17, 'miliardo'), 1); SU('#e-l2', TP(18, 'obbligazioni'), 0.3, 30);
  E('cifra', TP(16, 'azioni'), 'azioni'); E('cifra', TP(18, 'convertibili'), 'obbligazioni convertibili');
  // meccanismo: obbligazione → azioni, se il titolo sale
  G('e-mecc', TP(19, 'prestito') - 0.2, b, BOX('e-obb', 'left:90px;top:930px;width:380px;padding:30px 0;text-align:center', `<b class="m-t">PRESTITO</b><span class="m-s">obbligazione</span>`)
    + `<svg class="freccia" style="left:480px;top:990px" width="130" height="80"><path d="M0 40 L112 40 M86 14 L116 40 L86 66" pathLength="1"/></svg>`
    + BOX('e-az', 'left:620px;top:930px;width:370px;padding:30px 0;text-align:center', `<b class="m-t" style="color:${C.btcScuro}">AZIONI</b><span class="m-s">di Trump Media</span>`)
    + `<div id="e-se" class="pill" style="left:300px;top:1170px;background:${C.verde}">SE IL TITOLO SALE ▲</div>`);
  SU('#e-obb', TP(19, 'prestito') - 0.2);
  TRATTO('#e-mecc .freccia path', TP(20, 'trasformare'), 0.4);
  SU('#e-az', TP(20, 'azioni') - 0.15);
  POP('#e-se', TP(21, 'sale'));
  E('pop', TP(21, 'sale'), 'se il titolo sale');
}

// ---- F 22-28 «Se invece il titolo scende… fine novembre… molto sotto quella soglia… chiedono il rimborso» (schema senza numeri)
{
  const a = T(22), b = T(29);
  G('f-schema', a, b, `<div class="schema-t">schema, non in scala</div><svg id="f-svg" style="position:absolute;left:90px;top:300px" width="900" height="760" viewBox="0 0 900 760">
    <line x1="0" y1="240" x2="900" y2="240" stroke="${C.verde}" stroke-width="6" stroke-dasharray="22 16"/>
    <path id="f-linea" d="M0 270 L120 290 L220 300 L330 280 L450 420 L560 470 L680 560 L790 600 L880 640" fill="none" stroke="${C.rosso}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    <circle id="f-punto" cx="880" cy="640" r="20" fill="${C.rosso}" opacity="0"/></svg>
    <div id="f-soglia" class="etich-chiara" style="left:110px;top:470px">SOGLIA: IL TITOLO DOVEVA SALIRE QUI</div>`);
  SU('#f-soglia', a + 0.05, 0.35, 20);
  TRATTO('#f-linea', TP(22, 'scende') - 0.25, 1.6, 'power1.in');
  E('whoosh', TP(22, 'scende'), 'il titolo scende');
  regia.push(`tl.to('#f-punto', {opacity: 1, duration: 0.1}, ${f3(TP(22, 'scende') + 1.35)});`);
  G('f-nov', TP(23, 'novembre') - 0.15, b, `<div id="f-n" class="pill" style="left:560px;top:1120px;background:${C.avorio};color:${C.inchiostro}">FINE NOVEMBRE</div>`);
  POP('#f-n', TP(23, 'novembre') - 0.15); E('pop', TP(23, 'novembre'), 'fine novembre');
  G('f-gap', TP(26, 'sotto'), b, `<svg class="freccia" style="left:880px;top:560px" width="80" height="400"><path d="M40 0 L40 380 M14 352 L40 382 L66 352" pathLength="1" style="stroke:${C.avorio}"/></svg><div id="f-gt" class="etich-chiara" style="left:610px;top:1010px">MOLTO SOTTO</div>`);
  TRATTO('#f-gap .freccia path', TP(26, 'sotto'), 0.35); SU('#f-gt', TP(26, 'sotto') + 0.1, 0.3, 20);
  G('f-rimb', TP(28, 'rimborso') - 0.1, b, `<div id="f-timbro" class="timbro" style="left:250px;top:620px;color:${C.rosso};border-color:${C.rosso}">RIMBORSO</div>`);
  TIMBRO('#f-timbro', TP(28, 'rimborso'));
  E('timbro', TP(28, 'rimborso'), 'timbro RIMBORSO', {liv: 'accento'});
}

// ---- G 29-33 «usa la cassa, vende una parte delle criptovalute, nuovo debito da 450 milioni… in garanzia i suoi bitcoin»
{
  const a = T(29), b = T(33);
  const riga = (id, img, top, html) => BOX(id, `left:110px;top:${top}px;width:860px;padding:26px 30px 26px 200px`, IMG(id + 'i', img, 130, 'left:40px;top:50%;margin-top:-65px') + html, 'riga');
  G('g-lista', a, b, `<div class="titoletto" style="top:180px">PER RIMBORSARE</div>`
    + riga('g-r1', 'bank', 300, `<b class="r-t">usa la cassa</b>`)
    + riga('g-r2', 'coin', 560, `<b class="r-t">vende criptovalute</b><span class="r-s">una parte</span>`)
    + riga('g-r3', 'money_bag', 820, `<b class="r-t">nuovo debito <em><b id="g-n">0</b> MLN $</em></b><span id="g-r3s" class="r-s">da due piattaforme del settore</span>`));
  DA_SX('#g-r1', TP(29, 'cassa') - 0.15); E('pop', TP(29, 'cassa'), 'cassa');
  DA_SX('#g-r2', TP(30, 'vende') - 0.1); E('pop', TP(30, 'vende'), 'vende criptovalute');
  DA_SX('#g-r3', TP(31, 'debito') - 0.15); CONTA('#g-n', TP(31, '450') - 0.3, 0, 450, {durata: 0.7});
  E('contatore', TP(31, '450') - 0.3, '450 milioni', {dur: 0.7});
  regia.push(`tl.fromTo('#g-r3s', {opacity: 0}, {opacity: 1, duration: 0.3}, ${f3(TP(32, 'due'))});`);
  // garanzia: le monete finiscono sotto il lucchetto
  G('g-garanzia', T(33), T(34), pila('gm', 250, 980, 150) + IMG('g-luc', 'locked', 300, 'left:390px;top:430px') + `<div id="g-gt" class="pill" style="left:350px;top:1180px;background:${C.inchiostro}">IN GARANZIA</div>`);
  PILA.forEach((_, i) => CADE(`#gm${i}`, T(33) + i * 0.05, -1300, 0.36));
  regia.push(`tl.fromTo('#g-luc', {opacity: 0, y: -700}, {opacity: 1, y: 0, duration: 0.34, ease: 'power4.in'}, ${f3(TP(33, 'garanzia') - 0.2)});`);
  POP('#g-gt', TP(33, 'garanzia') + 0.15);
  E('impatto', TP(33, 'garanzia') + 0.14, 'lucchetto sulla garanzia', {liv: 'accento'});
}

// ---- H 34-40 «il bitcoin perde un altro 20%… chiede di aggiungerne altra… richiesta di margine, più di una»
{
  const a = T(34), b = T(41);
  G('h-btc', a, T(39), MONETA('h-m', 260, 'position:absolute;left:410px;top:300px') + `<div id="h-pct" class="meno20">−20%</div>`
    + `<div id="h-gauge" class="gauge" style="top:900px"><span>VALORE DELLA GARANZIA</span><i><b id="h-gb"></b></i></div>`);
  POP('#h-m', a + 0.05);
  E('pop', a + 0.1, 'moneta');
  regia.push(`tl.to('#h-m', {y: -60, scale: 0.78, rotation: -18, opacity: 0.55, duration: 0.6, ease: 'power2.in'}, ${f3(TP(35, '20%') - 0.3)});`);
  POP('#h-pct', TP(35, '20%') - 0.05, true);
  E('cifra', TP(35, '20%'), '-20%', {liv: 'accento'});
  SU('#h-gauge', TP(36, 'garanzia') - 0.2, 0.35, 30);
  regia.push(`tl.set('#h-gb', {transformOrigin: '0% 50%', scaleX: 1}, ${f3(a)});`, `tl.to('#h-gb', {scaleX: 0.62, backgroundColor: '${C.rosso}', duration: 0.6, ease: 'power2.inOut'}, ${f3(TP(36, 'meno') - 0.1)});`);
  G('h-agg', TP(38, 'aggiungerne') - 0.1, T(39), `<div id="h-piu" class="pill" style="left:300px;top:1100px;background:${C.btc}">+ AGGIUNGI GARANZIA</div>`);
  POP('#h-piu', TP(38, 'aggiungerne') - 0.1); E('click', TP(38, 'aggiungerne'), 'aggiungine altra');
  // il telefono e le notifiche che si accumulano
  G('h-tel', T(39), b, `<div class="telefono" id="h-t"><div class="schermo">${[0, 1, 2].map((k) => `<div id="h-n${k}" class="notifica">${IMG('h-bell' + k, 'bell', 64, 'position:static;flex:none')}<div><b>RICHIESTA DI MARGINE</b><span>aggiungere garanzia</span></div></div>`).join('')}</div></div>`);
  SU('#h-t', T(39), 0.45, 120);
  [TP(39, 'richiesta'), TP(40, 'arriva'), TP(40, 'una')].forEach((t, k) => {
    regia.push(`tl.fromTo('#h-n${k}', {opacity: 0, y: -60, scale: 0.9}, {opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'back.out(2)'}, ${f3(t)});`);
    E(k ? 'pop' : 'battuta', t, 'notifica richiesta di margine ' + (k + 1), {liv: k ? 'normale' : 'accento'});
  });
  SCOSSA('#h-t', TP(40, 'una') + 0.3);
}

// ---- I 41-51 «Arkham: tra il 3 e il 5 dicembre… più di 1.700 bitcoin… il 7 dicembre 6.434, poco più del 40%… della piattaforma che ha prestato 200 milioni»
{
  const a = T(41), b = T(52);
  G('i-testa', a, b, `<div id="i-h" class="term-h"><span>ANALISI BLOCKCHAIN</span><b>ARKHAM</b></div>`);
  SU('#i-h', a + 0.05, 0.35, 30); E('typing', a + 0.1, 'terminale Arkham', {dur: 0.6});
  G('i-tx', TP(42, '3') - 0.2, T(45), `<div id="i-c1" class="term-card" style="top:420px"><span class="t-d">3 – 5 DICEMBRE</span><span class="t-w">portafoglio collegato a Trump Media</span><div class="t-r">USCITI <b>&gt; <b id="i-n1">0</b> BTC</b></div></div>`
    + [...Array(8)].map((_, k) => MONETA('i-v' + k, 90, `position:absolute;left:${470 + (k % 3) * 40}px;top:${800 + (k % 2) * 40}px;opacity:0`)).join(''));
  SU('#i-c1', TP(42, '3') - 0.2);
  CONTA('#i-n1', TP(44, '1.700') - 0.35, 0, 1700, {durata: 0.8});
  E('contatore', TP(44, '1.700') - 0.35, '1.700 bitcoin', {dur: 0.8});
  [...Array(8)].forEach((_, k) => regia.push(`tl.fromTo('#i-v${k}', {opacity: 1, x: 0, y: 0}, {opacity: 0.0, x: ${700 + k * 30}, y: ${-120 + (k % 3) * 70}, duration: 0.7, ease: 'power2.in'}, ${f3(TP(44, 'spedisce') + k * 0.08)});`));
  E('whoosh', TP(44, 'spedisce') + 0.2, 'bitcoin che escono dal portafoglio');
  G('i-wal', T(45), T(50), `<div id="i-c2" class="term-card" style="top:420px"><span class="t-d">7 DICEMBRE</span><span class="t-w">portafoglio che fa da garanzia</span><div class="t-r"><b id="i-n2">0</b> BTC</div></div>`
    + `<div id="i-conf" class="term-bar" style="top:820px"><span>bitcoin in bilancio a settembre</span><i><b id="i-b"></b></i><em id="i-pct">poco più del 40%</em></div>`);
  SU('#i-c2', T(45));
  CONTA('#i-n2', TP(47, '6.434') - 0.3, 0, 6434, {durata: 0.9});
  E('contatore', TP(47, '6.434') - 0.3, '6.434 bitcoin', {dur: 0.9});
  SU('#i-conf', TP(48, '40%') - 0.5, 0.35, 30);
  regia.push(`tl.set('#i-b', {transformOrigin: '0% 50%', scaleX: 0}, ${f3(T(45))});`);
  BARRA('#i-b', TP(48, '40%') - 0.2, 0.41, 0.6);
  SU('#i-pct', TP(48, '40%'), 0.3, 20);
  E('cifra', TP(48, '40%'), '40% dei bitcoin');
  G('i-contr', T(50), b, `<div id="i-c3" class="term-card" style="top:420px"><span class="t-d">PER CONTRATTO</span><span class="t-w">i bitcoin in garanzia passano a</span><div class="t-r">LA PIATTAFORMA</div><span class="t-w">che ha prestato <b style="color:${C.btc}">200 MLN $</b></span></div>`
    + IMG('i-luc', 'locked', 260, 'left:410px;top:980px'));
  SU('#i-c3', T(50));
  POP('#i-luc', TP(51, '200') - 0.1, true);
  E('impatto', TP(51, '200'), '200 milioni: il lucchetto', {liv: 'accento'});
}

// ---- J 52-59 «Facci caso ai numeri. Interessi 30 milioni l'anno… ricavi 5 milioni e mezzo in nove mesi… più di 4 anni di ricavi»
{
  const a = T(52), b = T(60);
  KINETICO(52, C.inchiostro, C.rosso);
  E('battuta', TP(52, 'facci'), 'Facci caso ai numeri', {liv: 'accento'});
  G('j-conf', T(53), b, `<div class="conf2"><div id="j-c1"><span>INTERESSI ALL'ANNO</span><i><b id="j-b1" style="background:${C.rosso}"></b></i><em><b id="j-n1">0</b> MLN $</em></div>`
    + `<div id="j-c2"><span>RICAVI IN 9 MESI</span><i><b id="j-b2" style="background:${C.verde}"></b></i><em><b id="j-n2">0</b> MLN $</em></div></div>`);
  regia.push(`tl.set(['#j-b1', '#j-b2'], {transformOrigin: '0% 50%', scaleX: 0}, ${f3(T(53))});`);
  SU('#j-c1', T(53) + 0.05);
  BARRA('#j-b1', TP(54, '30') - 0.2, 1, 0.8); CONTA('#j-n1', TP(54, '30') - 0.2, 0, 30, {durata: 0.8});
  E('contatore', TP(54, '30') - 0.2, '30 milioni di interessi', {dur: 0.8});
  SU('#j-c2', T(55));
  BARRA('#j-b2', TP(57, '5') - 0.2, 5.5 / 30, 0.6); CONTA('#j-n2', TP(57, '5') - 0.2, 0, 5.5, {dec: 1, durata: 0.6});
  E('cifra', TP(57, '5'), '5,5 milioni di ricavi');
  G('j-anni', T(59) - 0.1, b, `<div id="j-a" class="anni">${REALE('hourglass_not_done', 170)}<div><span>per un anno di interessi</span><b>&gt; 4 ANNI</b><span>di ricavi</span></div></div>`);
  POP('#j-a', TP(59, '4') - 0.15, true);
  E('impatto', TP(59, '4'), 'più di 4 anni di ricavi', {liv: 'accento'});
}

// ---- K 60-70 «prova un po' di tutto: fondo ritirato, 100 mila dollari al mese per i post, fusione nucleare»
{
  const a = T(60), b = T(71);
  G('k-tit', a, b, `<div id="k-t" class="titoletto" style="top:150px">PROVA UN PO' DI TUTTO</div>`);
  SU('#k-t', a + 0.05, 0.35, 30); E('pop', a + 0.1, 'titolo prova di tutto');
  const card = (id, img, top, html) => BOX(id, `left:90px;top:${top}px;width:900px;padding:30px 30px 30px 210px;min-height:250px`, IMG(id + 'i', img, 150, 'left:36px;top:50px') + html, 'riga');
  G('k-1', T(61), b, card('k-c1', 'chart_decreasing', 270, `<b class="r-t" style="margin-right:250px">fondo sul bitcoin</b><span class="r-s">con il marchio Truth Social</span>`) + `<div id="k-rit" class="timbro piccolo" style="left:650px;top:290px;color:${C.rosso};border-color:${C.rosso}">RITIRATO</div>`);
  SU('#k-c1', T(61)); TIMBRO('#k-rit', TP(63, 'ritirato')); E('timbro', TP(63, 'ritirato'), 'RITIRATO', {liv: 'accento'});
  G('k-2', T(64), b, card('k-c2', 'mobile_phone', 580, `<b class="r-t">i post del presidente in anticipo</b><span class="r-s">fino a <b style="color:${C.rosso}"><b id="k-n">0</b> $ al mese</b> ai trader</span>`));
  SU('#k-c2', T(64)); CONTA('#k-n', TP(65, '100') - 0.2, 0, 100000, {durata: 0.8});
  E('contatore', TP(65, '100') - 0.2, '100 mila al mese', {dur: 0.8});
  G('k-3', T(68), b, card('k-c3', 'atom_symbol', 920, `<b class="r-t">fusione con una start-up</b><span class="r-s">energia dalla fusione nucleare</span>`));
  SU('#k-c3', T(68)); E('pop', TP(70, 'fusione'), 'fusione nucleare');
  regia.push(`tl.fromTo('#k-c3i', {rotation: 0}, {rotation: 360, duration: 1.6, ease: 'power2.inOut'}, ${f3(TP(70, 'fusione') - 0.3)});`);
}

// ---- L 71-77 «valeva in borsa più di 5 miliardi. Adesso meno di uno… minimo storico di 3 dollari e 18»
{
  const a = T(71), b = T(78);
  G('l-cap', a, T(75), `<div class="titoletto chiaro" style="top:200px">VALORE IN BORSA</div><div id="l-cerchio" class="cerchio"><b id="l-v">&gt; 5 MLD $</b></div><div id="l-prima" class="etich-chiara" style="left:0;width:1080px;text-align:center;top:1160px">quando parte la scommessa</div>`);
  POP('#l-cerchio', T(72)); E('cifra', TP(73, '5'), 'più di 5 miliardi');
  regia.push(`tl.to('#l-cerchio', {scale: 0.5, backgroundColor: '${C.rosso}', duration: 0.5, ease: 'power3.in'}, ${f3(TP(74, 'meno') - 0.3)});`,
    `tl.set('#l-v', {textContent: '< 1 MLD $'}, ${f3(TP(74, 'meno') + 0.2)});`, `tl.set('#l-prima', {textContent: 'adesso'}, ${f3(TP(74, 'meno') + 0.2)});`);
  SCOSSA('#l-cerchio', TP(74, 'meno') + 0.2);
  E('battuta', TP(74, 'meno') + 0.2, 'meno di uno', {liv: 'accento'});
  G('l-min', T(75), b, IMG('l-graf', 'chart_decreasing', 380, 'left:350px;top:260px') + `<div id="l-tag" class="prezzo-tag"><span>MINIMO STORICO DEL TITOLO</span><b><b id="l-n">0</b> $</b></div>`);
  POP('#l-graf', T(75) + 0.05); E('pop', T(75) + 0.1, 'grafico');
  SU('#l-tag', TP(77, 'minimo') - 0.2, 0.35, 40);
  CONTA('#l-n', TP(77, 'minimo') - 0.1, 9.99, 3.18, {dec: 2, durata: 1.0, ease: 'power3.out'});
  E('contatore', TP(77, 'minimo') - 0.1, '3,18 dollari', {dur: 1.0});
}

// ---- M 78-82 «La società risponde: bilancio solido, richieste di margine previste… Restate dentro. Tenete duro.»
{
  const a = T(78), b = DUR;
  G('m-com', a, T(82), `<div id="m-c" class="comunicato"><span class="c-h">LA RISPOSTA DI TRUMP MEDIA</span><div id="m-r1" class="c-r">✓ il bilancio resta solido</div><div id="m-r2" class="c-r">✓ le richieste di margine erano previste</div><div id="m-r3" class="c-r">✓ fanno parte del meccanismo del prestito</div></div>`);
  SU('#m-c', a + 0.05, 0.45, 80); E('pop', a + 0.1, 'comunicato');
  DA_SX('#m-r1', TP(79, 'solido') - 0.2); E('click', TP(79, 'solido'), 'bilancio solido');
  DA_SX('#m-r2', TP(80, 'richieste') - 0.1); E('click', TP(80, 'richieste'), 'previste');
  DA_SX('#m-r3', TP(81, 'perché') - 0.1); E('click', TP(81, 'meccanismo'), 'meccanismo');
  // finale: la pila di monete col lucchetto torna, e il motto
  G('m-pila', T(82) - 0.1, b, pila('mm', 300, 1500, 120) + IMG('m-luc', 'locked', 240, 'left:420px;top:1080px'));
  PILA.forEach((_, i) => CADE(`#mm${i}`, T(82) - 0.1 + i * 0.04, -1300, 0.34));
  regia.push(`tl.fromTo('#m-luc', {opacity: 0, y: -600}, {opacity: 1, y: 0, duration: 0.3, ease: 'power4.in'}, ${f3(T(82) + 0.35)});`);
  E('impatto', T(82) + 0.65, 'finale: lucchetto', {liv: 'accento'});
  KINETICO(82, C.avorio, C.btc, true);
}

// ---------------------------------------------------------------- caption: frase in fantasma, parole che atterrano, evidenziatore
const capHTML = [];
CAP.forEach((g, gi) => {
  if (KINETICI.has(gi)) return;
  const chiaro = !suScuro(g.start), testo = chiaro ? C.inchiostro : C.avorio;
  const size = g.testo.length <= 20 ? 56 : g.testo.length <= 34 ? 50 : 46;
  const kCol = (ch) => (ch ? C.btcScuro : C.btc);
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
    G(id, a, b, `<div id="${id}-l" class="lastra" style="${dim};background:${bordo};rotate:${orizz ? 10 : -7}deg"></div>`, 'pieno-trasp transiz');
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
const TR = [['lastra', {colore: C.carta, accento: C.btc, dir: 'dx'}], ['lastra', {colore: C.notte, accento: C.btc, dir: 'sx'}], ['lastra', {colore: C.carta, accento: C.inchiostro, dir: 'su'}],
  ['lastra', {colore: C.btc, accento: C.inchiostro, dir: 'dx'}], ['lastra', {colore: C.notte, accento: C.rosso, dir: 'giu'}], ['lastra', {colore: C.carta, accento: C.btc, dir: 'sx'}],
  ['lastra', {colore: C.notte, accento: C.rosso, dir: 'dx'}], ['lastra', {colore: C.terminale, accento: C.verde, dir: 'su'}], ['lastra', {colore: C.carta, accento: C.rosso, dir: 'giu'}],
  ['luce'], ['lastra', {colore: C.notte, accento: C.btc, dir: 'dx'}], ['luce']];
CAPI.slice(1, -1).forEach((t, i) => { const [tipo, o] = TR[i]; TRANS(nTr++, t, tipo, o); E('whoosh', t - 0.12, 'transizione ' + (i + 1)); });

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
  audioHTML.push(`      <audio id="voce" class="clip" src="assets/audio/voce.wav" data-start="0" data-duration="${f3(Math.min(DUR, FINE_VOCE + 0.4))}" data-fade-out="0.04" data-track-index="70" data-volume="${+(process.env.VOCE_VOL || 1.15)}" data-timeline-label="voce (../voce/voce-montata.wav, stereo -14,6 LUFS)"></audio>`);
  // musica: brani già nell'archivio (licenze verificate), uno per parte; il cambio cade nelle pause dei capitoli
  const CAT = path.resolve(DIR, '../../sistema-audio/musica/catalogo');
  // [nome, file, inizio nel brano, inizio, fine, LUFS, fade-in, fade-out, titolo, credito]
  const NOIR = 'mokka/Dreamy-Mysterious-Noir-Suspense-no-copyright-music-by-MokkaMusic-Broke.mp3';
  const CR_NOIR = 'Music: Dreamy Mysterious Noir Suspense by MokkaMusic / Broken Dreams · https://www.youtube.com/watch?v=2-TLNTJI62Q';
  const TRATTI = [
    ['noir', NOIR, 0, 0, T(60) + 0.2, -31, 0.05, 0.6, 'Broken Dreams (MokkaMusic)', CR_NOIR],
    ['buffa', 'mokka/Funny-Playful-Quirky-Cartoon-no-copyright-music-by-MokkaMusic-Elephant.mp3', 0, T(60), T(71) + 0.2, -31, 0.2, 0.6, 'Elephant in the Room (MokkaMusic)',
      'Music: Funny Playful Quirky Cartoon by MokkaMusic / Elephant in the Room · https://www.youtube.com/watch?v=0gqi5QA7wIc'],
    ['noir2', NOIR, 40, T(71) - 0.2, DUR, -31, 0.8, 1.2, 'Broken Dreams (MokkaMusic), seconda parte', CR_NOIR],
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
  const GANCIO_FINE = 4.0;   // regola di William: i primi 4 s
  const scheda = {revision: 'trump-bitcoin-v0.1', width: W, height: H, tono: 'ironico',
    gancio: {fino_ms: Math.round(GANCIO_FINE * 1000), minGapSeconds: 0.12, maxPerTenSeconds: 14, gainDb: 3},
    scenes: [{id: 'S1', start_ms: 0, end_ms: Math.round(DUR * 1000), objective: 'reel trump media bitcoin', composition: 'reel 9:16', family: 'reel', acceptance: 'suoni sotto la voce',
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
    const arg = [path.join(SA, 'audio.py'), 'plan', SCH, '--fps', String(FPS), '--voice-windows', FIN_V, '--progetto', 'trump-bitcoin', '--tavolozza', path.join(DIR, 'dati/tavolozza.json'), '--out', PIANO];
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
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.notte}; font-family: 'Archivo Black', sans-serif; }
      .g { position: absolute; left: 0; top: 0; width: ${W}px; }
      .cap { z-index: 40; }
      .transiz { z-index: 35; pointer-events: none; overflow: hidden; } .lastra { position: absolute; will-change: transform; }
      .fondo { height: ${H}px; overflow: hidden; } .fondo > i { position: absolute; display: block; pointer-events: none; }
      .fondo.radiale { background-image: radial-gradient(ellipse at 50% 34%, rgba(247,147,26,0.22) 0%, transparent 60%); }
      .fondo.radiale-nero { background-image: radial-gradient(ellipse at 50% 30%, rgba(120,140,170,0.18) 0%, transparent 62%); }
      .sf-fibre { inset: 0; opacity: 0.3; mix-blend-mode: multiply; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='0.012 0.09' numOctaves='4' seed='7'/><feColorMatrix values='0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.34  0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>"); }
      .sf-trama { inset: -200px; background-image: linear-gradient(rgba(23,24,28,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(23,24,28,0.06) 2px, transparent 2px); background-size: 60px 60px; }
      .sf-luce { inset: 0; background: radial-gradient(ellipse at 30% 16%, rgba(255,255,255,0.6) 0%, transparent 55%), radial-gradient(ellipse at 50% 120%, rgba(120,90,50,0.14) 0%, transparent 60%); }
      .sf-bokeh { border-radius: 50%; filter: blur(8px); mix-blend-mode: screen; }
      .sf-griglia { inset: -240px 0 0 0; background-image: linear-gradient(rgba(60,200,120,0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(60,200,120,0.08) 2px, transparent 2px); background-size: 80px 80px; }
      .pieno-trasp { height: ${H}px; }
      .reale { display: block; filter: drop-shadow(0 18px 26px rgba(0,0,0,0.35)); }
      .btc { border-radius: 50%; box-shadow: 0 0 0 7px #c46f0a, 0 16px 26px rgba(0,0,0,0.45); background: #f7931a; }
      .btc svg { display: block; }
      .box { position: absolute; border-radius: 30px; background: #fff; box-shadow: 0 24px 60px rgba(23,24,28,0.16); color: ${C.inchiostro}; }
      .pill { position: absolute; padding: 16px 34px; border-radius: 22px; color: #fff; font-size: 46px; white-space: nowrap; box-shadow: 0 14px 30px rgba(0,0,0,0.3); }
      .freccia { position: absolute; overflow: visible; } .freccia path { fill: none; stroke: ${C.inchiostro}; stroke-width: 10; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
      .kparola { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; line-height: 1; opacity: 0; text-align: center; text-shadow: 0 10px 40px rgba(0,0,0,0.25); }
      .cifra-top { position: absolute; left: 0; width: ${W}px; text-align: center; color: ${C.avorio}; } .cifra-top b { font-size: 190px; font-weight: 400; color: ${C.btc}; } .cifra-top small { font-size: 64px; }
      .cifra-top span { display: block; font: 700 44px Arial, sans-serif; color: rgba(246,241,231,0.7); margin-top: 6px; } .cifra-top.dark { color: ${C.inchiostro}; } .cifra-top.dark span { color: ${C.grigio}; }
      .etich { display: block; font: 700 30px Arial, sans-serif; letter-spacing: 0.14em; color: ${C.grigio}; } .nome { display: block; font-size: 104px; line-height: 1.05; font-weight: 400; } .sub { display: block; font: 700 34px Arial, sans-serif; color: ${C.grigio}; margin-top: 6px; }
      .etich-scura { position: absolute; text-align: center; font: 700 38px Arial, sans-serif; color: ${C.grigio}; } .etich-scura b { font: 400 54px 'Archivo Black', sans-serif; color: ${C.inchiostro}; }
      .etich-chiara { position: absolute; font: 700 34px Arial, sans-serif; letter-spacing: 0.06em; color: rgba(246,241,231,0.78); }
      .pct { position: absolute; text-align: center; font-size: 62px; color: ${C.inchiostro}; }
      .anno-big { position: absolute; left: 0; top: 610px; width: ${W}px; text-align: center; font: 700 46px Arial, sans-serif; color: rgba(246,241,231,0.75); } .anno-big b { font: 400 110px 'Archivo Black', sans-serif; color: ${C.avorio}; }
      .prezzo { position: absolute; left: 0; top: 1100px; width: ${W}px; text-align: center; font-size: 74px; color: ${C.avorio}; } .prezzo b { color: ${C.btc}; }
      .targa { position: absolute; left: 150px; top: 230px; width: 780px; padding: 30px 0 36px; border-radius: 18px; text-align: center; background: linear-gradient(180deg, #2b2f38, #14161b); border-bottom: 14px solid #b88a3b; box-shadow: 0 30px 60px rgba(0,0,0,0.3); }
      .targa span { display: block; font: 700 30px Arial, sans-serif; letter-spacing: 0.16em; color: #d8b56e; } .targa b { display: block; font-size: 76px; font-weight: 400; color: #f1e3c0; margin-top: 8px; }
      .cit { position: absolute; left: 110px; top: 560px; width: 860px; padding: 50px 56px; border-radius: 28px; background: #fff; box-shadow: 0 30px 70px rgba(23,24,28,0.18); font: italic 700 74px/1.12 Georgia, 'Times New Roman', serif; color: ${C.inchiostro}; }
      .cit .virg { font-style: normal; color: ${C.btc}; } .qw { display: inline-block; } .qw.k { color: ${C.btcScuro}; } .cit-chi { margin-top: 26px; font: 700 32px Arial, sans-serif; color: ${C.grigio}; font-style: normal; }
      .barra2 { position: absolute; left: 90px; width: 900px; height: 120px; border-radius: 26px; overflow: hidden; background: rgba(23,24,28,0.08); } .barra2 i { position: absolute; top: 0; left: 0; height: 100%; display: block; }
      .leg { position: absolute; width: 470px; font: 700 36px Arial, sans-serif; } .leg b { display: block; font: 400 76px 'Archivo Black', sans-serif; }
      .m-t { display: block; font-size: 64px; font-weight: 400; } .m-s { display: block; font: 700 32px Arial, sans-serif; color: ${C.grigio}; }
      .schema-t { position: absolute; left: 0; top: 200px; width: ${W}px; text-align: center; font: 700 30px Arial, sans-serif; letter-spacing: 0.12em; color: rgba(246,241,231,0.5); text-transform: uppercase; }
      .timbro { position: absolute; padding: 14px 40px; border: 14px solid; border-radius: 22px; font-size: 118px; background: rgba(255,255,255,0.05); opacity: 0; letter-spacing: 0.02em; }
      .timbro.piccolo { font-size: 58px; padding: 6px 22px; border-width: 8px; }
      .titoletto { position: absolute; left: 0; width: ${W}px; text-align: center; font-size: 56px; color: ${C.inchiostro}; letter-spacing: 0.02em; } .titoletto.chiaro { color: ${C.avorio}; }
      .riga { min-height: 220px; display: flex; flex-direction: column; justify-content: center; } .r-t { display: block; font-size: 60px; font-weight: 400; line-height: 1.05; } .r-t em { font-style: normal; color: ${C.rosso}; }
      .r-s { display: block; margin-top: 8px; font: 700 36px Arial, sans-serif; color: ${C.grigio}; }
      .meno20 { position: absolute; left: 0; top: 590px; width: ${W}px; text-align: center; font-size: 230px; color: ${C.rosso}; text-shadow: 0 14px 50px rgba(224,57,62,0.35); }
      .gauge { position: absolute; left: 110px; width: 860px; } .gauge span { display: block; font: 700 36px Arial, sans-serif; letter-spacing: 0.08em; color: rgba(246,241,231,0.8); margin-bottom: 14px; }
      .gauge i { display: block; height: 70px; border-radius: 20px; background: rgba(255,255,255,0.1); overflow: hidden; } .gauge b { display: block; height: 100%; background: ${C.verde}; }
      .telefono { position: absolute; left: 230px; top: 170px; width: 620px; height: 1160px; border-radius: 80px; background: #0a0b0e; border: 16px solid #2c2f36; box-shadow: 0 40px 90px rgba(0,0,0,0.6); padding: 120px 30px 0; }
      .schermo { display: flex; flex-direction: column; gap: 26px; }
      .notifica { display: flex; align-items: center; gap: 20px; padding: 24px 26px; border-radius: 30px; background: rgba(246,241,231,0.94); opacity: 0; }
      .notifica b { display: block; font-size: 36px; font-weight: 400; color: ${C.rosso}; } .notifica span { display: block; font: 700 28px Arial, sans-serif; color: ${C.grigio}; }
      .term-h { position: absolute; left: 90px; top: 170px; width: 900px; font: 700 30px 'Courier New', monospace; letter-spacing: 0.14em; color: #63d79a; } .term-h b { display: block; font: 400 84px 'Archivo Black', sans-serif; color: ${C.avorio}; letter-spacing: 0.02em; }
      .term-card { position: absolute; left: 90px; width: 900px; padding: 40px 46px; border-radius: 26px; background: rgba(12,28,20,0.92); border: 3px solid rgba(99,215,154,0.45); box-shadow: 0 30px 80px rgba(0,0,0,0.5); font-family: 'Courier New', monospace; color: #cfe9da; }
      .t-d { display: block; font: 700 40px 'Courier New', monospace; color: #63d79a; letter-spacing: 0.06em; } .t-w { display: block; font: 700 34px 'Courier New', monospace; margin-top: 10px; color: rgba(207,233,218,0.8); }
      .t-r { margin-top: 24px; font: 400 92px 'Archivo Black', sans-serif; color: ${C.avorio}; } .t-r b { color: ${C.btc}; font-weight: 400; } .t-r b b { color: inherit; }
      .term-bar { position: absolute; left: 90px; width: 900px; } .term-bar span { display: block; font: 700 34px 'Courier New', monospace; color: rgba(207,233,218,0.8); margin-bottom: 14px; }
      .term-bar i { display: block; height: 80px; border-radius: 16px; background: rgba(207,233,218,0.14); overflow: hidden; } .term-bar b { display: block; height: 100%; background: ${C.btc}; }
      .term-bar em { display: block; margin-top: 16px; font: 400 64px 'Archivo Black', sans-serif; font-style: normal; color: ${C.btc}; }
      .conf2 { position: absolute; left: 90px; top: 270px; width: 900px; } .conf2 > div { margin-bottom: 70px; } .conf2 span { display: block; font: 700 38px Arial, sans-serif; letter-spacing: 0.06em; color: ${C.grigio}; margin-bottom: 14px; }
      .conf2 i { display: block; height: 110px; border-radius: 24px; background: rgba(23,24,28,0.08); overflow: hidden; } .conf2 i b { display: block; height: 100%; }
      .conf2 em { display: block; margin-top: 12px; font: 400 80px 'Archivo Black', sans-serif; font-style: normal; color: ${C.inchiostro}; }
      .anni { position: absolute; left: 110px; top: 1010px; width: 860px; padding: 30px 40px; border-radius: 30px; background: ${C.inchiostro}; display: flex; align-items: center; gap: 30px; color: ${C.avorio}; opacity: 0; box-shadow: 0 30px 60px rgba(0,0,0,0.3); }
      .anni span { display: block; font: 700 34px Arial, sans-serif; color: rgba(246,241,231,0.75); } .anni b { display: block; font-size: 110px; font-weight: 400; color: ${C.btc}; line-height: 1; }
      .cerchio { position: absolute; left: 190px; top: 380px; width: 700px; height: 700px; border-radius: 50%; background: ${C.verde}; display: flex; align-items: center; justify-content: center; box-shadow: 0 40px 100px rgba(0,0,0,0.5); }
      .cerchio b { font-size: 110px; font-weight: 400; color: #fff; white-space: nowrap; }
      .prezzo-tag { position: absolute; left: 140px; top: 760px; width: 800px; padding: 34px 0; border-radius: 30px; background: ${C.rosso}; text-align: center; color: #fff; box-shadow: 0 30px 70px rgba(224,57,62,0.35); }
      .prezzo-tag span { display: block; font: 700 36px Arial, sans-serif; letter-spacing: 0.1em; } .prezzo-tag > b { display: block; font-size: 170px; font-weight: 400; line-height: 1.05; }
      .comunicato { position: absolute; left: 100px; top: 250px; width: 880px; padding: 50px 50px 30px; border-radius: 24px; background: ${C.avorio}; box-shadow: 0 40px 90px rgba(0,0,0,0.5); color: ${C.inchiostro}; }
      .c-h { display: block; font: 700 32px Arial, sans-serif; letter-spacing: 0.12em; color: ${C.grigio}; padding-bottom: 20px; border-bottom: 4px solid ${C.inchiostro}; margin-bottom: 20px; }
      .c-r { font-size: 52px; line-height: 1.12; padding: 22px 0; border-bottom: 2px dashed #d8cfbf; opacity: 0; } .c-r:last-child { border-bottom: none; }
      .cap { position: absolute; left: 70px; top: 1390px; width: 940px; height: 190px; line-height: 1.12; overflow: visible; }
      .ci { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; text-align: center; row-gap: 6px; }
      .cw { position: relative; display: inline-block; margin: 0 0.13em; transform-origin: 50% 80%; isolation: isolate; }
      .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.02em; bottom: -0.02em; border-radius: 0.2em; background: ${C.btc}; transform-origin: 0% 50%; z-index: -1; }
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
fs.writeFileSync(path.join(DIR, 'dati/descrizione-fonti.md'), ['# Fonti e crediti da mettere nella descrizione del post', '',
  '- Fonte principale: Financial Times, articolo sulla scommessa bitcoin di Trump Media (dicembre 2026). Altre fonti in ../script.md.',
  '- Calcolo nostro: 30 milioni di interessi l\'anno contro 5,5 milioni di ricavi in nove mesi (circa 7,3 l\'anno): più di 4 anni di ricavi.', '',
  '## Musica', '', ...[...new Set(CREDITI_MUSICA)].map((f) => '- ' + f), '',
  '## Icone e marchi', '', '- Oggetti 3D: Microsoft Fluent Emoji (MIT). Logo Bitcoin: CC0 (via theSVG). Truth Social e Trump Media sono citati solo per nome.', '',
  '## Effetti', '', '- Effetti sonori: pacchetto di William e suoni scelti da William da YouTube.', ''].join('\n'));
console.log(`ok: ${DUR} s, ${CAP.length} caption, ${grafiche.length} grafiche, ${nEff} effetti su ${nCorsie} corsie; voce fino a ${FINE_VOCE} s`);
