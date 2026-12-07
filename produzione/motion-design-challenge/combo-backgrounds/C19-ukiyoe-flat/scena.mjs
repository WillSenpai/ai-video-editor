// C19 v2 · Ukiyo-e × Flat Vector (SVG). Reinterpretazione di una stampa xilografica: onda monumentale a nastro che sale
// da sinistra e si arriccia verso destra, artigli di schiuma ramificati sulla cresta, striature avorio dentro il corpo,
// pizzo di schiuma nel cavo, mare lontano a motivo seigaiha, monte innevato, barche con rematori, nuvole piatte, bokashi
// in cielo, cartigli con sigillo. Stampa: bordi irregolari (displacement fisso), fuori registro tra le matrici di colore,
// venatura del legno dentro l'onda, grana e macchie della carta.
// Ogni elemento è un gruppo separato con id (livelli per l'animazione): cielo, nuvole, monte, mare-lontano, onda-principale,
// barche, mare-vicino, onde-primo-piano, spruzzi, cartigli, carta.
// Hero: la cresta si arriccia fino in fondo, gli artigli si aprono e si piegano, la schiuma si stacca in spruzzi.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { avorio: '#efe3c6', avorio2: '#f8f0dc', sabbia: '#dcbd8c', sabbia2: '#b98a52', indaco: '#1c2f5c', cobalto: '#2b58a6', turchese: '#3d9caf', turchese2: '#9ccfca', inchiostro: '#152140' };
const f2 = (v) => v.toFixed(1);

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const rnd = casuale(1931);
  const h1 = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // --- filtri di stampa ---
  const fx = el('filter', { id: 'xilo', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feTurbulence', { type: 'turbulence', baseFrequency: 0.035, numOctaves: 2, seed: 7, result: 'n' }, fx);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 5, xChannelSelector: 'R', yChannelSelector: 'G' }, fx);
  const fw = el('filter', { id: 'washi' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.9 0.35', numOctaves: 3, seed: 19, result: 'n' }, fw);
  el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.2  0 0 0 0.28 -0.02' }, fw);
  const fm = el('filter', { id: 'macchie' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.008, numOctaves: 2, seed: 3, result: 'n' }, fm);
  el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0.3 -0.13' }, fm);
  // venatura del legno (dentro l'onda)
  const ven = el('pattern', { id: 'venatura', width: 240, height: 34, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-18)' }, defs);
  ven.innerHTML = `<path d="M0,6 Q60,2 120,7 T240,6 M0,17 Q70,21 130,16 T240,18 M0,28 Q50,25 110,29 T240,27" stroke="${P.avorio2}" stroke-width="1.1" fill="none"/>`;
  // seigaiha: scaglie concentriche
  const R = 22;
  const sg = el('pattern', { id: 'seigaiha', width: 2 * R, height: R, patternUnits: 'userSpaceOnUse' }, defs);
  const scaglia = (cx, cy) => [R, R * 0.68, R * 0.36].map((r, k) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${k % 2 ? P.cobalto : P.turchese}" stroke="${P.avorio2}" stroke-width="1.4"/>`).join('');
  sg.innerHTML = `<rect width="${2 * R}" height="${R}" fill="${P.cobalto}"/>` + scaglia(0, 0) + scaglia(2 * R, 0) + scaglia(R, R / 2) + scaglia(0, R) + scaglia(2 * R, R);
  const bok = el('linearGradient', { id: 'bokashi', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, P.cobalto, 0.55], [0.55, P.turchese2, 0.18], [1, P.avorio, 0]].forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, bok));

  // --- livelli ---
  const scena = el('g', { id: 'scena' }, svg);
  const cielo = el('g', { id: 'cielo' }, scena);
  el('rect', { width: w, height: h, fill: P.avorio }, cielo);
  const bokR = el('rect', { width: w, height: 330, fill: 'url(#bokashi)' }, cielo);
  const gNuv = el('g', { id: 'nuvole', fill: P.avorio2, stroke: P.sabbia2, 'stroke-width': 2.2 }, scena);
  const nuvola = (lobi) => { let d = 'M0,0'; lobi.forEach(([lw, lh]) => { d += ` a${lw / 2},${lh} 0 0 1 ${lw},0`; }); return d + 'Z'; };
  const NUV = [[1380, 210, [[90, 46], [130, 70], [110, 52], [80, 36]]], [1640, 330, [[70, 30], [110, 50], [70, 34]]], [560, 150, [[60, 26], [90, 40], [70, 30]]]]
    .map(([x, y, lobi], i) => ({ e: el('path', { d: nuvola(lobi) }, gNuv), x, y, i }));
  const gMonte = el('g', { id: 'monte' }, scena);
  el('path', { d: 'M1395,800 L1560,598 Q1572,586 1584,598 L1755,800 Z', fill: P.indaco, stroke: P.inchiostro, 'stroke-width': 2.5 }, gMonte);
  el('path', { d: 'M1520,648 L1560,598 Q1572,586 1584,598 L1626,650 L1610,642 L1598,662 L1584,646 L1570,668 L1556,648 L1540,664 Z', fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 2 }, gMonte);
  const gLont = el('g', { id: 'mare-lontano' }, scena);
  const lontano = el('path', { fill: 'url(#seigaiha)', stroke: P.inchiostro, 'stroke-width': 2.5 }, gLont);

  // --- generatore d'onda (spina analitica: bezier + spirale), riusato per le onde in primo piano ---
  const B0 = [-80, 1120], B1 = [330, 1000], B2 = [716, 333], B3 = [980, 190], CC = [1110, 430];
  const r0 = Math.hypot(B3[0] - CC[0], B3[1] - CC[1]), a0 = Math.atan2(B3[1] - CC[1], B3[0] - CC[0]), MAXA = 215 * Math.PI / 180, SJ = 0.55;   // sbalzo che si spezza, non una spirale a chiocciola
  function punto(s) {
    if (s <= SJ) { const t = s / SJ, u = 1 - t; return [0, 1].map((k) => u * u * u * B0[k] + 3 * u * u * t * B1[k] + 3 * u * t * t * B2[k] + t * t * t * B3[k]); }
    const u = (s - SJ) / (1 - SJ), a = a0 + u * MAXA, r = r0 * (1 - 0.55 * u); return [CC[0] + r * Math.cos(a), CC[1] + r * Math.sin(a)];
  }
  function telaio(s) { const p = punto(s), q = punto(s + 0.002), o = punto(s - 0.002); let tx = q[0] - o[0], ty = q[1] - o[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; return { p, T: [tx, ty], N: [-ty, tx] }; }
  const larg = (s) => s < SJ ? mix(640, 250, (s / SJ) * (s / SJ) * (3 - 2 * s / SJ)) : mix(250, 14, Math.pow((s - SJ) / (1 - SJ), 0.9));   // massa monumentale
  function artiglio(bx, by, ang, L, wd, curv, prof, acc) {   // dito di schiuma con punta a uncino, con due dita minori
    const n = 12, cl = []; let x = bx, y = by, a = ang;
    for (let k = 0; k <= n; k++) { const u = k / n; cl.push([x, y, a, u]); a += curv * (u > 0.5 ? 4.6 : 0.35) / n; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n; }
    const sx = [], dx = [];
    cl.forEach(([x, y, a, u]) => { const hw = wd * Math.pow(1 - u, 0.5) + 0.8; sx.push(`${f2(x + Math.cos(a - 1.5708) * hw)},${f2(y + Math.sin(a - 1.5708) * hw)}`); dx.push(`${f2(x + Math.cos(a + 1.5708) * hw)},${f2(y + Math.sin(a + 1.5708) * hw)}`); });
    acc.push(`M${sx.join('L')}L${dx.reverse().join('L')}Z`);
    if (prof > 0) [[0.3, -0.55], [0.5, 0.6], [0.7, -0.45]].forEach(([uu, lato]) => { const c = cl[Math.round(uu * n)]; artiglio(c[0], c[1], c[2] + lato, L * 0.4, wd * 0.55, curv * 1.1, prof - 1, acc); });
  }
  const STRISCE = [[0.2, P.avorio2, 4, '140 22 70 16'], [0.33, P.avorio2, 3, '90 18 160 20'], [0.46, P.turchese2, 3, '60 14 120 18'], [0.6, P.avorio2, 3.5, '180 20 50 12'], [0.74, P.avorio2, 2.5, '70 16 90 14'], [0.87, P.turchese2, 2, '40 12 80 14']];
  function creaOnda(par, id, seme, sc) {
    const k = 1 / sc;   // spessori costanti a schermo
    const r = casuale(seme);
    const g = el('g', { id }, par);
    const cp = el('path', {}, el('clipPath', { id: 'clip-' + id }, defs));
    const corpo = el('path', { fill: P.indaco, stroke: P.inchiostro, 'stroke-width': 3 * k, 'stroke-linejoin': 'round' }, g);
    const cob = el('path', { fill: P.cobalto }, g);
    const tur = el('path', { fill: P.turchese, transform: `translate(${2.5 * k},${-1.5 * k})` }, g);   // matrice fuori registro
    el('rect', { x: -400, y: -400, width: 2800, height: 2000, fill: 'url(#venatura)', opacity: 0.2, 'clip-path': `url(#clip-${id})` }, g);
    const gs = el('g', { fill: 'none', 'stroke-linecap': 'round', transform: `translate(${-1.5 * k},${1 * k})` }, g);
    const strisce = STRISCE.map(([f, c, sw, da]) => ({ f, e: el('path', { stroke: c, 'stroke-width': sw * k, 'stroke-dasharray': da.split(' ').map((v) => +v * k).join(' ') }, gs) }));
    const pizzo = el('g', { fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 1.5 * k }, g);
    const art = el('g', { fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 2.1 * k, 'stroke-linejoin': 'round' }, g);
    const ART = []; for (let s = 0.3; s < 0.985; s += 0.017 + r() * 0.01) ART.push({ s, z: 0.75 + r() * 0.5, c: 0.9 + r() * 0.5, ph: r() * 6.28 });
    const nastro = (S, f0, f1) => { const a = S.map(({ p, N, W }) => `${f2(p[0] + N[0] * W * f0)},${f2(p[1] + N[1] * W * f0)}`), b = S.map(({ p, N, W }) => `${f2(p[0] + N[0] * W * f1)},${f2(p[1] + N[1] * W * f1)}`).reverse(); return `M${a.join('L')}L${b.join('L')}Z`; };
    function aggiorna(curl, apre, t) {
      const sTip = SJ + (1 - SJ) * mix(30, 215, curl) * Math.PI / 180 / MAXA;
      const S = []; for (let s = 0; s < sTip; s += 0.0075) S.push({ ...telaio(s), W: larg(s), s }); S.push({ ...telaio(sTip), W: larg(sTip), s: sTip });
      const dC = nastro(S, 0, 1); corpo.setAttribute('d', dC); cp.setAttribute('d', dC);
      cob.setAttribute('d', nastro(S, 0.3, 1)); tur.setAttribute('d', nastro(S.filter((q) => q.s > 0.12), 0.76, 1));
      strisce.forEach(({ f, e }) => { const q = S.filter((x) => x.s > 0.03 && x.s < sTip - 0.03); e.setAttribute('d', 'M' + q.map(({ p, N, W }) => `${f2(p[0] + N[0] * W * f)},${f2(p[1] + N[1] * W * f)}`).join('L')); e.setAttribute('stroke-dashoffset', f2(-t * 55 * k)); });
      // pizzo di schiuma: perle nel cavo e lungo il dorso
      let pz = '';
      for (let s = 0.6; s < sTip - 0.02; s += 0.011) { const { p, N } = telaio(s), W = larg(s), rr = (4 + 6 * h1(s * 91)) * (0.8 + 0.2 * Math.sin(t * 3 + s * 40)); pz += `<circle cx="${f2(p[0] + N[0] * (W - 5 * k))}" cy="${f2(p[1] + N[1] * (W - 5 * k))}" r="${f2(rr * k)}"/>`; }
      for (let s = 0.08; s < 0.5; s += 0.012) { const { p, N } = telaio(s), rr = 4 + 9 * h1(s * 57); pz += `<circle cx="${f2(p[0] + N[0] * 7 * k)}" cy="${f2(p[1] + N[1] * 7 * k)}" r="${f2(rr * k)}"/>`; }
      pizzo.innerHTML = pz;
      // artigli: compaiono dietro la punta che avanza, si aprono e oscillano
      const acc = [];
      ART.forEach(({ s, z, c, ph }) => { if (s > sTip - 0.01) return; const comp = Math.min(1, (sTip - s) / 0.07); const prof = Math.exp(-Math.pow((s - 0.7) / 0.2, 2));
        const L = (40 + 175 * prof) * z * apre * comp; if (L < 2) return; const { p, T, N } = telaio(s);
        const ang = Math.atan2(-N[1] * 0.8 + T[1] * 0.6, -N[0] * 0.8 + T[0] * 0.6) + 0.12 * Math.sin(t * 2.1 + ph);
        artiglio(p[0], p[1], ang, L * k, L * 0.2 * k, c * (0.7 + 0.5 * apre), 1, acc); });
      art.innerHTML = acc.map((d) => `<path d="${d}"/>`).join('');
    }
    return { g, aggiorna };
  }
  const gPrinc = el('g', { id: 'onda-principale', filter: 'url(#xilo)' }, scena);
  const ondaP = creaOnda(gPrinc, 'onda', 31, 1);
  // barche con rematori
  const gBarche = el('g', { id: 'barche' }, scena);
  const barca = () => { const g = el('g', {}, gBarche);
    el('path', { d: 'M-190,0 Q0,24 190,-8 L168,14 Q0,40 -176,16 Z', fill: P.sabbia, stroke: P.inchiostro, 'stroke-width': 2.5 }, g);
    el('path', { d: 'M-172,8 Q0,30 176,0', stroke: P.sabbia2, 'stroke-width': 3, fill: 'none' }, g);
    for (let k = 0; k < 8; k++) { const x = -130 + k * 36; el('ellipse', { cx: x, cy: 2 - 6 * Math.sin(k), rx: 9, ry: 12, fill: P.indaco, stroke: P.inchiostro, 'stroke-width': 1.5 }, g); el('circle', { cx: x + 2, cy: -12, r: 5, fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 1.2 }, g); }
    return g; };
  const barche = [barca(), barca()];
  // mare vicino: tre fasce con orlo di schiuma a perle
  const gVic = el('g', { id: 'mare-vicino', filter: 'url(#xilo)' }, scena);
  const FASCE = [[905, P.turchese, 16], [960, P.cobalto, 20], [1015, P.indaco, 24]].map(([y, c, A], i) => ({ y, A, i, e: el('path', { fill: c, stroke: P.inchiostro, 'stroke-width': 2.5 }, gVic), perle: el('g', { fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 1.4 }, gVic) }));
  // onde in primo piano (stesso generatore, scalate)
  const gPP = el('g', { id: 'onde-primo-piano', filter: 'url(#xilo)' }, scena);
  const PP = [[1060, 1112, 0.33, 41, 0.4], [1520, 1130, 0.27, 53, 1.7], [260, 1135, 0.22, 67, 2.9]].map(([x, y, sc, seme, ph]) => {
    const wr = el('g', {}, gPP); return { x, y, sc, ph, wr, o: creaOnda(wr, 'pp' + seme, seme, sc) }; });
  const gSpr = el('g', { id: 'spruzzi', stroke: P.inchiostro, 'stroke-width': 1.3 }, scena);
  const SPR = Array.from({ length: 80 }, (_, i) => ({ s: 0.6 + rnd() * 0.36, v: 260 + rnd() * 420, vt: -80 + rnd() * 340, r: 2.5 + rnd() * 7, rit: rnd() * 0.5, col: rnd() < 0.72 ? P.avorio2 : (rnd() < 0.5 ? P.turchese : P.cobalto), e: null }));
  SPR.forEach((p) => { p.e = el('circle', { r: p.r, fill: p.col, opacity: 0 }, gSpr); });
  // cartigli e sigillo
  const gCart = el('g', { id: 'cartigli' }, svg);
  el('rect', { x: 78, y: 70, width: 96, height: 360, fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 3 }, gCart);
  el('rect', { x: 86, y: 78, width: 80, height: 344, fill: 'none', stroke: P.inchiostro, 'stroke-width': 1 }, gCart);
  const t1 = el('text', { x: 126, y: 104, 'font-family': 'EB Garamond', 'font-size': 44, fill: P.inchiostro, 'writing-mode': 'vertical-rl', 'letter-spacing': 8 }, gCart); t1.textContent = 'ONDA · XIX';
  el('rect', { x: 186, y: 70, width: 58, height: 230, fill: P.avorio2, stroke: P.inchiostro, 'stroke-width': 2 }, gCart);
  const t2 = el('text', { x: 215, y: 92, 'font-family': 'EB Garamond', 'font-style': 'italic', 'font-size': 24, fill: P.inchiostro, 'writing-mode': 'vertical-rl', 'letter-spacing': 3 }, gCart); t2.textContent = 'mare di levante';
  const sig = el('g', {}, gCart);
  el('rect', { x: 192, y: 316, width: 46, height: 46, fill: P.sabbia2 }, sig);
  el('rect', { x: 198, y: 322, width: 34, height: 34, fill: 'none', stroke: P.avorio2, 'stroke-width': 2 }, sig);
  const t3 = el('text', { x: 215, y: 346, 'text-anchor': 'middle', 'font-family': 'EB Garamond', 'font-size': 18, fill: P.avorio2 }, sig); t3.textContent = 'XIX';
  // carta: macchie d'inchiostro e fibre washi
  el('rect', { width: w, height: h, filter: 'url(#macchie)', style: 'mix-blend-mode:multiply' }, svg);
  el('rect', { id: 'carta', width: w, height: h, filter: 'url(#washi)', style: 'mix-blend-mode:multiply' }, svg);

  function aggiorna(t) {
    const sale = fase(t, 0, 1.8, 'power3.out');
    const curl = mix(0.1, 0.52, fase(t, 0.5, 3.5, 'sine.inOut')) + 0.48 * fase(t, 3.6, 4.7, 'power2.out') - 0.13 * fase(t, 5.2, 6.9, 'sine.inOut');
    const apre = 0.25 + 0.4 * fase(t, 0.8, 2.8, 'power2.out') + 0.35 * fase(t, 3.7, 4.6, 'back.out');
    bokR.setAttribute('height', f2(mix(120, 330, fase(t, 0, 1.4, 'power2.out'))));
    NUV.forEach(({ e, x, y, i }) => e.setAttribute('transform', `translate(${f2(x + 22 * Math.sin(t * 0.35 + i) - (1 - fase(t, 0.2 + i * 0.2, 1.4 + i * 0.2, 'power3.out')) * 260)},${y})`));
    gNuv.setAttribute('opacity', f2(fase(t, 0.1, 0.9)));
    gMonte.setAttribute('transform', `translate(0,${f2((1 - fase(t, 0.3, 1.6, 'power3.out')) * 160)})`);
    // mare lontano con seigaiha che scorre
    let d = `M0,${h}L0,795`; for (let s = 0; s <= 48; s++) { const x = s * w / 48; d += `L${f2(x)},${f2(795 + 6 * Math.sin(x * 0.01 + t * 0.8))}`; } lontano.setAttribute('d', d + `L${w},${h}Z`);
    document.getElementById('seigaiha').setAttribute('patternTransform', `translate(${f2(-t * 18)},0)`);
    // onda principale
    gPrinc.setAttribute('transform', `translate(${f2(-40 * (1 - sale))},${f2(420 * (1 - sale))})`);
    ondaP.aggiorna(curl, apre, t);
    // barche: una nel cavo, una sul pendio, beccheggio
    const bb = [[1235, 858, -6, 0], [430, 985, -16, 1.7]];
    barche.forEach((g, i) => { const [x, y, r, ph] = bb[i]; g.setAttribute('transform', `translate(${f2(x + 14 * Math.sin(t * 0.7 + ph))},${f2(y + 10 * Math.sin(t * 1.6 + ph) + (1 - fase(t, 0.6 + i * 0.3, 1.8 + i * 0.3, 'power3.out')) * 200)}) rotate(${f2(r + 4 * Math.sin(t * 1.6 + ph + 0.8))})`); });
    // mare vicino
    FASCE.forEach(({ y, A, i, e, perle }) => { let d = `M-10,${h + 10}`; let pr = ''; const yy = (x) => y + A * Math.sin(x * 0.0075 + t * (0.9 + i * 0.25) + i * 1.7) + (1 - fase(t, 0, 1.2, 'power3.out')) * 120;
      for (let s = 0; s <= 64; s++) { const x = -10 + s * (w + 20) / 64; d += `L${f2(x)},${f2(yy(x))}`; }
      for (let x = 8; x < w; x += 26) pr += `<circle cx="${x}" cy="${f2(yy(x) - 2)}" r="${f2(4 + 3 * h1(x + i * 7))}"/>`;
      e.setAttribute('d', d + `L${w + 10},${h + 10}Z`); perle.innerHTML = pr; });
    // onde in primo piano: si arricciano a turno
    PP.forEach(({ x, y, sc, ph, wr, o }) => { const c = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.1 + ph)) + 0.25 * fase(t, 3.8, 4.8, 'power2.out');
      wr.setAttribute('transform', `translate(${f2(x + 30 * Math.sin(t * 0.6 + ph))},${f2(y + (1 - fase(t, 0.3, 1.6, 'power3.out')) * 200)}) scale(${sc}) translate(80,-1120)`);
      o.aggiorna(c, 0.32 + 0.12 * Math.sin(t * 1.3 + ph), t + ph); });
    // spruzzi dalla cresta (hero)
    SPR.forEach((p) => { const u = t - (3.8 + p.rit); if (u <= 0 || u > 2.4) { p.e.setAttribute('opacity', 0); return; }
      const { p: o, T, N } = telaio(p.s); const x = o[0] - N[0] * p.v * u + T[0] * p.vt * u, y = o[1] - N[1] * p.v * u + T[1] * p.vt * u + 0.5 * 520 * u * u;
      p.e.setAttribute('cx', f2(x)); p.e.setAttribute('cy', f2(y + 420 * (1 - sale))); p.e.setAttribute('opacity', f2(Math.min(1, u * 8) * (1 - Math.pow(u / 2.4, 2)))); });
    gCart.setAttribute('opacity', f2(fase(t, 1.0, 1.6))); sig.setAttribute('transform', `translate(215,339) scale(${f2(mix(1.6, 1, fase(t, 1.8, 2.2, 'back.out')))}) translate(-215,-339)`); sig.setAttribute('opacity', f2(fase(t, 1.8, 1.9)));
    // camera: leggera spinta nell'hero
    const kc = fase(t, 0, D, 'sine.inOut') * 0.025 + 0.02 * Math.sin(Math.PI * fase(t, 3.6, 5.6, 'sine.inOut'));
    scena.setAttribute('transform', `translate(${f2(-w / 2 * kc)},${f2(-h * 0.45 * kc)}) scale(${(1 + kc).toFixed(4)})`);
  }
  return { aggiorna };
}
