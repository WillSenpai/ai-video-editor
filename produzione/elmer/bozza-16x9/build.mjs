// Elmer · bozza 16:9 (HyperFrames) sincronizzata sulla voce di William. Uso: node build.mjs  → index.html + dati/mappa-tempi.json
// Ogni scena è legata alle pagine del PDF: le schede CAA (dati/caa.json) scorrono nella striscia in basso e si accendono
// sulla parola «detta»; i tempi di ogni scheda sono stimati dalle sillabe e dalla punteggiatura. Quando arriverà la
// registrazione di William, la stessa struttura userà la mappa dei tempi della voce (dati/mappa-tempi.json).
// Gli eventi visivi sono agganciati alle parole: cue(scena, 'etichetta', n) restituisce l'istante della scheda.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const W = 1920, H = 1080, FPS = 30;
const CAA = JSON.parse(fs.readFileSync(path.join(DIR, 'dati', 'caa.json'), 'utf8'));
const f3 = (n) => Math.round(n * 1000) / 1000;
const PAL = ['#f4d22b', '#f08a24', '#d8262e', '#f29bb8', '#1f5fbf', '#8a4fb0', '#2f9a48', '#ffffff', '#1d1d1d'];
const dimPng = (p) => { const b = fs.readFileSync(path.join(DIR, p)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const dimJpg = (p) => { const b = fs.readFileSync(path.join(DIR, p)); let i = 2; while (i < b.length) { const m = b[i + 1], L = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + L; } };
const dim = (p) => p.endsWith('.png') ? dimPng(p) : dimJpg(p);
const sill = (s) => Math.max(1, (s.toLowerCase().match(/[aeiouàèéìòóù]+/g) || []).length);

// --- indice delle schede per parola (scena 16 riusa i simboli del libro quando la parola c'è) ---
const indice = {};
CAA.forEach((p) => p.frasi.forEach((f) => f.forEach((c) => { const k = c.etichetta.toLowerCase(); if (c.img && !indice[k]) indice[k] = c.img; })));
const ALIAS = { diversi: 'diverso', 'è': 'era', sei: 'era' };
const schedaDi = (parola) => { const k = parola.toLowerCase(); return indice[k] || null; };
function frasiLibere(testo) {   // testo della scena 16 → frasi di schede (simbolo del libro se c'è, altrimenti solo parola)
  return testo.map((fr) => fr.split(/\s+/).filter(Boolean).map((tok) => {
    const m = tok.match(/^(.*?)([.,:!?…»«"]*)$/); const parola = m[1].replace(/[«»"]/g, ''); const dopo = m[2].replace(/[«»"]/g, '');
    const img = schedaDi(parola) || (ALIAS[parola.toLowerCase()] && null);
    return { etichetta: parola, img, dopo };
  }));
}

// --- scene ---
const SCENE = [
  { n: 1, parte: 1, pagine: [1], durMin: 5 },
  { n: 2, parte: 1, pagine: [2] },
  { n: 3, parte: 1, pagine: [3] },
  { n: 4, parte: 1, pagine: [4] },
  { n: 5, parte: 2, pagine: [5] },
  { n: 6, parte: 3, pagine: [6] },
  { n: 7, parte: 3, pagine: [7, 8] },
  { n: 8, parte: 3, pagine: [9] },
  { n: 9, parte: 3, pagine: [10, 11] },
  { n: 10, parte: 4, pagine: [12, 13] },
  { n: 11, parte: 4, pagine: [14, 15] },
  { n: 12, parte: 4, pagine: [16, 17] },
  { n: 13, parte: 5, pagine: [18, 19] },
  { n: 14, parte: 5, pagine: [20, 21] },
  { n: 15, parte: 5, pagine: [22] },
  { n: 16, parte: 6, libero: [
    'Ciao, bambini!', 'Sono io, Elmer.', 'Avete visto?', 'Io sono a quadretti, di tanti colori.', 'I miei amici sono grigi.',
    'Siamo diversi… e siamo amici lo stesso!', 'Anche voi siete tutti diversi.', 'C\'è chi corre veloce, e chi va in carrozzina.',
    'C\'è chi porta gli occhiali, e chi ha un apparecchio piccolo piccolo nell\'orecchio.', 'C\'è chi parla con la voce, e chi parla con le immagini, come quelle qui sotto.',
    'Ognuno ha i suoi colori.', 'E tu, di che colore sei?', 'Io, una volta, ho provato a nascondere i miei colori.', 'Ma senza colori ero triste.',
    'E anche i miei amici!', 'Allora facciamo un patto?', 'Se un compagno è diverso da te, non ridere di lui: ridete insieme!', 'E chiedigli: «Vuoi giocare con me?»',
    'Perché un branco tutto grigio è un po\' triste.', 'Un branco con tutti i colori… è una festa!', 'Ciao, bambini! Ci vediamo alla parata!'] },
];
// --- tempi dalla voce di William: schede allineate alle parole di whisper (voci montate) ---
// Allineamento globale lettera per lettera (Needleman-Wunsch) tra le etichette delle schede e le parole trascritte:
// regge «Buon giorno»/«buongiorno», «color»/«colore», «BUM»/«BOOM», piccoli scambi d'ordine. Precisione whisper ±0,3 s.
const VOCE_STORIA = JSON.parse(fs.readFileSync(path.join(DIR, 'dati', 'voce-storia-parole.json'), 'utf8'));
const VOCE_ELMER = JSON.parse(fs.readFileSync(path.join(DIR, 'dati', 'voce-elmer-parole.json'), 'utf8'));
const DUR_STORIA = 231.76, DUR_ELMER = 59.184;
const ELMER_T0 = f3(DUR_STORIA + 1.9);   // la voce di Elmer parte dopo la transizione alla scena 16
const nrm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function allinea(schede, parole, offset) {
  const A = [], Ai = [], B = [], Bi = [], Bk = [];
  schede.forEach((c, i) => { for (const ch of nrm(c.etichetta)) { A.push(ch); Ai.push(i); } });
  parole.forEach((w, i) => { const n = nrm(w.parola); [...n].forEach((ch, k) => { B.push(ch); Bi.push(i); Bk.push([k, n.length]); }); });
  const n = A.length, m = B.length, dir = new Uint8Array((n + 1) * (m + 1));
  let prec = new Int32Array(m + 1), cor = new Int32Array(m + 1);
  for (let j = 1; j <= m; j++) { prec[j] = -j; dir[j] = 2; }
  for (let i = 1; i <= n; i++) {
    cor[0] = -i; dir[i * (m + 1)] = 1;
    for (let j = 1; j <= m; j++) {
      const d = prec[j - 1] + (A[i - 1] === B[j - 1] ? 2 : -1), su = prec[j] - 1, sx = cor[j - 1] - 1;
      if (d >= su && d >= sx) { cor[j] = d; dir[i * (m + 1) + j] = 0; } else if (su >= sx) { cor[j] = su; dir[i * (m + 1) + j] = 1; } else { cor[j] = sx; dir[i * (m + 1) + j] = 2; }
    }
    [prec, cor] = [cor, prec];
  }
  const primo = new Array(schede.length).fill(-1);   // primo carattere della voce allineato a ogni scheda
  for (let i = n, j = m; i > 0 || j > 0;) {
    const d = dir[i * (m + 1) + j];
    if (i > 0 && j > 0 && d === 0) { if (A[i - 1] === B[j - 1]) primo[Ai[i - 1]] = j - 1; i--; j--; } else if (i > 0 && (j === 0 || d === 1)) i--; else j--;
  }
  const tt = primo.map((j) => { if (j < 0) return null; const w = parole[Bi[j]], [k, L] = Bk[j]; return w.inizio + (w.fine - w.inizio) * k / L; });
  // schede senza corrispondenza: interpolate tra le vicine
  for (let i = 0; i < tt.length; i++) if (tt[i] === null) { let a = i - 1, b = i + 1; while (b < tt.length && tt[b] === null) b++; const ta = a >= 0 ? tt[a] : 0, tb = b < tt.length ? tt[b] : ta + 0.6; tt[i] = ta + (tb - ta) * (i - a) / (b - a); }
  for (let i = 1; i < tt.length; i++) if (tt[i] < tt[i - 1] + 0.05) tt[i] = tt[i - 1] + 0.05;   // mai all'indietro
  const fineVoce = parole.at(-1).fine;
  schede.forEach((c, i) => { c.t = f3(offset + tt[i]); c.d = f3(Math.min(1.5, Math.max(0.15, (i + 1 < tt.length ? tt[i + 1] : Math.min(fineVoce, tt[i] + 0.8)) - tt[i]))); });
  return primo.filter((j) => j < 0).length;
}
const schedeTutte = [];
SCENE.forEach((s) => {
  s.frasi = s.libero ? frasiLibere(s.libero) : s.n === 1 ? [] : s.pagine.flatMap((p) => CAA[p - 1].frasi.map((f) => f.map((c) => ({ ...c, pagina: p }))));
  s.frasi.flat().forEach((c) => schedeTutte.push(c));
});
const storiaSchede = SCENE.filter((s) => !s.libero).flatMap((s) => s.frasi.flat());
const nonTrovate = allinea(storiaSchede, VOCE_STORIA, 0) + allinea(SCENE[15].frasi.flat(), VOCE_ELMER, ELMER_T0);
// confini delle scene: a metà del silenzio tra l'ultima parola di una scena e la prima della successiva
const primaT = (s) => s.frasi.flat()[0].t, ultimaF = (s) => { const c = s.frasi.flat().at(-1); return c.t + c.d; };
SCENE[0].inizio = 0;
SCENE.forEach((s, i) => {
  if (i === 0) return;
  const p = SCENE[i - 1];
  // la copertina resta sulla prima frase («C'era una volta un branco di elefanti»), poi entra il branco
  const B = i === 1 ? s.frasi[0].find((c) => c.etichetta === 'giovani').t - 0.35 : (ultimaF(p) + primaT(s)) / 2;
  p.fine = f3(i === 1 ? B : B - 0.35); s.inizio = f3(i === 1 ? B : B + 0.35);
});
const FINE_VOCE = f3(ELMER_T0 + DUR_ELMER);
SCENE.at(-1).fine = f3(FINE_VOCE + 0.4);
const TOT = f3(SCENE.at(-1).fine + 4.5);   // cartello finale incluso
const cue = (n, etichetta, k = 0) => { const s = SCENE[n - 1]; const tutte = s.frasi.flat().filter((c) => c.etichetta.toLowerCase().split(' ').some((p) => p.startsWith(etichetta.toLowerCase()))); if (!tutte[k]) throw new Error(`cue mancante: scena ${n} «${etichetta}» #${k}`); return tutte[k].t; };
const iniziaPagina = (n, p) => SCENE[n - 1].frasi.flat().find((c) => c.pagina === p).t;

// --- striscia CAA: ogni frase in blocchi che stanno in larghezza ---
const ALT = 176, GAP = 12, MAXW = 1780;
const blocchi = [];
SCENE.forEach((s) => s.frasi.forEach((fr) => {
  let cor = [], w = 0;
  fr.forEach((c) => {
    const cw = c.img ? Math.round(dimPng(c.img)[0] * ALT / dimPng(c.img)[1]) : Math.max(ALT, 46 + c.etichetta.length * 26);
    c.w = cw;
    if (cor.length && w + cw + GAP > MAXW) { blocchi.push(cor); cor = []; w = 0; }
    cor.push(c); w += cw + GAP;
  });
  if (cor.length) blocchi.push(cor);
}));
blocchi.forEach((b, i) => { b.da = f3(b[0].t - 0.18); const succ = blocchi[i + 1]; const ultima = b.at(-1); b.a = f3(succ ? Math.min(succ[0].t - 0.18, ultima.t + ultima.d + 1.2) : ultima.t + ultima.d + 1.2); });

// --- tavole ---
const PALCO = { x: 80, y: 34, w: 1760, h: 760 };
function cornice(id, img, { scala = 0.97, cx = 0.5, cy = 0.5, rot = 0, maxS = 1 } = {}) {
  const [iw, ih] = dim('assets/tavole/' + img);
  const s = Math.min(maxS, (PALCO.w * scala) / iw, (PALCO.h * scala) / ih);
  const w = Math.round(iw * s), h = Math.round(ih * s);
  const x = Math.round(PALCO.x + PALCO.w * cx - w / 2 - 12), y = Math.round(PALCO.y + PALCO.h * cy - h / 2 - 12);
  return { html: `<div class="cornice" id="${id}" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg)"><div class="clip" style="width:${w}px;height:${h}px"><img id="${id}-img" src="assets/tavole/${img}" style="width:${w}px;height:${h}px"></div><div class="sopra" id="${id}-sopra" style="width:${w}px;height:${h}px"></div></div>`, w, h, x: x + 12, y: y + 12 };
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ogni scena: html (dentro la sua sezione) + codice timeline (stringa JS, tempi già calcolati)
const scHtml = {}, scJs = {};
const add = (n, h, j = '') => { scHtml[n] = (scHtml[n] || '') + h; scJs[n] = (scJs[n] || '') + j; };
const kb = (id, da, a, z0 = 1, z1 = 1.06, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => `tl.set('#${id}-img',{scale:${z0},xPercent:${x0},yPercent:${y0}},0);tl.fromTo('#${id}-img',{scale:${z0},xPercent:${x0},yPercent:${y0}},{scale:${z1},xPercent:${x1},yPercent:${y1},duration:${f3(a - da)},ease:'sine.inOut',immediateRender:false},${f3(da)});\n`;
const appare = (sel, t0, d = 0.5, ease = 'back.out(1.7)', da = '{opacity:0,scale:0.4}', a = '{opacity:1,scale:1}') => `tl.fromTo('${sel}',${da},{...${a},duration:${d},ease:'${ease}',immediateRender:false},${f3(t0)});\n`;
const sparisce = (sel, t0, d = 0.3) => `tl.to('${sel}',{opacity:0,duration:${d},ease:'power1.in'},${f3(t0)});\n`;
const scambio = (a, b, t0, d = 0.6) => `tl.to('#${a}',{opacity:0,duration:${d},ease:'sine.inOut'},${f3(t0)});tl.fromTo('#${b}',{opacity:0},{opacity:1,duration:${d},ease:'sine.inOut',immediateRender:false},${f3(t0)});\n`;
const fumetto = (id, testo, x, y, coda = 'sx', col = '#fffdf7') => `<div class="fumetto ${coda}" id="${id}" style="left:${x}px;top:${y}px;background:${col}">${esc(testo)}</div>`;
const doodle = (id, testo, x, y, rot, col, size = 54) => `<div class="doodle" id="${id}" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg);color:${col};font-size:${size}px">${esc(testo)}</div>`;
const S = (n) => SCENE[n - 1];

// S1 · copertina: titolo a quadretti, Elmer entra camminando
{ const s = S(1);
  const lettere = [...'Elmer'].map((ch, i) => `<span class="let" id="l1-${i}" style="background:${PAL[[0, 2, 4, 6, 5][i]]};color:${i === 0 ? '#1d1d1d' : '#fff'}">${ch}</span>`).join('');
  add(1, `<div id="tit1">${lettere}</div><div id="sub1">l'elefante variopinto</div><img id="el1" class="libero" src="assets/tavole/t01-scontornato.png" style="left:900px;top:70px;width:860px">`,
    [...'Elmer'].map((_, i) => appare('#l1-' + i, s.inizio + 0.3 + i * 0.12, 0.55, 'back.out(2)', '{opacity:0,y:-80,rotation:-20}', '{opacity:1,y:0,rotation:0}')).join('') +
    appare('#sub1', s.inizio + 1.1, 0.6, 'power3.out', '{opacity:0,y:30}', '{opacity:1,y:0}') +
    `tl.fromTo('#el1',{x:900,opacity:1},{x:0,duration:2.2,ease:'power2.out',immediateRender:false},${f3(s.inizio)});` +
    `tl.fromTo('#el1',{y:0},{y:-14,duration:0.275,ease:'sine.inOut',yoyo:true,repeat:7,immediateRender:false},${f3(s.inizio)});\n`);
}
// S2 · branco grigio, «tranne Elmer» → Elmer a colori
{ const s = S(2); const c = cornice('t2', 't02.jpg', { cx: 0.42, scala: 0.95, rot: -0.8 });
  add(2, c.html + `<img id="el2" class="libero" src="assets/tavole/t03-scontornato.png" style="left:1210px;top:330px;width:640px;opacity:0">`,
    kb('t2', s.inizio, s.fine, 1.0, 1.08, 2, -2, -2, 2) +
    appare('#el2', cue(2, 'tranne'), 0.7, 'back.out(1.6)', '{opacity:0,scale:0.3,rotation:-12}', '{opacity:1,scale:1,rotation:0}') +
    `tl.fromTo('#t2-img',{filter:'grayscale(0) brightness(1)'},{filter:'grayscale(1) brightness(0.92)',duration:0.8,immediateRender:false},${f3(cue(2, 'stesso'))});\n`);
}
// S3 · i colori: un quadretto per ogni colore detto, poi il grigio barrato
{ const s = S(3); const colori = ['giallo', 'arancione', 'rosso', 'rosa', 'blu', 'viola', 'verde', 'bianco', 'nero'];
  const q = colori.map((c, i) => `<div class="quad" id="q3-${i}" style="left:${1150 + (i % 3) * 210}px;top:${80 + Math.floor(i / 3) * 210}px;background:${PAL[i]}"><span>${c}</span></div>`).join('');
  add(3, `<img id="el3" class="libero" src="assets/tavole/t03-scontornato.png" style="left:70px;top:60px;width:1000px">${q}<div class="quad grigio" id="q3-g" style="left:1360px;top:300px;background:#8d8f93;opacity:0"><span>color elefante</span><b class="x" data-layout-ignore>✕</b></div>`,
    `tl.fromTo('#el3',{scale:0.96},{scale:1.03,duration:${f3(s.fine - s.inizio)},ease:'sine.inOut',immediateRender:false},${f3(s.inizio)});\n` +
    colori.map((c, i) => appare('#q3-' + i, cue(3, c), 0.45, 'back.out(2.2)', '{opacity:0,scale:0,rotation:-25}', '{opacity:1,scale:1,rotation:' + ((i * 7) % 9 - 4) + '}')).join('') +
    `tl.to('[id^=q3-]:not(#q3-g)',{opacity:0.25,scale:0.8,duration:0.4},${f3(cue(3, 'non') - 0.1)});` +
    appare('#q3-g', cue(3, 'color'), 0.5, 'back.out(1.8)', '{opacity:0,scale:0.2}', '{opacity:1,scale:1.15}'));
}
// S4 · Elmer in equilibrio sul branco, risate disegnate
{ const s = S(4); const c = cornice('t4', 't04.jpg', { cx: 0.5, scala: 0.98, rot: 1 });
  const ah = [['AH AH', 520, 140, -12, PAL[2]], ['ah ah!', 1180, 240, 10, PAL[4]], ['☺', 560, 520, -6, PAL[6]], ['AH AH AH', 1150, 560, 8, PAL[5]]];
  add(4, c.html + ah.map(([tx, x, y, r, col], i) => doodle('ah4-' + i, tx, x, y, r, col)).join(''),
    kb('t4', s.inizio, s.fine, 1, 1.05, 0, 0, 2, -2) + `tl.fromTo('#t4',{rotation:1},{rotation:-1,duration:0.9,ease:'sine.inOut',yoyo:true,repeat:${Math.floor((s.fine - s.inizio) / 0.9)},immediateRender:false},${f3(s.inizio)});\n` +
    appare('#ah4-0', cue(4, 'scherzava'), 0.4, 'back.out(2.5)') + appare('#ah4-1', cue(4, 'scherzare'), 0.4, 'back.out(2.5)') + appare('#ah4-2', cue(4, 'sorriso'), 0.5, 'back.out(2.5)') + appare('#ah4-3', cue(4, 'provocato'), 0.4, 'back.out(2.5)'));
}
// S5 · la notte, il pensiero sciocco, l'alba, Elmer va via
{ const s = S(5); const c = cornice('t5', 't05.jpg', { cx: 0.5, scala: 0.97 });
  const stelle = Array.from({ length: 26 }, (_, i) => `<i class="stella" style="left:${(i * 137) % 1700 + 100}px;top:${(i * 89) % 360 + 40}px;animation-delay:0s"></i>`).join('');
  add(5, c.html + `<div id="notte5"></div><div id="stelle5">${stelle}<div id="luna5"></div></div><div id="alba5"></div>` +
    `<div id="pens5" class="pensiero"><div class="ha">HA HA</div><div class="ha" style="left:150px;top:70px">HA HA</div><div class="ha" style="left:40px;top:120px">HA!</div></div>`,
    kb('t5', s.inizio, cue(5, 'andò'), 1.05, 1.0, 0, 0) +
    `tl.fromTo('#notte5,#stelle5',{opacity:0},{opacity:1,duration:0.8,immediateRender:false},${f3(s.inizio)});` +
    appare('#pens5', cue(5, 'Pensava'), 0.6, 'back.out(1.6)', '{opacity:0,scale:0.2}', '{opacity:1,scale:1}') + sparisce('#pens5', cue(5, 'alba') - 0.3) +
    `tl.to('#notte5,#stelle5',{opacity:0,duration:1.4,ease:'sine.inOut'},${f3(cue(5, 'alba'))});tl.fromTo('#alba5',{opacity:0},{opacity:0.55,duration:0.8,yoyo:true,repeat:1,immediateRender:false},${f3(cue(5, 'alba'))});\n` +
    `tl.fromTo('#t5-img',{xPercent:0,scale:1},{xPercent:-4,scale:1.12,duration:1.4,ease:'power1.in',immediateRender:false},${f3(cue(5, 'andò'))});\n`);
}
// S6 · giungla: «Buongiorno, Elmer!»
{ const s = S(6); const c = cornice('t6', 't06.jpg', { cx: 0.5, scala: 0.97, rot: -0.6 });
  const P = (fx, fy) => [c.x + c.w * fx, c.y + c.h * fy];
  const f = [['f6-0', 'Buongiorno, Elmer!', ...P(0.52, -0.04)], ['f6-1', 'Buongiorno, Elmer!', ...P(0.3, 0.62)], ['f6-2', 'Buongiorno, Elmer!', ...P(0.68, 0.36)], ['f6-3', 'Buongiorno!', ...P(0.06, 0.16)]];
  add(6, c.html + f.map(([id, tx, x, y], i) => fumetto(id, tx, x, y, i === 3 ? 'dx' : 'sx', i === 3 ? '#fff4c2' : '#fffdf7')).join(''),
    kb('t6', s.inizio, s.fine, 1.02, 1.08, 3, -3) +
    appare('#f6-0', cue(6, 'Buon') - 0.05) + appare('#f6-1', cue(6, 'Buon') + 0.35) + appare('#f6-2', cue(6, 'Buon') + 0.7) +
    sparisce('#f6-0,#f6-1,#f6-2', cue(6, 'faceva')) + appare('#f6-3', cue(6, 'Buon', 1) - 0.05));
}
// S7 · l'arbusto di bacche, Elmer lo scuote, cadono le bacche
{ const s = S(7); const c1 = cornice('t7a', 't07.jpg', { cx: 0.5, scala: 0.96, rot: 0.8 }); const c2 = cornice('t7b', 't08.jpg', { cx: 0.5, scala: 0.99 });
  const bacche = Array.from({ length: 34 }, (_, i) => `<i class="bacca" id="b7-${i}" style="left:${c2.x + c2.w * (0.5 + ((i * 53) % 47) / 100)}px;top:${c2.y + c2.h * (0.18 + ((i * 31) % 30) / 100)}px"></i>`).join('');
  const tp = iniziaPagina(7, 8);
  add(7, c1.html + c2.html.replace('class="cornice"', 'class="cornice" style2') + bacche,
    `tl.set('#t7b',{opacity:0},0);` + kb('t7a', s.inizio, tp + 0.6, 1, 1.18, 0, -4, 0, 4) + scambio('t7a', 't7b', tp - 0.2) + kb('t7b', tp, s.fine, 1.0, 1.04, 0, -2) +
    `tl.fromTo('#t7b-img',{x:0},{x:12,duration:0.07,yoyo:true,repeat:13,ease:'sine.inOut',immediateRender:false},${f3(cue(7, 'scosse'))});\n` +
    Array.from({ length: 34 }, (_, i) => { const t0 = cue(7, 'cadere') - 0.2 + (i % 9) * 0.07; const dy = c2.y + c2.h - 20 - (c2.y + c2.h * (0.18 + ((i * 31) % 30) / 100));
      return `tl.fromTo('#b7-${i}',{opacity:0,y:0},{opacity:1,duration:0.1,immediateRender:false},${f3(t0)});tl.to('#b7-${i}',{y:${f3(dy)},duration:0.75,ease:'bounce.out'},${f3(t0)});\n`; }).join(''));
}
// S8 · si rotola nelle bacche, il colore sparisce
{ const s = S(8); const c = cornice('t8', 't09.jpg', { cx: 0.5, scala: 0.98, rot: -1 });
  add(8, c.html, kb('t8', s.inizio, s.fine, 1, 1.07, 0, 0, -2, 2) +
    `tl.fromTo('#t8',{rotation:-1},{rotation:4,duration:0.5,ease:'sine.inOut',yoyo:true,repeat:3,immediateRender:false},${f3(cue(8, 'rotolò'))});\n` +
    `tl.fromTo('#t8-img',{filter:'saturate(1) brightness(1)'},{filter:'saturate(0.05) brightness(0.95)',duration:${f3(cue(8, 'pelle') + 0.6 - cue(8, 'strofinò'))},ease:'sine.inOut',immediateRender:false},${f3(cue(8, 'strofinò'))});\n`);
}
// S9 · «Buongiorno, elefante»
{ const s = S(9); const c1 = cornice('t9a', 't11.jpg', { cx: 0.5, scala: 0.97, rot: 0.6 }); const c2 = cornice('t9b', 't10.jpg', { cx: 0.5, scala: 0.97, rot: -0.5 });
  const P = (c, fx, fy) => [c.x + c.w * fx, c.y + c.h * fy];
  const tp = cue(9, 'Sulla');
  add(9, c1.html + c2.html + fumetto('f9-0', 'Buongiorno, elefante!', ...P(c2, 0.05, 0.05)) + fumetto('f9-1', 'Buongiorno, elefante!', ...P(c2, 0.62, 0.04)) + fumetto('f9-2', 'Buongiorno!', ...P(c1, 0.48, 0.05), 'dx', '#fff4c2'),
    `tl.set('#t9b',{opacity:0},0);` + kb('t9a', s.inizio, s.fine, 1, 1.06, 0, 2) + scambio('t9a', 't9b', tp - 0.2) + scambio('t9b', 't9a', iniziaPagina(9, 11) - 0.2) + kb('t9b', tp, s.fine, 1.02, 1.07, 2, -2) +
    appare('#f9-0', cue(9, 'Buon') - 0.05) + appare('#f9-1', cue(9, 'Buon') + 0.4) + sparisce('#f9-0,#f9-1', iniziaPagina(9, 11) - 0.2) + appare('#f9-2', cue(9, 'Buon', 1) - 0.05));
}
// S10 · il branco dorme, qualcosa non va, si guarda in giro
{ const s = S(10); const c1 = cornice('t10a', 't12.jpg', { cx: 0.5, scala: 0.97, rot: 0.5 }); const c2 = cornice('t10b', 't13.jpg', { cx: 0.5, scala: 0.97, rot: -0.6 });
  const z = [[0.2, 0.05], [0.5, 0.08], [0.82, 0.04], [0.35, 0.42], [0.7, 0.45]].map(([fx, fy], i) => doodle('z10-' + i, 'z z Z', c1.x + c1.w * fx, c1.y + c1.h * fy, -8, '#3b4a7a', 44)).join('');
  const nuv = [0, 1, 2].map((i) => `<div class="nuvola" id="n10-${i}" style="left:${c2.x + 120 + i * 420}px;top:${c2.y + 40 + (i % 2) * 70}px"></div>`).join('');
  const tp = iniziaPagina(10, 13);
  add(10, c1.html + c2.html + z + `<div class="grande" id="q10" style="left:1380px;top:120px;color:${PAL[2]}">?</div>` + nuv,
    `tl.set('#t10b',{opacity:0},0);` + kb('t10a', s.inizio, tp + 0.6, 1, 1.05) + scambio('t10a', 't10b', tp - 0.2) +
    [0, 1, 2, 3, 4].map((i) => `tl.fromTo('#z10-${i}',{opacity:0,y:20},{opacity:0.9,y:-30,duration:1.6,ease:'sine.out',repeat:2,immediateRender:false},${f3(cue(10, 'dormivano') - 0.4 + i * 0.3)});`).join('') + sparisce('[id^=z10-]', cue(10, 'Dopo')) +
    appare('#q10', cue(10, 'qualcosa'), 0.6, 'back.out(2.5)', '{opacity:0,scale:0,rotation:-30}', '{opacity:1,scale:1,rotation:8}') + sparisce('#q10', tp - 0.2) +
    `tl.fromTo('#t10b-img',{scale:1.12,xPercent:5},{scale:1.12,xPercent:-5,duration:${f3(s.fine - tp)},ease:'sine.inOut',immediateRender:false},${f3(tp)});\n` +
    [0, 1, 2].map((i) => `tl.fromTo('#n10-${i}',{opacity:0,x:-60},{opacity:0.92,x:80,duration:3,ease:'none',immediateRender:false},${f3(cue(10, 'nuvole') - 0.3)});`).join('') + sparisce('[id^=n10-]', cue(10, 'infine')));
}
// S11 · seri e immobili… BUM!
{ const s = S(11); const c1 = cornice('t11a', 't14.jpg', { cx: 0.5, scala: 0.99 }); const c2 = cornice('t11b', 't15.jpg', { cx: 0.5, scala: 1, maxS: 2 });
  const tb = cue(11, 'BUM');
  const stelle = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283, r = 430 + (i % 3) * 70; return `<i class="esplo" id="e11-${i}" style="left:${960 + Math.cos(a) * r - 40}px;top:${420 + Math.sin(a) * r * 0.62 - 40}px;background:${PAL[[2, 4, 0, 1, 5][i % 5]]}"></i>`; }).join('');
  add(11, c1.html + c2.html + stelle,
    `tl.set('#t11b',{opacity:0},0);` + `tl.fromTo('#t11a-img',{scale:1},{scale:1.22,duration:${f3(tb - s.inizio)},ease:'power1.in',immediateRender:false},${f3(s.inizio)});\n` +
    `tl.set('#t11a',{opacity:0},${f3(tb - 0.04)});tl.fromTo('#t11b',{opacity:1,scale:0.6},{opacity:1,scale:1,duration:0.45,ease:'back.out(2.2)',immediateRender:false},${f3(tb - 0.04)});\n` +
    `tl.fromTo('#t11b',{x:0},{x:14,duration:0.05,yoyo:true,repeat:9,ease:'sine.inOut',immediateRender:false},${f3(tb)});\n` +
    Array.from({ length: 14 }, (_, i) => appare('#e11-' + i, tb + (i % 4) * 0.04, 0.5, 'back.out(3)', '{opacity:0,scale:0,rotation:0}', '{opacity:1,scale:1,rotation:' + (45 + i * 20) + '}')).join(''));
}
// S12 · saltano su e giù, cadono, risate
{ const s = S(12); const c1 = cornice('t12a', 't16.jpg', { cx: 0.5, scala: 0.97, rot: 1 }); const c2 = cornice('t12b', 't17.jpg', { cx: 0.5, scala: 0.97, rot: -1 });
  const ah = [['AH AH AH!', 330, 140, -10, PAL[2]], ['AH AH!', 1350, 200, 9, PAL[4]], ['HA HA!', 300, 560, 6, PAL[6]], ['AH AH AH!', 1320, 600, -7, PAL[5]]];
  const tp = iniziaPagina(12, 17);
  add(12, c1.html + c2.html + ah.map(([tx, x, y, r, col], i) => doodle('ah12-' + i, tx, x, y, r, col, 64)).join(''),
    `tl.set('#t12b',{opacity:0},0);` + `tl.fromTo('#t12a-img',{y:0},{y:-60,duration:0.32,ease:'power2.out',yoyo:true,repeat:5,immediateRender:false},${f3(cue(12, 'saltarono'))});\n` +
    `tl.fromTo('#t12a',{rotation:1},{rotation:-6,duration:0.5,ease:'bounce.out',immediateRender:false},${f3(cue(12, 'caddero'))});\n` + scambio('t12a', 't12b', tp - 0.2) + kb('t12b', tp, s.fine, 1, 1.06) +
    appare('#ah12-0', cue(12, 'risate'), 0.4, 'back.out(2.5)') + appare('#ah12-1', cue(12, 'ridere'), 0.4, 'back.out(2.5)') + appare('#ah12-2', cue(12, 'risero'), 0.4, 'back.out(2.5)') + appare('#ah12-3', cue(12, 'riso'), 0.4, 'back.out(2.5)'));
}
// S13 · la pioggia lava Elmer, il vecchio elefante parla
{ const s = S(13); const c1 = cornice('t13a', 't18.jpg', { cx: 0.5, scala: 0.97, rot: -0.5 }); const c2 = cornice('t13b', 't19.jpg', { cx: 0.5, scala: 0.97, rot: 0.8 });
  const tp = iniziaPagina(13, 19);
  add(13, c1.html + c2.html + `<div id="pioggia13"></div><div class="luce" id="luce13" style="left:${c2.x + c2.w * 0.48}px;top:${c2.y - 20}px;width:${c2.w * 0.58}px;height:${c2.h * 0.95}px"></div>`,
    `tl.set('#t13b',{opacity:0},0);` + `tl.fromTo('#pioggia13',{opacity:0,backgroundPositionY:'0px'},{opacity:0.85,backgroundPositionY:'2400px',duration:${f3(s.fine - s.inizio)},ease:'none',immediateRender:false},${f3(s.inizio)});\n` +
    `tl.fromTo('#t13a-img',{filter:'saturate(0.15)'},{filter:'saturate(1.15)',duration:2.4,ease:'sine.inOut',immediateRender:false},${f3(cue(13, 'lavò'))});\n` + kb('t13a', s.inizio, tp, 1, 1.06) +
    scambio('t13a', 't13b', tp - 0.2) + kb('t13b', tp, s.fine, 1, 1.05) + appare('#luce13', cue(13, 'disse'), 0.6, 'power2.out', '{opacity:0}', '{opacity:1}'));
}
// S14 · la festa: schizzi di colore sugli elefanti grigi, poi la parata
{ const s = S(14); const c1 = cornice('t14a', 't20.jpg', { cx: 0.5, scala: 0.97, rot: 0.6 }); const c2 = cornice('t14b', 't21.jpg', { cx: 0.5, scala: 0.98, rot: -0.8 });
  const sch = Array.from({ length: 18 }, (_, i) => `<i class="schizzo" id="s14-${i}" style="left:${c1.x + c1.w * ((i * 37) % 90) / 100}px;top:${c1.y + c1.h * ((i * 53) % 80) / 100}px;background:${PAL[i % 7]}"></i>`).join('');
  const conf = Array.from({ length: 40 }, (_, i) => `<i class="coriandolo" id="k14-${i}" style="left:${(i * 47) % 1800 + 60}px;top:-40px;background:${PAL[i % 7]}"></i>`).join('');
  const tp = iniziaPagina(14, 21);
  add(14, c1.html + c2.html + sch + conf,
    `tl.set('#t14b',{opacity:0},0);` + `tl.fromTo('#pioggia14',{opacity:0},{opacity:0},0);` + kb('t14a', s.inizio, tp, 1, 1.05) +
    Array.from({ length: 18 }, (_, i) => appare('#s14-' + i, cue(14, 'tingeranno') + i * 0.06, 0.45, 'back.out(2)', '{opacity:0,scale:0}', '{opacity:0.9,scale:1}')).join('') +
    sparisce('[id^=s14-]', tp - 0.2) + scambio('t14a', 't14b', tp - 0.2) + kb('t14b', tp, s.fine, 1, 1.05, 0, 0, 3, -3) +
    Array.from({ length: 40 }, (_, i) => `tl.fromTo('#k14-${i}',{y:0,rotation:0,opacity:1},{y:${1150 + (i % 5) * 30},rotation:${360 + i * 40},duration:${2.6 + (i % 4) * 0.4},ease:'none',immediateRender:false},${f3(cue(14, 'parata') - 0.3 + (i % 10) * 0.12)});`).join('') + '\n');
}
// S15 · la parata: la luce trova l'elefante grigio
{ const s = S(15); const c = cornice('t15', 't22.jpg', { cx: 0.5, scala: 0.98, rot: 0.5 });
  add(15, c.html + `<div id="ombra15" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px"></div>`,
    kb('t15', s.inizio, s.fine, 1.0, 1.05, 2, -2) +
    `tl.fromTo('#ombra15',{opacity:0},{opacity:1,duration:0.8,ease:'sine.inOut',immediateRender:false},${f3(cue(15, 'elefante'))});\n`);
}
// S16 · Elmer frontale parla ai bambini; i piccoli elefanti degli esempi; la tavolozza; «Vuoi giocare con me?»
function elmer(id, larg, riemp, extra = '') {   // elefante frontale a pastello; riemp = 'patch' | colore | 'pois'
  const pid = id + '-pat';
  let pat = '';
  if (riemp === 'patch') { pat = `<pattern id="${pid}" width="600" height="600" patternUnits="userSpaceOnUse">`; for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) pat += `<rect x="${c * 56}" y="${r * 56}" width="56" height="56" fill="${PAL[(r * 4 + c * 7 + ((r * c) % 3)) % 9]}" stroke="#2b2118" stroke-width="2"/>`; pat += '</pattern>'; }
  if (riemp === 'pois') pat = `<pattern id="${pid}" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="${PAL[3]}"/><circle cx="22" cy="22" r="9" fill="${PAL[2]}"/></pattern>`;
  const fill = riemp === 'patch' || riemp === 'pois' ? `url(#${pid})` : riemp;
  const st = 'stroke="#2b2118" stroke-width="5" stroke-linejoin="round"';
  return `<svg id="${id}" viewBox="0 0 600 640" width="${larg}" style="overflow:visible"><defs>${pat}<filter id="${id}-pas"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>
  <g filter="url(#${id}-pas)">
    <ellipse id="${id}-os" cx="135" cy="250" rx="120" ry="140" fill="${fill}" ${st}/><ellipse id="${id}-od" cx="465" cy="250" rx="120" ry="140" fill="${fill}" ${st}/>
    <rect x="170" y="430" width="90" height="170" rx="26" fill="${fill}" ${st}/><rect x="340" y="430" width="90" height="170" rx="26" fill="${fill}" ${st}/>
    <ellipse cx="300" cy="420" rx="200" ry="150" fill="${fill}" ${st}/>
    <circle cx="300" cy="250" r="150" fill="${fill}" ${st}/>
    <path id="${id}-pr" d="M265,300 C262,380 268,450 285,500 C296,532 330,540 338,512 C344,494 330,488 322,500 C312,470 318,390 335,300 Z" fill="${fill}" ${st}/>
    <g id="${id}-occhi"><ellipse cx="240" cy="235" rx="24" ry="28" fill="#fff" ${st}/><ellipse cx="360" cy="235" rx="24" ry="28" fill="#fff" ${st}/><circle cx="244" cy="240" r="10" fill="#2b2118"/><circle cx="356" cy="240" r="10" fill="#2b2118"/></g>
    <path d="M230,322 Q300,360 370,322" fill="none" stroke="#2b2118" stroke-width="5" stroke-linecap="round"/>
    ${extra}
  </g></svg>`;
}
{ const s = S(16);
  const fr = s.frasi; const tFr = (k) => fr[k][0].t;
  const AMICI = [
    ['a16-0', '#8d8f93', `<path d="M40,520 L-40,500 M40,560 L-50,560 M40,600 L-40,620" stroke="#2b2118" stroke-width="9" stroke-linecap="round"/>`, 'veloce'],
    ['a16-1', PAL[4], `<circle cx="160" cy="600" r="80" fill="none" stroke="#2b2118" stroke-width="14"/><circle cx="440" cy="600" r="80" fill="none" stroke="#2b2118" stroke-width="14"/><circle cx="160" cy="600" r="10" fill="#2b2118"/><circle cx="440" cy="600" r="10" fill="#2b2118"/><rect x="120" y="500" width="360" height="30" rx="12" fill="#2b2118"/>`, 'carrozzina'],
    ['a16-2', PAL[6], `<circle cx="240" cy="235" r="46" fill="none" stroke="#2b2118" stroke-width="10"/><circle cx="360" cy="235" r="46" fill="none" stroke="#2b2118" stroke-width="10"/><path d="M286,232 L314,232" stroke="#2b2118" stroke-width="10"/>`, 'occhiali'],
    ['a16-3', PAL[1], `<path d="M60,250 C50,215 85,200 100,225 C112,245 95,262 80,270" fill="${PAL[0]}" stroke="#2b2118" stroke-width="7"/>`, 'orecchio'],
    ['a16-4', 'pois', `<rect x="350" y="470" width="190" height="150" rx="10" fill="#fffdf7" stroke="#2b2118" stroke-width="7"/><rect x="368" y="488" width="70" height="52" fill="${PAL[0]}"/><rect x="452" y="488" width="70" height="52" fill="${PAL[4]}"/><rect x="368" y="552" width="70" height="52" fill="${PAL[6]}"/><rect x="452" y="552" width="70" height="52" fill="${PAL[2]}"/>`, 'immagini'],
  ];
  const amici = AMICI.map(([id, col, ex], i) => `<div class="amico" id="${id}w" style="left:${1000 + (i % 3) * 290}px;top:${i < 3 ? 40 : 380}px">${elmer(id, 250, col, ex)}</div>`).join('');
  const tav = PAL.slice(0, 9).map((c, i) => `<i class="tav" id="p16-${i}" style="background:${c};left:${1050 + Math.cos(i / 9 * 6.283) * 300}px;top:${330 + Math.sin(i / 9 * 6.283) * 250}px"></i>`).join('');
  const gioc = fr[17].filter((c) => !['E', 'chiedigli'].includes(c.etichetta));
  const grandi = `<div id="gioca16">${gioc.map((c) => `<span>${esc(c.etichetta)}</span>`).join(' ')}</div>`;
  add(16, `<div class="amico" id="el16w" style="left:250px;top:40px">${elmer('el16', 640, 'patch')}</div>` + amici + tav + grandi +
    `<div id="grigi16"></div>`,
    appare('#el16w', s.inizio, 0.9, 'back.out(1.5)', '{opacity:0,y:200,scale:0.7}', '{opacity:1,y:0,scale:1}') +
    // rimbalzo leggero sulle parole (parla) e proboscide che oscilla
    fr.flat().filter((_, i) => i % 2 === 0).map((c) => `tl.fromTo('#el16w',{y:0},{y:-10,duration:0.16,ease:'sine.out',yoyo:true,repeat:1,immediateRender:false},${f3(c.t)});`).join('') + '\n' +
    `tl.fromTo('#el16-pr',{rotation:-4,transformOrigin:'50% 0%'},{rotation:4,duration:0.7,ease:'sine.inOut',yoyo:true,repeat:${Math.floor((s.fine - s.inizio) / 0.7)},immediateRender:false},${f3(s.inizio)});\n` +
    [['a16-0', 'corre'], ['a16-1', 'carrozzina'], ['a16-2', 'occhiali'], ['a16-3', 'apparecchio'], ['a16-4', 'immagini']].map(([id, w]) => appare('#' + id + 'w', cue(16, w), 0.55, 'back.out(1.8)', '{opacity:0,scale:0.3,y:60}', '{opacity:1,scale:1,y:0}')).join('') +
    `tl.fromTo('#striscia',{y:0},{y:-14,duration:0.25,yoyo:true,repeat:3,ease:'sine.inOut',immediateRender:false},${f3(cue(16, 'sotto'))});\n` +
    sparisce('[id^=a16-]', tFr(10) - 0.1, 0.4) +
    PAL.map((_, i) => appare('#p16-' + i, cue(16, 'colore') + i * 0.08, 0.5, 'back.out(2)', '{opacity:0,scale:0}', '{opacity:1,scale:1,rotation:' + (i * 13) + '}')).join('') +
    `tl.to('[id^=p16-]',{rotation:'+=120',duration:2.2,ease:'sine.inOut'},${f3(cue(16, 'sei') + 0.3)});` + sparisce('[id^=p16-]', tFr(12) - 0.1) +
    // «nascondere i miei colori»: Elmer diventa grigio per un momento
    `tl.fromTo('#el16',{filter:'grayscale(0)'},{filter:'grayscale(1)',duration:0.6,immediateRender:false},${f3(cue(16, 'nascondere'))});tl.fromTo('#el16',{filter:'grayscale(1)'},{filter:'grayscale(0)',duration:0.8,immediateRender:false},${f3(tFr(15))});\n` +
    appare('#gioca16', cue(16, 'Vuoi') - 0.1, 0.6, 'back.out(1.6)', '{opacity:0,scale:0.5}', '{opacity:1,scale:1}') + sparisce('#gioca16', tFr(18) - 0.1) +
    `tl.fromTo('#grigi16',{opacity:0},{opacity:1,duration:0.5,immediateRender:false},${f3(tFr(18))});tl.to('#grigi16',{opacity:0,duration:0.5},${f3(tFr(19))});\n` +
    AMICI.map(([id], i) => `tl.fromTo('#${id}w',{opacity:0,scale:0.5,y:80},{opacity:1,scale:1,y:0,duration:0.5,ease:'back.out(1.8)',immediateRender:false},${f3(tFr(19) + 0.1 + i * 0.12)});`).join('') + '\n');
}

// --- transizioni: tendina a quadretti tra le parti, dissolvenza nella stessa parte ---
const tessere = Array.from({ length: 16 * 9 }, (_, i) => `<i class="tes" id="tes${i}" style="left:${(i % 16) * 120}px;top:${Math.floor(i / 16) * 120}px;background:${PAL[(i * 5 + Math.floor(i / 16) * 3) % 9 === 8 ? 0 : (i * 5 + Math.floor(i / 16) * 3) % 9]}"></i>`).join('');
let trJs = '';
SCENE.forEach((s, i) => {
  if (i === 0) { trJs += `tl.fromTo('#sc1',{opacity:0},{opacity:1,duration:0.4,immediateRender:false},0);\n`; return; }
  const p = SCENE[i - 1], tm = f3((p.fine + s.inizio) / 2);
  if (s.parte !== p.parte) {
    trJs += `tl.fromTo('.tes',{scale:0},{scale:1.02,duration:0.3,ease:'power2.out',stagger:{each:0.0025,from:'start',grid:[9,16],axis:'x'},immediateRender:false},${f3(tm - 0.7)});`;
    trJs += `tl.set('#sc${p.n}',{opacity:0},${tm});tl.set('#sc${s.n}',{opacity:1},${tm});`;
    trJs += `tl.fromTo('.tes',{scale:1.02},{scale:0,duration:0.3,ease:'power2.in',stagger:{each:0.0025,from:'end',grid:[9,16],axis:'x'},immediateRender:false},${f3(tm + 0.05)});\n`;
  } else {
    trJs += `tl.to('#sc${p.n}',{opacity:0,duration:0.6,ease:'sine.inOut'},${f3(tm - 0.3)});tl.fromTo('#sc${s.n}',{opacity:0},{opacity:1,duration:0.6,ease:'sine.inOut',immediateRender:false},${f3(tm - 0.3)});\n`;
  }
});

// --- striscia CAA ---
const schedaHtml = (c, id) => c.img ? `<div class="sc" id="${id}" style="width:${c.w}px"><img src="${c.img}" style="width:${c.w}px;height:${ALT}px"></div>`
  : `<div class="sc testo ${c.etichetta.startsWith('BUM') ? 'bum' : ''}" id="${id}" style="width:${c.w}px"><span>${esc(c.etichetta)}</span></div>`;
let strHtml = '', strJs = '';
blocchi.forEach((b, bi) => {
  strHtml += `<div class="blocco" id="bl${bi}">${b.map((c, ci) => schedaHtml(c, `c${bi}-${ci}`)).join('')}</div>`;
  strJs += `tl.fromTo('#bl${bi}',{opacity:0,y:24},{opacity:1,y:0,duration:0.22,ease:'power2.out',immediateRender:false},${b.da});tl.to('#bl${bi}',{opacity:0,y:-18,duration:0.18,ease:'power1.in'},${f3(b.a - 0.18)});\n`;
  b.forEach((c, ci) => { const col = PAL[(bi + ci) % 7 === 7 ? 0 : (bi + ci) % 7];
    strJs += `tl.fromTo('#c${bi}-${ci}',{opacity:0.36,scale:1,y:0,boxShadow:'0 0 0 0px ${col}'},{opacity:1,scale:1.1,y:-8,boxShadow:'0 0 0 7px ${col}',duration:0.16,ease:'back.out(2.4)',immediateRender:false},${f3(c.t - 0.06)});tl.to('#c${bi}-${ci}',{scale:1,y:0,boxShadow:'0 0 0 0px ${col}',duration:0.2,ease:'power1.out'},${f3(c.t + Math.max(0.2, c.d))});`; });
  strJs += '\n';
});

// --- cartello finale ---
const fineHtml = `<div id="fine"><div class="fine-in"><div class="f1">3 dicembre</div><div class="f2">Giornata internazionale<br>delle persone con disabilità</div><div class="f3">Ognuno ha i suoi colori.</div></div></div>`;
const tFine = f3(SCENE.at(-1).fine);
const fineJs = `tl.fromTo('#fine',{opacity:0},{opacity:1,duration:0.6,ease:'sine.inOut',immediateRender:false},${tFine});tl.fromTo('.fine-in',{scale:0.85},{scale:1,duration:0.8,ease:'back.out(1.6)',immediateRender:false},${tFine});\n`;

const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>Elmer · bozza 16:9</title>
<style>
  @font-face { font-family: 'Atkinson'; font-weight: 400; src: url('lib/fonts/Atkinson-400.woff2') format('woff2'); }
  @font-face { font-family: 'Atkinson'; font-weight: 700; src: url('lib/fonts/Atkinson-700.woff2') format('woff2'); }
  html, body { margin: 0; background: #000; }
  #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #f6eedd; font-family: Atkinson; color: #2b2118; }
  #carta { position: absolute; inset: 0; z-index: 1; opacity: .55; mix-blend-mode: multiply; pointer-events: none; }
  .scena { position: absolute; inset: 0; opacity: 0; z-index: 2; }
  .cornice { position: absolute; background: #fffdf7; padding: 12px; box-shadow: 0 16px 34px rgba(70,45,20,.28), 0 2px 4px rgba(70,45,20,.2); }
  .clip { overflow: hidden; position: relative; }
  .clip img { display: block; transform-origin: 50% 50%; }
  .sopra { position: absolute; left: 12px; top: 12px; pointer-events: none; }
  .libero { position: absolute; }
  #tit1 { position: absolute; left: 120px; top: 230px; display: flex; gap: 12px; }
  .let { display: inline-block; font-weight: 700; font-size: 190px; line-height: 1; padding: 6px 22px 18px; border: 6px solid #2b2118; border-radius: 10px; opacity: 0; }
  #sub1 { position: absolute; left: 130px; top: 500px; font-size: 64px; font-weight: 700; opacity: 0; }
  .quad { position: absolute; width: 180px; height: 180px; border: 6px solid #2b2118; border-radius: 8px; opacity: 0; display: flex; align-items: flex-end; justify-content: center; box-shadow: 0 8px 16px rgba(0,0,0,.18); }
  .quad span { background: #fffdf7; font-size: 26px; font-weight: 700; padding: 2px 10px; margin-bottom: 10px; border-radius: 6px; }
  .quad.grigio { width: 240px; height: 240px; }
  .quad .x { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 220px; color: #d8262e; line-height: 1; }
  .doodle { position: absolute; font-weight: 700; opacity: 0; text-shadow: 3px 3px 0 #fffdf7; }
  .fumetto { position: absolute; z-index: 5; font-size: 40px; font-weight: 700; padding: 14px 26px; border: 5px solid #2b2118; border-radius: 40px; opacity: 0; white-space: nowrap; box-shadow: 0 8px 18px rgba(0,0,0,.18); }
  .fumetto::after { content: ''; position: absolute; bottom: -26px; left: 46px; border: 14px solid transparent; border-top: 22px solid #2b2118; }
  .fumetto.dx::after { left: auto; right: 46px; }
  #notte5 { position: absolute; inset: 0; background: #4a5fa8; mix-blend-mode: multiply; opacity: 0; }
  #stelle5 { position: absolute; inset: 0; opacity: 0; }
  .stella { position: absolute; width: 10px; height: 10px; background: #fff7c2; border-radius: 50%; box-shadow: 0 0 12px #fff7c2; }
  #luna5 { position: absolute; left: 1600px; top: 70px; width: 120px; height: 120px; border-radius: 50%; box-shadow: -26px 10px 0 0 #fff2a8; }
  #alba5 { position: absolute; inset: 0; background: linear-gradient(0deg, #ff9a3c, #ffd28a 60%, transparent); mix-blend-mode: soft-light; opacity: 0; }
  .pensiero { position: absolute; left: 1250px; top: 70px; width: 460px; height: 260px; background: #fffdf7; border: 5px solid #2b2118; border-radius: 50%; opacity: 0; z-index: 6; }
  .ha { position: absolute; left: 120px; top: 30px; font-size: 52px; font-weight: 700; color: #6b6e75; }
  .bacca { position: absolute; width: 26px; height: 26px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #b9bcc2, #6d7178 60%, #43464c); opacity: 0; z-index: 5; }
  .grande { position: absolute; font-size: 300px; font-weight: 700; opacity: 0; text-shadow: 6px 6px 0 #fffdf7; }
  .nuvola { position: absolute; width: 260px; height: 90px; background: #fffdf7; border-radius: 60px; opacity: 0; box-shadow: 60px -30px 0 -10px #fffdf7, 130px 0 0 -6px #fffdf7; }
  .esplo { position: absolute; width: 80px; height: 80px; clip-path: polygon(50% 0,62% 36%,100% 38%,70% 60%,80% 100%,50% 76%,20% 100%,30% 60%,0 38%,38% 36%); opacity: 0; z-index: 6; }
  #pioggia13, #pioggia14 { position: absolute; inset: 0; opacity: 0; z-index: 5; background-image: repeating-linear-gradient(105deg, transparent 0 34px, rgba(70,90,160,.45) 34px 37px, transparent 37px 90px); background-size: 100% 600px; }
  .luce { position: absolute; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,246,200,.55), rgba(255,246,200,0)); opacity: 0; mix-blend-mode: screen; z-index: 4; }
  .schizzo { position: absolute; width: 150px; height: 120px; border-radius: 46% 54% 38% 62% / 55% 40% 60% 45%; mix-blend-mode: multiply; opacity: 0; z-index: 5; }
  .coriandolo { position: absolute; width: 18px; height: 28px; z-index: 6; opacity: 0; }
  #ombra15 { position: absolute; z-index: 4; opacity: 0; background: radial-gradient(circle at 22% 22%, transparent 120px, rgba(25,20,15,.55) 240px); }
  .amico { position: absolute; transform-origin: 50% 100%; }
  .amico[id^=a16], #el16w { opacity: 0; }
  .tav { position: absolute; width: 90px; height: 90px; border: 5px solid #2b2118; border-radius: 8px; opacity: 0; }
  #gioca16 { position: absolute; left: 930px; right: 40px; top: 230px; text-align: center; opacity: 0; z-index: 7; line-height: 1.5; }
  #gioca16 span { display: inline-block; font-size: 92px; font-weight: 700; background: #fffdf7; border: 7px solid #2b2118; border-radius: 18px; padding: 8px 30px; margin: 0 8px; box-shadow: 0 10px 0 ${PAL[0]}; }
  #grigi16 { position: absolute; inset: 0; background: #8d8f93; mix-blend-mode: saturation; opacity: 0; z-index: 3; pointer-events: none; }
  #striscia { position: absolute; left: 0; right: 0; top: 820px; height: 240px; z-index: 20; }
  #striscia::before { content: ''; position: absolute; inset: 0 30px 6px; background: rgba(255,253,247,.92); border-radius: 24px; box-shadow: 0 -2px 0 rgba(43,33,24,.08), 0 10px 26px rgba(70,45,20,.18); }
  .blocco { position: absolute; left: 0; right: 0; top: 26px; display: flex; justify-content: center; gap: ${GAP}px; opacity: 0; }
  .sc { height: ${ALT}px; background: #fff; border-radius: 6px; transform-origin: 50% 100%; opacity: .36; }
  .sc img { display: block; border-radius: 4px; }
  .sc.testo { border: 3px solid #2b2118; box-sizing: border-box; display: flex; align-items: center; justify-content: center; }
  .sc.testo span { font-size: 44px; font-weight: 700; }
  .sc.testo.bum span { font-size: 70px; color: #d8262e; }
  .tes { position: absolute; width: 120px; height: 120px; z-index: 50; transform: scale(0); border: 3px solid #2b2118; box-sizing: border-box; }
  #fine { position: absolute; inset: 0; z-index: 60; opacity: 0; background: #f6eedd; display: flex; align-items: center; justify-content: center; }
  .fine-in { text-align: center; padding: 50px 90px; border: 12px solid; border-image: repeating-linear-gradient(90deg, ${PAL.slice(0, 7).map((c, i) => `${c} ${i * 40}px ${(i + 1) * 40}px`).join(', ')}) 12; background: #fffdf7; }
  .f1 { font-size: 110px; font-weight: 700; color: ${PAL[2]}; }
  .f2 { font-size: 64px; font-weight: 700; line-height: 1.15; margin-top: 10px; }
  .f3 { font-size: 46px; margin-top: 26px; }
  #bozza { position: absolute; right: 36px; top: 10px; z-index: 70; font-size: 28px; letter-spacing: 1px; color: #6f665b; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOT}" data-width="${W}" data-height="${H}" data-fps="${FPS}">
  <svg id="carta" width="${W}" height="${H}"><filter id="grana"><feTurbulence type="fractalNoise" baseFrequency="0.85 0.6" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0.35 0"/></filter><rect width="${W}" height="${H}" filter="url(#grana)"/></svg>
${SCENE.map((s) => `  <section class="scena" id="sc${s.n}" data-timeline-label="Scena ${s.n}">${scHtml[s.n] || ''}</section>`).join('\n')}
  <div id="pioggia14"></div>
  <div id="striscia">${strHtml}</div>
  <div id="tessere">${tessere}</div>
${fineHtml}
  <div id="bozza">BOZZA</div>
  <audio id="voce-storia" class="clip" src="assets/audio/voce-storia.wav" data-start="0" data-duration="${DUR_STORIA}" data-track-index="1" data-volume="0.81" data-label="voce: la storia"></audio>
  <audio id="voce-elmer" class="clip" src="assets/audio/voce-elmer.wav" data-start="${ELMER_T0}" data-duration="${DUR_ELMER}" data-track-index="1" data-volume="0.79" data-label="voce: Elmer parla ai bambini"></audio>
</div>
<script src="lib/gsap.min.js"></script>
<script>
  const tl = gsap.timeline({ paused: true });
${SCENE.map((s) => scJs[s.n] || '').join('')}
${trJs}
${strJs}
${fineJs}
  tl.set({}, {}, ${TOT});
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(DIR, 'index.html'), html);
fs.writeFileSync(path.join(DIR, 'dati', 'mappa-tempi.json'), JSON.stringify(SCENE.map((s) => ({ scena: s.n, inizio: s.inizio, fine: s.fine, frasi: s.frasi.map((f) => f.map((c) => ({ parola: c.etichetta, t: c.t, d: c.d }))) })), null, 1));
const mmss = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${(x % 60).toFixed(3).padStart(6, '0')}`;
console.log('bozza:', SCENE.length, 'scene ·', blocchi.length, 'blocchi CAA ·', schedeTutte.length, 'schede (' + nonTrovate + ' senza corrispondenza, interpolate) · durata', mmss(TOT));
SCENE.forEach((s) => console.log(`  scena ${String(s.n).padStart(2)}  ${mmss(s.inizio)} – ${mmss(s.fine)}`));
