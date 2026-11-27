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
