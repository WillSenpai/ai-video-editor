# Template «Negozio Black Friday» (Blender 4.4, Cycles)

Negozio buio con pavimento lucido e neon rossi, un carrello vero che si riempie di pacchi che ci cadono dentro, cartelli
«-50%» appesi che oscillano e insegne luminose dei marchi sulla parete di fondo, sfocate dalla profondità di campo.
Creato per il reel «Tredicesima» (08/12/2026), caption 41-43.

- Script: `negozio_black_friday.py` (usa `strumenti/blender/kit_blender.py`). File Blender salvato a ogni render: `<uscita>/negozio-black-friday.blend`.
- Anteprime: `blender.exe -b -P negozio_black_friday.py -- <uscita> 1,75,150` con `BL_PCT=50`.
- Animazione completa: 150 fotogrammi a 1080×1920 in circa 12 minuti (profilo veloce), poi
  `ffmpeg -framerate 30 -i f%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p clip.mp4`.
- Parametri in testa allo script: `FINE`, `MARCHI` (SVG da worldvectorlogo, convertiti in PNG con ImageMagick perché l'import SVG di Blender sbaglia i colori), `TESTO_CARTELLI`, `REGALI`, `CAM_DA`/`CAM_A`, `COLORE_NEON`.
- Modelli e licenze: `produzione/risorse/modelli/LEGGIMI.md` (sezione natale-shopping). I CC-BY vanno citati nella descrizione.
- Lascia libero il terzo alto dell'inquadratura: lì vanno etichetta e numeri sovrapposti in HyperFrames.

Template vicino: `../oggetto-png/oggetto_png.py` rende un GLB come PNG trasparente in posa 3/4 (usato per il salvadanaio).
