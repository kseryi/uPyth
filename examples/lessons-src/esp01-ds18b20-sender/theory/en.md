# 3A. Temperature: ESP-01 with DS18B20 (sender)

Another sensor, the same approach. The DS18B20 measures only temperature, but more accurately than the DHT11, and connects over the **1-Wire** bus. The data goes to the ESP32 just like in lesson 2A.

## What you need

- an ESP-01 (ESP-01S) with MicroPython and a DS18B20 module for ESP-01;
- an ESP32 with the receiver from lesson 2B;
- a Wi-Fi router.

Preparing the board is the same as in lesson 2A: flash the ESP-01 separately, then insert it into the module. On such modules the sensor data line is usually wired to **GPIO2** with a 4.7 kΩ pull-up resistor.

![ESP-01 pins](assets/esp01-pins.svg)

## How it works

![Diagram: the ESP-01 with the sensor sends data to the ESP32](assets/net-sensor.svg)

The message format is the same: `name,temperature,humidity`. The DS18B20 has no humidity, so we send `-` in its place and the receiver page does not show it.

## The DS18B20 library

In the **"➕ Modules"** window switch on the **DS18B20 (onewire)** tile: the block group "DS18B20 (temperature)" appears.

- **DS18B20 ds = pin 2** creates the sensor on the chosen pin;
- **roms = find sensors of ds** looks for sensors on the bus;
- **DS18B20 ds measure** starts the measurement (a 750 ms pause is needed after it);
- **temperature of ds from list roms** is the value in degrees Celsius.

## The program

```python
ds = ds18x20.DS18X20(onewire.OneWire(machine.Pin(2)))
roms = ds.scan()
```

Several DS18B20 sensors can share one bus, each with a unique address. `ds.scan()` returns the list of sensors found; we take the first: `roms[0]`.

```python
ds.convert_temp()
time.sleep_ms(750)
t = ds.read_temp(roms[0])
```

First the sensor is told to measure, then we wait 750 milliseconds (the measurement takes that long), then read the result. The temperature is a fractional number (for example `23.5`), so `round(t)` rounds it to an integer. Then the address is assembled from parts — as in lesson 2A.

## Check it

1. Enter your network details and the board's own address (`192.168.1.52` is an example).
2. First check that the board finds the sensor: after `roms = ds.scan()` print `print(roms)`. The list must not be empty.
3. Upload the program (**"Upload current code"**) and save it as `main.py`.
4. `garage` and the temperature should appear on the receiver page (lesson 2B).

## Tasks

1. Change `NAME` to the place where the sensor stands.
2. Hold the sensor in your hand — how fast does the temperature grow?
3. Do not round the temperature: how does the line change?
4. Compare the DHT11 and DS18B20 readings in the same room.

## If it does not work

- `roms` is empty — no sensor found: check the pin and the pull-up resistor.
- An error at `roms[0]` — the same: the list has no sensors.
- Temperature `85` — the typical DS18B20 reply when a measurement fails, check the power.
