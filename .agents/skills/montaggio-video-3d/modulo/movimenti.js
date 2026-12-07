// Motore di sperimentazione per movimenti 3D: un catalogo di ricette parametriche che producono movimenti per `CameraRig`
// (camera3d.js). INTEGRAZIONE: non viene dal video; il video insegna il metodo (null, keyframe sovrapposti, stessa curva),
// qui il metodo diventa un generatore da cui partire per provare altri movimenti.
//
// Una ricetta e una funzione (inizio, durata, opzioni) -> [movimento, ...]; ogni movimento ha la forma di `rig.aggiungi`:
//   {nome, inizio, fine, posizione:[x,y,z], rotazione:[gradi x,y,z], scala}
// Le ricette si possono concatenare con `sequenza` (sovrapposizione automatica = keyframe sovrapposti), variare con
// `variante` (seme fisso: stesso seme, stessi numeri) e mescolare con `esplora` (elenco di proposte da guardare).
// Tutto e funzione pura dei parametri: nessun orologio, nessun Math.random senza seme.
// Convenzioni (Three.js): x destra, y su, z verso chi guarda. Posizioni in unita di scena, rotazioni in gradi.

const rad = d => d * Math.PI / 180;

/** Generatore pseudo-casuale con seme (mulberry32): stesso seme, stessa sequenza. */
export function rng(seme = 1) {
  let a = seme >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const mov = (nome, inizio, durata, o) => ({nome, inizio, fine: inizio + durata, ...o});

/**
 * Ricette. Opzioni comuni: `ampiezza` (moltiplica lo spostamento), `verso` (+1 / -1 inverte la direzione).
 * Con rotazione e traslazione sullo stesso null il risultato dipende dall'ordine della catena (vedi SKILL.md).
 */
export const RICETTE = {
  /** Avvicinamento lungo l'asse della camera. */
  pushIn:   (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('push-in', t, d, {posizione: [0, 0, -3 * ampiezza * verso]})],
  /** Allontanamento (rivelazione). */
  pullOut:  (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('pull-out', t, d, {posizione: [0, 0, 3 * ampiezza * verso]})],
  /** Dolly laterale parallelo al piano (carrello). */
  dolly:    (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('dolly', t, d, {posizione: [4 * ampiezza * verso, 0, 0]})],
  /** Gru: salita o discesa verticale. */
  gru:      (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('gru', t, d, {posizione: [0, 3 * ampiezza * verso, 0]})],
  /** Panoramica (rotazione su Y, camera ferma): usare la camera a un nodo. */
  pan:      (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('pan', t, d, {rotazione: [0, 25 * ampiezza * verso, 0]})],
  /** Inclinazione (rotazione su X). */
  tilt:     (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('tilt', t, d, {rotazione: [-18 * ampiezza * verso, 0, 0]})],
  /** Rollio: orizzonte inclinato (dutch). */
  rollio:   (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('rollio', t, d, {rotazione: [0, 0, 12 * ampiezza * verso]})],
  /** Orbita attorno al centro: il null e al centro, la camera e figlia a distanza (come il video, «orbit null»). */
  orbita:   (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('orbita', t, d, {rotazione: [0, 90 * ampiezza * verso, 0]})],
  /** Orbita con sollevamento: due null sovrapposti, un arco e non un cerchio piatto. */
  arco:     (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('arco-y', t, d, {rotazione: [0, 70 * ampiezza * verso, 0]}),
    mov('arco-x', t + d * .15, d * .85, {rotazione: [-22 * ampiezza, 0, 0]}),
  ],
  /** Spirale: orbita, avvicinamento e rollio insieme, con partenze sfalsate. */
  spirale:  (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('spirale-orbita', t, d, {rotazione: [0, 120 * ampiezza * verso, 0]}),
    mov('spirale-push', t + d * .1, d * .9, {posizione: [0, 0, -2.5 * ampiezza]}),
    mov('spirale-rollio', t + d * .25, d * .75, {rotazione: [0, 0, 8 * ampiezza * verso]}),
  ],
  /** Parallasse: la camera scivola di lato e ruota appena nel senso opposto; i livelli a profondita diverse si separano. */
  parallasse: (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('parallasse-x', t, d, {posizione: [2.4 * ampiezza * verso, 0, 0]}),
    mov('parallasse-pan', t + d * .05, d * .95, {rotazione: [0, -9 * ampiezza * verso, 0]}),
  ],
  /** Whip: scatto veloce con rotazione laterale (durata breve: il taglio cade nel picco e la sfocatura lo copre). */
  whip:     (t, d, {ampiezza = 1, verso = 1} = {}) => [mov('whip', t, Math.min(d, .45), {rotazione: [0, 60 * ampiezza * verso, 0], posizione: [3 * ampiezza * verso, 0, 0]})],
  /** Nessun movimento: la camera resta ferma (scelta valida, vedi motion-doctrine: niente moto a vuoto). */
  ferma:    () => [],
  /** Pendolo: ondeggio morbido (andata e ritorno su due null sfalsati: la somma torna quasi all'inizio). */
  pendolo:  (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('pendolo-a', t, d * .55, {rotazione: [0, 14 * ampiezza * verso, 0]}),
    mov('pendolo-b', t + d * .4, d * .6, {rotazione: [0, -14 * ampiezza * verso, 0]}),
  ],
  /** Respiro: leggero avvicinamento e ritorno. ATTENZIONE: la motion-doctrine di HyperFrames vieta il moto «idle» (respiro, galleggiamento) come riempitivo; usalo solo con una causa. */
  respiro:  (t, d, {ampiezza = 1} = {}) => [
    mov('respiro-a', t, d * .5, {posizione: [0, 0, -.8 * ampiezza]}),
    mov('respiro-b', t + d * .45, d * .55, {posizione: [0, 0, .8 * ampiezza]}),
  ],
  /** Fly-through: passaggio in profondita con deriva laterale (richiede livelli distribuiti in z). */
  flyThrough: (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('fly-z', t, d, {posizione: [0, 0, -9 * ampiezza]}),
    mov('fly-x', t + d * .2, d * .6, {posizione: [1.5 * ampiezza * verso, .6 * ampiezza, 0]}),
  ],
  /** Gioco di piani: avvicinamento con piccola salita e inclinazione, tipico dei titoli. */
  rivela:   (t, d, {ampiezza = 1, verso = 1} = {}) => [
    mov('rivela-z', t, d, {posizione: [0, 0, -2 * ampiezza]}),
    mov('rivela-y', t, d * .8, {posizione: [0, -1 * ampiezza * verso, 0]}),
    mov('rivela-tilt', t + d * .2, d * .8, {rotazione: [6 * ampiezza * verso, 0, 0]}),
  ],
};

/** Nomi disponibili, utili per elenchi e per `esplora`. */
export const NOMI = Object.keys(RICETTE);

/** Una ricetta per nome. */
export const ricetta = (nome, inizio, durata, opzioni) => {
  if (!RICETTE[nome]) throw new Error(`Ricetta sconosciuta: ${nome}. Disponibili: ${NOMI.join(', ')}`);
  return RICETTE[nome](inizio, durata, opzioni);
};

/**
 * Concatena passi {ricetta, durata, ampiezza?, verso?, sovrapposizione?} partendo da `inizio`.
 * `sovrapposizione` (secondi, predefinito 0,25) e quanto il passo successivo parte prima della fine del precedente:
 * e la regola dei keyframe sovrapposti del video (niente fermata nel mezzo). Un passo puo avere `pausa` (secondi) al posto della ricetta.
 */
export function sequenza(inizio, passi, {sovrapposizione = .25} = {}) {
  const out = []; let t = inizio;
  for (const p of passi) {
    if (p.pausa) { t += p.pausa; continue; }
    out.push(...ricetta(p.ricetta, t, p.durata, p));
    t += p.durata - (p.sovrapposizione ?? sovrapposizione);
  }
  return out;
}

/** Variante con seme: perturba ampiezza e verso (e leggermente la durata) della stessa ricetta. Stesso seme, stesso risultato. */
export function variante(nome, inizio, durata, seme = 1, {intensita = .35} = {}) {
  const r = rng(seme);
  const ampiezza = 1 + (r() * 2 - 1) * intensita, verso = r() < .5 ? -1 : 1, d = durata * (1 + (r() * 2 - 1) * intensita * .4);
  return {movimenti: ricetta(nome, inizio, d, {ampiezza, verso}), ampiezza, verso, durata: d};
}

/**
 * Esplorazione: elenco di `n` proposte (ricetta + seme) per una finestra di tempo, da guardare in anteprima e scartare o tenere.
 * Restituisce oggetti {id, nome, seme, movimenti}. Serve come punto di partenza: la scelta resta all'occhio.
 */
export function esplora(inizio, durata, {n = 6, seme = 1, escludi = []} = {}) {
  const r = rng(seme), nomi = NOMI.filter(x => !escludi.includes(x)), out = [];
  for (let i = 0; i < n; i++) {
    const nome = nomi[Math.floor(r() * nomi.length)], s = Math.floor(r() * 1e6);
    const v = variante(nome, inizio, durata, s);
    out.push({id: `${nome}#${s}`, nome, seme: s, ampiezza: +v.ampiezza.toFixed(2), verso: v.verso, movimenti: v.movimenti});
  }
  return out;
}

/** Applica un elenco di movimenti a un `CameraRig`. */
export function applica(rig, movimenti) { for (const m of movimenti) rig.aggiungi(m); return rig; }

/**
 * Camera a due nodi (punto di interesse): la camera guarda sempre `bersaglio` (Vector3) ogni fotogramma.
 * Chiamare dopo `rig.valuta(t)`. Per animare il punto di interesse basta spostare `bersaglio` in funzione di t.
 */
export function guarda(camera, bersaglio) { camera.lookAt(bersaglio); }

/** Spostamento totale di una lista di movimenti (somma): serve a controllare dove finisce la camera. */
export function sommaMovimenti(movimenti) {
  const s = {posizione: [0, 0, 0], rotazione: [0, 0, 0]};
  for (const m of movimenti) for (let i = 0; i < 3; i++) { s.posizione[i] += (m.posizione || [0, 0, 0])[i]; s.rotazione[i] += (m.rotazione || [0, 0, 0])[i]; }
  return s;
}
export {rad};

/**
 * Ritorno: un movimento che annulla la somma di `movimenti` (posizione e rotazione negate) tra `inizio` e `inizio + durata`.
 * I movimenti di un rig si accumulano e non tornano da soli: senza ritorno la camera resta spostata (testi tagliati dal quadro).
 * Esatto per spostamenti; per rotazioni su piu assi e un'approssimazione (le rotazioni non commutano).
 */
export function ritorno(movimenti, inizio, durata, nome = 'ritorno') {
  const s = sommaMovimenti(movimenti);
  return mov(nome, inizio, durata, {posizione: s.posizione.map(v => -v), rotazione: s.rotazione.map(v => -v)});
}
