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
    const DOCS = { tin: 'TIN Certificate', bl: 'Business License', sticker: 'Sticker', nida: 'Copy ya NIDA' };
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
