// Preset «testo-casella-adattiva»: una casella che si adatta al testo (misura il testo, aggiunge padding, arrotonda gli angoli).
// Traduzione del trucco n. 1 di «5 Motion Graphic Tricks You'll Use Every Day!» (7 Minute AE Tutorials): il preset «2D Text Box Shape».
//   Padding generale e per lato (sinistra, destra, su, giù)        → opzioni `paddingTutti` e `padding`
//   Round Corners con «enable per corner» (si spegne un angolo)   → `angoli: {sa, sd, id, is}` (sopra-sinistra, sopra-destra, in basso-destra, in basso-sinistra)
//   Forma sotto Round Corners: «uniform roundness» attiva/no     → `forma: 'uniforme' | 'ellittica'`
//   Offset per i caratteri che sporgono (discendenti)            → `compensaDiscendenti` (px)
//   La casella segue il testo: se il testo cambia si richiama `aggiorna(nuovoTesto)`
// Il video avverte: con gli «animatori di testo» la casella non segue il movimento di ogni carattere; qui il testo si anima come blocco.

const raw = (n, d) => (n === undefined || n === null || n < 0 ? d : n);

/** Prepara `el` (un elemento con position:absolute): diventa la casella; il testo è il suo primo figlio. */
export async function creaCasella(el, o = {}) {
  const c = {
    testo: 'Testo', font: 'Archivo Black', peso: 400, dimensione: 48, coloreTesto: '#ffffff', coloreCasella: '#e63946',
    coloreBordo: '#ffffff', spessoreBordo: 0, paddingTutti: 24, padding: {}, raggio: 26,
    angoli: {sa: true, sd: true, id: true, is: true}, forma: 'uniforme', compensaDiscendenti: 0, x: 270, y: 480, ...o,
  };
  c.angoli = {sa: true, sd: true, id: true, is: true, ...(o.angoli || {})};
  const famiglia = `${c.peso} ${c.dimensione}px "${c.font}"`;
  await document.fonts.load(famiglia); await document.fonts.ready;

  let txt = el.firstElementChild;
  if (!txt) { txt = document.createElement('span'); el.appendChild(txt); }
  const ctx = document.createElement('canvas').getContext('2d');

  const aggiorna = (testo = c.testo) => {
    c.testo = testo;
    ctx.font = famiglia;
    const m = ctx.measureText(testo);
    const larghezzaTesto = Math.ceil(m.width), altezzaTesto = Math.ceil(c.dimensione * 1.12);
    const pl = raw(c.padding.sinistra, c.paddingTutti), pr = raw(c.padding.destra, c.paddingTutti);
    const pt = raw(c.padding.sopra, c.paddingTutti), pb = raw(c.padding.sotto, c.paddingTutti);
    const w = larghezzaTesto + pl + pr, h = altezzaTesto + pt + pb;
    const r = Math.min(c.raggio, h / 2, w / 2);
    const rv = c.forma === 'ellittica' ? r * 0.7 : r;                  // forma non uniforme: raggio verticale ridotto
    Object.assign(el.style, {
      left: (c.x - w / 2) + 'px', top: (c.y - h / 2) + 'px', width: w + 'px', height: h + 'px', boxSizing: 'border-box',
      background: c.coloreCasella, border: c.spessoreBordo > 0 ? `${c.spessoreBordo}px solid ${c.coloreBordo}` : 'none',
    });
    // Angoli: 4 raggi orizzontali / 4 verticali, nell'ordine sopra-sinistra, sopra-destra, in basso-destra, in basso-sinistra
    const h4 = [c.angoli.sa, c.angoli.sd, c.angoli.id, c.angoli.is].map(a => (a ? r : 0) + 'px').join(' ');
    const v4 = [c.angoli.sa, c.angoli.sd, c.angoli.id, c.angoli.is].map(a => (a ? rv : 0) + 'px').join(' ');
    el.style.borderRadius = `${h4} / ${v4}`;
    Object.assign(txt.style, {
      position: 'absolute', left: pl + 'px', top: (pt + c.compensaDiscendenti) + 'px', whiteSpace: 'pre', color: c.coloreTesto,
      font: famiglia, lineHeight: altezzaTesto + 'px',
    });
    txt.textContent = testo;
    return {larghezza: w, altezza: h};
  };
  const misure = aggiorna();
  return {aggiorna, ...misure, testo: txt};
}
