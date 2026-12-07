# Controllo qualità e stati di maturità

## Livelli di controllo
| Livello | Strumento | Oggettivo? |
|---|---|---|
| Specifica: JSON, schema, parametri, fotogrammi interi, dipendenze, checks | `scripts/valida.mjs`, `tests/libreria.test.mjs` | sì |
| Codice: import, errori di compilazione e runtime | `remotion still` (bundle), `hyperframes check` (lint, runtime) | sì |
| Fotogrammi: fuori quadro, tagli, fotogrammi vuoti inattesi, contrasto | `hyperframes check` (layout, contrasto), `anteprime.mjs` (foglio + SSIM tra motori) | in parte |
| Video: durata, dimensioni, fps, fotogrammi mancanti | `ffprobe` sull'MP4 | sì, ma **solo dopo l'approvazione di William** |
| Estetica: gerarchia, leggibilità, fluidità, ritmo, easing, transizioni | guardare i fotogrammi e, dopo l'approvazione, il video; regole `motion-doctrine`/`motion-design` | no: è un giudizio, va scritto come tale |

Riporta sempre separati i controlli eseguiti, quelli saltati e il motivo.

**Confronto tra motori** (`scripts/confronto.mjs`, unica fonte della regola): un fotogramma è uguale nei due motori se SSIM ≥ 0,995 **oppure** PSNR ≥ 45 dB. Lo SSIM misura la struttura e crolla su fotogrammi quasi uniformi o con gradienti scuri (dithering) anche per un livello di colore di differenza; il PSNR misura l'errore medio e lì resta affidabile. Un caso con SSIM basso **e** PSNR basso è una differenza vera: va guardata.

## Stati (per motore: `status_remotion`, `status_hyperframes`)
| Stato | Requisito minimo |
|---|---|
| `not_implemented` | nessun codice per quel motore |
| `discovered` | annotata, fonte nota |
| `analyzed` | scomposizione e principio scritti nella nota |
| `prototyped` | spec valida, codice che gira almeno una volta |
| `implemented` | test della spec superati, anteprime prodotte, check del motore senza errori |
| `validated` | fotogrammi guardati e giudicati coerenti con l'obiettivo, confronto tra motori documentato, nessun difetto aperto |
| `production_ready` | `validated` + render video controllato (durata, fps, fotogrammi) + uso in almeno una produzione approvata |
| `deprecated` | sostituita (`replaced_by`) o sconsigliata; mai cancellata |
