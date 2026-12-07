// B06 · Organic Fluid Shapes (SVG). Blob con contorno r(θ) = R·(1 + Σ aₖ·sin(kθ + φₖ(t))) → morph continuo;
// gradienti propri che ruotano; filtro «gooey» (sfocatura + soglia alfa) che li fonde quando si toccano.
// Hero: i blob confluiscono in una massa unica al centro, poi si separano in gocce; chiusura in equilibrio.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { fondo1: '#1a1433', fondo2: '#2a1d4f', corallo: '#ff6b5b', pesca: '#ffb36b', lilla: '#b48cff', teal: '#2ec4b6', rosa: '#ff7eb6', giallo: '#ffd66b' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const bg = el('radialGradient', { id: 'bg', cx: '50%', cy: '45%', r: '75%' }, defs);
  el('stop', { offset: '0', 'stop-color': P.fondo2 }, bg); el('stop', { offset: '1', 'stop-color': P.fondo1 }, bg);
  el('rect', { width: w, height: h, fill: 'url(#bg)' }, svg);
  // gooey: sfoca, poi soglia sull'alfa → contorni che si fondono come liquido
  const goo = el('filter', { id: 'goo', x: '-20%', y: '-20%', width: '140%', height: '140%', 'color-interpolation-filters': 'sRGB' }, defs);
  el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: '26', result: 'b' }, goo);
  el('feColorMatrix', { in: 'b', mode: 'matrix', values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 34 -14', result: 'g' }, goo);
  el('feComposite', { in: 'SourceGraphic', in2: 'g', operator: 'atop' }, goo);
  // grana
  const gr = el('filter', { id: 'grana' }, defs);
  const turb = el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.85', numOctaves: '2', seed: '1' }, gr);
  el('feColorMatrix', { values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0' }, gr);

  const rnd = casuale(17);
  // campo di colore unico: lineare che ruota + due radiali che vagano → la massa fusa ha un solo gradiente continuo
  const lin = el('linearGradient', { id: 'campo', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
  [[0, P.corallo], [0.3, P.pesca], [0.55, P.rosa], [0.8, P.lilla], [1, P.teal]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, lin));
  const rad1 = el('radialGradient', { id: 'r1', r: '0.35' }, defs);
  el('stop', { offset: '0', 'stop-color': P.giallo, 'stop-opacity': 0.9 }, rad1); el('stop', { offset: '1', 'stop-color': P.giallo, 'stop-opacity': 0 }, rad1);
  const rad2 = el('radialGradient', { id: 'r2', r: '0.4' }, defs);
  el('stop', { offset: '0', 'stop-color': P.teal, 'stop-opacity': 0.85 }, rad2); el('stop', { offset: '1', 'stop-color': P.teal, 'stop-opacity': 0 }, rad2);
  const luce = el('radialGradient', { id: 'luce', cx: '0.3', cy: '0.25', r: '0.6' }, defs);
  el('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': 0.28 }, luce); el('stop', { offset: '1', 'stop-color': '#ffffff', 'stop-opacity': 0 }, luce);
  // maschera gooey: i blob in bianco, fusi da sfocatura + soglia
  const maschera = el('mask', { id: 'massa', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h }, defs);
  const gm = el('g', { filter: 'url(#goo)' }, maschera);
  // strato di profondità: stessa forma, sfocata e scura dietro
  const sf = el('filter', { id: 'sfoca', x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
  el('feGaussianBlur', { stdDeviation: '40' }, sf);
  const dietro = el('g', { filter: 'url(#sfoca)', opacity: 0.55, transform: 'translate(40,50)' }, svg);
  const massa = el('g', { mask: 'url(#massa)' }, svg);
  el('rect', { width: w, height: h, fill: 'url(#campo)' }, massa);
  const r1 = el('rect', { width: w, height: h, fill: 'url(#r1)' }, massa);
  const r2 = el('rect', { width: w, height: h, fill: 'url(#r2)' }, massa);
  el('rect', { width: w, height: h, fill: 'url(#luce)' }, massa);
  const N = 9;
  const B = Array.from({ length: N }, (_, i) => {
    const path = el('path', { fill: '#ffffff' }, gm);
    const ombra = el('path', { fill: i % 2 ? P.lilla : P.corallo }, dietro);
    const ang = (i / N) * Math.PI * 2 + rnd() * 0.5;
    return { path, ombra, R: 120 + rnd() * 120, armo: [[2, 0.12], [3, 0.08], [5, 0.025]].map(([k, am]) => ({ k, a: am * (0.6 + rnd() * 0.8), f: rnd() * 6, v: (rnd() - 0.5) * 1.6 })),
      x: w / 2 + Math.cos(ang) * (380 + rnd() * 220) * 1.3, y: h / 2 + Math.sin(ang) * (230 + rnd() * 90),
      dx: (rnd() - 0.5) * 40, dy: (rnd() - 0.5) * 30, ph: rnd() * 6.28, rit: i * 0.09,
      fx: w / 2 + Math.cos(ang + 0.6) * (420 + (i % 3) * 120), fy: h / 2 + Math.sin(ang + 0.6) * (250 + (i % 2) * 60) };
  });
  const grana = el('rect', { width: w, height: h, filter: 'url(#grana)' }, svg);

  function forma(b, cx, cy, R, t, liscio) {
    let d = '';
    const n = 72;
    for (let j = 0; j <= n; j++) {
      const th = (j / n) * Math.PI * 2;
      let r = 1;
      for (const a of b.armo) r += a.a * liscio * Math.sin(a.k * th + a.f + a.v * t);
      const x = cx + Math.cos(th) * R * r, y = cy + Math.sin(th) * R * r * 0.92;
      d += (j ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d + ' Z';
  }

  function aggiorna(t) {
    turb.setAttribute('seed', 1 + Math.floor(t * 60) % 50);
    const fondi = fase(t, 3.3, 4.3, 'power3.inOut');                     // confluenza al centro
    const separa = fase(t, 4.6, 5.6, 'expo.out');                         // esplosione in gocce
    const quiete = fase(t, 5.4, 6.9, 'power2.inOut');                     // equilibrio finale
    B.forEach((b, i) => {
      const kin = fase(t, -0.6 + b.rit, 0.7 + b.rit, 'elastic.out');
      // deriva lenta indipendente
      const x0 = b.x + b.dx * Math.sin(t * 0.7 + b.ph) + 30 * Math.sin(t * 0.4 + i);
      const y0 = b.y + b.dy * Math.cos(t * 0.9 + b.ph);
      // confluenza: tutti verso il centro (fusione nel gooey), poi via in gocce, poi posizione finale
      const cx = w / 2 + 170 * Math.cos(i * 2.1 + t * 1.5), cy = h / 2 + 110 * Math.sin(i * 1.7 + t * 1.3);
      let x = mix(x0, cx, fondi), y = mix(y0, cy, fondi);
      const sx = w / 2 + Math.cos(i * 0.698 + 0.3) * 720, sy = h / 2 + Math.sin(i * 0.698 + 0.3) * 400;
      x = mix(x, sx, separa * (1 - quiete)); y = mix(y, sy, separa * (1 - quiete));
      x = mix(x, b.fx, quiete); y = mix(y, b.fy, quiete);
      let R = b.R * kin * mix(1, 1.05, fondi);
      R *= mix(1, 0.45, separa * (1 - quiete));                            // le gocce sono piccole
      R = mix(R, b.R * 0.9, quiete);
      const liscio = 1 + 1.2 * Math.sin(Math.PI * fondi) - 0.4 * quiete;   // deformazione elastica più forte nella fusione
      const d = forma(b, x, y, Math.max(1, R), t, liscio);
      b.path.setAttribute('d', d); b.ombra.setAttribute('d', d);
    });
    grana.setAttribute('opacity', 1);
    r1.setAttribute('transform', `translate(${Math.sin(t * 0.6) * 400},${Math.cos(t * 0.5) * 200})`);
    r2.setAttribute('transform', `translate(${Math.cos(t * 0.45) * 500},${Math.sin(t * 0.7) * 260})`);
    lin.setAttribute('gradientTransform', `rotate(${t * 14},0.5,0.5)`);
  }
  return { aggiorna };
}
