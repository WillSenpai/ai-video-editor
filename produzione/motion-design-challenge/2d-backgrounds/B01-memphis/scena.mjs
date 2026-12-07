// B01 · Memphis Geometry (SVG). Ventidue forme vettoriali entrano con back.out sfalsato, vivono con ritmi propri
// (rotazioni, rimbalzi, squiggle che si disegnano), poi si incastrano in una griglia di piastrelle (hero) che chiude
// con un'onda di rotazioni a 90°. Ogni attributo è funzione di t.
import { el, fase, mix, casuale, limita } from './lib/monta2d.mjs';

const P = { rosa: '#ff5fa2', arancio: '#ff9233', viola: '#6c4cff', blu: '#1f5bff', nero: '#1b1230', fondo: '#fff1e8', fondo2: '#ffe2ee' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const pat = el('pattern', { id: 'puntini', width: 26, height: 26, patternUnits: 'userSpaceOnUse' }, defs);
  el('circle', { cx: 13, cy: 13, r: 3.2, fill: P.nero }, pat);
  const pat2 = el('pattern', { id: 'righe', width: 18, height: 18, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 7, height: 18, fill: P.viola }, pat2);
  el('rect', { width: w, height: h, fill: P.fondo }, svg);
  const fondoPunti = el('rect', { width: w, height: h, fill: 'url(#puntini)', opacity: 0.08 }, svg);
  const tessere = el('g', {}, svg);
  const strato = el('g', {}, svg);
  const rnd = casuale(21);

  // griglia d'arrivo: 6 × 3 piastrelle
  const COL = 6, RIG = 3, TW = w / COL, TH = h / RIG;
  const coloriTessere = [P.fondo2, P.rosa, P.blu, P.arancio, P.viola, P.fondo];
  const TS = [];
  for (let r = 0; r < RIG; r++) for (let c = 0; c < COL; c++) {
    const k = (r * 2 + c * 3) % coloriTessere.length;
    const g = el('g', {}, tessere);
    const rect = el('rect', { x: -TW / 2, y: -TH / 2, width: TW, height: TH, fill: coloriTessere[k] }, g);
    TS.push({ g, rect, cx: c * TW + TW / 2, cy: r * TH + TH / 2, c, r, k });
  }

  // fabbrica di forme (coordinate locali centrate)
  const forme = {
    cerchio: (g, col) => el('circle', { r: 78, fill: col }, g),
    anello: (g, col) => el('circle', { r: 70, fill: 'none', stroke: col, 'stroke-width': 26 }, g),
    triangolo: (g, col) => el('path', { d: 'M0,-92 L84,56 L-84,56 Z', fill: col, stroke: P.nero, 'stroke-width': 6, 'stroke-linejoin': 'round' }, g),
    mezzaluna: (g, col) => el('path', { d: 'M-90,0 A90,90 0 0 1 90,0 Z', fill: col }, g),
    squiggle: (g, col) => el('path', { d: 'M-130,0 C-110,-50 -70,-50 -52,0 S6,50 26,0 S84,-50 104,0 S150,40 150,40', fill: 'none', stroke: col, 'stroke-width': 18, 'stroke-linecap': 'round' }, g),
    zigzag: (g, col) => el('polyline', { points: '-140,30 -100,-30 -60,30 -20,-30 20,30 60,-30 100,30 140,-30', fill: 'none', stroke: col, 'stroke-width': 16, 'stroke-linejoin': 'miter' }, g),
    quadrato: (g, col) => el('rect', { x: -66, y: -66, width: 132, height: 132, fill: 'url(#righe)', stroke: P.nero, 'stroke-width': 6 }, g),
    barra: (g, col) => el('rect', { x: -95, y: -14, width: 190, height: 28, rx: 14, fill: col }, g),
    punti: (g) => el('rect', { x: -90, y: -70, width: 180, height: 140, fill: 'url(#puntini)' }, g),
  };
  const lista = ['cerchio', 'squiggle', 'triangolo', 'anello', 'zigzag', 'quadrato', 'mezzaluna', 'barra', 'punti', 'cerchio', 'squiggle', 'triangolo',
    'anello', 'mezzaluna', 'barra', 'zigzag', 'cerchio', 'squiggle', 'punti', 'triangolo', 'anello', 'quadrato'];
  const colori = [P.rosa, P.blu, P.arancio, P.viola];
  const E = lista.map((tipo, i) => {
    const g = el('g', {}, strato);
    // ombra piena spostata: tipico Memphis
    const ombra = el('g', { transform: 'translate(10,12)', opacity: 0.9 }, g);
    const col = colori[i % 4];
    const sagoma = forme[tipo](g, col);
    const ombraS = forme[tipo](ombra, P.nero); ombra.querySelectorAll('*').forEach((n) => { if (n.getAttribute('fill') && n.getAttribute('fill') !== 'none') n.setAttribute('fill', P.nero); if (n.getAttribute('stroke')) n.setAttribute('stroke', P.nero); });
    ombra.setAttribute('opacity', tipo === 'punti' ? 0 : 0.85);
    let lung = 0;
    if (tipo === 'squiggle' || tipo === 'zigzag') { lung = sagoma.getTotalLength(); for (const s of [sagoma, ombraS]) { s.setAttribute('stroke-dasharray', lung); } }
    // composizione sparsa (A) costruita a mano per equilibrio: anelli di profondità attorno al centro vuoto
    const ang = i * 2.399 + rnd() * 0.4, rr = 230 + (i % 5) * 95 + rnd() * 60;
    const ax = limita(w / 2 + Math.cos(ang) * rr * 1.55, 140, w - 140), ay = limita(h / 2 + Math.sin(ang) * rr * 0.9, 120, h - 120);
    const t = TS[i % TS.length];
    const fuori = i >= TS.length;                                 // le forme in più escono dal quadro nell'hero
    return { fuori, g, ombra, sagoma, ombraS, tipo, lung, ax, ay, ar: (rnd() - 0.5) * 140, as: 1.0 + rnd() * 0.6,
      tx: fuori ? (t.cx < w / 2 ? -260 : w + 260) : t.cx, ty: fuori ? t.cy : t.cy, tr: 90 * Math.floor(rnd() * 4), ts: tipo === 'punti' ? 1.4 : 1.12, tile: t,
      rit: i * 0.045 - 0.62, vr: (rnd() - 0.5) * 70, rimb: rnd() < 0.4, ph: rnd() * 6.28 };
  });

  function aggiorna(t) {
    fondoPunti.setAttribute('opacity', 0.06 + 0.05 * fase(t, 0, 1.2, 'sine.inOut'));
    // tessere: compaiono con l'hero (scala da 0, stagger dal centro), poi onda di rotazioni a 90°
    TS.forEach((T) => {
      const dc = Math.hypot(T.c - 2.5, T.r - 1) * 0.06;
      const k = fase(t, 3.45 + dc, 3.95 + dc, 'back.out');
      const onda = fase(t, 5.0 + T.c * 0.12 + T.r * 0.05, 5.55 + T.c * 0.12 + T.r * 0.05, 'back.out');
      T.g.setAttribute('transform', `translate(${T.cx},${T.cy}) rotate(${90 * onda}) scale(${k * (1 - 0.06 * Math.sin(Math.PI * onda))})`);
    });
    E.forEach((e, i) => {
      const kin = fase(t, e.rit, e.rit + 0.7, 'back(2.2).out');                       // ingresso pop
      const kh = fase(t, 3.35 + Math.hypot(e.tx - w / 2, e.ty - h / 2) / 2400, 4.15 + Math.hypot(e.tx - w / 2, e.ty - h / 2) / 2400, 'back(1.6).out');
      const vivo = 1 - kh;
      // sviluppo: rotazione propria, rimbalzo, piccola orbita
      const rot = e.ar - 90 * (1 - kin) + e.vr * Math.max(0, t - 0.6) * vivo;
      const rimbalzo = e.rimb ? -Math.abs(Math.sin(t * 3.2 + e.ph)) * 38 * fase(t, 1.2, 1.8) * vivo : 0;
      const orb = 14 * Math.sin(t * 1.3 + e.ph) * vivo;
      const x = mix(e.ax + orb, e.tx, kh), y = mix(e.ay + rimbalzo, e.ty, kh);
      const onda = fase(t, 5.0 + e.tile.c * 0.12 + e.tile.r * 0.05, 5.55 + e.tile.c * 0.12 + e.tile.r * 0.05, 'back.out');
      const r = mix(rot, e.tr, kh) + 90 * onda;
      // squash all'atterraggio del rimbalzo
      const sq = e.rimb ? 1 - 0.12 * Math.max(0, Math.cos(t * 3.2 + e.ph)) ** 8 * vivo * fase(t, 1.2, 1.8) : 1;
      const s = mix(e.as, e.ts, kh) * kin;
      e.g.setAttribute('transform', `translate(${x},${y}) rotate(${r}) scale(${s / Math.sqrt(sq)},${s * sq})`);
      e.ombra.setAttribute('transform', `translate(${10 * (1 - kh) + 6},${12 * (1 - kh) + 6})`);
      if (e.lung) {   // trim path: lo squiggle si disegna, si ridisegna nell'hero
        const d = fase(t, e.rit + 0.15, e.rit + 1.1, 'power2.inOut') - 0.0;
        const rid = 1 - Math.sin(Math.PI * fase(t, 3.35, 4.2)) * 0.6;
        const off = e.lung * (1 - d * rid);
        e.sagoma.setAttribute('stroke-dashoffset', off); e.ombraS.setAttribute('stroke-dashoffset', off);
      }
    });
  }
  return { aggiorna };
}
