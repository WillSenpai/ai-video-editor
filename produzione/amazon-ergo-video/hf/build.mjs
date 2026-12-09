// Reel «Amazon regala la sua AI» (Ergo, open weight): circa 101 s, 1080×1920, 30 fps, sulla voce montata
// (../voice/voce-montata.wav, voce generata da William con il suo programma, passata da voce_montaggio.py).
// Struttura del reel iPhone (../../iphone-rate-video/hf/build.mjs): caption parola per parola, pagine vere con camera ed
// evidenziatore (pagine.mjs, catture in ../pagine-vere), grafiche SVG/CSS, emoji animate di Telegram, tracce audio separate.
// Fonti verificate il 02-03/12/2026: ../script.md. Uso: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {creaPagine, CSS_PAGINE, FIN} from './pagine.mjs';
import {creaIntro, INTRO_FINE} from './intro.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const W = 1080, H = 1920, FPS = 30;   // William 03/12/2026: 30 fps (prima 60 per l'intro)
const f3 = (x) => Math.round(x * 1000) / 1000;
// palette: carta e inchiostro come i reel precedenti; accento blu elettrico (tecnologia, «aperto»), arancio per i soldi
const C = {avorio: '#f5efe6', accento: '#2f6bff', pill: '#1f4fd6', soldi: '#ff7a1a', nero: '#0b0b0e', grigio: '#9a968f', carta: '#f4f1ec', inchiostro: '#141414', giallo: '#f2c230', rosso: '#e5484d', verde: '#2f9e5a'};

