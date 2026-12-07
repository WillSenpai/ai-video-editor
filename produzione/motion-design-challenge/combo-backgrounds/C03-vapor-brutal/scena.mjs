// C03 · Vaporwave × Neo-Brutalism (SVG). Tramonto vaporwave (sole a gradiente, pavimento a scacchi in prospettiva,
// palme) incorniciato da finestre di sistema brutaliste (bordo 6 px, ombra piena, barra del titolo, pulsanti).
// Principale: colonna classica di marmo pastello (scanalature che scorrono = finta rotazione) nella finestra centrale.
// Hero: le finestre d'errore si moltiplicano a cascata e poi collassano in un'unica finestra grande.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { rosa: '#ff9bd2', teal: '#53ecd5', lavanda: '#b69cff', giallo: '#fff275', nero: '#120f1a', viola: '#3a1f6e', bianco: '#fff8fb', arancio: '#ff8a5c' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const cielo = el('linearGradient', { id: 'cielo', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, P.viola], [0.55, P.lavanda], [0.8, P.rosa], [1, P.arancio]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, cielo));
  const sole = el('linearGradient', { id: 'sole', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, P.giallo], [1, '#ff5fa8']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, sole));
  // marmo: rumore colorato (feTurbulence) sul colore della colonna
  const fm = el('filter', { id: 'marmo' }, defs);
  el('feTurbulence', { type: 'turbulence', baseFrequency: '0.006 0.03', numOctaves: '3', seed: '7', result: 'r' }, fm);
  el('feColorMatrix', { in: 'r', type: 'matrix', values: '0 0 0 0 0.55  0 0 0 0 0.35  0 0 0 0 0.6  0 0 0 -1.6 1.0', result: 'v' }, fm);
  el('feComposite', { in: 'v', in2: 'SourceGraphic', operator: 'atop' }, fm);
  el('rect', { width: w, height: h, fill: 'url(#cielo)' }, svg);
  const H0 = 640;   // orizzonte
  // sole a bande
  const cps = el('clipPath', { id: 'bande' }, defs);
  const bandeR = Array.from({ length: 9 }, (_, i) => el('rect', { x: 0, width: w, y: 0, height: 0 }, cps));
  const gSole = el('g', { 'clip-path': 'url(#bande)' }, svg);
  const disco = el('circle', { cx: w / 2, cy: H0, r: 260, fill: 'url(#sole)' }, gSole);
  // pavimento a scacchi in prospettiva
  const pav = el('g', {}, svg);
  el('rect', { x: 0, y: H0, width: w, height: h - H0, fill: P.viola }, pav);
  const righePav = el('g', {}, pav);
  // palme (silhouette semplificata)
  const palma = (x, s, dir) => {
    const g = el('g', { transform: `translate(${x},${H0}) scale(${dir * s},${s})` }, svg);
    el('path', { d: 'M0,0 C10,-120 30,-260 70,-380', stroke: P.nero, 'stroke-width': 16, fill: 'none', 'stroke-linecap': 'round' }, g);
    const foglie = el('g', { transform: 'translate(70,-380)' }, g);
    for (let i = 0; i < 7; i++) el('path', { d: 'M0,0 C60,-40 140,-30 190,30 C130,0 70,0 0,0 Z', fill: P.nero, transform: `rotate(${-150 + i * 42})` }, foglie);
    return { g, foglie };
  };
  const palme = [palma(160, 1.05, 1), palma(1780, 0.9, -1)];
  // finestra brutalista
  function finestra(tit, colTit) {
    const g = el('g', {}, svg);
    const ombra = el('rect', { fill: P.nero }, g);
    const corpo = el('rect', { fill: P.bianco, stroke: P.nero, 'stroke-width': 6 }, g);
    const barra = el('rect', { fill: colTit, stroke: P.nero, 'stroke-width': 6 }, g);
    const t = el('text', { 'font-family': 'JetBrains Mono', 'font-size': 22, fill: P.nero }, g); t.textContent = tit;
    const xs = el('g', {}, g);
    for (const k of [0, 1, 2]) el('rect', { x: k * 30, y: 0, width: 22, height: 22, fill: [P.giallo, P.teal, P.rosa][k], stroke: P.nero, 'stroke-width': 3 }, xs);
    return { g, ombra, corpo, barra, t, xs };
  }
  function posa(f, x, y, ww, hh, om = 14) {
    f.ombra.setAttribute('x', x + om); f.ombra.setAttribute('y', y + om); f.ombra.setAttribute('width', ww); f.ombra.setAttribute('height', hh);
    f.corpo.setAttribute('x', x); f.corpo.setAttribute('y', y); f.corpo.setAttribute('width', ww); f.corpo.setAttribute('height', hh);
    f.barra.setAttribute('x', x); f.barra.setAttribute('y', y); f.barra.setAttribute('width', ww); f.barra.setAttribute('height', 44);
    f.t.setAttribute('x', x + 16); f.t.setAttribute('y', y + 30);
    f.xs.setAttribute('transform', `translate(${x + ww - 100},${y + 11})`);
  }
  // finestre d'errore (cascata nell'hero)
  const errori = Array.from({ length: 9 }, (_, i) => {
    const f = finestra('errore_0' + (i + 1) + '.exe', [P.rosa, P.teal, P.lavanda][i % 3]);
    const msg = el('text', { 'font-family': 'Archivo Black', 'font-size': 34, fill: P.nero }, f.g); msg.textContent = 'MEMORIA PIENA';
    return { f, msg };
  });
  // finestra principale con la colonna
  const main = finestra('colonna_dorica.obj', P.teal);
  const cpM = el('clipPath', { id: 'interno' }, defs); const rCp = el('rect', {}, cpM);
  const colG = el('g', { 'clip-path': 'url(#interno)' }, main.g);
  const fondoMain = el('rect', { fill: 'url(#cielo)' }, colG);
  const colonna = el('g', {}, colG);
  const fusto = el('rect', { x: -110, y: -230, width: 220, height: 460, fill: '#f3e6ef', filter: 'url(#marmo)' }, colonna);
  const ombreg = el('linearGradient', { id: 'cil', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  [[0, 0.55], [0.35, 0], [0.6, 0], [1, 0.6]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#4a2a5a', 'stop-opacity': a }, ombreg));
  el('rect', { x: -110, y: -230, width: 220, height: 460, fill: 'url(#cil)' }, colonna);   // volume cilindrico
  const scan = el('g', {}, colonna);
  const scanR = Array.from({ length: 12 }, () => el('rect', { y: -230, height: 460, fill: '#c9a9c8', opacity: 0.55 }, scan));
  el('rect', { x: -150, y: -280, width: 300, height: 50, fill: '#f6eaf1', stroke: '#c9a9c8', 'stroke-width': 4 }, colonna);
  el('rect', { x: -130, y: -310, width: 260, height: 30, fill: '#f6eaf1', stroke: '#c9a9c8', 'stroke-width': 4 }, colonna);
  el('rect', { x: -150, y: 230, width: 300, height: 50, fill: '#f6eaf1', stroke: '#c9a9c8', 'stroke-width': 4 }, colonna);
  // barra di caricamento e cursore
  const car = finestra('caricamento...', P.giallo);
  const carFill = el('rect', { fill: P.rosa, stroke: P.nero, 'stroke-width': 4 }, car.g);
  const carPct = el('text', { 'font-family': 'Archivo Black', 'font-size': 30, fill: P.nero }, car.g);
  const cursore = el('path', { d: 'M0,0 L0,46 L12,34 L22,56 L30,52 L20,31 L36,31 Z', fill: P.bianco, stroke: P.nero, 'stroke-width': 4, 'stroke-linejoin': 'round' }, svg);
  const rnd = casuale(9);
  const pos0 = errori.map(() => [rnd() * 900 + 120, rnd() * 420 + 80]);

  function aggiorna(t) {
    // sole che sale e bande che si allargano verso il basso, scorrendo
    const sy = mix(H0 + 120, H0 - 160, fase(t, -0.4, 2.4, 'power2.out'));
    disco.setAttribute('cy', sy);
    bandeR.forEach((r, i) => { const y = sy - 260 + i * 60 + ((t * 30) % 60); const gap = Math.max(0, (y - sy + 60) * 0.06); r.setAttribute('y', y); r.setAttribute('height', Math.max(0, 60 - gap)); });
    // pavimento: righe orizzontali in prospettiva che scorrono + raggi dal punto di fuga
    let d = '';
    for (let k = 0; k < 18; k++) { const z = ((k + (t * 1.2) % 1) / 18); const y = H0 + Math.pow(z, 2.2) * (h - H0 + 40); d += `M0,${y.toFixed(1)}H${w}`; }
    for (let k = -14; k <= 14; k++) d += `M${w / 2 + k * 18},${H0}L${w / 2 + k * 260},${h + 40}`;
    righePav.innerHTML = `<path d="${d}" stroke="${P.rosa}" stroke-width="3" fill="none" opacity="0.85"/>`;
    palme.forEach((p, i) => p.foglie.setAttribute('transform', `translate(70,-380) rotate(${4 * Math.sin(t * 1.4 + i)})`));
    // finestra principale: cade con overshoot, poi nell'hero si allarga a quasi tutto schermo
    const kin = fase(t, -0.3, 0.45, 'back(1.6).out');
    const kh = fase(t, 4.35, 5.0, 'expo.inOut');
    const mx = mix(1230, 140, kh), my = mix(110, 70, kh) - (1 - kin) * 900, mw = mix(560, 1640, kh), mh = mix(640, 900, kh);
    posa(main, mx, my, mw, mh, 16);
    rCp.setAttribute('x', mx + 3); rCp.setAttribute('y', my + 44); rCp.setAttribute('width', mw - 6); rCp.setAttribute('height', mh - 47);
    fondoMain.setAttribute('x', mx); fondoMain.setAttribute('y', my + 44); fondoMain.setAttribute('width', mw); fondoMain.setAttribute('height', mh);
    colonna.setAttribute('transform', `translate(${mx + mw / 2},${my + 44 + (mh - 44) / 2}) scale(${mix(1, 1.4, kh)})`);
    // scanalature: scorrono in orizzontale con compressione ai bordi (finta rotazione del cilindro)
    scanR.forEach((r, i) => { const u = ((i / 12 + t * 0.12) % 1); const x = Math.sin((u - 0.5) * Math.PI) * 110; const wd = Math.cos((u - 0.5) * Math.PI) * 10 + 1; r.setAttribute('x', x - wd / 2); r.setAttribute('width', wd); });
    // errori: compaiono uno dopo l'altro (sviluppo), cascata a scala nell'hero, poi collassano nella finestra grande
    errori.forEach((e, i) => {
      const comp = fase(t, 1.4 + i * 0.12, 1.65 + i * 0.12, 'back(2).out');
      const casc = fase(t, 3.4 + i * 0.07, 3.75 + i * 0.07, 'expo.out');
      const coll = fase(t, 4.3 + (8 - i) * 0.03, 4.75 + (8 - i) * 0.03, 'expo.in');
      const [x0, y0] = pos0[i];
      const x = mix(mix(x0 * 0.7 + 60, 120 + i * 70, casc), 960, coll), y = mix(mix(y0, 80 + i * 55, casc), 520, coll);
      const s = comp * (1 - coll);
      e.f.g.setAttribute('transform', `translate(${x},${y}) scale(${Math.max(0.001, s)}) translate(${-x},${-y})`);
      posa(e.f, x, y, 460, 170, 12); e.msg.setAttribute('x', x + 24); e.msg.setAttribute('y', y + 118);
      e.f.g.setAttribute('opacity', s > 0.002 ? 1 : 0);
    });
    // caricamento: si riempie a scatti morbidi; esce nell'hero
    const kc = fase(t, 0.1, 0.6, 'back(1.6).out') * (1 - fase(t, 4.3, 4.6, 'expo.in'));
    const cx = 140, cy = mix(1200, 800, kc);
    posa(car, cx, cy, 440, 150, 12);
    const pct = Math.min(1, fase(t, 0.6, 3.3, 'power2.inOut') + 0.04 * Math.sin(t * 9) * fase(t, 0.6, 3.3) * (1 - fase(t, 3.0, 3.3)));
    carFill.setAttribute('x', cx + 20); carFill.setAttribute('y', cy + 68); carFill.setAttribute('width', Math.max(0, 300 * pct)); carFill.setAttribute('height', 52);
    carPct.setAttribute('x', cx + 336); carPct.setAttribute('y', cy + 106); carPct.textContent = Math.round(pct * 100) + '%';
    // cursore: percorso morbido, clic sulla X della finestra grande alla fine
    const ct = fase(t, 0.5, 6.4, 'sine.inOut');
    const qx = mix(1500, mx + mw - 64, ct) + 120 * Math.sin(t * 1.1) * (1 - ct), qy = mix(900, my + 30, ct) + 80 * Math.cos(t * 0.9) * (1 - ct);
    const clic = 1 - 0.18 * Math.sin(Math.PI * fase(t, 6.5, 6.75));
    cursore.setAttribute('transform', `translate(${qx},${qy}) scale(${clic})`);
  }
  return { aggiorna };
}
