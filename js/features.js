/* Tabs za Profile: Muhtasari, Akaunti, Historia */
(function () {
    const root = document.getElementById('profileAuthed');
    const hero = root && root.querySelector('.pf-hero');
    if (!hero) return;
    const bar = document.createElement('div');
    bar.className = 'pf-tabs';
    bar.setAttribute('role', 'tablist');
    const pick = k => {
        root.dataset.pt = k;
        bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k)));
    };
    [['home', 'Muhtasari'], ['acct', 'Akaunti'], ['hist', 'Historia']].forEach(([k, label]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.dataset.k = k;
        b.setAttribute('role', 'tab');
        b.addEventListener('click', () => pick(k));
        bar.appendChild(b);
    });
    hero.after(bar);
    const titles = root.querySelectorAll(':scope > .pf-title');
    if (titles.length) titles[titles.length - 1].classList.add('hist');
    pick('home');
})();

/* Pete ya ukamilifu, salio linalohesabu, vitufe vya haraka, swipe */
(function () {
    const root = document.getElementById('profileAuthed');
    const hero = root && root.querySelector('.pf-hero');
    const bar = root && root.querySelector('.pf-tabs');
    if (!hero || !bar) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tabs = [...bar.querySelectorAll('button')];
    const slide = () => bar.style.setProperty('--n', tabs.findIndex(t => t.dataset.k === root.dataset.pt));
    new MutationObserver(slide).observe(root, { attributes: true, attributeFilter: ['data-pt'] });
    slide();

    const quick = document.createElement('div');
    quick.className = 'pf-quick';
    [['Nunua Karata', '<path d="M12 5v14M5 12h14"/>', () => switchView('wallet')],
     ['Chat nasi', '<path d="M21 12a8 8 0 0 1-12 7l-5 2 2-5a8 8 0 1 1 15-4z"/>', () => switchView('chat')],
     ['Arifa', '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>', () => switchView('notif')],
     ['Hariri', '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', () => openProfileEdit()]
    ].forEach(([label, d, run]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg></i>' + label;
        b.addEventListener('click', run);
        quick.appendChild(b);
    });
    hero.after(quick);
    const invite = document.createElement('button');
    invite.type = 'button'; invite.id = 'pfInvite';
    invite.innerHTML = '<img src="/assets/badges/1-mwaliko.webp?v=1" width="48" height="48" alt=""><span>Alika rafiki, pata Karata</span><b aria-hidden="true">›</b>';
    invite.style.cssText = 'display:flex;align-items:center;gap:12px;width:100%;margin:0 0 14px;padding:10px 16px;border:0;border-radius:20px;background:#4f2bd6;color:#fff;font:inherit;font-weight:800;text-align:left;cursor:pointer';
    invite.querySelector('span').style.flex = '1';
    invite.addEventListener('click', () => window.kpRefOpen());
    quick.after(invite);

    const done = document.getElementById('pfDone'), avw = hero.querySelector('.pf-avw');
    const ring = () => {
        const m = done && done.textContent.match(/(\d+)\s*%/);
        if (avw) avw.style.setProperty('--p', m ? Math.min(100, +m[1]) : 100);
    };
    if (done) new MutationObserver(ring).observe(done, { childList: true, subtree: true });
    ring();

    /* Salio: linahesabu kutoka 0 kila Profile inapofunguliwa */
    const bal = document.getElementById('profBalance');
    if (bal && !calm && 'IntersectionObserver' in window) {
        let raf = 0, target = null, wrote = null;
        const stop = () => { cancelAnimationFrame(raf); if (target !== null && bal.textContent === wrote) bal.textContent = target; target = null; };
        new IntersectionObserver(es => {
            stop();
            if (!es[0].isIntersecting || !/^[\d,]+$/.test(bal.textContent.trim())) return;
            target = wrote = bal.textContent;
            const end = +target.replace(/,/g, ''), t0 = performance.now();
            const step = now => {
                if (bal.textContent !== wrote) { target = null; return; } /* salio limebadilika: usiliguse */
                const k = Math.min(1, (now - t0) / 900);
                wrote = k < 1 ? Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US') : target;
                bal.textContent = wrote;
                if (k < 1) raf = requestAnimationFrame(step); else target = null;
            };
            raf = requestAnimationFrame(step);
        }).observe(hero);
    }

})();

;
/* Menyu: kadi ya salio inabofyeka, ukurasa uliopo unaonyeshwa, swipe kufunga */
(function () {
    const menu = document.querySelector('#drawerBackdrop .kp-menu');
    const box = document.getElementById('drawerUserBox');
    if (!menu || !box) return;
    const paintCard = () => {
        const card = box.querySelector('.kd-bal');
        if (!card || card.dataset.ready) return;
        card.dataset.ready = '1';
        card.setAttribute('role', 'button');
        card.tabIndex = 0;
        const tag = card.querySelector('em');
        if (tag && card.querySelector('.mcoin')) tag.textContent = '+ Ongeza';
        const open = () => { toggleDrawer(false); switchView('wallet'); };
        card.addEventListener('click', open);
        card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    };
    const paintMenu = () => {
        const view = document.body.getAttribute('data-v') || (document.querySelector('.panel.active') || {}).id || '';
        menu.querySelectorAll('.kp-tile').forEach(t => {
            const m = String(t.getAttribute('onclick')).match(/switchView\('(\w+)'\)/);
            t.classList.toggle('on', !!m && view.replace('-panel', '') === m[1]);
        });
        const rows = [...menu.querySelectorAll(':scope > .kp-row:not(#drawerFoot)')];
        rows.forEach(r => r.classList.remove('first', 'last'));
        const visible = rows.filter(r => r.style.display !== 'none');
        if (visible.length) { visible[0].classList.add('first'); visible[visible.length - 1].classList.add('last'); }
    };
    new MutationObserver(paintCard).observe(box, { childList: true, subtree: true });
    new MutationObserver(paintMenu).observe(document.getElementById('drawerBackdrop'), { attributes: true, attributeFilter: ['class', 'style'] });
    paintCard();
    paintMenu();
    let x = 0, y = 0;
    menu.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    menu.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
        if (dx > 70 && dx > Math.abs(dy) * 2) toggleDrawer(false);
    }, { passive: true });
})();

;
/* Dirisha la Offer: kadi kwa kila offer, muda unaohesabu, kwenda sehemu husika, kushiriki */
(function () {
    const modal = document.getElementById('offerModal');
    if (!modal || typeof openOfferModal !== 'function') return;
    const sheet = document.createElement('div');
    sheet.className = 'ox';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Offer');
    modal.appendChild(sheet);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', () => run(b)); return b; };
    const DOCS = { tin: 'TIN Certificate', bl: 'Business License', sticker: 'Sticker', nida: 'Copy ya NIDA', cardcopy: 'Nakala ya Kadi', wakala: 'Bango la Wakala',
        nauli: 'Stika ya Nauli', tozo: 'Bango la Tozo', passport: 'Passport Size', sigstamp: 'Sahihi & Muhuri', idcard: 'Kadi ya Kazi' };
    const num = n => Number(n || 0).toLocaleString('en-US');

    function info(o) {
        const buy = (tag, value, cta) => ({ tag, value, cta: cta || 'Nunua Karata', go: () => wallet(o) });
        if (o.type === 'gift') return { tag: 'Zawadi', value: 'Karata ' + num(o.coins) + ' bure', cta: 'Chukua sasa' };
        if (o.type === 'service') return { tag: 'Bei ya huduma', value: (DOCS[o.docType] || 'Huduma') + ' kwa Karata ' + num(o.cost), cta: 'Fungua ' + (DOCS[o.docType] || 'huduma'), go: () => switchView(o.docType) };
        if (o.type === 'special') return buy('Kifurushi maalum', (o.coins ? 'Karata ' + num(o.coins) : 'Unlimited siku ' + o.days) + ' kwa TZS ' + num(o.amountTzs), 'Chukua kifurushi');
        if (o.type === 'bonus') return buy('Bonus', '+' + num(o.bonus) + ' Karata za bure');
        const value = [o.percent ? 'Punguzo ' + o.percent + '%' : '', o.bonus ? '+' + num(o.bonus) + ' Karata' : ''].filter(Boolean).join(' na ');
        return buy({ newbie: 'Kwa wapya', comeback: 'Karibu tena', happy: 'Saa za offer', discount: 'Punguzo' }[o.type] || 'Offer', value || o.title);
    }
    function wallet(o) {
        switchView('wallet');
        const find = () => {
            const list = typeof packagesList !== 'undefined' ? packagesList : [];
            const ids = (o && o.packageIds && o.packageIds.length) ? o.packageIds : (o && o.packageId ? [o.packageId] : []);
            return list.find(p => o && p.offerId === o.id) || list.find(p => ids.includes(p.id)) || list.find(p => p.offerId);
        };
        setTimeout(async () => {
            let p = find();
            if (!(p && o && p.offerId === o.id) && typeof loadPackages === 'function') { try { await loadPackages(); } catch (e) {} p = find(); }
            if (!p) return;
            const tab = document.querySelector('[data-wtab="' + (p.category === 'unlimited' ? 'unlimited' : 'coins') + '"]');
            if (tab) tab.click();
            selectPackage(p.id);
            const card = document.querySelector('#wallet-panel [data-pkg="' + CSS.escape(p.id) + '"]');
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 350);
    }
    async function share() {
        const text = '🎁 ' + (offerData.title || 'Offer') + ' kwenye KarataPro. ' + (offerData.description || '');
        const url = location.origin;
        try {
            await navigator.clipboard.writeText(text + ' ' + url); showNotice('Imenakiliwa.', 'success');
        } catch (e) {}
    }
    function tick() {
        if (!offerData || !modal.classList.contains('open')) return;
        sheet.querySelectorAll('[data-end]').forEach(box => {
            let s = Math.max(0, Math.floor((+box.dataset.end - Date.now() - offerSkew) / 1000));
            const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
            box.querySelectorAll('b').forEach((b, i) => { b.textContent = String(parts[i]).padStart(2, '0'); });
        });
    }
    function render() {
        sheet.textContent = '';
        const head = el('div', 'ox-head');
        const x = button('ox-x', '✕', () => closeOfferModal());
        x.setAttribute('aria-label', 'Funga');
        const clock = el('div', 'ox-clock');
        clock.dataset.end = offerData.endsAt;
        ['Siku', 'Saa', 'Dak', 'Sek'].forEach(label => { const c = el('span'); c.append(el('b', '', '00'), el('small', '', label)); clock.append(c); });
        head.append(x, el('div', 'ox-emoji', '🎁'), el('h3', '', offerData.title || 'Offer'), el('p', '', offerData.description || ''), clock);
        const list = el('div', 'ox-list');
        (offerData.list || []).forEach(o => {
            const i = info(o), card = el('article', 'ox-card ox-' + o.type);
            card.append(el('small', '', i.tag), el('strong', '', i.value));
            if (o.title && o.title !== offerData.title) card.append(el('h4', '', o.title));
            if (o.description && o.description !== offerData.description) card.append(el('p', '', o.description));
            card.append(button('ox-cta', i.cta, b => {
                if (o.type === 'gift') { kpClaim(o.id, b); return; }
                closeOfferModal(); i.go();
            }));
            list.append(card);
        });
        sheet.append(head, list, button('ox-share', 'Mshirikishe rafiki', share));
    }
    window.openOfferModal = function () {
        if (!offerData) return;
        render();
        modal.classList.add('open');
        tick();
    };
    setInterval(tick, 1000);

    /* Ijitokeze yenyewe mara moja kwa siku kwa kila offer, ukiwa Home tu na hakuna dirisha lingine */
    let tries = 0;
    const auto = setInterval(() => {
        if (++tries > 20) return clearInterval(auto);
        if (!offerData || document.body.classList.contains('is-admin')) return;
        const key = (offerData.list || []).map(o => o.id).join(',') + '@' + new Date().toDateString();
        try { if (localStorage.getItem('kp_offer_seen') === key) return clearInterval(auto); } catch (e) {}
        const home = document.querySelector('#home-panel');
        const busy = document.querySelector('.modal-backdrop.open, #kpCard.open, #kpMaint.open, #drawerBackdrop.open');
        if (!home || !home.offsetParent || busy) return;
        clearInterval(auto);
        try { localStorage.setItem('kp_offer_seen', key); } catch (e) {}
        openOfferModal();
    }, 2500);
})();

/* Kitufe cha OFFER: mtumiaji anakiburuta popote kwenye screen; mahali panakumbukwa kwenye simu yake. */
(function () {
    const fab = document.getElementById('offerFab');
    if (!fab || !window.PointerEvent) return;
    const KEY = 'kp_offer_pos', TOP = 8, BOTTOM = 84;   // BOTTOM: nafasi ya menyu ya chini
    const clamp = v => Math.max(0, Math.min(1, v));
    function place(p) {
        fab.style.setProperty('--fx', p.x);
        fab.style.setProperty('--fy', p.y);
        fab.classList.add('moved');
        fab.classList.toggle('at-left', p.x < .03);
        fab.classList.toggle('at-right', p.x > .97);
    }
    try {
        const p = JSON.parse(localStorage.getItem(KEY));
        if (p && isFinite(p.x) && isFinite(p.y)) place({ x: clamp(p.x), y: clamp(p.y) });
    } catch (e) {}
    let drag = null, skipClick = false;
    fab.addEventListener('pointerdown', e => {
        if (e.button) return;
        const r = fab.getBoundingClientRect();
        skipClick = false;
        drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: fab.offsetWidth, h: fab.offsetHeight, moved: false, pos: null };
        try { fab.setPointerCapture(e.pointerId); } catch (err) {}
    });
    fab.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;   // mguso mdogo bado ni kubonyeza
        drag.moved = true;
        fab.classList.add('dragging');
        const W = document.documentElement.clientWidth, H = window.innerHeight;
        drag.pos = { x: clamp((e.clientX - drag.dx) / (W - drag.w)), y: clamp((e.clientY - drag.dy - TOP) / (H - TOP - BOTTOM - drag.h)) };
        place(drag.pos);
    });
    function end(e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (drag.moved) {
            skipClick = true;
            try { localStorage.setItem(KEY, JSON.stringify(drag.pos)); } catch (err) {}
        }
        fab.classList.remove('dragging');
        drag = null;
    }
    fab.addEventListener('pointerup', end);
    fab.addEventListener('pointercancel', end);
    fab.addEventListener('click', e => {
        if (!skipClick) return;
        skipClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();   // kuburuta kusifungue dirisha la offer
    }, true);
    fab.title = 'Bonyeza kuona offer, buruta kukisogeza';
})();

