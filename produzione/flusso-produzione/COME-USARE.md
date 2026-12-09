> Superato dal 09/12/2026: il flusso in vigore è `produzione/studio-video/WORKFLOW.md`. Questo file resta come storico.

# Squadra di produzione video

Apri `C:\Users\William Casotto\AI Video Editor` come progetto in una nuova sessione Codex. Richiedi, per esempio: «Usa il regista video e la sua squadra per creare un reel su [argomento] per [pubblico], durata [tempo].»

Il regista coordina cinque specialisti: ricerca e copione, audio, animazione, montaggio e revisione. I ruoli sono congelati dal 26/11/2026 in `archivio/codex-agenti-congelati-2026-11-26/` (non in uso); il progetto contiene `AGENTS.md` e una bozza in `produzione/flusso-produzione/stile.md`. Le skill di progetto sono in `.agents/skills/`; la skill Remotion già installata è indicata nei ruoli.

Il caricamento dei ruoli e la disponibilità dei subagenti dipendono dalla sessione. Se l'interfaccia non offre ruoli nominati, il regista può leggere i rispettivi file e trasmetterne le istruzioni ai subagenti disponibili. Se non è possibile delegare, svolge i compiti direttamente e lo dichiara.

Per impostazione predefinita, il copywriter prepara il testo da leggere e William registra la narrazione. Il reparto audio conserva l'originale e lavora su una copia; il montatore sincronizza le scene alla registrazione effettiva. La voce sintetica, incluso il profilo `will`, si usa solo su richiesta esplicita. Non pubblicare o inviare materiali a terzi senza richiesta esplicita.

La guida operativa è `produzione/flusso-produzione/guida-stile-video.md`, accompagnata da `repertorio-motion.md` e `registro-miglioramenti-motion.md`. `stile.md` e l'analisi cronologica conservano osservazioni e limiti effettivi dei riferimenti. Usale per creare uno stile originale, senza presumere che ogni fotogramma o suono sia stato verificato. Per ogni video il regista seleziona tecniche adatte alla narrazione, evitando formule ripetitive.

## Uso efficiente del contesto

Il regista passa a ogni reparto il brief, i vincoli e solo i materiali utili al compito. Riutilizza copioni, storyboard e verifiche già disponibili; non ripetere un controllo senza una modifica o un dubbio concreto. Esegui in parallelo solo compiti indipendenti e raccogli risposte concise con file e risultati. La ricerca delle fonti, le decisioni creative e la revisione finale restano affidate a un modello adeguato alla complessità.

Usa `produzione/brief-reparto-modello.md` per assegnazioni circoscritte. Attiva soltanto i reparti necessari; se cambia una scena, controlla anche le dipendenze coinvolte, come voce, sottotitoli e sincronizzazione. Verifiche tecniche ripetibili possono essere svolte con strumenti locali, mantenendo i controlli creativi e di accuratezza appropriati.

Per verificare i metadati di un'esportazione senza chiedere a un modello di analizzarli, esegui `ffprobe -v error -show_entries format=duration:stream=codec_type,width,height -of json "PERCORSO_DEL_VIDEO"`. Confronta durata, dimensioni e presenza dell'audio con il brief. La presenza di una traccia audio non prova che sia udibile, naturale, sincronizzata o registrata da William: questi aspetti richiedono controlli separati.

Per un eventuale modello locale, svolgi prima una prova comparabile con il flusso attuale. Misura separatamente tempo, qualità e consumo cloud quando disponibile; non dichiarare risparmi non misurati. Non sostituire il flusso corrente se la prova non dimostra risultati adeguati.

## Prima dell'esportazione

Il regista prepara un pacchetto di revisione seguendo `produzione/flusso-produzione/revisione-prima-export.md`: storyboard visuale completo, componenti separati e testi/trascrizione parola per parola con tempi iniziali e finali `mm:ss.mmm`. William esamina la versione, chiede eventuali correzioni e dà l'approvazione finale esplicita per esportare video e progetto. Le modifiche alla produzione approvata invalidano il consenso; un'approvazione del solo copione non autorizza l'esportazione.

Fino al consenso si possono modificare i sorgenti e creare anteprime HTML o immagini statiche. Non creare nuovi MP4, neppure di prova, né pacchetti esportati del progetto. I video già esistenti si possono consultare. I tempi automatici restano dichiarati stimati; controlli di ascolto e visione vanno riportati solo se svolti. La procedura completa definisce contenuti, responsabilità e registro delle approvazioni.

Per il flusso di regia, animazione e revisione V2 consulta pipeline-video-v2.md.
