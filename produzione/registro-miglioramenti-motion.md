# Registro miglioramenti motion

Compilare dopo la revisione effettiva di ogni video; distinguere osservazioni da proposte.

| Data e video | Scena / tempo | Tecnica e obiettivo | Risultato osservato e metodo di verifica | Feedback | Prossima modifica / decisione di riuso |
|---|---|---|---|---|---|
| Da compilare | — | — | — | — | — |

### Confronto V2 · Claude Code

Riferimento: export/claude-code-versione-attuale-2026-11-14.mp4. Per ciascuna scena registrare il timestamp, il confronto con il riferimento e il riscontro di William. Valutare ogni criterio da 1 (ostacola la comprensione) a 5 (funziona chiaramente). Lasciare «da verificare» quando manca la riproduzione con audio.

| Scena / punto | Chiarezza | Ritmo | Leggibilità | Sincronismo | Evidenza e decisione |
|---|---|---|---|---|---|
| Apertura · 00:01.210 | Da verificare | Da verificare | Da verificare | Da verificare | Controllare se le parole e la domanda guidano lo sguardo. |
| Pagina web · 00:27.890 | Da verificare | Da verificare | Da verificare | Da verificare | Controllare se il cambiamento della pagina si collega alla modifica del file. |
| Limiti · 01:13.410 | Da verificare | Da verificare | Da verificare | Da verificare | Controllare se la correzione coincide con la voce e resta leggibile. |

Una tecnica resta candidata finché William può confrontarla con il riferimento. Registrare un secondo tema prima di promuoverla a tecnica di riuso.

Osservazioni sui fotogrammi della variante V2:

- 00:03.200: domanda, nome e sottotitoli occupano fasce distinte. Un fotogramma non mostra l'ordine di entrata.
- 00:31.600: le tre azioni sono leggibili in sequenza. Nel primo campione le schede coprivano la pagina. Revisione: schede spostate a destra e cambio di colore e altezza della sezione principale al cue «modificare». Verificare la relazione causa-effetto in riproduzione.
- 01:14.000: barratura e stato «Da verificare» si distinguono. Il momento dell'accento va controllato con audio.

La scheda dimostrativa supera il controllo strutturale. La valutazione comparativa con audio, il feedback di William e la prova su un secondo tema sono ancora aperti.


## Integrazione dei repertori del 15 novembre 2026

- Freefield. Verificati 1.059 ID, 77 ricette, quattro transizioni e corrispondenza tra campionamento a secondi e a frame. Lemo-Opuscar. Verificate 100 schede e 3.840 impronte dei sorgenti. I cataloghi sono consultabili. L'adozione delle singole tecniche dipende dal confronto editoriale per scena.
- DeepFilterNet 0.5.6 con modello DeepFilterNet3 ONNX. Prova sui primi 12 secondi di Registrazione in corso.m4a e sullo stesso estratto con rumore rosa aggiunto. Preservati 576.042 campioni per canale a 48 kHz, due canali. Ritardo relativo stimato pari a zero nelle tre finestre misurate. Nella variante rumorosa, pausa tra 00:00.100 e 00:00.750 da −46,21 a −56,06 dBFS RMS. L'ascolto comparativo deve confermare attacchi, consonanti e naturalezza prima di selezionare il trattato.
- Openverse. Ripiego sulla libreria locale verificato con risposta HTTP 403 simulata. La disponibilità della ricerca reale rimane separata dall'esito del ripiego.
- Verificate via API le istruzioni dei sei ruoli Paperclip e da Ubuntu la leggibilità della guida e dei repertori nella cartella condivisa. Le due produzioni e le anteprime sono documentate in collaudo-pipeline/README.md.

