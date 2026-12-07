# Sistema Intelligente di Produzione Audio — guida operativa

Stato al 07/12/2026. Il codice è in `audiosys/`, la CLI unica è `audio.cmd` (Windows) e i test si lanciano con `audio-test.cmd`. Quanto è stato verificato fino al 23/11 è riportato in `report-conclusivo.md`.

## Regole in vigore (07/12/2026)

- **Effetti solo dal pacchetto UR.FASTEDITOR di William** (`config/politica-audio.json`). Ricerca e piano dei cue vedono solo quello, il mix si blocca con un altro suono. I 48 effetti di altre fonti sono stati eliminati (`archivio/eliminati-2026-12-07.json`); l'archivio contiene 897 effetti del pacchetto più voci e musiche di prova. Le sezioni su Open Game SFX Index e Openverse qui sotto restano solo come documentazione: per gli effetti non si usano più.
- **Tono del video** nella scheda di scena (`"tono"`): decide se meme e armi del pacchetto sono ammessi (criterio in `politica-audio.json`).
- **Schedatura**: `schedatura.py` misura ogni effetto (forma, intensità, attacco, coda, brillantezza) e aggiunge etichette dal nome; la cartella del pacchetto conta più della forma. La cartella «230 mixed sound effcts» vale come meme.
- **Timeline HyperFrames**: voce, musica ed effetti su tracce separate (CLAUDE.md); il `master.wav` di questo sistema serve a misurare loudness e picchi, non come traccia del video.
- **Apprendimento**: registro degli errori per categoria (voce registrata, suoni), alt da ragionare, storico dei singoli suoni. Vedi la sezione «Apprendimento» in fondo.

## Architettura

```
scheda di scena (controllo-motion)  ──►  Pianificatore timeline (timeline.py) ──► piano cue (frame → campioni)
          ▲                                      │ regole-sfx.json, densità, voice-safe
trascrizione / VAD voce (analysis.py) ──────────┤
                                                 ▼
Fonti ─► Connettori (sources.py) ─► Registro (registry.py) ◄─► Ricerca (search.py) / Musica (recommend.py)
 OGSFX, Openverse, locali             originali immutabili + schede JSON + SQLite       licenze (licensing.py)
                                                 │
                                                 ▼
                          audio-plan.json ─► Mix FFmpeg (mix.py): bus Voice/Music/SFX/Ambience → Master
                                             ducking a inviluppo · guadagno + limiter · stem
                                                 │
                                                 ▼
                          report-tecnico.json (QC misurato sul file) · crediti (recommend.credits)
                                                 │
                                                 ▼   dopo l'approvazione di William
                          HyperFrames: stem su tracce separate (voce, musica, effetti); master.wav solo per le misure
```

| Modulo del master prompt | Dove |
|---|---|
| 1 Registro · 3 Acquisizione | `audiosys/registry.py` |
| 2 Connettori | `audiosys/sources.py`, `config/fonti.json` |
| 4 Analisi | `audiosys/analysis.py` |
| 5 Selezione SFX · 9 Timeline | `audiosys/timeline.py`, `config/regole-sfx.json`, `audiosys/search.py` |
| 6–7 Musica | `audiosys/recommend.py`, `analysis.musical` (parziale) |
| 8 Voce · 10 Mix · 11 QC | `audiosys/mix.py` |
| 12 Conoscenza | vault `motion-knowledge/knowledge/audio-*.md` |
| 13 Licenze | `audiosys/licensing.py`, `recommend.credits` |
| 14 Agenti | skill `audio-production`, `.codex/agents/audio_video.toml` |

## Requisiti e installazione

Non serve nessuna installazione nuova. Il sistema riusa:
- l'interprete Python 3.11 di uv in `%APPDATA%\uv\python\cpython-3.11-windows-x86_64-none\python.exe`. La `.venv` di `audio-pipeline` è bloccata dal controllo applicazioni di Windows;
- le librerie in `produzione/audio-pipeline/.deps`: numpy, scipy, soundfile, pyloudnorm, librosa. `audio.py` le aggiunge da solo a `sys.path`;
- FFmpeg e ffprobe installati da WinGet (versione 9.0.2 full).

Verifica:

```powershell
cd "produzione\sistema-audio"
.\audio.cmd doctor          # versioni, filtri FFmpeg, numero di asset
.\audio-test.cmd            # 24 test (archivio temporaneo)
```

Variabili d'ambiente, tutte facoltative:

