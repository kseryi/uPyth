# 2B. Receiver on ESP32: a page with the sensor data

The second half of lesson 2. The ESP32 becomes a **server**: it accepts the data the ESP-01 sends and shows it on a web page.

## What you need

- an ESP32 with MicroPython;
- an ESP-01 with a sensor and the program from lesson 2A (or 3A);
- a Wi-Fi router and a phone or computer.

## How it works

![Diagram: sender, ESP32, browser](assets/net-sensor.svg)

- The ESP-01 sends a request `/push?v=kitchen,24,40`.
- The ESP32 remembers the string in the variable `last` and answers `ok`.
- The page asks `/last` every 3 seconds, splits the string into parts and shows temperature and humidity.

![Address format](assets/url-anatomy.svg)

## The program

```python
last = "—"

def push(v):
    global last
    last = v
    return "ok"

def get_last(v):
    return last
```

- `last` is the variable holding the latest received value.
- `global last` tells the function to work with the **shared** variable instead of creating its own. Without this line the value would vanish as soon as the function ends.
- `push` handles the address `/push`: `v` is what follows `?v=`.
- `get_last` returns the stored string; the page calls it.

Two `webserver.route(...)` commands attach the functions to `/push` and `/last`, and `webserver.start("index.htm")` starts the server and serves the page.

## Check it

1. Enter your network details and upload the program to the ESP32 (**"Upload current code"**). The page from the HTML tab is uploaded together with the program.
2. First test without the ESP-01: open `http://192.168.1.50/push?v=test,20,50` in the browser, then the page `http://192.168.1.50/`. `test` and the values should appear.
3. Switch on the ESP-01 from lesson 2A — the values start updating by themselves.

## Tasks

1. Edit the page on the HTML tab: add your own heading and background colour.
2. Show not only the last value but also the time it arrived (hint: `time.time()` inside `push`).
3. Connect the ESP-01 with DS18B20 (lesson 3A) instead of DHT11. What does the page show in the "humidity" field?

## If it does not work

- The page says "Waiting for data…" — no data has arrived yet. Check the ESP32 address in the sender's program.
- The page does not open — check that the phone and the ESP32 are on the same network.
