"""Збирає js/extensions/pico_libraries.js з файлів libraries/.

Кожна вбудована бібліотека має ключ = id з LIBRARY_CATALOG (js/extensions/pico.js)
і файл у libraries/. Файли вбудовуються в JavaScript, щоб працювати і з file://.

Запуск: python3 tools/build_pico_libraries.py
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB_DIR = os.path.join(ROOT, "libraries")
OUT = os.path.join(ROOT, "js", "extensions", "pico_libraries.js")

# id (з каталогу) -> файл у libraries/
MAPPING = [
    ("ssd1306", "ssd1306.py"),
    ("umqtt_simple", os.path.join("umqtt", "simple.py")),
    ("umqtt_robust", os.path.join("umqtt", "robust.py")),
    ("ili9341", "ili9341.py"),
    ("st7789", "st7789py.py"),
    ("hcsr04", "hcsr04.py"),
    ("lcd1602", "machine_i2c_lcd.py"),
    ("lcd_api", "lcd_api.py"),
    ("bmp280", "bmp280.py"),
    ("pca9685", "pca9685.py"),
    ("stepper", "stepper.py"),
    ("servo", "servo.py"),
    ("sdcard", "sdcard.py"),
    ("waveshareMD", "waveshareMD.py"),
    ("webserver", "webserver.py"),
    # BBC micro:bit
    ("mb_servo", "mb_servo.py"),
    ("mb_hcsr04", "mb_hcsr04.py"),
    ("mb_dht11", "mb_dht11.py"),
    ("mb_lcd1602", "mb_lcd1602.py"),
    ("mb_ssd1306", "mb_ssd1306.py"),
    ("maqueen", "maqueen.py"),
    ("mecanum", "mecanum_v2.py"),
]

HEADER = """// =====================================================================
// pico_libraries.js — АВТО-ЗГЕНЕРОВАНО з файлів libraries/ (tools/build_pico_libraries.py).
// НЕ редагувати вручну: змініть файл у libraries/ і перезберіть.
// Джерела і ліцензії — libraries/README.md.
// =====================================================================
"""


def main():
    lines = []
    for lib_id, rel in MAPPING:
        path = os.path.join(LIB_DIR, rel)
        with open(path, encoding="utf-8") as f:
            content = f.read()
        lines.append('    %s: %s,' % (json.dumps(lib_id), json.dumps(content, ensure_ascii=True)))
    body = "window.UPY_PICO_BUNDLED_LIBRARIES = {\n" + "\n".join(lines) + "\n};\n"
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(HEADER + body)
    print("written", OUT, "libs:", len(MAPPING))


if __name__ == "__main__":
    main()
