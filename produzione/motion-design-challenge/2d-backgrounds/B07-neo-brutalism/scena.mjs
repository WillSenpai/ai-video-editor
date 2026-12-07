// B07 · Neo Brutalism (SVG + Archivo Black). Blocchi sovradimensionati con bordo nero 6 px e ombra piena,
// entrate violente con overshoot, motion blur direzionale ∝ velocità, scossa del quadro a ogni impatto,
// elementi a scatti controllati (tempo quantizzato a 12 fps). Hero: «PESO» precipita e schiaccia la pila.
import { el, fase, mix, casuale, limita } from './lib/monta2d.mjs';

const P = { carta: '#f3efe4', nero: '#0a0a0a', giallo: '#f2ff3d', rosa: '#ff4fd8', blu: '#2b5bff', arancio: '#ff6a00', verde: '#29e38c' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  el('rect', { width: w, height: h, fill: P.carta }, svg);
  // griglia di puntini grossa (texture brutale)
  const pt = el('pattern', { id: 'pt', width: 48, height: 48, patternUnits: 'userSpaceOnUse' }, defs);
  el('rect', { x: 22, y: 22, width: 4, height: 4, fill: P.nero }, pt);
  el('rect', { width: w, height: h, fill: 'url(#pt)', opacity: 0.25 }, svg);
  const quadro = el('g', {}, svg);
  const rnd = casuale(3);

  function blocco({ x, y, bw, bh, col, testo, fs = 0, tcol = P.nero, rot = 0, rx = 0 }) {
    const g = el('g', {}, quadro);
    const fid = 'mb' + Math.floor(rnd() * 1e9);
    const f = el('filter', { id: fid, x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
    const blur = el('feGaussianBlur', { stdDeviation: '0 0' }, f);
    const inner = el('g', { filter: `url(#${fid})` }, g);
    el('rect', { x: -bw / 2 + 14, y: -bh / 2 + 14, width: bw, height: bh, rx, fill: P.nero }, inner);   // ombra piena
    const corpo = el('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx, fill: col, stroke: P.nero, 'stroke-width': 6 }, inner);
    if (testo) { const tx = el('text', { x: 0, y: fs * 0.36, 'text-anchor': 'middle', 'font-family': 'Archivo Black', 'font-size': fs, fill: tcol }, inner); tx.textContent = testo; }
    return { g, blur, corpo, x, y, bw, bh, rot };
  }
  const L = [
    blocco({ x: 470, y: 330, bw: 640, bh: 300, col: P.giallo, testo: 'FORMA', fs: 150 }),
    blocco({ x: 1390, y: 290, bw: 520, bh: 380, col: P.blu, testo: '01', fs: 260, tcol: P.carta }),
    blocco({ x: 760, y: 760, bw: 900, bh: 240, col: P.rosa, testo: 'SENZA FILTRI', fs: 112 }),
    blocco({ x: 1560, y: 790, bw: 360, bh: 260, col: P.arancio, rx: 130 }),
    blocco({ x: 250, y: 830, bw: 300, bh: 120, col: P.verde, testo: 'OK →', fs: 64, rx: 60 }),
  ];
  // entrate: da direzioni diverse, a istanti diversi
  const ENTRA = [[-0.5, -1400, 0, -8], [0.12, 1200, -300, 6], [0.42, 0, 900, -3], [0.7, 900, 600, 14], [0.92, -700, 400, -10]];   // il primo è già atterrato al fotogramma 0
  // stella/asterisco a scatti
  const ast = el('g', {}, quadro);
  for (let i = 0; i < 6; i++) el('rect', { x: -14, y: -110, width: 28, height: 220, fill: P.nero, transform: `rotate(${i * 30})` }, ast);
  const parola = blocco({ x: w / 2, y: h / 2, bw: 1500, bh: 420, col: P.nero, testo: 'PESO', fs: 400, tcol: P.giallo });
  const lampo = el('rect', { width: w, height: h, fill: P.nero, opacity: 0, 'mix-blend-mode': 'difference', style: 'mix-blend-mode:difference' }, svg);

  // impatti: istanti in cui il quadro trema
  const IMP = ENTRA.map((e) => e[0] + 0.32).filter((x) => x > 0).concat([2.55, 3.95]);
  const pos = (i, t) => {
    const [t0, dx, dy, r0] = ENTRA[i];
    // rampa d'accelerazione (C1) nei primi 3 fotogrammi, poi back.out: lo schianto resta, lo strappo iniziale no
    const u = Math.min(1, Math.max(0, (t - t0) / 0.42)), A = 0.1;
    const ur = (u < A ? (u * u) / (2 * A) : u - A / 2) / (1 - A / 2);
    const k = fase(ur, 0, 1, 'back(2.4).out');
    return { x: L[i].x + dx * (1 - k), y: L[i].y + dy * (1 - k), r: r0 * (1 - k) + L[i].rot };
  };
  function aggiorna(t) {
    // scossa: decadimento rapido dopo ogni impatto
    // impatto: oscillazione smorzata verticale che parte da zero (continua, senza strappi) + piccola spinta di scala
    let oy = 0, sp = 0;
    for (const ti of IMP) if (t >= ti) { const tau = t - ti, A = ti > 3.9 ? 34 : 12; oy += A * Math.exp(-7 * tau) * Math.sin(26 * tau); sp += (A / 900) * Math.exp(-9 * tau) * Math.sin(Math.min(Math.PI, tau * 18)); }
    const tq = t;
    quadro.setAttribute('transform', `translate(${w / 2},${oy + h / 2}) scale(${1.22 * (1 + sp)}) translate(${-w / 2},${-h / 2})`);   // tutto sovradimensionato
    // collisione nello sviluppo: il blocco rosa spinge il verde e l'arancio (rinculo con overshoot)
    const urto = fase(t, 2.35, 2.55, 'power4.in'), rinculo = fase(t, 2.55, 3.0, 'back(3).out');
    const kh = fase(t, 3.6, 3.95, 'power4.in');                               // PESO cade
    const schiaccia = fase(t, 3.95, 4.15, 'power2.out') * (1 - 0.6 * fase(t, 4.15, 4.8, 'back(2).out'));
    const ricomp = fase(t, 5.0, 5.6, 'expo.inOut');
    L.forEach((b, i) => {
      const p = pos(i, t);
      let x = p.x, y = p.y, r = p.r, sy = 1, sx = 1;
      if (i === 2) x += 140 * urto - 60 * rinculo * urto;
      if (i === 4) { x -= 120 * rinculo; r -= 12 * rinculo; }
      if (i === 3) { x += 90 * rinculo; r += 20 * rinculo; }
      // schiacciamento sotto PESO: tutti si comprimono verso il basso e si allargano
      sy = 1 - 0.45 * schiaccia; sx = 1 + 0.2 * schiaccia; y += b.bh * 0.45 * schiaccia * 0.5 + 120 * schiaccia * (b.y < h / 2 ? 1 : 0.3);
      // raddrizzamento finale (continuo con lo stato precedente)
      const kr = fase(t, 5.0 + i * 0.07, 5.6 + i * 0.07, 'back(2.2).out');
      sy = mix(sy, 1, kr); sx = mix(sx, 1, kr); r += (i % 2 ? 4 : -3) * kr;
      const fx = [1380, 1380, 1380, 1380, 1380][i], fy = [250, 470, 640, 820, 960][i];
      x = mix(x, fx + [0, 40, -60, 80, -20][i], ricomp * 0.0) ; void fx; void fy;
      // velocità → sfocatura direzionale
      const p2 = pos(i, t - 1 / 30);
      const vx = Math.abs(p.x - p2.x), vy = Math.abs(p.y - p2.y);
      b.blur.setAttribute('stdDeviation', `${limita(vx * 0.35, 0, 40)} ${limita(vy * 0.35, 0, 40)}`);
      b.g.setAttribute('transform', `translate(${x},${y}) rotate(${r}) scale(${sx},${sy})`);
    });
    // PESO: precipita dall'alto, resta, poi esce verso destra a scatti
    const esce = fase(t, 5.0, 5.5, 'back.in');
    const py = mix(-500, h / 2 - 40, kh) - 30 * schiaccia;
    parola.g.setAttribute('transform', `translate(${w / 2 + esce * 1800},${py}) rotate(${-4 * (1 - kh) + 2 * esce}) scale(${1 + 0.05 * schiaccia},${1 - 0.08 * schiaccia})`);
    const vp = Math.abs(mix(-500, h / 2 - 40, kh) - mix(-500, h / 2 - 40, fase(t - 1 / 30, 3.6, 3.95, 'power4.in')));
    parola.blur.setAttribute('stdDeviation', `${esce > 0 && esce < 1 ? 30 : 0} ${limita(vp * 0.4, 0, 50)}`);
    // dopo che PESO esce, i blocchi si raddrizzano: rimbalzo finale
    // asterisco: gira a scatti di 15°, appare con l'hero
    const ka = fase(t, 4.2, 4.5, 'back(3).out');
    ast.setAttribute('transform', `translate(${1700},${170}) rotate(${t * 120}) scale(${ka})`);
    // lampo d'inversione all'impatto di PESO
    lampo.setAttribute('fill', '#ffffff');
    lampo.setAttribute('opacity', t >= 3.93 ? Math.min(1, (t - 3.93) * 30) * Math.exp(-Math.max(0, t - 3.965) * 16) : 0);   // lampo che decade
  }
  return { aggiorna };
}
