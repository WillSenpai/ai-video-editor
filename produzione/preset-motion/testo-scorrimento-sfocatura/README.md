# Scorrimento con sfocatura direzionale · preset

Versione 1.0 · 19 novembre 2026 · motore **HyperFrames** · origine: «4 After Effects Transitions You NEED» (7 Minute AE Tutorials), https://www.youtube.com/watch?v=zhLfhMCFsbM, tempi 0:28-6:42. Studiato con la skill `eyes`.

Due blocchi (testo o schermate) scorrono uno dentro l'altro in 20 fotogrammi, con easy ease ad alta influenza e sfocatura solo nella direzione del moto. Quattro direzioni cambiando un solo parametro.

## Contenuto

| File | A cosa serve |
|---|---|
| `preset.json` | Manifest: parametri con valori predefiniti, mappa dal video, verifiche, limiti |
| `scorrimento.js` | Il modulo del preset |
| `esempio/index.html` | Composizione minima funzionante, con le Variabili già dichiarate |
| `anteprima/` | Fotogrammi di riferimento (sinistra.jpg) |

## Come usarlo in un progetto HyperFrames

1. Copia `scorrimento.js` in `lib/` del progetto e `lib/gsap.min.js` (stanno in `produzione/claude-code-s1-hyperframes/lib/`).
2. Parti da `esempio/index.html`: porta nel tuo `index.html` lo stile, il clip (div#a (inizio fino alla fine dello scorrimento) e div#b (inizio = inizio dello scorrimento); data-start di #b è l'istante della transizione), il blocco `<script type="module">` e le Variabili di `data-composition-variables`.
3. Regola `data-start` e `data-duration` del clip sui cue della registrazione. Tempi: durata dello scorrimento 20 fotogrammi a 30 fps = 0,667 s; esempio: da 1,0 a 1,667 s.

## Cosa fa rispetto al video

| Nel video (After Effects) | Nel preset |
|---|---|
| Adjustment layer di 20 fotogrammi, tagliato con `Alt+[` / `Alt+]` | durata predefinita 20/30 s = 0,667 s (`durata`) |
| Offset: 960 → 960 − 1920 (sinistra), +1920 (destra), 540 ± 1080 (giù/su) | A scorre di una larghezza (o altezza) e B arriva adiacente; `direzione` |
| Fast Box Blur 0 → 100 → 0, dimensione Horizontal/Vertical | SVG feGaussianBlur con deviazione su un solo asse; picco a metà; `sfocatura` (px riferiti a 1920 di larghezza) |
| Easy Ease (F9) con influenza simile in ingresso e in uscita, ≥ 70% (anche 100%) | `influenza` = curva cubic-bezier(inf, 0, 1 − inf, 1) |
| Salvare come Animation Preset | questo preset |

## Parametri (pannello Variabili)

| Id | Tipo | Predefinito | Intervallo | Effetto |
|---|---|---|---|---|
| `sbTestoA` | testo | PRIMO TITOLO |  | Blocco A · testo |
| `sbTestoB` | testo | SECONDO TITOLO |  | Blocco B · testo |
| `sbFont` | elenco | Archivo Black | Archivo Black, Inter, Playfair Display, Space Mono, EB Garamond, Oswald, Montserrat, JetBrains Mono | Testo · font |
| `sbDimensione` | numero | 62 | 20-160 | Testo · dimensione (px) |
| `sbColoreA` | colore | #1D3557 |  | Blocco A · sfondo |
| `sbColoreB` | colore | #E63946 |  | Blocco B · sfondo |
| `sbDirezione` | elenco | Verso sinistra | Verso sinistra, Verso destra, Verso il basso, Verso l alto | Scorrimento · direzione |
| `sbDurata` | numero | 0.667 | 0.2-3 | Scorrimento · durata (s, 20 fotogrammi a 30 fps = 0,667) |
| `sbInfluenza` | numero | 0.8 | 0.33-1 | Scorrimento · influenza dell easy ease (almeno 0,7) |
| `sbSfocatura` | numero | 100 | 0-300 | Sfocatura · raggio (px, riferito a 1920 di larghezza; 0 = spenta) |

## Vincoli e avvertenze

- I due blocchi devono riempire il quadro ed essere `position:absolute`.
- La sfocatura è un filtro SVG su elementi DOM: con elementi molto grandi o numerosi costa di più.
- Il raggio del box blur di After Effects è convertito in deviazione standard (≈ 0,45 × raggio): l'aspetto è equivalente, non identico.
- Il video lo usa tra due clip con un adjustment layer: qui l'effetto è sui due blocchi.

## Verifiche eseguite (alla creazione del preset)

- hyperframes check sull'esempio in progetto isolato: ok true, 0 errori (restano outside_safe_zone e line_unread dovuti al testo dell'esempio)
- snapshot a 0,6 · 1,1 · 1,25 · 1,33 · 1,45 · 1,8 s con direzione «sinistra»: scorrimento adiacente, sfocatura orizzontale con picco a 1,33 s, blocco B a riposo a fine corsa

## Non verificato

- fluidità e ritmo in riproduzione (i fotogrammi fissi non li mostrano)
- render MP4 completo e tempo di render
- uso del pannello Variabili nell'app con questo preset
- rapporti d'aspetto diversi da 9:16
- direzioni destra, su e giù (la logica è la stessa ma non le ho viste)

Il preset resta «candidato» finché non è provato su una seconda produzione.
