# Apertura cinematografica CRT

Apri index.html in Chrome. Il file contiene anche la registrazione e funziona offline. La nuova apertura va da 00:00.000 a 00:09.230. Le scene successive, la trascrizione e l’audio della versione voce V3 sono identici. Durata 01:26.710.

- **Stile Lemo-Opuscar `lemo/ascii-crt`**. Il progetto di Lemomo (LemoLab) fornisce lo shader CRT di TRANQUILITY.LOG, `styles/ascii-crt/demo/crt.js`. Il codice MIT è incorporato nell’anteprima con il suo avviso di licenza. Lo shader tratta la grafica originale, produce la sequenza di accensione del display e mappa intensità in fosforo ambra e blu. I contenuti della demo e il font VT323 non sono incorporati. Riferimento locale: ../repertorio-lemo-opuscar/sorgenti/styles/ascii-crt/DEMO.md.
- **Ricetta Freefield `cinema-video/moves/06`**, Crash zoom. La funzione eseguibile `sampleMotion` calcola la curva e la scala a ogni fotogramma (da 00:00.650 a 00:01.440). La scala viene attenuata a circa 1,14× e applicata al testo nel monitor. Avviso MIT incluso. Riferimento locale: ../repertorio-motion-freefield/RICETTE.md.
- **Storyboard**. Menu separati per scena e componente. Cinque elementi nell’apertura. I cue di Claude, Code, domanda e risposta usano la registrazione montata. Tempi automatici da verificare all’ascolto.

Verifica Chrome headless offline sui cue 00:00.120, 00:00.310, 00:00.650, 00:01.350, 00:02.800, 00:03.800, 00:09.200 e 00:10.000. Controllati shader WebGL2, menu con cinque elementi, leggibilità dell’inquadratura a 00:02.300, e transizione alla seconda scena. A parità di browser, i dati audio incorporati e il codice delle scene successive coincidono con la voce V3. L’anteprima dispone di una resa Canvas 2D per browser senza WebGL2. Nessun render video.

## Mix di anteprima

Voce V3 con effetti uisfx Cinematic (CC0). Cue in secondi: 0.000 open (-26 dB), 0.650 focus (-29 dB), 3.590 connect (-28 dB), 14.850 open (-29 dB), 30.650 complete (-29 dB), 41.700 forward (-29 dB), 59.715 check (-30 dB), 62.065 error (-31 dB), 66.545 check (-29 dB). Prova da riascoltare. Conservata la voce V3 separata.

Mix aggiornato con produzione/claude-code-cinema-apertura-crt/mix.py: voce compressa e rialzata, nove cue uisfx (CC0) rialzati, base locale public/music-will.wav già usata dal progetto. Ascolto di bilanciamento e verifica della provenienza della base prima della consegna finale.

## CRT a pieno quadro e didascalie

Il terminale usa tutto il fotogramma verticale 540 × 960 e conserva margini interni per testo, trama e collegamenti ai file. Le didascalie usano monospace in apertura, un carattere sans serif nei passaggi dimostrativi e Georgia nelle scene di transizione e chiusura. L’accento cromatico segue il tono della scena e identifica la parola pronunciata. Sul cue «dipende» l’accento passa dall’ambra all’azzurro con il fosforo del monitor. Le righe rispettano la larghezza utile misurata in pixel. L’avanzamento della voce non sposta le parole del gruppo corrente.

Chrome ha verificato tutte le parole temporizzate, attraversato le sette scene e caricato l’anteprima con shader WebGL2 e ripiego Canvas 2D. Anche la pagina della composizione HyperFrames è stata aperta da file e verificata in Chrome. Nessun render video.
