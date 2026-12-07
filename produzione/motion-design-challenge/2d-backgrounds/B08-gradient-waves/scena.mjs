// B08 · Gradient Waves (SVG). Nove fasce piatte con bordo superiore a onde viaggianti (somma di seni, ritmi propri),
// gradienti verticali per fascia e sfumature che scorrono; hero: una cresta attraversa a cascata e un cerchio-maschera
// che si espande ridipinge la scena con la seconda tavolozza (tramonto → notte); chiusura in calma.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const T1 = ['#2a1b5c', '#43237a', '#6c2a8f', '#a8338f', '#de4b7c', '#f2706a', '#ff965a', '#ffbd5c', '#ffe08a'];
const T2 = ['#06142e', '#0b2457', '#123a7d', '#1b5aa6', '#2a7fc2', '#3aa6cf', '#56c7c9', '#93e0c0', '#d8f5c4'];

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const gr = el('filter', { id: 'grana' }, defs);
  const turb = el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.9', numOctaves: '2', seed: '3' }, gr);
  el('feColorMatrix', { values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.07 0' }, gr);
  const N = T1.length;
  function scena(tav, id) {
    const g = el('g', {}, svg);
    const cielo = el('linearGradient', { id: `cielo${id}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': tav[0] }, cielo); el('stop', { offset: 1, 'stop-color': tav[2] }, cielo);
    el('rect', { width: w, height: h, fill: `url(#cielo${id})` }, g);
    const alo = el('radialGradient', { id: `alo${id}` }, defs);
    el('stop', { offset: 0, 'stop-color': tav[8], 'stop-opacity': 0.55 }, alo); el('stop', { offset: 1, 'stop-color': tav[8], 'stop-opacity': 0 }, alo);
    const alone = el('circle', { cx: w * 0.62, cy: h * 0.4, r: 520, fill: `url(#alo${id})` }, g);
    const rs = casuale(77);
    if (id === 'b') for (let k = 0; k < 140; k++) {                       // stelle (solo nella notte)
      const sx = rs() * w, sy = Math.pow(rs(), 1.4) * h * 0.45;
      el('circle', { cx: sx, cy: sy, r: 0.8 + (k % 3) * 0.7, fill: '#e8f4ff', opacity: 0.35 + (k % 5) * 0.12 }, g);
    }
    const sole = el('circle', { cx: w * 0.62, cy: h * 0.4, r: 150, fill: tav[8], opacity: 0.95 }, g);
    const fasce = tav.map((c, i) => {
      const lg = el('linearGradient', { id: `f${id}${i}`, x1: 0, y1: 0, x2: 0.3, y2: 1 }, defs);
      const s0 = el('stop', { offset: 0, 'stop-color': tav[Math.min(N - 1, i + 1)] }, lg);
      el('stop', { offset: 0.55, 'stop-color': c }, lg);
      el('stop', { offset: 1, 'stop-color': tav[Math.max(0, i - 2)] }, lg);
      return { path: el('path', { fill: `url(#f${id}${i})`, stroke: tav[Math.min(N - 1, i + 2)], 'stroke-width': 2.5, 'stroke-opacity': 0.55 }, g), lg, s0 };   // filo di luce sulla cresta
    });
    return { g, fasce, sole, alone };
  }
  const A = scena(T1, 'a'), B = scena(T2, 'b');
  const maschera = el('mask', { id: 'm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h }, defs);
  const cerchio = el('circle', { cx: w * 0.62, cy: h * 0.4, r: 0, fill: '#fff' }, maschera);
  B.g.setAttribute('mask', 'url(#m)');
  const grana = el('rect', { width: w, height: h, filter: 'url(#grana)' }, svg);

  function onda(i, x, t, cresta, ampExtra) {
    const f = 0.0024 + i * 0.00022, v = 0.5 + i * 0.12, ph = i * 1.3;
    let y = Math.sin(x * f - t * v + ph) * (26 + i * 5) + Math.sin(x * f * 2.6 + t * v * 0.7 + ph * 2) * (10 + i * 2) + Math.sin(x * f * 0.45 - t * 0.3 + i) * 34;
    // cresta: un'onda che attraversa da sinistra a destra, ogni fascia con un ritardo (cascata)
    const cx = mix(-500, w + 500, cresta);
    y -= Math.exp(-Math.pow((x - cx) / 260, 2)) * ampExtra;
    return y;
  }
  function disegna(S, t, ingresso) {
    S.fasce.forEach((f, i) => {
      const base = h * 0.42 + i * (h * 0.075);
      const k = fase(t, -0.5 + i * 0.09, 0.7 + i * 0.09, 'power3.out');
      const rit = i * 0.07;
      const cresta = fase(t, 3.3 + rit, 4.7 + rit, 'power1.inOut');
      const amp = 150 * Math.sin(Math.PI * fase(t, 3.3 + rit, 4.7 + rit)) * (1 - i * 0.06);
      const calma = 1 - 0.55 * fase(t, 5.4, 6.9, 'sine.inOut');
      let d = `M-20,${h + 20}`;
      for (let x = -20; x <= w + 20; x += 16) d += ` L${x},${(base + (1 - k * ingresso) * (h - base + 40) + onda(i, x, t, cresta, amp) * calma).toFixed(1)}`;
      f.path.setAttribute('d', d + ` L${w + 20},${h + 20} Z`);
      // sfumatura che scorre: lo stop alto oscilla
      f.lg.setAttribute('gradientTransform', `translate(${0.15 * Math.sin(t * 0.6 + i)},0)`);
    });
    S.sole.setAttribute('cy', mix(h * 0.58, h * 0.36, fase(t, 0, 3.0, 'power2.out'))); S.alone.setAttribute('cy', S.sole.getAttribute('cy'));
  }
  function aggiorna(t) {
    turb.setAttribute('seed', 3 + Math.floor(t * 60) % 40);
    disegna(A, t, 1); disegna(B, t, 1);
    const r = Math.pow(fase(t, 3.75, 5.2, 'power2.inOut'), 1.2) * 2400;      // il cerchio dal sole ridipinge la scena
    cerchio.setAttribute('r', r);
    const sy = mix(h * 0.58, h * 0.36, fase(t, 0, 3.0, 'power2.out'));
    cerchio.setAttribute('cy', sy);
    grana.setAttribute('opacity', 1);
  }
  return { aggiorna };
}
