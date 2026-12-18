/* Zawadi ya Christmas: Santa, theluji, hesabu ya siku, na huduma BURE siku nzima ya Des 25
   kwa waliowahi kununua coin. Server ndiyo inayoamua (angalia /api/christmas na /api/documents/generate). */
(function () {
    'use strict';
    var KEY_SEEN = 'kp_xmas26_seen';
    var st = null;            // { enabled, start, end, now, loggedIn, eligible }
    var skew = 0;             // seva - simu (ms)
    var lastUid = null;
    var origKpCoins = window.kpCoins, origKpMinus = window.kpMinus, origNidaLbl = window.oeNidaBtnLabel;
    var $ = function (id) { return document.getElementById(id); };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function now() { return Date.now() + skew; }
    function uid() { try { return (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0; } catch (e) { return 0; } }
    function phase() {
        if (!st || !st.enabled) return 'off';
        var n = now();
        if (n < st.start) return 'before';
        if (n < st.end) return 'live';
        return 'off';
    }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    /* ---------- Santa (SVG ya asili) ---------- */
    var SANTA = '<svg class="xm-santa" viewBox="0 0 120 130" aria-hidden="true">'
        + '<ellipse cx="60" cy="122" rx="34" ry="6" fill="rgba(0,0,0,.18)"/>'
        + '<path d="M22 118c0-26 16-40 38-40s38 14 38 40z" fill="#dc2626"/><rect x="22" y="108" width="76" height="10" fill="#fff" rx="5"/>'
        + '<path d="M60 78v40" stroke="#991b1b" stroke-width="2"/><circle cx="60" cy="96" r="3" fill="#fde68a"/>'
        + '<path d="M26 62c-2 22 10 44 34 44s36-22 34-44c-8 6-22 8-34 8s-26-2-34-8z" fill="#fff"/>'
        + '<circle cx="60" cy="54" r="26" fill="#fcd9b6"/>'
        + '<path d="M30 56c4 26 14 38 30 38s26-12 30-38c-8 8-18 10-30 10S38 64 30 56z" fill="#fff"/>'
        + '<ellipse cx="60" cy="66" rx="9" ry="6" fill="#fcd9b6" opacity="0"/>'
        + '<path d="M50 74q10 8 20 0" stroke="#b45309" stroke-width="3" fill="none" stroke-linecap="round"/>'
        + '<circle cx="50" cy="57" r="3.2" fill="#1e293b"/><circle cx="70" cy="57" r="3.2" fill="#1e293b"/>'
        + '<circle cx="42" cy="65" r="5" fill="#fb7185" opacity=".45"/><circle cx="78" cy="65" r="5" fill="#fb7185" opacity=".45"/>'
        + '<ellipse cx="60" cy="63" rx="4.5" ry="3.5" fill="#f59e0b"/>'
        + '<path d="M30 44c0-24 14-36 30-36s30 12 30 36c-10-6-20-8-30-8s-20 2-30 8z" fill="#dc2626"/>'
        + '<rect x="27" y="33" width="66" height="14" rx="7" fill="#fff"/>'
        + '<circle cx="92" cy="14" r="8" fill="#fff"/></svg>';
    var GIFT = '<svg class="xm-gift" viewBox="0 0 100 100" aria-hidden="true"><g class="xm-lid"><rect x="12" y="28" width="76" height="20" rx="5" fill="#f59e0b"/><rect x="44" y="28" width="12" height="20" fill="#dc2626"/>'
        + '<path d="M50 28c-14-18-30-8-18 0zM50 28c14-18 30-8 18 0z" fill="#dc2626"/></g>'
        + '<rect x="18" y="48" width="64" height="44" rx="4" fill="#fbbf24"/><rect x="44" y="48" width="12" height="44" fill="#dc2626"/></svg>';
    var TREE = '/icons/xmas/';

    /* ---------- Theluji ---------- */
    var snow = null;
    function snowStart() {
        if (snow || reduce) return;
        var c = document.createElement('canvas'); c.id = 'xmSnow'; c.setAttribute('aria-hidden', 'true');
        document.body.appendChild(c);
        var ctx = c.getContext('2d'), W = 0, H = 0, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2), raf = 0;
        function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
        size(); addEventListener('resize', size);
        var N = W < 500 ? 34 : 60;
        for (var i = 0; i < N; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, v: .35 + Math.random() * .9, d: Math.random() * 6.28 });
        function tick() {
            raf = 0; if (document.hidden) return;
            ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(96,130,220,.55)'; ctx.lineWidth = 1; ctx.shadowColor = 'rgba(30,58,138,.45)'; ctx.shadowBlur = 4;
            flakes.forEach(function (f) {
                f.y += f.v; f.d += .012; f.x += Math.sin(f.d) * .5;
                if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
                ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); ctx.stroke();
            });
            raf = requestAnimationFrame(tick);
        }
        document.addEventListener('visibilitychange', function () { if (!document.hidden && !raf && snow) raf = requestAnimationFrame(tick); });
        raf = requestAnimationFrame(tick);
        snow = { stop: function () { cancelAnimationFrame(raf); raf = 0; if (c.parentNode) c.parentNode.removeChild(c); snow = null; } };
    }

    /* ---------- Kadi ya Home ---------- */
    function ensureCard() {
        var card = $('xmCard'); if (card) return card;
        var grid = document.querySelector('#home-panel .oe-svc-grid'); if (!grid) return null;
        card = document.createElement('section'); card.id = 'xmCard'; card.className = 'xm-card'; card.setAttribute('aria-label', 'Zawadi ya Christmas');
        grid.parentNode.insertBefore(card, grid);
        card.addEventListener('click', function (e) {
            var b = e.target.closest('[data-xm]'); if (!b) return;
            var a = b.getAttribute('data-xm');
            if (a === 'wallet') switchView('wallet');
            else if (a === 'login') openAuthModal('register');
            else if (a === 'go') { if (typeof oeOpenSheet === 'function') oeOpenSheet('create'); else switchView('tin'); }
            else if (a === 'open') revealOpen(true);
        });
        return card;
    }
    function boxes(ms) {
        ms = Math.max(0, ms); var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
        var parts = d > 0 ? [[d, 'Siku'], [h, 'Saa'], [m, 'Dk'], [sec, 'Sek']] : [[h, 'Saa'], [m, 'Dk'], [sec, 'Sek']];
        return '<div class="xm-cd" role="timer">' + parts.map(function (p) { return '<span><b>' + pad(p[0]) + '</b><i>' + p[1] + '</i></span>'; }).join('') + '</div>';
    }
    var cardKey = '';
    function renderCard() {
        var p = phase(), card = ensureCard();
        if (!card) return;
        if (p === 'off') { card.hidden = true; return; }
        card.hidden = false;
        var live = p === 'live', el = !!(st && st.eligible), li = !!(st && st.loggedIn);
        var key = [p, el, li].join('|');
        if (key !== cardKey) {
            cardKey = key;
            var t, s, btn;
            if (!live && el) { t = 'Santa amekuandalia zawadi 🎁'; s = 'Fungua app Des 25 upate huduma zote BURE siku nzima.'; btn = ''; }
            else if (!live && li) { t = 'Zawadi ya Santa inakuja Des 25'; s = 'Nunua coin yoyote kabla ya Des 25 ujipatie huduma BURE siku nzima.'; btn = '<button type="button" data-xm="wallet">Nunua Coin</button>'; }
            else if (!live) { t = 'Santa anakuja na zawadi!'; s = 'Ingia na ununue coin yoyote kabla ya Des 25 upate huduma BURE siku nzima.'; btn = '<button type="button" data-xm="login">Ingia / Jisajili</button>'; }
            else if (el) { t = 'Merry Christmas! 🎄'; s = 'Leo huduma zote ni BURE kwako. Asante kwa kuwa mteja wetu.'; btn = '<button type="button" data-xm="go">Anza sasa</button><button type="button" class="ghost" data-xm="open">Zawadi yangu</button>'; }
            else { t = 'Merry Christmas! 🎄'; s = 'Zawadi ya leo ni kwa waliowahi kununua coin. Nunua sasa ujiunge na zawadi zijazo.'; btn = '<button type="button" data-xm="wallet">Nunua Coin</button>'; }
            card.innerHTML = '<img class="xm-tree l" src="' + TREE + 'tree-star.png" alt="" width="44" height="60" loading="lazy">'
                + '<img class="xm-tree r" src="' + TREE + 'tree-sparkle.png" alt="" width="52" height="48" loading="lazy">'
                + '<div class="xm-row"><div class="xm-art">' + SANTA + '</div><div class="xm-tx"><h3>' + t + '</h3><p>' + s + '</p></div></div>'
                + '<div class="xm-cdw"></div><div class="xm-btns">' + btn + '</div>';
            card.classList.toggle('live', live);
        }
        var w = card.querySelector('.xm-cdw');
        if (w) w.innerHTML = (live ? '<small>Zawadi inaisha baada ya</small>' : '<small>Zimebaki</small>') + boxes((live ? st.end : st.start) - now());
    }

    /* ---------- Popup ya zawadi (Des 25) ---------- */
    var rv = null;
    function confetti(host) {
        if (reduce) return;
        var cols = ['#fde047', '#f87171', '#34d399', '#60a5fa', '#fff', '#f472b6'];
        for (var i = 0; i < 44; i++) {
            var s = document.createElement('i'); s.className = 'xm-cf';
            s.style.cssText = 'left:' + (10 + Math.random() * 80) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .5) + 's;animation-duration:' + (1.8 + Math.random() * 1.6) + 's;transform:rotate(' + (Math.random() * 360) + 'deg)';
            host.appendChild(s);
        }
    }
    function revealClose() { if (rv) { rv.classList.add('out'); var r = rv; rv = null; setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 260); } }
    function revealOpen(force) {
        if (rv || phase() !== 'live' || !st.eligible) return;
        var name = ''; try { name = (currentUser && currentUser.fullName || '').split(' ')[0]; } catch (e) {}
        rv = document.createElement('div'); rv.className = 'xm-rv'; rv.setAttribute('role', 'dialog'); rv.setAttribute('aria-modal', 'true'); rv.setAttribute('aria-label', 'Zawadi ya Christmas');
        rv.innerHTML = '<div class="xm-rv-card"><button type="button" class="xm-x" aria-label="Funga">&times;</button>'
            + '<div class="xm-rv-santa">' + SANTA + '</div>'
            + '<h2 class="xm-h">Ho ho ho!</h2><p class="xm-sub">Santa amekuletea zawadi' + (name ? ', ' + name.replace(/[<>&"']/g, '') : '') + '. Gusa kuifungua.</p>'
            + '<button type="button" class="xm-giftbtn" aria-label="Fungua zawadi">' + GIFT + '</button>'
            + '<div class="xm-prize" hidden><img src="' + TREE + 'tree-love.png" alt="" width="64" height="72"><h2>Merry Christmas! 🎄</h2><p>Leo huduma zote ni <b>BURE</b> siku nzima: TIN, Business License, Sticker na Copy ya NIDA.</p><button type="button" class="xm-go">Anza kutumia BURE</button></div></div>';
        document.body.appendChild(rv);
        var opened = false, gb = rv.querySelector('.xm-giftbtn');
        function open() {
            if (opened) return; opened = true;
            rv.classList.add('opened'); confetti(rv);
            setTimeout(function () { gb.hidden = true; rv.querySelector('.xm-sub').hidden = true; rv.querySelector('.xm-h').hidden = true; rv.querySelector('.xm-prize').hidden = false; }, reduce ? 0 : 650);
        }
        gb.addEventListener('click', open);
        rv.querySelector('.xm-x').addEventListener('click', revealClose);
        rv.querySelector('.xm-go').addEventListener('click', function () { revealClose(); if (typeof oeOpenSheet === 'function') oeOpenSheet('create'); });
        rv.addEventListener('click', function (e) { if (e.target === rv) revealClose(); });
        lsSet(KEY_SEEN + '_' + uid(), String(st.start));
    }

    /* ---------- Lebo za BURE ---------- */
    function applyFree() {
        var free = phase() === 'live' && !!(st && st.eligible);
        var was = document.body.classList.contains('xm-free');
        document.body.classList.toggle('xm-free', free);
        if (free) { window.kpCoins = function () { return 'BURE 🎁'; }; window.kpMinus = function () { return 'BURE 🎁'; }; }
        else { if (origKpCoins) window.kpCoins = origKpCoins; if (origKpMinus) window.kpMinus = origKpMinus; }
        if (free !== was) {
            document.querySelectorAll('[data-ct]').forEach(function (e) { try { e.textContent = e.dataset.ct.replace('{c}', window.kpCoins(e.dataset.k)); } catch (x) {} });
            try { updateUserUI(); } catch (e) {}
        }
    }
    function header() {
        var on = phase() !== 'off';
        document.body.classList.toggle('xm-on', on);
        var s = document.querySelector('.oe-brand-s');
        if (s) { if (on) { if (!s.dataset.o) s.dataset.o = s.textContent; s.textContent = 'Krismasi Njema! 🎄'; } else if (s.dataset.o) s.textContent = s.dataset.o; }
        if (on) snowStart(); else if (snow) snow.stop();
    }

    function refresh() {
        var t0 = Date.now();
        var h = {}; try { h = authHeaders ? authHeaders() : {}; } catch (e) {}
        return fetch('/api/christmas', { cache: 'no-store', credentials: 'include', headers: h }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
            if (!d) return;
            skew = d.now - (t0 + Date.now()) / 2; st = d; lastUid = uid();
            header(); applyFree(); cardKey = ''; renderCard();
            if (phase() === 'live' && st.eligible && lsGet(KEY_SEEN + '_' + uid()) !== String(st.start)) setTimeout(function () { revealOpen(false); }, 900);
        }).catch(function () {});
    }

    window.kpXmasPhase = phase;
    var prevHook = window.onUserUiUpdated;
    window.onUserUiUpdated = function () { try { if (prevHook) prevHook.apply(this, arguments); } catch (e) {} if (uid() !== lastUid) refresh(); };
    setInterval(function () {
        if (!st) return;
        renderCard();
        if (uid() !== lastUid) refresh();
    }, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    var last = st && st.start ? phase() : '';
    setInterval(function () { var p = phase(); if (p !== last) { last = p; header(); applyFree(); cardKey = ''; renderCard(); if (p === 'live') refresh(); } }, 1000);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh); else refresh();
})();
