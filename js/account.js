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
