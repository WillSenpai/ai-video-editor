# Qualità della voce — 12 novembre 2026

## Riscontri
- William segnala errori all'inizio di ogni clip e una voce troppo robotica, monotona e poco discorsiva. Chiede variazioni di tono coerenti con le parole.
- La generazione continua con lingua italiana esplicita e 32 passaggi è stata proposta all'ascolto. William segnala che permangono errori iniziali e voce robotica. La traccia non è stata approvata.
- Le clip del mix precedente presentano una differenza misurata fino a circa 6,3 LU. La base musicale era molto bassa nel mix. Questi dati non dimostrano da soli la causa degli artefatti.
- Il riferimento vocale esistente misura circa −36,4 LUFS. La normalizzazione è stata provata su una copia, senza modificare il profilo; efficacia non dimostrata da misure di livello.
- Con autorizzazione di William, un campione di circa 4 secondi della prova con riferimento normalizzato è stato inviato a Gemini. Il modello ha segnalato un possibile attacco troncato, una congiunzione omessa e intonazione piatta. Sono osservazioni automatiche su un singolo campione, non ascolto umano o diagnosi certa dell'intera traccia. La risposta indica eliminazione del file da Google a fine analisi.
- Creata una seconda prova locale con testo più discorsivo e pause diverse; il giudizio dell'utente è necessario prima dell'uso.

## Decisioni per le prossime produzioni
Applicare `.agents/skills/voce-naturale/SKILL.md`. Non considerare affidabili solo durata, presenza audio, livelli o trascrizione. Fare ascoltare anteprime e verificare attacchi, parole, espressività e mix. Non inviare la voce a terzi senza autorizzazione specifica. Se il motore locale non raggiunge la naturalezza desiderata, utilizzare registrazioni umane dell'utente se lui lo desidera.
