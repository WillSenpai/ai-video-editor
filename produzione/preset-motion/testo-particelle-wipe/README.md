# Testo in particelle con wipe · preset

Versione 1.0 · 19 novembre 2026 · motore **HyperFrames** · origine: «Particle Transition in After Effects» (7 Minute AE Tutorials), https://www.youtube.com/watch?v=Mc9PMn-TyPY, tempi 0:14-14:30. Studiato con la skill `eyes`.

Il testo si dissolve in particelle con un wipe lineare con piuma (o si compone dalle particelle, in senso inverso). Tre strati di particelle (scie lunghe, getto laterale, vortice breve), turbolenza e colore che passa a un 20% della luminosità.

## Contenuto

| File | A cosa serve |
|---|---|
| `preset.json` | Manifest: parametri con valori predefiniti, mappa dal video, verifiche, limiti |
| `testo-particelle.js` | Il modulo del preset |
| `esempio/index.html` | Composizione minima funzionante, con le Variabili già dichiarate |
| `anteprima/` | Fotogrammi di riferimento (dissolvi.jpg, componi.jpg) |

## Come usarlo in un progetto HyperFrames

1. Copia `testo-particelle.js` in `lib/` del progetto, insieme a `lib/three/` (Three.js) e `lib/gsap.min.js` (stanno in `produzione/claude-code-s1-hyperframes/lib/`).
2. Parti da `esempio/index.html`: porta nel tuo `index.html` lo stile, il clip (canvas#tp (larghezza del quadro, altezza ≥ 2× quella del testo); data-start = inizio del wipe; data-duration = durata del wipe + vita delle particelle), il blocco `<script type="module">` e le Variabili di `data-composition-variables`.
3. Regola `data-start` e `data-duration` del clip sui cue della registrazione. Tempi: totale = durata + vita; esempio con i valori predefiniti: 1,6 + 1,2 = 2,8 s.

## Cosa fa rispetto al video

| Nel video (After Effects) | Nel preset |
|---|---|
| Linear Wipe con sfumatura (feather 50), keyframe con easy ease | maschera del testo con fronte che avanza e piuma (`piuma`, `durata`, `angolo`) |
| Particle Systems II ×3 (first, second, third effect) | tre strati: scie lunghe (longevità 4), getto laterale («Jet Sideways», sfocatura 2), vortice breve («Twirly», longevità 1, opacità oscillante) |
| Source alpha inheritance | le particelle nascono dai pixel del testo, nell'istante in cui il fronte li attraversa |
| Producer: posizione X da 0 a larghezza, raggio Y 13-50, wiggle | fronte che attraversa tutto il testo; grana casuale sul fronte |
| Physics: velocity 0,3, inherent velocity 30/45, gravity −0,3 (verso l'alto), resistance 20 | vento (`vento`) dietro al fronte e leggermente in alto, con cono di dispersione |
| Turbulent Displace: amount 35, size 100, complexity 3, evolution = tempo × 135, random seed = indice × 3 | rumore simplex a due ottave (`turbolenza`); seme diverso per strato |
| Birth color = colore del testo, Death color = birth × 0,2 | colore del testo → 20% della luminosità lungo la vita |
| Drop Shadow (distanza 50, morbidezza 70-150, opacità 50-100%) | ombra CSS opzionale sul canvas (`tpOmbra`) |

## Parametri (pannello Variabili)

| Id | Tipo | Predefinito | Intervallo | Effetto |
|---|---|---|---|---|
| `tpTesto` | testo | Testo di esempio |  | Testo · contenuto (a capo con ·) |
| `tpFont` | elenco | Archivo Black | Archivo Black, Inter, Playfair Display, Space Mono, EB Garamond, Oswald, Montserrat, JetBrains Mono | Testo · font |
| `tpDimensione` | numero | 78 | 20-220 | Testo · dimensione (px) |
| `tpColore` | colore | #7FE3FF |  | Testo · colore (le particelle nascono da qui) |
| `tpModo` | elenco | Dissolvi in particelle | Dissolvi in particelle, Componi da particelle | Effetto · direzione |
| `tpDurata` | numero | 1.6 | 0.3-6 | Wipe · durata del fronte (s) |
| `tpPiuma` | numero | 0.12 | 0.01-0.6 | Wipe · piuma (sfumatura, frazione del testo) |
| `tpAngolo` | numero | 0 | -180-180 | Wipe · direzione (gradi, 0 = da sinistra a destra) |
| `tpVita` | numero | 1.2 | 0.2-6 | Particelle · vita dopo il distacco (s) |
| `tpIntensita` | numero | 1 | 0-2.5 | Particelle · luminosità |
| `tpScie` | numero | 1 | 0-4 | Particelle · lunghezza delle scie |
| `tpVento` | numero | 1 | 0-2.5 | Particelle · vento |
| `tpTurbolenza` | numero | 1 | 0-2.5 | Particelle · turbolenza (Turbulent Displace) |
| `tpQualita` | elenco | Media (106k) | Bassa (38k), Media (106k), Alta (212k) | Particelle · quantità |
| `tpMisto` | elenco | Additivo (luminoso, per fondi scuri) | Additivo (luminoso, per fondi scuri), Normale (per fondi chiari) | Particelle · fusione |
| `tpOmbra` | elenco | Con ombra | Con ombra, Senza ombra | Testo · ombra |

## Vincoli e avvertenze

- Il motore di After Effects (Particle Systems II) non è riproducibile: sono replicati i principi visivi e i parametri principali, non il risultato pixel per pixel.
- Il canvas deve avere margine attorno al testo: le particelle sfumano da sole vicino ai bordi del canvas (12% del lato minore).
- La sorgente è solo testo; per un logo vedi il preset «smaterializzazione-logo-3d».
- Particelle additive: su fondi chiari usare la fusione «Normale».
- «Componi» dura quanto «Dissolvi» (durata del wipe + vita delle particelle); il testo è completo solo alla fine del clip.
- Il testo va rasterizzato dopo il caricamento del font: la funzione è asincrona.

## Verifiche eseguite (alla creazione del preset)

- hyperframes check sull'esempio in progetto isolato: ok true, 0 errori di lint, 0 errori di runtime (restano canvas_content_at_edge e first_frame_empty)
- snapshot a 1,4 · 2,0 · 2,6 s in modo «Dissolvi» e a 0,9 · 1,6 · 2,4 · 3,3 s in modo «Componi»: testo ciano con ombra, pennacchio piumato dietro al fronte, bordi del canvas senza taglio netto, fotogramma finale pulito
- tre difetti trovati e corretti in prova: testo bianco invece del colore scelto; banda bianca sovraesposta; pennacchio tagliato dal bordo del canvas

## Non verificato

- fluidità e ritmo in riproduzione (i fotogrammi fissi non li mostrano)
- render MP4 completo e tempo di render
- uso del pannello Variabili nell'app con questo preset
- rapporti d'aspetto diversi da 9:16

Il preset resta «candidato» finché non è provato su una seconda produzione.
