# 2A. Temperature and humidity: ESP-01 with DHT11 (sender)

Now the board does not wait for requests but **sends** the data itself. An ESP-01 with a DHT11 sensor measures temperature and humidity every 10 seconds and sends them to the ESP32.

## What you need

- an ESP-01 (ESP-01S) with MicroPython and a DHT11 module for ESP-01;
- an ESP32 with the receiver from lesson 2B (or any device that accepts `/push`);
- a Wi-Fi router.

## Preparing the board

![Flash the ESP-01 separately from the module](assets/flash-esp01.svg)

Flash MicroPython onto the board separately, then insert it into the sensor module. On such modules the DHT11 data line is usually wired to pin **GPIO2** — that is why the program uses `machine.Pin(2)`.

![ESP-01 pins](assets/esp01-pins.svg)

## How it works

![Diagram: the ESP-01 with the sensor sends data to the ESP32](assets/net-sensor.svg)

The data travels in the request address. The format is agreed in advance: `name,temperature,humidity`.

![Address format](assets/url-anatomy.svg)

## The program

```python
sensor = dht.DHT11(machine.Pin(2))
sensor.measure()
t = sensor.temperature()
h = sensor.humidity()
```

`measure()` takes a reading, `temperature()` and `humidity()` return numbers. Then the address is assembled from parts:

```python
url = "".join(["http://192.168.1.50/push?v=", NAME, ",", str(t), ",", str(h)])
r = urequests.get(url)
r.close()
```

`str(t)` turns a number into text (only text can be glued together). The `try … except` block catches errors: if the ESP32 is off the board does not stop, it prints `error` and tries again in 10 seconds. `NAME` is the sensor name so the receiver can tell sources apart.

The loop `while not sta.isconnected()` waits until the board joins Wi-Fi.

## Check it

1. Enter your network name and password, the ESP32 address (where the address has `192.168.1.50`) and the board's own address.
2. Test the sensor alone: in the board console `sensor.measure(); print(sensor.temperature(), sensor.humidity())`. DHT11 needs a pause of at least 1–2 seconds between readings.
3. Upload the program (**"Upload current code"**) and rename the file to `main.py` so it starts every time the board is powered.
4. Switch on the receiver on the ESP32 (lesson 2B) and watch the values change.

## Tasks

1. Change `NAME` to the name of the room where the sensor stands.
2. Change the pause between sends to 30 seconds.
3. Breathe on the sensor and watch the humidity rise.
4. Think: why does the sensor **send** the data instead of waiting for requests like the relay in lesson 1A?

## If it does not work

- `error` in the output — the ESP32 does not answer: check its address and that it is on.
- The values do not change — check that the sensor is wired to GPIO2 and powered.
- The board does not boot — remove the sensor while flashing (GPIO2 must be high at start-up).
