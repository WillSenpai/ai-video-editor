// C04 · Paper Cutout × Editorial Design (SVG). Doppia pagina di rivista fatta di carta ritagliata: capolettera «A» in
// tre strati, titolo in EB Garamond, colonne di testo che si scrivono, citazione con nastro adesivo, strisce strappate,
// dischi di carta impilati, numero di pagina. Hero: la pagina destra gira (scaleX attorno alla piega) e scopre la seconda doppia pagina.
import { el, fase, mix, casuale } from './lib/monta2d.mjs';

const P = { tavolo: '#2b3045', carta: '#f3ede2', inchiostro: '#1d2a44', vermiglio: '#e4572e', ocra: '#e0a43a', salvia: '#8fae9a', rosa: '#e9a6a1', nastro: '#f6e7a8' };

export default async function costruisci({ D, w, h, root }) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, root);
  const defs = el('defs', {}, svg);
  const fc = el('filter', { id: 'carta', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.85', numOctaves: '3', seed: '11', result: 'r' }, fc);
  const lu = el('feDiffuseLighting', { in: 'r', surfaceScale: '1.4', lightingColor: '#fff', result: 'l' }, fc); el('feDistantLight', { azimuth: '235', elevation: '58' }, lu);
  el('feComposite', { in: 'l', in2: 'SourceGraphic', operator: 'arithmetic', k1: '1.0', k2: '0', k3: '0.08', k4: '0', result: 'g' }, fc);
  el('feComposite', { in: 'g', in2: 'SourceAlpha', operator: 'in' }, fc);
  const fs = el('filter', { id: 'ombra', x: '-10%', y: '-10%', width: '130%', height: '130%' }, defs);
  el('feDropShadow', { dx: '6', dy: '9', stdDeviation: '7', 'flood-color': '#10131f', 'flood-opacity': '0.35' }, fs);
  const fb = el('filter', { id: 'strappo' }, defs);
  el('feTurbulence', { type: 'turbulence', baseFrequency: '0.05', numOctaves: '2', seed: '3', result: 't' }, fb);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 't', scale: '8', xChannelSelector: 'R', yChannelSelector: 'G' }, fb);
  el('rect', { width: w, height: h, fill: P.tavolo }, svg);
  const rnd = casuale(31);
  const PX = 160, PY = 90, PW = 800, PH = 900, GX = PX + PW;   // pagina sinistra; la destra parte dalla piega GX
  const libro = el('g', { filter: 'url(#ombra)' }, svg);
  const pagina = (x) => el('rect', { x, y: PY, width: PW, height: PH, fill: P.carta, filter: 'url(#carta)' }, libro);
  // ---- doppia pagina B (sotto): si vede quando la pagina destra di A gira
  const B = el('g', {}, libro);
  const bSx = el('g', {}, B), bDx = el('g', {}, B);
  pagina(PX).remove(); bSx.appendChild(el('rect', { x: PX, y: PY, width: PW, height: PH, fill: P.carta, filter: 'url(#carta)' }));
  bDx.appendChild(el('rect', { x: GX, y: PY, width: PW, height: PH, fill: P.carta, filter: 'url(#carta)' }));
  // contenuto B: grande collage di dischi e titolo
  const bTit = el('text', { x: GX + 60, y: PY + 170, 'font-family': 'EB Garamond', 'font-weight': 700, 'font-size': 112, fill: P.inchiostro }, bDx); bTit.textContent = 'Strati';
  const bSub = el('text', { x: GX + 64, y: PY + 230, 'font-family': 'JetBrains Mono', 'font-size': 22, fill: P.vermiglio, 'letter-spacing': 3 }, bDx); bSub.textContent = 'CAPITOLO 2 · LA CARTA';
  const bDischi = [P.vermiglio, P.ocra, P.salvia, P.rosa].map((c, i) => el('circle', { cx: PX + 400, cy: PY + 470, r: 300 - i * 62, fill: c, filter: 'url(#carta)' }, bSx));
  const bRighe = Array.from({ length: 12 }, (_, i) => el('rect', { x: GX + 64, y: PY + 300 + i * 34, height: 10, width: 0, rx: 5, fill: P.inchiostro, opacity: 0.75 }, bDx));
  // ---- doppia pagina A
  const aSx = el('g', {}, libro);
  aSx.appendChild(el('rect', { x: PX, y: PY, width: PW, height: PH, fill: P.carta, filter: 'url(#carta)' }));
  // capolettera A in tre strati di carta
  const capo = el('g', {}, aSx);
  const strati = [P.vermiglio, P.ocra, P.inchiostro].map((c, i) => {
    const t = el('text', { x: PX + 70, y: PY + 560, 'font-family': 'EB Garamond', 'font-weight': 700, 'font-size': 560, fill: c, filter: 'url(#ombra)' }, capo); t.textContent = 'A'; return t; });
  const tit = el('text', { x: PX + 430, y: PY + 190, 'font-family': 'EB Garamond', 'font-weight': 700, 'font-size': 84, fill: P.inchiostro }, aSx); tit.textContent = 'La forma';
  const tit2 = el('text', { x: PX + 430, y: PY + 270, 'font-family': 'EB Garamond', 'font-weight': 400, 'font-size': 84, 'font-style': 'italic', fill: P.vermiglio }, aSx); tit2.textContent = 'della carta';
  const colA = Array.from({ length: 14 }, (_, i) => el('rect', { x: PX + 430, y: PY + 330 + i * 30, height: 9, width: 0, rx: 4, fill: P.inchiostro, opacity: 0.7 }, aSx));
  const folio = el('text', { x: PX + 60, y: PY + PH - 40, 'font-family': 'JetBrains Mono', 'font-size': 20, fill: P.inchiostro }, aSx); folio.textContent = '24 — FORME';
  // pagina destra A (gira nell'hero): fronte con citazione, retro = pagina sinistra di B
  const giro = el('g', {}, libro);
  const fronte = el('g', {}, giro);
  fronte.appendChild(el('rect', { x: GX, y: PY, width: PW, height: PH, fill: P.carta, filter: 'url(#carta)' }));
  const strisce = [P.salvia, P.rosa, P.ocra].map((c, i) => el('rect', { x: GX - 40, y: PY + 120 + i * 130, width: 0, height: 86, fill: c, filter: 'url(#strappo)' }, fronte));
  const quoteG = el('g', {}, fronte);
  el('rect', { x: GX + 120, y: PY + 520, width: 560, height: 240, fill: '#fbf7ef', filter: 'url(#ombra)' }, quoteG);
  const q1 = el('text', { x: GX + 160, y: PY + 610, 'font-family': 'EB Garamond', 'font-size': 46, 'font-style': 'italic', fill: P.inchiostro }, quoteG); q1.textContent = '«Ogni taglio';
  const q2 = el('text', { x: GX + 160, y: PY + 670, 'font-family': 'EB Garamond', 'font-size': 46, 'font-style': 'italic', fill: P.inchiostro }, quoteG); q2.textContent = 'è una scelta.»';
  const nastro = el('rect', { x: -80, y: -22, width: 160, height: 44, fill: P.nastro, opacity: 0.85 }, quoteG);
  const dischi = [0, 1, 2, 3].map((i) => el('circle', { r: 70 - i * 12, fill: [P.vermiglio, P.carta, P.ocra, P.inchiostro][i], filter: 'url(#ombra)' }, fronte));
  const folio2 = el('text', { x: GX + PW - 130, y: PY + PH - 40, 'font-family': 'JetBrains Mono', 'font-size': 20, fill: P.inchiostro }, fronte); folio2.textContent = '25';
  const retro = el('rect', { x: GX, y: PY, width: PW, height: PH, fill: '#efe8dc', filter: 'url(#carta)', opacity: 0 }, giro);   // retro della pagina
  const ombraGiro = el('rect', { x: GX, y: PY, width: PW, height: PH, fill: '#10131f', opacity: 0 }, giro);
  // frecce di carta e coriandoli sul tavolo (fuori pagina)
  const coriandoli = Array.from({ length: 14 }, () => { const c = el('rect', { width: 22 + rnd() * 30, height: 10 + rnd() * 14, fill: [P.vermiglio, P.ocra, P.salvia, P.rosa][Math.floor(rnd() * 4)], filter: 'url(#ombra)' }, svg); return { c, x: rnd() < 0.5 ? rnd() * 140 : w - 150 + rnd() * 130, y: rnd() * h, r: rnd() * 360, v: (rnd() - 0.5) * 40 }; });

  function aggiorna(t) {
    // ingresso: il libro scivola sul tavolo e si posa
    const kl = fase(t, -0.5, 0.6, 'power3.out');
    libro.setAttribute('transform', `translate(0,${(1 - kl) * 260}) rotate(${(1 - kl) * -3},${w / 2},${h / 2})`);
    // capolettera: i tre strati si separano (parallasse di carta) e respirano
    strati.forEach((s, i) => { const k = fase(t, -0.4 + i * 0.15, 0.4 + i * 0.15, 'back(1.6).out'); const d = (2 - i) * 10 * k + (2 - i) * 3 * Math.sin(t * 1.3); s.setAttribute('transform', `translate(${d * 1.2},${-d})`); s.setAttribute('opacity', k); });
    tit.setAttribute('opacity', fase(t, -0.1, 0.4)); tit2.setAttribute('opacity', fase(t, 0.1, 0.6));
    colA.forEach((r, i) => r.setAttribute('width', (i % 5 === 4 ? 220 : 330) * fase(t, 0.5 + i * 0.07, 1.0 + i * 0.07, 'power2.out')));
    strisce.forEach((r, i) => r.setAttribute('width', 620 * fase(t, -0.3 + i * 0.18, 0.5 + i * 0.18, 'expo.out')));
    const kq = fase(t, 1.5, 2.1, 'back(1.4).out');
    quoteG.setAttribute('transform', `translate(${GX + 400},${PY + 640}) rotate(${-4 + 4 * (1 - kq)}) scale(${kq}) translate(${-(GX + 400)},${-(PY + 640)})`);
    nastro.setAttribute('transform', `translate(${GX + 400},${PY + 520}) rotate(${-8 + 20 * (1 - fase(t, 2.0, 2.4, 'back(2).out'))})`);
    dischi.forEach((c, i) => { const k = fase(t, 2.2 + i * 0.1, 2.7 + i * 0.1, 'back(1.8).out'); c.setAttribute('cx', GX + 640 + i * 6); c.setAttribute('cy', PY + 300 - i * 8 - (1 - k) * 60); c.setAttribute('r', Math.max(0.1, (70 - i * 12) * k)); });
    // hero: la pagina destra gira attorno alla piega (scaleX = cos θ); a metà giro il retro mostra B sinistra
    const kg = fase(t, 3.45, 4.75, 'power2.inOut');
    const cos = Math.cos(Math.PI * kg);
    const sx = Math.max(Math.abs(cos), 0.0005) * Math.sign(cos || 1);
    giro.setAttribute('transform', `translate(${GX},0) scale(${sx},1) translate(${-GX},0)`);
    fronte.setAttribute('opacity', cos >= 0 ? 1 : 0);
    ombraGiro.setAttribute('opacity', cos >= 0 ? 0.35 * Math.sin(Math.PI * kg) : 0);   // ombra solo sul fronte che si inclina
    aSx.setAttribute('opacity', kg < 1 ? 1 : 0);              // la vecchia pagina resta finché il retro non la copre del tutto
    retro.setAttribute('opacity', cos < 0 ? 1 - fase(t, 4.78, 5.1, 'sine.inOut') : 0);   // poi il retro sfuma e scopre la nuova pagina
    bSx.setAttribute('opacity', 1);
    // contenuto di B: i dischi crescono, il testo si scrive
    bDischi.forEach((c, i) => c.setAttribute('r', Math.max(0.1, (300 - i * 62) * fase(t, 4.85 + i * 0.12, 5.6 + i * 0.12, 'back(1.4).out'))));
    bRighe.forEach((r, i) => r.setAttribute('width', (i % 4 === 3 ? 260 : 600) * fase(t, 4.4 + i * 0.06, 4.9 + i * 0.06, 'power2.out')));
    coriandoli.forEach((c) => c.c.setAttribute('transform', `translate(${c.x},${c.y + 10 * Math.sin(t + c.r)}) rotate(${c.r + c.v * t})`));
  }
  return { aggiorna };
}
