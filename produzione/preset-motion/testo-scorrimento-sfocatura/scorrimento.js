// Preset «testo-scorrimento-sfocatura»: due blocchi (testo o schermate) scorrono uno dentro l'altro con sfocatura direzionale.
// Traduzione di «4 After Effects Transitions You NEED» (7 Minute AE Tutorials): un livello di regolazione con Offset e Fast Box Blur.
//   Offset: sposta il contenuto di una larghezza (orizzontale) o di un'altezza (verticale) → A esce, B entra, adiacenti come in un wrap
//   Fast Box Blur: raggio 0 → 100 → 0 con la dimensione «Horizontal» o «Vertical» → sfocatura nella sola direzione del moto (SVG feGaussianBlur)
//   Easy Ease con la stessa influenza in ingresso e in uscita, almeno 70% (fino a 100%): cubic-bezier(inf, 0, 1 − inf, 1)
//   20 fotogrammi a 30 fps ≈ 0,667 s
//   Quattro direzioni cambiando solo il secondo keyframe dell'Offset: −larghezza (sinistra), +larghezza (destra), +altezza (giù), −altezza (su)
// Tutto è funzione del solo tempo: l'animazione è un tween GSAP in una timeline in pausa.

export const DIREZIONI = {sinistra: [-1, 0], destra: [1, 0], su: [0, -1], giu: [0, 1]};

/** Easy ease come il grafico della velocità di After Effects: maniglie (inf, 0) e (1 − inf, 1). */
export function easyEase(inf = 0.8) {
  const a = inf, c = 1 - inf;
  const X = u => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * c + u * u * u;
  const Y = u => 3 * (1 - u) * u * u + u * u * u;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, u = x;
    for (let i = 0; i < 40; i++) { const v = X(u); if (Math.abs(v - x) < 1e-7) break; v < x ? lo = u : hi = u; u = (lo + hi) / 2; }
    return Y(u);
  };
}

let uid = 0;
// Filtro SVG con una sola deviazione per asse: «0 0» = nessuna sfocatura, «s 0» = orizzontale, «0 s» = verticale.
function creaFiltro() {
  const NS = 'http://www.w3.org/2000/svg', id = 'sb-' + (++uid);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
  const filtro = document.createElementNS(NS, 'filter');
  for (const [k, v] of Object.entries({id, x: '-60%', y: '-60%', width: '220%', height: '220%', 'color-interpolation-filters': 'sRGB'})) filtro.setAttribute(k, v);
  const blur = document.createElementNS(NS, 'feGaussianBlur'); blur.setAttribute('stdDeviation', '0 0');
  filtro.appendChild(blur); svg.appendChild(filtro); document.body.appendChild(svg);
  return {id, blur};
}

/**
 * Aggiunge la transizione alla timeline GSAP `tl`.
 *   A, B        elementi (A esce, B entra); devono avere position:absolute e riempire il quadro
 *   inizio      secondo d'inizio; durata in secondi (predefinita: 20 fotogrammi a 30 fps)
 *   direzione   'sinistra' | 'destra' | 'su' | 'giu'
 *   influenza   0,33-1 (predefinita 0,8)
 *   sfocatura   raggio in pixel di una composizione larga 1920 (After Effects: 100); si riscala alla larghezza reale
 */
export function creaScorrimento(tl, {A, B, inizio = 0, durata = 20 / 30, direzione = 'sinistra', influenza = 0.8, sfocatura = 100, larghezza, altezza}) {
  const [dx, dy] = DIREZIONI[direzione] || DIREZIONI.sinistra;
  const orizzontale = dx !== 0;
  const dist = orizzontale ? larghezza : altezza;
  const sigmaMax = sfocatura * (larghezza / 1920) * 0.45;           // raggio del box blur → deviazione standard equivalente
  const ease = easyEase(influenza);
  const f = creaFiltro();
  const proxy = {p: 0};
  // Il contenuto scorre verso `direzione`: A esce da quel lato e B arriva dal lato opposto, adiacente ad A.
  const applica = p => {
    A.style.transform = `translate(${dx * dist * p}px, ${dy * dist * p}px)`;
    B.style.transform = `translate(${dx * dist * (p - 1)}px, ${dy * dist * (p - 1)}px)`;
    const tri = 1 - Math.abs(2 * p - 1);                            // 0 → 1 a metà → 0
    const sigma = sigmaMax * ease(tri);
    f.blur.setAttribute('stdDeviation', orizzontale ? `${sigma} 0` : `0 ${sigma}`);
    A.style.filter = B.style.filter = sigma > 0.05 ? `url(#${f.id})` : 'none';
  };
  applica(0);
  tl.to(proxy, {p: 1, duration: durata, ease, onUpdate: () => applica(proxy.p)}, inizio);
  return {durata, inizio};
}