| Variabile | Uso |
|---|---|
| `AUDIOSYS_ARCHIVE` | Sposta l'archivio |
| `AUDIOSYS_CACHE` | Sposta la cache |
| `OPENVERSE_TOKEN` | Token Openverse. Non viene mai scritto su file |

## Catalogo

- **Originali**: `archivio/originali/<sha[:2]>/<sha>.<ext>`. Sono in sola lettura e indirizzati per contenuto, quindi un file identico si archivia una volta sola.
- **Schede**: `archivio/schede/<assetId>.json`. Sono la fonte di verità. Lo schema è in `schema/asset.schema.json`.
- **Indice**: `archivio/catalogo.sqlite`. Si ricostruisce con `audio.cmd rebuild-index`.
- **Integrità**: `audio.cmd integrity` ricalcola tutti gli SHA-256.
- **Backup**: basta copiare `archivio/`. L'indice SQLite si rigenera.
- **Migrazioni**: `schemaVersion` sta nelle schede e nella tabella `meta`. Una versione nuova richiede una funzione di migrazione sulle schede, poi `rebuild-index`.

### Importare

```powershell
.\audio.cmd import "C:\percorso\suono.wav" --type sfx --tags whoosh,transition --intensity low --license CC0-1.0 --license-status pending_review --source-url https://...
.\audio.cmd import ... --dry-run                     # mostra la scheda senza scrivere nulla
.\audio.cmd sources refresh                          # scarica solo index.json dell'Open Game SFX Index (~2,5 MB)
.\audio.cmd search "click moderno per UI" --external # cerca nel catalogo locale e poi nell'indice in cache
.\audio.cmd sources import interface-sounds_back_001 # scarica UN file e verifica lo SHA-256 dell'indice
.\audio.cmd sources openverse "soft whoosh"          # solo metadati; import manuale dopo il controllo della pagina d'origine
python popola.py                                     # set iniziale (idempotente)
```

### Diritti

Uno stato di licenza si cambia solo con una prova:

```powershell
.\audio.cmd set-license <assetId> verified --evidence-url https://... --note "pagina controllata il ..."
```

Controlli per contesto d'uso: `.\audio.cmd verify-license <assetId> commercial_publish`. I contesti disponibili sono `internal_test`, `review_preview`, `commercial_publish`, `noncommercial_publish` e `client_delivery`.

Per i pacchetti dell'OGSFX la prova primaria (la pagina Kenney) si registra in `config/fonti.json` → `packEvidence`. Senza prova gli asset restano `pending_review`.

## Produzione

1. **Finestre di parlato**: si ricavano dalla voce effettiva (VAD energetico in `analysis.speech_windows`) oppure dalla trascrizione verificata.
2. **Piano dei cue**: `.\audio.cmd plan scena.json --fps 30000/1001 --voice-windows finestre.json --usage review_preview --out piano-sfx.json`.
   - Per correggere un evento senza rifare il resto usa `--pins pins.json` (`{"E05": "<assetId>"}`) oppure `--disable E03`.
3. **Musica**: `.\audio.cmd recommend-music contesto.json`. Il contesto contiene `mood`, `energy`, `bpmRange`, `durationSeconds` e `voiceOver`.
4. **Piano audio**: `audio-plan.json`. Un esempio completo è `prove/e2e-fixture/audio-plan.json`. Contiene:
   - voce con la catena `process`;
   - musica con fade e automazione d'intensità;
   - ducking con `mode` envelope o sidechain, `reductionDb`, `attack`, `hold` e `release`;
   - SFX dal piano dei cue;
   - profilo di loudness (`config/profili-loudness.json`).
5. **Mix**: `.\audio.cmd render-mix audio-plan.json <cartella>`, oppure `--dry-run` per vedere solo il comando FFmpeg. L'uscita comprende:
   - `master.wav` (24 bit, 48 kHz);
   - gli stem `stem_voice`, `stem_music`, `stem_music_dry`, `stem_sfx` e, se presente, `stem_ambience`;
   - `premaster.wav`, `report-tecnico.json` e una copia di `audio-plan.json`.
6. **Crediti**: `.\audio.cmd credits audio-plan.json --usage commercial_publish`. Se un asset non è idoneo, `exportAllowed` vale `false` e l'asset compare in `blocked`.
7. **Audit**: `.\audio.cmd audit-mix <file> --profile preview` controlla qualunque file, anche l'MP4 finale dopo il render approvato.

### Chi fa cosa

