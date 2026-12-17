# Джерела бібліотек у цій папці

Файли цієї теки вбудовуються в середовище через `tools/build_pico_libraries.py`
(результат: `js/extensions/pico_libraries.js`). Середовище бере код саме звідси, а не з
localStorage браузера чи з інтернету під час роботи. Щоб оновити бібліотеку, замініть
файл тут і перезберіть пакет:

    python3 tools/build_pico_libraries.py

## Вбудовані бібліотеки (версія 0.1.8)

| Ключ (id)     | Файл у цій теці          | Джерело                                                                                         | Ліцензія                |
|---------------|--------------------------|-------------------------------------------------------------------------------------------------|-------------------------|
| ssd1306       | `ssd1306.py`             | micropython/micropython-lib, `micropython/drivers/display/ssd1306/ssd1306.py`                   | MIT                     |
| umqtt_simple  | `umqtt/simple.py`        | micropython/micropython-lib, `micropython/umqtt.simple/umqtt/simple.py`                         | MIT                     |
| umqtt_robust  | `umqtt/robust.py`        | micropython/micropython-lib, `micropython/umqtt.robust/umqtt/robust.py`                         | MIT                     |
| sdcard        | `sdcard.py`              | micropython/micropython-lib, `micropython/drivers/storage/sdcard/sdcard.py`                     | MIT (див. примітку)     |
| ili9341       | `ili9341.py`             | rdagger/micropython-ili9341, `ili9341.py`                                                       | MIT                     |
| st7789        | `st7789py.py`            | devbis/st7789py_mpy, `st7789py.py`                                                              | MIT                     |
| hcsr04        | `hcsr04.py`              | rsc1975/micropython-hcsr04, `hcsr04.py`                                                         | Apache 2.0              |
| lcd1602       | `machine_i2c_lcd.py`     | dhylands/python_lcd, `lcd/machine_i2c_lcd.py`                                                   | MIT                     |
| lcd_api       | `lcd_api.py`             | dhylands/python_lcd, `lcd/lcd_api.py`                                                           | MIT                     |
| bmp280        | `bmp280.py`              | dafvid/micropython-bmp280, `bmp280.py`                                                          | MIT                     |
| pca9685       | `pca9685.py`             | adafruit/micropython-adafruit-pca9685, `pca9685.py`                                             | MIT                     |
| stepper       | `stepper.py`             | adafruit/micropython-adafruit-pca9685, `stepper.py`                                             | MIT                     |
| servo         | `servo.py`               | власний код (кути + безперервне обертання)                                                      | MIT                     |
| waveshareMD   | `waveshareMD.py`         | власний код; розводка каналів PCA9685 за платою Waveshare Pico Motor Driver                    | MIT (власний код)       |
| webserver     | `webserver.py`           | власний код (Wi-Fi і веб-сервер для Pico W / ESP32)                                             | MIT (власний код)       |
| mb_servo      | `mb_servo.py`            | власний код uPyth (micro:bit)                                                                    | MIT                     |
| mb_dht11      | `mb_dht11.py`            | власний код uPyth (micro:bit)                                                                    | MIT                     |
| mb_hcsr04     | `mb_hcsr04.py`           | власний код uPyth (micro:bit)                                                                    | MIT                     |
| mb_lcd1602    | `mb_lcd1602.py`          | власний код uPyth (micro:bit, I2C PCF8574, 0x27)                                                 | MIT                     |
| mb_ssd1306    | `mb_ssd1306.py`          | власний код uPyth (текст + графіка в буфері); шрифт 8×8 — luma.core CP437_FONT (Richard Hull)                           | MIT                     |
| maqueen       | `maqueen.py`             | kholm777/maqueen, `maqueen.py` (текст ліцензії — `LICENSE-maqueen.txt`)                          | MIT                     |
| mecanum       | `mecanum_v2.py`          | власний драйвер за протоколом kseryi/mecanum_robot_v2 (на роботі не перевірено)                  | MIT                     |

Ліцензії перевірено за файлом LICENSE відповідного репозиторію. У файлах драйверів ліцензійних
заголовків немає, за винятком `hcsr04.py` (Apache 2.0, в `__license__`).

Примітка щодо `sdcard.py`: micropython-lib не має окремого файлу ліцензії в пакеті; репозиторій у цілому
поширюється за MIT, і всі внески в нього мають відповідати цій ліцензії (README micropython-lib). Тому файл
вказано як MIT. Якщо знадобиться юридично суворе підтвердження, перевірте історію файлу в micropython-lib.

Повний перелік авторів і ліцензій — у `THIRD_PARTY_LICENSES.md` (корінь проєкту); тексти — у `LICENSES/`.

## Залежності

- `lcd1602` (машина `machine_i2c_lcd`) потребує `lcd_api`. Встановлюйте обидві бібліотеки.
- `stepper` потребує `pca9685`. Встановлюйте обидві бібліотеки.
- `waveshareMD` потребує `pca9685`. Модуль «Мотори (Waveshare)» вмикає Raspberry Pi Pico автоматично.

## Чому деяких бібліотек немає

- **bh1750**: знайдено MIT-репозиторій `PaszaVonPomiot/micropython-driver-bh1750`, але файлу
  драйвера за очікуваними шляхами там не знайдено, а репозиторій описує BH1750FVI. Чіпи
  схожі, але не однакові. Без перевіреного файлу драйвер не додано.
- **mpu6050**: знайдено два репозиторії з `mpu6050.py` (`openmakerstudio/mpu6050-micropython`,
  `robbinhust/MPU6050-micropython`), але в обох не знайдено ліцензії. Код без ліцензії не
  можна вбудовувати в проєкт, тому його не додано.
- **servo**: у каталозі позначено як вбудований модуль. У стандартному MicroPython такого модуля
  немає, це потребує перевірки.

Для бібліотек, яких немає тут, є імпорт власного `.py` через вікно «Бібліотеки». Після імпорту
файл кешується в браузері. Якщо знайдете перевірений драйвер, покладіть його сюди, додайте
запис з `bundled: true` у каталог `js/extensions/pico.js` і перезберіть пакет.

## Виправлення (версія 0.1.8)

- **BMP280.** У каталозі вказувався файл `bme280.py`, а запис мав назву «bmp280 / bme280». Тепер
  запис `bmp280` використовує `bmp280.py` (драйвер BMP280 від dafvid). Опис виправлено: BMP280
  вимірює тиск і температуру, вологість він не вимірює.
- **LCD1602.** Раніше каталог вказував `lcd1602.py`, а код блоків імпортує `machine_i2c_lcd`.
  Тепер файл `machine_i2c_lcd.py`, а залежність `lcd_api` додано окремим записом.
- **ST7789.** Запис використовував `st7789.py`, але модуль у джерелі називається `st7789py`.
  Тепер файл `st7789py.py`.
- **Нові бібліотеки з перевіреними джерелами:** `sdcard`, `ili9341`, `hcsr04`, `lcd_api`,
  `lcd1602`, `bmp280`, `pca9685`, `stepper`, `st7789`.
- **Пакет.** `js/extensions/pico_libraries.js` тепер генерується з цієї теки скриптом
  `tools/build_pico_libraries.py`, а не вручну. Тест перевіряє, що пакет відповідає файлам.
