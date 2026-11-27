# 1A. Relay over Wi-Fi: ESP-01 (actuator)

The first part of the "Home ESP network" project. An ESP-01 with a relay module becomes a tiny web server: open an address in the browser and the relay clicks.

## What you need

- an ESP-01 (ESP-01S) board running MicroPython;
- a relay module for ESP-01 (powered with 5 V — check the label on the board);
- a USB-UART programmer (3.3 V) for flashing;
- a Wi-Fi router and a phone or computer on the same network;
- a safe load: a 5–12 V lamp.

## Preparing the board

Flash MicroPython onto the **bare** ESP-01 in the programmer, then insert it into the relay module.

![Flash the ESP-01 separately from the module](assets/flash-esp01.svg)

Why separately? The relay is wired to pin **GPIO0**, the same pin that is pulled to ground during flashing. With the module attached the relay would click and disturb the flashing.

![ESP-01 pins](assets/esp01-pins.svg)

## How it works

The ESP-01 joins Wi-Fi with the static address `192.168.1.53` and listens for requests. Each address calls its own function:

- `/on` — the relay turns on, the reply is the text `on`;
- `/off` — the relay turns off, the reply is `off`;
- `/state` — the reply is `on` or `off` depending on the state.

## The program

```python
RELAY_PIN = 0
ON_LEVEL = 0
relay = machine.Pin(RELAY_PIN, machine.Pin.OUT)
```

`ON_LEVEL` is the signal level that **turns the relay on**. On many modules it is `0` (low), on others `1`. If your relay works backwards, change the number.

`relay_on(v)` sets the pin to `ON_LEVEL`, `relay_off(v)` to the opposite (`1 - ON_LEVEL`). The parameter `v` is required by the library: it passes the value from the address (`?v=...`) even if the function does not use it.

`webserver.route("on", relay_on)` tells the server that the address `/on` runs `relay_on`. The `while True` loop with `webserver.poll()` handles requests one by one without freezing.

## Check it

1. In the `static IP` and `Wi-Fi connect` blocks enter the address, network name and password of your network (the address must be free).
2. Connect the board and press **"Upload current code"**.
3. Open `http://192.168.1.53/on` in the browser, then `/off` and `/state`. The relay should click and the browser shows `on` or `off`.
4. The page with buttons opens at `http://192.168.1.53/` (you can edit it on the HTML tab).

## Tasks

1. If the relay works backwards, change `ON_LEVEL`.
2. Add a `/toggle` route that switches the relay to the opposite state.
3. Change the page on the HTML tab: give the buttons other labels and colours.
4. Think: why do the functions return **text** and not a number?

## Safety

- In class connect only **safe low voltage** to the relay (a 5–12 V lamp or LED strip). Mains 220 V only under the teacher's supervision and inside a closed case.
- Do not flash the board while it is plugged into the relay module.

## If it does not work

- The browser cannot open the address — check that the phone and the board are on the same network and the address is not used twice.
- The relay does not react — check the 5 V supply and `ON_LEVEL`.
- The board restarts when the relay switches — weak power supply, use a source of at least 300 mA.
