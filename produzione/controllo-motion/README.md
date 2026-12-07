# Controllo della scheda motion

Il regista compila la scheda. L'animatore collega ogni evento a un cue e riporta i tempi e le aree di testo della composizione. Il revisore esegue il controllo e allega il risultato alla revisione.

```powershell
python produzione/controllo-motion/verifica.py produzione/controllo-motion/esempio-tre-scene.json
```

Usa Python 3 e la libreria standard. Sostituisci il percorso dell'esempio con la scheda della produzione. Lo schema di riferimento è `scena.schema.json`. Il comando restituisce JSON e termina con codice 1 in caso di scheda illeggibile o errori. Con codice 0 il file supera i controlli strutturali. Il revisore valuta ogni avviso in base alla scena.

- Gli intervalli sono espressi in millisecondi assoluti dall'inizio del video. L'estremo finale è escluso. Gli ID dei cue, degli eventi e del testo sono univoci all'interno della rispettiva lista di scena.
- Il cue può essere stimato (`estimated`), verificato ascoltando (`listened`) oppure dimostrativo (`demo`). Per scarti oltre 150 ms, descrivi in `sync_reason` il motivo dell'anticipo o del ritardo.
- Per ogni testo leggibile dichiara intervallo, stringa completa e, quando la geometria è disponibile, `box` in pixel come `[x, y, larghezza, altezza]` dall'angolo in alto a sinistra. Se una collisione è intenzionale, annotala in `overlap_reason` su entrambi i testi.
- Le soglie iniziali segnalano permanenze sotto 650 ms, più di 20 caratteri al secondo e tre scene consecutive con la stessa famiglia di movimento. Sono criteri per la revisione da calibrare con il confronto fra versioni.
- L'esempio riporta tre scene del pilot con cue stimati e aree pianificate. Per una valutazione del video effettivo, aggiorna la scheda con i tempi e le aree osservate. Il comando misura ciò che la scheda dichiara. Sincronismo percepito, fluidità, contrasto, leggibilità su telefono e qualità narrativa richiedono visione e ascolto.
