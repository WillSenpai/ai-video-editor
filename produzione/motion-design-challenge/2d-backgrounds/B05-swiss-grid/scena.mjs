// B05 · Swiss Experimental Grid (SVG + Inter). Griglia 12 × 8 moduli con margini e gronde; blocchi cromatici
// che scattano nei moduli (expo), tre impaginazioni A → B → C, una fascia di testo che attraversa la composizione,
// hero: scomposizione in moduli singoli che si rimescolano a passi di 90° e si ricompongono.
// Il «null controller» è la funzione impagina(): ogni blocco dipende da un unico stato di layout interpolato.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { carta: '#f1efe9', nero: '#121212', rosso: '#e2231a', blu: '#1d4ed8', grigio: '#cfcac0' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  el('rect', { width: w, height: h, fill: P.carta }, svg);
  const M = 72, G = 16, COL = 12, RIG = 8;
  const CW = (w - 2 * M - (COL - 1) * G) / COL, RH = (h - 2 * M - (RIG - 1) * G) / RIG;
  const X = (c) => M + c * (CW + G), Y = (r) => M + r * (RH + G);
  const Wd = (n) => n * CW + (n - 1) * G, Hd = (n) => n * RH + (n - 1) * G;
  // regole della griglia (si disegnano nell'introduzione)
  const regole = el('g', { stroke: P.grigio, 'stroke-width': 1 }, svg);
  const linee = [];
  for (let c = 0; c <= COL; c++) for (const xx of [X(c) - (c ? G : 0), X(c)]) { if (c === COL && xx === X(c)) continue; linee.push(el('line', { x1: xx, y1: M, x2: xx, y2: M, }, regole)); }
  for (let r = 0; r <= RIG; r++) for (const yy of [Y(r) - (r ? G : 0), Y(r)]) { if (r === RIG && yy === Y(r)) continue; linee.push(el('line', { x1: M, y1: yy, x2: M, y2: yy }, regole)); }

  const blocchi = el('g', {}, svg);
  // tre impaginazioni: [colore, col, riga, larghezza, altezza]
  const A = [[P.rosso, 0, 0, 5, 5], [P.nero, 5, 0, 2, 8], [P.blu, 7, 2, 3, 3], [P.nero, 10, 0, 2, 2], [P.rosso, 7, 6, 5, 2], [P.nero, 10, 2, 2, 1], [P.blu, 3, 5, 2, 1], [P.rosso, 10, 3, 1, 2]];   // riga 7, colonne 0-4: zona del titolo
  const B = [[P.rosso, 6, 0, 6, 4], [P.nero, 0, 0, 1, 5], [P.blu, 1, 3, 4, 3], [P.nero, 6, 4, 3, 1], [P.rosso, 9, 5, 3, 3], [P.nero, 1, 0, 3, 2], [P.blu, 4, 2, 2, 2], [P.rosso, 6, 6, 2, 2]];
  const Cc = [[P.rosso, 0, 3, 12, 2], [P.nero, 8, 0, 4, 3], [P.blu, 0, 0, 3, 3], [P.nero, 3, 5, 2, 3], [P.rosso, 9, 5, 3, 3], [P.nero, 5, 6, 4, 2], [P.blu, 3, 0, 1, 1], [P.rosso, 0, 6, 2, 2]];
  const rnd = casuale(12);
  const R = A.map((_, i) => ({ rect: el('rect', { fill: A[i][0] }, blocchi), cella: [Math.floor(rnd() * COL), Math.floor(rnd() * RIG)], giro: 90 * (1 + Math.floor(rnd() * 3)) }));
  // tipografia: titolo, fascia che attraversa, didascalie con le coordinate di griglia
  const tit = el('text', { x: X(0), y: Y(7) + RH - 10, 'font-family': 'Inter', 'font-weight': 700, 'font-size': 168, 'letter-spacing': -6, fill: P.nero }, svg);
  tit.textContent = 'Raster';
  const fasciaG = el('g', {}, svg);
  const fasciaR = el('rect', { x: 0, y: Y(5) - 4, width: w, height: RH + 8, fill: P.nero }, fasciaG);
  const fasciaT = el('text', { y: Y(5) + RH - 16, 'font-family': 'Inter', 'font-weight': 700, 'font-size': 104, 'letter-spacing': -2, fill: P.carta }, fasciaG);
  fasciaT.textContent = 'Modulo · Ritmo · Proporzione · Modulo · Ritmo · Proporzione · Modulo · Ritmo';
  const didasc = [0, 1, 2].map((i) => {
    const t = el('text', { 'font-family': 'JetBrains Mono', 'font-size': 18, fill: P.nero, 'letter-spacing': 1 }, svg);
    return t;
  });

  const geo = (L) => L.map(([col, c, r, ww, hh]) => ({ col, x: X(c), y: Y(r), w: Wd(ww), h: Hd(hh) }));
  const GA = geo(A), GB = geo(B), GC = geo(Cc);
  const lerpG = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) });

  function aggiorna(t) {
    // regole: si tracciano dal centro verso i bordi
    linee.forEach((l, i) => {
      const k = fase(t, -0.8 + (i % 9) * 0.03, 0.3 + (i % 9) * 0.03, 'power3.out');
      if (l.getAttribute('x1') === l.getAttribute('x2') && +l.getAttribute('x1') >= M) l.setAttribute('y2', mix(M, h - M, k));
      if (l.getAttribute('y1') === l.getAttribute('y2') && +l.getAttribute('y1') >= M && l.getAttribute('x1') == M) l.setAttribute('x2', mix(M, w - M, k));
    });
    R.forEach((b, i) => {
      const rit = i * 0.07;
      const kin = fase(t, 0.05 + rit, 0.75 + rit, 'expo.out');
      const kAB = fase(t, 1.9 + rit * 0.6, 2.6 + rit * 0.6, 'expo.inOut');
      const kScomp = fase(t, 3.4 + rit * 0.4, 3.85 + rit * 0.4, 'expo.inOut');           // blocco → modulo singolo
      const kRic = fase(t, 4.25 + rit * 0.5, 4.95 + rit * 0.5, 'expo.inOut');            // modulo → impaginazione C
      let g = lerpG(GA[i], GB[i], kAB);
      const cella = { x: X(b.cella[0]), y: Y(b.cella[1]), w: CW, h: RH };
      g = lerpG(g, cella, kScomp);
      g = lerpG(g, GC[i], kRic);
      // ingresso: il blocco cresce dal suo angolo (wipe) con larghezza prima e altezza poi
      const kw = fase(t, -0.45 + rit, 0.15 + rit, 'expo.out'), kh = fase(t, -0.3 + rit, 0.35 + rit, 'expo.out');
      const ww = g.w * kw, hh = g.h * kh;
      const giro = b.giro * Math.sin(Math.PI * fase(t, 3.75 + rit * 0.3, 4.35 + rit * 0.3, 'power2.inOut'));
      b.rect.setAttribute('x', g.x); b.rect.setAttribute('y', g.y); b.rect.setAttribute('width', Math.max(0, ww)); b.rect.setAttribute('height', Math.max(0, hh));
      b.rect.setAttribute('transform', `rotate(${giro},${g.x + ww / 2},${g.y + hh / 2})`);
      void kin;
    });
    // fascia di testo: entra a 1,2 s, attraversa, esce nell'hero
    const kf = fase(t, 1.1, 1.6, 'expo.out') * (1 - fase(t, 3.3, 3.6, 'expo.in'));
    fasciaR.setAttribute('transform', `scale(${kf},1)`); fasciaR.setAttribute('transform-origin', '0 0');
    fasciaT.setAttribute('x', w - 520 * (t - 1.1) - 200);
    fasciaG.setAttribute('opacity', kf > 0.001 ? 1 : 0);
    fasciaT.setAttribute('clip-path', '');
    // titolo: le lettere cambiano peso visivo con un'apertura dello spazio (tracking) nell'hero
    tit.setAttribute('letter-spacing', mix(-6, 18, Math.sin(Math.PI * fase(t, 3.4, 5.0, 'power2.inOut'))));
    tit.setAttribute('y', mix(Y(7) + RH - 10, Y(4) + RH - 14, fase(t, 4.4, 5.1, 'expo.inOut')));
    tit.setAttribute('x', mix(X(0), X(0) + 24, fase(t, 4.4, 5.1, 'expo.inOut')));
    tit.setAttribute('fill', t > 4.7 ? P.carta : P.nero);
    tit.setAttribute('opacity', fase(t, -0.1, 0.4, 'expo.out'));
    // didascalie: coordinate di griglia vere che si aggiornano con il layout
    const lay = t < 2.2 ? 'A' : t < 4.4 ? (t < 3.5 ? 'B' : '—') : 'C';
    didasc[0].textContent = `Griglia 12 × 8 · modulo ${Math.round(CW)} × ${Math.round(RH)} px · gronda ${G}`;
    didasc[0].setAttribute('x', X(0)); didasc[0].setAttribute('y', M - 26);
    didasc[1].textContent = `Impaginazione ${lay}`; didasc[1].setAttribute('x', X(9)); didasc[1].setAttribute('y', M - 26);
    didasc[2].textContent = `t ${t.toFixed(2).padStart(5, '0')} s`; didasc[2].setAttribute('x', X(11)); didasc[2].setAttribute('y', M - 26);
    didasc.forEach((d) => d.setAttribute('opacity', fase(t, 0.2, 0.6)));
  }
  return { aggiorna };
}
