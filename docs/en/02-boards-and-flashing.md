# Boards and flashing

Flashing writes MicroPython to the board's memory. Do it once per board (or to update/recover).

## Raspberry Pi Pico / Pico W / Pico 2

A browser cannot write to the USB bootloader directly, so writing works by choosing the drive:

1. Hold BOOTSEL, plug in USB, release — the `RPI-RP2` drive appears.
2. In the flashing panel choose a `.uf2` file and pick the `RPI-RP2` drive (Chrome/Edge, File System Access API).
3. The app checks the file (UF2 format, RP2040/RP2350 family) and that the chosen folder is the bootloader drive, then writes the file.
4. The board reboots by itself.

Pico W needs the `.uf2` built for Pico W. Pico 2 / 2 W have not been tested on hardware.

## ESP32

1. Connect the board over USB.
2. Open the flashing panel and choose the MicroPython `.bin` for your chip.
3. Write address: `0x1000` for classic ESP32; `0x0` for ESP32-S3/C3 (change manually).
4. **Hold the BOOT button** (sometimes also tap EN) when connecting; release when writing starts.
5. After writing, the port is closed — press "Connect board" again.

ESP32 and ESP-01 flashing still needs confirmation on real boards (see [limitations](06-release-and-limits.md)).

## ESP8266 (NodeMCU, D1 mini)

The profile uses settings verified on a real board (the same as in Thonny):

- flash mode **dout** (compatible with most clones);
- **erase flash before writing** (otherwise the board may boot-loop after a firmware change);
- **4 MB flash size set explicitly** — esptool-js auto-detection is wrong on ESP8266;
- address `0x0` (full image);
- baud rate 115200.

Tip: if it does not enter the bootloader automatically, hold FLASH (GPIO0) while connecting. The port is closed after writing.

## ESP-01

- Profile: dout, erase, **1 MB** flash, address `0x0`.
- To enter the bootloader, GPIO0 must be tied to GND at power-up (a hint is shown in the panel).
- Needs a 3.3 V USB adapter with enough current.
- Available pins: GPIO0, GPIO2. Libraries: DHT, DS18B20, webserver (a sensor node sending data to an ESP32).

## BBC micro:bit (V1 / V2)

- **Connect micro:bit** opens the browser dialog once (WebUSB, Chrome or Edge): pick "BBC micro:bit CMSIS-DAP" and press Connect. **Upload code** builds one image (built-in MicroPython + your `main.py` + the libraries the code uses) and flashes it straight into the connected board — no MICROBIT drive needed. **Save .hex** only downloads the file (drag it onto the MICROBIT drive; the only option in Firefox and Safari).
- The MicroPython firmware is **built in** (`assets/firmware/microbit-micropython.hex`, a Universal Hex: V1 — MicroPython 1.9.2, V2 — MicroPython 1.18); there is nothing to choose. There is no file viewer or Web Serial for micro:bit. Every upload rewrites the whole board (10–30 s); `print()` output from the board is not visible in the editor. If the board will not connect: close other tabs with python.microbit.org/MakeCode, Mu or Thonny; use a data cable.

  **Linux.** Chrome may not open a USB device without a udev rule (error "Could not open the board USB interface" while the MICROBIT drive mounts fine). Run once:
  ```
  sudo tee /etc/udev/rules.d/50-microbit.rules <<'EOF'
  SUBSYSTEM=="usb", ATTRS{idVendor}=="0d28", ATTRS{idProduct}=="0204", MODE="0666"
  EOF
  sudo udevadm control --reload-rules && sudo udevadm trigger
  ```
  Re-plug the cable and restart Chrome. If ModemManager grabs the board: `sudo systemctl stop ModemManager`.
- **Fallback.** If USB fails, a "Write to the MICROBIT drive" button appears: pick the board drive in the Chrome dialog and "Upload code" copies the built `.hex` onto it (the board flashes itself).
- micro:bit libraries (the "micro:bit libraries" category in the Modules window) are embedded in the `.hex` automatically from the `import`s; V1 file storage is about 20 KB.
- Pins: P0–P16, P19, P20 on the edge connector; P3, P4, P6, P7, P9, P10 are shared with the LED matrix (`display.off()` first). Click the board image for the pinout. V2 only: logo touch, microphone, speaker, light level through the display.
- Pressing ▶ in the browser does not run micro:bit code (a note is printed).

## Troubleshooting flashing

| Message / symptom | Cause | Fix |
|-------------------|-------|-----|
| `Could not auto-detect Flash size` | auto-detection fails on ESP8266 | size is set explicitly in the profile; update to 0.2.0 |
| `Flash ID: 0` or ENODEV | board not in bootloader mode | hold BOOT/FLASH, try another cable |
| `port already open` | another program or tab holds the port | close Thonny/monitor, replug |
| `device has been lost` | cable/power | another cable and port, no USB hub |
| Constant reset, LED blinking | firmware written without erase or in the wrong mode | flash with erase and dout mode |

## Board pins

- **ESP8266:** 0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16 (GPIO 6–11 are flash), ADC A0.
- **ESP-01:** 0 and 2 (boot strapping pins; GPIO1/GPIO3 are UART).