| Componente | Compiti |
|---|---|
| FFmpeg | Unico motore di mix e di normalizzazione |
| HyperFrames | Usa gli stem su tracce separate, con volumi e fade sul clip; niente Remotion dal 27/11/2026 |
| Real SFX (`audio-pipeline`) | Resta disponibile per la critica dei cue. Il suo mix è alternativo a questo: decisione di William |

### Voce

La catena (`highpass`, `acompressor`, `deesser` opzionale) si applica nel grafo del mix e lavora sempre su copie.

Opzioni ricavate dal corso Envato (`report-corso-envato.md`), tutte spente di default:
- `process.denoiseDb` (6-8 consigliati, massimo 12) applica `afftdn`;
- `process.expander: true` (con `expanderThresholdDb`, default -35) applica `agate` con rapporto 1,5:1 e abbassa i silenzi tra le frasi;
- sulla musica, `music[].carveDb` (circa 5) toglie qualche dB tra 1,5 e 7 kHz per lasciare spazio alla voce. DeepFilterNet resta in `audio-pipeline/voice_ab.py`: si usa prima del mix, sull'estratto, con confronto A/B e ascolto. La copia trattata va importata come `voice` o `derived`.

## Diagnostica

| Problema | Cosa fare |
|---|---|
| «Permission denied» su python | Usare `audio.cmd`, non la `.venv` |
| `sources refresh` restituisce HTTP 403 o un errore di rete | Il catalogo locale e la cache continuano a funzionare |
| `checksum diverso dall'indice` | Il download viene scartato. Ripetere più tardi o segnalarlo al manutentore dell'indice |
| `report-tecnico.json` con `automaticPass: false` | Leggere `checks`. Non alzare il master per compensare: correggere il rapporto fra i bus |
| Unicode nella console | `$env:PYTHONIOENCODING="utf-8"` |

## Apprendimento (07/12/2026)

Ogni errore audio viene registrato e il sistema lo usa nei progetti successivi. I dati sono in `apprendimento/`.

| Comando | Quando |
|---|---|
| `audio.cmd lezioni --progetto X` | Prima di lavorare sull'audio: regole ferree, alt attivi con le domande, errori recenti, suoni esclusi |
| `audio.cmd errore --progetto X --categoria voce\|suoni --sotto <sotto> --descrizione "…"` | Subito, per ogni errore: commento di William, controllo automatico o errore trovato da sé. `--alt` crea subito l'alt |
| `audio.cmd suono <assetId> approvato\|bocciato\|mai --progetto X [--evento tipo]` | Esito di un singolo effetto |
| `audio.cmd plan … --progetto X` | Il piano segnala gli alt che scattano sui cue |
| `audio.cmd ragiona --progetto X --alt A0x --decisione corretto\|mantenuto --motivo "…"` | Risposta a un alt scattato |
| `audio.cmd chiudi-progetto X` | Fine progetto: conteggi, alt non ragionati, confronto con i progetti precedenti |
| `audio.cmd andamento` | Errori per progetto nel tempo |

- **Categorie** (`config/categorie-errori.json`): voce (pause, ripetizioni, parole-tagliate, respiri-rumore, volume-loudness, sincronia, trattamento, testo-letto) e suoni (scelta-stile, troppi, volume-copre-voce, fuori-tempo, ripetizione-suono, coda-tagliata, fuori-contesto, intensita-durata, fonte-non-ammessa). Ogni sottocategoria ha le domande che il suo alt farà porre.
- **Alt**: nasce quando la stessa sottocategoria sbaglia in 2 progetti (o subito con `--alt`). Non blocca: ferma il lavoro finché non si ragiona e si scrive la decisione. Se l'errore si ripete con l'alt attivo, il livello sale (1 promemoria, 2 attenzione, 3 massima attenzione). Alcuni alt hanno un trigger che il piano dei cue riconosce da solo (effetto forte sopra la voce, troppi effetti in 10 s, meme o armi).
- **Storico dei suoni**: approvato fa salire un suono nella ricerca, bocciato su un tipo di evento lo esclude da quell'evento, «mai» lo esclude ovunque.
- **Regole ferree**: restano blocchi veri solo quelle di William (voce senza pause e ripetizioni, loudness, solo il suo pacchetto, niente render senza ok). Sono elencate in `config/categorie-errori.json` e mostrate da `lezioni`.
- Il registro è partito con 12 errori già documentati (`apprendimento/semina-2026-12-07.py`), da cui sono nati due alt: A01 ripetizioni nella voce, A02 suoni fuori dal pacchetto.
