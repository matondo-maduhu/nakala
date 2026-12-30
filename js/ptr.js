/* Kuvuta chini ili kureload (pull-to-refresh) — inafanya kazi kwa kila mtumiaji, si admin pekee. */
(function () {
    function refreshApp() { setTimeout(function () { location.reload(); }, 350); }
    var el = document.getElementById('ptr'); if (!el) return;
    var MAX = 110, TRIG = 70, y0 = 0, x0 = 0, dy = 0, on = false, busy = false;
    var FIELD = 'input, textarea, select';
    /* Fomu zinalindwa: mguso unaoanzia kwenye sehemu ya kuandika hauchukuliwi kama "vuta kureload" (usipoteze ulichoandika).
       Isipokuwa visanduku vya kutafuta vya admin (.a-search), ambavyo havina data ya kupoteza. */
    function blocked(t) {
        if (!t || !t.closest) return false;
        if (t.closest('.modal-backdrop.open, .a-sheet-bg.open, .pk-ov.open, .drawer-backdrop.open, canvas, .a-chips, .table-wrap')) return true;
        var f = t.closest(FIELD);
        if (!f) return false;
        return !(f.closest('.a-search') && document.activeElement !== f);
    }
    function top() { return (window.scrollY || document.documentElement.scrollTop || 0) <= 0; }
    function draw(d) {
        var p = Math.min(1, d / TRIG);
        el.style.opacity = String(Math.min(1, p * 1.2));
        el.style.transform = 'translateY(' + (d * 0.75 - 50) + 'px) rotate(' + (d * 3) + 'deg)';
        el.classList.toggle('go', d >= TRIG);
    }
    document.addEventListener('touchstart', function (e) {
        if (busy || e.touches.length !== 1 || !top() || blocked(e.target) || (e.target.closest && e.target.closest('.ch-wrap, #adminApp .a-tabs, .oe-sheet-bg, #offerFab'))) { on = false; return; }
        y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; on = true; el.classList.remove('snap');
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
        if (!on || busy) return;
        var t = e.touches[0], d = t.clientY - y0;
        if (d <= 0 || !top()) { if (dy) { dy = 0; draw(0); } return; }
        if (Math.abs(t.clientX - x0) > Math.abs(d)) { on = false; draw(0); return; }
        dy = Math.min(MAX, d * 0.5);
        if (e.cancelable) e.preventDefault();
        draw(dy);
    }, { passive: false });
    function end() {
        if (!on) return; on = false;
        el.classList.add('snap');
        if (dy >= TRIG && !busy) {
            busy = true; el.classList.add('go', 'spin');
            el.style.opacity = '1'; el.style.transform = 'translateY(30px)';
            refreshApp();
        } else { el.style.opacity = '0'; el.style.transform = 'translateY(-60px)'; }
        dy = 0;
    }
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
})();
