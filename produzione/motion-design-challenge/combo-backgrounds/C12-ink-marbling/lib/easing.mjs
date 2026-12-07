// Curve di easing condivise da Remotion e HyperFrames: stessa matematica in entrambi i motori.
// Nomi in stile GSAP (power1..4, sine, expo, circ, back, bounce) + cubic-bezier(x1,y1,x2,y2) + spring(smorzamento).
// Ogni funzione va da [0,1] a valori con f(0)=0 e f(1)=1 (back e spring possono superare 1 nel mezzo).

const clamp01 = (t) => Math.min(1, Math.max(0, t));

const out = {
  linear: (t) => t,
  power1: (t) => 1 - (1 - t) ** 2,
  power2: (t) => 1 - (1 - t) ** 3,
  power3: (t) => 1 - (1 - t) ** 4,
  power4: (t) => 1 - (1 - t) ** 5,
  sine: (t) => Math.sin((t * Math.PI) / 2),
  // normalizzata: 1 - 2^-10t vale 0,999 a t = 1 e poi salta a 1 (come in GSAP); divisa per (1 - 2^-10) è continua
  // e tocca esattamente 0 e 1. Senza, a un keyframe con expo.in HyperFrames si spostava già dello 0,05% al seek esatto
  // (trovato con viaggio-camera-scene-impilate--rapido, 27/11/2026).
  expo: (t) => (t >= 1 ? 1 : (1 - 2 ** (-10 * t)) / (1 - 2 ** -10)),
  circ: (t) => Math.sqrt(1 - (t - 1) ** 2),
  bounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
const backOut = (s) => (t) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;

// Dalla curva «out» ricava «in» e «inOut» per simmetria.
const toIn = (f) => (t) => 1 - f(1 - t);
const toInOut = (f) => (t) => (t < 0.5 ? (1 - f(1 - 2 * t)) / 2 : (1 + f(2 * t - 1)) / 2);

function cubicBezier(x1, y1, x2, y2) {
  const bx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const by = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 40; i++) { // bisezione: deterministica e sufficiente a 1e-12
      t = (lo + hi) / 2;
      if (bx(t) < x) lo = t; else hi = t;
    }
    return by(t);
  };
}

// Molla normalizzata: rapporto di smorzamento z (1 = nessun rimbalzo, 0.7-0.85 «premium»).
// La pulsazione è scelta perché il moto sia esaurito (errore < 0,1%) a t = 1.
function spring(z) {
  if (z >= 1) { const w = 9.2; return (t) => (t >= 1 ? 1 : 1 - (1 + w * t) * Math.exp(-w * t)); }
  const w = 6.9 / z, wd = w * Math.sqrt(1 - z * z);
  return (t) => (t >= 1 ? 1 : 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t)));
}

// Easing sconsigliati dalla dottrina HyperFrames (motion-doctrine): ammessi ma segnalati dal validatore.
export const SCONSIGLIATI = ['bounce.out', 'bounce.in', 'bounce.inOut'];

export const NOMI = ['linear', 'none', ...['power1', 'power2', 'power3', 'power4', 'sine', 'expo', 'circ', 'back', 'bounce']
  .flatMap((n) => [`${n}.in`, `${n}.out`, `${n}.inOut`])];

/** Restituisce la funzione di easing per un nome; lancia un errore se il nome non è valido. */
export function easing(nome) {
  if (typeof nome === 'function') return nome;
  const s = String(nome ?? 'linear').trim();
  if (s === 'linear' || s === 'none') return out.linear;
  let m = s.match(/^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/);
  if (m) return cubicBezier(...m.slice(1).map(Number));
  m = s.match(/^spring\(\s*([\d.]+)\s*\)$/);
  if (m) return spring(Number(m[1]));
  m = s.match(/^(power[1-4]|sine|expo|circ|back|bounce)\.(in|out|inOut)(?:\(\s*([\d.]+)\s*\))?$/);
  if (!m) throw new Error(`Easing sconosciuto: "${s}"`);
  const base = m[1] === 'back' ? backOut(m[3] ? Number(m[3]) : 1.70158) : out[m[1]];
  const f = m[2] === 'out' ? base : m[2] === 'in' ? toIn(base) : toInOut(base);
  return (t) => f(clamp01(t));
}

export function easingValido(nome) {
  try { easing(nome); return true; } catch { return false; }
}
