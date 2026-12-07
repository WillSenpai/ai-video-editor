// B11 · Generative Line Art (canvas 2D). 1.400 linee integrate in un campo di flusso che cambia nel tempo
// (rumore di valore liscio, deterministico), tracciate con un trim progressivo; due famiglie che si intrecciano.
// Hero: il campo si piega in un mandala a 16 settori (simmetria speculare), poi si torce in una spirale.
import { fase, mix, casuale } from './lib/monta2d.mjs';

const P = { fondo: '#0c1020', caldo: ['#ffcf7a', '#ff8a5c', '#ff5f8f'], freddo: ['#5fe0d0', '#5aa8ff', '#a98bff'] };

export default async function costruisci({ D, w, h, root }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; root.appendChild(cv);
  const ctx = cv.getContext('2d');
  const rnd = casuale(42);
  // rumore di valore 3D liscio (tabella di permutazione seminata)
  const perm = new Uint8Array(512), gv = new Float32Array(256);
  for (let i = 0; i < 256; i++) { perm[i] = i; gv[i] = rnd() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const sm = (x) => x * x * (3 - 2 * x);
  function rumore(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = sm(x - X), fy = sm(y - Y), fz = sm(z - Z);
    const v = (a, b, c) => gv[perm[(perm[(perm[(a & 255)] + b) & 255] + c) & 255]];
    const l = (a, b, k) => a + (b - a) * k;
    return l(l(l(v(X, Y, Z), v(X + 1, Y, Z), fx), l(v(X, Y + 1, Z), v(X + 1, Y + 1, Z), fx), fy),
             l(l(v(X, Y, Z + 1), v(X + 1, Y, Z + 1), fx), l(v(X, Y + 1, Z + 1), v(X + 1, Y + 1, Z + 1), fx), fy), fz);
  }
  const N = 1400, PASSI = 70, PASSO = 7;
  const L = Array.from({ length: N }, (_, i) => ({ x: rnd() * (w + 200) - 100, y: rnd() * (h + 200) - 100, fam: i % 2, col: (i % 2 ? P.freddo : P.caldo)[Math.floor(rnd() * 3)], rit: rnd() * 0.9, larg: 0.6 + rnd() * 1.4 }));
  const cx = w / 2, cy = h / 2, SETT = 16, SP = (Math.PI * 2) / SETT;
  const cuneo = document.createElement('canvas'); cuneo.width = w; cuneo.height = h; const cc = cuneo.getContext('2d');
  // piega nel settore fondamentale [0, SP/2] (specchio): è continua, quindi le linee non saltano
  function piega(x, y) {
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
    let a = Math.atan2(dy, dx); a = ((a % SP) + SP) % SP; if (a > SP / 2) a = SP - a;
    return [Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15];
  }
  function linee(g, t, piegate, alfa) {
    const z = t * 0.18;
    g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
    for (let li = 0; li < L.length; li++) {
      const l = L[li];
      if (piegate && li % 7) continue;                          // nel cuneo basta una linea su sette (16 × 2 copie)
      const traccia = fase(t, -0.6 + l.rit, 1.2 + l.rit, 'power2.inOut');
      const n = Math.max(2, Math.floor(PASSI * traccia));
      let x = l.x, y = l.y;
      g.beginPath();
      for (let s = 0; s < n; s++) {
        const ang = rumore(x * 0.0016, y * 0.0016, z + l.fam * 7.3) * Math.PI * 2.2 + (l.fam ? Math.PI * 0.5 : 0);
        const vort = Math.atan2(y - cy, x - cx) + Math.PI / 2;
        const ksv = 0.35 * fase(t, 1.4, 3.2, 'sine.inOut');
        x += Math.cos(mix(ang, vort, ksv)) * PASSO; y += Math.sin(mix(ang, vort, ksv)) * PASSO;
        const [px, py] = piegate ? piega(x, y) : [x, y];
        if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokeStyle = l.col; g.globalAlpha = alfa; g.lineWidth = l.larg;
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  function aggiorna(t) {
    ctx.fillStyle = P.fondo; ctx.fillRect(0, 0, w, h);
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1100);
    gr.addColorStop(0, 'rgba(40,50,90,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const mand = fase(t, 3.3, 4.3, 'power3.inOut');
    if (mand < 1) {
      ctx.save(); ctx.globalAlpha = 1 - mand;
      ctx.translate(cx, cy); ctx.rotate(0.5 * mand); ctx.scale(1 - 0.2 * mand, 1 - 0.2 * mand); ctx.translate(-cx, -cy);
      linee(ctx, t, false, 0.24 * (1 - mand)); ctx.restore();
    }
    if (mand > 0) {
      // il cuneo: linee piegate nel settore fondamentale, poi replicate 16 volte, ruotate e specchiate
      cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, w, h);
      cc.setTransform(1, 0, 0, 1, cx, cy);
      linee(cc, t, true, 0.42);
      const giro = 0.35 * t + 1.6 * fase(t, 5.0, 7.0, 'sine.inOut');
      const resp = 1 + 0.06 * Math.sin(Math.PI * fase(t, 4.3, 5.6, 'sine.inOut')) + 0.12 * fase(t, 5.0, 7.0, 'sine.inOut');
      ctx.save(); ctx.globalAlpha = mand; ctx.translate(cx, cy); ctx.rotate(giro - 0.6 * (1 - mand)); ctx.scale(resp * (0.6 + 0.4 * mand), resp * (0.6 + 0.4 * mand));
      for (let k = 0; k < SETT; k++) for (const sp of [1, -1]) {
        ctx.save(); ctx.rotate(k * SP); ctx.scale(1, sp);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2400, 0); ctx.lineTo(2400 * Math.cos(SP / 2), 2400 * Math.sin(SP / 2)); ctx.closePath(); ctx.clip();
        ctx.drawImage(cuneo, -cx, -cy);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  return { aggiorna };
}
