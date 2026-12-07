# Repertorio audio per AI Video Editor

Versione 1 · 15 novembre 2026

## Obiettivo e priorità

Questo documento è il riferimento operativo per regista, agente audio, montatore e revisore. Aggiunge alla pipeline una fase di trattamento della voce e collega gli strumenti di sound design già selezionati.

**Prima integrazione da realizzare e collaudare — DeepFilterNet.** FFmpeg è già disponibile e gestisce conversioni, misure e lavorazioni audio. Gli altri progetti vengono valutati quando i risultati di un video mostrano una necessità concreta.

Il documento descrive il piano di integrazione. DeepFilterNet e la preparazione del modulo audio sono stati collaudati in locale. Vedi gli esiti in fondo. Il mix completo resta da verificare dopo l’approvazione della produzione.

## Catalogo dei progetti

| Priorità | Progetto | Categoria e funzione | Quando usarlo | Integrazione prevista |
|---|---|---|---|---|
| Prima integrazione | DeepFilterNet | Voce · riduzione del rumore | Rumore percepibile nella registrazione | Eseguibile locale oppure ambiente Python dedicato |
| Base già disponibile | FFmpeg | Conversione, filtri, livellamento e finalizzazione | Preparazione dei file, misure e obiettivi di consegna | Comandi da script, con parametri registrati |
| Da valutare sul risultato | NARA-WPE | Voce · riduzione del riverbero | Coda della stanza ancora evidente dopo la prima prova | Passaggio Python opzionale su copia della voce |
| Da valutare sul risultato | Spotify Pedalboard | Voce · EQ e dinamica | Timbro problematico o necessità di una catena più articolata | Catena Python con impostazioni calibrate |
| Da valutare sull’operatività | ffmpeg-normalize | Master · normalizzazione della loudness | Gestione ripetuta di più file e report di normalizzazione | Wrapper Python/CLI sopra FFmpeg |
| Modulo sound design da collaudare | Real SFX | Effetti · scelta, sincronizzazione e mix | Cue visivi da sonorizzare | Script del pacchetto audio già preparato |
| Modulo ricerca da collaudare | Openverse | Asset · ricerca audio e metadati | Libreria locale insufficiente | API, selezione e importazione con crediti |
| Modulo revisione da collaudare | Earshot | Analisi, confronto e suoni in codice | Selezione dei candidati e controllo dei render | CLI, API Python o MCP persistente |

### Collegamenti ufficiali

- DeepFilterNet — https://github.com/Rikorose/DeepFilterNet
- FFmpeg — https://github.com/FFmpeg/FFmpeg
- Filtri FFmpeg — https://ffmpeg.org/ffmpeg-filters.html
- NARA-WPE — https://github.com/fgnt/nara_wpe
- Spotify Pedalboard — https://github.com/spotify/pedalboard
- ffmpeg-normalize — https://github.com/slhck/ffmpeg-normalize
- Real SFX, repository Clipwing — https://github.com/Clipwing/skills/tree/main/skills/real-sfx
- Real SFX, pagina del progetto — https://clipwing.pro/skills/real-sfx
- Openverse, repository — https://github.com/WordPress/openverse
- Openverse, client JavaScript — https://docs.openverse.org/packages/js/api_client/index.html
- Earshot — https://github.com/Leonxlnx/earshot

## 1. Prima integrazione — DeepFilterNet

### Funzione

Ridurre il rumore nella registrazione vocale prima di aggiungere musica ed effetti. Il risultato va confrontato con l’originale a volume percepito simile, controllando intelligibilità, naturalezza e consonanti.

### Procedura di integrazione

1. Conservare la registrazione originale e creare una cartella univoca per l’esecuzione.
2. Scegliere una release compatibile con il sistema operativo. Registrare release o commit, modello, versione e checksum del modello.
3. Preferire l’eseguibile deep-filter quando disponibile per il sistema. In alternativa creare un ambiente Python dedicato e bloccare le versioni delle dipendenze dopo il collaudo.
4. Preparare con FFmpeg un WAV a 48 kHz. Mantenere la configurazione dei canali appropriata alla registrazione; per una voce mono usare un ingresso mono verificato.
5. Elaborare la traccia con compensazione del ritardo abilitata.
6. Verificare durata, numero di campioni e allineamento con l’originale. Controllare attacco della prima parola e fine dell’ultima.
7. Confrontare un segmento con parlato, una pausa e un passaggio con consonanti o voce debole.
8. Usare la versione elaborata quando il confronto mostra un miglioramento. Se compaiono artefatti, provare impostazioni meno aggressive oppure conservare l’originale e registrare la decisione.

### Esempio CLI per l’eseguibile

I percorsi sono esempi da sostituire. Verificare le opzioni della release installata con deep-filter --help. Il modello deve essere scelto esplicitamente, perché il default documentato può variare tra implementazioni e release.

```sh
ffmpeg -i "voce-originale.wav" -ar 48000 -c:a pcm_s16le "voce-48k.wav"
deep-filter --compensate-delay --model "modello.tar.gz" --output-dir "voce-pulita" "voce-48k.wav"
```

