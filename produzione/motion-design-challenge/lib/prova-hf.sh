#!/usr/bin/env bash
# Prova di un concept HyperFrames: fotogrammi agli istanti indicati (secondi) e foglio di contatto.
# Uso: bash lib/prova-hf.sh <cartella_concept> <t1,t2,...> <cartella_uscita>
set -e
RADICE="$(cd "$(dirname "$0")/.." && pwd)"
CONCEPT="$1"; TEMPI="$2"; OUT="$3"
rm -rf "$OUT"; mkdir -p "$OUT"
npx hyperframes snapshot "$CONCEPT" --at="$TEMPI" --no-end --browser-gpu --output="$OUT" 2>&1 | grep -iE "error|fail|warn" | head -20 || true
node "$RADICE/lib/foglio.mjs" "$OUT" "$OUT.jpg" 4 480 2>/dev/null
