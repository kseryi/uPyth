// =====================================================================
// turtle-axes.js — геометрія координатних осей XY для полотна черепашки.
// =====================================================================
// Чисті функції (без DOM): центр полотна, лінії осей і позначки через step пікселів.
// Координати як у черепашки: (0,0) — центр, Y вгору. Масштаб 1:1 (стандартний екран
// Skulpt), тож значення на позначках збігаються з координатами черепашки.
// =====================================================================
(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.TurtleAxes = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {

    function axisGeometry(width, height, step) {
        const w = Math.max(0, Math.floor(width) || 0);
        const h = Math.max(0, Math.floor(height) || 0);
        const s = step && step > 0 ? step : 50;
        const cx = w / 2;
        const cy = h / 2;
        const ticks = [];
        const maxV = Math.max(w, h) / 2;
        for (let v = s; v <= maxV; v += s) {
            if (cx + v <= w) ticks.push({ axis: 'x', px: cx + v, value: v });
            if (cx - v >= 0) ticks.push({ axis: 'x', px: cx - v, value: -v });
            if (cy - v >= 0) ticks.push({ axis: 'y', py: cy - v, value: v });   // Y вгору
            if (cy + v <= h) ticks.push({ axis: 'y', py: cy + v, value: -v });
        }
        return {
            cx, cy,
            xAxis: { x1: 0, y1: cy, x2: w, y2: cy },
            yAxis: { x1: cx, y1: 0, x2: cx, y2: h },
            ticks,
        };
    }

    // Обмеження розміру вікна черепашки: не менше minW/minH і не більше maxW/maxH.
    function clampWindowSize(w, h, minW, minH, maxW, maxH) {
        const hi = (v, lo, max) => Math.max(lo, Math.min(max, Math.round(v)));
        return { w: hi(w, minW, Math.max(minW, maxW)), h: hi(h, minH, Math.max(minH, maxH)) };
    }

    return { axisGeometry, clampWindowSize };
});
