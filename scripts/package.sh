#!/bin/sh
# Builds the zip to upload to the Chrome Web Store, holding only the files the
# extension needs (no README, tests or source art).
set -e
cd "$(dirname "$0")/.."
version=$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")
out="dist/merge-windows-$version.zip"
mkdir -p dist
rm -f "$out"
zip -X -q "$out" manifest.json background.js icons/16.png icons/32.png icons/48.png icons/128.png
echo "$out"