;
/* Streak ya kuingia kila siku: popup ya kusherehekea, kadi ya Profile, ngao, zawadi, kurudisha, kalenda na viongozi. */
(function () {
    'use strict';
    var DAYS = ['Jtt', 'Jnn', 'Jtn', 'Alh', 'Ijm', 'Jms', 'Jpl'];
    var MONTHS = ['Januari', 'Februari', 'Machi', 'Aprili', 'Mei', 'Juni', 'Julai', 'Agosti', 'Septemba', 'Oktoba', 'Novemba', 'Desemba'];
    var COLORS = { 3: '#10b981', 7: '#3b82f6', 14: '#8b5cf6', 30: '#f59e0b', 60: '#ec4899', 100: '#eab308' };
    var TIERS = {   // rangi ya moto inabadilika streak inavyokua
        o: ['#ff3d00', '#ff9100', '#ffd54a', '#ffb300', '#fff7c2'],
        b: ['#0066ff', '#18b4ff', '#b8f0ff', '#00d0ff', '#f2fdff'],
        v: ['#6d28d9', '#c026d3', '#ffd0ff', '#f472b6', '#fff0fb']
    };
    var S = null, A = null, ACT = 'streak', M = null, busy = false, doneFor = null, gid = 0, calOpen = false, lastAch = 0, Q = [], qrun = false, io = null;

    function me() { try { return (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null; } catch (e) { return null; } }
    function authed() { var u = me(); return !!(u && u.id && !u.isAdmin && typeof authToken !== 'undefined' && authToken); }
    function eatToday() { return new Date(Date.now() + 10800000).toISOString().slice(0, 10); }
    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function setCoins(n) { try { var u = me(); if (u && typeof n === 'number') { u.coins = n; if (typeof updateUserUI === 'function') updateUserUI(); } } catch (e) {} }
    function api(path, method) {
        return fetch(path, { method: method || 'GET', headers: authHeaders(method === 'POST' ? { 'Content-Type': 'application/json' } : {}), credentials: 'include', body: method === 'POST' ? '{}' : undefined })
            .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
    }

    /* ---------- Michoro ---------- */
    function flame(cls, count) {
        var t = TIERS[count >= 100 ? 'v' : (count >= 30 ? 'b' : 'o')], a = 'skf' + (++gid), b = 'skf' + (++gid);
        return '<svg class="' + cls + '" viewBox="0 0 64 80" aria-hidden="true"><defs>'
            + '<linearGradient id="' + a + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t[0] + '"/><stop offset=".55" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/></linearGradient>'
            + '<linearGradient id="' + b + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t[3] + '"/><stop offset="1" stop-color="' + t[4] + '"/></linearGradient></defs>'
            + '<path d="M32 2C34 16 54 26 54 50A22 22 0 0 1 10 50C10 38 16 32 20 26C21 34 25 38 29 38C25 26 26 12 32 2Z" fill="url(#' + a + ')"/>'
            + '<path d="M32 44C35 52 44 55 44 63A12 12 0 0 1 20 63C20 57 24 54 26 51C27 56 29 58 31 58C29 52 29 48 32 44Z" fill="url(#' + b + ')"/></svg>';
    }
    function ico(p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
    function lock() { return ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 14); }
    function check() { return ico('<path d="m5 12 5 5L20 7"/>', 16); }
    function shield(s) { return ico('<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/>', s || 16); }
    function trophy() { return ico('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 16); }
    function cal() { return ico('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>', 16); }
    function shareI() { return ico('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>', 16); }
    function rewardText(r) {
        var p = []; r = r || {};
        if (r.freeze) p.push('Ngao ' + r.freeze); if (r.coins) p.push('Karata ' + r.coins);
        return p.join(' + ');
    }

    /* ---------- Wiki, maendeleo, medali ---------- */
    function dateAdd(day, n) { return new Date(new Date(day + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10); }
    function statusOf(d, date, diff, has) {
        if (diff === 0) return 'today';
        if (diff > 0) return 'fut';
        if (has[date] === 2) return 'ice';
        if (has[date] === 1 || -diff <= d.count - 1) return 'done';
        return 'miss';
    }
    function logMap(d) { var m = {}; (d.log || []).forEach(function (x) { m[x.slice(0, 10)] = x.length > 10 ? 2 : 1; }); return m; }
    function week(d, small) {
        var idx = (new Date(d.today + 'T00:00:00Z').getUTCDay() + 6) % 7, has = logMap(d), h = '';
        for (var i = 0; i < 7; i++) {
            var diff = i - idx, st = statusOf(d, dateAdd(d.today, diff), diff, has);
            h += '<div class="sk-d ' + st + '"><i>' + (st === 'today' ? flame('sk-mf', d.count) : (st === 'done' ? check() : (st === 'ice' ? shield(16) : ''))) + '</i><span>' + DAYS[i] + '</span></div>';
        }
        return '<div class="sk-week' + (small ? ' sm' : '') + '">' + h + '</div>';
    }
    function nextBar(d) {
        if (!d.next) return '<p class="sk-hint">Umefika kileleni! Endelea kuingia kila siku kulinda rekodi yako.</p>';
        var from = d.next.from || 0, pc = Math.max(6, Math.min(100, Math.round((d.count - from) / (d.next.days - from) * 100))), rw = rewardText(d.next.reward);
        return '<div class="sk-bar"><i style="width:' + pc + '%"></i></div><p class="sk-hint">Siku <b>' + d.next.left + '</b> zaidi upate badge ya <b>' + esc(d.next.name) + '</b>' + (rw ? '<br><span class="sk-gift">Zawadi: ' + rw + '</span>' : '') + '</p>';
    }
    function medal(b, big) {
        var rw = rewardText(b.reward);
        return '<div class="sk-b ' + (b.earned ? 'on' : 'off') + (big ? ' big' : '') + '" style="--c:' + (COLORS[b.days] || '#6366f1') + '"><i>' + (b.earned ? b.days : lock()) + '</i><span>' + esc(b.name) + '</span>' + (!big && rw ? '<em>' + rw + '</em>' : '') + '</div>';
    }

    /* ---------- Badge za kisasa (SVG: ngazi, umbo, ring ya maendeleo, kung'aa) ---------- */
    var TIERC = { bronze: ['#ffd9b0', '#cd7f32', '#7a3f12'], silver: ['#ffffff', '#cbd5e1', '#64748b'], gold: ['#fff3a8', '#f5b301', '#b45309'], diamond: ['#e0f7ff', '#38bdf8', '#6d28d9'], legend: ['#ffe3ff', '#d946ef', '#4c1d95'] };
    var TNAME = { bronze: 'Shaba', silver: 'Fedha', gold: 'Dhahabu', diamond: 'Almasi', legend: 'Hadithi' };
    var CATS = [['streak', 'Streak'], ['malipo', 'Malipo'], ['hati', 'Hati'], ['maalum', 'Maalum'], ['mwaliko', 'Mwaliko']];
    var GLYPH = {
        flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 .5 2 1.5 2.5 2 2.5-1-3 0-5 1-7.5z"/>',
        coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M14.6 9.6c-.6-1.1-4.2-1.2-4.2.8 0 2.4 4.6 1.2 4.6 3.7 0 2-3.9 1.9-4.6.6"/>',
        doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 16h6"/>',
        gem: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4 7 9l5 11 5-11-2-5"/>',
        crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
        star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
        cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
        shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/>'
    };
    function rosette() { var p = []; for (var i = 0; i < 24; i++) { var r = i % 2 ? 41 : 48, a = Math.PI * 2 * i / 24 - Math.PI / 2; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); }
    var SH = {
        streak: 'polygon points="50,3 91,26 91,74 50,97 9,74 9,26"', malipo: 'circle cx="50" cy="50" r="46"',
        hati: 'path d="M50 3 89 17v35c0 22-16 38-39 45C27 90 11 74 11 52V17Z"', maalum: 'polygon points="' + rosette() + '"'
    };
    function sh(cat, at) { return '<' + (SH[cat] || SH.malipo) + ' ' + (at || '') + '/>'; }
    function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function badgeSvg(it, size) {
        var lv = { bronze: 1, silver: 2, gold: 3, diamond: 4, legend: 5 }[it.tier] || 1, t = TIERC[it.tier] || TIERC.bronze, on = !!it.earned;
        var st = it.cat === 'streak' && [3, 7, 14, 30, 60, 100].indexOf(it.target) > -1;
        var src = st ? '/assets/badges/s' + it.target + '.webp?v=1' : window.kpBadgeSrc(lv, it.id === 'p_first' ? 'zawadi' : it.cat);
        if (!on) {
            var pc = Math.max(0, Math.min(99, Math.round(it.pct || (it.target ? (it.value || 0) * 100 / it.target : 0)) || 0));
            return '<div class="sk-bd kp-lock' + (size < 64 ? ' sm' : '') + '" style="--p:' + pc + ';--c:' + t[1] + ';width:' + size + 'px;height:' + size + 'px" role="img" aria-label="Badge imefungwa, asilimia ' + pc + '">'
                + '<u></u><img src="' + src + '" alt=""><s style="-webkit-mask-image:url(\'' + src + '\');mask-image:url(\'' + src + '\')"></s>'
                + '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></i><em>' + pc + '%</em></div>';
        }
        return '<div class="sk-bd kp3 ' + (st ? 'st ' : '') + (on ? 'on' : 'off') + '" style="--d:' + (gid++ % 6) * .09 + 's;--c:' + t[1] + ';width:' + size + 'px;height:' + size + 'px"><img src="' + (st ? '/assets/badges/s' + it.target + '.webp?v=1' : window.kpBadgeSrc(lv, it.id === 'p_first' ? 'zawadi' : it.cat)) + '" width="' + size + '" height="' + size + '" alt="">' + (on ? '' : '<i>🔒</i>') + '</div>';
    }
    function tierOf(days) { return days >= 100 ? 'legend' : (days >= 30 ? 'diamond' : (days >= 14 ? 'gold' : (days >= 7 ? 'silver' : 'bronze'))); }
    function allItems() {
        var out = [];
        if (S && S.enabled) S.badges.forEach(function (b) {
            out.push({ id: 's' + b.days, cat: 'streak', tier: tierOf(b.days), glyph: 'flame', name: b.name, desc: 'Ingia kwa siku ' + b.days + ' mfululizo.', metric: 'streak', target: b.days,
                value: Math.min(S.count, b.days), earned: b.earned, pct: b.earned ? 100 : Math.min(100, Math.round(S.count * 100 / b.days)), reward: b.reward });
        });
        if (A && A.enabled) A.items.forEach(function (x) { out.push(x); });
        if (M) [['Shaba', 5, 'bronze'], ['Fedha', 10, 'silver'], ['Dhahabu', 25, 'gold'], ['Almasi', 50, 'diamond']].forEach(function (x, i) {
            var n = Math.min(M.paid, x[1]);
            out.push({ id: 'm' + x[1], cat: 'mwaliko', level: i + 1, tier: x[2], name: x[0], desc: 'Alika marafiki ' + x[1] + ' wanunue Karata.', metric: 'invites', target: x[1], value: n, earned: M.paid >= x[1], pct: Math.round(n * 100 / x[1]), reward: null });
        });
        return out;
    }
    function progText(it) {
        var u = { spent: '', buys: ' ununuzi', docs: ' hati', types: ' huduma', age: ' siku', streak: ' siku', invites: ' marafiki' }[it.metric] || '';
        return it.metric === 'spent' ? 'Tsh ' + fmtN(it.value) + ' / ' + fmtN(it.target) : it.value + ' / ' + it.target + u;
    }
    function leftText(it) {
        var n = it.target - it.value;
        return it.metric === 'spent' ? 'Tsh ' + fmtN(n) : n + ({ buys: ' ununuzi', docs: ' hati', types: ' huduma', age: ' siku', streak: ' siku', invites: ' marafiki' }[it.metric] || '');
    }
    function achCell(it) {
        return '<button type="button" class="sk-ac ' + (it.earned ? 'on' : 'off') + '" onclick="kpSk.detail(\'' + it.id + '\')">' + badgeSvg(it, 96) + '<b>' + esc(it.name) + '</b>'
            + (it.earned ? '<em class="tn ' + it.tier + '">' + TNAME[it.tier] + '</em>' : '<em class="pg">' + progText(it) + '</em>') + '</button>';
    }
    function headline(d) {
        if (d.repaired) return 'Streak imerudishwa!';
        if (d.newBadge) return 'Hongera! Umepata badge mpya';
        if (d.broke) return d.repair ? 'Streak yako imekatika' : 'Anza upya leo, bado unaweza!';
        if (d.frozen) return 'Ngao imekuokoa!';
        if (d.count === 1) return 'Safari yako imeanza!';
        if (d.next && d.next.left === 1) return 'Umebakiza siku moja tu!';
        return 'Unaendelea vizuri!';
    }
    function subline(d) {
        if (d.repaired) return 'Siku ' + d.count + ' zimerudi. Sasa usikose tena!';
        if (d.newBadge) return 'Umefikisha siku ' + d.newBadge.days + ' mfululizo: <b>' + esc(d.newBadge.name) + '</b>.';
        if (d.broke) return 'Streak ya siku ' + d.broke + ' ilikatika. ' + (d.repair ? 'Bado unaweza kuirudisha leo.' : 'Rekodi yako bora ni siku ' + d.best + ', jaribu kuivunja.');
        if (d.frozen) return 'Ulikosa siku ' + d.frozen + ', ngao ilitumika na streak yako iko salama.';
        if (d.count === 1) return 'Ingia kila siku, kusanya badge na ujenge mnyororo wako.';
        return 'Rudi kesho usivunje mnyororo wako.';
    }

    /* ---------- Madirisha ---------- */
    function toast(t) {
        var e = document.createElement('div'); e.className = 'sk-toast'; e.textContent = t; document.body.appendChild(e);
        setTimeout(function () { e.classList.add('in'); }, 10); setTimeout(function () { e.classList.remove('in'); setTimeout(function () { e.remove(); }, 300); }, 2200);
    }
    function onKey(e) { if (e.key === 'Escape') closePop(); }
    function enqueue(fn, delay) { Q.push(fn); if (!qrun) { qrun = true; setTimeout(pump, delay || 1500); } }
    function pump() { var fn = Q.shift(); if (!fn) { qrun = false; return; } fn(); }
    function closePop(silent) {
        var o = $('skOv'); if (!o) { if (!silent && qrun) setTimeout(pump, 200); return; }
        o.classList.remove('in'); document.body.classList.remove('sk-open');
        setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 260);
        document.removeEventListener('keydown', onKey);
        if (silent !== true && qrun) setTimeout(pump, 380);
    }
    function confetti(box) {
        var cols = ['#fbbf24', '#f97316', '#ef4444', '#a855f7', '#3b82f6', '#10b981'], h = '';
        for (var i = 0; i < 30; i++) h += '<s style="left:' + Math.round(Math.random() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .6).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.4).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></s>';
        box.innerHTML = h;
    }
    function open(inner, label, cls) {
        closePop(true);
        var o = document.createElement('div'); o.id = 'skOv'; o.className = 'sk-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', label);
        o.innerHTML = '<div class="sk-conf" id="skConf"></div><div class="sk-card ' + (cls || '') + '"><button type="button" class="sk-x" aria-label="Funga">&times;</button>' + inner + '</div>';
        document.body.appendChild(o); document.body.classList.add('sk-open');
        o.querySelector('.sk-x').onclick = function () { closePop(); };
        document.addEventListener('keydown', onKey);
        requestAnimationFrame(function () { o.classList.add('in'); });
        return o;
    }
    function notes(d) {
        var h = '';
        if (d.frozen) h += '<div class="sk-note ice">' + shield(20) + '<span><b>Ngao ' + d.frozen + ' imetumika.</b> Streak yako ililindwa ulipokosa siku.</span></div>';
        if (d.reward && (d.reward.coins || d.reward.freeze)) {
            h += '<div class="sk-rw">' + (d.reward.coins ? '<span class="sk-chip coin"><i>K</i>+' + d.reward.coins + ' Karata</span>' : '') + (d.reward.freeze ? '<span class="sk-chip ice">' + shield(14) + '+' + d.reward.freeze + ' Ngao</span>' : '') + '</div>';
        }
        if (d.repair && !d.repaired) {
            h += '<div class="sk-rep"><b>Rudisha streak ya siku ' + d.repair.lost + '</b><p>Lipa Karata ' + d.repair.cost + ' uendelee ulipoishia, kabla siku haijaisha.</p>'
                + '<button type="button" class="sk-rb" id="skRb">Rudisha streak (Karata ' + d.repair.cost + ')</button><small id="skRm"></small></div>';
        }
        return h;
    }
    function showPop(d) {
        var nb = d.newBadge ? '<div class="sk-nb">' + badgeSvg({ cat: 'streak', target: d.newBadge.days, tier: tierOf(d.newBadge.days), earned: true }, 170) + '<b>' + esc(d.newBadge.name) + '</b>' + '</div>' : '';
        var o = open('<div class="sk-fl">' + flame('sk-bigf', d.count) + '<div class="sk-glow"></div></div>'
            + '<div class="sk-num"><b id="skN">' + Math.max(0, d.count - 1) + '</b><span>siku mfululizo</span></div>'
            + '<h2>' + headline(d) + '</h2><p class="sk-sub">' + subline(d) + '</p>' + nb + notes(d) + week(d, false) + nextBar(d)
            + '<button type="button" class="sk-go">' + (d.newBadge ? 'Sawa, nimeipenda!' : 'Endelea') + '</button>'
            + '<small class="sk-foot">Rekodi yako bora: siku ' + d.best + (d.freezes ? ' · Ngao ' + d.freezes : '') + '</small>', 'Streak yako', d.count >= 30 ? (d.count >= 100 ? 'tv' : 'tb') : '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
        var rb = $('skRb'); if (rb) rb.onclick = repair;
        var n = $('skN'), to = d.count;
        setTimeout(function () { if (n) { n.textContent = to; n.classList.add('pop'); } }, 650);
        if (d.newBadge) { confetti($('skConf')); if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} } }
        else if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
    }
    function repair() {
        var b = $('skRb'), m = $('skRm'); if (!b || b.disabled) return;
        b.disabled = true; b.textContent = 'Inarudisha...';
        api('/api/streak/repair', 'POST').then(function (j) {
            if (j && j.enabled) {
                S = j; if (typeof j.coins === 'number') setCoins(j.coins);
                renderCard(); closePop(true); setTimeout(function () { showPop(S); }, 320);
            } else {
                b.disabled = false; b.textContent = 'Rudisha streak (Karata ' + (S && S.repair ? S.repair.cost : '') + ')';
                if (m) m.textContent = (j && j.error) || 'Imeshindwa. Jaribu tena.';
            }
        }).catch(function () { b.disabled = false; b.textContent = 'Jaribu tena'; if (m) m.textContent = 'Hakuna mtandao.'; });
    }
    function detail(id) {
        var it = allItems().filter(function (x) { return x.id === id; })[0]; if (!it) return;
        var rw = it.reward ? rewardText(it.reward) : '';
        var o = open('<div class="sk-dt">' + badgeSvg(it, 150) + '<em class="tn ' + it.tier + '">' + TNAME[it.tier] + '</em><h2>' + esc(it.name) + '</h2><p class="sk-sub">' + esc(it.desc) + '</p>'
            + (it.earned ? '<div class="sk-ok">' + check() + 'Umeipata!</div>' : '<div class="sk-bar"><i style="width:' + Math.max(4, it.pct || 0) + '%"></i></div><p class="sk-hint">' + progText(it) + ' · imebaki ' + leftText(it) + '</p>')
            + (rw ? '<p class="sk-hint"><span class="sk-gift">Zawadi: ' + rw + '</span></p>' : '')
            + '<button type="button" class="sk-go">Sawa</button></div>', it.name, '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
    }
    function showAchPop(ids) {
        var its = allItems().filter(function (x) { return ids.indexOf(x.id) > -1; }); if (!its.length) return pump();
        var shown = its.slice(0, 6), big = shown.length === 1;
        var o = open('<h2 class="sk-th">Umefungua badge mpya!</h2><p class="sk-sub">' + (big ? esc(its[0].name) : 'Umepata badge ' + its.length + (its.length > 6 ? ' (zinaonyeshwa 6)' : '')) + '</p>'
            + '<div class="sk-new">' + shown.map(function (it) { return '<div class="sk-nw">' + badgeSvg(it, big ? 140 : 84) + '<b>' + esc(it.name) + '</b></div>'; }).join('') + '</div>'
            + '<button type="button" class="sk-go">Safi!</button>', 'Badge mpya', '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
        confetti($('skConf')); if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} }
    }
    function top() {
        var o = open('<h2 class="sk-th">Wanaoongoza</h2><p class="sk-sub">Streak ndefu zaidi zinazoendelea sasa</p><ol class="sk-top" id="skTop"><li class="ld">Inapakia...</li></ol>', 'Wanaoongoza', 'sk-list');
        var show = function (j) {
            var ul = $('skTop'); if (!ul) return;
            var rows = (j && j.top) || [];
            ul.innerHTML = rows.length ? rows.map(function (r) {
                return '<li class="' + (r.me ? 'me' : '') + '"><em class="r' + (r.rank <= 3 ? r.rank : '') + '">' + r.rank + '</em><b>' + esc(r.name) + (r.me ? ' (wewe)' : '') + '</b><span>' + flame('sk-mf', r.days) + r.days + '</span></li>';
            }).join('') : '<li class="ld">Bado hakuna wa kuonyesha. Kuwa wa kwanza!</li>';
        };
        var old = window.kpCache && kpCache('top'); if (old) show(old);
        api('/api/streak/top').then(function (j) { if (window.kpCache) kpCache('top', j); show(j); }).catch(function () { var ul = $('skTop'); if (ul && !old) ul.innerHTML = '<li class="ld">Imeshindwa kupakia.</li>'; });
        return o;
    }
    function share() {
        if (!S) return;
        var t = 'Nina streak ya siku ' + S.count + ' kwenye KarataPro! Ingia kila siku ukusanye badge.', u = location.origin;
        if (navigator.clipboard) { navigator.clipboard.writeText(t + ' ' + u).then(function () { toast('Imenakiliwa. Isambaze kwa marafiki!'); }, function () { toast(t); }); }
        else toast(t);
    }

    /* ---------- Kalenda ya mwezi ---------- */
    function calendar(d) {
        var t = new Date(d.today + 'T00:00:00Z'), y = t.getUTCFullYear(), m = t.getUTCMonth(), has = logMap(d);
        var first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), h = '';
        DAYS.forEach(function (x) { h += '<span class="hd">' + x + '</span>'; });
        for (var i = 0; i < lead; i++) h += '<span></span>';
        for (var k = 1; k <= days; k++) {
            var date = y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + k).slice(-2), diff = Math.round((new Date(date + 'T00:00:00Z') - t) / 86400000), st = statusOf(d, date, diff, has);
            h += '<span class="c ' + st + '">' + (st === 'ice' ? shield(14) : k) + '</span>';
        }
        return '<div class="sk-cal"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="sk-cg">' + h + '</div><p class="sk-key"><i class="d"></i>Umeingia <i class="f"></i>Ngao <i class="t"></i>Leo</p></div>';
    }

    /* ---------- Kadi ya Profile ---------- */
    function renderCard() {
        var el = $('pfStreak'); if (!el) return;
        var hasS = !!(S && S.enabled), hasA = !!(A && A.enabled);
        if (!hasS && !hasA && !M) { el.hidden = true; el.innerHTML = ''; return; }
        el.hidden = false;
        var items = allItems(), earnedAll = items.filter(function (x) { return x.earned; }).length, h = '<div class="sk-pc">';
        if (hasS) {
            var d = S;
            h += '<div class="sk-pc-h"><span class="sk-pc-ic">' + flame('sk-pf', d.count) + '</span><div><b>Siku ' + d.count + ' mfululizo</b><small>Rekodi yako bora: siku ' + d.best + '</small></div><em class="ck" title="Leo umeingia">' + check() + '</em></div>'
                + week(d, true) + nextBar(d)
                + '<div class="sk-st"><div class="ice">' + shield(18) + '<b>' + d.freezes + '/' + d.maxFreezes + '</b><small>Ngao</small></div><div class="gold">' + trophy() + '<b>' + d.best + '</b><small>Rekodi</small></div><div class="vio">' + ico('<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>', 18) + '<b>' + earnedAll + '/' + items.length + '</b><small>Badge</small></div></div>'
                + '<p class="sk-fz">' + shield(14) + (d.freezes ? 'Ngao inakulinda ukikosa siku moja.' : 'Huna ngao. Pata moja kwa kufikisha siku 3.') + '</p>'
                + (d.repair ? '<div class="sk-rep"><b>Streak ya siku ' + d.repair.lost + ' ilikatika leo</b><p>Irudishe kwa Karata ' + d.repair.cost + ' kabla siku haijaisha.</p><button type="button" class="sk-rb" onclick="kpSk.repairCard(this)">Rudisha streak (Karata ' + d.repair.cost + ')</button><small></small></div>' : '');
        }
        h += '<div class="sk-sec"><h3>Mafanikio</h3><span>' + earnedAll + '/' + items.length + '</span></div>';
        if (hasA) {
            var m = A.metrics;
            h += '<div class="sk-money"><div><b>Tsh ' + fmtN(m.spent) + '</b><small>Umetumia jumla</small></div><div><b>' + m.docs + '</b><small>Hati</small></div><div><b>' + m.age + '</b><small>Siku nasi</small></div></div>';
        }
        var tabs = CATS.filter(function (c) { return items.some(function (x) { return x.cat === c[0]; }); });
        if (!tabs.some(function (c) { return c[0] === ACT; }) && tabs.length) ACT = tabs[0][0];
        h += '<div class="sk-tabs">' + tabs.map(function (c) {
            var all = items.filter(function (x) { return x.cat === c[0]; }), n = all.filter(function (x) { return x.earned; }).length;
            return '<button type="button" class="' + (c[0] === ACT ? 'on' : '') + '" onclick="kpSk.tab(\'' + c[0] + '\')">' + c[1] + '<i>' + n + '/' + all.length + '</i></button>';
        }).join('') + '</div>'
            + '<div class="sk-grid">' + items.filter(function (x) { return x.cat === ACT; }).map(achCell).join('') + '</div>';
        h += '<div class="sk-act">' + (hasS ? '<button type="button" onclick="kpSk.cal()">' + cal() + 'Kalenda</button><button type="button" onclick="kpSk.share()">' + shareI() + 'Shiriki</button><button type="button" onclick="kpSk.top()">' + trophy() + 'Wanaoongoza</button>' : '') + '</div>'
            + (hasS && calOpen ? calendar(S) : '') + (hasS ? '<p class="sk-tip">Ingia kila siku usivunje mnyororo. Ukikosa siku moja bila ngao, unaanza upya.</p>' : '') + '</div>';
        el.innerHTML = h; watch();
    }
    window.kpSk = {
        cal: function () { calOpen = !calOpen; renderCard(); },
        tab: function (c) { ACT = c; renderCard(); },
        detail: function (id) { if (/^s\d/.test(id)) setTimeout(function () { detail(id); }, 650); else detail(id); }, share: share, top: top,
        repairCard: function (btn) {
            var m = btn.parentNode.querySelector('small'); btn.disabled = true; btn.textContent = 'Inarudisha...';
            api('/api/streak/repair', 'POST').then(function (j) {
                if (j && j.enabled) { S = j; if (typeof j.coins === 'number') setCoins(j.coins); renderCard(); showPop(S); }
                else { btn.disabled = false; btn.textContent = 'Rudisha streak (Karata ' + (S && S.repair ? S.repair.cost : '') + ')'; if (m) m.textContent = (j && j.error) || 'Imeshindwa.'; }
            }).catch(function () { btn.disabled = false; btn.textContent = 'Jaribu tena'; });
        }
    };

    /* ---------- Mtiririko ---------- */
    function run() {
        var u = me(); if (!u) return;
        busy = true; var id = u.id;
        api('/api/streak/checkin', 'POST').then(function (d) {
            busy = false; doneFor = id; S = d && d.enabled ? d : null;
            if (S && typeof S.coins === 'number') setCoins(S.coins);
            renderCard();
            if (S) {
                var key = 'kp_sk_' + id, seen = ''; try { seen = localStorage.getItem(key) || ''; } catch (e) {}
                if (S.new || seen !== S.today) {
                    try { localStorage.setItem(key, S.today); } catch (e) {}
                    enqueue(function () { showPop(S); }, 1500);
                }
            }
            fetchAch();
            fetchRef();
        }).catch(function () { busy = false; doneFor = null; });
    }
    function fetchAch() {
        return api('/api/achievements').then(function (j) {
            lastAch = Date.now();
            if (!j || !j.enabled) return;
            A = j; renderCard();
            if (j.new && j.new.length) enqueue(function () { showAchPop(j.new); }, 900);
        }).catch(function () {});
    }
    function fetchRef() {
        api('/api/referral').then(function (j) {
            if (!j || typeof j.paid !== 'number') return;
            M = j; renderCard();
        }).catch(function () {});
    }
    function watch() {
        var el = $('pfStreak');
        if (!el || el._w || !('IntersectionObserver' in window)) return;
        el._w = 1;
        io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting && authed() && doneFor !== null && Date.now() - lastAch > 30000) fetchAch(); });
        });
        io.observe(el);
    }
    function tick() {
        if (!authed()) { if (doneFor !== null) { doneFor = null; S = null; A = null; M = null; renderCard(); } return; }
        if (busy) return;
        if (doneFor !== me().id) run();
    }
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && S && S.today !== eatToday()) doneFor = null;   // siku mpya wakati app ilikuwa wazi
    });
    setInterval(tick, 3000); setTimeout(tick, 800);
    window.kpStreakRender = renderCard;
})();

