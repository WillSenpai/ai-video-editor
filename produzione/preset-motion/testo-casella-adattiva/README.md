# Casella di testo adattiva · preset

Versione 1.0 · 19 novembre 2026 · motore **HyperFrames** · origine: «5 Motion Graphic Tricks You'll Use Every Day!» (7 Minute AE Tutorials), https://www.youtube.com/watch?v=ZGfJ3DmZec4, tempi 7:24-10:40. Studiato con la skill `eyes`.

Una casella che misura il testo e si adatta, con padding generale e per lato, angoli arrotondati attivabili uno per uno e forma uniforme o ellittica. Se il testo cambia la casella lo segue.

## Contenuto

| File | A cosa serve |
|---|---|
| `preset.json` | Manifest: parametri con valori predefiniti, mappa dal video, verifiche, limiti |
| `casella.js` | Il modulo del preset |
| `esempio/index.html` | Composizione minima funzionante, con le Variabili già dichiarate |
| `anteprima/` | Fotogrammi di riferimento (esempio.jpg) |

## Come usarlo in un progetto HyperFrames

1. Copia `casella.js` in `lib/` del progetto e `lib/gsap.min.js` (stanno in `produzione/claude-code-s1-hyperframes/lib/`).
2. Parti da `esempio/index.html`: porta nel tuo `index.html` lo stile, il clip (div#cx (position:absolute) con un figlio per il testo; data-start = comparsa), il blocco `<script type="module">` e le Variabili di `data-composition-variables`.
3. Regola `data-start` e `data-duration` del clip sui cue della registrazione. Tempi: casella cresce in 0,45 s da sinistra, poi il testo compare in 0,3 s (esempio).

## Cosa fa rispetto al video

| Nel video (After Effects) | Nel preset |
|---|---|
| 2D Text Box Shape (preset di After Effects) | `creaCasella(el, opzioni)`: l'elemento diventa la casella, il testo è il suo figlio |
| Padding: overall e left/right/up/down | `paddingTutti` e `padding: {sinistra, destra, sopra, sotto}` (−1 = come il generale) |
| Round Corners + enable per corner | `raggio` e `angoli: {sa, sd, id, is}` |
| Shape sotto Round Corners: uniform roundness | `forma: 'uniforme' | 'ellittica' |
| Offset per caratteri che sporgono | `compensaDiscendenti` (px) |
| Si può disattivare lo stroke; colore da Shape Layer | `spessoreBordo`, `coloreBordo`, `coloreCasella` |

## Parametri (pannello Variabili)

| Id | Tipo | Predefinito | Intervallo | Effetto |
|---|---|---|---|---|
| `ccTesto` | testo | Titolo di esempio |  | Testo · contenuto |
| `ccFont` | elenco | Archivo Black | Archivo Black, Inter, Playfair Display, Space Mono, EB Garamond, Oswald, Montserrat, JetBrains Mono | Testo · font |
| `ccDimensione` | numero | 38 | 16-120 | Testo · dimensione (px) |
| `ccColoreTesto` | colore | #FFFFFF |  | Testo · colore |
| `ccColoreCasella` | colore | #E63946 |  | Casella · riempimento |
| `ccColoreBordo` | colore | #FFFFFF |  | Casella · colore del bordo |
| `ccSpessore` | numero | 0 | 0-12 | Casella · spessore del bordo (px, 0 = nessuno) |
| `ccPadding` | numero | 26 | 0-120 | Padding · generale (px) |
| `ccPadX` | numero | -1 | -1-120 | Padding · sinistra e destra (px, -1 = come il generale) |
| `ccPadY` | numero | -1 | -1-120 | Padding · sopra e sotto (px, -1 = come il generale) |
| `ccRaggio` | numero | 28 | 0-120 | Angoli · raggio (px) |
| `ccSA` | sì/no | true |  | Angoli · sopra a sinistra arrotondato |
| `ccSD` | sì/no | false |  | Angoli · sopra a destra arrotondato |
| `ccID` | sì/no | true |  | Angoli · in basso a destra arrotondato |
| `ccIS` | sì/no | false |  | Angoli · in basso a sinistra arrotondato |
| `ccForma` | elenco | Uniforme | Uniforme, Non uniforme (ellittica) | Angoli · forma |
| `ccDiscendenti` | numero | 0 | -20-20 | Testo · offset per i caratteri che sporgono (px) |

## Vincoli e avvertenze

- Una sola riga di testo.
- Il video avverte che con gli animatori di testo la casella non segue ogni carattere: qui il testo si anima come blocco.
- La misura è presa dopo il caricamento del font: la funzione è asincrona; richiamare `aggiorna(testo)` se il testo cambia.
- Non è stato provato con testi su più righe né con font diversi da Archivo Black.

## Verifiche eseguite (alla creazione del preset)

- hyperframes check sull'esempio in progetto isolato: ok true, 0 errori (restano outside_safe_zone e first_frame_empty dovuti all'esempio)
- snapshot a 0,1 · 0,45 · 0,9 · 1,5 s: casella che si adatta alla larghezza del testo, angoli sopra-sinistra e in basso-destra arrotondati, crescita da sinistra

## Non verificato

- fluidità e ritmo in riproduzione (i fotogrammi fissi non li mostrano)
- render MP4 completo e tempo di render
- uso del pannello Variabili nell'app con questo preset
- rapporti d'aspetto diversi da 9:16
- forma ellittica e angoli diversi dai predefiniti
- bordo (spessore maggiore di 0)

Il preset resta «candidato» finché non è provato su una seconda produzione.
