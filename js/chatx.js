/* Chat ya hali ya juu (inatumika na chat ya mtumiaji na ya admin):
   chagua ujumbe (bonyeza kwa muda mrefu / bonyeza-kulia), chagua nyingi, futa kwangu / kwa wote, hariri,
   jibu (quote), nakili, tafuta ndani ya chat, futa chat yote (mtumiaji). */
(function () {
    'use strict';
    const g = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const EDIT_MS = 24 * 3600 * 1000;
    const isNum = id => typeof id === 'number';
    const IC = (p, w) => '<svg width="' + (w || 20) + '" height="' + (w || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const ICONS = {
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/>',
        edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
        copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
        all: '<path d="m3 7 2 2 4-4"/><path d="m3 17 2 2 4-4"/><path d="M13 7h8M13 17h8"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'
    };
    const ic = (k, w) => IC(ICONS[k], w);
    const snippet = m => !m ? 'Ujumbe' : m.del ? 'Ujumbe umefutwa' : (m.body ? String(m.body).replace(/\s+/g, ' ').slice(0, 90) : (m.img ? 'Picha' : 'Ujumbe'));

    /* Unganisha mabadiliko kutoka server (ujumbe mpya, uliohaririwa/kufutwa, au {gone:true}) kwenye orodha. Inarudisha true ikiwa kuna mabadiliko. */
    window.chxMerge = function (msgs, list) {
        let changed = false;
        (list || []).forEach(m => {
            const i = msgs.findIndex(x => x.id === m.id);
            if (m.gone) { if (i > -1) { msgs.splice(i, 1); changed = true; } return; }
            if (i < 0) { msgs.push(m); changed = true; return; }
            const o = msgs[i];
            if (o.up !== m.up || o.ed !== m.ed || o.del !== m.del || o.body !== m.body || o.read !== m.read) { msgs[i] = Object.assign({}, o, m); changed = true; }
        });
        if (changed) msgs.sort((a, b) => a.id - b.id);
        return changed;
    };
    window.chxSince = msgs => (msgs || []).reduce((n, m) => Math.max(n, m.up || 0), 0);

    window.ChatX = function (cfg) {
        const S = { sel: new Set(), selecting: false, quick: false, q: '', searching: false, editing: null, reply: null, timer: 0, fired: false, sx: 0, sy: 0, ui: null };
        const bodyEl = () => g(cfg.bodyId), inEl = () => g(cfg.inId);
        const byId = id => cfg.getMsgs().find(m => m.id === id);
        const own = m => m && m.sender === cfg.side && !m.pending;

        function toast(t, bad) { try { cfg.notify(t, bad); } catch (e) {} }

        /* ----- sheet ya uthibitisho ----- */
        function sheet(o) {
            const old = g('chxSheet'); if (old) old.remove();
            const el = document.createElement('div'); el.id = 'chxSheet'; el.className = 'chx-sheet';
            el.innerHTML = '<div class="chx-sh-bg"></div><div class="chx-sh-box" role="dialog"><b>' + esc(o.title) + '</b>' + (o.msg ? '<p>' + esc(o.msg) + '</p>' : '')
                + (o.actions || []).map((a, i) => '<button type="button" data-i="' + i + '" class="' + (a.tone || '') + '">' + esc(a.t) + '</button>').join('') + '<button type="button" class="cancel">Ghairi</button></div>';
            el.addEventListener('click', e => {
                const b = e.target.closest('button'), bg = e.target.classList.contains('chx-sh-bg');
                if (bg || (b && b.classList.contains('cancel'))) { el.remove(); return; }
                if (b) { const a = o.actions[+b.dataset.i]; el.remove(); if (a && a.fn) a.fn(); }
            });
            document.body.appendChild(el);
            requestAnimationFrame(() => el.classList.add('open'));
        }

        /* ----- UI ya ziada kwenye head na composer ----- */
        function head() { const b = bodyEl(); return b && b.parentNode ? b.parentNode.querySelector('.ch-head') : null; }
        function comp() { const b = bodyEl(); return b && b.parentNode ? b.parentNode.querySelector('.ch-comp') : null; }
        function ensureUi() {
            const h = head(), b = bodyEl(); if (!h || !b) return;
            h.classList.add('chx-h');
            if (!h.querySelector('.chx-more')) {
                const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'chx-more'; mb.setAttribute('aria-label', 'Menyu ya chat');
                mb.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
                mb.onclick = e => { e.stopPropagation(); menu(mb); };
                h.appendChild(mb);
            }
            if (!h.querySelector('.chx-bar')) {
                const bar = document.createElement('div'); bar.className = 'chx-bar';
                bar.innerHTML = '<button type="button" class="chx-x" data-a="exit" aria-label="Ghairi">' + ic('x', 20) + '</button><b class="chx-n">0</b><span class="chx-sp"></span>'
                    + '<button type="button" data-a="reply" title="Jibu">' + ic('reply') + '<small>Jibu</small></button><button type="button" data-a="edit" title="Hariri">' + ic('edit') + '<small>Hariri</small></button>'
                    + '<button type="button" data-a="copy" title="Nakili">' + ic('copy') + '<small>Nakili</small></button><button type="button" data-a="all" title="Zote">' + ic('all') + '<small>Zote</small></button><button type="button" data-a="del" class="danger" title="Futa">' + ic('trash') + '<small>Futa</small></button>';
                bar.addEventListener('click', e => { const t = e.target.closest('button'); if (t) act(t.dataset.a); });
                h.appendChild(bar);
            }
            if (!b.parentNode.querySelector('.chx-search')) {
                const sr = document.createElement('div'); sr.className = 'chx-search';
                sr.innerHTML = '<input type="search" placeholder="Tafuta kwenye chat..." aria-label="Tafuta kwenye chat"><button type="button" aria-label="Funga utafutaji">' + ic('x', 16) + '</button>';
                sr.querySelector('input').addEventListener('input', e => { S.q = e.target.value.trim(); cfg.render(false); });
                sr.querySelector('button').onclick = () => searchOff();
                h.insertAdjacentElement('afterend', sr);
            }
            if (!b.parentNode.querySelector('.chx-ctx')) {
                const c = document.createElement('div'); c.className = 'chx-ctx';
                c.innerHTML = '<span class="chx-ctx-i"></span><div><b></b><small></small></div><button type="button" aria-label="Ghairi">' + ic('x', 16) + '</button>';
                c.querySelector('button').onclick = () => cancelCtx(true);
                const cm = comp(); if (cm) cm.parentNode.insertBefore(c, cm);
            }
            if (!b.dataset.chx) {
                b.dataset.chx = '1';
                b.addEventListener('pointerdown', e => {
                    S.fired = false;   // bonyeza mpya: bonyeza-ndefu ya awali imeisha
                    const row = e.target.closest('.ch-row[data-mid]'); if (!row || e.button > 0 || S.selecting) return;
                    S.sx = e.clientX; S.sy = e.clientY; clearTimeout(S.timer);
                    S.timer = setTimeout(() => { S.fired = true; if (navigator.vibrate) { try { navigator.vibrate(18); } catch (er) {} } enter(+row.dataset.mid); }, 450);
                });
                b.addEventListener('scroll', () => { b.dataset.stick = (b.scrollHeight - b.scrollTop - b.clientHeight < 140) ? '1' : '0'; if (g('chxPop')) requestAnimationFrame(popPlace); }, { passive: true });
                const stop = () => clearTimeout(S.timer);
                b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('scroll', stop, { passive: true });
                b.addEventListener('pointermove', e => { if (Math.abs(e.clientX - S.sx) > 10 || Math.abs(e.clientY - S.sy) > 10) stop(); });
                /* Swipe kulia kwenye ujumbe = jibu (kama WhatsApp) */
                let sw = null;
                b.addEventListener('pointerdown', e => {
                    const row = e.target.closest('.ch-row[data-mid]');
                    if (!row || e.button > 0 || S.selecting || row.classList.contains('del')) { sw = null; return; }
                    sw = { row, x: e.clientX, y: e.clientY, on: false, hit: false, id: +row.dataset.mid };
                });
                b.addEventListener('pointermove', e => {
                    if (!sw) return;
                    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
                    if (!sw.on) {
                        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
                        if (dx > 12 && dx > Math.abs(dy) * 1.4) { sw.on = true; sw.row.classList.add('swp'); try { b.setPointerCapture(e.pointerId); } catch (er) {} }
                        else return;
                    }
                    const d = Math.max(0, Math.min(dx, 100)), t = d > 60 ? 60 + (d - 60) * .3 : d;
                    sw.row.style.transform = 'translateX(' + t + 'px)'; sw.row.style.setProperty('--p', String(Math.min(1, d / 56)));
                    if (d >= 56 && !sw.hit && navigator.vibrate) { try { navigator.vibrate(12); } catch (er) {} }
                    sw.hit = d >= 56;
                });
                const swEnd = e => {
                    if (!sw) return; const s = sw; sw = null;
                    if (!s.on) return;
                    S.fired = true;   // usifungue/usichague ujumbe baada ya kuachia
                    const r = s.row; r.classList.remove('swp'); r.style.transition = 'transform .18s ease-out'; r.style.transform = 'translateX(0)'; r.style.removeProperty('--p');
                    setTimeout(() => { r.style.transition = ''; r.style.transform = ''; }, 220);
                    if (s.hit && e.type === 'pointerup') { const m = byId(s.id); if (m && !m.del) startReply(m); }
                };
                b.addEventListener('pointerup', swEnd); b.addEventListener('pointercancel', swEnd);
                b.addEventListener('contextmenu', e => { const row = e.target.closest('.ch-row[data-mid]'); if (row) { e.preventDefault(); enter(+row.dataset.mid); } });
                b.addEventListener('click', e => {
                    if (S.fired) { S.fired = false; e.preventDefault(); e.stopPropagation(); return; }
                    const q = e.target.closest('.ch-q[data-goto]');
                    if (q && !S.selecting) { e.preventDefault(); jump(+q.dataset.goto); return; }
                    if (!S.selecting) return;
                    const row = e.target.closest('.ch-row[data-mid]'); if (!row) { if (S.quick) { e.preventDefault(); exit(); } return; }
                    e.preventDefault(); e.stopPropagation(); toggle(+row.dataset.mid);
                }, true);
            }
            paint();
        }

        function menu(anchor) {
            const old = g('chxMenu'); if (old) { old.remove(); return; }
            const m = document.createElement('div'); m.id = 'chxMenu'; m.className = 'chx-menu';
            const items = [['select', ic('check', 18), 'Chagua ujumbe'], ['search', ic('search', 18), 'Tafuta kwenye chat']];
            if (cfg.clear) items.push(['clear', ic('trash', 18), 'Futa chat yangu']);
            m.innerHTML = items.map(i => '<button type="button" data-a="' + i[0] + '"><i>' + i[1] + '</i>' + i[2] + '</button>').join('');
            m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; m.remove(); menuAct(b.dataset.a); });
            const h = head(); h.appendChild(m);
            setTimeout(() => document.addEventListener('click', function f() { const x = g('chxMenu'); if (x) x.remove(); document.removeEventListener('click', f); }), 0);
        }
        function menuAct(a) {
            if (a === 'select') { const ms = cfg.getMsgs().filter(m => isNum(m.id)); if (!ms.length) { toast('Hakuna ujumbe wa kuchagua.'); return; } enter(ms[ms.length - 1].id, true); }
            else if (a === 'search') searchOn();
            else if (a === 'clear') clearAll();
        }
        function clearAll() {
            if (!cfg.getMsgs().length) { toast('Chat tayari ni tupu.'); return; }
            sheet({
                title: 'Futa chat yote?', msg: 'Ujumbe wote utafutwa kwako tu. Admin ataendelea kuona historia ya mazungumzo.',
                actions: [{
                    t: 'Futa chat yote', tone: 'danger', fn: async () => {
                        try { await cfg.clear(); cfg.setMsgs([]); exit(); cfg.render(false); toast('Chat imefutwa.'); } catch (e) { toast(e.message || 'Imeshindwa kufuta.', true); }
                    }
                }]
            });
        }
        function searchOn() { S.searching = true; paint(); const i = bodyEl().parentNode.querySelector('.chx-search input'); if (i) { i.value = S.q; i.focus(); } }
        function searchOff() { S.searching = false; S.q = ''; const i = bodyEl().parentNode.querySelector('.chx-search input'); if (i) i.value = ''; paint(); cfg.render(false); }

        /* ----- uchaguzi ----- */
        function enter(id, multi) { const m = byId(id); if (!m || !isNum(id)) return; S.selecting = true; S.quick = !multi; S.sel.add(id); cfg.render(false); paint(); }
        function toggle(id) { if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); if (!S.sel.size) { exit(); return; } if (S.sel.size > 1) S.quick = false; cfg.render(false); paint(); }
        function exit() { S.selecting = false; S.quick = false; S.sel.clear(); popRemove(); cfg.render(false); paint(); }
        function jump(id) {
            const el = bodyEl().querySelector('.ch-row[data-mid="' + id + '"]');
            if (!el) { toast('Ujumbe huo hauonekani kwenye chat hii.'); return; }
            el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400);
        }
        function chosen() { return [...S.sel].map(byId).filter(Boolean).sort((a, b) => a.id - b.id); }

        function paint() {
            const h = head(); if (!h) return;
            h.classList.toggle('chx-sel', S.selecting && !S.quick);
            const bar = h.querySelector('.chx-bar'); if (bar) {
                const ms = chosen(), one = ms.length === 1 ? ms[0] : null;
                bar.querySelector('.chx-n').textContent = String(ms.length);
                const show = (a, v) => { const b = bar.querySelector('[data-a="' + a + '"]'); if (b) b.style.display = v ? '' : 'none'; };
                show('reply', one && !one.del);
                show('edit', one && own(one) && !one.del && !!one.body && (Date.now() - one.at) < EDIT_MS);
                show('copy', ms.some(m => !m.del && m.body));
            }
            const sr = bodyEl().parentNode.querySelector('.chx-search'); if (sr) sr.classList.toggle('on', S.searching);
            const b = bodyEl(); if (b) { b.classList.toggle('chx-selmode', S.selecting); b.classList.toggle('chx-quick', S.selecting && S.quick); }
            if (S.selecting && S.quick) popShow(); else popRemove();
        }

        /* ----- menyu ndogo inayotokea karibu na ujumbe uliochaguliwa ----- */
        function popRemove() { const p = g('chxPop'); if (p) p.remove(); }
        function popShow() {
            const b = bodyEl(); if (!b) return;
            const ms = chosen(); if (ms.length !== 1) { popRemove(); return; }
            const m = ms[0], wrap = b.parentNode;
            let el = g('chxPop');
            if (!el) {
                el = document.createElement('div'); el.id = 'chxPop'; el.className = 'chx-pop'; el.setAttribute('role', 'menu');
                el.addEventListener('click', e => { const t = e.target.closest('button'); if (t) act(t.dataset.a); });
                wrap.appendChild(el);
            }
            const items = [];
            if (!m.del) items.push(['reply', 'reply', 'Jibu']);
            if (!m.del && m.body) items.push(['copy', 'copy', 'Nakili']);
            if (own(m) && !m.del && m.body && (Date.now() - m.at) < EDIT_MS) items.push(['edit', 'edit', 'Hariri']);
            items.push(['more', 'all', 'Chagua']);
            items.push(['del', 'trash', 'Futa']);
            const html = items.map(i => '<button type="button" role="menuitem" data-a="' + i[0] + '" class="' + (i[0] === 'del' ? 'danger' : '') + '">' + ic(i[1], 21) + '<small>' + i[2] + '</small></button>').join('');
            if (el.innerHTML !== html) el.innerHTML = html;
            popPlace();
        }
        function popPlace() {
            const el = g('chxPop'), b = bodyEl(); if (!el || !b) return;
            const row = b.querySelector('.ch-row.sel'); if (!row) { el.style.visibility = 'hidden'; return; }
            const wr = b.parentNode.getBoundingClientRect(), br = b.getBoundingClientRect(), bub = (row.querySelector('.ch-b') || row).getBoundingClientRect();
            const mw = el.offsetWidth, mh = el.offsetHeight;
            const minTop = br.top - wr.top + 6, maxTop = br.bottom - wr.top - mh - 6;
            let top = bub.top - wr.top - mh - 8;
            if (top < minTop) top = bub.bottom - wr.top + 8;   // hakuna nafasi juu: weka chini ya ujumbe
            top = Math.max(minTop, Math.min(top, maxTop));
            let left = bub.left - wr.left + bub.width / 2 - mw / 2;
            left = Math.max(8, Math.min(left, wr.width - mw - 8));
            el.style.top = top + 'px'; el.style.left = left + 'px'; el.style.visibility = 'visible';
        }

        /* ----- vitendo ----- */
        function act(a) {
            const ms = chosen();
            if (a === 'exit') exit();
            else if (a === 'more') { S.quick = false; popRemove(); paint(); cfg.render(false); }
            else if (a === 'all') { cfg.getMsgs().forEach(m => { if (isNum(m.id)) S.sel.add(m.id); }); cfg.render(false); paint(); }
            else if (a === 'copy') {
                const txt = ms.filter(m => !m.del && m.body).map(m => (ms.length > 1 ? '[' + new Date(m.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + '] ' : '') + m.body).join('\n');
                const done = () => { toast(ms.length > 1 ? 'Ujumbe umenakiliwa.' : 'Umenakiliwa.'); exit(); };
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => toast('Imeshindwa kunakili.', true)); else toast('Kifaa hakiruhusu kunakili.', true);
            }
            else if (a === 'reply' && ms.length === 1) { startReply(ms[0]); exit(); }
            else if (a === 'edit' && ms.length === 1) { startEdit(ms[0]); exit(); }
            else if (a === 'del') del(ms);
        }

        function del(ms) {
            if (!ms.length) return;
            const n = ms.length, word = n === 1 ? 'ujumbe huu' : 'ujumbe huu ' + n;
            const allOwn = ms.every(m => own(m) && !m.del);
            const run = async scope => {
                try {
                    await cfg.del(ms.map(m => m.id), scope);
                    const list = cfg.getMsgs();
                    ms.forEach(m => {
                        const i = list.findIndex(x => x.id === m.id); if (i < 0) return;
                        if (scope === 'all') list[i] = Object.assign({}, list[i], { del: true, body: '', img: false, up: Date.now() }); else list.splice(i, 1);
                    });
                    exit(); toast(scope === 'all' ? 'Imefutwa kwa wote.' : 'Imefutwa kwako.');
                } catch (e) { toast(e.message || 'Imeshindwa kufuta.', true); }
            };
            if (cfg.side === 'admin') {
                if (!allOwn) { toast('Unaweza kufuta ujumbe wa admin tu (rekodi za wateja hubaki).', true); return; }
                sheet({ title: 'Futa ' + word + '?', msg: 'Utafutwa kwa mtumiaji pia; atabaki kuona "Ujumbe umefutwa".', actions: [{ t: 'Futa kwa wote', tone: 'danger', fn: () => run('all') }] });
                return;
            }
            const acts = [];
            if (allOwn) acts.push({ t: 'Futa kwa wote', tone: 'danger', fn: () => run('all') });
            acts.push({ t: 'Futa kwangu tu', tone: allOwn ? '' : 'danger', fn: () => run('me') });
            sheet({ title: 'Futa ' + word + '?', msg: allOwn ? '"Kwa wote": admin pia ataona kwamba umeufuta. "Kwangu tu": utafutika kwako, admin ataendelea kuuona.' : 'Utafutwa kwako tu. Admin ataendelea kuuona.', actions: acts });
        }

        /* ----- kuhariri na kujibu ----- */
        function ctx(kind, m) {
            const c = bodyEl().parentNode.querySelector('.chx-ctx'); if (!c) return;
            c.classList.toggle('on', !!kind); c.dataset.k = kind || '';
            if (!kind) return;
            c.querySelector('.chx-ctx-i').innerHTML = ic(kind === 'edit' ? 'edit' : 'reply', 18);
            c.querySelector('b').textContent = kind === 'edit' ? 'Unahariri ujumbe' : 'Unajibu ' + (m.sender === cfg.side ? 'ujumbe wako' : (m.by || (cfg.side === 'user' ? 'KarataPro Msaada' : 'mteja')));
            c.querySelector('small').textContent = snippet(m);
        }
        function startReply(m) { cancelCtx(false); S.reply = m; ctx('reply', m); const t = inEl(); if (t) t.focus(); }
        function startEdit(m) {
            cancelCtx(false); S.editing = m.id; ctx('edit', m);
            const t = inEl(); if (t) { t.value = m.body; if (window.chGrow) chGrow(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
        }
        function cancelCtx(clearText) {
            const was = S.editing; S.editing = null; S.reply = null; ctx(null);
            if (was && clearText) { const t = inEl(); if (t) { t.value = ''; if (window.chGrow) chGrow(t); } }
        }
        async function submitEdit(text) {
            const id = S.editing; text = (text || '').trim();
            const m = byId(id); if (!m) { cancelCtx(true); return; }
            if (!text && !m.img) { toast('Ujumbe hauwezi kuwa tupu.', true); return; }
            if (text === m.body) { cancelCtx(true); return; }
            try {
                const r = await cfg.edit(id, text);
                if (r) chxMerge(cfg.getMsgs(), [r]);
                cancelCtx(true); cfg.render(false); toast('Ujumbe umehaririwa.');
            } catch (e) { toast(e.message || 'Imeshindwa kuhariri.', true); }
        }

        return {
            ensureUi,
            opt: () => ({ sel: S.sel, selecting: S.selecting, q: S.q, all: cfg.getMsgs() }),
            after: () => { ensureUi(); paint(); },
            get editing() { return S.editing; },
            submitEdit,
            takeReply: () => { const id = S.reply ? S.reply.id : 0; if (S.reply) { S.reply = null; ctx(null); } return isNum(id) ? id : 0; },
            reset: () => { S.sel.clear(); S.selecting = false; S.q = ''; S.searching = false; S.editing = null; S.reply = null; const b = bodyEl(); if (b) { ctx(null); paint(); } },
            isSelecting: () => S.selecting
        };
    };
})();

/* Kibodi ya simu: chat ifuate sehemu ya skrini inayoonekana */
(function () {
    var v = window.visualViewport; if (!v) return;
    function fit() {
        var r = document.documentElement.style;
        if (v.scale > 1.05) return;
        r.setProperty('--vvh', v.height + 'px'); r.setProperty('--vvt', v.offsetTop + 'px');
        document.body.classList.toggle('kb-open', window.innerHeight - v.height > 150);
        document.querySelectorAll('.ch-body').forEach(function (b) { if (b.dataset.stick !== '0') b.scrollTop = b.scrollHeight; });
    }
    v.addEventListener('resize', fit); v.addEventListener('scroll', fit); fit();
})();
