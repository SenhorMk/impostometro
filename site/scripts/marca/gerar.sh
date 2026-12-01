#!/usr/bin/env bash
# Gera todos os arquivos da marca. Uso: cd site && npm run marca:gerar (ver docs/marca.md).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .fontes && cd .fontes
for p in newsreader ibm-plex-mono; do
  if [ ! -d "fontsource-$p" ]; then
    arq=$(npm pack "@fontsource/$p@5.3.0" --silent)
    mkdir -p "fontsource-$p" && tar xzf "$arq" -C "fontsource-$p" && rm "$arq"
  fi
done
cd ..
python3 gerar-marca.py "$PWD/.fontes"
node gerar-png.mjs
