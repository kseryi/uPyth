// (window — вбудований глобал браузера)
// js/extensions/pico-catalog.js — каталог бібліотек Raspberry Pi Pico / ESP32 (лише дані).
// Завантажується ДО pico.js (див. index.htm). Винесено з pico.js для розміру файлів.
window.PicoLibraryCatalog = { LIBRARY_CATALOG: [
        { category: 'bus', icon: 'assets/icons/sensor.svg', nameKey: 'cat_bus', libs: [
{ id: 'i2c', name: 'I2C', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266'], hasBlocks: true, icon: 'assets/icons/sn_i2c.svg', descKey: 'lib_desc_i2c' }
] },
{ category: 'led', icon: 'assets/icons/neopixel.svg', nameKey: 'cat_led', libs: [
            { id: 'neopixel', name: 'neopixel', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266'], hasBlocks: true, icon: 'assets/icons/sn_neopixel.svg', descKey: 'cat_led_desc' }
        ] },
        { category: 'display', icon: 'assets/icons/display.svg', nameKey: 'cat_display', libs: [
            { id: 'ssd1306', name: 'ssd1306', requires: ['i2c'], filename: 'ssd1306.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, hasBlocks: true, icon: 'assets/icons/sn_ssd1306.svg', descKey: 'lib_desc_oled' },
            { id: 'st7789', name: 'st7789', filename: 'st7789py.py', builtin: false, boards: ['pico', 'esp32'], bundled: true, icon: 'assets/icons/sn_st7789.svg', descKey: 'lib_desc_st7789' },
            { id: 'ili9341', name: 'ili9341', filename: 'ili9341.py', builtin: false, boards: ['pico', 'esp32'], bundled: true, icon: 'assets/icons/sn_ili9341.svg', descKey: 'lib_desc_ili9341' },
            { id: 'lcd1602', name: 'lcd1602 (machine_i2c_lcd)', nameKey: 'lib_lcd_name', requires: ['lcd_api', 'i2c'], filename: 'machine_i2c_lcd.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, hasBlocks: true, icon: 'assets/icons/sn_lcd1602.svg', descKey: 'lib_desc_lcd1602' },
            { id: 'lcd_api', name: 'lcd_api', filename: 'lcd_api.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, descKey: 'lib_desc_lcd_api' },
        ] },
        { category: 'sensor', icon: 'assets/icons/sensor.svg', nameKey: 'cat_sensor', libs: [
            { id: 'dht', name: 'dht', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266', 'esp01'], hasBlocks: true, icon: 'assets/icons/sn_dht.svg', descKey: 'lib_desc_dht' },
            { id: 'ds18b20', name: 'onewire / ds18x20', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266', 'esp01'], hasBlocks: true, icon: 'assets/icons/sn_ds18b20.svg', nameKey: 'lib_ds18b20_name', descKey: 'lib_desc_ds18b20' },
            { id: 'bh1750', name: 'bh1750', filename: 'bh1750.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], icon: 'assets/icons/sn_bh1750.svg', descKey: 'lib_desc_bh1750' },
            { id: 'bmp280', name: 'bmp280', filename: 'bmp280.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, icon: 'assets/icons/sn_bmp280.svg', descKey: 'lib_desc_bmp280' },
            { id: 'mpu6050', name: 'mpu6050', filename: 'mpu6050.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], icon: 'assets/icons/sn_mpu6050.svg', descKey: 'lib_desc_mpu6050' },
            { id: 'hcsr04', name: 'hcsr04', filename: 'hcsr04.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, hasBlocks: true, icon: 'assets/icons/sn_hcsr04.svg', descKey: 'lib_desc_hcsr04' }
        ] },
        { category: 'motor', icon: 'assets/icons/motor.svg', nameKey: 'cat_motor', libs: [
            { id: 'servo', name: 'servo', filename: 'servo.py', builtin: false, bundled: true, boards: ['pico', 'esp32', 'esp8266'], hasBlocks: true, icon: 'assets/icons/servo.svg', descKey: 'lib_desc_servo' },
            { id: 'stepper', name: 'step / stepper', filename: 'stepper.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, icon: 'assets/icons/sn_stepper.svg', descKey: 'lib_desc_stepper' },
            { id: 'waveshareMD', name: 'waveshareMD', requires: ['pca9685'], filename: 'waveshareMD.py', builtin: false, boards: ['pico'], bundled: true, hasBlocks: true, moduleId: 'pico_motor', icon: 'assets/icons/sn_waveshareMD.svg', nameKey: 'lib_waveshare_md_name', descKey: 'lib_waveshare_md_desc' },
            { id: 'pca9685', name: 'pca9685', filename: 'pca9685.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, icon: 'assets/icons/sn_pca9685.svg', descKey: 'lib_desc_pca9685' }
        ] },
        { category: 'network', icon: 'assets/icons/network.svg', nameKey: 'cat_network', libs: [
            { id: 'urequests', name: 'urequests', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266'], descKey: 'lib_desc_wifi_api' },
            { id: 'umqtt_simple', name: 'umqtt.simple', filename: 'umqtt/simple.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, descKey: 'lib_desc_umqtt_simple' },
            { id: 'umqtt_robust', name: 'umqtt.robust', filename: 'umqtt/robust.py', builtin: false, boards: ['pico', 'esp32', 'esp8266'], bundled: true, descKey: 'lib_desc_umqtt_robust' },
            { id: 'webserver', name: 'webserver', nameKey: 'lib_webserver_name', filename: 'webserver.py', builtin: false, boards: ['pico', 'esp32', 'esp8266', 'esp01'], bundled: true, hasBlocks: true, icon: 'assets/icons/display.svg', descKey: 'lib_desc_webserver' },
            { id: 'aioble', name: 'aioble', filename: null, builtin: true, boards: ['pico', 'esp32'], descKey: 'lib_desc_ble' }
        ] },
        { category: 'tools', icon: 'assets/icons/tools.svg', nameKey: 'cat_tools', libs: [
            { id: 'asyncio', name: 'asyncio', filename: null, builtin: true, boards: ['pico', 'esp32', 'esp8266'], descKey: 'lib_desc_asyncio' },
            { id: 'sdcard', name: 'sdcard', filename: 'sdcard.py', builtin: false, boards: ['pico', 'esp32'], bundled: true, icon: 'assets/icons/sn_sdcard.svg', descKey: 'lib_desc_sdcard' },
        ] },
        // BBC micro:bit: драйвери лежать у libraries/ і вкладаються в .hex разом із програмою
        { category: 'microbit', icon: 'assets/icons/mcu.svg', nameKey: 'cat_mb_libs', libs: [
            { id: 'mb_neopixel', name: 'neopixel', filename: null, builtin: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_neopixel.svg', descKey: 'lib_desc_mb_neopixel' },
            { id: 'mb_servo', name: 'mb_servo', filename: 'mb_servo.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/servo.svg', descKey: 'lib_desc_mb_servo' },
            { id: 'mb_dht11', name: 'mb_dht11', filename: 'mb_dht11.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_dht.svg', descKey: 'lib_desc_mb_dht11' },
            { id: 'mb_hcsr04', name: 'mb_hcsr04', filename: 'mb_hcsr04.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_hcsr04.svg', descKey: 'lib_desc_mb_hcsr04' },
            { id: 'mb_lcd1602', name: 'mb_lcd1602', filename: 'mb_lcd1602.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_lcd1602.svg', descKey: 'lib_desc_mb_lcd1602' },
            { id: 'mb_ssd1306', name: 'mb_ssd1306', filename: 'mb_ssd1306.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_ssd1306.svg', descKey: 'lib_desc_mb_ssd1306' },
            { id: 'maqueen', name: 'maqueen', filename: 'maqueen.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_maqueen.svg', descKey: 'lib_desc_maqueen' },
            { id: 'mecanum', name: 'mecanum_v2', filename: 'mecanum_v2.py', builtin: false, bundled: true, boards: ['microbit'], hasBlocks: true, icon: 'assets/icons/sn_mecanum.svg', descKey: 'lib_desc_mecanum' }
        ] }
] };
