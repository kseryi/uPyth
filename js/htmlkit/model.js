/* global module, require, window */
// =====================================================================
// js/htmlkit/model.js — модель полотна конструктора (без браузера, для тестів).
// =====================================================================
// Дерево сторінки — список вузлів { id, type, pos:{x,y}, ... }. Усі зміни робимо
// через ці функції, а HTML і код праворуч генеруються з дерева.
// =====================================================================
(function (root) {
    const HK = (typeof module !== 'undefined' && module.exports) ? require('./elements.js') : root.HtmlKit;

    let counter = 0;
    function newId(type) { counter += 1; return 'n-' + type + '-' + counter; }

    function find(nodes, id) { return (nodes || []).find(n => n.id === id) || null; }

    function addNode(nodes, type, x, y) {
        if (HK.TYPE_NAMES.indexOf(type) === -1) throw new Error('Unknown element type: ' + type);
        const node = { id: newId(type), type, pos: { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) } };
        nodes.push(node);
        return node;
    }

    function moveNode(nodes, id, x, y) {
        const n = find(nodes, id);
        if (n) n.pos = { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
        return n;
    }

    function removeNode(nodes, id) {
        const i = nodes.findIndex(n => n.id === id);
        if (i >= 0) nodes.splice(i, 1);
        return i >= 0;
    }

    // Вирівнювання вибраного елемента по полотну: left | center | right
    function alignNode(nodes, id, mode, canvasWidth, elementWidth) {
        const n = find(nodes, id);
        if (!n) return null;
        const w = Math.max(0, Math.round(elementWidth || 0));
        const cw = Math.max(0, Math.round(canvasWidth || 0));
        let x = 0;
        if (mode === 'center') x = (cw - w) / 2;
        else if (mode === 'right') x = cw - w;
        n.pos = { x: Math.max(0, Math.round(x)), y: n.pos ? n.pos.y : 0 };
        return n;
    }

    // HTML сторінки з дерева (конструктор і код праворуч використовують одне й те саме)
    function buildPage(nodes, opts) { return HK.buildDocument(nodes || [], opts || {}); }

    const api = { addNode, moveNode, removeNode, alignNode, find, buildPage };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.HtmlModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
