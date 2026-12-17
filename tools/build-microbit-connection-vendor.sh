#!/bin/sh
# Перезбирає js/vendor/microbit-connection/microbit-connection.min.js (потрібен інтернет для npm). Запуск з кореня проєкту.
set -e
T=$(mktemp -d)
cd "$T"
npm init -y >/dev/null
npm i @microbit/microbit-connection@1.0.3 esbuild >/dev/null
cat > entry.js <<'JS'
import { createUSBConnection, DeviceSelectionMode } from '@microbit/microbit-connection/usb';
import { ConnectionStatus, DeviceError, ProgressStage } from '@microbit/microbit-connection';
window.MicrobitConnection = { createUSBConnection, DeviceSelectionMode, ConnectionStatus, DeviceError, ProgressStage };
JS
npx esbuild entry.js --bundle --minify --format=iife --target=es2020 --legal-comments=none --outfile=microbit-connection.min.js
cp microbit-connection.min.js "$OLDPWD/js/vendor/microbit-connection/"
