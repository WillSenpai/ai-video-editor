# Prova del flusso ibrido — 12 novembre 2026

**Correzione successiva:** i 20.663 token in ingresso, 145 in uscita e 17,519 secondi sotto si riferiscono alla sola prima esecuzione STU-4, non all'incarico completo. Paperclip registra tre esecuzioni complessive per STU-4: 95.337 token in ingresso, 714.112 token in ingresso da cache e 3.781 in uscita, con 165,541 secondi di runtime cumulato. Il rapporto tra i contatori di input e cache non è stato verificato: non sommarli. I tentativi successivi erano legati alla chiusura dell'incarico, non a un nuovo compito. Il confronto esplorativo successivo è in `confronto-token-paperclip-2026-11-12.md`.

## Compito
Riorganizzare in tre sezioni, entro 100 parole e senza aggiungere fatti, un brief per un video verticale in italiano di 35 secondi sul ciclo economico. Il brief richiedeva principianti, voce registrata da William senza sintesi, cinque fasi, grafico senza numeri reali e senza promesse di previsione, copione, storyboard, audio originale, video 1080×1920 e controllo finale. La medesima richiesta è stata inviata al regista Paperclip e a Qwen3 4B locale.

## Risultati
- Regista Paperclip: risultato in tre sezioni, entro il limite, completo e coerente con i vincoli. Esecuzione 17,519 secondi; 20.663 token cloud in ingresso e 145 in uscita, conteggiati da Paperclip per la singola esecuzione. Sessione nuova; il contesto dell'agente contribuisce al consumo. Costo monetario non disponibile: Paperclip riporta abbonamento incluso e costo nullo/non comunicato, non un costo effettivo misurabile.
- Qwen3 4B in Ollama: 64,04 secondi complessivi, inclusi circa 30,42 secondi di caricamento a freddo; 243 token locali in ingresso e 400 in uscita. Risposta terminata per limite di lunghezza: contiene testo di lavorazione in inglese e non consegna le tre sezioni richieste. Non supera la verifica di qualità. Il caricamento ha usato GPU; nessun altro modello locale è stato avviato per la prova.
- Diagnosi supplementare: aggiunto /no_think alla stessa richiesta; 6,23 secondi, 246 token locali in ingresso e 500 in uscita, ancora interrotta per lunghezza e con testo di lavorazione. Questa seconda prova modifica l'istruzione e quindi non è il confronto diretto. I tempi risentono di cache e caricamento, perciò non sono confrontabili come prestazioni stabili.

## Decisione
Non adottare il modello locale nel flusso operativo: non ha prodotto il risultato richiesto. I token locali non sono token cloud, ma la sola prova non misura l'effetto complessivo di una soluzione ibrida, compresi orchestrazione e revisione. Nessuna stima di risparmio. Mantenere regista e configurazione precedenti e la registrazione umana di William come impostazione predefinita. Per valutare una futura soluzione: correggere prima la gestione del modello e ripetere il confronto sullo stesso compito misurando anche revisione e consumo cloud complessivo.

Riferimento Paperclip: STU-4; esecuzione 4c805ed8-eb84-4295-8a02-9af3ee74d423.
