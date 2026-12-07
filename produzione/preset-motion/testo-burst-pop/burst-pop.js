// Preset «testo-burst-pop»: raggi che esplodono attorno a una parola (enfasi) e ricadono.
// Traduzione del trucco n. 4 di «5 Motion Graphic Tricks You'll Use Every Day!» (7 Minute AE Tutorials): il preset «Burst Pop».
// Parametri del preset originale mantenuti:
//   Burst Particles (quanti raggi) · Burst Color · Burst Length (lunghezza) · Burst Inner Radius / Outer Radius · Stroke Width
//   Burst Distribute (angolo coperto, predefinito 360°) · Random Burst Distribute (disordine) · Burst Gravity (predefinita 80) · Burst Twist
//   Burst Easing: quattro curve, predefinita quartica
//   «Burst Animate»: la durata si regola spostando il keyframe; qui è `durata`
// Disegno su canvas 2D, funzione del solo tempo: ricerca avanti e indietro identica, seme fisso.

const cl = n => Math.min(1, Math.max(0, n));
export const CURVE = {
  quartica: x => 1 - (1 - cl(x)) ** 4,          // predefinita nel preset originale
  cubica: x => 1 - (1 - cl(x)) ** 3,
  quadratica: x => 1 - (1 - cl(x)) ** 2,
  esponenziale: x => (x >= 1 ? 1 : 1 - 2 ** (-10 * cl(x))),
};

export function creaBurst(canvas, opzioni = {}) {
  const o = {
    particelle: 14, colore: '#ffd166', lunghezza: 0.5, raggioInterno: 130, raggioEsterno: 225, spessore: 5,
    distribuzione: 360, casuale: 0.25, gravita: 80, torsione: 0, curva: 'quartica', durata: 0.7, seme: 20260519, ...opzioni,
  };
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
  // Valori casuali fissi per raggio: angolo e lunghezza leggermente diversi, sempre gli stessi.
  let s = o.seme; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const raggi = Array.from({length: Math.max(1, Math.round(o.particelle))}, () => ({ja: rnd() - 0.5, jl: rnd(), jr: rnd() - 0.5}));
  const ease = CURVE[o.curva] || CURVE.quartica;

  /** t = secondi dall'inizio dell'esplosione. */
  function draw(t) {
    g.clearRect(0, 0, W, H);
    const p = cl(t / o.durata);
    if (t < 0 || p >= 1) return;
    const n = raggi.length, span = (o.distribuzione / 360) * Math.PI * 2;
    const ritardoCoda = (1 - cl(o.lunghezza)) * 0.7;                   // lunghezza piccola = la coda parte presto
    const alpha = 1 - cl((p - 0.7) / 0.3);                              // dissolvenza finale
    g.lineCap = 'round'; g.strokeStyle = o.colore; g.lineWidth = o.spessore; g.globalAlpha = alpha;
    const caduta = o.gravita * p * p;                                   // Burst Gravity: cade verso il basso
    raggi.forEach((r, i) => {
      const a = -Math.PI / 2 + (i / n) * span + r.ja * (span / n) * o.casuale * 2 + (o.torsione * Math.PI / 180) * p;
      const lungo = 1 - o.casuale * 0.45 * r.jl;                         // un po' di variazione di lunghezza
      const interno = o.raggioInterno + r.jr * o.casuale * 20, esterno = interno + (o.raggioEsterno - o.raggioInterno) * lungo;
      const testa = interno + (esterno - interno) * ease(p);
      const coda = interno + (esterno - interno) * ease(cl((p - ritardoCoda) / (1 - ritardoCoda)));
      const dx = Math.cos(a), dy = Math.sin(a);
      g.beginPath();
      g.moveTo(cx + dx * coda, cy + dy * coda + caduta);
      g.lineTo(cx + dx * testa, cy + dy * testa + caduta);
      g.stroke();
    });
    g.globalAlpha = 1;
  }
  return {draw, durata: o.durata};
}
