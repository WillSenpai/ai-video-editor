// C08 · Maximalist Collage × Surrealism (SVG). Collage di ritagli con texture (righe, pois, scacchi, retino) e ombre
// da carta incollata. Principale: una porta in piedi nel deserto a scacchi. Secondari: scala sospesa, nuvole a retino,
// pesce volante, orologio che si scioglie, scala a pioli verso la luna, timbri/etichette, raggi a strisce.
// Hero: la porta si spalanca (prospettiva) e la notte che c'è dietro si allarga a tutto il quadro (maschera).
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { cielo: '#ffb85c', cielo2: '#ff6f59', sabbia: '#f2d0a4', nero: '#16121f', crema: '#fff4e0', blu: '#2140a8', notte: '#0e1440', notte2: '#3b2a8f', rosso: '#e2342b', verde: '#2f9e7a', rosa: '#ff8fb8', oro: '#f5c23c' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const pat = (id, w2, h2, inner, rot = 0) => { const p = el('pattern', { id, width: w2, height: h2, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${rot})` }, defs); p.innerHTML = inner; return p; };
  pat('righe', 24, 24, `<rect width="12" height="24" fill="${P.rosso}"/><rect x="12" width="12" height="24" fill="${P.crema}"/>`, 0);
  pat('pois', 26, 26, `<rect width="26" height="26" fill="${P.blu}"/><circle cx="13" cy="13" r="6" fill="${P.crema}"/>`);
  pat('scacchi', 80, 80, `<rect width="80" height="80" fill="${P.crema}"/><rect width="40" height="40" fill="${P.nero}"/><rect x="40" y="40" width="40" height="40" fill="${P.nero}"/>`);
  pat('retino', 10, 10, `<rect width="10" height="10" fill="${P.crema}"/><circle cx="5" cy="5" r="2.4" fill="${P.rosa}"/>`, 30);
  pat('stelle', 60, 60, `<rect width="60" height="60" fill="${P.notte}"/><circle cx="12" cy="18" r="1.6" fill="#fff"/><circle cx="44" cy="40" r="1" fill="#fff"/><circle cx="30" cy="8" r="0.8" fill="#fff"/>`);
  const ombra = el('filter', { id: 'om', x: '-10%', y: '-10%', width: '130%', height: '130%' }, defs);
  el('feDropShadow', { dx: '7', dy: '9', stdDeviation: '4', 'flood-color': '#16121f', 'flood-opacity': '0.4' }, ombra);
  const strappo = el('filter', { id: 'st' }, defs);
  el('feTurbulence', { type: 'turbulence', baseFrequency: '0.04', numOctaves: '2', seed: '5', result: 't' }, strappo);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 't', scale: '7', xChannelSelector: 'R', yChannelSelector: 'G' }, strappo);
  const cg = el('linearGradient', { id: 'giorno', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, P.cielo2], [1, P.cielo]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, cg));
  const ng = el('linearGradient', { id: 'notteG', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, P.notte], [1, P.notte2]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, ng));
  const H0 = 700;
  const rnd = casuale(13);
  // ---- mondo di giorno
  const giorno = el('g', {}, svg);
  el('rect', { width: w, height: H0, fill: 'url(#giorno)' }, giorno);
  const raggi = el('g', { opacity: 0.35 }, giorno);
  for (let i = 0; i < 18; i++) el('path', { d: `M960,${H0}L${960 + Math.cos(-Math.PI + (i + 0.5) * Math.PI / 18) * 1600},${H0 + Math.sin(-Math.PI + (i + 0.5) * Math.PI / 18) * 1600}L${960 + Math.cos(-Math.PI + (i + 1) * Math.PI / 18) * 1600},${H0 + Math.sin(-Math.PI + (i + 1) * Math.PI / 18) * 1600}Z`, fill: P.crema }, raggi);
  // deserto a scacchi in prospettiva (trapezio con pattern deformato)
  const cpP = el('clipPath', { id: 'sottoOriz' }, defs); el('rect', { x: 0, y: H0, width: w, height: h - H0 }, cpP);
  const pav = el('g', { 'clip-path': 'url(#sottoOriz)' }, giorno);   // il deserto resta sotto l'orizzonte
  el('polygon', { points: `0,${H0} ${w},${H0} ${w},${h} 0,${h}`, fill: P.sabbia }, pav);
  const sc = el('g', { transform: `translate(960,${H0}) scale(1,0.32) rotate(45) translate(-960,-960)` }, pav);
  el('rect', { x: 0, y: 0, width: 1920, height: 1920, fill: 'url(#scacchi)', opacity: 0.38 }, sc);
  // ---- notte (dietro la porta, poi a tutto quadro)
  const maschera = el('clipPath', { id: 'notteClip' }, defs);
  const vano = el('rect', {}, maschera);
  const notte = el('g', { 'clip-path': 'url(#notteClip)' }, svg);
  el('rect', { width: w, height: h, fill: 'url(#notteG)' }, notte);
  el('rect', { width: w, height: h, fill: 'url(#stelle)', opacity: 0.9 }, notte);
  const luna = el('g', {}, notte);
  el('circle', { r: 150, fill: P.crema }, luna);
  el('circle', { cx: 50, cy: -30, r: 130, fill: P.notte2, opacity: 0.0 }, luna);
  for (let i = 0; i < 6; i++) el('circle', { cx: (rnd() - 0.5) * 200, cy: (rnd() - 0.5) * 200, r: 10 + rnd() * 18, fill: '#e9dcc0' }, luna);
  // ---- porta (cornice + anta che ruota)
  const porta = el('g', { filter: 'url(#om)' }, svg);
  const PX = 840, PY = 300, PW = 240, PH = 420;
  const cornice = el('path', { d: `M${PX - 30},${PY + PH}V${PY - 30}H${PX + PW + 30}V${PY + PH}H${PX + PW}V${PY}H${PX}V${PY + PH}Z`, fill: 'url(#righe)' }, porta);
  const anta = el('g', {}, porta);
  el('rect', { x: PX, y: PY, width: PW, height: PH, fill: P.verde }, anta);
  el('rect', { x: PX + 30, y: PY + 30, width: PW - 60, height: 150, fill: 'none', stroke: P.crema, 'stroke-width': 6 }, anta);
  el('rect', { x: PX + 30, y: PY + 220, width: PW - 60, height: 170, fill: 'none', stroke: P.crema, 'stroke-width': 6 }, anta);
  el('circle', { cx: PX + PW - 34, cy: PY + 215, r: 12, fill: P.oro }, anta);
  // ---- elementi del collage (ciascuno ritagliato, con ombra)
  const pezzo = (inner, extra = '') => { const g = el('g', { filter: 'url(#om)' }, svg); g.innerHTML = inner; return g; };
  const scala = pezzo(Array.from({ length: 7 }, (_, i) => `<rect x="${i * 70}" y="${-i * 46}" width="74" height="46" fill="url(#pois)" stroke="${P.nero}" stroke-width="3"/>`).join(''));
  const nuvole = [0, 1, 2].map((i) => pezzo(`<path d="M0,60 C0,20 40,0 70,20 C90,-20 160,-15 170,25 C210,15 240,45 225,70 Z" fill="url(#retino)" stroke="${P.nero}" stroke-width="3" filter="url(#st)"/>`));
  const pesce = pezzo(`<path d="M0,0 C40,-40 120,-40 160,0 C120,40 40,40 0,0 Z" fill="${P.oro}" stroke="${P.nero}" stroke-width="3"/><path d="M0,0 L-50,-35 L-40,0 L-50,35 Z" fill="${P.rosso}" stroke="${P.nero}" stroke-width="3"/><circle cx="125" cy="-6" r="7" fill="${P.nero}"/><path d="M60,-25 Q70,0 60,25" stroke="${P.nero}" stroke-width="3" fill="none"/>`);
  const orologio = el('g', { filter: 'url(#om)' }, svg);
  const quadr = el('path', { fill: P.crema, stroke: P.nero, 'stroke-width': 4 }, orologio);
  const lancette = el('g', {}, orologio);
  el('line', { x1: 0, y1: 0, x2: 0, y2: -48, stroke: P.nero, 'stroke-width': 6, 'stroke-linecap': 'round' }, lancette);
  const minuti = el('line', { x1: 0, y1: 0, x2: 34, y2: 0, stroke: P.rosso, 'stroke-width': 5, 'stroke-linecap': 'round' }, lancette);
  const pioli = pezzo(`<line x1="0" y1="0" x2="0" y2="-520" stroke="${P.crema}" stroke-width="8"/><line x1="60" y1="0" x2="60" y2="-520" stroke="${P.crema}" stroke-width="8"/>` + Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${-30 - i * 52}" x2="60" y2="${-30 - i * 52}" stroke="${P.crema}" stroke-width="6"/>`).join(''));
  const timbri = [['N° 1924', P.rosso], ['SOGNO', P.blu], ['VIA AEREA', P.verde]].map(([s, c], i) => pezzo(`<rect x="-90" y="-34" width="180" height="68" fill="${P.crema}" stroke="${c}" stroke-width="5" stroke-dasharray="10 6"/><text x="0" y="12" text-anchor="middle" font-family="Archivo Black" font-size="28" fill="${c}">${s}</text>`));

  // pezzi incollati: entrano scivolando con una piccola rotazione, poi galleggiano
  const incolla = (g, x, y, r, ti, s = 1) => { const k = fase(time, ti, ti + 0.5, 'back(1.6).out'); g.setAttribute('transform', `translate(${x + (1 - k) * 80},${y - (1 - k) * 60}) rotate(${r + (1 - k) * -14}) scale(${Math.max(0.001, s * k)})`); };
  let time = 0;
  function aggiorna(t) {
    time = t;
    raggi.setAttribute('transform', `rotate(${t * 3},960,${H0})`);
    // hero: la porta si apre (prospettiva = scala orizzontale dell'anta sul cardine) e il vano notturno cresce a tutto quadro
    const ap = fase(t, 3.4, 4.1, 'power3.inOut');
    anta.setAttribute('transform', `translate(${PX},0) scale(${Math.max(0.05, Math.cos(ap * 1.35))},1) skewY(${-8 * ap}) translate(${-PX},0)`);
    const es = fase(t, 3.95, 5.0, 'expo.inOut');
    vano.setAttribute('x', mix(PX, 0, es)); vano.setAttribute('y', mix(PY, 0, es)); vano.setAttribute('width', mix(PW, w, es)); vano.setAttribute('height', mix(PH, h, es));
    porta.setAttribute('opacity', 1 - fase(t, 4.6, 5.2, 'sine.inOut'));
    luna.setAttribute('transform', `translate(${mix(PX + PW / 2, 1420, es)},${mix(PY + 140, 240, es) - 40 * fase(t, 5.0, D, 'sine.out')}) scale(${mix(0.45, 1, es)})`);
    // collage
    incolla(scala, 200 + 6 * Math.sin(t), 700 + 10 * Math.sin(t * 0.8), -6, 0.15, 1.4);
    nuvole.forEach((n, i) => incolla(n, [120, 1240, 1560][i] + ((t * (14 + i * 6)) % 300) - 60, [150, 90, 330][i] + 8 * Math.sin(t + i), [-4, 6, -2][i], -0.3 + i * 0.2, [1.3, 1.0, 0.85][i]));
    incolla(pesce, mix(-200, 2100, fase(t, 1.0, 5.5, 'sine.inOut')), 470 - 80 * Math.sin(t * 1.6), 6 * Math.sin(t * 3.2), 0.5);
    incolla(pioli, 1520, 960, 4, 0.55, 1.15);
    // orologio che si scioglie: il bordo inferiore cola (morph del percorso)
    const cola = fase(t, 1.5, 6.5, 'sine.inOut');
    const R = 80; let d = '';
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; let x = Math.cos(a) * R, y = Math.sin(a) * R; if (y > 0) { y += cola * 90 * Math.pow(Math.sin(a), 3) * (1 + 0.4 * Math.sin(a * 3)); x *= 1 - cola * 0.25 * Math.sin(a); } d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); }
    quadr.setAttribute('d', d + 'Z');
    minuti.setAttribute('transform', `rotate(${t * 120})`);
    incolla(orologio, 1230, 560, -8, 0.35, 1.5);
    timbri.forEach((g, i) => incolla(g, [420, 1700, 980][i], [110, 600, 980][i] + 4 * Math.sin(t * 1.3 + i), [-10, 8, -3][i], 0.8 + i * 0.18, 0.95));
    giorno.setAttribute('opacity', 1);
  }
  return { aggiorna };
}
