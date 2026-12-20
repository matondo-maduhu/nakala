/* Zawadi za matukio: kadi ya Home yenye hesabu ya muda, popup ya zawadi (mara moja kwa kila tukio kwa kila mtu),
   na lebo za BURE / punguzo kwenye huduma. Inachukua nafasi ya xmas.js na inafanya kazi kwa matukio yote, Christmas ikiwemo.
   Server ndiyo inayoamua nani anastahili na bei (angalia /api/events na /api/documents/generate). */
(function () {
    'use strict';
    var KEY_SEEN = 'kp_evseen_', LEGACY_XMAS = 'kp_xmas26_seen';
    var LEAD = 10 * 86400000;           // kadi ya "linakuja" inaonekana siku 10 kabla
    var d = null, cardKey = '', rv = null, welcomeTries = 0, popupTimer = 0;
    var origKpCoins = window.kpCoins, origKpMinus = window.kpMinus;
    var $ = function (id) { return document.getElementById(id); };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MON = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
    function now() { return window.KP_EV ? KP_EV.now() : Date.now(); }
    function uid() { try { return (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0; } catch (e) { return 0; } }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function hexA(h, a) { var m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 'rgba(30,27,75,' + a + ')'; var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
    function dayLabel(ms) { var t = new Date(ms + 3 * 3600000); return t.getUTCDate() + ' ' + MON[t.getUTCMonth()]; }
    function theme(id) { return (window.KP_EV && KP_EV.theme && KP_EV.theme(id)) || { a: '#7c3aed', b: '#ec4899' }; }
    function loggedIn() { return !!(d && d.loggedIn); }

    var giftLine = function (g) {
        return g.type === 'free' ? 'Huduma zote ni BURE siku nzima' : g.type === 'discount' ? 'Punguzo la ' + g.value + '% kwenye huduma zote' : g.type === 'bonus' ? 'Coin ' + g.value + ' za ziada ukinunua coin' : '';
    };
    var audLine = function (a) { return a === 'paid' ? 'waliowahi kununua coin' : a === 'today' ? 'wanunuzi wa leo' : 'wote waliosajiliwa'; };

    /* ---------- Tukio la kuonyesha kwenye kadi ---------- */
    function current() {
        var pv = window.KP_EV && KP_EV.previewEv && KP_EV.previewEv();
        if (pv) return { ev: pv, live: true, eligible: true, preview: true };
        if (!d) return null;
        if (d.myGift) return { ev: d.myGift, live: true, eligible: true };
        if (d.active) return { ev: d.active, live: true, eligible: false };
        if (d.next && d.next.startMs - now() <= Math.max(LEAD, (d.next.teaserDays || 0) * 86400000)) return { ev: d.next, live: false, eligible: !!d.nextEligible };
        return null;
    }

    /* ---------- Mchoro wa Santa na zawadi (Christmas) ---------- */
    var SANTA = '<svg class="xm-santa" viewBox="0 0 120 130" aria-hidden="true">'
        + '<ellipse cx="60" cy="122" rx="34" ry="6" fill="rgba(0,0,0,.18)"/>'
        + '<path d="M22 118c0-26 16-40 38-40s38 14 38 40z" fill="#dc2626"/><rect x="22" y="108" width="76" height="10" fill="#fff" rx="5"/>'
        + '<path d="M60 78v40" stroke="#991b1b" stroke-width="2"/><circle cx="60" cy="96" r="3" fill="#fde68a"/>'
        + '<path d="M26 62c-2 22 10 44 34 44s36-22 34-44c-8 6-22 8-34 8s-26-2-34-8z" fill="#fff"/>'
        + '<circle cx="60" cy="54" r="26" fill="#fcd9b6"/>'
        + '<path d="M30 56c4 26 14 38 30 38s26-12 30-38c-8 8-18 10-30 10S38 64 30 56z" fill="#fff"/>'
        + '<path d="M50 74q10 8 20 0" stroke="#b45309" stroke-width="3" fill="none" stroke-linecap="round"/>'
        + '<circle cx="50" cy="57" r="3.2" fill="#1e293b"/><circle cx="70" cy="57" r="3.2" fill="#1e293b"/>'
        + '<circle cx="42" cy="65" r="5" fill="#fb7185" opacity=".45"/><circle cx="78" cy="65" r="5" fill="#fb7185" opacity=".45"/>'
        + '<ellipse cx="60" cy="63" rx="4.5" ry="3.5" fill="#f59e0b"/>'
        + '<path d="M30 44c0-24 14-36 30-36s30 12 30 36c-10-6-20-8-30-8s-20 2-30 8z" fill="#dc2626"/>'
        + '<rect x="27" y="33" width="66" height="14" rx="7" fill="#fff"/><circle cx="92" cy="14" r="8" fill="#fff"/></svg>';
    var GIFT = '<svg class="xm-gift" viewBox="0 0 100 100" aria-hidden="true"><g class="xm-lid"><rect x="12" y="28" width="76" height="20" rx="5" fill="#f59e0b"/><rect x="44" y="28" width="12" height="20" fill="#dc2626"/>'
        + '<path d="M50 28c-14-18-30-8-18 0zM50 28c14-18 30-8 18 0z" fill="#dc2626"/></g>'
        + '<rect x="18" y="48" width="64" height="44" rx="4" fill="#fbbf24"/><rect x="44" y="48" width="12" height="44" fill="#dc2626"/></svg>';
    var TREE = '/icons/xmas/';

    /* ---------- Kadi ya Home ---------- */
    var cardEl = null, mainOn = false, xtra = {};
    function cardClick(e) {
        var b = e.target.closest('[data-xm]'); if (!b) return;
        var a = b.getAttribute('data-xm');
        if (a === 'wallet') switchView('wallet');
        else if (a === 'login') openAuthModal('register');
        else if (a === 'go') { if (typeof oeOpenSheet === 'function') oeOpenSheet('create'); else switchView('tin'); }
        else if (a === 'open') revealOpen(true);
    }
    function ensureCard() {
        if (cardEl) return cardEl;
        var card = $('xmCard');
        if (!card) {
            var grid = document.querySelector('#home-panel .oe-svc-grid'); if (!window.khPinSlide && !grid) return null;
            card = document.createElement('section'); card.id = 'xmCard'; card.className = 'xm-card'; card.setAttribute('aria-label', 'Zawadi ya tukio');
            if (!window.khPinSlide) grid.parentNode.insertBefore(card, grid);   // njia ya akiba: slideshow haipo
        }
        cardEl = card;
        card.addEventListener('click', cardClick);
        return card;
    }
    function applyPins() {
        if (!window.khPinSlide) return;
        var arr = [];
        if (mainOn && cardEl) arr.push(cardEl);
        Object.keys(xtra).forEach(function (k) { if (xtra[k].on) arr.push(xtra[k].el); });
        window.khPinSlide(arr);
    }
    function pin(card, on) {
        if (!window.khPinSlide) return;
        mainOn = !!on; card.classList.toggle('kh-slide', !!on); card.classList.toggle('kh-ev', !!on);
        applyPins();
    }
    /* Matukio mengine yanayowaka/yanayokuja: kila moja ni slaidi yake (server inatuma d.others) */
    function buildExtras() {
        var list = (d && d.others) || [], seen = {};
        list.forEach(function (ev) {
            var cm = (ev.fx && ev.fx.card) || 'mini'; if (cm === 'off') return;
            var live = ev.state === 'live'; seen[ev.id] = 1;
            var rec = xtra[ev.id];
            if (!rec) {
                var el = document.createElement('section'); el.dataset.evid = ev.id; el.setAttribute('aria-label', 'Tukio: ' + ev.name);
                el.addEventListener('click', cardClick);
                rec = xtra[ev.id] = { el: el, key: '', on: true };
            }
            rec.on = true;
            var key = [cm, ev.id, ev.theme, live, ev.eligible, loggedIn(), ev.gift.type, ev.message].join('|');
            if (key !== rec.key) {
                rec.key = key;
                var x = cardText({ ev: ev, live: live, eligible: !!ev.eligible });
                var btn = x.btn.replace(/<button[^>]*data-xm="open"[^>]*>.*?<\/button>/, '');
                var scene = window.KP_SCENE && cm !== 'mini' ? '<div class="xm-scene">' + KP_SCENE.svg(ev.theme) + '</div>' : '';
                rec.el.className = 'xm-card kh-slide kh-ev ev-hero ev-gen' + (cm === 'mini' ? ' ev-mini' : '') + (live ? ' live' : '');
                rec.el.innerHTML = scene + '<div class="xm-row"><div class="xm-tx"><h3>' + x.t + '</h3><p>' + x.s + '</p></div></div>'
                    + '<div class="xm-cdw"></div><div class="xm-btns">' + btn + '</div>';
            }
        });
        Object.keys(xtra).forEach(function (k) { if (!seen[k]) xtra[k].on = false; });
        applyPins();
        tickExtras();
    }
    function tickExtras() {
        var list = (d && d.others) || [];
        list.forEach(function (ev) {
            var rec = xtra[ev.id]; if (!rec || !rec.on) return;
            var live = ev.state === 'live', target = live ? ev.endMs : ev.startMs, w = rec.el.querySelector('.xm-cdw');
            if (w) w.innerHTML = target > now() ? '<small>' + (live ? 'Tukio linaisha baada ya' : 'Zimebaki') + '</small>' + boxes(target - now()) : '';
        });
    }
    function boxes(ms) {
        ms = Math.max(0, ms); var s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
        var parts = dd > 0 ? [[dd, 'Siku'], [h, 'Saa'], [m, 'Dk'], [sec, 'Sek']] : [[h, 'Saa'], [m, 'Dk'], [sec, 'Sek']];
        return '<div class="xm-cd" role="timer">' + parts.map(function (p) { return '<span><b>' + pad(p[0]) + '</b><i>' + p[1] + '</i></span>'; }).join('') + '</div>';
    }
    function cardText(c) {
        var ev = c.ev, g = ev.gift, nm = esc(ev.name), em = esc(ev.emoji), t, s, btn = '', gl = giftLine(g);
        if (c.live && c.eligible) {
            t = nm + ' ' + em; s = esc(ev.message || gl);
            btn = g.type === 'bonus' ? '<button type="button" data-xm="wallet">Nunua Coin</button>'
                : '<button type="button" data-xm="go">Anza sasa</button>' + (g.type !== 'none' ? '<button type="button" class="ghost" data-xm="open">Zawadi yangu</button>' : '');
        } else if (c.live) {
            t = nm + ' ' + em;
            if (g.type === 'none') s = esc(ev.message);
            else if (!loggedIn()) { s = 'Zawadi ya leo ni kwa ' + audLine(ev.audience) + '. Ingia au jisajili uone kama unastahili.'; btn = '<button type="button" data-xm="login">Ingia / Jisajili</button>'; }
            else { s = 'Zawadi ya leo ni kwa ' + audLine(ev.audience) + '. Nunua coin ujiunge na zawadi zijazo.'; btn = '<button type="button" data-xm="wallet">Nunua Coin</button>'; }
        } else {
            t = nm + ' inakuja ' + em;
            s = gl ? esc(gl) + ' kwa ' + audLine(ev.audience) + ', ' + dayLabel(ev.startMs) + '.' : esc(ev.message || 'Tukio linakuja ' + dayLabel(ev.startMs) + '.');
            if (gl && c.eligible) s += ' Fungua app siku hiyo upate zawadi yako.';
            else if (gl && ev.audience !== 'all') btn = loggedIn() ? '<button type="button" data-xm="wallet">Nunua Coin</button>' : '<button type="button" data-xm="login">Ingia / Jisajili</button>';
            else if (gl && !loggedIn()) btn = '<button type="button" data-xm="login">Ingia / Jisajili</button>';
        }
        return { t: t, s: s, btn: btn };
    }
    function renderCard() {
        var card = ensureCard(); if (!card) return;
        var c = current();
        if (!c) { card.hidden = true; cardKey = ''; pin(card, false); return; }
        var cm = (c.ev.fx && c.ev.fx.card) || 'mini';
        if (cm === 'off') { card.hidden = true; cardKey = ''; pin(card, false); return; }
        card.hidden = false; pin(card, true);
        var key = [cm, c.ev.id, c.ev.theme, c.live, c.eligible, loggedIn(), c.ev.gift.type, c.ev.message].join('|');
        if (key !== cardKey) {
            cardKey = key;
            var x = cardText(c), xmas = c.ev.id === 'christmas';
            card.classList.add('ev-hero'); card.classList.toggle('ev-mini', cm === 'mini'); card.classList.toggle('live', c.live); card.classList.toggle('ev-gen', !xmas);
            card.style.background = '';
            var scene = window.KP_SCENE && cm !== 'mini' ? '<div class="xm-scene">' + KP_SCENE.svg(c.ev.theme) + '</div>' : '';
            card.innerHTML = scene
                + (xmas ? '<div class="xm-art">' + SANTA + '</div>' : '')
                + '<div class="xm-row"><div class="xm-tx"><h3>' + x.t + '</h3><p>' + x.s + '</p></div></div>'
                + '<div class="xm-cdw"></div><div class="xm-btns">' + x.btn + '</div>';
        }
        var w = card.querySelector('.xm-cdw'), target = c.live ? c.ev.endMs : c.ev.startMs;
        if (w) w.innerHTML = target > now() ? '<small>' + (c.live ? 'Tukio linaisha baada ya' : 'Zimebaki') + '</small>' + boxes(target - now()) : '';
    }

    /* ---------- Popup ya zawadi (mara moja kwa kila tukio kwa kila mtu) ---------- */
    function seenKey(ev) { return KEY_SEEN + uid() + '_' + ev.id + '_' + (ev.startMs || 0); }
    function wasSeen(ev) {
        if (lsGet(seenKey(ev))) return true;
        return ev.id === 'christmas' && lsGet(LEGACY_XMAS + '_' + uid()) === String(ev.startMs);
    }
    function markSeen(ev) { lsSet(seenKey(ev), '1'); if (ev.id === 'christmas') lsSet(LEGACY_XMAS + '_' + uid(), String(ev.startMs)); }
    function confetti(host, cols) {
        if (reduce) return;
        for (var i = 0; i < 44; i++) {
            var s = document.createElement('i'); s.className = 'xm-cf';
            s.style.cssText = 'left:' + (10 + Math.random() * 80) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .5) + 's;animation-duration:' + (1.8 + Math.random() * 1.6) + 's;transform:rotate(' + (Math.random() * 360) + 'deg)';
            host.appendChild(s);
        }
    }
    function revealClose() { if (rv) { rv.classList.add('out'); var r = rv; rv = null; setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 260); } }
    function prizeText(ev) {
        var g = ev.gift;
        if (g.type === 'free') return 'Leo huduma zote ni <b>BURE</b> siku nzima: TIN, Business License, Sticker na Copy ya NIDA.';
        if (g.type === 'discount') return 'Leo una punguzo la <b>' + Number(g.value) + '%</b> kwenye huduma zote.';
        if (g.type === 'bonus') return 'Ukinunua coin leo unaongezewa <b>coin ' + Number(g.value) + '</b> za zawadi.';
        return esc(ev.message || '');
    }
    function revealOpen(force) {
        var ev = (d && (d.myGift || d.active)); if (rv || !ev) return;
        var isGift = ev.gift.type !== 'none';
        if (isGift && !(d.myGift && d.myGift.id === ev.id)) return;     // zawadi ni kwa anayestahili tu
        if (!force && wasSeen(ev)) return;
        var name = ''; try { name = (currentUser && currentUser.fullName || '').split(' ')[0]; } catch (e) {}
        var xmas = ev.id === 'christmas', th = theme(ev.theme === 'custom' ? 'x' : ev.theme), nm = esc(ev.name), em = esc(ev.emoji);
        var who = name ? ', ' + esc(name.replace(/[<>&"']/g, '')) : '';
        rv = document.createElement('div'); rv.className = 'xm-rv'; rv.setAttribute('role', 'dialog'); rv.setAttribute('aria-modal', 'true'); rv.setAttribute('aria-label', 'Zawadi ya ' + ev.name);
        if (!xmas) rv.style.background = 'radial-gradient(circle at 50% 30%,' + hexA(th.a, .94) + ',rgba(12,18,64,.96))';
        var go = ev.gift.type === 'bonus' ? '<button type="button" class="xm-go" data-act="wallet">Nunua Coin sasa</button>' : '<button type="button" class="xm-go" data-act="go">' + (isGift ? 'Anza kutumia' : 'Sawa, asante') + '</button>';
        rv.innerHTML = '<div class="xm-rv-card"><button type="button" class="xm-x" aria-label="Funga">&times;</button>'
            + '<div class="xm-rv-santa">' + (xmas ? SANTA : '<div class="xm-rv-emo" aria-hidden="true">' + em + '</div>') + '</div>'
            + '<h2 class="xm-h">' + (xmas ? 'Ho ho ho!' : 'Hongera!') + '</h2><p class="xm-sub">' + (xmas ? 'Santa amekuletea zawadi' : nm + ' ' + em + ' imekuletea zawadi') + who + '. Gusa kuifungua.</p>'
            + '<button type="button" class="xm-giftbtn" aria-label="Fungua zawadi">' + GIFT + '</button>'
            + '<div class="xm-prize" hidden>' + (xmas ? '<img src="' + TREE + 'tree-love.png" alt="" width="64" height="72">' : '') + '<h2>' + nm + ' ' + em + '</h2><p>' + prizeText(ev) + '</p>' + go + '</div></div>';
        document.body.appendChild(rv);
        var opened = false, gb = rv.querySelector('.xm-giftbtn'), cols = [th.a, th.b, '#fde047', '#fff', '#34d399', '#f472b6'];
        function open() {
            if (opened) return; opened = true;
            rv.classList.add('opened'); confetti(rv, xmas ? ['#fde047', '#f87171', '#34d399', '#60a5fa', '#fff', '#f472b6'] : cols);
            setTimeout(function () { gb.hidden = true; rv.querySelector('.xm-sub').hidden = true; rv.querySelector('.xm-h').hidden = true; rv.querySelector('.xm-prize').hidden = false; }, reduce ? 0 : 650);
        }
        if (isGift) gb.addEventListener('click', open); else { gb.hidden = true; rv.querySelector('.xm-sub').hidden = true; rv.querySelector('.xm-h').hidden = true; rv.querySelector('.xm-prize').hidden = false; opened = true; confetti(rv, cols); }
        rv.querySelector('.xm-x').addEventListener('click', revealClose);
        rv.querySelector('.xm-go').addEventListener('click', function (e) {
            var a = e.currentTarget.getAttribute('data-act'); revealClose();
            if (a === 'wallet') switchView('wallet'); else if (a === 'go' && typeof oeOpenSheet === 'function') oeOpenSheet('create');
        });
        rv.addEventListener('click', function (e) { if (e.target === rv) revealClose(); });
        markSeen(ev);
    }
    function maybePopup() {
        clearTimeout(popupTimer);
        if (!d || rv) return;
        var ev = d.myGift || d.active; if (!ev) return;
        if (ev.gift.type !== 'none' && !d.myGift) return;
        if (wasSeen(ev)) return;
        popupTimer = setTimeout(function () {
            var boot = $('kpBoot'); if (document.querySelector('.kw') || (boot && !boot.classList.contains('out'))) { if (++welcomeTries < 8) maybePopup(); return; }   // subiri karibu/boot
            revealOpen(false);
        }, 1300);
    }

    /* ---------- Lebo za BURE / punguzo kwenye huduma ---------- */
    function applyLabels() {
        var g = d && d.myGift ? d.myGift.gift : null, free = !!g && g.type === 'free', disc = !!g && g.type === 'discount' && d.myCosts;
        var was = document.body.classList.contains('xm-free') ? 'f' : document.body.classList.contains('ev-disc') ? 'd' : '';
        var next = free ? 'f' : disc ? 'd' : '';
        document.body.classList.toggle('xm-free', free); document.body.classList.toggle('ev-disc', disc);
        if (free) { window.kpCoins = function () { return 'BURE 🎁'; }; window.kpMinus = function () { return 'BURE 🎁'; }; }
        else if (disc) {
            window.kpCoins = function (k) { var c = d.myCosts[k]; return c + (c === 1 ? ' Coin' : ' Coins') + ' · -' + g.value + '%'; };
            window.kpMinus = function (k) { var c = d.myCosts[k]; return '-' + c + (c === 1 ? ' Coin' : ' Coins'); };
        } else { if (origKpCoins) window.kpCoins = origKpCoins; if (origKpMinus) window.kpMinus = origKpMinus; }
        if (was !== next) {
            document.querySelectorAll('[data-ct]').forEach(function (e) { try { e.textContent = e.dataset.ct.replace('{c}', window.kpCoins(e.dataset.k)); } catch (x) {} });
            try { updateUserUI(); } catch (e) {}
        }
    }

    /* ---------- Muunganisho ---------- */
    function sync() { cardKey = ''; renderCard(); buildExtras(); applyLabels(); maybePopup(); }
    document.addEventListener('kp:events', function (e) { d = e.detail; welcomeTries = 0; sync(); });
    if (window.KP_EVENTS) { d = window.KP_EVENTS; sync(); }
    setInterval(function () { if (d) { renderCard(); tickExtras(); } }, 1000);
    // welcome.js inatumia hii kujua kama Christmas inakuja
    window.kpXmasPhase = function () {
        if (!d) return 'off';
        var ev = d.myGift || d.active;
        if (ev && ev.id === 'christmas') return 'live';
        if (d.next && d.next.id === 'christmas' && d.next.startMs - now() <= Math.max(LEAD, (d.next.teaserDays || 0) * 86400000)) return 'before';
        return 'off';
    };
})();
