// B09 · Neo Bauhaus (SVG). Griglia 8 × 4 di tessere con forme primarie (quarti di cerchio, semicerchi, cerchi,
// triangoli, linee); rotazioni a 90° a tempo (battute da 0,5 s); hero: tutte le tessere diventano archi di Truchet
// orientati in modo che le curve si incastrino oltre i bordi e generino una struttura nuova (cerchi e onde continue).
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { rosso: '#e63223', blu: '#1d48b8', giallo: '#f5c518', nero: '#151515', bianco: '#f1ede2' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  el('rect', { width: w, height: h, fill: P.nero }, svg);
  const defs = el('defs', {}, svg);
  const S = 240, COL = 8, RIG = 4, OY = (h - RIG * S) / 2;
  const rnd = casuale(8);
  const cp = el('clipPath', { id: 'tessera' }, defs);
  el('rect', { x: -S / 2, y: -S / 2, width: S, height: S }, cp);   // ogni figura resta nella sua tessera
  const fondi = [P.bianco, P.rosso, P.blu, P.giallo, P.nero, P.bianco];
  const tipi = ['quarto', 'semi', 'cerchio', 'triangolo', 'linee', 'quarto', 'semi', 'quarto'];
  const T = [];
  for (let r = 0; r < RIG; r++) for (let c = 0; c < COL; c++) {
    const g = el('g', {}, svg);
    const fondoCol = fondi[Math.floor(rnd() * fondi.length)];
    let figCol = [P.rosso, P.blu, P.giallo, P.nero, P.bianco].filter((x) => x !== fondoCol)[Math.floor(rnd() * 4)];
    const fondo = el('rect', { x: -S / 2, y: -S / 2, width: S, height: S, fill: fondoCol }, g);
    const fondoH = el('rect', { x: -S / 2, y: -S / 2, width: S, height: S, fill: (r + c) % 2 ? P.nero : '#22201c', opacity: 0 }, g);   // fondo dell'hero in dissolvenza
    const tipo = tipi[Math.floor(rnd() * tipi.length)];
    const fig = el('g', {}, el('g', { 'clip-path': 'url(#tessera)' }, g));
    if (tipo === 'quarto') el('path', { d: `M${-S / 2},${-S / 2} L${S / 2},${-S / 2} A${S},${S} 0 0 1 ${-S / 2},${S / 2} Z`, fill: figCol }, fig);
    if (tipo === 'semi') el('path', { d: `M${-S / 2},0 A${S / 2},${S / 2} 0 0 1 ${S / 2},0 Z`, fill: figCol }, fig);
    if (tipo === 'cerchio') el('circle', { r: S * 0.34, fill: figCol }, fig);
    if (tipo === 'triangolo') el('path', { d: `M${-S / 2},${S / 2} L${S / 2},${S / 2} L${-S / 2},${-S / 2} Z`, fill: figCol }, fig);
    let linee = [];
    if (tipo === 'linee') for (let k = 0; k < 5; k++) linee.push(el('line', { x1: -S / 2 + 24 + k * 48, y1: -S / 2, x2: -S / 2 + 24 + k * 48, y2: -S / 2, stroke: figCol, 'stroke-width': 18 }, fig));
    // archi di Truchet (hero): due quarti di anello su angoli opposti
    const tru = el('g', { opacity: 0 }, g);
    const sw = 46, colT = (r + c) % 3 === 0 ? P.giallo : (r + c) % 3 === 1 ? P.rosso : P.blu;
    const a1 = el('path', { d: `M0,${-S / 2} A${S / 2},${S / 2} 0 0 1 ${-S / 2},0`, fill: 'none', stroke: colT, 'stroke-width': sw }, tru);
    const a2 = el('path', { d: `M0,${S / 2} A${S / 2},${S / 2} 0 0 1 ${S / 2},0`, fill: 'none', stroke: colT, 'stroke-width': sw }, tru);
    const L = a1.getTotalLength();
    [a1, a2].forEach((a) => { a.setAttribute('stroke-dasharray', L); a.setAttribute('stroke-dashoffset', L); });
    T.push({ g, fondo, fondoH, fig, linee, tru, archi: [a1, a2], L, tipo, c, r, cx: c * S + S / 2, cy: OY + r * S + S / 2,
      rot0: 90 * Math.floor(rnd() * 4), batti: [0, 1, 2, 3].map(() => rnd() < 0.45), truRot: ((c + r) % 2) * 90, fondoCol });
  }
  const BATTUTE = [1.4, 1.9, 2.4, 2.9];
  function aggiorna(t) {
    const hero = fase(t, 3.4, 4.4, 'power2.inOut');
    T.forEach((q) => {
      const diag = (q.c + q.r) * 0.06;
      const kin = fase(t, -0.55 + diag, 0.15 + diag, 'back(1.7).out');
      // rotazioni a tempo: ogni battuta alcune tessere girano di 90° (expo, con piccolo overshoot)
      let rot = q.rot0;
      BATTUTE.forEach((b, i) => { if (q.batti[i]) rot += 90 * fase(t, b + diag * 0.3, b + 0.32 + diag * 0.3, 'back(2).out'); });
      // hero: la figura si ritira ruotando, gli archi crescono e si orientano a scacchiera (cerchi tra 4 tessere)
      const hk = fase(t, 3.4 + diag * 0.5, 4.1 + diag * 0.5, 'power3.inOut');
      const figS = 1 - hk;
      q.fig.setAttribute('transform', `rotate(${rot + 90 * hk}) scale(${Math.max(0.0001, figS)})`);
      q.tru.setAttribute('opacity', hk > 0 ? 1 : 0);
      q.tru.setAttribute('transform', `rotate(${mix(q.truRot + 90, q.truRot, fase(t, 3.9 + diag * 0.4, 4.5 + diag * 0.4, 'back(1.6).out'))})`);
      q.archi.forEach((a) => a.setAttribute('stroke-dashoffset', q.L * (1 - fase(t, 3.55 + diag * 0.5, 4.25 + diag * 0.5, 'power2.out'))));
      // fondo: nell'hero le tessere vanno in bianco e nero alternato perché gli archi colorati si leggano come una sola struttura
      const fondoHero = (q.c + q.r) % 2 ? P.nero : '#22201c';
      q.fondoH.setAttribute('opacity', Math.min(1, Math.max(0, (hk - 0.25) / 0.5)));
      void fondoHero;
      q.linee.forEach((l, k) => l.setAttribute('y2', -S / 2 + S * fase(t, 0.2 + k * 0.06 + diag, 0.7 + k * 0.06 + diag, 'power3.out')));
      // conclusione: onda di respiro di scala che attraversa la griglia
      const resp = 0.04 * Math.sin(Math.PI * fase(t, 5.2 + q.c * 0.08, 6.2 + q.c * 0.08));
      q.g.setAttribute('transform', `translate(${q.cx},${q.cy}) scale(${kin * (1 - resp) * 0.985})`);
    });
    void hero;
  }
  return { aggiorna };
}
