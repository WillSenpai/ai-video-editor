# Confronto esplorativo token Paperclip — 12 novembre 2026

## Compito e limiti

Due incarichi assegnati allo stesso regista hanno richiesto di riorganizzare il brief di un video sul ciclo economico in tre sezioni e massimo 100 parole, preservando formato, pubblico, fasi, vincoli del grafico e registrazione vocale di William. Non è stata svolta la produzione del video. Entrambe le risposte finali, conservate nei commenti Paperclip STU-4 e STU-6, rispettano i vincoli principali del brief.

STU-4 è la prova precedente; STU-6 usa una richiesta più sintetica e istruzioni esplicite per chiudere l'incarico con le normali operazioni Paperclip. I testi sono simili ma non identici. Sono cambiati numero e causa dei tentativi e possono essere cambiati contesto, cache e condizioni del servizio. Non è una misura isolata dell'effetto del solo brief corto né una prova dei risparmi su un'intera produzione video.

## Dati di Paperclip

| Contatore | STU-4 | STU-6 |
| --- | ---: | ---: |
| Esecuzioni associate | 3 | 2 |
| Input riportato | 95.337 | 25.222 |
| Input da cache riportato separatamente | 714.112 | 93.952 |
| Output riportato | 3.781 | 684 |
| Runtime cumulato | 165,541 s | 43,165 s |

Fonte: `paperclipai cost issue STU-4` e `paperclipai cost issue STU-6`, consultati dopo la chiusura degli incarichi. STU-4 ha avuto due successivi interventi automatici per la chiusura. In STU-6 il primo tentativo è fallito per quota e Paperclip ha registrato zero token per quel tentativo; un successivo tentativo è riuscito. I dati associati a un tentativo fallito potrebbero essere incompleti. Il runtime cumulato esclude le attese fra i tentativi: STU-6 ha impiegato circa 138 secondi dall'avvio alla chiusura dell'incarico.

I contatori di input e di cache non vanno sommati senza verificare il significato adottato da Paperclip. Il costo effettivo non è disponibile: il sistema indica abbonamento incluso, non un costo monetario effettivamente misurato. Non si può calcolare un risparmio economico né attribuire la differenza di token alla sola riduzione del brief.

## Passo successivo

Ripetere la prova con lo stesso testo e modello, sessioni e cache comparabili, più ripetizioni e monitoraggio dell'intera lavorazione, inclusi eventuali retry. Confrontare anche una modifica video reale e i relativi controlli prima di dichiarare un risparmio di produzione. Le regole operative per contesto essenziale e riuso sono in `produzione/COME-USARE.md` e `produzione/brief-reparto-modello.md`.
