# microbit-connection (WebUSB)

`microbit-connection.min.js` — збірка (esbuild, IIFE) пакета `@microbit/microbit-connection` 1.0.3 (MIT,
Micro:bit Educational Foundation). Дає `window.MicrobitConnection = { createUSBConnection, DeviceSelectionMode,
ConnectionStatus, DeviceError, ProgressStage }`: підключення плати через WebUSB (CMSIS-DAP) і пряме прошивання
без диска MICROBIT. До збірки входять `@microbit/microbit-universal-hex` (MIT) і `nrf-intel-hex` (BSD-3, Nordic).
Перезбирання: `sh tools/build-microbit-connection-vendor.sh` (потрібен інтернет для npm).