- Chrome a 390 × 844. Sul ciclo economico, a 00:19.602, il secondo settore ha lo stesso stato in riproduzione e ricerca sulla timeline. Su Claude Code, a 00:02.292, scala e opacità della domanda coincidono. Controllati due fotogrammi, a 00:19.730 e 00:02.430 rispettivamente. Il controllo automatico era silenziato. La verifica manuale di pronuncia, ritmo e corrispondenza con gli accenti resta pendente.
- Audio in modalità preparazione. Esecuzione reale con indice Real SFX, ricerca Openverse e analisi Earshot leggera. La ricerca generica ha restituito 10 candidati. Verificato in prova a secco un cue Real SFX a 00:01.300. Windows ha bloccato una DLL di Earshot usata dall'analisi completa. Il mix completo e il relativo ascolto restano da verificare dopo approvazione.

### Confronto A/B del 18 novembre 2026 · motion-design contro animation-principles

Scena S1 Claude Code, cue reali stimati, stessa composizione e stessa tecnica di reveal; varia solo il set di valori delle due skill. Dettagli, parametri e scheda di valutazione in `collaudo-pipeline/ab-animation-principles/README.md`.

- **Osservazioni (misurate):** stato identico avanti, indietro e in ordine sparso su 9 istanti; tutto nascosto un istante prima di ogni cue; `verifica.py` su entrambe le schede con 0 errori e 0 avvisi (non distingue le varianti). Differenze di valori: titoli 300 ms (A) contro 440 ms (B), domanda 340 contro 480 ms, enfasi +3 % sul cue contro anticipazione di 90 ms e pop +8 %.
- **Non valutato:** fluidità, sincronismo con la voce, ritmo e qualità dell'enfasi. Servono visione e ascolto di William; tutte le celle sono «da verificare». Le varianti sono state scritte applicando i valori delle skill, non prodotte dall'agente Animazione (limite d'uso Codex raggiunto).
- **Proposta, non decisione:** tenere motion-design; se l'enfasi di B piace, aggiungere alle istruzioni dell'agente la sola regola dell'anticipazione di 90 ms invece di installare una seconda skill concorrente. Un solo tema finora: prima di promuovere una tecnica serve un secondo tema.

### S1 Claude Code V3 · tipografia cinetica (18 novembre 2026)

Cartella `claude-code-s1-motion-v3/`. Blocchi per parola sui cue di `words.json`, reveal a maschera, parola eroe «Dipende» sulla dissoluzione del logo. Solo fotogrammi statici, nessun render video.

- **Osservazioni (misurate):** `verifica.py` con 0 errori e 0 avvisi (aree dei testi non dichiarate, quindi collisioni non controllate dallo script); render dello stesso fotogramma identico byte per byte. L'ispezione visiva ha trovato e fatto correggere due difetti: contatto fra gamba del logo e prima riga della domanda (3,30 s) e punte dei blocchi che sporgevano dalla maschera (6,00 e 7,00 s).
- **Da verificare:** fluidità, sincronismo con la voce, leggibilità su telefono, confronto con la V2 in riproduzione. Tutte le valutazioni 1-5 restano «da verificare».
- **Riuso:** la tecnica resta candidata finché non c'è il confronto con William e un secondo tema.

### S1 Claude Code in HyperFrames (18 novembre 2026)

Cartella `claude-code-s1-hyperframes/`, che sostituisce la V3 Remotion come unica sorgente. Richieste di William: elementi distinti e modificabili nella timeline, sfondo animato con ingressi e uscite con easing, testi che cambiano colore, dimensione e font per momento, filtri Freefield. Eccezione alla regola di `pipeline-video-v2.md` (Remotion come motore) per la sola scena 1.

- **Osservazioni (misurate):** `hyperframes check` con `ok: true`, 0 errori, contrasto 15 testi su 15 superati; WebGL (logo 3D e particelle) funzionante con la GPU; `verifica.py` con 0 errori e 0 avvisi (aree dei testi non dichiarate). L'ispezione dei fotogrammi ha fatto correggere titolo troppo largo, righe non allineate sulla linea di base e miniatura vuota al fotogramma 0. Una copia con variabili cambiate ha prodotto una scena diversa come atteso.
- **Non valutato:** fluidità, sincronismo con la voce, ritmo; uso reale di timeline e pannello Variabili nell'app; render MP4. Tutte le valutazioni 1-5 restano «da verificare».
- **Da decidere:** come il montaggio importa il clip HyperFrames nella produzione Remotion, e se l'eccezione diventa regola dopo un secondo tema.

**Aggiornamento del 19 novembre 2026 · logo e particelle.** Su richiesta di William: dissolvenza d'ingresso del clip del logo (opacità 0 → 100% in 0,15 s), particelle più fluide e dettagliate, smaterializzazione vera al posto del taglio dall'alto, con riferimento il tutorial «Particle Transition in After Effects» analizzato con `eyes`.
- **Osservazioni (misurate):** `check` con `ok: true` e contrasto 15/15; soglia di dissoluzione condivisa fra solido e particelle (frammenti che si consumano con bordo incandescente, particelle che si staccano nello stesso istante); 140.000 particelle in tre strati con flusso a due ottave; render con `--no-browser-gpu` riuscito. Su richiesta di William la smaterializzazione è stata accorciata (solido 0,85 s, particelle fino a 0,7 s dal distacco): conclusa intorno ai 4,8-5,1 s, prima del cambio di scena a 5,1 s, controllato a 4,45, 4,7, 4,95 e 5,1 s. Tre giri sui fotogrammi: il primo era sovraesposto (bianco), con scie in tutte le direzioni e fronte che attraversava il corpo; ora il fronte va da destra a sinistra con il vento verso destra. Trovato e corretto anche un difetto precedente: il clip durava 4,71 s e le particelle sparivano di colpo.
- **Non valutato:** fluidità e velocità del movimento (i fotogrammi fissi non lo mostrano), somiglianza percepita con il riferimento in riproduzione, tempo di render completo, resa su fondi diversi dal rame e dall'avorio. Le valutazioni 1-5 restano «da verificare».

### Preset di testo e skill 3D dai video di riferimento (19 novembre 2026)

Studiati con `eyes` quattro video: Particle Transition (testo in particelle), 5 Motion Graphic Tricks, 4 After Effects Transitions e The ONLY Video You NEED About (3D CAMERA). Creati quattro preset di testo in `preset-motion/` e la skill `montaggio-video-3d` (con modulo Three.js ed esempio).
- **Osservazioni (misurate):** ogni preset e l'esempio della skill sono stati assemblati in un progetto isolato con i soli file del preset e provati con `hyperframes check` (0 errori) e `hyperframes snapshot`. In prova sono stati trovati e corretti: testo bianco invece del colore scelto, banda sovraesposta e taglio del pennacchio al bordo del canvas (particelle), raggi che attraversavano la parola (burst).
- **Non valutato:** fluidità e ritmo in riproduzione di tutti i preset, direzioni dello scorrimento diverse da «sinistra», segni delle rotazioni della camera rispetto ad After Effects, render MP4. Tutte le valutazioni 1-5 restano «da verificare». I preset restano candidati finché non sono provati su una seconda produzione.

### S1 Claude Code con camera 3D e preset (19 novembre 2026)

Cartella `claude-code-s1-hyperframes-3d/` (la versione precedente resta intatta). Aggiunti: camera 3D DOM con 6 movimenti come clip della timeline (rivela, parallasse, whip, rientro, pullOut, respiro; ricette cambiabili dal pannello Variabili), preset `testo-burst-pop` su «Dipende» e `testo-casella-adattiva` dietro la didascalia.
- **Osservazioni (misurate):** `check` con `ok: true`, 0 errori. Dai fotogrammi: i movimenti si accumulavano e tagliavano «Dipende» e la chiusura; corretto con `ritorno()` (clip «rientro»). Prima correzione anche di un conflitto fra `transform` di GSAP e camera (casella animata con `clipPath`).
- **Non valutato:** fluidità dei movimenti in riproduzione, intensità della whip (0,5 s), render MP4. `testo-particelle-wipe` e `testo-scorrimento-sfocatura` non usati: le parole hanno già reveal a maschera e il loro scambio sui cue.
