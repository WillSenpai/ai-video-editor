// Montaggio delle scene 2D (SVG o canvas) nel protocollo hf-seek di HyperFrames, senza renderer Three.js.
// La scena esporta costruisci({D, w, h, root, lib}) → {aggiorna(t)}: ogni stato è funzione del solo t.
// Niente requestAnimationFrame, timer o Math.random: usare casuale(seme).
export function monta({ chiave, durata, costruisci }) {
  window.__hf = window.__hf || {};
  window.__hf.buildReady = window.__hf.buildReady || {};
  let S = null, coda = Promise.resolve(), ultimo = null;
  const pronto = (async () => {
    await document.fonts.ready;
    S = await costruisci();
    S.aggiorna(0);
  })();
  window.__hf.buildReady[chiave] = pronto;
  const vai = (tg) => {
    const t = Math.min(Math.max(tg, 0), durata);
    coda = coda.then(() => pronto).then(() => { if (t === ultimo) return; ultimo = t; S.aggiorna(t); });
    return coda;
  };
  window.addEventListener('hf-seek', (e) => { const p = vai(e.detail.time); if (e.detail.waitUntil) e.detail.waitUntil(p); });
  vai(0);
  return pronto;
}

// ---- utilità di tempo e casualità (stesse curve dell'adapter GSAP della libreria)
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, u) => a + (b - a) * u;
export const casuale = (seme = 1) => { let s = seme >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const out = {
  linear: (t) => t, power1: (t) => 1 - (1 - t) ** 2, power2: (t) => 1 - (1 - t) ** 3, power3: (t) => 1 - (1 - t) ** 4, power4: (t) => 1 - (1 - t) ** 5,
  sine: (t) => Math.sin((t * Math.PI) / 2), expo: (t) => (t >= 1 ? 1 : (1 - 2 ** (-10 * t)) / (1 - 2 ** -10)), circ: (t) => Math.sqrt(1 - (t - 1) ** 2),
};
const backOut = (s) => (t) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
const elasticOut = (a = 1, p = 0.3) => (t) => (t <= 0 ? 0 : t >= 1 ? 1 : a * 2 ** (-10 * t) * Math.sin(((t - p / 4) * (2 * Math.PI)) / p) + 1);
export function curva(nome = 'linear') {
  const [base, tipo = 'out'] = nome.split('.');
  let f = base === 'back' ? backOut(1.70158) : base === 'elastic' ? elasticOut() : out[base] || out.linear;
  if (base === 'back' && /back\((\d+(\.\d+)?)\)/.test(nome)) f = backOut(+nome.match(/back\(([\d.]+)\)/)[1]);
  if (tipo === 'out' || base === 'linear') return f;
  if (tipo === 'in') return (t) => 1 - f(1 - t);
  return (t) => (t < 0.5 ? (1 - f(1 - 2 * t)) / 2 : (1 + f(2 * t - 1)) / 2);
}
export const fase = (t, t0, t1, c = 'linear') => curva(c)(limita((t - t0) / Math.max(1e-9, t1 - t0)));
export const NS = 'http://www.w3.org/2000/svg';
export function el(tag, attr = {}, padre) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (padre) padre.appendChild(e);
  return e;
}