Lo script di integrazione deve controllare il codice di uscita e il file effettivamente generato, evitando di assumere un nome di output senza verificarlo.

### Consegna all’agente successivo

- Percorso della voce selezionata.
- Originale conservato per confronto.
- Frequenza di campionamento, canali, durata e allineamento verificati.
- Versione del programma e modello.
- Parametri utilizzati.
- Timecode controllati e risultato del confronto.

DeepFilterNet copre prioritariamente la riduzione del rumore. Un risultato con riverbero residuo attiva una valutazione specifica della stanza.

## 2. Base disponibile — FFmpeg

Utilizzare l’installazione già presente, verificando quali filtri offre la build.

| Esigenza | Funzione da valutare | Verifica richiesta |
|---|---|---|
| Preparazione WAV | Conversione e ricampionamento | Canali, sample rate e durata |
| Voce disomogenea | speechnorm oppure compressione calibrata | Frasi deboli, respiri, rumore nelle pause |
| Basse frequenze indesiderate | highpass | Corpo e naturalezza della voce |
| Correzione timbrica | equalizer / filtri appropriati | Confronto a livello simile |
| Sibilanti evidenti | deesser, se disponibile nella build | Consonanti e intelligibilità |
| Loudness finale | loudnorm con analisi e applicazione | LUFS e true peak sull’output effettivo |

Scegliere i parametri sul materiale. La presenza del filtro non determina automaticamente la sua utilità per ogni registrazione.

La normalizzazione finale viene eseguita sul mix completo. L’obiettivo LUFS e il limite di true peak dipendono dalla destinazione e vengono annotati nel progetto. Controllare anche il file codificato finale, perché la codifica può modificare i picchi.

## 3. Valutazione condizionale — NARA-WPE

**Segnale di attivazione** — Il revisore sente riverbero o una coda della stanza che rende il parlato meno nitido.

NARA-WPE implementa Weighted Prediction Error per la dereverberazione. Preparare un confronto su estratti rappresentativi, verificando la compatibilità della configurazione con il numero di canali disponibile. La resa dipende dalla registrazione e dai parametri.

Accettare il trattamento quando il riverbero diminuisce e il parlato resta naturale. Se il risultato è metallico, impoverito o instabile, conservare il percorso precedente.

Provare la posizione del passaggio rispetto alla riduzione del rumore su un campione comune. Registrare l’ordine che funziona meglio per quel materiale.

## 4. Valutazione condizionale — Spotify Pedalboard

**Segnale di attivazione** — La voce resta cupa, aspra, troppo variabile o richiede una catena di elaborazione più controllabile.

Pedalboard fornisce effetti audio utilizzabili da Python. Può ospitare una catena con filtri, EQ e compressione. L’automazione che sceglie le impostazioni deve essere progettata e collaudata.

Prima prova consigliata per la pipeline
- Creare un profilo sulla voce e sul microfono usati.
- Applicare correzioni moderate e verificare più frasi.
- Registrare parametri e livello del confronto.
- Aggiornare il profilo soltanto quando il nuovo risultato migliora l’ascolto.

Il profilo richiede rivalutazione se cambiano microfono, stanza o distanza dalla capsula. La parità con Voice AutoEQ di Auphonic resta da dimostrare.

## 5. Valutazione condizionale — ffmpeg-normalize

**Segnale di attivazione** — La normalizzazione manuale o gli script FFmpeg diventano difficili da mantenere, soprattutto con molti file.

Il progetto automatizza la normalizzazione tramite FFmpeg e dispone di interfacce utilizzabili in una pipeline. Valutarlo come semplificazione operativa del passaggio di finalizzazione.

Eseguire una sola finalizzazione autorevole del mix. Se ffmpeg-normalize assume quel compito, coordinare o sostituire il precedente passaggio loudnorm. Verificare formato, codec, target, true peak e mantenimento delle altre tracce eventualmente presenti.

## 6. Sound design — Real SFX, Openverse ed Earshot

### Real SFX

Usare il video di riferimento e i cue per scegliere e posizionare gli effetti. Consegnare una traccia SFX separata, il mix e l’elenco delle scelte. La voce trattata entra nella base prima del mix degli effetti.

### Openverse

Usare la ricerca quando manca un suono adatto nella libreria. Per ogni file importato conservare autore, titolo, URL originale, licenza e attribuzione. Verificare l’accesso all’API sul computer di produzione; il precedente test da questo ambiente ha ricevuto HTTP 403.

Nel modulo precedente il client npm ha presentato import interni non risolti. Lo script fornito usa un adattatore REST diretto. La ricerca e il download restano da collaudare integralmente.

### Earshot

Usarlo per confrontare candidati, misurare e descrivere il mix e supportare la revisione. Le funzioni di generazione in codice possono essere impiegate per effetti scelti esplicitamente, registrandone la provenienza.

La classificazione automatica aiuta il revisore a individuare passaggi da ascoltare. Il giudizio conclusivo sulla naturalezza e sull’effetto narrativo richiede ascolto.

## 7. Flusso nella pipeline

