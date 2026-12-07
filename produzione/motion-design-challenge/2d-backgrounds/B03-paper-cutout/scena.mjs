// B03 · Paper Cutout (SVG). Quinte di carta con bordi irregolari (rumore di seni seminato + feDisplacementMap),
// grana di carta (feTurbulence + feDiffuseLighting), ombre che crescono con la separazione. Le quinte salgono,
// scorrono in parallax, poi si aprono a sipario (hero) rivelando un fiore di carta; infine si richiudono.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { cielo: '#bfe0e6', sole: '#f6b13a', teal: '#1d9a95', senape: '#e8a92e', corallo: '#ec6a58', notte: '#243a6b', rosa: '#f39bc0', crema: '#f3e7d6', petali: ['#ec6a58', '#f39bc0', '#f6b13a', '#e8584a'] };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  // grana di carta: rilievo da rumore illuminato, moltiplicato sul colore
  const fc = el('filter', { id: 'carta', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.9', numOctaves: '3', seed: '4', result: 'rum' }, fc);
  const luce = el('feDiffuseLighting', { in: 'rum', surfaceScale: '1.6', lightingColor: '#ffffff', result: 'rilievo' }, fc);
  el('feDistantLight', { azimuth: '235', elevation: '55' }, luce);
  el('feComposite', { in: 'rilievo', in2: 'SourceGraphic', operator: 'arithmetic', k1: '1.05', k2: '0', k3: '0.1', k4: '0', result: 'grana' }, fc);
  el('feComposite', { in: 'grana', in2: 'SourceAlpha', operator: 'in' }, fc);
  // bordo strappato: piccola deformazione del contorno
  const fb = el('filter', { id: 'bordo', x: '-5%', y: '-10%', width: '110%', height: '120%' }, defs);
  el('feTurbulence', { type: 'turbulence', baseFrequency: '0.035 0.06', numOctaves: '2', seed: '9', result: 't' }, fb);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 't', scale: '9', xChannelSelector: 'R', yChannelSelector: 'G' }, fb);

  el('rect', { width: w, height: h, fill: P.cielo, filter: 'url(#carta)' }, svg);
  const rnd = casuale(33);
  const onda = (x, seme, amp, f) => amp * (Math.sin(x * f + seme) * 0.6 + Math.sin(x * f * 2.3 + seme * 1.7) * 0.25 + Math.sin(x * f * 5.1 + seme * 3.1) * 0.15);
  function sagoma(yBase, amp, f, seme) {
    let d = `M-300,${h + 50} L-300,${yBase}`;
    for (let x = -300; x <= w + 600; x += 24) d += ` L${x},${(yBase + onda(x, seme, amp, f)).toFixed(1)}`;
    return d + ` L${w + 600},${h + 50} Z`;
  }
  // sole e nuvole (dietro alle quinte)
  const sole = el('circle', { cx: w * 0.68, cy: h * 0.36, r: 120, fill: P.sole, filter: 'url(#carta)' }, svg);
  const nuvole = [0, 1, 2].map((i) => {
    const g = el('g', { filter: 'url(#bordo)' }, svg);
    const pth = el('path', { d: 'M0,40 C10,0 60,0 70,20 C85,-10 140,0 140,35 C170,35 175,70 140,72 L5,72 C-25,72 -25,40 0,40 Z', fill: P.crema }, g);
    pth.setAttribute('filter', 'url(#carta)');
    return { g, x0: [260, 1180, 1620][i], y: [190, 140, 300][i], v: [22, 34, 16][i], s: [1.3, 1.0, 0.8][i] };
  });
  // fiore nascosto dietro le quinte (rivelato nell'hero)
  const fiore = el('g', {}, svg);
  const PET = 14;
  const petali = Array.from({ length: PET }, (_, i) => {
    const g = el('g', { style: 'filter: drop-shadow(0 6px 6px rgba(40,30,30,0.28))' }, fiore);
    el('path', { d: 'M0,0 C-70,-90 -60,-260 0,-330 C60,-260 70,-90 0,0 Z', fill: P.petali[i % 4], filter: 'url(#carta)' }, g);
    return g;
  });
  const cuore = el('circle', { r: 0, fill: P.senape, filter: 'url(#carta)', style: 'filter: drop-shadow(0 6px 8px rgba(40,30,30,0.35))' }, fiore);

  // quinte: dal fondo al primo piano
  const DEF = [
    { col: P.notte, y: 610, amp: 70, f: 0.004, par: 0.15 },
    { col: P.teal, y: 690, amp: 60, f: 0.0055, par: 0.3 },
    { col: P.rosa, y: 760, amp: 45, f: 0.007, par: 0.5 },
    { col: P.senape, y: 840, amp: 40, f: 0.006, par: 0.75 },
    { col: P.corallo, y: 925, amp: 32, f: 0.009, par: 1.0 },
  ];
  const Q = DEF.map((d, i) => {
    const seme = rnd() * 10;
    const dPath = sagoma(d.y, d.amp, d.f, seme);
    const mk = (lato) => {
      const g = el('g', {}, svg);
      const clip = el('clipPath', { id: `c${i}${lato}` }, defs);
      el('rect', { x: lato === 's' ? -400 : w / 2, y: -200, width: w / 2 + 700, height: h + 400 }, clip);
      const gi = el('g', { 'clip-path': `url(#c${i}${lato})` }, g);
      const ombra = el('path', { d: dPath, fill: '#2a1f2a', opacity: 0.3, filter: 'url(#bordo)' }, gi);
      const corpo = el('path', { d: dPath, fill: d.col, filter: 'url(#bordo)' }, gi);
      const g2 = el('g', { filter: 'url(#carta)' }, gi); g2.appendChild(corpo);
      return { g, ombra };
    };
    return { ...d, s: mk('s'), d: mk('d') };
  });

  function aggiorna(t) {
    sole.setAttribute('cy', mix(h * 0.5, h * 0.3, fase(t, 0.3, 3.2, 'power2.out')));
    sole.setAttribute('r', 120 + 8 * Math.sin(t * 1.5));
    nuvole.forEach((n) => n.g.setAttribute('transform', `translate(${n.x0 + n.v * t - 60},${n.y}) scale(${n.s})`));
    // hero: le quinte si aprono a sipario (sinistra ruota sul suo angolo, destra sul suo)
    const apri = fase(t, 3.4, 4.3, 'power3.inOut') * (1 - fase(t, 5.2, 6.3, 'back(1.3).out'));
    Q.forEach((q, i) => {
      const k = fase(t, -0.75 + i * 0.16, 0.6 + i * 0.16, 'back(1.4).out');            // salgono una dopo l'altra
      const dy = (1 - k) * (h - q.y + 140);
      const dx = -q.par * 45 * t;                                                          // parallax
      const sep = (i + 1) * 4 + 10 * (1 - Math.abs(k - 1)) + 22 * apri;                    // l'ombra cresce con la separazione
      const rit = i * 0.06;
      const a = fase(t, 3.4 + rit, 4.3 + rit, 'power3.inOut') * (1 - fase(t, 5.2 + (4 - i) * 0.07, 6.3 + (4 - i) * 0.07, 'back(1.3).out'));
      const ang = 34 * a * (0.6 + 0.12 * i), sp = 330 * a * (1 - i * 0.1);   // il sipario incornicia il fiore
      q.s.g.setAttribute('transform', `translate(${dx - sp},${dy}) rotate(${-ang},${0},${h})`);
      q.d.g.setAttribute('transform', `translate(${dx + sp},${dy}) rotate(${ang},${w},${h})`);
      for (const lato of [q.s, q.d]) lato.ombra.setAttribute('transform', `translate(${sep * 0.4},${-sep})`);
    });
    // fiore: i petali si dispiegano uno dopo l'altro, poi girano piano; si richiude con le quinte
    const fk = fase(t, 3.6, 4.6, 'power2.out') * (1 - fase(t, 5.3, 6.0, 'power2.in'));
    fiore.setAttribute('transform', `translate(${w / 2},${h * 0.62}) rotate(${20 * t}) scale(1.25)`);
    petali.forEach((g, i) => {
      const pk = fase(t, 3.6 + i * 0.045, 4.4 + i * 0.045, 'back(1.6).out') * (1 - fase(t, 5.2 + i * 0.02, 5.9 + i * 0.02, 'power2.in'));
      g.setAttribute('transform', `rotate(${(360 / PET) * i * pk + 90 * (1 - pk)}) scale(${0.15 + 0.85 * pk},${pk})`);
      g.setAttribute('opacity', Math.min(1, pk * 3));
    });
    cuore.setAttribute('r', 95 * fase(t, 4.0, 4.7, 'back(2).out') * (1 - fase(t, 5.3, 5.8, 'power2.in')));
    void fk;
  }
  return { aggiorna };
}
