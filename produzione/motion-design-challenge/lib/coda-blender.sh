#!/usr/bin/env bash
# Coda dei render Blender (uno alla volta: la GPU ha 8 GB). Uso: bash lib/coda-blender.sh <attendi_file|-> <concept:versione>...
cd "$(dirname "$0")/.."
ATT="$1"; shift
if [ "$ATT" != "-" ]; then while [ ! -f "$ATT" ]; do sleep 20; done; fi
for x in "$@"; do bash lib/render.sh "${x%%:*}" "${x##*:}" 2>&1 | tail -2; done
