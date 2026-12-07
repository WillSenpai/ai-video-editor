# FASE 6: Integrazione video (solo preparazione)

Esito: **preparato, non eseguito**. Ogni render o esportazione richiede lo storyboard completo e l'approvazione esplicita di William.

## Stato verificato
- Remotion è alla versione 4.0.542. Le composizioni esistenti usano `<Audio src={staticFile('…m4a')}/>` con un audio già mixato fuori da Remotion.
- HyperFrames è alla 0.9.34. Non ho verificato nessuna sua API audio e non ne ho inventata nessuna.
- Ripartizione dei compiti:
  - FFmpeg è l'unico motore che mixa e normalizza;
  - Remotion e HyperFrames riproducono soltanto `master.wav`;
  - non ci sono normalizzazioni doppie.
- Non ho creato i componenti SoundEffect, MusicTrack e simili: in Remotion basta un unico `<Audio>` del master già sincronizzato.

## Comandi da eseguire dopo l'approvazione

1. Mix definitivo dal piano approvato:
   `audio.cmd render-mix <audio-plan.json> <cartella>`
2. Remotion:
   - copiare `master.wav` nella cartella public della produzione;
   - nella composizione usare `<Audio src={staticFile('master.wav')}/>`;
   - lanciare il render abituale della produzione.
3. HyperFrames o un video senza audio:
   `ffmpeg -i video.mp4 -i master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest out.mp4`
   - `-shortest` assorbe i 2,7 ms di riempimento del master.
4. Controllo finale sul file consegnato:
   `audio.cmd audit-mix out.mp4 --profile <profilo>`
   - Va fatto perché la codifica AAC può alzare il true peak.

## Non implementato
- Un adapter di eventi da HyperFrames.
- La compensazione della latenza tra video e audio, oltre agli offset per asset.
