        const WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.8h0a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88M20.46 3.49A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45c6.56 0 11.9-5.34 11.9-11.89 0-3.18-1.24-6.17-3.48-8.42"/></svg>';

        function openPicker(title, options, current, onPick) {
            let ov = document.getElementById('pkOverlay');
            if (!ov) {
                ov = document.createElement('div'); ov.id = 'pkOverlay'; ov.className = 'pk-ov';
                ov.innerHTML = '<div class="pk-card" role="dialog" aria-modal="true"><div class="pk-head"><input class="pk-search" type="search" autocomplete="off"><button type="button" class="pk-x" aria-label="Funga">&times;</button></div><ul class="pk-list" role="listbox"></ul></div>';
                document.body.appendChild(ov);
                ov.addEventListener('click', e => { if (e.target === ov) closePicker(); });
                ov.querySelector('.pk-x').onclick = closePicker;
                document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });
            }
            const inp = ov.querySelector('.pk-search'), list = ov.querySelector('.pk-list');
            inp.placeholder = title; inp.value = '';
            const cur = String(current || '').toLowerCase();
            const row = (label, val, sel) => {
                const li = document.createElement('li'); li.className = 'pk-opt'; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(sel));
                const t = document.createElement('span'); t.textContent = label;
                const rd = document.createElement('span'); rd.className = 'pk-radio';
                li.append(t, rd); li.onclick = () => { onPick(val); closePicker(); };
                list.appendChild(li);
            };
            const draw = () => {
                const raw = inp.value.trim(), q = raw.toLowerCase();
                list.textContent = '';
                const items = options.filter(o => o.toLowerCase().includes(q));
                items.forEach(o => row(o, o, o.toLowerCase() === cur));
                if (raw && !options.some(o => o.toLowerCase() === q)) row('Tumia: ' + raw.toUpperCase(), raw.toUpperCase(), false);
                if (!items.length && !raw) { const e = document.createElement('li'); e.className = 'pk-empty'; e.textContent = 'Hakuna chaguo.'; list.appendChild(e); }
            };
            inp.oninput = draw; draw();
            ov.classList.add('open'); document.body.style.overflow = 'hidden';
        }
        function closePicker() {
            const ov = document.getElementById('pkOverlay');
            if (ov && ov.classList.contains('open')) { ov.classList.remove('open'); document.body.style.overflow = ''; }
        }
        const BIZ_OPTIONS = [
            'RETAIL SHOP -MINOR SETTLEMENT', 'BOOKSTORE AND STATIONERY - DISTRICT', 'Electonic money transfer(UWAKALA)', 'Retail trade in general merchandise',
            'Wholesale and retail trade', 'Pharmacy and medical supplies', 'Restaurant and cafe operations',
            'Hardware and building materials', 'Salon and beauty services', 'Agrovet and agricultural inputs',
            'Transport and logistics services'
        ];
        function openBizPicker() {
            const el = document.getElementById('bl_business');
            openPicker('Tafuta biashara...', BIZ_OPTIONS, el.value, v => { el.value = v.toUpperCase(); });
        }
        function setBlExpiry() {
            const out = document.getElementById('bl_expire'), v = document.getElementById('bl_issue').value;
            if (!v) { out.value = ''; return; }
            const [y, m, d] = v.split('-').map(Number);
            let dt = new Date(Date.UTC(y + 1, m - 1, d));
            if (dt.getUTCDate() !== d) dt = new Date(Date.UTC(y + 1, m - 1, 28));
            dt = new Date(dt.getTime() - 86400000);
            out.value = dt.toISOString().slice(0, 10);
        }

        try { const v = sessionStorage.getItem(VIEW_KEY); if (v && currentUser && ['home', 'tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard', 'wallet', 'profile', 'notif', 'chat'].includes(v)) switchView(v); } catch (e) {}
        loadPackages().catch(() => {});
        updateUserUI();
        refreshProfile();
        setTimeout(chBadgePoll, 2500);
        setAuthMode('register');
        if (/^\/(delete-account|futa-akaunti)\/?$/.test(location.pathname)) openAcctModal('delete');

        /* Ondoa pazia la mwanzo: hali ya matengenezo + fonti vimeshajulikana (au muda umeisha) */
        (function () {
            const boot = document.getElementById('kpBoot');
            if (!boot) return;
            const done = () => {
                document.body.removeAttribute('data-v');
                boot.classList.add('out');
                setTimeout(() => { if (boot.parentNode) boot.parentNode.removeChild(boot); }, 300);
            };
            const cap = ms => new Promise(r => setTimeout(r, ms));
            const needM = (() => { try { const v = sessionStorage.getItem(VIEW_KEY); return KP_SVC.includes(v) && currentUser; } catch (e) { return false; } })();
            const waits = [Promise.race([window.kpFontsReady || Promise.resolve(), cap(1200)])];
            // Subiri script zote za "defer" (mpangilio mpya wa Home, drawer, matangazo) zimalize kabla ya kuonyesha ukurasa
            waits.push(new Promise(r => document.readyState === 'complete' ? r() : document.addEventListener('DOMContentLoaded', () => r(), { once: true })));
            if (needM) waits.push(Promise.race([kpMaintCheck(), cap(1200)]));
            Promise.all(waits).then(() => requestAnimationFrame(done), done);
        })();
    
;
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
