> Superato dal 09/12/2026: il flusso in vigore è `produzione/studio-video/WORKFLOW.md`. Questo file resta come storico.

# Revisione obbligatoria prima di esportare

Regola permanente richiesta da William, valida per ogni produzione e per ogni versione. Prima di creare un nuovo video esportato o un pacchetto del progetto, presentare uno storyboard visuale completo, ricevere la revisione di William e ottenere la sua approvazione finale esplicita della versione corrente.

Questa è una regola operativa per regista e reparti. Non costituisce un blocco tecnico automatico dei comandi di esportazione. La richiesta di introdurre la regola non approva alcuna produzione corrente.

## Ambito e attività consentite

- Il vincolo riguarda le versioni finali e le esportazioni o i pacchetti consegnabili del progetto.
- **MP4 di prova** (William, 26/11/2026): basta il suo ok esplicito sulla versione corrente, anche in una frase («rigenera l'mp4»), con le sue indicazioni. Lo storyboard completo non è obbligatorio per le prove.
- Prima dell'approvazione si possono svolgere le normali modifiche locali, preparare sorgenti, correggere testi e tempi, produrre storyboard HTML e immagini statiche, esaminare materiali e video già esistenti. Non serve approvazione per ogni modifica ordinaria.
- Senza l'ok di William, la revisione preliminare usa anteprima HTML (Studio) e fotogrammi statici. Un video esistente resta consultabile, ma non prova l'approvazione della nuova versione.
- Preparare sorgenti locali è consentito; confezionare o esportare il progetto come consegna richiede approvazione. Nessuna approvazione di esportazione autorizza pubblicazione o invio a terzi.

## Pacchetto di revisione

Creare per ogni versione una cartella chiaramente identificata in `produzione/`, per esempio `<video>-revisione-v1/`. Conservare le versioni precedenti. Il pacchetto di revisione è documentazione locale con storyboard e materiali consultabili, distinto dal pacchetto esportato del progetto.

Il regista deve fornire insieme:

1. **Versione e stato.** Titolo, identificativo revisione, data, durata, formato, sorgenti audio e visive utilizzate, elenco dei file revisionati e stato `DA REVISIONARE`, `MODIFICHE RICHIESTE` o `APPROVATO DA WILLIAM`. Iniziare da `DA REVISIONARE`.
2. **Storyboard visuale completo.** Mostrare tutte le scene, il loro intervallo temporale e una vista d'insieme leggibile. Per ogni scena mostrare composizione iniziale, sviluppo e finale quando differiscono. Non sostituire le immagini con sole descrizioni.
3. **Componenti separati.** Dare a ogni componente un ID e una rappresentazione separata: sfondo, riprese o immagini, avatar, forme, icone, grafici e dati, testi, sottotitoli, transizioni, voce, musica ed effetti. Indicare ordine dei livelli, posizione, dimensione, colore, fonte e funzione. Per componenti audio mostrare una traccia o un evento identificabile con testo, sorgente, intervallo e controllo disponibile. Unire poi i componenti in una vista della scena, così William può verificare il risultato complessivo.
4. **Movimenti e tempi.** Per ogni componente indicare entrata, permanenza, uscita, animazione e relazione con la parola o il concetto che la motiva. Distinguere gli intervalli della scena, quelli del componente e quelli delle singole parole. Segnalare pause, silenzi e tratti non compresi.
5. **Testi e trascrizione parola per parola.** Consegnare tutte le parole pronunciate e tutti i testi visibili, compresi titoli, etichette, didascalie e sottotitoli. Ogni parola deve avere inizio e fine `mm:ss.mmm`, ID di scena/componente, tipo (`voce`, `sottotitolo`, `testo a schermo`) e stato di verifica. Quando un testo compare come blocco, ogni parola può condividere lo stesso intervallo di visibilità; non inventare un effetto parola per parola. Separare il tempo pronunciato dal tempo visibile.
6. **Risultati e limiti della revisione.** Elencare controlli effettivamente svolti, problemi, correzioni, dubbi aperti e controlli non eseguiti. Includere il riscontro indipendente del revisore, se disponibile, senza sostituirlo all'approvazione di William.

Una struttura utile comprende `storyboard.html`, `componenti.csv`, `parole.csv` e `stato-revisione.md`; nomi e formato possono adattarsi al progetto purché le informazioni restino complete, leggibili e collegate alla versione.

Schema minimo per parole: `id, scena, componente, tipo, parola, inizio, fine, origine_tempo, stato_verifica`. Schema minimo per componenti: `id, scena, tipo, file_o_fonte, inizio, fine, livello, azione, parola_collegata`. Usare sempre lo stesso riferimento temporale, zero all'inizio della timeline della versione.

## Precisione e verifica

Il formato `mm:ss.mmm` mostra minuti, secondi e millisecondi; non garantisce accuratezza al millisecondo. Tempi ricavati automaticamente da riconoscimento vocale, allineamento o interpolazione sono **stimati**, salvo verifica effettiva documentata. Riportare metodo e limiti, senza aggiungere precisione fittizia.

Se manca la registrazione, distinguere chiaramente copione proposto e trascrizione reale; indicare i tempi come provvisori. All'arrivo o alla sostituzione dell'audio, aggiornare storyboard, parole e stato di approvazione. Non correggere tacitamente ciò che William ha pronunciato: distinguere trascrizione, proposta editoriale e testo visibile.

Il revisore confronta numero e ordine delle parole, intervalli, componenti, testo visibile e registrazione disponibile. Verifica che `inizio <= fine` e che gli intervalli rispettino la durata e le sovrapposizioni previste. Il successo di controlli automatici o l'esistenza di una traccia audio non dimostra ascolto, naturalezza o sincronizzazione. Dichiarare ascolto e visione soltanto quando realmente svolti, con il perimetro del controllo.

## Revisione di William e approvazione finale

1. Completare e presentare il pacchetto revisionabile prima di chiedere approvazione. Identificare la versione corrente, ciò che William può esaminare e i limiti ancora presenti.
2. Raccogliere le osservazioni di William. Applicare le correzioni e aggiornare tutti gli artefatti dipendenti; ripresentare la versione risultante.
3. Attendere una dichiarazione finale esplicita di William riferita alla versione corrente e all'esportazione **sia del video sia del progetto**. Esempio: «Approvo la revisione v2 per esportare video e progetto». Non trasformare silenzio, approvazione del copione, un generico “procedi” ambiguo, un vecchio consenso o il parere del revisore in approvazione finale. Se William autorizza solo uno dei due output, il consenso resta limitato a quello.
4. Registrare in `stato-revisione.md` versione, file esaminati, data e testo fedele del consenso, ambito autorizzato e riferimento al messaggio quando disponibile. Nessun agente può scrivere il consenso al posto di William. Non usare esempi compilati come prova reale.
5. Qualsiasi modifica al contenuto, ai tempi, all'audio, agli asset, alle scene, ai sorgenti del progetto consegnabile o ai parametri di esportazione della versione approvata invalida quell'approvazione. Assegnare una nuova revisione e tornare a `DA REVISIONARE`. Aggiornare soltanto il registro con il consenso ricevuto non cambia la produzione.
6. Prima di ogni render/esportazione verificare che versione e file correnti coincidano con quanto approvato e che l'ambito copra l'output richiesto. Se la corrispondenza è incerta, non esportare: ricostruire un pacchetto revisionabile e ottenere un consenso chiaro.

## Esportazione e controlli successivi

Dopo il consenso valido, esportare soltanto gli output autorizzati. Controllare file video, audio e integrità del progetto con gli strumenti disponibili; documentare ciò che resta da verificare. Questi controlli avvengono dopo il render autorizzato e non sostituiscono la revisione preliminare.

Se i controlli richiedono modifiche alla produzione, il consenso precedente decade: correggere, aggiornare storyboard e trascrizione, far revisionare la nuova versione da William e ottenere nuovamente la sua approvazione prima di creare nuove esportazioni. Conservare originali, versioni e traccia delle decisioni.

## Responsabilità dei reparti

- **Regista:** integra il pacchetto, presenta la versione, raccoglie feedback e consenso e verifica la corrispondenza prima dell'esportazione.
- **Ricerca e copy:** consegna testi completi, distingue copione e trascrizione e controlla le parole visibili.
- **Audio:** conserva la registrazione originale, documenta le parole e i tempi, distingue stime da verifiche e indica limiti d'ascolto.
- **Animazione:** mostra tutti i componenti separati e compositi, rende espliciti movimenti e intervalli, prepara anteprime HTML e immagini statiche.
- **Montaggio:** collega parole, componenti e timeline, conserva le versioni e applica il vincolo prima di render video e pacchetti del progetto.
- **Revisione:** verifica indipendentemente completezza e coerenza, segnala errori e controlli mancanti; non può sostituire l'approvazione finale di William.

## Verifica dei cue e della sincronizzazione

Per tutti i video includere nel pacchetto una mappa dei cue collegata alla trascrizione della registrazione effettiva. Schema minimo: `cue_id, parola_o_concetto_id, testo_riferimento, inizio, fine, componente_id, evento, scostamento_motivato, origine_tempo, stato_verifica`. Gli ID di parola rimandano a `parole.csv`; gli ID di concetto dichiarano le parole o l'intervallo pronunciato che comprendono. Distinguere i tempi del parlato da quelli di visibilità e movimento.

Controllare che tutti i testi, elementi e movimenti abbiano un riferimento narrativo, inclusi ingressi, enfasi e transizioni. Un componente statico può condividere il cue del concetto; non richiedere movimento a ogni sillaba. Verificare blocchi coordinati, gerarchia e tempo di lettura: «Claude» e «Code» devono essere blocchi separati collegati ai rispettivi cue, senza animazioni indipendenti arbitrarie o singole lettere casuali.

I cue automatici ASR sono stimati, da verificare tramite ascolto dei passaggi pertinenti; indicare cosa è stato ascoltato e cosa resta da verificare. Non dedurre accuratezza al millisecondo dal formato dei tempi. Se cambia la registrazione, aggiornare trascrizione, cue, componenti e revisione; conservare gli originali. La mappa dei cue non sostituisce l'approvazione finale di William e non autorizza render o esportazioni.

### Controllo del mix prima dell’anteprima

Ogni anteprima di revisione include voce, musica di accompagnamento ed effetti sonori udibili, salvo scelta di regia motivata nel brief. Regola i tre livelli separatamente: voce chiara e presente, musica percepibile anche sotto il parlato, effetti distinguibili sui cue. Abbassa la musica localmente quando copre parole o consonanti. Controlla fonti, licenze, picchi e assenza di clipping. Ascolta il mix dall'inizio alla fine a volume normale, anche su altoparlanti piccoli. Controlla soprattutto apertura, passaggi con voce ed effetti insieme e chiusura. Registra esiti e correzioni prima di avviare l’anteprima da revisionare. Se l’ascolto è pendente, marca il mix come prova tecnica.

Prima di aprire la revisione verifica anche «Scelta di effetti e musica» in stile.md. La scheda deve motivare ogni cue sul fotogramma dell'azione e motivare la musica rispetto a stile visivo, tono della voce, argomento e intento. Registra l'esito del confronto a immagine e voce insieme.

### Controllo dell'inquadratura e dei sottotitoli

Prima di aprire la revisione, controlla l'intero fotogramma nell'anteprima HyperFrames e a dimensione telefono. Verifica apertura e chiusura di ogni scena, massima escursione degli zoom e passaggi di transizione. Conferma che la composizione usi l'intero fotogramma e che nessun elemento importante sia tagliato. Per ogni sottotitolo controlla posizione e contrasto rispetto agli oggetti in movimento, senza collisioni durante il cue. Verifica che font e colori abbiano una funzione riconoscibile. Registra timecode dei punti controllati e anomalie.

Prima della revisione, leggi tutti i sottotitoli in sequenza e confrontali con il parlato. Controlla frasi complete, punteggiatura, riferimenti, accenti italiani, continuità tra cue e spazio a schermo. Motiva i passaggi senza sottotitoli e verifica che la trascrizione integrale resti disponibile. Controlla con audio a volume normale che ogni effetto previsto sia udibile e riconoscibile. Registra fonte, licenza e risultato dell'ascolto.
