// Tempi della scena della bilancia, condivisi da scena.mjs (browser) e build.mjs (suoni, scritte).
// Gli istanti chiave vengono dalla voce (tempi-voce.mjs, generato da prepara-tempi.mjs): ogni immagine forte cade sulla
// parola che la descrive.
// Racconto: «…da quasi trent'anni» il prezzo intero (1.639 €) cade sul piatto sinistro e la bilancia crolla;
// «…in piccole rate» una rata (68,29 €) sul destro la sposta appena («sembra più leggero»); poi le altre 23, sempre più
// fitte, e su «…paghi uguale» la bilancia è in pari (24 × 68,29 € = 1.638,96 €). «Chi comincia a pagare a rate spende di
// più»: sul piatto delle rate cadono tre buste della spesa e la bilancia passa dall'altra parte. «Cioè, quei sessantotto
// euro al mese…»: la camera scende sulla moneta in cima alla pila fino al «sì».
import * as V from './tempi-voce.mjs';

export const D = V.D;
export const PREZZO = 1639, RATA = 68.29, N = 24;
export const CADUTA_PREZZO = 0.8, CADUTA_RATA = 0.62, CADUTA_ACQ = 0.7;
export const T_PREZZO = V.T_PREZZO;        // il prezzo tocca il piatto
export const T_RATA1 = V.T_RATA1;          // la prima rata tocca il piatto
export const T_PARI = V.T_PARI;            // ultima rata: la bilancia torna in pari
// le rate 2..24: dalla fine di «piccole rate» fino a «uguale», con intervalli che si accorciano (proporzioni 3 → 1)
export const T_RATE = (() => {
  const t0 = T_RATA1 + 0.55, out = [T_RATA1], n = N - 1, iv = [];
  for (let k = 0; k < n - 1; k++) iv.push(3 - 2 * (k / (n - 2)) ** 0.7);
  const s = iv.reduce((a, b) => a + b, 0), scala = (T_PARI - t0) / s;
  let t = t0; out.push(+t.toFixed(3));
  for (const d of iv) { t += d * scala; out.push(+t.toFixed(3)); }
  return out;
})();
export const T_STUDIO = V.T_STUDIO;        // «E uno studio americano…»: la camera si allarga
export const T_ACQ = V.T_ACQ;              // «spende» «più» «negozi»: le tre buste toccano il piatto delle rate
export const PESO_ACQ = 500;               // € «equivalenti» per busta: la bilancia passa dalla parte delle rate
export const T_CIOE = V.T_CIOE;            // «Cioè, quei sessantotto euro…»: la camera scende sulla moneta in cima
export const T_SI = V.T_SI;                // «…farti dire sì»
