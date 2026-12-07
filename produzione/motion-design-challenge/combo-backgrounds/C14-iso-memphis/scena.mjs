// C14 · Isometric World × Memphis (SVG, proiezione isometrica calcolata, ordinamento per profondità).
// Principale: padiglione a gradoni al centro. Secondari: cubi con facce a motivi Memphis, cilindri, scala, piscina con onde,
// arco, squiggle sospesi, pallina che percorre un sentiero, lastrico a scacchiera.
// Hero: il padiglione cresce di tre piani (pop sfalsato) e un'onda di salti attraversa i blocchi in diagonale.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { fondo: '#ffe3ec', lastra1: '#fff6ea', lastra2: '#f5dcc8', rosa: '#ff6fae', giallo: '#ffd23f', blu: '#3a5bff', verde: '#2fc49a', viola: '#8b5cf6', nero: '#1c1630', acqua: '#5fd4ff' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const pat = (id, inner, s = 24) => { const p = el('pattern', { id, width: s, height: s, patternUnits: 'userSpaceOnUse' }, defs); p.innerHTML = inner; };
  pat('pois', `<rect width="24" height="24" fill="${P.blu}"/><circle cx="12" cy="12" r="4.5" fill="${P.lastra1}"/>`);
  pat('righe', `<rect width="24" height="24" fill="${P.giallo}"/><rect width="24" height="9" fill="${P.nero}"/>`);
  pat('zig', `<rect width="24" height="24" fill="${P.rosa}"/><path d="M0,16 L6,8 L12,16 L18,8 L24,16" stroke="${P.nero}" stroke-width="3" fill="none"/>`);
  pat('griglia', `<rect width="24" height="24" fill="${P.verde}"/><path d="M24,0H0V24" stroke="${P.lastra1}" stroke-width="3" fill="none"/>`);
  el('rect', { width: w, height: h, fill: P.fondo }, svg);
  const mondo = el('g', {}, svg);
  const U = 92, OX = w / 2, OY = 150;   // il mondo riempie il quadro
  const iso = (x, y, z) => [OX + (x - y) * U * 0.866, OY + (x + y) * U * 0.5 - z * U];
  const pts = (arr) => arr.map((p) => iso(...p).map((v) => v.toFixed(1)).join(',')).join(' ');
  // oggetti: blocchi [x, y, larghezza, profondità, altezza, fill top, fill sinistra, fill destra]
  const rnd = casuale(14);
  const BLOCCHI = [
    [1, 1, 1, 1, 1, 'url(#pois)', P.blu, '#2a43c0'], [2, 6, 1, 1, 2, P.rosa, 'url(#zig)', '#d84b8c'], [6, 2, 1, 2, 1, P.giallo, 'url(#righe)', '#d9a81f'],
    [7, 6, 1, 1, 1.5, P.verde, 'url(#griglia)', '#1f9d7a'], [0, 4, 1, 1, 0.6, P.viola, '#7046d8', '#5a37b8'], [5, 8, 2, 1, 0.8, 'url(#pois)', P.blu, '#2a43c0'],
    [8, 0, 1, 1, 2.4, P.rosa, '#e65a9a', 'url(#zig)'],
  ];
  // padiglione: livelli concentrici (x, y, lato, altezza piano)
  const PAD = [[3, 3, 3], [3.5, 3.5, 2], [4, 4, 1], [4.25, 4.25, 0.5]];
  const COL = [['url(#righe)', P.giallo, '#d9a81f'], [P.rosa, 'url(#zig)', '#d84b8c'], ['url(#pois)', P.blu, '#2a43c0'], [P.verde, 'url(#griglia)', '#1f9d7a']];
  const sentiero = []; for (let k = 0; k <= 120; k++) { const s = k / 120 * Math.PI * 2; sentiero.push([4.5 + 4.1 * Math.cos(s), 4.5 + 4.1 * Math.sin(s)]); }
  function cubo(x, y, wv, dv, z0, hv, top, sx, dx) {
    const z1 = z0 + hv;
    return `<polygon points="${pts([[x, y + dv, z0], [x + wv, y + dv, z0], [x + wv, y + dv, z1], [x, y + dv, z1]])}" fill="${sx}" stroke="${P.nero}" stroke-width="2.5"/>` +
      `<polygon points="${pts([[x + wv, y, z0], [x + wv, y + dv, z0], [x + wv, y + dv, z1], [x + wv, y, z1]])}" fill="${dx}" stroke="${P.nero}" stroke-width="2.5"/>` +
      `<polygon points="${pts([[x, y, z1], [x + wv, y, z1], [x + wv, y + dv, z1], [x, y + dv, z1]])}" fill="${top}" stroke="${P.nero}" stroke-width="2.5"/>`;
  }
  function cilindro(x, y, r, z0, hv, col, col2) {
    const n = 28; let lato = '', top = '';
    const c = (a, z) => iso(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
    const front = []; for (let k = 0; k <= n; k++) { const a = -Math.PI / 4 + (k / n) * Math.PI; front.push(c(a, z0)); }
    const back = []; for (let k = n; k >= 0; k--) { const a = -Math.PI / 4 + (k / n) * Math.PI; back.push(c(a, z0 + hv)); }
    lato = [...front, ...back].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    const tp = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; tp.push(c(a, z0 + hv)); }
    top = tp.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${lato}" fill="${col2}" stroke="${P.nero}" stroke-width="2.5"/><polygon points="${top}" fill="${col}" stroke="${P.nero}" stroke-width="2.5"/>`;
  }
  const squiggle = el('g', {}, svg);
  function aggiorna(t) {
    const cresc = fase(t, 3.4, 4.4, 'linear');
    const onda = (x, y) => { const d = (x + y) / 18; const u = fase(t, 3.6 + d * 1.2, 4.0 + d * 1.2); return 0.55 * Math.sin(Math.PI * u); };
    const pezzi = [];
    // lastrico a scacchiera
    let lastre = '';
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const k = fase(t, -0.6 + (i + j) * 0.03, -0.2 + (i + j) * 0.03, 'back.out'); if (k <= 0.001) continue;
      const s = 0.5 * (1 - k); lastre += `<polygon points="${pts([[i + s, j + s, 0], [i + 1 - s, j + s, 0], [i + 1 - s, j + 1 - s, 0], [i + s, j + 1 - s, 0]])}" fill="${(i + j) % 2 ? P.lastra1 : P.lastra2}"/>`; }
    // piscina con onde (strisce che scorrono)
    let pisc = `<polygon points="${pts([[0.2, 7.2, 0.01], [2.0, 7.2, 0.01], [2.0, 9.6, 0.01], [0.2, 9.6, 0.01]])}" fill="${P.acqua}" stroke="${P.nero}" stroke-width="2.5"/>`;
    for (let k = 0; k < 5; k++) { const y = 7.4 + ((k * 0.5 + t * 0.4) % 2.2); pisc += `<polyline points="${pts([[0.4, y, 0.02], [1.0, y + 0.12 * Math.sin(t * 3 + k), 0.02], [1.8, y, 0.02]])}" stroke="${P.lastra1}" stroke-width="3" fill="none"/>`; }
    pezzi.push({ d: -1, svg: lastre + pisc });
    // sentiero e pallina
    let sent = `<polyline points="${pts(sentiero.map(([x, y]) => [x, y, 0.02]))}" stroke="${P.nero}" stroke-width="3" stroke-dasharray="8 8" fill="none" opacity="${fase(t, 0.4, 0.9)}"/>`;
    pezzi.push({ d: -0.5, svg: sent });
    const s = (t * 0.35) % 1, k = Math.floor(s * 120); const [bx, by] = sentiero[k];
    const salto = Math.abs(Math.sin(t * 6)) * 0.35;
    pezzi.push({ d: bx + by + 0.6, svg: `<ellipse cx="${iso(bx, by, 0)[0]}" cy="${iso(bx, by, 0)[1]}" rx="18" ry="9" fill="${P.nero}" opacity="0.2"/><circle cx="${iso(bx, by, 0.3 + salto)[0]}" cy="${iso(bx, by, 0.3 + salto)[1]}" r="17" fill="${P.rosa}" stroke="${P.nero}" stroke-width="2.5"/>` });
    // blocchi: crescono dal suolo (sfalsati), onda di salti nell'hero
    BLOCCHI.forEach(([x, y, wv, dv, hv, a, b, c], i) => { const k = fase(t, 0.1 + i * 0.12, 0.6 + i * 0.12, 'back.out'); if (k <= 0.001) return; const z = onda(x, y);
      pezzi.push({ d: x + y + wv + dv, svg: `<g opacity="${Math.min(1, k * 5).toFixed(3)}">${cubo(x, y, wv, dv, z, hv * k, a, b, c)}</g>` }); });   // dissolvenza: il contorno non compare di colpo
    // cilindri
    [[8.3, 3.8, 0.45, 1.6, P.giallo, '#d9a81f'], [1.2, 3.0, 0.35, 1.0, P.viola, '#7046d8']].forEach(([x, y, r, hv, a, b], i) => { const k = fase(t, 0.7 + i * 0.2, 1.2 + i * 0.2, 'back.out'); if (k <= 0.001) return;
      pezzi.push({ d: x + y + 0.5, svg: `<g opacity="${Math.min(1, k * 5).toFixed(3)}">${cilindro(x, y, r, onda(x, y), hv * k, a, b)}</g>` }); });
    // padiglione a gradoni (piani extra nell'hero)
    let zz = 0;
    PAD.forEach(([x, y, lato], i) => { const k = fase(t, 0.3 + i * 0.15, 0.8 + i * 0.15, 'back.out'); const hv = 0.6 * k; if (hv <= 0.001) return; const [a, b, c] = COL[i];
      pezzi.push({ d: 9 + i * 0.01, svg: `<g opacity="${Math.min(1, k * 5).toFixed(3)}">${cubo(x, y, lato, lato, zz, hv, a, b, c)}</g>` }); zz += hv; });
    for (let e = 0; e < 3; e++) { const k = fase(t, 3.45 + e * 0.22, 3.95 + e * 0.22, 'back.out'); if (k <= 0.001) continue; const [a, b, c] = COL[(e + 1) % 4]; const lato = 0.5 - e * 0.1;
      pezzi.push({ d: 9.1 + e * 0.01, svg: `<g opacity="${Math.min(1, k * 5).toFixed(3)}">${cubo(4.5 - lato / 2, 4.5 - lato / 2, lato, lato, zz, 0.55 * k, a, b, c)}</g>` }); zz += 0.55 * k; }
    void cresc;
    pezzi.sort((p, q) => p.d - q.d);
    mondo.innerHTML = pezzi.map((p) => p.svg).join('');
    // squiggle sospesi (2D sopra il mondo, ondeggiano)
    let sq = '';
    [[300, 200, P.blu], [1580, 240, P.rosa], [1650, 820, P.verde], [260, 860, P.giallo]].forEach(([x, y, c], i) => { const k = fase(t, 1.0 + i * 0.15, 1.6 + i * 0.15, 'power2.out');
      let d = ''; for (let s = 0; s <= 40; s++) { const u = s / 40; d += `${s ? 'L' : 'M'}${(x - 110 + u * 220 * k).toFixed(1)},${(y + 26 * Math.sin(u * 12 + t * 3 + i)).toFixed(1)}`; }
      sq += `<path d="${d}" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/>`; });
    squiggle.innerHTML = sq;
    const kd = fase(t, 0, D, 'sine.inOut');
    mondo.setAttribute('transform', `translate(${mix(-30, 30, kd)},${mix(40, 10, kd)}) scale(${mix(0.96, 1.04, kd)})`);
  }
  return { aggiorna };
}
