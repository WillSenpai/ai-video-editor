// C13 · Risograph × Experimental Typography (canvas 2D). Tipografia che si deforma stampata in risograph: ogni lettera è
// un passaggio d'inchiostro (rosa fluo, blu, giallo, verde) in multiply su carta, con leggero fuori registro e grana.
// Principale: «RITMO» gigante, lettere che si stirano a onda. Secondari: testo su cerchio rotante, fascia ripetuta in
// contorno, reticolo di piccole «a» che ondeggia, macchie a retino, crocini, numeri. Hero: le lettere si stirano in barre
// verticali e sotto lo stiramento diventano «FORMA», poi si ricompongono.
import { fase, mix, casuale } from './lib/monta2d.mjs';

const P = { carta: '#f1ece1', rosa: '#ff48b0', blu: '#0078bf', giallo: '#ffe800', verde: '#00a95c', nero: '#222222' };
const INK = [P.rosa, P.blu, P.giallo, P.verde, P.rosa];

export default async function costruisci({ D, w, h, root }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; root.appendChild(cv);
  const ctx = cv.getContext('2d');
  const strato = document.createElement('canvas'); strato.width = w; strato.height = h; const sx = strato.getContext('2d');
  const rnd = casuale(17);
  const h1 = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // retino di macchie (precalcolato su strato separato per ogni inchiostro)
  function retino(c, cx, cy, R, col, passo = 14) {
    c.fillStyle = col;
    for (let y = cy - R; y < cy + R; y += passo) for (let x = cx - R; x < cx + R; x += passo) {
      const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue;
      const r = (1 - d) * passo * 0.55; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  }
  function stampa(disegna, col, dx, dy, alfa = 1) {   // un passaggio d'inchiostro: disegna sul suo strato e lo stampa in multiply, fuori registro
    sx.clearRect(0, 0, w, h); sx.save(); sx.fillStyle = col; sx.strokeStyle = col; disegna(sx); sx.restore();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alfa; ctx.drawImage(strato, dx, dy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const lettere = (s) => [...s];
  const A = lettere('RITMO'), B = lettere('FORMA');

  function aggiorna(t) {
    ctx.fillStyle = P.carta; ctx.fillRect(0, 0, w, h);
    const q = Math.floor(t * 60), reg = (k) => [(h1(k + 1) - 0.5) * 6 + 2 * Math.sin(t * 1.3 + k), (h1(k + 2) - 0.5) * 6];
    // macchie a retino che respirano (giallo e blu)
    stampa((c) => retino(c, 1500 + 40 * Math.sin(t * 0.6), 300, 300 + 30 * Math.sin(t), P.giallo), P.giallo, ...reg(1));
    stampa((c) => retino(c, 380, 820 + 30 * Math.cos(t * 0.7), 260, P.blu, 16), P.blu, ...reg(2));
    // reticolo di piccole «a» che ondeggia (verde)
    stampa((c) => { c.font = '700 34px Inter'; c.textAlign = 'center';
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = 1240 + i * 70, y = 640 + j * 56; const s = 0.6 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.5 - j * 0.35));
        c.save(); c.translate(x, y); c.scale(s, s * (1 + 0.6 * Math.sin(t * 2 + i))); c.globalAlpha = fase(t, 0.3 + (i + j) * 0.03, 0.7 + (i + j) * 0.03); c.fillText('a', 0, 0); c.restore(); } }, P.verde, ...reg(3));
    // fascia con la parola ripetuta in contorno (blu)
    stampa((c) => { c.font = '160px "Archivo Black"'; c.lineWidth = 3; c.strokeStyle = P.blu; const W = c.measureText('RITMO ').width; const off = (t * 140) % W;
      for (let k = -1; k * W < w + W; k++) c.strokeText('RITMO ', -off + k * W, 1040); }, P.blu, ...reg(4));
    // testo su cerchio rotante (rosa)
    stampa((c) => { c.font = '700 30px "JetBrains Mono"'; c.textAlign = 'center'; const s = 'STAMPA · RISO · TRE PASSAGGI · ';
      c.save(); c.translate(1640, 300); c.rotate(t * 0.5); for (let i = 0; i < s.length; i++) { c.save(); c.rotate((i / s.length) * Math.PI * 2); c.fillText(s[i], 0, -200); c.restore(); } c.restore(); }, P.rosa, ...reg(5));
    // parola principale: ogni lettera un inchiostro; stiramento a onda, poi barre e cambio di parola
    const bar = fase(t, 3.4, 3.95, 'power3.in') * (1 - fase(t, 4.35, 5.1, 'back.out'));
    const kc = fase(t, 4.0, 4.3, 'sine.inOut');            // il cambio avviene in dissolvenza mentre le lettere sono barre
    const larg = 300, x0 = 140, y0 = 640;
    for (const [parola, alfa] of [[A, 1 - kc], [B, kc]]) { if (alfa <= 0.001) continue; parola.forEach((ch, i) => {
      const ki = fase(t, -0.4 + i * 0.12, 0.3 + i * 0.12, 'back.out');
      const onda = 1 + 0.28 * Math.sin(t * 2.2 - i * 0.9) * fase(t, 1.0, 1.6);
      const sy = Math.max(0.02, ki) * onda * (1 + 2.6 * bar), sxx = 1 - 0.78 * bar;
      stampa((c) => { c.font = '420px "Archivo Black"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        c.save(); c.translate(x0 + i * larg + larg / 2, y0); c.scale(sxx, sy); c.rotate(-0.04 * Math.sin(t + i) * (1 - bar)); c.fillText(ch, 0, 0); c.restore(); }, INK[i], ...reg(10 + i), alfa);
    }); }
    // crocini di registro e numeri
    ctx.strokeStyle = P.nero; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
    for (const [x, y] of [[50, 50], [w - 50, 50], [50, h - 50], [w - 50, h - 50]]) { ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x + 16, y); ctx.moveTo(x, y - 16); ctx.lineTo(x, y + 16); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke(); }
    ctx.font = '18px "JetBrains Mono"'; ctx.fillStyle = P.nero; ctx.fillText(`N.13 — ${(t * 60).toFixed(0).padStart(3, '0')}/420`, 80, 120); ctx.globalAlpha = 1;
    // grana di carta
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(60,45,30,0.07)';
    for (let k = 0; k < 1200; k++) ctx.fillRect(h1(k * 1.7 + q * 0.31) * w, h1(k * 2.9 + q * 0.13) * h, 2, 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  return { aggiorna };
}
