#!/usr/bin/env bash
# Prova rapida di un concept Blender: rende i fotogrammi indicati e fa il foglio di contatto.
# Uso: bash lib/prova-blender.sh <cartella_concept> <fotogrammi> <cartella_uscita> [percentuale=50]
set -e
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
BL="$RADICE/../../strumenti/blender/blender-4.4.3-windows-x64/blender.exe"
CONCEPT="$1"; FOT="$2"; OUT="$(mkdir -p "$3" && cd "$3" && pwd -W)"; PERC="${4:-50}"
rm -rf "$OUT"; mkdir -p "$OUT"
BL_PERC="$PERC" "$BL" -b -P "$CONCEPT/scena.py" -- "$OUT" "$FOT" 2>&1 | grep -E "FOTOGRAMMA|Error|Traceback|rror:|File \"" || true
node "$RADICE/lib/foglio.mjs" "$OUT" "$OUT.jpg" 4 480 2>/dev/null
