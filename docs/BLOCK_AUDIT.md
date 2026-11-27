# Аудит блоків: що має бути вхідною коміркою, а не текстом

Джерело: автоматичний огляд визначень блоків (src/core, js/extensions). 62 типи блоків мають текстові
або числові поля там, де очікувалась би вхідна комірка. Нижче — групи і пріоритет.

## Група A — числа і піни → вхідні комірки (пріоритет 1)
Піни і числові параметри мають приймати змінну, вираз або інший блок (наприклад, `Pin(n)`).
- pico_pin_setup / esp32_pin_setup — PIN
- pico_adc_read / esp32_adc_read — PIN
- esp32_pin_value_get — PIN
- import_machine / import_time (Pico, ESP32) — PIN
- dht_create — PIN
- hcsr04_create — TRIG, ECHO
- servo_attach — PIN, HZ; servo_set_freq — HZ
- neopixel_create — PIN, COUNT; neopixel_set — INDEX, R, G, B; neopixel_fill — R, G, B
- motor_init, import_waveshare_md — SDA, SCL
- py_i2c — BUS (номер шини)
- tk_create_root — W; tk_set_title — W, H; tk_set_geometry — W, H

## Група B — посилання на об'єкти → вхідні комірки (пріоритет 1)
Аргумент, що вказує на створений об'єкт, має бути коміркою з можливістю вставити змінну.
- py_method_call, py_call_value — OBJ (зараз текст; `obj` має бути змінною)
- tk_create_label, tk_create_entry, tk_set_geometry — PARENT
- tk_mainloop — VAR (вікно)
- *_pin_value_set, *_pin_toggle (Pico і ESP32) — VAR (піни, створені раніше)
- tk_create_intvar, tk_create_stringvar — DEFAULT (значення за замовчуванням)

## Група C — текст, що мав би бути коміркою (пріоритет 2)
- tk_create_label — TEXT; tk_set_geometry — TEXT
- wifi_route — PARAM; wifi_ap_ip — IP, ROUTE, PARAM
- wifi_static_ip — IP, MASK, GW, DNS (адреси можна обчислювати змінними)

## Група D — аргументи викликів текстом (пріоритет 2, мутатор)
- py_method_call, py_call_value — ARGS (текст). Потрібен мутатор аргументів з комірками.

## Залишається текстом (правильно як є)
- Імена змінних і функцій (VAR, FUNC_NAME, MODULE, NAMES, ім'я в py_call) — це ідентифікатори, не значення.
- Вибір зі списку (MOD, KIND, MODE, TYPE, EXC, COLOR, MOTOR, SHAPE) — dropdown.
- Сирий код (raw_python_*), заголовки вікон і підписи (TITLE), назви файлів.

## Порядок робіт
1. Група A: піни і числа (найбільший ефект, мінімальні зміни — заміна field_number на input_value
   і оновлення парсера, який уже вміє розбирати вирази).
2. Група B: OBJ, PARENT, VAR-посилання.
3. Група C і D: тексти і мутатор аргументів.
Кожна зміна — з тестом роундтрипу «код → блоки → код» для прикладу блока.