| Fase | Responsabile | Input | Output |
|---|---|---|---|
| Identità sonora | Regista | Tema, stile visivo, destinazione | Intenzione sonora e momenti da enfatizzare |
| Preparazione voce | Agente audio | Registrazione originale | WAV verificato |
| Pulizia iniziale | Agente audio | WAV e modello DeepFilterNet | Voce elaborata e confronto |
| Valutazione dei problemi residui | Revisore | Originale ed elaborato | Eventuale prova WPE, EQ o livellamento |
| Stabilizzazione della timeline | Regista e animatore | Voce selezionata | Cue sul tempo del render |
| Ricerca e selezione effetti | Agente audio | Cue e libreria | Asset con metadati |
| Mix | Agente audio e montatore | Voce, musica, SFX | Mix di revisione e tracce separate |
| Finalizzazione | Montatore | Mix selezionato | Output con obiettivi audio misurati |
| Revisione finale | Revisore | Render codificato e report | Esito, timecode e interventi richiesti |

### Lavoro in contemporanea

La ricerca di effetti e l’analisi della registrazione possono procedere mentre DeepFilterNet elabora la voce. La scelta definitiva dei cue attende la voce selezionata. Il mix attende asset e cue definitivi. La normalizzazione finale attende il mix.

Ogni produzione usa una cartella univoca. Originali e modelli condivisi vengono letti, mentre output, cache modificabili e report appartengono all’esecuzione. Preparare installazioni e modelli prima di avviare più produzioni. Limitare la concorrenza in base a memoria e CPU disponibili.

## 8. Registro dopo ogni video

Compilare una riga per problema osservato. Introdurre un componente opzionale quando una prova sullo stesso estratto dimostra un vantaggio.

| Video e revisione | Timecode | Problema osservato | Strumento e parametri provati | Risultato A/B | Decisione |
|---|---|---|---|---|---|
| Da compilare | Da compilare | Rumore, riverbero, timbro, livello o picchi | Versione e configurazione | Migliorato, invariato o peggiorato | Mantieni, modifica o scarta |

Controllare voce isolata e mix, sia in cuffia sia dall’altoparlante del telefono. Confrontare a livello percepito simile. Se la registrazione è già pulita, annotare anche l’eventuale scelta di usare l’originale.

## 9. Versioni, riuso e licenze

Per rendere il repertorio riproducibile conservare versione o commit, configurazione, modello, checksum e dipendenze dell’installazione collaudata.

DeepFilterNet dichiara codice e pesi del repository sotto MIT oppure Apache-2.0 a scelta. NARA-WPE è MIT. Pedalboard è GPL-3.0. Per FFmpeg, ffmpeg-normalize, Clipwing, Openverse e Earshot conservare e verificare i testi di licenza della release adottata e quelli dei componenti distribuiti. Gli asset sonori hanno condizioni proprie.

Il documento raccoglie riferimenti e istruzioni originali d’integrazione. Il codice dei progetti viene acquisito dalla versione scelta al momento dell’implementazione.

## 10. Collegamento al progetto

Collocazione suggerita — produzione/repertorio-audio.md.

Aggiungere alle istruzioni dell’agente audio il percorso di questo documento e il riferimento al LEGGIMI del modulo audio già preparato. Usare DeepFilterNet come prima integrazione da collaudare. Registrare il risultato prima di estendere la catena ai componenti opzionali.

Il documento può diventare una risorsa interna della futura skill audio. La registrazione di una skill nell’IDE e l’installazione dei programmi sono passaggi distinti da questo repertorio.


## Integrazione e collaudo locale

Il modulo operativo è in [audio-pipeline/LEGGIMI.md](audio-pipeline/LEGGIMI.md).
DeepFilterNet 0.5.6 su Windows produce le copie per il confronto; modello DeepFilterNet3 ONNX
SHA-256 `c94d91f70911001c946e0fabb4aa9adc37045f45a03b56008cb0c8244cb63616`.
Prima prova su 12 secondi di registrazione, con e senza aggiunta di rumore rosa sintetico.
FFmpeg e DeepFilterNet hanno elaborato entrambi gli ingressi in locale. Verificati canali, frequenza e durata in campioni.
Ascolto di attacchi, consonanti e timbro ancora da completare. La registrazione originale resta
selezionata. Prova del ripiego Openverse 403 superata con risposta simulata.

L'analisi tecnica stima uno scarto di 0 ms nelle finestre 1,13–1,60 s, 5,10–5,60 s e
10,65–11,25 s, su entrambi i confronti. Nell'estratto con rumore aggiunto, il livello RMS della
pausa a 0,10–0,75 s passa da –46,21 a –56,06 dBFS.

La preparazione reale ha completato misure Earshot light, indicizzazione Real SFX e ricerca.
La ricerca Openverse `rain` ha restituito dieci candidati; nessuno è stato importato.
Real SFX ha risolto un clic a 1,30 s in modalità piano, con protezione della voce.
L'analisi Earshot completa ha incontrato un blocco del controllo applicazioni Windows.
Ranking semantico e verifica del mix codificato restano da collaudare.
