---
name: copywriting-vocal-delivery
description: Genera, revisiona o confronta copioni video originali e relative indicazioni di interpretazione vocale; analizza registrazioni e apprende tecniche comunicative da riferimenti con evidenze.
---

# Copywriting e interpretazione vocale

Usa questa skill per un copione video, la sua lettura o l'analisi delle tecniche comunicative di un riferimento. L'obiettivo è sviluppare la voce di William attraverso prove, senza riprodurre formule distintive o conclusioni non verificate di altri autori. La voce dei video, dal 09/12/2026, la genera Claude con Voice Studio (profilo «Voce Video», `produzione/sistema-audio/voce_studio.py`, numeri sempre in lettere) e William dà il verdetto all'ascolto; il profilo `will` e le voci a pagamento solo su sua richiesta. Flusso completo: `produzione/studio-video/WORKFLOW.md`.

## Flusso comune

1. Individua obiettivo, pubblico, piattaforma, durata, argomento, fatti disponibili e tono richiesto. Se una scelta secondaria manca, dichiarane l'assunzione. Verifica le affermazioni fattuali quando necessario e conserva le incertezze.
2. Cerca prima le unità pertinenti nel vault `motion-knowledge/knowledge/copy-voice/`, usando indice e Graphify del progetto quando disponibili. Leggi le singole note recuperate e verifica le loro evidenze e i limiti. L'assenza di risultati non giustifica inventare tecniche. Se il vault non è disponibile, procedi dalla richiesta e segnala che il recupero non è stato eseguito.
3. Seleziona poche tecniche adatte a pubblico, obiettivo, durata, funzione narrativa e confidenza. Valuta controindicazioni, combinazioni e casi che le smentiscono. Ogni scelta deve risolvere un problema individuato; varia struttura e parole tra contenuti.
4. Scrivi o valuta il contenuto, poi leggi ad alta voce quando possibile, oppure segnala che la naturalezza è da verificare all'ascolto. Il numero di parole e i tempi sono stime, non garanzie di durata.
5. Controlla promessa e risposta, fonti, comprensibilità, naturalezza e coerenza tra testo e voce. Usa [valutazione e anti-pattern](references/valutazione.md) quando serve un punteggio o una revisione approfondita. Consegna soltanto ciò che è richiesto dalla modalità.

## Modalità

- **Generazione**: costruisci uno script originale dal brief. Per uno script completo fornisci testo pulito, testo interpretativo e JSON coordinati secondo [contratto](references/contratto-output.md).
- **Revisione**: conserva significato e fatti del testo originale; segnala le modifiche sostanziali e le informazioni da verificare. Applica il contratto completo se richiesto.
- **Vocal delivery**: conserva esattamente il testo approvato e aggiungi soltanto indicazioni vocali distinte, senza riscriverlo.
- **Analisi**: individua interventi con evidenza e tempo o posizione. Distingui trascrizione, misure, ascolto effettivo e interpretazioni. Se l'audio non è stato ascoltato, non attribuire intenzione, timbro o naturalezza come fatti.
- **Apprendimento**: segui [procedura incrementale](references/apprendimento.md); riutilizza le unità esistenti, preserva le versioni e non attribuire efficacia alla sola frequenza.
- **Confronto**: confronta versioni rispetto a un obiettivo e a criteri osservabili. Descrivi preferenze e limiti; le prestazioni future richiedono dati comparabili.

## Consegna ai reparti

Se viene richiesto un copione completo, usa tre rappresentazioni con identico testo pronunciato. Il JSON conserva ID dei segmenti e delle parole o espressioni rilevanti, cue, tecniche e motivazioni. Le annotazioni interpretative rimangono esterne al testo pulito. I tempi di pianificazione sono stimati: dopo la registrazione effettiva riallinea i cue alla trascrizione della traccia montata, annota la fonte e verifica a orecchio prima di segnarli `listened`. I campi e i valori `estimated`, `listened`, `demo` sono compatibili con le convenzioni di `produzione/controllo-motion/scena.schema.json`, ma il JSON è un input di comunicazione, non una scheda scena completa.

La skill propone cue comunicativi per storyboard, audio, montaggio e motion; le scelte di montaggio e direzione artistica spettano ai relativi reparti. Per ogni produzione valgono le istruzioni del progetto sull'approvazione dello storyboard prima di esportare.
