#!/bin/sh
# Servis modülünü kaynağa yerleştir, siteyi kur, testi çalıştır.
set -e
cd "$(dirname "$0")/../.."
python3 dev/servis/inject.py
cp dev/dedemin-lokantasi.html /home/claude/dedemin-lokantasi.html   # build_site.py bu yolu okur
python3 -W ignore dev/tools/build_site.py
NODE_PATH=dev/tools/node_modules node dev/servis/test/sv_test.js index.html