;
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
        el = document.createElement('div'); el.className = 'kw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Karibu KarataPro');
        el.innerHTML = '<div class="kw-card">'
            + '<div class="kw-hero"><img class="kw-logo" src="/icons/icon-192.png" alt="" width="64" height="64"><h2>Karibu KarataPro, ' + first + '! 🎉</h2><p>Akaunti yako iko tayari. Tunafurahi kuwa nawe.</p></div>'
            + '<div class="kw-body">'
            + '<h3>Unaanza hivi, ni rahisi:</h3>'
            + '<ol class="kw-steps">'
            + '<li><b>1</b><span><strong>Nunua Karata</strong>Lipa kwa M-Pesa, Mixx, Halopesa au Airtel.</span></li>'
            + '<li><b>2</b><span><strong>Jaza taarifa</strong>Chagua huduma kisha weka maelezo yako.</span></li>'
            + '<li><b>3</b><span><strong>Pakua PDF</strong>Hati yako iko tayari kwa dakika chache.</span></li>'
            + '</ol>'
            + '<div class="kw-chips"><span>TIN <em>' + esc(cost('tin')) + '</em></span><span>Business License <em>' + esc(cost('bl')) + '</em></span><span>Sticker <em>' + esc(cost('sticker')) + '</em></span><span>NIDA <em>' + esc(cost('nida')) + '</em></span></div>'
            + '<button type="button" class="kw-main" data-a="buy">Nunua Karata ya Kwanza</button>'
            + '<div class="kw-row"><button type="button" class="kw-alt" data-a="go">Anza kutengeneza</button><button type="button" class="kw-alt" data-a="jukwaa">Chat ya Jukwaa</button></div>'
            + '<button type="button" class="kw-later" data-a="close">Baadaye</button>'
            + '</div></div>';
        document.body.appendChild(el);
        confetti(el);
        el.addEventListener('click', function (e) {
            if (e.target === el) { close(); return; }
            var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
            if (a === 'buy') { close(); try { switchView('wallet'); } catch (x) {} }
            else if (a === 'go') { close(); try { if (typeof oeOpenSheet === 'function') oeOpenSheet('create'); } catch (x) {} }
            else if (a === 'jukwaa') { close(); kpJukwaa(); }
            else close();
        });
    };
})();

;
/* Kuchagua aina ya akaunti: ya kawaida kwanza, ya haraka kwa kuelewa hatari zake */
(function () {
    const $ = id => document.getElementById(id);
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const btn = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', run); return b; };
    const sheet = el('div'); sheet.id = 'kpiSheet';
    sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
    document.body.appendChild(sheet);
    let from = '';
    const close = () => sheet.classList.remove('open');
    const row = (ok, text) => { const r = el('li', ok ? 'ok' : 'no'); r.append(el('i', '', ok ? '✓' : '!'), el('span', '', text)); return r; };

    window.kpiOpen = function (kind, origin) {
        from = origin || '';
        sheet.textContent = '';
        const box = el('div', 'kpi-box');
        if (kind === 'guard') {
            sheet.setAttribute('aria-label', 'Linda akaunti yako');
            box.append(el('h3', '', 'Linda akaunti yako kwanza'),
                el('p', '', 'Akaunti hii haina simu wala nenosiri lako mwenyewe. Ukipoteza simu au ukisafisha data, pesa na Karata zako zitapotea na hatutaweza kuzirejesha.'),
                el('p', '', 'Inachukua sekunde 20. Karata na hati zako zote zinabaki.'),
                btn('kpi-main', 'Linda akaunti sasa', () => { close(); kpUpgradeOpen(); }),
                btn('kpi-alt', 'Si sasa', close));
        } else {
            sheet.setAttribute('aria-label', 'Jaribu bila kujisajili');
            const list = el('ul', 'kpi-list');
            list.append(row(true, 'Unaanza ndani ya sekunde 5, bila kujaza chochote.'),
                row(true, 'Ukitaka, unaboresha baadaye na Karata zako zinabaki.'),
                row(false, 'Akaunti inakaa kwenye simu hii tu. Ukipoteza simu au ukisafisha data, unapoteza akaunti na Karata.'),
                row(false, 'Hatuna simu wala barua pepe yako, kwa hiyo nenosiri likipotea hatuwezi kukusaidia.'));
            box.append(el('h3', '', 'Jaribu bila kujisajili'), el('p', '', 'Njia ya haraka, lakini ina mipaka. Soma kabla ya kuendelea:'), list,
                btn('kpi-main', 'Fungua akaunti ya kawaida (inapendekezwa)', () => { close(); goRegister(); }),
                btn('kpi-alt', 'Naelewa, endelea bila kujisajili', () => { close(); goInstant(); }));
        }
        sheet.append(box);
        sheet.classList.add('open');
    };
    function goRegister() { if (typeof kpWelcomeClose === 'function') kpWelcomeClose(); if (typeof openAuthModal === 'function') openAuthModal('register'); }
    function goInstant() {
        if (typeof kpWelcomeClose === 'function') kpWelcomeClose();
        if (typeof closeAuthModal === 'function') closeAuthModal();
        kpInstantStart();
    }
    /* Ukaribisho: "Jaribu bila kujisajili" kwanza inaeleza hatari */
    const go = window.kpWelcomeGo;
    window.kpWelcomeGo = function (a) { if (a === 'instant') { kpiOpen('warn', 'welcome'); return; } go(a); };
    window.kpGuardPay = function () { kpiOpen('guard'); };

    /* Kiungo kwenye fomu ya Jisajili (si wakati wa kuboresha akaunti) */
    const fast = $('authFast');
    const _mode = window.setAuthMode;
    if (fast && typeof _mode === 'function') window.setAuthMode = function (m) {
        _mode.apply(this, arguments);
        fast.style.display = m === 'register' && !(typeof currentUser !== 'undefined' && currentUser) ? 'block' : 'none';
    };
    const _upg = window.kpUpgradeOpen;
    if (_upg) window.kpUpgradeOpen = function () { _upg.apply(this, arguments); if (fast) fast.style.display = 'none'; };

    /* Kadi ya taarifa: huwezi kuendelea kabla ya kunakili au kupakua */
    let saved = false;
    const card = $('kpCard'), ok = card && card.querySelector('.kpc-ok');
    const mark = () => { saved = true; if (ok) { ok.disabled = false; ok.textContent = 'Nimehifadhi, endelea'; } };
    ['kpCopy', 'kpCardPng'].forEach(n => { const f = window[n]; if (f) window[n] = function () { mark(); return f.apply(this, arguments); }; });
    const _close = window.kpCardClose;
    if (card && ok && _close) {
        window.kpCardClose = function () { if (saved) _close.apply(this, arguments); };
        new MutationObserver(() => { if (card.classList.contains('open')) { saved = false; ok.disabled = true; ok.textContent = 'Nakili au pakua kwanza'; } })
            .observe(card, { attributes: true, attributeFilter: ['class'] });
    }

    /* Kikumbusho cha Home kwa akaunti ya haraka */
    const nudge = $('kpLinda');
    const paint = () => { if (nudge) nudge.hidden = !(typeof currentUser !== 'undefined' && currentUser && currentUser.isInstant); };
    const _ui = window.updateUserUI;
    if (typeof _ui === 'function') window.updateUserUI = function () { const r = _ui.apply(this, arguments); paint(); return r; };
    setInterval(paint, 3000); paint();
})();

