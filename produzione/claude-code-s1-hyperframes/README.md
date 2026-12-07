# Claude Code · scena 1 · HyperFrames

18 novembre 2026. 540×960, `data-fps` 100, 00:00.000–00:09.230. Sostituisce la V3 Remotion (`../claude-code-s1-motion-v3/`), che resta come riferimento non più mantenuto: una sola sorgente modificabile. Prova isolata: **nessun render video né esportazione**, solo anteprima e fotogrammi statici.

**La sorgente è `index.html`.** È stato generato una sola volta da una tabella di cue; da qui in poi si modifica nell'app HyperFrames o a mano. Non rigenerarlo: sovrascriverebbe le modifiche.

## Aprire e modificare

```powershell
npx hyperframes preview produzione/claude-code-s1-hyperframes
```

(oppure l'app desktop di HyperFrames, `npx hyperframes open`). Per fermare un'anteprima in background: `npx hyperframes preview produzione/claude-code-s1-hyperframes --stop`.

- **Timeline.** Ogni elemento è un clip di primo livello con etichetta (`data-timeline-label`) e corsia propria (`data-track-index`): 0 voce · 1-3 campi di colore · 4-6 gradienti fluidi · 7-9 forme · 10-12 filtri Freefield · 13 logo 3D · 14-27 le 14 parole. Spostare o ridimensionare un clip cambia `data-start` e `data-duration`, che sono la fonte dei tempi: l'animazione li legge dal DOM. Le fasi del logo seguono i clip «È» (spinta) e «Dipende» (dissoluzione).
- **Pannello Variabili** (69 valori, numerati per gruppo):
  - 01 palette (6 colori);
  - 02-05 testi per momento: colore, font (8 famiglie) e dimensione per Claude, Code, domanda, «migliore», «IA?», «Dipende» (prima e dopo il cambio), caption, «farci.», chiusura, «persone?»;
  - 06 movimento dei testi: easing e durata di ingresso e uscita, cambio di font;
  - 07 sfondo: easing e durate di ingresso e uscita, gradienti, forme;
  - 08 filtri Freefield per momento (6 correzioni colore e 5 look Mixed Media, con texture e intensità);
  - 09 interruttori degli strati; 10 adattamento delle righe all'area sicura (80%).
- **Cambi di font/colore/dimensione.** Sul cue indicato da `data-swap` un secondo strato sostituisce il primo con un wipe: «migliore» (1,57 s) serif corsivo rame, «IA?» (2,09 s) monospazio, «Dipende» (3,97 s) corsivo avorio più grande, «farci.» (4,70 s) rame, «persone?» (6,99 s) serif corsivo accentato.
- **Lettere singole** solo su «Dipende», con ritardi ricavati dalla durata parlata (3,59-3,97 s). Tutto il resto è per parola, come da `kinetic-typography` e dalla regola dei cue.

## Logo 3D e particelle

- **Dissolvenza d'ingresso:** il clip parte con opacità 0 al secondo 0 e arriva al 100% a 0,15 s (tween sul clip, quindi segue lo spostamento del clip; durata ed easing nel gruppo 11 delle Variabili).
- **Smaterializzazione, conclusa prima del cambio di scena:** il solido si consuma in 0,85 s (da 3,59 s) e ogni particella vive al massimo 0,7 s dopo il distacco, quindi tutto è finito intorno ai 4,8-5,1 s, prima che entri il campo avorio (5,1 s). Il logo non viene più tagliato dall'alto verso il basso. Una soglia per punto, che avanza da destra verso sinistra e che il rumore a due scale rende irregolare e granulosa, è condivisa dal solido e dalle particelle: il solido si consuma per frammenti con un bordo incandescente e, nell'istante in cui un frammento sparisce, da lì si stacca la particella corrispondente.
- **Particelle:** 140.000 in tre strati (granelli, scie allungate nella direzione del moto, bagliore; 47.000 con «Bassa», 280.000 con «Alta»), con vento verso l'alto a destra e due ottave di turbolenza coerente. Colore dal caldo al rame al ruggine, poi dissolvenza. Luminosità, lunghezza delle scie, vento, durata del solido, vita delle particelle e quantità si regolano nel gruppo 11; il moto si adatta alla durata scelta (fine delle particelle = 3,59 + durata/1,08 + vita; se la allunghi, allunga anche il clip).
- **Durata del clip:** 5,1 s (prima 4,71 s con particelle che vivevano fino a circa 8,3 s e sparivano di colpo: era un mio difetto nel porting dalla V2; poi, su richiesta di William, la dissoluzione è stata accorciata da circa 4,8 s a circa 1,5 s).
- **Riferimento:** il tutorial «Particle Transition in After Effects» (canale 7 Minute AE Tutorials), analizzato con la skill `eyes` (`claude-eyes`, installata globalmente per Claude Code). Ho preso i principi visivi (erosione a grani con fronte irregolare, pennacchio denso di particelle fini allungate dal moto, nucleo luminoso che si dirada), non risorse del video: l'implementazione è originale, in Three.js. Il rumore simplex è di Ian McEwan (Ashima Arts, licenza MIT).

## Sfondo animato

Campi carbone, rame e avorio con wipe di ingresso e uscita; tre gradienti fluidi su percorsi `sine.inOut` agganciati ai momenti; anello, barre e punti che compaiono sui cue; sopra, un filtro Freefield per momento (Warm vintage film, Cold noir, Golden hour) applicato con `backdrop-filter` solo allo sfondo, mai a logo e testi.

## Verifiche eseguite

- `npx hyperframes check`: `ok: true`, 0 errori, 0 avvisi di lint, **contrasto 15 testi su 15 superati**, layout senza avvisi. Restano 2 avvisi sui tempi di lettura di «a tante» e «persone?» (regole pensate per l'ultima riga di un film intero, qui i tempi seguono la voce) e 2 su una funzione di Three.js dichiarata deprecata.
- **WebGL**: il logo 3D, la dissoluzione e le particelle si generano correttamente con la GPU (verificato con `check` e `snapshot`).
- `snapshot` ispezionato visivamente in più giri su 17 istanti diversi: ha trovato e fatto correggere il titolo troppo largo, le righe non allineate sulla linea di base, un `<svg>` non nascosto e il logo vuoto al fotogramma 0 (che è la miniatura del video).
- **Variabili**: una copia di prova con colore del campo, font e interruttori cambiati ha prodotto una scena diversa come atteso (campo blu, strati spenti, testo verde).
- **Spostamento dei clip**: in una copia ho spostato «Dipende» di +0,5 s; a 3,75 s il logo è ancora intero e la parola non c'è, a 4,3 s lettere e dissoluzione sono iniziate, a 4,9 s la parola è già nel corsivo serif. Lettere, cambio di font (`data-swap`, in secondi dall'inizio del clip) e logo seguono il clip; le caption restano ai loro cue.
- **Render software** (`--no-browser-gpu`, senza GPU, come un render di produzione): logo 3D, particelle, font e filtri corretti a 0,9 s e 4,5 s.
- `controllo-motion/verifica.py` su `scheda.json`: codice 0, 14 cue, 19 eventi, 0 errori, 0 avvisi (aree dei testi non dichiarate, quindi collisioni non controllate dallo script).
- Fotogrammi in `stills/` (0 · 0,075 · 0,15 · 0,9 · 2,4 · 3,7 · 3,95 · 4,2 · 4,45 · 4,7 · 5,1 · 6,0 s): mostrano la dissolvenza d'ingresso e la smaterializzazione. Con il nuovo effetto `check` dà ancora `ok: true`; l'avviso `first_frame_empty` è voluto (opacità 0 al fotogramma 0, quindi la miniatura del video è vuota) e `canvas_content_at_edge` è il pennacchio che esce dal bordo destro.

## Non verificato

- **Movimento e voce**: i fotogrammi fissi non mostrano fluidità né sincronismo; l'ascolto con la voce è a carico di William. I tempi dei cue sono **stimati**.
- **Interfaccia dell'app**: non ho visto le etichette delle corsie né il pannello Variabili. In modalità headless l'app mostra solo l'intestazione e il pannello centrale resta vuoto. Che lo Studio mostri `data-timeline-label` deriva dalla lettura del codice della CLI, non da una schermata; l'uso del pannello Variabili è provato solo indirettamente (copia con valori diversi).
- **Altri font**: verificati compilati solo Archivo Black, Inter, Playfair Display, Space Mono; gli altri quattro (EB Garamond, Oswald, Montserrat, JetBrains Mono) sono incorporati dal compilatore ma non ne ho visto il risultato. Il comando `compare`, che non compila, mostra il font di ripiego.
- **Render MP4**: non fatto. `check` non sostituisce la prova del render.
- **Prima di toccare di nuovo la scena**: William può averla modificata nell'app; esegui `npx hyperframes catch-up` o `npx hyperframes history --since mine` e parti da lì, perché `index.html` è l'unica sorgente.
- **Rete**: la CLI controlla gli aggiornamenti (disponibile 0.9.68, **non installata**; il progetto usa 0.9.34) e i pesi dei font vengono scaricati da Google Fonts e messi in cache nella cartella utente di HyperFrames, la prima volta.
- **Pipeline**: eccezione alla regola di `pipeline-video-v2.md` (Remotion come motore). Il montaggio dovrà importare il clip renderizzato; da decidere dopo l'approvazione.

## File

`index.html` (sorgente) · `crea-scheda.cjs` (ricostruisce `scheda.json` dai tempi dei clip dopo le modifiche nell'app: `node produzione/claude-code-s1-hyperframes/crea-scheda.cjs`) · `lib/` (`logo3d.js`, Three.js, GSAP locali) · `assets/` (`voce.m4a` copia di lavoro dell'audio, `freefield/`) · `hyperframes.json` · `scheda.json` e `verifica.json` · `stills/`.
