/* Ujumbe wa ukaribisho kwa mtu aliyejisajili sasa hivi (unaonekana mara moja baada ya kufungua akaunti). */
(function () {
    'use strict';
    var el = null;
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function close() { if (!el) return; var e = el; el = null; e.classList.add('out'); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 240); }
    function cost(k) { try { return window.kpCoins ? window.kpCoins(k) : ''; } catch (e) { return ''; } }
    function confetti(host) {
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var cols = ['#fde047', '#f472b6', '#34d399', '#60a5fa', '#fff', '#fb923c'];
        for (var i = 0; i < 26; i++) {
            var s = document.createElement('i'); s.className = 'kw-cf';
            s.style.cssText = 'left:' + (6 + Math.random() * 88) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .6) + 's;animation-duration:' + (2 + Math.random() * 1.6) + 's';
            host.appendChild(s);
        }
    }
    window.kpShowWelcome = function (user) {
        if (el) return;
        var first = esc(((user && user.fullName) || '').trim().split(/\s+/)[0] || 'Rafiki');
        var xm = false; try { xm = window.kpXmasPhase && window.kpXmasPhase() === 'before'; } catch (e) {}
        el = document.createElement('div'); el.className = 'kw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Karibu KarataPro');
        el.innerHTML = '<div class="kw-card">'
            + '<div class="kw-hero"><img class="kw-logo" src="/icons/icon-192.png" alt="" width="64" height="64"><h2>Karibu KarataPro, ' + first + '! 🎉</h2><p>Akaunti yako iko tayari. Tunafurahi kuwa nawe.</p></div>'
            + '<div class="kw-body">'
            + '<h3>Unaanza hivi, ni rahisi:</h3>'
            + '<ol class="kw-steps">'
            + '<li><b>1</b><span><strong>Nunua coin</strong>Lipa kwa M-Pesa, Mixx, Halopesa au Airtel.</span></li>'
            + '<li><b>2</b><span><strong>Jaza taarifa</strong>Chagua huduma kisha weka maelezo yako.</span></li>'
            + '<li><b>3</b><span><strong>Pakua PDF</strong>Hati yako iko tayari kwa dakika chache.</span></li>'
            + '</ol>'
            + '<div class="kw-chips"><span>TIN <em>' + esc(cost('tin')) + '</em></span><span>Business License <em>' + esc(cost('bl')) + '</em></span><span>Sticker <em>' + esc(cost('sticker')) + '</em></span><span>NIDA <em>' + esc(cost('nida')) + '</em></span></div>'
            + (xm ? '<p class="kw-xm">🎄 Nunua coin yoyote kabla ya Des 25 upate huduma BURE siku nzima ya Christmas!</p>' : '')
            + '<button type="button" class="kw-main" data-a="buy">Nunua Coin ya Kwanza</button>'
            + '<div class="kw-row"><button type="button" class="kw-alt" data-a="go">Anza kutengeneza</button><button type="button" class="kw-alt wa" data-a="group">Join group</button></div>'
            + '<button type="button" class="kw-later" data-a="close">Baadaye</button>'
            + '</div></div>';
        document.body.appendChild(el);
        confetti(el);
        el.addEventListener('click', function (e) {
            if (e.target === el) { close(); return; }
            var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
            if (a === 'buy') { close(); try { switchView('wallet'); } catch (x) {} }
            else if (a === 'go') { close(); try { if (typeof oeOpenSheet === 'function') oeOpenSheet('create'); } catch (x) {} }
            else if (a === 'group') { try { joinGroup(); } catch (x) {} }
            else close();
        });
    };
})();
