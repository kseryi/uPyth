# 4. ESP32 hub: all devices together

The finale of the "Home ESP network" project. The ESP32 becomes a **hub**: it receives data from several sensors, shows them in a table and controls the relay. The ESP-01 boards from lessons 1A, 2A and 3A work **unchanged**.

## What you need

- an ESP32 with MicroPython;
- an ESP-01 with DHT11 (lesson 2A, name `kitchen`);
- an ESP-01 with DS18B20 (lesson 3A, name `garage`);
- an ESP-01 with the relay (lesson 1A);
- a Wi-Fi router and a phone or computer.

## How it works

![Hub diagram](assets/net-hub.svg)

- The sensors **send** data to `/push` (each with its own name).
- The relay **receives commands**: the hub itself calls it.
- The page asks `/data` every three seconds and draws a table; the relay buttons call `/relay`.

The relay does not send data by itself: the hub asks for its state with `/relay?v=state`.

## Dictionary: data by name

One variable is not enough for two sensors. We need a structure where each value has a **key**. That is a **dictionary**:

```python
data = {}
data[name] = (t, h, time.time())
```

The key `name` is the sensor name (`kitchen`, `garage`). The value is a triple: temperature, humidity and the time the data arrived. A new sensor with another name is added automatically, an old one updates its row.

## The program

```python
def push(v):
    name, t, h = v.split(",")
    data[name] = (t, h, time.time())
    return "ok"
```

`v.split(",")` cuts the string `kitchen,24,40` into three parts, and `name, t, h = ...` unpacks them into variables.

```python
def all_data(v):
    now = time.time()
    return ";".join(",".join([k, t, h, str(now - ts)]) for k, (t, h, ts) in data.items())
```

- `data.items()` gives "key — value" pairs.
- The expression `... for k, (t, h, ts) in data.items()` is a generator: for every sensor it builds a string `name,t,h,age`, where age = `now - ts` seconds.
- `";".join(...)` glues the sensor strings with `;`.

The page splits this string and draws the table: rows are separated by `;`, fields in a row by commas.

## Check it

1. Enter the network details and upload the program to the ESP32 (**"Upload current code"**). The page from the HTML tab goes with it.
2. Without sensors: open `http://192.168.1.50/push?v=test,20,50`, then `/data`. The line `test,20,50,0` should appear.
3. Switch on the ESP-01 boards with sensors: `kitchen` and `garage` appear in the table.
4. The buttons on the page switch the relay on and off.

## Tasks

1. Add a fourth sensor: another `NAME` and another address on a new ESP-01.
2. Change the page: highlight a row in red if its data is older than 60 seconds.
3. Add a filter to `all_data`: only sensors that answered in the last minute (hint: the condition `if now - ts < 60` in the generator).
4. Think: what happens if two sensors have the same name?

## Safety

- In class connect only **safe low voltage** to the relay (a 5–12 V lamp or LED strip). Mains 220 V only under the teacher's supervision and inside a closed case.

## If it does not work

- The table is empty — no data has arrived yet. Open `/push?v=test,20,50` by hand.
- The relay button shows an error — check that the ESP-01 with the relay works (`http://192.168.1.53/state`).
- Data appears and disappears — a sensor restarts because of weak power.
