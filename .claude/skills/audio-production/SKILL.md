---
name: audio-production
description: Sistema audio del progetto (produzione/sistema-audio) per sound design, scelta della musica, trattamento della voce di William, sincronizzazione al frame, ducking, mix e loudness con FFmpeg, licenze e crediti degli asset. Usala per qualsiasi lavoro su effetti sonori, musica, voce, mix o diritti audio di un video, prima di cercare suoni online o scrivere comandi FFmpeg da zero.
---

# Audio production

Il sistema vive in `produzione/sistema-audio/`. La guida operativa completa è `produzione/sistema-audio/LEGGIMI.md`. Tutti i comandi passano dalla CLI unica `audio.cmd`. Esegui `audio.cmd doctor` all'inizio.

## Vincoli che prevalgono
- La voce è registrata da William. Niente voce sintetica. Lavora sempre su copie: gli originali in `archivio/originali/` sono in sola lettura.
- Prima di qualunque render o esportazione video, anche di prova, servono lo storyboard completo e l'approvazione esplicita di William (AGENTS.md). I mix audio di prova sono «prova tecnica, non approvata».
- La licenza dichiarata da un indice non è una prova. Un asset `pending_review` va bene per `internal_test` e `review_preview`, mai per `commercial_publish`. Verifica sempre con `audio.cmd credits <audio-plan.json> --usage commercial_publish` prima di consegnare.

## Flusso
1. **Cerca in locale**: `audio.cmd search "whoosh morbido di mezzo secondo" --usage review_preview`. Se il catalogo non basta, usa `--external` (indice Open Game SFX in cache), poi `audio.cmd sources import <id>`. Si scarica un file alla volta, con verifica SHA-256.
2. **Eventi → cue**: `audio.cmd plan <scheda-scena.json> --fps 30000/1001 --voice-windows <finestre.json> --out piano.json`. L'ingresso è la scheda di scena di `produzione/controllo-motion/scena.schema.json`. Le regole sono in `config/regole-sfx.json`.
   - Ogni evento silenziato riporta il motivo.
   - Per correggere un solo evento usa `--pins` (asset forzato) o `--disable` (cue spento). Il resto del piano resta invariato.
3. **Musica**: `audio.cmd recommend-music contesto.json` restituisce candidati con punteggi, motivazioni e avvisi. Non esistono generi predefiniti. Se l'intento non è chiaro, proponi a regista o William alternative realmente diverse.
4. **Mix**: `audio.cmd render-mix audio-plan.json <cartella>`. Produce bus voce, musica, SFX e ambience, ducking a inviluppo, master normalizzato con guadagno e limiter, stem e `report-tecnico.json`. Prima usa `--dry-run` per vedere il comando FFmpeg.
5. **QA**: leggi i `checks` del report: loudness, true peak, clipping, ducking misurato sullo stem e rapporto voce/musica. `automaticPass` non sostituisce l'ascolto: `humanListening` resta «pendente» finché qualcuno non ascolta.

## Principi di sound design (dettagli nel vault)
- Il silenzio è una scelta. Niente whoosh a ogni movimento e niente tick a ogni numero del contatore. Gli effetti stanno sotto la voce.
- Il punto di sync è il transiente, oppure il picco per whoosh e passaggi, non l'inizio del file. Il planner anticipa il file del suo offset.
- Gerarchia: narrazione > intelligibilità della voce > ritmo del montaggio > frasi musicali > beat.
- Note del vault: `node motion-knowledge/scripts/cerca.mjs "ducking"`. Le note sono `audio-sync-transiente-frame`, `audio-densita-sfx-silenzio`, `audio-ducking-voce-prima` e `audio-loudness-master-misura`.

## Registrare ciò che si impara
Dopo una produzione, annota nel report le scelte riuscite e quelle scartate, con il loro contesto. Una regola entra in `config/regole-sfx.json` o nel vault solo con evidenza da più produzioni. Un singolo uso non basta. Dopo una modifica al vault esegui `node motion-knowledge/scripts/aggiorna.mjs`.
