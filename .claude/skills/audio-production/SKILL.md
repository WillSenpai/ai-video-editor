---
name: audio-production
description: Sistema audio del progetto (produzione/sistema-audio) per effetti sonori dal pacchetto di William, voce dei video (Voice Studio o registrata), sincronizzazione al frame, ducking, mix e loudness con FFmpeg, registro degli errori audio e alt da ragionare. Usala per qualsiasi lavoro su effetti sonori, voce, mix o musica di un video, prima di scegliere un suono o scrivere comandi FFmpeg da zero.
---

# Audio production

Il sistema vive in `produzione/sistema-audio/`. La guida operativa completa è `produzione/sistema-audio/LEGGIMI.md`. Tutti i comandi passano dalla CLI unica `audio.cmd`. Esegui `audio.cmd doctor` all'inizio.

## Prima di toccare l'audio di un progetto (obbligatorio)
`audio.cmd lezioni --progetto <nome>` mostra regole ferree, **alt** attivi, errori recenti e suoni esclusi da William. Leggilo e tienine conto: è il modo in cui il sistema non ripete gli errori.

## Vincoli che prevalgono
- **Effetti: solo il pacchetto UR.FASTEDITOR di William** (`config/politica-audio.json`). Ricerca e piano dei cue vedono solo quello; il mix si blocca se compare un altro suono. Niente fonti esterne (Kenney, Pixabay, Openverse, librerie AI): se nessun suono del pacchetto va bene, silenzio.
- **Fonti scelte da William (08/12/2026):** per mouse click (accento), typing (digitazione), contatore dei numeri, riser metallico (attesa) e whoosh cinematici (passaggio) si usano soltanto i suoni dei 7 video YouTube che ha indicato (`suoni-youtube/`, pack «Scelti da William (YouTube)»). Questi suoni valgono solo per quei ruoli. Lavora con la tavolozza: `audio.cmd tavolozza --tono X [--musica brano] --out dati/tavolozza.json`, poi `plan ... --tavolozza dati/tavolozza.json`. Voti di William: pagina https://claude.ai/artifact/SVWGwEuAPrRGEfHWuzDFRm (db, collection `voti` e `tavolozze`).
- **Contatore e typing durano quanto l'evento:** gli eventi `counter_run` (tecnica «contatore») e `typing` (tecnica «digitazione») danno al cue `lengthSeconds` e `fadeOutSeconds`. Nel build HyperFrames usa `data-duration=lengthSeconds` e `data-fade-out=fadeOutSeconds`, non il taglio fisso a 2,5 s. Il contatore a cassetta è solo per uso non commerciale.
- **Meme e armi** sono nel pacchetto, ma valgono solo con il criterio di tono: ogni scheda di scena dichiara `"tono"` (informativo, ironico, cinematografico, bambini, scuola, delicato). Meme solo con tono ironico, sull'evento `battuta`, uno ogni 20 s; armi una per video, con tono ironico o cinematografico, sugli eventi `colpo_di_scena` o `cifra_forte`. Vietati entrambi con tono bambini, scuola o delicato.
- Dal 09/12/2026 la voce la genera Claude con Voice Studio («Voce Video», `voce_studio.py`); William dà il verdetto all'ascolto. Voci a pagamento e profilo `will` solo su sua richiesta. Lavora sempre su copie: gli originali in `archivio/originali/` sono in sola lettura. Le regole ferree della voce (pause, ripetizioni, fotogramma 0) sono in CLAUDE.md.
- Prima di qualunque render, anche di prova, serve l'approvazione esplicita di William. I mix audio di prova sono «prova tecnica, non approvata».
- Musica: decisioni in memoria (`musica-scelta`): YouTube «no copyright», download dal sito ufficiale, 3 proposte, sceglie William.

