# Avviare lo studio video

Fai doppio clic su **Paperclip** sul desktop. Il collegamento avvia Ubuntu e il servizio esistente in background, controlla che sia presente **Studio Video William** e apre Paperclip in una finestra Chrome.

Indirizzo locale: http://127.0.0.1:3101/ — funziona quando il servizio è avviato. Il primo avvio di Ubuntu può richiedere più tempo. Non occorre avviare manualmente Node o un terminale. Chiudere Chrome chiude la finestra: il servizio resta attivo in background per le successive aperture; il riavvio del PC interrompe quella sessione.

Apri il progetto **AI Video Editor**. La cartella di lavoro è quella esistente in `C:\Users\William Casotto\AI Video Editor`; il team comprende Regista video, Ricerca e copy, Audio e voce, Animazione, Montaggio e Revisione qualità. Per una nuova produzione assegna al regista un compito con argomento, pubblico, durata e vincoli. L'apertura della finestra da sola non assegna compiti e gli avvii periodici dei sei agenti sono disattivati.

Il regista deve consegnare uno storyboard revisionabile e attendere il tuo consenso finale sulla versione corrente prima di render/esportazioni video e pacchetti progetto. Questa regola è nelle istruzioni dei sei agenti, nella descrizione del progetto e in [revisione-prima-export.md](flusso-produzione/revisione-prima-export.md); è un vincolo operativo, non un blocco tecnico dei pulsanti di altri programmi.

La produzione **Claude Code** è in revisione: apri `claude-code-revisione-v1/index.html` dal tuo browser per scene, componenti, testo e tempi. Le note salvate vanno consegnate al regista per applicarle; non autorizzano un'esportazione. Nessuna esportazione è stata approvata.

## Installazione e controlli

- Riutilizzata l'installazione Ubuntu WSL2 con l'archivio originale. L'altra istanza Windows, vuota al momento della verifica, occupa la porta 3100; il collegamento ora usa 3101 per evitare che mostri l'archivio sbagliato.
- Conservati sei agenti, skills assegnate, cartella condivisa e collegamenti gerarchici. Aggiornate le istruzioni tramite l'API versionata di Paperclip; copie precedenti nella cartella `paperclip-backup-20261113-205509/`.
- Servizio locale privato su `127.0.0.1`; nessuna modifica a firewall, permessi di accesso, credenziali o protezioni degli agenti.
- Provati l'avvio manuale e il controllo di identità del team. Non sono stati avviati lavori degli agenti per questo controllo.
- Il vecchio avviatore è conservato in `strumenti/Apri-Paperclip.before-review.vbs`. La configurazione del servizio precedente è conservata accanto al file di configurazione nell'installazione Ubuntu.

Se compare l'errore di avvio, conserva il messaggio e chiedi di controllare Paperclip: non creare una nuova installazione o un secondo team.
