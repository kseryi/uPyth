import machine
import neopixel
np = neopixel.NeoPixel(machine.Pin(2), 8)
for _i in range(len(np)):
    np[_i] = (0, 0, 0)
np.write()
