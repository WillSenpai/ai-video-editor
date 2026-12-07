// C17 · Art Déco × Neon Sci-Fi (SVG con bagliore). Composizione simmetrica blu notte: torre a gradoni con guglia e
// corona a raggiera (principale), ventagli Déco negli angoli, bordi a chevron, cornice, navetta che attraversa il cielo,
// stelle, targa. Le linee d'oro si tracciano simmetriche, i tubi al neon si accendono con una rampa morbida.
// Hero: la corona si apre a ventaglio e un'onda di luce sale lungo la torre e si irradia.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { notte: '#0a0f2a', notte2: '#16205a', oro: '#e6c27a', ciano: '#3ff3ff', magenta: '#ff3fd8', crema: '#fff2d6' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const glow = (id, sd) => { const f = el('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); const b = el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: sd, result: 'b' }, f);
    const m = el('feMerge', {}, f); el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'b' }, m); el('feMergeNode', { in: 'SourceGraphic' }, m); return b; };
  const gNeon = glow('neon', 6), gOro = glow('oroG', 2);
  const cielo = el('radialGradient', { id: 'cielo', cx: '50%', cy: '75%', r: '80%' }, defs);
  [[0, P.notte2], [1, P.notte]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, cielo));
  el('rect', { width: w, height: h, fill: 'url(#cielo)' }, svg);
  const rnd = casuale(17);
  const stelle = el('g', {}, svg);
  const st = Array.from({ length: 120 }, () => el('circle', { cx: rnd() * w, cy: rnd() * h * 0.7, r: 0.6 + rnd() * 1.6, fill: P.crema }, stelle));
  const CX = w / 2;
  // raggiera dietro la torre
  const raggiera = el('g', { filter: 'url(#neon)' }, svg);
  const raggi = Array.from({ length: 24 }, (_, i) => el('line', { x1: CX, y1: 420, stroke: i % 2 ? P.magenta : P.ciano, 'stroke-width': 3, 'stroke-linecap': 'round' }, raggiera));
  // linee d'oro: tracciati simmetrici (torre a gradoni, guglia, ventagli, chevron, cornice)
  const oro = el('g', { stroke: P.oro, 'stroke-width': 3, fill: 'none', filter: 'url(#oroG)' }, svg);
  const tracce = [];
  const tr = (d, sw = 3, col = P.oro, g = oro) => { const p = el('path', { d, 'stroke-width': sw, stroke: col, fill: 'none' }, g); const L = p.getTotalLength(); p.setAttribute('stroke-dasharray', L); p.setAttribute('stroke-dashoffset', L); tracce.push({ p, L }); return p; };
  const gradoni = [[260, 1080, 760], [210, 760, 600], [160, 600, 470], [110, 470, 380], [60, 380, 300]];
  for (const [mw, y0, y1] of gradoni) tr(`M${CX - mw},${y0}V${y1}H${CX + mw}V${y0}`);
  tr(`M${CX - 30},300L${CX},130L${CX + 30},300`, 3);
  for (let k = 0; k < 6; k++) tr(`M${CX - 240 + k * 96},1080V${780 - (k % 2) * 40}`, 1.5);   // lesene
  for (let r = 0; r < 9; r++) for (let c = -3; c <= 3; c++) { if (Math.abs(c) * 60 > 200 - r * 18) continue; tr(`M${CX + c * 60 - 12},${1040 - r * 30}h24`, 2); }   // finestre
  // torri laterali più basse (riempiono i lati, simmetriche)
  for (const sx of [-1, 1]) { const X = CX + sx * 560;
    for (const [mw, y0, y1] of [[130, 1080, 700], [95, 700, 590], [60, 590, 520]]) tr(`M${X - mw},${y0}V${y1}H${X + mw}V${y0}`, 2);
    tr(`M${X - 14},520L${X},440L${X + 14},520`, 2);
    for (let k = -2; k <= 2; k++) tr(`M${X + k * 44},1040V${740}`, 1); }
  // ventagli agli angoli
  const ventaglio = (x, y, s) => { for (let k = 0; k < 7; k++) { const a = Math.PI * (k / 6); tr(`M${x},${y}L${x + Math.cos(a) * 170 * s},${y - Math.sin(a) * 170}`, 2); } tr(`M${x - 170 * s},${y}A170,170 0 0 ${s > 0 ? 1 : 0} ${x + 170 * s},${y}`, 2); tr(`M${x - 110 * s},${y}A110,110 0 0 ${s > 0 ? 1 : 0} ${x + 110 * s},${y}`, 2); };
  ventaglio(220, 1040, 1); ventaglio(w - 220, 1040, 1);
  // chevron e cornice
  for (let k = 0; k < 4; k++) { tr(`M60,${200 + k * 34}L130,${170 + k * 34}L200,${200 + k * 34}`, 2); tr(`M${w - 200},${200 + k * 34}L${w - 130},${170 + k * 34}L${w - 60},${200 + k * 34}`, 2); }
  tr(`M40,40H${w - 40}V${h - 40}H40Z`, 2); tr(`M56,56H${w - 56}V${h - 56}H56Z`, 1);
  // neon: contorno della torre e della corona (si accendono)
  const neon = el('g', { fill: 'none', filter: 'url(#neon)', 'stroke-linecap': 'round' }, svg);
  const tubi = gradoni.map(([mw, y0, y1], i) => el('path', { d: `M${CX - mw - 14},${y0}V${y1 - 14}H${CX + mw + 14}V${y0}`, stroke: i % 2 ? P.magenta : P.ciano, 'stroke-width': 4, opacity: 0 }, neon));
  const corona = el('g', {}, neon);
  const lame = Array.from({ length: 9 }, (_, i) => el('path', { d: `M${CX},300L${CX - 18},180L${CX},120L${CX + 18},180Z`, stroke: i % 2 ? P.ciano : P.magenta, 'stroke-width': 3, opacity: 0 }, corona));
  // navetta
  const nav = el('g', { filter: 'url(#oroG)' }, svg);
  el('path', { d: 'M-90,0 C-60,-26 50,-26 90,0 C50,26 -60,26 -90,0 Z', fill: P.notte2, stroke: P.oro, 'stroke-width': 3 }, nav);
  for (let k = -1; k <= 1; k++) el('circle', { cx: k * 34, cy: -2, r: 7, fill: P.ciano }, nav);
  const scia = el('path', { stroke: P.magenta, 'stroke-width': 4, fill: 'none', filter: 'url(#neon)', opacity: 0.8 }, svg);
  // targa su una fascia scura
  el('rect', { x: CX - 380, y: h - 112, width: 760, height: 56, fill: P.notte, stroke: P.oro, 'stroke-width': 2 }, svg);
  const targa = el('text', { x: CX, y: h - 72, 'text-anchor': 'middle', 'font-family': 'Archivo Black', 'font-size': 28, 'letter-spacing': 12, fill: P.oro }, svg);
  targa.textContent = 'METROPOLI · MMCXXVI';
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

  function aggiorna(t) {
    st.forEach((s, i) => s.setAttribute('opacity', 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.7))));
    // linee d'oro: si tracciano in sequenza
    tracce.forEach(({ p, L }, i) => p.setAttribute('stroke-dashoffset', L * (1 - fase(t, -0.4 + (i % 60) * 0.025, 0.6 + (i % 60) * 0.025, 'power2.inOut'))));
    // neon: rampa morbida di accensione per gradone, poi onda di luce che sale (hero)
    const onda = fase(t, 3.6, 4.6, 'linear');
    tubi.forEach((p, i) => { const acc = fase(t, 1.1 + i * 0.2, 1.6 + i * 0.2, 'sine.inOut'); const k = (gradoni.length - i) / gradoni.length; const picco = Math.exp(-Math.pow((onda - (1 - k)) / 0.12, 2));
      p.setAttribute('opacity', (0.75 * acc + 0.25 * picco).toFixed(3)); p.setAttribute('stroke-width', (4 + 5 * picco).toFixed(2)); });
    gNeon.setAttribute('stdDeviation', (5 + 6 * Math.sin(Math.PI * fase(t, 3.6, 5.0))).toFixed(2));
    // corona: lame chiuse, si aprono a ventaglio nell'hero
    const apri = fase(t, 3.9, 4.7, 'back.out');
    lame.forEach((l, i) => { const a = (i - 4) * 16 * apri; l.setAttribute('transform', `rotate(${a},${CX},300)`); l.setAttribute('opacity', fase(t, 1.9, 2.4, 'sine.inOut')); });
    // raggiera: si allunga e ruota piano; impulso nell'hero
    const imp = Math.sin(Math.PI * fase(t, 4.1, 5.2));
    raggi.forEach((r, i) => { const a = Math.PI + (i / 23) * Math.PI + 0.04 * Math.sin(t * 0.6); const L = (380 + 120 * imp + 40 * Math.sin(t * 2 + i)) * fase(t, 0.6 + i * 0.02, 1.4 + i * 0.02, 'expo.out');
      r.setAttribute('x2', CX + Math.cos(a) * L); r.setAttribute('y2', 420 + Math.sin(a) * L); r.setAttribute('opacity', (0.35 + 0.5 * imp).toFixed(3)); });
    // navetta: attraversa il cielo con leggera onda, scia
    const kn = fase(t, 0.8, 6.8, 'sine.inOut'), nx = mix(-200, w + 200, kn), ny = 230 + 40 * Math.sin(kn * 6);
    nav.setAttribute('transform', `translate(${nx},${ny}) rotate(${4 * Math.cos(kn * 6)})`);
    let d = ''; for (let s = 0; s <= 20; s++) { const kk = Math.max(0, kn - s * 0.012); d += `${s ? 'L' : 'M'}${mix(-200, w + 200, kk) - 90},${230 + 40 * Math.sin(kk * 6)}`; } scia.setAttribute('d', d);
    targa.setAttribute('opacity', fase(t, 2.2, 2.8)); targa.setAttribute('letter-spacing', mix(22, 12, fase(t, 2.2, 3.0, 'expo.out')));
  }
  return { aggiorna };
}
