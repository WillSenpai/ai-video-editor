> Superato dal 09/12/2026: il flusso in vigore è `produzione/studio-video/WORKFLOW.md`. Questo file resta come storico.

# Pipeline video V2

La regia parte dal pubblico, da ciò che deve ricordare e da un'idea visiva specifica per il video. Confronta apertura e scene chiave con i due lavori recenti disponibili. Annota eventuali ripetizioni di composizione, ritmo e transizioni e le scelte che ne conseguono.

1. Il regista consegna il brief e una scheda per scena indipendente dal motore. Indica obiettivo, effetto percepibile e criterio di riuscita.
2. L'audio consegna la trascrizione temporizzata della registrazione effettiva. L'animatore collega ogni azione a una parola o caption identificabile e annota preparazione, enfasi e permanenza. I tempi automatici restano stimati fino all'ascolto.
3. L'animatore sceglie una tecnica dal repertorio o sviluppa una soluzione su misura. Per le nuove motion graphics usa Remotion come motore di composizione e riferimento temporale. Usa GSAP per movimenti locali e HyperFrames per prototipi HTML quando utili. FFmpeg serve per audio, verifica e consegna. Prima di introdurre codice esterno valuta licenza, adattabilità e facilità di revisione.
4. Il revisore esegue i controlli in produzione/controllo-motion e registra esito, avvisi e controlli saltati. Guarda la scena a velocità normale con audio, anche a dimensioni telefono. Registra chiarezza, ritmo, leggibilità e sincronismo con timestamp e osservazioni. La somiglianza con altri video richiede giudizio editoriale.
5. Il regista presenta anteprima e storyboard della versione corrente con componenti selezionabili, motivazioni e trascrizione temporizzata. Applica produzione/flusso-produzione/revisione-prima-export.md per correzioni e approvazione esplicita.
6. Registra il confronto nel registro miglioramenti. Conserva una tecnica se migliora comprensione o ritmo e preserva leggibilità e sincronismo. Prima di promuoverla al riuso, ripeti la verifica su un tema diverso.

La prova iniziale confronta apertura, pagina web e limiti con l'MP4 di Claude Code esportato il 14 novembre 2026. Stessa registrazione, durata e contenuto. Valutare la comprensione della domanda, il legame fra modifica e risultato e la leggibilità della correzione sul parlato.

## Materiali operativi

- Scheda, esempio e comando di verifica in controllo-motion/README.md.
- Prova comparativa con selezione delle scene in motion-system/pilot/confronto.html.
- Osservazioni e decisioni nel registro-miglioramenti-motion.md.
- I sei agenti Paperclip hanno ricevuto la procedura come prova. La promozione delle tecniche richiede i confronti previsti.

## Prova Higgsfield Motion

Per la scena della pagina web, usa .agents/skills/higgsfield-motion/SKILL.md come riferimento di coreografia. Progetta un'azione centrale per inquadratura: la modifica esce dal file, percorre un collegamento e cambia la pagina sul passaggio «modificare». Specifica percorso, punto d'arrivo, accelerazione e tempo di lettura. Realizza il confronto localmente in HyperFrames. I preset nominati appartengono a Higgsfield. Per riprodurli come effetti locali occorre progettare il movimento e verificarlo; la skill non aggiunge un motore di animazione. Mantieni la voce e le caption del riferimento. L'eventuale generazione su Higgsfield è una prova separata da concordare per crediti e materiali inviati.

## Repertori e audio nella produzione

- Il regista consulta repertorio-motion.md per Freefield e Lemo-Opuscar. Sceglie per obiettivo della scena e ritmo della voce. Registra ID, versione, intervallo, cue e motivazione nella scheda. Verifica licenze e crediti prima di incorporare risorse.
- L'animatore adatta gli elementi Lemo e le ricette Freefield alla composizione Remotion e campiona le animazioni sul frame locale. Nei prototipi HyperFrames conserva gli stessi cue. I preset di riferimento richiedono una realizzazione verificata prima dell'uso.
- L'audio consulta repertorio-audio.md e audio-pipeline/LEGGIMI.md. Conserva l'originale di William. Prova DeepFilterNet localmente quando il rumore è percepibile e seleziona la voce solo dopo confronto a pari volume, controllo degli attacchi e verifica dell'allineamento. Valuta NARA-WPE, Pedalboard e ffmpeg-normalize secondo il problema osservato.
- Real SFX collega gli effetti ai cue e produce la traccia effetti. Earshot aiuta a confrontare i candidati. Openverse si usa quando la libreria locale è insufficiente. Conserva licenza e crediti di ogni asset e continua con la libreria locale se Openverse restituisce HTTP 403.
- Il montatore prepara i confronti HTML mantenendo fissa la voce per il motion e fissa l'immagine per il suono. Il revisore verifica in Chrome normale riproduzione e ricerca sul tempo, su dimensioni telefono, e registra esiti e timecode. Applica revisione-prima-export.md anche ai collaudi.
- Collauda la pipeline su Claude Code e sul ciclo economico. Nel registro distingui funzioni validate, sperimentali e controlli pendenti. Mantieni utilizzabile il flusso precedente.

