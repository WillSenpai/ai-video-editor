// Camera 3D per elementi DOM (HyperFrames): applica a ogni clip una matrix3d che include la camera e il livello,
// senza annidare i clip in un contenitore (i clip restano piatti, quindi separati nella timeline).
// INTEGRAZIONE: non e nel video. Usa le stesse regole di camera3d.js (preset in mm, null in catena, stessa curva),
// ma calcolate con matematica 4x4 propria, senza WebGL. Funzione pura del tempo t.
//
// Spazio: unita = pixel della composizione; origine al centro del quadro; x destra, y GIU (come il CSS), z verso chi guarda.
// Un livello a profondita z negativa sta dietro il piano della composizione.
const rad = d => d * Math.PI / 180, clamp01 = n => Math.min(1, Math.max(0, n));
export const FILM = 36;
export const zoomPx = (focale, larghezza) => focale * larghezza / FILM;

const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];                     // colonna per colonna (formato CSS matrix3d)
function mul(a, b) {                                                       // a * b, matrici in ordine CSS (column-major)
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}
const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
const S = (x, y, z) => { const m = I(); m[0] = x; m[5] = y; m[10] = z; return m; };
const RX = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const RY = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const RZ = a => { const c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
function inv(m) {                                                          // inversa di una matrice affine 4x4 (column-major)
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10], tx = m[12], ty = m[13], tz = m[14];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const r = [(e * i - f * h) / det, -(b * i - c * h) / det, (b * f - c * e) / det,
             -(d * i - f * g) / det, (a * i - c * g) / det, -(a * f - c * d) / det,
             (d * h - e * g) / det, -(a * h - b * g) / det, (a * e - b * d) / det];   // righe della 3x3 inversa
  return [r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0,
          -(r[0] * tx + r[1] * ty + r[2] * tz), -(r[3] * tx + r[4] * ty + r[5] * tz), -(r[6] * tx + r[7] * ty + r[8] * tz), 1];
}
export const _test = {mul, inv, T, RX, RY, RZ, I};
export const easyEase = (infl = .8) => {
  const a = infl, c = 1 - infl, X = u => 3*(1-u)*(1-u)*u*a + 3*(1-u)*u*u*c + u*u*u, Y = u => 3*(1-u)*u*u + u*u*u;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, u = x; for (let i = 0; i < 40; i++) { const v = X(u); if (Math.abs(v - x) < 1e-7) break; v < x ? lo = u : hi = u; u = (lo + hi) / 2; } return Y(u); };
};

/**
 * Camera DOM. `focale` in mm (preset), `larghezza`/`altezza` della composizione.
 * La camera sta a distanza `zoom` dal piano z = 0 (come After Effects: lo zoom e la distanza che fa riempire il quadro).
 */
export class CameraDOM {
  constructor({focale = 35, larghezza = 540, altezza = 960, influenza = .8} = {}) {
    this.w = larghezza; this.h = altezza; this.focale = focale; this.zoom = zoomPx(focale, larghezza); this.influenza = influenza; this.items = [];
  }
  /** Un movimento in pixel con y GIU (convenzione CSS): {nome, inizio, fine, posizione:[x,y,z], rotazione:[gradi x,y,z]}. Ogni nuovo movimento e il padre dei precedenti. */
  aggiungi(m) {
    this.items.push({m: {...m, posizione: m.posizione || [0, 0, 0], rotazione: m.rotazione || [0, 0, 0]}, ease: m.curva || easyEase(m.influenza ?? this.influenza)});
    return this;
  }
  /**
   * Un movimento nelle convenzioni di `movimenti.js` / Three.js (y SU, unita di scena): lo converte in pixel con y giu.
   * `unita` = pixel per unita (100 predefinito). Rotazioni su X e Z cambiano segno perche l'asse y e capovolto.
   * INTEGRAZIONE: i segni vanno controllati a vista (ruotare di 90 su Y e vedere da che parte va il livello).
   */
  aggiungiRicetta(m, unita = 100) {
    const p = m.posizione || [0, 0, 0], r = m.rotazione || [0, 0, 0];
    return this.aggiungi({...m, posizione: [p[0] * unita, -p[1] * unita, p[2] * unita], rotazione: [-r[0], r[1], -r[2]]});
  }
  /** Matrice mondo della camera al tempo t (catena di null: l'ultimo aggiunto e la radice). */
  mondoCamera(t) {
    let M = I();
    for (const {m, ease} of this.items) {                                   // il primo aggiunto e il piu vicino alla camera
      const e = ease(clamp01((t - m.inizio) / (m.fine - m.inizio)));
      const L = mul(mul(T(m.posizione[0]*e, m.posizione[1]*e, m.posizione[2]*e), RZ(rad(m.rotazione[2])*e)), mul(RY(rad(m.rotazione[1])*e), RX(rad(m.rotazione[0])*e)));
      M = mul(L, M);                                                         // il padre successivo si applica a sinistra
    }
    return mul(M, T(0, 0, this.zoom));                                       // camera a distanza `zoom` davanti al piano
  }
  /**
   * CSS per un livello: `perspective(zoom)` + inversa della camera + posizione del livello.
   * `livello` = {x, y, z, rotX, rotY, rotZ, scala, guarda:true} (x,y relativi al centro del quadro).
   * Con `guarda` il livello ruota verso la camera (orientamento automatico, solo asse Y e X).
   */
  css(t, livello = {}) {
    const cam = this.mondoCamera(t), view = inv(cam);
    const {x = 0, y = 0, z = 0, rotX = 0, rotY = 0, rotZ = 0, scala = 1} = livello;
    let L = mul(T(x, y, z), mul(RZ(rad(rotZ)), mul(RY(rad(rotY)), RX(rad(rotX)))));
    if (livello.guarda) {                                                    // il piano guarda la camera: annulla la rotazione della camera
      const cx = cam[12] - x, cz = cam[14] - z, cy = cam[13] - y;
      L = mul(T(x, y, z), mul(RY(Math.atan2(cx, cz)), RX(-Math.atan2(cy, Math.hypot(cx, cz)))));
    }
    const P = I(); P[11] = -1 / this.zoom; P[15] = 0;                         // prospettiva: la camera e nell origine dello spazio vista
    return mul(P, mul(view, mul(L, S(scala, scala, 1))));
  }
  /** Applica il CSS a un elemento che ha origine al centro del quadro (transform-origin 0 0 e posizionato col centro in (w/2, h/2)). */
  applica(el, t, livello = {}) {
    const m = this.css(t, livello);
    el.style.transformOrigin = '0 0';
    el.style.transform = `translate(${this.w / 2}px, ${this.h / 2}px) matrix3d(${m.map(v => +v.toFixed(6)).join(',')}) translate(${-this.w / 2}px, ${-this.h / 2}px)`;
  }
  /** Istante di massima velocita di un movimento (dove tagliare). */
  picco(i) {
    const {m, ease} = this.items[i]; let best = 0, at = .5; const N = 400;
    for (let k = 0; k < N; k++) { const s = (ease((k + 1) / N) - ease(k / N)) * N; if (s > best) { best = s; at = (k + .5) / N; } }
    return m.inizio + at * (m.fine - m.inizio);
  }
}
