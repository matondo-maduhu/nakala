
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
        const VIEWS = ['home', 'tin', 'bl', 'sticker', 'nida', 'wallet', 'profile', 'notif', 'chat'];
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
        function renderInbox() {
            const box = $('notifList'); if (!box) return;
            if (!inbox.length) { box.innerHTML = '<div class="card notif-empty">Hakuna arifa bado. Offer na taarifa mpya zitaonekana hapa.</div>'; return; }
            const s = seenId();
            box.innerHTML = inbox.map(m => '<button type="button" class="card notif-item' + (m.id > s ? ' unread' : '') + '" data-url="' + esc(m.url || '/') + '"><span class="ni-dot"></span><span class="ni-main"><b>' + esc(m.title) + '</b><span>' + esc(m.body) + '</span><small>' + esc(ago(m.created_at)) + '</small></span></button>').join('');
        }
        function markAllSeen() { if (inbox.length) LS.set(SEEN_KEY, String(maxId())); paintBadge(); }
        async function loadInbox() {
            try {
                const r = await fetch('/api/notifications', { cache: 'no-store' });
                if (!r.ok) return;
                const d = await r.json();
                inbox = Array.isArray(d.items) ? d.items : [];
                if (LS.get(SEEN_KEY) === null && inbox.length) LS.set(SEEN_KEY, String(maxId()));
                paintBadge(); renderInbox();
                if (panelOpen()) markAllSeen();
            } catch (e) {}
        }
        window.notifReload = loadInbox;
        window.notifOpened = function () { renderInbox(); markAllSeen(); loadInbox(); };
        window.notifMarkAll = function () { markAllSeen(); renderInbox(); };
        document.addEventListener('click', e => {
            const it = e.target.closest && e.target.closest('.notif-item');
            if (it) goTo(it.getAttribute('data-url') || '/');
        });
        setInterval(() => { if (!document.hidden) loadInbox(); }, 60000);

        window.onUserUiUpdated = function () { sync(); refresh(); scheduleBar(); };
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); sync(); loadInbox(); } });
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
    