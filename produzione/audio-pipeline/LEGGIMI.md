# Audio per AI Video Editor

Questo modulo collega Real SFX, Openverse ed Earshot alla produzione video. Copia la cartella in produzione/audio-pipeline. I percorsi nei file di configurazione sono relativi alla posizione di quel file, anche quando il percorso del progetto contiene spazi.

## Installazione una tantum

Servono Python 3.10+, Node.js 20+ e FFmpeg con ffprobe nel PATH. Da questa cartella esegui:

```sh
python install.py
```

Su macOS/Linux puoi usare python3. Lo script crea .venv e installa Earshot con il supporto MCP e il client Openverse con il lockfile incluso. Le dipendenze Python vengono risolte dal gestore pip. Il download di Torch può essere grande. Earshot può richiedere modelli locali alla prima analisi semantica.

Controlla l'installazione:

```sh
.venv/bin/python -m earshot doctor --load
ffmpeg -version
ffprobe -version
```

Su Windows sostituisci .venv/bin/python con .venv/Scripts/python.exe in tutti gli esempi. I comandi di avvio del modulo possono usare il Python di sistema.

## Windows con controllo applicazioni

Se Windows blocca il launcher Python della .venv, usa una copia Python 3.11 già installata con uv e una directory di dipendenze dedicata:

```powershell
$audioPython = (uv python find --no-project 3.11).Trim()
uv pip install --python $audioPython --target .deps --extra-index-url https://download.pytorch.org/whl/cpu ./vendor/earshot
$env:AUDIO_PIPELINE_PYTHON = $audioPython
$env:PYTHONPATH = (Resolve-Path .deps).Path
```

Le ultime due righe valgono per la sessione PowerShell corrente. Il collaudo Windows ha verificato
Earshot 0.4.1 in modalità light, che misura durata, LUFS, true peak e rumore di fondo senza i modelli
semantici. Il report elenca onsets, tonalità e pitch fra le misure saltate. Il controllo applicazioni
ha bloccato una libreria nativa usata dalla misura completa e il ranking semantico resta da collaudare.

## Prima produzione

1. Copia config.example.json in config.json.
2. Imposta video sul render con voce e musica di base e cues sulla lista degli eventi visivi. cues.example.json mostra il formato. Per una produzione con SFX già presenti, prepara prima un render della base voce/musica usando le tracce originali.
3. Imposta libraries sulle cartelle dei suoni e queries sulle ricerche utili. Crea la cartella sounds se scegli il percorso dell'esempio.
4. Avvia la preparazione:

```sh
python pipeline.py config.json --prepare-only
```

Il comando stampa la cartella runs/<id>. Al suo interno trovi candidates.json di Openverse, baseline.json di Earshot in modalità light, index.json di Real SFX, input.json e i log. Le tre attività vengono lanciate in parallelo. Openverse parte solo quando configuri queries. Se risponde HTTP 403, discovery.json registra il problema e indicizza comunque la libreria locale. Gli altri errori conservano i risultati già prodotti e interrompono il comando.

## Selezione e importazione dei suoni

L'agente audio legge candidates.json, controlla la pagina originale del candidato e sceglie registrazioni coerenti con la scena. La ricerca predefinita usa CC0 e CC BY. Conserva titolo, autore, licenza e URL, e applica i crediti richiesti nella consegna.

Per importare un risultato, usa il suo ID esatto:

```sh
python import_audio.py runs/ID/candidates.json ID_AUDIO sounds
```

Ogni download occupa una sottocartella unica e conserva credits.json. I link dei fornitori possono scadere o richiedere accesso: in tal caso ripeti la ricerca o scegli un altro risultato. I file con estensione .audio richiedono identificazione/conversione con FFmpeg prima dell'indicizzazione. Verifica sempre il file importato con ffprobe.

Per confrontare i candidati con Earshot:

```sh
.venv/bin/python -m earshot rank "soft short paper movement" sounds/candidato1.wav sounds/candidato2.wav --out ranking.json
```

Usa i percorsi reali stampati dall'importatore. L'analisi ordina i candidati e supporta la scelta. Il confronto finale richiede ascolto.

## Mix e revisione

Dopo l’approvazione esplicita di William per la versione corrente e con librerie popolate, esegui:

```sh
python pipeline.py config.json --approved-render
```

Il modulo prepara nuovamente indice, ricerca e analisi, converte i cue con Real SFX, costruisce il mix con --voice-safe e lancia in parallelo la critica Real SFX e la timeline Earshot. La ricerca aggiuntiva resta disponibile come proposta per successive revisioni. L'importazione dei risultati scelti avviene prima del mix tramite il comando precedente.

La consegna comprende film_sfx.mp4, film_sfx_sfx_track.wav, film_sfx_resolved_cues.json, il report cue generato da Real SFX, earshot-review.json e i log. status.json indica rendered_for_review quando i comandi terminano correttamente. Il revisore legge real-review.log e controlla i timecode segnalati. Questo stato certifica la conclusione dei comandi, mentre la valutazione artistica e l'approvazione del video seguono il processo del progetto.

## Accesso dagli agenti

