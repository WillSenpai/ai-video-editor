# FASE 4: Pianificatore della timeline e scelta degli effetti

Esito: **implementato e testato**, con un difetto noto.

## Realizzato
- **Ingresso.** È la scheda di scena già esistente (`controllo-motion/scena.schema.json`): non serve un nuovo formato.
- **Tempi.** I fotogrammi al secondo sono una frazione esatta. Per ogni evento il frame si ricava dai millisecondi, poi i secondi come `Fraction`, poi il campione intero a 48 kHz. Ogni valore deriva dal frame, quindi l'errore non si accumula.
- **Allineamento.** Il file viene anticipato del suo `transientSeconds` o `peakSeconds`, misurati all'import. Se l'anticipo andrebbe prima dello zero, viene tagliato e segnalato.
- **Cue prodotti.** Ogni cue contiene:
  - identificativi e collocazione: cueId, visualEventId, sceneId, eventType, frame, timeSeconds;
  - ruolo e asset: audioRole (sfx oppure silence), assetId, intensity, priority;
  - sincronia: syncPoint, syncOffsetSeconds, startSample, durationSeconds;
  - livello e voce: gainDb, voiceSafe, overSpeech;
  - spiegazioni: why, reason.
  - Il piano ha un numero di versione (`planVersion`) ed è controllato da `validate_plan`.
- **Regole** in `config/regole-sfx.json`. Collegano le tecniche visive del progetto ai 18 eventi audio. Per ciascuno fissano:
  - query di ricerca, intensità, guadagno, punto di sincronia, priorità;
  - se l'evento è sicuro sotto la voce;
  - quando evitarlo e le alternative.
  - Un effetto `null` è un silenzio voluto e motivato.
- **Densità:**
  - almeno 0,6 s fra due effetti;
  - al massimo 5 effetti in 10 s;
  - nessuna ripetizione dello stesso asset entro 8 s;
  - -6 dB quando l'effetto cade sulla voce; gli effetti non sicuri sotto la voce vengono eliminati;
  - vengono scelti solo asset con licenza adatta all'uso previsto.
- **Correzioni puntuali.** `pins` forza un asset e `disabled` spegne un cue. Il resto del piano non cambia (criterio 16).

## Test superati
| Test | Cosa verifica |
|---|---|
| `test_ntsc_frames_exact` | 30 frame = 1,001 s = 48048 campioni |
| `test_no_cumulative_error_one_hour` | frame 107892 entro mezzo campione |
| `test_density_repeat_silence_pins` | densità, ripetizioni, silenzi, pin e cue spenti |
| `test_voice_safety` | effetti eliminati o attenuati sotto la voce |
| `test_license_filter` | scelta limitata agli asset con licenza adatta |
| `test_transient_lands_on_frame` | planner → FFmpeg: SFX con 50 ms di silenzio iniziale, evento a 1,234 s a 29,97 fps; transiente misurato nel file mixato con errore **< 1 ms** |

**Prova sulla scena demo.** Su 11 eventi il planner ha messo 7 effetti (4 asset diversi) e 4 silenzi:
- 2 per densità;
- 1 per un fade lento;
- 1 impatto di sezione eliminato perché cadeva sul parlato.

## Difetto E09 (corretto il 23/11/2026)
- E09 è un `text_enter` per cui la regola chiede «whoosh morbido breve». Gli era stato assegnato `whoosh-cinematic`: 5,5 s, intensità alta, transiente a 2,15 s.
- Era successo perché la finestra anti-ripetizione aveva escluso il whoosh corto e il planner prendeva il candidato successivo senza altri controlli.
- **Correzione** (`timeline._incompatible`, parametri in `regole-sfx.json → densita`):
  - scarta i candidati con intensità lontana due livelli o più da quella della regola (`maxIntensityGap: 2`). Se la scheda non ha l'intensità, la deduce dal titolo come fa la ricerca;
  - scarta quelli che durano più di 3 volte il previsto (`maxDurationRatio: 3`). La durata prevista è `durataPrevistaSeconds` della regola, oppure quella nella query («breve» = 0,6 s), oppure il default per intensità (0,6 / 1,0 / 2,0 s). `camera_transition` ha 2,0 s espliciti, quindi accetta ancora `whoosh-cinematic`;
  - se non resta nessun candidato, il cue diventa un silenzio motivato con l'elenco `discarded` dei candidati scartati e del motivo;
  - i `pins` manuali non passano dal filtro.
- **Test:** `test_e09_no_long_loud_fallback` riproduce il caso su un archivio con soli whoosh. Ora i test sono 24 su 24.
- **Sulla scena demo** (solo planner, nessun nuovo mix): E09 riceve `key-press` (corto, morbido, vicino all'alternativa «click morbido» della regola); gli altri 10 eventi restano uguali. I file in `prove/e2e-fixture/` sono ancora quelli del piano precedente: vanno rigenerati con `prova_e2e.py` quando serve una nuova prova d'ascolto.

## Limiti
- I tempi dei cue sono stime ASR della produzione cinema-voce-v3, e le tecniche visive usate sono di prova.
- Le regole sono euristiche non ancora ascoltate.
- Il VAD è basato solo sull'energia: con il 94% di parlato quasi ogni effetto risulta sopra la voce. Va affinato con la trascrizione parola per parola.
- `preRiser` non è implementato.