;
// Vitabu vya maelekezo kwenye Home (havihusu TIN, Leseni wala NIDA). Kitabu kikibonyezwa kinafunguka uwanja mzima.
(function () {
    var box = document.getElementById('nkBooks');
    if (!box) return;

    // Maelezo yanayofanana kwenye huduma zote zenye "Fungua & Pakua"
    function lipa(extra) {
        return ['Fungua na upakue',
            'Ukiridhika na mwonekano, bonyeza "Fungua & Pakua". Kama hujajisajili, app itakuomba ufungue akaunti kwanza. Hapo ndipo Karata zinakatwa na alama ya "Hakiki" inaondoka. Kisha chagua aina ya faili unayotaka: ' + extra + '.'];
    }
    var SHARED_TIPS = ['Kuhakiki ni bure. Rekebisha kila kitu kabla ya kubonyeza "Fungua & Pakua".',
        'Pakua faili zako zote kabla ya kubonyeza "Mpya" au kufunga app. Ukifanya hivyo, itabidi ufungue tena.'];
    var SHARED_QA = [
        ['Nimepakua, faili iko wapi?', 'Angalia folda ya "Downloads" kwenye simu au kompyuta. Kama hulioni, bonyeza "Pakua tena". Kwa picha, unaweza pia kuishikilia kisha uchague "Save image".'],
        ['Karata hazitoshi, nifanyeje?', 'Funga kitabu hiki, bonyeza "Karata" kwenye menyu, kisha nunua kifurushi. Kitabu cha "Kulipia" kinaeleza kila hatua.']];

    var B = [
    { k: 'pay', t: 'Kulipia: kununua Karata', c: '#4635d6',
      intro: 'Karata ndizo unazotumia kufungua na kupakua hati. Hapa utajifunza kuzinunua kwa simu yako, na cha kufanya malipo yakichelewa.',
      need: ['Simu yenye pesa ya kutosha kwenye M-Pesa, Mixx, Airtel Money, HaloPesa au AzamPesa', 'PIN yako ya pesa mtandao', 'Intaneti inayofanya kazi'],
      s: [
        ['Ingia kwenye akaunti', 'Bonyeza "Ingia" kama tayari una akaunti. Kama ni mara ya kwanza, chagua "Jisajili": namba ya simu ni lazima, na nenosiri liwe na herufi 8 au zaidi. Jina na barua pepe unaweza kuacha. Karata unazonunua zinahifadhiwa kwenye akaunti hii.'],
        ['Fungua ukurasa wa Karata', 'Kwenye menyu ya chini bonyeza "Karata". Utaona salio lako la sasa na orodha ya vifurushi.'],
        ['Chagua kifurushi', 'Vifurushi vya Karata vinakupa idadi fulani ya Karata. Vifurushi vya Unlimited vinakuruhusu kutengeneza hati bila kukatwa Karata kwa siku ulizolipia. Bonyeza unachotaka; bei inaonekana hapo hapo.'],
        ['Andika namba itakayolipa', 'Andika namba ya simu yenye pesa, kwa mfano 0754123456. Si lazima iwe namba uliyojisajili nayo. Mtandao unaweza kuuacha "Otomatiki" au ukauchagua mwenyewe.'],
        ['Bonyeza "Lipa Sasa" na uweke PIN', 'Ujumbe wa malipo utatokea kwenye simu uliyoiandika. Hakikisha kiasi ni sahihi, kisha weka PIN mara moja tu.'],
        ['Subiri salio lisasishwe', 'Baki kwenye ukurasa huu. App inasubiri uthibitisho kwa takribani dakika moja, kisha salio linaongezeka lenyewe. Muda ukiisha bila uthibitisho, bonyeza "Hakiki malipo sasa".']],
      tips: ['Ukishaweka PIN, usilipe tena. Malipo yakichelewa, Karata zitaingia zenyewe yakithibitishwa.', 'Hakikisha simu inayolipa iko karibu na imewashwa.'],
      qa: [
        ['Ujumbe wa PIN haukuja', 'Hakikisha namba na mtandao ni sahihi na simu ina mtandao. Kama hukupata ujumbe wowote, unaweza kujaribu tena.'],
        ['Pesa imekatwa lakini Karata sijaziona', 'Usilipe tena. Fungua ukurasa wa Karata, subiri kidogo, kisha bonyeza kuhakiki. Zisipoingia, wasiliana nasi ukiwa na ujumbe wa muamala.'],
        ['Nimesahau nenosiri', 'Fungua Chat nasi (ukiwa hujaingia, chagua kuchati bila kuingia) na uandike namba au jina la akaunti yako. Atakupa nenosiri la muda; ukiingia, weka jipya.']],
      go: 'Nunua Karata' },
    { k: 'sticker', t: 'Sticker', c: '#d9467a',
      intro: 'Tengeneza sticker ya Lipa Namba, Uwakala au Lipa Benki ya kubandika dukani au kwenye biashara yako.',
      need: ['Lipa Namba, namba ya uwakala au namba ya akaunti ya benki', 'Jina la biashara au mmiliki, kama lilivyosajiliwa', 'Karata za kutosha: Sticker inakatwa unapobonyeza "Generate Sticker"'],
      s: [
        ['Chagua aina na mtandao', 'Chagua "Lipa Namba" kwa wateja wanaolipia bidhaa, "Uwakala" kwa namba ya wakala, au "Lipa Benki" kwa akaunti ya benki. Kisha chagua mtandao au benki husika.'],
        ['Jaza taarifa', 'Andika namba (tarakimu tu) na jina la biashara au mmiliki. Mji au wilaya si lazima. Bonyeza "Futa" ukitaka kuanza upya.'],
        ['Hakiki kisha "Generate Sticker"', 'Soma namba tarakimu moja moja na uangalie jina. Kosa moja linaweza kupeleka pesa kwa mtu mwingine. Ukishahakikisha, bonyeza "Generate Sticker"; Karata inakatwa hapa.'],
        ['Pakua', 'Chagua "Download PNG" kwa picha, au "Download PDF" kwa kuchapisha. "Sticker Mpya" inaanza sticker nyingine.']],
      tips: ['Kwenye Sticker, kubonyeza "Hariri" kisha kutengeneza tena kunakata Karata tena. Hakiki vizuri mapema.', 'Kabla ya kubandika, jaribu namba kwa kutuma kiasi kidogo.'],
      qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'cardcopy', t: 'Nakala ya Kadi', c: '#0b7fc4',
      intro: 'Piga picha kadi yako mbele na nyuma, app iinyooshe na kuisafisha, kisha upate nakala iliyopangwa kwenye karatasi ya A4 tayari kuchapisha.',
      need: ['Kadi halisi: Mpiga Kura, NHIF, Leseni, Gari, Kliniki au nyingine', 'Mahali penye mwanga mzuri na meza yenye rangi tofauti na kadi'],
      s: [
        ['Chagua aina ya kadi', 'Bonyeza aina inayolingana na kadi yako. Kama haimo, chagua "Nyingine".'],
        ['Pakia picha ya mbele na ya nyuma', 'Gusa kisanduku cha "MBELE" upige au uchague picha, kisha "NYUMA". Weka kadi juu ya meza, piga ukiwa juu yake moja kwa moja, bila kivuli wala mng\u2019ao. Kama umezibadilisha, bonyeza "Badilishana".'],
        ['Nyoosha kadi', 'Bonyeza "Nyoosha" na uhakikishe alama nne ziko kwenye pembe nne za kadi. Kitufe cha kuzungusha kinageuza picha iliyolala upande.'],
        ['Chagua usafi na mpangilio', '"Rangi Safi" inabakiza rangi, "Mashine Copy" na "Nyeusi Safi" zinatoa nakala kama ya mashine, "Asili" haibadilishi picha. Chagua mpangilio wa A4 (juu na chini, pembeni, nakala 2 au 4). Unaweza kuongeza muhuri wa maandishi kama "NAKALA".'],
        lipa('A4 PDF, A4 PNG au Kadi Tu PNG')],
      tips: SHARED_TIPS.concat(['Unapochapisha, chagua ukubwa halisi (100%) ili kadi isikue wala kupungua.']),
      qa: [['Maandishi hayasomeki', 'Piga picha upya kwenye mwanga mzuri, kisha ongeza kidogo "Ukali" kwenye "Marekebisho ya Mwanga & Ukali".']].concat(SHARED_QA), go: 'Anza sasa' },
    { k: 'wakala', t: 'Bango la Wakala', c: '#7c3aed',
      intro: 'Tengeneza bango moja linaloonyesha mitandao na namba zote unazohudumia, pamoja na jina la duka lako.',
      need: ['Jina la duka, simu, mahali na saa za kazi', 'Namba zako za uwakala au lipa namba za kila mtandao unaotaka kuonyesha'],
      s: [
        ['Chagua mpangilio na rangi', '"Bango Ukutani" ni la kubandika, "Standee Mezani" ni la kusimamisha mezani, "Dirishani" ni pana kwa dirisha. Kisha chagua rangi unayopenda.'],
        ['Jaza taarifa za duka', 'Andika jina la duka, ujumbe wa kuvutia wateja (unaweza kuchagua uliotayari), simu, mahali na saa za kazi.'],
        ['Weka tiki kwenye mitandao', 'Weka tiki kwa kila huduma unayotoa na uandike namba yake na jina. "Simu Pekee", "Benki Pekee", "Zote" na "Ondoa Zote" zinachagua kwa haraka.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Hakiki kila namba kwenye bango kabla ya kuchapisha.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'nauli', t: 'Stika ya Nauli', c: '#dc4c3f',
      intro: 'Stika ya "Lipa Nauli Hapa" kwa Bodaboda, Bajaji, Taxi au Daladala, ili abiria walipe kwa simu.',
      need: ['Lipa Namba yako', 'Namba ya usajili ya chombo', 'Jina na simu ya dereva au biashara'],
      s: [
        ['Chagua chombo', 'Chagua Bodaboda, Bajaji, Taxi/Bolt au Daladala.'],
        ['Chagua mtandao na idadi', 'Chagua mtandao au benki ya Lipa Namba yako. Kisha chagua stika ngapi kwenye karatasi ya A4: 1 kubwa, 2 au 4.'],
        ['Jaza taarifa', 'Andika kichwa cha stika, Lipa Namba, namba ya chombo, aina ya mmiliki (Dereva au Biashara), jina, simu na mji.'],
        ['Hakiki Lipa Namba', 'Linganisha Lipa Namba kwenye mwonekano na ile halisi, tarakimu kwa tarakimu.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Chapisha kwenye karatasi ya sticker na uikate kwenye mistari.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'tozo', t: 'Bango la Tozo', c: '#0d9488',
      intro: 'Bango linaloonyesha tozo za kutoa na kutuma pesa, ili wateja wako waone viwango kwa urahisi.',
      need: ['Viwango vya tozo vya sasa kutoka kwa mtandao au benki husika', 'Jina la duka, simu na mahali'],
      s: [
        ['Chagua mtandao na mkao', 'Chagua mtandao mmoja, au "Zote Pamoja". Chagua karatasi Wima au Ulalo.'],
        ['Jaza taarifa za duka', 'Andika jina la duka, simu, tarehe ya sasisho, mahali na maelezo ya chini.'],
        ['Rekebisha jedwali la tozo', 'Gusa namba yoyote kwenye jedwali uibadilishe. "+ Ongeza Mstari" unaongeza kiwango, alama ya × inaondoa mstari, na "Rudisha Viwango vya Awali" inarudisha jedwali la mwanzo.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Viwango vilivyomo ni vya kuanzia tu. Vilinganishe na vya sasa kabla ya kuchapisha.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'passport', t: 'Passport Size', c: '#4635d6',
      intro: 'Geuza picha ya kawaida kuwa picha ya passport: background inaondolewa, unaweza kuweka suti, na unapata ukubwa wa kutuma mtandaoni au wa kuchapisha.',
      need: ['Picha ya uso iliyo wazi, ukiangalia mbele', 'Mwanga wa kutosha, bila kofia wala miwani ya jua'],
      s: [
        ['Pakia picha ya uso', 'Gusa "Pakia Picha ya Uso". Picha ionyeshe kichwa na mabega, na ukuta nyuma usio na vitu vingi.'],
        ['Ondoa background na chagua suti', 'Background inaondolewa; chagua rangi mpya ya nyuma. "Rudisha Asili" inarudisha picha ya mwanzo. Suti ni hiari.'],
        ['Chagua matumizi na karatasi', 'Chagua unakoipeleka (Passport TZ, Ajira, HESLB, TCU, NACTVET au e-Visa); kila moja ina ukubwa wake. Kwa kuchapisha chagua 4×6" au A4.'],
        ['Kaza uso katikati', 'Fungua "Marekebisho ya Picha & Suti" utumie Zoom na Sogeza mpaka uso ukae katikati. Rekebisha mwangaza na ukubwa wa suti ikihitajika.'],
        lipa('Portal JPEG ya kutuma mtandaoni, au Print Sheet (PDF au PNG) ya kuchapisha')],
      tips: SHARED_TIPS.concat(['Hakikisha masharti ya picha ya mahali unapoipeleka kabla ya kutuma.']),
      qa: [['Kingo za nywele hazikukatwa vizuri', 'Tumia picha yenye ukuta mmoja wa rangi tofauti na nywele, kisha pakia upya.']].concat(SHARED_QA), go: 'Anza sasa' },
    { k: 'sigstamp', t: 'Sahihi & Muhuri', c: '#d97706',
      intro: 'Toa karatasi na vivuli kwenye picha ya sahihi au muhuri, upate picha safi isiyo na background ya kuweka kwenye nyaraka.',
      need: ['Sahihi au muhuri WAKO mwenyewe (au ulioruhusiwa kuutumia)', 'Karatasi nyeupe isiyo na mistari'],
      s: [
        ['Andaa karatasi', 'Saini au gonga muhuri kwenye karatasi nyeupe, kisha piga picha kwenye mwanga mzuri bila kivuli cha simu.'],
        ['Pakia na uikate', 'Gusa "Pakia Sahihi / Muhuri". "Zungusha 90°" inageuza picha, na "Kata pembe tupu" inaondoa nafasi iliyobaki.'],
        ['Safisha', 'Chagua preset au rangi ya wino. Sogeza "Usafi wa Karatasi" mpaka karatasi ipotee bila kufuta wino, na "Uzito wa Wino" kuukoleza.'],
        lipa('Transparent PNG (bila background), PNG yenye nyeupe au PDF')],
      tips: SHARED_TIPS.concat(['Usitumie sahihi wala muhuri wa mtu au taasisi bila ruhusa. Ni kosa kisheria.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'idcard', t: 'Kadi ya Kazi / VICOBA', c: '#0e8f6e',
      intro: 'Tengeneza kitambulisho cha mwanachama au mfanyakazi, chenye upande wa mbele na nyuma, kwa ukubwa wa kadi ya kawaida.',
      need: ['Picha ya mwenye kadi', 'Nembo ya kikundi au taasisi na sahihi', 'Ruhusa ya kikundi au taasisi husika'],
      s: [
        ['Chagua upande', 'Chagua "Mbele & Nyuma", "Mbele Tu" au "Nyuma Tu". Akaunti yako ina muonekano wake wa kadi.'],
        ['Pakia picha, nembo na sahihi', '"Picha" inaondoa background yenyewe. "Nembo" ni alama ya kikundi. "Sahihi" unaweza kupakia. "Ondoa nembo" na "Ondoa sahihi" zinazifuta.'],
        ['Jaza taarifa', 'Andika jina la taasisi, aina ya kadi, jina kamili, cheo, namba ya kadi (au bonyeza "Auto"), tarehe ya mwisho, simu na anuani.'],
        ['Andika masharti ya nyuma', 'Haya yanakaa upande wa nyuma wa kadi, kwa mfano cha kufanya kadi ikipotea.'],
        lipa('A4 PDF, PNG za mbele na nyuma, au karatasi ya A4 yenye kadi 8')],
      tips: SHARED_TIPS.concat(['Chapisha kwa ukubwa halisi (100%) ili kadi ilingane na kadi za kawaida.']), qa: SHARED_QA, go: 'Anza sasa' }
    ];

    var XSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    function list(cls, items) {
        var u = el('ul', cls);
        items.forEach(function (t) { u.appendChild(el('li', '', t)); });
        return u;
    }

    var reader = el('div', 'kb-read');
    reader.setAttribute('role', 'dialog');
    reader.setAttribute('aria-modal', 'true');
    reader.innerHTML = '<div class="kb-top"><button type="button" class="kb-x" aria-label="Rudi">' + XSVG + '</button><b></b><i class="kb-bar"></i></div><div class="kb-scroll"></div><div class="kb-foot"><button type="button" class="kb-go"></button></div>';
    document.body.appendChild(reader);
    var scroll = reader.querySelector('.kb-scroll'), bar = reader.querySelector('.kb-bar'), go = reader.querySelector('.kb-go'), current = null;

    function close() {
        reader.classList.remove('open');
        sessionStorage.removeItem('kp_guide');
        document.body.style.overflow = '';
    }
    reader.querySelector('.kb-x').onclick = close;
    go.onclick = function () {
        var k = current;
        close();
        setTimeout(function () { switchView(k === 'pay' ? 'wallet' : k); }, 150);
    };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && reader.classList.contains('open')) close(); });
    scroll.addEventListener('scroll', function () {
        var max = scroll.scrollHeight - scroll.clientHeight;
        bar.style.width = (max > 0 ? Math.min(100, scroll.scrollTop / max * 100) : 0) + '%';
    });

    function open(b) {
        current = b.k;
        sessionStorage.setItem('kp_guide', b.k);
        reader.style.setProperty('--c', b.c);
        reader.setAttribute('aria-label', b.t);
        reader.querySelector('.kb-top b').textContent = b.t;
        scroll.textContent = '';
        var page = el('div', 'kb-page');
        var head = el('header', 'kb-head');
        head.appendChild(el('h2', '', b.t));
        head.appendChild(el('p', '', b.intro));
        // bei inaonyeshwa kwa walioingia tu, na inasomwa kwenye bei za sasa
        if (b.k !== 'pay' && typeof kpGuest === 'function' && !kpGuest() && typeof kpCoins === 'function') head.appendChild(el('span', 'kb-cost', 'Gharama: ' + kpCoins(b.k)));
        page.appendChild(head);

        var need = el('section', 'kb-card');
        need.appendChild(el('h3', '', 'Andaa kabla ya kuanza'));
        need.appendChild(list('kb-check', b.need));
        page.appendChild(need);

        page.appendChild(el('h3', 'kb-title', 'Hatua kwa hatua'));
        b.s.forEach(function (st, i) {
            var c = el('section', 'kb-card kb-step'), h = el('h4');
            h.appendChild(el('em', '', String(i + 1)));
            h.appendChild(el('span', '', st[0]));
            c.appendChild(h);
            c.appendChild(el('p', '', st[1]));
            if (!(b.k === 'sticker' && i === 3)) { // hatua ya kupakua haina picha
                var img = el('img', 'kb-shot');
                img.loading = 'lazy';
                img.width = 390;
                img.height = 420;
                img.alt = 'Picha ya hatua ' + (i + 1) + ': ' + st[0];
                img.onerror = function () { this.remove(); };
                img.src = '/js/guides/' + b.k + '-' + (i + 1) + '.jpg';
                c.appendChild(img);
            }
            page.appendChild(c);
        });

        var tips = el('section', 'kb-card kb-warn');
        tips.appendChild(el('h3', '', 'Zingatia'));
        tips.appendChild(list('kb-dots', b.tips));
        page.appendChild(tips);

        page.appendChild(el('h3', 'kb-title', 'Maswali ya mara kwa mara'));
        b.qa.forEach(function (q) {
            var d = el('details', 'kb-qa');
            d.appendChild(el('summary', '', q[0]));
            d.appendChild(el('p', '', q[1]));
            page.appendChild(d);
        });

        scroll.appendChild(page);
        go.textContent = b.go;
        bar.style.width = '0';
        reader.classList.add('open');
        document.body.style.overflow = 'hidden';
        scroll.scrollTop = 0;
    }

    B.forEach(function (b) {
        var d = el('details', 'nk-book'), s = el('summary');
        d.style.setProperty('--c', b.c);
        var cover = el('span', 'nk-cover'), ic = document.querySelector('.oe-home .nk-t[onclick*="\'' + b.k + '\'"] svg');
        if (ic) cover.appendChild(ic.cloneNode(true));
        else cover.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/></svg>';
        s.appendChild(cover);
        var tx = el('span', 'nk-tx');
        tx.appendChild(el('b', '', b.t));
        tx.appendChild(el('small', '', 'Hatua ' + b.s.length));
        s.appendChild(tx);
        s.addEventListener('click', function (e) { e.preventDefault(); open(b); });
        d.appendChild(s);
        box.appendChild(d);
    });
    var last = B.filter(function (b) { return b.k === sessionStorage.getItem('kp_guide'); })[0];
    if (last) open(last);
})();

;
/* Jukwaa: ukumbi wa wote. Maandishi huwekwa kwa textContent tu (hakuna HTML ya mtumiaji). */
(function () {
    const tok = () => localStorage.getItem('malimi_auth_token');
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const btn = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
    const P = { like: 'M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3l-1 4h6a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7', love: 'M12 21l-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z', laugh: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M7 14a5 5 0 0 0 10 0zM8 9h1M15 9h1', ask: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h0M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3', users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 21', forum: 'M3 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7l-4 3zM18 9h1a2 2 0 0 1 2 2v10l-4-3h-6a2 2 0 0 1-2-2', help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01', reply: 'M9 17l-5-5 5-5M4 12h11a5 5 0 0 1 5 5v2', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14', eye: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', pin: 'M12 17v5M8 3h8l-1 7 3 3v2H6v-2l3-3z', ban: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M5 5l14 14', flag: 'M4 22V3h12l-1 4 5 0v9H4', bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4', belloff: 'M18 8a6 6 0 0 0-9-5M6 8c0 7-3 9-3 9h14M10 21h4M3 3l18 18', send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z', back: 'M19 12H5M12 19l-7-7 7-7', down: 'M12 5v14M5 12l7 7 7-7' };
    function svg(n) { const t = document.createElement('template'); t.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + P[n] + '"/></svg>'; return t.content.firstChild; }
    document.head.appendChild(el('style', '', '#jkF{position:fixed;right:14px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:80;border:0;border-radius:999px;padding:12px 18px;background:#4635d6;color:#fff;font:700 14px/1.2 inherit;font-family:inherit;display:none;box-shadow:0 10px 22px -8px #4635d6}#jk{--i:#14103a;--m:#77748f;--p:#4635d6;--bg:#f4f3f8;position:fixed;inset:0;z-index:95;background:var(--bg);color:var(--i);display:none;flex-direction:column;font-family:"Plus Jakarta Sans",system-ui,-apple-system,sans-serif}#jk.on{display:flex}#jk *{box-sizing:border-box}#jk button,#jk input,#jk textarea{font-family:inherit}#jk button{border:0;background:none;color:var(--p);font-size:13px;font-weight:700;padding:0;margin:0;cursor:pointer}#jk header,#jk .find,#jk .chips,#jkL,#jk footer{width:100%;padding-left:max(12px,calc((100% - 720px)/2));padding-right:max(12px,calc((100% - 720px)/2))}#jk header{position:static;display:flex;align-items:center;gap:8px;flex:none;background:#fff;padding-top:calc(10px + env(safe-area-inset-top));padding-bottom:10px;border-radius:0 0 22px 22px;box-shadow:0 10px 24px -18px #14103a66;z-index:1}#jk header .ttl{flex:1;min-width:0;margin-left:2px}#jk header .ttl b{display:block;font-size:17px;font-weight:800;line-height:1.2}#jk header .ttl span{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--m);white-space:nowrap}#jk header .ttl span::before{content:"";width:7px;height:7px;border-radius:50%;background:#10b981}#jk header button{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:14px;color:var(--i);background:var(--bg)}#jk header .lock{width:auto;padding:0 12px;color:var(--p)}#jk .av{display:flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;border-radius:12px;color:#fff;font-size:13px;font-weight:800;font-style:normal;align-self:flex-start}#jk .av.grp{width:42px;height:42px;border-radius:15px;align-self:center;background:#e0f2ec;color:#0f766e}#jk .av.grp svg{width:23px;height:23px}#jk .find{display:none;flex:none;height:44px;margin:10px auto 0;width:calc(100% - 24px);max-width:720px;border:0;border-radius:16px;background:#fff;padding:0 16px;font-size:16px;color:var(--i);outline:none}#jk .find.on{display:block}#jk .chips{display:flex;gap:8px;flex:none;overflow-x:auto;padding-top:10px;padding-bottom:2px;scrollbar-width:none}#jk .chips button{white-space:nowrap;background:#fff;border-radius:999px;padding:9px 14px;font-size:12px}.jkp{display:none;flex:none;margin:8px 12px 0;padding:9px 14px;background:#fff7e6;border-radius:14px;font-size:12px;cursor:pointer}.jkp b{display:block;color:#b45309}.jkp span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#jkL{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:3px;padding-top:10px;padding-bottom:16px}.jkw{display:flex;align-items:flex-end;gap:8px;max-width:86%;align-self:flex-start;flex-shrink:0;touch-action:pan-y;transition:transform .15s}.jkw.first{margin-top:10px}.jkw.me{align-self:flex-end}.jkm{min-width:84px;max-width:100%;padding:9px 13px 7px;border-radius:18px;background:#fff;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere;box-shadow:0 6px 14px -12px #14103a80;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.jkw.first .jkm{border-top-left-radius:6px}.jkw.me .jkm{background:var(--p);color:#fff}.jkw.me.first .jkm{border-top-left-radius:18px;border-top-right-radius:6px}.jkw:not(.me) .jkm.adm{background:#eaf6f2;border:1px solid #bfe3d6}.jkm.hid{opacity:.5}.jkm strong{display:block;font-size:12px;font-weight:800;margin-bottom:1px}.jkm div{white-space:pre-wrap}.jkm time{display:block;text-align:right;font-size:10px;opacity:.55;margin-top:2px}.jkm small{display:block;margin:3px 0 6px;padding:6px 10px;border-left:3px solid var(--p);border-radius:10px;background:#14103a0b;font-size:12px}.jkm .at{color:var(--p)}.jkm a{color:#1d4ed8;text-decoration:underline;overflow-wrap:anywhere}.jkw.me .jkm a{color:#fff}.jkm img.pic{display:block;width:240px;max-width:100%;min-height:80px;max-height:320px;object-fit:cover;border-radius:12px;margin:3px 0 5px}#jkS img.full{width:auto!important;max-width:96%;max-height:90%;margin:auto}#jk .picB{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:16px;background:var(--bg)}#jk .shot{display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:13px}#jk .shot:empty{display:none}#jk .shot img{width:52px;height:52px;object-fit:cover;border-radius:12px}#jk .shot span{flex:1}.jkw.me .jkm strong,.jkw.me .jkm .at{color:#fff!important}.jkw.me .jkm small{background:#ffffff26;border-color:#fff}.jkw.flash .jkm{outline:3px solid #f5b301}.jkm .rc{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;white-space:normal}#jk .rc button{display:flex;align-items:center;gap:4px;background:#f0eefc;border-radius:999px;padding:3px 9px;font-size:12px}#jk .rc svg{width:14px;height:14px}#jk .rc .on{background:#cfc4ff}.jkd{align-self:center;flex:none;margin:12px 0 2px;padding:4px 14px;border-radius:999px;background:#fff;color:var(--m);font-size:11px;font-weight:700}#jk button.jkd{color:var(--p);padding:7px 14px}#jk .jkd.new{align-self:stretch;text-align:center;background:#e4defd;color:var(--p)}.jke{margin:auto;width:100%;max-width:360px;flex-shrink:0;text-align:center;color:var(--m);font-size:13px}.jke .hi{background:#fff;border-radius:24px;padding:22px 18px;box-shadow:0 18px 34px -26px #14103a80}.jke .av.grp{margin:0 auto 10px;width:60px!important;height:60px!important;border-radius:21px!important}.jke b{display:block;color:var(--i);font-size:16px;margin-bottom:4px}#jk .jke button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:8px;padding:13px 16px;border-radius:16px;background:#fff;color:var(--i);font-size:13px;text-align:left}#jk .jke button::after{content:"›";font-size:20px;color:var(--p);line-height:1}#jk footer{position:relative;flex:none;background:#fff;padding-top:10px;padding-bottom:calc(10px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;box-shadow:0 -10px 24px -18px #14103a66;margin:0}#jk footer .inf{order:1;font-size:10.5px;color:var(--m);text-align:center;margin-top:6px}#jk footer{display:flex;flex-direction:column}#jk footer .inf:empty{display:none}#jk footer .emo{order:2}#jk .ann{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--m);margin-bottom:8px}#jk .ann input{width:18px;height:18px;margin:0;accent-color:var(--p)}#jkR{font-size:13px;color:var(--p)}#jkR:not(:empty){display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;padding:8px 12px;border-left:3px solid var(--p);border-radius:10px;background:#f0eefc}#jkR span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#jk .row{display:flex;align-items:flex-end;gap:8px}#jk #jkT{flex:1;min-width:0;width:auto;height:46px;max-height:120px;margin:0;resize:none;border:1px solid transparent;border-radius:18px;padding:12px 15px;font-size:16px;line-height:20px;background:var(--bg);color:var(--i);outline:none}#jk #jkT:focus{border-color:var(--p);background:#fff}#jk .emoB,#jk .go{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:16px}#jk .emoB{font-size:22px;background:var(--bg)}#jk .go{background:var(--p);color:#fff}#jk .go:disabled,#jk #jkT:disabled{opacity:.45}#jk .emo{display:none;flex-wrap:wrap;padding-top:6px}#jk .emo.on{display:flex}#jk .emo button{font-size:24px;width:12.5%;height:40px}#jk .down{display:none;position:absolute;right:16px;top:-52px;width:40px;height:40px;border-radius:14px;background:#fff;box-shadow:0 8px 18px -6px #0004}#jk .down em{position:absolute;top:-6px;right:-4px;min-width:16px;border-radius:9px;background:#c01c28;color:#fff;font:700 10px/16px sans-serif}#jk .down em:empty{display:none}#jkS{display:none;position:absolute;inset:0;z-index:2;align-items:flex-end;justify-content:center;background:#14103a80}#jkS.on{display:flex}#jkS>div{width:100%;max-width:720px;max-height:85%;overflow:auto;background:#fff;border-radius:24px 24px 0 0;padding:10px 12px calc(14px + env(safe-area-inset-bottom))}#jk #jkS button{display:flex;align-items:center;gap:14px;width:100%;text-align:left;font-size:15px;color:var(--i);padding:13px 12px}#jk #jkS button.red{color:#c01c28}#jk #jkS .rx{display:flex;justify-content:space-around;padding-bottom:8px;border-bottom:1px solid #eee}#jk #jkS .rx button{width:52px;justify-content:center;border-radius:16px}#jk #jkS .rx .on{background:#e4defd}#jk .faq{max-height:75%}#jk .faq details{padding:12px;border-bottom:1px solid #eee;font-size:14px}#jk .faq summary{font-weight:700;margin-bottom:6px}#jk #jkS .faq button{display:inline-block;width:auto;color:var(--p);padding:8px 12px}#jkTop{position:relative}#jkTop em{position:absolute;top:-4px;right:-4px;min-width:16px;border-radius:9px;background:#c01c28;color:#fff;font:700 10px/16px sans-serif;font-style:normal}#jkTop em:empty{display:none}@media(max-width:400px){.icon-btn.bell-btn{width:38px!important;height:38px!important;min-width:38px!important}}'));
    let data = null, reply = null, timer = null, last = '';
    // Ratiba ya Jukwaa (saa za Tanzania). Lazima ilingane na CM_DAYS / CM_FROM / CM_TO kwenye app.py
    const inHours = () => { const d = new Date(Date.now() + 3 * 36e5); return [1, 3, 5].includes(d.getUTCDay()) && d.getUTCHours() >= 17 && d.getUTCHours() < 22; };
    const quiet = () => !inHours() && !(data && data.open) && !document.body.classList.contains('is-admin');
    let loadedAt = 0, unreadAt = 0;
    let take = 60, pending = null, newFrom = 0, readTo = 0;
    const box = el('div'); box.id = 'jk';
    const head = el('header'), list = el('div'), foot = el('footer'), info = el('div'), input = el('textarea'), rbar = el('div');
    list.id = 'jkL'; input.id = 'jkT'; rbar.id = 'jkR'; input.maxLength = 500; input.rows = 1; input.placeholder = 'Andika ujumbe…';
    input.oninput = () => { input.style.height = '46px'; input.style.height = Math.min(input.scrollHeight + 2, 120) + 'px'; localStorage.setItem('kp_jk_draft', input.value); };
    input.value = localStorage.getItem('kp_jk_draft') || '';
    const openB = btn('', () => act(data.open ? 'close' : 'open')), bell = btn('', () => act('notify', 0, { on: !data.notify }));
    const grp = el('i', 'av grp'); grp.append(svg('forum'));
    const back = btn('', () => show(false)); back.setAttribute('aria-label', 'Rudi'); back.append(svg('back'));
    const ttl = el('div'), state = el('span'); ttl.className = 'ttl'; ttl.append(el('b', '', 'Jukwaa'), state);
    openB.className = 'lock';
    const find = el('input', 'find'); find.type = 'search'; find.placeholder = 'Tafuta kwenye ujumbe…'; find.oninput = () => data && draw();
    const findB = btn('', () => { find.classList.toggle('on'); find.value = ''; if (data) draw(); if (find.classList.contains('on')) find.focus(); }); findB.append(svg('search')); findB.setAttribute('aria-label', 'Tafuta');
    if (document.body.classList.contains('is-admin')) grp.style.display = 'none';
    const admB = btn('', () => { show(false); setTimeout(openContactModal, 150); }, 'kp-adm'); admB.append(svg('help')); admB.setAttribute('aria-label', 'Msaada'); admB.title = 'Msaada';
    head.append(back, grp, ttl, openB, findB, bell, admB);
    const pinBar = el('div', 'jkp'); pinBar.onclick = () => data.pinned[0] && jump(data.pinned[0].id);
    function jump(id) { const n = list.querySelector('[data-id="' + id + '"]'); if (!n) return; n.scrollIntoView({ block: 'center' }); n.classList.add('flash'); setTimeout(() => n.classList.remove('flash'), 1500); }
    const down = btn('', () => { list.scrollTop = list.scrollHeight; }, 'down');
    down.append(svg('down'));
    const fresh = el('em'); down.append(fresh);
    function count(atEnd) {
        const ms = data ? data.messages : [];
        if (atEnd && ms.length) readTo = ms[ms.length - 1].id;
        fresh.textContent = ms.filter(m => m.id > readTo && m.user_id !== data.me).length || '';
    }
    list.onscroll = () => { const gap = list.scrollHeight - list.scrollTop - list.clientHeight; down.style.display = gap > 200 ? 'block' : 'none'; if (gap < 80 && data) count(true); };
    const annW = el('label', 'ann'), ann = el('input'); ann.type = 'checkbox'; annW.append(ann, 'Tuma kama tangazo kwa wote');
    const sendB = btn('', send, 'go'); sendB.setAttribute('aria-label', 'Tuma'); sendB.append(svg('send'));
    const row = el('div', 'row'); const emo = el('div', 'emo');
    ['😀', '😂', '😊', '😍', '🙏', '👍', '👏', '🔥', '❤️', '🎉', '😢', '😮', '🤝', '💯', '✅', '❓'].forEach(x => emo.append(btn(x, () => { if (!input.disabled) type(x); })));
    const emoB = btn('😊', () => emo.classList.toggle('on'), 'emoB'); emoB.setAttribute('aria-label', 'Emoji');
    // Kutuma picha: admin tu. Picha inabanwa kwenye simu kabla ya kutumwa.
    let shot = null;
    const pickBar = el('div', 'shot'), file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    function setShot(u) {
        shot = u; pickBar.replaceChildren();
        if (!u) return;
        const im = el('img'); im.src = u; im.alt = 'Picha uliyochagua';
        pickBar.append(im, el('span', '', 'Picha iko tayari kutumwa'), btn('Ondoa', () => setShot(null)));
    }
    file.onchange = () => {
        const f = file.files[0]; file.value = ''; if (!f) return;
        const url = URL.createObjectURL(f), im = new Image();
        im.onload = () => {
            const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
            const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
            let q = .82, out = c.toDataURL('image/jpeg', q);
            while (out.length > 1000000 && q > .4) out = c.toDataURL('image/jpeg', q -= .14);
            URL.revokeObjectURL(url); setShot(out);
        };
        im.onerror = () => { URL.revokeObjectURL(url); info.textContent = 'Picha hiyo haisomeki.'; };
        im.src = url;
    };
    const picB = btn('', () => file.click(), 'picB'); picB.append(svg('image')); picB.setAttribute('aria-label', 'Tuma picha'); picB.style.display = 'none';
    row.append(emoB, picB, input, sendB, file);
    info.className = 'inf';
    foot.append(info, annW, rbar, pickBar, row, emo);
    foot.prepend(down);
    const chips = el('div', 'chips');
    const slowB = btn('', () => act('slow', 0, { seconds: [0, 30, 60, 300][([0, 30, 60, 300].indexOf(data.slow) + 1) % 4] }));
    chips.append(btn('Maswali ya mara kwa mara', faq), slowB);
    function faq() {
        if (!data) return;
        const p = el('div', 'faq'); p.onclick = e => e.stopPropagation();
        p.append(btn('Funga', () => sheet.classList.remove('on')));
        if (!data.faq.length) p.append(el('p', '', 'Bado hakuna maswali yaliyowekwa.'));
        data.faq.forEach(f => { const d = el('details'); d.append(el('summary', '', f.q), body({ is_admin: true, body: f.a })); if (data.admin) d.append(btn('Ondoa', async () => { await act('faqdel', f.id); faq(); })); p.append(d); });
        sheet.replaceChildren(p); sheet.classList.add('on');
    }
    box.append(head, find, chips, pinBar, list, foot);
    const fab = btn('Jukwaa', () => show(true)); fab.id = 'jkF';
    document.body.append(box, fab);

    async function api(path, body) {
        const r = await fetch('/api/community' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: Object.assign({ Authorization: 'Bearer ' + tok() }, body ? { 'Content-Type': 'application/json' } : {}), body: body && JSON.stringify(body) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Imeshindikana. Jaribu tena.');
        return d;
    }
    async function load() {
        loadedAt = Date.now();
        try {
            if (!data) { const old = window.kpCache && kpCache('jamii'); if (old) { data = old; draw(); } }
            const d = await api('?n=' + take); if (!Array.isArray(d.messages)) return;
            if (window.kpCache) kpCache('jamii', d);
            const sig = JSON.stringify(d); if (sig === last) return; last = sig; data = d; draw();
        } catch (e) { info.textContent = e.message; }
    }
    async function act(action, id, extra) {
        try { await api('/action', Object.assign({ action, id }, extra)); await load(); } catch (e) { info.textContent = e.message; }
    }
    // Link na picha zinafanya kazi kwenye ujumbe wa admin tu
    const PIC = /\s*\[\[picha:([0-9a-f]{16})\]\]/, LINK = /((?:(?:https?|whatsapp|tg):\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)\]']|tel:\+?\d+|[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}|(?:[a-z0-9-]+\.)+(?:com|net|org|info|tz|ke|ug|africa|me|ly|gl|io|app|link|co|be|site|online|shop|xyz)\b(?:[\/?#](?:[^\s<>"]*[^\s<>".,;:!?)\]'])?)?)/i;
    const href = s => /^(https?|whatsapp|tg|tel):/i.test(s) ? s : /^[^\/?#:]+@/.test(s) ? 'mailto:' + s : 'https://' + s;
    const plain = t => String(t || '').replace(PIC, '');
    const pics = {};
    function words(p, t) { t.split(/(@[\p{L}\p{N}_]+)/u).forEach((s, i) => p.append(i % 2 ? el('b', 'at', s) : s)); }
    function picture(id) {
        const im = el('img', 'pic'); im.alt = 'Picha';
        const put = u => { const end = list.scrollHeight - list.scrollTop - list.clientHeight < 80; im.onload = () => { if (end) list.scrollTop = list.scrollHeight; }; im.src = u; im.onclick = e => { e.stopPropagation(); const v = el('img', 'full'); v.src = u; v.alt = 'Picha'; sheet.replaceChildren(v); sheet.classList.add('on'); }; };
        if (pics[id]) put(pics[id]);
        else fetch('/api/community/image/' + id, { headers: { Authorization: 'Bearer ' + tok() }, credentials: 'include' })
            .then(r => { if (!r.ok) throw new Error('img'); return r.blob(); })
            .then(b => put(pics[id] = URL.createObjectURL(b))).catch(() => { im.alt = 'Picha haipatikani'; });
        return im;
    }
    function body(m) {
        const p = el('div');
        if (!m.is_admin) { words(p, m.body); return p; }
        const pic = m.body.match(PIC);
        if (pic) p.append(picture(pic[1]));
        plain(m.body).split(LINK).forEach((s, i) => {
            if (!(i % 2)) return words(p, s);
            const a = el('a', '', s); a.href = href(s); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.onclick = e => e.stopPropagation(); p.append(a);
        });
        return p;
    }
    const hue = m => ['#c2410c', '#0f766e', '#be185d', '#1d4ed8', '#7c3aed', '#15803d'][m.user_id % 6];
    const time = m => new Date(m.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const day = m => { const d = new Date(m.created_at).toDateString(); return d === new Date().toDateString() ? 'Leo' : d === new Date(Date.now() - 864e5).toDateString() ? 'Jana' : new Date(m.created_at).toLocaleDateString('en-GB'); };
    let editing = null;
    const gone = () => JSON.parse(localStorage.getItem('kp_jk_gone') || '[]');
    const sheet = el('div'); sheet.id = 'jkS'; sheet.onclick = () => sheet.classList.remove('on'); box.append(sheet);
    function menu(m) {
        const p = el('div'), add = (ic, t, fn, cls) => { const b = btn('', fn, cls); b.append(svg(ic), t); p.append(b); };
        const mine = m.user_id === data.me;
        const rx = el('div', 'rx');
        ['like', 'love', 'laugh', 'ask'].forEach(k => { const b = btn('', () => act('react', m.id, { kind: k }), data.mine[m.id] === k ? 'on' : ''); b.append(svg(k)); b.setAttribute('aria-label', k); rx.append(b); });
        p.append(rx);
        if (data.admin && m.reply_to) add('ask', 'Weka kwenye maswali ya mara kwa mara', () => act('faqadd', m.id));
        add('reply', 'Jibu', () => startReply(m));
        if (!mine) add('users', 'Mtaje', () => type('@' + m.name.replace(/\s+/g, '') + ' '));
        add('copy', 'Nakili', () => navigator.clipboard && navigator.clipboard.writeText(plain(m.body)));
        if (mine) add('edit', 'Hariri', () => { clearReply(); editing = m; rbar.replaceChildren(el('span', '', 'Unahariri ujumbe'), btn('Ghairi', () => { clearReply(); input.value = ''; })); input.value = plain(m.body); input.focus(); });
        add('eye', 'Futa kwangu tu', () => { localStorage.setItem('kp_jk_gone', JSON.stringify(gone().concat(m.id).slice(-500))); draw(); });
        if (mine || data.admin) add('trash', 'Futa kwa wote', () => { if (window.confirm('Ufute ujumbe huu kwa watu wote?')) act('delete', m.id); }, 'red');
        if (data.admin) {
            add('pin', m.pinned ? 'Ondoa pin' : 'Bandika', () => act('pin', m.id));
            add('eye', m.hidden ? 'Onyesha kwa wote' : 'Ficha', () => act('hide', m.id));
            if (!m.is_admin) add('ban', 'Zuia / Ruhusu mtu huyu', () => act('block', m.id), 'red');
        } else if (!m.is_admin && !mine) add('flag', 'Ripoti', () => { act('report', m.id); info.textContent = 'Asante, ripoti imepokelewa.'; }, 'red');
        sheet.replaceChildren(p); sheet.classList.add('on');
    }
    function startReply(m) {
        clearReply(); reply = m;
        rbar.replaceChildren(el('span', '', m.name + ': ' + (plain(m.body).slice(0, 60) || 'Picha')), btn('Ghairi', clearReply)); input.focus();
    }
    function type(t) { input.setRangeText(t, input.selectionStart, input.selectionEnd, 'end'); input.oninput(); input.focus(); }
    // Telezesha ujumbe kulia ili kujibu
    function swipe(node, m) {
        let x = 0, y = 0, dx = 0;
        const end = () => { node.style.transform = ''; if (dx > 60) startReply(m); dx = 0; };
        node.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; dx = 0; }, { passive: true });
        node.addEventListener('touchmove', e => { const mx = e.touches[0].clientX - x; dx = mx > Math.abs(e.touches[0].clientY - y) * 1.5 ? Math.min(mx, 80) : 0; node.style.transform = dx ? 'translateX(' + dx + 'px)' : ''; }, { passive: true });
        node.addEventListener('touchend', end); node.addEventListener('touchcancel', () => { dx = 0; end(); });
    }
    // Bonyeza na ushikilie (long press), au right-click kwenye kompyuta
    function hold(node, m) {
        let t; const stop = () => clearTimeout(t);
        node.addEventListener('touchstart', () => { stop(); t = setTimeout(() => menu(m), 450); }, { passive: true });
        ['touchend', 'touchmove', 'touchcancel'].forEach(n => node.addEventListener(n, stop, { passive: true }));
        node.oncontextmenu = e => { e.preventDefault(); stop(); menu(m); };
    }
    function card(m, prev) {
        const mine = m.user_id === data.me, first = !prev || prev.user_id !== m.user_id || day(prev) !== day(m);
        const w = el('div', 'jkw' + (mine ? ' me' : '') + (first ? ' first' : ''));
        if (!mine) { const av = el('i', 'av', first ? m.name.charAt(0).toUpperCase() : ''); if (first) av.style.background = hue(m); w.append(av); }
        const c = el('div', 'jkm' + (m.is_admin ? ' adm' : '') + (m.hidden ? ' hid' : ''));
        if (first && (!mine || m.is_admin)) { const n = el('strong', '', m.name + ''); if (m.is_admin) n.insertAdjacentHTML('beforeend', '<svg width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="Imethibitishwa" style="vertical-align:-3px;margin-left:4px;flex:0 0 auto"><path fill="#0a5c99" transform="translate(0 1.5)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#1d9bf0" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#63c3ff" transform="translate(12 11.4) scale(.8) translate(-12 -12)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l3 3 5.6-6"/></svg>'); n.style.color = hue(m); c.append(n); }
        const tier = data.badges && data.badges[m.user_id]; if (tier && first && !mine) c.querySelector('strong').append(window.kpBadge(tier, 18));
        if (m.reply_to) { const q = el('small'); q.append(el('b', '', m.reply_name), el('br'), m.reply_text); q.onclick = () => jump(m.reply_to); c.append(q); }
        c.append(body(m), el('time', '', (m.pinned ? 'Imebandikwa · ' : '') + (m.edited ? 'imehaririwa · ' : '') + (m.wait ? '🕓 ' : '') + time(m)));
        const got = data.reactions && data.reactions[m.id];
        if (got) { const line = el('div', 'rc'); Object.keys(got).forEach(k => { const b = btn('', e => { e.stopPropagation(); act('react', m.id, { kind: k }); }, data.mine[m.id] === k ? 'on' : ''); b.append(svg(k), String(got[k])); line.append(b); }); c.append(line); }
        if (!m.wait) { hold(c, m); swipe(w, m); } w.dataset.id = m.id;
        w.append(c); return w;
    }
    // Ukumbi mtupu: kadi ya karibu na maswali ya kuanzia (kubonyeza kunaandika swali, mtumiaji ndiye anatuma)
    function welcome(searching) {
        const w = el('div', 'jke');
        if (searching) { w.textContent = 'Hakuna ujumbe uliopatikana.'; return w; }
        const hi = el('div', 'hi'), ic = el('i', 'av grp'); ic.append(svg('forum'));
        hi.append(ic, el('b', '', 'Karibu Jukwaani'), 'Uliza swali, saidia wenzako na upate taarifa mpya.');
        w.append(hi);
        if (data.open || data.admin) ['Ninawezaje kununua Karata?', 'Nimelipa lakini Karata hazijaingia', 'Ninawezaje kutengeneza sticker?'].forEach(t => w.append(btn(t, () => { input.value = t; input.oninput(); input.focus(); })));
        return w;
    }
    function draw() {
        const bottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
        const items = [];
        const pin = data.pinned[0];
        pinBar.style.display = pin ? 'block' : 'none';
        if (pin) pinBar.replaceChildren(el('b', '', 'Ujumbe uliobandikwa'), el('span', '', plain(pin.body) || 'Picha'));
        const hid = gone(), q = find.value.trim().toLowerCase(), msgs = data.messages.filter(m => !hid.includes(m.id) && (!q || (m.name + ' ' + plain(m.body)).toLowerCase().includes(q)));
        if (data.messages.length) localStorage.setItem('kp_jk_seen', data.messages[data.messages.length - 1].id);
        if (data.messages.length >= take && take < 300 && !q) items.push(btn('Onyesha ujumbe wa zamani', async () => { const h = list.scrollHeight; take += 60; await load(); list.scrollTop += list.scrollHeight - h; }, 'jkd'));
        let marked = false;
        (pending ? msgs.concat(pending) : msgs).forEach((m, i, all) => {
            const prev = all[i - 1];
            if (!prev || day(prev) !== day(m)) items.push(el('div', 'jkd', day(m)));
            if (!marked && newFrom && m.id > newFrom && m.user_id !== data.me) { marked = true; items.push(el('div', 'jkd new', 'Ujumbe mpya')); }
            items.push(card(m, prev));
        });
        list.replaceChildren(...items);
        if (!msgs.length && !pending) list.append(welcome(q));
        if (bottom) list.scrollTop = list.scrollHeight;
        count(bottom);
        const shut = !data.open && !data.admin;
        input.disabled = sendB.disabled = shut;
        info.textContent = shut ? 'Ukumbi umefungwa. Unafunguliwa J3, J5 na Ijumaa, saa 11 jioni hadi saa 4 usiku.' : 'Kuwa na heshima. Usiweke namba, NIDA, PIN wala nenosiri.';
        openB.textContent = data.open ? 'Funga' : 'Fungua';
        state.textContent = data.open ? 'Uko wazi' : 'Umefungwa';
        openB.style.display = annW.style.display = data.admin ? '' : 'none';
        picB.style.display = data.admin ? '' : 'none';
        slowB.style.display = data.admin ? '' : 'none';
        slowB.textContent = 'Slow mode: ' + (data.slow ? data.slow + 's' : 'imezimwa');
        if (!data.admin && data.slow && !shut) info.textContent = 'Slow mode: ujumbe mmoja kila sekunde ' + data.slow + '.';
        bell.replaceChildren(svg(data.notify ? 'bell' : 'belloff'));
    }
    function clearReply() { reply = editing = null; rbar.replaceChildren(); }
    async function send() {
        const text = input.value.trim(); if ((!text && !shot && !(editing && PIC.test(editing.body))) || sendB.disabled) return;
        const target = reply, edit = editing, all = ann.checked, photo = edit ? null : shot;
        if (photo) setShot(null);
        sendB.disabled = true;
        input.value = ''; input.oninput(); ann.checked = false; clearReply();
        if (!edit && data) {
            pending = { id: 0, wait: true, user_id: data.me, name: '', is_admin: data.admin, body: text || 'Picha inatumwa…', created_at: Date.now(), reply_to: target && target.id, reply_name: target && target.name, reply_text: target && (plain(target.body).slice(0, 80) || 'Picha') };
            draw(); list.scrollTop = list.scrollHeight;
        }
        try {
            if (edit) await api('/action', { action: 'edit', id: edit.id, body: text });
            else await api('', { body: text, replyTo: target && target.id, announce: all, image: photo || undefined });
            pending = null; last = ''; await load(); list.scrollTop = list.scrollHeight;
        } catch (e) {
            pending = null; if (data) draw();
            input.value = text; input.oninput(); ann.checked = all; if (photo) setShot(photo);
            if (target) startReply(target);
            if (edit) { editing = edit; rbar.replaceChildren(el('span', '', 'Unahariri ujumbe'), btn('Ghairi', () => { clearReply(); input.value = ''; })); }
            info.textContent = e.message;
        }
        sendB.disabled = !!(data && !data.open && !data.admin);
    }
    function view(on) {
        box.classList.toggle('on', on); sheet.classList.remove('on'); clearInterval(timer);
        if (on) sessionStorage.setItem('kp_jk_on', '1'); else sessionStorage.removeItem('kp_jk_on');
        emo.classList.remove('on');
        if (on) { last = ''; take = 60; newFrom = readTo = Number(localStorage.getItem('kp_jk_seen')) || 0; load().then(() => { if (data) { last = ''; draw(); } const n = list.querySelector('.new'); if (n) n.scrollIntoView({ block: 'start' }); else list.scrollTop = list.scrollHeight; }); timer = setInterval(() => { if (!document.hidden && !(quiet() && Date.now() - loadedAt < 3e5)) load(); }, 7000); }
    }
    // Kitufe cha "back" cha simu kinafunga Jukwaa badala ya kutoka kwenye app
    function show(on) {
        if (on === box.classList.contains('on')) return;
        if (on) { history.pushState({ jk: 1 }, ''); view(true); } else history.back();
    }
    window.addEventListener('popstate', e => { if (box.classList.contains('on')) { e.stopImmediatePropagation(); view(false); } }, true);
    window.kpJukwaa = () => { if (tok()) show(true); else openAuthModal('login'); };
    const topB = btn('', () => show(true), 'icon-btn bell-btn'); topB.id = 'jkTop'; topB.setAttribute('aria-label', 'Jukwaa');
    const chatTop = document.getElementById('chatTopBtn');
    topB.append(svg('forum'));
    const badge = el('em'); topB.append(badge);
    async function unread() {
        if (!tok() || document.hidden || box.classList.contains('on')) { badge.textContent = ''; return; }
        if (quiet() && Date.now() - unreadAt < 6e5) return;
        unreadAt = Date.now();
        try { const d = await api('?after=' + (Number(localStorage.getItem('kp_jk_seen')) || 0)); badge.textContent = d.unread > 9 ? '9+' : (d.unread || ''); } catch (e) { /* kimya */ }
    }
    setTimeout(unread, 2000); setInterval(unread, 60000);
    if (chatTop) { chatTop.before(topB); chatTop.parentNode.style.gap = '6px'; }
    setInterval(() => {
        topB.style.display = tok() ? '' : 'none';
        fab.style.display = tok() && document.body.classList.contains('is-admin') ? 'block' : 'none';
    }, 700);
    // Fungua tena baada ya reload, au ukitoka kwenye arifa (?jukwaa=1)
    const link = /[?&]jukwaa=1/.test(location.search);
    if (link) history.replaceState(history.state, '', location.pathname);
    if ((link || sessionStorage.getItem('kp_jk_on')) && tok()) show(true);
})();

;
/* Alika rafiki na badge */
window.kpBadgeSrc = function (level, cat) { return '/assets/badges/' + level + '-' + cat + '.webp?v=1'; };
(function () {
    const NAMES = ['', 'Shaba', 'Fedha', 'Dhahabu', 'Almasi'], NEED = [0, 5, 10, 25, 50];
    window.kpBadge = function (t, size) {
        const s = document.createElement('span'); s.className = 'kpb'; s.title = NAMES[t];
        const m = document.createElement('img'); m.src = window.kpBadgeSrc(t, 'mwaliko'); m.width = m.height = Math.round(size * 1.25); m.alt = NAMES[t];
        s.append(m); return s;
    };
    const tok = () => localStorage.getItem('malimi_auth_token');
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
    const btn = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
    document.head.appendChild(el('style', '', '.kpb{display:inline-block;vertical-align:middle;margin-left:4px}.kpb .sp{animation:kpt 1.8s ease-in-out infinite}@keyframes kpt{50%{opacity:.15}}#ref{position:fixed;inset:0;z-index:96;background:#f2f3f9;color:#14103a;overflow:auto;display:none;padding:calc(12px + env(safe-area-inset-top)) 14px calc(30px + env(safe-area-inset-bottom))}#ref.open{display:block}#ref>*{max-width:520px;margin:0 auto 12px}#ref section{background:#fff;border:1px solid #eceffd;border-radius:24px;padding:16px;box-shadow:0 14px 28px -24px rgba(34,41,120,.55)}#ref h3{font-size:16px;font-weight:800;margin-bottom:10px}#ref button,#ref .rb{font:inherit;cursor:pointer;border:0}#ref .top{display:flex;align-items:center;gap:12px}#ref .top button{width:44px;height:44px;border-radius:15px;background:#fff;color:#14103a;font-size:22px;box-shadow:0 10px 20px -14px rgba(34,41,120,.6)}#ref .top b{font-size:19px;font-weight:800}#ref .hero{text-align:center}#ref .hero small{display:block;font-size:13px;color:#6b6890}#ref .hero strong{display:block;font-size:40px;font-weight:900;line-height:1.2}#ref .hero strong span{font-size:15px;color:#b4643c;margin-left:6px}#ref .st{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}#ref .st div{border-radius:18px;padding:12px;background:#e7e6fb;color:#4338ca}#ref .st div+div{background:#e0f2ec;color:#047857}#ref .st b{display:block;font-size:22px;font-weight:900}#ref .st i{font-style:normal;font-size:12px;font-weight:700}#ref .lk{display:block;padding:14px;border-radius:16px;border:1.5px dashed #b9b6ee;background:#f7f7ff;color:#1d4ed8;font-size:14px;font-weight:700;text-decoration:underline;overflow-wrap:anywhere;-webkit-user-select:all;user-select:all;-webkit-touch-callout:default}#ref .rb{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;border-radius:17px;margin-top:10px;font-size:15px;font-weight:800;text-decoration:none}#ref .copy{color:#3b1d00;background:linear-gradient(180deg,#ffd54a,#ffab00)}#ref .sh{background:#173b45;color:#fff}#ref ol{list-style:none;counter-reset:n}#ref li{display:flex;align-items:center;gap:12px;padding:9px 0;font-size:14px;line-height:1.45}#ref ol li{counter-increment:n}#ref ol li::before{content:counter(n);flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:12px;background:#fbeadd;color:#b4643c;font-weight:900}#ref ul{list-style:none}#ref ul li+li{border-top:1px solid #eef0f8}#ref li u{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:14px;background:#e7e6fb;color:#4338ca;font-weight:900;text-decoration:none}#ref li span{flex:1;min-width:0}#ref li span small{display:block;color:#8a879e;font-size:12px}#ref li em{font-style:normal;font-size:12px;font-weight:800;padding:6px 10px;border-radius:99px;background:#eef0f8;color:#6b6890}#ref li em.ok{background:#e0f2ec;color:#047857}#ref .mute{font-size:14px;color:#8a879e;text-align:center;padding:8px 0}#ref .cd{padding:16px 10px;border-radius:18px;border:2px dashed #b9b6ee;background:#f7f7ff;color:#4338ca;font-size:28px;font-weight:900;letter-spacing:2px;text-align:center;overflow-wrap:anywhere;-webkit-user-select:all;user-select:all}#ref section.sk{height:120px;background:linear-gradient(100deg,#fff 30%,#e9ebf8 50%,#fff 70%);background-size:300% 100%;animation:kpsk 1.2s linear infinite}@keyframes kpsk{from{background-position:100% 0}to{background-position:0 0}}'));
    document.head.appendChild(el('style', '', '.kpb img{display:block}.sk-bd.kp3 img{display:block;filter:drop-shadow(0 6px 6px rgba(10,8,40,.45)) drop-shadow(0 0 8px var(--c))}.sk-bd.kp-hide{display:flex;align-items:center;justify-content:center}.sk-bd.kp-hide b{display:flex;align-items:center;justify-content:center;width:80%;height:80%;border-radius:30%;background:linear-gradient(150deg,#2b2766,#0c1240);border:2px solid #4f46a8;color:#fde68a;font-weight:900;font-size:inherit!important;line-height:1;margin:0;box-shadow:0 10px 18px -10px rgba(12,18,64,.8),inset 0 0 18px rgba(124,58,237,.55)}'));
    const box = el('div'); box.id = 'ref'; document.body.append(box);
    async function api(body) {
        const r = await fetch('/api/referral', { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: Object.assign({ Authorization: 'Bearer ' + tok() }, body ? { 'Content-Type': 'application/json' } : {}), body: body && JSON.stringify(body) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Imeshindikana. Jaribu tena.');
        return d;
    }
    async function copyText(text) {
        try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* baadhi ya simu/APK: njia ya pili */ }
        const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.append(t); t.focus(); t.select(); t.setSelectionRange(0, text.length);
        let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        t.remove(); return ok;
    }
    const saved = () => { try { const c = JSON.parse(localStorage.getItem('kp_ref_data')); return c && c.t === tok() ? c.d : null; } catch (e) { return null; } };
    let flight = null, flightTok = null; // ombi moja tu kwa wakati: kubonyeza mapema kunatumia lile lililokwisha kuanza
    const fetchData = fresh => {
        const t = tok();
        if (!fresh && flight && flightTok === t) return flight;
        const p = api().then(d => { if (flight === p) { try { localStorage.setItem('kp_ref_data', JSON.stringify({ t, d })); } catch (e) {} showNudge(d); } return d; });
        flight = p; flightTok = t;
        const done = () => { if (flight === p) flight = null; };
        p.then(done, done);
        return p;
    };
    async function draw(old) {
        const card = (title, ...k) => { const s = el('section'); if (title) s.append(el('h3', '', title)); s.append(...k); return s; };
        const top = el('div', 'top'), back = btn('‹', () => box.classList.remove('open')); back.setAttribute('aria-label', 'Rudi'); top.append(back, el('b', '', 'Alika rafiki'));
        try {
            const d = old || await fetchData(true), link = location.origin + '/?ref=' + d.code;
            const msg = 'Jiunge na KarataPro: ' + link + '\nUkiulizwa code ya mwaliko, andika: ' + d.code;
            const hero = el('section', 'hero'), total = el('strong', '', String(d.coins)); total.append(el('span', '', 'Karata'));
            const stats = el('div', 'st');
            [[d.joined, 'Waliojiunga'], [d.paid, 'Walionunua']].forEach(x => { const c = el('div'); c.append(el('b', '', String(x[0])), el('i', '', x[1])); stats.append(c); });
            hero.append(el('small', '', 'Karata ulizopata kwa kualika'), total, stats);
            const a = el('a', 'lk', link); a.href = link; a.target = '_blank'; a.rel = 'noopener';
            const copy = btn('Nakili ujumbe', async () => {
                if (await copyText(msg)) copy.textContent = '✓ Ujumbe umenakiliwa';
                else { window.getSelection().selectAllChildren(a); copy.textContent = 'Bonyeza link kwa muda, kisha Copy'; }
                setTimeout(() => { copy.textContent = 'Nakili ujumbe'; }, 3000);
            }, 'rb copy');
            a.onclick = e => { e.preventDefault(); copy.click(); };
            const how = el('ol');
            if (d.on) ['Mtumie rafiki link yako.', 'Rafiki anajisajili kupitia link hiyo.', 'Mara ya kwanza akinunua kifurushi cha TZS ' + (d.minTzs || 1000).toLocaleString('en-US') + ' au zaidi, unapata ' + d.percent + '% ya Karata zake (mwisho Karata 20).', 'Marafiki 5 wakishanunua unapata badge na bonus ya Karata 20; kila badge inayofuata bonus inaongezeka mara mbili.'].forEach(t => how.append(el('li', '', t)));
            let list;
            if ((d.friends || []).length) {
                list = el('ul');
                d.friends.forEach(f => {
                    const li = el('li'), who = el('span', '', f.name); who.append(el('small', '', new Date(f.at).toLocaleDateString('sw-TZ')));
                    li.append(el('u', '', f.name.charAt(0).toUpperCase()), who, el('em', f.bought ? 'ok' : '', f.bought ? '+' + f.coins + ' Karata' : 'Hajanunua'));
                    list.append(li);
                });
            } else list = el('p', 'mute', 'Bado hujaalika mtu. Tuma link yako kwa rafiki wa kwanza.');
            box.replaceChildren(top, hero, card('Link yako ya mwaliko', a, copy),
                card('Inavyofanya kazi', d.on ? how : el('p', 'mute', 'Zawadi za mwaliko zimesitishwa kwa sasa.')), card('Uliowaalika', list));
            const form = (hint, label, key) => {
                const i = el('input'), note = el('p', 'mute'); i.placeholder = hint; i.maxLength = 32;
                i.style.cssText = 'width:100%;padding:14px;border-radius:16px;border:1.5px solid #d8dbf0;background:#f7f7ff;font:inherit;font-weight:700;text-align:center;text-transform:uppercase';
                return [i, btn(label, async () => {
                    const r = await api({ [key]: i.value });
                    if (!r.ok) { note.textContent = r.error; return; }
                    if (r.name) window.alert('Umealikwa na ' + r.name + ' ✓');
                    draw();
                }, 'rb sh'), note];
            };
            const copyCode = btn('Nakili code', async () => {
                copyCode.textContent = (await copyText(d.code)) ? '✓ Imenakiliwa' : 'Gusa code kwa muda, kisha Copy';
                setTimeout(() => { copyCode.textContent = 'Nakili code'; }, 2500);
            }, 'rb copy');
            const mine = card('Code yako ya mwaliko', el('div', 'cd', d.code), copyCode);
            if (d.canChange) mine.append(el('p', 'mute', 'Unaweza kuchagua jina lako mara moja tu.'), ...form('Jina, mfano JUMA', 'Badilisha jina', 'word'));
            hero.after(mine);
            if (d.on && d.steps) {
                const ladder = el('ul');
                d.steps.forEach((s, i) => {
                    const got = d.paid >= s[0], li = el('li'), pic = el('img'), who = el('span', '', NAMES[i + 1]);
                    pic.src = window.kpBadgeSrc(i + 1, 'mwaliko'); pic.width = pic.height = 40; pic.alt = '';
                    who.append(el('small', '', 'Marafiki ' + Math.min(d.paid, s[0]) + ' / ' + s[0] + ' wamenunua'));
                    li.append(pic, who, el('em', got ? 'ok' : '', (got ? '✓ ' : '') + '+' + s[1] + ' Karata'));
                    ladder.append(li);
                });
                mine.after(card('Bonus za badge', ladder));
            }
            if (d.canEnter) mine.after(card('Umealikwa na mtu?', ...form('Code ya rafiki', 'Weka code', 'code')));
            if (d.admin) box.append(card('Admin',
                btn(d.on ? 'Zima zawadi' : 'Washa zawadi', async () => { await api({ on: !d.on }); draw(); }, 'rb sh'),
                btn('Asilimia: ' + d.percent + '%', async () => { const v = window.prompt('Asilimia ya zawadi (1 hadi 50)', d.percent); if (v) { await api({ percent: v }); draw(); } }, 'rb wa'),
                ...d.top.map(x => el('p', '', x[0] + ': ' + x[1]))));
        } catch (e) { box.replaceChildren(top, card('', el('p', 'mute', e.message))); }
    }
    const close = () => box.classList.remove('open');
    function fit() {
        const bar = document.querySelector('.topbar'), nav = document.querySelector('.bnav-btn');
        const a = bar && bar.getBoundingClientRect(), n = nav && nav.parentElement.getBoundingClientRect();
        box.style.top = (a && a.height ? Math.round(a.bottom) : 0) + 'px';
        box.style.bottom = (n && n.height ? Math.round(window.innerHeight - n.top) : 0) + 'px';
        box.style.paddingTop = a && a.height ? '12px' : '';
    }
    window.addEventListener('resize', () => { if (box.classList.contains('open')) fit(); });
    // Kubonyeza kitufe chochote cha bar ya juu au menyu ya chini kunafunga ukurasa huu
    document.addEventListener('click', e => {
        if (!box.classList.contains('open') || !e.target.closest) return;
        const nav = document.querySelector('.bnav-btn');
        if (e.target.closest('.topbar') || (nav && nav.parentElement.contains(e.target))) close();
    }, true);
    const open = () => { if (window.toggleDrawer) window.toggleDrawer(false); window.scrollTo(0, 0); fit(); box.scrollTop = 0; box.classList.add('open'); const old = saved();
        if (!old) {
            const top = el('div', 'top'), back = btn('‹', () => box.classList.remove('open')); back.setAttribute('aria-label', 'Rudi'); top.append(back, el('b', '', 'Alika rafiki'));
            box.replaceChildren(top, el('section', 'sk'), el('section', 'sk'), el('section', 'sk'));
            draw(); return;
        }
        draw(old);
        fetchData().then(d => { if (JSON.stringify(d) !== JSON.stringify(old) && box.classList.contains('open') && !box.contains(document.activeElement && document.activeElement.closest('input'))) draw(d); }).catch(() => {});
    };
    window.kpRefOpen = open;
    const row = () => { const b = btn('', open, 'kp-row'); b.innerHTML = '<i style="display:flex;align-items:center;justify-content:center"><img src="/assets/badges/1-mwaliko.webp?v=1" width="32" height="32" alt=""></i><span>Alika rafiki, pata Karata</span>'; return b; };
    const d = document.getElementById('drawerPushBtn'); if (d) d.before(row());
    const ref = new URLSearchParams(location.search).get('ref');
    if (ref) localStorage.setItem('kp_ref', ref);
    const field = document.getElementById('auth_ref');
    if (field) field.value = localStorage.getItem('kp_ref') || '';
    const wallet = document.getElementById('wallet-panel');
    const nudge = btn('Una code ya mwaliko? Iweke kabla ya kununua', open, 'kp-row');
    const showNudge = d => { nudge.style.display = d && d.canEnter ? '' : 'none'; };
    if (wallet) wallet.prepend(nudge);
    showNudge(saved());
    setTimeout(() => { if (tok()) fetchData().catch(() => {}); }, 3000);
    let busy = false;
    setInterval(async () => {
        const code = localStorage.getItem('kp_ref');
        if (!code || !tok() || busy) return;
        busy = true;
        try {
            const r = await api({ code });
            localStorage.removeItem('kp_ref');
            window.alert(r.ok ? 'Umealikwa na ' + r.name + ' ✓' : r.error);
        } catch (e) { /* itajaribu tena */ }
        busy = false;
    }, 4000);
})();

;
/* Badge za streak: zinaingia kwa mbwembwe, zinaelea, na zikiguswa zinatikisika na kurusha cheche */
(function () {
    const st = document.createElement('style');
    st.textContent = '.sk-bd.st img{animation:kpIn .8s var(--d) cubic-bezier(.2,1.5,.4,1) both}'
        + '.sk-bd.st.on img{animation:kpIn .8s var(--d) cubic-bezier(.2,1.5,.4,1) both,kpFloat 2.8s calc(var(--d) + .8s) ease-in-out infinite}'
        + '.sk-bd.st.on::after{content:"";position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle,var(--c),transparent 68%);opacity:.35;z-index:-1;animation:kpAura 2.8s ease-in-out infinite}'
        + '.sk-bd.st{cursor:pointer;isolation:isolate}.sk-bd.st.kp-shake img{animation:kpShake .75s ease both!important}'
        + '.kp-spark{position:fixed;width:8px;height:8px;margin:-4px;border-radius:2px;pointer-events:none;z-index:9999}'
        + '@keyframes kpIn{0%{transform:translateY(-34px) scale(.2) rotate(-200deg);opacity:0}100%{transform:none}}'
        + '@keyframes kpFloat{50%{transform:translateY(-5px) scale(1.04)}}@keyframes kpAura{50%{opacity:.6;transform:scale(1.15)}}'
        + '@keyframes kpShake{0%,100%{transform:none}12%{transform:translateX(-8px) rotate(-14deg) scale(1.15)}26%{transform:translateX(8px) rotate(13deg) scale(1.2)}40%{transform:translateX(-7px) rotate(-10deg) scale(1.18)}55%{transform:translateX(6px) rotate(8deg) scale(1.12)}70%{transform:translateX(-4px) rotate(-5deg) scale(1.07)}85%{transform:translateX(2px) rotate(2deg)}}'
        + '@media (prefers-reduced-motion:reduce){.sk-bd.st img,.sk-bd.st::after{animation:none!important}}';
    document.head.appendChild(st);
    function burst(badge) {
        const r = badge.getBoundingClientRect(), color = badge.style.getPropertyValue('--c') || '#ffb020';
        for (let i = 0; i < 18; i++) {
            const p = document.createElement('i'), a = i / 18 * Math.PI * 2, far = r.width * (.55 + Math.random() * .35);
            p.className = 'kp-spark';
            p.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;background:' + (i % 3 ? color : '#ffd54a');
            document.body.appendChild(p);
            if (!p.animate) { p.remove(); continue; }
            p.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * far + 'px,' + Math.sin(a) * far + 'px) rotate(220deg) scale(.2)', opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => p.remove();
        }
    }
    document.addEventListener('click', e => {
        const hit = e.target.closest && e.target.closest('.sk-ac, .sk-bd.st');
        const badge = hit && (hit.matches('.sk-bd.st') ? hit : hit.querySelector('.sk-bd.st'));
        if (!badge) return;
        badge.classList.remove('kp-shake'); void badge.offsetWidth; badge.classList.add('kp-shake');
        setTimeout(() => badge.classList.remove('kp-shake'), 800);
        if (badge.classList.contains('on')) burst(badge);
        if (navigator.vibrate) { try { navigator.vibrate([25, 35, 25, 35, 50]); } catch (err) { /* simu haina */ } }
    }, true);
})();

;
/* Profile na Karata: sehemu ya juu inatulia, vya chini vinapita chini yake (kama Home) */
(function () {
    const pin = els => {
        if (els.some(e => !e) || els[0].closest('.kp-pin')) return;
        const box = document.createElement('div');
        box.className = 'kp-pin';
        els[0].before(box);
        box.append(...els);
    };
    const q = s => document.querySelector(s);
    pin([q('#profileAuthed .pf-hero'), q('#profileAuthed .pf-tabs')]);
    pin([q('#wallet-panel .ow-top'), q('#wallet-panel .ow-hero')]);
})();

;
/* Maajabu ya Karata: 1) kuchagua kifurushi 2) kusubiri malipo 3) Karata zinapoingia */
(function () {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const node = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; };
    const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const coin = s => '<span class="mcoin" style="width:' + s + 'px;height:' + s + 'px"></span>';

    /* chembe zinazoruka kutoka nukta (x,y) */
    function burst(x, y, n, far, coins) {
        if (calm) return;
        for (let i = 0; i < n; i++) {
            const p = node('kpm-p', coins && i % 2 ? coin(18) : '');
            p.style.left = x + 'px'; p.style.top = y + 'px';
            if (!p.firstChild) p.style.background = ['#fbbf24', '#f472b6', '#38bdf8', '#a78bfa', '#34d399'][i % 5];
            document.body.appendChild(p);
            const a = rnd(0, 6.283), r = rnd(far * .4, far);
            const an = p.animate([
                { transform: 'translate(0,0) scale(.4)', opacity: 1 },
                { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r - 40) + 'px) scale(1) rotate(200deg)', opacity: 1, offset: .65 },
                { transform: 'translate(' + Math.cos(a) * r * 1.15 + 'px,' + (Math.sin(a) * r + 50) + 'px) scale(.6) rotate(360deg)', opacity: 0 }
            ], { duration: rnd(700, 1200), easing: 'cubic-bezier(.2,.7,.4,1)' });
            an.onfinish = () => p.remove();
        }
    }

    /* 1. Kuchagua kifurushi: kikubwa zaidi, maajabu zaidi */
    ['coinCardsGrid', 'unlimCardsGrid'].forEach(id => {
        const grid = document.getElementById(id);
        if (!grid) return;
        grid.addEventListener('click', e => {
            const hit = e.target.closest('button');
            if (!hit) return;
            const all = [...grid.querySelectorAll('button')], i = all.indexOf(hit);
            const level = all.length > 1 ? i / (all.length - 1) : 1;
            const r = hit.getBoundingClientRect();
            buzz(level > .6 ? [90, 50, 90, 50, 160] : [80, 50, 120]);
            burst(r.left + r.width / 2, r.top + r.height / 2, Math.round(10 + level * 18), 70 + level * 60, true);
            requestAnimationFrame(() => {
                const card = grid.querySelector('button.active');
                if (!card || calm) return;
                card.animate([
                    { transform: 'perspective(600px) rotateY(0) scale(1)' },
                    { transform: 'perspective(600px) rotateY(180deg) scale(1.12)', filter: 'brightness(1.6)' },
                    { transform: 'perspective(600px) rotateY(360deg) scale(1)' }
                ], { duration: 650, easing: 'ease-out' });
                grid.querySelectorAll('button:not(.active)').forEach(o => o.animate([{ opacity: 1 }, { opacity: .45 }, { opacity: 1 }], 700));
            });
        }, true);
    });

    /* 2. Kusubiri malipo: sarafu inayozunguka, haizuii kugusa ukurasa */
    let wait = null;
    const waitOff = () => { if (wait) wait.remove(); wait = null; };
    const start = window.payWaitStart, end = window.payWaitEnd;
    if (start) window.payWaitStart = function (ref, until) {
        waitOff();
        wait = node('kpm-wait', '<i>' + coin(30) + '</i><span>Tunasubiri uthibitisho wa malipo…</span>');
        document.body.appendChild(wait);
        setTimeout(waitOff, Math.max(5000, until - Date.now()));
        return start.apply(this, arguments);
    };
    if (end) window.payWaitEnd = function () { waitOff(); return end.apply(this, arguments); };

    /* 3. Karata zinaingia (malipo, zawadi, bonasi) */
    function wonder(from, to, unlimited) {
        if (document.querySelector('.kpm')) return;
        waitOff();
        const got = to - from;
        const box = node('kpm', '<div class="kpm-rays"></div><div class="kpm-box">🎁</div>'
            + '<div class="kpm-msg"><h2>Hongera!</h2><p></p><b></b><button type="button">Anza kutengeneza</button></div>');
        box.setAttribute('role', 'dialog');
        box.querySelector('p').textContent = unlimited ? 'Unlimited imewashwa' : 'Umepata Karata ' + got.toLocaleString('en-US');
        const num = box.querySelector('b');
        num.textContent = unlimited ? '∞' : from.toLocaleString('en-US');
        const close = () => box.remove();
        box.addEventListener('click', e => { if (e.target.closest('button')) { close(); switchView('home'); } else if (box.classList.contains('open')) close(); else open(); });
        let opened = false;
        const open = () => {
            if (opened || !box.isConnected) return;
            opened = true;
            box.classList.add('open'); buzz([40, 50, 90]);
            const cx = innerWidth / 2, cy = innerHeight * .4;
            burst(cx, cy, 44, 220, true);
            [450, 900, 1350].forEach(t => setTimeout(() => box.isConnected && burst(rnd(60, innerWidth - 60), rnd(90, cy), 20, 110), t));
            if (!calm) for (let i = 0; i < 26; i++) {
                const c = node('kpm-rain', coin(rnd(16, 30)));
                c.style.left = rnd(0, 96) + '%'; c.style.animationDelay = rnd(0, 1.2) + 's';
                box.appendChild(c);
            }
            if (unlimited) return;
            const t0 = performance.now();
            const step = now => {
                const k = calm ? 1 : Math.min(1, (now - t0) / 1600);
                num.textContent = Math.round(from + got * k).toLocaleString('en-US');
                if (k < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };
        document.body.appendChild(box);
        setTimeout(open, calm ? 0 : 900);
    }

    const el = document.getElementById('walletHeroBalance');
    if (!el) return;
    const check = () => {
        const u = typeof currentUser !== 'undefined' && currentUser;
        if (!u || u.isAdmin || document.hidden) return;
        const key = 'kp_seen_' + (u.id || u.email || u.phone);
        const now = { c: Number(u.coins) || 0, u: !!u.isUnlimited };
        let old = null;
        try { old = JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(now)); } catch (e) { return; }
        if (!old) return;
        if (now.u && !old.u) wonder(0, 0, true);
        else if (!now.u && now.c > old.c) wonder(old.c, now.c, false);
    };
    new MutationObserver(check).observe(el, { childList: true, characterData: true, subtree: true });
    document.addEventListener('visibilitychange', check);
    check();
})();

;
/* Upau wa juu + sehemu iliyotulia = karatasi moja: pima urefu na rangi halisi ya upau */
(function () {
    const bar = document.querySelector('.topbar');
    if (!bar) return;
    const fit = () => {
        const cs = getComputedStyle(bar), s = document.documentElement.style;
        if (cs.display === 'none') { s.removeProperty('--kpTop'); s.removeProperty('--kpBg'); return; }
        s.setProperty('--kpTop', bar.offsetHeight + 'px');
        s.setProperty('--kpBg', cs.backgroundColor);
    };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(bar);
    new MutationObserver(() => requestAnimationFrame(fit)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', fit);
    fit();
})();
