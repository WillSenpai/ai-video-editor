# Preset motion

Libreria dei preset di animazione da riutilizzare nelle produzioni. Ogni preset è una cartella autosufficiente: si copia nel progetto e si adatta, senza dipendere dalla scena da cui è nato. Indice leggibile dalle macchine: `indice.json`.

## Preset disponibili

| Preset | Motore | Cosa fa | Stato |
|---|---|---|---|
| [`smaterializzazione-logo-3d`](smaterializzazione-logo-3d/README.md) | HyperFrames | Logo 3D con dissolvenza d'ingresso e smaterializzazione in particelle fluide (140.000, tre strati) | v1.0 · fotogrammi verificati, movimento da valutare |
| [`testo-particelle-wipe`](testo-particelle-wipe/README.md) | HyperFrames | Testo in particelle con wipe: il testo si dissolve in particelle con un wipe lineare con piuma (o si compone dalle particelle, in senso inverso) | v1.0 · fotogrammi verificati, movimento da valutare |
| [`testo-scorrimento-sfocatura`](testo-scorrimento-sfocatura/README.md) | HyperFrames | Scorrimento con sfocatura direzionale: due blocchi (testo o schermate) scorrono uno dentro l'altro in 20 fotogrammi, con easy ease ad alta influenza e sfocatura solo nella direzione del moto | v1.0 · fotogrammi verificati, movimento da valutare |
| [`testo-casella-adattiva`](testo-casella-adattiva/README.md) | HyperFrames | Casella di testo adattiva: una casella che misura il testo e si adatta, con padding generale e per lato, angoli arrotondati attivabili uno per uno e forma uniforme o ellittica | v1.0 · fotogrammi verificati, movimento da valutare |
| [`testo-burst-pop`](testo-burst-pop/README.md) | HyperFrames | Burst pop su una parola: raggi che esplodono attorno a una parola e ricadono, per dare enfasi | v1.0 · fotogrammi verificati, movimento da valutare |

## Come si aggiunge un preset

Crea `produzione/preset-motion/<nome-in-minuscolo-con-trattini>/` con:

1. `preset.json`: `id`, `nome`, `versione`, `data`, `motore`, `origine`, `descrizione`, `file`, `dipendenze`, `parametri` (id, tipo, valore predefinito, intervallo), `clip`, `tempi`, `verifiche` (eseguite e non), `limiti`, `crediti`.
2. I file del preset (codice, stili, asset) senza percorsi assoluti.
3. `esempio/`: una composizione minima che usa il preset, provata con `check` e `snapshot` prima di dichiarare il preset pronto.
4. `anteprima/`: fotogrammi di riferimento (immagini; nessun video senza l'approvazione di William, vedi `flusso-produzione/revisione-prima-export.md`).
5. `README.md` del preset: uso passo per passo, tabella dei parametri, vincoli, verifiche eseguite e **non** eseguite.

Poi aggiungi una riga a questa tabella e una voce a `indice.json`. Un preset resta «candidato» finché non è provato su una seconda produzione (regola del registro miglioramenti). Dopo ogni modifica incrementa `versione` e annota il cambiamento nel README del preset.

## Regole comuni

- Tutto è funzione pura del tempo locale; nessun clock indipendente, nessun `Math.random()` senza seme.
- I tempi seguono i cue della registrazione effettiva; i valori predefiniti sono proposte, non vincoli.
- Licenze e crediti di ogni risorsa esterna nel `preset.json` e nel README.
- Nessun dato privato (registrazioni, credenziali) dentro un preset.

## Non realizzati

Dai video studiati il 19 novembre 2026 restano fuori, perché non sono per i testi: sfondo a raggi «Sunburst» (video 2, 0:32-1:28), effetto «Circle» come maschera alfa (3:45-5:34), «Composition Border» (6:01-7:24). Si possono aggiungere con la convenzione sopra.
