import machine
import neopixel
import time
N = 8
np = neopixel.NeoPixel(machine.Pin(2), N)
colours = [(255, 0, 0), (255, 128, 0), (255, 255, 0), (0, 255, 0), (0, 0, 255), (128, 0, 255)]
while True:
    for color in colours:
        r, g, b = color
        for pos in range(N):
            np.fill((0, 0, 0))
            np[pos] = (r, g, b)
            np.write()
            time.sleep_ms(80)
        for k in (4, 3, 2, 1, 0):
            np.fill((r * k // 4, g * k // 4, b * k // 4))
            np.write()
            time.sleep_ms(60)
