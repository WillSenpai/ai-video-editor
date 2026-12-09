---
name: voce-naturale
description: Use when producing or reviewing Italian narration, cloned voices, or video audio where natural speech and intelligibility matter.
---

# Voce naturale per video

Usa questa skill per preparare e revisionare una narrazione discorsiva. Conserva il testo, l'identità vocale scelta e tutte le tracce originali. Le preferenze di William sono pronuncia chiara, frasi complete, intonazione variata secondo il significato e continuità naturale, evitando voce monotona o artefatti riconoscibili.

## Voce predefinita del progetto

Dal 09/12/2026 la voce la genera Claude con Voice Studio («Voce Video», `produzione/sistema-audio/voce_studio.py`, vedi `produzione/studio-video/WORKFLOW.md`, fase 3); le indicazioni qui sotto valgono anche quando William registra di persona. Il copywriter fornisce un testo completo leggibile, con indicazioni di pausa ed enfasi separate dalle parole da pronunciare. Attendi il file originale, conservalo e lavora su una copia; verifica la voce senza appiattire la sua espressività. La sintesi vocale e il profilo `will` si usano soltanto su richiesta esplicita successiva di William. I controlli di sintesi sottostanti si applicano solo se egli sceglie questa opzione.

## Controlli obbligatori

- Verifica il testo letto rispetto al copione: parole aggiunte, ripetute, omesse o pronunciate male, soprattutto all'inizio e alla fine di ogni clip. Controlla che non ci siano attacchi tagliati. Non usare la sola durata o una trascrizione automatica come prova di correttezza.
- Valuta all'ascolto intonazione, enfasi semantica, ritmo, pause, passaggi innaturali fra clip, fedeltà e intelligibilità. Se non puoi ascoltare direttamente, dichiaralo; chiedi un ascolto all'utente o usa un sistema audio appropriato rispettando autorizzazioni e privacy. Non dichiarare naturale o approvato ciò che non hai ascoltato.
- Prima di sintetizzare, verifica registrazione di riferimento, profilo, lingua, motore e disponibilità effettiva. Il volume basso del riferimento può meritare una prova normalizzata, ma non dimostra da solo la causa degli artefatti. Non modificare il profilo originale: crea prove separate.
- Confronta una narrazione continua e segmenti più brevi se utile; meno avvii possono ridurre errori ripetuti, ma non garantiscono qualità. Usa la punteggiatura del parlato, impostazioni documentate e italiano esplicito quando disponibile. Non promettere che più passaggi di generazione o normalizzazione rendano la voce umana.
- Misura singole clip e mix per trovare differenze di livello, picchi e silenzi; ascolta transizioni, bilanciamento e musica separatamente. Non eliminare musica o effetti richiesti senza comunicarlo. Non usare normalizzazione aggressiva o tagli automatici che possano amputare sillabe.
- Per voci sintetiche, genera anteprime brevi A/B prima di un render lungo. Applica la scelta confermata dall'utente quando la naturalezza o fedeltà non sono verificabili dai mezzi disponibili. Se le prove locali continuano a fallire, proponi registrazioni umane originali e istruzioni pratiche; non presentare una voce sintetica come equivalente a una registrazione reale.
- Per il montaggio, sincronizza scene e sottotitoli alla traccia effettiva. Controlla inizio/fine di ogni frase e ascolta il mix completo; se un controllo non è possibile, segnalalo nella consegna.

## Privacy e memoria degli errori

La voce personale rimane locale salvo autorizzazione esplicita per file e destinatario specifici. Salva nelle note di produzione difetti osservati, timecode, causa verificata o ipotesi, tentativi, risultati e limiti; non trasformare sospetti in cause accertate. Il controllo numerico non sostituisce l'ascolto.

## Montaggio della voce prima della timeline

Confronta la registrazione con il copione e la trascrizione per segnare false partenze, ripetizioni, correzioni in corsa e pause tecniche. La trascrizione automatica e il rilevamento dei silenzi propongono candidati. Verifica il parlato prima di tagliare parole dubbie. Rimuovi ripartenze e pause vuote confermate, preservando respiri, pause espressive e consonanti. Lavora su copia, con tagli puliti e dissolvenze brevi dove servono. Se manca una lettura corretta, segnala la frase da riregistrare. Conserva la mappa dei tagli e ricalcola trascrizione, caption e cue sulla traccia montata. Controlla le giunzioni e presenta il confronto dei punti dubbi prima dell'approvazione.

- Per il controllo prima della consegna applica la sezione «Revisione audio prima della consegna» in produzione/flusso-produzione/pipeline-video-v2.md (storico) e la fase 3 di produzione/studio-video/WORKFLOW.md. Cerca doppie letture estese, trascrivi di nuovo il montato, ascolta la traccia intera e riascolta ogni giunzione.
