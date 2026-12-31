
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
                if (currentUser.verified) document.getElementById('profName').insertAdjacentHTML('beforeend', '<svg width="16" height="16" viewBox="0 0 24 24" role="img" aria-label="Imethibitishwa" style="vertical-align:-3px;margin-left:4px;flex:0 0 auto"><path fill="#1d9bf0" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l3 3 5.6-6"/></svg>');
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
            { /* Arifa zinahitaji login: kengele na tab ya Notifications zinaonekana kwa aliyelogin tu */
                const on = !!currentUser, nbtn = document.getElementById('notifBell'), nav = document.querySelector('.bnav-btn[data-view="notif"]');
                if (nbtn) nbtn.style.display = on ? '' : 'none';
                if (nav) nav.style.display = on ? '' : 'none';
                const wab = document.getElementById('bnavWaBtn'); if (wab) wab.style.display = on ? 'none' : '';   /* mgeni anaona WhatsApp mahali pa Notifications */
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
        function chText(t) { return chEsc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, '<br>'); }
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
            return '<span style="display:flex;align-items:center;font-size:.68rem;font-weight:800;color:' + c + ';opacity:' + (me ? '.92' : '1') + ';margin-bottom:3px">' + (m.by ? chEsc(m.by) + ' · ' : '') + 'KarataPro Msaada<svg width="13" height="13" viewBox="0 0 24 24" role="img" aria-label="Imethibitishwa" style="margin-left:3px"><path fill="' + seal + '" d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1 3-3.2-.2L12 22.5l-2.6-1.9-3.2.2-1-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1-3 3.2.2z"/><path fill="none" stroke="' + tick + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.3l3 3 5.6-6"/></svg></span>';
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
            let h = '', lastDay = '';
            if (q) msgs = msgs.filter(m => !m.del && m.body && m.body.toLowerCase().includes(q));
            msgs.forEach(m => {
                const d = chDay(m.at);
                if (d !== lastDay) { h += '<div class="ch-day">' + d + '</div>'; lastDay = d; }
                const me = m.sender === mine;
                const num = typeof m.id === 'number';
                const sel = num && opt.sel && opt.sel.has(m.id);
                const tick = !me ? '' : m.pending ? '<i class="ch-t">🕓</i>' : m.fail ? '<i class="ch-t">⚠</i>' : (num && seen >= m.id) ? '<i class="ch-t seen">✓✓</i>' : '<i class="ch-t">✓</i>';
                const attrs = ' class="ch-row ' + (me ? 'me' : 'them') + (m.fail ? ' fail' : '') + (sel ? ' sel' : '') + (m.del ? ' del' : '') + '"' + (num ? ' data-mid="' + m.id + '"' : '') + (m.fail ? ' onclick="' + retryFn + '(\'' + m.id + '\')"' : '');
                const tick2 = opt.selecting && num ? '<span class="ch-ck"></span>' : '';
                if (m.del) {
                    h += '<div' + attrs + '>' + tick2 + '<div class="ch-b ch-gone"><p><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>Ujumbe huu umefutwa</p><span class="ch-meta">' + chTime(m.at) + '</span></div></div>';
                    return;
                }
                const img = m.img ? '<button type="button" class="ch-img" onclick="chLight(this)"><img ' + (m.local ? 'src="' + m.local + '"' : 'data-mid="' + m.id + '" src="' + (chCache[m.id] || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==') + '"') + ' alt="Picha" onload="chStick(this)"></button>' : '';
                h += '<div' + attrs + '>' + tick2 + '<div class="ch-b">' + chBy(m, me) + chQuote(m, mine, opt.all || msgs) + img + (m.body ? '<p>' + chHl(chText(m.body), opt.q) + '</p>' : '')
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
            try {
                const r = await fetch('/api/auth/stats', { headers: authHeaders(), credentials: 'include' });
                if (r.ok) { pfStats = await r.json(); profileExtrasDraw(); }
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
            document.getElementById('contactModal').classList.add('open');
        }
        function closeContactModal() {
            document.getElementById('contactModal').classList.remove('open');
        }

        function _fillContactInto(wrap, contact, fullWidth) {
            _fillContactBase(wrap, contact, fullWidth);
            if (!contact || !contact.whatsappGroup) return;
            const g = document.createElement('a');
            g.className = 'contact-btn wa grp';
            if (fullWidth) g.style.justifyContent = 'center';
            g.href = contact.whatsappGroup; g.target = '_blank'; g.rel = 'noopener noreferrer';
            g.innerHTML = WA_ICON + '<span>Jiunge na Group la WhatsApp</span>';
            wrap.appendChild(g);
        }
        function _fillContactBase(wrap, contact, fullWidth) {
            if (!wrap) return;
            wrap.textContent = '';
            if (contact && contact.whatsappDigits) {
                const wa = document.createElement('a');
                wa.className = 'contact-btn wa mono';
                if (fullWidth) wa.style.justifyContent = 'center';
                wa.href = `https://wa.me/${contact.whatsappDigits}`;
                wa.target = '_blank';
                wa.rel = 'noopener noreferrer';
                wa.innerHTML = WA_ICON; wa.append(document.createTextNode(`WhatsApp · ${contact.whatsapp}`));
                wrap.appendChild(wa);
            } else {
                const span = document.createElement('span');
                span.className = 'mono';
                span.style.fontSize = '0.75rem';
                span.style.color = '#94a3b8';
                span.textContent = 'WhatsApp: Haijawekwa';
                wrap.appendChild(span);
            }
            if (contact && contact.phoneHref) {
                const ph = document.createElement('a');
                ph.className = 'contact-btn call mono';
                if (fullWidth) ph.style.justifyContent = 'center';
                ph.href = contact.phoneHref;
                ph.textContent = `Piga Simu · ${contact.phone}`;
                wrap.appendChild(ph);
            } else {
                const span = document.createElement('span');
                span.className = 'mono';
                span.style.fontSize = '0.75rem';
                span.style.color = '#94a3b8';
                span.textContent = 'Simu: Haijawekwa';
                wrap.appendChild(span);
            }
        }

        let _groupLink = '';
        function joinGroup() {
            if (!_groupLink) { showNotice('Link ya group bado haijawekwa. Wasiliana na admin.', 'error'); return; }
            window.open(_groupLink, '_blank', 'noopener,noreferrer');
        }
        function renderContactActions(contact) {
            _groupLink = (contact && contact.whatsappGroup) || '';
            _fillContactInto(document.getElementById('contactActions'), contact, false);
            _fillContactInto(document.getElementById('contactModalActions'), contact, true);
            _fillContactInto(document.getElementById('fgContactActions'), contact, true);
        }

        async function loadPackages() {
            const res = await fetch('/api/packages');
            const data = await res.json();
            genCost = Number(data.generationCost) || 2;
            kpApplyCosts(data.costs);
            packagesList = data.packages || [];
            renderContactActions(data.contact || {});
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

            packagesList.filter(p => p.category === 'unlimited').forEach(p => {
                const sel = selectedPkgId === p.id;
                const uBtn = document.createElement('button');
                uBtn.type = 'button';
                uBtn.className = 'unlim-card' + (sel ? ' active' : '');
                uBtn.onclick = () => selectPackage(p.id); uBtn.dataset.pkg = p.id; if (p.offerId) uBtn.classList.add('has-offer');

                const left = document.createElement('div');
                const uTitle = document.createElement('div');
                uTitle.style.fontWeight = '700';
                uTitle.style.fontSize = '0.92rem';
                uTitle.textContent = `Unlimited · Siku ${p.unlimitedDays}`;
                const uSub = document.createElement('div');
                uSub.className = 'unlim-sub';
                uSub.textContent = p.unlimitedDays === 30 ? 'Mwezi 1 · Hati bila kikomo' : `Siku ${p.unlimitedDays} · Hati bila kikomo`;
                left.append(uTitle, uSub);

                const right = document.createElement('div');
                right.style.textAlign = 'right';
                const uPrice = document.createElement('div');
                uPrice.className = 'unlim-price mono';
                uPrice.textContent = `TZS ${Number(p.amountTzs || 0).toLocaleString()}`;
                const uSel = document.createElement('div');
                uSel.style.fontSize = '0.72rem';
                uSel.style.fontWeight = '600';
                uSel.style.color = sel ? '#fcd34d' : '#64748b';
                uSel.textContent = sel ? 'Umechagua' : 'Chagua';
                right.append(uPrice, uSel);

                const uIco = document.createElement('span');
                uIco.className = 'unlim-ico';
                uIco.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18.2 8.2a4 4 0 1 0 0 7.6c2.4-1.5 3.6-5.2 5.4-3.8M5.8 15.8a4 4 0 1 1 0-7.6c3.2 2 5 7.6 12.4 7.6"/></svg>';
                uBtn.append(uIco, left, right);
                unlimGrid.appendChild(uBtn);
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
        blEmblemImg.src = 'data:image/png;base64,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';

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
            if (document.querySelector('link[href*="app.full.css"]')) return Promise.resolve();
            return new Promise(ok => {
                const l = document.createElement('link');
                l.rel = 'stylesheet'; l.href = window.KP_FULLCSS_SRC || '/css/app.full.css';
                l.onload = l.onerror = () => ok();
                const base = document.querySelector('link[href^="/css/app.css"]');
                if (base) base.after(l); else document.head.appendChild(l);
            });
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
