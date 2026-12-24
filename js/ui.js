
    (function () {
        const $ = id => document.getElementById(id);
        const I = (d, n) => '<svg width="' + (n || 22) + '" height="' + (n || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
        const SERVICES = [
            { k: 'tin', t: 'TIN Certificate', s: 'Jaza taarifa kisha Generate', c: 'blue', i: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>' },
            { k: 'bl', t: 'Business License', s: 'Jaza taarifa kisha Generate', c: 'green', i: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>' },
            { k: 'sticker', t: 'Sticker', s: 'Lipa Namba na Uwakala (M-Pesa, Mixx, Halopesa, Airtel)', c: 'orange', i: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M20 17v3h-3"/>' },
            { k: 'nida', t: 'Copy ya NIDA', s: 'Kitambulisho mbele, nyuma na A4', c: 'blue', i: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2.2 3-2.2s2.5.7 3 2.2M14 9.5h4M14 12.5h4"/>' },
            { k: 'cardcopy', t: 'Nakala ya Kadi', s: 'NHIF, Mpiga Kura, Leseni, Gari (A4)', c: 'teal', i: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M7 15h4"/>' },
            { k: 'wakala', t: 'Bando la Wakala', s: 'Bango la mitandao yote + Standee + QR', c: 'rose', i: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
            { k: 'nauli', t: 'Stika ya Nauli', s: 'Bodaboda, Bajaji, Taxi, Daladala + QR', c: 'amber', i: '<circle cx="6.5" cy="16.5" r="3"/><circle cx="17.5" cy="16.5" r="3"/><path d="M6.5 16.5L10 9h5l2.5 7.5M10 9L8 6"/>' },
            { k: 'tozo', t: 'Bango la Tozo', s: 'Jedwali la tozo linaloharirika (A4)', c: 'slate', i: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/>' },
            { k: 'passport', t: 'Passport Size', s: 'Ondoa BG, Suti, Ajira/HESLB/TCU + A4', c: 'sky', i: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 18c1-2.5 3-3.5 5-3.5s4 1 5 3.5"/>' },
            { k: 'sigstamp', t: 'Sahihi & Muhuri', s: 'Transparent PNG bila background', c: 'indigo', i: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>' },
            { k: 'idcard', t: 'Kadi ya Kazi / VICOBA', s: 'CR80 Mbele & Nyuma + A4 8-up Duplex', c: 'emerald', i: '<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="11" r="2.2"/><path d="M5 16c.8-1.5 1.9-2 3-2s2.2.5 3 2M14 9h5M14 13h4"/>' },
            { k: 'wallet', t: 'Buy Coins', s: 'Vifurushi na Unlimited', c: 'blue', i: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>' },
            { k: 'notif', t: 'Arifa', s: 'Offer na taarifa mpya', c: 'green', i: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>' },
            { k: 'profile', t: 'Profile', s: 'Akaunti na historia yako', c: 'orange', i: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' }
        ];
        let mode = 'create';
        window.oeOpenSheet = function (m) {
            mode = m;
            const u = typeof currentUser !== 'undefined' ? currentUser : null;
            $('oeSheetT').textContent = m === 'search' ? 'Tafuta' : (u && (u.fullName || u.name)) || 'KarataPro';
            $('oeSheetT').parentNode.parentNode.dataset.in = $('oeSheetT').textContent.charAt(0).toUpperCase();
            $('oeSheetS').textContent = m === 'search' ? '' : !u ? 'Chagua huduma' : u.isAdmin ? 'Admin · huduma zote bure' : u.isUnlimited ? 'Unlimited' : 'Salio: coins ' + (Number(u.coins) || 0);
            $('oeSheetBg').classList.toggle('center', m !== 'search' && m !== 'create');
            $('oeSheetBg').classList.toggle('side', m === 'create');
            const inp = $('oeSearchIn'); inp.style.display = m === 'search' ? '' : 'none'; inp.value = '';
            oeRenderSheet();
            $('oeSheetBg').classList.add('open');
            if (m === 'search') setTimeout(() => { try { inp.focus(); } catch (e) {} }, 80);
        };
        window.oeCloseSheet = function () { $('oeSheetBg').classList.remove('open'); };
        window.oeRenderSheet = function () {
            const q = $('oeSearchIn').value.trim().toLowerCase();
            const list = SERVICES.filter(x => (x.k !== 'notif' || (typeof currentUser !== 'undefined' && currentUser)) && (mode === 'search' || ['tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard'].includes(x.k)) && (!q || (x.t + ' ' + x.s).toLowerCase().includes(q)));
            const box = $('oeSheetList');
            box.textContent = '';
            if (!list.length) { const d = document.createElement('div'); d.className = 'oe-empty'; d.textContent = 'Hakuna huduma iliyopatikana.'; box.appendChild(d); return; }
            if (mode === 'create') { drawer(box); return; }
            list.forEach(x => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'oe-li ' + x.c;
                b.innerHTML = '<span class="oe-lico">' + I(x.i, 22) + '</span><span><b></b><small></small></span>' + I('<path d="m9 6 6 6-6 6"/>', 18);
                b.querySelector('b').textContent = x.t; b.querySelector('small').textContent = x.s;
                b.onclick = () => { oeCloseSheet(); switchView(x.k); window.scrollTo(0, 0); };
                box.appendChild(b);
            });
        };
        /* Menyu ya + (mtindo wa kadi): kurasa na huduma zote */
        function drawer(box) {
            const u = typeof currentUser !== 'undefined' ? currentUser : null, now = document.body.dataset.v || 'home';
            const find = k => SERVICES.find(x => x.k === k);
            const add = (label, icon, run, cls) => {
                const b = document.createElement('button'); b.type = 'button'; b.className = 'oe-li dm' + (cls ? ' ' + cls : '');
                b.innerHTML = '<span class="oe-lico">' + icon + '</span><b></b>'; b.querySelector('b').textContent = label;
                b.onclick = () => { oeCloseSheet(); run(); }; box.appendChild(b);
            };
            const go = k => () => { switchView(k); window.scrollTo(0, 0); };
            const item = (k, label, icon) => add(label, icon, go(k), now === k ? 'on' : '');
            const cta = document.createElement('button'); cta.type = 'button'; cta.className = 'dm-cta';
            cta.textContent = u ? 'Nunua Coins' : 'Fungua Akaunti';
            cta.onclick = () => { oeCloseSheet(); if (u) go('wallet')(); else openAuthModal('register'); };
            box.appendChild(cta);
            item('home', 'Nyumbani', I('<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>', 18));
            SERVICES.filter(x => !['wallet', 'notif', 'profile'].includes(x.k)).forEach(x => item(x.k, x.t, I(x.i, 18)));
            box.appendChild(document.createElement('hr'));
            item('wallet', 'Buy Coins', '<span class="mcoin"></span>');
            if (find('profile')) item('profile', 'Profile', I(find('profile').i, 18));
            if (u && find('notif')) item('notif', 'Arifa', I(find('notif').i, 18));
            add('Contact', I('<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', 18), () => openContactModal(), 'call');
        }
        document.addEventListener('keydown', e => { if (e.key === 'Escape') oeCloseSheet(); });

        /* ===== Home: huduma zote zinapita moja moja kila sekunde 3 ===== */
        (function () {
            const box = document.querySelector('#kpHub .kp-hg'); if (!box) return;
            const COL = { tin: '#4f46e5', bl: '#059669', sticker: '#ea580c', nida: '#9333ea', cardcopy: '#0f766e', wakala: '#be123c', nauli: '#b45309', tozo: '#334155', passport: '#0369a1', sigstamp: '#4338ca', idcard: '#0e7490' };
            const list = SERVICES.filter(x => COL[x.k]); let n = 0;
            box.innerHTML = '<button type="button" class="kp-slide"></button>';
            const b = box.firstChild;
            function show() {
                const x = list[n % list.length];
                const price = Array.from(document.querySelectorAll('[data-k="' + x.k + '"]')).find(e => !b.contains(e));
                b.style.setProperty('--s', COL[x.k]);
                b.innerHTML = '<span class="ks-orb"></span><span class="ks-orb two"></span><span class="ks-mark">' + I(x.i, 120) + '</span><span class="ks-num">' + (n % list.length + 1) + '/' + list.length + '</span><span class="ks-in"><span class="ks-top"><i>' + I(x.i, 24) + '</i><span><small>UNAHITAJI</small><b></b></span></span><span class="ks-d"></span>'
                    + '<span class="ks-f"><em></em><strong>Bofya kutengeneza →</strong></span></span><span class="ks-bar"></span><span class="ks-dots">' + list.map((y, k) => '<u' + (k === n % list.length ? ' class="on"' : '') + '></u>').join('') + '</span>';
                b.querySelector('b').textContent = x.t; b.querySelector('.ks-d').textContent = x.s;
                b.querySelector('em').textContent = price ? price.textContent : '';
                b.onclick = () => { if (swiped) { swiped = false; return; } switchView(x.k); window.scrollTo(0, 0); };
            }
            function clock() {
                const e = $('kpHubClock'); if (!e) return;
                const d = new Date(); e.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            }
            let swiped = false, x0 = null, timer;
            const play = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden && x0 === null) { n++; show(); } }, 5000); };
            b.addEventListener('pointerdown', e => { x0 = e.clientX; swiped = false; });
            b.addEventListener('pointerup', e => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { swiped = true; n = (n + (d < 0 ? 1 : list.length - 1)) % list.length; show(); play(); } });
            b.addEventListener('pointercancel', () => { x0 = null; });
            show(); clock(); play(); setInterval(clock, 1000);
        })();

        /* ===== Home mpya: salamu + matangazo (carousel) ===== */
        const K = id => document.getElementById(id);
        const KH_BG = ['ocean', 'emerald', 'sunset', 'berry', 'night', 'gold'];
        const KH_DEFAULTS = [
            { id: 'd1', type: 'text', bg: 'ocean', title: 'Karibu! 👋', text: 'Fanya biashara yako kwa urahisi na haraka', button: 'Tuma Huduma', link: '#create' },
            { id: 'd2', type: 'text', bg: 'berry', title: 'Jisajili Leo 📝', text: 'Fungua akaunti kwa sekunde 30 kisha anza kutengeneza hati zako.', button: 'Jisajili', link: '#register' },
            { id: 'd3', type: 'text', bg: 'emerald', title: 'Lipa kwa Simu 📱', text: 'M-Pesa, Mixx, Halopesa na Airtel — salio linaingia papo hapo.', button: 'Nunua Coins', link: '/?view=wallet' }
        ];
        const KH_ICON_PLAY = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
        const KH_ICON_ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
        const KH_ICON_MUTE = '<svg class="s-off" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg><svg class="s-on" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
        const khEl = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
        const khUrl = u => { u = String(u || '').trim(); return (/^https?:\/\//i.test(u) || (u.charAt(0) === '/' && u.charAt(1) !== '/')) ? u : ''; };
        const khLinkOk = u => { u = String(u || '').trim(); return (/^(https?:\/\/|tel:|mailto:)/i.test(u) || (u.charAt(0) === '/' && u.charAt(1) !== '/') || u === '#register' || u === '#login' || u === '#create') ? u : ''; };
        const khYt = u => { const m = String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
        const khVimeo = u => { const m = String(u).match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? m[1] : ''; };
        let khFrameOn = false;

        function khGo(link) {
            const m = String(link).match(/^\/\?view=([a-z]+)$/i);
            if (m) { switchView(m[1]); window.scrollTo(0, 0); return; }
            if (link === '#register') { openAuthModal('register'); return; }
            if (link === '#login') { openAuthModal('login'); return; }
            if (link === '#create') { oeOpenSheet('create'); return; }
            if (/^(tel:|mailto:)/i.test(link) || link.charAt(0) === '/') { location.href = link; return; }
            window.open(link, '_blank', 'noopener');
        }
        function khBind(a, link) {
            a.href = link.charAt(0) === '#' ? '#' : link;
            if (/^https?:/i.test(link)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
            a.addEventListener('click', e => { if (a.target === '_blank') return; e.preventDefault(); khGo(link); });
        }
        function khStopFrames() {
            document.querySelectorAll('#khTrack .kh-frame').forEach(f => f.remove());
            khFrameOn = false;
        }

        /* Inajenga slaidi moja. opt.preview = admin preview (hakuna video inayocheza, hakuna link) */
        window.khBuildSlide = function (ad, opt) {
            opt = opt || {};
            /* Matangazo ni picha na maandishi tu (video ziliondolewa kuokoa egress ya Supabase) */
            const type = (ad.type === 'image' || ad.type === 'video') && khUrl(ad.image) ? 'image' : 'text';
            const s = khEl('div', 'kh-slide ' + (type === 'text' ? 'is-text' : 'is-media'));
            s.dataset.bg = KH_BG.indexOf(ad.bg) >= 0 ? ad.bg : 'ocean';
            s.dataset.type = type;
            const img = khUrl(ad.image), link = khLinkOk(ad.link);
            const hasTxt = !!(ad.title || ad.text || ad.button);
            // Picha inaonekana yote; nyuma yake ni nakala yenye ukungu ili pasibaki nafasi tupu
            if (type === 'image' && img) {
                const bl = khEl('div', 'kh-blur'); bl.style.backgroundImage = 'url("' + String(img).replace(/["\\\n]/g, encodeURIComponent) + '")'; s.appendChild(bl);
            }
            if (hasTxt) s.classList.add('has-txt');

            if (type === 'image' && img) {
                const i = khEl('img', 'kh-media'); i.alt = ad.title || 'Tangazo'; i.decoding = 'async'; i.onerror = () => i.remove(); i.src = img;
                if (!opt.preview) i.loading = 'lazy';
                s.appendChild(i);
            }
            if (type !== 'text' && hasTxt) s.appendChild(khEl('div', 'kh-scrim'));
            if (link && !opt.preview) {
                const a = khEl('a', 'kh-hit'); a.setAttribute('aria-label', ad.title || 'Fungua tangazo'); khBind(a, link); s.appendChild(a);
            }
            if (hasTxt) {
                const b = khEl('div', 'kh-body');
                if (ad.title) b.appendChild(khEl('h2', '', ad.title));
                if (ad.text) b.appendChild(khEl('p', '', ad.text));
                if (ad.button) {
                    const c = khEl(link && !opt.preview ? 'a' : 'span', 'kh-cta');
                    c.appendChild(document.createTextNode(ad.button));
                    c.insertAdjacentHTML('beforeend', KH_ICON_ARROW);
                    if (link && !opt.preview) khBind(c, link);
                    b.appendChild(c);
                }
                s.appendChild(b);
            }
            return s;
        };

        (function () {
            const track = K('khTrack'), dots = K('khDots');
            if (!track) return;
            let list = [], idx = 0, timer = null, hold = 0, io = null, sig = '', usingDef = false;
            const show = items => { usingDef = items === KH_DEFAULTS; render(items); };

            function mark(i) {
                idx = i;
                dots.querySelectorAll('button').forEach((d, n) => d.classList.toggle('on', n === i));
                if (khFrameOn) khStopFrames();
                track.querySelectorAll('.kh-slide').forEach((s, n) => { if (n !== i) silence(s.querySelector('video.kh-media')); });
            }
            function silence(v) {
                if (!v) return;
                v.muted = true; v.loop = true;
                const b = v.parentNode.querySelector('.kh-mute'); if (b) b.classList.remove('on');
            }
            /* Video yenye sauti imeisha: irudi kimya, kisha nenda tangazo linalofuata */
            function listening() {
                const s = track.children[idx], v = s && s.querySelector('video.kh-media');
                return !!(v && !v.muted && !v.ended && !v.error);
            }
            function go(i) { track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); }
            function schedule() {
                clearTimeout(timer);
                if (list.length < 2) return;
                const cur = list[idx] || {};
                timer = setTimeout(() => {
                    const visible = track.offsetParent !== null && !document.hidden;
                    if (visible && !khFrameOn && !listening() && Date.now() > hold) go((idx + 1) % list.length);
                    schedule();
                }, cur.type === 'video' ? 12000 : (cur.type === 'event' ? 7000 : 5500));
            }
            function observe() {
                if (io) io.disconnect();
                if (!('IntersectionObserver' in window)) return;
                io = new IntersectionObserver(es => es.forEach(e => {
                    const v = e.target.querySelector('video.kh-media'); if (!v) return;
                    if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
                }), { root: track, threshold: 0.6 });
                track.querySelectorAll('.kh-slide').forEach(s => io.observe(s));
            }
            let base = [], extras = [];
            const evKey = () => extras.map(e => e.dataset.evid || e.id || '').join(',');
            function render(items) {
                base = items;
                /* Kadi za matukio (Christmas n.k.) zinapita kwenye slideshow pamoja na matangazo: zinakuja kwanza */
                const all = extras.map(el => ({ type: 'event', el })).concat(items);
                const s2 = JSON.stringify(items) + '|' + evKey();
                if (s2 === sig) return;
                sig = s2; list = all; idx = 0; khFrameOn = false;
                track.textContent = ''; dots.textContent = '';
                all.forEach((a, i) => {
                    track.appendChild(a.type === 'event' ? a.el : window.khBuildSlide(a, { eager: i === 0 }));
                    const d = khEl('button'); d.type = 'button'; d.setAttribute('aria-label', a.type === 'event' ? 'Tukio' : 'Tangazo ' + (i + 1));
                    d.addEventListener('click', () => { hold = Date.now() + 9000; go(i); });
                    dots.appendChild(d);
                });
                dots.style.display = all.length > 1 ? 'flex' : 'none';
                track.scrollLeft = 0; mark(0); observe(); schedule();
            }
            /* evgift.js inaita hii: kadi moja, orodha ya kadi, au null kuziondoa zote */
            window.khPinSlide = function (arg) {
                const next = !arg ? [] : (Array.isArray(arg) ? arg.filter(Boolean) : [arg]);
                if (next.length === extras.length && next.every((el, i) => el === extras[i])) return;
                extras = next; sig = ''; render(base);
            };
            track.addEventListener('kh:done', e => {
                const v = e.target; silence(v);
                if (list.length > 1) { hold = 0; go((idx + 1) % list.length); }
                else { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
            });
            track.addEventListener('scroll', () => {
                const w = track.clientWidth; if (!w) return;
                const i = Math.round(track.scrollLeft / w);
                if (i !== idx && i >= 0 && i < list.length) { mark(i); schedule(); }
            }, { passive: true });
            ['touchstart', 'pointerdown', 'wheel'].forEach(ev => track.addEventListener(ev, () => { hold = Date.now() + 9000; }, { passive: true }));

            window.khLoadAds = async function () {
                try {
                    const r = await fetch('/api/ads', { credentials: 'same-origin' });
                    if (!r.ok) return;
                    const d = await r.json();
                    const items = (d.ads || []).filter(a => a && a.active !== false);
                    try { localStorage.setItem('kp_ads_v1', JSON.stringify(items)); } catch (e) {}
                    show(items.length ? items : KH_DEFAULTS);
                } catch (e) { /* offline: tunabaki na tulichonacho */ }
            };

            let cached = null;
            try { cached = JSON.parse(localStorage.getItem('kp_ads_v1') || 'null'); } catch (e) {}
            show(Array.isArray(cached) && cached.length ? cached : KH_DEFAULTS);
            window.khRerenderDefaults = function () { if (usingDef) render(KH_DEFAULTS); };
            window.khLoadAds();
        })();

        /* Salamu (kwenye slaidi ya kwanza ya kawaida) */
        let greet = 'Karibu! 👋';
        window.oeHomeSync = function (u) {
            greet = u ? 'Karibu tena! 👋' : 'Karibu! 👋';
            KH_DEFAULTS[0].title = greet;
            if (window.khRerenderDefaults) window.khRerenderDefaults();
            const gh = $('owGuestHint'); if (gh) gh.style.display = u ? 'none' : 'flex';
        };
        (function () {
            const pc = $('payCard'), cta = $('owCta'); if (!pc || !cta) return;
            cta.onclick = () => pc.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if ('IntersectionObserver' in window) new IntersectionObserver(es => cta.classList.toggle('hide', es[0].isIntersecting), { threshold: 0.15 }).observe(pc);
        })();
        try { if (typeof currentUser !== 'undefined') window.oeHomeSync(currentUser); } catch (e) {}
    })();
    