## Flusso
1. **Lezioni**: `audio.cmd lezioni --progetto <nome>` (vedi sopra).
2. **Cerca nel pacchetto**: `audio.cmd search "whoosh morbido di mezzo secondo" --type sfx`. Ogni suono ha una schedatura acustica (`schedatura.py`: forma, intensità, attacco, coda, brillantezza); la cartella del pacchetto conta più della forma misurata. I suoni approvati da William salgono, quelli bocciati in quel contesto o «mai» spariscono.
3. **Eventi → cue**: `audio.cmd plan <scheda-scena.json> --fps 30000/1001 --voice-windows <finestre.json> --progetto <nome> --out piano.json`. Regole in `config/regole-sfx.json`. Ogni evento silenziato riporta il motivo. `--pins` forza un suono (sempre del pacchetto, e il criterio di tono vale), `--disable` spegne un cue.
4. **Alt**: se il piano restituisce `alt`, fermati. Per ognuno rispondi alle sue domande guardando i cue indicati, poi registra la decisione: `audio.cmd ragiona --progetto <nome> --alt A0x --decisione corretto|mantenuto --motivo "…"`. Un alt non è un divieto: puoi mantenere la scelta, ma devi scrivere perché.
5. **Mix**: `audio.cmd render-mix audio-plan.json <cartella>` (prima `--dry-run`). Nei progetti HyperFrames gli stem vanno su tracce separate.
6. **QA**: leggi i `checks` del report; `automaticPass` non sostituisce l'ascolto.
7. **Fine progetto**: registra ogni errore emerso (da William, dai controlli o trovato da te) e gli esiti dei suoni, poi `audio.cmd chiudi-progetto <nome>`.

## Registro degli errori e apprendimento
- `audio.cmd errore --progetto X --categoria voce|suoni --sotto <sottocategoria> --descrizione "…" [--trovato-da william|controllo|claude] [--causa …] [--correzione …] [--asset id --evento tipo] [--alt]`. Le sottocategorie sono in `config/categorie-errori.json` (voce: pause, ripetizioni, parole-tagliate, respiri-rumore, volume-loudness, sincronia, trattamento, testo-letto; suoni: scelta-stile, troppi, volume-copre-voce, fuori-tempo, ripetizione-suono, coda-tagliata, fuori-contesto, intensita-durata, fonte-non-ammessa, gancio-debole).
- Registra **subito** ogni commento di William su voce o suoni, con le sue parole nella descrizione. `--alt` se William dice «sempre», «mai» o «ricordatelo».
- Esiti dei singoli suoni: `audio.cmd suono <assetId> approvato|bocciato|mai --progetto X [--evento tipo]`.
- Un errore che si ripete in 2 progetti diventa un alt; se si ripete ancora con l'alt attivo, l'alt sale di livello (1-3). `audio.cmd andamento` mostra gli errori per progetto nel tempo.
- I dati sono in `produzione/sistema-audio/apprendimento/` (errori.jsonl, alt.json, ragionamenti.jsonl, storico-suoni.json, progetti.json).

## Principi di sound design (dettagli nel vault)
- Il silenzio è una scelta. Niente whoosh a ogni movimento e niente tick a ogni numero del contatore. Gli effetti stanno sotto la voce.
- **Gancio** (William 08/12, approvato all'ascolto): nei primi secondi vale il contrario. Il planner applica da solo la zona gancio ai primi 4 s (`regole-sfx.json` → `gancioPredefinito`); se l'intro ha un colpo forte più avanti, allungala nella scheda (`"gancio": {"fino_ms": …}`, es. fino a «regala» + 0,25 s). Dentro: un suono al fotogramma 0 (colpo basso tipo sub drop, non copre la voce), riser che sale verso il colpo, un accento sulle parole chiave, ogni momento visivo sonorizzato, +3 dB, 0,12 s tra due. I suoni del gancio non contano per la densità dopo. Modello: intro del reel Amazon Ergo (`amazon-ergo-video/hf/intro.mjs`, 6° campo di EFF = suono fissato).
- Il punto di sync è il transiente, oppure il picco per whoosh e passaggi, non l'inizio del file. Il planner anticipa il file del suo offset.
- Gerarchia: narrazione > intelligibilità della voce > ritmo del montaggio > frasi musicali > beat.
- Note del vault: `node motion-knowledge/scripts/cerca.mjs "ducking"` (`audio-sync-transiente-frame`, `audio-densita-sfx-silenzio`, `audio-ducking-voce-prima`, `audio-loudness-master-misura`).
