# Confronto A/B · motion-design e animation-principles

18 novembre 2026. Scena S1 «Claude Code» (cue reali del pilot: Claude 00:00.690, Code 00:01.210, «È davvero» 00:01.550, «migliore» 00:02.190, «dipende» 00:04.490). Tempi dei cue **stimati**, non verificati all'ascolto.

## Come guardarlo

Apri `ab.html` in Chrome: due telefoni affiancati (A e B), cursore del tempo, pulsanti sui cue, voce del pilot (`../../motion-system/pilot/voce.m4a`, non duplicata) e riquadro delle aree sicure. `?v=A` o `?v=B` mostrano una variante sola; `?t=2.45` blocca un istante. Nessun render video: solo HTML e fotogrammi statici, come richiede `revisione-prima-export.md`.

## Cosa varia e cosa no

Restano uguali: composizione, testi, colori, tecnica di reveal (maschera, la più robusta secondo `kinetic-typography`), cue, deriva ambientale. Cambiano soltanto i valori prescritti dalle due skill.

| Parametro | A · motion-design (archetipo Corporate) | B · animation-principles |
|---|---|---|
| Curva d'ingresso | (0.2, 0, 0, 1) per tutto | (0.16, 1, 0.3, 1) |
| Titoli Claude, Code | 300 ms | 440 ms |
| Domanda, per parola | 340 ms, stagger 70 ms | 480 ms, stagger 60 ms |
| Risposta | 360 ms | 500 ms |
| Enfasi «migliore» | scala +3 %, 240 ms, sul cue | anticipazione 90 ms (scala 0,96), pop +8 %, assestamento 210 ms; parte 90 ms prima del cue |
| Sottolineatura di Code | subito dopo l'atterraggio | 60 ms dopo l'atterraggio (follow-through) |
| Uscita domanda | 250 ms, curva (0.3, 0, 1, 1) | 250 ms, curva (0.7, 0, 0.84, 0) |

Le due skill coincidono in gran parte: l'1/3 di distanza e simultaneità, i tre livelli primario/secondario/ambient, i 12 principi Disney e le tabelle di spring sono presenti in entrambe. Le differenze reali sono i valori numerici, il tetto dello stagger (A sotto 500 ms, B circa 800 ms) e le sezioni su beat-sync e Graph Editor di After Effects di B, non pertinenti a Remotion e alla voce.

## Esiti oggettivi

- **Determinismo** (`ab.html?test=1`, Chrome headless): stato identico dopo ricerca in avanti, all'indietro e in ordine sparso su 9 istanti; tutti gli elementi nascosti un istante prima di ogni cue (00:00.680, 00:01.200, 00:01.540). A 00:02.180 la scala dell'enfasi è A 1,000 e B 0,960, quindi l'anticipazione di B è reale.
- **`controllo-motion/verifica.py`** su `scheda-A.json` e `scheda-B.json`: codice 0, 0 errori, 0 avvisi, 5 cue stimati, 6 eventi ciascuna. Il controllo misura solo ciò che la scheda dichiara: **non distingue A da B**.
- **Fotogrammi** in `stills/ab-t<secondi>.png` (0,68, 0,90, 1,50, 2,00, 2,45, 4,80). Un primo giro ha mostrato la sottolineatura nel posto sbagliato; corretto e rigenerato.

## Non misurato (richiede William)

Fluidità percepita, sincronismo con la voce, ritmo, qualità dell'enfasi, leggibilità su telefono reale. I fotogrammi statici non mostrano il movimento. Tempo di generazione, token e numero di revisioni non sono confrontabili: le due varianti sono state scritte da me applicando i valori delle skill, non prodotte dall'agente Animazione, che al momento ha raggiunto il limite d'uso Codex (vedi `produzione/animazione-skills-collaudo.md`).

## Scheda di valutazione (da compilare dopo la visione con audio)

Scala 1 (ostacola) · 5 (funziona chiaramente). Lasciare «da verificare» se manca la riproduzione con audio.

| Criterio | A | B |
|---|---|---|
| Chiarezza | da verificare | da verificare |
| Ritmo | da verificare | da verificare |
| Leggibilità su telefono | da verificare | da verificare |
| Sincronismo con la voce | da verificare | da verificare |
| Qualità dell'enfasi su «migliore» | da verificare | da verificare |

## Raccomandazione provvisoria

Tenere **solo motion-design**, già collegata e quasi equivalente. Se dopo la visione l'enfasi di B (anticipazione di 90 ms prima della parola, poi pop) risulta migliore, non installare una seconda skill concorrente: aggiungere quell'unica regola alle istruzioni dell'agente. Solo se B vince su più criteri si installa col CLI (`npx skills add https://github.com/iart-ai/motion-design-skills --skill animation-principles -a codex`) e si rimuove motion-design dal blocco.

## Provenienza

`skill-B-animation-principles/` è una copia di riferimento di `iart-ai/motion-design-skills`, commit `b85e50c4cef5ff17aa2187a10d49d2dae9226c74`, licenza MIT. Sta fuori da `.agents/skills` di proposito: Codex scopre automaticamente le skill in quella cartella e la attiverebbe in concorrenza con motion-design fuori dal test.