Il confronto Claude Code, il confronto ciclo economico e l'ascolto A/B sono indicizzati in collaudo-pipeline/README.md. Preferisci il flusso stabile quando una verifica di qualità è ancora pendente.

## Montaggio della voce prima della timeline

Confronta la registrazione con il copione e la trascrizione per segnare false partenze, ripetizioni, correzioni in corsa e pause tecniche. La trascrizione automatica e il rilevamento dei silenzi propongono candidati. Verifica il parlato prima di tagliare parole dubbie. Rimuovi ripartenze e pause vuote confermate, preservando respiri, pause espressive e consonanti. Lavora su copia, con tagli puliti e dissolvenze brevi dove servono. Se manca una lettura corretta, segnala la frase da riregistrare. Conserva la mappa dei tagli e ricalcola trascrizione, caption e cue sulla traccia montata. Controlla le giunzioni e presenta il confronto dei punti dubbi prima dell'approvazione.

### Revisione audio prima della consegna

1. L'audio confronta copione e registrazione. Cerca anche ripetizioni di intere frasi fra due tentativi vicini. Riascolta una finestra che includa la frase prima e quella dopo ogni ripartenza. Conserva la lettura completa.
2. Dopo il montaggio, genera una nuova trascrizione dalla traccia montata. Rileggere la trascrizione originale con i tempi rimappati non basta. Confronta testo, pause e parole ai due lati di ogni taglio.
3. Il revisore ascolta la traccia montata per intero a velocità normale. Riascolta le giunzioni e controlla attacchi, consonanti, respiri, ritmo e allineamento di caption e cue. Ascolta anche il mix disponibile per verificare che musica ed effetti lascino intelligibile il parlato.
4. Nel report registra versione, timecode, problema, intervento, verifica ed eventuale dubbio. Se l'ascolto non è disponibile, marca il controllo come pendente e presenta il campione come prova tecnica. Consegna la versione come pronta per l'approvazione solo dopo la revisione audio.

Caso Claude Code v2. La prima correzione ha tolto una falsa partenza ma ha lasciato due letture consecutive di «le capacità dipendono da ciò che gli colleghi». Nella v3 è rimasta la lettura completa, con giunzione a 00:44.180. La nuova trascrizione locale ha rilevato una sola lettura e William ha confermato la correzione all'ascolto.

## Stile Lemo e gancio nei primi tre secondi

1. Il regista sceglie prima uno stile Lemo-Opuscar adatto all'argomento, al pubblico e al tono. Nel brief registra ID, motivazione e caratteristiche da adattare, con fonti, licenze e crediti per i componenti usati. Cambia stile quando l'argomento lo richiede.
2. Dopo la scelta Lemo, seleziona elementi e ricette Freefield coerenti. Combinali e animali in Remotion, che governa scena, livelli, sottotitoli e sincronismo sulla voce registrata. Usa GSAP per movimenti coordinati: timeline locale in pausa, pilotata dal fotogramma Remotion. Per movimenti semplici usa gli strumenti nativi. Usa HyperFrames per prototipi HTML, SVG o CSS da adattare in Remotion con gli stessi cue; non mantenere due montaggi della stessa scena. Le produzioni HyperFrames esistenti non richiedono migrazione. Registra ID, cue e motivazione nello storyboard.
3. Progetta il gancio tra 00:00.000 e 00:03.000. Mostra subito qualcosa che merita attenzione, chiarisci il tema e apri una domanda o una promessa concreta che il video mantiene entro la fine. Verifica che si capisca anche su telefono e che il movimento guidi l'occhio verso il punto chiave.

### Controllo del mix prima dell’anteprima

Ogni anteprima di revisione include voce, musica di accompagnamento ed effetti sonori udibili, salvo scelta di regia motivata nel brief. Regola i tre livelli separatamente: voce chiara e presente, musica percepibile anche sotto il parlato, effetti distinguibili sui cue. Abbassa la musica localmente quando copre parole o consonanti. Controlla fonti, licenze, picchi e assenza di clipping. Ascolta il mix dall'inizio alla fine a volume normale, anche su altoparlanti piccoli. Controlla soprattutto apertura, passaggi con voce ed effetti insieme e chiusura. Registra esiti e correzioni prima di avviare l’anteprima da revisionare. Se l’ascolto è pendente, marca il mix come prova tecnica.
