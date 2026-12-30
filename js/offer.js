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
            if (navigator.share) await navigator.share({ title: 'KarataPro', text, url });
            else window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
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
