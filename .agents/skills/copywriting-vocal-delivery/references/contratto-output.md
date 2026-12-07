# Contratto di output

Per uno script completo consegna tre rappresentazioni coordinate:

1. **Pulito**: solo parole da pronunciare, punteggiatura e paragrafi.
2. **Interpretativo**: lo stesso testo nella stessa sequenza, con annotazioni separate nei punti motivati, per esempio `[PAUSA BREVE]`, `[RALLENTA]`, `[ENFASI: parola]`, `[TONO CONVERSAZIONALE]`. Non indicare un'emozione certa che il brief non richiede. Le parole fra parentesi sono istruzioni, non parlato.
3. **Strutturato**: JSON conforme a [schema](../assets/script.schema.json), con segmenti in ordine, ID stabili, cue opzionali e testo identico allo script pulito. Genera un file JSON quando richiesto, altrimenti un blocco JSON nella risposta. Indica eventuali fatti da verificare fuori dal parlato.

Per l'enfasi individua il termine che cambia la decisione, distingue alternative, risolve una domanda o esprime il nuovo fatto. Confrontalo con le parole circostanti e indica perché l'accento serve lì. Scegli un mezzo relativo alla voce di William, come durata, articolazione, variazione di energia o pausa. Una domanda o un termine importante non richiedono automaticamente un accento. La lettura resta naturale e la scelta si verifica dopo la registrazione.

Ogni cue può riferirsi a una o più parole testuali del segmento con intervallo di caratteri `[inizio, fine)` in Unicode. Per un cue di pausa, l'intervallo è vuoto alla posizione di inserimento. Gli offset si riferiscono al campo `text` del segmento, senza annotazioni interpretative. Le parole o i concetti usati dalla pipeline possono avere ID stabili in `words`, richiamati da `word_ids` nei cue. Controlla che testo, intervallo e ID corrispondano. In caso di dubbio sugli offset, omettili e lascia un'indicazione testuale, senza indovinare.

`start_ms` e `end_ms` sono relativi alla stessa timeline. Imposta `source: estimated` per una previsione, `source: listened` soltanto dopo verifica della registrazione montata, `source: demo` per prove. Per un allineamento ASR non ascoltato usa `estimated` e segnala il metodo in `timing_note`. Non duplicare i cue né affermare che uno schema sintattico valida da sé la sincronizzazione o la qualità. Il file scena di produzione richiede altri campi e resta separato.

Prima di consegnare, confronta il testo pulito con la concatenazione ordinata dei `segments[].text` secondo `joiner`. Nel testo interpretativo elimina solo le annotazioni e confronta le parole con il pulito. Controlla cue e ID, sequenza e intervalli, provenienza dei tempi e parse JSON. Lo schema verifica forma e tipi, il confronto semantico richiede revisione aggiuntiva.
