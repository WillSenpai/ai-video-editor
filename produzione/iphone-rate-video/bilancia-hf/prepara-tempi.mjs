// Tempi della parte «Apple lo sa benissimo» (prove + bilancia), dalle caption in ../voce/aggiunta-frasi-caption.txt.
// Se c'è ../voce/aggiunta-parole.json (parole della voce montata: [{t, a, b}] in secondi dall'inizio della parte, dopo
// voce_montaggio.py) usa quei tempi; altrimenti li STIMA a 212 parole/min (ritmo dei reel di William), con pause da 0,10 s
// dopo i punti come le lascia voce_montaggio. Scrive:
//   dati/aggiunta-caption.json   caption con i tempi di ogni parola (tempo dell'inserto, 0 = fine di «…la linea di credito no»)
//   tempi-voce.mjs               istanti chiave per la scena 3D (tempo della bilancia, 0 = inizio della scena)
// Uso: node prepara-tempi.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const VOCE = path.resolve(DIR, '../voce');
const f3 = (x) => +x.toFixed(3);
const righe = fs.readFileSync(path.join(VOCE, 'aggiunta-frasi-caption.txt'), 'utf8').split(/\r?\n/).filter((r) => r.trim() && !r.startsWith('#'));
const CAP = righe.map((r, gi) => ({id: 'ca' + gi, words: r.trim().split(/\s+/).map((tok) => ({t: tok.replace(/^\*/, ''), k: tok.startsWith('*')}))}));
CAP.forEach((g) => { g.testo = g.words.map((w) => w.t).join(' '); });
const tutte = CAP.flatMap((g) => g.words);
const norma = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

const VERA = path.join(VOCE, 'aggiunta-parole.json');
let fonte;
const INIZIO = 0.35;                                  // respiro dopo «…la linea di credito no» prima della prima parola
if (fs.existsSync(VERA)) {
  const voce = JSON.parse(fs.readFileSync(VERA, 'utf8'));
  // allineamento per sottosequenza comune più lunga; le parole non trovate (whisper a volte ne perde una) si interpolano
  const A = tutte.map((w) => norma(w.t)), B = voce.map((w) => norma(w.t));
  const L = Array.from({length: A.length + 1}, () => new Int16Array(B.length + 1));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < A.length && j < B.length;) { if (A[i] === B[j]) { tutte[i].start = f3(INIZIO + voce[j].a); tutte[i].end = f3(INIZIO + voce[j].b); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const mancanti = tutte.filter((w) => w.start === undefined).map((w) => w.t);
  tutte.forEach((w, i) => {
    if (w.start !== undefined) return;
    let p = i - 1; while (p >= 0 && tutte[p].start === undefined) p--;
    let n = i + 1; while (n < tutte.length && tutte[n].start === undefined) n++;
    const x0 = p >= 0 ? tutte[p].end : INIZIO, x1 = n < tutte.length ? tutte[n].start : x0 + 0.3, k = (i - p) / (n - p);
    w.start = f3(x0 + (x1 - x0) * k * 0.98); w.end = f3(Math.min(x1, w.start + 0.25));
  });
  if (mancanti.length) console.warn('parole non trovate nella voce (tempi interpolati):', mancanti.join(', '));
  if (mancanti.length > 4) throw new Error('troppe parole delle caption non sono nella voce: controllare aggiunta-frasi-caption.txt');
  fonte = 'voce registrata';
} else {
  // stima: 212 parole/min in media; la durata di una parola cresce con le lettere; pausa 0,10 s dopo . : e 0,05 dopo ,
  const media = 60 / 212, pausa = (w) => (/[.:?!]$/.test(w.t) ? 0.1 : /,$/.test(w.t) ? 0.05 : 0);
  const totPause = tutte.reduce((s, w) => s + pausa(w), 0);
  const peso = (w) => norma(w.t).length + 2.2;
  const k = (tutte.length * media - totPause) / tutte.reduce((s, w) => s + peso(w), 0);
  let t = INIZIO;
  for (const w of tutte) { w.start = f3(t); t += peso(w) * k; w.end = f3(t - 0.02); t += pausa(w); }
  fonte = 'STIMA a 212 parole/min (manca la voce)';
}
// caption: compare 0,12 s prima della prima parola e resta fino alla successiva
CAP.forEach((g, i) => { g.start = f3(Math.max(0, g.words[0].start - 0.12)); });
CAP.forEach((g, i) => { g.end = i + 1 < CAP.length ? CAP[i + 1].start : f3(g.words.at(-1).end + 0.45); });
const FINE = f3(CAP.at(-1).words.at(-1).end);

// trova la parola: cap = indice della caption, testo = parola (senza punteggiatura)
const W = (cap, testo) => { const w = CAP[cap].words.find((x) => norma(x.t) === norma(testo)); if (!w) throw new Error(`manca «${testo}» nella caption ${cap}`); return w; };
// la bilancia parte poco prima di «Gli economisti…»; le prove occupano il tratto prima
const BIL0 = f3(W(8, 'Gli').start - 0.3);
const b = (t) => f3(t - BIL0);
const T = {
  BIL0, FINE,
  T_PREZZO: b(W(8, '30').start + 0.08),
  T_RATA1: b(W(9, 'rate').start + 0.05),
  T_PIOGGIA: b(W(11, 'anche').start),
  T_PARI: b(W(11, 'uguale').start + 0.22),
  T_STUDIO: b(W(12, 'studio').start),
  T_ACQ: [b(W(14, 'spende').start), b(W(14, 'più').start), b(W(14, 'negozi').start)],
  T_CIOE: b(W(15, 'Cioè').start),
  T_SI: b(W(16, 'sì').start),
  D: b(FINE + 0.55),
};
fs.mkdirSync(path.join(DIR, 'dati'), {recursive: true});
fs.writeFileSync(path.join(DIR, 'dati/aggiunta-caption.json'), JSON.stringify({fonte, BIL0, durata: f3(BIL0 + T.D), inizio: INIZIO, durataVoce: fs.existsSync(path.join(VOCE, 'aggiunta-montata.wav')) ? +(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(VOCE, 'aggiunta-montata.wav')]).toString()).toFixed(3) : 0, caption: CAP}, null, 1));
fs.writeFileSync(path.join(DIR, 'tempi-voce.mjs'), `// GENERATO da prepara-tempi.mjs (${fonte}): non modificare a mano.\n` +
  `// Istanti in secondi dall'inizio della scena della bilancia; BIL0 = inizio della bilancia nel tempo dell'inserto.\n` +
  Object.entries(T).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n') + '\n');
console.log(`${fonte}: ${CAP.length} caption, ${tutte.length} parole, voce ${FINE} s; prove 0–${BIL0} s, bilancia ${T.D} s → inserto ${f3(BIL0 + T.D)} s`);
const veloci = CAP.filter((g) => g.testo.length / (g.end - g.start) > 20).map((g) => `${g.id} ${Math.round(g.testo.length / (g.end - g.start))} car/s`);
if (veloci.length) console.warn('caption sopra 20 car/s:', veloci.join(', '));
console.log(JSON.stringify(T));
