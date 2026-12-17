# LCD 1602/2004 з I2C-перехідником PCF8574 для micro:bit. Адреса за замовчуванням 0x27 (буває 0x3F).
from microbit import i2c, sleep


class LCD:
    def __init__(self, addr=0x27, cols=16, rows=2):
        self.addr = addr
        self.cols = cols
        self.rows = rows
        self.bl = 8
        sleep(50)
        for n in (0x30, 0x30, 0x30, 0x20):
            self._nib(n, 0)
            sleep(5)
        self.cmd(0x28)
        self.cmd(0x0C)
        self.cmd(0x06)
        self.clear()

    def _w(self, b):
        i2c.write(self.addr, bytes([b | self.bl]))

    def _nib(self, n, rs):
        d = (n & 0xF0) | rs
        self._w(d | 4)
        self._w(d)

    def cmd(self, c):
        self._nib(c & 0xF0, 0)
        self._nib((c << 4) & 0xF0, 0)

    def clear(self):
        self.cmd(0x01)
        sleep(2)

    def move_to(self, col, row):
        if row >= self.rows:
            row = self.rows - 1
        self.cmd(0x80 | (col + (0x00, 0x40, 0x14, 0x54)[row]))

    def putstr(self, s):
        for ch in str(s):
            c = ord(ch)
            self._nib(c & 0xF0, 1)
            self._nib((c << 4) & 0xF0, 1)

    def text(self, s, col=0, row=0):
        self.move_to(col, row)
        self.putstr(s)

    def backlight(self, on=True):
        self.bl = 8 if on else 0
        self._w(0)
