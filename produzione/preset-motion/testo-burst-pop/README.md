# Burst pop su una parola · preset

Versione 1.0 · 19 novembre 2026 · motore **HyperFrames** · origine: «5 Motion Graphic Tricks You'll Use Every Day!» (7 Minute AE Tutorials), https://www.youtube.com/watch?v=ZGfJ3DmZec4, tempi 1:55-3:45. Studiato con la skill `eyes`.

Raggi che esplodono attorno a una parola e ricadono, per dare enfasi. Tutti i parametri del preset «Burst Pop» di After Effects sono esposti.

## Contenuto

| File | A cosa serve |
|---|---|
| `preset.json` | Manifest: parametri con valori predefiniti, mappa dal video, verifiche, limiti |
| `burst-pop.js` | Il modulo del preset |
| `esempio/index.html` | Composizione minima funzionante, con le Variabili già dichiarate |
| `anteprima/` | Fotogrammi di riferimento (esempio.jpg) |

## Come usarlo in un progetto HyperFrames

1. Copia `burst-pop.js` in `lib/` del progetto e `lib/gsap.min.js` (stanno in `produzione/claude-code-s1-hyperframes/lib/`).
2. Parti da `esempio/index.html`: porta nel tuo `index.html` lo stile, il clip (canvas#bp (quadrato, centrato sulla parola); data-start = istante dell'esplosione; data-duration = `durata`), il blocco `<script type="module">` e le Variabili di `data-composition-variables`.
3. Regola `data-start` e `data-duration` del clip sui cue della registrazione. Tempi: durata predefinita 0,7 s; il testo fa un «pop» di scala 0,55 → 1 con overshoot sullo stesso istante.

## Cosa fa rispetto al video

| Nel video (After Effects) | Nel preset |
|---|---|
| Burst Particles | `particelle` |
| Burst Color | `colore` |
| Burst Length | `lunghezza` (la coda parte prima se è piccola) |
| Burst Inner / Outer Radius | `raggioInterno`, `raggioEsterno` |
| Stroke Width | `spessore` |
| Burst Distribute (360° predefinito) e Random Burst Distribute | `distribuzione`, `casuale` (con seme fisso) |
| Burst Gravity (80 predefinito; a 250 si vede bene) | `gravita` (px di caduta alla fine) |
| Burst Twist | `torsione` (gradi) |
| Burst Easing: quattro curve, quartica predefinita | `curva`: quartica, cubica, quadratica, esponenziale |
| Burst Animate: si regola spostando il keyframe | `durata` (e `data-start` del clip) |

## Parametri (pannello Variabili)

| Id | Tipo | Predefinito | Intervallo | Effetto |
|---|---|---|---|---|
| `bpTesto` | testo | POP! |  | Testo · contenuto |
| `bpFont` | elenco | Archivo Black | Archivo Black, Inter, Playfair Display, Space Mono, EB Garamond, Oswald, Montserrat, JetBrains Mono | Testo · font |
| `bpDimensione` | numero | 92 | 30-200 | Testo · dimensione (px) |
| `bpColoreTesto` | colore | #FFFFFF |  | Testo · colore |
| `bpColore` | colore | #FFD166 |  | Burst · colore |
| `bpParticelle` | numero | 14 | 3-48 | Burst · particelle (raggi) |
| `bpLunghezza` | numero | 0.5 | 0.1-1 | Burst · lunghezza |
| `bpInterno` | numero | 130 | 0-250 | Burst · raggio interno (px) |
| `bpEsterno` | numero | 225 | 20-400 | Burst · raggio esterno (px) |
| `bpSpessore` | numero | 5 | 1-24 | Burst · spessore del tratto (px) |
| `bpDistribuzione` | numero | 360 | 30-360 | Burst · distribuzione (gradi, 360 = attorno) |
| `bpCasuale` | numero | 0.25 | 0-1 | Burst · distribuzione casuale |
| `bpGravita` | numero | 80 | 0-400 | Burst · gravità (px) |
| `bpTorsione` | numero | 0 | -180-180 | Burst · torsione (gradi) |
| `bpCurva` | elenco | Quartica (predefinita) | Quartica (predefinita), Cubica, Quadratica, Esponenziale | Burst · curva |
| `bpDurata` | numero | 0.7 | 0.2-3 | Burst · durata (s) |

## Vincoli e avvertenze

- Disegno 2D su canvas: il burst è centrato sul canvas.
- Le quattro curve del preset originale non sono documentate nel video: ho scelto quattro curve di uscita (quartica, cubica, quadratica, esponenziale); la quartica è quella predefinita come nel video.
- I valori predefiniti dei raggi sono stati scelti per una parola larga circa 240 px: per parole più grandi alzare il raggio interno.

## Verifiche eseguite (alla creazione del preset)

- hyperframes check sull'esempio in progetto isolato: ok true, 0 errori (resta outside_safe_zone dovuto al testo)
- snapshot a 0,45 · 0,55 · 0,7 · 0,9 · 1,15 s: raggi che si allungano, la coda li raggiunge e restano punti, gravità, dissolvenza; difetto corretto in prova: con il raggio interno iniziale i raggi attraversavano la parola

## Non verificato

- fluidità e ritmo in riproduzione (i fotogrammi fissi non li mostrano)
- render MP4 completo e tempo di render
- uso del pannello Variabili nell'app con questo preset
- rapporti d'aspetto diversi da 9:16
- distribuzione minore di 360°, torsione, gravità elevata, altre curve

Il preset resta «candidato» finché non è provato su una seconda produzione.
