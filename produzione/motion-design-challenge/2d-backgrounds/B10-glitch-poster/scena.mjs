// B10 · Glitch Poster (canvas 2D). Manifesto in stampa risograph: tre inchiostri (rosa fluo, blu, giallo) su strati
// separati, stampati in multiply su carta. Glitch editoriale: fuori registro degli strati, strisce orizzontali
// spostate, slit-scan verticale, retino di rumore; hero: il manifesto si frantuma in strisce verticali e si ricompone.
import { fase, mix } from './lib/monta2d.mjs';

const P = { carta: '#efe9dc', rosa: '#ff48b0', blu: '#0078bf', giallo: '#ffe800', inchiostro: '#1a1a1a' };
const h1 = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export default async function costruisci({ D, w, h, root }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; root.appendChild(cv);
  const ctx = cv.getContext('2d');
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const sRosa = mk(), sBlu = mk(), sGiallo = mk(), poster = mk(), tmp = mk();
  // ---- strati d'inchiostro (disegnati una volta: il manifesto è fisso, il glitch è nel montaggio)
  {
    const g = sGiallo.getContext('2d');
    g.fillStyle = P.giallo; g.beginPath(); g.arc(w * 0.66, h * 0.46, 330, 0, Math.PI * 2); g.fill();
    g.fillRect(90, 820, 520, 90);
    const r = sRosa.getContext('2d');
    r.fillStyle = P.rosa; r.font = '300px "Archivo Black"'; r.textBaseline = 'alphabetic';
    r.fillText('SEGNALE', 70, 420);
    r.font = '200px "Archivo Black"'; r.fillText('RUMORE', 640, 700);
    for (let i = 0; i < 26; i++) r.fillRect(90 + i * 22, 960, 12, 60);
    const b = sBlu.getContext('2d');
    b.fillStyle = P.blu; b.strokeStyle = P.blu;
    b.lineWidth = 3; for (let i = 0; i <= 12; i++) { b.beginPath(); b.moveTo(70 + i * 148, 60); b.lineTo(70 + i * 148, 110); b.stroke(); }
    b.font = '700 34px Inter'; b.fillText('N° 07 · STAMPA RISO · 3 INCHIOSTRI', 70, 160);
    b.font = '400 26px Inter';
    const righe = ['Il segnale arriva tagliato.', 'Ogni passaggio di colore', 'esce fuori registro di', 'qualche decimo di millimetro:', 'è lì che nasce il rumore.'];
    righe.forEach((t, i) => b.fillText(t, 1420, 690 + i * 38));
    b.font = '200px "Archivo Black"'; b.globalAlpha = 1; b.fillText('/07', 1420, 1040);
    b.lineWidth = 10; b.beginPath(); b.arc(w * 0.66, h * 0.46, 380, 0.3, 2.4); b.stroke();
  }
  const dctx = poster.getContext('2d');
  function componi(off) {
    // stampa: carta + tre inchiostri in multiply, ognuno con il suo fuori registro
    dctx.globalCompositeOperation = 'source-over'; dctx.fillStyle = P.carta; dctx.fillRect(0, 0, w, h);
    dctx.globalCompositeOperation = 'multiply';
    dctx.drawImage(sGiallo, off.g[0], off.g[1]);
    dctx.drawImage(sRosa, off.r[0], off.r[1]);
    dctx.drawImage(sBlu, off.b[0], off.b[1]);
    dctx.globalCompositeOperation = 'source-over';
  }
  const BATTITI = [0.55, 1.1, 1.45, 2.05, 2.5, 2.8, 3.15];
  function aggiorna(t) {
    let g = 0;
    for (const b of BATTITI) g = Math.max(g, Math.exp(-Math.pow((t - b) / 0.06, 2)));
    const hero = fase(t, 3.5, 3.75, 'expo.out') * (1 - fase(t, 4.3, 5.6, 'power3.inOut'));   // resta attivo finché tutte le strisce sono rientrate (fino a 5,375 s)
    g = Math.max(g, 0.6 * hero, 0.35 * Math.exp(-Math.pow((t - 6.3) / 0.05, 2)));
    const q = Math.floor(t * 60);                                              // il rumore cambia a 15 fps (stampa a scatti)
    const reg = 3 + 26 * g;
    const off = { g: [h1(q + 1) * reg - reg / 2, h1(q + 2) * reg - reg / 2], r: [h1(q + 3) * reg * 1.4 - reg * 0.7, h1(q + 4) * reg - reg / 2], b: [h1(q + 5) * reg - reg / 2, h1(q + 6) * reg * 0.6] };
    // ingresso: gli inchiostri arrivano uno alla volta (passaggi di stampa)
    const ki = [fase(t, -0.3, 0.15, 'expo.out'), fase(t, 0.0, 0.4, 'expo.out'), fase(t, 0.25, 0.65, 'expo.out')];
    off.g[0] += (1 - ki[0]) * -w; off.r[0] += (1 - ki[1]) * w; off.b[1] += (1 - ki[2]) * h;
    componi(off);
    ctx.fillStyle = P.carta; ctx.fillRect(0, 0, w, h);
    // strisce orizzontali spostate
    const nStr = 40;
    for (let i = 0; i < nStr; i++) {
      const y0 = Math.floor((i / nStr) * h), hh = Math.ceil(h / nStr);
      const sel = h1(i * 3.7 + q) < g * 0.6;
      const dx = sel ? (h1(i + q * 1.3) - 0.5) * 260 * g : 0;
      ctx.drawImage(poster, 0, y0, w, hh, dx, y0, w, hh);
    }
    // slit-scan: alcune colonne «colano» (copiano una riga verso il basso)
    if (g > 0.25) {
      const nc = Math.floor(30 * g);
      for (let k = 0; k < nc; k++) {
        const x = Math.floor(h1(k * 9.1 + q) * w), ww = 4 + Math.floor(h1(k + q) * 40), y = Math.floor(h1(k * 2.3 + q) * h * 0.7);
        ctx.drawImage(poster, x, y, ww, 2, x, y, ww, h - y);
      }
    }
    // hero: frantumazione in strisce verticali che scivolano e ritornano sfalsate
    if (hero > 0) {
      tmp.getContext('2d').drawImage(cv, 0, 0);
      ctx.fillStyle = P.carta; ctx.fillRect(0, 0, w, h);
      const nv = 24;
      for (let i = 0; i < nv; i++) {
        const x0 = (i / nv) * w, ww = w / nv;
        const rit = h1(i * 5.1) * 0.25;
        const k = fase(t, 3.5 + rit, 3.8 + rit, 'expo.out') * (1 - fase(t, 4.3 + rit * 1.5, 5.0 + rit * 1.5, 'back(1.4).out'));
        const dy = (i % 2 ? 1 : -1) * (120 + h1(i) * 380) * k;
        ctx.drawImage(tmp, x0, 0, ww, h, x0 + (h1(i + 2) - 0.5) * 40 * k, dy, ww, h);
      }
    }
    // retino di rumore e grana di carta
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(40,30,20,0.06)';
    for (let k = 0; k < 900; k++) { const x = h1(k * 1.7 + q * 0.37) * w, y = h1(k * 2.9 + q * 0.11) * h; ctx.fillRect(x, y, 2, 2); }
    ctx.globalCompositeOperation = 'source-over';
    if (g > 0.4) { ctx.fillStyle = `rgba(255,72,176,${0.12 * g})`; ctx.fillRect(0, (h1(q) * h) | 0, w, 6 + 30 * g); }
  }
  return { aggiorna };
}
