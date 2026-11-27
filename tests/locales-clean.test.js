// Неактивні переклади старих блоків (LCD1602, OLED на Pico) видалено: їх немає в словниках і в коді.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const DEAD = ['blk_lcd_create', 'blk_lcd_clear', 'blk_lcd_move_to', 'blk_lcd_putstr', 'blk_lcd_cmd', 'blk_oled_create', 'blk_oled_fill', 'blk_oled_text', 'blk_oled_show', 'blkcat_ssd1306', 'blkopt_oled_white', 'blkopt_oled_black', 'blktip_import_lcd1602'];
test('неактивні переклади старих блоків видалено з uk і en', () => {
    for (const lang of ['uk', 'en']) {
        const src = fs.readFileSync(path.join(ROOT, 'js/locales/' + lang + '.js'), 'utf8');
        for (const k of DEAD) assert.ok(!new RegExp('^\\s+' + k + ':', 'm').test(src), lang + ' ' + k);
    }
});
