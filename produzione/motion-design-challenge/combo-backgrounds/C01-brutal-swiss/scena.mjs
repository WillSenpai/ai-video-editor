// C01 · Neo-Brutalism × Swiss Design (SVG). Griglia svizzera a 12 colonne con moduli brutalisti (bordo 5 px, ombra piena).
// Elemento principale: il numerale «07» gigante tagliato da una maschera. Secondari: scheda indice, bollino con testo su
// percorso, codice a barre, blocco freccia, regole rosse, etichette, banda a scacchi, crocini di registro.
// Hero: il numerale rulla da 07 a 08 mentre tutti i moduli si riallineano su una nuova griglia e le ombre si allungano.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { carta: '#eeebe3', nero: '#111111', rosso: '#e8321e', giallo: '#ffd900', blu: '#2346ff', grigio: '#c9c3b6' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  el('rect', { width: w, height: h, fill: P.carta }, svg);
  const M = 64, COL = 12, G = 16, CW = (w - 2 * M - (COL - 1) * G) / COL;
  const X = (c) => M + c * (CW + G);
  // griglia: colonne sottili che si tracciano
  const gr = el('g', { stroke: P.grigio, 'stroke-width': 1 }, svg);
  const colonne = Array.from({ length: COL + 1 }, (_, c) => el('line', { x1: c < COL ? X(c) : w - M, x2: c < COL ? X(c) : w - M, y1: M, y2: M }, gr));
  // numerale gigante con maschera (rullo delle cifre)
  const cp = el('clipPath', { id: 'finestra' }, defs);
  el('rect', { x: X(0) - 10, y: 250, width: X(7) - X(0) + 20, height: 700 }, cp);
  const rullo = el('g', { 'clip-path': 'url(#finestra)' }, svg);
  const cifre = el('g', {}, rullo);
  ['07', '08'].forEach((tx, i) => { const t = el('text', { x: X(0) - 18, y: 900 + i * 760, 'font-family': 'Archivo Black', 'font-size': 780, 'letter-spacing': -40, fill: P.nero }, cifre); t.textContent = tx; });
  const barraRossa = el('rect', { x: 0, y: 600, width: 0, height: 64, fill: P.rosso }, svg);

  // moduli: [chiave, colonna, y, larghezza in colonne, altezza] in due impaginazioni A (sviluppo) e B (hero)
  const LAY = {
    scheda: [[8, 96, 4, 300], [7, 560, 5, 260]],
    blocco: [[8, 440, 2, 220], [10, 150, 2, 300]],
    tag: [[10, 440, 2, 220], [7, 150, 3, 120]],
    bollino: [[11, 860, 0, 0], [8, 860, 0, 0]],
    barre: [[8, 720, 4, 120], [7, 860, 3, 120]],
  };
  function modulo(nome, col, ombraCol = P.nero) {
    const g = el('g', {}, svg);
    const ombra = el('rect', { fill: ombraCol }, g);
    const corpo = el('rect', { fill: col, stroke: P.nero, 'stroke-width': 5 }, g);
    return { g, ombra, corpo, nome };
  }
  const scheda = modulo('scheda', P.giallo);
  const tS = [['INDICE', 34, 700], ['07 / 12', 120, 700], ['Griglia · Peso · Ritmo', 30, 400]].map(([s, fs, fw], i) => {
    const t = el('text', { 'font-family': i === 1 ? 'Archivo Black' : 'Inter', 'font-weight': fw, 'font-size': fs, fill: P.nero }, scheda.g); t.textContent = s; return t; });
  const t08 = el('text', { 'font-family': 'Archivo Black', 'font-size': 120, fill: P.nero, opacity: 0 }, scheda.g); t08.textContent = '08 / 12';
  const blocco = modulo('blocco', P.blu);
  const freccia = el('path', { d: 'M-70,0 L50,0 M10,-40 L55,0 L10,40', stroke: P.carta, 'stroke-width': 22, fill: 'none', 'stroke-linecap': 'square' }, blocco.g);
  const tag = modulo('tag', P.carta);
  const tTag = el('text', { 'font-family': 'JetBrains Mono', 'font-size': 26, fill: P.nero }, tag.g); tTag.textContent = 'NO. 12 · 2026';
  const barre = modulo('barre', P.carta);
  const rnd = casuale(4);
  const linee = Array.from({ length: 34 }, () => el('rect', { fill: P.nero }, barre.g));
  const lw = linee.map(() => 3 + Math.floor(rnd() * 3) * 3);
  const scan = el('rect', { fill: P.rosso, opacity: 0.85 }, barre.g);
  // bollino con testo su percorso
  const bol = el('g', {}, svg);
  el('circle', { r: 112, fill: P.rosso, stroke: P.nero, 'stroke-width': 5 }, bol);
  el('path', { id: 'giro', d: 'M0,-80 A80,80 0 1 1 -0.1,-80', fill: 'none' }, bol);
  const tp = el('text', { 'font-family': 'JetBrains Mono', 'font-size': 22, fill: P.carta, 'letter-spacing': 3 }, bol);
  const tpp = el('textPath', { href: '#giro' }, tp); tpp.textContent = 'EDIZIONE · GRIGLIA · PESO · RITMO · ';
  el('text', { x: 0, y: 22, 'text-anchor': 'middle', 'font-family': 'Archivo Black', 'font-size': 64, fill: P.carta }, bol).textContent = '★';
  // regole rosse, banda a scacchi, crocini
  const regole = [0, 1, 2].map((i) => el('rect', { x: X(8), y: 380 + i * 14, height: 4, width: 0, fill: P.rosso }, svg));
  const banda = el('g', {}, svg);
  const cpb = el('clipPath', { id: 'banda' }, defs); el('rect', { x: 0, y: h - 64, width: w, height: 40 }, cpb);
  const scacchi = el('g', { 'clip-path': 'url(#banda)' }, banda);
  const quad = el('g', {}, scacchi);
  for (let i = 0; i < 120; i++) for (let r = 0; r < 2; r++) if ((i + r) % 2 === 0) el('rect', { x: i * 20, y: h - 64 + r * 20, width: 20, height: 20, fill: P.nero }, quad);
  const croci = [[M - 30, M - 30], [w - M + 30, M - 30], [M - 30, h - M - 60], [w - M + 30, h - M - 60]].map(([x, y]) => {
    const g = el('g', { transform: `translate(${x},${y})` }, svg);
    el('line', { x1: -14, x2: 14, y1: 0, y2: 0, stroke: P.nero, 'stroke-width': 2 }, g); el('line', { y1: -14, y2: 14, x1: 0, x2: 0, stroke: P.nero, 'stroke-width': 2 }, g);
    el('circle', { r: 8, fill: 'none', stroke: P.nero, 'stroke-width': 2 }, g); return g; });

  const MOD = { scheda, blocco, tag, barre };
  const RIT = { scheda: 0.25, blocco: 0.45, tag: 0.6, barre: 0.75 };
  function posa(m, chiave, t) {
    const [a, b] = LAY[chiave];
    const k = fase(t, 3.45 + RIT[chiave] * 0.5, 4.25 + RIT[chiave] * 0.5, 'expo.inOut');
    const x = mix(X(a[0]), X(b[0]), k), y = mix(a[1], b[1], k);
    const ww = mix(a[2] * CW + (a[2] - 1) * G, b[2] * CW + (b[2] - 1) * G, k), hh = mix(a[3], b[3], k);
    // ingresso: il modulo cade dall'alto sul suo posto, l'ombra si apre all'atterraggio
    const ki = fase(t, -0.3 + RIT[chiave], 0.35 + RIT[chiave], 'back(1.6).out');
    const ombra = 14 * fase(t, 0.2 + RIT[chiave], 0.55 + RIT[chiave], 'power2.out') + 14 * Math.sin(Math.PI * k);
    return { x, y: y - (1 - ki) * 900, ww, hh, ombra };
  }
  function aggiorna(t) {
    colonne.forEach((l, i) => l.setAttribute('y2', mix(M, h - M, fase(t, -0.6 + i * 0.03, 0.4 + i * 0.03, 'power3.out'))));
    // rullo: 07 → 08 nell'hero (salita con back.out)
    cifre.setAttribute('transform', `translate(0,${-760 * fase(t, 3.5, 4.2, 'back(1.2).inOut') + 120 * (1 - fase(t, -0.4, 0.7, 'expo.out'))})`);
    barraRossa.setAttribute('width', mix(0, X(9), fase(t, 0.3, 1.0, 'expo.out')));
    barraRossa.setAttribute('y', mix(600, 520, fase(t, 3.45, 4.2, 'expo.inOut')));
    for (const [k, m] of Object.entries(MOD)) {
      const p = posa(m, k, t);
      m.corpo.setAttribute('x', p.x); m.corpo.setAttribute('y', p.y); m.corpo.setAttribute('width', p.ww); m.corpo.setAttribute('height', p.hh);
      m.ombra.setAttribute('x', p.x + p.ombra); m.ombra.setAttribute('y', p.y + p.ombra); m.ombra.setAttribute('width', p.ww); m.ombra.setAttribute('height', p.hh);
      if (k === 'scheda') { tS.forEach((tx, i) => { tx.setAttribute('x', p.x + 28); tx.setAttribute('y', p.y + [58, 190, p.hh - 30][i]); });
        const kc = fase(t, 4.0, 4.3, 'sine.inOut'); tS[1].setAttribute('opacity', 1 - kc); t08.setAttribute('opacity', kc); t08.setAttribute('x', p.x + 28); t08.setAttribute('y', p.y + 190 + 20 * (1 - kc)); }
      if (k === 'blocco') freccia.setAttribute('transform', `translate(${p.x + p.ww / 2 + 18 * Math.sin(t * 3)},${p.y + p.hh / 2}) rotate(${-90 * fase(t, 3.6, 4.3, 'back(1.6).out')})`);
      if (k === 'tag') { tTag.setAttribute('x', p.x + 22); tTag.setAttribute('y', p.y + p.hh / 2 + 9); }
      if (k === 'barre') {
        let x = p.x + 20; linee.forEach((r, i) => { r.setAttribute('x', x); r.setAttribute('y', p.y + 16); r.setAttribute('width', lw[i]); r.setAttribute('height', p.hh - 32); x += lw[i] + 5; });
        scan.setAttribute('x', p.x + 10 + (p.ww - 20) * ((t * 0.45) % 1)); scan.setAttribute('y', p.y + 8); scan.setAttribute('width', 4); scan.setAttribute('height', p.hh - 16);
      }
    }
    const [ba, bb] = LAY.bollino;
    const kb = fase(t, 3.6, 4.4, 'expo.inOut');
    bol.setAttribute('transform', `translate(${mix(X(ba[0]) + 60, X(5) + 60, kb)},${mix(ba[1], 210, kb)}) rotate(${t * 40}) scale(${fase(t, 0.6, 1.1, 'back(2).out')})`);
    regole.forEach((r, i) => { r.setAttribute('width', mix(0, X(12) - X(8) - G, fase(t, 1.2 + i * 0.12, 1.9 + i * 0.12, 'expo.out')) * (1 - fase(t, 3.4, 3.8, 'expo.in'))); });
    quad.setAttribute('transform', `translate(${-(t * 60) % 40},0)`);
    croci.forEach((c, i) => c.setAttribute('opacity', fase(t, 0.1 + i * 0.1, 0.4 + i * 0.1)));
  }
  return { aggiorna };
}
