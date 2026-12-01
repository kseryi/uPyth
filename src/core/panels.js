/* Частина ядра (класичний скрипт браузера). Порядок підключення — index.htm. */
// panels.js — Показ і приховування панелей, ширини панелей. Винесено з workspace.js.
// ================= ПАНЕЛІ: показати/приховати будь-яку з трьох =================
// Замінює стару систему з єдиним CSS-класом "blocks-hidden" на загальну:
// кожна з трьох панелей (Блоки/Код/Виконання) ховається/показується
// незалежно, а сітка (.wrap) перераховується так, щоб панель "Код"
// розтягувалась замість прихованих "Блоків" (як і раніше), або "Виконання"
// займало решту простору, якщо приховані обидві інші.
const PANEL_IDS = ['blocks', 'code', 'output'];
// Базові (початкові) ширини панелей "Код"/"Виконання" в пікселях; "Блоки"
// ширини не має — вона завжди займає решту вільного простору (flex: 1).
const PANEL_BASE_WIDTH = { code: 420, output: 520 };
const PANEL_MIN_WIDTH = 220;
// Поточні (можливо, змінені перетягуванням роздільника) ширини панелей —
// окремий мутабельний об'єкт, щоб не втратити початкові значення за
// замовчуванням (напр. для можливого "скинути розмір" у майбутньому).
const panelWidth = Object.assign({}, PANEL_BASE_WIDTH);
const PANEL_WIDTH_STORAGE_KEY = 'uPy.panelWidths';
(function restorePanelWidths() {
    try {
        const saved = JSON.parse(localStorage.getItem(PANEL_WIDTH_STORAGE_KEY) || 'null');
        if (saved && typeof saved === 'object') {
            ['code', 'output'].forEach(id => {
                if (typeof saved[id] === 'number' && saved[id] >= PANEL_MIN_WIDTH) panelWidth[id] = saved[id];
            });
        }
    } catch { /* ігноруємо биту збережену ширину */ }
})();
function savePanelWidths() {
    try { localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, JSON.stringify(panelWidth)); } catch { /* ignore */ }
}
const panelVisible = { blocks: true, code: true, output: true };

