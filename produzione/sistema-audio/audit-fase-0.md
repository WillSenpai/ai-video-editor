# FASE 0 — Audit del sistema audio

Data: 23/11/2026 · Esecutore: agente Claude Code (sessione delegata) · Base: `MASTER-PROMPT.md` §3 e §22.

Questo audit descrive lo stato **verificato con comandi** del workspace. Quanto non è stato verificato è marcato come tale.

## 1. Ambiente e runtime (verificato)

| Componente | Stato | Note |
|---|---|---|
| Node.js | v24.22.1, npm 11.12.0 | |
| Python di sistema | 3.15.2 | Nessuna libreria audio installata qui. |
| Python 3.11 (uv) | `%APPDATA%\uv\python\cpython-3.11-windows-x86_64-none\python.exe` | **È l'interprete che funziona** per l'audio. |
| `.venv` di `audio-pipeline` | **bloccato** | Il launcher `.venv\Scripts\python.exe` dà «Permission denied» (controllo applicazioni Windows). Attenzione: `uv python find` lanciato dentro `audio-pipeline/` restituisce proprio la `.venv` bloccata. |
| `audio-pipeline/.deps` | presente | numpy 2.4.6, scipy 1.17.1, soundfile 0.14.0, pyloudnorm 0.2.0, **librosa 0.11.0 + numba 0.68.1 (beat tracking provato: funziona)**, torch 2.15 cpu, earshot 0.4.1, pydantic 2.14. Si riusa senza reinstallare nulla. |
| FFmpeg / FFprobe | 9.0.2 full_build (gyan.dev, WinGet) | Filtri `loudnorm`, `ebur128`, `sidechaincompress`, `alimiter`, `silencedetect` disponibili nella build full. |
| uv | 0.13.7 | |
| SQLite | 3.53.x (modulo standard Python) | |
| Git | 2.53 | Workspace **non** è un repo; il vault `motion-knowledge/` sì (remoto privato GitHub). |
| Remotion | 4.0.542 (`remotion`, `@remotion/cli`, `@remotion/media`, `@remotion/media-utils`, `@remotion/captions`, `@remotion/openai-whisper`…) | Le composizioni esistenti usano `<Audio src={staticFile('voce-sfx-musica.m4a')}/>`: **l'audio arriva già mixato** dall'esterno. |
| HyperFrames | 0.9.34 | Nessuna API audio verificata in questa sessione (non serve per il mix: vedi §6). |
| DeepFilterNet | 0.5.6 Windows, modello DeepFilterNet3 ONNX (SHA-256 `c94d91f7…3616`) in `audio-pipeline/tools/deepfilter/` | Già collaudato tecnicamente (`voice_ab.py`); ascolto ancora pendente secondo `repertorio-audio.md`. |
| Earshot | 0.4.1, modalità light funzionante | Analisi completa bloccata dal controllo applicazioni (libreria nativa). |
| Graphify | `strumenti\graphify.cmd` | Grafo del workspace datato 13/11 e poco utile per l'audio: la query «audio sfx mixing loudness ducking» restituisce solo nodi ambigui (three.js, backup). |

## 2. Componenti audio già presenti

