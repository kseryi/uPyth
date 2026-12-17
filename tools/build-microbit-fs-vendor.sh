#!/bin/sh
# Перезбирає js/vendor/microbit-fs/microbit-fs.min.js (потрібен інтернет для npm). Запуск з кореня проєкту.
set -e
T=$(mktemp -d)
cd "$T"
npm init -y >/dev/null
npm i @microbit/microbit-fs@0.11.0 @microbit/microbit-universal-hex@0.3.1 esbuild >/dev/null
cat > entry.js <<'JS'
import { MicropythonFsHex } from '@microbit/microbit-fs';
import { separateUniversalHex, isUniversalHex } from '@microbit/microbit-universal-hex';
window.MicrobitFs = { MicropythonFsHex, separateUniversalHex, isUniversalHex };
JS
npx esbuild entry.js --bundle --minify --format=iife --target=es2018 --legal-comments=none --outfile=microbit-fs.min.js
cp microbit-fs.min.js "$OLDPWD/js/vendor/microbit-fs/"
