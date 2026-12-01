// Регресія: Skulpt кешує turtle (з розміром полотна) на #turtle-area. clearTurtle()
// має скидати кеш, інакше після зміни розміру вікна малюнок обрізається.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('clearTurtle скидає кеш turtleInstance перед очищенням полотна', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src/core/workspace.js'), 'utf8');
    const body = src.slice(src.indexOf('function clearTurtle()'));
    const reset = body.indexOf('ta.turtleInstance = undefined');
    const clear = body.indexOf("ta.innerHTML = ''");
    assert.ok(reset > 0, 'кеш turtleInstance не скидається');
    assert.ok(reset < clear, 'кеш треба скидати до очищення полотна');
});