| Componente | Dove | Stato | Riuso |
|---|---|---|---|
| Modulo audio (Real SFX + Earshot + Openverse) | `produzione/audio-pipeline/` (`pipeline.py`, `import_audio.py`, `openverse.mjs`, `voice_ab.py`) | parziale: preparazione collaudata, mix completo mai eseguito | Sì: `.deps`, DeepFilterNet, `voice_ab.py`, adattatore Openverse come riferimento |
| Repertorio strumenti | `produzione/repertorio-audio.md` (nota: **non** in `flusso-produzione/`) | documento | Sì, è la base dei riferimenti della skill |
| Pipeline V2 | `produzione/flusso-produzione/pipeline-video-v2.md` | regole d'uso audio (voce chiara, musica percepibile, SFX sui cue) | Sì, vincoli recepiti |
| Scheda di scena | `produzione/controllo-motion/scena.schema.json` + `esempio-tre-scene.json` | schema in uso (scene → cue → eventi con `technique`) | **Sì: è l'ingresso naturale del Timeline Planner** |
| SFX della skill media-use | `.agents/skills/media-use/audio/assets/sfx/` (19 mp3 + `manifest.json` + `CREDITS.md`), copie identiche in `.claude/skills/media-use` e `produzione/backup-skill-2026-11-19/` | licenza dichiarata solo dal `CREDITS.md` della skill (Pixabay Content License), **senza URL di origine per file** | Importabili come `pending_review` (utili per test, non per export commerciale) |
| Agente audio | `.codex/agents/audio_video.toml`; Paperclip «Audio e voce» (`automatic_runs: false`) | istruzioni testuali | Da estendere con il riferimento alla nuova skill, senza nuovi agenti |
| Registrazioni di William | es. `produzione/claude-code-cinema-voce-v3/voce-montata.m4a` (86,7 s), `girato/Registrazione in corso.m4a` | originali | Fixture: estratto **su copia** |
| Musica | — | **nessun asset musicale nel workspace** | Mancante |
| Database / storage | Nessun Supabase/PostgreSQL in uso nel workspace | — | Scelta: SQLite + filesystem |
| Dashboard di revisione | `produzione/revisione-template.html`, `crea-revisione-claude.py` | esistente (video) | Da estendere in futuro (FASE 8) |

Componenti **assenti**: catalogo asset unificato con licenze, ricerca locale, planner audio con conversione frame↔campioni, motore di mix a bus con ducking, QC loudness sul file esportato, report licenze/crediti, conoscenza audio nel vault.

## 3. Fonti esterne (verificate oggi)

| Fonte | Esito | Conseguenza |
|---|---|---|
| Open Game SFX Index (GitHub `Mcamento8/open-game-sfx-index`) | `index.json` pubblico (2,5 MB, 1451 suoni, v0.1.1, generato 22/09/2026); audio dichiarato CC0-1.0, codice/metadati MIT; `sha256_ogg` per file; fonti Kenney + OpenGameArt | Connettore prioritario: indice in cache locale, download **singolo** con verifica SHA-256. Tag automatici rumorosi (es. `card-fan` taggato «dice», «chip»): la ricerca non deve fidarsi solo dei tag. Il CC0 è dichiarato dall'indice: la prova primaria è la pagina del pacchetto Kenney/OGA. |
| Kenney.nl | la pagina restituisce **HTTP 403** a curl | Verifica CC0 pacchetto per pacchetto da fare via browser (manuale) |
| SFXMint (`sfxmint/sfxmint-mcp`, CC0) | ricerca senza account; **download richiede API key di un account gratuito (3/giorno)** | **Bloccato**: nuova credenziale → decisione di William |
| Openverse API | `GET /v1/audio/?q=whoosh&license=cc0` → **HTTP 200** anonimo (240 risultati) | **Cambiato rispetto a LEGGIMI/repertorio (che riportano 403)**. Molti risultati puntano ad anteprime Freesound (`cdn.freesound.org/previews/...-hq.mp3`), non al file originale: solo metadati, stato `pending_review`. |
| Freesound, Mixkit, Pixabay, Jamendo, Incompetech, YouTube Audio Library, repo musicali GitHub | non interrogati | Solo import manuale autorizzato; documentati nel registro fonti |
| Barty-Bart `skills/sound-effects` | non installata nel workspace; non valutata in questa sessione | Da valutare (licenza e codice) prima di qualunque riuso |

## 4. Conflitti e rischi

