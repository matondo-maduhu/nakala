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
                /* Swipe kulia kwenye ujumbe = jibu (mtindo wa chat) */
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

;

        const RENDER_SCALE = 3;
        const SESSION_STORAGE_KEY = 'malimi_auth_token';
        let authToken = null;
        try { authToken = localStorage.getItem(SESSION_STORAGE_KEY); } catch (e) {}
        const USER_CACHE_KEY = 'malimi_user_cache', VIEW_KEY = 'malimi_last_view';
        let currentUser = null;
        if (authToken) { try { currentUser = JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null'); } catch (e) {} }
        function cacheUser(u) { try { if (u) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(u)); else localStorage.removeItem(USER_CACHE_KEY); } catch (e) {} }
        let authMode = 'register';
        let selectedPkgId = 'coins_55';
        let walletFilter = 'all';
        let packagesList = [];
        let genCost = 2;
        var kpCostsDefault = { tin: 2, bl: 5, sticker: 2, nida: 3, cardcopy: 2, wakala: 2, nauli: 2, tozo: 2, passport: 2, sigstamp: 2, idcard: 2 };
        var kpCosts = Object.assign({}, kpCostsDefault);
        function kpCoins(k) { const n = kpCosts[k] != null ? kpCosts[k] : (kpCostsDefault[k] != null ? kpCostsDefault[k] : 2); return 'Karata ' + n; }
        function kpMinus(k) { return kpCoins(k); }
        function kpGuest() { return !document.documentElement.hasAttribute('data-auth'); }
        /* Mgeni haoneshwi bei: anaona huduma tu */
        function kpPaint() { const g = kpGuest(); document.querySelectorAll('[data-ct]').forEach(el => { const t = el.dataset.ct; el.textContent = g ? t.replace(' · {c}', '').replace(' ({c})', '').replace('{c}', '') : t.replace('{c}', kpCoins(el.dataset.k)); }); }
        function kpGenLbl(name, k) { if (kpGuest()) return 'Generate ' + name; return 'Generate ' + name + ' (' + (currentUser && currentUser.isAdmin ? 'Bure' : currentUser && currentUser.isUnlimited ? 'Unlimited' : kpMinus(k)) + ')'; }
        function kpSummary() { return 'TIN ' + kpCosts.tin + ' · Leseni ' + kpCosts.bl + ' · Sticker ' + kpCosts.sticker + ' · NIDA ' + kpCosts.nida; }
        function kpApplyCosts(c) {
            if (!c) return;
            const changed = JSON.stringify(Object.assign({}, kpCostsDefault, c)) !== JSON.stringify(kpCosts);
            kpCosts = Object.assign({}, kpCostsDefault, c);
            genCost = Math.min(...Object.values(c));
            kpPaint();
            document.querySelectorAll('[data-costs]').forEach(el => { el.textContent = kpSummary(); });
            if (changed) updateUserUI();
        }
        let deviceIdCache = '';
        let pollTimer = null;
        let noticeTimer = null;

        function saveSessionToken(tok) {
            authToken = tok;
            try {
                if (tok) localStorage.setItem(SESSION_STORAGE_KEY, tok);
                else { localStorage.removeItem(SESSION_STORAGE_KEY); localStorage.removeItem(USER_CACHE_KEY); }
            } catch (e) {}
        }

        /* Akaunti inatumika kifaa kimoja tu: seva ikisema session imehamia kifaa kingine, tunamtoa mtumiaji hapa. */
        let sessionLostShown = false;
        function showAccountNotice(title, text) {
            closeAuthModal();
            resetAcctInputs();
            setAcctView('done');
            document.getElementById('acctTitle').textContent = title;
            document.getElementById('acctDoneText').textContent = text;
            document.getElementById('acctModal').classList.add('open');
        }
        function sessionReplaced(msg) {
            if (sessionLostShown || !authToken) return;
            sessionLostShown = true;
            saveSessionToken(null);
            currentUser = null;
            startFreshDocument('tin');
            startFreshDocument('bl');
            updateUserUI();
            showAccountNotice('Umetolewa Kwenye Akaunti', msg || 'Akaunti hii imeingia kwenye kifaa kingine.');
            setTimeout(() => { sessionLostShown = false; }, 3000);
        }
        (function () {
            const nativeFetch = window.fetch.bind(window);
            window.fetch = async function (input, init) {
                const url0 = typeof input === 'string' ? input : ((input && input.url) || '');
                const isGet = !init || !init.method || init.method === 'GET';
                let res;
                try { res = await nativeFetch(input, init); }
                catch (err) {
                    if (url0.indexOf('/api/') === -1 || (err && err.name === 'AbortError')) throw err;
                    // GET pekee inarudiwa; malipo na makato hayarudiwi ili yasijirudie mara mbili
                    if (isGet) { await new Promise(r => setTimeout(r, 1200)); try { res = await nativeFetch(input, init); } catch (e) {} }
                    if (!res) throw new Error('Imeshindwa kufikia server (' + url0.split('?')[0] + '). Angalia intaneti kisha ujaribu tena.');
                }
                try {
                    if (res.status === 401 && authToken) {
                        const url = typeof input === 'string' ? input : ((input && input.url) || '');
                        if (url.indexOf('/api/') !== -1) {
                            const d = await res.clone().json().catch(() => null);
                            if (d && d.code === 'session_replaced') sessionReplaced(d.error);
                        }
                    }
                } catch (e) {}
                return res;
            };
        })();
        function pingSession() {
            if (!authToken || document.hidden || Date.now() - (pingSession.at || 0) < 60000) return;
            pingSession.at = Date.now();
            fetch('/api/auth/ping', { headers: authHeaders(), credentials: 'include' }).catch(() => {});
        }
        setInterval(pingSession, 900000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) pingSession(); });

        function authHeaders(extra) {
            const h = Object.assign({}, extra || {});
            if (authToken) h['Authorization'] = 'Bearer ' + authToken;
            return h;
        }

        function toggleMore(force) {
            const box = document.getElementById('drawerMore'), btn = document.getElementById('drawerMoreBtn');
            if (!box || !btn) return;
            const open = typeof force === 'boolean' ? force : !box.classList.contains('open');
            box.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
            if (open) setTimeout(() => { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }, 280);
        }
        function toggleDrawer(open) {
            document.getElementById('drawerBackdrop').classList.toggle('open', Boolean(open));
            if (!open) toggleMore(false);
        }
        (function () {
            const nb = document.getElementById('drawerNotifBadge'), dot = document.getElementById('drawerMoreDot');
            if (!nb || !dot) return;
            const sync = () => { dot.style.display = (nb.style.display !== 'none' && nb.textContent.trim() !== '0' && nb.textContent.trim() !== '') ? 'inline-block' : 'none'; };
            new MutationObserver(sync).observe(nb, { attributes: true, childList: true, characterData: true, subtree: true });
            sync();
        })();

        let _nidaPrefetched = false;
        function prefetchNidaAssets() {
            if (_nidaPrefetched) return;
            _nidaPrefetched = true;
            const urls = [
                '/nida/assets/index-CvFne9B6.js?v=16',
                '/nida/assets/index-CJNO5FuA.css',
                '/nida/assets/studio.css?v=9',
                '/nida/fonts/hand.css?v=1',
                '/nida/assets/html2canvas-BZZ_elea.js',
                '/nida/assets/index.es-8ZlK6F9C.js',
                '/nida/assets/purify.es-BQJV6A36.js'
            ];
            urls.forEach(u => {
                try {
                    const l = document.createElement('link');
                    l.rel = 'prefetch';
                    l.as = u.endsWith('.css') ? 'style' : (u.endsWith('.js') ? 'script' : 'fetch');
                    l.href = u;
                    l.crossOrigin = 'anonymous';
                    document.head.appendChild(l);
                } catch (e) {}
            });
            try { fetch('/nida/assets/index-CvFne9B6.js?v=16', { credentials: 'same-origin', mode: 'no-cors' }).catch(() => {}); } catch (e) {}
        }

        function switchView(view) {
            if (view === 'wallet' || view === 'profile') setTimeout(() => kpReconcile(), 300);
            if ((view === 'notif' || view === 'wallet') && kpGuest()) { view = 'home'; setTimeout(() => openAuthModal('login'), 0); }
            ['home', 'tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard', 'wallet', 'profile', 'notif', 'chat'].forEach(v => {
                const el = document.getElementById(v + '-panel');
                if (el) el.classList.toggle('active', v === view);
            });
            document.querySelectorAll('[data-view]').forEach(el => {
                el.classList.toggle('active', el.getAttribute('data-view') === view);
            });
            try { sessionStorage.setItem(VIEW_KEY, view); } catch (e) {}
            if (view === 'notif' && window.notifOpened) window.notifOpened();
            document.body.classList.toggle('in-nida', view === 'nida');
            document.body.classList.toggle('in-chat', view === 'chat');
            if (view === 'chat') chatOpen(); else chatClose();
            if (view === 'profile') pfStatsLoad();
            document.body.removeAttribute('data-v');
            if (KP_SVC.includes(view)) {
                const c = kpMaintCached();
                if (c) kpMaintApply(c);   // tumia hali iliyohifadhiwa papo hapo, kisha thibitisha na seva
                else { const pn = document.getElementById(view + '-panel'); if (pn) { pn.classList.add('kp-mwait'); setTimeout(() => pn.classList.remove('kp-mwait'), 1500); } }
            }
            kpMaintWatch(KP_SVC.includes(view));
            if (view === 'nida') { prefetchNidaAssets(); openNidaStudio(); setTimeout(fitNidaFrame, 50); setTimeout(fitNidaFrame, 400); }
        }

        window._nidaPaid = false;
        /* Matengenezo: hali inahifadhiwa (cache) ili ukurasa uonekane sahihi mara moja, bila kuonyesha fomu kwanza */
        const KP_SVC = ['tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard'];
        function kpMaintCached() { try { return JSON.parse(localStorage.getItem('kp_maint') || 'null'); } catch (e) { return null; } }
        function kpMaintApply(d) {
            const admin = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;
            KP_SVC.forEach(k => {
                const p = document.getElementById(k + '-panel');
                if (p) p.classList.toggle('kp-maint', !!(d && d[k]) && !admin);
            });
            document.body.removeAttribute('data-m');
        }
        function kpMaintWatch(on) {
            clearInterval(window._kpMaintTimer);
            if (!on) return;
            kpMaintCheck();
            window._kpMaintTimer = setInterval(() => { if (!document.hidden) kpMaintCheck(); }, 600000);
        }
        function kpMaintCheck() {
            return fetch('/api/maintenance').then(r => r.ok ? r.json() : null).then(d => {
                if (!d) return;
                try { localStorage.setItem('kp_maint', JSON.stringify(d)); } catch (e) {}
                kpMaintApply(d);
            }).catch(() => {}).then(() => {
                document.querySelectorAll('.kp-mwait').forEach(p => p.classList.remove('kp-mwait'));
            });
        }

        window.oeNidaBtnLabel = function () {
            return (typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin) ? 'Generate (Bure)' : (typeof currentUser !== 'undefined' && currentUser && currentUser.isUnlimited) ? 'Generate (Unlimited)' : 'Generate (' + kpMinus('nida') + ')';
        };
        function nidaBar(show, txt, pct) {
            const b = document.getElementById('nidaLoading');
            if (!b) return;
            b.style.display = show ? 'flex' : 'none';
            if (!show) return;
            document.getElementById('nidaLoadTxt').textContent = txt;
            document.getElementById('nidaLoadPct').textContent = pct + '%';
            document.getElementById('nidaLoadBar').style.width = pct + '%';
        }
        let _nidaStudioReady = false, _nidaStudioTick = null, _nidaPhotoShown = false;
        function loadNidaFrame(force) {
            const f = document.getElementById('nidaFrame');
            if (!f) return;
            if (f.getAttribute('src') && !force) return;
            _nidaStudioReady = false;
            f.style.opacity = '0';
            let p = 0;
            nidaBar(true, 'Inaandaa NIDA Studio...', 0);
            clearInterval(_nidaStudioTick);
            _nidaStudioTick = setInterval(() => {
                p = Math.min(p + (92 - p) * 0.08 + 0.4, 95);
                if (!_nidaStudioReady && !_nidaEngineBusy) nidaBar(true, 'Inaandaa NIDA Studio...', Math.round(p));
            }, 150);
            f.onload = function () {
                clearInterval(_nidaStudioTick);
                _nidaStudioReady = true;
                if (!_nidaEngineBusy) nidaBar(true, 'Inaandaa NIDA Studio...', 100);
                setTimeout(() => { if (!_nidaPhotoShown && !_nidaEngineBusy) nidaBar(false); }, 350);
                f.style.opacity = '1';
                setupNidaAutoFit();
            };
            const _nu = force ? f.dataset.src + (f.dataset.src.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now() : f.dataset.src;
            /* location.replace haiongezi nafasi mpya kwenye history, hivyo back ya simu haikwami kwenye iframe */
            if (force && f.getAttribute('src') && f.contentWindow) { try { f.contentWindow.location.replace(_nu); } catch (e) { f.src = _nu; } } else { f.src = _nu; }
        }
        let _nidaEngineBusy = false;
        const _nidaEngineMsg = 'Tunaandaa mfumo (mara ya kwanza tu). Subiri kidogo...';
        window.oeNidaEngineProgress = function (show, pct) {
            _nidaEngineBusy = !!show;
            if (show) nidaBar(true, _nidaEngineMsg, pct);
            else if (_nidaPhotoShown) nidaBar(true, 'Inaandaa picha...', 90);
            else if (_nidaStudioReady) nidaBar(false);
        };
        window.oeNidaPhotoProgress = function (show, pct) {
            _nidaPhotoShown = !!show;
            if (_nidaEngineBusy) return;
            if (show) nidaBar(true, 'Inaandaa picha...', pct);
            else if (_nidaStudioReady) nidaBar(false);
        };
        window.oeNidaWaitAlert = function () {
            document.getElementById('nidaWaitModal').classList.add('open');
            try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
        };
        function fitNidaFrame() {
            const f = document.getElementById('nidaFrame');
            if (!f) return;
            try {
                const d = f.contentDocument;
                const root = d && d.getElementById('root');
                if (!root) return;
                if (!d.documentElement.classList.contains('oe-embedded')) d.documentElement.classList.add('oe-embedded');
                const h = Math.ceil(root.getBoundingClientRect().height);
                if (h > 50 && Math.abs(h - (parseInt(f.style.height, 10) || 0)) > 1) f.style.height = h + 'px';
            } catch (e) {}
        }
        function setupNidaAutoFit() {
            const f = document.getElementById('nidaFrame');
            if (!f) return;
            try {
                const w = f.contentWindow, d = f.contentDocument;
                const root = d.getElementById('root');
                if (!root) return;
                if (w.ResizeObserver) new w.ResizeObserver(fitNidaFrame).observe(root);
                let _q = 0; new w.MutationObserver(() => { if (_q) return; _q = w.requestAnimationFrame(() => { _q = 0; fitNidaFrame(); }); }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
            } catch (e) {}
            fitNidaFrame();
            setTimeout(fitNidaFrame, 300);
            setTimeout(fitNidaFrame, 1200);
        }
        window.addEventListener('resize', () => { try { fitNidaFrame(); } catch (e) {} });
        function openNidaStudio() {
            document.getElementById('nidaFormSection').style.display = 'none';
            document.getElementById('nidaResultSection').style.display = 'block';
            loadNidaFrame(false);
        }
        window.addEventListener('load', function () {
            const go = () => { try { loadNidaFrame(false); } catch (e) {} };
            if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500);
        });

        async function unlockAndGenerateNida() {
            if (!currentUser) {
                openAuthModal('login');
                return;
            }
            const btn = document.getElementById('nida_gen_btn');
            if (btn) { btn.disabled = true; btn.textContent = 'Inachakata...'; }
            try {
                const res = await fetch('/api/documents/generate', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    credentials: 'include',
                    body: JSON.stringify({ docType: 'nida', docLabel: 'NIDA Copy' })
                });
                const data = await res.json();
                if (!res.ok) {
                    showNotice(data.error || 'Salio halitoshi.', 'error');
                    if (res.status === 402) switchView('wallet');
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = kpGenLbl('NIDA', 'nida');
                    }
                    return;
                }
                currentUser = data.user;
                updateUserUI();
                refreshProfile();
                showNotice(data.message || 'NIDA imefunguliwa. Jaza taarifa sasa.', 'success');
                document.getElementById('nidaFormSection').style.display = 'none';
                document.getElementById('nidaResultSection').style.display = 'block';
                loadNidaFrame(true);
            } catch (e) {
                showNotice('Mtandao umekataa. Jaribu tena.', 'error');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = kpGenLbl('NIDA', 'nida');
                }
            }
        }

        function startFreshNida() {
            window._nidaPaid = false;
            openNidaStudio();
            loadNidaFrame(true);
        }

        window.oeChargeNida = async function (docLabel) {
            if (!currentUser) {
                openAuthModal('login');
                return { ok: false, error: 'Ingia kwenye akaunti yako kwanza ili kupakua.' };
            }
            if (window._nidaPaid) return { ok: true };
            try {
                const res = await fetch('/api/documents/generate', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    credentials: 'include',
                    body: JSON.stringify({ docType: 'nida', docLabel })
                });
                const data = await res.json();
                if (!res.ok) {
                    showNotice(data.error || 'Salio halitoshi.', 'error');
                    if (res.status === 402) switchView('wallet');
                    return { ok: false, error: data.error || 'Salio halitoshi.' };
                }
                currentUser = data.user;
                updateUserUI();
                refreshProfile();
                showNotice(data.message, 'success');
                window._nidaPaid = true;
                return { ok: true };
            } catch (e) {
                return { ok: false, error: 'Mtandao umekataa. Jaribu tena.' };
            }
        };

        function editDocument(docType) {
            if (docType === 'sticker') stkShow('form');
            else {
                document.getElementById(docType + 'ResultSection').style.display = 'none';
                document.getElementById(docType + 'FormSection').style.display = 'block';
                window.scrollTo(0, 0);
            }
            showNotice('Ukibadilisha taarifa na kubonyeza Generate, Karata itakatwa tena.', 'info');
        }

        function startFreshDocument(docType) {
            if (docType === 'sticker') { stkReset(); return; }
            if (docType === 'tin') {
                resetTinForm();
                document.getElementById('tinResultSection').style.display = 'none';
                document.getElementById('tinFormSection').style.display = 'block';
            } else {
                resetBlForm();
                document.getElementById('bl_no').value = generateBlNumber();
                document.getElementById('blResultSection').style.display = 'none';
                document.getElementById('blFormSection').style.display = 'block';
            }
        }

        function handleTinAutoDash(input) {
            const prev = input.dataset.prevVal || '';
            const nextRaw = input.value || '';
            const digits = nextRaw.replace(/\D/g, '').slice(0, 9);
            const isDeleting = nextRaw.length < prev.length;
            let formatted = '';
            if (digits) {
                if (!isDeleting && digits.length === 3) {
                    formatted = digits + '-';
                } else if (!isDeleting && digits.length === 6) {
                    formatted = digits.slice(0, 3) + '-' + digits.slice(3) + '-';
                } else if (digits.length <= 3) {
                    formatted = digits;
                } else if (digits.length <= 6) {
                    formatted = digits.slice(0, 3) + '-' + digits.slice(3);
                } else {
                    formatted = digits.slice(0, 3) + '-' + digits.slice(3, 6) + '-' + digits.slice(6);
                }
            }
            input.value = formatted;
            input.dataset.prevVal = formatted;
        }

        function formatTaxOfficeValue(rawPlace) {
            const cleaned = String(rawPlace || '').trim().toUpperCase().replace(/\s+TAX\s+CENT(?:ER|RE)$/i, '').trim();
            return cleaned ? `${cleaned} TAX CENTER` : '';
        }

        function resetTinForm() {
            ['tin_name', 'tin_number', 'tin_date', 'tin_tra', 'tin_office', 'tin_phys', 'tin_street'].forEach(id => {
                const el = document.getElementById(id);
                el.value = '';
                el.dataset.prevVal = '';
            });
        }

        function resetBlForm() {
            document.getElementById('bl_type').value = 'NEW LICENSE';
            document.getElementById('bl_principal').value = 'PRINCIPAL';
            ['bl_office', 'bl_tin', 'bl_name', 'bl_business', 'bl_issue', 'bl_expire', 'bl_region', 'bl_ward', 'bl_street', 'bl_fee'].forEach(id => {
                const el = document.getElementById(id);
                el.value = '';
                el.dataset.prevVal = '';
            });
        }

        async function getDeviceId() {
            if (deviceIdCache) return deviceIdCache;
            const parts = [
                navigator.userAgent || '',
                navigator.platform || '',
                navigator.language || '',
                String(navigator.hardwareConcurrency || ''),
                String(screen.width || 0),
                String(screen.height || 0),
                String(screen.colorDepth || 0),
                Intl.DateTimeFormat().resolvedOptions().timeZone || ''
            ];
            const raw = parts.join('|');
            if (window.crypto && window.crypto.subtle) {
                const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
                deviceIdCache = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
            } else {
                deviceIdCache = 'dev_' + btoa(raw).slice(0, 24);
            }
            return deviceIdCache;
        }

        function showNotice(text, type = 'info') {
            if (noticeTimer) {
                clearTimeout(noticeTimer);
                noticeTimer = null;
            }
            const box = document.getElementById('globalNotice');
            box.className = 'notice ' + (type === 'error' ? 'error' : type === 'success' ? 'success' : '');
            document.getElementById('globalNoticeText').textContent = text;
            box.style.display = 'flex';
            noticeTimer = setTimeout(hideNotice, 2000);
        }
        function hideNotice() {
            if (noticeTimer) {
                clearTimeout(noticeTimer);
                noticeTimer = null;
            }
            document.getElementById('globalNotice').style.display = 'none';
        }

        function openAuthModal(mode) {
            setAuthMode(mode || 'register');
            document.getElementById('authModal').classList.add('open');
        }
        function closeAuthModal() {
            document.getElementById('authModal').classList.remove('open');
        }
        function setAuthMode(mode) {
            authMode = mode;
            document.getElementById('tabReg').classList.toggle('active', mode === 'register');
            document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
            document.getElementById('regExtraFields').style.display = mode === 'register' ? 'block' : 'none';
            document.getElementById('authTitle').textContent = mode === 'register' ? 'Fungua Akaunti' : 'Ingia Kwenye Akaunti';
            document.getElementById('authErrorMsg').style.display = 'none';
            document.getElementById('auth_email_lbl').textContent = mode === 'register' ? 'Barua Pepe (Hiari)' : 'Jina, Namba ya Simu au Barua Pepe';
            document.getElementById('auth_email').type = mode === 'register' ? 'email' : 'text';
            document.getElementById('loginForgotRow').style.display = mode === 'login' ? 'block' : 'none';
            const L = mode === 'login';
            document.getElementById('authModal').dataset.mode = mode;
            const sv = d => '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">' + d + '</svg>';
            document.getElementById('abIco').innerHTML = L ? sv('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>') : sv('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>');
            document.getElementById('abTitle').textContent = L ? 'Karibu tena' : 'Fungua akaunti yako';
            document.getElementById('abSub').textContent = L ? 'Ingia kwa simu, jina au barua pepe' : 'Haichukui hata sekunde 30';
            document.getElementById('authSubmitBtn').textContent = L ? 'Ingia' : 'Fungua Akaunti';
            document.getElementById('authSwitchTxt').textContent = L ? 'Huna akaunti bado?' : 'Tayari una akaunti?';
            document.getElementById('authSwitchBtn').textContent = L ? 'Jisajili bure' : 'Ingia hapa';
        }

        /* Kisanduku cha Home: tarehe, jina na herufi ya mtumiaji */
        function kpHubUpdate() {
            const D = ['Jumapili', 'Jumatatu', 'Jumanne', 'Jumatano', 'Alhamisi', 'Ijumaa', 'Jumamosi'];
            const M = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
            const d = new Date(), first = String((currentUser && currentUser.fullName) || '').trim().split(/\s+/)[0] || '';
            const set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
            set('kpHubDate', D[d.getDay()] + ', ' + d.getDate() + ' ' + M[d.getMonth()]);
            set('kpHubName', 'Karibu ' + (first || 'KarataPro'));
            const h = d.getHours(); set('kpHubGreet', h < 12 ? 'Habari za asubuhi' : h < 16 ? 'Habari za mchana' : h < 19 ? 'Habari za jioni' : 'Habari za usiku');
            const av = document.getElementById('kpHubAv');
            if (av) {
                av.textContent = '';
                if (currentUser && currentUser.avatar) { const im = document.createElement('img'); im.alt = ''; im.src = currentUser.avatar; av.appendChild(im); }
                else av.textContent = first ? first.charAt(0).toUpperCase() : 'K';
            }
        }
        document.addEventListener('visibilitychange', () => { if (!document.hidden) kpHubUpdate(); });
        function updateUserUI() {
            try { kpHubUpdate(); } catch (e) {}
            { const ct = document.getElementById('chatTopBtn'); if (ct) ct.style.display = (currentUser && !currentUser.isAdmin) ? '' : 'none'; }
            document.body.classList.toggle('is-admin', !!(currentUser && currentUser.isAdmin) && !window._admSvc);
            if (currentUser && currentUser.isAdmin) { if (typeof adminInit === 'function') adminInit(); else kpLoadAdmin().then(() => adminInit()).catch(() => {}); }
            const chip = document.getElementById('walletChip');
            const authBtn = document.getElementById('authActionBtn');
            const drawerUserBox = document.getElementById('drawerUserBox');
            const drawerFoot = document.getElementById('drawerFoot');
            const heroRight = document.getElementById('heroRight');
            const profileGuest = document.getElementById('profileGuest');
            const profileAuthed = document.getElementById('profileAuthed');

            drawerUserBox.textContent = '';
            heroRight.textContent = '';

            if (currentUser) {
                const balLabel = currentUser.isAdmin ? 'Bure' : currentUser.isUnlimited ? 'Unlimited' : String(currentUser.coins);
                chip.textContent = balLabel;
                chip.style.display = 'inline-block';
                authBtn.style.display = 'none';
                drawerFoot.style.display = 'flex';
                document.getElementById('walletHeroBalance').textContent = balLabel;

                const pName = document.createElement('div');
                pName.style.fontWeight = '700';
                pName.style.fontSize = '0.9rem';
                pName.textContent = currentUser.fullName;
                const pMail = document.createElement('div');
                pMail.style.fontSize = '0.76rem';
                pMail.style.color = '#64748b';
                pMail.textContent = currentUser.email || currentUser.phone;
                const pBal = document.createElement('div');
                pBal.className = 'mono';
                pBal.style.fontSize = '0.78rem';
                pBal.style.fontWeight = '700';
                pBal.style.color = '#0f766e';
                pBal.style.marginTop = '4px';
                pBal.textContent = `Salio: ${balLabel}`;
                drawerUserBox.append(pName, pMail, pBal);

                const hLabel = document.createElement('div');
                hLabel.style.fontSize = '0.75rem';
                hLabel.style.color = '#99f6e4';
                hLabel.textContent = 'Salio Lako';
                const hVal = document.createElement('div');
                hVal.className = 'mono';
                hVal.style.fontSize = '1.15rem';
                hVal.style.fontWeight = '700';
                hVal.style.color = '#fcd34d';
                hVal.textContent = balLabel;
                if (!currentUser.isUnlimited) { const c = document.createElement('span'); c.className = 'mcoin'; c.style.cssText = 'width:1.1em;height:1.1em;margin-right:6px;vertical-align:-0.2em'; hVal.prepend(c); }
                heroRight.append(hLabel, hVal);

                profileGuest.style.display = 'none';
                profileAuthed.style.display = 'block';
                document.getElementById('profName').textContent = currentUser.fullName;
                if (currentUser.verified) document.getElementById('profName').insertAdjacentHTML('beforeend', '<svg width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="Imethibitishwa" style="vertical-align:-3px;margin-left:4px;flex:0 0 auto"><path fill="#0a5c99" transform="translate(0 1.5)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#1d9bf0" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#63c3ff" transform="translate(12 11.4) scale(.8) translate(-12 -12)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l3 3 5.6-6"/></svg>');
                { const _av = document.getElementById('profAvatar'); _av.textContent = ''; if (currentUser.avatar) { const _im = document.createElement('img'); _im.src = currentUser.avatar; _im.alt = ''; _av.appendChild(_im); } else _av.textContent = String(currentUser.fullName || '?').trim().charAt(0).toUpperCase(); }
                { const _c = document.getElementById('pfChips'); if (_c) { _c.textContent = ''; const _a = (t, c) => { const e = document.createElement('span'); e.textContent = t; if (c) e.className = c; _c.appendChild(e); };
                    if (currentUser.isAdmin) _a('★ Admin', 'gold'); else if (currentUser.isUnlimited) _a('∞ Unlimited', 'gold'); else _a(String(currentUser.coins) + ' Karata');
                    if (currentUser.createdAt) _a('Tangu ' + fmtDate(currentUser.createdAt)); } }
                profileExtrasDraw();
                if (typeof aMePaint === 'function') aMePaint();
                document.getElementById('profEmail').textContent = [currentUser.email, currentUser.phone].filter(Boolean).join(' · ');
                document.getElementById('profBalance').textContent = balLabel;
                const _pi = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v || '—'; };
                _pi('pfiName', currentUser.fullName); _pi('pfiPhone', localPhone(currentUser.phone)); _pi('pfiMail', currentUser.email);
                _pi('pfiSince', currentUser.createdAt ? fmtDate(currentUser.createdAt) : '—');
                document.getElementById('tin_gen_btn').textContent = kpGenLbl('TIN', 'tin');
                document.getElementById('bl_gen_btn').textContent = kpGenLbl('License', 'bl');
                const nidaBtn = document.getElementById('nida_gen_btn');
                if (nidaBtn) nidaBtn.textContent = kpGenLbl('NIDA', 'nida');
            } else {
                chip.style.display = 'none';
                authBtn.style.display = 'inline-block';
                drawerFoot.style.display = 'none';
                document.getElementById('walletHeroBalance').textContent = '0';

                const dBtn = document.createElement('button');
                dBtn.className = 'btn btn-gen';
                dBtn.style.minHeight = '40px';
                dBtn.style.fontSize = '0.8rem';
                dBtn.textContent = 'Fungua Akaunti';
                dBtn.onclick = () => { toggleDrawer(false); openAuthModal('register'); };
                drawerUserBox.appendChild(dBtn);

                const hBtn = document.createElement('button');
                hBtn.className = 'btn-gold';
                hBtn.textContent = 'Jisajili';
                hBtn.onclick = () => openAuthModal('register');
                heroRight.appendChild(hBtn);

                profileGuest.style.display = 'block';
                profileAuthed.style.display = 'none';
                document.getElementById('tin_gen_btn').textContent = kpGenLbl('TIN', 'tin');
                document.getElementById('bl_gen_btn').textContent = kpGenLbl('License', 'bl');
                const nidaBtn2 = document.getElementById('nida_gen_btn');
                if (nidaBtn2) nidaBtn2.textContent = kpGenLbl('NIDA', 'nida');
            }
            { /* Arifa zinahitaji login: tab ya Notifications inaonekana kwa aliyelogin tu */
                const on = !!currentUser, nav = document.querySelector('.bnav-btn[data-view="notif"]');
                if (nav) nav.style.display = on ? '' : 'none';
                const wab = document.getElementById('bnavWaBtn'); if (wab) wab.style.display = on ? 'none' : '';   /* mgeni anaona Chat nasi mahali pa Notifications */
                if (!on && document.getElementById('notif-panel').classList.contains('active')) switchView('home');
            }
            try { if (window.spRefreshBtnLabels) window.spRefreshBtnLabels(); } catch (e) {}
            try { if (window.oeHomeSync) window.oeHomeSync(currentUser); } catch (e) {}
            try { if (window.onUserUiUpdated) window.onUserUiUpdated(); } catch (e) {}
        }

        async function logoutUser() {
            try {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'include', headers: authHeaders() });
            } catch (e) {}
            saveSessionToken(null);
            currentUser = null;
            startFreshDocument('tin');
            startFreshDocument('bl');
            updateUserUI();
            showNotice('Umetoka kwenye akaunti.');
        }

        async function submitAuth() {
            if (window.authBusy) return;
            window.authBusy = true;
            try { await submitAuthInner(); }
            catch (e) { const el = document.getElementById('authErrorMsg'); el.textContent = 'Imeshindwa. Angalia mtandao kisha jaribu tena.'; el.style.display = 'block'; }
            finally { window.authBusy = false; wmLoading(false); }
        }
        async function submitAuthInner() {
            const errEl = document.getElementById('authErrorMsg');
            errEl.style.display = 'none';
            if (authMode === 'register' && document.getElementById('auth_phone').value.replace(/\D/g, '').length < 9) { errEl.textContent = 'Weka namba ya simu (lazima).'; errEl.style.display = 'block'; return; }
            if (authMode === 'register' && document.getElementById('auth_pass').value.length < 8) { errEl.textContent = 'Nenosiri liwe na angalau herufi 8.'; errEl.style.display = 'block'; return; }
            wmLoading(true, authMode === 'register' ? 'Inafungua akaunti…' : 'Inaingia…', 'Subiri kidogo');
            const devId = await getDeviceId();
            const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
            const body = authMode === 'register'
                ? {
                    fullName: document.getElementById('auth_name').value,
                    phone: document.getElementById('auth_phone').value,
                    email: document.getElementById('auth_email').value,
                    password: document.getElementById('auth_pass').value,
                    deviceId: devId
                }
                : {
                    identifier: document.getElementById('auth_email').value.trim(),
                    password: document.getElementById('auth_pass').value,
                    deviceId: devId
                };

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) {
                errEl.textContent = data.error || 'Imeshindwa.';
                errEl.style.display = 'block';
                return;
            }
            const refEl = document.getElementById('auth_ref');
            if (authMode === 'register' && refEl && refEl.value.trim()) localStorage.setItem('kp_ref', refEl.value.trim());
            saveSessionToken(data.token);
            currentUser = data.user;
            cacheUser(currentUser);
            if (currentUser.phone) document.getElementById('dalipayPhone').value = currentUser.phone;
            closeAuthModal();
            updateUserUI();
            if (data.message) showNotice(data.message, data.bonusAwarded ? 'success' : 'info');
            refreshProfile();
            if (authMode === 'register' && window.kpShowWelcome) { try { window.kpShowWelcome(currentUser); } catch (e) {} }
        }

        /* ---------- Akaunti: forgot / change password / maswali ya usalama / futa akaunti ---------- */
        const ACCT_TITLES = {
            forgot: 'Umesahau Nenosiri',
            edit: 'Hariri Profile', photo: 'Picha ya Profile', chpw: 'Badili Nenosiri', delete: 'Futa Akaunti na Data', done: 'Imekamilika'
        };
        let acctBusy = false;

        function acctError(msg) {
            const el = document.getElementById('acctErr');
            el.textContent = msg || '';
            el.style.display = msg ? 'block' : 'none';
        }
        function setAcctView(view) {
            document.querySelectorAll('#acctModal .acct-view').forEach(el => { el.style.display = el.id === 'acct-' + view ? 'block' : 'none'; });
            document.getElementById('acctTitle').textContent = ACCT_TITLES[view] || '';
            acctError('');
        }
        function resetAcctInputs() {
            document.querySelectorAll('#acctModal input').forEach(el => { if (el.type === 'checkbox') el.checked = false; else el.value = ''; });
        }
        function openAcctModal(view) {
            if (view === 'chpw' && !currentUser) { openAuthModal('login'); return; }
            closeAuthModal();
            resetAcctInputs();
            setAcctView(view);
            document.getElementById('cpInitNote').style.display = 'none';
            if (view === 'delete') document.getElementById('delIdentifierGroup').style.display = currentUser ? 'none' : 'block';
            document.getElementById('acctModal').classList.add('open');
        }
        function closeAcctModal() {
            document.getElementById('acctModal').classList.remove('open');
            resetAcctInputs();
        }
        async function acctPost(url, body, btnId) {
            if (acctBusy) return null;
            acctBusy = true;
            const btn = document.getElementById(btnId);
            if (btn) btn.disabled = true;
            acctError('');
            try {
                const res = await fetch(url, { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), credentials: 'include', body: JSON.stringify(body) });
                let data = {};
                try { data = await res.json(); } catch (e) {}
                return { ok: res.ok, status: res.status, data };
            } catch (e) {
                acctError('Hakuna mtandao. Tafadhali jaribu tena.');
                return null;
            } finally {
                acctBusy = false;
                if (btn) btn.disabled = false;
            }
        }
        const chNum = n => Number(n || 0).toLocaleString('en-US');
        function chAgo(ms) {
            const n = Number(ms); if (!n) return '—';
            const m = Math.floor((Date.now() - n) / 60000);
            if (m < 2) return 'Sasa hivi'; if (m < 60) return 'Dakika ' + m + ' zilizopita';
            const h = Math.floor(m / 60); if (h < 24) return 'Saa ' + h + ' zilizopita';
            const d = Math.floor(h / 24); return d < 30 ? 'Siku ' + d + ' zilizopita' : fmtDate(n);
        }
        /* ================= CHAT (pamoja kwa mtumiaji na admin) ================= */
        const chEsc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const gid = id => document.getElementById(id);
        const chCache = {};
        function chTime(ms) { return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
        function chDay(ms) {
            const sod = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), d = new Date(ms), n = Math.round((sod(new Date()) - sod(d)) / 864e5);
            return n === 0 ? 'Leo' : n === 1 ? 'Jana' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        }
        function chText(t) { return chEsc(t).replace(/\n/g, '<br>'); }
        async function chImgUrl(id) {
            if (chCache[id]) return chCache[id];
            const r = await fetch('/api/support/image/' + id, { headers: authHeaders(), credentials: 'include' });
            if (!r.ok) throw new Error('img');
            return (chCache[id] = URL.createObjectURL(await r.blob()));
        }
        function chHydrate(root) {
            root.querySelectorAll('img[data-mid]:not([data-ok])').forEach(im => {
                im.dataset.ok = '1';
                chImgUrl(im.dataset.mid).then(u => { im.src = u; }).catch(() => { im.alt = 'Picha haipatikani'; });
            });
        }
        function chStick(el) { const b = el.closest('.ch-body'); if (b && b.dataset.stick === '1') b.scrollTop = b.scrollHeight; }
        /* mine = 'user' | 'admin' (upande wa anayeangalia); seen = id ya mwisho ya ujumbe wake uliosomwa na upande wa pili */
        function chBy(m, me) {   // jina la admin + badge juu ya kila ujumbe wa admin (si wa mtumiaji)
            if (m.sender !== 'admin' || m.pending) return '';
            const c = me ? '#0f766e' : '#2563eb', seal = '#1d9bf0', tick = '#ffffff';
            return '<span style="display:flex;align-items:center;font-size:.68rem;font-weight:800;color:' + c + ';opacity:' + (me ? '.92' : '1') + ';margin-bottom:3px">' + (m.by ? chEsc(m.by) + ' · ' : '') + 'KarataPro Msaada<svg width="13" height="13" viewBox="0 0 24 24" role="img" aria-label="Imethibitishwa" style="margin-left:3px"><path fill="#0a5c99" transform="translate(0 1.5)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#1d9bf0" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="#63c3ff" transform="translate(12 11.4) scale(.8) translate(-12 -12)" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="none" stroke="' + tick + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l3 3 5.6-6"/></svg></span>';
        }
        function chHl(html, q) {   // onyesha neno linalotafutwa
            if (!q) return html;
            const re = new RegExp(chEsc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
            return ('>' + html + '<').replace(/>([^<]+)</g, (m0, t) => '>' + t.replace(re, x => '<mark>' + x + '</mark>') + '<').slice(1, -1);
        }
        function chQuote(m, mine, all) {
            if (!m.rp) return '';
            const t = (all || []).find(x => x.id === m.rp);
            const who = !t ? 'Ujumbe' : t.sender === mine ? 'Wewe' : (t.by || (mine === 'user' ? 'KarataPro Msaada' : 'Mteja'));
            const txt = !t ? 'Ujumbe wa awali' : t.del ? 'Ujumbe umefutwa' : (t.body ? t.body.replace(/\s+/g, ' ').slice(0, 80) : (t.img ? 'Picha' : 'Ujumbe'));
            return '<div class="ch-q" data-goto="' + m.rp + '"><b>' + chEsc(who) + '</b><span>' + chEsc(txt) + '</span></div>';
        }
        function chBubbles(msgs, mine, seen, retryFn, opt) {
            opt = opt || {};
            const q = (opt.q || '').toLowerCase();
            let h = '', lastDay = '', lastWho = '';
            if (q) msgs = msgs.filter(m => !m.del && m.body && m.body.toLowerCase().includes(q));
            msgs.forEach(m => {
                const d = chDay(m.at);
                if (d !== lastDay) { h += '<div class="ch-day">' + d + '</div>'; lastDay = d; lastWho = ''; }
                const me = m.sender === mine;
                const who = m.sender + '|' + (m.by || ''), first = who !== lastWho; lastWho = who;   // jina linaonyeshwa mara moja tu kwa kundi
                const num = typeof m.id === 'number';
                const sel = num && opt.sel && opt.sel.has(m.id);
                const tick = !me ? '' : m.pending ? '<i class="ch-t">🕓</i>' : m.fail ? '<i class="ch-t">⚠</i>' : (num && seen >= m.id) ? '<i class="ch-t seen">✓✓</i>' : '<i class="ch-t">✓</i>';
                const attrs = ' class="ch-row ' + (me ? 'me' : 'them') + (first ? ' first' : '') + (m.fail ? ' fail' : '') + (sel ? ' sel' : '') + (m.del ? ' del' : '') + '"' + (num ? ' data-mid="' + m.id + '"' : '') + (m.fail ? ' onclick="' + retryFn + '(\'' + m.id + '\')"' : '');
                const tick2 = opt.selecting && num ? '<span class="ch-ck"></span>' : '';
                if (m.del) {
                    h += '<div' + attrs + '>' + tick2 + '<div class="ch-b ch-gone"><p><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>Ujumbe huu umefutwa</p><span class="ch-meta">' + chTime(m.at) + '</span></div></div>';
                    return;
                }
                const img = m.img ? '<button type="button" class="ch-img" onclick="chLight(this)"><img ' + (m.local ? 'src="' + m.local + '"' : 'data-mid="' + m.id + '" src="' + (chCache[m.id] || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==') + '"') + ' alt="Picha" onload="chStick(this)"></button>' : '';
                h += '<div' + attrs + '>' + tick2 + '<div class="ch-b">' + (first ? chBy(m, me) : '') + chQuote(m, mine, opt.all || msgs) + img + (m.body ? '<p>' + chHl(chText(m.body), opt.q) + '</p>' : '')
                    + '<span class="ch-meta">' + (m.ed ? '<em>imehaririwa</em>' : '') + (m.fail ? 'Imeshindwa · gusa kujaribu tena' : chTime(m.at)) + tick + '</span></div></div>';
            });
            return h;
        }
        function chLight(btn) {
            const im = btn.querySelector('img'); if (!im || !im.src || im.src.startsWith('data:image/gif')) return;
            let L = gid('chLight');
            if (!L) {
                L = document.createElement('div'); L.id = 'chLight'; L.className = 'kp-light';
                L.onclick = chLightClose;
                L.innerHTML = '<button type="button" class="kl-back">\u2039 Rudi</button><div class="kl-stage"><img alt="Picha"></div><button type="button" class="kl-close">\u2715 Funga</button>';
                document.body.appendChild(L);
                L.getBoundingClientRect();
            }
            L.querySelector('img').src = im.src;
            setTimeout(() => L.classList.add('open'), 0);
        }
        function chLightClose() { const L = gid('chLight'); if (L) L.classList.remove('open'); }
        function chImgToDataUrl(file, o) {
            return new Promise((res, rej) => {
                const url = URL.createObjectURL(file), im = new Image();
                im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad')); };
                im.onload = () => {
                    try {
                        let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0, dw, dh;
                        if (o.square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; dw = dh = o.square; }
                        else { const k = Math.min(1, o.maxDim / Math.max(sw, sh)); dw = Math.round(sw * k); dh = Math.round(sh * k); }
                        const draw = (w, h, q) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h); return c.toDataURL('image/jpeg', q); };
                        let q = o.quality, out = draw(dw, dh, q), tries = 0;
                        while (out.length > o.maxChars && tries < 8) { if (q > .45) q -= .1; else { dw = Math.round(dw * .8); dh = Math.round(dh * .8); } out = draw(dw, dh, q); tries++; }
                        URL.revokeObjectURL(url);
                        out.length > o.maxChars ? rej(new Error('big')) : res(out);
                    } catch (e) { rej(e); }
                };
                im.src = url;
            });
        }
        function chGrow(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; }

        /* ---------- Chat ya mtumiaji ---------- */
        const chU = { open: false, msgs: [], pending: [], seen: 0, timer: null, pid: 0, img: null, loaded: false, busy: false };
        const chxU = window.ChatX ? ChatX({
            side: 'user', bodyId: 'chBody', inId: 'chIn',
            getMsgs: () => chU.msgs, setMsgs: a => { chU.msgs = a; },
            render: s => chatRender(!!s),
            notify: (t, bad) => showNotice(t, bad ? 'error' : 'success'),
            del: async (ids, scope) => {
                const r = await fetch('/api/support/messages/delete', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), credentials: 'include', body: JSON.stringify({ ids, scope }) });
                const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Imeshindwa kufuta.');
            },
            edit: async (id, body) => {
                const r = await fetch('/api/support/messages/' + id + '/edit', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), credentials: 'include', body: JSON.stringify({ body }) });
                const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Imeshindwa kuhariri.'); return d.message;
            },
            clear: async () => {
                const r = await fetch('/api/support/clear', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), credentials: 'include', body: '{}' });
                const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Imeshindwa kufuta chat.');
            }
        }) : null;
        const CH_QUICK = ['Nimelipa lakini Karata hazijaingia', 'Siwezi kuingia kwenye akaunti', 'Nina swali kuhusu huduma', 'Hati yangu ina tatizo'];
        function chatOpen() {
            if (!currentUser) { setTimeout(() => { switchView('home'); openAuthModal('login'); }, 0); return; }
            if (currentUser.isAdmin && !window._admSvc) { /* admin anatumia tab ya Chat kwenye Admin Panel */ }
            chU.open = true; chU.loaded = false; chBadgeSet(0); if (chxU) chxU.reset();
            chatRender(true); chatPoll(true);
            clearInterval(chU.timer); chU.len = -1; chU.gap = 6000; chU.skip = 0; chU.timer = setInterval(() => { if (document.hidden) return; if (chU.msgs.length !== chU.len) { chU.len = chU.msgs.length; chU.gap = 6000; chU.skip = 0; } if (++chU.skip * 6000 < chU.gap) return; chU.skip = 0; chU.gap = Math.min(30000, chU.gap + 6000); chatPoll(false); }, 6000);
        }
        function chatClose() { chU.open = false; clearInterval(chU.timer); }
        function chatLast() { return chU.msgs.reduce((m, x) => Math.max(m, x.id), 0); }
        function chatMerge(list) { return chxMerge(chU.msgs, list); }
        async function chatPoll(first) {
            if (!chU.open || (document.hidden && !first)) return;
            try {
                const r = await fetch('/api/support/messages?after=' + (first ? 0 : chatLast()) + '&since=' + (first ? 0 : chxSince(chU.msgs)), { headers: authHeaders(), credentials: 'include' });
                const d = await r.json().catch(() => ({}));
                if (!r.ok) { if (first) { gid('chBody').innerHTML = '<div class="ch-empty"><b>Chat haipatikani sasa</b><span>' + chEsc(d.error || 'Jaribu tena baadaye.') + '</span></div>'; } return; }
                const before = chU.msgs.length, seenBefore = chU.seen;
                if (first) chU.msgs = [];
                const changed = chatMerge(d.messages || []); chU.seen = d.readUpTo || 0; chU.loaded = true;
                if (first || changed || chU.seen !== seenBefore) chatRender(first || chU.msgs.length > before);
            } catch (e) { /* mtandao: jaribu tena kwenye poll inayofuata */ }
        }
        function chatRender(stick) {
            const body = gid('chBody'); if (!body) return;
            const near = body.scrollHeight - body.scrollTop - body.clientHeight < 140;
            const all = chU.msgs.concat(chU.pending);
            let h = chBubbles(all, 'user', chU.seen, 'chatRetry', chxU ? chxU.opt() : null);
            if (!all.length) h = chU.loaded ? '<div class="ch-empty"><span class="ch-eic">💬</span><b>Karibu KarataPro Msaada</b><span>Andika tatizo lako hapa na admin atakujibu. Unaweza pia kutuma picha (mfano screenshot ya muamala).</span></div>' : '<div class="ch-empty"><div class="a-spin"></div></div>';
            body.innerHTML = h; body.dataset.stick = (stick || near) ? '1' : '0';
            if (stick || near) body.scrollTop = body.scrollHeight;
            chHydrate(body);
            if (chxU) chxU.after();
            const q = gid('chQuick'); if (q) { q.style.display = all.length ? 'none' : ''; if (!q.innerHTML) q.innerHTML = CH_QUICK.map((t, i) => '<button type="button" onclick="chatQuick(' + i + ')">' + chEsc(t) + '</button>').join(''); }
        }
        function chatQuick(i) { const ta = gid('chIn'); ta.value = CH_QUICK[i]; chGrow(ta); ta.focus(); }
        function chatKey(e) { if (e.key === 'Escape' && chxU && chxU.editing) { chxU.reset(); gid('chIn').value = ''; chGrow(gid('chIn')); return; } if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); chatSend(); } }
        async function chatPick(inp) {
            const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
            try { chU.img = await chImgToDataUrl(f, { maxDim: 1280, quality: .75, maxChars: 1000000 }); chatPrev(); }
            catch (e) { showNotice('Picha hii imeshindwa kusomwa au ni kubwa mno.', 'error'); }
        }
        function chatPrev() {
            const p = gid('chPrev'); if (!p) return;
            p.style.display = chU.img ? 'flex' : 'none';
            p.innerHTML = chU.img ? '<div><img src="' + chU.img + '" alt=""><button type="button" aria-label="Ondoa picha" onclick="chU.img=null;chatPrev()">&times;</button></div>' : '';
        }
        function chatSend(e) {
            if (e) e.preventDefault();
            const ta = gid('chIn'), body = ta.value.trim(), image = chU.img;
            if (chxU && chxU.editing) { chxU.submitEdit(body); return false; }
            if (!body && !image) return false;
            const rp = chxU ? chxU.takeReply() : 0;
            const tmp = { id: 'p' + (++chU.pid), sender: 'user', body, img: !!image, local: image, at: Date.now(), pending: true, rp };
            chU.pending.push(tmp); ta.value = ''; chU.img = null; chGrow(ta); chatPrev(); chatRender(true);
            chatDeliver(tmp, body, image);
            return false;
        }
        async function chatDeliver(tmp, body, image) {
            try {
                const r = await fetch('/api/support/send', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), credentials: 'include', body: JSON.stringify({ body, image, replyTo: tmp.rp || 0 }) });
                const d = await r.json().catch(() => ({}));
                if (!r.ok) throw new Error(d.error || 'Imeshindwa kutuma.');
                chU.pending = chU.pending.filter(x => x !== tmp); chatMerge([d.message]); chatRender(true);
            } catch (err) {
                tmp.pending = false; tmp.fail = true; chatRender(true); showNotice(err.message || 'Imeshindwa kutuma.', 'error');
            }
        }
        function chatRetry(id) {
            const t = chU.pending.find(x => x.id === id); if (!t) return;
            t.fail = false; t.pending = true; chatRender(true); chatDeliver(t, t.body, t.local);
        }
        /* Alama ya ujumbe ambao haujasomwa (Profile + bottom nav) */
        function chBadgeSet(n) {
            ['bnavProfBadge', 'pfChatBadge', 'chatTopBadge', 'kpHubChatBadge'].forEach(id => { const e = gid(id); if (e) { e.textContent = n > 9 ? '9+' : String(n); e.style.display = n ? '' : 'none'; } });
        }
        async function chBadgePoll() {
            if (!currentUser || currentUser.isAdmin || document.hidden) return;
            if (chU.open) { chBadgeSet(0); return; }
            try {
                const r = await fetch('/api/support/unread', { headers: authHeaders(), credentials: 'include' });
                if (r.ok) chBadgeSet((await r.json()).unread || 0);
            } catch (e) {}
        }
        setInterval(() => { if (!document.hidden) chBadgePoll(); }, 600000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { chBadgePoll(); if (chU.open) chatPoll(false); } });

        /* ---------- Picha ya profile ---------- */
        let phData = null;
        function phInitial() { return String((currentUser && currentUser.fullName) || '?').trim().charAt(0).toUpperCase(); }
        function phDraw(src) {
            const el = gid('phAv'); if (!el) return;
            el.innerHTML = src ? '<img src="' + src + '" alt="Picha ya profile">' : phInitial();
            gid('phRemove').style.display = (currentUser && currentUser.avatar && !phData) ? '' : 'none';
            gid('phSave').style.display = phData ? '' : 'none';
        }
        function openAvatarEdit() {
            if (!currentUser) { openAuthModal('login'); return; }
            openAcctModal('photo'); phData = null; phDraw(currentUser.avatar);
        }
        async function avatarPick(inp) {
            const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
            try { phData = await chImgToDataUrl(f, { square: 256, quality: .85, maxChars: 190000 }); phDraw(phData); acctError(''); }
            catch (e) { acctError('Picha hii imeshindwa kusomwa. Jaribu picha nyingine.'); }
        }
        async function avatarSave(remove) {
            const r = await acctPost('/api/auth/avatar', remove ? { remove: true } : { image: phData }, remove ? 'phRemove' : 'phSave');
            if (!r) return;
            if (!r.ok) { acctError(r.data.error || 'Imeshindwa kuhifadhi picha.'); return; }
            currentUser = r.data.user; cacheUser(currentUser); updateUserUI(); closeAcctModal();
            showNotice(r.data.message || 'Imehifadhiwa.', 'success');
        }

        /* ---------- Takwimu na ukamilifu wa Profile ---------- */
        let pfStats = null;
        async function pfStatsLoad() {
            if (!currentUser) return;
            if (!pfStats || pfStats.uid !== currentUser.id) { const old = kpCache('stats'); if (old) { pfStats = old; profileExtrasDraw(); } }
            try {
                const r = await fetch('/api/auth/stats', { headers: authHeaders(), credentials: 'include' });
                if (r.ok) { pfStats = await r.json(); pfStats.uid = currentUser.id; kpCache('stats', pfStats); profileExtrasDraw(); }
            } catch (e) {}
        }
        function profileExtrasDraw() {
            const u = currentUser, done = gid('pfDone'), st = gid('pfStats'); if (!u || !done || !st) return;
            const items = [
                { ok: String(u.fullName || '').trim().length >= 2, t: 'Jina kamili', go: 'openProfileEdit()' },
                { ok: !!u.phone, t: 'Namba ya simu', go: 'openProfileEdit()' },
                { ok: !!u.email, t: 'Barua pepe', go: 'openProfileEdit()' },
                { ok: !!u.avatar, t: 'Picha ya profile', go: 'openAvatarEdit()' }
            ];
            const n = items.filter(i => i.ok).length, pct = Math.round(n / items.length * 100), miss = items.filter(i => !i.ok);
            done.className = 'pf-done' + (pct === 100 ? ' full' : '');
            done.innerHTML = '<div class="pf-done-h"><b>' + (pct === 100 ? 'Profile yako imekamilika ✓' : 'Kamilisha profile yako') + '</b><span>' + pct + '%</span></div><div class="pf-bar"><i style="width:' + pct + '%"></i></div>'
                + (miss.length ? '<div class="pf-miss">' + miss.map(i => '<button type="button" onclick="' + i.go + '">+ ' + i.t + '</button>').join('') + '</div>' : '');
            const s = pfStats || {}, by = s.byType || {}, tot = Math.max(1, s.docs || 0);
            const days = u.isUnlimited ? Math.max(1, Math.ceil((Number(u.unlimitedUntil) - Date.now()) / 864e5)) : 0;
            const tile = (c, l, v, sub) => '<div class="pf-st ' + c + '"><small>' + l + '</small><b>' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
            const bar = (k, l, col) => '<div class="pf-bar2"><span>' + l + '</span><i><u style="width:' + Math.round((by[k] || 0) / tot * 100) + '%;background:' + col + '"></u></i><b>' + (by[k] || 0) + '</b></div>';
            st.innerHTML = '<div class="pf-st-g">' + tile('a', 'Hati zote', pfStats ? chNum(s.docs) : '…', s.lastDocAt ? 'Ya mwisho: ' + chAgo(s.lastDocAt) : '')
                + tile('b', 'Ulizotumia', pfStats ? 'TZS ' + chNum(s.spent) : '…', pfStats ? 'Manunuzi ' + chNum(s.purchases) : '')
                + tile('c', u.isUnlimited ? 'Unlimited' : 'Salio', u.isAdmin ? 'Bure' : u.isUnlimited ? 'Siku ' + days : chNum(u.coins) + ' Karata', u.isUnlimited ? 'Zimebaki' : '')
                + tile('d', 'Mwanachama', u.createdAt ? fmtDate(u.createdAt) : '—', u.createdAt ? chAgo(u.createdAt) : '') + '</div>'
                + (pfStats && s.docs ? '<div class="pf-split"><h4>Hati ulizotengeneza</h4>' + bar('tin', 'TIN', '#2563eb') + bar('bl', 'Leseni', '#7c3aed') + bar('sticker', 'Sticker', '#ea580c') + bar('nida', 'NIDA', '#059669') + bar('cardcopy', 'Nakala Kadi', '#0f766e') + bar('wakala', 'Wakala', '#be123c') + bar('nauli', 'Nauli', '#b45309') + bar('tozo', 'Tozo', '#334155') + bar('passport', 'Passport', '#0369a1') + bar('sigstamp', 'Sahihi', '#3730a3') + bar('idcard', 'ID Kadi', '#047857') + '</div>' : '');
        }

        /* ---------- Hariri Profile ---------- */
        function openProfileEdit() {
            if (!currentUser) { openAuthModal('login'); return; }
            openAcctModal('edit');
            document.getElementById('pe_name').value = currentUser.fullName || '';
            document.getElementById('pe_phone').value = localPhone(currentUser.phone) === '—' ? '' : localPhone(currentUser.phone);
            const em = document.getElementById('pe_email');
            em.value = currentUser.email || '';
            em.disabled = !!currentUser.isAdmin;
            document.getElementById('pe_adminNote').style.display = currentUser.isAdmin ? 'block' : 'none';
            peChanged();
        }
        function peNorm(p) { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('255') && d.length === 12 ? '0' + d.slice(3) : (d.length === 9 ? '0' + d : d); }
        function peChanged() {
            const n = document.getElementById('pe_name').value.trim();
            { const _p = document.getElementById('pe_av'); if (currentUser && currentUser.avatar) _p.innerHTML = '<img src="' + currentUser.avatar + '" alt="" style="width:100%;height:100%;object-fit:cover">'; else _p.textContent = (n.charAt(0) || '?').toUpperCase(); }
            if (!currentUser) return;
            const phoneCh = peNorm(document.getElementById('pe_phone').value) !== peNorm(currentUser.phone);
            const mailCh = document.getElementById('pe_email').value.trim().toLowerCase() !== String(currentUser.email || '').toLowerCase();
            document.getElementById('pe_pwGroup').style.display = (phoneCh || mailCh) ? 'block' : 'none';
        }
        async function acctSaveProfile() {
            const name = document.getElementById('pe_name').value.trim(), phone = document.getElementById('pe_phone').value.trim(), email = document.getElementById('pe_email').value.trim();
            if (name.length < 2) { acctError('Jaza jina kamili.'); return; }
            if (!/^(\+?255|0)?[67]\d{8}$/.test(phone.replace(/[\s-]/g, ''))) { acctError('Weka namba sahihi ya simu (mfano 0754123456).'); return; }
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { acctError('Barua pepe si sahihi.'); return; }
            const pw = document.getElementById('pe_pw').value, needPw = document.getElementById('pe_pwGroup').style.display !== 'none';
            if (needPw && !pw) { acctError('Weka nenosiri lako la sasa ili kuthibitisha.'); return; }
            const r = await acctPost('/api/auth/update-profile', { fullName: name, phone, email, currentPassword: needPw ? pw : '' }, 'peBtn');
            if (!r) return;
            if (!r.ok) { acctError(r.data.error || 'Imeshindwa kuhifadhi.'); return; }
            currentUser = r.data.user;
            cacheUser(currentUser);
            updateUserUI();
            closeAcctModal();
            showNotice(r.data.message || 'Profile imehifadhiwa.', 'success');
        }
        async function acctChangePassword() {
            const o = document.getElementById('cp_old').value, n1 = document.getElementById('cp_new').value, n2 = document.getElementById('cp_new2').value;
            if (!o) { acctError('Weka nenosiri la sasa.'); return; }
            if (n1.length < 8) { acctError('Nenosiri jipya liwe na angalau herufi 8.'); return; }
            if (n1 !== n2) { acctError('Manenosiri mapya hayafanani.'); return; }
            const r = await acctPost('/api/auth/change-password', { currentPassword: o, newPassword: n1 }, 'cpBtn');
            if (!r) return;
            if (!r.ok) { acctError(r.data.error || 'Imeshindwa.'); return; }
            closeAcctModal();
            if (currentUser) { currentUser.mustChangePassword = false; cacheUser(currentUser); }
            showNotice('Nenosiri limebadilishwa.', 'success');
        }
        async function acctDeleteAccount() {
            const identifier = currentUser ? (currentUser.phone || currentUser.email) : document.getElementById('del_identifier').value.trim();
            const password = document.getElementById('del_pass').value;
            if (!identifier) { acctError('Weka namba ya simu au barua pepe.'); return; }
            if (!password) { acctError('Weka nenosiri lako.'); return; }
            if (!document.getElementById('del_confirm').checked) { acctError('Tiki kisanduku kuthibitisha kufuta akaunti.'); return; }
            const r = await acctPost('/api/auth/delete-account', { identifier, password, confirm: true }, 'delBtn');
            if (!r) return;
            if (!r.ok) { acctError(r.data.error || 'Imeshindwa.'); return; }
            saveSessionToken(null);
            currentUser = null;
            startFreshDocument('tin');
            startFreshDocument('bl');
            updateUserUI();
            resetAcctInputs();
            document.getElementById('acctDoneText').textContent = 'Akaunti yako na data zako zimefutwa kabisa. Asante kwa kutumia KarataPro.';
            setAcctView('done');
            switchView('home');
        }

        let initPwPrompted = false;
        async function refreshProfile() {
            let res;
            try {
                res = await fetch('/api/auth/me', { headers: authHeaders(), credentials: 'include' });
            } catch (e) { return; } // mtandao umekatika: baki ndani ya akaunti
            if (!res.ok) {
                if (res.status === 401 || res.status === 403) {
                    saveSessionToken(null);
                    currentUser = null;
                    updateUserUI();
                }
                return;
            }
            const data = await res.json();
            currentUser = data.user;
            cacheUser(currentUser);
            if (currentUser.phone && !document.getElementById('dalipayPhone').value) {
                document.getElementById('dalipayPhone').value = currentUser.phone;
            }
            updateUserUI();
            if (currentUser.mustChangePassword && !initPwPrompted) {
                initPwPrompted = true;
                openAcctModal('chpw');
                document.getElementById('cpInitNote').style.display = 'block';
            }

            renderPaymentsTable(data.payments || []);
            renderGenerationsTable(data.generations || []);
        }

        /* ---------- Historia, maelezo na chaguo la mtandao ---------- */
        const PAY_STATUS = {
            completed: { label: 'Imekamilika', cls: 'ok' },
            pending: { label: 'Inasubiri', cls: 'wait' },
            failed: { label: 'Imeshindwa', cls: 'fail' }
        };
        const DOC_TYPES = { tin: 'TIN Certificate', bl: 'Business License', sticker: 'Sticker', nida: 'Copy ya NIDA', cardcopy: 'Nakala ya Kadi', wakala: 'Bango la Wakala', nauli: 'Stika ya Nauli', tozo: 'Bango la Tozo', passport: 'Passport Size', sigstamp: 'Sahihi & Muhuri', idcard: 'Kadi ya Kazi' };
        const ICON_PATHS = {
            ok: '<polyline points="20 6 9 17 4 12"/>',
            wait: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
            fail: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
            tin: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="m9 15 2 2 4-4"/>',
            nida: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2.2 3-2.2s2.5.7 3 2.2M14 9.5h4M14 12.5h4"/>',
            sticker: '<path d="M4 4h12l4 4v12H4z"/><path d="M16 4v4h4"/><rect x="7.5" y="11" width="5" height="5" rx="1"/>',
            bl: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
            go: '<polyline points="9 18 15 12 9 6"/>',
            spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>'
        };
        const icon = (n, s = 18) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[n] || ICON_PATHS.tin) + '</svg>';
        function mk(tag, cls, text) {
            const e = document.createElement(tag);
            if (cls) e.className = cls;
            if (text != null) e.textContent = text;
            return e;
        }
        function badge(cls, text) { return mk('span', 'badge ' + cls, text); }
        function fmtTzs(n) { return 'TZS ' + Number(n || 0).toLocaleString('en-US'); }
        function fmtDate(ms, withTime) {
            const n = Number(ms);
            if (!n) return '—';
            const d = new Date(n);
            const opts = { day: '2-digit', month: 'short', year: 'numeric' };
            if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
            try { return d.toLocaleString('sw-TZ', opts); } catch (e) { return d.toLocaleDateString(); }
        }
        function localPhone(p) {
            const d = String(p || '').replace(/\D/g, '');
            return d.startsWith('255') && d.length === 12 ? '0' + d.slice(3) : (p || '—');
        }
        function bindRow(tr, fn) {
            tr.tabIndex = 0;
            tr.setAttribute('role', 'button');
            tr.addEventListener('click', fn);
            tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
        }
        function goCell() { const td = mk('td', 'tx-go'); td.innerHTML = icon('go', 16); return td; }
        function emptyRow(tb, text) {
            const tr = mk('tr'); const td = mk('td', 'tx-empty', text);
            td.colSpan = 4; tr.appendChild(td); tb.appendChild(tr);
        }
        function firstCell(icoCls, iconName, title, sub) {
            const td = mk('td'); const cell = mk('div', 'tx-cell');
            const ico = mk('span', 'tx-ico ' + icoCls); ico.innerHTML = icon(iconName);
            const txt = mk('div'); txt.append(mk('div', 'tx-title', title), mk('div', 'tx-sub', sub));
            cell.append(ico, txt); td.appendChild(cell);
            return td;
        }

        let lastPayments = [];
        function renderPaymentsTable(list) {
            lastPayments = list;
            const tb = document.getElementById('paymentsTbody');
            tb.textContent = '';
            document.getElementById('payCount').textContent = list.length + (list.length === 1 ? ' muamala' : ' miamala');
            if (!list.length) { emptyRow(tb, 'Hakuna malipo bado.'); return; }
            list.forEach(p => {
                const st = PAY_STATUS[p.status] || { label: String(p.status || '—'), cls: 'neutral' };
                const tr = mk('tr', 'tx-row ' + st.cls);
                const coins = Number(p.coins_awarded || 0);
                const amt = mk('td', 'text-right mono tx-amt', Number(p.amount_tzs) ? Number(p.amount_tzs).toLocaleString('en-US') : (coins > 0 ? '+' : '') + coins.toLocaleString('en-US') + ' Karata');
                const tdSt = mk('td'); tdSt.appendChild(badge(st.cls, st.label));
                tr.append(firstCell(st.cls, st.cls === 'neutral' ? 'wait' : st.cls, String(p.package_label || 'Malipo'), fmtDate(p.created_at, true)), amt, tdSt, goCell());
                bindRow(tr, () => openTxModal('pay', p));
                tb.appendChild(tr);
            });
        }
        function renderGenerationsTable(list) {
            const tb = document.getElementById('generationsTbody');
            tb.textContent = '';
            document.getElementById('docCount').textContent = list.length + ' hati';
            if (!list.length) { emptyRow(tb, 'Bado hujatengeneza hati.'); return; }
            list.forEach(g => {
                const type = DOC_TYPES[g.doc_type] ? g.doc_type : 'tin';
                const spent = Number(g.coins_spent || 0);
                const tr = mk('tr', 'tx-row ' + type);
                const tdType = mk('td'); tdType.appendChild(badge(type, DOC_TYPES[type]));
                const tdCost = mk('td', 'text-right'); tdCost.appendChild(spent > 0 ? badge('coins', '-' + spent + ' Karata') : badge('unl', 'Unlimited'));
                tr.append(firstCell(type, type, String(g.doc_label || DOC_TYPES[type]), fmtDate(g.created_at, true)), tdType, tdCost, goCell());
                bindRow(tr, () => openTxModal('doc', g));
                tb.appendChild(tr);
            });
        }

        function addDetail(dl, label, value) {
            const row = mk('div', 'tx-item'); const dd = mk('dd');
            if (value instanceof Node) dd.appendChild(value); else dd.textContent = String(value);
            row.append(mk('dt', null, label), dd); dl.appendChild(row);
        }
        function openTxModal(kind, it) {
            const hero = document.getElementById('txHero'), dl = document.getElementById('txList');
            const note = document.getElementById('txNote'), act = document.getElementById('txActions');
            [hero, dl, note, act].forEach(el => { el.textContent = ''; });
            note.className = '';
            const heroIco = (cls, name) => { const i = mk('div', 'tx-ico ' + cls); i.innerHTML = icon(name, 26); return i; };
            if (kind === 'pay') {
                const st = PAY_STATUS[it.status] || { label: String(it.status || '—'), cls: 'neutral' };
                document.getElementById('txModalTitle').textContent = 'Maelezo ya Muamala';
                hero.append(heroIco(st.cls, st.cls === 'neutral' ? 'wait' : st.cls), mk('div', 'tx-hero-amt mono', Number(it.amount_tzs) ? fmtTzs(it.amount_tzs) : (Number(it.coins_awarded) > 0 ? '+' : '') + Number(it.coins_awarded || 0) + ' Karata'), badge(st.cls, st.label));
                const ref = mk('span', 'mono', String(it.reference || '—'));
                const cp = mk('button', 'mini-btn', 'Nakili'); cp.type = 'button';
                cp.onclick = () => {
                    const done = () => { cp.textContent = 'Imenakiliwa'; setTimeout(() => { cp.textContent = 'Nakili'; }, 1500); };
                    if (navigator.clipboard) navigator.clipboard.writeText(String(it.reference || '')).then(done, () => {}); 
                };
                const refWrap = mk('span'); refWrap.style.cssText = 'display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;';
                refWrap.append(ref, cp);
                addDetail(dl, 'Namba ya muamala', refWrap);
                addDetail(dl, 'Kifurushi', String(it.package_label || '—'));
                const days = Number(it.unlimited_days || 0), coins = Number(it.coins_awarded || 0);
                addDetail(dl, 'Utapata', days > 0 ? 'Unlimited · Siku ' + days : coins + ' Karata (~Hati ' + Math.floor(coins / genCost) + ')');
                if (Number(it.amount_tzs)) addDetail(dl, 'Kiasi', fmtTzs(it.amount_tzs));
                addDetail(dl, 'Namba ya simu', localPhone(it.phone_number));
                addDetail(dl, 'Hali', badge(st.cls, st.label));
                addDetail(dl, 'Ulianza', fmtDate(it.created_at, true));
                if (Number(it.completed_at)) addDetail(dl, 'Ulikamilika', fmtDate(it.completed_at, true));
                const notes = {
                    ok: 'Malipo yamethibitishwa na salio lako lilisasishwa.',
                    wait: 'Ombi la malipo limetumwa kwenye simu yako. Weka PIN ili kukamilisha.',
                    fail: 'Malipo haya hayakukamilika na Karata hazikuongezwa. Kama pesa ilikatwa, wasiliana nasi ukitutumia namba ya muamala hapo juu.'
                };
                if (notes[st.cls]) { note.className = 'tx-note ' + st.cls; note.textContent = notes[st.cls]; }
                if (st.cls === 'wait') {
                    const b = mk('button', 'btn btn-gen', 'Angalia Hali Sasa'); b.type = 'button';
                    b.onclick = () => checkPaymentStatus(it.reference, b);
                    act.appendChild(b);
                } else if (st.cls === 'fail') {
                    const retry = mk('button', 'btn btn-gen', 'Jaribu Tena'); retry.type = 'button';
                    retry.onclick = () => { closeTxModal(); switchView('wallet'); };
                    const help = mk('button', 'btn btn-soft', 'Wasiliana Nasi'); help.type = 'button';
                    help.onclick = () => { closeTxModal(); openContactModal(); };
                    act.append(retry, help);
                }
            } else {
                const type = DOC_TYPES[it.doc_type] ? it.doc_type : 'tin';
                const spent = Number(it.coins_spent || 0);
                document.getElementById('txModalTitle').textContent = 'Maelezo ya Hati';
                hero.append(heroIco(type, type), mk('div', 'tx-hero-amt', DOC_TYPES[type]), spent > 0 ? badge('coins', '-' + spent + ' Karata') : badge('unl', 'Unlimited'));
                addDetail(dl, 'Aina ya hati', badge(type, DOC_TYPES[type]));
                addDetail(dl, 'Jina / Maelezo', String(it.doc_label || '—'));
                addDetail(dl, 'Gharama', spent > 0 ? spent + ' Karata' : 'Karata 0 (Unlimited)');
                addDetail(dl, 'Tarehe', fmtDate(it.created_at, true));
                if (it.id != null) addDetail(dl, 'Namba ya hati', '#' + it.id);
            }
            document.getElementById('txModal').classList.add('open');
        }
        function closeTxModal() { document.getElementById('txModal').classList.remove('open'); }
        async function checkPaymentStatus(ref, btn) {
            btn.disabled = true; btn.textContent = 'Inaangalia...';
            try {
                const r = await fetch('/api/payments/status/' + encodeURIComponent(ref), { headers: authHeaders(), credentials: 'include' });
                if (r.ok) {
                    const d = await r.json();
                    if (d.user) { currentUser = d.user; updateUserUI(); }
                    await refreshProfile();
                    const upd = lastPayments.find(x => x.reference === ref);
                    if (upd) { openTxModal('pay', upd); return; }
                }
            } catch (e) {}
            btn.disabled = false; btn.textContent = 'Angalia Hali Sasa';
        }
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTxModal(); });

        const NETWORKS = [
            { key: 'auto', value: '', name: 'Otomatiki', sub: 'Chagua mwenyewe au tuache tuchague' },
            { key: 'mpesa', value: 'Mpesa', name: 'M-Pesa', sub: 'Vodacom', mark: 'M' },
            { key: 'mixx', value: 'Tigo', name: 'Mixx by Yas', sub: 'Tigo Pesa', mark: 'Mx' },
            { key: 'airtel', value: 'Airtel', name: 'Airtel Money', sub: 'Airtel', mark: 'a' },
            { key: 'halo', value: 'Halopesa', name: 'HaloPesa', sub: 'Halotel', mark: 'H' },
            { key: 'azam', value: 'Azampesa', name: 'AzamPesa', sub: 'Azam', mark: 'Az' }
        ];
        const NET_LOGOS = {
            mpesa: '/Logo/mpesa.png',
            mixx: '/Logo/mixx.png',
            airtel: '/Logo/airtel.png',
            halo: '/Logo/halopesa.png',
            azam: '/Logo/azampesa.svg'
        };
        function netIcon(n) {
            const logoUrl = NET_LOGOS[n.key];
            if (logoUrl) {
                const s = mk('span', 'net-ico has-logo net-' + n.key);
                const im = document.createElement('img');
                im.src = logoUrl;
                im.alt = n.name;
                im.loading = 'eager';
                s.appendChild(im);
                return s;
            }
            const s = mk('span', 'net-ico net-' + n.key);
            if (n.key === 'auto') s.innerHTML = icon('spark', 16); else s.textContent = n.mark;
            return s;
        }
        function netText(n) {
            const t = mk('span', 'netsel-text'); t.append(mk('span', 'netsel-name', n.name), mk('span', 'netsel-sub', n.sub));
            return t;
        }
        function initNetSelect() {
            const btn = document.getElementById('netSelBtn'), face = document.getElementById('netSelFace');
            const input = document.getElementById('dalipayProvider');
            if (!btn || !face || !input) return;
            btn.setAttribute('aria-haspopup', 'dialog');
            const pick = mk('div', 'netpick'), dim = mk('div', 'netpick-dim'), card = mk('div', 'netpick-card');
            card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Chagua mtandao wa malipo');
            const ht = mk('div'); ht.append(mk('strong', null, 'Mtandao wa Malipo'), mk('span', null, 'Chagua mtandao unaolipia'));
            const x = mk('button', 'netpick-x'); x.type = 'button'; x.setAttribute('aria-label', 'Funga'); x.innerHTML = icon('fail', 16);
            const head = mk('div', 'netpick-head'); head.append(ht, x);
            const list = mk('ul', 'netpick-list'); list.setAttribute('role', 'listbox'); list.tabIndex = -1;
            card.append(head, list); pick.append(dim, card); document.body.appendChild(pick);
            let sel = 0, hi = 0;
            const opts = NETWORKS.map((n, i) => {
                const li = mk('li', 'netpick-opt'); li.id = 'netopt-' + n.key; li.setAttribute('role', 'option');
                const r = mk('span', 'netpick-radio'); r.innerHTML = icon('ok', 12);
                li.append(netIcon(n), netText(n), r);
                li.addEventListener('click', () => { choose(i); close(); });
                list.appendChild(li);
                return li;
            });
            function choose(i) {
                sel = i; input.value = NETWORKS[i].value;
                opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
                face.textContent = ''; face.append(netIcon(NETWORKS[i]), netText(NETWORKS[i]));
            }
            function setHi(i) {
                hi = (i + opts.length) % opts.length;
                opts.forEach((o, k) => o.classList.toggle('hl', k === hi));
                list.setAttribute('aria-activedescendant', opts[hi].id);
                opts[hi].scrollIntoView({ block: 'nearest' });
            }
            function open() {
                pick.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
                document.body.style.overflow = 'hidden'; setHi(sel); list.focus();
            }
            function close() {
                if (!pick.classList.contains('open')) return;
                pick.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
                document.body.style.overflow = ''; btn.focus();
            }
            btn.addEventListener('click', open);
            dim.addEventListener('click', close);
            x.addEventListener('click', close);
            pick.addEventListener('keydown', e => {
                if (e.key === 'Escape') { e.preventDefault(); close(); }
                else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi(hi + (e.key === 'ArrowDown' ? 1 : -1)); }
                else if ((e.key === 'Enter' || e.key === ' ') && e.target === list) { e.preventDefault(); choose(hi); close(); }
                else if (e.key === 'Tab') { e.preventDefault(); (e.target === x ? list : x).focus(); }
            });
            choose(0);
        }
        initNetSelect();

        function openContactModal() {
            if (currentUser) { closeContactModal(); switchView('chat'); return; }
            const wrap = document.getElementById('contactModalActions');
            _fillSupport(wrap);
            document.getElementById('contactModal').classList.add('open');
        }
        function closeContactModal() {
            document.getElementById('contactModal').classList.remove('open');
        }

        /* Msaada ni chat ya ndani tu. Mgeni anaingia, au anafungua akaunti ya haraka ili achati. */
        function _fillSupport(wrap) {
            if (!wrap) return;
            wrap.textContent = '';
            const add = (cls, text, run) => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'btn ' + cls; b.textContent = text;
                b.addEventListener('click', () => { closeContactModal(); closeAcctModal(); run(); });
                wrap.appendChild(b);
            };
            if (currentUser) { add('btn-gen', 'Chat nasi', () => switchView('chat')); return; }
            add('btn-gen', 'Chati bila kuingia (akaunti ya haraka)', () => kpInstantStart());
            add('btn-soft', 'Ingia kisha uchati', () => openAuthModal('login'));
        }

        /* Taarifa za mara ya mwisho (kwa kila akaunti): zinaonyeshwa papo hapo, kisha zinasasishwa */
        window.kpCache = function (key, val) {
            try {
                const k = 'kp_c_' + ((currentUser && currentUser.id) || 0) + '_' + key;
                if (val === undefined) return JSON.parse(localStorage.getItem(k));
                localStorage.setItem(k, JSON.stringify(val));
            } catch (e) {}
            return null;
        };

        async function loadPackages() {
            const old = kpCache('packages');
            if (old && !packagesList.length) { genCost = old.genCost; kpApplyCosts(old.costs); packagesList = old.packages; updateSelectedPackageUI(); }
            const res = await fetch('/api/packages');
            const data = await res.json();
            genCost = Number(data.generationCost) || 2;
            kpApplyCosts(data.costs);
            packagesList = data.packages || [];
            if (res.ok) kpCache('packages', { genCost, costs: data.costs, packages: packagesList });
            _fillSupport(document.getElementById('fgContactActions'));
            setupOffer(data.offer, data.serverNow);
            updateSelectedPackageUI();
        }

        function formatPackageInfo(p) {
            if (p.category === 'unlimited') {
                return {
                    title: `Unlimited · Siku ${p.unlimitedDays}`,
                    detail: p.unlimitedDays === 30 ? 'Mwezi 1 · Hati bila kikomo' : `Siku ${p.unlimitedDays} · Hati bila kikomo`
                };
            }
            const docs = Math.floor(p.coins / genCost);
            return {
                title: String(p.label || ''),
                detail: kpSummary()
            };
        }

        function setWalletFilter(tab) {
            walletFilter = tab;
            const cur = packagesList.find(x => x.id === selectedPkgId);
            if (tab !== 'all' && cur && (cur.category === 'unlimited') !== (tab === 'unlimited')) {
                const opts = packagesList.filter(x => (x.category === 'unlimited') === (tab === 'unlimited'));
                if (opts.length) selectPackage(opts.reduce((m, x) => (x.amountTzs > m.amountTzs ? x : m)).id);
            }
            document.querySelectorAll('[data-wtab]').forEach(el => {
                el.classList.toggle('active', el.getAttribute('data-wtab') === tab);
            });
            document.getElementById('coinsSection').style.display = tab === 'unlimited' ? 'none' : 'block';
            document.getElementById('unlimitedSection').style.display = tab === 'coins' ? 'none' : 'block';
        }

        function renderPackagesTable() {
            const coinGrid = document.getElementById('coinCardsGrid');
            const unlimGrid = document.getElementById('unlimCardsGrid');
            coinGrid.textContent = '';
            unlimGrid.textContent = '';
            const owCoinPk = packagesList.filter(p => p.category !== 'unlimited');
            const owPer = p => (p.coins ? (Number(p.amountTzs || 0) / p.coins) : 0);
            const owBase = Math.max(0, ...owCoinPk.map(owPer));
            const owBest = owCoinPk.length > 1 ? owCoinPk.reduce((m, p) => (owPer(p) < owPer(m) ? p : m), owCoinPk[0]) : null;

            packagesList.filter(p => p.category !== 'unlimited').forEach(p => {
                const sel = selectedPkgId === p.id;
                const docs = Math.floor(p.coins / genCost);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'coin-card' + (sel ? ' active' : '');
                btn.onclick = () => selectPackage(p.id); btn.dataset.pkg = p.id;

                const top = document.createElement('div');
                top.className = 'coin-card-top';
                const numWrap = document.createElement('div');
                const num = document.createElement('div');
                num.className = 'coin-card-num mono';
                num.textContent = String(p.coins);
                const lbl = document.createElement('div');
                lbl.style.fontSize = '0.76rem';
                lbl.style.fontWeight = '600';
                lbl.style.color = '#475569';
                lbl.textContent = 'Karata';
                numWrap.append(num, lbl);

                const chk = document.createElement('span');
                chk.className = 'coin-card-check';
                chk.innerHTML = sel ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M4 12l5 5L20 6"/></svg>' : '';
                top.append(numWrap, chk);

                const foot = document.createElement('div');
                foot.className = 'coin-card-foot';
                const dEl = document.createElement('div');
                dEl.className = 'coin-card-docs mono';
                dEl.textContent = `Hadi hati ${docs}`;
                const pEl = document.createElement('div');
                pEl.className = 'coin-card-price mono';
                pEl.textContent = `TZS ${Number(p.amountTzs || 0).toLocaleString()}`;
                if (p.originalAmountTzs > p.amountTzs) { const o = document.createElement('s'); o.style.cssText = 'color:#94a3b8;font-weight:500;font-size:.68rem;margin-right:5px'; o.textContent = Number(p.originalAmountTzs).toLocaleString(); pEl.prepend(o); }
                foot.append(dEl, pEl);

                const perDoc = docs ? Math.round(Number(p.amountTzs || 0) / docs) : 0;
                const perEl = document.createElement('div');
                perEl.className = 'coin-card-per';
                perEl.textContent = `TZS ${perDoc.toLocaleString()}/Karata`;
                foot.append(perEl);
                btn.append(top, foot);
                if (p.offerId) {
                    const f = document.createElement('span'); f.className = 'of-flag';
                    f.textContent = p.bonusCoins ? '🎁 +' + p.bonusCoins + ' bure' : p.originalAmountTzs > p.amountTzs ? '🔥 -' + Math.round((1 - p.amountTzs / p.originalAmountTzs) * 100) + '%' : '⭐ Maalum';
                    btn.insertBefore(f, foot); btn.classList.add('has-offer');
                }
                let tag = '';
                if (owBest && p.id === owBest.id) tag = 'Bei Nafuu';
                else if (p.id === 'coins_55') tag = 'Maarufu';
                if (tag) { const t = document.createElement('span'); t.className = 'ow-ribbon' + (tag === 'Bei Nafuu' ? ' best' : ''); t.textContent = tag; btn.appendChild(t); }
                const save = owBase ? Math.round((1 - owPer(p) / owBase) * 100) : 0;
                if (save >= 5) { const sv = document.createElement('span'); sv.className = 'ow-save'; sv.textContent = `Okoa ${save}%`; foot.append(sv); }
                coinGrid.appendChild(btn);
            });

            const upList = packagesList.filter(p => p.category === 'unlimited' && p.unlimitedDays > 0).sort((a, b) => b.unlimitedDays - a.unlimitedDays);
            const upPer = p => Number(p.amountTzs || 0) / p.unlimitedDays;
            
            const upBase = Math.max(0, ...upList.map(upPer));
            const upBest = upList.length > 1 ? upList.reduce((m, p) => (upPer(p) < upPer(m) ? p : m)) : null;
            const upTzs = n => 'TZS ' + Math.round(n).toLocaleString('en-US');
            const upEl = (cls, text) => { const e = document.createElement('span'); e.className = cls; if (text) e.textContent = text; return e; };

            let upColor = 0;
            upList.forEach(p => {
                const sel = selectedPkgId === p.id;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'up-card ' + (upBest === p ? 'c-best' : ['c-mid', 'c-short', 'c-rose', 'c-teal'][upColor++ % 4]) + (sel ? ' active' : '');
                btn.setAttribute('aria-pressed', String(sel));
                btn.onclick = () => selectPackage(p.id); btn.dataset.pkg = p.id;

                const art = upEl('up-art'); const d = p.unlimitedDays, tier = d <= 3 ? 1 : d <= 14 ? 2 : d < 30 ? 3 : d <= 45 ? 4 : 5;
                const img = document.createElement('img'); img.src = `/assets/badges/${tier}-streak.webp`; img.alt = ''; art.append(img);
                btn.classList.add('t' + tier);
                const name = upEl('up-name');
                name.append(upEl('up-days', `Siku ${p.unlimitedDays}`), upEl('up-unl', 'Unlimited'));
                if (upBest === p || p.offerId) btn.append(upEl('up-tag', p.offerId ? (p.offerTitle || 'Ofa') : 'Bei Nafuu'));
                const price = upEl('up-price');
                if (p.originalAmountTzs > p.amountTzs) price.append(upEl('up-old', upTzs(p.originalAmountTzs)));
                price.append(upEl('up-per', `${upTzs(upPer(p))} kwa siku`), upEl('up-amt', upTzs(p.amountTzs)));
                btn.append(upEl('up-dot'), art, name, price);
                unlimGrid.appendChild(btn);

                if (sel) {
                    const now = Date.now();
                    const until = Number(typeof currentUser !== 'undefined' && currentUser && currentUser.unlimitedUntil) || 0;
                    const end = new Date(Math.max(now, until) + p.unlimitedDays * 864e5);
                    const months = ['Januari','Februari','Machi','Aprili','Mei','Juni','Julai','Agosti','Septemba','Oktoba','Novemba','Desemba'];
                    const info = upEl('up-info');
                    info.append(upEl('', `${until > now ? 'Itaongezwa hadi' : 'Ukilipa leo, inaisha'} ${end.getDate()} ${months[end.getMonth()]} ${end.getFullYear()}`));
                    const save = Math.round((upBase * p.unlimitedDays - Number(p.amountTzs || 0)) / 100) * 100;
                    if (save >= 500) info.append(upEl('up-save', `Unaokoa ${upTzs(save)}`));
                    unlimGrid.appendChild(info);
                }
            });
        }

        function selectPackage(id) {
            selectedPkgId = id;
            updateSelectedPackageUI();
        }

        function updateSelectedPackageUI() {
            if (packagesList.length && !packagesList.some(x => x.id === selectedPkgId)) selectedPkgId = (packagesList.find(x => x.category !== 'unlimited') || packagesList[0]).id;
            renderPackagesTable();
            let title = 'Chagua Kifurushi';
            let detail = '-';
            let amount = 0;

            const p = packagesList.find(x => x.id === selectedPkgId);
            if (p) {
                const info = formatPackageInfo(p);
                title = info.title;
                detail = info.detail;
                amount = Number(p.amountTzs || 0);
            }
            document.getElementById('chkPkgTitle').textContent = title;
            document.getElementById('chkPkgDetail').textContent = detail;
            document.getElementById('chkPkgTotal').textContent = `TZS ${amount.toLocaleString()}`;
            payBtnLabel = `Lipa TZS ${amount.toLocaleString()} Sasa`;
            if (!payBusy) document.getElementById('dalipayBtn').textContent = payBtnLabel;
            const owT = document.getElementById('owCtaT'); if (owT) owT.textContent = `Endelea · TZS ${amount.toLocaleString()}`;
        }

        let payBusy = false;
        let payBtnLabel = '';
        let payHintTimer = null, payStuckTimer = null;
        function setPayBtnLoading(on) {
            const pb = document.getElementById('dalipayBtn'); if (!pb) return;
            let hint = document.getElementById('dalipayHint');
            if (!hint) {
                hint = document.createElement('p');
                hint.id = 'dalipayHint';
                hint.setAttribute('role', 'status');
                hint.style.cssText = 'margin:10px 0 0;font-size:.78rem;line-height:1.4;text-align:center;color:#64748b;display:none;';
                pb.insertAdjacentElement('afterend', hint);
            }
            clearTimeout(payHintTimer); clearTimeout(payStuckTimer);
            if (on) {
                if (!payBtnLabel) payBtnLabel = pb.textContent;
                pb.disabled = true;
                pb.classList.add('is-loading');
                pb.setAttribute('aria-busy', 'true');
                pb.innerHTML = '<span class="pay-spin" aria-hidden="true"></span><span>Inatuma ombi…</span>';
                hint.style.display = 'block'; hint.style.color = '#64748b';
                hint.textContent = 'Usibonyeze tena. Subiri ujumbe wa malipo kwenye simu yako.';
                payHintTimer = setTimeout(() => { hint.textContent = 'Inachukua muda kidogo kuliko kawaida… tafadhali subiri.'; }, 8000);
                payStuckTimer = setTimeout(() => { hint.style.color = '#b45309'; hint.textContent = 'Mtandao unaweza kuwa polepole. Bado tunajaribu… usifunge ukurasa.'; }, 20000);
            } else {
                pb.disabled = false;
                pb.classList.remove('is-loading');
                pb.removeAttribute('aria-busy');
                pb.textContent = payBtnLabel || pb.textContent;
                hint.style.display = 'none';
            }
        }
        async function startDalipayPayment() {
            if (payBusy) return;
            if (!currentUser) { openAuthModal('register'); return; }
            if (currentUser.isInstant && window.kpGuardPay) { kpGuardPay(); return; }
            payBusy = true;
            setPayBtnLoading(true);
            let waiting = false;
            try { waiting = (await startDalipayInner()) === 'wait'; }
            catch (e) {
                const timedOut = e && e.name === 'AbortError';
                showNotice(timedOut ? 'Ombi limechukua muda mrefu. Angalia simu yako kama ujumbe umefika kabla ya kujaribu tena.' : 'Malipo yameshindwa. Angalia mtandao kisha jaribu tena.', 'error');
            }
            finally { if (!waiting) { payBusy = false; setPayBtnLoading(false); } }
        }

        // ===== Hali ya kusubiri uthibitisho (batani inabaki imefungwa hadi malipo yathibitishwe, yashindwe, au muda uishe) =====
        const PAY_WAIT_MS = 60000;
        let payWaitTick = null;
        function payWaitStart(reference, until) {
            const pb = document.getElementById('dalipayBtn'); if (!pb) return;
            payBusy = true;
            try { sessionStorage.setItem('kp_pay_wait', JSON.stringify({ ref: reference, until })); } catch (e) {}
            clearTimeout(payHintTimer); clearTimeout(payStuckTimer); clearInterval(payWaitTick);
            let hint = document.getElementById('dalipayHint');
            if (!hint) { setPayBtnLoading(true); hint = document.getElementById('dalipayHint'); clearTimeout(payHintTimer); clearTimeout(payStuckTimer); }
            pb.disabled = true; pb.classList.add('is-loading'); pb.setAttribute('aria-busy', 'true');
            hint.style.display = 'none';
            let box = document.getElementById('payWaitBox');
            if (!box) {
                box = document.createElement('div');
                box.id = 'payWaitBox';
                box.setAttribute('role', 'status');
                box.style.cssText = 'margin-top:12px;padding:14px 16px;border-radius:14px;background:#fffbeb;border:2px solid #f59e0b;color:#78350f;text-align:left;font-size:.9rem;line-height:1.5;';
                box.dataset.ready = '';
                box.innerHTML = '<b style="display:block;font-size:1rem;">⏳ Subiri, usibonyeze tena (<span id="payWaitTime"></span>)</b>'
                    + '<ol style="margin:8px 0 0;padding-left:20px;"><li>Ujumbe wa kuweka PIN utatokea kwenye simu yako.</li>'
                    + '<li>Weka PIN <b>mara moja</b>.</li><li>Baki hapa, salio litasasishwa lenyewe.</li></ol>';
                box.dataset.ready = box.innerHTML + '<div style="height:8px;margin-top:10px;border-radius:8px;background:#fde68a;overflow:hidden"><i id="payWaitBar" style="display:block;height:100%;width:100%;background:#f59e0b;transition:width 1s linear"></i></div>';
                pb.insertAdjacentElement('afterend', box);
            }
            box.innerHTML = box.dataset.ready;
            box.style.background = '#fffbeb'; box.style.borderColor = '#f59e0b'; box.style.color = '#78350f';
            box.style.display = 'block';
            const paint = () => {
                const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
                pb.innerHTML = '<span class="pay-spin" aria-hidden="true"></span><span>Inasubiri malipo… ' + left + 's</span>';
                const t = document.getElementById('payWaitTime');
                if (t) t.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
                const bar = document.getElementById('payWaitBar');
                if (bar) bar.style.width = Math.min(100, left * 1000 / PAY_WAIT_MS * 100) + '%';
                if (left <= 0) payWaitEnd('timeout');
            };
            paint();
            payWaitTick = setInterval(paint, 1000);
            payWatch(reference);
        }
        function payWaitEnd(reason) {
            clearInterval(payWaitTick); payWaitTick = null;
            if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
            try { sessionStorage.removeItem('kp_pay_wait'); } catch (e) {}
            const box = document.getElementById('payWaitBox');
            if (box) payResult(box, reason);
            payBusy = false;
            setPayBtnLoading(false);
            const hint = document.getElementById('dalipayHint');
            if (hint && reason === 'timeout' && !box) {
                hint.style.display = 'block'; hint.style.color = '#b45309';
                hint.textContent = 'Hatujapokea uthibitisho bado. Kama umeshalipa, Karata zitaingia zenyewe. Kama hukupata push, unaweza kujaribu tena.';
            }
        }
        function payResult(box, reason) {
            const v = {
                completed: ['#ecfdf5', '#10b981', '#065f46', '✅ Malipo yamekamilika', 'Salio lako limesasishwa.'],
                failed: ['#fef2f2', '#ef4444', '#991b1b', '❌ Malipo hayakukamilika', 'Unaweza kujaribu tena.'],
                timeout: ['#eff6ff', '#3b82f6', '#1e3a8a', '🕓 Bado hatujapata uthibitisho', 'Kama umeshaweka PIN, usilipe tena. Bonyeza hapa chini kuhakiki.']
            }[reason];
            if (!v) { box.style.display = 'none'; return; }
            box.style.background = v[0]; box.style.borderColor = v[1]; box.style.color = v[2];
            box.textContent = '';
            const h = document.createElement('b'); h.style.display = 'block'; h.textContent = v[3];
            const p = document.createElement('span'); p.textContent = v[4];
            box.append(h, p);
            if (reason === 'timeout') {
                const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-soft'; b.style.marginTop = '10px'; b.textContent = 'Hakiki malipo sasa';
                b.onclick = async () => {
                    b.disabled = true; b.textContent = 'Inahakiki...';
                    const r = await kpReconcile(true);
                    if (r && r.completed) payResult(box, 'completed');
                    else if (r && r.failed) payResult(box, 'failed');
                    else { b.disabled = false; b.textContent = 'Bado. Hakiki tena'; }
                };
                box.appendChild(b);
            }
        }
        let kpReconAt = 0;
        async function kpReconcile(force) {
            if (!currentUser || (!force && Date.now() - kpReconAt < 120000)) return null;
            kpReconAt = Date.now();
            try {
                const r = await fetch('/api/payments/reconcile', { method: 'POST', headers: authHeaders(), credentials: 'include' });
                if (!r.ok) return null;
                const d = await r.json();
                if (d.completed || d.failed) await refreshProfile();
                if (d.completed) showNotice('Malipo yako yamethibitishwa! Salio limesasishwa.', 'success');
                return d;
            } catch (e) { return null; }
        }
        function payWatch(reference) {
            if (pollTimer) clearInterval(pollTimer);
            pollTimer = setInterval(async () => {
                try {
                    const sr = await fetch('/api/payments/status/' + encodeURIComponent(reference), { headers: authHeaders(), credentials: 'include' });
                    if (!sr.ok) return;
                    const sd = await sr.json();
                    if (sd.status === 'completed') {
                        if (sd.user) { currentUser = sd.user; updateUserUI(); }
                        refreshProfile();
                        payWaitEnd('completed');
                        showNotice('Malipo yamethibitishwa! Salio lako limesasishwa.', 'success');
                    } else if (sd.status === 'failed') {
                        payWaitEnd('failed');
                        showNotice('Malipo yameshindwa au yamekataliwa. Unaweza kujaribu tena.', 'error');
                    }
                } catch (e) {}
            }, 3500);
        }
        document.addEventListener('DOMContentLoaded', () => {
            try {
                const w = JSON.parse(sessionStorage.getItem('kp_pay_wait') || 'null');
                if (w && w.ref && w.until > Date.now()) payWaitStart(w.ref, w.until);
                else sessionStorage.removeItem('kp_pay_wait');
            } catch (e) {}
        });
        async function startDalipayInner() {
            const phone = document.getElementById('dalipayPhone').value;
            const provider = document.getElementById('dalipayProvider').value;
            const ac = new AbortController();
            const abortT = setTimeout(() => ac.abort(), 45000);
            let res, data;
            try {
                res = await fetch('/api/payments/dalipay/initiate', {
                    method: 'POST',
                    headers: authHeaders({ 'Content-Type': 'application/json' }),
                    credentials: 'include',
                    signal: ac.signal,
                    body: JSON.stringify({
                        packageId: selectedPkgId,
                        phoneNumber: phone,
                        ...(provider ? { provider } : {})
                    })
                });
                data = await res.json();
            } finally { clearTimeout(abortT); }
            if (res.status === 409 && data.reference) {
                showNotice(data.error || 'Una malipo yanayosubiri. Subiri kidogo.', 'info');
                payWaitStart(data.reference, Date.now() + Math.max(5000, Number(data.retryAfterMs) || PAY_WAIT_MS));
                return 'wait';
            }
            if (!res.ok) { showNotice(data.error || 'Malipo yameshindwa.', 'error'); return; }
            if (data.status === 'completed') {
                if (data.user) {
                    currentUser = data.user;
                    updateUserUI();
                }
                refreshProfile();
                showNotice(data.message || 'Malipo yamethibitishwa! Salio lako limesasishwa.', 'success');
                return;
            }
            showNotice(data.message + ' (' + data.reference + ')', 'info');
            refreshProfile();
            payWaitStart(data.reference, Date.now() + PAY_WAIT_MS);
            return 'wait';
        }

        async function unlockAndGenerate(docType) {
            if (!currentUser) { openAuthModal('register'); return; }
            if (docType === 'tin' && (!document.getElementById('tin_name').value.trim() || !document.getElementById('tin_number').value.trim())) {
                showNotice('Tafadhali jaza angalau Jina la Mlipakodi na Namba ya TIN.', 'error');
                return;
            }
            if (docType === 'bl' && (!document.getElementById('bl_name').value.trim() || !document.getElementById('bl_tin').value.trim())) {
                showNotice('Tafadhali jaza angalau Jina (License Issued To) na TIN.', 'error');
                return;
            }
            if (docType === 'sticker') {
                const stkErr = stkValidate();
                if (stkErr) { showNotice(stkErr, 'error'); return; }
                try { await stkLoadImg(stkTpl().img); }
                catch (e) { showNotice('Imeshindwa kupakia template ya sticker. Angalia mtandao kisha jaribu tena.', 'error'); return; }
            }
            const docLabel = docType === 'sticker'
                ? stkLabel()
                : docType === 'tin'
                ? 'TIN · ' + document.getElementById('tin_name').value.trim()
                : 'BL · ' + document.getElementById('bl_name').value.trim();

            const res = await fetch('/api/documents/generate', {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                credentials: 'include',
                body: JSON.stringify({ docType, docLabel })
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.maintenance) kpMaintCheck();
                showNotice(data.error || 'Salio halitoshi.', 'error');
                if (res.status === 402) switchView('wallet');
                return;
            }
            currentUser = data.user;
            updateUserUI();
            refreshProfile();
            showNotice(data.message, 'success');
            if (docType === 'sticker') {
                stkShow('result');
                await generateSticker();
            } else if (docType === 'tin') {
                document.getElementById('tinFormSection').style.display = 'none';
                document.getElementById('tinResultSection').style.display = 'block';
                await generateTIN();
            } else {
                document.getElementById('blFormSection').style.display = 'none';
                document.getElementById('blResultSection').style.display = 'block';
                await generateBL();
            }
        }

        function generateBlNumber(dateStr) {
            let startYear = new Date().getFullYear();
            if (dateStr) {
                const d = new Date(dateStr + 'T00:00:00');
                if (!isNaN(d.getTime())) startYear = d.getFullYear();
            }
            const nextYy = String((startYear + 1) % 100).padStart(2, '0');
            const officeCode = String(Math.floor(100000 + Math.random() * 1899999)).padStart(7, '0');
            const serial = String(Math.floor(100 + Math.random() * 99899)).padStart(8, '0');
            return `BL${officeCode}${startYear}-${nextYy}${serial}`;
        }

        document.getElementById('bl_no').value = generateBlNumber();

        const tinCanvas = document.getElementById('tinCanvas');
        const tinCtx = tinCanvas.getContext('2d');
        const tinImg = new Image();
        let tinReady = false;
        tinImg.src = 'tin_template.png';
        tinImg.onload = () => { tinReady = true; };

        function getDateParts(dateStr) {
            if (!dateStr) return null;
            const d = new Date(dateStr + 'T00:00:00');
            if (isNaN(d.getTime())) return null;
            const day = String(d.getDate());
            const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            const n = d.getDate();
            const suffix = [1,21,31].includes(n) ? 'st' : [2,22].includes(n) ? 'nd' : [3,23].includes(n) ? 'rd' : 'th';
            return { day, suffix, rest: months[d.getMonth()].toLowerCase() + ' ' + d.getFullYear() };
        }

        async function generateTIN() {
            if (!tinReady) return;
            const name = document.getElementById('tin_name').value.trim().toUpperCase();
            const tin = document.getElementById('tin_number').value.trim();
            const dateParts = getDateParts(document.getElementById('tin_date').value);
            const tra = document.getElementById('tin_tra').value.trim().toUpperCase();
            const office = formatTaxOfficeValue(document.getElementById('tin_office').value).toUpperCase();
            const phys = document.getElementById('tin_phys').value.trim().toUpperCase();
            const street = document.getElementById('tin_street').value.trim().toUpperCase();

            const effectDate = dateParts ? `${dateParts.day} ${dateParts.rest}` : '';
            const bizLocation = phys || street;
            const qrPayload = 'TAXPAYER NAME: ' + name + '\n' +
                'TAXPAYER ID: ' + tin + '\n' +
                'VRN: ' + '\n' +
                'WITH EFFECT FROM: ' + effectDate + '\n' +
                'BUSINESS LOCATION: ' + bizLocation;

            const qrOffscreen = document.createElement('canvas');
            let hasQr = false;
            if (window.QRCode && window.QRCode.toCanvas) {
                try {
                    await window.QRCode.toCanvas(qrOffscreen, qrPayload, {
                        width: 67 * RENDER_SCALE,
                        margin: 1,
                        errorCorrectionLevel: 'M',
                        color: { dark: '#000000', light: '#FFFFFF' }
                    });
                    hasQr = true;
                } catch (e) {}
            }

            tinCtx.setTransform(1, 0, 0, 1, 0, 0);
            tinCtx.clearRect(0, 0, tinCanvas.width, tinCanvas.height);
            tinCtx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
            tinCtx.imageSmoothingEnabled = true;
            tinCtx.imageSmoothingQuality = 'high';
            tinCtx.drawImage(tinImg, 0, 0, 720, 1003);

            if (hasQr) {
                tinCtx.fillStyle = '#FFFFFF';
                tinCtx.fillRect(534, 96, 67, 67);
                tinCtx.drawImage(qrOffscreen, 534, 96, 67, 67);
            }

            const fontFamily = 'Arial, "Liberation Sans", "DejaVu Sans", Helvetica, sans-serif';
            tinCtx.fillStyle = '#000000';
            tinCtx.textAlign = 'center';

            let fs = 16;
            tinCtx.font = `bold ${fs}px ${fontFamily}`;
            while (tinCtx.measureText(name).width > 480 && fs > 10) { fs -= 0.5; tinCtx.font = `bold ${fs}px ${fontFamily}`; }
            tinCtx.fillText(name.toUpperCase(), 360, 468);

            fs = 16;
            tinCtx.font = `bold ${fs}px ${fontFamily}`;
            while (tinCtx.measureText(tin).width > 280 && fs > 10) { fs -= 0.5; tinCtx.font = `bold ${fs}px ${fontFamily}`; }
            tinCtx.fillText(tin.toUpperCase(), 360, 586);

            tinCtx.textAlign = 'left';
            if (dateParts) {
                let curX = 256;
                tinCtx.font = `bold 14px ${fontFamily}`;
                tinCtx.fillText(dateParts.day.toUpperCase(), curX, 637);
                curX += tinCtx.measureText(dateParts.day).width + 1;
                tinCtx.font = `bold 9.5px ${fontFamily}`;
                tinCtx.fillText(dateParts.suffix, curX, 630);
                curX += tinCtx.measureText(dateParts.suffix).width + 5;
                tinCtx.font = `bold 14px ${fontFamily}`;
                tinCtx.fillText(dateParts.rest, curX, 637);
            }
            if (tra) {
                let traFs = 13.5;
                tinCtx.font = `bold ${traFs}px ${fontFamily}`;
                while (tinCtx.measureText(tra).width > 155 && traFs > 9.5) { traFs -= 0.5; tinCtx.font = `bold ${traFs}px ${fontFamily}`; }
                tinCtx.fillText(tra.toUpperCase(), 223, 675);
            }
            tinCtx.font = `13.5px ${fontFamily}`;
            tinCtx.fillText('E:', 456, 675);
            const officeStartX = 456 + tinCtx.measureText('E:').width + 6;
            if (office) {
                let offFs = 13.5;
                tinCtx.font = `bold ${offFs}px ${fontFamily}`;
                const maxOffW = 622 - officeStartX;
                while (tinCtx.measureText(office).width > maxOffW && offFs > 9) { offFs -= 0.5; tinCtx.font = `bold ${offFs}px ${fontFamily}`; }
                tinCtx.fillText(office.toUpperCase(), officeStartX, 675);
            }
            if (phys) {
                let physFs = 13.5;
                tinCtx.font = `bold ${physFs}px ${fontFamily}`;
                while (tinCtx.measureText(phys).width > 345 && physFs > 9.5) { physFs -= 0.5; tinCtx.font = `bold ${physFs}px ${fontFamily}`; }
                tinCtx.fillText(phys.toUpperCase(), 264, 704);
            }
            if (street) {
                let stFs = 13.5;
                tinCtx.font = `bold ${stFs}px ${fontFamily}`;
                while (tinCtx.measureText(street).width > 385 && stFs > 9.5) { stFs -= 0.5; tinCtx.font = `bold ${stFs}px ${fontFamily}`; }
                tinCtx.fillText(street.toUpperCase(), 224, 734);
            }
        }

        function downloadTIN(type) {
            const name = (document.getElementById('tin_name').value.trim() || 'TIN').replace(/\s+/g, '_');
            exportDoc(tinCanvas, type, `TRA_TIN_${name}`);
        }

        const blCanvas = document.getElementById('blCanvas');
        const blCtx = blCanvas.getContext('2d');
        const blImg = new Image();
        let blReady = false;
        blImg.onload = () => { blReady = true; };
        blImg.onerror = () => { blReady = false; };
        blImg.src = 'bl_template.png?v=7';
        const blEmblemImg = new Image();
        let blEmblemReady = false;
        blEmblemImg.decoding = 'sync';
        blEmblemImg.onload = () => { blEmblemReady = true; };
        blEmblemImg.onerror = () => { blEmblemReady = false; };
        blEmblemImg.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACgCAYAAACLz2ctAAAjz0lEQVR42u2da2xb55nnf+eQIkWKomTd7FiUZNMXybIdN3Ujy7Hj1MlJ0iDT3WnqFihm0u5OkU53Ckw7WOzuTLEF9lMzXWCx2wEGM4OiTZu0yGCiBC1aI5NEaR1fYklukjaJZcmJLYmkbEuiZImkeJHIc/YDz2EoihLvFCnxAQ78QRZFnvPj/7m8z/u8kMQMBgPHjx/n3LlzeL1elpaWcrqCwSCTk5P8+Mc/5vDhw+j1eipWOmYwGDh27Bj9/f0sLCzk/LzjL6/Xy7lz5zh+/DgGg2HV3xaL8QGXl5dxOp28/vrrTE5OEg6HK0+9hExRFPx+P06nE4/HQyQSyevri6KIXq9HFMXiAijLMqFQiLm5OUZGRvjoo4/w+XyVJ15ipgnEyy+/zMDAALOzs3mDUBAETCYTNpuNmpqaVT8vmC+MRCJ4PB7GxsYYGRnhpZde4ubNmywtLZXFQxEEAZ1Ot+JbK8sykUgERVE2HYQej4eBgYHY5+3t7aW+vp6qqqqkypWuVVVVYbPZeOKJJxgdHY2FdAUFMBKJMDs7y+DgIH19fYyMjDA2NobH4ymLhyGKIlarlfb2dkwmE4IgoCgKgUAAh8OBx+NBluVNBaAsy8zNzXH58mVkWWZxcZGuri52796N1WpFp9Nl/UW2WCzs37+fffv2MT4+ztzcXOznSV9Vp9OxY8cOTp8+zc6dO6mqqkr7QywtLTE3N8fAwADPP/88Fy5cwOl04vf7y0Y56urqOHHiBF//+td56qmneOyxx3j44Yc5ePAgPp+P2dlZgsHgplNCRVEIBoNMTU0xOjrKjRs3sFgsbNu2LaaEgiBk/Lo6nQ6j0YhOp2NkZGSFi9enCko7OzsxGAwpvwGJLrevr4/BwUFmZ2fLSi2qqqpoa2vji1/8Ik888QQWiyWmgIcOHWLXrl288cYbXL16Ne14tr+/v6yUcGFhgatXrzI5OYnX68Xr9eakhvEq2NnZya1bt7h79y6KoiQHMD4otVgsPPDAAzQ0NKz5h9dzueUAnyRJn8Qken3d3r17dx45cmR7TU1Ns8FgaATqAatOp7McOHDAFAqFjLOzs1Xj4+OimtHLwDIQAgKAD/AA88CsJEkzwBRwC1godTAVRWFpaQm3283FixeZnJykq6uLM2fO0Nvbuy4L65V6du/ezZe+9CUEQcDhcBCJRNaOAeODUlEUOXnyJPX19askWIPv8uXLvPDCCwwMDDA/P8/y8nLJuqg44JqAfcAeYDfQDthEUdwpiuIOURSbASHelVgsFmw2GzabDbfbnc6XTAFmgDsqgC7AAYxJknQD+AhwlyKQiWq4uLgIsCYLqVTQarVy4sQJ2traCAQCyLK8NoBaUDowMIDFYqGjo4OampoVxcRE+C5fvlyyLleFrha4FzgMdANdKoC70n0dvV7Pjh07OHXqFIFAIB1XLAAt6nVvws/GVQBHgGFJkj4A3ge8pQJjvBoODAxQU1NDa2srBw8exGg0ZhwL1tXV0d3dHWNEn+ob4PF4kiYR5QCfCl0L0AMcBe4DjqQCTpbl2JXsm2w2m+ns7CQQCDA7O8v4+Hi2xfVd6vVoHJB/BN6TJOkdYAiYLgUYZVlmfn6e0dFRRkZGaG1tpampKWNXrHnUtMswsiwTDodXPIxShk+Frhp4EHgA6FUBbEj3NUKhEG63m/b2dgwGwypXE++KW1tbmZqawuv15uPta0D+R2BOBXBAkqS3gQtAcCNhXFpa4ubNm/T19VFTU8Px48dpbGzMukSzZhkm8Wbv3LkTSZLYsWMHkUiEu3fvMjAwUFLwSZKE3W7vBL4EfBv4a+A/AHsBUybf9EgkgizLtLe3r5n1iaJIVVUVOp0utoSV6h4IgpBJUdekvvfPAg+r6t1st9u9drt99ubNmxsG4ezsLHfv3qWhoYHGxkaqq6uzLlanBFCrZJ8+fRqTycTY2BhXrlzhxRdfjC3bbCR8KnjHga8LgvAdnU73Vzqd7pAoilZN7jOtXcmyjE6nw2az0dzcnFQFNZhkWWZychK3273mKo8gCOj1esxmM9u2bUNRlExXVKzAIeBPgE8B7Xa7fclut7uKDaJWK5ydnWVubi5nCHVajS/Zpdfr2bZtG/feey+HDx/mo48+4vnnn+fs2bO8//77zM/Pbxh8KnifBb4lCMLf6PX6L9fU1LTfc889tLS00NTURGNjI9u2bcNisRAOh1EUJS0gZVlmeXk5LRXUFtnHx8fx+Xyr7ocoirHAfd++fXzmM59BEAS8Xm+2lYJ2VRWPAXa73b5st9vHiwliLhBqIV04HI6WYY4ePbqu+21ra0OSJFwuF7/61a8YHBzc0DKLGuOdAP4U+Lwoip1ms5nt27djs9no6emhqakpdiNkWcbtdnPlyhXcbjfhcDgW4wUCgTWVKBAIMDk5icvloqmpKSmEgiBQXV1Nc3MzZrM56c03m810d3fz0EMP0draSm1tLW1tbYiimFExO4kdUq/PA7+WJOmXwKVixYiyLMfyAM1SxYTaYoXD4fikDPPss8+um7Ho9XoWFhZ47rnnGBwcxO12b4jqqeAdBM4AT2kljfgH3NbWRktLC9XV1TGVUxSFjo4OOjo6CIVChMNh3G43Q0NDuFwupqenk4IYDoe5c+cO58+fx2g00t3dTW1t7aqbK4oiZrOZ5uZmHA7HyoV2tWTz0EMPceTIESwWC6IoUl1dTSgUYmpqimAwmGt7Wqd6PQa8IklSH3C1GCBmAqGiKHg8Hi5dukRfX98nhej1FDASiaxopdoolytJUh3wFeDLwOn4B9zU1MSDDz7IkSNHYoAkKpEWfymKEgOyra0Nl8vF4ODgmiD6/X6uXbsWe71kEGrv4f7772diYoJAIBADymQy0drais1mo7a2NramrgFbXV2dz9t0r3o9BPybJEkv9vf3L5QKhPGra7/97W8/WYpbq5iodUS8++67vPLKK4yNjRW9lUpVvUeBP1MBXNVSq7nAmpqaNZsmVtWe9HpMJhMtLS3YbLYVIE5NTeH3+2N1QJ/Px/DwcOx3EyEUBAGj0UhTU9OKwqwGZk9PDy0tLSu6wLX3k0ub0zp2Wg1ReiVJ+gXwRqHVMBmEicu3Wn+Bw+Fgfn6eUCi0fh1weXmZ8fFxXn75ZYaGhoreSiVJUgvwn4Cn1Vhn3fJGNsVQnU63AkSn08n58+cZGRnB6/XGIPR6vSsgPHjwIBaLJXZztVAlvus33jXHhwSpCt15MgPwNbX4/oIkST/t7++fLiaEicu3WqfU0tLSis+9ZjeMz+fj+vXrjI6OFtX1qqr3WeAvVPjWtWAwyMzMDDabDb1en1FRNBHExsZGjEYjoigyPDy8JoSiKHLw4EFqampiwBkMBhoaGjAYDITDYYxGY9LkRMsg3W53TAUKaIeAHwCHJEn6CXCukGqoQZi4ZKfX6/H7/bhcLgKBwIpYW/e9730vabFRK7m8++67RWujV+F7Bvhb4Il0V2kCgQBWqxWr1Yper0cQhIwXynU6HQaDgbq6Ompra/H5fCwsLMSyfUVRWF5exuv1EgqFsNlssaRCEATC4TDz8/O4XC6WlpZoaWnh4YcfZu/evSsUMBwOMzk5SX9/Pzdu3CAYDBbj1h5REzjsdvu7hSzZaPdJp9OxZ88edu7ciU6nY3x8nJ///Oe89957saaGpAoYr37F3MMhSVIb8F+AvySDZTMtUYDoElpiJqwVjNOJt3Q6HbW1tXR3d8cAjy+VaDGhw+Hgxo0bAOzYsQO9Xs/8/DxjY2Mx1Vzr4WjlncnJSQKBQDGjmvtRu34kSfqn/v5+ZyFXS+KX7I4ePYrP54v1FKy454kKWGz1UwvKx1TV+xYZLJvFf+Pm5+dxOp1MTk4iiiKBQID5+XkWFxdjqhgfe2mX5g40hRIEAYPBgNVqxWAwrCowy7JMMBjk9u3b3Lp1C1EUYzf33XffjXX7RiIRBEFg9+7d1NbWIoriCvX7+OOPi6V+8WYiukbeZLfbb9nt9slCqWH8kl1dXR1LS0ucP3+e27dvr9jwpE8su8zPzxdtB5vqcv+E6Lrto7nEHouLi0xMTDA9PY3D4cBoNK4okcQXp+NjQC2DTUwUDAYD9fX1SVuOgsEgDoeDmZkZHA4HBoMhVtfTSjChUIiZmZlVGbXL5doI9Uu0p4EdwD9IkvSbQsSF8XtMQqEQhw8fxufzrdoTrk8sFA4NDdHX11fwHWwqfH8OfEfN1nKOPcLhMD6fD7/fH3O/ExMTTExMxJKLRADXAjQSiXD79u2kiUKyv6UoygrXK8syfr+fqakp7rnnHgRBYGRkhPPnz3Pnzp1S2Bv9qBrq1EuS9PNCQaglJdevXycYDLJ3715MJlPsXgsaZKFQiKtXr/LDH/6QN998s6ArHip83wT+K9GOj4KZFgMmS0q0pTSthpe4BVPboJOtWlksFrq7uzlx4gQAb7/9NteuXUu6ZryB9jHwf4B/LlSGrNVK9+/fzze+8Q06OztjNVt9oustdNlFhe/bwH8DWgt9d7XOk7UsHA7HVCzZ7+ZyH/x+P8PDw0xPR0twbrc75pJLyPYC/xMwSpL0w0JAqN1Hk8nE/v37ue+++2KhjT4YDLKwsMDAwEDBXa8K39+oCUdLKdz9VIDm6oIWFxdjChqf9JSYtQLfBURJkv5vIWuFWh+lBqBOkiT+8Ic/xPr75ufnC3KT4pTv70oFvmJCXgZ7iGuINr0u2+32wXxnx6IoUl9fz8GDB2lvb48lfbrR0VEuXLjABx98UDDXGxfz/R1wDxUrZQgPA3673f77fEIY32PZ1dVFXV0diqKgm5mZiXWCFFD5/lyFb1flGZe8WYnuFrxrt9vfzyeEkUgEURTZuXMny8vLTE1NIRTyk8TV+f5XPkotFSuqvaM+t7zWCS0WC7t27Yqtoxd6UuQxokXmCnzlZ0fVZzcDDObrRRcXFxkZGYmVvHSFevfq2u7fAl8o9yehNStoza6prmwG+JSo7QGMajyYt348bedhJBIpjAtWXe/31biv7MEzmUxJi9Vr3dx09pyUmT0LfLcQ5RmhQPA9A/w9GXS1lJppDaVrbXZaD8B09pyUmc2p3uxH+YawEDHgZ1UAyxq+2tpaurq6OHXqVNLNTmvZWntO4lv9y9Aa1Gf6EXAuny+c1xhQbaP/H6TRTFrK8FksFg4ePIgkSRw+fDgGn9ZxneqqqqrCarXS3NxMR0cHra2tBAKBXPYCl4K1Ajq73X7p5s2biyUHoOp6v0W0waBsraamhu7ubiRJoru7e0WXdaaxowZiQ0MDVqt1VZd1GdoRwK1CWHIu+FHS2MNRyhY/eu3AgQNJ9wFnqqbavOm1uqzL0J4G3gPeKBkFVPft/neim6PLWv06Ozs5duzYqq2Uubp1TQ2NRiMul6ucB523ALLdbv/dzZs3c95VJeYBPoju2f1Kuavf9u3bOXbsGNu3b8/7aU6J01W1DU1lal8BvhI/2njDACS62+rLJNk0Xm6JhzbvTzuaoZAuvrOzE7PZXK63zKA+84Mb6oLVb8BfAf+53Esu3d3dPPzww9jt9rTKLdmYNqattrZ2M7ji3cC03W5/K5eEJFcFPEF0UFDZw/fII49w4MABzGZzQZfSEqermkwmytieUhkovgKq6vfXlOlab3y975FHHllz+lWh/naquYJlYtuBObvd/ka2KpiLAn6W6Gy6sjSz2cyBAweKDp/miuM3Q5W5fV5loXgAqur3JNG5dGWZ8Wpj3bR6X7Ez0gJPyCqmdQJPZpsRZ1trOA58rpzvmtFopL6+HoPBsO6kqkxGe2xhCD8HvAJcLjiAKumPkWJkWqlbKBTi9u3b607USpyckG9gtNeemJgom2Ns17BDwGOSJF3OtFsmGwXsBKRyvlvhcJipqSnOnj277mDt+MkJ2qg17d9c48X1JquWqUnAvwKjBQNQVb/TwMly9xnBYBCn07luySV+tIcG36lTp+jq6so5aVlrsmoZ20ngtCRJo5moYKYKWE10BnHZW7ob0rXJCaIoMjk5SSgUQpblVVNSt3gMqNlDwE+BYKEAfFC9toxpoGpHDCROSdXOE67YCj7S7pRJ+6unut8HKMI8l1I1bVTvtWvXSmnKVSlZK/BAJiWZTLS/hejBf1vaks352wSbjvJpvWQweiUTAHvUa8tbOBxmenqaoaGh2OlLFcuOk7QAVCX1KGW80agQWXT8BNSKxawBOJquG05XAWuJTk6qWJwr9vv9zMzMEAqFKm54pd2nMpM3AO8luiGlYnFuOPEQxGwgLvCBNRtlR1RmcgdQldLDVCZbrTJtAkI2B84oipLT75e47QIOp+OG01XA7gpu+VWwfChoiVtazKQDYBPReXEVS7x5Oa5kbGIFRGWmKR8A7lOviiVYrmu5mzgGTJsbMY34b08l/lttiYfgZLqNc5PDp8WBe1LFgeko4O4Kbsndr9YhYzQaM1oPLvKJmRtpKdlJB8D2Cm6rTTsoO/E41nQTkC2yktKeK4B1gK2C22r329LSEpsZmIn73eATM4ttNpWhrAHcqV4VizOTyURra2tWUxS08svQ0BDT09ObfR05JT+pANxO9FTFisWpXy4zZOKX8DbguNZi2w6VocwBVLOXZvWqGLnPkNGSjy3UxNAMNK+XCadSwEag0u6rmtlsprOzk1OnTsVOSq8kH+uaoDKUNYD1Few+cb2Jk60yVb8tlHykzVAqAK0V9Fa6Xm22X6abkbStoIODgytOVt8Cti5DqXyIZSuDp816tlgsHDhwIGvXu4XVLyVDqe6kaavCF39OSFtbW2xudDbj27aw+qVkKBWAxq0GXrzqaQlHW1sb27dvz2oiwhZXv5QMpQKwaquBZzKZaGlpialeZ2dnLObLpu1qi6tfSoZSAShuNfBsNhvHjh3DZrNlrXoV9UufIT1b2BLPg9PAa2lpwWQyZa16FfVL31IBuClL9WvFefkCr6J+6TOUCsDlrZDd5hrnVdQve4ZSAbhpuiXznd1W1C9tC+UCYGCzgJfv7LaifmlbIBcAfZsFvHxmtxX1y8h8uQDoqWS3FfXL0Ty5ADhfjvAlO+280OBV1C87hlIBOAsolEFPYGLjgHb0VqHivIr6pfedVBlaWzDW+oE6aHpGvUoaPL1ej8VioaOjg0996lM8+uijsdPOq6qqigJfRf2S2gwws97Q8lQKOAXcIYOJl6UQ6xUyyVhP/bbQZqN07Y7KUNYA3lKve0sRvo2K9ZLZFttslK5p/GQN4ALgKlX44o9ZLWasl8z9hkKhysTU1eZSGcoaQABHKScaxT7pcj33u4lHrWVrKdlJB8CxUov3tNWMfJxYlG/3u8lnvWRqYzkB2N/fjyRJN4BxNnBCVrJ4byMSjYr7zcjGgRupju1KRwE/Uq9dGwlfqcR7FfebtmncrP9803ghNzBSCvAVu7ZXcb852YjKTs4AAgxvBHwWi2UFfKUQ71Xcb9qWFjMpAVR9+AeqTy+amc3mksp0K+434/jvg3SObU1XAd8H/lisdx8/BuPAgQMlCZ9mm3zQeLb2R5WZvAHoBd4r1rvX5u9lOwaj2DHgJp/1nI29pzKTHwBVKX0HmCuG+uUyf68C34bbHPBOuqemZ5JKDqlXUdQvm/l7G5GAVNxvbpxkAuA0MFBRv0oCksIGVFbyC6AqqW8Dk1td/SoJyJo2CbydrvvNVAEBLqjXlla/SgyYPz4yBTAIvFVRv4qtYW+pjBQGQFVafwdczLf6NTU10dPTQ0tLS1moX8VW2UXgd5m432wUEGAU6M/nO48/9qq6urqifuVp/SobhQVQJfx14MN8vXOj0Zj1sVcVKwn7EHg9U/XLVgEBLgP/nk/3m+2pkxUrCft3lYniAKiSfjYbyV1LAbVzdyvut+xsFDibjfrlooAA54Bf5ysGzOXk8Y2ycn3febZfqywUF0CV+F+SZtfDZrRcT0zfBPY+8Mts1S9XBQS4BLyyFe98JXYF9dlfysmL5JR3R8nvI1ob3FImCMJWV8DfAX25qF8+FBDgKvBvwNJWewJbOAZcUp/51ZzvYa4voH4DXlQvKhBuCXsReDFX9cuXAtLf378A/II8FqcriUjJ2ofAL9RnXhoAqvYG8EIlEdn09oL6rCkpAFU5/ulWglBLRLbQMuILwE/z4XoLoYD09/dPAz8BrmylGDC+kWIT2xXgJ+ozLk0AVTsH/IgibGAqJTe8yVvJ5tRnei7vX+B8v6Aqzz8C/iXd3ynnzmJBEFZtI92ErvhfgB/l0/VqVpANtzdv3sRut18HmoAjqVxYTU0Nu3btoqWlBYPBUHYNCaIoYjAYMJvNeDweFhYWWF5eRlGUzRL3/aC/v78gR3YUbMf3zZs3PXa7/RbQAexZT/0ikQiKorBr166SnoKwngrq9Xrq6uqwWCx4PB7m5+dZWir72vwbKnwFmw1U6IBlEPgHoAE4utZ/2gwDfuInt4ZCIWZnZxkfHy/n7ZrvqM9usKD3rZAvHueK/UQHnTespSBms5ldu3bR3Nxctn2Boiii1+uRZZlbt24xNzfH0tJSObrij4EfkIe13g0FMA7C94ke23kfYF3LDcuyTHt7O1artezc8FrxoMfjKbd4cFKF7yeFhq8oAMZB+HsgAnwaqEkGoU6no7W1lYaGBgwGQ1lmk4nxoM/nw+v1Eg6HywHCaRW+f8wHfNq9EEVxzc9eNJlRIRxUIbwvEUJZlllaWiIQCFBfX8+2bdvKMiPWVLCqqoq6ujrq6uoIhUIIgsDS0lIpgzgN/D3w//KlfBaLhT179tDc3MzS0lLScKSofk6FcEB1x4cT3XE4HMbn8xEKhWhrayt7V1xVVcW2bdtob2+ntbWVQCCAz+crRQg1t5s3+AwGA52dnTzzzDOcOHECv9/P9PT0qkN8iv5045TQD3TFJyaKohAOhxFFsexdcTyEVquVhoYG6uvrY2q4vLyMLMulAOLH+XS7mtXV1dHT08MXvvAFDh8+TE1NDcPDw9y9e3dFpWND5CUuJrxLtE64M5krtlqt1NXVldRQ8mziIJ1Oh8FgiKmhzWZDlmVEUYwlKBsUarxTiITDYDCwf/9+vvrVr3L06FGsVit+v58LFy5w584dIpHIxgKYkB3fApqJK1aHw2E8Hg8+n4/a2tqyhzBRDZubm+no6MBms6EoCiaTCbPZHHPN8U2u6105QvtGIUotoijS0NDA/fffz5NPPklrayuiKDIzM8Nbb73F7du3V9RGN3TlXD0I5zdEj/W8AzytqaDP52N4+JMCfKmdD5LtwxFFEZ1Oh8lkoqWlhfb29tgxD9qswXSK8bIsEwwGmZqayuZo2BeAfwQG8w1fY2Mjvb29nDlzht27d2MwGAiHw5hMJmw2G1evXl0RB+oNBsOaH1BbIis0hMCgJEm3iB5u95dAgyzLeL1ehoeHkWU5lpiUyglJ+QLRbDbH6p8dHR2EQqG0AIxEIjidTs6ePYvL5Up3xWWOaGPBP/X39zvz/ZkaGxs5fvw4Tz/9NL29vVit1pjy22w2Hn/8ca5evYrX62V5eTkK4NGjR5PCFwgEcDgceDyeoiyP9ff3OyVJ+i7R88WeAe7XILx69Sput7vkzojLF4gQbesym81pf+G1kk4GWwGuEO1SyntXSyJ8x48fp6GhIfZ8tJUum822avSe/tlnn0367XI4HPT19XHp0iXm5+eL6ZJ/RPSIp78AnpZlmcXFRSYmJpidnY0pxGZwyWvBuJ4pihJL1Obn59OdzvoC0Ubhc4WAr6GhYQV8jY2Nq8RBW6ZM/IxJFVBRFPbu3YuiKDgcDhYXF2OSWQwIgXOSJA0T3QDztKIoh7TEZDO65HRNC4t8Ph/Xrl3jwoULqeZTf8gnbfTThXhPVquV3t7edeFbz/RrSXh9fT3t7e2YzeYNKRH09/dPS5L0v4meOfFnwFdkWTZsZpecKubz+/1MTU3hdDo5f/48165dw+/3J/XQRLdO/gJ4o1BrugaDAbvdzpkzZ+jt7c0YvnWz4LUks9hZMvCGJElDRKevf1mW5dNbwSUnwuf1ehkZGeH8+fM4nU6mpqbWal/7HdFN4y/ma+vkWmaxWNi3bx9dXV3U19dnJQBlsYGhv79/QZKkfyY6APuMoihPhcPheze7S050uW+++SbXrl3D5/Mlq1C8T3RWSx9wtdCdLFpm+8QTT9De3s5a1ZSsAJRlmeXl5dhyUYlACHBVkqSrRMfB/qksy5/3er2diS65s7OTmpqasp1aoIEXCASYnp6OudyRkRG8Xm/iMxklOiLtl8ClYrRQaZltdXU1O3bsSDtMS+ZV9fEfWFubXFxcZHx8nOvXr+P3+0tq4Vy9wZckSboEnJVl+cnFxcXPTUxMHJqdnSUQCBAIBGJ7dZuamjCZTCXvmuM3ZgWDQaanp3G5XAwODuJyuZK53A+JTiY9W4jsNp1sPBAIcPv2bbxeL0ajcV2vo5Vi2traGB0dZWlpCVmWETweD4uLi7hcLgKBAMvLyzidTl599VVGRka4ceMGi4uLsfVK7Y8Uo0idjkmSBHAceEwURclsNp/U4GtubqanpwebzUZLSwvV1dUlp4rxaud2u2OrIkNDQ7hcLqanpwkEAvH3+6LqAV4HLhcbvMRE9eTJk3zta1/jgQceWFH7Swbs/Pw8Fy9e5Gc/+xkDAwMsLCygv3LlCk6nk9deew2n08ny8jKBQACXy4XP54uVXwwGAxaLhdbWVgAmJydjP99IENUHcFmSpMuyLP/r4uLi6UAg8JAoig86HI5Wp9OJzWajp6enZFRxLbUbGhqK7Y1xu93x4E2q8e9bapIxupHgaebxeBgYGIh9oU+ePEl9fX1SdywIQqxkA1BTU4PT6UQ4duxYDDhN6eKX4QRBoKamhj179tDV1cXjjz8OwGuvvcb169cZGxsr2mpJBopYDTwoCMIDOp2u12Qy9TQ1NTWspYraDRMEoSDqqMGmKAqKohAMBtdUu2AwqP3/OUVRtOz/bRXAYCmAlxjXNTU18cgjj/Dtb3+bgwcPrrs6E4lE8Hg8OBwOAoEAgsFgWHfdt6qqiq6uLr75zW/y6U9/mo6ODgAcDgcjIyO89NJLRV0tyQLGFkEQekRRPCqK4n3V1dVHWlpadmmq2NTUFINOm3SVC5TxsGmuRwMuFAqtOOQwidqNK4ryR7X2+Q7RUyenSw26ZPXAQ4cO8Z3vfIdHH32UhoaGdZOS+JxDn2rvqhY87t+/n87OTsxmMwC1tbXcc889yLKM0+ks6mpJhu55GviNJEm/iUQiteFw+N5AIHB4enq62+FwdBmNxn2iKO7SvsnapKv1oFwvMI+HTYMx8VRN7ZDDYDA4LsvyR7IsjyiKMgx8oJZTvBsJXaax/tLSEhMTE7z66quxE+7XK8usWANPV2arqqpW9OQZjUbq6+tXbCYvNQCTwOjVMmifz4ff728SBGEfsEcQhN0TExPtExMTNqPRuFMUxR2iKDY3NTUJ8VCmUr942FQAlVAoNON2u+8Eg8FbiqK4FEVxyLI8pijKDaLr3u6497jhLtVqtdLa2hpbivX5fCl/Lz6RzSQnyKkQrdPpqK2tpb29nZGRkVX9/iUOI+qDd0uSdBmijbB+v79OEISdwHZBEJonJiYaJyYm6o1Go1UURQtgAoxAFZ/M1pGBZVmWQ6FQKOB2u33BYNCjKMo8MKsoyowsy1OKotwCFpK8j5Kx2traWCv94uIizz33HKOjoynbvbQGCa28UhQA46vho6OjeL3eshxHkQDCgnpdkyRJgzLt9XAtiYtXgVKP4eIFpbGxkWPHjnHgwAGGh4cz+tx+vx+n00lnZycGgyGt1Sh9qiQkVaxgsVhi8aHL5Uq7o7cMwdz0FolEmJ2d5e233waIZefpNLtq9eOXX34Zi8VCb28vdXV1KQHW33fffTk1nxoMBnbv3s2ZM2dYXFyMFRgTyzkVKw/zer38/ve/Z2xsjNnZWbxeb8Z1QS0mbGtrS6mC+u9///s5NZ+uVWDUCtrF7KquWH5qltqGsEy3jcqyzNzcHBcvXsThcGAymVImbvr777+fvXv3IggCt2/f5sMPP8w4jtPpdDQ0NHDy5Ena29tXLOn19fUxMDDA3NxcBcIyMUVRVmydzBTghYUFhoeH06qd6qurq2loaKCrq4t9+/YxPj7O3Fzm03V1Oh11dXV0d3fHvjn79++npiY6gePixYslWayuWGEATncsnV7LZtva2njssccYHh7G4/FkNdcuccVAr9fT09PD/Pw84+PjsbEUFauYZv8fXszUtBgjqRoAAAAASUVORK5CYII=';

        function formatFee(raw) {
            const trimmed = raw.trim();
            if (!trimmed) return '';
            const num = Number(trimmed.replace(/,/g, ''));
            if (!isFinite(num)) return trimmed;
            return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }

        async function generateBL() {
            if (!blReady) {
                if (blImg.complete && blImg.naturalWidth > 0) {
                    blReady = true;
                } else {
                    await new Promise((res) => {
                        const t = setTimeout(res, 4000);
                        blImg.addEventListener('load', () => { blReady = true; clearTimeout(t); res(); }, { once: true });
                        blImg.addEventListener('error', () => { clearTimeout(t); res(); }, { once: true });
                    });
                }
            }
            if (!blReady) return;
            if (window.kpFontsReady) await window.kpFontsReady;

            const blNo = document.getElementById('bl_no').value.trim();
            const officeRaw = document.getElementById('bl_office').value.trim().toUpperCase().replace(/\s+/g, ' ').replace(/\s*DISTRICT\s*COUNCIL\s*$/, '').trim();
            const office = officeRaw ? officeRaw + ' DISTRICT COUNCIL' : '';
            const tin = document.getElementById('bl_tin').value.trim();
            const name = document.getElementById('bl_name').value.trim().toUpperCase();
            const business = document.getElementById('bl_business').value.trim().toUpperCase();
            const type = document.getElementById('bl_type').value.trim().toUpperCase();
            const issue = document.getElementById('bl_issue').value.trim();
            const exp = document.getElementById('bl_expire').value.trim();
            const principal = document.getElementById('bl_principal').value.trim().toUpperCase();
            const region = document.getElementById('bl_region').value.trim();
            const ward = document.getElementById('bl_ward').value.trim();
            const street = document.getElementById('bl_street').value.trim();
            const fee = formatFee(document.getElementById('bl_fee').value);

            let hc = '';
            try {
                const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(blNo + '|' + tin + '|' + exp + '|' + name));
                hc = Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
            } catch (e) {
                let h = 0x811c9dc5, out = '';
                const src = blNo + tin + exp + name;
                for (let r = 0; r < 8; r++) { for (let i = 0; i < src.length; i++) { h ^= src.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; } out += h.toString(16).padStart(8, '0'); }
                hc = out.toUpperCase();
            }
            const qrPayload = JSON.stringify({ licenceNumber: blNo, tin: tin, expireDate: exp, hc: hc });

            const qrOffscreen = document.createElement('canvas');
            if (window.QRCode && window.QRCode.toCanvas) {
                await window.QRCode.toCanvas(qrOffscreen, qrPayload, {
                    scale: 12,
                    margin: 0,
                    errorCorrectionLevel: 'M',
                    color: { dark: '#000000', light: '#FFFFFF' }
                });
            }

            blCanvas.width = 2160;
            blCanvas.height = 3030;
            blCtx.setTransform(1, 0, 0, 1, 0, 0);
            blCtx.clearRect(0, 0, blCanvas.width, blCanvas.height);
            blCtx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
            blCtx.imageSmoothingEnabled = true;
            blCtx.imageSmoothingQuality = 'high';
            blCtx.drawImage(blImg, 0, 0, 720, 1010);

            const fontFamily = 'Arial, Helvetica, "Noto Sans", sans-serif';
            if (blNo) {
                blCtx.textAlign = 'center';
                blCtx.fillStyle = '#2C8CB3';
                blCtx.font = `700 13.5px ${fontFamily}`;
                blCtx.fillText(`B.L. NO : ${blNo.toUpperCase()}`, 360, 226);
            }

            blCtx.textBaseline = 'alphabetic';
            blCtx.textAlign = 'left';
            const capWords = v => v.toLowerCase().replace(/(^|[\s\-\/(])([a-zà-ÿ])/g, (m, pre, ch) => pre + ch.toUpperCase());
            const blFields = [
                { text: office, x: 255, y: 322.7, maxW: 425 },
                { text: tin, x: 255, y: 353.7, maxW: 425 },
                { text: name, x: 255, y: 384.7, maxW: 425 },
                { text: business, x: 255, y: 417.7, maxW: 425 },
                { text: type, x: 255, y: 449.7, maxW: 425 },
                { text: issue, x: 255, y: 477.7, maxW: 425 },
                { text: exp, x: 255, y: 509.0, maxW: 425 },
                { text: principal, x: 255, y: 536.7, maxW: 425 },
                { text: capWords(region), x: 255, y: 611.7, maxW: 178, keepCase: true },
                { text: capWords(ward), x: 255, y: 643.7, maxW: 178, keepCase: true },
                { text: capWords(street), x: 255, y: 674.7, maxW: 178, keepCase: true },
                { text: fee, x: 255, y: 739.7, maxW: 178 },
            ].filter(f => f.text).map(f => ({ ...f, out: f.keepCase ? f.text : f.text.toUpperCase() }));

            let fs = 12.5;
            blCtx.font = `700 ${fs}px ${fontFamily}`;
            while (fs > 9.5 && blFields.some(f => blCtx.measureText(f.out).width > f.maxW)) {
                fs -= 0.25;
                blCtx.font = `700 ${fs}px ${fontFamily}`;
            }
            blCtx.fillStyle = '#000000';
            blCtx.font = `700 ${fs}px ${fontFamily}`;
            for (const f of blFields) {
                if (blCtx.measureText(f.out).width > f.maxW) {
                    blCtx.fillText(f.out, f.x, f.y, f.maxW);
                } else {
                    blCtx.fillText(f.out, f.x, f.y);
                }
            }

            if (window.QRCode && window.QRCode.toCanvas) {
                try {
                    if (!blEmblemImg.complete || !(blEmblemImg.naturalWidth > 0)) {
                        await new Promise((res) => {
                            const t = setTimeout(res, 1200);
                            blEmblemImg.onload = () => { clearTimeout(t); res(); };
                            blEmblemImg.onerror = () => { clearTimeout(t); res(); };
                            const s = blEmblemImg.getAttribute('src') || blEmblemImg.src;
                            blEmblemImg.src = s;
                        });
                    }
                    if (blEmblemImg.decode) { try { await blEmblemImg.decode(); } catch (e) {} }
                    blEmblemReady = !!(blEmblemImg.naturalWidth > 0);
                } catch (e) { blEmblemReady = false; }

                blCtx.fillStyle = '#FFFFFF';
                blCtx.fillRect(438, 550, 190, 206);
                blCtx.imageSmoothingEnabled = false;
                blCtx.drawImage(qrOffscreen, 452, 572, 162, 162);
                blCtx.imageSmoothingEnabled = true;

                if (blEmblemReady) {
                    blCtx.fillStyle = '#FFFFFF';
                    blCtx.beginPath(); blCtx.arc(533, 653, 16.5, 0, Math.PI * 2); blCtx.fill();
                    blCtx.save();
                    blCtx.beginPath(); blCtx.arc(533, 653, 14.5, 0, Math.PI * 2); blCtx.clip();
                    blCtx.drawImage(blEmblemImg, 518.5, 638.5, 29, 29);
                    blCtx.restore();
                }
            }
        }

        function downloadBL(type) {
            const name = (document.getElementById('bl_name').value.trim() || 'BusinessLicense').replace(/\s+/g, '_');
            const wmm = 148;
            const hmm = Math.round((blCanvas.height / blCanvas.width) * wmm * 10) / 10;
            exportDoc(blCanvas, type, `Business_License_${name}`, {
                pngWidth: 2160,
                pdfWidth: 2160,
                pdfMm: [wmm, hmm],
                pdfQuality: 0.95
            });
        }

        
        let offerData = null, offerSkew = 0, offerTimer = null;
        const STK_NETS = { mpesa: 'M-Pesa', mixx: 'Mixx by Yas', halopesa: 'HaloPesa', halotel: 'Halotel', airtel: 'Airtel Money', nmb: 'NMB Bank', crdb: 'CRDB Bank', nbc: 'NBC Bank', boa: 'Bank of Africa', azania: 'Azania Bank', equity: 'Equity Bank', dtb: 'DTB Bank', pbz: 'PBZ Bank', selcom: 'Selcom' };
        const STK_KINDS = { lipa: 'Lipa Namba', agent: 'Uwakala', bank: 'Lipa Benki' };
        const STK_AVAIL = { lipa: ['mpesa', 'mixx', 'halopesa', 'airtel'], agent: ['mpesa', 'mixx', 'halopesa', 'airtel'], bank: ['nmb', 'crdb', 'nbc', 'boa', 'azania', 'equity', 'dtb', 'pbz', 'selcom'] };
        // Template za benki (800x1120): mpangilio mmoja kwa zote
        const BANK_QR = [220, 255, 360];
        const BANK_NUM = { cx: 400, cy: 795, px: 84, maxW: 600, color: '#000000', weight: '900', sw: 0.035 };
        const BANK_NAME = { cx: 400, cy: 925, px: 46, maxW: 620, color: '#000000', weight: '800', sw: 0.03 };
        const STK_TEMPLATES = {
            'agent:mpesa': { img: 'stickers/agent_mpesa.png', digits: 6, row: { x0: 421, x1: 1199, y: 213, h: 130, w: 122, gap: 10, r: 22, shadow: true, mS: 10, mT: 5, mB: 16, sT: 7, sB: 19 }, boxes: [[421, 213, 121, 130], [552, 213, 121, 130], [683, 213, 124, 130], [816, 213, 121, 130], [947, 213, 121, 130], [1077, 213, 122, 130]], nameBox: [424, 429, 780, 122] },
            'agent:mixx': { img: 'stickers/agent_mixx.png', maxNum: 10, numBox: [188, 320, 904, 146], nameBox: [188, 567, 904, 146] },
            'agent:halopesa': { img: 'stickers/agent_halopesa.png', digits: 7, row: { x0: 44, x1: 1257, y: 451, h: 190, w: 160, gap: 15, r: 22, shadow: false, mS: 6, mT: 6, mB: 6, sT: 8, sB: 8 }, boxes: [[44, 451, 175, 190], [235, 451, 165, 190], [415, 451, 160, 190], [590, 451, 158, 190], [762, 451, 156, 190], [932, 451, 155, 190], [1101, 451, 156, 190]], nameBox: [43, 659, 1214, 151] },
            'agent:airtel': { img: 'stickers/agent_airtel.png', maxNum: 8, numBox: [104, 201, 682, 117], nameBox: [132, 398, 626, 89] },
            'lipa:halotel': { img: 'stickers/lipa_halotel.png', digits: 7, row: { x0: 48, x1: 611, y: 178, h: 96, w: 70, gap: 12, r: 0, shadow: false, mS: 3, mT: 3, mB: 3, sT: 5, sB: 5 }, boxes: [[48, 178, 69, 96], [131, 178, 69, 96], [213, 177, 69, 97], [295, 178, 70, 96], [377, 178, 70, 96], [459, 179, 70, 95], [541, 179, 70, 95]], nameBox: [48, 287, 563, 91] },
            'lipa:airtel': { img: 'stickers/lipa_airtel.png', maxNum: 12, qr: [126, 141, 310], num: { cx: 280, cy: 609, px: 80, maxW: 490, color: '#ffffff', weight: '900', sw: 0.035 }, name: { cx: 280, cy: 524, px: 44, maxW: 510, color: '#ffffff', weight: '800', sw: 0.03 } },
            'lipa:mpesa': { img: 'stickers/lipa_mpesa.png', maxNum: 12, qr: [199, 256, 320], num: { cx: 359, cy: 700, px: 56, maxW: 590, color: '#000000', weight: '900', sw: 0.035 }, name: { cx: 359, cy: 796, px: 38, maxW: 590, color: '#000000', weight: '800', sw: 0.03 } },
'lipa:halopesa': { img: 'stickers/lipa_halopesa.png', maxNum: 12, card: [354, 348, 531, 531, 30], qr: [380, 374, 479],
                row: { x0: 237, x1: 999, y: 1038, h: 81, w: 81, gap: 16, r: 10 }, digitPx: 60,
                nameBar: [78, 1152, 1080, 96, 16], name: { cx: 618, cy: 1200, px: 56, maxW: 1010, color: '#000000', weight: '800', sw: 0.03 } },
            'bank:nmb': { img: 'stickers/lipa_nmb.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:crdb': { img: 'stickers/lipa_crdb.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:nbc': { img: 'stickers/lipa_nbc.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:boa': { img: 'stickers/lipa_boa.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:azania': { img: 'stickers/lipa_azania.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:equity': { img: 'stickers/lipa_equity.png', lw: 800, maxNum: 12, qr: BANK_QR, num: BANK_NUM, name: BANK_NAME },
            'bank:dtb': { img: 'stickers/lipa_dtb.png', lw: 800, maxNum: 12, num: BANK_NUM, name: BANK_NAME },
            'bank:pbz': { img: 'stickers/lipa_pbz.png', lw: 800, maxNum: 12, num: BANK_NUM, name: BANK_NAME },
            'bank:selcom': { img: 'stickers/lipa_selcom.png', lw: 800, maxNum: 12, qr: [68, 209, 669],
                num: { cx: 402, cy: 1031, px: 62, maxW: 650, color: '#000000', weight: '900', sw: 0.035 },
                name: { cx: 402, cy: 966, px: 34, maxW: 670, color: '#000000', weight: '800', sw: 0.03 } },
            'lipa:mixx': { img: 'stickers/lipa_mixx.png', maxNum: 12, qr: [243, 322, 310], num: { cx: 398, cy: 738, px: 48, maxW: 360, color: '#000000', weight: '900', sw: 0.035 }, name: { cx: 398, cy: 831, px: 40, maxW: 510, color: '#000000', weight: '800', sw: 0.03 } }
        };

        // ===== TIPS / TanQR (EMVCo Merchant-Presented QR) =====
        // Muundo huo huo wa QR za kwenye sticker halisi za M-Pesa, Mixx by Yas na Airtel Money
        // (kikoa tz.go.bot.tips), ili programu za simu/benki zisome Lipa Namba na kulipa kwa kuscan.
        const STK_TIPS = {
            mpesa:  { psp: '02503', mcc: '0000', init: '11' },
            mixx:   { psp: '02501', mcc: '4131', init: '12' },
            airtel: { psp: '02504', mcc: '0000', init: '11' },
            halopesa: { psp: '02506', mcc: '0000', init: '11', ref: 'MER' },
            // Benki: PSP na MCC zimesomwa kutoka kwenye sticker halisi za benki husika
            nmb:    { psp: '01016', mcc: '5812', init: '11' },
            crdb:   { psp: '01003', mcc: '5949', init: '11' },
            nbc:    { psp: '01015', mcc: '4900', init: '11' },
            boa:    { psp: '01009', mcc: '5814', init: '11' },
            azania: { psp: '01031', mcc: '5812', init: '11' },
            equity: { psp: '01047', mcc: '7392', init: '11' },
            // Selcom: PSP, MCC na kiungo cha selcompay.me vimesomwa kutoka kwenye QR ya sticker halisi ya Selcom
            selcom: { psp: '03998', mcc: '5999', init: '11', selcom: true }
            // DTB na PBZ: weka psp ya benki hiyo hapa, kisha ongeza 'dtb', 'pbz' kwenye STK_AVAIL.bank
        };
        function stkTlv(tag, val) { return tag + String(val.length).padStart(2, '0') + val; }
        function stkCrc16(str) {
            let c = 0xFFFF;
            for (let i = 0; i < str.length; i++) {
                c ^= str.charCodeAt(i) << 8;
                for (let b = 0; b < 8; b++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
            }
            return c.toString(16).toUpperCase().padStart(4, '0');
        }
        function stkTipsPayload(net, num, name, o) {
            o = o || {};
            const T = STK_TIPS[net];
            if (!T) throw new Error('Mtandao huu hauna TIPS QR');
            const clean = (v, n) => String(v || '').toUpperCase().replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
            const till = String(num).replace(/\D/g, '');
            const acct = stkTlv('00', 'tz.go.bot.tips') + stkTlv('01', T.psp) + stkTlv('02', till);
            let extra = stkTlv('03', o.store || till);
            if (T.ref) extra += stkTlv('05', T.ref);
            if (o.term) extra += stkTlv('07', o.term);
            let p = stkTlv('00', '01') + stkTlv('01', T.init) + stkTlv('26', acct) + stkTlv('52', T.mcc) + stkTlv('53', '834') + stkTlv('58', 'TZ')
                  + stkTlv('59', clean(name, 40)) + stkTlv('60', clean(o.city, 15) || 'TANZANIA');
            if (o.postal) p += stkTlv('61', clean(o.postal, 10));
            p += stkTlv('62', extra);
            if (T.selcom) p += stkTlv('81', stkTlv('00', 'tz.co.selcom') + stkTlv('01', ' https://selcompay.me/' + till + ' '));
            p += '6304';
            return p + stkCrc16(p);
        }
        const STK_MAX_DIGITS = 20; // kikomo cha usalama tu; template hazimlazimishi idadi ya tarakimu
        const stk = { kind: null, net: null, step: 'type' };
        const stkImgs = {};
        const stkThumb = src => src.replace('stickers/', 'stickers/thumbs/').replace('.png', '.jpg');
        const stkEl = id => document.getElementById(id);
        const stkTpl = () => STK_TEMPLATES[stk.kind + ':' + stk.net] || null;

        function stkLoadImg(src) {
            if (!stkImgs[src]) {
                stkImgs[src] = new Promise((res, rej) => {
                    const im = new Image();
                    im.onload = () => res(im);
                    im.onerror = () => { delete stkImgs[src]; rej(new Error('img')); };
                    im.src = src;
                });
            }
            return stkImgs[src];
        }

        function stkShow(step) {
            stk.step = step;
            stkEl('stkStepType').style.display = step === 'type' ? 'block' : 'none';
            stkEl('stkStepNet').style.display = step === 'net' ? 'block' : 'none';
            stkEl('stkStepForm').style.display = step === 'form' ? 'block' : 'none';
            stkEl('stkResultSection').style.display = step === 'result' ? 'block' : 'none';
            window.scrollTo(0, 0);
        }

        function stkBack() {
            if (stk.step === 'net') stkShow('type');
            else if (stk.step === 'form') stkShow('net');
            else switchView('home');
        }

        function stkCard(title, sub, img, onClick) {
            const b = mk('button', 'stk-card');
            b.type = 'button';
            const im = document.createElement('img');
            im.src = stkThumb(img); im.alt = title;
            const t = mk('div'); t.append(mk('b', '', title), mk('span', '', sub));
            b.append(im, t);
            b.addEventListener('click', onClick);
            return b;
        }

        function stkInit() {
            const g = stkEl('stkTypeGrid');
            g.textContent = '';
            g.append(
                stkCard('Lipa Namba', 'Sticker yenye QR, namba na jina', 'stickers/lipa_mpesa.png', () => stkPickKind('lipa')),
                stkCard('Uwakala', 'Namba ya wakala na jina la wakala', 'stickers/agent_mpesa.png', () => stkPickKind('agent')),
                stkCard('Lipa Benki', 'Sticker za benki: QR, namba na jina', 'stickers/lipa_nmb.png', () => stkPickKind('bank'))
            );
        }

        /* Reload isimrudishe mtu mwanzo wa Sticker: hatua na alichoandika vinahifadhiwa */
        window.addEventListener('pagehide', () => {
            try { sessionStorage.setItem('kp_stk', JSON.stringify({ kind: stk.kind, net: stk.net, step: stk.step, num: stkEl('stk_num').value, name: stkEl('stk_name').value, city: stkEl('stk_city').value })); } catch (e) {}
        });
        function stkRestore() {
            let s = null;
            try { s = JSON.parse(sessionStorage.getItem('kp_stk') || 'null'); } catch (e) {}
            if (!s || !STK_AVAIL[s.kind]) return;
            stkPickKind(s.kind);
            if (s.step === 'net' || !STK_AVAIL[s.kind].includes(s.net)) return;
            stkPickNet(s.net);
            stkEl('stk_num').value = s.num; stkEl('stk_name').value = s.name; stkEl('stk_city').value = s.city;
        }

        function stkPickKind(kind) {
            stk.kind = kind; stk.net = null;
            stkEl('stkNetTitle').textContent = 'Chagua Mtandao wa ' + STK_KINDS[kind];
            const g = stkEl('stkNetGrid');
            g.textContent = '';
            STK_AVAIL[kind].forEach(n => {
                const t = STK_TEMPLATES[kind + ':' + n];
                g.append(stkCard(STK_NETS[n], STK_KINDS[kind], t.img, () => stkPickNet(n)));
            });
            stkShow('net');
        }

        function stkPickNet(net) {
            stk.net = net;
            const t = stkTpl();
            const agent = stk.kind === 'agent';
            stkEl('stkFormTitle').textContent = STK_KINDS[stk.kind] + ' · ' + STK_NETS[net];
            stkEl('stkNumLabel').textContent = agent ? 'Namba ya Wakala' : 'Lipa Namba';
            stkEl('stkNameLabel').textContent = agent ? 'Jina la Wakala' : 'Jina la Biashara / Mmiliki';
            const num = stkEl('stk_num');
            num.maxLength = STK_MAX_DIGITS;
            num.placeholder = 'Andika namba (tarakimu tu)';
            stkEl('stk_name').placeholder = agent ? 'Mfano: DANIEL MASHIKA' : 'Mfano: AMOSI ANDREA FULUNGU';
            stkEl('stkFormPrev').src = stkThumb(t.img);
            stkEl('stkCityRow').style.display = agent ? 'none' : '';
            stkClearForm();
            stkShow('form');
        }

        function stkClearForm() { stkEl('stk_num').value = ''; stkEl('stk_name').value = ''; if (stkEl('stk_city')) stkEl('stk_city').value = ''; }
        function stkReset() { stk.kind = null; stk.net = null; stkClearForm(); stkShow('type'); }
        function stkNumInput(el) { el.value = el.value.replace(/\D/g, '').slice(0, STK_MAX_DIGITS); }

        function stkValidate() {
            const t = stkTpl();
            if (!t) return 'Chagua aina ya sticker na mtandao kwanza.';
            const num = stkEl('stk_num').value.trim(), name = stkEl('stk_name').value.trim();
            if (num.length < 3) return 'Weka namba sahihi (angalau tarakimu 3).';
            if (!name) return 'Tafadhali weka jina.';
            return '';
        }

        function stkLabel() {
            return ('STICKER · ' + STK_KINDS[stk.kind] + ' · ' + STK_NETS[stk.net] + ' · ' + stkEl('stk_name').value.trim()).slice(0, 120);
        }

        const stkFont = (px, w) => w + ' ' + px + 'px "StkFont", Arial, "Liberation Sans", Helvetica, sans-serif';
        let stkFontsP = null;
        function stkLoadFonts() {
            if (!stkFontsP) {
                const ff = new FontFace('StkFont', 'url(fonts/Montserrat-Variable.ttf)', { weight: '100 900' });
                stkFontsP = ff.load().then(x => { document.fonts.add(x); }).catch(() => {});
            }
            return stkFontsP;
        }

        function stkSpaced(ctx, text, cx, cy, maxW, px, color, weight, track, sw) {
            let p = px, tw = 0;
            const meas = () => { ctx.font = stkFont(p, weight); let w = 0; for (const ch of text) w += ctx.measureText(ch).width; return w + (text.length - 1) * track * p; };
            tw = meas();
            while (tw > maxW && p > 8) { p -= 1; tw = meas(); }
            ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            let x = cx - tw / 2;
            if (sw) { ctx.strokeStyle = color; ctx.lineWidth = sw * p; ctx.lineJoin = 'round'; }
            for (const ch of text) { ctx.fillText(ch, x, cy + p * 0.36); if (sw) ctx.strokeText(ch, x, cy + p * 0.36); x += ctx.measureText(ch).width + track * p; }
        }

        function stkErase(oc, r) {
            const c = oc.getContext('2d');
            const x0 = Math.max(0, r.x0 - r.mS), x1 = Math.min(oc.width, r.x1 + r.mS);
            const st = r.y - r.sT, sb = r.y + r.h + r.sB, yt = r.y - r.mT, yb = r.y + r.h + r.mB;
            const im = c.getImageData(x0, st, x1 - x0, sb - st + 1), d = im.data, W = im.width, H = im.height;
            for (let x = 0; x < W; x++) {
                const a = x * 4, b = ((H - 1) * W + x) * 4;
                for (let y = yt - st; y <= yb - st; y++) {
                    const k = y / (H - 1), o = (y * W + x) * 4;
                    for (let ch = 0; ch < 3; ch++) d[o + ch] = d[a + ch] + (d[b + ch] - d[a + ch]) * k;
                    d[o + 3] = 255;
                }
            }
            c.putImageData(im, x0, st);
        }

        function stkRound(ctx, x, y, w, h, r) {
            ctx.beginPath();
            if (!r) { ctx.rect(x, y, w, h); return; }
            ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
        }

        function stkNewBoxes(ctx, S, row, n) {
            const span = row.x1 - row.x0;
            const gap = n > 12 ? Math.max(3, row.gap * 0.5) : row.gap;
            const w = Math.min(row.w, (span - (n - 1) * gap) / n);   // masanduku mengi = membamba, ila yote yanaonekana
            const total = n * w + (n - 1) * gap;
            let x = (row.x0 + row.x1) / 2 - total / 2;
            const pos = [];
            ctx.save();
            if (row.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 8 * S; ctx.shadowOffsetY = 4 * S; }
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < n; i++) {
                stkRound(ctx, x, row.y, w, row.h, Math.min(row.r, w / 3)); ctx.fill();
                pos.push([x, row.y, w, row.h]); x += w + gap;
            }
            ctx.restore();
            return pos;
        }

        function stkLine(ctx, text, cx, cy, maxW, px, color, weight, sw) {
            let p = px;
            ctx.font = stkFont(p, weight);
            while (ctx.measureText(text).width > maxW && p > 8) { p -= 1; ctx.font = stkFont(p, weight); }
            ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
            ctx.fillText(text, cx, cy + p * 0.36);
            if (sw) { ctx.strokeStyle = color; ctx.lineWidth = sw * p; ctx.lineJoin = 'round'; ctx.strokeText(text, cx, cy + p * 0.36); }
        }

        // Jina refu: lipunguzwe kidogo, likizidi liende mistari miwili (bado kubwa na nzito)
        function stkName(ctx, text, cx, cy, maxW, px, color, weight, sw) {
            ctx.font = stkFont(px, weight);
            let p = px;
            while (ctx.measureText(text).width > maxW && p > px * 0.72) { p -= 1; ctx.font = stkFont(p, weight); }
            const words = text.split(/\s+/);
            if (ctx.measureText(text).width <= maxW || words.length < 2) { stkLine(ctx, text, cx, cy, maxW, p, color, weight, sw); return; }
            let best = null, bestW = Infinity;
            const q0 = px * 0.78; ctx.font = stkFont(q0, weight);
            for (let i = 1; i < words.length; i++) {
                const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
                const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
                if (m < bestW) { bestW = m; best = [a, b]; }
            }
            stkLine(ctx, best[0], cx, cy - q0 * 0.56, maxW, q0, color, weight, sw);
            stkLine(ctx, best[1], cx, cy + q0 * 0.56, maxW, q0, color, weight, sw);
        }

        function stkBox(ctx, text, box, px, color, weight, sw) {
            const [x, y, w, h] = box, maxW = w - 48, cx = x + w / 2, cy = y + h / 2;
            let p = px;
            ctx.font = stkFont(p, weight);
            while (ctx.measureText(text).width > maxW && p > px * 0.6) { p -= 1; ctx.font = stkFont(p, weight); }
            if (ctx.measureText(text).width <= maxW) { stkLine(ctx, text, cx, cy, maxW, p, color, weight, sw); return; }
            const words = text.split(/\s+/);
            let best = null;
            if (words.length > 1) {
                p = Math.min(px * 0.8, h / 2.5);
                let bestW = Infinity;
                for (let i = 1; i < words.length; i++) {
                    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
                    ctx.font = stkFont(p, weight);
                    const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
                    if (m < bestW) { bestW = m; best = [a, b]; }
                }
            }
            if (!best) { stkLine(ctx, text, cx, cy, maxW, p, color, weight, sw); return; }
            let q = Math.min(px * 0.8, h / 2.5);
            ctx.font = stkFont(q, weight);
            while (Math.max(ctx.measureText(best[0]).width, ctx.measureText(best[1]).width) > maxW && q > 8) { q -= 1; ctx.font = stkFont(q, weight); }
            stkLine(ctx, best[0], cx, cy - q * 0.58, maxW, q, color, weight, sw);
            stkLine(ctx, best[1], cx, cy + q * 0.58, maxW, q, color, weight, sw);
        }

        function stkDrawQr(ctx, S, payload, qr) {
            const q = window.QRCode.create(payload, { errorCorrectionLevel: 'M' });
            const n = q.modules.size, d = q.modules.data;
            const X = qr[0] * S, Y = qr[1] * S, Z = qr[2] * S, m = Z / n;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(X - 2, Y - 2, Z + 4, Z + 4);
            ctx.fillStyle = '#000000';
            for (let r = 0; r < n; r++) {
                for (let c = 0; c < n; c++) {
                    if (!d[r * n + c]) continue;
                    const x0 = Math.round(X + c * m), x1 = Math.round(X + (c + 1) * m);
                    const y0 = Math.round(Y + r * m), y1 = Math.round(Y + (r + 1) * m);
                    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
                }
            }
            ctx.restore();
        }

        async function generateSticker() {
            const t = stkTpl();
            if (!t) return;
            const img = await stkLoadImg(t.img);
            await stkLoadFonts();
            const L = t.lw || img.naturalWidth, ppu = img.naturalWidth / L;   // pikseli kwa kipimo cha mantiki
            const S = t.lw ? ppu * 1.5 : 2, cv = document.createElement('canvas'), outCv = stkEl('stkCanvas');
            const num = stkEl('stk_num').value.trim();
            const name = stkEl('stk_name').value.trim().toUpperCase();
            const ink = '#111111';
            const partial = !!(t.row && t.digits && num.length !== t.digits);

            const oc = document.createElement('canvas');
            oc.width = img.naturalWidth; oc.height = img.naturalHeight;
            oc.getContext('2d').drawImage(img, 0, 0);
            if (partial) stkErase(oc, t.row);

            cv.width = Math.round(L * S); cv.height = Math.round(img.naturalHeight / ppu * S);
            const ctx = cv.getContext('2d');
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(oc, 0, 0, cv.width, cv.height);
            ctx.setTransform(S, 0, 0, S, 0, 0);

            if (stk.kind === 'agent' || t.boxes) {
                if (t.boxes) {
                    const pos = partial ? stkNewBoxes(ctx, S, t.row, num.length) : t.boxes;
                    pos.forEach((b, i) => stkLine(ctx, num.charAt(i), b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] - Math.min(12, b[2] * 0.2), Math.min(b[3] * 0.58, b[2] * 0.8), '#000000', '900', 0.03));
                } else {
                    const b = t.numBox;
                    stkSpaced(ctx, num, b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] - 80, b[3] * 0.56, '#000000', '900', 0.16, 0.03);
                }
                stkBox(ctx, name, t.nameBox, t.nameBox[3] * 0.45, '#000000', '800', 0.03);
            } else {
                const city = stkEl('stk_city') ? stkEl('stk_city').value.trim() : '';
                if (t.card) { ctx.fillStyle = '#ffffff'; stkRound(ctx, t.card[0], t.card[1], t.card[2], t.card[3], t.card[4]); ctx.fill(); }
                if (t.qr) stkDrawQr(ctx, S, stkTipsPayload(stk.net, num, name, { city }), t.qr);   // DTB/PBZ: bila QR (logo ya benki imo kwenye template)
                if (t.nameBar) { ctx.fillStyle = '#ffffff'; stkRound(ctx, t.nameBar[0], t.nameBar[1], t.nameBar[2], t.nameBar[3], t.nameBar[4]); ctx.fill(); }
                if (t.row) {
                    const pos = stkNewBoxes(ctx, S, t.row, num.length);
                    pos.forEach((b, i) => stkLine(ctx, num.charAt(i), b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] - 6, Math.min(t.digitPx, b[2] * 0.85), '#000000', '900', 0.03));
                }
                stkName(ctx, name, t.name.cx, t.name.cy, t.name.maxW, t.name.px, t.name.color, t.name.weight, t.name.sw);
                if (!t.row) stkSpaced(ctx, num, t.num.cx, t.num.cy, t.num.maxW, t.num.px, t.num.color, t.num.weight, 0.06, t.num.sw);
            }

            // Stika inatoka yenyewe, bila magin meupe (juu/chini/pembeni)
            outCv.width = cv.width; outCv.height = cv.height;
            const oc2 = outCv.getContext('2d');
            oc2.setTransform(1, 0, 0, 1, 0, 0);
            oc2.clearRect(0, 0, outCv.width, outCv.height);
            oc2.drawImage(cv, 0, 0);
        }

        function downloadSticker(type) {
            const cv = stkEl('stkCanvas');
            const nm = (stkEl('stk_name').value.trim() || 'STICKER').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40);
            const LONG = 200, r = LONG / Math.max(cv.width, cv.height);
            const wmm = Math.round(cv.width * r * 10) / 10, hmm = Math.round(cv.height * r * 10) / 10;
            exportDoc(cv, type, 'STICKER_' + (stk.kind === 'lipa' ? 'LIPA' : stk.kind === 'bank' ? 'BENKI' : 'WAKALA') + '_' + String(stk.net).toUpperCase() + '_' + nm, {
                pngWidth: cv.width, pdfWidth: Math.min(cv.width, 2400), pdfMm: [wmm, hmm]
            });
        }
        stkInit();
        stkRestore();
        stkLoadFonts();

        function fmtCountdown(ms) {
            const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), p = n => String(n).padStart(2, '0');
            return (d ? d + 'd ' : '') + p(Math.floor(s % 86400 / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
        }
        function setupOffer(o, serverNow) {
            if (offerTimer) { clearInterval(offerTimer); offerTimer = null; }
            offerData = o && o.endsAt ? o : null;
            offerSkew = (serverNow || Date.now()) - Date.now();
            const fab = document.getElementById('offerFab');
            document.getElementById('drawerOfferBtn').style.display = o && o.endsAt ? 'flex' : 'none';
            document.getElementById('ofStrip').style.display = offerData ? 'flex' : 'none';
            if (offerData) document.getElementById('ofStripTitle').textContent = offerData.title;
            if (!offerData) { fab.style.display = 'none'; closeOfferModal(); return; }
            fab.style.display = 'flex'; tickOffer(); offerTimer = setInterval(tickOffer, 1000);
        }
        function tickOffer() {
            if (!offerData) return;
            const left = offerData.endsAt - (Date.now() + offerSkew);
            if (left <= 0) { setupOffer(null); loadPackages(); return; }
            const t = fmtCountdown(left);
            document.getElementById('offerFabTime').textContent = t;
            document.getElementById('ofStripTime').textContent = t;
            document.getElementById('offerModalTime').textContent = t;
        }
        function openOfferModal() {
            if (!offerData) return;
            document.getElementById('offerTitle').textContent = offerData.title || 'Offer';
            document.getElementById('offerDesc').textContent = offerData.description || '';
            const tg = document.getElementById('offerTags'); tg.textContent = '';
                        (offerData.list || []).forEach(o => {
                            const el = document.createElement(o.type === 'gift' ? 'button' : 'div');
                            el.className = 'ofm';
                            el.textContent = o.type === 'gift' ? '🎁 Chukua Karata ' + o.coins + ' bure · ' + o.title : '✨ ' + o.title + (o.description ? ' — ' + o.description : '');
                            if (o.type === 'gift') el.onclick = () => kpClaim(o.id, el);
                            tg.appendChild(el);
                        });
            document.getElementById('offerModal').classList.add('open');
        }
        function closeOfferModal() { document.getElementById('offerModal').classList.remove('open'); }
        setInterval(() => { if (!document.hidden) loadPackages(); }, 600000);

        const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        async function kpClaim(id, btn) {
            if (!currentUser) { closeOfferModal(); switchView('profile'); return; }
            btn.disabled = true;
            let res;
            try { res = await fetch('/api/offers/claim', { method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id }) }); }
            catch (e) { btn.disabled = false; btn.textContent = 'Mtandao umekatika. Jaribu tena'; return; }
            const d = await res.json().catch(() => ({}));
            btn.textContent = res.ok ? 'Umepata Karata ' + d.coins + ' 🎉' : (d.error || 'Imeshindikana');
            if (res.ok) setTimeout(() => location.reload(), 1500);
        }

        /* ===== Admin inapakiwa kwa admin pekee (js/admin.js) ===== */
        function kpLoadAdmin() {
            if (typeof adminInit === 'function') return Promise.resolve();
            if (window.__kpAdm) return window.__kpAdm;
            return window.__kpAdm = Promise.all([kpLoadAdminCss(), new Promise((ok, no) => {
                const s = document.createElement('script');
                s.src = window.KP_ADMIN_SRC || '/js/admin.js';
                s.onload = () => ok();
                s.onerror = () => { window.__kpAdm = null; s.remove(); no(new Error('admin.js')); };
                document.head.appendChild(s);
            })]).then(() => {});
        }
        function kpLoadAdminCss() {
            return Promise.resolve();
        }

        /* ===== jsPDF inapakiwa pale tu mtumiaji anapopakua PDF ===== */
        window.kpLoadJsPdf = function () {
            if (window.jspdf) return Promise.resolve();
            if (window.__kpPdf) return window.__kpPdf;
            return window.__kpPdf = new Promise((ok, no) => {
                const s = document.createElement('script');
                s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
                s.onload = () => ok();
                s.onerror = () => { window.__kpPdf = null; s.remove(); no(new Error('jsPDF haikupakia. Angalia mtandao kisha jaribu tena.')); };
                document.head.appendChild(s);
            });
        };

;
/* KarataPro — Studio Pro Engine (Huduma 7 Mpya za Kulipia — 300 DPI Ultra-Sharp)
 * 1. cardcopy  — Nakala ya Kadi (300 DPI A4)
 * 2. wakala    — Bango la Wakala All-in-One (300 DPI + Persuasive Copy + 6 Luxury Themes)
 * 3. nauli     — Stika ya Nauli (300 DPI A4 + TIPS QR)
 * 4. tozo      — Bango la Tozo (300 DPI A4 Editable Table)
 * 5. passport  — Passport Size (TZ Portals + AI/Fast BG Remove + Suits + 300 DPI Print Sheet)
 * 6. sigstamp  — Sahihi & Muhuri (2000px Ultra-Sharp Transparent PNG)
 * 7. idcard    — Kadi ya Kazi / VICOBA (Exclusive Locked Per-Account Design · 600 DPI CR80 & 300 DPI A4 Duplex)
 */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const val = (id, fb) => { const e = $(id); return e ? e.value : (fb || ''); };
    const chk = id => { const e = $(id); return !!(e && e.checked); };
    const safeName = s => String(s || 'KARATAPRO').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'KARATAPRO';
    const FONT = '"Open Sans", system-ui, -apple-system, sans-serif';
    const MONO = '"IBM Plex Mono", ui-monospace, monospace';

    const SVC_NAMES = {
        cardcopy: 'Nakala ya Kadi',
        wakala: 'Bango la Wakala',
        nauli: 'Stika ya Nauli',
        tozo: 'Bango la Tozo',
        passport: 'Passport Size',
        sigstamp: 'Sahihi & Muhuri',
        idcard: 'Kadi ya Kazi'
    };

    const FREE_PREVIEW = () => !!window.KP_FREE_PREVIEW;
    const PAID = {
        cardcopy: FREE_PREVIEW(), wakala: FREE_PREVIEW(), nauli: FREE_PREVIEW(), tozo: FREE_PREVIEW(),
        passport: FREE_PREVIEW(), sigstamp: FREE_PREVIEW(), idcard: FREE_PREVIEW()
    };

    const timers = {};
    function debounce(key, fn, ms) {
        clearTimeout(timers[key]);
        timers[key] = setTimeout(() => { try { fn(); } catch (e) { console.error(key, e); } }, ms || 120);
    }

    function notice(msg, type) {
        if (typeof showNotice === 'function') showNotice(msg, type || 'info');
    }

    function enableHD(ctx) {
        if (!ctx) return ctx;
        ctx.imageSmoothingEnabled = true;
        try { ctx.imageSmoothingQuality = 'high'; } catch (e) {}
        return ctx;
    }

    /* ==================== HELPERS: IMAGE, ROUNDED RECT, QR, WATERMARK ==================== */
    function loadFileImg(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('Hakuna faili'));
            const url = URL.createObjectURL(file);
            const im = new Image();
            im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
            im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Picha haisomeki')); };
            im.src = url;
        });
    }

    function roundRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function drawCoverImg(ctx, im, x, y, w, h, zoom, ox, oy) {
        const z = zoom || 1;
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        const scale = Math.max(w / iw, h / ih) * z;
        const dw = iw * scale, dh = ih * scale;
        const dx = x + (w - dw) / 2 + (ox || 0) * w;
        const dy = y + (h - dh) / 2 + (oy || 0) * h;
        enableHD(ctx);
        ctx.drawImage(im, dx, dy, dw, dh);
    }

    function drawContainImg(ctx, im, x, y, w, h) {
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        if (!iw || !ih) return;
        const scale = Math.min(w / iw, h / ih);
        const dw = iw * scale, dh = ih * scale;
        enableHD(ctx);
        ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }

    const PROV_LOGOS = {
        mpesa: '/Logo/mpesa.png',
        mixx: '/Logo/mixx.png',
        airtel: '/Logo/airtel.png',
        halopesa: '/Logo/halopesa.png',
        crdb: '/Logo/crdb.png',
        nmb: '/Logo/nmb.png',
        nbc: '/Logo/nbc.svg',
        azampesa: '/Logo/azampesa.svg',
        selcom: '/Logo/selcom.png'
    };
    const LOGO_META = {
        mpesa:    { ratio: 1.25, pad: 0.10, full: false },
        mixx:     { ratio: 1.32, pad: 0.03, full: true },
        airtel:   { ratio: 2.08, pad: 0.12, full: false },
        halopesa: { ratio: 3.15, pad: 0.14, full: false },
        crdb:     { ratio: 2.08, pad: 0.11, full: false },
        nmb:      { ratio: 1.82, pad: 0.03, full: true },
        nbc:      { ratio: 1.20, pad: 0.12, full: false },
        azampesa: { ratio: 3.25, pad: 0.12, full: false },
        selcom:   { ratio: 2.18, pad: 0.12, full: false }
    };
    function logoPillWidth(key, h, maxW) {
        const m = LOGO_META[key] || { ratio: 1.9, pad: 0.12 };
        const ideal = Math.round(h * m.ratio);
        const minW = Math.round(h * 1.15);
        return Math.max(minW, Math.min(maxW || 9999, ideal));
    }
    const logoCache = {};
    function loadLogoImg(key) {
        const src = PROV_LOGOS[key];
        if (!src) return Promise.resolve(null);
        if (logoCache[key]) return logoCache[key];
        logoCache[key] = new Promise(resolve => {
            const im = new Image();
            im.decoding = 'async';
            im.onload = () => {
                const nw = im.naturalWidth || im.width;
                const nh = im.naturalHeight || im.height;
                if (!nw || !nh) { delete logoCache[key]; return resolve(null); }
                // Pre-rasterize SVG logos cleanly at high resolution so 300 DPI canvas exports stay razor-sharp
                if (/\.svg(\?|$)/i.test(src)) {
                    try {
                        const targetW = 960;
                        const targetH = Math.max(64, Math.round(targetW * (nh / nw)));
                        const c = document.createElement('canvas');
                        c.width = targetW;
                        c.height = targetH;
                        const x = enableHD(c.getContext('2d'));
                        x.drawImage(im, 0, 0, targetW, targetH);
                        return resolve(c);
                    } catch (e) {}
                }
                resolve(im);
            };
            im.onerror = () => { delete logoCache[key]; resolve(null); };
            im.src = src;
        });
        return logoCache[key];
    }
    function preloadAllLogos() {
        Object.keys(PROV_LOGOS).forEach(k => loadLogoImg(k));
    }
    function drawLogoPill(ctx, img, x, y, w, h, r, pad, bg, bd, key) {
        if (!img) return false;
        const meta = key ? LOGO_META[key] : null;
        const p = pad == null ? Math.round(Math.min(w, h) * (meta ? meta.pad : 0.11)) : (meta && meta.full ? Math.round(Math.min(w, h) * 0.025) : pad);
        const rad = r == null ? Math.round(h * 0.24) : r;
        // Soft ambient studio shadow + crisp pill surface
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.22)';
        ctx.shadowBlur = Math.max(8, Math.round(h * 0.18));
        ctx.shadowOffsetY = Math.max(2, Math.round(h * 0.05));
        ctx.fillStyle = bg || '#ffffff';
        roundRect(ctx, x, y, w, h, rad);
        ctx.fill();
        ctx.restore();
        if (meta && meta.full) {
            ctx.save();
            roundRect(ctx, x + p, y + p, w - p * 2, h - p * 2, Math.max(4, rad - p));
            ctx.clip();
            drawContainImg(ctx, img, x + p, y + p, w - p * 2, h - p * 2);
            ctx.restore();
        } else {
            drawContainImg(ctx, img, x + p, y + p, w - p * 2, h - p * 2);
        }
        // Subtle crisp sticker edge so every logo pops cleanly on both dark & light themes
        ctx.save();
        ctx.strokeStyle = typeof bd === 'string' ? bd : 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(2, Math.round(h * 0.028));
        roundRect(ctx, x, y, w, h, rad);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        ctx.lineWidth = Math.max(1, Math.round(h * 0.012));
        roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, rad - 1));
        ctx.stroke();
        ctx.restore();
        return true;
    }

    function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
        const words = String(text || '').split(/\s+/);
        let line = '', row = 0;
        for (let i = 0; i < words.length; i++) {
            const test = line ? line + ' ' + words[i] : words[i];
            if (ctx.measureText(test).width > maxW && line) {
                ctx.fillText(line, x, y + row * lineH);
                row++;
                line = words[i];
                if (maxLines && row >= maxLines - 1) break;
            } else line = test;
        }
        if (line && (!maxLines || row < maxLines)) ctx.fillText(line, x, y + row * lineH);
    }

    function fitText(ctx, text, x, y, maxW, baseSize, weight, family, minSize) {
        const s = String(text || '');
        let sz = baseSize;
        const min = minSize || Math.max(12, baseSize * 0.45);
        while (sz > min) {
            ctx.font = weight + ' ' + sz + 'px ' + (family || FONT);
            if (ctx.measureText(s).width <= maxW) break;
            sz -= 1;
        }
        ctx.font = weight + ' ' + sz + 'px ' + (family || FONT);
        ctx.fillText(s, x, y, maxW);
        return sz;
    }

    function drawWatermark(ctx, w, h) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-0.42);
        const sz = Math.max(24, Math.round(Math.min(w, h) * 0.058));
        ctx.font = '800 ' + sz + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = 'KARATAPRO • HAKIKI TU';
        const stepX = sz * 10.2, stepY = sz * 3.4;
        // Dual-tone halo ensures watermark stays unmistakably visible on BOTH dark & light designs
        for (let y = -h * 1.15; y <= h * 1.15; y += stepY) {
            for (let x = -w * 1.15; x <= w * 1.15; x += stepX) {
                const ox = (Math.round(y / stepY) % 2) ? stepX * 0.5 : 0;
                ctx.lineWidth = Math.max(2, Math.round(sz * 0.09));
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
                ctx.strokeText(label, x + ox, y);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
                ctx.fillText(label, x + ox, y);
            }
        }
        ctx.restore();
    }

    async function renderQrCanvas(payload, size, dark, ecc) {
        const c = document.createElement('canvas');
        if (!window.QRCode || !window.QRCode.toCanvas) return null;
        try {
            await window.QRCode.toCanvas(c, payload, {
                width: Math.max(480, Math.round(size * 2.2)),
                margin: 2,
                errorCorrectionLevel: ecc || 'Q',
                color: { dark: dark || '#0f172a', light: '#ffffff' }
            });
            return c;
        } catch (e) {
            return null;
        }
    }

    function drawQrFrame(ctx, qrCv, x, y, size, accentColor, label) {
        const pad = Math.max(10, Math.round(size * 0.055));
        const lblH = label ? Math.max(22, Math.round(size * 0.13)) : 0;
        const fx = x - pad, fy = y - pad, fw = size + pad * 2, fh = size + pad * 2 + lblH;
        const br = Math.max(14, Math.round(size * 0.075));

        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.12)';
        ctx.shadowBlur = Math.max(10, size * 0.05);
        ctx.shadowOffsetY = Math.max(4, size * 0.02);
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, fx, fy, fw, fh, br); ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = Math.max(2, Math.round(size * 0.008));
        roundRect(ctx, fx, fy, fw, fh, br); ctx.stroke();

        // Corner scan brackets
        const bl = Math.max(16, Math.round(size * 0.11));
        const lw = Math.max(3, Math.round(size * 0.017));
        const bx = x - Math.round(pad * 0.45), by = y - Math.round(pad * 0.45);
        const bw = size + Math.round(pad * 0.9), bh = size + Math.round(pad * 0.9);
        ctx.save();
        ctx.strokeStyle = accentColor || '#0f766e';
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        // TL
        ctx.moveTo(bx, by + bl); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by);
        // TR
        ctx.moveTo(bx + bw - bl, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bl);
        // BL
        ctx.moveTo(bx, by + bh - bl); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bl, by + bh);
        // BR
        ctx.moveTo(bx + bw - bl, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - bl);
        ctx.stroke();
        ctx.restore();

        if (qrCv) {
            enableHD(ctx);
            ctx.drawImage(qrCv, x, y, size, size);
        }
        if (label) {
            ctx.fillStyle = accentColor || '#0f172a';
            ctx.font = '800 ' + Math.max(11, Math.round(lblH * 0.52)) + 'px ' + FONT;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, fx + fw / 2, y + size + pad * 0.6 + lblH * 0.45);
        }
    }

    function buildPaymentQr(net, num, name, city) {
        const cleanNum = String(num || '').replace(/\D/g, '');
        if (!cleanNum) return 'KARATAPRO:' + net;
        if (typeof stkTipsPayload === 'function' && typeof STK_TIPS !== 'undefined' && STK_TIPS[net]) {
            try { return stkTipsPayload(net, cleanNum, name || 'WAKALA', { city: city || 'TANZANIA' }); }
            catch (e) {}
        }
        return net.toUpperCase() + ' | ' + cleanNum + ' | ' + String(name || 'WAKALA').toUpperCase();
    }

    /* Download blob helper reusing existing download modal */
    async function saveCustomBlob(blob, fname) {
        if (typeof openDl === 'function' && typeof saveBlob === 'function') {
            openDl();
            try {
                const how = await saveBlob(blob, fname);
                if (typeof animateDl === 'function') await animateDl(blob.size);
                const bg = $('dlBackdrop');
                if (how === 'cancelled') {
                    if (typeof dlShowActions === 'function') dlShowActions(blob, fname);
                    bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                    $('dlTitle').textContent = 'Imeghairiwa';
                    $('dlNote').textContent = 'Bonyeza Download tena ukitaka kuhifadhi.';
                } else if (how === 'fail') {
                    bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                    $('dlTitle').textContent = 'Imeshindwa kuhifadhi';
                } else {
                    if (typeof dlShowActions === 'function') dlShowActions(blob, fname);
                    bg.classList.add('done');
                    $('dlTitle').textContent = how === 'shared' ? 'Imehifadhiwa' : 'Imepakuliwa';
                    $('dlNote').textContent = fname + ' (' + (blob.size / 1024).toFixed(1) + ' KB)';
                }
            } catch (e) {
                const bg = $('dlBackdrop');
                bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                $('dlTitle').textContent = 'Imeshindwa kupakua';
            }
            return;
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
    }

    function drawCutBox(ctx, x, y, w, h, col) {
        ctx.save();
        ctx.strokeStyle = col || '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
    }

    /* ==================== COIN GATE / UNLOCK ==================== */
    function costText(k) {
        if (FREE_PREVIEW()) return 'Bure';
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin) return 'Bure';
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.isUnlimited) return 'Unlimited';
        return (typeof kpMinus === 'function') ? kpMinus(k) : '-2 Karata';
    }

    function syncSvcUI(k) {
        const genBtn = $(k + '_gen_btn');
        const dlBar = $(k + '_dl_bar');
        const lockNote = $(k + '_lock_note');
        const unlocked = FREE_PREVIEW() || !!PAID[k];
        if (genBtn) {
            genBtn.style.display = unlocked ? 'none' : '';
            genBtn.textContent = 'Fungua & Pakua ' + SVC_NAMES[k] + (typeof kpGuest === 'function' && kpGuest() ? '' : ' (' + costText(k) + ')');
        }
        if (dlBar) dlBar.style.display = unlocked ? 'flex' : 'none';
        if (lockNote) lockNote.style.display = unlocked ? 'none' : 'block';
        const stage = $(k + '-panel') && $(k + '-panel').querySelector('.sp-preview-stage');
        if (stage) stage.classList.toggle('is-locked', !unlocked);
    }

    let lastAcctKey = null;
    window.spRefreshBtnLabels = function () {
        if (FREE_PREVIEW()) Object.keys(SVC_NAMES).forEach(k => { PAID[k] = true; });
        Object.keys(SVC_NAMES).forEach(syncSvcUI);
        const curKey = (typeof currentUser !== 'undefined' && currentUser && currentUser.id != null)
            ? String(currentUser.id) : '__guest__';
        if (curKey !== lastAcctKey) {
            lastAcctKey = curKey;
            idUpdateAcctBadge();
            idRender(!PAID.idcard);
        }
    };

    async function unlockSvc(k, label, rerenderFn) {
        if (FREE_PREVIEW()) {
            PAID[k] = true;
            syncSvcUI(k);
            if (rerenderFn) await rerenderFn();
            return true;
        }
        if (typeof currentUser === 'undefined' || !currentUser) {
            if (typeof openAuthModal === 'function') openAuthModal('register');
            return false;
        }
        if (PAID[k]) return true;
        const btn = $(k + '_gen_btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Inachakata...'; }
        try {
            const res = await fetch('/api/documents/generate', {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                credentials: 'include',
                body: JSON.stringify({ docType: k, docLabel: label || SVC_NAMES[k] })
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.maintenance && typeof kpMaintCheck === 'function') kpMaintCheck();
                notice(data.error || 'Salio halitoshi.', 'error');
                if (res.status === 402 && typeof switchView === 'function') switchView('wallet');
                return false;
            }
            if (data.user) {
                currentUser = data.user;
                if (typeof cacheUser === 'function') cacheUser(currentUser);
                if (typeof updateUserUI === 'function') updateUserUI();
                if (typeof refreshProfile === 'function') refreshProfile();
            }
            PAID[k] = true;
            syncSvcUI(k);
            if (rerenderFn) await rerenderFn();
            notice(data.message || (SVC_NAMES[k] + ' imefunguliwa! Pakua sasa.'), 'success');
            return true;
        } catch (e) {
            notice('Mtandao umekataa. Jaribu tena.', 'error');
            return false;
        } finally {
            if (btn) { btn.disabled = false; syncSvcUI(k); }
        }
    }

    function resetPaid(k, rerenderFn) {
        PAID[k] = FREE_PREVIEW();
        syncSvcUI(k);
        if (rerenderFn) rerenderFn();
    }

    function setSeg(container, attr, value) {
        if (!container) return;
        container.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.getAttribute(attr) === value));
    }

    /* =====================================================================
       1. NAKALA YA KADI PRO (cardcopy) — Auto-Detect, 4-Corner Perspective Warp,
          Adaptive Shadow Removal, Sharpening, Exact CR80 & 4-Up A4 Print Studio
       ===================================================================== */
    const CC_DEFAULT_CORNERS = () => [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97]];
    const CC_FULL_CORNERS = () => [[0, 0], [1, 0], [1, 1], [0, 1]];
    const CC = {
        type: 'Mpiga Kura', layout: 'stack', filter: 'magic', scale: 1,
        front: null, back: null,
        idF: 0, idB: 0,
        rotF: 0, rotB: 0,
        cornersF: CC_DEFAULT_CORNERS(),
        cornersB: CC_DEFAULT_CORNERS(),
        cacheF: { key: '', cv: null },
        cacheB: { key: '', cv: null },
        stamp: ''
    };

    function ccCloneCorners(c) { return c.map(p => [p[0], p[1]]); }
    function ccCornersKey(c) { return c.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join('|'); }

    function ccRotateCanvas(im, rot, maxSide) {
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const swap = (rot % 180) !== 0;
        const rw = swap ? ih : iw, rh = swap ? iw : ih;
        const sc = maxSide ? Math.min(1, maxSide / Math.max(rw, rh)) : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(rw * sc));
        c.height = Math.max(1, Math.round(rh * sc));
        const x = enableHD(c.getContext('2d'));
        x.translate(c.width / 2, c.height / 2);
        x.rotate(rot * Math.PI / 180);
        x.drawImage(im, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc);
        return c;
    }

    /* Order 4 arbitrary points uniquely into [TL, TR, BR, BL] clockwise */
    function ccOrderQuad(pts) {
        const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) * 0.25;
        const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
        const sorted = pts.slice().sort((a, b) =>
            Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)
        );
        // Find top-left index (minimum x + y) and rotate array so it is index 0
        let tlIdx = 0, minSum = Infinity;
        for (let i = 0; i < 4; i++) {
            const s = sorted[i][0] + sorted[i][1];
            if (s < minSum) { minSum = s; tlIdx = i; }
        }
        return [
            sorted[tlIdx],
            sorted[(tlIdx + 1) % 4],
            sorted[(tlIdx + 2) % 4],
            sorted[(tlIdx + 3) % 4]
        ];
    }

    function ccQuadArea(q) {
        let a = 0;
        for (let i = 0; i < 4; i++) {
            const p = q[i], n = q[(i + 1) % 4];
            a += p[0] * n[1] - n[0] * p[1];
        }
        return Math.abs(a) * 0.5;
    }

    function ccIsConvexQuad(q) {
        let sign = 0;
        for (let i = 0; i < 4; i++) {
            const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
            const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
            if (Math.abs(cross) < 1e-6) return false;
            const s = cross > 0 ? 1 : -1;
            if (sign === 0) sign = s;
            else if (sign !== s) return false;
        }
        return true;
    }

    /* Smart card edge detector: combines border background color delta + luminance gradient */
    function ccDetectCardCorners(im, rot) {
        try {
            const work = ccRotateCanvas(im, rot, 320);
            const W = work.width, H = work.height;
            const ctx = work.getContext('2d', { willReadFrequently: true });
            const d = ctx.getImageData(0, 0, W, H).data;

            // Sample outer border pixels to estimate tabletop/background color
            const rs = [], gs = [], bs = [];
            const add = (px, py) => {
                const i = (py * W + px) * 4;
                rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]);
            };
            const strip = Math.max(3, Math.round(Math.min(W, H) * 0.03));
            for (let x = 0; x < W; x += 2) { add(x, strip); add(x, H - 1 - strip); }
            for (let y = 0; y < H; y += 2) { add(strip, y); add(W - 1 - strip, y); }
            rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
            const mid = rs.length >> 1;
            const bgR = rs[mid], bgG = gs[mid], bgB = bs[mid];

            // Build foreground probability mask based on color difference from border
            const fg = new Uint8Array(W * H);
            const diffs = [];
            for (let i = 0; i < W * H; i += 4) {
                const p = i * 4;
                diffs.push(Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB));
            }
            diffs.sort((a, b) => a - b);
            const p75 = diffs[Math.floor(diffs.length * 0.72)] || 24;
            const thr = Math.max(22, Math.min(72, p75 * 0.62));
            let count = 0;
            for (let i = 0; i < W * H; i++) {
                const p = i * 4;
                const dd = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
                if (dd >= thr) { fg[i] = 1; count++; }
            }

            // If mask covers too little or almost everything, try Sobel edge fallback
            let bestTL = null, bestTR = null, bestBR = null, bestBL = null;
            const useColor = count > W * H * 0.12 && count < W * H * 0.90;

            if (useColor) {
                // Find largest 4-connected foreground component
                const vis = new Uint8Array(W * H);
                const queue = new Int32Array(W * H);
                let bestSize = 0, bestPts = null;
                for (let i = 0; i < W * H; i++) {
                    if (!fg[i] || vis[i]) continue;
                    let head = 0, tail = 0;
                    queue[tail++] = i; vis[i] = 1;
                    while (head < tail) {
                        const idx = queue[head++];
                        const x = idx % W, y = (idx - x) / W;
                        if (x > 0 && fg[idx - 1] && !vis[idx - 1]) { vis[idx - 1] = 1; queue[tail++] = idx - 1; }
                        if (x < W - 1 && fg[idx + 1] && !vis[idx + 1]) { vis[idx + 1] = 1; queue[tail++] = idx + 1; }
                        if (y > 0 && fg[idx - W] && !vis[idx - W]) { vis[idx - W] = 1; queue[tail++] = idx - W; }
                        if (y < H - 1 && fg[idx + W] && !vis[idx + W]) { vis[idx + W] = 1; queue[tail++] = idx + W; }
                    }
                    if (tail > bestSize) {
                        bestSize = tail;
                        bestPts = queue.slice(0, tail);
                    }
                }
                if (bestPts && bestSize > W * H * 0.13 && bestSize < W * H * 0.92) {
                    let minSum = Infinity, maxSum = -Infinity, minDiff = Infinity, maxDiff = -Infinity;
                    for (let k = 0; k < bestPts.length; k++) {
                        const idx = bestPts[k];
                        const x = idx % W, y = (idx - x) / W;
                        const s = x + y, df = x - y;
                        if (s < minSum) { minSum = s; bestTL = [x / W, y / H]; }
                        if (s > maxSum) { maxSum = s; bestBR = [x / W, y / H]; }
                        if (df < minDiff) { minDiff = df; bestBL = [x / W, y / H]; }
                        if (df > maxDiff) { maxDiff = df; bestTR = [x / W, y / H]; }
                    }
                }
            }

            if (bestTL && bestTR && bestBR && bestBL) {
                const q = ccOrderQuad([bestTL, bestTR, bestBR, bestBL]);
                const area = ccQuadArea(q);
                if (ccIsConvexQuad(q) && area >= 0.16 && area <= 0.94) {
                    // Tiny gentle outward breathing room (1%) so rounded edges never clip text
                    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) * 0.25;
                    const cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) * 0.25;
                    return q.map(p => [
                        Math.max(0, Math.min(1, cx + (p[0] - cx) * 1.015)),
                        Math.max(0, Math.min(1, cy + (p[1] - cy) * 1.015))
                    ]);
                }
            }
        } catch (e) {}
        return CC_DEFAULT_CORNERS();
    }

    /* Solve 8x8 homography matrix mapping dst quad -> src quad via Gaussian elimination */
    function ccSolveHomography(dst, src) {
        const A = [];
        const b = [];
        for (let i = 0; i < 4; i++) {
            const x = dst[i][0], y = dst[i][1];
            const u = src[i][0], v = src[i][1];
            A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
            b.push(u);
            A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
            b.push(v);
        }
        const n = 8;
        for (let i = 0; i < n; i++) {
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
            }
            const tmp = A[i]; A[i] = A[maxRow]; A[maxRow] = tmp;
            const tb = b[i]; b[i] = b[maxRow]; b[maxRow] = tb;
            const piv = A[i][i];
            if (Math.abs(piv) < 1e-10) return null;
            for (let k = i + 1; k < n; k++) {
                const f = A[k][i] / piv;
                for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
                b[k] -= f * b[i];
            }
        }
        const h = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            let sum = b[i];
            for (let j = i + 1; j < n; j++) sum -= A[i][j] * h[j];
            h[i] = sum / A[i][i];
        }
        return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
    }

    /* Projective inverse warp with bilinear sampling -> ultra-crisp flat CR80 rectangle */
    function ccWarpPerspective(srcCv, corners, outW, outH) {
        const sw = srcCv.width, sh = srcCv.height;
        const sctx = srcCv.getContext('2d', { willReadFrequently: true });
        const sd = sctx.getImageData(0, 0, sw, sh).data;
        const srcPts = corners.map(p => [p[0] * (sw - 1), p[1] * (sh - 1)]);
        const dstPts = [[0, 0], [outW - 1, 0], [outW - 1, outH - 1], [0, outH - 1]];
        const H = ccSolveHomography(dstPts, srcPts);

        const out = document.createElement('canvas');
        out.width = outW; out.height = outH;
        const ox = enableHD(out.getContext('2d'));
        if (!H) {
            ox.fillStyle = '#fff'; ox.fillRect(0, 0, outW, outH);
            drawContainImg(ox, srcCv, 0, 0, outW, outH);
            return out;
        }
        const img = ox.createImageData(outW, outH);
        const od = img.data;
        const h0 = H[0], h1 = H[1], h2 = H[2], h3 = H[3], h4 = H[4], h5 = H[5], h6 = H[6], h7 = H[7];
        const maxX = sw - 1.001, maxY = sh - 1.001;

        for (let y = 0; y < outH; y++) {
            const ry1 = h1 * y + h2, ry4 = h4 * y + h5, ry7 = h7 * y + 1;
            let op = y * outW * 4;
            for (let x = 0; x < outW; x++) {
                const denom = h6 * x + ry7;
                let u = (h0 * x + ry1) / denom;
                let v = (h3 * x + ry4) / denom;
                if (u < 0) u = 0; else if (u > maxX) u = maxX;
                if (v < 0) v = 0; else if (v > maxY) v = maxY;
                const x0 = u | 0, y0 = v | 0;
                const fx = u - x0, fy = v - y0;
                const ifx = 1 - fx, ify = 1 - fy;
                const w00 = ifx * ify, w10 = fx * ify, w01 = ifx * fy, w11 = fx * fy;
                const i00 = (y0 * sw + x0) * 4;
                const i10 = i00 + 4;
                const i01 = i00 + sw * 4;
                const i11 = i01 + 4;
                od[op]     = sd[i00]     * w00 + sd[i10]     * w10 + sd[i01]     * w01 + sd[i11]     * w11;
                od[op + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
                od[op + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
                od[op + 3] = 255;
                op += 4;
            }
        }
        ox.putImageData(img, 0, 0);
        return out;
    }

    /* Balanced local illumination map — ignores dark portrait pixels so no bright glare halo appears! */
    function ccBuildIllumMap(d, W, H) {
        const bw = Math.max(24, Math.round(W / 6));
        const bh = Math.max(16, Math.round(H / 6));
        const lum = new Float32Array(bw * bh);
        let sum = 0, cnt = 0;
        for (let y = 0; y < bh; y++) {
            const sy = Math.min(H - 1, Math.floor(y * H / bh));
            for (let x = 0; x < bw; x++) {
                const sx = Math.min(W - 1, Math.floor(x * W / bw));
                const p = (sy * W + sx) * 4;
                const l = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
                lum[y * bw + x] = l;
                if (l > 110) { sum += l; cnt++; }
            }
        }
        const globalAvg = cnt > 0 ? Math.max(155, sum / cnt) : 190;
        // Replace dark portrait/suit pixels with global card brightness before blurring so faces don't trigger white glare!
        for (let i = 0; i < lum.length; i++) {
            if (lum[i] < globalAvg * 0.72) lum[i] = globalAvg;
        }
        const blur = (src, r) => {
            const tmp = new Float32Array(bw * bh);
            const dst = new Float32Array(bw * bh);
            for (let y = 0; y < bh; y++) {
                let s = 0, c = 0;
                const row = y * bw;
                for (let x = 0; x <= Math.min(bw - 1, r); x++) { s += src[row + x]; c++; }
                for (let x = 0; x < bw; x++) {
                    tmp[row + x] = s / c;
                    const xAdd = x + r + 1, xSub = x - r;
                    if (xAdd < bw) { s += src[row + xAdd]; c++; }
                    if (xSub >= 0) { s -= src[row + xSub]; c--; }
                }
            }
            for (let x = 0; x < bw; x++) {
                let s = 0, c = 0;
                for (let y = 0; y <= Math.min(bh - 1, r); y++) { s += tmp[y * bw + x]; c++; }
                for (let y = 0; y < bh; y++) {
                    dst[y * bw + x] = s / c;
                    const yAdd = y + r + 1, ySub = y - r;
                    if (yAdd < bh) { s += tmp[yAdd * bw + x]; c++; }
                    if (ySub >= 0) { s -= tmp[ySub * bw + x]; c--; }
                }
            }
            return dst;
        };
        const r = Math.max(8, Math.round(Math.min(bw, bh) * 0.28));
        return { map: blur(blur(lum, r), Math.max(5, r >> 1)), bw, bh, globalAvg };
    }

    function ccUnsharpMask(d, W, H, amount) {
        if (amount <= 0) return;
        const k = amount * 0.0085; // crisp yet natural (zero halo)
        const src = new Uint8ClampedArray(d);
        for (let y = 1; y < H - 1; y++) {
            const row = y * W * 4;
            for (let x = 1; x < W - 1; x++) {
                const i = row + x * 4;
                for (let c = 0; c < 3; c++) {
                    const center = src[i + c];
                    const avg = (src[i - 4 + c] + src[i + 4 + c] + src[i - W * 4 + c] + src[i + W * 4 + c]) * 0.25;
                    const v = center + (center - avg) * k;
                    d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
                }
            }
        }
    }

    function ccEnhanceCard(cv, filter, br, ct, sharp) {
        const W = cv.width, H = cv.height;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, W, H);
        const d = img.data;
        const cFac = (259 * (ct + 255)) / (255 * (259 - ct));
        const brAdd = br * 1.6;

        if (filter === 'magic' || filter === 'bw' || filter === 'copy') {
            const { map, bw, bh } = ccBuildIllumMap(d, W, H);
            const blend = filter === 'magic' ? 0.38 : filter === 'bw' ? 0.72 : 0.62;
            const targetW = filter === 'magic' ? 224 : 234;
            const maxGain = filter === 'magic' ? 1.24 : 1.42;
            const minGain = 0.90;
            for (let y = 0; y < H; y++) {
                const by = Math.min(bh - 1, Math.floor(y * bh / H));
                const bRow = by * bw;
                for (let x = 0; x < W; x++) {
                    const bx = Math.min(bw - 1, Math.floor(x * bw / W));
                    const localBg = Math.max(158, map[bRow + bx]);
                    const p = (y * W + x) * 4;
                    const rawGain = Math.max(minGain, Math.min(maxGain, targetW / localBg));
                    const gain = 1 - blend + blend * rawGain;
                    let r = d[p] * gain + brAdd;
                    let g = d[p + 1] * gain + brAdd;
                    let b = d[p + 2] * gain + brAdd;
                    r = cFac * (r - 128) + 128;
                    g = cFac * (g - 128) + 128;
                    b = cFac * (b - 128) + 128;

                    if (filter === 'magic') {
                        // Balanced studio color — zero blown-out highlights, preserves portraits & holograms!
                        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        r = lum + (r - lum) * 1.08;
                        g = lum + (g - lum) * 1.08;
                        b = lum + (b - lum) * 1.08;
                        // Gentle highlight protection so white doesn't blind
                        if (r > 246) r = 246 + (r - 246) * 0.25;
                        if (g > 246) g = 246 + (g - 246) * 0.25;
                        if (b > 246) b = 246 + (b - 246) * 0.25;
                    } else if (filter === 'bw') {
                        // Smooth S-curve monochrome scanner preserving facial midtones cleanly
                        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        if (lum > 228) lum = 252;
                        else if (lum < 56) lum = lum * 0.65;
                        else {
                            const t = (lum - 56) / (228 - 56);
                            lum = Math.round(36 + (t * t * (3 - 2 * t)) * 216);
                        }
                        r = g = b = lum;
                    } else {
                        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        lum = (lum - 128) * 1.12 + 132;
                        r = g = b = lum;
                    }
                    d[p]     = r < 0 ? 0 : r > 255 ? 255 : r;
                    d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
                    d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
                }
            }
        } else if (br !== 0 || ct !== 0) {
            for (let i = 0; i < d.length; i += 4) {
                let r = cFac * (d[i] + brAdd - 128) + 128;
                let g = cFac * (d[i + 1] + brAdd - 128) + 128;
                let b = cFac * (d[i + 2] + brAdd - 128) + 128;
                d[i]     = r < 0 ? 0 : r > 255 ? 255 : r;
                d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
                d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
            }
        }

        ccUnsharpMask(d, W, H, sharp);
        ctx.putImageData(img, 0, 0);
        return cv;
    }

    function ccGetProcessed(side, br, ct, sharp) {
        const im = side === 'f' ? CC.front : CC.back;
        if (!im) return null;
        const id = side === 'f' ? CC.idF : CC.idB;
        const rot = side === 'f' ? CC.rotF : CC.rotB;
        const corners = side === 'f' ? CC.cornersF : CC.cornersB;
        const key = [id, rot, ccCornersKey(corners), CC.filter, br, ct, sharp].join('#');
        const slot = side === 'f' ? CC.cacheF : CC.cacheB;
        if (slot.cv && slot.key === key) return slot.cv;

        const rotCv = ccRotateCanvas(im, rot, 2000);
        const warped = ccWarpPerspective(rotCv, corners, 1600, 1010); // Ultra-sharp supersampled CR80!
        ccEnhanceCard(warped, CC.filter, br, ct, sharp);
        slot.key = key;
        slot.cv = warped;
        return warped;
    }

    function ccDrawStamp(ctx, x, y, w, h, stampText) {
        const txt = String(stampText || '').trim().toUpperCase();
        if (!txt) return;
        ctx.save();
        roundRect(ctx, x, y, w, h, Math.round(h * 0.052));
        ctx.clip();
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(-0.34);
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(3, w * 0.004);
        const fSz = Math.max(22, Math.min(54, Math.round(w * 0.044)));
        ctx.font = '900 ' + fSz + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = Math.min(w * 0.92, ctx.measureText(txt).width + 38);
        roundRect(ctx, -tw / 2, -fSz * 0.85, tw, fSz * 1.7, 10);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillText(txt, 0, 1, w * 0.86);
        ctx.restore();
    }

    function ccSyncSlots() {
        const br = Number(val('cc_br', 0));
        const ct = Number(val('cc_ct', 8));
        const sh = Number(val('cc_sh', 28));
        ['f', 'b'].forEach(side => {
            const im = side === 'f' ? CC.front : CC.back;
            const slot = $('cc_slot_' + side);
            const thumb = $('cc_thumb_' + side);
            const has = !!im;
            if (slot) slot.classList.toggle('has-img', has);
            ['cc_crop_btn_', 'cc_rot_btn_', 'cc_clr_btn_'].forEach(pre => {
                const b = $(pre + side);
                if (b) b.disabled = !has;
            });
            if (has && thumb) {
                const p = ccGetProcessed(side, br, ct, sh);
                if (p) thumb.src = p.toDataURL('image/jpeg', 0.84);
            } else if (thumb) {
                thumb.removeAttribute('src');
            }
        });
    }

    function ccRender(withWm) {
        const cv = $('cc_canvas'); if (!cv) return;
        const W = 2480, H = 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        const br = Number(val('cc_br', 0));
        const ct = Number(val('cc_ct', 8));
        const sh = Number(val('cc_sh', 28));
        const showCut = chk('cc_cut');
        const showLbl = chk('cc_lbl');
        const useRound = $('cc_round') ? chk('cc_round') : true;
        const useBorder = $('cc_border') ? chk('cc_border') : true;
        const stampTxt = val('cc_stamp', '');
        const label = CC.type || 'KADI';
        const reqScale = Number(CC.scale) || 1;

        const pF = ccGetProcessed('f', br, ct, sh);
        const pB = ccGetProcessed('b', br, ct, sh);

        if (showLbl) {
            ctx.fillStyle = '#0f172a';
            ctx.font = '800 44px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText('NAKALA YA ' + label.toUpperCase(), W / 2, 148);
            ctx.fillStyle = '#64748b';
            ctx.font = '600 24px ' + FONT;
            ctx.fillText('300 DPI A4 Ready  •  ' + ({ magic: 'Rangi Safi', bw: 'Nyeusi Safi', copy: 'Mashine Copy', orig: 'Asili' }[CC.filter] || ''), W / 2, 198);
        }

        const drawSlot = (proc, x, y, w, h, title) => {
            const rad = useRound ? Math.round(h * 0.052) : 0;
            if (showCut) drawCutBox(ctx, x - 12, y - 12, w + 24, h + 24, '#64748b');
            if (proc) {
                ctx.save();
                roundRect(ctx, x, y, w, h, rad);
                ctx.clip();
                ctx.fillStyle = '#fff';
                ctx.fillRect(x, y, w, h);
                ctx.drawImage(proc, x, y, w, h);
                ctx.restore();
                if (useBorder) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
                    ctx.lineWidth = 3;
                    roundRect(ctx, x, y, w, h, rad);
                    ctx.stroke();
                    ctx.restore();
                }
                if (stampTxt) ccDrawStamp(ctx, x, y, w, h, stampTxt);
            } else {
                ctx.save();
                ctx.fillStyle = '#f8fafc';
                roundRect(ctx, x, y, w, h, rad); ctx.fill();
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
                roundRect(ctx, x + 2, y + 2, w - 4, h - 4, rad); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 ' + Math.max(26, Math.round(w * 0.036)) + 'px ' + FONT;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(title, x + w / 2, y + h / 2 - 18);
                ctx.font = '600 ' + Math.max(18, Math.round(w * 0.024)) + 'px ' + FONT;
                ctx.fillText('Pakia picha hapa', x + w / 2, y + h / 2 + 28);
                ctx.restore();
            }
        };

        const BASE_W = 1011, BASE_H = 638;
        let usedDesc = '';

        if (CC.layout === 'stack') {
            const cw = 1920;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const x = Math.round((W - cw) / 2);
            const gapY = showLbl ? 200 : 140;
            const totalH = ch * 2 + gapY;
            const startY = Math.max(showLbl ? 340 : 140, Math.round((H - totalH) / 2) + (showLbl ? 35 : 0));
            if (showLbl) {
                ctx.fillStyle = '#334155'; ctx.font = '800 32px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('MBELE (FRONT)', W / 2, startY - 42);
                ctx.fillText('NYUMA (BACK)', W / 2, startY + ch + gapY - 42);
            }
            drawSlot(pF, x, startY, cw, ch, 'MBELE (FRONT)');
            drawSlot(pB, x, startY + ch + gapY, cw, ch, 'NYUMA (BACK)');
            usedDesc = 'Juu / Chini · Kubwa (190% CR80)';
        } else if (CC.layout === 'side') {
            const cw = 1120;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 80;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const y = Math.round((H - ch) / 2);
            if (showLbl) {
                ctx.fillStyle = '#334155'; ctx.font = '800 30px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('MBELE (FRONT)', startX + cw / 2, y - 40);
                ctx.fillText('NYUMA (BACK)', startX + cw + gapX + cw / 2, y - 40);
            }
            drawSlot(pF, startX, y, cw, ch, 'MBELE');
            drawSlot(pB, startX + cw + gapX, y, cw, ch, 'NYUMA');
            usedDesc = 'Pembeni · Kubwa';
        } else if (CC.layout === 'double') {
            const cw = 1110;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 90;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const y1 = Math.round(H * 0.285 - ch / 2);
            const y2 = Math.round(H * 0.725 - ch / 2);
            if (showLbl) {
                ctx.fillStyle = '#475569'; ctx.font = '800 26px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('NAKALA 1 · MBELE', startX + cw / 2, y1 - 34);
                ctx.fillText('NAKALA 1 · NYUMA', startX + cw + gapX + cw / 2, y1 - 34);
                ctx.fillText('NAKALA 2 · MBELE', startX + cw / 2, y2 - 34);
                ctx.fillText('NAKALA 2 · NYUMA', startX + cw + gapX + cw / 2, y2 - 34);
            }
            drawSlot(pF, startX, y1, cw, ch, 'MBELE 1');
            drawSlot(pB, startX + cw + gapX, y1, cw, ch, 'NYUMA 1');
            drawSlot(pF, startX, y2, cw, ch, 'MBELE 2');
            drawSlot(pB, startX + cw + gapX, y2, cw, ch, 'NYUMA 2');
            if (showCut) {
                ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.setLineDash([22, 16]);
                ctx.beginPath(); ctx.moveTo(90, H / 2); ctx.lineTo(W - 90, H / 2); ctx.stroke(); ctx.restore();
            }
            usedDesc = 'Nakala 2 · Kubwa';
        } else {
            // QUAD: 4 complete Front+Back sets filling A4 cleanly!
            const cw = 1090, ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 90, gapY = 86;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const totalH = ch * 4 + gapY * 3;
            const startY = Math.max(showLbl ? 250 : 90, Math.round((H - totalH) / 2) + (showLbl ? 42 : 0));
            for (let r = 0; r < 4; r++) {
                const ry = startY + r * (ch + gapY);
                drawSlot(pF, startX, ry, cw, ch, 'MBELE ' + (r + 1));
                drawSlot(pB, startX + cw + gapX, ry, cw, ch, 'NYUMA ' + (r + 1));
                if (showCut && r < 3) {
                    const midY = ry + ch + gapY / 2;
                    ctx.save(); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5; ctx.setLineDash([18, 14]);
                    ctx.beginPath(); ctx.moveTo(90, midY); ctx.lineTo(W - 90, midY); ctx.stroke(); ctx.restore();
                }
            }
            usedDesc = 'Nakala 4 (A4 Kubwa)';
        }

        if (showLbl) {
            ctx.fillStyle = '#94a3b8'; ctx.font = '600 24px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('A4 Ready · 210 × 297 mm · Kata kwenye mistari ya nukta', W / 2, H - 88);
        }
        if ($('cc_meta')) $('cc_meta').textContent = 'A4 Portrait · 210 × 297 mm · ' + usedDesc;

        if (withWm && !PAID.cardcopy) drawWatermark(ctx, W, H);
    }

    /* -------- 4-Corner Perspective Cropper Modal Logic -------- */
    const CROP = { side: 'f', rot: 0, workCv: null, corners: CC_DEFAULT_CORNERS(), dragIdx: -1 };

    function ccCropUpdateOverlay() {
        const cv = $('cc_crop_cv');
        const stage = $('cc_stage');
        const svg = $('cc_quad_svg');
        const poly = $('cc_quad_poly');
        const mask = $('cc_quad_mask');
        if (!cv || !stage || !svg || !poly || !mask) return;
        const w = cv.clientWidth || cv.width;
        const h = cv.clientHeight || cv.height;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        const pts = CROP.corners.map(p => [p[0] * w, p[1] * h]);
        poly.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
        const outer = 'M0,0 H' + w + ' V' + h + ' H0 Z ';
        const inner = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1) +
                      ' L' + pts[1][0].toFixed(1) + ',' + pts[1][1].toFixed(1) +
                      ' L' + pts[2][0].toFixed(1) + ',' + pts[2][1].toFixed(1) +
                      ' L' + pts[3][0].toFixed(1) + ',' + pts[3][1].toFixed(1) + ' Z';
        mask.setAttribute('d', outer + inner);
        stage.querySelectorAll('.cc-handle').forEach(el => {
            const idx = Number(el.dataset.i);
            el.style.left = pts[idx][0] + 'px';
            el.style.top = pts[idx][1] + 'px';
        });
    }

    function ccCropDrawLoupe(nx, ny) {
        const loupe = $('cc_loupe');
        const cv = $('cc_crop_cv');
        if (!loupe || !cv || !CROP.workCv) return;
        loupe.style.display = 'block';
        const lx = $('cc_loupe').getContext('2d');
        const S = loupe.width, srcR = Math.round(Math.min(CROP.workCv.width, CROP.workCv.height) * 0.11);
        const cx = nx * CROP.workCv.width, cy = ny * CROP.workCv.height;
        lx.fillStyle = '#020617';
        lx.fillRect(0, 0, S, S);
        lx.drawImage(CROP.workCv, cx - srcR, cy - srcR, srcR * 2, srcR * 2, 0, 0, S, S);
        // Crosshair inside loupe
        lx.strokeStyle = '#2dd4bf';
        lx.lineWidth = 2;
        lx.beginPath();
        lx.moveTo(S / 2 - 18, S / 2); lx.lineTo(S / 2 + 18, S / 2);
        lx.moveTo(S / 2, S / 2 - 18); lx.lineTo(S / 2, S / 2 + 18);
        lx.stroke();
        // Position loupe cleanly above dragged corner (or below if near top edge)
        const w = cv.clientWidth || cv.width;
        const h = cv.clientHeight || cv.height;
        let px = nx * w - 48;
        let py = ny * h - 126;
        if (py < 4) py = ny * h + 32;
        px = Math.max(2, Math.min(w - 98, px));
        loupe.style.left = px + 'px';
        loupe.style.top = py + 'px';
    }

    function ccCropLoadWork() {
        const im = CROP.side === 'f' ? CC.front : CC.back;
        if (!im) return;
        CROP.workCv = ccRotateCanvas(im, CROP.rot, 960);
        const cv = $('cc_crop_cv');
        if (!cv) return;
        cv.width = CROP.workCv.width;
        cv.height = CROP.workCv.height;
        cv.getContext('2d').drawImage(CROP.workCv, 0, 0);
        requestAnimationFrame(ccCropUpdateOverlay);
    }

    window.spCCOpenCrop = side => {
        const im = side === 'f' ? CC.front : CC.back;
        if (!im) { notice('Pakia picha kwanza.', 'error'); return; }
        CROP.side = side;
        CROP.rot = side === 'f' ? CC.rotF : CC.rotB;
        CROP.corners = ccCloneCorners(side === 'f' ? CC.cornersF : CC.cornersB);
        const ttl = $('cc_crop_title');
        if (ttl) ttl.textContent = side === 'f' ? 'Nyoosha & Kata — MBELE' : 'Nyoosha & Kata — NYUMA';
        const modal = $('cc_crop_modal');
        if (modal) modal.classList.add('open');
        ccCropLoadWork();
        setTimeout(ccCropUpdateOverlay, 60);
    };

    window.spCCCloseCrop = () => {
        CROP.dragIdx = -1;
        const loupe = $('cc_loupe'); if (loupe) loupe.style.display = 'none';
        const modal = $('cc_crop_modal'); if (modal) modal.classList.remove('open');
    };

    window.spCCCropAuto = () => {
        const im = CROP.side === 'f' ? CC.front : CC.back;
        if (!im) return;
        CROP.corners = ccDetectCardCorners(im, CROP.rot);
        ccCropUpdateOverlay();
    };

    window.spCCCropFull = () => {
        CROP.corners = CC_FULL_CORNERS();
        ccCropUpdateOverlay();
    };

    window.spCCCropRotate = () => {
        CROP.rot = (CROP.rot + 90) % 360;
        // Rotate normalized corners 90° CW: (x, y) -> (1 - y, x)
        CROP.corners = ccOrderQuad(CROP.corners.map(p => [1 - p[1], p[0]]));
        ccCropLoadWork();
    };

    window.spCCApplyCrop = () => {
        const q = ccOrderQuad(CROP.corners);
        if (!ccIsConvexQuad(q) || ccQuadArea(q) < 0.04) {
            notice('Pembe hazijapangika vizuri. Hakikisha haziingiliani.', 'error');
            return;
        }
        if (CROP.side === 'f') {
            CC.rotF = CROP.rot;
            CC.cornersF = q;
            CC.cacheF.key = '';
        } else {
            CC.rotB = CROP.rot;
            CC.cornersB = q;
            CC.cacheB.key = '';
        }
        spCCCloseCrop();
        ccSyncSlots();
        ccRender(true);
        notice('Kadi imenyoshwa vizuri!', 'success');
    };

    function ccBindCropper() {
        const stage = $('cc_stage');
        const cv = $('cc_crop_cv');
        if (!stage || !cv || stage.dataset.bound) return;
        stage.dataset.bound = '1';

        const moveTo = e => {
            if (CROP.dragIdx < 0) return;
            const rect = cv.getBoundingClientRect();
            const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
            CROP.corners[CROP.dragIdx] = [nx, ny];
            ccCropUpdateOverlay();
            ccCropDrawLoupe(nx, ny);
        };

        stage.querySelectorAll('.cc-handle').forEach(h => {
            h.addEventListener('pointerdown', e => {
                e.preventDefault();
                CROP.dragIdx = Number(h.dataset.i);
                h.classList.add('active');
                try { h.setPointerCapture(e.pointerId); } catch (err) {}
                moveTo(e);
            });
            h.addEventListener('pointermove', moveTo);
            const end = () => {
                if (CROP.dragIdx >= 0) h.classList.remove('active');
                CROP.dragIdx = -1;
                const loupe = $('cc_loupe'); if (loupe) loupe.style.display = 'none';
            };
            h.addEventListener('pointerup', end);
            h.addEventListener('pointercancel', end);
        });
        window.addEventListener('resize', () => {
            const m = $('cc_crop_modal');
            if (m && m.classList.contains('open')) ccCropUpdateOverlay();
        });
    }

    function ccHandleUpload(side, file) {
        return loadFileImg(file).then(im => {
            const detected = ccDetectCardCorners(im, 0);
            if (side === 'f') {
                CC.front = im; CC.idF++; CC.rotF = 0; CC.cornersF = detected; CC.cacheF.key = '';
            } else {
                CC.back = im; CC.idB++; CC.rotB = 0; CC.cornersB = detected; CC.cacheB.key = '';
            }
            ccSyncSlots();
            ccRender(true);
            notice('Picha imepakiwa na kunyoshwa! Gusa "Nyoosha" kurekebisha pembe ikihitajika.', 'success');
        }).catch(err => notice(err.message, 'error'));
    }

    function ccBind() {
        ccBindCropper();
        const upF = $('cc_file_f'), upB = $('cc_file_b');
        if (upF) upF.onchange = e => { const f = e.target.files && e.target.files[0]; if (f) ccHandleUpload('f', f); };
        if (upB) upB.onchange = e => { const f = e.target.files && e.target.files[0]; if (f) ccHandleUpload('b', f); };

        const segType = $('cc_types');
        if (segType) segType.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.type = b.dataset.v; setSeg(segType, 'data-v', CC.type); ccRender(true);
        };
        const segLay = $('cc_layouts');
        if (segLay) segLay.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.layout = b.dataset.v; setSeg(segLay, 'data-v', CC.layout); ccRender(true);
        };
        const segSc = $('cc_scales');
        if (segSc) segSc.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.scale = Number(b.dataset.v) || 1; setSeg(segSc, 'data-v', b.dataset.v); ccRender(true);
        };
        const segFil = $('cc_filters');
        if (segFil) segFil.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.filter = b.dataset.v; setSeg(segFil, 'data-v', CC.filter);
            ccSyncSlots(); ccRender(true);
        };
        ['cc_br', 'cc_ct', 'cc_sh'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => {
                $(id + '_v').textContent = el.value;
                debounce('cc', () => { ccSyncSlots(); ccRender(true); }, 90);
            };
        });
        const stamp = $('cc_stamp');
        if (stamp) stamp.oninput = () => debounce('cc_st', () => ccRender(true), 110);
        ['cc_cut', 'cc_lbl', 'cc_round', 'cc_border'].forEach(id => {
            const el = $(id); if (el) el.onchange = () => ccRender(true);
        });
        ccSyncSlots();
        ccRender(true);
    }

    window.spCCRotate = side => {
        if (side === 'f') {
            if (!CC.front) return;
            CC.rotF = (CC.rotF + 90) % 360;
            CC.cornersF = ccOrderQuad(CC.cornersF.map(p => [1 - p[1], p[0]]));
            CC.cacheF.key = '';
        } else {
            if (!CC.back) return;
            CC.rotB = (CC.rotB + 90) % 360;
            CC.cornersB = ccOrderQuad(CC.cornersB.map(p => [1 - p[1], p[0]]));
            CC.cacheB.key = '';
        }
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCClearSide = side => {
        if (side === 'f') {
            CC.front = null; CC.rotF = 0; CC.cornersF = CC_DEFAULT_CORNERS(); CC.cacheF.key = '';
            if ($('cc_file_f')) $('cc_file_f').value = '';
        } else {
            CC.back = null; CC.rotB = 0; CC.cornersB = CC_DEFAULT_CORNERS(); CC.cacheB.key = '';
            if ($('cc_file_b')) $('cc_file_b').value = '';
        }
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCSwap = () => {
        if (!CC.front && !CC.back) return;
        const tIm = CC.front; CC.front = CC.back; CC.back = tIm;
        const tId = CC.idF; CC.idF = CC.idB; CC.idB = tId;
        const tRot = CC.rotF; CC.rotF = CC.rotB; CC.rotB = tRot;
        const tCor = CC.cornersF; CC.cornersF = CC.cornersB; CC.cornersB = tCor;
        CC.cacheF.key = ''; CC.cacheB.key = '';
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCAutoAll = () => {
        if (!CC.front && !CC.back) { notice('Pakia angalau picha moja kwanza.', 'error'); return; }
        if (CC.front) { CC.cornersF = ccDetectCardCorners(CC.front, CC.rotF); CC.cacheF.key = ''; }
        if (CC.back) { CC.cornersB = ccDetectCardCorners(CC.back, CC.rotB); CC.cacheB.key = ''; }
        ccSyncSlots();
        ccRender(true);
        notice('Kadi zote zimetambuliwa na kunyoshwa!', 'success');
    };

    window.spCCSetStamp = txt => {
        if ($('cc_stamp')) $('cc_stamp').value = txt;
        ccRender(true);
    };

    window.spCCUnlock = () => {
        if (!CC.front && !CC.back) { notice('Pakia angalau picha moja (Mbele au Nyuma).', 'error'); return; }
        unlockSvc('cardcopy', 'Nakala ya Kadi · ' + CC.type, () => ccRender(false));
    };

    window.spCCDownload = async fmt => {
        if (!PAID.cardcopy) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        ccRender(false);
        await exportDoc($('cc_canvas'), fmt, 'NAKALA_KADI_' + safeName(CC.type), { pngWidth: 2480, pdfWidth: 2480, pdfQuality: 0.98 });
    };

    window.spCCDownloadCardOnly = async () => {
        if (!PAID.cardcopy) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const br = Number(val('cc_br', 0)), ct = Number(val('cc_ct', 8)), sh = Number(val('cc_sh', 28));
        const pF = ccGetProcessed('f', br, ct, sh);
        const pB = ccGetProcessed('b', br, ct, sh);
        if (!pF && !pB) { notice('Pakia angalau picha moja kwanza.', 'error'); return; }
        const cw = 1600, ch = Math.round(cw * 638 / 1011), pad = 40, gap = 60;
        const count = (pF ? 1 : 0) + (pB ? 1 : 0);
        const c = document.createElement('canvas');
        c.width = cw + pad * 2;
        c.height = ch * count + gap * Math.max(0, count - 1) + pad * 2;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        const rad = ($('cc_round') ? chk('cc_round') : true) ? Math.round(ch * 0.052) : 0;
        const useBorder = $('cc_border') ? chk('cc_border') : true;
        const stampTxt = val('cc_stamp', '');
        const drawOne = (im, y) => {
            ctx.save(); roundRect(ctx, pad, y, cw, ch, rad); ctx.clip();
            ctx.drawImage(im, pad, y, cw, ch); ctx.restore();
            if (useBorder) { ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 3; roundRect(ctx, pad, y, cw, ch, rad); ctx.stroke(); }
            if (stampTxt) ccDrawStamp(ctx, pad, y, cw, ch, stampTxt);
        };
        let cy = pad;
        if (pF) { drawOne(pF, cy); cy += ch + gap; }
        if (pB) { drawOne(pB, cy); }
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'KADI_TU_' + safeName(CC.type) + '.png');
    };

    window.spCCReset = () => {
        CC.front = null; CC.back = null;
        CC.rotF = 0; CC.rotB = 0;
        CC.cornersF = CC_DEFAULT_CORNERS(); CC.cornersB = CC_DEFAULT_CORNERS();
        CC.cacheF.key = ''; CC.cacheB.key = '';
        if ($('cc_file_f')) $('cc_file_f').value = '';
        if ($('cc_file_b')) $('cc_file_b').value = '';
        if ($('cc_stamp')) $('cc_stamp').value = '';
        ccSyncSlots();
        resetPaid('cardcopy', () => ccRender(true));
    };

    /* =====================================================================
       2. BANGO LA WAKALA ALL-IN-ONE (wakala) — Agency-Grade 300 DPI
       ===================================================================== */
    const WK_PROVS = [
        { k: 'mpesa', n: 'M-Pesa', mono: 'M', col: '#dc2626', col2: '#991b1b', on: true, num: '551234', name: 'JINA LA WAKALA' },
        { k: 'mixx', n: 'Mixx by Yas', mono: 'Mx', col: '#0284c7', col2: '#075985', on: true, num: '661234', name: 'JINA LA WAKALA' },
        { k: 'airtel', n: 'Airtel Money', mono: 'A', col: '#e11d48', col2: '#9f1239', on: true, num: '771234', name: 'JINA LA WAKALA' },
        { k: 'halopesa', n: 'HaloPesa', mono: 'H', col: '#ea580c', col2: '#9a3412', on: true, num: '881234', name: 'JINA LA WAKALA' },
        { k: 'crdb', n: 'CRDB Wakala', mono: 'C', col: '#15803d', col2: '#14532d', on: false, num: '900123', name: 'JINA LA WAKALA' },
        { k: 'nmb', n: 'NMB Wakala', mono: 'N', col: '#0369a1', col2: '#0c4a6e', on: false, num: '900456', name: 'JINA LA WAKALA' },
        { k: 'nbc', n: 'NBC Wakala', mono: 'NB', col: '#1d4ed8', col2: '#1e3a8a', on: false, num: '900789', name: 'JINA LA WAKALA' },
        { k: 'azampesa', n: 'AzamPesa', mono: 'Az', col: '#0e7490', col2: '#164e63', on: false, num: '441234', name: 'JINA LA WAKALA' },
        { k: 'selcom', n: 'Selcom', mono: 'S', col: '#0f766e', col2: '#134e4a', on: false, num: '601234', name: 'JINA LA WAKALA' }
    ];
    const WK_THEMES = {
        emerald:    { bg: '#042f2e', bg2: '#065f46', bg3: '#0f766e', glow: 'rgba(251,191,36,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#fbbf24', accentInk: '#0f172a', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        royal_gold: { bg: '#090d24', bg2: '#172554', bg3: '#312e81', glow: 'rgba(250,204,21,0.34)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: '#e2e8f0', accent: '#facc15', accentInk: '#090d24', pillBg: 'rgba(250,204,21,0.14)', pillBd: 'rgba(250,204,21,0.4)', light: false },
        navy:       { bg: '#0b1220', bg2: '#1e3a8a', bg3: '#0284c7', glow: 'rgba(56,189,248,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#38bdf8', accentInk: '#0b1220', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        crimson:    { bg: '#3b0712', bg2: '#881337', bg3: '#be123c', glow: 'rgba(253,224,71,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.92)', accent: '#fde047', accentInk: '#3b0712', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        plum:       { bg: '#2e1065', bg2: '#581c87', bg3: '#a21caf', glow: 'rgba(251,191,36,0.32)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#fcd34d', accentInk: '#2e1065', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        light:      { bg: '#f8fafc', bg2: '#eef2f6', bg3: '#e2e8f0', glow: 'rgba(15,118,110,0.14)', card: '#ffffff', ink: '#0f172a', topTxt: '#0f172a', subTxt: '#334155', accent: '#0f766e', accentInk: '#ffffff', pillBg: '#ffffff', pillBd: '#cbd5e1', light: true }
    };
    const WK = { layout: 'wall', theme: 'emerald' };

    function escAttr(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function wkBuildList() {
        const box = $('wk_prov_list'); if (!box) return;
        box.innerHTML = '';
        WK_PROVS.forEach((p, idx) => {
            const meta = LOGO_META[p.k] || {};
            const row = document.createElement('div');
            row.className = 'wk-prov' + (p.on ? ' on' : '');
            row.innerHTML =
                '<label class="wk-prov-top"><input type="checkbox" ' + (p.on ? 'checked' : '') + ' data-i="' + idx + '">' +
                (PROV_LOGOS[p.k]
                    ? '<span class="wk-logo-pill' + (meta.full ? ' is-full' : '') + '"><img src="' + PROV_LOGOS[p.k] + '" alt="' + escAttr(p.n) + '"></span>'
                    : '<span class="wk-dot" style="background:' + p.col + '"></span>') +
                '<span>' + escAttr(p.n) + '</span></label>' +
                '<div class="wk-prov-fields">' +
                '<input type="text" placeholder="Namba ya Wakala/Lipa" value="' + escAttr(p.num) + '" data-f="num" data-i="' + idx + '">' +
                '<input type="text" placeholder="Jina la Wakala" value="' + escAttr(p.name) + '" data-f="name" data-i="' + idx + '">' +
                '</div>';
            const cb = row.querySelector('input[type="checkbox"]');
            cb.onchange = () => { p.on = cb.checked; row.classList.toggle('on', p.on); debounce('wk', () => wkRender(true), 120); };
            row.querySelectorAll('input[type="text"]').forEach(inp => {
                inp.oninput = () => { p[inp.dataset.f] = inp.value; debounce('wk', () => wkRender(true), 200); };
            });
            box.appendChild(row);
        });
    }

    window.spWKQuick = mode => {
        const mobile = new Set(['mpesa', 'mixx', 'airtel', 'halopesa', 'azampesa']);
        const banks = new Set(['crdb', 'nmb', 'nbc', 'selcom']);
        WK_PROVS.forEach(p => {
            if (mode === 'all') p.on = true;
            else if (mode === 'mobile') p.on = mobile.has(p.k);
            else if (mode === 'banks') p.on = p.on || banks.has(p.k);
            else if (mode === 'none') p.on = false;
        });
        if (!WK_PROVS.some(p => p.on)) WK_PROVS[0].on = true;
        wkBuildList();
        wkRender(true);
    };

    async function wkDrawBoard(ctx, x, y, W, H, isTentHalf) {
        const T = WK_THEMES[WK.theme] || WK_THEMES.emerald;
        const shop = (val('wk_shop') || 'DUKA LA WAKALA').toUpperCase();
        const tagline = val('wk_tagline') || 'Miamala ya Haraka, Salama & Bila Foleni — Karibu Tukuhudumie!';
        const phone = val('wk_phone') || '07XX XXX XXX';
        const loc = val('wk_loc') || 'Tanzania';
        const hours = val('wk_hours') || '07:00 – 21:00';
        const svcs = val('wk_svcs') || 'Kutoa & Kuweka Pesa · LUKU · Maji · AzamTV/DSTV · Vifurushi · Benki';
        const active = WK_PROVS.filter(p => p.on);
        if (!active.length) return;

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);

        // Rich multi-stop gradient background
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, T.bg);
        grad.addColorStop(0.55, T.bg2);
        grad.addColorStop(1, T.bg3);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Ambient radial spotlights
        const rg1 = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, Math.max(W, H) * 0.55);
        rg1.addColorStop(0, T.glow);
        rg1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg1;
        ctx.fillRect(0, 0, W, H);

        const rg2 = ctx.createRadialGradient(W * 0.1, H * 0.92, 0, W * 0.1, H * 0.92, Math.max(W, H) * 0.45);
        rg2.addColorStop(0, T.light ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.08)');
        rg2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg2;
        ctx.fillRect(0, 0, W, H);

        // Subtle geometric diagonal sheen
        ctx.fillStyle = T.light ? 'rgba(15,118,110,0.04)' : 'rgba(255,255,255,0.045)';
        ctx.beginPath(); ctx.moveTo(W * 0.58, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.34); ctx.lineTo(W * 0.72, H * 0.34); ctx.closePath(); ctx.fill();

        // Crisp decorative outer frame border
        const borderInset = Math.round(Math.min(W, H) * 0.016);
        ctx.strokeStyle = T.light ? 'rgba(15,118,110,0.22)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = Math.max(3, Math.round(Math.min(W, H) * 0.002));
        roundRect(ctx, borderInset, borderInset, W - borderInset * 2, H - borderInset * 2, Math.round(Math.min(W, H) * 0.022));
        ctx.stroke();

        const isLand = W > H;
        const pad = Math.round(Math.min(W, H) * (isTentHalf ? 0.042 : 0.045));
        const innerW = W - pad * 2;
        const headH = Math.round(H * (isTentHalf ? 0.24 : isLand ? 0.24 : 0.185));

        // 1. HERO HEADER
        const badgeH = Math.round(headH * (isTentHalf ? 0.2 : 0.168));
        const badgeTxt = '★  WAKALA RASMI ALIYESAJILIWA  ★';
        const badgeFontSz = Math.round(badgeH * 0.44);
        ctx.font = '800 ' + badgeFontSz + 'px ' + FONT;
        const badgeW = Math.min(innerW, Math.max(Math.round(badgeH * 7.6), Math.round(ctx.measureText(badgeTxt).width + badgeH * 1.6)));
        const badgeY = pad * (isTentHalf ? 0.58 : 0.85);
        ctx.fillStyle = T.accent;
        roundRect(ctx, (W - badgeW) / 2, badgeY, badgeW, badgeH, badgeH / 2); ctx.fill();
        ctx.fillStyle = T.accentInk;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, badgeTxt, W / 2, badgeY + badgeH / 2, badgeW - 44, badgeFontSz, '800', FONT, 14);

        const titleY = badgeY + badgeH + headH * (isTentHalf ? 0.31 : 0.28);
        ctx.fillStyle = T.topTxt;
        if (!T.light) { ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5; }
        fitText(ctx, shop, W / 2, titleY, innerW * 0.96, Math.round(headH * (isTentHalf ? 0.38 : 0.34)), '800', FONT, 36);
        ctx.shadowColor = 'transparent';

        // Persuasive Tagline
        const tagY = titleY + headH * (isTentHalf ? 0.27 : 0.24);
        ctx.fillStyle = T.light ? '#0f766e' : T.accent;
        fitText(ctx, '“' + tagline + '”', W / 2, tagY, innerW * 0.94, Math.round(headH * (isTentHalf ? 0.14 : 0.115)), 'italic 700', FONT, 18);

        // Info pills strip (Location, Phone, Hours)
        if (!isTentHalf) {
            const infoItems = [
                '📍 ' + loc,
                '☎ ' + phone,
                '🕒 ' + hours
            ];
            const infoY = tagY + headH * 0.21;
            const infoText = infoItems.join('   •   ');
            const ipH = Math.round(headH * 0.145);
            const infoFontSz = Math.round(ipH * 0.46);
            ctx.font = '700 ' + infoFontSz + 'px ' + FONT;
            const finalW = Math.min(innerW, Math.max(Math.round(innerW * 0.62), Math.round(ctx.measureText(infoText).width + ipH * 2.0)));
            ctx.fillStyle = T.pillBg;
            ctx.strokeStyle = T.pillBd;
            ctx.lineWidth = 2.5;
            roundRect(ctx, (W - finalW) / 2, infoY - ipH / 2, finalW, ipH, ipH / 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = T.subTxt;
            fitText(ctx, infoText, W / 2, infoY, finalW - 56, infoFontSz, '700', FONT, 15);
        }

        // 2. VALUE PROPOSITION / TRUST STRIP
        const trustH = isTentHalf ? 0 : Math.round(H * (isLand ? 0.068 : 0.052));
        const trustY = badgeY + headH + (isTentHalf ? pad * 0.2 : Math.round(pad * 0.18));
        if (trustH > 0) {
            const props = [
                { t: 'HUDUMA YA HARAKA', s: 'Bila Foleni · Dakika 1' },
                { t: 'SALAMA & UHAKIKA', s: 'Hakiki Jina Kabla ya Kutuma' },
                { t: 'MITANDAO YOTE', s: 'Lipa · Toa · Weka Mahali Pamoja' }
            ];
            const pGap = Math.round(innerW * 0.02);
            const pw = (innerW - pGap * 2) / 3;
            props.forEach((pr, idx) => {
                const px = pad + idx * (pw + pGap);
                ctx.fillStyle = T.light ? '#ffffff' : 'rgba(255,255,255,0.1)';
                ctx.strokeStyle = T.light ? '#cbd5e1' : 'rgba(255,255,255,0.22)';
                ctx.lineWidth = 2.5;
                roundRect(ctx, px, trustY, pw, trustH, 20); ctx.fill(); ctx.stroke();
                ctx.fillStyle = T.accent;
                ctx.font = '800 ' + Math.round(trustH * 0.28) + 'px ' + FONT;
                ctx.textAlign = 'center';
                fitText(ctx, pr.t, px + pw / 2, trustY + trustH * 0.36, pw - 28, Math.round(trustH * 0.28), '800', FONT, 14);
                ctx.fillStyle = T.subTxt;
                fitText(ctx, pr.s, px + pw / 2, trustY + trustH * 0.7, pw - 28, Math.round(trustH * 0.22), '600', FONT, 12);
            });
        }

        // 3. PROVIDER CARDS GRID
        const guideH = isTentHalf ? 0 : Math.round(H * (isLand ? 0.068 : 0.058));
        const footH = Math.round(H * (isTentHalf ? 0.115 : isLand ? 0.095 : 0.088));
        const gridY = (trustH > 0 ? trustY + trustH : badgeY + headH) + Math.round(pad * (isTentHalf ? 0.35 : 0.45));
        const gridBottom = H - footH - (guideH > 0 ? guideH + Math.round(pad * 0.32) : 0) - Math.round(pad * 0.35);
        const gridH = Math.max(200, gridBottom - gridY);
        const n = active.length;
        const cols = isLand
            ? (n <= 2 ? n : n <= 4 ? n : n <= 6 ? 3 : 4)
            : (n === 1 ? 1 : n <= 4 ? 2 : 2);
        const rows = Math.ceil(n / cols);
        const gap = Math.round(Math.min(innerW, gridH) * (isTentHalf ? 0.032 : 0.03));
        const cw = (innerW - gap * (cols - 1)) / cols;
        const ch = (gridH - gap * (rows - 1)) / rows;

        for (let i = 0; i < n; i++) {
            const p = active[i];
            const col = i % cols, row = Math.floor(i / cols);
            const cx = pad + col * (cw + gap), cy = gridY + row * (ch + gap);
            const rCard = Math.max(24, Math.round(Math.min(cw, ch) * 0.055));

            // Card container with crisp shadow
            ctx.save();
            ctx.shadowColor = T.light ? 'rgba(15,23,42,0.12)' : 'rgba(0,0,0,0.34)';
            ctx.shadowBlur = 32;
            ctx.shadowOffsetY = 12;
            ctx.fillStyle = T.card;
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.fill();
            ctx.restore();

            ctx.strokeStyle = T.light ? '#cbd5e1' : 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 3;
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.stroke();

            // Provider glossy header ribbon (slimmer so white body gets max space for QR + Number)
            const bh = Math.min(Math.round(ch * (isTentHalf ? 0.22 : 0.195)), 142);
            ctx.save();
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.clip();
            const hg = ctx.createLinearGradient(cx, cy, cx + cw, cy + bh);
            hg.addColorStop(0, p.col2 || p.col);
            hg.addColorStop(1, p.col);
            ctx.fillStyle = hg;
            ctx.fillRect(cx, cy, cw, bh);
            // Gloss curve
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.beginPath(); ctx.ellipse(cx + cw * 0.85, cy + bh * 0.2, cw * 0.38, bh * 0.9, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            // Real official logo pill inside header (with monogram fallback)
            const pLogo = await loadLogoImg(p.k);
            if (pLogo) {
                const lpH = Math.round(bh * 0.72);
                const lpW = logoPillWidth(p.k, lpH, Math.round(cw * 0.36));
                const lpX = cx + Math.round(cw * 0.036);
                const lpY = cy + (bh - lpH) / 2;
                drawLogoPill(ctx, pLogo, lpX, lpY, lpW, lpH, Math.round(lpH * 0.22), Math.round(lpH * 0.11), '#ffffff', false, p.k);
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                fitText(ctx, p.n.toUpperCase(), lpX + lpW + Math.round(cw * 0.028), cy + bh / 2, cw - (lpW + cw * 0.10), Math.round(bh * 0.40), '800', FONT, 18);
            } else {
                const mr = Math.round(bh * 0.35);
                const mx = cx + mr + Math.round(cw * 0.042);
                const my = cy + bh / 2;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = p.col;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.font = '800 ' + Math.round(mr * 0.95) + 'px ' + FONT;
                ctx.fillText(p.mono || p.n.charAt(0), mx, my + 1);
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                fitText(ctx, p.n.toUpperCase(), mx + mr + Math.round(cw * 0.03), my, cw - (mr * 2 + cw * 0.11), Math.round(bh * 0.44), '800', FONT, 18);
            }

            // Body layout: automatically choose bold 2-column HORIZONTAL split on wide cards (massive QR + giant Lipa Namba!)
            const bodyH = ch - bh;
            const useHoriz = cw > bodyH * 1.28;
            const payload = buildPaymentQr(p.k, p.num, p.name || shop, loc);

            if (useHoriz) {
                const padX = Math.round(cw * 0.04);
                const padY = Math.round(bodyH * 0.065);
                const leftZoneW = Math.round(cw * 0.40);
                const frameFactorH = isTentHalf ? 1.13 : 1.245;
                const availH = Math.max(100, bodyH - padY * 2);
                const qrSize = Math.max(120, Math.floor(Math.min((leftZoneW - padX * 0.8) / 1.12, availH / frameFactorH)));
                const qrPad = Math.max(10, Math.round(qrSize * 0.055));
                const qrLblH = isTentHalf ? 0 : Math.max(22, Math.round(qrSize * 0.13));
                const qrTotalH = qrSize + qrPad * 2 + qrLblH;
                const qrX = cx + padX + Math.round((leftZoneW - (qrSize + qrPad * 2)) / 2) + qrPad;
                const qrY = cy + bh + Math.round((bodyH - qrTotalH) / 2) + qrPad;

                const qrCv = await renderQrCanvas(payload, qrSize, '#0f172a', 'Q');
                drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, p.col, isTentHalf ? '' : 'SCAN KULIPA');

                // Vertical subtle divider between QR and details
                const divX = cx + padX + leftZoneW + Math.round(cw * 0.01);
                ctx.save();
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(divX, cy + bh + padY); ctx.lineTo(divX, cy + ch - padY); ctx.stroke();
                ctx.restore();

                // Right column: HUGE, bold, readable from across the street!
                const rx = divX + Math.round(cw * 0.032);
                const rw = cx + cw - rx - padX;
                const rMidX = rx + rw / 2;
                const rCenterY = cy + bh + bodyH / 2;

                const lblSize = Math.max(20, Math.round(Math.min(bodyH * 0.068, rw * 0.056)));
                const numBoxH = Math.min(Math.round(bodyH * 0.34), 165);
                const nameSize = Math.max(24, Math.round(Math.min(bodyH * 0.095, rw * 0.08)));
                const subSize = Math.max(17, Math.round(Math.min(bodyH * 0.052, rw * 0.045)));
                const g1 = Math.round(bodyH * 0.032);
                const g2 = Math.round(bodyH * 0.048);
                const g3 = isTentHalf ? 0 : Math.round(bodyH * 0.025);
                const totalStack = lblSize + g1 + numBoxH + g2 + nameSize + (isTentHalf ? 0 : g3 + subSize);
                const stackTop = rCenterY - totalStack / 2;

                // 1. Clear bold label
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#475569';
                fitText(ctx, 'NAMBA YA WAKALA / LIPA', rMidX, stackTop + lblSize * 0.5, rw, lblSize, '800', FONT, 16);

                // 2. Massive tinted pill with GIGANTIC digits
                const boxTop = stackTop + lblSize + g1;
                ctx.save();
                ctx.fillStyle = p.col + '14';
                roundRect(ctx, rx, boxTop, rw, numBoxH, Math.round(numBoxH * 0.2));
                ctx.fill();
                ctx.strokeStyle = p.col + '55';
                ctx.lineWidth = Math.max(3, Math.round(numBoxH * 0.03));
                roundRect(ctx, rx, boxTop, rw, numBoxH, Math.round(numBoxH * 0.2));
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = p.col;
                fitText(ctx, p.num || '—', rMidX, boxTop + numBoxH * 0.52, rw - 32, Math.round(numBoxH * 0.68), '800', MONO, 30);

                // 3. Bold agent name
                const nameY = boxTop + numBoxH + g2 + nameSize * 0.45;
                ctx.fillStyle = '#0f172a';
                fitText(ctx, String(p.name || shop).toUpperCase(), rMidX, nameY, rw, nameSize, '800', FONT, 18);

                // 4. Micro services tag
                if (!isTentHalf) {
                    ctx.fillStyle = '#64748b';
                    fitText(ctx, 'Kutoa  •  Kuweka  •  Lipa Hapa', rMidX, nameY + nameSize * 0.55 + g3 + subSize * 0.4, rw, subSize, '700', FONT, 14);
                }
            } else {
                // Tall / square card stacked layout with HUGE QR & bold Lipa Namba
                const padTop = bodyH * 0.045;
                const padBot = bodyH * 0.035;
                const subFootH = isTentHalf ? 0 : bodyH * 0.055;
                const nameH = bodyH * 0.082;
                const gapName = bodyH * 0.016;
                const numBoxH = bodyH * 0.155;
                const gapNum = bodyH * 0.014;
                const numLblH = bodyH * 0.056;
                const gapAfterQr = bodyH * 0.036;

                const reservedBelow = gapAfterQr + numLblH + gapNum + numBoxH + gapName + nameH + subFootH + padBot;
                const availQrH = Math.max(110, bodyH - padTop - reservedBelow);
                const frameFactor = isTentHalf ? 1.13 : 1.25;
                const qrSize = Math.max(110, Math.floor(Math.min(cw * 0.58, availQrH / frameFactor)));
                const qrPad = Math.max(10, Math.round(qrSize * 0.055));
                const qrLblH = isTentHalf ? 0 : Math.max(22, Math.round(qrSize * 0.13));
                const qrTotalH = qrSize + qrPad * 2 + qrLblH;
                const qrFrameTop = cy + bh + padTop + Math.max(0, (availQrH - qrTotalH) / 2);
                const qrY = qrFrameTop + qrPad;
                const qrX = cx + (cw - qrSize) / 2;
                const qrFrameBottom = qrFrameTop + qrTotalH;

                const qrCv = await renderQrCanvas(payload, qrSize, '#0f172a', 'Q');
                drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, p.col, isTentHalf ? '' : 'SCAN KUFANYA MALIPO');

                const lblY = qrFrameBottom + gapAfterQr + numLblH * 0.5;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#475569';
                fitText(ctx, 'NAMBA YA WAKALA / LIPA', cx + cw / 2, lblY, cw - 48, Math.max(18, Math.round(numLblH * 0.64)), '800', FONT, 14);

                const boxTop = qrFrameBottom + gapAfterQr + numLblH + gapNum;
                const boxW = Math.min(cw - Math.round(cw * 0.09), Math.round(cw * 0.88));
                const boxX = cx + (cw - boxW) / 2;
                ctx.save();
                ctx.fillStyle = p.col + '14';
                roundRect(ctx, boxX, boxTop, boxW, numBoxH, Math.round(numBoxH * 0.22));
                ctx.fill();
                ctx.strokeStyle = p.col + '55';
                ctx.lineWidth = Math.max(3, Math.round(numBoxH * 0.03));
                roundRect(ctx, boxX, boxTop, boxW, numBoxH, Math.round(numBoxH * 0.22));
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = p.col;
                fitText(ctx, p.num || '—', cx + cw / 2, boxTop + numBoxH * 0.52, boxW - 36, Math.round(numBoxH * 0.7), '800', MONO, 26);

                const nameY = boxTop + numBoxH + gapName + nameH * 0.5;
                ctx.fillStyle = '#0f172a';
                fitText(ctx, String(p.name || shop).toUpperCase(), cx + cw / 2, nameY, cw - 48, Math.round(nameH * 0.68), '800', FONT, 18);

                if (!isTentHalf) {
                    const subY = cy + ch - padBot - subFootH * 0.45;
                    ctx.fillStyle = '#64748b';
                    fitText(ctx, 'Kutoa  •  Kuweka  •  Lipa Hapa', cx + cw / 2, subY, cw - 48, Math.round(subFootH * 0.6), '700', FONT, 14);
                }
            }
        }

        // 4. STEP-BY-STEP CUSTOMER GUIDE STRIP
        if (guideH > 0) {
            const gy = H - footH - guideH - Math.round(pad * 0.22);
            ctx.fillStyle = T.light ? '#0f172a' : 'rgba(255,255,255,0.12)';
            ctx.strokeStyle = T.light ? '#0f172a' : 'rgba(255,255,255,0.24)';
            ctx.lineWidth = 2.5;
            roundRect(ctx, pad, gy, innerW, guideH, 22); ctx.fill(); ctx.stroke();

            const steps = [
                '1. CHAGUA MTANDAO',
                '2. SCAN QR / WEKA NAMBA',
                '3. HAKIKI JINA LA WAKALA',
                '4. KAMILISHA MUAMALA'
            ];
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const sw = innerW / 4;
            steps.forEach((st, idx) => {
                ctx.fillStyle = idx % 2 === 0 ? T.accent : '#ffffff';
                fitText(ctx, st, pad + sw * idx + sw / 2, gy + guideH / 2, sw - 68, Math.round(guideH * 0.225), '800', FONT, 12);
                if (idx < 3) {
                    ctx.fillStyle = 'rgba(255,255,255,0.48)';
                    ctx.font = '800 ' + Math.round(guideH * 0.3) + 'px ' + FONT;
                    ctx.fillText('›', pad + sw * (idx + 1), gy + guideH / 2 - 2);
                }
            });
        }

        // 5. FOOTER SERVICES & WELCOME BAR
        const fy = H - footH;
        ctx.fillStyle = T.light ? '#0f172a' : 'rgba(0,0,0,0.34)';
        ctx.fillRect(0, fy, W, footH);
        ctx.fillStyle = T.accent;
        ctx.fillRect(0, fy, W, Math.max(5, Math.round(footH * 0.04)));

        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = T.light ? '#fbbf24' : T.accent;
        fitText(ctx, svcs.toUpperCase(), W / 2, fy + footH * 0.36, W - pad * 2.2, Math.round(footH * 0.185), '800', FONT, 13);
        ctx.fillStyle = '#ffffff';
        fitText(ctx, (isTentHalf ? ('☎ ' + phone + '  •  ' + loc + '  •  ') : '') + 'Karibu Sana — Huduma ya Haraka, Salama & Uhakika Kila Siku!', W / 2, fy + footH * 0.72, W - pad * 2.2, Math.round(footH * 0.175), '600', FONT, 12);
        ctx.restore();
    }

    let wkBusy = 0;
    async function wkRender(withWm) {
        const cv = $('wk_canvas'); if (!cv) return;
        const tok = ++wkBusy;
        const isLand = WK.layout === 'window';
        const W = isLand ? 3508 : 2480, H = isLand ? 2480 : 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        if (WK.layout === 'tent') {
            const half = Math.floor(H / 2);
            const sub = document.createElement('canvas');
            sub.width = W; sub.height = half;
            await wkDrawBoard(sub.getContext('2d'), 0, 0, W, half, true);
            if (tok !== wkBusy) return;
            ctx.save();
            ctx.translate(W, half);
            ctx.rotate(Math.PI);
            ctx.drawImage(sub, 0, 0);
            ctx.restore();
            ctx.drawImage(sub, 0, half);
            ctx.save();
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.setLineDash([30, 20]);
            ctx.beginPath(); ctx.moveTo(0, half); ctx.lineTo(W, half); ctx.stroke();
            ctx.restore();
            ctx.fillStyle = '#0f172a';
            roundRect(ctx, W / 2 - 260, half - 32, 520, 64, 32); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.font = '800 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('✂ KUNJA HAPA — STANDEE YA MEZANI', W / 2, half);
        } else {
            await wkDrawBoard(ctx, 0, 0, W, H, false);
            if (tok !== wkBusy) return;
        }
        if (withWm && !PAID.wakala) drawWatermark(ctx, W, H);
    }

    function wkBind() {
        wkBuildList();
        const segL = $('wk_layouts');
        if (segL) segL.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            WK.layout = b.dataset.v; setSeg(segL, 'data-v', WK.layout); wkRender(true);
        };
        const segT = $('wk_themes');
        if (segT) segT.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            WK.theme = b.dataset.v; setSeg(segT, 'data-v', WK.theme); wkRender(true);
        };
        const presets = $('wk_presets');
        if (presets) presets.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            const inp = $('wk_tagline');
            if (inp) { inp.value = b.dataset.t || ''; wkRender(true); }
        };
        ['wk_shop', 'wk_tagline', 'wk_phone', 'wk_loc', 'wk_hours', 'wk_svcs'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('wk', () => wkRender(true), 180);
        });
        wkRender(true);
    }

    window.spWKUnlock = () => {
        if (!WK_PROVS.some(p => p.on)) { notice('Chagua angalau mtandao mmoja.', 'error'); return; }
        unlockSvc('wakala', 'Bango la Wakala · ' + (val('wk_shop') || 'Wakala'), () => wkRender(false));
    };
    window.spWKDownload = async fmt => {
        if (!PAID.wakala) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await wkRender(false);
        const isLand = WK.layout === 'window';
        await exportDoc($('wk_canvas'), fmt, 'WAKALA_' + safeName(val('wk_shop')), {
            pngWidth: isLand ? 3508 : 2480,
            pdfWidth: isLand ? 3508 : 2480,
            pdfQuality: 0.98,
            pdfMm: isLand ? [297, 210] : [210, 297]
        });
    };
    window.spWKReset = () => resetPaid('wakala', () => wkRender(true));

    /* =====================================================================
       3. STIKA YA NAULI (nauli) — 300 DPI A4
       ===================================================================== */
    const NL_PROVS = {
        mpesa:    { n: 'M-PESA', bg: '#991b1b', bg2: '#ef4444', ac: '#fde047', tx: '#fff' },
        mixx:     { n: 'MIXX BY YAS', bg: '#075985', bg2: '#0284c7', ac: '#facc15', tx: '#fff' },
        airtel:   { n: 'AIRTEL MONEY', bg: '#881337', bg2: '#e11d48', ac: '#fff', tx: '#fff' },
        halopesa: { n: 'HALOPESA', bg: '#9a3412', bg2: '#f97316', ac: '#fef08a', tx: '#fff' },
        azampesa: { n: 'AZAMPESA', bg: '#083344', bg2: '#0e7490', ac: '#fde047', tx: '#fff' },
        nmb:      { n: 'NMB', bg: '#0c4a6e', bg2: '#0369a1', ac: '#fb923c', tx: '#fff' },
        crdb:     { n: 'CRDB', bg: '#14532d', bg2: '#16a34a', ac: '#fde047', tx: '#fff' },
        nbc:      { n: 'NBC', bg: '#1e3a8a', bg2: '#1d4ed8', ac: '#fb7185', tx: '#fff' },
        selcom:   { n: 'SELCOM', bg: '#134e4a', bg2: '#0f766e', ac: '#fde047', tx: '#fff' }
    };
    const NL_VEHICLES = {
        bodaboda: 'BODABODA',
        bajaji: 'BAJAJI',
        taxi: 'TAXI / BOLT / UBER',
        daladala: 'DALADALA / COASTER'
    };
    const NL = { veh: 'bodaboda', prov: 'mpesa', count: '2', owner: 'dereva' };

    function nlDrawVehicleIcon(ctx, type, cx, cy, r, col) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (type === 'bodaboda') {
            ctx.beginPath(); ctx.arc(-r * 0.52, r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.52, r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.52, r * 0.3); ctx.lineTo(-r * 0.08, -r * 0.16); ctx.lineTo(r * 0.32, -r * 0.16); ctx.lineTo(r * 0.52, r * 0.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.42); ctx.lineTo(r * 0.42, -r * 0.42); ctx.lineTo(r * 0.32, -r * 0.16); ctx.stroke();
        } else if (type === 'bajaji') {
            ctx.beginPath(); ctx.arc(-r * 0.45, r * 0.34, r * 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.48, r * 0.34, r * 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-r * 0.65, r * 0.26); ctx.lineTo(-r * 0.58, -r * 0.36); ctx.lineTo(r * 0.22, -r * 0.36); ctx.lineTo(r * 0.56, r * 0.02); ctx.lineTo(r * 0.62, r * 0.26); ctx.closePath(); ctx.stroke();
        } else if (type === 'taxi') {
            roundRect(ctx, -r * 0.72, -r * 0.05, r * 1.44, r * 0.38, r * 0.1); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.48, -r * 0.05); ctx.lineTo(-r * 0.28, -r * 0.42); ctx.lineTo(r * 0.28, -r * 0.42); ctx.lineTo(r * 0.48, -r * 0.05); ctx.stroke();
            ctx.fillRect(-r * 0.16, -r * 0.56, r * 0.32, r * 0.14);
            ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
        } else {
            roundRect(ctx, -r * 0.72, -r * 0.45, r * 1.44, r * 0.78, r * 0.12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0); ctx.stroke();
            ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    async function nlDrawCard(ctx, x, y, w, h) {
        const P = NL_PROVS[NL.prov] || NL_PROVS.mpesa;
        const isBiz = NL.owner === 'biashara';
        const ownerTag = isBiz ? 'BIASHARA' : 'DEREVA';
        const head = (val('nl_head') || 'LIPA NAULI HAPA').toUpperCase();
        const num = val('nl_num') || '5512345';
        const name = (val('nl_name') || (isBiz ? 'JINA LA BIASHARA' : 'JINA LA DEREVA')).toUpperCase();
        const phone = val('nl_phone') || '';
        const plate = (val('nl_plate') || '').toUpperCase();
        const city = (val('nl_city') || 'TANZANIA').toUpperCase();

        ctx.save();
        ctx.translate(x, y);
        roundRect(ctx, 0, 0, w, h, Math.round(Math.min(w, h) * 0.042));
        ctx.clip();

        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        // Ambient diagonal shine
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.moveTo(w * 0.6, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.6); ctx.closePath(); ctx.fill();

        const topH = h * 0.21;
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        ctx.fillRect(0, 0, w, topH);
        ctx.fillStyle = P.ac;
        ctx.fillRect(0, topH - 6, w, 6);

        const vr = topH * 0.36;
        ctx.fillStyle = P.ac;
        ctx.beginPath(); ctx.arc(vr * 1.45, topH / 2, vr * 0.94, 0, Math.PI * 2); ctx.fill();
        nlDrawVehicleIcon(ctx, NL.veh, vr * 1.45, topH / 2, vr * 0.66, P.bg);

        const nlLogo = await loadLogoImg(NL.prov);
        const nlBadgeH = Math.round(topH * 0.64);
        const nlBadgeW = logoPillWidth(NL.prov, nlBadgeH, Math.round(w * 0.28));
        const nlBadgeX = w - nlBadgeW - Math.round(w * 0.038);
        const nlBadgeY = (topH - nlBadgeH) / 2;
        const titleMaxW = nlLogo ? (nlBadgeX - vr * 2.8 - Math.round(w * 0.025)) : (w - vr * 3.5);

        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        fitText(ctx, head, vr * 2.8, topH * 0.4, titleMaxW, Math.round(topH * 0.36), '800', FONT, 22);
        ctx.fillStyle = P.ac;
        fitText(ctx, P.n + '  •  ' + NL_VEHICLES[NL.veh] + '  •  HARAKA & SALAMA', vr * 2.8, topH * 0.72, titleMaxW, Math.round(topH * 0.19), '800', FONT, 14);
        if (nlLogo) {
            drawLogoPill(ctx, nlLogo, nlBadgeX, nlBadgeY, nlBadgeW, nlBadgeH, Math.round(nlBadgeH * 0.24), Math.round(nlBadgeH * 0.11), '#ffffff', false, NL.prov);
        }

        const footH = Math.round(h * 0.065);
        const wide = w > h * 1.15;
        if (wide) {
            const qrS = Math.round(Math.min(h * 0.56, w * 0.34));
            const qx = w * 0.065, qy = topH + (h - topH - footH - qrS) / 2 - h * 0.015;
            const qrCv = await renderQrCanvas(buildPaymentQr(NL.prov, num, name, city), qrS, '#0f172a', 'Q');
            drawQrFrame(ctx, qrCv, qx, qy, qrS, P.bg, 'SCAN KULIPA NAULI');

            const txX = qx + qrS + w * 0.085;
            const txW = w - txX - w * 0.05;
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(255,255,255,0.86)';
            ctx.font = '800 ' + Math.round(h * 0.038) + 'px ' + FONT;
            ctx.fillText('LIPA NAMBA · ' + P.n, txX, topH + h * 0.13);
            ctx.fillStyle = P.ac;
            fitText(ctx, num, txX, topH + h * 0.27, txW, Math.round(h * 0.145), '800', MONO, 34);

            ctx.fillStyle = '#fff';
            fitText(ctx, ownerTag + ': ' + name, txX, topH + h * 0.42, txW, Math.round(h * 0.062), '800', FONT, 20);

            if (plate) {
                const pw = Math.min(txW, Math.round(h * 0.48)), ph = Math.round(h * 0.115);
                ctx.fillStyle = '#facc15';
                roundRect(ctx, txX, topH + h * 0.495, pw, ph, 14); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
                roundRect(ctx, txX, topH + h * 0.495, pw, ph, 14); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
                fitText(ctx, plate, txX + pw / 2, topH + h * 0.495 + ph / 2, pw - 26, Math.round(ph * 0.56), '800', MONO, 22);
                ctx.textAlign = 'left';
            }
            if (phone) {
                ctx.fillStyle = 'rgba(255,255,255,0.94)';
                ctx.font = '700 ' + Math.round(h * 0.048) + 'px ' + MONO;
                ctx.fillText('☎ ' + phone, txX, h - footH - h * 0.055);
            }
        } else {
            const qrS = Math.round(Math.min(w * 0.56, h * 0.36));
            const qx = (w - qrS) / 2, qy = topH + h * 0.055;
            const qrCv = await renderQrCanvas(buildPaymentQr(NL.prov, num, name, city), qrS, '#0f172a', 'Q');
            drawQrFrame(ctx, qrCv, qx, qy, qrS, P.bg, 'SCAN KULIPA NAULI');

            ctx.textAlign = 'center';
            const bY = qy + qrS + h * 0.115;
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.font = '800 ' + Math.round(h * 0.028) + 'px ' + FONT;
            ctx.fillText('LIPA NAMBA', w / 2, bY);
            ctx.fillStyle = P.ac;
            fitText(ctx, num, w / 2, bY + h * 0.072, w - 70, Math.round(w * 0.13), '800', MONO, 30);
            ctx.fillStyle = '#fff';
            fitText(ctx, ownerTag + ': ' + name, w / 2, bY + h * 0.14, w - 70, Math.round(w * 0.056), '800', FONT, 18);
            if (plate) {
                const pw = Math.min(w * 0.68, 560), ph = Math.round(h * 0.07);
                ctx.fillStyle = '#facc15';
                roundRect(ctx, (w - pw) / 2, bY + h * 0.18, pw, ph, 12); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
                roundRect(ctx, (w - pw) / 2, bY + h * 0.18, pw, ph, 12); ctx.stroke();
                ctx.fillStyle = '#0f172a';
                fitText(ctx, plate, w / 2, bY + h * 0.18 + ph / 2, pw - 26, Math.round(ph * 0.56), '800', MONO, 20);
            }
            if (phone) {
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                ctx.font = '700 ' + Math.round(w * 0.045) + 'px ' + MONO;
                ctx.fillText('☎ ' + phone, w / 2, h - footH - h * 0.04);
            }
        }

        // Trust footer bar
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, h - footH, w, footH);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, 'LIPA KWA USALAMA · HAKIKI JINA KABLA YA KUTUMA · ASANTE KWA SAFARI!', w / 2, h - footH / 2, w - 50, Math.round(footH * 0.34), '700', FONT, 12);
        ctx.restore();
    }

    let nlBusy = 0;
    async function nlRender(withWm) {
        const cv = $('nl_canvas'); if (!cv) return;
        const tok = ++nlBusy;
        const W = 2480, H = 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        const pad = 96, gap = 68;
        if (NL.count === '1') {
            drawCutBox(ctx, pad - 10, pad - 10, W - pad * 2 + 20, H - pad * 2 + 20);
            await nlDrawCard(ctx, pad, pad, W - pad * 2, H - pad * 2);
        } else if (NL.count === '2') {
            const ch = Math.floor((H - pad * 2 - gap) / 2);
            drawCutBox(ctx, pad - 10, pad - 10, W - pad * 2 + 20, ch + 20);
            await nlDrawCard(ctx, pad, pad, W - pad * 2, ch);
            if (tok !== nlBusy) return;
            drawCutBox(ctx, pad - 10, pad + ch + gap - 10, W - pad * 2 + 20, ch + 20);
            await nlDrawCard(ctx, pad, pad + ch + gap, W - pad * 2, ch);
        } else {
            const cw = Math.floor((W - pad * 2 - gap) / 2);
            const ch = Math.floor((H - pad * 2 - gap) / 2);
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 2; c++) {
                    const cx = pad + c * (cw + gap), cy = pad + r * (ch + gap);
                    drawCutBox(ctx, cx - 8, cy - 8, cw + 16, ch + 16);
                    await nlDrawCard(ctx, cx, cy, cw, ch);
                    if (tok !== nlBusy) return;
                }
            }
        }
        if (tok !== nlBusy) return;
        if (withWm && !PAID.nauli) drawWatermark(ctx, W, H);
    }

    function nlSyncOwnerUI() {
        const isBiz = NL.owner === 'biashara';
        const lbl = $('nl_name_lbl');
        const inp = $('nl_name');
        const plbl = $('nl_phone_lbl');
        if (lbl) lbl.textContent = isBiz ? 'Jina la Biashara' : 'Jina la Dereva';
        if (inp) inp.placeholder = isBiz ? 'Mfano: BARAKA TRANSPORT LTD' : 'Mfano: JUMA HASSAN';
        if (plbl) plbl.textContent = isBiz ? 'Simu ya Biashara' : 'Simu ya Dereva';
    }

    function nlBind() {
        const sV = $('nl_vehs');
        if (sV) sV.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.veh = b.dataset.v; setSeg(sV, 'data-v', NL.veh); nlRender(true); };
        const sP = $('nl_provs');
        if (sP) sP.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.prov = b.dataset.v; setSeg(sP, 'data-v', NL.prov); nlRender(true); };
        const sC = $('nl_counts');
        if (sC) sC.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.count = b.dataset.v; setSeg(sC, 'data-v', NL.count); nlRender(true); };
        const sO = $('nl_owners');
        if (sO) sO.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.owner = b.dataset.v; setSeg(sO, 'data-v', NL.owner); nlSyncOwnerUI(); nlRender(true); };
        ['nl_head', 'nl_num', 'nl_name', 'nl_phone', 'nl_plate', 'nl_city'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('nl', () => nlRender(true), 180);
        });
        nlSyncOwnerUI();
        nlRender(true);
    }

    window.spNLUnlock = () => unlockSvc('nauli', 'Stika ya Nauli · ' + (val('nl_num') || NL.veh), () => nlRender(false));
    window.spNLDownload = async fmt => {
        if (!PAID.nauli) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await nlRender(false);
        await exportDoc($('nl_canvas'), fmt, 'STIKA_NAULI_' + safeName(val('nl_plate') || val('nl_num')), { pngWidth: 2480, pdfWidth: 2480, pdfQuality: 0.98 });
    };
    window.spNLReset = () => resetPaid('nauli', () => nlRender(true));

    /* =====================================================================
       4. BANGO LA TOZO (tozo) — 300 DPI A4 Editable Table
       ===================================================================== */
    const TZ_THEMES = {
        all:      { t: 'MITANDAO YOTE (M-Pesa / Mixx / Airtel / Halo / Azam)', h1: '#0f172a', h2: '#0f766e', stripe: '#f0fdfa', ac: '#0f766e', gold: '#fbbf24' },
        mpesa:    { t: 'M-PESA', h1: '#7f1d1d', h2: '#dc2626', stripe: '#fef2f2', ac: '#dc2626', gold: '#fde047' },
        mixx:     { t: 'MIXX BY YAS', h1: '#0c4a6e', h2: '#0284c7', stripe: '#f0f9ff', ac: '#0284c7', gold: '#facc15' },
        airtel:   { t: 'AIRTEL MONEY', h1: '#881337', h2: '#e11d48', stripe: '#fff1f2', ac: '#e11d48', gold: '#fde047' },
        halopesa: { t: 'HALOPESA', h1: '#9a3412', h2: '#ea580c', stripe: '#fff7ed', ac: '#ea580c', gold: '#fef08a' },
        azampesa: { t: 'AZAMPESA', h1: '#083344', h2: '#0e7490', stripe: '#ecfeff', ac: '#0e7490', gold: '#fde047' },
        crdb:     { t: 'CRDB WAKALA', h1: '#14532d', h2: '#15803d', stripe: '#f0fdf4', ac: '#15803d', gold: '#fde047' },
        nmb:      { t: 'NMB WAKALA', h1: '#0c4a6e', h2: '#0369a1', stripe: '#f0f9ff', ac: '#0369a1', gold: '#fb923c' },
        nbc:      { t: 'NBC WAKALA', h1: '#1e3a8a', h2: '#1d4ed8', stripe: '#eff6ff', ac: '#1d4ed8', gold: '#fb7185' },
        selcom:   { t: 'SELCOM', h1: '#134e4a', h2: '#0f766e', stripe: '#f0fdfa', ac: '#0f766e', gold: '#fde047' }
    };
    const TZ_STARTER = [
        ['1,000', '1,999', '350', '50'],
        ['2,000', '2,999', '500', '60'],
        ['3,000', '4,999', '700', '100'],
        ['5,000', '9,999', '1,100', '150'],
        ['10,000', '19,999', '1,700', '250'],
        ['20,000', '29,999', '2,300', '350'],
        ['30,000', '49,999', '2,800', '450'],
        ['50,000', '99,999', '3,500', '600'],
        ['100,000', '199,999', '4,500', '900'],
        ['200,000', '299,999', '5,600', '1,200'],
        ['300,000', '499,999', '6,800', '1,600'],
        ['500,000', '999,999', '8,500', '2,200'],
        ['1,000,000', '3,000,000', '10,000', '3,000']
    ];
    const TZ = { prov: 'all', orient: 'portrait', rows: TZ_STARTER.map(r => r.slice()) };

    function tzBuildTable() {
        const tb = $('tz_tbody'); if (!tb) return;
        tb.innerHTML = '';
        TZ.rows.forEach((r, i) => {
            const tr = document.createElement('tr');
            for (let c = 0; c < 4; c++) {
                const td = document.createElement('td');
                const inp = document.createElement('input');
                inp.value = r[c];
                inp.oninput = () => { TZ.rows[i][c] = inp.value; debounce('tz', () => tzRender(true), 150); };
                td.appendChild(inp); tr.appendChild(td);
            }
            const tdd = document.createElement('td');
            const del = document.createElement('button');
            del.type = 'button'; del.className = 'tz-del'; del.textContent = '×';
            del.onclick = () => { TZ.rows.splice(i, 1); tzBuildTable(); tzRender(true); };
            tdd.appendChild(del); tr.appendChild(tdd);
            tb.appendChild(tr);
        });
    }

    let tzBusy = 0;
    async function tzRender(withWm) {
        const cv = $('tz_canvas'); if (!cv) return;
        const tok = ++tzBusy;
        const isLand = TZ.orient === 'landscape';
        const provKeys = TZ.prov === 'all' ? ['mpesa', 'mixx', 'airtel', 'halopesa', 'azampesa'] : [TZ.prov];
        const loadedPairs = (await Promise.all(provKeys.map(async k => ({ k, im: await loadLogoImg(k) })))).filter(x => x.im);
        if (tok !== tzBusy) return;

        const W = isLand ? 3508 : 2480, H = isLand ? 2480 : 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        const T = TZ_THEMES[TZ.prov] || TZ_THEMES.all;

        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        const pad = 100;

        // Top hero header banner
        const hasLogos = loadedPairs.length > 0;
        const hH = hasLogos ? (isLand ? 420 : 500) : (isLand ? 360 : 420);
        const g = ctx.createLinearGradient(0, 0, W, hH);
        g.addColorStop(0, T.h1); g.addColorStop(1, T.h2);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, hH);

        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.moveTo(W * 0.65, 0); ctx.lineTo(W, 0); ctx.lineTo(W, hH); ctx.lineTo(W * 0.8, hH); ctx.closePath(); ctx.fill();

        ctx.fillStyle = T.gold;
        ctx.fillRect(0, hH - 12, W, 12);

        const pillW = Math.min(W - pad * 2, isLand ? 1480 : 1540), pillH = isLand ? 50 : 54;
        const pillY = isLand ? 34 : 46;
        ctx.fillStyle = T.gold;
        roundRect(ctx, (W - pillW) / 2, pillY, pillW, pillH, pillH / 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, 'ORODHA RASMI YA VIWANGO VYA TOZO  •  ' + T.t, W / 2, pillY + pillH / 2, pillW - 44, isLand ? 24 : 26, '800', FONT, 17);

        let logoBottom = pillY + pillH;
        if (hasLogos) {
            const lpH = isLand ? 78 : 88;
            const lpGap = isLand ? 24 : 26;
            const maxSingleW = loadedPairs.length > 1 ? (isLand ? 280 : 280) : (isLand ? 340 : 360);
            const widths = loadedPairs.map(x => logoPillWidth(x.k, lpH, maxSingleW));
            const rowW = widths.reduce((a, b) => a + b, 0) + (loadedPairs.length - 1) * lpGap;
            let curX = (W - rowW) / 2;
            const lpY = pillY + pillH + (isLand ? 22 : 26);
            loadedPairs.forEach((x, idx) => {
                const pw = widths[idx];
                drawLogoPill(ctx, x.im, curX, lpY, pw, lpH, Math.round(lpH * 0.24), Math.round(lpH * 0.12), '#ffffff', false, x.k);
                curX += pw + lpGap;
            });
            logoBottom = lpY + lpH;
        }

        const shop = (val('tz_shop') || 'WAKALA WAKO').toUpperCase();
        ctx.fillStyle = '#fff';
        const shopY = hasLogos ? (logoBottom + (isLand ? 76 : 92)) : (isLand ? 196 : 232);
        fitText(ctx, shop, W / 2, shopY, W - pad * 2, isLand ? 92 : 104, '800', FONT, 44);

        const meta = [val('tz_loc') ? '📍 ' + val('tz_loc') : '', val('tz_phone') ? '☎ ' + val('tz_phone') : '', val('tz_date') ? 'Imesasishwa: ' + val('tz_date') : ''].filter(Boolean).join('   •   ');
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const metaY = hasLogos ? (shopY + (isLand ? 82 : 96)) : (isLand ? 292 : 340);
        fitText(ctx, meta || 'HUDUMA YA HARAKA, SALAMA & YA UHAKIKA', W / 2, metaY, W - pad * 2, isLand ? 34 : 36, '700', FONT, 20);

        // Table
        const tTop = hH + 68;
        const footH = 160;
        const tH = H - tTop - footH - 54;
        const tW = W - pad * 2;
        const colW = [tW * 0.27, tW * 0.27, tW * 0.23, tW * 0.23];
        const colX = [pad, pad + colW[0], pad + colW[0] + colW[1], pad + colW[0] + colW[1] + colW[2]];
        const rowCount = Math.max(1, TZ.rows.length);
        const headRowH = 104;
        const rowH = Math.min(176, Math.max(68, Math.floor((tH - headRowH) / rowCount)));

        ctx.fillStyle = T.ac;
        roundRect(ctx, pad, tTop, tW, headRowH, 20); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 ' + (isLand ? 36 : 38) + 'px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ['KUTOKA (TZS)', 'HADI (TZS)', 'KUTOA (TZS)', 'KUTUMA (TZS)'].forEach((h, i) => {
            ctx.fillText(h, colX[i] + colW[i] / 2, tTop + headRowH / 2);
        });

        const fSz = Math.min(52, Math.max(30, Math.round(rowH * 0.42)));
        TZ.rows.forEach((r, i) => {
            const ry = tTop + headRowH + i * rowH;
            ctx.fillStyle = i % 2 === 1 ? T.stripe : '#ffffff';
            ctx.fillRect(pad, ry, tW, rowH);
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(pad, ry + rowH); ctx.lineTo(pad + tW, ry + rowH); ctx.stroke();

            // subtle vertical column lines
            for (let c = 1; c < 4; c++) {
                ctx.beginPath(); ctx.moveTo(colX[c], ry); ctx.lineTo(colX[c], ry + rowH); ctx.stroke();
            }

            ctx.font = '700 ' + fSz + 'px ' + MONO;
            for (let c = 0; c < 4; c++) {
                ctx.fillStyle = c === 2 ? T.h1 : '#0f172a';
                ctx.fillText(String(r[c] || '—'), colX[c] + colW[c] / 2, ry + rowH / 2);
            }
        });

        ctx.strokeStyle = T.ac; ctx.lineWidth = 5;
        roundRect(ctx, pad, tTop, tW, headRowH + rowCount * rowH, 20); ctx.stroke();

        // Footer trust bar
        const note = val('tz_note') || 'Tozo zinaweza kubadilika kulingana na mtoa huduma. Tafadhali hakiki kabla ya muamala.';
        ctx.fillStyle = '#f8fafc';
        roundRect(ctx, pad, H - footH, tW, 112, 20); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
        roundRect(ctx, pad, H - footH, tW, 112, 20); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
        fitText(ctx, note, W / 2, H - footH + 42, tW - 60, 32, '700', FONT, 18);
        ctx.fillStyle = T.ac;
        ctx.font = '800 24px ' + FONT;
        ctx.fillText('KARIBU SANA  •  MUAMALA WAKO NI SALAMA HAPA', W / 2, H - footH + 82);

        if (withWm && !PAID.tozo) drawWatermark(ctx, W, H);
    }

    function tzBind() {
        tzBuildTable();
        const sP = $('tz_provs');
        if (sP) sP.onclick = e => { const b = e.target.closest('button'); if (!b) return; TZ.prov = b.dataset.v; setSeg(sP, 'data-v', TZ.prov); tzRender(true); };
        const sO = $('tz_orient');
        if (sO) sO.onclick = e => { const b = e.target.closest('button'); if (!b) return; TZ.orient = b.dataset.v; setSeg(sO, 'data-v', TZ.orient); tzRender(true); };
        ['tz_shop', 'tz_phone', 'tz_loc', 'tz_date', 'tz_note'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('tz', () => tzRender(true), 160);
        });
        const dEl = $('tz_date'); if (dEl && !dEl.value) dEl.value = new Date().toISOString().slice(0, 10);
        tzRender(true);
    }

    window.spTZAddRow = () => { TZ.rows.push(['', '', '', '']); tzBuildTable(); tzRender(true); };
    window.spTZResetRows = () => { TZ.rows = TZ_STARTER.map(r => r.slice()); tzBuildTable(); tzRender(true); };
    window.spTZUnlock = () => unlockSvc('tozo', 'Bango la Tozo · ' + (val('tz_shop') || TZ.prov), () => tzRender(false));
    window.spTZDownload = async fmt => {
        if (!PAID.tozo) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await tzRender(false);
        const isLand = TZ.orient === 'landscape';
        await exportDoc($('tz_canvas'), fmt, 'TOZO_' + safeName(val('tz_shop')), {
            pngWidth: isLand ? 3508 : 2480,
            pdfWidth: isLand ? 3508 : 2480,
            pdfQuality: 0.98,
            pdfMm: isLand ? [297, 210] : [210, 297]
        });
    };
    window.spTZReset = () => resetPaid('tozo', () => tzRender(true));

    /* =====================================================================
       5. PASSPORT SIZE (passport) — Suits + AI/Fast BG Remove + TZ Portals + 300 DPI Sheet
       ===================================================================== */
    const PP_PORTALS = {
        tz_passport: { n: 'Passport TZ', w: 413, h: 531, kb: 100 },
        ajira: { n: 'Ajira Portal', w: 300, h: 300, kb: 50 },
        heslb: { n: 'HESLB', w: 300, h: 360, kb: 80 },
        tcu: { n: 'TCU', w: 240, h: 300, kb: 60 },
        nactvet: { n: 'NACTVET', w: 300, h: 300, kb: 100 },
        evisa: { n: 'e-Visa TZ', w: 350, h: 450, kb: 200 }
    };
    const PP_SHEETS = {
        '4x6_4': { n: '4×6" (Picha 4)', mm: [152.4, 101.6], cols: 2, rows: 2, pw: 1800, ph: 1200 },
        '4x6_6': { n: '4×6" (Picha 6)', mm: [152.4, 101.6], cols: 3, rows: 2, pw: 1800, ph: 1200 },
        'a4_8':  { n: 'A4 (Picha 8)', mm: [210, 297], cols: 2, rows: 4, pw: 2480, ph: 3508 },
        'a4_16': { n: 'A4 (Picha 16)', mm: [210, 297], cols: 4, rows: 4, pw: 2480, ph: 3508 }
    };
    const PP = {
        rawImg: null, cutout: null, bgColor: '#1D63DC', suit: 'none',
        portal: 'tz_passport', sheet: '4x6_6', view: 'single'
    };

    function ppFastMatte(im, tol) {
        const W = Math.min(1100, im.naturalWidth || im.width);
        const sc = W / (im.naturalWidth || im.width);
        const H = Math.max(1, Math.round((im.naturalHeight || im.height) * sc));
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = enableHD(c.getContext('2d')); x.drawImage(im, 0, 0, W, H);
        const img = x.getImageData(0, 0, W, H), d = img.data;

        let sr = 0, sg = 0, sb = 0, sn = 0;
        const samplePx = (px, py) => {
            const i = (py * W + px) * 4;
            sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; sn++;
        };
        for (let px = 0; px < W; px += Math.max(1, Math.floor(W / 30))) { samplePx(px, 2); samplePx(px, 6); }
        for (let py = 0; py < Math.floor(H * 0.55); py += Math.max(1, Math.floor(H / 25))) { samplePx(2, py); samplePx(W - 3, py); }
        const br = sr / sn, bg = sg / sn, bb = sb / sn;

        const dist = (px, py) => {
            const i = (py * W + px) * 4;
            const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
            return Math.sqrt(dr * dr + dg * dg + db * db);
        };
        const thr = tol * 2.15;
        const vis = new Uint8Array(W * H);
        const q = [];
        for (let px = 0; px < W; px++) { q.push(px); vis[px] = 1; }
        for (let py = 1; py < Math.floor(H * 0.92); py++) {
            const l = py * W, r = py * W + W - 1;
            q.push(l, r); vis[l] = 1; vis[r] = 1;
        }
        let head = 0;
        while (head < q.length) {
            const idx = q[head++];
            const px = idx % W, py = (idx - px) / W;
            const dd = dist(px, py);
            if (dd > thr) continue;
            const a = dd > thr * 0.72 ? Math.round(((dd - thr * 0.72) / (thr * 0.28)) * 255) : 0;
            d[idx * 4 + 3] = Math.min(d[idx * 4 + 3], a);
            const nbs = [];
            if (px > 0) nbs.push(idx - 1);
            if (px < W - 1) nbs.push(idx + 1);
            if (py > 0) nbs.push(idx - W);
            if (py < H - 1) nbs.push(idx + W);
            for (const nb of nbs) {
                if (!vis[nb]) { vis[nb] = 1; q.push(nb); }
            }
        }
        x.putImageData(img, 0, 0);
        return c;
    }

    /* ==================== SHARED AI AUTO-BG REMOVAL (Reuses cached U²-Net-P from /nida/ai-matte.js) ==================== */
    let aiMatteModP = null;
    function loadAiMatteMod() {
        if (!aiMatteModP) {
            aiMatteModP = import('/nida/ai-matte.js?v=2').catch(err => {
                aiMatteModP = null;
                throw err;
            });
        }
        return aiMatteModP;
    }
    function warmAiMatte() {
        loadAiMatteMod().then(m => { if (m && typeof m.warm === 'function') m.warm(); }).catch(() => {});
    }

    function hasTransparentBorder(d, W, H) {
        let tr = 0, tb = 0;
        for (let x = 0; x < W; x += 3) {
            tb += 2;
            if (d[x * 4 + 3] < 200) tr++;
            if (d[((H - 1) * W + x) * 4 + 3] < 200) tr++;
        }
        for (let y = 0; y < H; y += 3) {
            tb += 2;
            if (d[(y * W) * 4 + 3] < 200) tr++;
            if (d[(y * W + W - 1) * 4 + 3] < 200) tr++;
        }
        return tr / Math.max(1, tb) >= 0.12;
    }

    /* Edge de-fringing / color decontamination modeled on NIDA Studio for clean hair & shoulder edges */
    function defringeCutout(d, mask, W, H) {
        const smoothstep = (e0, e1, v) => {
            const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
            return t * t * (3 - 2 * t);
        };
        let bR = 0, bG = 0, bB = 0, bN = 0;
        for (let i = 0; i < W * H; i++) {
            if (mask[i] < 0.08) {
                const p = i * 4;
                bR += d[p]; bG += d[p + 1]; bB += d[p + 2]; bN++;
            }
        }
        if (bN > 0) { bR /= bN; bG /= bN; bB /= bN; }
        const sm = new Float32Array(mask);
        for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
                const i = y * W + x, a = mask[i];
                if (a > 0.04 && a < 0.96) {
                    sm[i] = mask[i - W - 1] * 0.075 + mask[i - W] * 0.125 + mask[i - W + 1] * 0.075 +
                            mask[i - 1] * 0.125 + a * 0.2 + mask[i + 1] * 0.125 +
                            mask[i + W - 1] * 0.075 + mask[i + W] * 0.125 + mask[i + W + 1] * 0.075;
                }
            }
        }
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const i = y * W + x, u = sm[i], p = i * 4;
                if (u < 0.08) {
                    d[p + 3] = 0;
                } else {
                    if (u < 0.9 && bN > 0) {
                        let lr = 0, lg = 0, lb = 0, ln = 0;
                        const y0 = Math.max(0, y - 4), y1 = Math.min(H - 1, y + 4);
                        const x0 = Math.max(0, x - 4), x1 = Math.min(W - 1, x + 4);
                        for (let yy = y0; yy <= y1; yy += 2) {
                            for (let xx = x0; xx <= x1; xx += 2) {
                                const ni = yy * W + xx;
                                if (sm[ni] < 0.08) {
                                    const np = ni * 4;
                                    lr += d[np]; lg += d[np + 1]; lb += d[np + 2]; ln++;
                                }
                            }
                        }
                        const br = ln ? lr / ln : bR, bg = ln ? lg / ln : bG, bb = ln ? lb / ln : bB;
                        const dn = Math.max(0.3, u);
                        const nr = (d[p] - br * (1 - dn)) / dn;
                        const ng = (d[p + 1] - bg * (1 - dn)) / dn;
                        const nb = (d[p + 2] - bb * (1 - dn)) / dn;
                        const mix = smoothstep(0.2, 0.85, u);
                        d[p] = Math.max(0, Math.min(255, d[p] * mix + nr * (1 - mix)));
                        d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * mix + ng * (1 - mix)));
                        d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * mix + nb * (1 - mix)));
                    }
                    d[p + 3] = Math.round(Math.max(0, Math.min(1, u)) * 255);
                }
            }
        }
    }

    async function runAutoAiCutout(im) {
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        const maxSide = 900;
        const sc = Math.min(1, maxSide / Math.max(iw, ih));
        const W = Math.max(1, Math.round(iw * sc));
        const H = Math.max(1, Math.round(ih * sc));
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        enableHD(ctx);
        ctx.drawImage(im, 0, 0, W, H);
        const img = ctx.getImageData(0, 0, W, H);
        if (hasTransparentBorder(img.data, W, H)) {
            return { canvas: cv, method: 'alpha' };
        }
        try {
            const mod = await loadAiMatteMod();
            const mask = await mod.matte(cv, 0);
            if (!mask) throw new Error('empty mask');
            defringeCutout(img.data, mask, W, H);
            ctx.putImageData(img, 0, 0);
            return { canvas: cv, method: 'ai' };
        } catch (err) {
            return { canvas: ppFastMatte(im, 32), method: 'fallback' };
        }
    }

    function setAiStatusBar(elId, txt, cls, undoLabel, onUndo) {
        const el = $(elId); if (!el) return;
        el.innerHTML = '';
        el.className = 'sp-ai-status' + (cls ? ' ' + cls : '');
        if (!txt) return;
        const sp = document.createElement('span');
        sp.textContent = txt;
        el.appendChild(sp);
        if (undoLabel && typeof onUndo === 'function') {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'sp-ai-undo';
            b.textContent = undoLabel;
            b.onclick = onUndo;
            el.appendChild(b);
        }
    }

    function ppDrawSuit(ctx, suit, W, H, sy, ss) {
        if (!suit || suit === 'none') return;
        ctx.save();
        const cx = W / 2;
        const topY = H * (0.64 + sy);
        const sc = 1 + ss;
        ctx.translate(cx, topY);
        ctx.scale(sc, sc);
        const sw = W * 0.56, sh = H * 0.48;

        const isWomen = suit === 'women_black';
        const jacket = suit === 'men_navy' ? '#172554' : '#111827';
        const lapel = suit === 'men_navy' ? '#1e3a8a' : '#1f2937';
        const tie = suit === 'men_navy' ? '#1d4ed8' : '#b91c1c';

        ctx.fillStyle = jacket;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.3, 0);
        ctx.quadraticCurveTo(-sw * 0.85, sh * 0.08, -sw * 1.05, sh * 0.46);
        ctx.lineTo(-sw * 1.15, sh * 1.35);
        ctx.lineTo(sw * 1.15, sh * 1.35);
        ctx.lineTo(sw * 1.05, sh * 0.46);
        ctx.quadraticCurveTo(sw * 0.85, sh * 0.08, sw * 0.3, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-sw * 0.24, -sh * 0.02);
        ctx.lineTo(sw * 0.24, -sh * 0.02);
        ctx.lineTo(0, isWomen ? sh * 0.58 : sh * 0.68);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = Math.max(2, W * 0.004);
        ctx.beginPath();
        ctx.moveTo(-sw * 0.22, 0); ctx.lineTo(-sw * 0.04, sh * 0.22); ctx.lineTo(0, sh * 0.14);
        ctx.moveTo(sw * 0.22, 0); ctx.lineTo(sw * 0.04, sh * 0.22); ctx.lineTo(0, sh * 0.14);
        ctx.stroke();

        if (!isWomen) {
            ctx.fillStyle = tie;
            ctx.beginPath();
            ctx.moveTo(-sw * 0.06, sh * 0.14); ctx.lineTo(sw * 0.06, sh * 0.14);
            ctx.lineTo(sw * 0.04, sh * 0.25); ctx.lineTo(-sw * 0.04, sh * 0.25);
            ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-sw * 0.04, sh * 0.25); ctx.lineTo(sw * 0.04, sh * 0.25);
            ctx.lineTo(sw * 0.085, sh * 0.72); ctx.lineTo(0, sh * 0.85); ctx.lineTo(-sw * 0.085, sh * 0.72);
            ctx.closePath(); ctx.fill();
        }

        ctx.fillStyle = lapel;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.25, -sh * 0.02); ctx.lineTo(-sw * 0.42, sh * 0.24); ctx.lineTo(-sw * 0.3, sh * 0.34); ctx.lineTo(0, isWomen ? sh * 0.62 : sh * 0.74);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sw * 0.25, -sh * 0.02); ctx.lineTo(sw * 0.42, sh * 0.24); ctx.lineTo(sw * 0.3, sh * 0.34); ctx.lineTo(0, isWomen ? sh * 0.62 : sh * 0.74);
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    function ppRenderSingle(W, H) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = PP.bgColor; ctx.fillRect(0, 0, W, H);
        const src = PP.cutout || PP.rawImg;
        if (src) {
            const zoom = Number(val('pp_zoom', 100)) / 100;
            const ox = Number(val('pp_ox', 0)) / 100;
            const oy = Number(val('pp_oy', 0)) / 100;
            const br = Number(val('pp_br', 100));
            const ct = Number(val('pp_ct', 100));
            ctx.save();
            ctx.filter = 'brightness(' + br + '%) contrast(' + ct + '%)';
            drawCoverImg(ctx, src, 0, 0, W, H, zoom, ox, oy);
            ctx.restore();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath(); ctx.arc(W / 2, H * 0.37, W * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(W / 2, H * 0.86, W * 0.36, H * 0.28, 0, Math.PI, Math.PI * 2); ctx.fill();
            ctx.fillStyle = PP.bgColor === '#FFFFFF' ? '#475569' : '#fff';
            ctx.font = '700 ' + Math.round(W * 0.068) + 'px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('Pakia Picha', W / 2, H * 0.92);
        }
        ppDrawSuit(ctx, PP.suit, W, H, Number(val('pp_sy', 0)) / 100, Number(val('pp_ss', 0)) / 100);
        return c;
    }

    function ppRender(withWm) {
        const cv = $('pp_canvas'); if (!cv) return;
        const P = PP_PORTALS[PP.portal] || PP_PORTALS.tz_passport;
        if (PP.view === 'sheet') {
            const S = PP_SHEETS[PP.sheet] || PP_SHEETS['4x6_6'];
            cv.width = S.pw; cv.height = S.ph;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S.pw, S.ph);
            const pad = Math.round(S.pw * 0.025), gap = Math.round(S.pw * 0.018);
            const cellW = (S.pw - pad * 2 - gap * (S.cols - 1)) / S.cols;
            const cellH = (S.ph - pad * 2 - gap * (S.rows - 1)) / S.rows;
            const ratio = P.w / P.h;
            let dw = cellW, dh = dw / ratio;
            if (dh > cellH) { dh = cellH; dw = dh * ratio; }
            const single = ppRenderSingle(Math.max(820, P.w * 3), Math.max(820, P.h * 3));
            for (let r = 0; r < S.rows; r++) {
                for (let c = 0; c < S.cols; c++) {
                    const x = pad + c * (cellW + gap) + (cellW - dw) / 2;
                    const y = pad + r * (cellH + gap) + (cellH - dh) / 2;
                    ctx.drawImage(single, x, y, dw, dh);
                    drawCutBox(ctx, x, y, dw, dh, '#94a3b8');
                }
            }
            if ($('pp_meta')) $('pp_meta').textContent = S.n + ' · 300 DPI · ' + P.n + ' (' + P.w + '×' + P.h + 'px)';
            if (withWm && !PAID.passport) drawWatermark(ctx, S.pw, S.ph);
        } else {
            const single = ppRenderSingle(P.w * 3, P.h * 3);
            cv.width = single.width; cv.height = single.height;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.drawImage(single, 0, 0);
            if ($('pp_meta')) $('pp_meta').textContent = P.n + ' · ' + P.w + '×' + P.h + 'px · Max ' + P.kb + ' KB JPEG';
            if (withWm && !PAID.passport) drawWatermark(ctx, cv.width, cv.height);
        }
    }

    async function ppExportPortalJpeg() {
        const P = PP_PORTALS[PP.portal] || PP_PORTALS.tz_passport;
        const single = ppRenderSingle(P.w, P.h);
        const maxBytes = P.kb * 1024;
        let lo = 0.25, hi = 0.96, best = null;
        for (let step = 0; step < 8; step++) {
            const mid = (lo + hi) / 2;
            const blob = await new Promise(r => single.toBlob(r, 'image/jpeg', mid));
            if (!blob) break;
            if (blob.size <= maxBytes) { best = blob; lo = mid; }
            else hi = mid;
        }
        if (!best) best = await new Promise(r => single.toBlob(r, 'image/jpeg', 0.25));
        await saveCustomBlob(best, 'PASSPORT_' + PP.portal.toUpperCase() + '_' + P.w + 'x' + P.h + '.jpg');
    }

    let ppBgTok = 0;
    function ppSetAiStatus(txt, cls, undoLabel, onUndo) {
        setAiStatusBar('pp_ai_status', txt, cls, undoLabel, onUndo);
    }

    async function ppRunAutoBg(im) {
        const tok = ++ppBgTok;
        ppSetAiStatus('AI inaondoa background...', 'loading');
        const res = await runAutoAiCutout(im);
        if (tok !== ppBgTok) return;
        PP.cutout = res.canvas;
        if (res.method === 'ai') {
            ppSetAiStatus('✓ Background imeondolewa kwa AI', 'ok', 'Rudisha asili', () => window.spPPRestoreBg());
        } else if (res.method === 'alpha') {
            ppSetAiStatus('✓ Picha haina background tayari', 'ok');
        } else {
            ppSetAiStatus('✓ Background imeondolewa (hali ya haraka)', 'err', 'Rudisha asili', () => window.spPPRestoreBg());
        }
        ppRender(true);
    }

    function ppBind() {
        const upLabel = $('pp_up');
        if (upLabel) upLabel.addEventListener('pointerdown', warmAiMatte, { once: true });
        const up = $('pp_file');
        if (up) up.onchange = async e => {
            const f = e.target.files && e.target.files[0]; if (!f) return;
            try {
                PP.rawImg = await loadFileImg(f);
                PP.cutout = null;
                $('pp_up').classList.add('has-img'); $('pp_up_lbl').textContent = '✓ ' + f.name;
                ppRender(true);
                ppRunAutoBg(PP.rawImg);
            } catch (err) { notice(err.message, 'error'); }
        };
        const sw = $('pp_swatches');
        if (sw) sw.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            PP.bgColor = b.dataset.c; setSeg(sw, 'data-c', PP.bgColor); ppRender(true);
        };
        const sSuit = $('pp_suits');
        if (sSuit) sSuit.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            PP.suit = b.dataset.v || 'none'; setSeg(sSuit, 'data-v', PP.suit);
            const box = $('pp_suit_adj'); if (box) box.style.display = PP.suit === 'none' ? 'none' : '';
            ppRender(true);
        };
        ['pp_zoom', 'pp_ox', 'pp_oy', 'pp_br', 'pp_ct', 'pp_sy', 'pp_ss'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => {
                const vEl = $(id + '_v');
                if (vEl) vEl.textContent = el.value + (['pp_zoom', 'pp_br', 'pp_ct'].includes(id) ? '%' : '');
                debounce('pp', () => ppRender(true), 60);
            };
        });
        const sPort = $('pp_portals');
        if (sPort) sPort.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.portal = b.dataset.v; setSeg(sPort, 'data-v', PP.portal); ppRender(true); };
        const sSh = $('pp_sheets');
        if (sSh) sSh.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.sheet = b.dataset.v; PP.view = 'sheet'; setSeg(sSh, 'data-v', PP.sheet); if ($('pp_views')) setSeg($('pp_views'), 'data-v', 'sheet'); ppRender(true); };
        const sVw = $('pp_views');
        if (sVw) sVw.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.view = b.dataset.v; setSeg(sVw, 'data-v', PP.view); ppRender(true); };
        ppRender(true);
    }

    window.spPPResetAdj = () => {
        const defaults = { pp_zoom: 100, pp_ox: 0, pp_oy: 0, pp_br: 100, pp_ct: 100, pp_sy: 0, pp_ss: 0 };
        Object.keys(defaults).forEach(id => {
            const el = $(id); if (el) el.value = String(defaults[id]);
            const vEl = $(id + '_v');
            if (vEl) vEl.textContent = defaults[id] + (['pp_zoom', 'pp_br', 'pp_ct'].includes(id) ? '%' : '');
        });
        ppRender(true);
    };

    window.spPPFastBg = () => {
        if (!PP.rawImg) { notice('Pakia picha ya uso kwanza.', 'error'); return; }
        PP.cutout = ppFastMatte(PP.rawImg, 32);
        ppSetAiStatus('✓ Background imeondolewa (haraka)', 'ok', 'Rudisha asili', () => window.spPPRestoreBg());
        ppRender(true);
    };
    window.spPPAiBg = async () => {
        if (!PP.rawImg) { notice('Pakia picha ya uso kwanza.', 'error'); return; }
        await ppRunAutoBg(PP.rawImg);
    };
    window.spPPRestoreBg = () => {
        ppBgTok++;
        PP.cutout = null;
        ppSetAiStatus('Picha ya asili imerudishwa', '', 'Ondoa BG kwa AI', () => window.spPPAiBg());
        ppRender(true);
    };
    window.spPPUnlock = () => {
        if (!PP.rawImg) { notice('Pakia picha ya passport kwanza.', 'error'); return; }
        unlockSvc('passport', 'Passport Size · ' + PP_PORTALS[PP.portal].n, () => ppRender(false));
    };
    window.spPPDownloadPortal = async () => {
        if (!PAID.passport) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ppExportPortalJpeg();
    };
    window.spPPDownloadSheet = async fmt => {
        if (!PAID.passport) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const old = PP.view; PP.view = 'sheet'; ppRender(false);
        const S = PP_SHEETS[PP.sheet] || PP_SHEETS['4x6_6'];
        await exportDoc($('pp_canvas'), fmt, 'PASSPORT_SHEET_' + PP.sheet.toUpperCase(), { pngWidth: S.pw, pdfWidth: S.pw, pdfQuality: 0.98, pdfMm: S.mm });
        PP.view = old; ppRender(false);
    };
    window.spPPReset = () => {
        ppBgTok++;
        PP.rawImg = null; PP.cutout = null;
        if ($('pp_up')) { $('pp_up').classList.remove('has-img'); $('pp_up_lbl').textContent = 'Pakia Picha ya Uso'; }
        if ($('pp_file')) $('pp_file').value = '';
        ppSetAiStatus('');
        resetPaid('passport', () => ppRender(true));
    };

    /* =====================================================================
       6. SAHIHI & MUHURI (sigstamp) — 2000px Ultra-Sharp Transparent PNG
       ===================================================================== */
    const SS = { img: null, rot: 0, ink: 'stamp_blue', trim: true };
    const SS_INKS = {
        orig: null,
        black: [15, 23, 42],
        pen_blue: [29, 78, 216],
        stamp_blue: [30, 58, 138],
        red: [185, 28, 28],
        green: [4, 120, 87]
    };

    function ssProcess(transparent) {
        if (!SS.img) return null;
        const iw = SS.img.naturalWidth || SS.img.width, ih = SS.img.naturalHeight || SS.img.height;
        const swap = (SS.rot % 180) !== 0;
        const rw = swap ? ih : iw, rh = swap ? iw : ih;
        const sc = Math.min(1, 2000 / Math.max(rw, rh));
        const W = Math.max(1, Math.round(rw * sc)), H = Math.max(1, Math.round(rh * sc));
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(SS.rot * Math.PI / 180);
        ctx.drawImage(SS.img, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc); ctx.restore();

        const img = ctx.getImageData(0, 0, W, H), d = img.data;
        const thr = Number(val('ss_thr', 42));
        const strength = Number(val('ss_str', 140)) / 100;

        const gw = 16, gh = 16;
        const bgLum = new Float32Array(gw * gh);
        for (let gy = 0; gy < gh; gy++) {
            for (let gx = 0; gx < gw; gx++) {
                const x0 = Math.floor(gx * W / gw), x1 = Math.floor((gx + 1) * W / gw);
                const y0 = Math.floor(gy * H / gh), y1 = Math.floor((gy + 1) * H / gh);
                let mx = 128;
                const hist = [];
                for (let py = y0; py < y1; py += 4) {
                    for (let px = x0; px < x1; px += 4) {
                        const i = (py * W + px) * 4;
                        hist.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
                    }
                }
                if (hist.length) { hist.sort((a, b) => a - b); mx = hist[Math.floor(hist.length * 0.85)]; }
                bgLum[gy * gw + gx] = mx;
            }
        }

        const inkRGB = SS_INKS[SS.ink];
        let minX = W, minY = H, maxX = 0, maxY = 0, found = false;

        for (let py = 0; py < H; py++) {
            const gy = Math.min(gh - 1, Math.floor(py * gh / H));
            for (let px = 0; px < W; px++) {
                const gx = Math.min(gw - 1, Math.floor(px * gw / W));
                const idx = (py * W + px) * 4;
                const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
                const diff = bgLum[gy * gw + gx] - lum;
                if (diff <= thr * 0.55) {
                    d[idx + 3] = 0;
                } else {
                    let a = Math.min(1, ((diff - thr * 0.55) / Math.max(12, thr * 1.15)) * strength);
                    if (a > 0.12) {
                        found = true;
                        if (px < minX) minX = px; if (px > maxX) maxX = px;
                        if (py < minY) minY = py; if (py > maxY) maxY = py;
                    }
                    if (inkRGB) { d[idx] = inkRGB[0]; d[idx + 1] = inkRGB[1]; d[idx + 2] = inkRGB[2]; }
                    d[idx + 3] = Math.round(a * 255);
                }
            }
        }
        ctx.putImageData(img, 0, 0);

        let sx = 0, sy = 0, sw = W, sh = H;
        if (SS.trim && found) {
            const pad = 28;
            sx = Math.max(0, minX - pad); sy = Math.max(0, minY - pad);
            sw = Math.min(W - sx, maxX - minX + pad * 2);
            sh = Math.min(H - sy, maxY - minY + pad * 2);
        }
        const out = document.createElement('canvas'); out.width = Math.max(1, sw); out.height = Math.max(1, sh);
        const ox = enableHD(out.getContext('2d'));
        if (!transparent) { ox.fillStyle = '#fff'; ox.fillRect(0, 0, out.width, out.height); }
        ox.drawImage(c, sx, sy, sw, sh, 0, 0, out.width, out.height);
        return out;
    }

    function ssRender(withWm) {
        const cv = $('ss_canvas'); if (!cv) return;
        const proc = ssProcess(true);
        if (!proc) {
            cv.width = 900; cv.height = 460;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.clearRect(0, 0, 900, 460);
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
            ctx.strokeRect(20, 20, 860, 420); ctx.setLineDash([]);
            ctx.fillStyle = '#475569'; ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('Pakia Picha ya Sahihi au Muhuri', 450, 220);
            ctx.font = '500 22px ' + FONT;
            ctx.fillText('Matokeo yatatoka PNG bila background (Transparent)', 450, 268);
            if ($('ss_meta')) $('ss_meta').textContent = 'Transparent PNG Ready · Max 2000px';
            return;
        }
        cv.width = proc.width; cv.height = proc.height;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(proc, 0, 0);
        if ($('ss_meta')) $('ss_meta').textContent = proc.width + '×' + proc.height + 'px · Ultra-Sharp Transparent PNG';
        if (withWm && !PAID.sigstamp) drawWatermark(ctx, cv.width, cv.height);
    }

    function ssBind() {
        const up = $('ss_file');
        if (up) up.onchange = async e => {
            const f = e.target.files && e.target.files[0]; if (!f) return;
            try { SS.img = await loadFileImg(f); $('ss_up').classList.add('has-img'); $('ss_up_lbl').textContent = '✓ ' + f.name; ssRender(true); }
            catch (err) { notice(err.message, 'error'); }
        };
        const segInk = $('ss_inks');
        if (segInk) segInk.onclick = e => { const b = e.target.closest('button'); if (!b) return; SS.ink = b.dataset.v; setSeg(segInk, 'data-v', SS.ink); ssRender(true); };
        ['ss_thr', 'ss_str'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => { $(id + '_v').textContent = el.value; debounce('ss', () => ssRender(true), 80); };
        });
        const tr = $('ss_trim'); if (tr) tr.onchange = () => { SS.trim = tr.checked; ssRender(true); };
        ssRender(true);
    }

    window.spSSRotate = () => { SS.rot = (SS.rot + 90) % 360; ssRender(true); };
    window.spSSPreset = mode => {
        const set = (id, v) => { const el = $(id); if (el) el.value = String(v); const ve = $(id + '_v'); if (ve) ve.textContent = String(v); };
        if (mode === 'stamp') { SS.ink = 'stamp_blue'; set('ss_thr', 42); set('ss_str', 155); }
        else if (mode === 'pen') { SS.ink = 'pen_blue'; set('ss_thr', 34); set('ss_str', 180); }
        else if (mode === 'black') { SS.ink = 'black'; set('ss_thr', 38); set('ss_str', 190); }
        if ($('ss_inks')) setSeg($('ss_inks'), 'data-v', SS.ink);
        ssRender(true);
    };
    window.spSSUnlock = () => {
        if (!SS.img) { notice('Pakia picha ya sahihi au muhuri kwanza.', 'error'); return; }
        unlockSvc('sigstamp', 'Sahihi & Muhuri · ' + SS.ink, () => ssRender(false));
    };
    window.spSSDownload = async mode => {
        if (!PAID.sigstamp) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        if (mode === 'trans') {
            const clean = ssProcess(true);
            if (!clean) return;
            const blob = await new Promise(r => clean.toBlob(r, 'image/png'));
            await saveCustomBlob(blob, 'SAHIHI_MUHURI_TRANSPARENT.png');
        } else {
            const white = ssProcess(false);
            if (!white) return;
            await exportDoc(white, mode === 'pdf' ? 'pdf' : 'png', 'SAHIHI_MUHURI', { pngWidth: Math.min(2000, white.width), pdfWidth: 2480, pdfQuality: 0.98 });
        }
    };
    window.spSSReset = () => {
        SS.img = null; SS.rot = 0;
        if ($('ss_up')) { $('ss_up').classList.remove('has-img'); $('ss_up_lbl').textContent = 'Pakia Sahihi / Muhuri'; }
        if ($('ss_file')) $('ss_file').value = '';
        resetPaid('sigstamp', () => ssRender(true));
    };

    /* =====================================================================
       7. KADI YA KAZI / VICOBA (idcard) — EXCLUSIVE LOCKED PER-ACCOUNT DESIGN
       12 palettes × 6 headers × 6 security patterns × 3 photo frames × 4 backs = 5,184 unique looks
       Strict: ONE immutable design bound to currentUser.id — no switching allowed!
       ===================================================================== */
    const ID_PALETTES = [
        { name: 'Sovereign Navy',   p1: '#0a1d4a', p2: '#1d4ed8', ac: '#f5b700', bg: '#f4f8ff', soft: '#dbeafe' },
        { name: 'Emerald Heritage', p1: '#064e3b', p2: '#059669', ac: '#fbbf24', bg: '#f0fdf8', soft: '#d1fae5' },
        { name: 'Royal Indigo',     p1: '#1e1b4b', p2: '#4f46e5', ac: '#38bdf8', bg: '#f4f5ff', soft: '#e0e7ff' },
        { name: 'Crimson Crest',    p1: '#7f1d1d', p2: '#dc2626', ac: '#fde047', bg: '#fff5f5', soft: '#fee2e2' },
        { name: 'Teal Executive',   p1: '#0f4c5c', p2: '#0d9488', ac: '#fcd34d', bg: '#f0fdfa', soft: '#ccfbf1' },
        { name: 'Royal Amber',      p1: '#451a03', p2: '#b45309', ac: '#fde68a', bg: '#fffbeb', soft: '#fef3c7' },
        { name: 'Sapphire Pearl',   p1: '#0c4a6e', p2: '#0284c7', ac: '#facc15', bg: '#f0f9ff', soft: '#e0f2fe' },
        { name: 'Forest Gold',      p1: '#14532d', p2: '#16a34a', ac: '#fde047', bg: '#f2fcf4', soft: '#dcfce7' },
        { name: 'Plum Imperial',    p1: '#4a044e', p2: '#9333ea', ac: '#fcd34d', bg: '#faf5ff', soft: '#f3e8ff' },
        { name: 'Cobalt Luxe',      p1: '#172554', p2: '#2563eb', ac: '#fbbf24', bg: '#f3f7ff', soft: '#dbeafe' },
        { name: 'Maroon Gold',      p1: '#500724', p2: '#be123c', ac: '#facc15', bg: '#fff1f4', soft: '#ffe4e6' },
        { name: 'Oceanic Emerald',  p1: '#083344', p2: '#0891b2', ac: '#fde047', bg: '#eefcff', soft: '#cffafe' }
    ];
    const ID_HEADERS = ['arch', 'diagonal', 'pillar', 'ribbon', 'split', 'wave'];
    const ID_HEADER_LABELS = {
        arch: 'Tao la Kifahari', diagonal: 'Mstari wa Mshazari', pillar: 'Nguzo ya Upande',
        ribbon: 'Ukanda wa Juu', split: 'Mgawanyo wa Kisasa', wave: 'Wimbi la Usalama'
    };
    const ID_PATTERNS = ['waves', 'dots', 'grid', 'hex', 'arcs', 'lines'];
    const ID_FRAMES = ['roundrect', 'arch', 'shield'];
    const ID_BACKS = ['magstripe', 'sideband', 'framed', 'splitband'];

    function mix32(str) {
        // FNV-1a 32-bit followed by Murmur3/SplitMix32 avalanche so sequential IDs diverge strongly
        let h = 2166136261 >>> 0;
        const s = String(str);
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        h = (h ^ (h >>> 16)) >>> 0;
        h = Math.imul(h, 0x85ebca6b) >>> 0;
        h = (h ^ (h >>> 13)) >>> 0;
        h = Math.imul(h, 0xc2b2ae35) >>> 0;
        h = (h ^ (h >>> 16)) >>> 0;
        return h >>> 0;
    }

    function getAccountIdTheme(user) {
        const isGuest = !(user && user.id != null && String(user.id).trim() !== '');
        if (isGuest) {
            return {
                isGuest: true,
                code: 'OFFICIAL',
                palette: { name: 'Emerald Heritage', p1: '#064e3b', p2: '#059669', ac: '#fbbf24', bg: '#f0fdf8', soft: '#d1fae5' },
                header: 'wave',
                headerLabel: 'Wimbi la Usalama',
                pattern: 'waves',
                frame: 'roundrect',
                back: 'splitband'
            };
        }
        const key = 'KP-ID-V1:' + String(user.id).trim();
        const h1 = mix32(key);
        const h2 = mix32(key + ':hdr');
        const h3 = mix32(key + ':pat');
        const h4 = mix32(key + ':frm');
        const h5 = mix32(key + ':bck');
        const palette = ID_PALETTES[h1 % ID_PALETTES.length];
        const header = ID_HEADERS[h2 % ID_HEADERS.length];
        const pattern = ID_PATTERNS[h3 % ID_PATTERNS.length];
        const frame = ID_FRAMES[h4 % ID_FRAMES.length];
        const back = ID_BACKS[h5 % ID_BACKS.length];
        const codeNum = String((h1 % 9000) + 1000);
        return {
            isGuest: false,
            code: 'STD-' + codeNum,
            palette,
            header,
            headerLabel: ID_HEADER_LABELS[header] || header,
            pattern,
            frame,
            back
        };
    }

    // Export deterministic helper cleanly for quick audits
    window.kpGetAccountIdTheme = getAccountIdTheme;

    function currentIdTheme() {
        return getAccountIdTheme(typeof currentUser !== 'undefined' ? currentUser : null);
    }

    function idUpdateAcctBadge() {
        const card = $('id_acct_badge'); if (!card) return;
        const T = currentIdTheme();
        const P = T.palette;
        card.style.background = 'linear-gradient(135deg,' + P.p1 + ',' + P.p2 + ')';
        card.style.borderColor = P.ac;
        const codeEl = $('id_acct_code');
        const nameEl = $('id_acct_name');
        const descEl = $('id_acct_desc');
        const swEl = $('id_acct_swatches');
        if (codeEl) codeEl.textContent = T.isGuest ? (FREE_PREVIEW() ? 'OFFICIAL' : 'INGIA KWANZA') : T.code;
        if (nameEl) nameEl.textContent = T.isGuest
            ? (FREE_PREVIEW() ? P.name + ' · ' + T.headerLabel : 'Ingia Kuona Muonekano Wako')
            : P.name + ' · ' + T.headerLabel;
        if (descEl) descEl.textContent = T.isGuest
            ? (FREE_PREVIEW()
                ? 'Hali ya majaribio: Rangi rasmi ya kifahari imewashwa. Sahihi ya mkono ya kiofisi inatolewa yenyewe (au pakia yako).'
                : 'Kila akaunti ya KarataPro inapewa muonekano wake mmoja wa kipekee uliolindwa. Akaunti moja haiwezi kuwa na muonekano zaidi ya mmoja.')
            : 'Muonekano huu ni wa akaunti yako pekee na hauwezi kubadilishwa.';
        if (swEl) {
            swEl.innerHTML =
                '<i style="background:' + P.p1 + '"></i>' +
                '<i style="background:' + P.p2 + '"></i>' +
                '<i style="background:' + P.ac + '"></i>' +
                '<span>' + (T.isGuest ? (FREE_PREVIEW() ? 'EMERALD GOLD' : 'PREVIEW') : '1 OF 5,184 LOOKS') + '</span>';
        }
        let loginBtn = card.querySelector('.id-acct-btn');
        if (T.isGuest && !FREE_PREVIEW()) {
            if (!loginBtn) {
                loginBtn = document.createElement('button');
                loginBtn.type = 'button';
                loginBtn.className = 'id-acct-btn';
                loginBtn.textContent = 'Ingia Kuona Muonekano Wako';
                loginBtn.onclick = () => { if (typeof openAuthModal === 'function') openAuthModal('login'); };
                card.appendChild(loginBtn);
            }
        } else if (loginBtn) {
            loginBtn.remove();
        }
    }

    const IDC = { view: 'both', photo: null, rawPhoto: null, logo: null, sig: null };
    let idBgTok = 0;
    function idSetAiStatus(txt, cls, undoLabel, onUndo) {
        setAiStatusBar('id_ai_status', txt, cls, undoLabel, onUndo);
    }

    /* Real calligraphic cursive signature powered by local Allura-Regular.ttf + subtle fountain-pen underline flourish */
    let sigFontPromise = null;
    function ensureSigFont() {
        if (sigFontPromise) return sigFontPromise;
        if (typeof FontFace !== 'undefined' && document.fonts) {
            const ff = new FontFace('AlluraSig', 'url(/fonts/Allura-Regular.ttf)');
            sigFontPromise = ff.load().then(loaded => {
                document.fonts.add(loaded);
                return true;
            }).catch(() => false);
        } else {
            sigFontPromise = Promise.resolve(false);
        }
        return sigFontPromise;
    }

    function toTitleCase(w) {
        if (!w) return '';
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }

    function formatSigName(raw, isOrg) {
        const clean = String(raw || '').replace(/[^a-zA-Z\s'-]/g, ' ').trim();
        const words = clean.split(/\s+/).filter(Boolean);
        if (!words.length) return isOrg ? 'Official' : 'Signature';
        if (isOrg) {
            if (words.length === 1) return toTitleCase(words[0]);
            const second = words[1].toUpperCase();
            if (second === 'COMPANY' || second === 'LTD' || second === 'LIMITED' || second === 'GROUP') {
                return toTitleCase(words[0]) + ' Co.';
            }
            return toTitleCase(words[0]) + ' ' + words[1].charAt(0).toUpperCase() + '.';
        }
        if (words.length === 1) return toTitleCase(words[0]);
        if (words.length === 2) return toTitleCase(words[0]) + ' ' + toTitleCase(words[1]);
        // 3+ words e.g. "AMOSI SAMWELI JOSEPH" -> "Amosi S. Joseph"
        return toTitleCase(words[0]) + ' ' + words[1].charAt(0).toUpperCase() + '. ' + toTitleCase(words[words.length - 1]);
    }

    function drawOfficialSignature(ctx, name, x, y, w, h, inkColor, isOrg) {
        const sigText = formatSigName(name, isOrg);
        const ink = inkColor || '#0b2663';
        const baseY = y + h * 0.66;

        ctx.save();
        ctx.translate(x + w * 0.5, baseY);
        ctx.rotate(-0.055); // slight natural executive upward slant

        // Measure & fit real cursive name using local AlluraSig font
        const maxTxtW = w * 0.94;
        let sz = Math.round(h * 0.86);
        const minSz = 24;
        const sigFontStack = '"AlluraSig", "Brush Script MT", "Apple Chancery", "Segoe Script", cursive';
        while (sz > minSz) {
            ctx.font = '400 ' + sz + 'px ' + sigFontStack;
            if (ctx.measureText(sigText).width <= maxTxtW) break;
            sz -= 1;
        }
        ctx.font = '400 ' + sz + 'px ' + sigFontStack;
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const drawnW = Math.min(maxTxtW, ctx.measureText(sigText).width);

        // Crisp double-pass ink richness (like a wet fountain pen nib!)
        ctx.fillText(sigText, 0, 0, maxTxtW);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillText(sigText, 0.7, 0.3, maxTxtW);
        ctx.restore();

        // Subtle official tapering ink underline swoosh right beneath the name
        const swW = Math.max(w * 0.58, drawnW * 0.86);
        const swY = h * 0.14;
        ctx.strokeStyle = ink;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = Math.max(1.6, h * 0.025);
        ctx.beginPath();
        ctx.moveTo(-swW * 0.48, swY + 2);
        ctx.quadraticCurveTo(-swW * 0.06, swY - 5, swW * 0.48, swY - 1);
        ctx.stroke();

        ctx.restore();
    }

    function idDrawPattern(ctx, W, H, pattern, col) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.085;
        ctx.lineWidth = 1.6;
        if (pattern === 'waves') {
            for (let y = 170; y < H; y += 28) {
                ctx.beginPath();
                for (let x = 0; x <= W; x += 24) {
                    const yy = y + Math.sin(x * 0.018 + y * 0.05) * 9;
                    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
                }
                ctx.stroke();
            }
        } else if (pattern === 'dots') {
            for (let y = 190; y < H - 50; y += 26) {
                for (let x = 22; x < W; x += 26) {
                    ctx.beginPath(); ctx.arc(x + ((y / 26) % 2 ? 13 : 0), y, 2.5, 0, Math.PI * 2); ctx.fill();
                }
            }
        } else if (pattern === 'grid') {
            for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        } else if (pattern === 'hex') {
            const s = 26;
            for (let y = 150; y < H + s; y += s * 1.5) {
                for (let x = 0; x < W + s; x += s * 1.732) {
                    const ox = (Math.round(y / (s * 1.5)) % 2) * (s * 0.866);
                    ctx.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = Math.PI / 3 * k + Math.PI / 6;
                        const px = x + ox + Math.cos(a) * s * 0.65;
                        const py = y + Math.sin(a) * s * 0.65;
                        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.closePath(); ctx.stroke();
                }
            }
        } else if (pattern === 'arcs') {
            for (let r = 80; r < 980; r += 44) {
                ctx.beginPath(); ctx.arc(W - 80, H - 40, r, Math.PI, Math.PI * 1.75); ctx.stroke();
            }
        } else {
            for (let x = -H; x < W + H; x += 28) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * 0.55, H); ctx.stroke();
            }
        }
        ctx.restore();
    }

    function idClipPhotoFrame(ctx, px, py, pw, ph, frame) {
        if (frame === 'arch') {
            const r = pw / 2;
            ctx.beginPath();
            ctx.moveTo(px, py + ph - 18);
            ctx.lineTo(px, py + r);
            ctx.arc(px + r, py + r, r, Math.PI, 0, false);
            ctx.lineTo(px + pw, py + ph - 18);
            ctx.quadraticCurveTo(px + pw, py + ph, px + pw - 18, py + ph);
            ctx.lineTo(px + 18, py + ph);
            ctx.quadraticCurveTo(px, py + ph, px, py + ph - 18);
            ctx.closePath();
        } else if (frame === 'shield') {
            ctx.beginPath();
            ctx.moveTo(px + 18, py);
            ctx.lineTo(px + pw - 18, py);
            ctx.quadraticCurveTo(px + pw, py, px + pw, py + 18);
            ctx.lineTo(px + pw, py + ph * 0.72);
            ctx.quadraticCurveTo(px + pw, py + ph * 0.9, px + pw / 2, py + ph);
            ctx.quadraticCurveTo(px, py + ph * 0.9, px, py + ph * 0.72);
            ctx.lineTo(px, py + 18);
            ctx.quadraticCurveTo(px, py, px + 18, py);
            ctx.closePath();
        } else {
            roundRect(ctx, px, py, pw, ph, 18);
        }
    }

    async function idDrawFront(ctx, x, y, W, H) {
        const T = currentIdTheme();
        const P = T.palette;
        const org = (val('id_org') || 'TAASISI / KIKUNDI').toUpperCase();
        const tag = (val('id_tag') || 'KITAMBULISHO CHA MWANACHAMA').toUpperCase();
        const name = (val('id_name') || 'JINA KAMILI').toUpperCase();
        const role = (val('id_role') || 'MWANACHAMA / MFANYAKAZI').toUpperCase();
        const idno = (val('id_no') || 'KP-2026-001').toUpperCase();
        const phone = val('id_phone') || '07XX XXX XXX';
        const valid = val('id_valid') || '12/2027';

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);
        roundRect(ctx, 0, 0, W, H, 28); ctx.clip();

        // Card base + subtle security guilloche pattern
        ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
        idDrawPattern(ctx, W, H, T.pattern, P.p2);

        // Watermark emblem on right side
        ctx.save();
        ctx.globalAlpha = 0.055;
        ctx.fillStyle = P.p1;
        ctx.beginPath(); ctx.arc(W - 140, H * 0.56, 175, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = '#fff';
        ctx.font = '900 130px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(org.slice(0, 2), W - 140, H * 0.56);
        ctx.restore();

        // Header geometry unique to this account
        const g = ctx.createLinearGradient(0, 0, W, 200);
        g.addColorStop(0, P.p1); g.addColorStop(1, P.p2);
        const isPillar = T.header === 'pillar';

        ctx.fillStyle = g;
        if (isPillar) {
            ctx.fillRect(0, 0, 34, H);
            ctx.fillStyle = P.ac; ctx.fillRect(34, 0, 9, H);
            ctx.fillStyle = g;
            ctx.fillRect(34, 0, W - 34, 162);
            ctx.fillStyle = P.ac;
            ctx.fillRect(34, 158, W - 34, 9);
        } else if (T.header === 'diagonal') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 138); ctx.lineTo(0, 192); ctx.closePath(); ctx.fill();
            ctx.fillStyle = P.ac;
            ctx.beginPath(); ctx.moveTo(0, 188); ctx.lineTo(W, 134); ctx.lineTo(W, 146); ctx.lineTo(0, 200); ctx.closePath(); ctx.fill();
        } else if (T.header === 'arch') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 142); ctx.quadraticCurveTo(W * 0.5, 212, 0, 142); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(0, 145); ctx.quadraticCurveTo(W * 0.5, 215, W, 145); ctx.stroke();
        } else if (T.header === 'wave') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 168);
            ctx.bezierCurveTo(W * 0.72, 118, W * 0.34, 218, 0, 152); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(0, 155); ctx.bezierCurveTo(W * 0.34, 221, W * 0.72, 121, W, 171); ctx.stroke();
        } else if (T.header === 'split') {
            ctx.fillRect(0, 0, W, 158);
            ctx.fillStyle = P.ac;
            ctx.beginPath(); ctx.moveTo(W * 0.72, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 158); ctx.lineTo(W * 0.65, 158); ctx.closePath(); ctx.fill();
            ctx.fillStyle = P.ac; ctx.fillRect(0, 156, W, 8);
        } else {
            ctx.fillRect(0, 0, W, 162);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 158, W, 10);
        }

        // Logo circle
        const lx = isPillar ? 114 : 92, ly = 80;
        if (IDC.logo) {
            ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, 48, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
            drawContainImg(ctx, IDC.logo, lx - 42, ly - 42, 84, 84); ctx.restore();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(lx, ly, 48, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(lx, ly, 45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(org.slice(0, 2), lx, ly + 1);
        }

        const txLeft = isPillar ? 182 : 158;
        const txMaxW = T.header === 'split' ? W * 0.64 - txLeft : W - txLeft - 38;
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        fitText(ctx, org, txLeft, 66, txMaxW, 42, '800', FONT, 22);
        ctx.fillStyle = T.header === 'split' ? '#fff' : P.ac;
        fitText(ctx, tag, txLeft, 114, txMaxW, 21, '700', FONT, 13);

        // Unique Account Series Badge in top-right header
        if (T.header !== 'split') {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            roundRect(ctx, W - 152, 24, 124, 34, 17); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '700 15px ' + MONO; ctx.textAlign = 'center';
            ctx.fillText(T.code, W - 90, 42);
        } else {
            ctx.fillStyle = P.p1; ctx.font = '800 22px ' + MONO; ctx.textAlign = 'center';
            ctx.fillText(T.code, W * 0.84, 78);
            ctx.font = '700 14px ' + FONT;
            ctx.fillText('OFFICIAL ID', W * 0.84, 108);
        }

        // Photo frame (unique shape per account + clean studio portrait gradient for AI cutouts!)
        const px = isPillar ? 74 : 46, py = 208, pw = 248, ph = 306;
        const pbg = ctx.createLinearGradient(px, py, px, py + ph);
        pbg.addColorStop(0, '#ffffff');
        pbg.addColorStop(1, P.soft || '#dbeafe');
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
        ctx.fillStyle = pbg;
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.fill();
        ctx.restore();

        ctx.save();
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.clip();
        if (IDC.photo) drawCoverImg(ctx, IDC.photo, px, py, pw, ph, 1, 0, 0);
        else {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.arc(px + pw / 2, py + ph * 0.38, 52, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(px + pw / 2, py + ph * 0.88, 92, 82, 0, Math.PI, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = P.p2; ctx.lineWidth = 6;
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.stroke();

        // Holographic mini foil chip accent beside ID details
        const dx = isPillar ? 356 : 330, dw = W - dx - 38;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b'; ctx.font = '700 17px ' + FONT; ctx.fillText('JINA KAMILI', dx, 232);
        ctx.fillStyle = '#0f172a'; fitText(ctx, name, dx, 270, dw, 40, '800', FONT, 20);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('CHEO / WADHIFA', dx, 326);
        ctx.fillStyle = P.p2; fitText(ctx, role, dx, 358, dw, 28, '800', FONT, 16);

        // Divider rule
        ctx.fillStyle = P.ac;
        ctx.fillRect(dx, 386, 92, 4);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('NAMBA YA KADI', dx, 418);
        ctx.fillStyle = '#0f172a'; ctx.font = '800 30px ' + MONO; ctx.fillText(idno, dx, 452);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('SIMU', dx, 502);
        ctx.fillStyle = '#0f172a'; ctx.font = '700 24px ' + MONO; ctx.fillText(phone, dx + 68, 502);

        // Signature bottom right (uploaded image OR automatic official handwritten name signature)
        await ensureSigFont();
        const sigX = W - 294, sigW = 248, sigH = 78;
        const sigLineY = H - 88;
        if (IDC.sig) {
            drawContainImg(ctx, IDC.sig, sigX, sigLineY - sigH - 2, sigW, sigH);
        } else {
            drawOfficialSignature(ctx, name, sigX, sigLineY - sigH + 4, sigW, sigH, '#0b2663', false);
        }
        ctx.strokeStyle = P.p2; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sigX, sigLineY); ctx.lineTo(sigX + sigW, sigLineY); ctx.stroke();
        ctx.fillStyle = P.p1; ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SAHIHI YA MWENYE KADI', sigX + sigW / 2, sigLineY + 13);

        // Bottom strip
        ctx.fillStyle = P.p1; ctx.fillRect(0, H - 62, W, 62);
        ctx.fillStyle = P.ac; ctx.fillRect(0, H - 62, W, 4);
        ctx.fillStyle = '#fff'; ctx.font = '700 20px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('MWISHO WA MATUMIZI: ' + valid, isPillar ? 74 : 46, H - 30);
        ctx.fillStyle = P.ac; ctx.textAlign = 'right';
        ctx.font = '800 20px ' + MONO;
        ctx.fillText('ID #' + idno, W - 44, H - 30);

        // Subtle outer card border
        ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 3;
        roundRect(ctx, 1.5, 1.5, W - 3, H - 3, 28); ctx.stroke();
        ctx.restore();
    }

    async function idDrawBack(ctx, x, y, W, H) {
        const T = currentIdTheme();
        const P = T.palette;
        const org = (val('id_org') || 'TAASISI / KIKUNDI').toUpperCase();
        const name = (val('id_name') || 'JINA KAMILI').toUpperCase();
        const idno = (val('id_no') || 'KP-2026-001').toUpperCase();
        const phone = val('id_phone') || '07XX XXX XXX';
        const addr = val('id_addr') || 'Dar es Salaam, Tanzania';
        const terms = val('id_terms') || 'Kadi hii ni mali ya taasisi tajwa. Ikipatikana tafadhali irudishe kwenye ofisi au piga namba ya simu iliyoandikwa.';

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);
        roundRect(ctx, 0, 0, W, H, 28); ctx.clip();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        idDrawPattern(ctx, W, H, T.pattern, P.p2);

        // Unique back layout style per account
        if (T.back === 'sideband') {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 0, 40, H);
            ctx.fillStyle = P.ac; ctx.fillRect(40, 0, 10, H);
        } else if (T.back === 'framed') {
            ctx.strokeStyle = P.p1; ctx.lineWidth = 10;
            roundRect(ctx, 20, 20, W - 40, H - 40, 20); ctx.stroke();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            roundRect(ctx, 32, 32, W - 64, H - 64, 14); ctx.stroke();
        } else if (T.back === 'splitband') {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 0, W, 94);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 94, W, 8);
            ctx.fillStyle = '#fff'; ctx.font = '800 28px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            fitText(ctx, org, 50, 47, W - 260, 28, '800', FONT, 18);
            ctx.fillStyle = P.ac; ctx.font = '800 20px ' + MONO; ctx.textAlign = 'right';
            ctx.fillText(T.code, W - 48, 47);
        } else {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 52, W, 74);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 126, W, 8);
        }

        const leftX = T.back === 'sideband' ? 78 : T.back === 'framed' ? 62 : 52;
        const bodyTop = T.back === 'splitband' ? 148 : T.back === 'framed' ? 78 : 190;

        ctx.fillStyle = P.p1; ctx.font = '800 23px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('MASHARTI & MAELEZO', leftX, bodyTop);
        ctx.fillStyle = '#334155'; ctx.font = '500 20px ' + FONT;
        wrapText(ctx, terms, leftX, bodyTop + 34, W - leftX - 310, 29, 5);

        ctx.fillStyle = '#0f172a'; ctx.font = '700 20px ' + FONT;
        ctx.fillText('Anuani: ' + addr, leftX, bodyTop + 196);
        ctx.fillText('Mawasiliano: ' + phone, leftX, bodyTop + 228);
        ctx.fillStyle = '#64748b'; ctx.font = '700 15px ' + MONO;
        ctx.fillText('DESIGN SERIES: ' + T.code + ' · ' + P.name.toUpperCase(), leftX, bodyTop + 258);

        // Official Issuing Authority automatic handwritten signature on back bottom-left
        await ensureSigFont();
        const authSigX = leftX, authSigW = 248, authSigH = 62;
        const authLineY = H - 84;
        drawOfficialSignature(ctx, org, authSigX, authLineY - authSigH + 4, authSigW, authSigH, '#0b2663', true);
        ctx.strokeStyle = P.p2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(authSigX, authLineY); ctx.lineTo(authSigX + authSigW, authLineY); ctx.stroke();
        ctx.fillStyle = P.p1; ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SAHIHI YA MAMLAKA', authSigX + authSigW / 2, authLineY + 13);

        // QR Code verification box
        const qrSize = 204;
        const qrX = W - 266, qrY = bodyTop + 8;
        const qrCv = await renderQrCanvas(org + ' | ID:' + idno + ' | ' + name + ' | ' + phone + ' | ' + T.code, qrSize, P.p1, 'Q');
        drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, P.p2, 'SCAN VERIFY');

        ctx.fillStyle = P.p2; ctx.fillRect(0, H - 56, W, 56);
        ctx.fillStyle = P.ac; ctx.fillRect(0, H - 56, W, 4);
        ctx.fillStyle = '#fff'; ctx.font = '800 20px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(org + '  •  ' + T.code, W / 2, H - 27);

        ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 3;
        roundRect(ctx, 1.5, 1.5, W - 3, H - 3, 28); ctx.stroke();
        ctx.restore();
    }

    async function idBuildSheet(side) {
        const W = 2480, H = 3508; // True 300 DPI A4
        const cw = 1011, ch = 638; // Exact 85.6x54mm CR80 @ 300 DPI
        const gapX = 110, gapY = 92;
        const startX = Math.round((W - (cw * 2 + gapX)) / 2);
        const startY = Math.round((H - (ch * 4 + gapY * 3)) / 2);
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#475569'; ctx.font = '800 28px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(side === 'front' ? 'A4 8-UP · MBELE (FRONT) · 300 DPI CR80' : 'A4 8-UP · NYUMA (MIRRORED DUPLEX BACK) · 300 DPI CR80', W / 2, 120);

        for (let r = 0; r < 4; r++) {
            for (let col = 0; col < 2; col++) {
                const drawCol = side === 'back' ? (1 - col) : col;
                const x = startX + drawCol * (cw + gapX);
                const y = startY + r * (ch + gapY);
                drawCutBox(ctx, x - 6, y - 6, cw + 12, ch + 12, '#64748b');
                if (side === 'front') await idDrawFront(ctx, x, y, cw, ch);
                else await idDrawBack(ctx, x, y, cw, ch);
            }
        }
        return c;
    }

    let idBusy = 0;
    async function idRender(withWm) {
        const cv = $('id_canvas'); if (!cv) return;
        const tok = ++idBusy;
        const cw = 1011, ch = 638, scale = 2; // 2x Retina supersampled preview
        if (IDC.view === 'both') {
            const logicalH = ch * 2 + 54;
            cv.width = cw * scale; cv.height = logicalH * scale;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.scale(scale, scale);
            ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, cw, logicalH);
            await idDrawFront(ctx, 0, 0, cw, ch);
            if (tok !== idBusy) return;
            await idDrawBack(ctx, 0, ch + 54, cw, ch);
            if (tok !== idBusy) return;
            ctx.fillStyle = '#334155'; ctx.font = '800 21px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('▲ MBELE  •  ▼ NYUMA (CR80: 85.6 × 54 mm · ' + currentIdTheme().code + ')', cw / 2, ch + 30);
            if (withWm && !PAID.idcard) drawWatermark(ctx, cw, logicalH);
        } else {
            cv.width = cw * scale; cv.height = ch * scale;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.scale(scale, scale);
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
            if (IDC.view === 'front') await idDrawFront(ctx, 0, 0, cw, ch);
            else await idDrawBack(ctx, 0, 0, cw, ch);
            if (tok !== idBusy) return;
            if (withWm && !PAID.idcard) drawWatermark(ctx, cw, ch);
        }
    }

    async function idRunAutoBg(im) {
        const tok = ++idBgTok;
        idSetAiStatus('AI inaondoa background ya picha...', 'loading');
        const res = await runAutoAiCutout(im);
        if (tok !== idBgTok) return;
        IDC.photo = res.canvas;
        if (res.method === 'ai') {
            idSetAiStatus('✓ Background imeondolewa kwa AI', 'ok', 'Rudisha asili', () => window.spIDRestorePhoto());
        } else if (res.method === 'alpha') {
            idSetAiStatus('✓ Picha haina background tayari', 'ok');
        } else {
            idSetAiStatus('✓ Background imeondolewa (hali ya haraka)', 'err', 'Rudisha asili', () => window.spIDRestorePhoto());
        }
        idRender(true);
    }

    window.spIDRestorePhoto = () => {
        if (!IDC.rawPhoto) return;
        idBgTok++;
        IDC.photo = IDC.rawPhoto;
        idSetAiStatus('Picha ya asili imerudishwa', '', 'Ondoa BG kwa AI', () => { if (IDC.rawPhoto) idRunAutoBg(IDC.rawPhoto); });
        idRender(true);
    };

    function idBind() {
        idUpdateAcctBadge();
        const photoUp = $('id_photo_up');
        if (photoUp) photoUp.addEventListener('pointerdown', warmAiMatte, { once: true });
        const sV = $('id_views');
        if (sV) sV.onclick = e => { const b = e.target.closest('button'); if (!b) return; IDC.view = b.dataset.v; setSeg(sV, 'data-v', IDC.view); idRender(true); };
        ['id_photo', 'id_logo', 'id_sig'].forEach(key => {
            const inp = $(key + '_file'); if (!inp) return;
            inp.onchange = async e => {
                const f = e.target.files && e.target.files[0]; if (!f) return;
                try {
                    const im = await loadFileImg(f);
                    $(key + '_up').classList.add('has-img');
                    $(key + '_lbl').textContent = '✓ ' + f.name;
                    if (key === 'id_photo') {
                        IDC.rawPhoto = im;
                        IDC.photo = im;
                        idRender(true);
                        idRunAutoBg(im);
                    } else {
                        IDC[key.replace('id_', '')] = im;
                        idRender(true);
                    }
                } catch (err) { notice(err.message, 'error'); }
            };
        });
        ['id_org', 'id_tag', 'id_name', 'id_role', 'id_no', 'id_phone', 'id_valid', 'id_addr', 'id_terms'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('id', () => idRender(true), 180);
        });
        idRender(true);
    }

    window.spIDGenNo = () => {
        const yr = new Date().getFullYear();
        const r = Math.floor(1000 + Math.random() * 9000);
        if ($('id_no')) $('id_no').value = 'KP-' + yr + '-' + r;
        idRender(true);
    };
    window.spIDUnlock = () => unlockSvc('idcard', 'Kadi ya Kazi · ' + (val('id_name') || val('id_org') || currentIdTheme().code), () => idRender(false));
    /* Single-card NIDA-style A4 sheet: 1 Front + 1 Back cleanly stacked with dashed cut guides */
    async function idBuildNidaA4() {
        await ensureSigFont();
        const W = 2480, H = 3508; // True 300 DPI A4
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

        const cw = 1660, ch = Math.round(cw * 638 / 1011);
        const x = Math.round((W - cw) / 2);
        const topY = 470, botY = 1830;

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 44px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(String(val('id_org') || 'KITAMBULISHO CHA MWANACHAMA').toUpperCase(), W / 2, 170);
        ctx.fillStyle = '#64748b';
        ctx.font = '600 26px ' + FONT;
        ctx.fillText(String(val('id_name') || 'KADI MOJA').toUpperCase() + '  •  MBELE & NYUMA  •  300 DPI A4', W / 2, 224);

        ctx.fillStyle = '#475569'; ctx.font = '800 30px ' + FONT;
        ctx.fillText('MBELE (FRONT)', W / 2, topY - 40);
        drawCutBox(ctx, x - 12, topY - 12, cw + 24, ch + 24, '#64748b');
        {
            const fCv = document.createElement('canvas'); fCv.width = 2022; fCv.height = 1276;
            const fx = enableHD(fCv.getContext('2d')); fx.scale(2, 2);
            await idDrawFront(fx, 0, 0, 1011, 638);
            ctx.drawImage(fCv, x, topY, cw, ch);
        }

        ctx.fillStyle = '#475569'; ctx.font = '800 30px ' + FONT;
        ctx.fillText('NYUMA (BACK)', W / 2, botY - 40);
        drawCutBox(ctx, x - 12, botY - 12, cw + 24, ch + 24, '#64748b');
        {
            const bCv = document.createElement('canvas'); bCv.width = 2022; bCv.height = 1276;
            const bx = enableHD(bCv.getContext('2d')); bx.scale(2, 2);
            await idDrawBack(bx, 0, 0, 1011, 638);
            ctx.drawImage(bCv, x, botY, cw, ch);
        }

        ctx.fillStyle = '#94a3b8'; ctx.font = '600 24px ' + FONT;
        ctx.fillText('A4 Ready · 210 × 297 mm · Kata kwenye mistari ya nukta', W / 2, H - 110);
        return c;
    }

    window.spIDDownloadA4Pdf = async () => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const sheet = await idBuildNidaA4();
        await exportDoc(sheet, 'pdf', 'KADI_' + safeName(val('id_name') || val('id_org')), {
            pdfWidth: 2480, pdfQuality: 0.98, pdfMm: [210, 297]
        });
    };
    window.spIDDownloadBothPng = async () => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        const scale = 2, cw = 1011, ch = 638, pad = 42, gap = 74;
        const c = document.createElement('canvas');
        c.width = (cw + pad * 2) * scale;
        c.height = (ch * 2 + gap + pad * 2) * scale;
        const ctx = enableHD(c.getContext('2d'));
        ctx.scale(scale, scale);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, c.width / scale, c.height / scale);
        await idDrawFront(ctx, pad, pad, cw, ch);
        ctx.fillStyle = '#334155'; ctx.font = '800 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('▲ MBELE  •  ▼ NYUMA', cw / 2 + pad, pad + ch + gap / 2);
        await idDrawBack(ctx, pad, pad + ch + gap, cw, ch);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'KADI_MBELE_NYUMA_' + safeName(val('id_name') || val('id_org')) + '.png');
    };
    window.spIDDownloadSingle = async side => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        // 2x Retina supersampled CR80 PNG (2022×1276 = 600 DPI equivalent)
        const scale = 2;
        const c = document.createElement('canvas'); c.width = 1011 * scale; c.height = 638 * scale;
        const ctx = enableHD(c.getContext('2d'));
        ctx.scale(scale, scale);
        if (side === 'front') await idDrawFront(ctx, 0, 0, 1011, 638);
        else await idDrawBack(ctx, 0, 0, 1011, 638);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'ID_' + side.toUpperCase() + '_' + safeName(val('id_name')) + '.png');
    };
    window.spIDDownload8Up = async side => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        const sheet = await idBuildSheet(side === 'back' ? 'back' : 'front');
        await exportDoc(sheet, 'pdf', 'KADI_8UP_' + (side === 'back' ? 'NYUMA' : 'MBELE') + '_' + safeName(val('id_name') || val('id_org')), {
            pdfWidth: 2480, pdfQuality: 0.98, pdfMm: [210, 297]
        });
    };
    window.spIDClearAsset = key => {
        if (key === 'logo') {
            IDC.logo = null;
            if ($('id_logo_up')) { $('id_logo_up').classList.remove('has-img'); $('id_logo_lbl').textContent = 'Nembo'; }
            if ($('id_logo_file')) $('id_logo_file').value = '';
        } else if (key === 'sig') {
            IDC.sig = null;
            if ($('id_sig_up')) { $('id_sig_up').classList.remove('has-img'); $('id_sig_lbl').textContent = 'Sahihi'; }
            if ($('id_sig_file')) $('id_sig_file').value = '';
        }
        idRender(true);
    };
    window.spIDDownloadSheet = window.spIDDownloadA4Pdf;
    window.spIDDownloadDuplexPdf = window.spIDDownloadA4Pdf;
    window.spIDReset = () => {
        idBgTok++;
        IDC.photo = null; IDC.rawPhoto = null; IDC.logo = null; IDC.sig = null;
        if ($('id_photo_up')) { $('id_photo_up').classList.remove('has-img'); $('id_photo_lbl').textContent = 'Picha'; }
        if ($('id_photo_file')) $('id_photo_file').value = '';
        if ($('id_logo_up')) { $('id_logo_up').classList.remove('has-img'); $('id_logo_lbl').textContent = 'Nembo'; }
        if ($('id_logo_file')) $('id_logo_file').value = '';
        if ($('id_sig_up')) { $('id_sig_up').classList.remove('has-img'); $('id_sig_lbl').textContent = 'Sahihi'; }
        if ($('id_sig_file')) $('id_sig_file').value = '';
        idSetAiStatus('');
        resetPaid('idcard', () => idRender(true));
    };

    /* ==================== ANTI-LONG-PRESS / ANTI-COPY SHIELD ==================== */
    function blockEvt(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }
    function protectPreviewStages() {
        document.querySelectorAll('.sp-preview-stage, .preview-box').forEach(stage => {
            if (stage.dataset.kpShield === '1') return;
            stage.dataset.kpShield = '1';
            stage.classList.add('kp-protected');
            const shield = document.createElement('div');
            shield.className = 'kp-copy-shield';
            shield.setAttribute('aria-hidden', 'true');
            stage.appendChild(shield);
            if (stage.classList.contains('sp-preview-stage')) {
                const badge = document.createElement('span');
                badge.className = 'kp-lock-pill';
                badge.setAttribute('aria-hidden', 'true');
                badge.textContent = '🔒 Hakiki Tu · Lipia Kupakua HD';
                stage.appendChild(badge);
            }
            ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach(ev => {
                stage.addEventListener(ev, blockEvt, { passive: false, capture: true });
            });
            stage.querySelectorAll('canvas, img').forEach(el => {
                el.setAttribute('draggable', 'false');
                ['contextmenu', 'dragstart', 'selectstart'].forEach(ev => {
                    el.addEventListener(ev, blockEvt, { passive: false, capture: true });
                });
            });
        });
        // Prevent long-press Save Image on provider logo thumbnails anywhere in the UI
        ['contextmenu', 'dragstart'].forEach(ev => {
            document.addEventListener(ev, e => {
                const t = e.target;
                if (t && t.closest && t.closest('.sp-preview-stage, .preview-box, .wk-logo-pill, .kp-btn-logo, .net-ico, .kp-protected')) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }, { passive: false, capture: true });
        });
    }

    /* ==================== INIT ALL 7 STUDIOS ==================== */
    function initAll() {
        preloadAllLogos();
        protectPreviewStages();
        ensureSigFont().then(() => { try { idRender(!PAID.idcard); } catch (e) {} });
        ccBind();
        wkBind();
        nlBind();
        tzBind();
        ppBind();
        ssBind();
        idBind();
        // Gently pre-warm AI background removal only when opening Passport or Kadi ya Kazi
        if (typeof window.switchView === 'function' && !window._spWarmHooked) {
            window._spWarmHooked = true;
            const _origSwitch = window.switchView;
            window.switchView = function (view) {
                const r = _origSwitch.apply(this, arguments);
                if (view === 'passport' || view === 'idcard') warmAiMatte();
                return r;
            };
        }
        window.spRefreshBtnLabels();
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                try { wkRender(!PAID.wakala); } catch (e) {}
                try { nlRender(!PAID.nauli); } catch (e) {}
                try { tzRender(!PAID.tozo); } catch (e) {}
                try { idRender(!PAID.idcard); } catch (e) {}
            }).catch(() => {});
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
    else initAll();
})();
