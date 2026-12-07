#!/usr/bin/env bash
# Render dell'MP4 di prova di un concept: bash lib/render.sh <cartella_concept> <versione es. 1.0>
# - Blender (scena.py): tutti i fotogrammi in PNG (frames/), codifica H.264 CRF 16, salva il .blend master.
# - HyperFrames (index.html): npx hyperframes render --browser-gpu.
# Uscita: <concept>/renders/prova-v<versione>.mp4; tiene solo le ultime due prove (regola di William).
set -e
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
C="$(cd "$1" && pwd)"; V="$2"; NOME="$(basename "$C")"
mkdir -p "$C/renders"
FPS=$(node -e "console.log(require('$RADICE/config.json'.replace(/^\/c\//,'C:/')).fps)")
OUT="$C/renders/prova-v$V.mp4"
INIZIO=$(date +%s)
if [ -f "$C/scena.py" ]; then
  BL="$RADICE/../../strumenti/blender/blender-4.4.3-windows-x64/blender.exe"
  FR="$(cd "$C" && pwd -W)/frames"
  rm -rf "$C/frames"
  BL_MASTER=1 "$BL" -b -P "$C/scena.py" -- "$FR" tutti 2>&1 | grep -E "Error|Traceback|rror:" || true
  N=$(ls "$C/frames" | wc -l)
  ffmpeg -v error -y -framerate "$FPS" -i "$C/frames/f%04d.png" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$OUT"   # BT.709 dichiarato: senza, FFmpeg usa BT.601 e i lettori HD spostano i colori
  echo "fotogrammi: $N"
else
  npx hyperframes render "$C" --fps="$FPS" --browser-gpu --quality=looks --output="$OUT" --quiet 2>&1 | grep -iE "error|fail" || true
fi
# solo le ultime due prove
ls -1 "$C/renders"/prova-v*.mp4 2>/dev/null | sort -V | head -n -2 | while IFS= read -r vecchio; do rm -f -- "$vecchio" "${vecchio%.mp4}.verifica.json"; done   # un file per riga, mai spezzato sugli spazi
echo "$NOME v$V in $(( $(date +%s) - INIZIO )) s -> $OUT"
node "$RADICE/lib/verifica.mjs" "$OUT"
