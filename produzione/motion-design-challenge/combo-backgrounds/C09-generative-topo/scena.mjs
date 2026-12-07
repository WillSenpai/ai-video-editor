// C09 · Generative Art × Topographic Design (canvas 2D). Carta topografica generativa vista dall'alto: isolinee calcolate
// a ogni fotogramma con marching squares su un campo di rumore che evolve. Secondari: fiume di particelle che scende il
// pendio, sentiero tratteggiato con escursionista, quote delle cime, rosa dei venti, reticolo delle coordinate, legenda.
// Hero: una nuova vetta sorge (campanatura che cresce), le curve si increspano ad anelli e il fiume devia.
import { fase, mix, casuale } from './lib/monta2d.mjs';

const P = { fondo: '#0f1b2d', linea: '#e8c98a', maestra: '#ffe7b0', fiume: '#4fd1ff', sentiero: '#ff5d8f', reticolo: '#2a3d5c', testo: '#cdd9ee' };

export default async function costruisci({ D, w, h, root }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; root.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rnd = casuale(9);
  // rumore di valore 3D liscio
  const perm = new Uint8Array(512), gv = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; gv[i] = rnd() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const sm = (x) => x * x * (3 - 2 * x), l = (a, b, k) => a + (b - a) * k;
  function rum(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z);
    const v = (a, b, c) => gv[perm[(perm[(perm[a & 255] + b) & 255] + c) & 255]];
    return l(l(l(v(X, Y, Z), v(X + 1, Y, Z), fx), l(v(X, Y + 1, Z), v(X + 1, Y + 1, Z), fx), fy), l(l(v(X, Y, Z + 1), v(X + 1, Y, Z + 1), fx), l(v(X, Y + 1, Z + 1), v(X + 1, Y + 1, Z + 1), fx), fy), fz);
  }
  const CELL = 12, NX = Math.ceil(w / CELL) + 1, NY = Math.ceil(h / CELL) + 1;
  const H = new Float32Array(NX * NY);
  const vetta = { x: 1240, y: 430 };
  function campo(t) {
    const z = t * 0.06, cresc = fase(t, 3.4, 4.6, 'power3.out'), onda = fase(t, 3.6, 6.0, 'linear');
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = i * CELL, y = j * CELL;
      let v = rum(x * 0.0025, y * 0.0025, z) * 0.75 + rum(x * 0.006, y * 0.006, z * 1.6 + 3) * 0.25;
      v += 0.55 * Math.exp(-((x - 620) ** 2 + (y - 620) ** 2) / 90000);          // massiccio esistente
      const d = Math.hypot(x - vetta.x, y - vetta.y);
      v += 0.9 * cresc * Math.exp(-(d * d) / 52000);                              // nuova vetta (hero)
      v += 0.06 * Math.sin(d * 0.045 - onda * 22) * Math.exp(-d / 420) * Math.sin(Math.PI * onda);   // increspatura ad anelli
      H[j * NX + i] = v;
    }
  }
  const LIV = 30, L0 = -0.7, L1 = 1.25;
  function isolinee(rivela, cx, cy) {
    const seg = Array.from({ length: LIV }, () => []);
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = H[j * NX + i], b = H[j * NX + i + 1], c = H[(j + 1) * NX + i + 1], d = H[(j + 1) * NX + i];
      const mn = Math.min(a, b, c, d), mx = Math.max(a, b, c, d);
      const x = i * CELL, y = j * CELL;
      if (Math.hypot(x - cx, y - cy) > rivela) continue;
      for (let k = 0; k < LIV; k++) {
        const L = L0 + (k / (LIV - 1)) * (L1 - L0);
        if (L < mn || L > mx) continue;
        const p = [];
        const e = (v1, v2, x1, y1, x2, y2) => { const u = (L - v1) / (v2 - v1); p.push(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u); };
        if ((a < L) !== (b < L)) e(a, b, x, y, x + CELL, y);
        if ((b < L) !== (c < L)) e(b, c, x + CELL, y, x + CELL, y + CELL);
        if ((c < L) !== (d < L)) e(c, d, x + CELL, y + CELL, x, y + CELL);
        if ((d < L) !== (a < L)) e(d, a, x, y + CELL, x, y);
        if (p.length >= 4) seg[k].push(p[0], p[1], p[2], p[3]);
        if (p.length === 8) seg[k].push(p[4], p[5], p[6], p[7]);
      }
    }
    return seg;
  }
  // tinta ipsometrica: la griglia delle quote su un canvas piccolo, poi ingrandita con interpolazione (morbida)
  const tinta = document.createElement('canvas'); tinta.width = NX; tinta.height = NY; const tg = tinta.getContext('2d'); const img = tg.createImageData(NX, NY);
  const rampa = [[0, [15, 27, 45]], [0.35, [24, 74, 92]], [0.6, [46, 128, 118]], [0.8, [180, 160, 104]], [1, [236, 214, 160]]];
  const colQ = (v) => { const u = Math.min(1, Math.max(0, (v - L0) / (L1 - L0))); for (let k = 1; k < rampa.length; k++) if (u <= rampa[k][0]) { const [a, ca] = rampa[k - 1], [b, cb] = rampa[k], f = (u - a) / (b - a); return ca.map((c, i) => c + (cb[i] - c) * f); } return rampa[4][1]; };
  const altezza = (x, y) => { const i = Math.min(NX - 2, Math.max(0, Math.floor(x / CELL))), j = Math.min(NY - 2, Math.max(0, Math.floor(y / CELL))); return H[j * NX + i]; };
  // fiume: particelle che scendono il gradiente da sorgenti fisse (integrazione dall'inizio di ogni vita: deterministica)
  const sorgenti = Array.from({ length: 260 }, () => ({ x: 500 + rnd() * 260, y: 480 + rnd() * 260, nasce: rnd() * 7, vita: 1.6 + rnd() * 1.4 }));
  const sentiero = []; for (let k = 0; k <= 200; k++) { const s = k / 200; sentiero.push([160 + s * 1500 + 60 * Math.sin(s * 9), 900 - s * 560 + 80 * Math.sin(s * 5.3 + 1)]); }

  function aggiorna(t) {
    campo(t);
    ctx.fillStyle = P.fondo; ctx.fillRect(0, 0, w, h);
    // reticolo delle coordinate
    ctx.strokeStyle = P.reticolo; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= w; x += 160) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } for (let y = 0; y <= h; y += 160) { ctx.moveTo(0, y); ctx.lineTo(w, y); } ctx.stroke();
    ctx.fillStyle = P.testo; ctx.font = '13px "JetBrains Mono"';
    for (let x = 160; x < w; x += 320) ctx.fillText(`${(45 + x / 3200).toFixed(3)}°N`, x + 6, 22);
    for (let k = 0; k < NX * NY; k++) { const c = colQ(H[k]); img.data[k * 4] = c[0]; img.data[k * 4 + 1] = c[1]; img.data[k * 4 + 2] = c[2]; img.data[k * 4 + 3] = 255; }
    tg.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.6 * fase(t, -0.2, 1.4, 'power2.out'); ctx.drawImage(tinta, 0, 0, NX * CELL, NY * CELL); ctx.globalAlpha = 1;
    // isolinee: si rivelano dal massiccio, curve maestre più spesse e chiare
    const riv = mix(260, 2400, fase(t, -0.3, 1.6, 'power2.out'));
    const seg = isolinee(riv, 620, 620);
    seg.forEach((s, k) => {
      const maestra = k % 5 === 0;
      ctx.strokeStyle = maestra ? P.maestra : P.linea; ctx.globalAlpha = maestra ? 0.95 : 0.55; ctx.lineWidth = maestra ? 2.2 : 1.1;
      ctx.beginPath(); for (let i = 0; i < s.length; i += 4) { ctx.moveTo(s[i], s[i + 1]); ctx.lineTo(s[i + 2], s[i + 3]); } ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // fiume
    ctx.fillStyle = P.fiume;
    for (const p of sorgenti) {
      let eta = (t - p.nasce) % p.vita; if (t < p.nasce) eta = t - p.nasce + p.vita * Math.ceil((p.nasce - t) / p.vita); if (eta < 0) continue;
      let x = p.x, y = p.y; const passi = Math.floor(eta * 40);
      for (let s = 0; s < passi; s++) { const gx = altezza(x + 6, y) - altezza(x - 6, y), gy = altezza(x, y + 6) - altezza(x, y - 6); const n = Math.hypot(gx, gy) + 1e-4; x -= (gx / n) * 3.2; y -= (gy / n) * 3.2 + 0.4; }
      ctx.globalAlpha = Math.min(1, eta * 3) * Math.min(1, (p.vita - eta) * 3) * fase(t, 0.6, 1.2);
      ctx.beginPath(); ctx.arc(x, y, 3.0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // sentiero tratteggiato che si disegna + escursionista
    const ks = fase(t, 0.8, 5.8, 'sine.inOut'), n = Math.floor(ks * 200);
    ctx.strokeStyle = P.sentiero; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); for (let k = 0; k <= n; k++) { const [x, y] = sentiero[k]; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
    const [ex, ey] = sentiero[Math.max(0, n)];
    ctx.fillStyle = P.sentiero; ctx.beginPath(); ctx.arc(ex, ey, 9 + 2 * Math.sin(t * 6), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.sentiero; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.arc(ex, ey, 18 + 10 * ((t * 1.5) % 1), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    // quote delle cime
    const cresc = fase(t, 3.4, 4.6, 'power3.out');
    ctx.fillStyle = P.maestra; ctx.font = '700 18px "JetBrains Mono"';
    ctx.globalAlpha = fase(t, 1.0, 1.4); ctx.fillText('▲ 2.418', 640, 600);
    ctx.globalAlpha = fase(t, 4.3, 4.7); ctx.fillText(`▲ ${(1200 + 1600 * cresc).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`, vetta.x + 16, vetta.y - 10); ctx.globalAlpha = 1;
    // rosa dei venti
    ctx.save(); ctx.translate(1740, 880); ctx.rotate(-0.2 + 0.08 * Math.sin(t * 0.7) + 0.6 * Math.sin(Math.PI * fase(t, 3.5, 4.6)) * 0.3);
    ctx.globalAlpha = fase(t, 0.4, 0.9); ctx.strokeStyle = P.testo; ctx.fillStyle = P.testo; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.closePath(); k === 3 ? ctx.fill() : ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = fase(t, 0.6, 1.0); ctx.fillStyle = P.testo; ctx.font = '700 18px "JetBrains Mono"'; ctx.fillText('N', 1734, 780); ctx.globalAlpha = 1;
    // legenda
    ctx.globalAlpha = fase(t, 0.9, 1.4); ctx.fillStyle = 'rgba(15,27,45,0.85)'; ctx.fillRect(60, 60, 360, 150); ctx.strokeStyle = P.testo; ctx.strokeRect(60, 60, 360, 150);
    ctx.fillStyle = P.testo; ctx.font = '700 20px "JetBrains Mono"'; ctx.fillText('FOGLIO 07 · VAL GENERATIVA', 80, 95);
    ctx.font = '14px "JetBrains Mono"'; ctx.fillStyle = P.linea; ctx.fillText('— isoipse  20 m', 80, 130); ctx.fillStyle = P.fiume; ctx.fillText('· · torrente', 80, 158); ctx.fillStyle = P.sentiero; ctx.fillText('- - sentiero 07', 80, 186);
    ctx.globalAlpha = 1;
  }
  return { aggiorna };
}
