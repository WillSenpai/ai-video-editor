# Stato revisione: titolo-maschera-stagger-uscita v1

- **Versione:** v1 (recipe-001 v1.0.0, masked-text-reveal v1.0.1, character-stagger v1.0.0), 19/11/2026
- **Stato:** APPROVATO DA WILLIAM (solo i due video di prova)
- **Durata e formato:** 00:02.667, 80 fotogrammi, 1080×1920, 30 fps, senza audio
- **File revisionabili:** `storyboard.html`, `componenti.csv`, `parole.csv`, `img/` (fotogrammi della scena composita e dei livelli isolati, da Remotion)
- **Sorgenti:**
  - `motion-knowledge/recipes/titolo-maschera-stagger-uscita.recipe.json`
  - `motion-knowledge/library/techniques/*/motion-spec.json`
  - `motion-knowledge/runtimes/`
- **Output proposti:** due MP4 di prova (Remotion e HyperFrames) in `motion-knowledge/build/render/`. Nessun pacchetto del progetto, nessuna pubblicazione.

## Consenso
- **Data:** 19/11/2026, messaggio di William in questa conversazione con Claude Code.
- **Testo esatto:** «Approvo la revisione v1 per esportare i due video di prova»
- **Ambito autorizzato:** i due MP4 di prova (Remotion e HyperFrames) descritti sopra. **Non** autorizza l'esportazione o il pacchetto del progetto, né la pubblicazione.
- **Verifica prima del render:** nessun sorgente (ricetta, spec, `runtimes/`) modificato dopo la preparazione del pacchetto.
- Qualsiasi modifica successiva alla ricetta, alle spec o ai runtime invalida questo consenso.

## Controlli dopo il render (19/11/2026)
| File | Codec | Dimensioni | fps | Fotogrammi | Durata | Audio | Esito |
|---|---|---|---|---|---|---|---|
| `motion-knowledge/build/render/recipe-titolo-v1-remotion.mp4` | h264 yuvj420p | 1080×1920 | 30 | 80 | 2,667 s | assente (previsto) | **conforme** |
| `motion-knowledge/build/render/recipe-titolo-v1-hyperframes.mp4` | h264 yuv420p | 1080×1920 | 30 | **81** | **2,700 s** | assente (previsto) | **non conforme**: un fotogramma in più |

- **Causa del fotogramma in più:** il generatore scriveva `data-duration="2.6667"` (arrotondato a 4 decimali); 2,6667 × 30 = 80,001 e HyperFrames ne fa 81. L'81° fotogramma (f80) è nero come f79: nessuna differenza visibile, ma durata diversa da quella approvata.
- **Correzione:** `scripts/build-hyperframes.mjs` ora tronca i secondi a 6 decimali (2,666666 × 30 = 79,99998 → 80).
- **Re-render HyperFrames non eseguito:** cambia un parametro di esportazione, quindi serve un nuovo consenso.
- **SSIM tra i due MP4, fotogramma per fotogramma (0-79):** media 0,9940, minimo 0,9928 a f68. Gli scarti vengono dalla compressione H.264 e dall'antialiasing.
- **Movimento:** guardata la sequenza completa degli 80 fotogrammi Remotion su un unico foglio, non la riproduzione a velocità reale. Entrata, cascata, tenuta e uscite sono regolari, senza salti.
- **Errata dello storyboard:** le fini di visibilità erano un fotogramma troppo tardi. MOTION sparisce a f77 (00:02.567, non 00:02.600) e DESIGN a f75 (00:02.500, non 00:02.533), come confermano i fotogrammi del video. Corretti `parole.csv`, `componenti.csv` e `storyboard.html`. Il contenuto del video non cambia.

## Secondo consenso: re-render HyperFrames
- **Data:** 19/11/2026, messaggio di William in questa conversazione.
- **Testo esatto:** «Approvo di rifare il video di prova HyperFrames della revisione v1»
- **Ambito:** solo il video di prova HyperFrames, con la durata corretta dal generatore (`data-duration` 2.666666). Contenuto, tempi e parametri della ricetta sono invariati.
- **Esito:** `recipe-titolo-v1-hyperframes.mp4`: h264, 1080×1920, 30 fps, **80 fotogrammi, 2,667 s: conforme**. SSIM rispetto al video Remotion, fotogramma per fotogramma: media 0,9939, minimo 0,9928 (f68).
- Il file a 81 fotogrammi è conservato come `recipe-titolo-v1-hyperframes.81f-scartato.mp4`.
