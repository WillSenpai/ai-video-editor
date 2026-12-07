// C06 · Technical Blueprint × Cyberpunk (SVG). Tavola tecnica blu di Prussia: turbina a iride disegnata a linee (pale,
// anelli, mozzo) con quote e richiami; ingranaggi in vista esplosa, colonne di dati, strisce di pericolo, mirino HUD.
// Hero: vista esplosa lungo l'asse (anelli che si separano in profondità isometrica) e accensione neon ciano/magenta.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { fondo: '#0b2a55', griglia: '#3d6aa8', linea: '#dfeaff', ciano: '#18f0ff', magenta: '#ff2bd1', giallo: '#ffe14d', nero: '#05101f' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const glow = el('filter', { id: 'neon', x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
  const sfoc = el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '0.01', result: 'b' }, glow);
  const mg = el('feMerge', {}, glow); el('feMergeNode', { in: 'b' }, mg); el('feMergeNode', { in: 'b' }, mg); el('feMergeNode', { in: 'SourceGraphic' }, mg);
  const pt = el('pattern', { id: 'g', width: 40, height: 40, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M40,0H0V40', fill: 'none', stroke: P.griglia, 'stroke-width': 0.6, opacity: 0.55 }, pt);
  const pt2 = el('pattern', { id: 'G', width: 200, height: 200, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M200,0H0V200', fill: 'none', stroke: P.griglia, 'stroke-width': 1.4, opacity: 0.8 }, pt2);
  const strP = el('pattern', { id: 'peric', width: 40, height: 40, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 20, height: 40, fill: P.giallo }, strP);
  el('rect', { width: w, height: h, fill: P.fondo }, svg);
  el('rect', { width: w, height: h, fill: 'url(#g)' }, svg);
  el('rect', { width: w, height: h, fill: 'url(#G)' }, svg);
  const rnd = casuale(6);
  const CX = 760, CY = 540;
  // turbina: 5 strati (anello esterno, pale, anello medio, mozzo, perno) — ogni strato separabile
  const strati = [];
  const strato = () => { const g = el('g', {}, svg); strati.push(g); return g; };
  const traccia = (g, d, sw = 2) => { const p = el('path', { d, fill: 'none', stroke: P.linea, 'stroke-width': sw, 'stroke-linecap': 'round' }, g); return p; };
  const cerchio = (r) => `M${r},0A${r},${r} 0 1 1 ${-r},0A${r},${r} 0 1 1 ${r},0`;
  const sEst = strato(); const pEst = [traccia(sEst, cerchio(330), 3), traccia(sEst, cerchio(300), 1.5)];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pEst.push(traccia(sEst, `M${Math.cos(a) * 300},${Math.sin(a) * 300}L${Math.cos(a) * (i % 4 ? 312 : 330)},${Math.sin(a) * (i % 4 ? 312 : 330)}`, 1.2)); }
  const sPale = strato(); const pPale = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a);
    const d = `M${c * 90},${s * 90}Q${Math.cos(a + 0.5) * 210},${Math.sin(a + 0.5) * 210} ${Math.cos(a + 0.25) * 290},${Math.sin(a + 0.25) * 290}L${Math.cos(a + 0.42) * 290},${Math.sin(a + 0.42) * 290}Q${Math.cos(a + 0.62) * 190},${Math.sin(a + 0.62) * 190} ${Math.cos(a + 0.3) * 90},${Math.sin(a + 0.3) * 90}Z`;
    pPale.push(traccia(sPale, d, 1.8)); }
  const sMed = strato(); const pMed = [traccia(sMed, cerchio(150), 2.5), traccia(sMed, cerchio(132), 1)];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pMed.push(traccia(sMed, cerchio(12).replace(/M(-?[\d.]+),0/, `M${Math.cos(a) * 141 + 12},${Math.sin(a) * 141}`).replace(/A12,12 0 1 1 (-?[\d.]+),0A12,12 0 1 1 (-?[\d.]+),0/, `A12,12 0 1 1 ${Math.cos(a) * 141 - 12},${Math.sin(a) * 141}A12,12 0 1 1 ${Math.cos(a) * 141 + 12},${Math.sin(a) * 141}`), 1.4)); }
  const sMoz = strato(); const pMoz = [traccia(sMoz, cerchio(80), 3), traccia(sMoz, 'M-80,0H80M0,-80V80', 1)];
  const sPer = strato(); const pPer = [traccia(sPer, cerchio(28), 3), traccia(sPer, cerchio(10), 2)];
  const tutte = [...pEst, ...pPale, ...pMed, ...pMoz, ...pPer];
  tutte.forEach((p) => { const L = p.getTotalLength(); p.setAttribute('stroke-dasharray', L); p.dataset.L = L; });
  // quote e richiami (con etichette mono)
  const quote = el('g', { 'font-family': 'JetBrains Mono', 'font-size': 18, fill: P.linea }, svg);
  const Q = [
    { d: `M${CX - 330},${CY + 400}H${CX + 330}M${CX - 330},${CY + 385}V${CY + 415}M${CX + 330},${CY + 385}V${CY + 415}`, tx: CX - 60, ty: CY + 392, s: 'Ø 660.00' },
    { d: `M${CX + 120},${CY - 120}L${CX + 420},${CY - 380}H${CX + 620}`, tx: CX + 440, ty: CY - 392, s: 'PALA ×12 · 18°' },
    { d: `M${CX + 60},${CY + 60}L${CX + 420},${CY + 260}H${CX + 640}`, tx: CX + 440, ty: CY + 248, s: 'MOZZO · Ø 160 · H7' },
  ].map((q) => { const p = el('path', { d: q.d, fill: 'none', stroke: P.linea, 'stroke-width': 1.3 }, quote); const L = p.getTotalLength(); p.setAttribute('stroke-dasharray', L);
    const t = el('text', { x: q.tx, y: q.ty }, quote); t.textContent = q.s; return { p, t, L }; });
  // ingranaggi esplosi (destra)
  const ingr = [0, 1, 2].map((i) => { const g = el('g', {}, svg); const n = 10 + i * 4, R = 60 + i * 18; let d = '';
    for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, r = k % 2 ? R : R - 12; d += `${k ? 'L' : 'M'}${Math.cos(a) * r},${Math.sin(a) * r}`; }
    el('path', { d: d + 'Z', fill: 'none', stroke: P.linea, 'stroke-width': 1.6 }, g); el('circle', { r: R * 0.35, fill: 'none', stroke: P.linea, 'stroke-width': 1.2 }, g);
    return { g, R, x: 1500, y: 300 + i * 220 }; });
  // colonne di dati, strisce di pericolo, mirino, cartiglio
  const dati = el('g', { 'font-family': 'JetBrains Mono', 'font-size': 15, fill: P.ciano }, svg);
  const righeDati = Array.from({ length: 22 }, (_, i) => el('text', { x: 1720, y: 120 + i * 40 }, dati));
  const hex = () => Math.floor(rnd() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const valori = Array.from({ length: 60 }, () => `${hex()} ${hex()}`);
  const peric = el('rect', { x: 0, y: h - 46, width: w, height: 22, fill: 'url(#peric)', opacity: 0.9 }, svg);
  const mirino = el('g', { stroke: P.magenta, 'stroke-width': 2, fill: 'none' }, svg);
  el('path', { d: 'M-60,-60h30M-60,-60v30M60,-60h-30M60,-60v30M-60,60h30M-60,60v-30M60,60h-30M60,60v-30', 'stroke-width': 3 }, mirino);
  el('circle', { r: 6, fill: P.magenta }, mirino);
  const cart = el('g', { 'font-family': 'JetBrains Mono', fill: P.linea }, svg);
  el('rect', { x: 40, y: h - 220, width: 420, height: 150, fill: 'none', stroke: P.linea, 'stroke-width': 1.5 }, cart);
  el('line', { x1: 40, x2: 460, y1: h - 170, y2: h - 170, stroke: P.linea }, cart);
  el('text', { x: 58, y: h - 185, 'font-size': 22 }, cart).textContent = 'TAV. 07 — TURBINA IRIS';
  el('text', { x: 58, y: h - 130, 'font-size': 16 }, cart).textContent = 'SCALA 1:4 · REV. C · NEO-KYOTO WORKS';
  el('text', { x: 58, y: h - 100, 'font-size': 16 }, cart).textContent = 'MAT. TITANIO GR5 · TOLL. ±0,02';

  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const misto = (a, b, k) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  function aggiorna(t) {
    const neon = fase(t, 3.6, 4.3, 'power2.inOut') * (1 - 0.35 * fase(t, 5.4, 6.6, 'sine.inOut'));
    // disegno a linee: si traccia in sequenza (trim)
    tutte.forEach((p, i) => p.setAttribute('stroke-dashoffset', +p.dataset.L * (1 - fase(t, -0.6 + (i % 40) * 0.025, 0.5 + (i % 40) * 0.025, 'power2.inOut'))));
    // esplosione: gli strati si separano lungo l'asse (spostamento isometrico) e ruotano a velocità diverse
    const esp = fase(t, 3.5, 4.4, 'expo.inOut') * (1 - fase(t, 5.2, 6.3, 'back(1.4).inOut'));
    strati.forEach((g, i) => {
      const k = i - 2;
      const ox = CX + 60 * esp + k * 85 * esp, oy = CY - k * 50 * esp;
      const rot = (i === 1 ? t * 30 : i === 0 ? -t * 6 : t * (i - 2) * 10) + 90 * esp * (i % 2 ? 1 : -1);
      const sk = 1 - 0.35 * esp;
      g.setAttribute('transform', `translate(${ox},${oy}) scale(${1},${sk}) rotate(${rot})`);
      // accensione neon: colore e bagliore
      const col = misto(P.linea, i % 2 ? P.magenta : P.ciano, neon);   // colore interpolato: niente cambio di colpo
      g.querySelectorAll('path').forEach((p) => p.setAttribute('stroke', col));
      g.setAttribute('filter', 'url(#neon)');
      g.setAttribute('opacity', 0.75 + 0.25 * (1 - neon) + 0.25 * neon);
    });
    sfoc.setAttribute('stdDeviation', (0.01 + 5 * neon).toFixed(3));
    Q.forEach((q, i) => { const k = fase(t, 1.2 + i * 0.25, 1.9 + i * 0.25, 'power2.out'); q.p.setAttribute('stroke-dashoffset', q.L * (1 - k)); q.t.setAttribute('opacity', fase(t, 1.7 + i * 0.25, 2.0 + i * 0.25)); });
    quote.setAttribute('opacity', 1 - 0.7 * esp);
    ingr.forEach((g, i) => { const k = fase(t, 0.8 + i * 0.2, 1.5 + i * 0.2, 'back(1.6).out'); const dx = 60 * esp * (i - 1);
      g.g.setAttribute('transform', `translate(${g.x + dx},${g.y}) rotate(${(i % 2 ? -1 : 1) * t * (40 - i * 8)}) scale(${k})`); });
    righeDati.forEach((r, i) => { const o = Math.floor(t * 8) + i; r.textContent = valori[o % valori.length] + '  ' + (i % 3 ? 'OK' : '··'); r.setAttribute('opacity', fase(t, 0.3 + i * 0.03, 0.6 + i * 0.03) * (0.5 + 0.5 * (i % 2))); });
    peric.setAttribute('x', -((t * 80) % 56.57));
    // mirino: insegue il centro della turbina, aggancio nell'hero
    const kc = fase(t, 2.2, 3.4, 'power3.inOut');
    mirino.setAttribute('transform', `translate(${mix(1300, CX, kc) + 40 * Math.sin(t * 1.7) * (1 - kc)},${mix(820, CY, kc) + 30 * Math.cos(t * 1.3) * (1 - kc)}) scale(${1 + 0.5 * Math.sin(Math.PI * fase(t, 3.4, 3.7))}) rotate(${45 * fase(t, 3.4, 3.8, 'back(2).out')})`);
    mirino.setAttribute('opacity', fase(t, 0.8, 1.2));
  }
  return { aggiorna };
}
