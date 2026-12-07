# Confronto dei modelli locali — 12 novembre 2026

## Metodo

Un solo brief italiano, ricostruito dal resoconto della prova precedente, è stato inviato ai tre modelli con richiesta di tre sezioni, massimo 100 parole e nessuna aggiunta. Richiede 35 secondi, formato verticale, principianti, cinque fasi, voce registrata da William senza sintesi, grafico senza numeri reali o promesse di previsione, copione, storyboard, audio originale, formato 1080×1920 e controllo finale. Il testo preciso e le risposte sono nel file JSON associato.

API Ollama chat: temperatura 0, contesto 2048, limite 1024 token, think false. Due esecuzioni consecutive per modello; un solo modello alla volta. La seconda può beneficiare della cache del prompt. Il primo tempo include caricamento; download simultanei possono aver influito. Non è stata misurata la memoria GPU di ciascuna prova. Una singola richiesta non stabilisce prestazioni generali.

| Modello | Prima esecuzione | Seconda esecuzione | Esito |
| --- | ---: | ---: | --- |
| Qwen3 4B | 11,11 s | 9,07 s | Entrambe interrotte al limite di 1024 token; testo di ragionamento in inglese, nessun risultato conclusivo conforme. |
| Llama 3.2 3B | 5,52 s | 2,90 s | Risposte complete ma 278 e 237 parole; crea copione e dettagli ulteriori invece di riorganizzare il brief. |
| Gemma 3 4B | 31,32 s | 1,09 s | Tre sezioni e 68/67 parole, ma mancano i 35 secondi e i vincoli sul grafico; non soddisfa il brief. |

Il template installato di Qwen avvia un blocco di ragionamento anche con think false. Una prova diagnostica aggiuntiva con prompt in formato raw e blocco di ragionamento chiuso è stata comunque interrotta a 1024 token, senza risposta conforme. Non prova quale sia la causa definitiva. Il file diagnostico è separato.

## Decisione

Gemma è il candidato più promettente in questa singola prova per formato e brevità, ma non va adottato senza un controllo dei vincoli. Nessun modello ha superato tutti i criteri. Si mantiene il flusso attuale e la voce umana di William. Per un'adozione futura, ripetere su diversi brief, misurando anche revisione, contesto e token cloud: il confronto attuale non misura il risparmio complessivo.

I tempi della precedente esecuzione Paperclip derivano da un brief simile, non dallo stesso testo esatto ricostruito qui: non costituiscono un confronto diretto. La seconda esecuzione locale usa prompt in cache, quindi non rappresenta necessariamente una nuova richiesta reale.
