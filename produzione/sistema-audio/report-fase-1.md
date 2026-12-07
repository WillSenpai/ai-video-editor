# FASE 1: Registro degli asset audio

Esito: **implementato e testato**, con test unitari e catalogo reale popolato. 23/11/2026.

## Realizzato
- **Storage.** Uso SQLite più filesystem, perché nel workspace non c'è nessun database.
  - Gli originali stanno in `archivio/originali/<sha[:2]>/<sha>.<ext>`, in sola lettura, verificati con SHA-256 dopo la copia.
  - Ogni asset ha una scheda JSON in `archivio/schede/`, che è la fonte di verità.
  - `catalogo.sqlite` è un indice che si può ricostruire.
- **Schema v1.** È descritto in `schema/asset.schema.json`; la validazione eseguibile è `registry.validate`. Contiene:
  - `source`;
  - `licensing`: stato, permessi separati, prove, attribuzione, rischio Content ID;
  - `file`: sha256, formato, durata, frequenza di campionamento, canali, profondità di bit;
  - `locations` per i duplicati;
  - `analysis`;
  - `timing`: inizio percepibile, transiente, picco;
  - `usage`, `ratings`, `rejectedReasons`.
- **Licenze.**
  - `licenseStatus` ha 6 stati.
  - Ci sono 8 permessi, ciascuno unknown, allowed, restricted o prohibited, separati dallo stato.
  - `verify_license(asset, uso)` copre 5 contesti d'uso.
  - Uno stato `verified` senza prove viene rifiutato.
- **Operazioni:**
  - import idempotente, con riconoscimento dei duplicati via SHA-256 e registrazione delle posizioni aggiuntive;
  - `--dry-run`, `rebuild-index`, `integrity`;
  - `set-license` con prova;
  - `record_usage`;
  - protezione dal path traversal.
- **Analisi tecnica all'import:**
  - picco e true peak (sovracampionamento 4x);
  - RMS, LUFS e clipping;
  - rumore di fondo e SNR stimato;
  - silenzi e offset del transiente.

## Test superati
- **Import completo:** `test_import_dedup_immutable_rebuild_integrity` copre l'import, il duplicato trovato in un'altra posizione, la sola lettura, la durata di 0,4 s e il transiente a 50 ms ±2 ms. Verifica anche la ricostruzione dell'indice e il rilevamento di un file alterato.
- **Protezioni:** `test_dry_run_writes_nothing`, `test_reject_non_audio_and_bad_type`, `test_path_traversal_guard`.
- **Licenze:** `TestLicensing` (5 test).
  - Gli asset `pending_review` sono accettati per test e anteprime, rifiutati per l'uso commerciale.
  - Un CC0 verificato è accettato; un NC è vietato.
  - Un BY senza testo di attribuzione è bloccato.
  - Una licenza ignota porta tutti i permessi a `unknown`.
- **Catalogo reale:** 25 asset. `integrity` dà 25/25 ok, `rebuild-index` 25 indicizzati e 0 non validi. Una seconda esecuzione di `popola.py` trova solo duplicati.

## Scoperte
- **Duplicati nella skill.** Le 3 copie degli effetti della skill media-use danno 17 asset unici, non 19: `click.mp3` è identico byte per byte a `click-soft.mp3`, e `whoosh.mp3` a `whoosh-short.mp3`.
- **Cartelle collegate.** `.claude/skills/media-use` e `.agents/skills/media-use` portano allo stesso percorso, quindi le posizioni registrate sono 2, non 3.
- **Sopra 0 dBFS.** Alcuni mp3 decodificati superano 0 dBFS (per esempio glitch-2 a +0,82).

## Limiti
- Non c'è un'impronta percettiva (Chromaprint): i duplicati si riconoscono solo se identici byte per byte.
- Non ci sono embedding: la ricerca è lessicale, con una tassonomia italiano/inglese.
- Le migrazioni sono previste tramite `schemaVersion`, ma non ce n'è ancora nessuna.