// ---------------------------------------------------------------- caption e tempi della voce montata
const righe = fs.readFileSync(path.join(DIR, 'dati/frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
const CAP = righe.map((r, gi) => {
  const words = r.trim().split(/\s+/).map((tok) => ({t: tok.replace(/^\*/, ''), k: tok.startsWith('*'), start: null, end: null}));
  return {id: 'c' + gi, testo: words.map((w) => w.t).join(' '), words};
});
{
  const ALIAS = {wait: 'weight'};   // whisper scrive «open wait»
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
  capW.forEach((w, i) => {   // parole non abbinate: tempo interpolato fra le vicine
    if (w.start !== null) return;
    let p = i - 1; while (p >= 0 && capW[p].start === null) p--;
    let n = i + 1; while (n < capW.length && capW[n].start === null) n++;
    const a = p >= 0 ? capW[p].end : 0, b = n < capW.length ? capW[n].start : a + 0.3;
    const k = (i - p) / (n - p); w.start = f3(a + (b - a) * k * 0.98); w.end = f3(Math.min(b, w.start + 0.25));
  });
  console.log(`voce: ${voce.length} parole, ${capW.length - nonAbb.length}/${capW.length} parole delle caption abbinate${nonAbb.length ? ' (interpolate: ' + nonAbb.join(', ') + ')' : ''}`);
  if (nonAbb.length > 6) throw new Error('troppe parole delle caption non sono nella voce');
  CAP.forEach((g, i) => {   // la caption compare 0,12 s prima della prima parola (fino a 0,5 s se c'è tempo); la prima al fotogramma 0
    const prima = g.words[0].start, ultimaPrec = i > 0 ? CAP[i - 1].words.at(-1).end : 0;
    g.start = i === 0 ? 0 : f3(Math.min(Math.max(ultimaPrec + 0.08, prima - 0.5), Math.max(0, prima - 0.12)));
  });
}
// CTA tolta (William, 08/12/2026): il reel finisce su «chiediti chi ti vende la benzina». La voce si taglia nella pausa
// prima di «Scrivi» (silenzio misurato 96,78-96,84 s), 0,08 s prima della prima parola della CTA.
const N_FRASI = 57, TAGLIO_VOCE = f3(CAP[N_FRASI].words[0].start - 0.08);
CAP.splice(N_FRASI);
const FINE_VOCE = CAP.at(-1).words.at(-1).end;
const DUR = f3(FINE_VOCE + 1.6);
CAP.forEach((g, i) => { g.end = i + 1 < CAP.length ? CAP[i + 1].start : f3(DUR - 0.3); });
const corte = CAP.filter((g) => g.end - g.start < 1).map((g) => `${g.id} ${f3(g.end - g.start)} s`);
const veloci = CAP.filter((g) => g.testo.length / (g.end - g.start) > 20).map((g) => `${g.id} ${Math.round(g.testo.length / (g.end - g.start))} car/s`);
if (corte.length || veloci.length) console.warn('caption da rivedere:', [...corte, ...veloci].join(', '));
const T = (i) => CAP[i].start;
const TW = (i, j) => CAP[i].words[j].start;
const TP = (i, parola) => { const w = CAP[i].words.find((x) => x.t.toLowerCase().replace(/[^a-zà-ù0-9]/g, '') === parola.toLowerCase().replace(/[^a-zà-ù0-9]/g, '')); if (!w) throw new Error(`manca «${parola}» nella caption ${i}`); return w.start; };
fs.writeFileSync(path.join(DIR, 'dati/caption.json'), JSON.stringify(CAP, null, 1));

// ---------------------------------------------------------------- strumenti di regia (come nel reel iPhone)
const regia = [], grafiche = [];
let tg = 20;
// grafiche 3D di Blender (../grafiche3d): PNG → video negli asset, rifatti solo se il render è più nuovo
{
  const G3 = path.resolve(DIR, '../grafiche3d'), A3 = path.join(DIR, 'assets/grafiche3d'), ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  const nuovo = (da, a) => !fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(da).mtimeMs;
  fs.mkdirSync(A3, {recursive: true});
  const ultimo = (cart) => path.join(G3, cart, fs.readdirSync(path.join(G3, cart)).filter((f) => /^f\d{4}\.png$/.test(f)).sort().at(-1));
  const r1 = ultimo('rete'), rete = path.join(A3, 'rete.mp4');
  if (nuovo(r1, rete)) ff(['-framerate', '30', '-i', path.join(G3, 'rete', 'f%04d.png'), '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', rete]);
  const c1 = ultimo('chip'), chip = path.join(A3, 'chip.webm'), fine = path.join(A3, 'chip-fine.png');
  if (nuovo(c1, chip)) ff(['-framerate', '30', '-i', path.join(G3, 'chip', 'f%04d.png'), '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '20', '-row-mt', '1', '-auto-alt-ref', '0', chip]);
  if (nuovo(c1, fine)) fs.copyFileSync(c1, fine);
}
const RETE3D_FINE = 30.86;   // fine del render della rete 3D (grafiche3d/rete-ai.py, FINE_T)
const G = (id, a, b, html, cls = '', stile = '') => grafiche.push(`      <div id="${id}" class="clip g ${cls}" data-start="${f3(a)}" data-duration="${f3(b - a)}" data-track-index="${tg++}" data-timeline-label="${id}"${stile ? ` style="${stile}"` : ''}>${html}</div>`);
let SCURI = [];
const suScuro = (t) => SCURI.some(([a, b]) => t >= a - 0.01 && t < b);
const testoSu = (t) => (suScuro(t) ? C.avorio : C.inchiostro);
const entra = (sel, a) => regia.push(`tl.fromTo('${sel}', {opacity: 0, y: 60, scale: 0.9}, {opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.7)'}, ${f3(a)});`);
const esce = (sel, b) => regia.push(`tl.to('${sel}', {opacity: 0, y: -40, duration: 0.2, ease: 'power2.in'}, ${f3(b - 0.22)});`);
const SCOSSA = (sel, a) => regia.push(`tl.to('${sel}', {keyframes: [{x: -9, duration: 0.033}, {x: 9, duration: 0.033}, {x: -6, duration: 0.033}, {x: 0, duration: 0.04}]}, ${f3(a)});`);
const POP = (sel, a, scossa = false) => { regia.push(`tl.fromTo('${sel}', {opacity: 0, scale: 0.6}, {opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2.2)'}, ${f3(a)});`); if (scossa) SCOSSA(sel, a + 0.3); };
const VIA = (sel, a, d = 0.2) => regia.push(`tl.to('${sel}', {opacity: 0, scale: 0.9, duration: ${d}, ease: 'power2.in'}, ${f3(a)});`);
const SFONDO = (id, a, b, colore, griglia = false) => G(id, a, b, '', 'fondo' + (griglia ? ' griglia-f' : ''), `background-color:${colore}`);
const CONTA = (sel, a, da, fino, {dec = 0, gruppi = true, durata = 1.0, ease = 'power2.out'} = {}) =>
  regia.push(`(() => { const o = {v: ${da}}, el = document.querySelector('${sel}'); tl.fromTo(o, {v: ${da}}, {v: ${fino}, duration: ${durata}, ease: '${ease}', immediateRender: false, onUpdate: () => { el.textContent = o.v.toLocaleString('it-IT', {minimumFractionDigits: ${dec}, maximumFractionDigits: ${dec}, useGrouping: ${gruppi}}); }}, ${f3(a)}); })();`);
const TITOLO = (id, a, b, testo, {colore = null, top = 640, size = 150, scossa = false} = {}) => {
  colore ??= testoSu(a);
  G(id, a, b, `<div class="titolo" style="color:${colore};font-size:${size}px">${testo}</div>`, 'blocco' + (suScuro(a) ? ' su-scuro' : ''));
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id}', {opacity: 0, scale: 1.35, filter: 'blur(10px)'}, {opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power4.out'}, ${f3(a)});`);
  if (scossa) SCOSSA('#' + id, a + 0.35);
  esce('#' + id, b);
};
const ETICHETTA = (id, a, b, testo, top = 250) => {
  G(id, a, b, `<span class="tag">${testo}</span>`, 'blocco');
  regia.push(`tl.set('#${id}', {top: ${top}}, ${f3(a)});`);
  regia.push(`tl.fromTo('#${id} .tag', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'power3.out'}, ${f3(a)});`);
  esce('#' + id, b);
};
const DISEGNA = (sel, a, d) => regia.push(`tl.fromTo('${sel}', {strokeDashoffset: (i, el) => +el.getAttribute('stroke-dasharray')}, {strokeDashoffset: 0, duration: ${f3(d)}, ease: 'power2.inOut'}, ${f3(a)});`);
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
// emoji animata di Telegram (Lottie locale assets/emoji/<nome>.js; il seek lo fa l'adattatore Lottie di HyperFrames, loop: true)
const LOTTIE = [];
const EMOJI = (id, nome, a, b, {x, y, size = 200, fr = 0}) => {
  G(id, a, b, `<div id="${id}-l" class="lot"></div>`, 'emo', `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`);
  LOTTIE.push(nome);
  regia.push(`emoji('${id}-l', '${nome}'${fr ? ', ' + fr : ''});`);
  POP('#' + id, a);
  regia.push(`tl.to('#${id}', {opacity: 0, scale: 0.7, duration: 0.18, ease: 'power2.in'}, ${f3(b - 0.2)});`);
};
// generatore pseudo-casuale con seme (determinismo del render)
const rnd = (() => { let s = 20261203; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); })();

// ---------------------------------------------------------------- pagine vere (catture del 03/12/2026 in ../pagine-vere)
const {PAGINA, leggi, inquadra} = creaPagine({G, regia, f3, W, C, DIR, SORGENTE: path.resolve(DIR, '../pagine-vere')});
const PH = leggi('hf-ergo').parole, PL = leggi('hf-licenza').parole, PA = leggi('amazon-ergo').parole;

// ================================================================ SCENE
SCURI = [[0, INTRO_FINE], [T(7), T(13)], [T(13), T(17) + 0.25], [T(27), T(30)], [T(33), T(34)], [T(39), T(41)], [T(43), T(45)], [T(54), DUR]];

// ---- 0-2 «Amazon ha appena creato la AI aperta più forte d'America… te la regala»: intro cinematografica
// (sotto-composizione compositions/intro.html generata da intro.mjs: personaggio rivelato dalla luce, braccio, cubo ERGO di Blender)
const INTRO = creaIntro({DIR, W, H});
// ---- 3-4 «La puoi scaricare gratis, adesso, da internet»: la scheda di download
SFONDO('f-down', INTRO_FINE, T(5), C.carta);
G('down', INTRO_FINE, T(5), `<div class="file-card"><div class="file-ico">{ }</div><div class="file-t"><b>Amazon-FMR/Ergo</b><span>pesi del modello · 626 GB</span></div></div>` +
  `<div class="dl-barra"><i id="dl-fill"></i></div><div class="dl-num"><span id="dl-n">0</span>%</div><div id="prezzo0" class="timbro0">0 €</div><div class="dl-sito">huggingface.co</div>`, 'pieno-trasp');
entra('#down .file-card', INTRO_FINE);
regia.push(`tl.fromTo('#dl-fill', {scaleX: 0}, {scaleX: 1, duration: ${f3(T(5) - INTRO_FINE - 0.3)}, ease: 'power1.inOut'}, ${f3(INTRO_FINE + 0.15)});`);
CONTA('#dl-n', INTRO_FINE + 0.15, 0, 100, {durata: f3(T(5) - INTRO_FINE - 0.3), ease: 'power1.inOut'});
regia.push(`tl.fromTo('#prezzo0', {opacity: 0, scale: 2.4, rotation: 14}, {opacity: 1, scale: 1, rotation: -8, duration: 0.18, ease: 'power4.in'}, ${f3(TP(3, 'gratis') - 0.08)});`);
SCOSSA('#down', TP(3, 'gratis') + 0.12);
EMOJI('e-gratis', 'gratis', TP(3, 'gratis') + 0.1, T(5), {x: 860, y: 330, size: 210});
// ---- 5-6 «Si chiama Ergo, scrive codice da sola, e dentro ha 1.100 miliardi di numeri»
SFONDO('f-ergo', T(5), T(7), C.carta);
G('terminale', T(5), T(6), `<div class="term"><div class="term-b"><i></i><i></i><i></i><span>ergo — agente</span></div>` +
  ['> correggi il bug del pagamento', '  leggo 14 file…', '  modifico checkout.ts', '  test: 212 passati ✓'].map((r, i) => `<div id="tr${i}" class="term-r${i === 3 ? ' ok' : ''}">${r}</div>`).join('') + `</div>`, 'pieno-trasp');
entra('#terminale .term', T(5));
[0, 1, 2, 3].forEach((i) => regia.push(`tl.fromTo('#tr${i}', {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: 0.3, ease: 'steps(14)'}, ${f3(T(5) + 0.25 + i * ((T(6) - T(5) - 0.5) / 4))});`));
TITOLO('t-ergo', TP(5, 'ergo') - 0.08, T(6), 'ERGO', {colore: C.accento, top: 260, size: 190});
G('param', T(6), T(7), `<div class="etichetta">NUMERI DENTRO ERGO</div><div class="numero" style="font-size:190px;color:${C.inchiostro}"><span id="param-n">0</span></div><div class="numero" style="font-size:76px;color:${C.accento}">MILIARDI</div><div class="nota">1,1 trilioni di parametri · scheda del modello, Hugging Face</div>`, 'blocco');
regia.push(`tl.set('#param', {top: 640}, ${f3(T(6))});`); entra('#param', T(6));
CONTA('#param-n', TP(6, '1.100') - 0.1, 0, 1100, {durata: 1.1});
EMOJI('e-esplode', 'esplode', TP(6, '1.100') + 0.9, T(7), {x: 540, y: 1100, size: 230});
// ---- 7-12 capitolo nero: «Ma allora perché…?», «open weight»
SFONDO('f-nero1', T(7), T(13), C.nero, true);
KINETICO(7, C.avorio, C.accento); KINETICO(8, C.avorio, C.accento); KINETICO(9, C.avorio, C.soldi);
EMOJI('e-pensa', 'pensa', T(7) + 0.1, T(10), {x: 540, y: 520, size: 220});
TITOLO('t-motivo', T(10), T(12), 'DUE<br>PAROLE', {colore: C.avorio, top: 560, size: 170});
G('open', T(12), T(13), `<div class="ow"><span id="ow1">OPEN</span><span id="ow2">WEIGHT</span></div><div id="ow-sub" class="ow-sub">PESI APERTI</div>`, 'pieno-trasp');
KINETICI.add(12);
regia.push(`tl.fromTo('#ow1', {opacity: 0, y: 80, scale: 1.3}, {opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power4.out'}, ${f3(TW(12, 0) - 0.05)});`);
regia.push(`tl.fromTo('#ow2', {opacity: 0, y: 80, scale: 1.3}, {opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power4.out'}, ${f3(TW(12, 1) - 0.05)});`);
POP('#ow-sub', TW(12, 1) + 0.35);
// ---- 13-16 «una AI è fatta solo di numeri… si chiamano pesi»: la rete di numeri
SFONDO('f-rete', T(13), T(20), C.carta);
// rete neurale 3D di Blender (grafiche3d/rete-ai.py, William 07/12: «motion graphics migliore e nuova in stile AI»): nodi e archi
// che nascono dal basso, impulsi che salgono, i pesi sugli archi che cambiano durante «l'addestramento» e si accendono su «pesi»
G('f-rete-nero', T(13), T(17) + 0.5, '', 'fondo', 'background-color:#0c0c0f');   // stesso nero del render: la rete ridotta all'88% non mostra bordi
regia.push(`tl.to('#f-rete-nero', {opacity: 0, duration: 0.35, ease: 'power2.inOut'}, ${f3(T(17) + 0.1)});`);
grafiche.push(`      <video id="rete3d" class="clip" src="assets/grafiche3d/rete.mp4" muted playsinline data-start="${f3(T(13))}" data-duration="${f3(RETE3D_FINE - T(13))}" data-track-index="${tg++}" data-timeline-label="rete neurale 3D (Blender)"></video>`);
G('rete', T(13), T(17) + 0.15, `<div id="pesi-tag" class="pesi-tag">PESI</div>`, 'pieno-trasp');
POP('#pesi-tag', TP(16, 'pesi') - 0.05, true);
regia.push(`tl.set('#rete3d', {scale: 0.88, y: -170}, ${f3(T(13))});`);   // rete più in alto: le caption stanno sotto gli ultimi nodi
regia.push(`tl.to('#pesi-tag', {opacity: 0, duration: 0.15}, ${f3(T(17) - 0.05)});`);
// ---- 17-20 «se li tiene chiusi nei suoi server, e tu ci parli da fuori, come a uno sportello»
regia.push(`tl.to('#rete3d', {scale: 0.34, y: -120, borderRadius: 88, duration: 0.55, ease: 'power3.inOut'}, ${f3(T(17))});`);   // la rete diventa il corpo del server (400×640)
G('server', T(17), T(20), `<div id="srv" class="srv"><i></i><i></i><i></i><i></i><div id="srv-porta" class="srv-porta"></div><div id="sportello" class="sportello"></div></div>` +
  `<div id="tu" class="tu">TU</div><div id="bolla1" class="bolla">Mi scrivi una funzione?</div><div id="bolla2" class="bolla r">Ecco qui ✓</div><div class="srv-e">SERVER DELL'AZIENDA</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#srv', {opacity: 0, scale: 0.6}, {opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)'}, ${f3(TP(18, 'chiusi') - 0.15)});`);
regia.push(`tl.fromTo('#server .srv-e', {opacity: 0}, {opacity: 1, duration: 0.3}, ${f3(TP(18, 'server'))});`);
regia.push(`tl.to('#rete3d', {opacity: 0, duration: 0.1}, ${f3(TP(18, 'chiusi') + 0.15)});`);
EMOJI('e-lucchetto', 'lucchetto', TP(18, 'chiusi') + 0.2, T(20), {x: 780, y: 600, size: 170});
POP('#tu', TP(19, 'tu') - 0.05); POP('#bolla1', TP(19, 'parli'));
regia.push(`tl.fromTo('#sportello', {scaleY: 0}, {scaleY: 1, duration: 0.2, ease: 'power3.out'}, ${f3(TP(19, 'sportello') - 0.1)});`);
POP('#bolla2', TP(19, 'sportello') + 0.25);
// ---- 21-24 «Qui invece te li danno: li scarichi, li modifichi, ci costruisci un prodotto e lo puoi pure vendere»
SFONDO('f-dati', T(20), T(24), C.carta);
G('dati', T(20), T(24), `<div class="pacchetto" id="pk"><b>PESI</b><span>1,1 T</span></div>` +
  [['SCARICHI', TP(21, 'scarichi')], ['MODIFICHI', TP(21, 'modifichi')], ['CI COSTRUISCI UN PRODOTTO', TP(22, 'costruisci')], ['LO VENDI', TP(23, 'vendere')]].map(([s], i) => `<div id="chk${i}" class="chk" style="top:${820 + i * 130}px"><i>✓</i>${s}</div>`).join(''), 'pieno-trasp');
regia.push(`tl.fromTo('#pk', {y: -500, opacity: 0, rotation: -12}, {y: 0, opacity: 1, rotation: 0, duration: 0.5, ease: 'back.out(1.4)'}, ${f3(TP(20, 'danno') - 0.15)});`);
[TP(21, 'scarichi'), TP(21, 'modifichi'), TP(22, 'costruisci'), TP(23, 'vendere')].forEach((t, i) => regia.push(`tl.fromTo('#chk${i}', {opacity: 0, x: -80}, {opacity: 1, x: 0, duration: 0.28, ease: 'back.out(1.8)'}, ${f3(t - 0.06)});`));
EMOJI('e-pc', 'pc', TP(21, 'scarichi'), T(23), {x: 870, y: 420, size: 190});
EMOJI('e-sacco', 'sacco', TP(23, 'vendere') - 0.05, T(24), {x: 870, y: 420, size: 200});
// ---- 25-27 «con le altre AI ti prestano la macchina. Qui ti regalano il motore»
// il «motore» è un chip AI 3D di Blender (grafiche3d/chip-ai.py, William 07/12: «icona AI tangibile, in 3D»): video con trasparenza
// di 2 s (cade 0-0,6 s, la scritta AI si accende a 1,48 s), poi resta fermo sull'ultimo fotogramma come immagine
const CHIP = (id, a, b, x, y, lato = 520) => {
  const st = `left:${x}px;top:${y}px;width:${lato}px;height:${lato}px`;
  grafiche.push(`      <video id="${id}" class="clip chip3d" src="assets/grafiche3d/chip.webm" muted playsinline style="${st}" data-start="${f3(a)}" data-duration="${f3(Math.min(2.0, b - a))}" data-track-index="${tg++}" data-timeline-label="chip AI 3D (Blender)"></video>`);
  if (b - a > 2.0) G(id + '-fermo', a + 2.0, b, `<img class="chip3d" src="assets/grafiche3d/chip-fine.png" style="${st}" alt="">`, 'pieno-trasp');
};
SFONDO('f-motore', T(24), T(27), C.carta);
G('auto-motore', T(24), T(27), `<div class="meta sx"><div class="meta-e">LE ALTRE AI</div><div id="presta" class="meta-t">TI PRESTANO<br>LA MACCHINA</div></div>` +
  `<div class="meta dx"><div class="meta-e" style="color:${C.accento}">ERGO</div><div id="regala" class="meta-t" style="color:${C.accento}">TI REGALANO<br>IL MOTORE</div></div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#auto-motore .sx', {opacity: 0, y: 40}, {opacity: 1, y: 0, duration: 0.35}, ${f3(T(24))});`);
EMOJI('e-auto', 'auto', TP(25, 'macchina') - 0.15, T(27), {x: 270, y: 470, size: 230});
EMOJI('e-chiave', 'chiave', TP(25, 'prestano') - 0.05, TP(25, 'macchina') + 0.3, {x: 270, y: 470, size: 200});
POP('#presta', TP(25, 'prestano'));
regia.push(`tl.fromTo('#auto-motore .dx', {opacity: 0, y: 40}, {opacity: 1, y: 0, duration: 0.35}, ${f3(T(26) - 0.05)});`);
CHIP('chip1', T(26), T(27), 550, 330);   // il chip cade sul lato ERGO e si accende su «motore» (1,48 s dopo T(26))
POP('#regala', TP(26, 'motore') - 0.05, true);
// ---- 28-30 capitolo nero: «E perché proprio d'America? La gara vera è con la Cina»
SFONDO('f-nero2', T(27), T(30), C.nero, true);
G('gara', T(27), T(30), `<div class="gara-t">AI APERTE PIÙ FORTI</div>` +
  `<div class="corsia" style="top:700px"><span>USA</span><div class="bar"><i id="b-usa"></i></div></div>` +
  `<div class="corsia" style="top:900px"><span>CINA</span><div class="bar"><i id="b-cina" style="background:${C.rosso}"></i></div></div><div id="gara-n" class="gara-n">OGGI IN TESTA: CINA</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#gara .gara-t', {opacity: 0}, {opacity: 1, duration: 0.3}, ${f3(T(27) + 0.1)});`);
regia.push(`tl.fromTo('#b-usa', {scaleX: 0}, {scaleX: 0.78, duration: 1.4, ease: 'power2.out'}, ${f3(TP(28, 'gara'))});`);
regia.push(`tl.fromTo('#b-cina', {scaleX: 0}, {scaleX: 0.9, duration: 1.4, ease: 'power2.out'}, ${f3(TP(28, 'gara'))});`);
POP('#gara-n', TP(29, 'cinesi') - 0.05, true);
// ---- 31-33 la tabella vera di Amazon: DeepSWE, Kimi K3.1 Pro 77,9 davanti a Ergo 74,2 (#2)
SFONDO('f-pg1', T(30), T(33), C.carta);
PAGINA({id: 'pg1', a: T(30), b: T(33), nome: 'amazon-ergo', sito: 'aboutamazon.com · 1 dicembre 2026',
  cam: [[T(30), ...inquadra([PA.primo])], [TP(31, 'kimi') - 0.2, ...inquadra([PA.deepswe, PA.kimi, PA.e742, PA.rank], 1.7), 0.6]],
  evid: [[TP(30, 'grafici') + 0.1, PA.primo, 'giallo'], [TP(31, 'kimi'), [PA.kimi, PA.k779].flat(), 'rosso'], [TP(32, 'batte'), PA.e742, 'giallo']]});
EMOJI('e-argento', 'argento', TP(32, 'ergo') - 0.1, T(33), {x: 900, y: 1150, size: 200});
// ---- 34 capitolo nero: «la parte più furba»
SFONDO('f-nero3', T(33), T(34), C.nero, true);
KINETICO(33, C.avorio, C.soldi, true);
EMOJI('e-furbo', 'furbo', TP(33, 'furba') - 0.15, T(34), {x: 540, y: 560, size: 230});
// ---- 35-39 «Quel motore pesa 626 gigabyte… il tuo computer non riesce neanche ad accenderlo: servono server enormi»
SFONDO('f-gb', T(34), T(39), C.carta);
G('gb', T(34), T(38), `<div class="gb-riga" style="top:440px"><span>ERGO (FILE)</span><div class="gb-bar"><i id="gb-ergo" style="background:${C.accento}"></i></div><b><span id="gb-n">0</span> GB</b></div>` +
  `<div id="gb-r2" class="gb-riga" style="top:800px"><span>IL TUO PC (MEMORIA)</span><div class="gb-bar"><i id="gb-pc" style="background:${C.inchiostro}"></i></div><b>16 GB</b></div>` +
  `<div id="solo-file" class="tag-sotto">SOLO I FILE</div><div id="pc-ko" class="pc-ko">MEMORIA INSUFFICIENTE</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#gb-ergo', {scaleX: 0}, {scaleX: 1, duration: 0.9, ease: 'power3.out'}, ${f3(TP(34, '626') - 0.1)});`);
CONTA('#gb-n', TP(34, '626') - 0.1, 0, 626, {durata: 0.9});
regia.push(`tl.fromTo('#gb-r2', {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.3}, ${f3(T(36) - 0.1)});`);
regia.push(`tl.fromTo('#gb-pc', {scaleX: 0}, {scaleX: ${f3(16 / 626)}, duration: 0.3, ease: 'power2.out'}, ${f3(T(36) + 0.1)});`);
POP('#solo-file', TP(35, 'file') - 0.1);
regia.push(`tl.to('#solo-file', {opacity: 0, duration: 0.15}, ${f3(T(36) - 0.05)});`);
POP('#pc-ko', TP(37, 'accenderlo') - 0.05, true);
EMOJI('e-fuoco', 'fuoco', TP(37, 'accenderlo'), T(38), {x: 880, y: 330, size: 200});
G('rack', T(38), T(39), [...Array(5)].map((_, i) => `<div id="rk${i}" class="rack" style="left:${80 + i * 188}px"><i></i><i></i><i></i><i></i><i></i><i></i></div>`).join('') + `<div class="rack-e">SERVER ENORMI</div>`, 'pieno-trasp');
[...Array(5)].forEach((_, i) => regia.push(`tl.fromTo('#rk${i}', {opacity: 0, y: 200}, {opacity: 1, y: 0, duration: 0.35, ease: 'back.out(1.5)'}, ${f3(T(38) + i * 0.07)});`));
regia.push(`tl.fromTo('#rack .rack-e', {opacity: 0}, {opacity: 1, duration: 0.25}, ${f3(TP(38, 'enormi') - 0.1)});`);
// ---- 40-41 capitolo nero: «E chi affitta server di mestiere? Amazon.»
SFONDO('f-nero4', T(39), T(41), C.nero, true);
KINETICO(39, C.avorio, C.accento);
TITOLO('t-amazon', T(40), T(41), 'AMAZON', {colore: C.soldi, top: 700, size: 190, scossa: true});
KINETICI.add(40);
EMOJI('e-soldi', 'soldi', TW(40, 0) + 0.2, T(41), {x: 540, y: 1080, size: 240});
// ---- 42-46 la pagina vera: Ergo su Amazon Bedrock a 1 $ e 3 $ per milione di token
SFONDO('f-pg2', T(41), T(45), C.carta);
const PG2 = PAGINA({id: 'pg2', a: T(41), b: T(45), nome: 'hf-ergo', sito: 'huggingface.co · scheda del modello',
  cam: [[T(41), ...inquadra([PH.titolo, PH.params])], [TP(42, 'accesa') - 0.1, ...inquadra([PH.bedrock, PH.output], 1.5), 0.6]],
  evid: [[TP(42, 'cloud'), PH.bedrock, 'giallo']]});
// Il prezzo si stacca dalla pagina vera e diventa un flusso TU -> cubo di Ergo, con le barre 1:3 (prova approvata da William, 08/12/2026).
// I ritagli sono pezzi della cattura a 4x (assets/prezzi/ritaglio-*.png): partono esattamente dalla loro riga sullo schermo.
{
  const tD = TP(43, 'dollaro'), tT = TP(44, 'tre'), a = T(43), b = T(45);
  const KP = 1620 / 1720, PADP = [16, 24], SCP = 1.25;   // misura dei ritagli come nella prova: immagine 4x ridotta a 0,942
  const RIT = [{id: 'px-r1', src: 'assets/prezzi/ritaglio-1.png', css: [31, 3014], w: 754 * KP, h: 112 * KP},
    {id: 'px-r3', src: 'assets/prezzi/ritaglio-3.png', css: [140, 3045], w: 794 * KP, h: 112 * KP}];
  // posizione sullo schermo del punto della pagina, con la deriva lenta di PAGINA (scala 1 -> 1,025 attorno a 540, 540)
  const suSchermo = (t, pt) => { const [x, y] = PG2.aSchermo(t, pt), d = 1 + 0.025 * (t - T(41)) / (T(45) - T(41)); const k = (PG2.aSchermo(t, [pt[0] + 100, pt[1]])[0] - x) / 100; return [540 + (x - 540) * d, 540 + (y - 540) * d, k * d]; };
  const ritHTML = RIT.map((r) => `<div id="${r.id}" class="px-rit"><img src="${r.src}" alt="" style="width:${f3(r.w)}px;height:${f3(r.h)}px"><i class="px-sott"></i></div>`).join('');
  const IN = ['un', 'dol', 'laro', 'ogni', 'mil', 'ione', 'di', 'token'], OUT = ['tre', 'per', 'ogni', 'mil', 'ione', 'che', 'ti', 'ris', 'pon', 'de'];
  G('prezzi', a, b, `<div id="px-velo" class="px-velo"></div>${ritHTML}<div id="px-schema" class="px-schema">` +
    `<svg id="px-tu" class="px-tu" viewBox="0 0 170 170"><circle cx="85" cy="85" r="80" fill="none" stroke="${C.avorio}" stroke-width="6"/><circle cx="85" cy="66" r="26" fill="${C.avorio}"/><path d="M38 136 Q85 84 132 136" fill="${C.avorio}"/></svg>` +
    `<img id="px-ergo" class="px-ergo" src="assets/prezzi/cubo-ergo.png" alt="Ergo"><div class="px-eti" style="left:130px">TU</div><div class="px-eti" style="left:780px">AMAZON</div><div id="px-corsia" class="px-corsia"></div>` +
    `<div id="px-in">${IN.map((t, i) => `<div id="px-gi${i}" class="px-g" data-layout-allow-occlusion style="top:612px;background:${C.avorio}">${t}</div>`).join('')}</div>` +
    `<div id="px-out">${OUT.map((t, i) => `<div id="px-go${i}" class="px-g" data-layout-allow-occlusion style="top:${i % 2 ? 724 : 676}px;background:${C.soldi}">${t}</div>`).join('')}</div>` +
    `<div id="px-b1-riga" class="px-riga" style="top:880px"><span>CHE LE MANDI</span><div class="px-pista"><b id="px-b1" style="width:273px;background:${C.avorio}"></b></div><div id="px-v1" class="px-val">1 $</div></div>` +
    `<div id="px-b3-riga" class="px-riga" style="top:1080px"><span>CHE TI RISPONDE</span><div class="px-pista"><b id="px-b3" style="width:820px;background:${C.soldi}"></b><i class="px-tacca" style="left:271px"></i><i class="px-tacca" style="left:544px"></i></div><div id="px-v3" class="px-val" style="color:${C.soldi}"><span id="px-n3">1</span> $</div></div></div>`, 'pieno-trasp');
  // la pagina si attenua sotto le caption (che diventano chiare: T(43)-T(45) è in SCURI)
  regia.push(`tl.fromTo('#px-velo', {opacity: 0}, {opacity: 0.8, duration: 0.45, ease: 'power2.out'}, ${f3(a)});`,
    `tl.fromTo('#pg2-drift', {filter: 'blur(0px)'}, {filter: 'blur(7px)', duration: 0.6, ease: 'power2.out', immediateRender: false}, ${f3(a)});`,
    `tl.to('#pg2 .pg-sito', {opacity: 0, duration: 0.25}, ${f3(a)});`);
  // ritagli: compaiono sopra la loro riga e volano al centro in alto
  const stacca = (r, t, yArrivo) => {
    const [x, y, k] = suSchermo(t, r.css), sc0 = k / (4 * KP);           // scala che riproduce la dimensione sulla pagina
    const x0 = x - PADP[1] * sc0, y0 = y - PADP[0] * sc0, larg = r.w + PADP[1] * 2;
    regia.push(`tl.set('#${r.id}', {x: ${f3(x0)}, y: ${f3(y0)}, scale: ${f3(sc0)}, transformOrigin: '0 0', opacity: 1}, ${f3(t)});`,
      `tl.to('#${r.id}', {x: ${f3((W - larg * SCP) / 2)}, y: ${f3(yArrivo)}, scale: ${SCP}, boxShadow: '0 30px 60px rgba(0,0,0,0.45)', duration: 0.55, ease: 'power4.out'}, ${f3(t + 0.04)});`,
      `tl.fromTo('#${r.id} .px-sott', {scaleX: 0}, {scaleX: 1, duration: 0.25, ease: 'power3.out'}, ${f3(t + 0.5)});`);
  };
  stacca(RIT[0], tD, 230);
  regia.push(`tl.to('#px-r1', {y: 90, scale: 1.0, x: ${f3((W - (RIT[0].w + PADP[1] * 2)) / 2)}, opacity: 0.55, duration: 0.45, ease: 'power3.inOut'}, ${f3(tT - 0.05)});`);
  stacca(RIT[1], tT, 250);
  // schema TU -> cubo
  regia.push(`tl.fromTo('#px-tu', {opacity: 0, x: -60}, {opacity: 1, x: 0, duration: 0.4, ease: 'power4.out'}, ${f3(tD + 0.35)});`,
    `tl.fromTo('#px-ergo', {opacity: 0, x: 60}, {opacity: 1, x: 0, duration: 0.4, ease: 'power4.out'}, ${f3(tD + 0.45)});`,
    `tl.fromTo('#px-schema .px-eti', {opacity: 0}, {opacity: 0.75, duration: 0.3}, ${f3(tD + 0.45)});`,
    `tl.fromTo('#px-corsia', {scaleX: 0}, {scaleX: 1, duration: 0.4, ease: 'power3.inOut'}, ${f3(tD + 0.5)});`);
  IN.forEach((_, i) => { const t = tD + 0.75 + i * 0.19;
    regia.push(`tl.fromTo('#px-gi${i}', {x: 330, opacity: 0}, {x: 720, duration: 1.0, ease: 'none'}, ${f3(t)});`, `tl.to('#px-gi${i}', {opacity: 1, duration: 0.12}, ${f3(t)});`,
      `tl.to('#px-gi${i}', {opacity: 0, scale: 0.5, duration: 0.14, ease: 'power2.in'}, ${f3(t + 0.88)});`); });
  regia.push(`tl.fromTo('#px-ergo', {scale: 1}, {scale: 1.06, duration: 0.09, yoyo: true, repeat: 7, ease: 'sine.inOut', immediateRender: false}, ${f3(tD + 1.7)});`,
    `tl.fromTo('#px-b1-riga', {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.3, ease: 'power3.out'}, ${f3(tD + 0.9)});`,
    `tl.fromTo('#px-b1', {scaleX: 0}, {scaleX: 1, duration: 0.7, ease: 'power2.out'}, ${f3(tD + 1.1)});`,
    `tl.fromTo('#px-v1', {opacity: 0, x: -20}, {opacity: 1, x: 0, duration: 0.25, ease: 'back.out(2)'}, ${f3(tD + 1.7)});`,
    `tl.to('#px-in', {opacity: 0.3, duration: 0.3}, ${f3(tT)});`);
  OUT.forEach((_, i) => { const t = tT + 0.1 + i * 0.1;
    regia.push(`tl.fromTo('#px-go${i}', {x: 700, opacity: 0}, {x: 330, duration: 0.6, ease: 'none'}, ${f3(t)});`, `tl.to('#px-go${i}', {opacity: 1, duration: 0.08}, ${f3(t)});`,
      `tl.to('#px-go${i}', {opacity: 0, scale: 0.5, duration: 0.1, ease: 'power2.in'}, ${f3(t + 0.5)});`); });
  regia.push(`tl.fromTo('#px-tu', {scale: 1}, {scale: 1.06, duration: 0.08, yoyo: true, repeat: 9, ease: 'sine.inOut', immediateRender: false}, ${f3(tT + 0.6)});`,
    `tl.fromTo('#px-b3-riga', {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.3, ease: 'power3.out'}, ${f3(tT + 0.15)});`,
    `tl.fromTo('#px-b3', {scaleX: 0}, {scaleX: 1, duration: 1.0, ease: 'power2.inOut'}, ${f3(tT + 0.3)});`,
    `(() => { const o = {v: 0}; tl.fromTo(o, {v: 0}, {v: 3, duration: 1.0, ease: 'power2.inOut', onUpdate: () => { document.getElementById('px-n3').textContent = Math.max(1, Math.floor(o.v + 0.02)); }}, ${f3(tT + 0.3)}); })();`,
    `tl.fromTo('#px-v3', {opacity: 0}, {opacity: 1, duration: 0.15}, ${f3(tT + 0.35)});`,
    `tl.fromTo('#px-v3', {scale: 1.6, rotation: -8}, {scale: 1, rotation: 0, duration: 0.28, ease: 'back.out(3)', immediateRender: false}, ${f3(tT + 1.3)});`);
  SCOSSA('#px-schema', tT + 1.32);
}
// ---- 47-50 il chip nuovo: Trainium3SR, per far rispondere le AI più in fretta
SFONDO('f-chip', T(45), T(49), C.carta);
G('chip', T(45), T(49), `<div id="chip-c" class="chip-c">${[...Array(10)].map((_, i) => `<i style="left:${40 + i * 52}px;top:-34px"></i><i style="left:${40 + i * 52}px;bottom:-34px"></i><i class="v" style="top:${40 + i * 52}px;left:-34px"></i><i class="v" style="top:${40 + i * 52}px;right:-34px"></i>`).join('')}<b>TRAINIUM<br>3SR</b><span>AWS</span></div>` +
  `<div class="chip-e">NUOVO CHIP · PRESENTATO IL 1/12/2026</div><div id="chip-v" class="chip-v">RISPOSTE PIÙ VELOCI</div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#chip-c', {opacity: 0, scale: 0.4, rotation: -20}, {opacity: 1, scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(1.6)'}, ${f3(TP(46, 'chip') - 0.1)});`);
regia.push(`tl.fromTo('#chip .chip-e', {opacity: 0}, {opacity: 1, duration: 0.3}, ${f3(TP(46, 'trainium'))});`);
regia.push(`tl.fromTo('#chip-c', {boxShadow: '0 0 0px rgba(47,107,255,0)'}, {boxShadow: '0 0 90px rgba(47,107,255,0.7)', duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut'}, ${f3(T(47))});`);
POP('#chip-v', TP(47, 'rispondere') - 0.1, true);
EMOJI('e-razzo', 'razzo', TP(48, 'fretta') - 0.1, T(49), {x: 860, y: 1170, size: 210});
// ---- 51-53 la licenza vera: oltre 20 milioni di dollari, se la rivendi come servizio, serve un accordo con Amazon
SFONDO('f-pg3', T(49), T(52), C.carta);
PAGINA({id: 'pg3', a: T(49), b: T(52), nome: 'hf-licenza', sito: 'huggingface.co · licenza di Ergo',
  cam: [[T(49), ...inquadra([PL.titolo, PL.gratis])], [TP(49, 'servizio') - 0.2, ...inquadra([PL.maas, PL.soglia], 1.5), 0.6]],
  evid: [[TP(49, 'servizio'), PL.maas, 'giallo'], [TP(50, '20'), PL.soglia, 'rosso']]});
// ---- 54-55 «il motore è gratis, la benzina la vendono loro»
SFONDO('f-benzina', T(52), T(54), C.carta);
CHIP('chip2', T(52), T(54), -30, 220);
G('benzina', T(52), T(54), `<div class="meta sx"><div id="m-gratis" class="cartello" style="background:${C.verde}">GRATIS</div></div>` +
  `<div class="meta dx"><svg id="pompa" class="pompa" viewBox="0 0 300 460"><g fill="none" stroke="${C.inchiostro}" stroke-width="14" stroke-linejoin="round"><rect x="40" y="40" width="160" height="380" rx="20" fill="${C.soldi}"/><rect x="70" y="80" width="100" height="80" rx="8" fill="#fff"/><path d="M200 150 L250 170 L250 330 Q250 370 220 360"/></g></svg>` +
  `<div class="contatore"><span id="pompa-n">0,00</span> $</div><div id="m-loro" class="cartello" style="background:${C.soldi}">LORO</div></div>`, 'pieno-trasp');
regia.push(`tl.fromTo('#benzina .sx', {opacity: 0, x: -80}, {opacity: 1, x: 0, duration: 0.35, ease: 'power3.out'}, ${f3(T(52))});`);
POP('#m-gratis', TP(52, 'gratis') - 0.05, true);
regia.push(`tl.fromTo('#benzina .dx', {opacity: 0, x: 80}, {opacity: 1, x: 0, duration: 0.35, ease: 'power3.out'}, ${f3(T(53) - 0.05)});`);
CONTA('#pompa-n', T(53), 0, 999.99, {dec: 2, durata: f3(T(54) - T(53)), ease: 'power1.in'});
POP('#m-loro', TP(53, 'loro') - 0.05, true);
EMOJI('e-ali', 'ali', TP(53, 'benzina'), T(54), {x: 820, y: 300, size: 190});
// ---- 56-58 capitolo nero: «chiediti chi ti vende la benzina»
SFONDO('f-nero5', T(54), DUR, C.nero, true);
TITOLO('t-chi', T(54) + 0.05, DUR, 'CHI TI VENDE<br>LA BENZINA?', {colore: C.avorio, top: 560, size: 100});
regia.push(`tl.to('#t-chi .titolo', {color: '${C.soldi}', duration: 0.15}, ${f3(TP(56, 'benzina') - 0.05)});`);
EMOJI('e-occhi', 'occhi', TP(56, 'chiediti') - 0.1, DUR, {x: 540, y: 1000, size: 210});

// scuro sotto le caption e vignettatura solo sui capitoli neri
regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 0}, 0);`);
for (const [a, b] of SCURI.filter(([a]) => a > 0)) regia.push(`tl.set(['#scrim', '#vignetta'], {opacity: 1}, ${f3(a)});`, `tl.set(['#scrim', '#vignetta'], {opacity: 0}, ${f3(b)});`);

// ---------------------------------------------------------------- caption: frase in fantasma, parole che atterrano, evidenziatore
const capHTML = [];
const CAP_INTRO_TOP = 720;
CAP.forEach((g, gi) => {
  if (KINETICI.has(gi)) return;
  const chiaro = !suScuro(g.start), testo = chiaro ? C.inchiostro : C.avorio;
  const size = g.testo.length <= 20 ? 56 : g.testo.length <= 34 ? 50 : 46;
  // intro 3D (William 07/12): mano e cubo stanno all'altezza delle caption, che salgono sul petto (fra cravatta e cubo);
  // una caption che continua dopo lo stacco torna al suo posto quando parte la scena del download
  const inIntro = g.start < INTRO_FINE - 0.01, suPetto = inIntro ? `;top:${CAP_INTRO_TOP}px` : '';
  if (inIntro && g.end > INTRO_FINE) regia.push(`tl.set('#${g.id}', {top: 1390}, ${f3(INTRO_FINE)});`);
  capHTML.push(`      <div id="${g.id}" class="clip cap" data-start="${g.start}" data-duration="${f3(g.end - g.start)}" data-track-index="12" data-timeline-label="caption" data-layout-allow-safe-zone style="font-size:${size}px${suPetto}"${chiaro ? ' data-chiaro' : ''}><div class="ci">${g.words.map((w, j) => `<span id="${g.id}w${j}" class="cw"><span id="${g.id}h${j}" class="hl"></span><span id="${g.id}t${j}" class="tx" style="color:${w.k ? (chiaro ? C.pill : C.giallo) : testo}">${w.t}</span></span>`).join('')}</div></div>`);
  const colore = (w, ch) => w.k ? (ch ? C.pill : C.giallo) : (ch ? C.inchiostro : C.avorio);
  const cambio = suScuro(g.start) !== suScuro(g.end - 0.02) ? [INTRO_FINE, ...SCURI.flat()].find((t) => t > g.start && t < g.end) ?? null : null;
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
    // il fondo cambia a metà frase (stacco dell'intro): le parole già dette prendono il colore del fondo nuovo
    if (cambio !== null && (we + 0.16 <= cambio || ws >= cambio)) regia.push(`tl.set('#${g.id}t${j}', {color: '${colore(w, !suScuro(cambio))}'}, ${f3(cambio)});`);
    if (w.k && esceA - ws > 0.4) regia.push(`tl.to('${Wd}', {scale: 1, duration: ${f3(Math.min(0.22, esceA - ws - 0.28))}, ease: 'power2.out'}, ${f3(ws + 0.28)});`);
    if (g.end < DUR - 0.35) regia.push(`tl.to('${Wd}', {opacity: 0, y: -22, filter: 'blur(4px)', duration: 0.16, ease: 'power2.in'}, ${f3(g.end - 0.18 + j * 0.02)});`);
  });
});

// ---------------------------------------------------------------- audio: voce, musica per capitolo, un clip per effetto
// Tracce separate (regola di William): voce 70, musica 71-73, effetti dalla 74 in su (una corsia per sovrapposizione).
const audioHTML = [], CREDITI_MUSICA = [];
let nEff = 0, nCorsie = 0;
{
  const MUS = path.resolve(DIR, '../audio/musica'), AUD = path.join(DIR, 'assets/audio');
  const VOCE_VOL = +(process.env.VOCE_VOL || 0.95);
  audioHTML.push(`      <audio id="voce" class="clip" src="assets/audio/voce.wav" data-start="0" data-duration="${f3(Math.min(DUR, TAGLIO_VOCE))}" data-fade-out="0.04" data-track-index="70" data-volume="${VOCE_VOL}" data-timeline-label="voce (../voice/voce-montata.wav, +3,8 dB)"></audio>`);
  // musica scelta da William l'08/12/2026 col metodo nuovo (proposte-musica.md, scaricata con sistema-audio/scarica_musica.py in ../audio/musica)
  // [nome, file, inizio nel brano, inizio, fine, LUFS, fade-in, fade-out, titolo, credito]
  const TRATTI = [
    ['curiosa', 'No-Copyright-Electronic-Cinematic-Trailer-Background-Music-Solaris-by-.mp3', 0, INTRO_FINE - 0.15, T(13) + 0.4, -30, 0.3, 0.5, 'Solaris (ArcticFoxMusic)',
      'Music: Solaris by ArcticFoxMusic · https://youtu.be/9xAc9MUCUBc'],
    // Grieg: il crescendo del brano (60-100 s) arriva nel pieno sulla «gara» con la Cina (45,7 s del reel)
    ['indagine', 'Hall-of-the-Mountain-King.mp3', 62, T(13), T(33) + 0.4, -30, 0.4, 0.6, 'In the Hall of the Mountain King (Kevin MacLeod)',
      '"Hall of the Mountain King" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/'],
    ['tesa', 'Moonlight-Sonata-Beethoven.mp3', 0, T(33), DUR, -30, 0.6, 1.2, 'Moonlight Sonata (Beethoven, YouTube Audio Library)',
      'Music: Moonlight Sonata - Beethoven (YouTube Audio Library) https://youtu.be/q91NKLjxXyg'],
  ];
  TRATTI.forEach(([nome, file, da, a, b, lufs, fi, fo, titolo, credito], k) => {
    const out = path.join(AUD, `musica-${nome}.wav`), d = f3(b - a), src = path.join(MUS, file), stamp = out + '.src';
    const chiave = JSON.stringify([da, d, lufs, fi, fo, fs.statSync(src).mtimeMs]);
    if (!fs.existsSync(out) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== chiave) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(da), '-t', String(d), '-i', src, '-af', `loudnorm=I=${lufs}:TP=-3:LRA=11,afade=t=in:d=${fi},afade=t=out:st=${f3(d - fo)}:d=${fo}`, '-ar', '48000', '-ac', '2', out]);
      fs.writeFileSync(stamp, chiave);
    }
    audioHTML.push(`      <audio id="musica-${nome}" class="clip" src="assets/audio/musica-${nome}.wav" data-start="${f3(a)}" data-duration="${d}" data-track-index="${71 + k}" data-volume="1" data-timeline-label="musica ${nome}: ${titolo}"></audio>`);
    CREDITI_MUSICA.push(credito);
  });
  const LIV = {accento: -9, normale: -14, tenue: -20};
  // i gainDb del planner sono tarati su una voce grezza a circa -25 LUFS (prova e2e del sistema audio, voce -25,3 LUFS);
  // la voce montata qui misura -17,2 LUFS: +8 dB agli effetti mantengono lo stesso rapporto voce/effetti del sistema
  const SFX_GAIN = 10 ** ((process.env.SFX_DB != null ? +process.env.SFX_DB : 8) / 20);
  const SFXL = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/sfx.json'), 'utf8'));
  const ticks = (t0, n, durata, nota) => [...Array(n)].map((_, i) => [['tick001', 'tick002', 'tick004'][i % 3], t0 + durata * (1 - Math.sqrt(1 - (i + 1) / n)), 'tenue', null, `${nota} ${i + 1}`]);
  const Wh = ['whoosh-corto-1', 'whoosh-corto-4', 'whoosh-corto-8'], SW = ['swoosh-1', 'swoosh-2', 'swoosh-7'];
  let nw = 0, ns = 0;
  const taglio = (t, nota, liv = 'normale') => [Wh[nw++ % 3], t - 0.22, liv, 0.9, nota];
  const arriva = (t, nota, liv = 'tenue') => [SW[ns++ % 3], t - 0.08, liv, 0.7, nota];
  const EFF = [
    ...INTRO.EFF,
    ['typing', INTRO_FINE + 0.15, 'tenue', 1.0, 'scarica'], ['colpo', TP(3, 'gratis') - 0.06, 'accento', 1.0, 'timbro 0 €'],
    taglio(T(5), 'terminale'), ['typing', T(5) + 0.25, 'tenue', 1.4, 'Ergo scrive codice'], ['swish-veloce', TP(5, 'ergo') - 0.12, 'normale', null, 'ERGO'],
    arriva(T(6), 'numeri'), ...ticks(TP(6, '1.100') - 0.1, 14, 1.1, 'parametri'), ['pop-bolla', TP(6, '1.100') + 0.9, 'tenue', null, 'testa che esplode'],
    ['whoosh-profondo', T(7) - 0.3, 'accento', 1.8, 'stacco al nero'], ['popup', T(7) + 0.1, 'tenue', null, 'pensa'],
    ['swish-veloce', T(10) - 0.1, 'normale', null, 'due parole'], ['colpo', TW(12, 0) - 0.05, 'normale', 1.0, 'OPEN'], ['colpo', TW(12, 1) - 0.05, 'accento', 1.2, 'WEIGHT'],
    taglio(T(13), 'la rete', 'normale'), ...[...Array(5)].map((_, i) => ['pop-bolla', T(13) + 0.1 + i * 0.22, 'tenue', null, `strato ${i + 1}`]), arriva(T(13) + 0.35, 'si disegnano gli archi'),
    ['sparkle', TP(14, 'numeri') - 0.1, 'tenue', 1.0, 'i numeri sugli archi'], ['colpo', TP(16, 'pesi') - 0.05, 'normale', 1.0, 'PESI'],
    arriva(T(17), 'la rete entra nel server', 'normale'), ['hud01', TP(18, 'chiusi') - 0.15, 'normale', null, 'server chiuso'], ['click02', TP(18, 'chiusi') + 0.2, 'normale', null, 'lucchetto'],
    ['popup', TP(19, 'parli'), 'tenue', null, 'domanda'], ['switch16', TP(19, 'sportello') - 0.1, 'normale', null, 'sportello'], ['notif', TP(19, 'sportello') + 0.25, 'tenue', null, 'risposta'],
    taglio(T(20), 'i pesi arrivano'), ['colpo', TP(20, 'danno') + 0.3, 'normale', 0.8, 'pacchetto'],
    ...[TP(21, 'scarichi'), TP(21, 'modifichi'), TP(22, 'costruisci')].map((t, i) => ['confirm003', t - 0.06, 'tenue', null, `voce ${i + 1}`]), ['cassa', TP(23, 'vendere') - 0.06, 'normale', null, 'lo vendi'],
    taglio(T(24), 'macchina e motore'), ['click02', TP(25, 'prestano'), 'tenue', null, 'chiavi'], arriva(T(26) - 0.1, 'il chip cade', 'normale'), ['click02', T(26) + 0.38, 'tenue', null, 'il chip atterra'], ['colpo', TP(26, 'motore') - 0.05, 'accento', 1.2, 'IL MOTORE'],
    ['whoosh-profondo', T(27) - 0.3, 'accento', 1.8, 'stacco al nero'], ['riser', TP(28, 'gara'), 'tenue', 1.4, 'la gara'], ['colpo', TP(29, 'cinesi') - 0.05, 'normale', 1.2, 'Cina in testa'],
    taglio(T(30), 'la pagina di Amazon'), arriva(TP(31, 'kimi') - 0.8, 'la camera sulla tabella', 'normale'), ['swish-veloce', TP(31, 'kimi') - 0.1, 'normale', null, 'Kimi'], ['pop-bolla', TP(32, 'ergo') - 0.1, 'normale', null, 'Ergo secondo'],
    ['whoosh-profondo', T(33) - 0.3, 'accento', 1.8, 'stacco al nero'], ['popup', TP(33, 'furba') - 0.15, 'normale', null, 'faccia furba'],
    taglio(T(34), 'i gigabyte'), ...ticks(TP(34, '626') - 0.1, 12, 0.9, '626 GB'), ['pop-bolla', TP(35, 'file') - 0.1, 'tenue', null, 'solo i file'],
    arriva(T(36) - 0.1, 'il tuo PC'), ['subdrop02', TP(37, 'accenderlo') - 0.05, 'normale', 1.2, 'memoria insufficiente'],
    ...[...Array(5)].map((_, i) => ['colpo', T(38) + i * 0.07 + 0.25, 'tenue', 0.5, `server ${i + 1}`]),
    ['whoosh-profondo', T(39) - 0.3, 'accento', 1.8, 'stacco al nero'], ['colpo', T(40) + 0.1, 'accento', 1.4, 'AMAZON'], ['cassa', T(40) + 0.3, 'normale', null, 'soldi'],
    taglio(T(41), 'la pagina di Hugging Face'), arriva(TP(42, 'accesa') - 0.7, 'la camera sui prezzi', 'normale'), ['cassa', TP(43, 'dollaro') - 0.05, 'normale', null, '1 $'], ['cassa', TP(44, 'tre') - 0.05, 'normale', null, '3 $'],
    taglio(T(45), 'il chip'), ['revriser', TP(46, 'chip') - 0.6, 'tenue', 0.8, 'arriva il chip'], ['colpo', TP(46, 'chip') + 0.3, 'normale', 1.0, 'chip'], ['hud03', T(47), 'tenue', null, 'il chip si accende'], ['whip', TP(48, 'fretta') - 0.15, 'normale', null, 'più in fretta'],
    taglio(T(49), 'la licenza'), arriva(TP(49, 'servizio') - 0.8, 'la camera sulla soglia', 'normale'), ['colpo', TP(50, '20') - 0.05, 'normale', 1.2, '20 milioni'],
    taglio(T(52), 'motore e benzina'), ['colpo', TP(52, 'gratis') - 0.05, 'normale', 1.0, 'GRATIS'], arriva(T(53) - 0.05, 'la pompa'), ['ticchettio', T(53), 'tenue', f3(T(54) - T(53)), 'il contatore della pompa'], ['cassa', TP(53, 'loro') - 0.05, 'accento', null, 'LORO'],
    ['whoosh-profondo', T(54) - 0.3, 'accento', 1.8, 'stacco al nero'], ['swish-veloce', T(54) - 0.05, 'normale', null, 'chi ti vende la benzina'],
  ];
  // ---- NUOVO METODO (William 07/12/2026): la lista qui sopra descrive solo i MOMENTI visivi. Ogni momento diventa un evento
  // semantico (eventType di sistema-audio/config/regole-sfx.json) in dati/scheda-audio.json; `audio.cmd plan` sceglie i suoni
  // dal pacchetto UR.FASTEDITOR con densità, voce e tono; qui si monta il piano, un <audio> per cue su corsie separate.
  const tipo = ([k, , liv, , nota]) => {
    if (/stacco al nero/.test(nota)) return 'section_change';
    if (/camera|dentro il cubo/.test(nota)) return 'camera_transition';
    if (/^(tick|ticchettio)/.test(k)) return 'counter_complete';
    if (k === 'cassa' || /€|\$|milioni|GB|gigabyte/.test(nota)) return 'cifra_forte';
    if (k === 'subdrop02' || (k === 'colpo' && liv === 'accento')) return 'cinematic_impact';
    if (k === 'colpo') return 'emphasis';
    if (/^whoosh-corto/.test(k)) return 'transition_cut';
    if (/^swoosh/.test(k)) return 'text_enter';
    if (/^whoosh-cine/.test(k)) return 'camera_transition';
    if (k === 'whip') return 'whip_pan';
    if (k === 'swish-veloce') return 'fast_zoom';
    if (/^(riser|revriser)$/.test(k)) return 'scale_up';
    if (/^hud/.test(k)) return 'glitch';
    if (k === 'sparkle') return 'light_flash';
    if (k === 'glass002') return 'collision';
    if (/atterra/.test(nota)) return 'collision';
    if (k === 'notif') return 'notification';
    if (/^(pop-bolla|popup)$/.test(k)) return 'object_appear';
    if (/^(typing|click02|switch16|select02|confirm003)$/.test(k)) return 'ui_click';
    if (/^(rumble|windy)$/.test(k)) return 'scene_reveal';
    return 'text_enter';
  };
  // i contatori hanno un solo evento, all'arrivo (niente tick a ogni numero)
  const EVENTI = [], visti = new Set();
  EFF.sort((x, y) => x[1] - y[1]).forEach((e) => {
    const nota = e[4].replace(/ \d+$/, ''), et = tipo(e);
    if (et === 'counter_complete') { const chiave = 'c:' + nota; const ult = EFF.filter((x) => x[4].replace(/ \d+$/, '') === nota).at(-1); if (visti.has(chiave)) return; visti.add(chiave); EVENTI.push([et, ult[1] + (ult[3] || 0) * (e[0] === 'ticchettio' ? 1 : 0), nota]); return; }
    EVENTI.push([et, e[1], e[4], e[5]]);
  });
  const scheda = {revision: 'amazon-ergo-v0.6-audio', width: W, height: H, tono: 'informativo',
    gancio: {fino_ms: Math.round(INTRO.GANCIO_FINE * 1000), minGapSeconds: 0.12, maxPerTenSeconds: 14, gainDb: 3},   // William 08/12: i primi secondi tengono chi scorre
    scenes: [{id: 'S1', start_ms: 0, end_ms: Math.round(DUR * 1000), objective: 'reel Amazon Ergo', composition: 'reel 9:16', family: 'reel', acceptance: 'suoni del pacchetto sotto la voce',
      events: EVENTI.sort((a, b) => a[1] - b[1]).map(([eventType, t, nota], i) => ({id: 'E' + String(i + 1).padStart(3, '0'), eventType, target: nota, start_ms: Math.max(0, Math.round(t * 1000)), end_ms: Math.max(0, Math.round(t * 1000)) + 300}))}]};
  // finestre di parlato dalle parole della voce montata (unite se distano meno di 0,25 s)
  const fin = [];
  CAP.flatMap((g) => g.words).forEach((w) => { if (fin.length && w.start - fin.at(-1)[1] < 0.25) fin.at(-1)[1] = Math.max(fin.at(-1)[1], w.end); else fin.push([w.start, w.end]); });
  const SCH = path.join(DIR, 'dati/scheda-audio.json'), FIN_V = path.join(DIR, 'dati/finestre-voce.json'), PIANO = path.join(DIR, 'dati/piano-sfx.json');
  const schedaTxt = JSON.stringify(scheda, null, 1), finTxt = JSON.stringify(fin.map(([a, b]) => [f3(a), f3(b)]));
  const cambiata = !fs.existsSync(SCH) || fs.readFileSync(SCH, 'utf8') !== schedaTxt || !fs.existsSync(FIN_V) || fs.readFileSync(FIN_V, 'utf8') !== finTxt;
  fs.writeFileSync(SCH, schedaTxt); fs.writeFileSync(FIN_V, finTxt);
  const SA = path.resolve(DIR, '../../sistema-audio');
  const PINS_MANO = path.join(DIR, 'dati/pins-sfx.json');   // correzioni manuali {eventId: assetId}, solo pacchetto (facoltativo)
  const PINS = path.join(DIR, 'dati/pins-auto.json');       // + suoni fissati nella lista (6° campo, per nota: gli id cambiano se si aggiungono eventi)
  const pinNota = {}; EVENTI.forEach(([, , nota, asset]) => { if (asset) pinNota[nota] = asset; });
  const pinsTot = {...Object.fromEntries(scheda.scenes[0].events.filter((e) => pinNota[e.target]).map((e) => [e.id, pinNota[e.target]])),
    ...(fs.existsSync(PINS_MANO) ? JSON.parse(fs.readFileSync(PINS_MANO, 'utf8')) : {})};
  const pinsTxt = JSON.stringify(pinsTot, null, 1), pinsCambiati = !fs.existsSync(PINS) || fs.readFileSync(PINS, 'utf8') !== pinsTxt;
  fs.writeFileSync(PINS, pinsTxt);
  if (cambiata || pinsCambiati || !fs.existsSync(PIANO) || process.env.RIPIANIFICA) {
    const arg = [path.join(SA, 'audio.py'), 'plan', SCH, '--fps', String(FPS), '--voice-windows', FIN_V, '--progetto', 'amazon-ergo-video', '--out', PIANO];
    if (fs.existsSync(PINS)) arg.push('--pins', PINS);
    execFileSync(path.join(process.env.APPDATA, 'uv/python/cpython-3.11-windows-x86_64-none/python.exe'), arg, {stdio: ['ignore', 'ignore', 'inherit'], env: {...process.env, PYTHONIOENCODING: 'utf-8'}});   // come audio.cmd, senza cmd /c (spazi nel percorso)
  }
  const piano = JSON.parse(fs.readFileSync(PIANO, 'utf8'));
  const corsie = [], AS = path.join(DIR, 'assets/sfx'), usati = {};
  const nomeEv = Object.fromEntries(scheda.scenes[0].events.map((e) => [e.id, e.target]));
  piano.cues.filter((c) => c.audioRole === 'sfx').forEach((c, i) => {
    const card = JSON.parse(fs.readFileSync(path.join(SA, 'archivio/schede', c.assetId + '.json'), 'utf8'));
    const file = c.assetId + '.' + card.file.format, dst = path.join(AS, file);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(SA, 'archivio', card.file.storePath), dst);
    usati[c.assetId] = {file: 'assets/sfx/' + file, titolo: card.title, license: 'owned-by-william', source: '1000+UR.FASTEDITOR SFX'};
    const t = c.startSample / 48000, dur = f3(Math.min(card.file.durationSeconds, 2.5, DUR - t));
    let lane = corsie.findIndex((fine) => fine <= t); if (lane < 0) { corsie.push(0); lane = corsie.length - 1; }
    corsie[lane] = t + dur;
    const vol = Math.min(1, 10 ** (c.gainDb / 20) * SFX_GAIN);
    audioHTML.push(`      <audio id="sfx${String(i).padStart(3, '0')}" class="clip" src="assets/sfx/${file}" data-start="${f3(t)}" data-duration="${dur}" data-track-index="${74 + lane}" data-volume="${vol.toFixed(3)}"${card.file.durationSeconds > 2.5 ? ' data-fade-out="0.3"' : ''} data-timeline-label="${c.eventType}: ${nomeEv[c.visualEventId]} · ${card.title}"></audio>`);
  });
  fs.writeFileSync(path.join(DIR, 'dati/sfx-usati.json'), JSON.stringify(usati, null, 1));
  const EFF_PIANO = piano.cues.filter((c) => c.audioRole === 'sfx');
  nEff = EFF_PIANO.length; nCorsie = corsie.length;
  if (piano.alt?.length) console.log('ALT scattati nel piano audio:', JSON.stringify(piano.alt));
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
      .blocco { text-align: center; padding: 0 90px; }
      .fondo { height: ${H}px; }
      .griglia-f { background-image: linear-gradient(rgba(245,239,230,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(245,239,230,0.05) 2px, transparent 2px); background-size: 90px 90px; }
      .pieno-trasp { height: ${H}px; }
      .svg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; }
      .emo { position: absolute; z-index: 30; } .lot { width: 100%; height: 100%; }
      .kparola { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: flex; align-items: center; justify-content: center; line-height: 1; letter-spacing: -0.01em; opacity: 0; }
      .etichetta { color: ${C.pill}; font-size: 34px; letter-spacing: 0.06em; }
      .numero { line-height: 1; letter-spacing: -0.02em; white-space: nowrap; }
      .nota { margin-top: 18px; color: ${C.grigio}; font-size: 30px; font-family: Arial, sans-serif; font-weight: 700; }
      .titolo { line-height: 0.95; }
      .su-scuro .titolo { text-shadow: 0 10px 40px rgba(0,0,0,0.55); }
      .tag { display: inline-block; padding: 14px 26px 12px; background: rgba(11,11,14,0.78); color: ${C.avorio}; font-size: 36px; letter-spacing: 0.08em; border-left: 8px solid ${C.accento}; }
      /* pacco regalo */
      .data-tag { position: absolute; left: 0; top: 230px; width: ${W}px; text-align: center; font-size: 34px; letter-spacing: 0.1em; color: ${C.grigio}; }
      .pacco { position: absolute; left: 290px; top: 620px; width: 500px; height: 460px; }
      .scatola { position: absolute; left: 20px; top: 130px; width: 460px; height: 330px; border-radius: 26px; background: ${C.accento}; box-shadow: 0 30px 60px rgba(31,79,214,0.3); }
      .scatola i { position: absolute; left: 200px; top: 0; width: 60px; height: 100%; background: ${C.giallo}; }
      .scatola b { position: absolute; left: 0; top: 200px; width: 100%; text-align: center; font-size: 74px; color: #fff; text-shadow: 0 4px 0 rgba(0,0,0,0.2); font-weight: 400; }
      .coperchio { position: absolute; left: 0; top: 60px; width: 500px; height: 100px; border-radius: 22px; background: #1d4fe0; transform-origin: 80% 100%; }
      .coperchio i { position: absolute; left: 220px; top: 0; width: 60px; height: 100%; background: ${C.giallo}; }
      .coperchio i::before, .coperchio i::after { content: ''; position: absolute; top: -70px; width: 90px; height: 80px; border: 18px solid ${C.giallo}; border-radius: 50%; }
      .coperchio i::before { left: -80px; } .coperchio i::after { left: 50px; }
      .badge { position: absolute; left: 0; top: 1160px; width: ${W}px; text-align: center; font-size: 56px; color: ${C.inchiostro}; }
      .badge span { display: inline-block; padding: 4px 18px; border-radius: 16px; background: ${C.accento}; color: #fff; }
      .cifra { position: absolute; padding: 6px 14px; border-radius: 12px; background: #fff; color: ${C.pill}; font: 700 34px 'Courier New', monospace; box-shadow: 0 8px 20px rgba(20,20,20,0.12); opacity: 0; }
      /* download */
      .file-card { position: absolute; left: 90px; top: 520px; width: 900px; padding: 34px 40px; border-radius: 34px; background: #fff; box-shadow: 0 24px 60px rgba(20,20,20,0.12); display: flex; gap: 34px; align-items: center; font-family: Arial, sans-serif; }
      .file-ico { width: 130px; height: 150px; border-radius: 20px; background: ${C.inchiostro}; color: ${C.giallo}; font: 700 56px 'Courier New', monospace; display: flex; align-items: center; justify-content: center; }
      .file-t b { display: block; font-size: 46px; color: ${C.inchiostro}; } .file-t span { font-size: 32px; color: #666; font-weight: 700; }
      .dl-barra { position: absolute; left: 90px; top: 800px; width: 900px; height: 60px; border-radius: 30px; background: rgba(20,20,20,0.08); overflow: hidden; }
      .dl-barra i { display: block; width: 100%; height: 100%; background: ${C.accento}; transform-origin: 0 50%; }
      .dl-num { position: absolute; left: 130px; top: 890px; font-size: 64px; color: ${C.inchiostro}; }
      .timbro0 { position: absolute; left: 560px; top: 900px; padding: 10px 40px; border: 12px solid ${C.verde}; border-radius: 20px; color: ${C.verde}; font-size: 120px; }
      .dl-sito { position: absolute; left: 130px; top: 430px; font: 700 34px Arial, sans-serif; color: ${C.grigio}; }
      /* terminale */
      .term { position: absolute; left: 70px; top: 560px; width: 940px; padding: 0 0 34px; border-radius: 28px; background: #101318; box-shadow: 0 30px 70px rgba(0,0,0,0.3); font: 700 40px 'Courier New', monospace; color: #d7dde8; overflow: hidden; }
      .term-b { padding: 22px 28px; background: #1b2029; display: flex; gap: 14px; align-items: center; margin-bottom: 20px; }
      .term-b i { width: 22px; height: 22px; border-radius: 50%; background: #ff5f57; } .term-b i:nth-child(2) { background: #febc2e; } .term-b i:nth-child(3) { background: #28c840; }
      .term-b span { margin-left: 16px; font-size: 28px; color: #8a93a3; }
      .term-r0, .term-r1, .term-r2, .term-r3 { padding: 8px 34px; white-space: pre; } .term-r0 { color: ${C.giallo}; } .ok { color: #5fd38d; }
      /* OPEN WEIGHT */
      .ow { position: absolute; left: 0; top: 560px; width: ${W}px; display: flex; flex-direction: column; align-items: center; font-size: 190px; line-height: 1; color: ${C.avorio}; }
      .ow span { display: block; opacity: 0; } #ow2 { color: ${C.accento}; }
      .ow-sub { position: absolute; left: 0; top: 1000px; width: ${W}px; text-align: center; font-size: 56px; letter-spacing: 0.12em; color: ${C.grigio}; }
      /* rete di pesi */
      .peso { position: absolute; width: 100px; text-align: center; padding: 4px 0; border-radius: 10px; background: #fff; color: ${C.inchiostro}; font: 700 30px 'Courier New', monospace; box-shadow: 0 6px 14px rgba(20,20,20,0.12); opacity: 0; }
      .pesi-tag { position: absolute; left: 0; top: 300px; width: ${W}px; text-align: center; font-size: 150px; color: #fff; text-shadow: 0 0 40px ${C.accento}, 0 0 90px ${C.accento}; opacity: 0; }
      /* server e sportello */
      .srv { position: absolute; left: 340px; top: 520px; width: 400px; height: 640px; border-radius: 30px; background: ${C.inchiostro}; padding: 40px 36px; display: flex; flex-direction: column; gap: 22px; opacity: 0; }
      .srv > i { display: block; height: 70px; border-radius: 12px; background: #262a33; border-left: 14px solid #3a8f5a; }
      .srv-porta { display: none; }
      .sportello { position: absolute; left: -16px; top: 520px; width: 140px; height: 90px; border-radius: 14px; background: ${C.giallo}; transform-origin: 50% 0; transform: scaleY(0); }
      .tu { position: absolute; left: 60px; top: 1080px; width: 150px; height: 150px; border-radius: 50%; background: ${C.accento}; color: #fff; font-size: 54px; display: flex; align-items: center; justify-content: center; opacity: 0; }
      .bolla { position: absolute; left: 60px; top: 940px; padding: 20px 28px; border-radius: 28px 28px 28px 6px; background: #fff; box-shadow: 0 12px 30px rgba(20,20,20,0.12); font: 700 36px Arial, sans-serif; color: ${C.inchiostro}; opacity: 0; }
      .bolla.r { left: 60px; top: 840px; background: ${C.giallo}; border-radius: 28px 28px 6px 28px; }
      .srv-e { position: absolute; left: 0; top: 1200px; width: ${W}px; text-align: center; font-size: 40px; letter-spacing: 0.06em; color: ${C.grigio}; opacity: 0; }
      /* i pesi te li danno */
      .pacchetto { position: absolute; left: 90px; top: 420px; width: 330px; height: 300px; border-radius: 30px; background: ${C.accento}; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 30px 60px rgba(31,79,214,0.3); opacity: 0; }
      .pacchetto b { font-size: 84px; font-weight: 400; } .pacchetto span { font-size: 44px; opacity: 0.8; }
      .chk { position: absolute; left: 90px; display: flex; align-items: center; gap: 30px; font-size: 54px; color: ${C.inchiostro}; opacity: 0; }
      .chk i { width: 84px; height: 84px; border-radius: 22px; background: ${C.verde}; color: #fff; font-style: normal; display: flex; align-items: center; justify-content: center; }
      /* macchina e motore */
      .meta { position: absolute; top: 0; width: 540px; height: ${H}px; }
      .meta.sx { left: 0; } .meta.dx { left: 540px; }
      .meta-e { position: absolute; left: 0; top: 320px; width: 540px; text-align: center; font-size: 40px; letter-spacing: 0.08em; color: ${C.grigio}; }
      .meta-t { position: absolute; left: 0; top: 800px; width: 540px; text-align: center; font-size: 60px; line-height: 1.05; color: ${C.inchiostro}; opacity: 0; }
      .motore { position: absolute; overflow: visible; }
      .chip3d { position: absolute; }
      #rete3d { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 50% 47%; object-fit: cover; }
      .cartello { position: absolute; left: 110px; top: 820px; width: 320px; padding: 18px 0; border-radius: 20px; color: #fff; font-size: 64px; text-align: center; opacity: 0; }
      .pompa { position: absolute; left: 130px; top: 280px; width: 290px; height: 440px; }
      .contatore { position: absolute; left: 70px; top: 740px; width: 400px; text-align: center; font-size: 64px; color: ${C.inchiostro}; }
      .meta.dx .cartello { top: 860px; }
      /* gara */
      .gara-t { position: absolute; left: 0; top: 480px; width: ${W}px; text-align: center; font-size: 54px; letter-spacing: 0.08em; color: ${C.grigio}; }
      .corsia { position: absolute; left: 90px; width: 900px; } .corsia span { display: block; font-size: 60px; color: ${C.avorio}; margin-bottom: 18px; }
      .bar { width: 900px; height: 70px; border-radius: 35px; background: rgba(245,239,230,0.1); overflow: hidden; } .bar i { display: block; width: 100%; height: 100%; background: ${C.accento}; transform-origin: 0 50%; }
      .gara-n { position: absolute; left: 0; top: 1120px; width: ${W}px; text-align: center; font-size: 58px; color: ${C.rosso}; opacity: 0; }
      /* gigabyte */
      .gb-riga { position: absolute; left: 130px; width: 820px; } .gb-riga > span { display: block; font-size: 40px; color: ${C.grigio}; letter-spacing: 0.05em; margin-bottom: 16px; }
      .gb-riga b { display: block; margin-top: 14px; font-size: 80px; font-weight: 400; color: ${C.inchiostro}; }
      .gb-bar { width: 820px; height: 80px; border-radius: 20px; background: rgba(20,20,20,0.06); overflow: hidden; } .gb-bar i { display: block; width: 100%; height: 100%; transform-origin: 0 50%; }
      .tag-sotto { position: absolute; left: 0; top: 1130px; width: ${W}px; text-align: center; font-size: 52px; color: ${C.pill}; letter-spacing: 0.06em; opacity: 0; }
      .pc-ko { position: absolute; left: 140px; top: 1130px; width: 800px; padding: 22px 0; border-radius: 20px; background: ${C.rosso}; color: #fff; text-align: center; font-size: 50px; opacity: 0; }
      .rack { position: absolute; top: 420px; width: 160px; height: 760px; border-radius: 18px; background: ${C.inchiostro}; padding: 26px 18px; display: flex; flex-direction: column; gap: 20px; }
      .rack i { display: block; height: 86px; border-radius: 8px; background: #262a33; border-left: 10px solid #3a8f5a; }
      .rack-e { position: absolute; left: 0; top: 1230px; width: ${W}px; text-align: center; font-size: 70px; color: ${C.inchiostro}; opacity: 0; }
      /* prezzi */
      .px-velo { position: absolute; inset: 0; background: ${C.nero}; opacity: 0; }
      .px-rit { position: absolute; left: 0; top: 0; padding: 16px 24px; border-radius: 18px; background: #fff; opacity: 0; z-index: 5; }
      .px-rit img { display: block; }
      .px-sott { position: absolute; left: 24px; bottom: 10px; width: 64px; height: 9px; border-radius: 5px; background: ${C.soldi}; transform-origin: 0 50%; transform: scaleX(0); }
      .px-schema { position: absolute; left: 0; top: 0; width: ${W}px; height: 1360px; z-index: 6; }
      .px-tu { position: absolute; left: 130px; top: 580px; width: 170px; height: 170px; opacity: 0; }
      .px-ergo { position: absolute; left: 745px; top: 545px; width: 240px; height: 240px; opacity: 0; }
      .px-eti { position: absolute; top: 765px; width: 170px; text-align: center; font: 700 30px Arial, sans-serif; color: ${C.avorio}; opacity: 0; }
      .px-corsia { position: absolute; left: 320px; top: 664px; width: 440px; height: 3px; background: repeating-linear-gradient(90deg, rgba(245,239,230,0.35) 0 14px, transparent 14px 26px); transform-origin: 0 50%; transform: scaleX(0); }
      .px-g { position: absolute; left: 0; padding: 6px 14px; border-radius: 20px; font: 700 30px Arial, sans-serif; color: ${C.inchiostro}; opacity: 0; white-space: nowrap; }
      .px-riga { position: absolute; left: 130px; width: 820px; opacity: 0; }
      .px-riga > span { display: block; font-size: 42px; color: ${C.avorio}; margin-bottom: 14px; }
      .px-pista { position: relative; height: 40px; border-radius: 12px; background: rgba(245,239,230,0.12); }
      .px-pista b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 12px; transform-origin: 0 50%; transform: scaleX(0); }
      .px-tacca { position: absolute; top: -8px; bottom: -8px; width: 4px; background: ${C.nero}; z-index: 2; }
      .px-val { position: absolute; right: 0; top: -12px; font-size: 62px; color: ${C.avorio}; opacity: 0; transform-origin: 100% 50%; }
      /* chip */
      .chip-c { position: absolute; left: 270px; top: 440px; width: 540px; height: 540px; border-radius: 40px; background: linear-gradient(145deg, #1d2230, #0d1017); border: 6px solid ${C.accento}; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0; }
      .chip-c i { position: absolute; width: 22px; height: 34px; border-radius: 6px; background: ${C.grigio}; } .chip-c i.v { width: 34px; height: 22px; }
      .chip-c b { font-size: 84px; line-height: 1; color: #fff; text-align: center; font-weight: 400; } .chip-c span { margin-top: 20px; font-size: 40px; color: ${C.accento}; letter-spacing: 0.1em; }
      .chip-e { position: absolute; left: 0; top: 1040px; width: ${W}px; text-align: center; font-size: 36px; color: ${C.grigio}; letter-spacing: 0.04em; opacity: 0; }
      .chip-v { position: absolute; left: 0; top: 1130px; width: ${W}px; text-align: center; font-size: 66px; color: ${C.accento}; opacity: 0; }
      /* commento */
      .comm { position: absolute; left: 70px; top: 760px; width: 940px; display: flex; align-items: center; gap: 24px; }
      .comm-av { width: 110px; height: 110px; border-radius: 50%; background: ${C.accento}; flex: none; }
      .comm-box { flex: 1; height: 120px; border-radius: 60px; background: #fff; box-shadow: 0 16px 40px rgba(20,20,20,0.12); display: flex; align-items: center; padding: 0 40px; }
      .comm-t { font-size: 70px; color: ${C.inchiostro}; } .comm-cur { width: 6px; height: 70px; margin-left: 8px; background: ${C.accento}; }
      .comm-inv { width: 110px; height: 110px; border-radius: 50%; background: ${C.accento}; color: #fff; font-size: 60px; display: flex; align-items: center; justify-content: center; flex: none; opacity: 0; }
      .comm-e { position: absolute; left: 0; top: 620px; width: ${W}px; text-align: center; font-size: 44px; letter-spacing: 0.08em; color: ${C.grigio}; }
      ${CSS_PAGINE(C, W)}
      .cap { position: absolute; left: 70px; top: 1390px; width: 940px; height: 190px; line-height: 1.12; overflow: visible; }
      .ci { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; text-align: center; row-gap: 6px; }
      .cw { position: relative; display: inline-block; margin: 0 0.13em; transform-origin: 50% 80%; isolation: isolate; }
      .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.02em; bottom: -0.02em; border-radius: 0.2em; background: ${C.pill}; transform-origin: 0% 50%; z-index: -1; }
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
      <div id="intro" data-composition-id="intro" data-composition-src="compositions/intro.html" data-start="0" data-duration="${INTRO_FINE}" data-track-index="19" data-track-kind="graphics" data-width="${W}" data-height="${H}" data-timeline-label="intro: The Reveal + The Presentation"></div>
      <div id="scrim" class="clip" data-start="0" data-duration="${DUR}" data-track-index="11" data-timeline-label="fondo delle caption"></div>
${grafiche.join('\n')}
${capHTML.join('\n')}
      <div id="vignetta" class="clip" data-start="0" data-duration="${DUR}" data-track-index="60" data-timeline-label="vignetta"></div>
      <div id="grana" class="clip" data-start="0" data-duration="${DUR}" data-track-index="61" data-timeline-label="grana"></div>
${audioHTML.join('\n')}
    </div>
    <script>
      // emoji Lottie: l'adattatore di HyperFrames le porta al tempo del video a ogni seek (loop: true, vedi reel BMW)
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
  </body>
</html>`;
fs.writeFileSync(path.join(DIR, 'index.html'), index);
fs.writeFileSync(path.join(DIR, 'dati/descrizione-fonti.md'), ['# Fonti da mettere nella descrizione del post', '',
  '- Amazon Ergo (1/12/2026): modello open-weight da 1,1 trilioni di parametri, file da 626 GB (MXFP4), licenza gratuita con uso commerciale, Amazon Bedrock a 1 $ / 3 $ per milione di token in ingresso / uscita — scheda del modello: https://huggingface.co/Amazon-FMR/Ergo',
  '- Licenza (soglia di 20 milioni di dollari per chi lo offre come servizio): https://huggingface.co/Amazon-FMR/Ergo/blob/main/LICENSE.md',
  '- «Primo tra i modelli open-weight americani» e tabella DeepSWE (Kimi K3.1 Pro 77,9 · Ergo 74,2): annuncio di Amazon, https://www.aboutamazon.com/amazon-ergo',
  '- Trainium3SR, nuovo chip per l\'inferenza presentato a re:Invent: Data Center Knowledge, 01/12/2026, «AWS Fills AI Chip Gap with Trainium3SR»',
  '- «Le AI aperte più forti oggi sono cinesi»: CNBC, The Exchange, 01/12/2026 (Kate Rooney)',
  '- «Il tuo computer non riesce ad accenderlo»: deduzione dalle dimensioni dei file (626 GB) rispetto alla memoria di un PC normale; Amazon non pubblica requisiti hardware', '',
  '## Musica', '', ...CREDITI_MUSICA.map((f) => '- ' + f), '',
  '## Marchi', '', '- Amazon, AWS, Ergo, Bedrock e Trainium sono marchi di Amazon.com, Inc.; Hugging Face è un marchio di Hugging Face, Inc. Sono nominati solo per identificare i prodotti di cui parla il video: nessuna affiliazione. Le pagine mostrate sono schermate reali (versione da telefono) catturate il 03/12/2026, citate come documentazione.', '',
  '## Effetti ed emoji', '', '- Effetti sonori: pacchetto di William e CC0 (Kenney, Juhani Junkala). Emoji animate: Telegram.', ''].join('\n'));
console.log(`ok: ${DUR} s, ${CAP.length} caption, ${grafiche.length} grafiche, ${nEff} effetti su ${nCorsie} corsie; voce fino a ${FINE_VOCE} s`);
