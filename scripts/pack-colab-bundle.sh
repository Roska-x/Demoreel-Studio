#!/usr/bin/env bash
# Empaqueta los capítulos ya grabados y el caché de voces Fish Audio (SIN API keys ni contraseñas)
# para subirlos en un solo archivo a Google Colab (Celda 4 de colab/Demoreel_Studio_Colab.ipynb).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/out/colab-bundle.tar.gz"
cd "$ROOT"

ITEMS=()
[ -d ".demoreel/voice-cache" ] && ITEMS+=(".demoreel/voice-cache")
for ch in 00-intro 01-caja 02-stock 03-historial; do
  if [ -d "out/franco-donati/$ch" ]; then
    ITEMS+=("out/franco-donati/$ch")
  fi
done

if [ "${#ITEMS[@]}" -eq 0 ]; then
  echo "No hay capítulos grabados ni caché de voces para empaquetar." >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")"
tar -czf "$OUT" --exclude='*.part' --exclude='.vaapi-*' --exclude='.frames' "${ITEMS[@]}"
ls -lh "$OUT"
echo "✅ Bundle listo para subir a Colab (sin credenciales ni claves): $OUT"