1. **Doppio motore di mix.** `audio-pipeline` usa Real SFX per produrre «l'unica traccia effetti» e mixarla; il master prompt (§14) chiede un solo motore. **Proposta**: FFmpeg come unico mixer a bus (voce, musica, SFX, ambience → master); Real SFX resta per risoluzione dei cue e critica. Non elimino nulla del modulo esistente: **decisione per William**.
2. **Doppia normalizzazione.** Remotion riproduce un file già mixato: nessuna normalizzazione in Remotion; il master è misurato una sola volta sul file esportato.
3. **Interprete Python.** La `.venv` è bloccata; tutto il nuovo codice gira con Python 3.11 di uv + `PYTHONPATH=.deps`. Se il criterio di controllo applicazioni cambia, numba/librosa potrebbero bloccarsi (già successo a Earshot completo).
4. **Licenze dichiarate da terzi.** Indici e skill dichiarano CC0/Pixabay; non è prova primaria. Gli asset restano `pending_review` finché non c'è una prova (URL della pagina con data di verifica).
5. **Nessuna musica.** I jingle Kenney sono stinger brevissimi (es. `jingles_HIT00` 0,28 s), non letti musicali. Per i test si usa un letto **generato** (toni/click a BPM noto), dichiarato.
6. **Approvazione prima del render.** Nessun MP4, né di prova: si prepara fino al comando di render.
7. **Vault con modifiche altrui non committate** (`scripts/fonti/indicizza-canale.mjs`, `fonti/jakeinmotion/`, `fonti/vanemotion/`): commit solo dei miei file.

## 5. Dipendenze candidate (§3.2)

| Candidato | Stato | Decisione |
|---|---|---|
| FFmpeg/FFprobe | presente | Motore di mix e misure |
| numpy, scipy, soundfile, pyloudnorm | presenti in `.deps` | Analisi tecnica e controllo incrociato loudness |
| librosa (+numba) | presente, funziona | BPM, beat, onset, centroide |
| Essentia | assente | Non installato: librosa copre il necessario |
| DeepFilterNet | presente (exe + ONNX) | Riuso tramite `voice_ab.py` |
| Demucs | assente | Non installato (pesante; separazione stem solo se consentita) |
| Chromaprint (fpcalc) | assente | Non installato; dedup con SHA-256. Fingerprint percettivo rimandato |
| VAD | — | `silencedetect` di FFmpeg + soglia RMS (nessun modello) |
| Embedding audio | — | Non necessari ora; Earshot ha un ranking semantico ma non è collaudato |
| ffmpeg-normalize | assente | Non necessario: loudnorm a due passaggi implementato direttamente |

Nessuna installazione globale effettuata; nessuna nuova credenziale.

## 6. Architettura proposta (sintesi; dettaglio in `report-fase-1.md`)

- Radice: `produzione/sistema-audio/` (documentazione + codice `audiosys/`, CLI unica `audio.py`, wrapper `audio.cmd`).
- **Registro**: originali immutabili indirizzati per contenuto `archivio/originali/<sha[:2]>/<sha>.<ext>`; una scheda JSON per asset (fonte di verità); SQLite `archivio/catalogo.sqlite` come indice ricostruibile (`rebuild-index`).
- **Licenze**: `licenseStatus` (verified, pending_review, restricted, rejected, expired, unknown) separato dai permessi (unknown/allowed/restricted/prohibited). `verifyLicense(asset, usageContext)`.
- **Planner**: legge la scheda di scena esistente; fps come frazione esatta, posizione in campioni interi, offset del transiente misurato all'import.
- **Mix**: FFmpeg (bus + `sidechaincompress` per il ducking voce-prima + loudnorm a due passaggi + limiter), QC misurato sul file esportato con `ebur128` e pyloudnorm.
- **Conoscenza**: note audio in `motion-knowledge/knowledge/` con il frontmatter esistente; il catalogo asset resta fuori dal vault.
- **Agenti**: nessun nuovo agente; skill `audio-production` + riferimento nell'agente audio esistente.

## 7. Piano ed esecuzione

FASE 1 → 2 → 4 → 5 → 3 (minima) → 7 (parziale) → report conclusivo. FASE 6 e 8: solo preparazione (nessun render senza approvazione di William).
