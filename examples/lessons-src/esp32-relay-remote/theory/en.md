# 1B. Relay over Wi-Fi: ESP32 (remote)

The second part of the project. Now the relay is controlled not directly but through the **ESP32**: it serves a page with buttons and sends the commands to the ESP-01 from lesson 1A itself.

## What you need

- an ESP32 with MicroPython;
- the ESP-01 with the relay from lesson 1A (address `192.168.1.53`), already working;
- a Wi-Fi router and a phone or computer.

## How it works

![Diagram: browser, ESP32, ESP-01 with the relay](assets/net-relay.svg)

1. The browser opens the page on the ESP32 (`http://192.168.1.50/`).
2. A button on the page calls the ESP32: `/relay?v=on`.
3. The ESP32 sends a request to the ESP-01: `http://192.168.1.53/on`.
4. The ESP-01 turns the relay on and the reply `on` travels back along the chain to the page.

A request address is made of parts:

![What a request address consists of](assets/url-anatomy.svg)

## The program

```python
def relay(v):
    r = urequests.get("".join(["http://192.168.1.53/", v]))
    answer = r.text
    r.close()
    return answer
```

- `v` is what follows `?v=` in the address: `on`, `off` or `state`.
- `"".join([...])` glues the parts into one address.
- `urequests.get(...)` opens the address like a browser does.
- `r.text` is the reply text; `r.close()` closes the connection.
- `webserver.route("relay", relay)` attaches the function to the address `/relay`.

## Check it

1. Make sure the ESP-01 with the relay already works (open `http://192.168.1.53/state` in the browser).
2. Enter your network details and upload the program to the ESP32 (**"Upload current code"**). The page from the HTML tab is uploaded together with the program.
3. Open `http://192.168.1.50/` and press the buttons. The relay should click.

## Tasks

1. Add a "State" button to the page that calls `/relay?v=state`.
2. Change the relay address in the program and see what happens if the ESP-01 is switched off. What does the page show?
3. Add a second route that turns the relay on for 3 seconds and off again.

## If it does not work

- The page opens but the relay is silent — open `http://192.168.1.53/on` directly: if it fails there, the problem is in the ESP-01.
- An error in the reply — check the relay address in the program and that the ESP32 and ESP-01 are on the same network.