| Ruolo | Consegna e strumenti |
|---|---|
| Regista | Identità sonora, eventi da enfatizzare, pause, rapporto con la voce |
| Animatore | Cue in secondi riferiti esattamente al render, con t, type, g e len quando serve |
| Audio | config.json, ricerca Openverse, importazione, confronto Earshot, mix Real SFX |
| Montatore | MP4 e traccia WAV separata, stessa durata e stessi riferimenti temporali |
| Revisore | Report, ascolto dei passaggi e richiesta di nuova esecuzione con parametri corretti |

Aggiungi alle istruzioni del ruolo audio il riferimento a questo LEGGIMI.md e a vendor/real-sfx/SKILL.md. Per Earshot consulta vendor/earshot/README.md. I file originali delle skill sono inclusi come riferimento. Il modulo non registra automaticamente skill o MCP nell'IDE.

Earshot è accessibile anche come server MCP:

```sh
.venv/bin/python -m earshot mcp
```

Nella configurazione MCP del tuo agente usa il percorso assoluto del Python della .venv, gli argomenti ["-m", "earshot", "mcp"] e EARSHOT_THREADS=2. Mantieni un server persistente per evitare di ricaricare i modelli a ogni analisi. Il runner usa la CLI, quindi funziona anche senza MCP.

Openverse usa accesso anonimo per default. Per l'autenticazione, imposta OPENVERSE_CLIENT_ID e OPENVERSE_CLIENT_SECRET nell'ambiente del processo. Le credenziali restano fuori dai JSON del progetto.

## Concorrenza

Ogni comando pipeline.py crea una directory UUID, copia gli input descrittivi e usa REAL_SFX_CONFIG, REAL_SFX_INDEX e REAL_SFX_STEADY dedicati. Le librerie vengono lette e devono restare stabili durante l'indicizzazione e il mix. Importa nuovi suoni prima di avviare una produzione.

Puoi avviare due configurazioni da terminali diversi. I report e i render hanno percorsi distinti. Le analisi Earshot usano due thread per processo per default; modifica threads in base alle risorse disponibili. Esegui l'installazione e doctor --load prima delle produzioni parallele per preparare ambiente e modelli. Più processi Earshot consumano più memoria; il server MCP persistente è utile per molte richieste.

La scrittura del mix attende indice e cue. La revisione attende il mix. Queste dipendenze mantengono coerenti gli output. Un fallimento produce status=failed e conserva i log. Rilanciando il comando si crea una nuova esecuzione senza sovrascrivere quella precedente.

## Scelte del modulo e verifica

Real SFX gestisce l'unica traccia effetti finale. Earshot svolge analisi e selezione; il suo generatore SFX resta disponibile dalla CLI ma richiede una decisione esplicita sulle scene interessate per evitare effetti duplicati. Il preset --ui library usa le registrazioni delle cartelle configurate.

Il pacchetto è un modulo da integrare. Non modifica l'archivio AI Video Editor originale. I test inclusi nella verifica di consegna coprono struttura, sintassi e orchestrazione con processi simulati. Il rendering completo con modelli Earshot e una tua produzione deve essere collaudato dopo l'installazione.

## Fonti

- Real SFX di Clipwing https://clipwing.pro/skills/real-sfx
- Sorgenti Real SFX https://github.com/Clipwing/skills
- Earshot https://github.com/Leonxlnx/earshot
- Openverse https://docs.openverse.org/packages/js/api_client/index.html

Le licenze e le istruzioni dei progetti distribuiti sono conservate nelle rispettive cartelle vendor. Le registrazioni importate conservano le loro condizioni e crediti.

Il pacchetto npm Openverse verificato presenta import interni non risolti in Node. Lo script di ricerca incluso usa quindi direttamente la stessa API REST con fetch, autenticazione e retry, per evitare quel problema. Il client ufficiale resta dichiarato nel package.json per futuri aggiornamenti.

La prova della ricerca online da questo ambiente ha restituito HTTP 403. La ricerca reale e il download dei risultati restano da verificare sul computer di produzione. Se ricevi 403, il runner conserva l'errore in openverse.log e continua con la libreria locale. La pipeline completa con modelli e rendering non è stata eseguita qui.


## Trattamento facoltativo della voce

DeepFilterNet si prova localmente sulla registrazione originale o su un estratto, prima del mix.
Su Windows, dalla cartella del modulo:

```powershell
python voice_ab.py "C:/percorso/registrazione.m4a" --exe "./tools/deepfilter/deep-filter.exe" --model "./tools/deepfilter/DeepFilterNet3_onnx.tar.gz"
```

Il comando preserva i file di partenza e crea copie a 48 kHz per l'ascolto A/B.
Il report voice-review.json contiene percorso delle due copie a volume simile, versione, hash
del modello, numero di campioni e stato dell'ascolto. Verifica attacco, pausa, consonanti e ultima
parola. La scelta iniziale del report è la registrazione originale. Il montatore usa la copia trattata
solo dopo verifica all'ascolto e annota la decisione. L'eseguibile e il modello Windows sono
[DeepFilterNet v0.5.6](https://github.com/Rikorose/DeepFilterNet/releases/tag/v0.5.6), DeepFilterNet3 ONNX.
