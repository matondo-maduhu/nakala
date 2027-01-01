
    /* ===== PWA: service worker, kuweka app, arifa (push) ===== */
    (function () {
        'use strict';
        const ua = navigator.userAgent || '';
        const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isAndroid = /android/i.test(ua);
        const APK_URL = '/app/karatapro.apk';
        let apkOK = false;
        if (isAndroid) fetch(APK_URL, { method: 'HEAD' }).then(r => { apkOK = r.ok; }).catch(() => {});
        const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        const swOK = 'serviceWorker' in navigator;
        const pushOK = swOK && 'PushManager' in window && 'Notification' in window;
        const LS = {
            get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
            set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
            del(k) { try { localStorage.removeItem(k); } catch (e) {} }
        };
        const $ = id => document.getElementById(id);
        const say = m => { if (typeof showNotice === 'function') showNotice(m); else alert(m); };
        const VIEWS = ['home', 'tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard', 'wallet', 'profile', 'notif', 'chat'];
        let deferredInstall = null, syncedFor = null, keyInfo = null, barShown = false;

        /* ---- Service worker ---- */
        if (swOK) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(() => refresh()).catch(() => {});
            });
            navigator.serviceWorker.addEventListener('message', e => {
                if (!e.data) return;
                if (e.data.type === 'push-nav') goTo(e.data.url);
                else if (e.data.type === 'push-received' && window.notifReload) window.notifReload();
            });
        }

        function goTo(href) {
            try {
                const u = new URL(href, location.origin);
                if (u.origin !== location.origin) return;
                const v = u.searchParams.get('view');
                if (VIEWS.includes(v) && typeof switchView === 'function') { switchView(v); window.scrollTo(0, 0); }
            } catch (e) {}
        }
        (function () {
            const p = new URLSearchParams(location.search);
            if (!p.has('view') && !p.has('source')) return;
            goTo(location.href);
            p.delete('view'); p.delete('source');
            const q = p.toString();
            try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) {}
        })();

        /* ---- Kuweka app kwenye simu ---- */
        window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; refresh(); scheduleBar(); });
        window.addEventListener('appinstalled', () => { deferredInstall = null; markGot(); hideBar(false); refresh(); say('KarataPro imewekwa kwenye simu yako.'); });
        window.pwaInstall = async function () {
            if (isStandalone()) { say('Umeshapakua app hii tayari. Unaitumia sasa hivi.'); return; }
            if (deferredInstall) {
                deferredInstall.prompt();
                try { const ch = await deferredInstall.userChoice; if (ch && ch.outcome === 'accepted') markGot(); } catch (e) {}
                deferredInstall = null; refresh(); return;
            }
            if (isIOS) say('Kwenye iPhone: bonyeza kitufe cha Share (mraba wenye mshale wa juu), kisha chagua "Add to Home Screen".');
            else say('Fungua menu ya browser (\u22EE) kisha chagua "Install app" au "Add to Home screen".');
        };
        window.apkDownload = function () {
            if (isStandalone()) { say('App tayari imewekwa kwenye simu yako.'); return; }
            const a = document.createElement('a');
            a.href = APK_URL; a.download = 'KarataPro.apk'; a.rel = 'noopener'; a.style.display = 'none';
            document.body.appendChild(a); a.click();
            setTimeout(() => a.remove(), 2000);
            say('Inapakua KarataPro.apk...\nIkimaliza, fungua faili (kwenye arifa ya download au folda ya Downloads) kisha bonyeza Install.\nSimu ikiuliza, ruhusu \"Install unknown apps\" kwa browser hii.');
        };
        window.appGet = function () { return window.khDownloadApp(); };
        /* Batani ya Home: ikishapakuliwa/kuwekwa inapotea (hata ukifungua kwenye browser baadaye) */
        function markGot() {
            LS.set('kp_app_got', '1');
            /* Batani inabaki kuonekana; mtu akibonyeza ataambiwa kama ameshapakua */
        }
        window.khDownloadApp = function () {
            if (isStandalone()) { markGot(); say('Umeshapakua app hii tayari. Unaitumia sasa hivi.'); return; }
            if (LS.get('kp_app_got') && !confirm('Umeshapakua app hii tayari kwenye simu hii.\nUnataka kuipakua tena?')) return;
            if (deferredInstall) return window.pwaInstall();
            if (isAndroid && apkOK) { window.apkDownload(); markGot(); return; }
            return window.pwaInstall();
        };
        window.pwaInstallHelp = function () {
            if (isStandalone()) { say('App tayari imewekwa kwenye simu yako.'); return; }
            if (isIOS) say('Jinsi ya kuweka kwenye iPhone/iPad:\n1) Bonyeza Share (mraba + mshale juu)\n2) Chagua "Add to Home Screen"\n3) Bonyeza Add');
            else if (isAndroid) say('Jinsi ya kuweka kwenye Android:\n1) Bonyeza "Weka App" kisha Install kwenye dirisha litakalotokea\n2) Ukishindwa: menu ya browser (\u22EE) \u2192 "Install app" au "Add to Home screen".');
            else say('Jinsi ya kuweka kwenye kompyuta/browser:\n1) Fungua menu ya browser\n2) Chagua "Install app" au "Add to Home screen"\n3) Thibitisha uwekaji');
        };

        /* ---- Arifa (push) ---- */
        const toBytes = b64 => {
            const raw = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
            return Uint8Array.from(raw, c => c.charCodeAt(0));
        };
        const sameKey = (buf, bytes) => {
            if (!buf) return true;
            const a = new Uint8Array(buf);
            return a.length === bytes.length && a.every((v, i) => v === bytes[i]);
        };
        const loadKey = () => keyInfo ? Promise.resolve(keyInfo) : fetch('/api/push/key').then(r => r.json()).then(k => (keyInfo = k));
        const getReg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw-timeout')), 8000))]);
        async function currentSub() {
            if (!pushOK) return null;
            try { const reg = await navigator.serviceWorker.getRegistration('/'); return reg ? await reg.pushManager.getSubscription() : null; } catch (e) { return null; }
        }
        async function postSub(sub) {
            const r = await fetch('/api/push/subscribe', { method: 'POST', credentials: 'include', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(sub.toJSON()) });
            if (!r.ok) throw new Error('subscribe-failed');
        }
        async function ensureSub(k) {
            const reg = await getReg(), key = toBytes(k.publicKey);
            let sub = await reg.pushManager.getSubscription();
            if (sub && !sameKey(sub.options && sub.options.applicationServerKey, key)) { try { await sub.unsubscribe(); } catch (e) {} sub = null; }
            if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
            await postSub(sub);
            LS.set('malimi_push_ts', String(Date.now()));
            return sub;
        }
        const who = () => String(typeof currentUser !== 'undefined' && currentUser ? (currentUser.id || currentUser.phone || 'u') : 'guest');

        window.pushEnable = async function () {
            if (!pushOK) {
                say(isIOS && !isStandalone() ? 'Kwenye iPhone, kwanza weka app kwenye Home Screen (Share \u2192 Add to Home Screen), kisha ifungue na uwashe arifa.' : 'Simu au browser hii haiwezi kupokea arifa.');
                return false;
            }
            try {
                const k = keyInfo || await loadKey();
                if (!k.configured) { say('Arifa bado hazijaandaliwa. Jaribu tena baadaye.'); return false; }
                const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
                if (perm !== 'granted') {
                    say(perm === 'denied' ? 'Umezuia arifa. Ziruhusu kwenye Settings za browser/app kisha ujaribu tena.' : 'Arifa hazijawashwa.');
                    refresh(); return false;
                }
                await ensureSub(k);
                syncedFor = who(); LS.del('malimi_push_off');
                refresh(); say('Arifa zimewashwa. Utapokea taarifa za offer hata app ikiwa imefungwa.');
                return true;
            } catch (e) { say('Imeshindwa kuwasha arifa. Jaribu tena.'); refresh(); return false; }
        };
        window.pushDisable = async function () {
            try {
                const sub = await currentSub();
                if (sub) {
                    const endpoint = sub.endpoint;
                    await sub.unsubscribe();
                    fetch('/api/push/unsubscribe', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint }) }).catch(() => {});
                }
            } catch (e) {}
            LS.set('malimi_push_off', '1'); syncedFor = null;
            refresh(); say('Arifa zimezimwa.');
        };
        window.pushHelp = function () {
            if (isIOS) say('Kuruhusu arifa kwenye iPhone:\nSettings \u2192 Notifications \u2192 KarataPro \u2192 washa Allow Notifications.');
            else if (isStandalone()) say('Kuruhusu arifa:\n1) Shikilia icon ya KarataPro kwenye Home Screen\n2) Bonyeza App info \u2192 Notifications\n3) Washa Allow\nKisha rudi kwenye app — zitawashwa zenyewe.');
            else say('Kuruhusu arifa:\n1) Bonyeza alama ya kufuli (au \u22EE) kwenye address bar\n2) Permissions / Site settings \u2192 Notifications \u2192 Allow\nKisha rudi hapa — zitawashwa zenyewe.');
        };
        window.pushToggle = async function () { const st = await state(); st === 'on' ? window.pushDisable() : st === 'denied' ? window.pushHelp() : window.pushEnable(); };

        async function sync() {
            if (!pushOK || Notification.permission !== 'granted' || LS.get('malimi_push_off') === '1') return;
            const w = who(), stale = Date.now() - (+LS.get('malimi_push_ts') || 0) > 432e5;
            if (syncedFor === w && !stale) return;
            try { const k = await loadKey(); if (!k.configured) return; await ensureSub(k); syncedFor = w; } catch (e) {}
        }

        async function state() {
            if (!pushOK) return isIOS && !isStandalone() ? 'ios-install' : 'unsupported';
            if (Notification.permission === 'denied') return 'denied';
            if (Notification.permission === 'granted') return (await currentSub()) && LS.get('malimi_push_off') !== '1' ? 'on' : 'off';
            return 'off';
        }
        const TEXT = {
            on: 'Arifa zimewashwa. Utapokea taarifa za offer na malipo hata app ikiwa imefungwa.',
            off: 'Pokea taarifa za offer na malipo moja kwa moja kwenye simu yako, hata app ikiwa imefungwa.',
            denied: 'Umezuia arifa. Ziruhusu kwenye Settings za browser/app (Site settings \u2192 Notifications).',
            'ios-install': 'Kwenye iPhone, weka app kwenye Home Screen kwanza (Share \u2192 Add to Home Screen), kisha uwashe arifa.',
            unsupported: 'Simu au browser hii haitumii arifa.'
        };
        async function refresh() {
            const st = await state();
            const t = $('pushCardText'), b = $('pushCardBtn'), ib = $('pushCardInstall'), dl = $('drawerPushLbl'), di = $('drawerInstallBtn'), dp = $('drawerPushBtn');
            if (t) t.textContent = TEXT[st];
            if (b) {
                b.style.display = st === 'unsupported' ? 'none' : '';
                b.textContent = st === 'on' ? 'Zima Arifa' : st === 'ios-install' ? 'Jinsi ya kuweka app' : st === 'denied' ? 'Jinsi ya kuruhusu' : 'Washa Arifa';
                b.onclick = st === 'on' ? window.pushDisable : st === 'ios-install' ? window.pwaInstall : st === 'denied' ? window.pushHelp : window.pushEnable;
            }
            const standalone = isStandalone();
            if (standalone) LS.set('kp_app_got', '1');
            const got = standalone || !!LS.get('kp_app_got');
            if (ib) ib.style.display = got || st === 'ios-install' ? 'none' : '';
            if (di) di.style.display = '';
            const ph = $('pwaHomeCard');
            if (ph) ph.style.display = '';
            const phb = $('pwaHomeInstallBtn'), apkb = $('apkHomeBtn'), pht = $('pwaHomeText'), dil = $('drawerInstallLbl');
            if (phb) { phb.onclick = () => window.pwaInstall(); phb.style.display = ''; }
            if (apkb) apkb.style.display = 'none';
                        if (dil) dil.textContent = 'Weka App (PWA)';
            if (dp) dp.style.display = st === 'unsupported' ? 'none' : '';
            if (dl) dl.textContent = st === 'on' ? 'Arifa: Zimewashwa' : st === 'denied' ? 'Arifa zimezuiwa' : 'Washa Arifa';
            const nb = $('notifPushBox'), nt = $('notifPushText'), nbtn = $('notifPushBtn');
            if (nb) {
                nb.style.display = st === 'on' || st === 'unsupported' ? 'none' : '';
                if (nt) nt.textContent = st === 'off' ? 'Usipitwe na offer na taarifa muhimu, hata app ikiwa imefungwa.' : TEXT[st];
                if (nbtn) {
                    nbtn.style.display = '';
                    nbtn.textContent = st === 'ios-install' ? 'Jinsi ya kuweka app' : st === 'denied' ? 'Jinsi ya kuruhusu' : 'Washa Arifa';
                    nbtn.onclick = st === 'ios-install' ? window.pwaInstall : st === 'denied' ? window.pushHelp : window.pushEnable;
                }
            }
        }

        /* ---- Banner ya kukaribisha (ukiifunga inarudi baada ya siku 1) ---- */
        function hideBar(remember) {
            const bar = $('pwaBar'); if (bar) bar.style.display = 'none';
            if (remember) LS.set('malimi_bar_dismiss', String(Date.now()));
        }
        function showBar(title, sub, yesLabel, yesFn) {
            const bar = $('pwaBar'); if (!bar) return;
            $('pwaBarTitle').textContent = title; $('pwaBarSub').textContent = sub; $('pwaBarYes').textContent = yesLabel;
            $('pwaBarYes').onclick = async () => { hideBar(false); await yesFn(); };
            $('pwaBarNo').onclick = () => hideBar(true);
            bar.style.display = 'flex'; barShown = true;
        }
        async function maybeBar() {
            if (barShown || document.body.classList.contains('is-admin')) return;
            if (isStandalone() && !(pushOK && Notification.permission === 'default')) return;
            if (Date.now() - (+LS.get('malimi_bar_dismiss') || 0) < 864e5) return;
            const st = await state();
            if (st === 'off' && pushOK && Notification.permission === 'default') showBar('Washa arifa', 'Pata taarifa za offer na punguzo bila kufungua app.', 'Washa', () => window.pushEnable());
            else if ((deferredInstall || isAndroid) && !isStandalone()) showBar('Weka app kwenye simu', 'Fungua haraka kama WhatsApp, moja kwa moja kutoka Home Screen.', 'Weka', () => window.appGet());
        }
        let barTimer = null;
        function scheduleBar() { if (barShown || barTimer) return; barTimer = setTimeout(() => { barTimer = null; maybeBar(); }, 3000); }

        /* ---- Sehemu ya Arifa (inbox) ---- */
        const SEEN_KEY = 'malimi_notif_seen';
        let inbox = [];
        const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const seenId = () => +LS.get(SEEN_KEY) || 0;
        const maxId = () => inbox.reduce((m, x) => Math.max(m, +x.id || 0), 0);
        const panelOpen = () => { const p = $('notif-panel'); return !!(p && p.classList.contains('active') && !document.hidden); };
        function ago(ms) {
            const s = Math.max(0, (Date.now() - (+ms || 0)) / 1000);
            if (s < 60) return 'Sasa hivi';
            if (s < 3600) return 'Dakika ' + Math.floor(s / 60) + ' zilizopita';
            if (s < 86400) return 'Saa ' + Math.floor(s / 3600) + ' zilizopita';
            if (s < 604800) return 'Siku ' + Math.floor(s / 86400) + ' zilizopita';
            try { return new Date(+ms).toLocaleDateString('sw-TZ', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
        }
        function paintBadge() {
            const s = seenId(), n = inbox.filter(m => m.id > s).length, txt = n > 9 ? '9+' : String(n);
            ['notifBadge', 'drawerNotifBadge', 'bnavNotifBadge'].forEach(id => { const el = $(id); if (el) { el.textContent = txt; el.style.display = n ? '' : 'none'; } });
            try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}
        }
        const READ_KEY = 'malimi_notif_read';
        let loaded = false, failed = false, filter = 'all';
        const openIds = new Set(), picked = new Set();
        /* Arifa ni za wote, kwa hiyo "kufuta" kunazificha kwenye kifaa hiki tu. */
        const DEL_KEY = 'malimi_notif_deleted';
        let selecting = false, undo = null, undoTimer = null;
        function deletedIds() { try { const a = JSON.parse(LS.get(DEL_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
        let query = '';
        const shown = () => inbox.filter(m => (filter === 'all' || (filter === 'unread' ? isUnread(m) : category(m) === filter)) && (!query || (m.title + ' ' + m.body).toLowerCase().indexOf(query) > -1));
        function removeItems(ids) {
            const gone = inbox.filter(m => ids.includes(+m.id)); if (!gone.length) return;
            LS.set(DEL_KEY, JSON.stringify(deletedIds().concat(ids).slice(-300)));
            inbox = inbox.filter(m => !ids.includes(+m.id));
            selecting = false; picked.clear(); undo = gone;
            clearTimeout(undoTimer); undoTimer = setTimeout(() => { undo = null; renderInbox(); }, 6000);
            paintBadge();
        }
        function restore() {
            if (!undo) return;
            const ids = undo.map(m => +m.id);
            LS.set(DEL_KEY, JSON.stringify(deletedIds().filter(id => !ids.includes(id))));
            inbox = inbox.concat(undo).sort((a, b) => b.id - a.id);
            undo = null; clearTimeout(undoTimer); paintBadge();
        }
        function paintTools() {
            const el = $('nxTools'); if (!el) return;
            const list = shown(), ids = list.map(m => +m.id);
            [...picked].forEach(id => { if (!ids.includes(id)) picked.delete(id); });
            const b = (act, text, off) => '<button type="button" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + text + '</button>';
            el.innerHTML = (undo ? '<div class="nx-undo" role="status"><span>Umefuta arifa ' + undo.length + '</span>' + b('undo', 'Tendua') + '</div>' : '')
                + (!list.length ? '' : selecting
                    ? '<div class="nx-bar">' + b('all', picked.size === list.length ? 'Ondoa zote' : 'Chagua zote') + b('delete', 'Futa (' + picked.size + ')', !picked.size) + b('cancel', 'Ghairi') + '</div>'
                    : '<div class="nx-bar end">' + b('select', 'Chagua') + '</div>');
        }
        /* "Imeonekana" (badge) ni tofauti na "imesomwa" (alama ya Mpya kwenye orodha). */
        function readState() {
            try { const r = JSON.parse(LS.get(READ_KEY)); if (r && Array.isArray(r.ids)) return r; } catch (e) {}
            return { base: seenId(), ids: [] };
        }
        const saveRead = r => LS.set(READ_KEY, JSON.stringify(r));
        const isUnread = m => { const r = readState(); return +m.id > r.base && !r.ids.includes(+m.id); };
        function markRead(id) {
            const r = readState();
            if (+id > r.base && !r.ids.includes(+id)) { r.ids.push(+id); r.ids = r.ids.slice(-100); saveRead(r); }
        }
        const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
        const CATS = {
            offer: { label: 'Offer', cta: 'Tazama offer', icon: svg('<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.500a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>') },
            pay: { label: 'Malipo', cta: 'Fungua wallet', icon: svg('<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>') },
            doc: { label: 'Huduma', cta: 'Fungua huduma', icon: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>') },
            info: { label: 'Taarifa', cta: 'Fungua', icon: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>') }
        };
        function category(m) {
            const u = String(m.url || ''), t = (m.title + ' ' + m.body).toLowerCase();
            if (/offer|punguzo|zawadi|bonus|bure/.test(t)) return 'offer';
            if (/view=wallet/.test(u) || /malipo|lipa|salio|coin|karata|wallet|pesa/.test(t)) return 'pay';
            if (/view=(tin|bl|sticker|nida)/.test(u) || /\b(tin|leseni|license|sticker|nida)\b/.test(t)) return 'doc';
            return 'info';
        }
        function dayGroup(ms) {
            const start = new Date(); start.setHours(0, 0, 0, 0);
            const t = +ms || 0, day = 86400000;
            return t >= +start ? 'Leo' : t >= start - day ? 'Jana' : t >= start - 6 * day ? 'Siku 7 zilizopita' : 'Za zamani';
        }
        function itemHtml(m, i) {
            const k = category(m), c = CATS[k], id = +m.id, un = isUnread(m), open = !selecting && openIds.has(id), on = picked.has(id);
            const url = m.url || '/';
            const long = String(m.body || '').length > 90 || String(m.body || '').indexOf('\n') > -1;
            const bodyHtml = open ? esc(m.body).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" class="nx-link">$1</a>') : esc(m.body);
            let full = ''; try { full = new Date(+m.created_at).toLocaleString('sw-TZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
            return '<article class="nx-item nx-' + k + (un ? ' unread' : '') + (open ? ' open' : '') + (selecting ? ' picking' : '') + (on ? ' picked' : '') + '" style="--i:' + Math.min(i, 8) + '">'
                + '<button type="button" class="nx-head" data-id="' + id + '" ' + (selecting ? 'aria-pressed="' + on : 'aria-expanded="' + open) + '">'
                + (selecting ? '<span class="nx-check">' + (on ? '✓' : '') + '</span>' : '')
                + '<span class="nx-ico">' + c.icon + '</span><span class="nx-main">'
                + '<span class="nx-meta"><em>' + c.label + '</em><time>' + esc(ago(m.created_at)) + '</time></span>'
                + '<b>' + esc(m.title) + '</b><span class="nx-body">' + bodyHtml + '</span>' + (open && full ? '<span class="nx-full">' + esc(full) + '</span>' : '') + (long && !selecting ? '<span class="nx-more">' + (open ? 'Punguza ▴' : 'Soma zaidi ▾') + '</span>' : '') + '</span>'
                + (un ? '<span class="nx-new">Mpya</span>' : '') + '</button>'
                + (open ? '<div class="nx-acts"><button type="button" class="nx-act" data-act="copy" data-id="' + id + '">' + svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>') + 'Nakili</button>' + (navigator.share ? '<button type="button" class="nx-act" data-act="share" data-id="' + id + '">' + svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 13.500l6.800 4M15.400 6.500l-6.800 4"/>') + 'Shiriki</button>' : '') + '</div>' : '')
                + (open && url !== '/' ? '<button type="button" class="nx-cta" data-url="' + esc(url) + '">' + c.cta + '</button>' : '')
                + (selecting ? '' : '<button type="button" class="nx-del" data-del="' + id + '" aria-label="Futa arifa hii">' + svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>') + '</button>')
                + '</article>';
        }
        const stateHtml = (title, text, btn) => '<div class="nx-state">' + CATS.info.icon + '<h3>' + title + '</h3><p>' + text + '</p>' + (btn || '') + '</div>';
        function renderInbox() {
            const box = $('notifList'); if (!box) return;
            const unread = inbox.filter(isUnread).length;
            const sum = $('nxSummary'), all = $('nxAll'), bar = $('nxFilters');
            if (sum) sum.textContent = !loaded ? 'Inapakia...' : unread ? 'Una arifa ' + unread + ' ambazo hujasoma' : 'Umesoma arifa zote';
            if (all) all.disabled = !unread;
            if (bar) {
                bar.hidden = !inbox.length;
                const count = { all: inbox.length, unread: unread, offer: 0, pay: 0 };
                inbox.forEach(m => { const k = category(m); if (k in count) count[k]++; });
                bar.querySelectorAll('button').forEach(b => {
                    const f = b.dataset.f;
                    b.setAttribute('aria-pressed', String(f === filter));
                    b.querySelector('i').textContent = count[f];
                });
            }
            paintTools();
            if (!inbox.length) {
                box.innerHTML = failed ? stateHtml('Arifa hazijapakia', 'Angalia mtandao wako kisha ujaribu tena.', '<button type="button" class="nx-cta" data-retry>Jaribu tena</button>')
                    : !loaded ? '<div class="nx-skel"></div><div class="nx-skel"></div><div class="nx-skel"></div>'
                    : stateHtml('Hakuna arifa bado', 'Offer na taarifa mpya zitaonekana hapa.');
                return;
            }
            const list = shown();
            if (!list.length) { box.innerHTML = stateHtml('Hakuna kitu hapa', filter === 'unread' ? 'Umesoma arifa zote.' : 'Hakuna arifa za aina hii kwa sasa.'); return; }
            let last = '';
            box.innerHTML = list.map((m, i) => {
                const g = dayGroup(m.created_at), h = g !== last ? '<h3 class="nx-day">' + g + '</h3>' : '';
                last = g;
                return h + itemHtml(m, i);
            }).join('');
        }
        function markAllSeen() { if (inbox.length) LS.set(SEEN_KEY, String(maxId())); paintBadge(); }
        async function loadInbox() {
            const old = !loaded && window.kpCache && kpCache('inbox');
            if (old) { inbox = old.filter(m => !deletedIds().includes(+m.id)); loaded = true; renderInbox(); }
            try {
                // Hali ya kusoma/kufuta ni ya kila akaunti: akaunti tofauti kwenye simu moja hairithi ya mwenzake
                const uid = String((window.currentUser && currentUser.id) || (typeof currentUser !== 'undefined' && currentUser && currentUser.id) || '');
                if (uid && LS.get('malimi_notif_owner') !== uid) { [SEEN_KEY, READ_KEY, DEL_KEY].forEach(k => LS.del ? LS.del(k) : LS.set(k, '')); LS.set('malimi_notif_owner', uid); }
                const r = await fetch('/api/notifications', { cache: 'no-store', headers: typeof authHeaders === 'function' ? authHeaders() : {} });
                if (!r.ok) throw new Error(r.status);
                const d = await r.json();
                const del = deletedIds();
                inbox = (Array.isArray(d.items) ? d.items : []).filter(m => !del.includes(+m.id));
                loaded = true; failed = false;
                if (window.kpCache) kpCache('inbox', inbox);
                if (LS.get(SEEN_KEY) === null && inbox.length) LS.set(SEEN_KEY, String(maxId()));
                if (LS.get(READ_KEY) === null && inbox.length) saveRead(readState());
                paintBadge(); renderInbox();
                if (panelOpen()) markAllSeen();
            } catch (e) { failed = true; renderInbox(); }
        }
        window.notifReload = loadInbox;
        window.notifOpened = function () {
            const p = $('notif-panel'); if (p) { p.classList.add('nx-enter'); setTimeout(() => p.classList.remove('nx-enter'), 800); }
            selecting = false; picked.clear(); renderInbox(); markAllSeen(); loadInbox();
        };
        window.notifMarkAll = function () { if (inbox.length) saveRead({ base: maxId(), ids: [] }); markAllSeen(); renderInbox(); };
        document.addEventListener('click', e => {
            const t = e.target.closest && e.target.closest('#notif-panel .nx-head, #notif-panel .nx-cta, #notif-panel .nx-act, #notif-panel .nx-del, #nxTools button, #nxFilters button');
            if (!t) return;
            const act = t.dataset.act;
            if (act === 'select') { selecting = true; picked.clear(); }
            else if (act === 'cancel') { selecting = false; picked.clear(); }
            else if (act === 'all') { const l = shown(); if (picked.size === l.length) picked.clear(); else l.forEach(m => picked.add(+m.id)); }
            else if (act === 'delete') removeItems([...picked]);
            else if (act === 'undo') restore();
            else if (act === 'copy' || act === 'share') {
                const m = inbox.find(x => +x.id === +t.dataset.id);
                if (m) {
                    const txt = m.title + '\n' + m.body;
                    if (act === 'share') { try { navigator.share({ title: m.title, text: txt }); } catch (e) {} }
                    else { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => say('Arifa imenakiliwa'), () => say('Imeshindwa kunakili')); }
                }
                return;
            }
            else if (t.dataset.del) removeItems([+t.dataset.del]);
            else if (t.dataset.f) { filter = t.dataset.f; picked.clear(); }
            else if (t.hasAttribute('data-retry')) { failed = false; loadInbox(); }
            else if (t.dataset.url) { goTo(t.dataset.url); return; }
            else {
                const id = +t.dataset.id;
                if (selecting) { if (picked.has(id)) picked.delete(id); else picked.add(id); }
                else { if (openIds.has(id)) openIds.delete(id); else openIds.add(id); markRead(id); }
            }
            const id = t.dataset.id;
            renderInbox();
            if (id) { const n = document.querySelector('.nx-head[data-id="' + +id + '"]'); if (n) n.focus({ preventScroll: true }); }
        });
        document.addEventListener('input', e => { if (e.target && e.target.id === 'nxSearch') { query = e.target.value.trim().toLowerCase(); renderInbox(); } });
        document.addEventListener('click', e => {
            const r = e.target.closest && e.target.closest('#nxRefresh'); if (!r) return;
            r.classList.add('spin'); failed = false; loadInbox().finally(() => setTimeout(() => r.classList.remove('spin'), 500));
        });
        setInterval(() => { if (!document.hidden) loadInbox(); }, 600000);

        window.onUserUiUpdated = function () { sync(); refresh(); scheduleBar(); };
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); sync(); if (Date.now() - (loadInbox.at || 0) > 120000) { loadInbox.at = Date.now(); loadInbox(); } } });
        loadKey().catch(() => {});
        refresh(); sync(); scheduleBar(); loadInbox();

        /* Omba ruhusa ya arifa moja kwa moja app inapofunguliwa (mtumiaji anaona "Allow / Don't allow" ya browser) */
        let autoAsked = false;
        const ASK_KEY = 'malimi_push_ask';
        async function autoEnable(viaTap) {
            if (autoAsked || !pushOK || Notification.permission !== 'default' || LS.get('malimi_push_off') === '1') return;
            if (viaTap !== true && Date.now() - (+LS.get(ASK_KEY) || 0) < 2 * 864e5) return;
            autoAsked = true;
            const t0 = Date.now();
            try {
                const k = keyInfo || await loadKey();
                if (!k.configured) return;
                const perm = await Notification.requestPermission();
                if (perm === 'granted') { await ensureSub(k); syncedFor = who(); LS.del('malimi_push_off'); LS.del(ASK_KEY); }
                else if (perm === 'default' && Date.now() - t0 < 400) {
                    const onTap = () => { document.removeEventListener('pointerdown', onTap, true); autoAsked = false; autoEnable(true); };
                    document.addEventListener('pointerdown', onTap, true);
                } else LS.set(ASK_KEY, String(Date.now()));
            } catch (e) { autoAsked = false; }
            refresh();
        }
        setTimeout(autoEnable, 1500);
    })();
    