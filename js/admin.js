        let adminReady = false, aPk = [], aCur = '', aCache = {}, aPayF = '', aPays = [], aUsrs = [], aT = null, aEdit = -1, aDocF = '', aDocs = [], aDocCounts = null, aTrashN = 0;
        const $a = id => document.getElementById(id);
        const AI = {
            users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
            phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
            chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l1.9-5.5A8.4 8.4 0 1 1 21 11.5z"/>',
            coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.4-1-1.4-1.5-2.8-1.5-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2.1 2.8.8 2.8 2.1-1.2 2-2.8 2c-1.5 0-2.5-.6-2.9-1.6M12 6v1.7M12 16.3V18"/>',
            chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
            card: '<rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/><path d="M6 15h4"/>',
            bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
            shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
            sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
            dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
            ban: '<circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>',
            cash: '<rect x="2" y="6" width="20" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>',
            ok: '<polyline points="20 6 9 17 4 12"/>', wait: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
            fail: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
            doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
            search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.6" y2="16.6"/>',
            inf: '<path d="M18.2 7.8a4.6 4.6 0 1 0 0 8.4c2.4 0 4-3 4-4.2s-1.6-4.2-4-4.2c-3.4 0-5.2 8.4-8.6 8.4a4.2 4.2 0 1 1 0-8.4"/>',
            plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
            trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
            save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
            gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
            bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
            send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
            unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
            power: '<path d="M18.4 6.6a9 9 0 1 1-12.8 0"/><line x1="12" y1="2" x2="12" y2="12"/>',
            back: '<polyline points="15 18 9 12 15 6"/>', next: '<polyline points="9 18 15 12 9 6"/>',
            brief: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
            tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><path d="M7 7h.01"/>',
            idc: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 10h4M14 14h3"/>'
        };
        const aIc = (n, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + AI[n] + '</svg>';
        const aLoader = () => '<div class="a-loader"><div class="a-spin"></div></div>';
        const aSkel = n => Array.from({ length: n }, () => '<div class="a-skel"></div>').join('');
        const AV = ['linear-gradient(135deg,#7c3aed,#db2777)', 'linear-gradient(135deg,#0ea5e9,#6366f1)', 'linear-gradient(135deg,#059669,#84cc16)', 'linear-gradient(135deg,#f59e0b,#ef4444)', 'linear-gradient(135deg,#db2777,#f97316)', 'linear-gradient(135deg,#06b6d4,#2563eb)'];
        const avBg = s => AV[[...String(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length];
        const tzs = n => Number(n || 0).toLocaleString('en-US');
        async function adminApi(path, method, body) {
            const r = await fetch('/api/admin' + path, { method: method || 'GET', headers: authHeaders(body ? { 'Content-Type': 'application/json' } : {}), credentials: 'include', body: body ? JSON.stringify(body) : undefined });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(d.error || 'Imeshindwa.');
            return d;
        }
        function aToast(m, bad) { const t = $a('aToast'); t.textContent = m; t.className = bad ? 'bad' : 'ok'; t.style.display = 'block'; clearTimeout(aToast.t); aToast.t = setTimeout(() => { t.style.display = 'none'; }, 2500); }
        async function aRun(fn) { try { await fn(); } catch (e) { aToast(e.message, 1); } }
        function aMoreMenu() {
            const meta = { ads: ['Matangazo', 'Slaidi za Home', 330], services: ['Huduma', 'TIN, Leseni, Sticker, NIDA — bure', 300], prices: ['Bei', 'Bei za coins na packages', 224], offer: ['Offer', 'Punguzo na zawadi', 28], events: ['Matukio', 'Christmas, Mwaka Mpya na sikukuu', 340], push: ['Arifa', 'Tuma arifa kwa watumiaji', 45], send: ['Tuma', 'Ujumbe na zawadi kwa wengi', 280], dalipay: ['Mipangilio', 'Mipangilio yote ya app', 160] };
            const tiles = [...document.querySelectorAll('.a-tabs button[data-more]')].map(b => {
                const t = b.dataset.atab, m = meta[t] || [b.textContent.trim(), '', 224];
                const ic = b.querySelector('svg') ? b.querySelector('svg').outerHTML.replace('width="16" height="16"', 'width="24" height="24"') : '';
                return '<button type="button" class="am-tile' + (aCur === t ? ' on' : '') + '" style="--h:' + m[2] + '" onclick="aClose();adminShow(\'' + t + '\')"><span class="am-ico">' + ic + '</span><b>' + esc(m[0]) + '</b><small>' + esc(m[1]) + '</small></button>';
            }).join('');
            aOpen('<div class="am-wrap"><h4>Zaidi</h4><div class="am-grid">' + tiles + '</div></div>');
        }
        function aOpen(html) { $a('aSheet').innerHTML = html; $a('aSheetBg').classList.add('open'); document.body.style.overflow = 'hidden'; }
        function aClose() { $a('aSheetBg').classList.remove('open'); document.body.style.overflow = ''; }
        /* Custom confirm — inachukua nafasi ya confirm() ya browser. Matumizi: if (!await aConfirm({ title, msg, ok, tone, icon })) return; */
        let aCfRes = null;
        function aCfDone(v) { const bg = $a('aCfBg'); if (!bg.classList.contains('open')) return; bg.classList.remove('open'); const r = aCfRes; aCfRes = null; if (r) r(v); }
        function aConfirm(o) {
            o = o || {};
            if (aCfRes) aCfDone(false);
            const tone = o.tone || 'red';
            $a('aCf').className = 'a-cf ' + tone;
            $a('aCfI').innerHTML = aIc(o.icon || 'trash', 26);
            $a('aCfT').textContent = o.title || 'Una uhakika?';
            $a('aCfM').textContent = o.msg || '';
            $a('aCfNo').textContent = o.cancel || 'Ghairi';
            const y = $a('aCfYes'); y.textContent = o.ok || 'Ndiyo';
            y.className = 'a-btn ' + (tone === 'red' ? 'r' : tone === 'orange' ? 'o' : tone === 'green' ? 'g' : 'v');
            $a('aCfBg').classList.add('open');
            setTimeout(() => y.focus(), 30);
            return new Promise(res => { aCfRes = res; });
        }
        $a('aCfNo').onclick = () => aCfDone(false);
        $a('aCfYes').onclick = () => aCfDone(true);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && $a('aCfBg').classList.contains('open')) { e.stopPropagation(); aCfDone(false); } }, true);
        function adminInit() { if (adminReady) return; adminReady = true; let t = 'stats'; try { t = sessionStorage.getItem('malimi_admin_tab') || 'stats'; } catch (e) {} adminShow(['stats', 'pay', 'users', 'chat', 'services', 'prices', 'offer', 'events', 'ads', 'push', 'send', 'dalipay'].includes(t) ? t : 'stats'); }
        const A_PAGES = { stats: ['Muhtasari', 'Hali ya biashara yako'], pay: ['Miamala', 'Malipo yote ya wateja'], users: ['Watumiaji', 'Tafuta na simamia akaunti'], chat: ['Chat', 'Mazungumzo na wateja'], services: ['Huduma', 'Tengeneza hati na washa matengenezo'], prices: ['Bei', 'Coins na vifurushi'], offer: ['Offer', 'Punguzo na zawadi'], events: ['Matukio', 'Sikukuu na muonekano wake'], ads: ['Matangazo', 'Slaidi za Home'], push: ['Arifa', 'Tuma arifa za simu'], send: ['Tuma', 'Ujumbe na zawadi kwa wengi'], dalipay: ['Mipangilio', 'Mipangilio ya app'] };
        function aPageHead(tab) {
            $a('adminApp').dataset.page = tab;
            const el = $a('aPageHd'), p = A_PAGES[tab]; if (!el) return;
            el.hidden = !p;
            $a('adminApp').dataset.page = tab;
            const src = document.querySelector('.a-tabs button[data-atab="' + tab + '"] svg'), ic = src ? src.outerHTML : '';
            if (p) el.innerHTML = '<i>' + ic + '</i><div><h2>' + p[0] + '</h2><p>' + p[1] + '</p></div>' + (tab === 'users' ? '<button type="button" onclick="aUsersCsv()">CSV</button>' : '') + '<button type="button" aria-label="Pakia upya" onclick="adminShow(aCur)">↻</button>';
        }
        function aUsersCsv() {
            if (!aUsrs || !aUsrs.length) return aToast('Hakuna watumiaji wa kupakua.', 1);
            const q = v => { let t = String(v == null ? '' : v); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
            const rows = [['ID', 'Jina', 'Simu', 'Barua pepe', 'Coins', 'Unlimited', 'Amezuiwa']].concat(aUsrs.map(u => [u.id, u.full_name, localPhone(u.phone), u.email, u.coins, u.isUnlimited ? 'Ndiyo' : 'Hapana', u.is_blocked ? 'Ndiyo' : 'Hapana']));
            const l = document.createElement('a');
            l.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }));
            l.download = 'watumiaji.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
            aToast('Watumiaji ' + aUsrs.length + ' walioonyeshwa wamepakuliwa.');
        }
        function aMenuFind(v) {
            v = v.trim().toLowerCase();
            document.querySelectorAll('.a-tabs button[data-atab]').forEach(b => { b.hidden = !!v && !(b.textContent + ' ' + (A_PAGES[b.dataset.atab] || []).join(' ')).toLowerCase().includes(v); });
            document.querySelectorAll('.a-tabs .a-grp').forEach(g => { g.hidden = !!v; });
        }
        function adminShow(tab) {
            aCur = tab;
            aPageHead(tab);
            try { sessionStorage.setItem('malimi_admin_tab', tab); } catch (e) {}
            if (tab !== 'chat') { clearInterval(aC.timer); clearInterval(aC.listTimer); }
            document.querySelectorAll('[data-atab]').forEach(b => b.classList.toggle('active', b.dataset.atab === (tab === 'docs' ? 'stats' : tab)));
            window.scrollTo(0, 0);
            const mb = document.getElementById('aMoreBtn'); if (mb) mb.classList.toggle('active', !!document.querySelector('.a-tabs button[data-more].active'));
            ({ stats: aStats, pay: aPay, users: aUsers, chat: aChat, services: aServices, prices: aPrices, offer: aOffer, events: aSkTab, ads: aAds, push: aPush, send: aSend, dalipay: aDalipay, docs: aDocsView })[tab]();
        }

        /* ---------- Muhtasari ---------- */
        function aStatsDraw(d) {
            const pay = f => "aPayF='" + f + "';adminShow('pay')";
            const money = (l, v) => '<div><small>' + l + '</small><b>' + tzs(v || 0) + '</b></div>';
            const tile = (k, ic, l, v, go) => '<button type="button" class="dh-t ' + k + '" onclick="' + go + '"><i>' + aIc(ic, 16) + '</i><b>' + tzs(v) + '</b><small>' + l + '</small></button>';
            const names = { tin: 'TIN', bl: 'Leseni', sticker: 'Sticker', nida: 'NIDA', cardcopy: 'Nakala Kadi', wakala: 'Wakala', nauli: 'Nauli', tozo: 'Tozo', passport: 'Passport', sigstamp: 'Sahihi', idcard: 'ID Kadi' };
            const sv = d.services || {}, total = Object.values(sv).reduce((a, b) => a + b, 0) || 1;
            const kpi = (l, v, c) => '<p class="' + c + '"><b>' + tzs(v || 0) + '</b><small>' + l + '</small></p>';
            const svCol = { tin: '#2563eb', bl: '#05875f', sticker: '#d9480f', nida: '#8b30e8', cardcopy: '#0f766e', wakala: '#be123c', nauli: '#b45309', tozo: '#334155', passport: '#0369a1', sigstamp: '#3730a3', idcard: '#047857' };
            const svOrder = Object.keys(names).sort((x, y) => (sv[y] || 0) - (sv[x] || 0));
            const rec = (d.recent || []).map(r => '<div class="dh-rc"><span class="dh-rci">' + aIc('ok', 15) + '</span><div><b>' + esc(r.label || 'Malipo') + '</b><small>' + esc(fmtDate(r.at, true)) + '</small></div><em>+' + tzs(r.amount) + '</em></div>').join('');
            const free = (k, t, c) => '<button type="button" class="dh-f" style="--c:' + c + '" onclick="admSvcOpen(\'' + k + '\')"><b>' + t + '</b><small>Bure</small></button>';
            window._wd = d; const wdAv = Math.max(0, (d.revenue || 0) - (d.withdrawn || 0)), wdPc = d.revenue > 0 ? Math.min(100, Math.round((d.withdrawn || 0) / d.revenue * 100)) : 0; $a('adminBody').innerHTML = '<div class="dh">' + '<section class="dh-hero dh-slim"><div class="dh-top"><div><small>Salio lililopo</small><h2><span class="dh-cur">TZS</span>' + tzs(wdAv) + '</h2></div><button type="button" class="dh-wb" onclick="aWdOpen()">' + aIc('cash', 17) + 'Toa pesa</button></div>'
                + '<div class="dh-pg"><i style="width:' + wdPc + '%"></i></div><p class="dh-pl">Imetolewa TZS ' + tzs(d.withdrawn || 0) + ' (' + wdPc + '%) kati ya ' + tzs(d.revenue || 0) + '</p>'
                + '<div class="dh-3">' + money('Leo', d.today) + money('Siku 7', d.week) + money('Siku 30', d.month) + '</div></section>'
                + '<section class="dh-todo"><h4>Yanahitaji hatua</h4>' + [['Yanayosubiri', d.pending, pay('pending')], ['Yaliyoshindwa', d.failed, pay('failed')], ['Chat mpya', aC.unread, "adminShow('chat')"]].map(x => '<button type="button" class="' + (x[1] ? 'hot' : '') + '" onclick="' + x[2] + '"><b>' + tzs(x[1] || 0) + '</b><small>' + x[0] + '</small></button>').join('') + '</section><section class="dh-rev" id="aRev"></section>'
                + '<section class="dh-kpi">' + kpi('Wapya leo', d.newToday, 'k1') + kpi('Wapya siku 7', d.newWeek, 'k2') + kpi('Hati leo', d.docsToday, 'k3') + kpi('Unlimited hai', d.unlimitedActive, 'k4') + '</section>'
                + '<section class="dh-fs"><h4>Tengeneza hati (Bure kwa admin)</h4><div>' + free('tin', 'TIN', '#2563eb') + free('bl', 'Leseni', '#05875f') + free('sticker', 'Sticker', '#d9480f') + free('nida', 'NIDA', '#8b30e8') + free('cardcopy', 'Nakala Kadi', '#0f766e') + free('wakala', 'Wakala', '#be123c') + free('nauli', 'Nauli', '#b45309') + free('tozo', 'Tozo', '#334155') + free('passport', 'Passport', '#0369a1') + free('sigstamp', 'Sahihi', '#3730a3') + free('idcard', 'ID Kadi', '#047857') + '</div></section>'
                + '<div class="dh-grid">' + tile('b', 'users', 'Watumiaji', d.users, "adminShow('users')") + tile('g', 'ok', 'Yamekamilika', d.completed, pay('completed')) + tile('v', 'doc', 'Hati', d.documents, "adminShow('docs')")
                + tile('r', 'ban', 'Waliozuiwa', d.blocked, "auF='blocked';adminShow('users')") + '</div>'
                + '<section class="dh-sv2"><h4>Huduma zinazotumika <small>Hati ' + tzs(total === 1 && !Object.values(sv).some(Boolean) ? 0 : total) + '</small></h4>' + svOrder.map(k => { const v = sv[k] || 0, pc = Math.round(v / total * 100); return '<div class="dh-sr"><span>' + names[k] + '</span><i><u style="width:' + Math.max(v ? 4 : 0, pc) + '%;background:' + svCol[k] + '"></u></i><b>' + pc + '% · ' + tzs(v) + '</b></div>'; }).join('') + '</section>'
                + '<section class="dh-rcs"><div class="dh-rch"><h4>Malipo ya hivi karibuni</h4><button type="button" onclick="aPayF=\'completed\';adminShow(\'pay\')">Yote ›</button></div>' + (rec || '<p class="dh-none">Hakuna malipo bado.</p>') + '</section>'
                + '<button type="button" class="dh-trash" onclick="' + pay('trash') + '">' + aIc('trash', 16) + '<span>Trash</span><b>' + tzs(d.trash) + '</b>' + aIc('next', 14) + '</button></div>';
            aRevDraw();
        }


        /* ---------- Uondoaji wa pesa Dalipay ---------- */
        let aWdEdit = null;   // id ya rekodi inayohaririwa (null = uondoaji mpya)
        const aWdDay = ms => new Date(Number(ms) + 10800000).toISOString().slice(0, 10);   // tarehe ya Afrika Mashariki
        function aWdOpen() { aWdEdit = null; return aWdShow(); }
        function aWdEditOpen(id) { aWdEdit = id; return aWdShow(); }
        async function aWdShow() {
            await aRun(async () => {
                const d = window._wd || {}, avail = Math.max(0, (d.revenue || 0) - (d.withdrawn || 0));
                const r = await adminApi('/withdrawals');
                window._wdItems = r.items;
                const e = aWdEdit ? r.items.find(x => x.id === aWdEdit) : null;
                if (aWdEdit && !e) aWdEdit = null;
                const max = avail + (e ? e.amount_tzs : 0), today = aWdDay(Date.now());
                const when = x => fmtDate(x.at, aWdDay(x.at) === aWdDay(x.created_at));
                const list = r.items.map(x => '<div class="wd-it' + (e && e.id === x.id ? ' on' : '') + '"><div><b>TZS ' + tzs(x.amount_tzs) + '</b><small>' + esc(when(x)) + (x.fee_tzs ? ' · ada ' + tzs(x.fee_tzs) : '') + (x.note ? ' · ' + esc(x.note) : '') + '</small></div><button type="button" class="wd-ed" onclick="aWdEditOpen(' + Number(x.id) + ')">Hariri</button><button type="button" onclick="aWdDel(' + Number(x.id) + ')">' + aIc('trash', 15) + '</button></div>').join('') || '<p class="dh-none">Hakuna uondoaji uliorekodiwa bado.</p>';
                aOpen('<div class="a-sh-head"><span class="a-ri" style="background:rgba(255,255,255,.2)">' + aIc('cash', 24) + '</span><div><h3>' + (e ? 'Hariri uondoaji' : 'Toa pesa') + '</h3><p>Salio lililopo: TZS ' + tzs(avail) + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body">'
                    + '<p style="font-size:.76rem;color:#475569;line-height:1.5;margin-bottom:12px">Ukishatoa pesa, ziandike hapa ili salio lililopo lilingane na ulichobakiza. Kiasi kinachoandikwa ni kile kinachotoka kwenye salio; ada ni taarifa tu.</p>'
                    + '<div class="wd-two"><div class="a-field"><span>Kiasi (TZS)</span><input id="wd_amt" type="number" inputmode="numeric" placeholder="Mfano 50000" value="' + (e ? e.amount_tzs : '') + '"></div>'
                    + '<div class="a-field"><span>Ada (si lazima)</span><input id="wd_fee" type="number" inputmode="numeric" placeholder="0" value="' + (e && e.fee_tzs ? e.fee_tzs : '') + '"></div></div>'
                    + '<div class="a-field"><span>Tarehe ya uondoaji</span><input id="wd_date" type="date" max="' + today + '" value="' + (e ? aWdDay(e.at) : today) + '"></div>'
                    + '<div class="a-field"><span>Maelezo (si lazima)</span><input id="wd_note" maxlength="120" placeholder="Mfano: Nimetoa kwenda M-Pesa" value="' + (e ? esc(e.note) : '') + '"></div>'
                    + '<div class="a-quick"><button type="button" onclick="$a(\'wd_amt\').value=' + max + '">Zote</button><button type="button" onclick="$a(\'wd_amt\').value=' + Math.floor(max / 2) + '">Nusu</button></div>'
                    + '<div class="a-btns"><button class="a-btn v full" onclick="aWdSave()">' + aIc('save', 16) + (e ? 'Hifadhi mabadiliko' : 'Rekodi uondoaji') + '</button></div>'
                    + (e ? '<div class="a-btns"><button class="a-btn s full" onclick="aWdOpen()">Ghairi uhariri</button></div>' : '')
                    + '<h4 class="wd-h">Historia ya uondoaji</h4>' + list + '</div>');
            });
        }
        async function aWdSave() {
            const amt = Math.round(Number($a('wd_amt').value) || 0), fee = Math.round(Number($a('wd_fee').value) || 0), note = $a('wd_note').value.trim(), date = $a('wd_date').value;
            if (amt <= 0) { aToast('Weka kiasi sahihi.', 1); return; }
            if (fee < 0 || fee > amt) { aToast('Ada haiwezi kuzidi kiasi.', 1); return; }
            const e = aWdEdit ? (window._wdItems || []).find(x => x.id === aWdEdit) : null;
            let at = null;   // null = sasa hivi
            if (date) {
                if (e && date === aWdDay(e.at)) at = e.at;                                   // tarehe haijabadilika
                else if (date === aWdDay(Date.now())) at = Date.now();
                else at = new Date(date + 'T12:00:00+03:00').getTime();
            }
            if (!await aConfirm({ title: e ? 'Hifadhi mabadiliko?' : 'Rekodi uondoaji?', msg: 'TZS ' + tzs(amt) + (e ? ' itakuwa kiasi kipya cha uondoaji huu.' : ' itatolewa kwenye salio lililopo.'), ok: e ? 'Hifadhi' : 'Rekodi', tone: 'green', icon: 'ok' })) return;
            await aRun(async () => {
                await adminApi(e ? '/withdrawals/' + e.id : '/withdrawals', e ? 'PATCH' : 'POST', { amount: amt, fee, note, at });
                aToast(e ? 'Imehifadhiwa.' : 'Imerekodiwa.'); aWdEdit = null; aClose(); aCache.stats = null; aStats();
            });
        }
        async function aWdDel(id) {
            if (!await aConfirm({ title: 'Futa rekodi hii?', msg: 'Kiasi kitarudi kwenye salio lililopo.', ok: 'Futa', tone: 'red', icon: 'trash' })) return;
            await aRun(async () => { await adminApi('/withdrawals/' + id, 'DELETE'); aWdEdit = null; aToast('Imefutwa.'); aClose(); aCache.stats = null; aStats(); });
        }

        /* ---------- Huduma (admin anatumia bure) ---------- */
        window._admSvc = false;
        function aServices() {
            const it = (k, t, sub, c, ic) => '<button type="button" class="as-c" style="--c:' + c + '" onclick="admSvcOpen(\'' + k + '\')"><i>' + aIc(ic, 22) + '</i><div><b>' + t + '</b><small>' + sub + '</small></div><em>BURE</em></button>';
            $a('adminBody').innerHTML = '<div class="as"><section class="as-h"><h2>Huduma zote</h2><p>Tengeneza hati yoyote moja kwa moja kutoka hapa. Admin hakatwi coin yoyote.</p></section>'
                + it('tin', 'TIN Certificate', 'Cheti cha TIN', '#2563eb', 'doc') + it('bl', 'Business License', 'Leseni ya biashara', '#05875f', 'doc')
                + it('sticker', 'Sticker', 'Lipa namba / wakala', '#d9480f', 'doc') + it('nida', 'Copy ya NIDA', 'Kitambulisho cha taifa', '#8b30e8', 'doc')
                + it('cardcopy', 'Nakala ya Kadi', 'NHIF, Mpiga Kura, Leseni', '#0f766e', 'doc') + it('wakala', 'Bando la Wakala', 'Poster, Standee & QR', '#be123c', 'doc')
                + it('nauli', 'Stika ya Nauli', 'Bodaboda, Bajaji, Taxi', '#b45309', 'doc') + it('tozo', 'Bango la Tozo', 'Jedwali la tozo A4', '#334155', 'doc')
                + it('passport', 'Passport Size', 'BG Remove, Suti & Portals', '#0369a1', 'doc') + it('sigstamp', 'Sahihi & Muhuri', 'Transparent PNG', '#3730a3', 'doc')
                + it('idcard', 'Kadi ya Kazi', 'CR80 + A4 Duplex PDF', '#047857', 'doc') + '</div>';
            aMaintCard();
        }
        async function aMaintCard() {
            await aRun(async () => {
                const r = await fetch('/api/maintenance', { cache: 'no-store' });
                if (!r.ok) throw new Error('Imeshindwa kusoma hali ya maintenance.');
                const st = await r.json();
                if (aCur !== 'services') return;
                const old = $a('kpMaintBox'); if (old) old.remove();
                const tile = ([k, n, c]) => '<button type="button" class="kpsw' + (st[k] ? ' off' : '') + '" style="--c:' + c + '" role="switch" aria-checked="' + !st[k] + '" aria-label="' + n + '" onclick="aMaintSet(\'' + k + '\',' + !st[k] + ')">'
                    + '<b>' + n + '</b><span><small>' + (st[k] ? 'Imezimwa' : 'Imewashwa') + '</small><i></i></span></button>';
                $a('adminBody').insertAdjacentHTML('afterbegin', '<section id="kpMaintBox"><h3>Washa / Zima huduma</h3><p>Gusa huduma kuizima wakati wa matengenezo</p><div>'
                    + [['tin', 'TIN Certificate', '#2563eb'], ['bl', 'Business License', '#05875f'], ['sticker', 'Sticker', '#d9480f'], ['nida', 'Copy ya NIDA', '#8b30e8'], ['cardcopy', 'Nakala ya Kadi', '#0f766e'], ['wakala', 'Bando la Wakala', '#be123c'], ['nauli', 'Stika ya Nauli', '#b45309'], ['tozo', 'Bango la Tozo', '#334155'], ['passport', 'Passport Size', '#0369a1'], ['sigstamp', 'Sahihi & Muhuri', '#3730a3'], ['idcard', 'Kadi ya Kazi', '#047857']].map(tile).join('') + '</div></section>');
                const oa = $a('kpMaintAll'); if (oa) oa.remove();
                const all = !!st.all, hm = st.eta > Date.now() ? ' Inatarajiwa kuisha: ' + new Date(st.eta).toLocaleTimeString('sw-TZ', { hour: '2-digit', minute: '2-digit' }) + '.' : '';
                $a('adminBody').insertAdjacentHTML('afterbegin', '<section id="kpMaintAll" class="kpma' + (all ? ' on' : '') + '"><div><b>Maintenance ya app nzima</b><small>' + (all ? 'Imewashwa. Watumiaji wa kawaida wanaona skrini ya matengenezo, wewe unaendelea kutumia app.' + hm : 'Ukiiwasha, watumiaji wote wa kawaida wanazuiwa. Admin pekee ndiye anaingia.') + '</small></div>'
                    + (all ? '' : '<textarea id="kpmaMsg" maxlength="200" placeholder="Ujumbe kwa watumiaji (si lazima)">' + esc(st.message || '') + '</textarea><select id="kpmaEta"><option value="0">Muda haujulikani</option><option value="30">Dakika 30</option><option value="60">Saa 1</option><option value="120">Saa 2</option><option value="360">Saa 6</option><option value="1440">Saa 24</option></select>')
                    + '<button type="button" onclick="aMaintAll(' + !all + ')">' + (all ? 'Zima maintenance' : 'Washa maintenance') + '</button></section>');
            });
        }
        async function aMaintAll(on) {
            if (on && !await aConfirm({ title: 'Washa maintenance?', msg: 'Watumiaji wote wa kawaida watazuiwa kutumia app hadi utakapoizima. Admin tu ndiye ataendelea.', ok: 'Washa', tone: 'red', icon: 'ban' })) return;
            const m = on ? Number($a('kpmaEta').value) || 0 : 0, msg = on ? $a('kpmaMsg').value.trim() : '';
            await aRun(async () => {
                await adminApi('/maintenance', 'PUT', { all: on, message: msg, eta: on && m ? Date.now() + m * 60000 : 0 });
                aToast(on ? 'Maintenance imewashwa.' : 'Maintenance imezimwa. App iko wazi tena.');
                await aMaintCard();
            });
        }
        async function aMaintSet(service, on) {
            await aRun(async () => {
                await adminApi('/maintenance', 'PUT', { service, on });
                aToast(on ? 'Huduma imezimwa kwa matengenezo.' : 'Huduma imewashwa.');
                await aMaintCard();
            });
        }
        function admSvcOpen(view) {
            window._admSvc = true;
            document.body.classList.add('adm-svc');
            updateUserUI();
            if (view === 'tin' || view === 'bl') startFreshDocument(view);
            switchView(view);
            window.scrollTo(0, 0);
        }
        function admSvcBack() {
            window._admSvc = false;
            document.body.classList.remove('adm-svc');
            updateUserUI();
            adminShow(aCur === 'stats' || aCur === 'services' ? aCur : 'services');
        }

        /* ---------- Grafu ya mapato ---------- */
        let aRevN = 14, aRevSel = -1;
        try { aRevN = Number(sessionStorage.getItem('malimi_rev_n')) || 14; } catch (e) {}
        function aRevRange(n) { aRevN = n; aRevSel = -1; try { sessionStorage.setItem('malimi_rev_n', n); } catch (e) {} aRevDraw(); }
        function aRevPick(i) { aRevSel = i; aRevDraw(); }
        function aRevNice(v) { if (v <= 0) return 1000; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
        function aRevShort(v) { return v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? +(v / 1e3).toFixed(1) + 'K' : String(v); }
        const A_DAYS = ['Jumapili', 'Jumatatu', 'Jumanne', 'Jumatano', 'Alhamisi', 'Ijumaa', 'Jumamosi'];
        const A_MON = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
        function aRevDraw() {
            const box = document.getElementById('aRev'), d = aCache.stats;
            if (!box || !d || !(d.series || d.daily)) { if (box) box.style.display = 'none'; return; }
            const S = d.series || Array(46).fill(0).concat(d.daily); if (d.today_day == null) d.today_day = Math.floor((Date.now() + 3 * 3600000) / 86400000);
            const n = aRevN, cur = S.slice(60 - n), prev = S.slice(60 - 2 * n, 60 - n);
            const sum = a => a.reduce((x, y) => x + y, 0), tot = sum(cur), ptot = sum(prev);
            const sel = aRevSel >= 0 && aRevSel < n ? aRevSel : n - 1;
            const dayOf = i => new Date((d.today_day - (n - 1 - i)) * 86400000);
            const lbl = i => { const x = dayOf(i); return x.getUTCDate() + ' ' + A_MON[x.getUTCMonth()]; };
            const W = 320, H = 156, L = 34, R = 6, T = 10, B = 20, pw = W - L - R, ph = H - T - B;
            const top = aRevNice(Math.max(...cur)), slot = pw / n, bw = Math.min(22, slot * 0.62);
            const y = v => T + ph - (v / top) * ph;
            const avg = tot / n;
            let g = '';
            [0, 0.5, 1].forEach(f => { const yy = y(top * f); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" class="g' + (f === 0 ? ' base' : '') + '"/><text x="' + (L - 5) + '" y="' + (yy + 3) + '" text-anchor="end" class="ax">' + aRevShort(top * f) + '</text>'; });
            const step = n <= 7 ? 1 : n <= 14 ? 2 : 5;
            cur.forEach((v, i) => {
                const cx = L + slot * i + slot / 2, x0 = cx - bw / 2, h = v > 0 ? Math.max(3, (v / top) * ph) : 0, yy = T + ph - h, r = Math.min(4, bw / 2, h);
                if (h) g += '<path class="bar' + (i === sel ? ' on' : '') + '" d="M' + x0 + ' ' + (T + ph) + 'V' + (yy + r) + 'Q' + x0 + ' ' + yy + ' ' + (x0 + r) + ' ' + yy + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ' ' + yy + ' ' + (x0 + bw) + ' ' + (yy + r) + 'V' + (T + ph) + 'Z"/>';
                else g += '<rect class="zero' + (i === sel ? ' on' : '') + '" x="' + x0 + '" y="' + (T + ph - 2) + '" width="' + bw + '" height="2" rx="1"/>';
                if ((n - 1 - i) % step === 0) g += '<text x="' + (i === n - 1 ? W - R : cx) + '" y="' + (H - 5) + '" text-anchor="' + (i === n - 1 ? 'end' : 'middle') + '" class="ax' + (i === sel ? ' on' : '') + '">' + lbl(i) + '</text>';
                g += '<rect x="' + (cx - slot / 2) + '" y="' + T + '" width="' + slot + '" height="' + (ph + B) + '" fill="transparent" onclick="aRevPick(' + i + ')" onmouseenter="aRevPick(' + i + ')" style="cursor:pointer"/>';
            });
            if (avg > 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(avg) + '" y2="' + y(avg) + '" class="avg"/>';
            const best = cur.indexOf(Math.max(...cur));
            const pct = ptot > 0 ? Math.round((tot - ptot) / ptot * 100) : null;
            const chip = pct === null ? (tot > 0 ? '<span class="dh-chip up">▲ Mpya</span>' : '') : Math.abs(pct) > 300 ? '<span class="dh-chip up">▲ +TZS ' + tzs(tot - ptot) + '</span>' : '<span class="dh-chip ' + (pct >= 0 ? 'up' : 'dn') + '">' + (pct >= 0 ? '▲ +' : '▼ ') + pct + '%</span>';
            const sd = dayOf(sel);
            box.style.display = '';
            box.innerHTML = '<div class="dh-rh"><div><small>Mapato · siku ' + n + '</small><h3>TZS ' + tzs(tot) + '</h3>' + chip + (ptot > 0 || pct !== null ? '<em>dhidi ya siku ' + n + ' zilizotangulia (TZS ' + tzs(ptot) + ')</em>' : '') + '</div>'
                + '<div class="dh-seg" role="tablist">' + [7, 14, 30].map(k => '<button type="button" class="' + (k === n ? 'on' : '') + '" onclick="aRevRange(' + k + ')">' + k + '</button>').join('') + '</div></div>'
                + '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Mapato ya siku ' + n + '" onmouseleave="aRevSel=-1;aRevDraw()">' + g + '</svg>'
                + '<div class="dh-tip"><b>' + A_DAYS[sd.getUTCDay()] + ', ' + lbl(sel) + '</b><span>TZS ' + tzs(cur[sel]) + '</span></div>'
                + '<div class="dh-rs"><p><small><i class="dh-dash"></i>Wastani kwa siku</small><b>TZS ' + tzs(Math.round(avg)) + '</b></p><p><small>Siku bora</small><b>' + (tot > 0 ? lbl(best) + ' · ' + tzs(cur[best]) : '—') + '</b></p></div>';
        }
        async function aStats() {
            if (aCache.stats) aStatsDraw(aCache.stats); else $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                const d = await adminApi('/stats'); aCache.stats = d;
                if (aCur === 'stats') aStatsDraw(d);
            });
        }

        let axFrom = '', axTo = '';
        function aPayUrl(offset) {
            const day = (v, add) => v ? new Date(v + 'T00:00:00+03:00').getTime() + add : '';
            return '/payments?q=' + encodeURIComponent($a('aq').value) + (aPayF === 'trash' ? '&view=trash' : '&status=' + aPayF) + '&from=' + day(axFrom, 0) + '&to=' + day(axTo, 86400000) + '&offset=' + offset;
        }
        function aPayBar() {
            if ($a('axPay')) return;
            $a('aList').insertAdjacentHTML('beforebegin', '<div id="axPay"></div>');
        }
        function aPaySum(d) {
            if ($a('axTot')) $a('axTot').textContent = 'TZS ' + tzs(d.periodTotal);
            if ($a('axCnt')) $a('axCnt').textContent = 'Miamala ' + tzs(d.periodCount);
        }
        function aEatDay(off) { return new Date(Date.now() + 10800000 - off * 86400000).toISOString().slice(0, 10); }
        let axQ = '';
        function aPayRange(k) {
            axQ = k;
            const m = { all: ['', ''], today: [aEatDay(0), aEatDay(0)], yest: [aEatDay(1), aEatDay(1)], w7: [aEatDay(6), aEatDay(0)], d30: [aEatDay(29), aEatDay(0)] }[k];
            axFrom = m[0]; axTo = m[1];
            if ($a('axF')) $a('axF').value = axFrom; if ($a('axT')) $a('axT').value = axTo;
            document.querySelectorAll('#axQ button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
            aPayLoad();
        }
        function aPayCustom(w, v) {
            if (w === 'f') axFrom = v; else axTo = v;
            axQ = '';
            document.querySelectorAll('#axQ button').forEach(b => b.classList.remove('on'));
            aPayLoad();
        }
        function aPayStat() {
            const el = $a('axSt'), d = aCache.stats; if (!el) return;
            const bl = $a('axBal'); if (bl && d) bl.innerHTML = '<div class="bv"><small>Salio lililopo</small><b>TZS ' + tzs(Math.max(0, (d.revenue || 0) - (d.withdrawn || 0))) + '</b></div><div><small>Zilizotolewa</small><b>TZS ' + tzs(d.withdrawn || 0) + '</b></div>';
            const t = (c, l, v) => '<p class="' + c + '"><b>' + tzs(v || 0) + '</b><small>' + l + '</small></p>';
            el.innerHTML = d ? t('g', 'Zimekamilika', d.completed) + t('w', 'Zinasubiri', d.pending) + t('f', 'Zimeshindwa', d.failed) : '';
        }
        function aMore(show, fn) {
            const old = $a('axMore'); if (old) old.remove();
            if (!show || !$a('aList')) return;
            const b = document.createElement('button'); b.id = 'axMore'; b.type = 'button'; b.className = 'ax-btn'; b.textContent = 'Onyesha zaidi'; b.onclick = fn;
            $a('aList').after(b);
        }
        async function aPayMore() {
            await aRun(async () => {
                const d = await adminApi(aPayUrl(aPays.length));
                aPays = aPays.concat(d.payments); $a('aList').innerHTML = aPays.map(aPayRow).join(''); aMore(d.payments.length === 100, aPayMore);
            });
        }
        async function aPayCsv() {
            await aRun(async () => {
                let all = [], page;
                do { page = (await adminApi(aPayUrl(all.length))).payments; all = all.concat(page); } while (page.length === 100 && all.length < 5000);
                // thamani zinazoanza na = + - @ zinawekewa ' ili Excel isizitekeleze kama formula
                const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
                const rows = [['Tarehe', 'Reference', 'Jina', 'Simu', 'Kifurushi', 'TZS', 'Coins', 'Hali']].concat(all.map(x => [new Date(x.created_at).toLocaleString('en-GB'), x.reference, x.user.name, x.phone_number, x.package_label, x.amount_tzs, x.coins_awarded, x.status]));
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
                a.download = 'malipo-karatapro.csv'; document.body.appendChild(a); a.click(); a.remove();
            });
        }
        let auF = '';
        function aUserChips() {
            if (!$a('axChips')) $a('aList').insertAdjacentHTML('beforebegin', '<nav id="axChips" class="au-tabs"></nav>');
            const st = aCache.stats || {}, cnt = { '': st.users, unlimited: st.unlimitedActive, blocked: st.blocked };
            $a('axChips').innerHTML = [['', 'Wote'], ['unlimited', 'Unlimited'], ['nobuy', 'Hawajanunua'], ['blocked', 'Waliozuiwa']].map(x => '<button type="button" class="' + (auF === x[0] ? 'sel' : '') + '" onclick="auF=\'' + x[0] + '\';aUsersLoad()">' + x[1] + (cnt[x[0]] != null ? '<em>' + tzs(cnt[x[0]]) + '</em>' : '') + '</button>').join('');
        }
        async function aUsersMore() {
            await aRun(async () => {
                const d = await adminApi('/users?q=' + encodeURIComponent($a('auq').value) + '&filter=' + auF + '&offset=' + aUsrs.length);
                aUsrs = aUsrs.concat(d.users); aUsersDraw(); aMore(d.users.length === 100, aUsersMore);
            });
        }
        /* ---------- Miamala ---------- */
        function aPay() {
            const st = aCache.stats || {}, cnt = { completed: st.completed, pending: st.pending, failed: st.failed };
            const chips = [['', 'Zote'], ['pending', 'Zinasubiri'], ['completed', 'Zimekamilika'], ['failed', 'Zimeshindwa']].map(x => '<button class="a-chip' + (aPayF === x[0] ? ' active' : '') + '" onclick="aPayF=\'' + x[0] + '\';aPay()">' + x[1] + (cnt[x[0]] != null ? '<em>' + tzs(cnt[x[0]]) + '</em>' : '') + '</button>').join('')
                + '<button id="aTrashChip" class="a-chip trash' + (aPayF === 'trash' ? ' active' : '') + '" onclick="aPayF=\'trash\';aPay()">' + aIc('trash', 12) + ' Trash' + (aTrashN ? ' (' + aTrashN + ')' : '') + '</button>';
            const bar = aPayF === 'trash' ? '<div class="a-trashbar" id="aTrashBar"><span>Yanasubiri na yaliyoshindwa huhamia hapa baada ya saa 3. Yaliyoshindwa unaweza kuyafuta wakati wowote; yanayosubiri yanafutika baada ya siku 7 (mteja anaweza kuwa amelipa na malipo yakachelewa).</span></div>' : '';
            const q = axQ || (axFrom || axTo ? '' : 'all');
            const qb = [['all', 'Zote'], ['today', 'Leo'], ['yest', 'Jana'], ['w7', 'Siku 7'], ['d30', 'Siku 30']].map(x => '<button type="button" data-k="' + x[0] + '" class="' + (q === x[0] ? 'on' : '') + '" onclick="aPayRange(\'' + x[0] + '\')">' + x[1] + '</button>').join('')
                + '<button type="button" onclick="this.closest(\'#axPay\').classList.toggle(\'dates\')">Chagua tarehe</button>';
            $a('adminBody').innerHTML = '<section class="ap-hero' + (q ? '' : ' dates') + '" id="axPay"><div class="ap-h1"><div><small>Mauzo ya kipindi</small><h2 id="axTot">TZS …</h2><span id="axCnt">Miamala …</span></div><button type="button" class="ap-csv" onclick="aPayCsv()" aria-label="Pakua Excel (CSV)">' + aIc('save', 16) + '<span>CSV</span></button></div>'
                + '<div class="ap-q" id="axQ">' + qb + '</div>'
                + '<div class="ap-d"><label>Kuanzia<input id="axF" type="date" value="' + axFrom + '" onchange="aPayCustom(\'f\',this.value)"></label><label>Hadi<input id="axT" type="date" value="' + axTo + '" onchange="aPayCustom(\'t\',this.value)"></label></div></section><div class="ax-stick">'
                + '<div class="a-search au-search">' + aIc('search', 18) + '<input id="aq" placeholder="Tafuta reference au namba ya simu..." oninput="clearTimeout(aT);aT=setTimeout(aPayLoad,300)"></div><div class="a-chips ap-chips">' + chips + '</div></div>' + bar + aReconCard() + '<div id="aList" class="a-list">' + aSkel(5) + '</div>';
            aPayStat();
            if (!aCache.stats) adminApi('/stats').then(d => { aCache.stats = d; aPayStat(); }).catch(() => {});
            aPayLoad();
            aReconcile(false);
        }
        let aReconLast = null, aReconAt = 0, aReconBusy = false;
        function aReconInner() {
            const d = aReconLast;
            const chip = (bg, fg, n, l) => '<span style="background:' + bg + ';color:' + fg + ';padding:6px 10px;border-radius:999px;font-size:.75rem;font-weight:700">' + Number(n) + ' ' + l + '</span>';
            return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><b style="display:block;font-size:.9rem">Uhakiki wa Dalipay</b><small style="opacity:.7">'
                + (aReconBusy ? 'Inahakiki miamala...' : d ? 'Imehakikiwa ' + esc(aAgo(aReconAt)) : 'Hakiki miamala inayosubiri') + '</small></div>'
                + '<button type="button" class="ax-btn" style="width:auto;margin:0" onclick="aReconcile(true)"' + (aReconBusy ? ' disabled' : '') + '>' + (aReconBusy ? '…' : 'Hakiki sasa') + '</button></div>'
                + (d ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">' + chip('#dcfce7', '#166534', d.completed, 'zimekamilika') + chip('#fee2e2', '#991b1b', d.failed, 'zimeshindwa')
                    + chip('#fef3c7', '#92400e', d.pending, 'bado') + (d.error ? chip('#e5e7eb', '#374151', d.error, 'hazikujibu') : '') + (d.noRef ? chip('#e5e7eb', '#374151', d.noRef, 'hazina ref (angalia Dalipay)') : '') + '</div>' : '');
        }
        function aReconCard() { return '<div id="axRec" style="margin:0 0 12px;padding:12px 14px;border-radius:16px;border:1px solid rgba(99,102,241,.35);background:rgba(99,102,241,.07)">' + aReconInner() + '</div>'; }
        function aReconDraw() { const el = $a('axRec'); if (el) el.innerHTML = aReconInner(); }
        async function aReconcile(force) {
            if (aReconBusy || (!force && Date.now() - aReconAt < 120000)) return;
            aReconBusy = true; aReconDraw();
            await aRun(async () => {
                aReconLast = await adminApi('/payments/reconcile', 'POST'); aReconAt = Date.now();
                if (aReconLast.completed || aReconLast.failed) { aCache.stats = null; aPayLoad(); }
            });
            aReconBusy = false; aReconDraw();
        }
        function aTrashBarDraw() {
            const b = $a('aTrashBar'); if (!b) return;
            const old = b.querySelector('button'); if (old) old.remove();
            if (aPays.length) { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = aIc('trash', 14) + 'Mwaga yote'; x.onclick = aTrashEmpty; b.appendChild(x); }
        }
        const TRASH_MS = 3 * 3600 * 1000;
        function aLeft(p) {
            const l = Number(p.created_at) + TRASH_MS - Date.now();
            if (l <= 0) return 'Sasa hivi';
            const m = Math.ceil(l / 60000), h = Math.floor(m / 60);
            return 'Baada ya ' + (h ? 'saa ' + h + ' dk ' + (m % 60) : 'dk ' + m);
        }
        function aPayRow(p, i) {
            const st = PAY_STATUS[p.status] || { label: p.status, cls: 'neutral' }, u = p.user || {};
            const ic = p.status === 'completed' ? 'ok' : p.status === 'failed' ? 'fail' : 'wait';
            const k = aPayF === 'trash' ? 'tr' : p.status === 'completed' ? 'ok' : p.status === 'failed' ? 'fl' : 'wt';
            return '<button class="a-row ap-row ' + k + '" onclick="aPayOpen(' + i + ')"><span class="a-ri ' + ic + '">' + aIc(ic, 20) + '</span><span class="a-mid"><div class="a-t">' + esc(u.name || localPhone(p.phone_number)) + '</div><div class="a-s">' + esc(p.package_label) + ' · ' + esc(aAgo(p.created_at)) + '</div></span><span class="a-end"><span class="ap-amt' + (p.status === 'completed' ? ' ok' : '') + '">' + (p.status === 'completed' ? '+' : '') + tzs(p.amount_tzs) + '</span><span class="badge ' + st.cls + '">' + st.label + '</span></span></button>';
        }
        async function aPayLoad() {
            await aRun(async () => {
                if (!$a('aq')) return;
                aPayBar();
                const d = await adminApi(aPayUrl(0));
                if (!$a('aList') || aCur !== 'pay') return;
                aPays = d.payments; aTrashN = d.trashCount || 0;
                const tc = $a('aTrashChip'); if (tc) tc.innerHTML = aIc('trash', 12) + ' Trash' + (aTrashN ? ' (' + aTrashN + ')' : '');
                $a('aList').innerHTML = aPays.map(aPayRow).join('') || '<div class="a-empty">' + (aPayF === 'trash' ? 'Trash ni tupu.' : 'Hakuna miamala.') + '</div>';
                aTrashBarDraw(); aPaySum(d); aMore(d.payments.length === 100, aPayMore);
            });
        }
        function aPayOpen(i) {
            const p = aPays[i], u = p.user || {}, st = PAY_STATUS[p.status] || { label: p.status, cls: 'neutral' };
            const ic = p.status === 'completed' ? 'ok' : p.status === 'failed' ? 'fail' : 'wait';
            const dd = (l, v) => '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>';
            aOpen('<div class="a-sh-head"><span class="a-ri ' + ic + '">' + aIc(ic, 24) + '</span><div><h3>TZS ' + tzs(p.amount_tzs) + '</h3><p>' + esc(p.package_label) + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body"><dl class="a-dl">'
                + dd('Hali', '<span class="badge ' + st.cls + '">' + st.label + '</span>') + dd('Mteja', esc(u.name || '—')) + dd('Simu ya malipo', esc(localPhone(p.phone_number)))
                + dd('Reference', '<span class="mono" style="font-size:.7rem">' + esc(p.reference) + '</span>') + (p.provider_ref ? dd('Ref ya mtoa huduma', '<span class="mono" style="font-size:.7rem">' + esc(p.provider_ref) + '</span>') : '')
                + (p.unlimited_days ? dd('Unlimited', 'Siku ' + Number(p.unlimited_days)) : dd('Coins', '<span class="mcoin"></span>' + tzs(p.coins_awarded || 0)))
                + dd('Ilianzishwa', esc(fmtDate(p.created_at, true))) + (p.completed_at ? dd('Ilikamilika', esc(fmtDate(p.completed_at, true))) : '')
                + (p.status !== 'completed' ? dd('Trash', aPayF === 'trash' ? 'Yupo Trash' : esc(aLeft(p))) : '') + '</dl>'
                + '<div class="a-btns">' + (p.status !== 'completed' ? '<button class="a-btn g" onclick="aSettle(' + i + ')">' + aIc('ok', 16) + 'Thibitisha</button>' : '')
                + (aPayF === 'trash' ? '<button class="a-btn r" onclick="aTrashDel(' + i + ')">' + aIc('trash', 16) + 'Futa kabisa</button>' : '')
                + '<button class="a-btn s full" onclick="aClose()">Funga</button></div></div>');
        }
        async function aSettle(i) {
            const p = aPays[i];
            if (!await aConfirm({ title: 'Thibitisha malipo?', msg: 'Mteja ataongezewa coin/Unlimited kulingana na kifurushi.\n' + p.reference, ok: 'Thibitisha', tone: 'green', icon: 'ok' })) return;
            await aRun(async () => { await adminApi('/payments/' + encodeURIComponent(p.reference) + '/settle', 'POST'); aToast('Malipo yamethibitishwa.'); aClose(); aCache.stats = null; aPayLoad(); });
        }

        async function aTrashDel(i) {
            const p = aPays[i];
            if (!await aConfirm({ title: 'Futa kabisa?', msg: 'Muamala huu utafutwa milele na haiwezi kurudishwa.\n' + p.reference, ok: 'Futa kabisa', tone: 'red', icon: 'trash' })) return;
            await aRun(async () => { await adminApi('/payments/' + encodeURIComponent(p.reference), 'DELETE'); aCache.stats = null; aToast('Imefutwa.'); aClose(); aPayLoad(); });
        }
        async function aTrashEmpty() {
            if (!await aConfirm({ title: 'Mwaga Trash yote?', msg: 'Yaliyoshindwa yote na yanayosubiri ya zaidi ya siku 7 yatafutwa milele. Yanayosubiri ya karibuni yatabaki.', ok: 'Mwaga yote', tone: 'red', icon: 'trash' })) return;
            await aRun(async () => { const r = await adminApi('/trash', 'DELETE'); aCache.stats = null; aToast(r.kept ? 'Imefutwa ' + r.deleted + '. Yanayosubiri ' + r.kept + ' (chini ya siku 7) yamebaki.' : 'Trash imemwagwa.'); aPayLoad(); });
        }

        /* ---------- Hati zilizotengenezwa (orodha tu — si hati yenyewe) ---------- */
        const DOC_T = {
            tin: { l: 'TIN', ic: 'doc' }, bl: { l: 'Leseni', ic: 'brief' }, sticker: { l: 'Sticker', ic: 'tag' }, nida: { l: 'NIDA', ic: 'idc' },
            cardcopy: { l: 'Nakala Kadi', ic: 'idc' }, wakala: { l: 'Wakala', ic: 'tag' }, nauli: { l: 'Nauli', ic: 'tag' }, tozo: { l: 'Tozo', ic: 'doc' },
            passport: { l: 'Passport', ic: 'idc' }, sigstamp: { l: 'Sahihi', ic: 'doc' }, idcard: { l: 'ID Kadi', ic: 'idc' }
        };
        const docT = t => DOC_T[t] || { l: String(t || 'Hati'), ic: 'doc' };
        function aDocChips() {
            const c = aDocCounts || {}, tot = aDocCounts ? Object.keys(c).reduce((a, k) => a + c[k], 0) : null;
            return [['', 'Zote', tot]].concat(Object.keys(DOC_T).map(k => [k, DOC_T[k].l, aDocCounts ? c[k] : null]))
                .map(x => '<button type="button" class="ad-t t-' + (x[0] || 'all') + (aDocF === x[0] ? ' sel' : '') + '" onclick="aDocF=\'' + x[0] + '\';aDocsView()"><b>' + (x[2] != null ? tzs(x[2]) : '–') + '</b><small>' + x[1] + '</small></button>').join('');
        }
        function aDocsView() {
            $a('adminBody').innerHTML = '<div class="a-subhead"><button class="a-back" aria-label="Rudi" onclick="adminShow(\'stats\')">' + aIc('back', 20) + '</button><p id="aDocSub">Hati zote na aliyezitengeneza</p></div><div class="ax-stick">'
                + '<div class="a-search">' + aIc('search', 18) + '<input id="adq" placeholder="Tafuta jina, simu au maelezo..." oninput="clearTimeout(aT);aT=setTimeout(aDocsLoad,300)"></div><div class="ad-tiles" id="aDocChips">' + aDocChips() + '</div></div><div id="aList" class="a-list">' + aSkel(6) + '</div>';
            aDocsLoad();
        }
        function aDocRow(g, i) {
            const t = docT(g.doc_type), u = g.user || {};
            return '<button class="a-row ad-row t-' + esc(g.doc_type) + '" onclick="aDocOpen(' + i + ')"><span class="a-ri t-' + esc(g.doc_type) + '">' + aIc(t.ic, 20) + '</span><span class="a-mid"><div class="a-t">' + esc(u.name || '—') + '</div><div class="a-s">' + esc(g.doc_label || t.l) + ' · ' + esc(aAgo(g.created_at)) + '</div></span><span class="a-end"><span class="a-tp t-' + esc(g.doc_type) + '">' + esc(t.l) + '</span>'
                + (Number(g.coins_spent) ? '<span class="a-amt mono"><span class="mcoin"></span>' + tzs(g.coins_spent) + '</span>' : '<span class="badge unl">Unlimited</span>') + '</span></button>';
        }
        async function aDocsLoad() {
            await aRun(async () => {
                if (!$a('adq')) return;
                const d = await adminApi('/generations?q=' + encodeURIComponent($a('adq').value) + '&type=' + aDocF);
                if (!$a('aList') || aCur !== 'docs') return;
                aDocs = d.generations; aDocCounts = d.counts;
                const ch = $a('aDocChips'); if (ch) ch.innerHTML = aDocChips();
                const sb = $a('aDocSub'); if (sb) sb.textContent = 'Jumla ' + tzs(d.total) + ' · onyesho la hivi karibuni ' + tzs(aDocs.length);
                $a('aList').innerHTML = aDocs.map(aDocRow).join('') || '<div class="a-empty">Hakuna hati zilizopatikana.</div>';
            });
        }
        function aDocOpen(i) {
            const g = aDocs[i], u = g.user || {}, t = docT(g.doc_type);
            const dd = (l, v) => '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>';
            aOpen('<div class="a-sh-head"><span class="a-ri t-' + esc(g.doc_type) + '" style="background:rgba(255,255,255,.2)">' + aIc(t.ic, 24) + '</span><div><h3>' + esc(t.l) + '</h3><p>' + esc(g.doc_label || '') + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body"><dl class="a-dl">'
                + dd('Aina ya hati', '<span class="a-tp t-' + esc(g.doc_type) + '">' + esc(t.l) + '</span>') + dd('Maelezo', esc(g.doc_label || '—'))
                + dd('Aliyetengeneza', esc(u.name || '—') + (u.blocked ? ' <span class="badge fail">Amezuiwa</span>' : '')) + dd('Simu', esc(localPhone(u.phone) || '—')) + dd('Barua pepe', esc(u.email || '—'))
                + dd('Muda', esc(fmtDate(g.created_at, true)))
                + dd('Coins zilizokatwa', Number(g.coins_spent) ? '<span class="mcoin"></span>' + tzs(g.coins_spent) : '<span class="badge unl">Unlimited (0)</span>')
                + dd('Namba ya rekodi', '#' + Number(g.id)) + (u.id ? dd('ID ya mtumiaji', '#' + Number(u.id)) : '') + '</dl>'
                + '<div class="a-btns"><button class="a-btn s full" onclick="aClose()">Funga</button></div></div>');
        }

        /* ---------- Watumiaji ---------- */
        function aAgo(ms) {
            const n = Number(ms); if (!n) return '—';
            const m = Math.floor((Date.now() - n) / 60000);
            if (m < 2) return 'Sasa hivi'; if (m < 60) return 'Dakika ' + m + ' zilizopita';
            const h = Math.floor(m / 60); if (h < 24) return 'Saa ' + h + ' zilizopita';
            const d = Math.floor(h / 24); return d < 30 ? 'Siku ' + d + ' zilizopita' : fmtDate(n);
        }
        const auInit = u => esc(String(u.full_name || '?').trim().charAt(0).toUpperCase());
        const auWa = u => { let d = String(u.phone || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '255' + d.slice(1); return d.length >= 11 ? d : ''; };
        function aUsersHero() {
            const el = $a('auHero'), d = aCache.stats; if (!el) return;
            if (!d) { el.innerHTML = ''; return; }
            const t = (l, v) => '<p><b>' + tzs(v || 0) + '</b><small>' + l + '</small></p>';
            el.innerHTML = '<div class="au-h1"><small>Watumiaji wote</small><h2>' + tzs(d.users || 0) + '</h2></div><div class="au-h3">' + t('Wapya leo', d.newToday) + t('Siku 7', d.newWeek) + t('Unlimited', d.unlimitedActive) + t('Waliozuiwa', d.blocked) + '</div><button type="button" class="au-csv" onclick="aUsersCsv()">Pakua orodha (CSV)</button>';
        }
        function aUsers() {
            $a('adminBody').innerHTML = '<section class="au-hero" id="auHero"></section><div class="ax-stick"><div class="a-search au-search">' + aIc('search', 18) + '<input id="auq" placeholder="Tafuta jina, simu au barua pepe..." oninput="clearTimeout(aT);aT=setTimeout(aUsersLoad,300)"></div><nav id="axChips" class="au-tabs"></nav></div><div id="aList" class="a-list">' + (aCache.users ? '' : aSkel(6)) + '</div>';
            aUsersHero(); aUserChips();
            adminApi('/stats').then(d => { aCache.stats = d; if (aCur === 'users') { aUsersHero(); aUserChips(); } }).catch(() => {});
            if (aCache.users && !auF) { aUsrs = aCache.users; aUsersDraw(); }
            aUsersLoad();
        }
        function aUsersDraw() {
            if (!$a('aList')) return;
            $a('aList').innerHTML = aUsrs.map((u, i) => {
                const k = u.is_blocked ? 'bl' : u.isUnlimited ? 'un' : 'ok';
                const pill = u.is_blocked ? '<span class="au-pill bl">Amezuiwa</span>' : u.isUnlimited ? '<span class="au-pill un">∞ Unlimited</span>' : '<span class="au-pill co"><span class="mcoin"></span>' + tzs(u.coins) + '</span>';
                return '<button class="a-row au-row ' + k + '" onclick="aUserOpen(' + i + ',1)"><span class="au-av" style="background:' + avBg(u.full_name) + '">' + auInit(u) + '<i class="au-dot ' + k + '"></i></span><span class="a-mid"><div class="a-t">' + esc(u.full_name) + (u.isAdmin ? ' <span class="au-adm">ADMIN</span>' : '') + '</div><div class="a-s">' + esc(localPhone(u.phone) || u.email || '—') + ' · ' + esc(aAgo(u.created_at)) + '</div></span><span class="a-end">' + pill + '<svg class="au-go" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></span></button>';
            }).join('') || '<div class="a-empty au-empty">' + aIc('users', 34) + '<b>Hakuna watumiaji</b><span>Jaribu kutafuta kwa jina au namba nyingine.</span></div>';
        }
        async function aUsersLoad() {
            await aRun(async () => {
                if (!$a('auq')) return;
                const q = $a('auq').value, d = await adminApi('/users?q=' + encodeURIComponent(q) + '&filter=' + auF);
                if (aCur !== 'users' || !$a('auq') || $a('auq').value !== q) return;
                aUsrs = d.users; if (!q && !auF) aCache.users = d.users; aUsersDraw(); aUserChips(); aMore(d.users.length === 100, aUsersMore);
            });
        }
        /* ---------- Profile kamili ya mtumiaji ---------- */
        /* Karatasi moja yenye tabs: Muhtasari · Miamala · Hati · Shughuli · Usalama · Vitendo.
           Data yote inatoka kwenye /api/admin/users/<id>/profile (ombi moja). */
        let aProf = null, aProfI = -1, aProfTab = 'sum', aPf = { pay: '', doc: '' }, aTlN = 60, aProfBusy = 0;
        const UP_TABS = [['sum', 'Safari', 'chart'], ['pay', 'Miamala', 'card'], ['doc', 'Hati', 'doc'], ['act', 'Vitendo', 'sliders']];
        const UP_KIND = { buy: 'Ununuzi', gift: 'Zawadi', admin: 'Marekebisho ya admin', other: 'Mengineyo' };
        const UP_DAY = 86400000;
        const upSign = n => (n > 0 ? '+' : '') + tzs(n);
        const upDt = ms => ms ? fmtDate(ms, true) : '—';
        const upAgo = ms => ms ? aAgo(ms) : '—';
        function upDayLabel(ms) {
            const d = new Date(Number(ms)), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1);
            return d.toDateString() === t.toDateString() ? 'Leo' : d.toDateString() === y.toDateString() ? 'Jana' : fmtDate(ms);
        }
        function upUa(ua) {
            ua = String(ua || '');
            if (!ua) return 'Kifaa kisichojulikana';
            const model = (ua.match(/Android [\d.]+; ([^;)]+)/) || [])[1];
            const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' + (model && model !== 'K' ? ' (' + model.trim() + ')' : '') : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Kifaa';
            const br = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
            return os + ' · ' + br;
        }
        function upBars(arr, cls, label) {
            const mx = Math.max(1, ...arr);
            return '<div class="up-bars ' + cls + '">' + arr.map((v, i) => '<span title="' + esc(label(i, v)) + '" style="height:' + (v ? Math.max(10, Math.round(v / mx * 100)) : 3) + '%"></span>').join('') + '</div>';
        }
        const upAgoDays = n => n === 0 ? 'Leo' : n === 1 ? 'Jana' : 'Siku ' + n + ' zilizopita';
        const upDl = (l, v) => '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>';
        const upYes = (b, y, n) => '<span class="au-pill ' + (b ? 'bl' : 'ok') + '">' + esc(b ? y : n) + '</span>';

        function aUserOpen(i, fresh) {
            const u = aUsrs[i]; if (!u) return;
            const same = aProfI === i && aProf && aProf.user.id === Number(u.id);
            if (fresh || !same) { aProfTab = 'sum'; aPf = { pay: '', doc: '' }; aTlN = 60; }
            if (!same) aProf = null;
            aProfI = i;
            const stt = u.is_blocked ? '<span class="au-pill bl">Amezuiwa</span>' : '<span class="au-pill ok">Akaunti hai</span>';
            const tel = String(u.phone || '').replace(/[^\d+]/g, ''), wa = auWa(u);
            aOpen('<div class="a-sh-head au-sh"><div><h3>Mteja #' + Number(u.id) + '</h3></div><button class="a-sh-x" aria-label="Funga" onclick="aClose()">&times;</button></div>'
                + '<div class="a-sh-body up"><div class="up-hero" id="upKpi"></div>'
                + '<div class="up-dock">' + (tel ? '<a class="c1" href="tel:' + esc(tel) + '"><i>' + aIc('phone', 22) + '</i>Piga</a>' : '') + (wa ? '<a class="c2" target="_blank" rel="noopener" href="https://wa.me/' + wa + '"><i>' + aIc('chat', 22) + '</i>WhatsApp</a>' : '')
                + (u.isAdmin ? '' : '<a class="c6" onclick="aClose();aChatOpen(' + Number(u.id) + ')"><i>' + aIc('chat', 22) + '</i>Chat</a><a class="c3" onclick="aUpGo(\'act\')"><i>' + aIc('coin', 22) + '</i>Coins</a>') + '</div>'
                + '<div id="upBody"></div><nav class="au-tabs up-tabs" id="upTabs"></nav></div>');
            aUpPaint();
            aUpLoad(i);
        }
        async function aUpLoad(i) {
            const u = aUsrs[i], tok = ++aProfBusy;
            if (!u) return;
            try {
                const d = await adminApi('/users/' + u.id + '/profile');
                if (tok !== aProfBusy || aProfI !== i) return;
                aProf = d; aUpPaint();
            } catch (e) {
                if (tok !== aProfBusy || aProfI !== i || !$a('upBody')) return;
                if (aProfTab !== 'act') $a('upBody').innerHTML = '<div class="a-empty">' + esc(e.message) + '<button type="button" class="ax-btn" onclick="aUpLoad(' + i + ')">Jaribu tena</button></div>';
            }
        }
        function aUpGo(t) {
            aProfTab = t; aUpPaint();
            const s = $a('aSheet'), b = $a('upBody');
            if (s && b && s.scrollTop > b.offsetTop - 70) s.scrollTop = Math.max(0, b.offsetTop - 70);
        }
        function aUpPaint() {
            if (!$a('upBody')) return;
            const u = aUsrs[aProfI], p = aProf; if (!u) return;
            const cnt = { pay: p ? p.payments.length : null, doc: p ? p.documents.length : null };
            $a('upKpi').innerHTML = aUpKpi(u, p);
            $a('upTabs').innerHTML = UP_TABS.map(t => '<button type="button" class="' + (aProfTab === t[0] ? 'sel' : '') + '" onclick="aUpGo(\'' + t[0] + '\')">' + aIc(t[2], 15) + t[1] + (cnt[t[0]] != null ? '<em>' + tzs(cnt[t[0]]) + '</em>' : '') + '</button>').join('');
            const draw = { sum: aUpSum, pay: aUpPay, doc: aUpDoc, tl: aUpTl, act: (u, p) => '<section class="up-card">' + aUpAct(u, p) + '</section>' + (p ? aUpSec(u, p) : '') }[aProfTab];
            $a('upBody').innerHTML = (!p && aProfTab !== 'act') ? aSkel(5) : draw(u, p);
        }
        let aUpAnim = 0;
        function aUpKpi(u, p) {
            const s = p && p.summary;
            return '<div class="kt"><div class="kt-band"></div><div class="kt-top"><span class="kt-photo">' + auInit(u) + '</span><div><h2>' + esc(u.full_name) + '</h2><b>' + esc(localPhone(u.phone) || u.email || '—') + '</b><small>Alijiunga ' + esc(fmtDate(u.created_at, true)) + '</small>' + (u.isAdmin ? '<small>ADMIN</small>' : '') + '</div>'
                + '<em class="kt-stamp' + (u.is_blocked ? ' bad' : '') + '">' + (u.is_blocked ? 'AMEZUIWA' : 'HAI') + '</em></div>'
                + '<div class="kt-bal"><p>' + (u.isUnlimited ? '<b>∞</b> Unlimited' : '<b>' + tzs(u.coins) + '</b> coins') + '</p><span>Amelipa <b>' + (s ? 'TZS ' + tzs(s.spentTzs) : '…') + '</b></span></div></div>';
        }
        function upJourney(u, p) {
            const s = p.summary, step = (done, t, d) => '<li class="' + (done ? 'done' : '') + '"><b>' + t + '</b><small>' + d + '</small></li>';
            return '<section class="up-card kt-way"><h4>Safari yake</h4><ol>'
                + step(true, 'Amejisajili', esc(upDt(p.user.createdAt)))
                + step(s.buyCount, s.buyCount ? 'Amenunua mara ' + tzs(s.buyCount) : 'Bado hajanunua', s.buyCount ? 'Mwisho: ' + esc(upDt(s.lastPay)) : 'Hajalipa bado.')
                + step(s.docs, s.docs ? 'Ametengeneza hati ' + tzs(s.docs) : 'Bado hajatengeneza hati', s.docs ? 'Mwisho: ' + esc(upDt(s.lastDoc)) : (Number(u.coins) > 0 ? 'Ana coins, msaidie aanze.' : 'Msaidie aanze.'))
                + '</ol>' + (u.isAdmin ? '' : '<button type="button" class="kt-go" onclick="aClose();aChatOpen(' + Number(u.id) + ')">Mtumie ujumbe</button>')
                + '<button type="button" class="kt-more" onclick="aUpGo(\'tl\')">Historia yote</button></section>';
        }
        function upAlerts(p) {
            const a = [], s = p.summary, c = p.coins, us = p.user, now = Date.now();
            if (us.isBlocked) a.push(['bad', 'Akaunti hii imezuiwa.']);
            if (us.resetLockedUntil > now) a.push(['bad', 'Kuweka upya nenosiri kumefungwa hadi ' + upDt(us.resetLockedUntil) + ' (majaribio ' + us.resetFails + ' yameshindwa).']);
            if (c.diff !== 0) a.push(['warn', 'Salio halilingani na historia: tofauti ya ' + (c.diff > 0 ? '+' : '') + c.diff + ' coin. Inaweza kutokana na bonasi ya awali au marekebisho ya zamani yasiyorekodiwa.']);
            if (p.related.length) a.push(['warn', 'Kifaa/kivinjari chake pia kimetumika na akaunti ' + p.related.length + ' nyingine (angalia tab ya Vitendo).']);
            if (s.failed >= 3) a.push(['warn', 'Malipo ' + s.failed + ' yameshindwa — huenda ana tatizo la kulipa.']);
            if (s.pending) a.push(['info', 'Ana malipo ' + s.pending + ' yanayosubiri (tab ya Miamala).']);
            if (us.mustChangePassword) a.push(['info', 'Bado hajabadilisha nenosiri la muda alilopewa na admin.']);
            if (!s.buyCount && !s.docs) a.push(['info', 'Hajawahi kununua wala kutengeneza hati.']);
            else if (!s.buyCount) a.push(['info', 'Hajawahi kununua kwa pesa.']);
            if (s.lastActivity && now - s.lastActivity > 30 * UP_DAY) a.push(['info', 'Hajaonekana kwa siku ' + Math.floor((now - s.lastActivity) / UP_DAY) + '.']);
            return a;
        }
        function aUpSum(u, p) {
            const s = p.summary, c = p.coins, us = p.user, al = upAlerts(p);
            const led = (l, v, cls) => '<div class="' + (cls || '') + '"><span>' + l + '</span><b>' + v + '</b></div>';
            const okLed = c.diff === 0 ? '<span class="au-pill ok">Linalingana</span>' : '<span class="au-pill bl">Tofauti ' + (c.diff > 0 ? '+' : '') + c.diff + '</span>';
            const types = Object.keys(s.byType).sort((a, b) => s.byType[b].count - s.byType[a].count), tmax = Math.max(1, ...types.map(t => s.byType[t].count));
            const pk = s.topPackages;
            const peak = s.hours.indexOf(Math.max(...s.hours)), h2 = n => String(n % 24).padStart(2, '0') + ':00';
            return (al.length ? '<section class="up-al">' + al.map(x => '<p class="' + x[0] + '">' + esc(x[1]) + '</p>').join('') + '</section>' : '')
                + upJourney(u, p)
                + '<section class="up-card up-info"><dl class="a-dl">' + upDl('Barua pepe', esc(u.email || '—')) + upDl('Alijiunga', esc(fmtDate(u.created_at, true))) + upDl('Ununuzi wa mwisho', esc(upDt(s.lastPay))) + upDl('Hati ya mwisho', esc(upDt(s.lastDoc))) + '</dl></section>'
                + '<details class="up-card"><summary>Hesabu ya coins ' + okLed + '</summary><div class="up-led">'
                + led('Zimeingia', tzs(c.credited), 'pos') + led('Zimetumika', '-' + tzs(c.used), 'neg') + led('Salio halisi', (u.isUnlimited ? '∞ · ' : '') + tzs(c.balance), 'tot')
                + (c.diff === 0 ? '' : led('Salio linalotarajiwa', tzs(c.expected)))
                + '</div><details><summary class="up-hint">Zimeingiaje?</summary><div class="up-led">' + led('Zilizonunuliwa', '+' + tzs(c.bought), 'pos') + led('Zawadi', '+' + tzs(c.gifts), 'pos') + led('Admin aliongeza', '+' + tzs(c.adminAdded), 'pos') + led('Admin alipunguza', '-' + tzs(c.adminRemoved), 'neg')
                + '</div></details></details>'
                + '<details class="up-card"><summary>Pesa na miamala</summary><dl class="a-dl">'
                + upDl('Amelipa jumla', 'TZS ' + tzs(s.spentTzs)) + upDl('Idadi ya manunuzi', tzs(s.buyCount)) + upDl('Wastani kwa ununuzi', 'TZS ' + tzs(s.avgBuyTzs)) + upDl('Ununuzi mkubwa zaidi', 'TZS ' + tzs(s.maxBuyTzs))
                + upDl('Ununuzi wa offer', tzs(s.offerBuys)) + (s.unlimitedDaysBought ? upDl('Siku za Unlimited alizonunua', tzs(s.unlimitedDaysBought)) : '')
                + upDl('Zinasubiri / Zimeshindwa (zote) / Zilizo Trash', tzs(s.pending) + ' / ' + tzs(s.failed) + ' / ' + tzs(s.trashed))
                + upDl('Ununuzi wa kwanza', esc(upDt(s.firstPay))) + upDl('Ununuzi wa mwisho', esc(upDt(s.lastPay))) + '</dl>'
                + (pk.length ? '<h5>Vifurushi anavyonunua zaidi</h5>' + pk.map(x => '<div class="up-pk"><span>' + esc(x.label) + '</span><em>' + tzs(x.count) + '×</em><b>TZS ' + tzs(x.tzs) + '</b></div>').join('') : '') + '</details>'
                + '<details class="up-card"><summary>Hati alizotengeneza <small>Jumla ' + tzs(s.docs) + ' · bure ' + tzs(s.docsFree) + '</small></summary>'
                + (types.map(t => { const d = s.byType[t], m = docT(t); return '<div class="up-tr"><span>' + esc(m.l) + '</span><i><u style="width:' + Math.round(d.count / tmax * 100) + '%"></u></i><b>' + tzs(d.count) + '<small> · ' + tzs(d.coins) + ' coin</small></b></div>'; }).join('') || '<p class="up-hint">Hajatengeneza hati yoyote.</p>')
                + (s.docs ? '<dl class="a-dl" style="margin-top:10px">' + upDl('Hati ya kwanza', esc(upDt(s.firstDoc))) + upDl('Hati ya mwisho', esc(upDt(s.lastDoc))) + '</dl>' : '') + '</details>'
                + '<details class="up-card"><summary>Shughuli ya siku 30 <small>Siku alizotumia app: ' + tzs(s.activeDays) + '</small></summary>'
                + '<h5>Hati kwa siku</h5>' + upBars(s.dailyDocs, 'd', (i, v) => upAgoDays(29 - i) + ': hati ' + v)
                + '<h5>Malipo kwa siku (TZS)</h5>' + upBars(s.dailyTzs, 'm', (i, v) => upAgoDays(29 - i) + ': TZS ' + tzs(v))
                + '<div class="up-ax"><span>Siku 30 zilizopita</span><span>Leo</span></div>'
                + '<h5>Saa anazotumia zaidi (saa za Afrika Mashariki)</h5>' + upBars(s.hours, 'h', (i, v) => h2(i) + ': ' + v)
                + '<div class="up-ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>'
                + (Math.max(...s.hours) ? '<p class="up-hint">Hutumia app zaidi kati ya <b>' + h2(peak) + ' – ' + h2(peak + 1) + '</b>.</p>' : '') + '</details>'
                + '<details class="up-card"><summary>Taarifa za akaunti</summary><dl class="a-dl">'
                + upDl('Jina', esc(us.fullName)) + upDl('Simu', esc(localPhone(us.phone) || '—')) + upDl('Barua pepe', esc(us.email || '—'))
                + upDl('Tarehe ya kujiunga', esc(upDt(us.createdAt))) + upDl('ID', '#' + us.id)
                + upDl('Unlimited', us.isUnlimited ? 'Hadi ' + esc(upDt(us.unlimitedUntil)) : (us.unlimitedUntil ? 'Iliisha ' + esc(upDt(us.unlimitedUntil)) : 'Hana'))
                + upDl('Login ya mwisho', esc(upDt(us.lastLoginAt))) + upDl('Alionekana mara ya mwisho', esc(upDt(us.lastSeenAt))) + upDl('Idadi ya login', tzs(us.loginCount))
                + '</dl>' + (us.trackingReady ? '' : '<p class="up-hint">Kumbukumbu ya login na "alionekana mara ya mwisho" haijawashwa. Endesha migration mpya mwishoni mwa <b>supabase_schema.sql</b> kwenye Supabase SQL Editor.</p>') + '</details>'
                + '<section class="up-card up-note"><h4>Maelezo yako ya faragha <small>Mteja haoni</small></h4>'
                + '<textarea id="upNote" maxlength="600" placeholder="Mfano: Analipa kupitia M-Pesa tu, amemwahidi kurudishiwa coins..."' + (us.noteReady ? '' : ' disabled') + '>' + esc(us.adminNote) + '</textarea>'
                + (us.noteReady ? '<button type="button" class="a-btn v full" style="margin-top:8px;width:100%" onclick="aUpNoteSave()">' + aIc('save', 16) + 'Hifadhi maelezo</button>' : '<p class="up-hint">Maelezo yanahitaji migration mpya ya <b>supabase_schema.sql</b>.</p>') + '</section>'
                + '<button type="button" class="ax-btn" onclick="aUpCsv()">' + aIc('dl', 16) + ' Pakua ripoti kamili ya mtumiaji (CSV)</button>'
                + (p.truncated ? '<p class="up-hint">Historia ni ndefu: inaonyesha miamala na hati 1,000 za hivi karibuni.</p>' : '');
        }
        async function aUpNoteSave() {
            await aRun(async () => {
                const d = await adminApi('/users/' + aProf.user.id + '/note', 'POST', { note: $a('upNote').value });
                aProf.user.adminNote = d.note; aToast('Maelezo yamehifadhiwa.');
            });
        }

        /* ----- Miamala ----- */
        const UP_PF = [['', 'Zote'], ['buy', 'Ununuzi'], ['gift', 'Zawadi'], ['admin', 'Admin'], ['wait', 'Zinasubiri'], ['fail', 'Zimeshindwa']];
        const upPayHit = (x, f) => !f || (f === 'wait' ? x.status === 'pending' : f === 'fail' ? x.status === 'failed' : x.kind === f);
        function upPayInfo(x) {
            const unl = x.unlimited_days > 0;
            const right = x.amount_tzs ? 'TZS ' + tzs(x.amount_tzs) : unl ? '∞ siku ' + x.unlimited_days : upSign(x.coins_awarded) + ' coin';
            let c = x.status === 'failed' ? 'fail' : x.status === 'pending' ? 'wait' : x.kind === 'gift' ? 'gift' : x.kind === 'admin' ? 'adm' : 'ok';
            const ic = x.status === 'failed' ? 'fail' : x.status === 'pending' ? 'wait' : x.kind === 'gift' ? 'gift' : x.kind === 'admin' ? 'users' : 'cash';
            return { right, c, ic };
        }
        function aUpPayRow(x) {
            const st = PAY_STATUS[x.status] || { label: x.status, cls: 'neutral' }, f = upPayInfo(x);
            const adm = /^admin:(\d+)/.exec(x.provider_ref || '');
            return '<div class="up-it" tabindex="0" role="button" onclick="this.classList.toggle(\'open\')" onkeydown="if(event.key===\'Enter\')this.classList.toggle(\'open\')"><div class="up-ih"><span class="up-ic ' + f.c + '">' + aIc(f.ic, 17) + '</span><span class="up-im"><b>' + esc(x.package_label || UP_KIND[x.kind]) + '</b><small>' + esc(fmtDate(x.created_at, true)) + ' · ' + esc(UP_KIND[x.kind]) + (x.offer ? ' · Offer' : '') + '</small></span><span class="up-ir ' + f.c + '">' + esc(f.right) + '<small><span class="badge ' + st.cls + '">' + st.label + '</span></small></span></div>'
                + '<div class="up-det"><dl class="a-dl">' + upDl('Reference', '<span class="mono" style="font-size:.66rem">' + esc(x.reference) + '</span>')
                + (x.phone_number ? upDl('Simu ya malipo', esc(localPhone(x.phone_number))) : '') + (x.provider_ref && !adm ? upDl('Ref ya mtoa huduma', '<span class="mono" style="font-size:.66rem">' + esc(x.provider_ref) + '</span>') : '')
                + upDl('Coins', upSign(x.coins_awarded)) + (x.unlimited_days ? upDl('Unlimited', 'Siku ' + x.unlimited_days) : '') + (x.amount_tzs ? upDl('Kiasi', 'TZS ' + tzs(x.amount_tzs)) : '')
                + (adm ? upDl('Aliyefanya', 'Admin #' + adm[1]) : '') + upDl('Ilianzishwa', esc(upDt(x.created_at))) + (x.completed_at ? upDl('Ilikamilika', esc(upDt(x.completed_at))) : '')
                + (x.trashed ? upDl('Trash', 'Yupo Trash') : '') + '</dl></div></div>';
        }
        function aUpPay(u, p) {
            const f = aPf.pay, all = p.payments, list = all.filter(x => upPayHit(x, f));
            const chips = '<nav class="au-tabs up-fl">' + UP_PF.map(c => '<button type="button" class="' + (f === c[0] ? 'sel' : '') + '" onclick="aPf.pay=\'' + c[0] + '\';aUpPaint()">' + c[1] + '<em>' + tzs(all.filter(x => upPayHit(x, c[0])).length) + '</em></button>').join('') + '</nav>';
            const tot = list.filter(x => x.status === 'completed' && x.amount_tzs > 0).reduce((a, x) => a + x.amount_tzs, 0);
            let day = '', html = '';
            list.forEach(x => { const d = upDayLabel(x.created_at); if (d !== day) { day = d; html += '<div class="up-day">' + esc(d) + '</div>'; } html += aUpPayRow(x); });
            return chips + '<div class="up-sum"><span>Miamala <b>' + tzs(list.length) + '</b></span><span>Zilizokamilika <b>TZS ' + tzs(tot) + '</b></span></div>' + (html || '<div class="a-empty">Hakuna miamala.</div>')
                + '<button type="button" class="ax-btn" onclick="aUpCsv()">' + aIc('dl', 16) + ' Pakua ripoti (CSV)</button>';
        }

        /* ----- Hati ----- */
        function aUpDocRow(x) {
            const t = docT(x.doc_type);
            return '<div class="up-it" tabindex="0" role="button" onclick="this.classList.toggle(\'open\')" onkeydown="if(event.key===\'Enter\')this.classList.toggle(\'open\')"><div class="up-ih"><span class="up-ic doc t-' + esc(x.doc_type) + '">' + aIc(t.ic, 17) + '</span><span class="up-im"><b>' + esc(x.doc_label || t.l) + '</b><small>' + esc(fmtDate(x.created_at, true)) + ' · ' + esc(t.l) + '</small></span><span class="up-ir">' + (x.coins_spent ? '<span class="up-co"><span class="mcoin"></span>-' + tzs(x.coins_spent) + '</span>' : '<span class="badge unl">Bure</span>') + '</span></div>'
                + '<div class="up-det"><dl class="a-dl">' + upDl('Aina ya hati', esc(t.l)) + upDl('Maelezo', esc(x.doc_label || '—')) + upDl('Coins zilizokatwa', x.coins_spent ? tzs(x.coins_spent) : 'Hakuna (Unlimited/Admin)') + upDl('Muda', esc(upDt(x.created_at))) + upDl('Namba ya rekodi', '#' + Number(x.id)) + '</dl></div></div>';
        }
        function aUpDoc(u, p) {
            const f = aPf.doc, all = p.documents, list = all.filter(x => !f || x.doc_type === f);
            const types = Object.keys(DOC_T).concat([...new Set(all.map(x => x.doc_type))].filter(t => !DOC_T[t]));
            const chips = '<nav class="au-tabs up-fl">' + [['', 'Zote']].concat(types.map(t => [t, docT(t).l])).map(c => '<button type="button" class="' + (f === c[0] ? 'sel' : '') + '" onclick="aPf.doc=\'' + c[0] + '\';aUpPaint()">' + esc(c[1]) + '<em>' + tzs(all.filter(x => !c[0] || x.doc_type === c[0]).length) + '</em></button>').join('') + '</nav>';
            const used = list.reduce((a, x) => a + x.coins_spent, 0);
            let day = '', html = '';
            list.forEach(x => { const d = upDayLabel(x.created_at); if (d !== day) { day = d; html += '<div class="up-day">' + esc(d) + '</div>'; } html += aUpDocRow(x); });
            return chips + '<div class="up-sum"><span>Hati <b>' + tzs(list.length) + '</b></span><span>Coins zilizotumika <b>' + tzs(used) + '</b></span></div>' + (html || '<div class="a-empty">Hajatengeneza hati.</div>')
                + '<p class="up-hint">Hati yenyewe haihifadhiwi kwenye mfumo; hapa unaona rekodi ya aliyotengeneza, lini na coins zilizokatwa.</p>';
        }

        /* ----- Shughuli (kila kitu kwa mpangilio wa muda) ----- */
        function aUpEvents(p) {
            const us = p.user, ev = [];
            ev.push({ t: us.createdAt, c: 'acc', ic: 'users', h: 'Alijisajili', s: 'Akaunti ilifunguliwa' });
            p.payments.forEach(x => {
                const f = upPayInfo(x), st = x.status === 'failed' ? 'Imeshindwa' : x.status === 'pending' ? 'Inasubiri' : x.kind === 'gift' ? 'Zawadi' : x.kind === 'admin' ? 'Marekebisho ya admin' : 'Imekamilika';
                ev.push({ t: x.created_at, c: f.c, ic: f.ic, h: x.package_label || UP_KIND[x.kind], s: st + ' · ' + f.right + (x.amount_tzs && x.coins_awarded ? ' · +' + tzs(x.coins_awarded) + ' coin' : '') });
            });
            p.documents.forEach(x => ev.push({ t: x.created_at, c: 'doc', ic: docT(x.doc_type).ic, h: x.doc_label || docT(x.doc_type).l, s: 'Alitengeneza ' + docT(x.doc_type).l + ' · ' + (x.coins_spent ? 'coin ' + x.coins_spent : 'bure') }));
            p.devices.forEach(d => ev.push({ t: d.at, c: 'dev', ic: 'power', h: 'Kifaa kimesajiliwa', s: d.device + (d.shared ? ' · kinashirikiwa na akaunti nyingine' : '') }));
            p.push.forEach(d => ev.push({ t: d.at, c: 'dev', ic: 'bell', h: 'Aliwasha arifa', s: upUa(d.ua) }));
            if (us.lastLoginAt) ev.push({ t: us.lastLoginAt, c: 'acc', ic: 'unlock', h: 'Login ya mwisho', s: 'Jumla ya login ' + tzs(us.loginCount) });
            if (us.lastSeenAt) ev.push({ t: us.lastSeenAt, c: 'acc', ic: 'ok', h: 'Alionekana mara ya mwisho', s: 'Alitumia app' });
            return ev.filter(e => e.t).sort((a, b) => b.t - a.t);
        }
        function aUpTl(u, p) {
            const ev = aUpEvents(p), shown = ev.slice(0, aTlN);
            let day = '', html = '';
            shown.forEach(e => { const d = upDayLabel(e.t); if (d !== day) { day = d; html += '<div class="up-day up-dayt">' + esc(d) + '</div>'; } html += '<div class="up-te c-' + e.c + '"><b>' + esc(e.h) + '</b><small>' + esc(e.s) + '</small><time>' + esc(new Date(e.t).toLocaleTimeString('sw-TZ', { hour: '2-digit', minute: '2-digit' })) + '</time></div>'; });
            return '<div class="up-sum"><span>Matukio <b>' + tzs(ev.length) + '</b></span><span>Ya kwanza <b>' + esc(fmtDate(ev.length ? ev[ev.length - 1].t : 0)) + '</b></span></div><div class="up-tl">' + html + '</div>'
                + (ev.length > aTlN ? '<button type="button" class="ax-btn" onclick="aTlN+=60;aUpPaint()">Onyesha zaidi (' + tzs(ev.length - aTlN) + ')</button>' : '');
        }

        /* ----- Usalama, vifaa na akaunti zinazohusiana ----- */
        function aUpSec(u, p) {
            const us = p.user, now = Date.now();
            return '<section class="up-card"><h4>Hali ya akaunti</h4><dl class="a-dl">'
                + upDl('Akaunti', upYes(us.isBlocked, 'Imezuiwa', 'Hai')) + upDl('Ameingia kwenye kifaa', upYes(false, '', us.hasSession ? 'Ndiyo (kifaa kimoja)' : 'Hajaingia bado'))
                + upDl('Nenosiri la muda', us.mustChangePassword ? '<span class="au-pill un">Halijabadilishwa</span>' : 'Hapana')
                + upDl('Majaribio ya reset yaliyoshindwa', tzs(us.resetFails)) + upDl('Kufuli ya reset', us.resetLockedUntil > now ? '<span class="au-pill bl">Hadi ' + esc(upDt(us.resetLockedUntil)) + '</span>' : 'Hakuna')
                + upDl('Bonasi ya bure', us.freeBonusGranted ? 'Alipewa' : 'Hakupewa') + upDl('Login ya mwisho', esc(upDt(us.lastLoginAt))) + upDl('Idadi ya login', tzs(us.loginCount)) + '</dl></section>'
                + '<section class="up-card"><h4>Vifaa vilivyotumika kujisajili/kuingia <small>' + p.devices.length + '</small></h4>'
                + (p.devices.map(d => '<div class="up-rel"><span class="up-ic dev">' + aIc('power', 16) + '</span><span class="up-im"><b>Kifaa ' + esc(d.device) + '</b><small>' + esc(upDt(d.at)) + '</small></span>' + (d.shared ? '<span class="au-pill bl">Kinashirikiwa</span>' : '') + '</div>').join('') || '<p class="up-hint">Hakuna rekodi ya kifaa.</p>') + '</section>'
                + '<section class="up-card"><h4>Arifa (push) <small>' + p.push.length + '</small></h4>'
                + (p.push.map(d => '<div class="up-rel"><span class="up-ic dev">' + aIc('bell', 16) + '</span><span class="up-im"><b>' + esc(upUa(d.ua)) + '</b><small>Imewashwa ' + esc(upDt(d.at)) + '</small></span></div>').join('') || '<p class="up-hint">Hajawasha arifa kwenye kifaa chochote.</p>') + '</section>'
                + '<section class="up-card"><h4>Akaunti zinazohusiana <small>' + p.related.length + '</small></h4>'
                + (p.related.map(r => '<div class="up-rel"><span class="au-av" style="background:' + avBg(r.name) + ';width:34px;height:34px;border-radius:11px;font-size:.9rem">' + esc(String(r.name || '?').trim().charAt(0).toUpperCase()) + '</span><span class="up-im"><b>' + esc(r.name) + '</b><small>' + esc(localPhone(r.phone) || r.email || '—') + ' · alijiunga ' + esc(fmtDate(r.createdAt)) + ' · kupitia ' + esc(r.via.map(v => v === 'device' ? 'kifaa' : 'kivinjari').join(' + ')) + '</small></span>' + (r.blocked ? '<span class="au-pill bl">Amezuiwa</span>' : '') + '</div>').join('')
                    || '<p class="up-hint">Hakuna akaunti nyingine iliyotumia kifaa au kivinjari kimoja na huyu.</p>')
                + (p.related.length ? '<p class="up-hint">Kifaa/kivinjari kimoja kinaweza kumaanisha mtu mmoja mwenye akaunti nyingi (mfano za kupata bonasi mara mbili) au familia inayotumia simu moja.</p>' : '') + '</section>';
        }

        /* ----- Vitendo ----- */
        function aUpAct(u, p) {
            const i = aProfI;
            if (u.isAdmin) return '<div class="a-empty">Hii ni akaunti ya admin — vitendo vya coins, kuzuia na kufuta havipatikani.</div>';
            return '<div class="a-field"><span>Sababu ya kubadilisha coins</span><input id="a_reason" maxlength="80" placeholder="Mfano: Fidia ya malipo"></div><div class="a-field"><span>Ongeza / punguza coins</span><input id="a_coin" type="number" inputmode="numeric" placeholder="Mfano 10 au -5"></div><div class="a-quick"><button onclick="aQ(10)">+10</button><button onclick="aQ(50)">+50</button><button onclick="aQ(100)">+100</button><button onclick="aQ(-10)">-10</button></div>'
                + '<div class="a-btns"><button class="a-btn v full" onclick="aCoinSave(' + i + ')">' + aIc('save', 16) + 'Hifadhi Coins</button><button class="a-btn ' + (u.is_blocked ? 'g' : 'o') + '" onclick="aBlock(' + i + ')">' + aIc(u.is_blocked ? 'unlock' : 'ban', 16) + (u.is_blocked ? 'Mfungulie' : 'Mzuie') + '</button><button class="a-btn r" onclick="aDel(' + i + ')">' + aIc('trash', 16) + 'Futa</button>'
                + '<button class="a-btn s full" onclick="aPwOpen(' + i + ')">' + aIc('unlock', 16) + 'Weka Nenosiri Jipya</button><button class="a-btn s full" onclick="aUpLogout(' + i + ')">' + aIc('power', 16) + 'Mtoe kwenye vifaa vyote</button></div>';
        }
        async function aUpLogout(i) {
            const u = aUsrs[i];
            if (!await aConfirm({ title: 'Mtoe kwenye vifaa vyote?', msg: u.full_name + ' ataondolewa kwenye kila kifaa na atalazimika kuingia tena kwa nenosiri lake.', ok: 'Mtoe', tone: 'orange', icon: 'power' })) return;
            await aRun(async () => { await adminApi('/users/' + u.id + '/logout', 'POST'); aToast('Ametolewa kwenye vifaa vyote.'); });
        }

        /* ----- Ripoti ya CSV ya mtumiaji mmoja ----- */
        function aUpCsv() {
            const p = aProf; if (!p) { aToast('Subiri taarifa zipakie.', 1); return; }
            const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
            const dt = ms => ms ? new Date(ms).toLocaleString('en-GB') : '';
            const us = p.user, s = p.summary, c = p.coins, rows = [
                ['TAARIFA ZA AKAUNTI'], ['Jina', us.fullName], ['Simu', localPhone(us.phone)], ['Barua pepe', us.email], ['ID', us.id], ['Alijiunga', dt(us.createdAt)],
                ['Salio (coins)', us.coins], ['Unlimited hadi', dt(us.unlimitedUntil)], ['Amezuiwa', us.isBlocked ? 'Ndiyo' : 'Hapana'], ['Login ya mwisho', dt(us.lastLoginAt)], ['Alionekana mara ya mwisho', dt(us.lastSeenAt)], ['Idadi ya login', us.loginCount], ['Maelezo ya admin', us.adminNote], [],
                ['MUHTASARI'], ['Amelipa jumla (TZS)', s.spentTzs], ['Idadi ya manunuzi', s.buyCount], ['Hati zote', s.docs], ['Coins zimeingia', c.credited], ['Coins zimetumika', c.used], ['Salio linalotarajiwa', c.expected], ['Tofauti na salio halisi', c.diff], [],
                ['MIAMALA'], ['Tarehe', 'Reference', 'Aina', 'Kifurushi/Sababu', 'TZS', 'Coins', 'Siku za Unlimited', 'Simu', 'Hali', 'Ref ya mtoa huduma', 'Ilikamilika']
            ].concat(p.payments.map(x => [dt(x.created_at), x.reference, UP_KIND[x.kind], x.package_label, x.amount_tzs, x.coins_awarded, x.unlimited_days, localPhone(x.phone_number), x.status, x.provider_ref, dt(x.completed_at)]),
                [[], ['HATI'], ['Tarehe', 'Aina', 'Maelezo', 'Coins zilizokatwa', 'Rekodi #']], p.documents.map(x => [dt(x.created_at), docT(x.doc_type).l, x.doc_label, x.coins_spent, x.id]));
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
            a.download = 'mtumiaji-' + us.id + '-' + (us.fullName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ripoti') + '.csv';
            document.body.appendChild(a); a.click(); a.remove();
        }
        /* Mteja aliyesahau nenosiri: admin anampa nenosiri la muda */
        let aLastPw = '';
        function aPwOpen(i) {
            const u = aUsrs[i];
            aOpen('<div class="a-sh-head"><span class="a-ri" style="background:rgba(255,255,255,.2)">' + aIc('unlock', 24) + '</span><div><h3>Nenosiri Jipya</h3><p>' + esc(u.full_name) + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body">'
                + '<p style="font-size:.78rem;color:#475569;margin-bottom:12px;line-height:1.5">Mteja ataondolewa kwenye vifaa vyote na ataombwa kuweka nenosiri lake mwenyewe akishaingia.</p>'
                + '<div class="a-field"><span>Nenosiri la muda (acha wazi litengenezwe lenyewe)</span><input id="a_pw" type="text" autocomplete="off" maxlength="64" placeholder="Angalau herufi 8"></div>'
                + '<div class="a-btns"><button class="a-btn v full" onclick="aPwDo(' + i + ')">' + aIc('ok', 16) + 'Weka Nenosiri</button><button class="a-btn s full" onclick="aUserOpen(' + i + ')">Rudi</button></div></div>');
        }
        async function aPwDo(i) {
            const u = aUsrs[i], v = $a('a_pw').value.trim();
            if (v && v.length < 8) { aToast('Nenosiri liwe na angalau herufi 8.', 1); return; }
            if (!await aConfirm({ title: 'Weka nenosiri jipya?', msg: u.full_name + ' ataondolewa kwenye vifaa vyote na atatumia nenosiri hili kuingia.', ok: 'Weka', tone: 'purple', icon: 'unlock' })) return;
            await aRun(async () => { const d = await adminApi('/users/' + u.id + '/password', 'POST', v ? { newPassword: v } : {}); aPwShow(i, d.password); });
        }
        function aPwShow(i, pw) {
            aLastPw = pw;
            const u = aUsrs[i];
            aOpen('<div class="a-sh-head"><span class="a-ri" style="background:rgba(255,255,255,.2)">' + aIc('ok', 24) + '</span><div><h3>Nenosiri Limewekwa</h3><p>' + esc(u.full_name) + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body">'
                + '<p style="font-size:.78rem;color:#475569;margin-bottom:10px;line-height:1.5">Mpe mteja nenosiri hili. Halitaonekana tena ukifunga.</p>'
                + '<div class="mono" style="font-size:1.5rem;font-weight:800;letter-spacing:.06em;text-align:center;padding:16px;border-radius:16px;background:#f5f3ff;color:#4c1d95;margin-bottom:12px;word-break:break-all;user-select:all">' + esc(pw) + '</div>'
                + '<div class="a-btns"><button class="a-btn v full" onclick="aPwCopy()">Nakili Nenosiri</button><button class="a-btn s full" onclick="aLastPw=\'\';aClose()">Funga</button></div></div>');
        }
        function aPwCopy() {
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(aLastPw).then(() => aToast('Imenakiliwa.'), () => aToast('Imeshindwa kunakili.', 1));
            else aToast('Nakili mwenyewe kwenye skrini.', 1);
        }
        function aQ(n) { const e = $a('a_coin'); e.value = (parseInt(e.value, 10) || 0) + n; }
        async function aCoinSave(i) {
            const v = parseInt($a('a_coin').value, 10);
            if (!v) { aToast('Weka namba sahihi.', 1); return; }
            await aRun(async () => { const d = await adminApi('/users/' + aUsrs[i].id + '/coins', 'POST', { delta: v, reason: $a('a_reason').value }); aUsrs[i].coins = d.coins; aCache.users = null; aToast('Salio jipya: ' + d.coins); aUsersDraw(); aUserOpen(i); });
        }
        async function aBlock(i) {
            const u = aUsrs[i], b = !u.is_blocked;
            if (!await aConfirm(b ? { title: 'Mzuie mtumiaji?', msg: 'Mtumiaji huyu hataweza kutumia app hadi umfungulie.', ok: 'Mzuie', tone: 'orange', icon: 'ban' } : { title: 'Mfungulie mtumiaji?', msg: 'Mtumiaji huyu ataruhusiwa kutumia app tena.', ok: 'Mfungulie', tone: 'green', icon: 'unlock' })) return;
            await aRun(async () => { await adminApi('/users/' + u.id + '/block', 'POST', { blocked: b }); u.is_blocked = b; aCache.users = null; aToast('Imefanyika.'); aUsersDraw(); aUserOpen(i); });
        }
        async function aDel(i) {
            if (!await aConfirm({ title: 'Futa akaunti?', msg: 'Akaunti hii itafutwa kabisa. Rekodi za malipo na hati zake zitabaki kwenye mapato yako (hazifutwi), ila hazitaunganishwa tena na akaunti hii. Haiwezi kurudishwa.', ok: 'Futa', tone: 'red', icon: 'trash' })) return;
            await aRun(async () => { await adminApi('/users/' + aUsrs[i].id, 'DELETE'); aUsrs.splice(i, 1); aCache = {}; aToast('Amefutwa.'); aClose(); aUsersDraw(); });
        }

        /* ---------- Bei ---------- */
        async function aPrices() {
            if (!aPk.length) $a('adminBody').innerHTML = aLoader(); else aPricesDraw();
            await aRun(async () => { aPk = (await adminApi('/packages')).packages; aPricesDraw(); });
        }
        function aPricesDraw() {
            if (aCur !== 'prices') return;
            const card = (p, i) => {
                const off = p.active === false ? '<span class="a-off">IMEZIMWA</span>' : '';
                if (p.category === 'unlimited') return '<button class="a-pcard unl' + (p.active === false ? ' off' : '') + '" onclick="aPkOpen(' + i + ')">' + off + '<div class="a-pnum">' + aIc('inf', 26) + 'Unlimited</div><small>Siku ' + Number(p.unlimitedDays) + ' · Hati bila kikomo</small><div class="a-pprice mono">TZS ' + tzs(p.amountTzs) + '</div></button>';
                return '<button class="a-pcard' + (p.active === false ? ' off' : '') + '" onclick="aPkOpen(' + i + ')">' + off + '<div class="a-pnum mono"><span class="mcoin"></span>' + tzs(p.coins) + '</div><small>Coins · ~Hati ' + Math.floor(p.coins / (genCost || 1)) + '</small><div class="a-pprice mono">TZS ' + tzs(p.amountTzs) + '</div></button>';
            };
            const coins = aPk.map((p, i) => p.category !== 'unlimited' ? card(p, i) : '').join(''), unl = aPk.map((p, i) => p.category === 'unlimited' ? card(p, i) : '').join('');
            $a('adminBody').innerHTML = '<div class="a-pgrid">' + coins + unl + '<button class="a-pcard add" onclick="aPkOpen(-1)"><span style="display:grid;justify-items:center;gap:6px">' + aIc('plus', 26) + 'Kifurushi kipya</span></button></div><div class="a-savebar"><button class="a-btn s" onclick="aResetPrices()">Rudisha bei za awali</button></div>';
            aCostsCard();
        }
        async function aCostsCard() {
            await aRun(async () => {
                const c = (await adminApi('/costs')).costs;
                if (aCur !== 'prices' || $a('kpCostBox')) return;
                const f = (k, l) => '<div class="kpc ' + k + '"><label for="kpc_' + k + '">' + l + '</label><div><button type="button" aria-label="Punguza ' + l + '" onclick="aCostStep(\'' + k + '\',-1)">−</button><input id="kpc_' + k + '" type="number" inputmode="numeric" min="1" max="1000" value="' + Number(c[k]) + '"><button type="button" aria-label="Ongeza ' + l + '" onclick="aCostStep(\'' + k + '\',1)">+</button></div></div>';
                $a('adminBody').insertAdjacentHTML('afterbegin', '<section id="kpCostBox"><h3>Coins kwa kila huduma</h3><p>Idadi inayokatwa kwa hati moja</p><div class="kpc-grid">'
                    + f('tin', 'TIN Certificate') + f('bl', 'Business License') + f('sticker', 'Sticker') + f('nida', 'Copy ya NIDA')
                    + f('cardcopy', 'Nakala ya Kadi') + f('wakala', 'Bando la Wakala') + f('nauli', 'Stika ya Nauli') + f('tozo', 'Bango la Tozo')
                    + f('passport', 'Passport Size') + f('sigstamp', 'Sahihi & Muhuri') + f('idcard', 'Kadi ya Kazi')
                    + '</div><button type="button" class="kpc-save" onclick="aCostsSave()">Hifadhi bei za huduma</button></section><h3 class="kpc-title">Vifurushi vya kuuza</h3>');
            });
        }
        function aCostStep(k, d) { const el = $a('kpc_' + k); el.value = Math.min(1000, Math.max(1, (Number(el.value) || 1) + d)); }
        async function aCostsSave() {
            await aRun(async () => {
                const body = {};
                ['tin', 'bl', 'sticker', 'nida', 'cardcopy', 'wakala', 'nauli', 'tozo', 'passport', 'sigstamp', 'idcard'].forEach(k => { body[k] = Number($a('kpc_' + k).value); });
                kpApplyCosts((await adminApi('/costs', 'PUT', body)).costs);
                aToast('Bei za huduma zimehifadhiwa.');
            });
        }
        function aPkOpen(i) {
            aEdit = i;
            const p = i < 0 ? { category: 'coins', coins: 10, unlimitedDays: 30, amountTzs: 1000, active: true } : aPk[i], unl = p.category === 'unlimited';
            aOpen('<div class="a-sh-head"><span class="a-ri" style="background:rgba(255,255,255,.2)">' + (unl ? aIc('inf', 24) : '<span class="mcoin" style="width:30px;height:30px"></span>') + '</span><div><h3>' + (i < 0 ? 'Kifurushi kipya' : 'Hariri kifurushi') + '</h3><p>' + (unl ? 'Unlimited · Siku ' + p.unlimitedDays : tzs(p.coins) + ' Coins') + ' · TZS ' + tzs(p.amountTzs) + '</p></div><button class="a-sh-x" onclick="aClose()">&times;</button></div><div class="a-sh-body">'
                + '<div class="a-field"><span>Aina</span><select id="pk_c" onchange="aPkType()"><option value="coins"' + (unl ? '' : ' selected') + '>Coins</option><option value="unlimited"' + (unl ? ' selected' : '') + '>Unlimited</option></select></div>'
                + '<div class="a-field" id="pk_cw"><span>Idadi ya Coins</span><input id="pk_n" type="number" min="1" value="' + (p.coins || 10) + '"></div>'
                + '<div class="a-field" id="pk_dw"><span>Siku za Unlimited</span><input id="pk_d" type="number" min="1" max="365" value="' + (p.unlimitedDays || 30) + '"></div>'
                + '<div class="a-field"><span>Bei (TZS)</span><input id="pk_p" type="number" min="100" value="' + p.amountTzs + '"></div>'
                + '<div class="a-field"><span>Hali</span><select id="pk_a"><option value="1"' + (p.active !== false ? ' selected' : '') + '>Inaonekana kwa watumiaji</option><option value="0"' + (p.active === false ? ' selected' : '') + '>Imezimwa</option></select></div>'
                + '<div class="a-btns"><button class="a-btn v full" onclick="aPkSave()">' + aIc('save', 16) + 'Hifadhi</button>' + (i < 0 ? '' : '<button class="a-btn r" onclick="aPkDel()">' + aIc('trash', 16) + 'Ondoa</button>') + '<button class="a-btn s' + (i < 0 ? ' full' : '') + '" onclick="aClose()">Funga</button></div></div>');
            aPkType();
        }
        function aPkType() { const u = $a('pk_c').value === 'unlimited'; $a('pk_cw').style.display = u ? 'none' : 'grid'; $a('pk_dw').style.display = u ? 'grid' : 'none'; }
        async function aPkPush(list, msg) {
            await aRun(async () => { const d = await adminApi('/packages', 'PUT', { packages: list }); aPk = d.packages; aClose(); aPricesDraw(); aToast(msg); loadPackages(); });
        }
        function aPkSave() {
            const unl = $a('pk_c').value === 'unlimited';
            const o = { category: unl ? 'unlimited' : 'coins', coins: unl ? 0 : +$a('pk_n').value, unlimitedDays: unl ? +$a('pk_d').value : 0, amountTzs: +$a('pk_p').value, active: $a('pk_a').value === '1' };
            const list = aPk.map(x => Object.assign({}, x));
            if (aEdit < 0) list.push(o); else list[aEdit] = Object.assign(list[aEdit], o);
            aPkPush(list, 'Kifurushi kimehifadhiwa.');
        }
        async function aPkDel() {
            if (!await aConfirm({ title: 'Ondoa kifurushi?', msg: 'Kifurushi hiki kitaondolewa kwenye orodha ya bei.', ok: 'Ondoa', tone: 'red', icon: 'trash' })) return;
            const list = aPk.filter((_, k) => k !== aEdit);
            if (!list.length) { aToast('Lazima abaki kifurushi angalau kimoja.', 1); return; }
            aPkPush(list, 'Kimeondolewa.');
        }
        async function aResetPrices() { if (!await aConfirm({ title: 'Rudisha bei za awali?', msg: 'Bei na vifurushi vya sasa vitabadilishwa na vile vya awali.', ok: 'Rudisha', tone: 'orange', icon: 'wait' })) return; await aRun(async () => { await adminApi('/packages', 'DELETE'); aToast('Zimerudishwa.'); aPrices(); loadPackages(); }); }

        /* ---------- Offer ---------- */
        const OF = { bonus: ['🪙', 'Bonus ya coin', ['bonus', 'packageIds']], special: ['📦', 'Kifurushi maalum', ['coins', 'days', 'amountTzs']],
            discount: ['🏷️', 'Punguzo la bei', ['percent', 'packageIds']], newbie: ['🌱', 'Mteja mpya', ['percent', 'bonus', 'packageIds']],
            happy: ['⏰', 'Happy Hour', ['percent', 'fromHour', 'toHour', 'packageIds']], service: ['📄', 'Punguzo la huduma', ['docType', 'cost']],
            comeback: ['👋', 'Rudi tena', ['idleDays', 'percent', 'bonus', 'packageIds']], gift: ['🎁', 'Zawadi ya bure', ['coins']] };
        const OFL = { bonus: 'Coin za bonus', packageId: 'Kifurushi', coins: 'Coins', days: 'Siku za Unlimited', amountTzs: 'Bei (TZS)', percent: 'Punguzo %', fromHour: 'Kuanzia saa (0–23)', toHour: 'Hadi saa (1–24)', docType: 'Huduma', cost: 'Coins mpya', idleDays: 'Siku bila kununua' };
        let ofEdit = null, ofType = 'bonus', ofFilter = 'all', ofData = { offers: [], packages: [] };
        /* ---------- Matangazo (Ads ya Home) ---------- */
        let aAdsList = [], aAdDraft = null, aAdIdx = -1;
        const AD_BGS = [['ocean', 'Bahari', 'linear-gradient(135deg,#0ea5e9,#2563eb)'], ['emerald', 'Kijani', 'linear-gradient(135deg,#10b981,#0f766e)'], ['sunset', 'Machweo', 'linear-gradient(135deg,#fb923c,#e11d48)'], ['berry', 'Zambarau', 'linear-gradient(135deg,#a855f7,#ec4899)'], ['night', 'Usiku', 'linear-gradient(135deg,#334155,#0f172a)'], ['gold', 'Dhahabu', 'linear-gradient(135deg,#fbbf24,#ea580c)']];
        const AD_DEST = [['', 'Link ya nje (andika chini)'], ['/?view=chat', '💬 Chat na sisi moja kwa moja'], ['/?view=wallet', 'Nunua Coins'], ['/?view=tin', 'TIN Certificate'], ['/?view=bl', 'Business License'], ['/?view=sticker', 'Sticker'], ['/?view=nida', 'Copy ya NIDA'], ['/?view=cardcopy', 'Nakala ya Kadi'], ['/?view=wakala', 'Bando la Wakala'], ['/?view=nauli', 'Stika ya Nauli'], ['/?view=tozo', 'Bango la Tozo'], ['/?view=passport', 'Passport Size'], ['/?view=sigstamp', 'Sahihi & Muhuri'], ['/?view=idcard', 'Kadi ya Kazi']];
        const AD_TYPE_L = { text: 'Maandishi', image: 'Picha + maandishi' };
        const AD_MAX = 12;

        async function aAds() {
            $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                const d = await adminApi('/ads');
                if (aCur !== 'ads') return;
                aAdsList = Array.isArray(d.ads) ? d.ads : [];
                aAdsDraw();
            });
        }
        function aAdsDraw() {
            const n = aAdsList.length;
            let h = '<div class="ad-head"><div><h3>Matangazo ya Home</h3><p>Yanaonekana juu ya Home kama slaidi (' + n + '/' + AD_MAX + '). Ukiweka hata moja, matangazo ya kawaida yanaondoka.</p></div>'
                + (n < AD_MAX ? '<button class="a-btn v" onclick="aAdEdit(-1)">' + aIc('plus', 16) + 'Ongeza</button>' : '') + '</div>';
            if (!n) h += '<div class="ad-empty">Bado hujaweka tangazo lolote.<br>Bonyeza <b>Ongeza</b> uweke picha, maandishi au link.</div>';
            aAdsList.forEach((a, i) => {
                const off = a.active === false;
                h += '<div class="ad-card' + (off ? ' off' : '') + '"><div class="ad-prev" id="adp' + i + '"></div>'
                    + '<div class="ad-meta"><span class="ad-tag">' + esc(a.image ? AD_TYPE_L.image : AD_TYPE_L.text) + '</span><b>' + esc(a.title || a.text || '(bila kichwa)') + '</b>' + (off ? '<em>Imezimwa</em>' : '') + '</div>'
                    + '<div class="ad-act"><button class="a-btn s" onclick="aAdEdit(' + i + ')">Hariri</button>'
                    + '<button class="a-btn s" aria-label="Juu" ' + (i === 0 ? 'disabled style="opacity:.4"' : '') + ' onclick="aAdMove(' + i + ',-1)">↑</button>'
                    + '<button class="a-btn s" aria-label="Chini" ' + (i === n - 1 ? 'disabled style="opacity:.4"' : '') + ' onclick="aAdMove(' + i + ',1)">↓</button>'
                    + '<button class="a-btn ' + (off ? 'g' : 'o') + '" onclick="aAdToggle(' + i + ')">' + (off ? 'Washa' : 'Zima') + '</button>'
                    + '<button class="a-btn r" aria-label="Futa" onclick="aAdDel(' + i + ')">' + aIc('trash', 16) + '</button></div></div>';
            });
            $a('adminBody').innerHTML = h;
            aAdsList.forEach((a, i) => { const b = $a('adp' + i); if (b && window.khBuildSlide) b.appendChild(window.khBuildSlide(a, { preview: true })); });
        }
        /* Inatuma orodha nzima kwa server. Inarudisha true ikifanikiwa. */
        async function aAdsPush(list, msg) {
            try {
                const d = await adminApi('/ads', 'PUT', { ads: list });
                aAdsList = d.ads || list;
                aToast(msg || 'Imehifadhiwa.');
                if (window.khLoadAds) window.khLoadAds();
                if (aCur === 'ads') aAdsDraw();
                return true;
            } catch (e) { aToast(e.message, 1); return false; }
        }
        function aAdMove(i, dir) {
            const j = i + dir; if (j < 0 || j >= aAdsList.length) return;
            const l = aAdsList.slice(); const t = l[i]; l[i] = l[j]; l[j] = t;
            aAdsPush(l, 'Mpangilio umebadilishwa.');
        }
        function aAdToggle(i) {
            const l = aAdsList.map(a => Object.assign({}, a)); l[i].active = l[i].active === false;
            aAdsPush(l, l[i].active ? 'Tangazo limewashwa.' : 'Tangazo limezimwa.');
        }
        async function aAdDel(i) {
            if (!await aConfirm({ title: 'Futa tangazo?', msg: 'Tangazo hili litaondolewa kwenye Home la watumiaji wote.', ok: 'Futa', tone: 'red', icon: 'trash' })) return;
            const l = aAdsList.slice(); l.splice(i, 1);
            aAdsPush(l, 'Tangazo limefutwa.');
        }

        /* ----- Fomu ya kuongeza / kuhariri ----- */
        function aAdEdit(i) {
            aAdIdx = i;
            aAdDraft = i >= 0 ? JSON.parse(JSON.stringify(aAdsList[i])) : { type: 'text', title: '', text: '', button: '', link: '', image: '', bg: 'ocean', active: true };
            aAdForm();
        }
        function aAdSet(k, v, redraw) { aAdDraft[k] = v; aAdDraft.type = aAdDraft.image ? 'image' : 'text'; delete aAdDraft.video; if (redraw) aAdForm(); else aAdPrev(); }
        function aAdPrev() {
            const box = $a('adPv'); if (!box || !window.khBuildSlide) return;
            box.textContent = '';
            box.appendChild(window.khBuildSlide(aAdDraft, { preview: true }));
            const th = $a('adThumb');
            if (th) th.style.backgroundImage = aAdDraft.image ? 'url("' + String(aAdDraft.image).replace(/["\\\n]/g, '') + '")' : 'none';
        }
        function aAdForm() {
            const d = aAdDraft;
            d.type = d.image ? 'image' : 'text';
            const sw = AD_BGS.map(b => '<button type="button" aria-label="' + b[1] + '" title="' + b[1] + '" class="' + (d.bg === b[0] ? 'on' : '') + '" style="background:' + b[2] + '" onclick="aAdSet(\'bg\',\'' + b[0] + '\',1)"></button>').join('');
            const dest = AD_DEST.map(o => '<option value="' + esc(o[0]) + '"' + (d.link === o[0] && o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
            const imgShown = String(d.image || '').indexOf('data:') === 0 ? '' : d.image || '';
            const step = (n, t) => '<div class="a-field" style="margin:14px 0 4px"><span><b>' + n + '. ' + t + '</b></span></div>';
            aOpen('<div class="ad-form"><h4>' + (aAdIdx >= 0 ? 'Hariri tangazo' : 'Tangazo jipya') + '</h4>'
                + '<div class="ad-pvbox" id="adPv"></div>'
                + step(1, 'Picha (hiari)')
                + '<div class="a-field">'
                + '<div class="ad-imgbox"><div class="ad-thumb" id="adThumb"></div><div class="ad-imgact">'
                + '<label class="a-btn s" for="adFile" style="cursor:pointer">' + aIc('plus', 14) + 'Pakia picha</label>'
                + '<input id="adFile" type="file" accept="image/*" hidden onchange="aAdFile(this)">'
                + (d.image ? '<button type="button" class="a-btn s" onclick="aAdSet(\'image\',\'\',1)">Ondoa</button>' : '') + '</div></div>'
                + '<input id="adImgUrl" placeholder="au weka link ya picha (https://...)" value="' + esc(imgShown) + '" oninput="aAdSet(\'image\',this.value)">'
                + '<small class="ad-hint">Picha inabanwa yenyewe. Bila picha, tangazo linakuwa la maandishi kwenye rangi uliyochagua.</small></div>'
                + step(2, 'Maandishi')
                + '<div class="a-field"><span>Kichwa</span><input maxlength="80" placeholder="Mfano: Punguzo la Sikukuu 🎉" value="' + esc(d.title || '') + '" oninput="aAdSet(\'title\',this.value)"></div>'
                + '<div class="a-field"><span>Maelezo</span><textarea rows="3" maxlength="300" placeholder="Maelezo mafupi ya tangazo..." oninput="aAdSet(\'text\',this.value)">' + esc(d.text || '') + '</textarea></div>'
                + step(3, 'Kitufe na link (hiari)')
                + '<div class="a-field"><span>Maandishi ya kitufe</span><input maxlength="24" placeholder="Mfano: Nunua sasa" value="' + esc(d.button || '') + '" oninput="aAdSet(\'button\',this.value)"></div>'
                + '<div class="a-field"><span>Mtu akibonyeza apelekwe wapi</span><select onchange="if(this.value){if(this.value===\'/?view=chat\'&&!aAdDraft.button)aAdDraft.button=\'Chat nasi\';aAdSet(\'link\',this.value,1)}">' + dest + '</select>'
                + '<input id="adLink" placeholder="https://... au tel:+255... " value="' + esc(d.link || '') + '" oninput="aAdSet(\'link\',this.value)"></div>'
                + step(4, 'Rangi ya nyuma')
                + '<div class="ad-sw">' + sw + '</div>'
                + '<label class="a-check" style="margin-top:12px"><input type="checkbox" ' + (d.active !== false ? 'checked' : '') + ' onchange="aAdSet(\'active\',this.checked)">Onyesha tangazo hili sasa</label>'
                + '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px"><button class="a-btn s" onclick="aClose()">Ghairi</button><button class="a-btn v" id="adSaveBtn" onclick="aAdSave()">' + aIc('save', 16) + 'Hifadhi</button></div></div>');
            aAdPrev();
        }
        /* Picha inabanwa (max 960px, JPEG) ili ibaki ndogo na ipakie haraka */
        function aAdCompress(file) {
            return new Promise((res, rej) => {
                if (!file || !/^image\//.test(file.type)) return rej(new Error('Chagua faili la picha.'));
                const url = URL.createObjectURL(file), im = new Image();
                im.onload = () => {
                    const max = 960, sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
                    const w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
                    const c = document.createElement('canvas'); c.width = w; c.height = h;
                    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
                    URL.revokeObjectURL(url);
                    let q = 0.82, out = c.toDataURL('image/jpeg', q);
                    while (out.length > 480 * 1024 && q > 0.42) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }
                    if (out.length > 650 * 1024) return rej(new Error('Picha ni kubwa mno. Chagua ndogo zaidi.'));
                    res(out);
                };
                im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Picha haisomeki.')); };
                im.src = url;
            });
        }

        async function aAdFile(inp) {
            const f = inp.files && inp.files[0]; if (!f) return;
            try { const data = await aAdCompress(f); aAdSet('image', data, 1); aToast('Picha imeongezwa. Bonyeza Hifadhi.'); }
            catch (e) { aToast(e.message, 1); }
            inp.value = '';
        }
        async function aAdSave() {
            const d = aAdDraft, b = $a('adSaveBtn');
            d.type = d.image ? 'image' : 'text'; delete d.video;
            if (!d.image && !(d.title || d.text)) return aToast('Weka picha, kichwa au maelezo.', 1);
            const l = aAdsList.slice();
            if (aAdIdx >= 0) l[aAdIdx] = d; else l.push(d);
            if (b) { b.disabled = true; b.style.opacity = '.6'; }
            const ok = await aAdsPush(l, 'Tangazo limehifadhiwa.');
            if (ok) aClose(); else if (b) { b.disabled = false; b.style.opacity = ''; }
        }

        async function aOffer() {
            $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                ofData = await adminApi('/offer');
                if (aCur !== 'offer') return;
                const now = ofData.serverNow;
                const cards = ofData.offers.map(o => {
                    const s = !o.active ? ['Imesimamishwa', 'off'] : o.endsAt <= now ? ['Imeisha', 'off'] : o.startsAt > now ? ['Imepangwa', 'wait'] : o.live ? ['Inaendelea', 'on'] : ['Inasubiri saa', 'wait'];
                    const b = (a, l) => '<button type="button" onclick="aOfferAct(\'' + esc(o.id) + '\',\'' + a + '\')">' + l + '</button>';
                    const left = Math.max(0, Math.min(100, (o.endsAt - now) / Math.max(1, o.endsAt - o.startsAt) * 100));
                    return '<article class="ofc ' + o.type + '" data-s="' + s[1] + '"><header><i>' + OF[o.type][0] + '</i><div><b>' + esc(o.title) + '</b><small>' + OF[o.type][1] + ' · hadi ' + esc(fmtDate(o.endsAt, true)) + '</small></div><em class="' + s[1] + '">' + s[0] + '</em></header>'
                        + '<p>Wanunuzi <b>' + o.buyers + '</b> · Mapato <b>TZS ' + tzs(o.revenue) + '</b>' + (o.maxBuyers ? ' · Kikomo ' + o.buyers + '/' + o.maxBuyers : '') + (o.userId ? ' · Mtumiaji #' + Number(o.userId) + ' tu' : '') + '</p><div class="ofbar"><span style="width:' + left + '%"></span></div><footer>' + b('toggle', o.active ? 'Simamisha' : 'Washa') + b('extend', '+ Siku 1') + b('edit', 'Hariri') + b('copy', 'Rudia') + b('delete', 'Futa') + '</footer></article>';
                }).join('');
                const all = ofData.offers, sum = k => all.reduce((n, o) => n + o[k], 0);
                const stat = (v, l) => '<div><b>' + v + '</b><small>' + l + '</small></div>';
                $a('adminBody').innerHTML = '<section class="ofh">' + stat(all.filter(o => o.live).length, 'Zinaendelea') + stat(sum('buyers'), 'Wanunuzi') + stat(tzs(sum('revenue')), 'Mapato TZS') + '</section>'
                    + '<button type="button" class="kpc-save ofadd" onclick="$a(\'ofNew\').hidden = !$a(\'ofNew\').hidden">＋ Unda offer mpya</button>'
                    + '<section class="ofn" id="ofNew" hidden><h3>Chagua aina ya offer</h3><div class="oft">'
                    + Object.keys(OF).map(k => '<button type="button" data-t="' + k + '" onclick="aOfferType(\'' + k + '\')"><i>' + OF[k][0] + '</i>' + OF[k][1] + '</button>').join('')
                    + '</div><div id="ofForm"></div></section><nav class="oftabs">'
                    + [['all', 'Zote'], ['on', 'Zinaendelea'], ['wait', 'Zinasubiri'], ['off', 'Zimeisha']].map(x => '<button type="button" data-f="' + x[0] + '" onclick="aOfferFilter(\'' + x[0] + '\')">' + x[1] + '</button>').join('')
                    + '</nav>' + (cards || '<p style="text-align:center;color:#64748b">Hakuna offer bado.</p>');
                aOfferFilter(ofFilter);
                aOfferType(ofType);
            });
        }
        function aOfferFilter(f) {
            ofFilter = f;
            document.querySelectorAll('.oftabs button').forEach(b => b.classList.toggle('sel', b.dataset.f === f));
            document.querySelectorAll('.ofc').forEach(c => { c.hidden = f !== 'all' && c.dataset.s !== f; });
        }
        function aOfferType(t, old, editing) {
            ofType = t; old = old || {}; ofEdit = editing ? old.id : null;
            document.querySelectorAll('.oft button').forEach(b => b.classList.toggle('sel', b.dataset.t === t));
            const wrap = (l, x) => '<label>' + l + x + '</label>';
            const inp = (id, type, v) => '<input id="of_' + id + '" type="' + type + '" value="' + esc(v == null ? '' : v) + '">';
            const sel = (id, opts) => '<select id="of_' + id + '">' + opts.map(x => '<option value="' + esc(x[0]) + '"' + (old[id] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select>';
            const local = ms => new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
            const picked = old.packageIds && old.packageIds.length ? old.packageIds : (old.packageId ? [old.packageId] : []);
            const pkgs = () => '<fieldset class="of-pk"><legend>Vifurushi vyenye offer (usipochagua = vyote)</legend>' + ofData.packages.map(p => '<label><input type="checkbox" value="' + esc(p.id) + '"' + (picked.includes(p.id) ? ' checked' : '') + '><span>' + esc(p.label) + '<small>TZS ' + tzs(p.amountTzs) + '</small></span></label>').join('') + '</fieldset>';
            const field = k => k === 'packageIds' ? pkgs() : wrap(OFL[k], k === 'docType' ? sel(k, [['tin', 'TIN'], ['bl', 'Business License'], ['sticker', 'Sticker'], ['nida', 'NIDA'], ['cardcopy', 'Nakala ya Kadi'], ['wakala', 'Bando la Wakala'], ['nauli', 'Stika ya Nauli'], ['tozo', 'Bango la Tozo'], ['passport', 'Passport Size'], ['sigstamp', 'Sahihi & Muhuri'], ['idcard', 'Kadi ya Kazi']]) : inp(k, 'number', old[k]));
            $a('ofForm').innerHTML = wrap('Kichwa', inp('title', 'text', old.title)) + wrap('Maelezo', inp('description', 'text', old.description))
                + OF[t][2].map(field).join('')
                + (t === 'happy' ? '<div class="ofd">' + ['J3', 'J4', 'J5', 'Alh', 'Ijm', 'J1', 'J2'].map((d, i) => '<label><input type="checkbox" value="' + i + '"' + ((old.days || []).includes(i) ? ' checked' : '') + '>' + d + '</label>').join('') + '</div>' : '')
                + wrap('Inaanza', inp('startsAt', 'datetime-local', local(editing ? old.startsAt || Date.now() : Date.now()))) + wrap('Inaisha', inp('endsAt', 'datetime-local', local(editing ? old.endsAt : Date.now() + 86400000)))
                + '<div class="of-dur">' + [[6, 'Saa 6'], [24, 'Siku 1'], [72, 'Siku 3'], [168, 'Wiki 1']].map(x => '<button type="button" onclick="aOfferDur(' + x[0] + ')">' + x[1] + '</button>').join('') + '</div><p id="ofPrev" class="of-prev"></p>'
                + (t === 'gift' || t === 'service' ? '' : wrap('Mara ngapi kwa mtu (0 = bila kikomo)', inp('perUser', 'number', old.perUser || 0)))
                + (t === 'service' ? '' : wrap('Wanunuzi wa kwanza (0 = wote)', inp('maxBuyers', 'number', old.maxBuyers || 0)))
                + (t === 'service' ? '' : wrap('Kwa mtu mmoja tu: ID yake (wazi = wote)', inp('userId', 'number', old.userId || '')))
                + '<label class="ofp"><input id="of_push" type="checkbox"> Watumie watumiaji wote arifa</label><button type="button" class="kpc-save" onclick="aOfferSave()">' + (editing ? 'Hifadhi mabadiliko' : 'Chapisha offer') + '</button>';
            $a('ofForm').oninput = aOfferPrev; aOfferPrev();
        }
        function aOfferDur(h) { const s = new Date($a('of_startsAt').value || Date.now()).getTime() + h * 3600000; $a('of_endsAt').value = new Date(s - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
        function aOfferPrev() {
            const el = $a('ofPrev'), pc = Math.min(90, Number(($a('of_percent') || {}).value) || 0); if (!el) return;
            const ids = Array.from($a('ofForm').querySelectorAll('.of-pk input:checked'), x => x.value);
            el.innerHTML = !pc ? '' : '<b>Bei mpya:</b><br>' + ofData.packages.filter(p => !ids.length || ids.includes(p.id)).map(p => esc(p.label) + ': <s>' + tzs(p.amountTzs) + '</s> → <b>TZS ' + tzs(Math.max(100, Math.round(p.amountTzs * (100 - pc) / 100))) + '</b>').join('<br>');
        }
        async function aOfferSave() {
            await aRun(async () => {
                const body = { type: ofType };
                $a('ofForm').querySelectorAll('[id^="of_"]').forEach(el => { body[el.id.slice(3)] = el.value; });
                body.startsAt = new Date(body.startsAt).getTime(); body.endsAt = new Date(body.endsAt).getTime();
                if (ofType === 'happy') body.days = Array.from($a('ofForm').querySelectorAll('.ofd input:checked'), x => Number(x.value));
                body.packageIds = Array.from($a('ofForm').querySelectorAll('.of-pk input:checked'), x => x.value);
                const push = $a('of_push').checked && !Number(body.userId);   // offer ya mtu mmoja haitumwi kwa wote
                if (ofEdit) body.id = ofEdit;
                await adminApi('/offer', 'POST', body);
                ofEdit = null;
                aToast('Offer imechapishwa.'); aOffer(); loadPackages();
                if (push) await aPushBroadcast({ title: body.title.slice(0, 60), body: (body.description || 'Offer mpya ipo KarataPro.').slice(0, 180), url: '/?view=wallet' }, false);
            });
        }
        async function aOfferAct(id, action) {
            if (action === 'edit') { const o = ofData.offers.find(x => x.id === id); $a('ofNew').hidden = false; aOfferType(o.type, o, true); $a('ofForm').scrollIntoView({ behavior: 'smooth' }); return; }
            if (action === 'copy') { const o = ofData.offers.find(x => x.id === id); $a('ofNew').hidden = false; aOfferType(o.type, o); $a('ofForm').scrollIntoView({ behavior: 'smooth' }); return; }
            if (action === 'delete' && !await aConfirm({ title: 'Futa offer?', msg: 'Offer hii itaondolewa kabisa.', ok: 'Futa', tone: 'red', icon: 'power' })) return;
            await aRun(async () => { await adminApi('/offer', action === 'delete' ? 'DELETE' : 'PATCH', { id, action }); aOffer(); loadPackages(); });
        }

        /* ---------- Env: mipangilio yote (Admin kwanza, kisha Vercel) ---------- */
        const EV_META = {
            pay: ['card', '#7c3aed', '#db2777'], push: ['bell', '#2563eb', '#0e7490'], nida: ['idc', '#d9480f', '#a3114a'],
            contact: ['phone', '#059669', '#064e45'], security: ['shield', '#4c1493', '#8b30e8'], locked: ['unlock', '#475569', '#0f172a']
        };
        const EV_SRC = { admin: 'Admin', env: 'Vercel', none: 'Haijawekwa' };
        const EV_GEN = { CRON_SECRET: 'Weka thamani hiyo hiyo kwenye Vercel (CRON_SECRET), ili cron ya kila siku ifanye kazi.', DALIPAY_CALLBACK_SECRET: 'Weka thamani hiyo hiyo kwenye dashboard ya Dalipay.' };
        let aEv = null;
        const aEvOn = () => aEv && aCur === 'dalipay' && $a('evList');
        const aEvAll = () => aEv.data.groups.flatMap(g => g.items);
        const aEvEdits = () => Object.keys(aEv.edits).filter(k => (aEv.edits[k] || '').trim());
        function aEvCheck(n, v) {
            v = (v || '').trim();
            if (!v) return '';
            if (v.length > 2000) return 'Ni ndefu mno.';
            if (/[\u0000-\u001f]/.test(v)) return 'Ina herufi zisizoruhusiwa.';
            if (/^(DALIPAY_BASE_URL|DALIPAY_API_URL|NIDA_PHOTO_API_URL)$/.test(n) && !/^https?:\/\//.test(v)) return 'Ianze na https://';
            if (n === 'VAPID_SUBJECT' && !/^(mailto:|https:\/\/)/.test(v) && v.indexOf('@') < 0) return 'Ianze na mailto: au https://';
            if (n === 'FRAME_ANCESTORS' && /[;,]/.test(v)) return 'Isiwe na ; au , (tenganisha kwa nafasi).';
            if (n === 'VERBOSE_ERRORS' && v !== '0' && v !== '1') return 'Iwe 0 au 1.';
            if (n === 'ADMIN_EMAILS' && v.split(/[,;\s]+/).filter(Boolean).some(e => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))) return 'Weka barua pepe halali, tenganisha kwa koma.';
            return '';
        }
        function aEvHero() {
            const all = aEvAll(), t = all.length, n = all.filter(f => f.set).length;
            const adm = all.filter(f => f.source === 'admin').length, vc = all.filter(f => f.source === 'env').length;
            const C = 2 * Math.PI * 28, off = C * (1 - (t ? n / t : 0));
            const h = $a('evHero');
            h.className = 'ev-hero' + (n === t ? ' ok' : '');
            h.innerHTML = '<div class="ev-ring"><svg width="68" height="68" viewBox="0 0 68 68"><circle cx="34" cy="34" r="28" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="7"/><circle cx="34" cy="34" r="28" fill="none" stroke="#fde68a" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><b>' + (t ? Math.round(n / t * 100) : 0) + '%</b></div>'
                + '<div><p>Thamani ya Admin inashinda ya Vercel.</p><div class="ev-stats"><span>' + n + '/' + t + ' zimewekwa</span><span>Admin ' + adm + '</span><span>Vercel ' + vc + '</span></div></div>';
        }
        function aEvChips() {
            const all = aEvAll(), c = {
                all: all.length, admin: all.filter(f => f.source === 'admin').length, env: all.filter(f => f.source === 'env').length,
                none: all.filter(f => !f.set).length, edit: aEvEdits().length
            };
            const L = [['all', 'Zote'], ['admin', 'Admin'], ['env', 'Vercel'], ['none', 'Hazijawekwa'], ['edit', 'Zilizobadilishwa']];
            $a('evChips').innerHTML = L.map(x => '<button type="button" class="' + (aEv.f === x[0] ? 'on' : '') + '" onclick="aEvFilter(\'' + x[0] + '\')">' + x[1] + '<em>' + c[x[0]] + '</em></button>').join('');
        }
        function aEvBar() {
            const n = aEvEdits().length, b = $a('evBar');
            b.className = 'ev-bar' + (n ? ' on' : '');
            b.innerHTML = '<span>' + n + ' ' + (n === 1 ? 'badiliko' : 'mabadiliko') + ' hayajahifadhiwa</span><button type="button" class="ds" onclick="aEvDiscard()">Tupa</button><button type="button" class="sv" ' + (aEv.busy ? 'disabled' : '') + ' onclick="aEvSave()">' + aIc('save', 15) + (aEv.busy ? 'Inahifadhi…' : 'Hifadhi') + '</button>';
        }
        function aEvField(f) {
            const n = f.name, ed = aEv.edits[n] || '', ch = !!ed.trim(), er = aEvCheck(n, ed);
            const open = !f.set || aEv.editing[n] || ch;
            const shown = aEv.shown[n];
            let val;
            if (!f.set) val = '<span class="ev-val nv">Haijawekwa</span>';
            else if (f.secret) val = '<span class="ev-val" id="evv_' + n + '">' + (shown !== undefined ? esc(shown) : '••••••••••••') + '</span>';
            else val = '<span class="ev-val" id="evv_' + n + '">' + esc(f.preview) + '</span>';
            const btns = [];
            if (f.set && f.secret) btns.push('<button type="button" onclick="aEvEye(\'' + n + '\')">' + (shown !== undefined ? 'Ficha' : 'Onyesha') + '</button>');
            if (f.set) btns.push('<button type="button" onclick="aEvCopy(\'' + n + '\')">Nakili</button>');
            if (f.set) btns.push('<button type="button" onclick="aEvEdit(\'' + n + '\')">' + (open ? 'Funga' : 'Hariri') + '</button>');
            if (f.source === 'admin') btns.push('<button type="button" class="wa" onclick="aEvClear(\'' + n + '\')">Futa ya Admin</button>');
            const inp = open ? '<div class="ev-in"><input data-env="' + n + '" class="' + (er ? 'bad' : '') + '" type="' + (f.secret && !aEv.vis[n] ? 'password' : 'text') + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="2000" value="' + esc(ed) + '" placeholder="' + esc(f.set ? 'Thamani mpya (acha tupu kubakiza)' : (f.placeholder || 'Weka thamani')) + '" oninput="aEvInput(this)"></div>'
                + '<div class="ev-btns">' + (EV_GEN[n] ? '<button type="button" class="gn" onclick="aEvGen(\'' + n + '\')">Tengeneza</button>' : '') + '<button type="button" onclick="aEvPaste(\'' + n + '\')">Bandika</button></div>'
                + '<p class="ev-er" id="eve_' + n + '"' + (er ? '' : ' hidden') + '>' + esc(er) + '</p>'
                + (EV_GEN[n] ? '<p class="ev-hint">' + esc(EV_GEN[n]) + '</p>' : '') : '';
            return '<div class="ev-f' + (f.set ? ' set' : '') + (ch ? ' changed' : '') + '" id="evf_' + n + '"><div class="ev-fh"><div class="ev-fn"><b>' + esc(f.label) + '</b><code>' + n + '</code></div><span class="ev-src ' + f.source + '">' + EV_SRC[f.source] + '</span></div>'
                + val + (btns.length ? '<div class="ev-btns">' + btns.join('') + '</div>' : '') + inp + (ch ? '<span class="ev-tag">● Imebadilishwa, bonyeza Hifadhi</span>' : '') + '</div>';
        }
        const aEvOpen = id => !!(aEv.open[id] || aEv.q || aEv.f !== 'all');
        function aEvList() {
            if (!aEvOn()) return;
            const q = aEv.q;
            const match = f => {
                if (q && (f.name + ' ' + f.label).toLowerCase().indexOf(q) < 0) return false;
                if (aEv.f === 'admin') return f.source === 'admin';
                if (aEv.f === 'env') return f.source === 'env';
                if (aEv.f === 'none') return !f.set;
                if (aEv.f === 'edit') return !!(aEv.edits[f.name] || '').trim();
                return true;
            };
            const url = location.origin + (aEv.data.webhookPath || '/api/payments/dalipay/webhook');
            let out = '';
            aEv.data.groups.forEach(g => {
                const items = g.items.filter(match);
                if (!items.length) return;
                const set = g.items.filter(f => f.set).length, m = EV_META[g.id] || EV_META.locked, open = aEvOpen(g.id);
                out += '<section class="ev-g' + (open ? ' open' : '') + '"><button type="button" class="ev-gh" aria-expanded="' + open + '" onclick="aEvToggle(\'' + g.id + '\')"><i class="ev-gi" style="--a:' + m[1] + ';--b:' + m[2] + '">' + aIc(m[0], 20) + '</i><span class="ev-gt"><b>' + esc(g.title) + '</b><small>' + set + '/' + g.items.length + ' zimewekwa' + (set < g.items.length ? ' · ' + (g.items.length - set) + ' zinakosekana' : '') + '</small><span class="ev-pb"><i style="width:' + Math.round(set / g.items.length * 100) + '%"></i></span></span><span class="ev-chev">' + aIc('next', 18) + '</span></button>'
                    + '<div class="ev-gb">' + items.map(aEvField).join('')
                    + (g.id === 'pay' && !q && aEv.f === 'all' ? '<div class="ev-url"><b>Webhook URL (weka kwenye Dalipay)</b><span class="ev-val">' + esc(url) + '</span><div class="ev-btns"><button type="button" onclick="aEvCopyUrl()">Nakili URL</button></div></div>' : '') + '</div></section>';
            });
            if (!out) out = '<div class="ev-empty">Hakuna kilichopatikana.</div>';
            if (!q && aEv.f === 'all') {
                const lo = aEv.open.locked;
                out += '<section class="ev-g' + (lo ? ' open' : '') + '"><button type="button" class="ev-gh" aria-expanded="' + !!lo + '" onclick="aEvToggle(\'locked\')"><i class="ev-gi" style="--a:' + EV_META.locked[1] + ';--b:' + EV_META.locked[2] + '">' + aIc('unlock', 20) + '</i><span class="ev-gt"><b>Vercel tu</b><small>Si za admin · ' + aEv.data.locked.filter(l => l.set).length + '/' + aEv.data.locked.length + ' zimewekwa</small></span><span class="ev-chev">' + aIc('next', 18) + '</span></button>'
                    + '<div class="ev-gb"><p class="ev-hint">Hizi app inazihitaji kabla database haijafunguka, kwa hiyo ziwekwe Vercel tu.</p>'
                    + aEv.data.locked.map(l => '<div class="ev-lk"><div><b>' + esc(l.label) + '</b><code>' + esc(l.name) + '</code></div><span class="ev-src ' + (l.set ? 'env' : 'none') + '">' + (l.set ? 'Imewekwa' : 'Haijawekwa') + '</span></div>').join('') + '</div></section>'
                    + '<button type="button" class="ev-reset" onclick="aEvReset()">' + aIc('power', 16) + 'Futa za Admin zote (tumia Vercel)</button>';
            }
            $a('evList').innerHTML = out;
        }
        function aEvRefresh() { aEvHero(); aEvChips(); aEvList(); aEvBar(); }
        function aEvShell() {
            $a('adminBody').innerHTML = '<div class="ev"><div id="evHero" class="ev-hero"></div>'
                + '<div class="ev-search"><i>' + aIc('search', 18) + '</i><input id="evQ" type="search" autocomplete="off" placeholder="Tafuta env (jina au maelezo)…" oninput="aEvSearch(this.value)"></div>'
                + '<div class="ev-chips" id="evChips"></div><div id="evList" style="display:grid;gap:12px;grid-template-columns:minmax(0,1fr)"></div><div class="ev-bar" id="evBar"></div></div>';
            aEvRefresh();
        }
        async function aDalipay() {
            $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                const r = await adminApi('/env');
                if (aCur !== 'dalipay') return;
                aEv = { data: r, q: '', f: 'all', open: { pay: true }, edits: {}, editing: {}, shown: {}, vis: {}, busy: false };
                aEvShell();
            });
        }
        function aEvSearch(v) { if (!aEv) return; aEv.q = (v || '').trim().toLowerCase(); aEvList(); }
        function aEvFilter(k) { if (!aEv) return; aEv.f = k; aEvChips(); aEvList(); }
        function aEvToggle(id) { if (!aEv) return; aEv.open[id] = !aEvOpen(id); aEvList(); }
        function aEvInput(el) {
            const n = el.getAttribute('data-env'), v = el.value;
            aEv.edits[n] = v;
            const er = aEvCheck(n, v), box = $a('eve_' + n), card = $a('evf_' + n);
            el.classList.toggle('bad', !!er);
            if (box) { box.textContent = er; box.hidden = !er; }
            if (card) card.classList.toggle('changed', !!v.trim());
            aEvChips(); aEvBar();
        }
        async function aEvValue(n) { return (await adminApi('/env/reveal', 'POST', { name: n })).value; }
        async function aEvEye(n) {
            await aRun(async () => {
                if (aEv.shown[n] !== undefined) delete aEv.shown[n]; else aEv.shown[n] = await aEvValue(n);
                aEvList();
            });
        }
        async function aEvCopy(n) {
            await aRun(async () => {
                const v = await aEvValue(n);
                try { await navigator.clipboard.writeText(v); }
                catch (e) {
                    const t = document.createElement('textarea'); t.value = v; document.body.appendChild(t); t.select();
                    const ok = document.execCommand('copy'); t.remove();
                    if (!ok) throw new Error('Imeshindwa kunakili. Bonyeza Onyesha kisha unakili kwa mkono.');
                }
                aToast('Imenakiliwa.');
            });
        }
        function aEvCopyUrl() {
            const v = location.origin + (aEv.data.webhookPath || '/api/payments/dalipay/webhook');
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(() => aToast('Imenakiliwa.'), () => aToast('Imeshindwa kunakili.', 1));
            else aToast('Nakili mwenyewe.', 1);
        }
        function aEvEdit(n) {
            const closing = aEv.editing[n] || (aEv.edits[n] || '').trim();
            if (closing) { delete aEv.editing[n]; delete aEv.edits[n]; delete aEv.vis[n]; } else aEv.editing[n] = true;
            aEvRefresh();
        }
        function aEvGen(n) {
            const b = new Uint8Array(24); crypto.getRandomValues(b);
            aEv.edits[n] = Array.from(b, x => ('0' + x.toString(16)).slice(-2)).join('');
            aEv.vis[n] = true; aEvRefresh();
        }
        async function aEvPaste(n) {
            try { aEv.edits[n] = (await navigator.clipboard.readText()).trim(); aEvRefresh(); }
            catch (e) { aToast('Ruhusa ya kubandika imekataliwa. Bandika kwa mkono kwenye kisanduku.', 1); }
        }
        function aEvDiscard() { aEv.edits = {}; aEv.editing = {}; aEv.vis = {}; aEvRefresh(); }
        async function aEvApply(body, method) {
            const r = await adminApi('/env', method || 'PUT', body);
            if (!aEvOn()) return;
            aEv.data = Object.assign({}, aEv.data, r); aEv.shown = {};
        }
        async function aEvSave() {
            if (aEv.busy) return;
            const values = {}; let bad = '';
            aEvEdits().forEach(n => { const v = aEv.edits[n].trim(), e = aEvCheck(n, v); if (e && !bad) bad = n + ': ' + e; values[n] = v; });
            if (bad) { aToast(bad, 1); return; }
            if (!Object.keys(values).length) { aToast('Hujabadilisha kitu.', 1); return; }
            aEv.busy = true; aEvBar();
            await aRun(async () => {
                try { await aEvApply({ values }); } finally { if (aEv) aEv.busy = false; }
                if (!aEvOn()) return;
                aEv.edits = {}; aEv.editing = {}; aEv.vis = {};
                aEvRefresh(); aToast('Imehifadhiwa.');
            });
            if (aEvOn()) aEvBar();
        }
        async function aEvClear(n) {
            if (!await aConfirm({ title: 'Futa ya Admin?', msg: n + ' itarudi kutumia thamani ya Vercel (kama ipo).', ok: 'Futa', tone: 'red', icon: 'power' })) return;
            await aRun(async () => { await aEvApply({ clear: [n] }); aEvRefresh(); aToast('Imefutwa.'); });
        }
        async function aEvReset() {
            if (!await aConfirm({ title: 'Futa zote za Admin?', msg: 'App itarudi kutumia Environment Variables za Vercel pekee.', ok: 'Futa', tone: 'red', icon: 'power' })) return;
            await aRun(async () => { await aEvApply(null, 'DELETE'); if (aEvOn()) { aEv.edits = {}; aEv.editing = {}; aEvRefresh(); } aToast('Imefutwa.'); });
        }

        /* ---------- Tuma kwa wengi: ujumbe wa chat na/au zawadi ya coins ---------- */
        const SD_SEGS = [['new7', 'Wapya (siku 7)'], ['never', 'Hawajawahi kununua'], ['buyers', 'Walionunua'], ['inactive', 'Hawajanunua siku 30']];
        let aSd = null;
        const aSdOn = () => aSd && aCur === 'send' && $a('sdRev');
        function aSdAud() {
            if (aSd.who === 'users') return { mode: 'users', ids: aSd.picked.map(u => u.id) };
            return { mode: 'segment', segment: aSd.who === 'all' ? 'all' : aSd.seg };
        }
        function aSdLabel() {
            if (aSd.who === 'users') return aSd.picked.length + ' waliochaguliwa';
            if (aSd.who === 'all') return 'Watu wote';
            return (SD_SEGS.find(x => x[0] === aSd.seg) || [0, ''])[1];
        }
        const aSdCoins = () => { const n = parseInt(aSd.coins, 10); return aSd.gift && n > 0 ? n : 0; };
        function aSdWho() {
            const W = [['all', 'Wote'], ['seg', 'Kundi'], ['users', 'Watu maalum']];
            let h = '<div class="sd-ch">' + W.map(x => '<button type="button" class="' + (aSd.who === x[0] ? 'on' : '') + '" onclick="aSdSetWho(\'' + x[0] + '\')">' + x[1] + '</button>').join('') + '</div>';
            if (aSd.who === 'seg') h += '<div class="sd-ch">' + SD_SEGS.map(x => '<button type="button" class="' + (aSd.seg === x[0] ? 'on' : '') + '" onclick="aSdSetSeg(\'' + x[0] + '\')">' + x[1] + '</button>').join('') + '</div>';
            $a('sdWho').innerHTML = h;
            $a('sdUsers').style.display = aSd.who === 'users' ? 'grid' : 'none';
        }
        function aSdSetWho(w) { aSd.who = w; aSdWho(); aSdPicks(); aSdRecount(); if (w === 'users' && !aSd.found.length && !aSd.loading) aSdLoad(true); }
        function aSdSetSeg(sg) { aSd.seg = sg; aSdWho(); aSdRecount(); }
        let aSdT = 0;
        function aSdSearch(v) {
            clearTimeout(aSdT);
            aSd.q = (v || '').trim();
            aSdT = setTimeout(() => aSdLoad(true), 300);
        }
        async function aSdLoad(reset) {
            if (reset) { aSd.found = []; aSd.off = 0; aSd.more = false; }
            const q = aSd.q, off = aSd.off, tok = ++aSd.ltok;
            aSd.loading = true; aSdRes();
            try {
                const r = await adminApi('/users?q=' + encodeURIComponent(q) + (off ? '&offset=' + off : ''));
                if (!aSdOn() || tok !== aSd.ltok) return;
                const rows = r.users || [];
                aSd.found = aSd.found.concat(rows); aSd.off = off + rows.length; aSd.more = rows.length >= 100;
            } catch (e) { aToast(e.message, 1); }
            if (aSdOn() && tok === aSd.ltok) { aSd.loading = false; aSdRes(); }
        }
        function aSdAll() {
            let add = 0;
            aSd.found.forEach(u => {
                if (u.is_blocked || aSd.picked.some(x => x.id === u.id) || aSd.picked.length >= 500) return;
                aSd.picked.push({ id: u.id, name: u.full_name || u.email || ('#' + u.id) }); add++;
            });
            if (aSd.picked.length >= 500) aToast('Unaweza kuchagua hadi watu 500.', 1);
            aSdRes(); aSdPicks(); aSdRecount();
        }
        function aSdNone() { aSd.picked = []; aSdRes(); aSdPicks(); aSdRecount(); }
        function aSdRes() {
            const box = $a('sdRes'); if (!box) return;
            if (!aSd.found.length) { box.innerHTML = aSd.loading ? '<p class="ev-hint">Inapakia…</p>' : '<p class="ev-hint">Hakuna aliyepatikana.</p>'; return; }
            box.innerHTML = '<div class="sd-bar"><small>' + aSd.found.length + (aSd.more ? '+' : '') + ' wanaonekana · ' + aSd.picked.length + ' wamechaguliwa</small><span><button type="button" onclick="aSdAll()">Chagua wote hapa</button>' + (aSd.picked.length ? '<button type="button" onclick="aSdNone()">Ondoa wote</button>' : '') + '</span></div>'
                + '<div class="sd-list">' + aSd.found.map(u => {
                    const on = aSd.picked.some(x => x.id === u.id), blocked = u.is_blocked;
                    return '<button type="button" class="sd-u' + (on ? ' on' : '') + '"' + (blocked ? ' disabled style="opacity:.5"' : '') + ' onclick="aSdPick(' + u.id + ')"><span class="sd-chk">' + (on ? aIc('ok', 14) : '') + '</span><span><b>' + esc(u.full_name || u.email || ('#' + u.id)) + '</b><small>' + esc(u.phone || u.email || '') + (blocked ? ' · Amezuiwa' : '') + '</small></span></button>';
                }).join('') + '</div>'
                + (aSd.more ? '<button type="button" class="sd-sec" ' + (aSd.loading ? 'disabled' : '') + ' onclick="aSdLoad(false)">' + (aSd.loading ? 'Inapakia…' : 'Pakia zaidi') + '</button>' : '');
        }
        function aSdPick(id) {
            const i = aSd.picked.findIndex(x => x.id === id);
            if (i >= 0) aSd.picked.splice(i, 1);
            else {
                const u = aSd.found.find(x => x.id === id);
                if (!u) return;
                if (aSd.picked.length >= 500) { aToast('Unaweza kuchagua hadi watu 500.', 1); return; }
                aSd.picked.push({ id: u.id, name: u.full_name || u.email || ('#' + u.id) });
            }
            aSdRes(); aSdPicks(); aSdRecount();
        }
        function aSdPicks() {
            const box = $a('sdPicks'); if (!box) return;
            box.innerHTML = aSd.picked.length ? '<div class="sd-ch">' + aSd.picked.map(u => '<span class="sd-pk">' + esc(u.name) + '<button type="button" aria-label="Ondoa" onclick="aSdPick(' + u.id + ')">✕</button></span>').join('') + '</div>' : '<p class="ev-hint">Bonyeza majina kwenye orodha kuchagua. Waliochaguliwa wataonekana hapa.</p>';
        }
        async function aSdRecount() {
            const tok = ++aSd.tok;
            if (aSd.who === 'users') { aSd.count = aSd.picked.length; aSdRev(); return; }
            aSd.count = null; aSdRev();
            try {
                const r = await adminApi('/send/count', 'POST', aSdAud());
                if (!aSdOn() || tok !== aSd.tok) return;
                aSd.count = r.count; aSdRev();
            } catch (e) { if (aSdOn() && tok === aSd.tok) { aSd.count = -1; aSdRev(); } }
        }
        function aSdGiftUI() {
            const box = $a('sdGift'); if (!box) return;
            let h = '<button type="button" class="sd-tg' + (aSd.gift ? ' on' : '') + '" aria-pressed="' + aSd.gift + '" onclick="aSdToggleGift()"><i>' + aIc('gift', 16) + '</i><span>Ongeza zawadi ya coins</span><em></em></button>';
            if (aSd.gift) {
                h += '<div class="sd-ch">' + [10, 50, 100, 500, 1000].map(n => '<button type="button" onclick="aSdQuick(' + n + ')">' + n + '</button>').join('') + '</div>'
                    + '<input id="sdCoins" type="number" inputmode="numeric" min="1" max="100000" placeholder="Coins kwa kila mtu" value="' + esc(aSd.coins) + '" oninput="aSdInp(\'coins\',this)">'
                    + '<input id="sdReason" type="text" maxlength="60" placeholder="Sababu (mfano: Krismasi njema)" value="' + esc(aSd.reason) + '" oninput="aSdInp(\'reason\',this)">';
            }
            box.innerHTML = h;
        }
        function aSdToggleGift() { aSd.gift = !aSd.gift; aSdGiftUI(); aSdRev(); }
        function aSdQuick(n) { aSd.coins = String(n); const i = $a('sdCoins'); if (i) i.value = n; aSdRev(); }
        function aSdInp(k, el) { aSd[k] = el.value; aSdRev(); }
        function aSdRev() {
            const box = $a('sdRev'); if (!box || aSd.run) return;
            const coins = aSdCoins(), body = aSd.body.trim(), n = aSd.count;
            let err = '';
            if (!body && !coins) err = 'Andika ujumbe au weka coins.';
            else if (aSd.gift && !coins) err = 'Weka coins kati ya 1 na 100000.';
            else if (aSd.gift && parseInt(aSd.coins, 10) > 100000) err = 'Coins zisizidi 100000 kwa mtu.';
            else if (aSd.who === 'users' && !aSd.picked.length) err = 'Chagua angalau mtu mmoja.';
            else if (n === 0) err = 'Hakuna walengwa kwenye kundi hili.';
            const lines = [];
            const people = n == null ? '…' : (n < 0 ? '?' : n);
            lines.push('<div><small>Walengwa</small><b>' + esc(aSdLabel()) + ' · ' + people + '</b></div>');
            if (coins) lines.push('<div><small>Zawadi</small><b>🎁 ' + coins + ' kila mmoja' + (n > 0 ? ' · jumla ' + (coins * n).toLocaleString('en-US') : '') + '</b></div>');
            const text = ((coins ? '🎁 Umepewa zawadi ya coins ' + coins + '.\n' : '') + body.replace(/\{jina\}/g, 'Juma')).trim();
            box.innerHTML = '<div class="sd-sum">' + lines.join('') + '</div>'
                + (text ? '<small class="ev-hint">Hivi ndivyo mpokeaji atakavyoona kwenye chat yake:</small><div class="sd-bub">' + esc(text) + '</div>' : '')
                + (err ? '<p class="ev-er">' + esc(err) + '</p>' : '')
                + '<button type="button" class="sd-go" ' + (err || n == null || n < 0 ? 'disabled' : '') + ' onclick="aSdStart()">' + aIc('send', 17) + 'Tuma sasa</button>';
        }
        async function aSdStart() {
            const coins = aSdCoins(), n = aSd.count;
            if (!n || n < 1) return;
            const what = (coins ? 'coins ' + coins + ' kwa kila mmoja (jumla ' + (coins * n).toLocaleString('en-US') + ')' : 'ujumbe') + (coins && aSd.body.trim() ? ' na ujumbe' : '');
            if (!await aConfirm({ title: 'Tuma kwa watu ' + n + '?', msg: 'Watapokea ' + what + '. Hii haiwezi kutenguliwa kwa kubonyeza kitufe kimoja.', ok: 'Tuma sasa', tone: coins ? 'orange' : 'green', icon: 'send' })) return;
            const b = new Uint8Array(10); crypto.getRandomValues(b);
            aSd.run = { state: 'run', batch: Array.from(b, x => ('0' + x.toString(16)).slice(-2)).join(''), after: 0, total: n, done: 0, sent: 0, dup: 0, failed: 0, err: '', aud: aSdAud(), body: aSd.body.trim(), coins, reason: aSd.reason.trim(), label: aSdLabel() };
            aSdRunUI(); aSdLoop();
        }
        async function aSdLoop() {
            const s = aSd && aSd.run;
            if (!s) return;
            s.state = 'run'; s.err = ''; aSdRunUI();
            while (s.state === 'run') {
                let j;
                try {
                    j = await adminApi('/send', 'POST', Object.assign({}, s.aud, { body: s.body, coins: s.coins, reason: s.reason, total: s.total, audienceLabel: s.label, afterId: s.after, batchId: s.batch, confirm: true }));
                } catch (e) { s.state = 'err'; s.err = e.message; break; }
                s.sent += j.sent; s.dup += j.dup; s.failed += j.failed; s.done += j.processed;
                if (j.done) { s.state = 'done'; break; }
                s.after = j.nextAfterId; aSdRunUI();
            }
            aSdRunUI(); if (aSdOn() || $a('sdHist')) aSdHist();
        }
        function aSdRunUI() {
            const box = $a('sdRun'), s = aSd && aSd.run; if (!box) return;
            if (!s) { box.style.display = 'none'; return; }
            box.style.display = 'grid';
            const pct = s.total ? Math.min(100, Math.round(s.done / s.total * 100)) : 0;
            const st = { run: 'Inatuma… usifunge ukurasa', stop: 'Imesimamishwa', err: 'Imekatika', done: 'Imekamilika' }[s.state];
            box.innerHTML = '<h4>' + (s.state === 'done' ? '✅ ' : '') + st + '</h4><div class="sd-pb"><i style="width:' + (s.state === 'done' ? 100 : pct) + '%"></i></div>'
                + '<div class="sd-st"><span>✓ Wamepokea <b>' + s.sent + '</b></span>' + (s.dup ? '<span>↺ Walishapata <b>' + s.dup + '</b></span>' : '') + (s.failed ? '<span class="bad">✕ Wameshindwa <b>' + s.failed + '</b></span>' : '') + '<span>' + s.done + '/' + s.total + '</span></div>'
                + (s.err ? '<p class="ev-er">' + esc(s.err) + '</p>' : '')
                + (s.state === 'run' ? '<button type="button" class="sd-sec" onclick="aSdStop()">Simamisha</button>' : '')
                + ((s.state === 'stop' || s.state === 'err') ? '<button type="button" class="sd-go" onclick="aSdLoop()">Endelea kutuma</button>' : '')
                + (s.state === 'done' ? '<button type="button" class="sd-sec" onclick="aSdReset()">Tuma nyingine</button>' : '');
        }
        function aSdStop() { if (aSd.run && aSd.run.state === 'run') { aSd.run.state = 'stop'; aSdRunUI(); } }
        function aSdReset() { aSd.run = null; aSd.body = ''; aSd.coins = ''; aSd.reason = ''; aSd.gift = false; aSd.picked = []; aSd.found = []; aSd.q = ''; aSd.off = 0; aSd.more = false; aSdShell(); }
        async function aSdHist() {
            try {
                const r = await adminApi('/send/history');
                const box = $a('sdHist'); if (!box) return;
                const f = ms => { try { return new Date(ms).toLocaleString('sw-TZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
                box.innerHTML = (r.items || []).length ? r.items.map(x => '<div class="sd-hi"><i>' + aIc(x.kind === 'message' ? 'chat' : 'gift', 16) + '</i><div><b>' + esc(x.audience) + (x.coins ? ' · 🎁 ' + x.coins : '') + '</b><small>' + f(x.at) + ' · ✓ ' + (x.sent || 0) + (x.failed ? ' · ✕ ' + x.failed : '') + (x.done ? '' : ' · haijakamilika') + '</small>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</div></div>').join('') : '<p class="ev-hint">Bado hujatuma kitu.</p>';
            } catch (e) { const box = $a('sdHist'); if (box) box.innerHTML = '<p class="ev-er">' + esc(e.message) + '</p>'; }
        }
        function aSdShell() {
            $a('adminBody').innerHTML = '<div class="sd"><section class="ev-hero"><i class="sd-hi-ic">' + aIc('send', 26) + '</i><div><h3>Tuma kwa wengi</h3><p>Ujumbe unaingia kwenye chat ya kila mpokeaji, na anapata notification. Zawadi ya coins inaongezwa papo hapo.</p></div></section>'
                + '<section class="sd-c"><h4>1. Nani apokee?</h4><div id="sdWho"></div><div id="sdUsers" style="display:none;gap:10px;grid-template-columns:minmax(0,1fr)"><input id="sdQ" type="search" autocomplete="off" placeholder="Tafuta jina, namba au barua pepe (acha tupu kuona wote)…" oninput="aSdSearch(this.value)"><div class="sd-res" id="sdRes"></div><div id="sdPicks"></div></div></section>'
                + '<section class="sd-c"><h4>2. Utume nini?</h4><textarea id="sdBody" maxlength="2000" placeholder="Andika ujumbe hapa…" oninput="aSdInp(\'body\',this)"></textarea><div id="sdGift" style="display:grid;gap:8px;grid-template-columns:minmax(0,1fr)"></div></section>'
                + '<section class="sd-c"><h4>3. Hakiki na tuma</h4><div id="sdRev" style="display:grid;gap:10px;grid-template-columns:minmax(0,1fr)"></div></section>'
                + '<section class="sd-c" id="sdRun" style="display:none"></section>'
                + '<section class="sd-c"><h4>Historia ya hivi karibuni</h4><div id="sdHist" style="display:grid;gap:8px;grid-template-columns:minmax(0,1fr)"><p class="ev-hint">Inapakia…</p></div></section></div>';
            $a('sdBody').value = aSd.body;
            aSdWho(); aSdPicks(); aSdRes(); aSdGiftUI(); aSdRunUI(); aSdRecount(); aSdHist();
        }
        function aSend() {
            if (!aSd || !aSd.run) aSd = { who: 'all', seg: 'new7', picked: [], found: [], q: '', off: 0, more: false, loading: false, ltok: 0, body: '', gift: false, coins: '', reason: '', count: null, tok: 0, run: null };
            aSdShell();
        }

        /* ---------- Arifa (Push) ---------- */
        let aPushBusy = false;
        const PUSH_LINKS = [['/', 'Nyumbani'], ['/?view=chat', '💬 Chat na sisi'], ['/?view=wallet', 'Nunua Coins (offer)'], ['/?view=tin', 'TIN Certificate'], ['/?view=bl', 'Business License']];
        async function aPushBroadcast(body, test, onProgress) {
            const segment = ($a('axSeg') || {}).value || '';
            let r = await adminApi('/push/send', 'POST', Object.assign({ test: !!test, segment }, body));
            while (r.nextAfterId) {
                if (onProgress) onProgress(r.sent + '/' + r.total);
                r = await adminApi('/push/send', 'POST', { test: false, segment, messageId: r.messageId, afterId: r.nextAfterId });
            }
            return r;
        }
        async function aPush() {
            $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                const d = await adminApi('/push/stats');
                if (aCur !== 'push') return;
                const warn = d.configured ? '' : '<div class="a-push-warn">' + (d.libInstalled ? 'Arifa hazijawashwa.' : 'Maktaba ya pywebpush haijasakinishwa. Hakikisha requirements.txt ina pywebpush kisha ufanye deploy upya.') + '</div>';
                puHist = d.history || [];
                const sent = puHist.reduce((n, x) => n + x.sent, 0), total = puHist.reduce((n, x) => n + x.total, 0);
                const stat = (v, l) => '<div><b>' + v + '</b><small>' + l + '</small></div>';
                const hist = puHist.map((x, i) => {
                    const rate = x.total ? Math.round(x.sent / x.total * 100) : 0;
                    return '<article class="ax"><b>' + esc(x.title) + '</b><p>' + esc(x.body) + '</p><div class="ofbar"><span style="width:' + rate + '%;background:#16a34a"></span></div><small>' + esc(fmtDate(x.created_at, true)) + ' · Imefika ' + tzs(x.sent) + '/' + tzs(x.total) + ' (' + rate + '%)</small><button type="button" class="ax-btn" onclick="aPushReuse(' + i + ')">↻ Tumia tena</button></article>';
                }).join('');
                $a('adminBody').innerHTML = warn
                    + '<section class="ofh">' + stat(tzs(d.subscribers), 'Wanaopokea') + stat(tzs(d.mine), 'Simu zangu') + stat(total ? Math.round(sent / total * 100) + '%' : '—', 'Zinazofika') + '</section>'
                    + '<section class="ax pu"><div class="pu-screen"><div class="a-np"><img src="/icons/icon-192.png" alt=""><div><small>KarataPro · sasa hivi</small><b id="pu_pt">Kichwa cha ujumbe</b><p id="pu_pb">Ujumbe wako utaonekana hapa.</p></div></div></div>'
                    + '<h4>Ujumbe wa haraka</h4><div class="oftabs">' + PU_TPL.map((t, i) => '<button type="button" onclick="aPushFill(' + i + ')">' + t[0] + '</button>').join('') + '</div>'
                    + '<h4>Tuma kwa</h4><input type="hidden" id="axSeg" value=""><div class="oft">' + PU_SEG.map(x => '<button type="button" data-seg="' + x[0] + '" class="' + (x[0] ? '' : 'sel') + '" onclick="aPushSeg(\'' + x[0] + '\')"><i>' + x[1] + '</i>' + x[2] + '</button>').join('') + '</div>'
                    + '<div class="a-field"><span>Kichwa</span><input id="pu_t" maxlength="60" placeholder="Mfano: Offer ya Sikukuu!" oninput="aPushPrev()"></div>'
                    + '<div class="a-field"><span>Ujumbe<small id="pu_cnt">0/180</small></span><textarea id="pu_b" rows="3" maxlength="180" placeholder="Andika taarifa unayotaka watumiaji wapate..." oninput="aPushPrev()"></textarea></div>'
                    + '<div class="a-field"><span>Mtu akibonyeza, afunguliwe</span><select id="pu_u">' + PUSH_LINKS.map(l => '<option value="' + l[0] + '">' + l[1] + '</option>').join('') + '</select></div>'
                    + '<button type="button" class="kpc-save" id="pu_all" onclick="aPushGo(false)">🚀 Tuma sasa</button><button type="button" class="ax-btn" id="pu_test" onclick="aPushGo(true)">Jaribu kwangu kwanza</button>'
                    + (d.mine ? '' : '<button type="button" class="ax-btn" onclick="aPushHere()">Washa arifa kwenye simu hii (kujaribu)</button>')
                    + '</section>' + (hist ? '<h3 class="kpc-title">Zilizotumwa karibuni</h3>' + hist : '');
            });
        }
        let puHist = [];
        const PU_SEG = [['', '👥', 'Wote'], ['never', '🌱', 'Hawajawahi kununua'], ['inactive', '😴', 'Kimya siku 30'], ['buyers', '💎', 'Wateja']];
        const PU_TPL = [['🎁 Offer', 'Offer mpya imefika! 🎁', 'Nunua coins sasa upate faida zaidi. Offer ina muda maalum.', '/?view=wallet'],
            ['👋 Rudi tena', 'Tumekukumbuka 👋', 'Karibu tena KarataPro. Huduma zako ziko tayari.', '/'],
            ['🆕 Huduma', 'Kuna jambo jipya KarataPro 🆕', 'Fungua app uone maboresho mapya.', '/']];
        function aPushSet(t, b, u) { $a('pu_t').value = t; $a('pu_b').value = b; $a('pu_u').value = u || '/'; aPushPrev(); }
        function aPushFill(i) { aPushSet(PU_TPL[i][1], PU_TPL[i][2], PU_TPL[i][3]); }
        function aPushReuse(i) { const x = puHist[i]; aPushSet(x.title, x.body, x.url); $a('pu_t').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        function aPushSeg(v) {
            $a('axSeg').value = v;
            document.querySelectorAll('[data-seg]').forEach(b => b.classList.toggle('sel', b.dataset.seg === v));
        }
        function aPushPrev() {
            const t = $a('pu_t').value.trim(), b = $a('pu_b').value;
            $a('pu_pt').textContent = t || 'Kichwa cha ujumbe'; $a('pu_pb').textContent = b.trim() || 'Ujumbe wako utaonekana hapa.';
            $a('pu_cnt').textContent = b.length + '/180';
        }
        async function aPushHere() { if (window.pushEnable && await window.pushEnable()) aPush(); }
        async function aPushGo(test) {
            if (aPushBusy) return;
            const body = { title: $a('pu_t').value.trim(), body: $a('pu_b').value.trim(), url: $a('pu_u').value };
            if (!body.title || !body.body) { aToast('Jaza kichwa na ujumbe.', 1); return; }
            if (!test && !await aConfirm({ title: 'Tuma arifa?', msg: 'Walengwa: ' + PU_SEG.find(x => x[0] === $a('axSeg').value)[2] + '. Ujumbe huu utatumwa kwa wenye arifa katika kundi hilo, na pia utaonekana kwenye sehemu ya Arifa ndani ya app.\n\n' + body.title + '\n' + body.body, ok: 'Tuma', tone: 'purple', icon: 'send' })) return;
            aPushBusy = true;
            const btn = $a(test ? 'pu_test' : 'pu_all'), old = btn.innerHTML;
            btn.disabled = true;
            try {
                const r = await aPushBroadcast(body, test, n => { btn.textContent = 'Inatuma... ' + n; });
                if (test) aToast(r.sent ? 'Imetumwa kwenye simu yako.' : 'Haikufika. Washa arifa kwenye simu hii kwanza.', !r.sent);
                else { aToast('Imetumwa kwa ' + r.sent + (r.failed ? ' (zimeshindwa ' + r.failed + ')' : '') + '.'); if (aCur === 'push') aPush(); }
            } catch (e) { aToast(e.message, 1); }
            finally { aPushBusy = false; if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
        }

        /* ---------- Chat ya wateja ---------- */
        /* ---------- Chat ya admin (msaada kwa wateja) ---------- */
        const aC = { uid: null, user: null, msgs: [], pending: [], seen: 0, img: null, pid: 0, timer: null, listTimer: null, threads: [], total: 0, unread: 0, q: '' };
        const A_CANNED = ['Tumepokea, tunalishughulikia sasa hivi 🙏', 'Tafadhali tuma screenshot ya muamala', 'Tuma namba ya simu uliyotumia kulipa', 'Imeshughulikiwa ✅ Tafadhali jaribu tena', 'Asante kwa kutumia KarataPro 💙'];
        function aChatBadge(n) {
            const b2 = document.getElementById('aChatBadge2'); if (b2) { b2.textContent = n > 99 ? '99+' : n; b2.style.display = n > 0 ? '' : 'none'; }
            aC.unread = n;
            const e = $a('aChatBadge'); if (!e) return;
            e.textContent = n > 99 ? '99+' : String(n); e.style.display = n ? '' : 'none';
        }
        async function aChatBadgePoll() {
            if (!currentUser || !currentUser.isAdmin || window._admSvc || document.hidden) return;
            try { aChatBadge((await adminApi('/support/unread')).unread || 0); } catch (e) {}
        }
        setInterval(() => { if (!document.hidden) aChatBadgePoll(); }, 180000);
        setTimeout(aChatBadgePoll, 3000);
        const aShortTime = ms => chDay(ms) === 'Leo' ? chTime(ms) : chDay(ms);
        function aChat() {
            clearInterval(aC.timer); clearInterval(aC.listTimer);
            if (aC.uid) aChatThread(); else aChatList();
        }
        /* ----- orodha ya mazungumzo ----- */
        function aChatRows() {
            const q = aC.q.trim().toLowerCase();
            const rows = aC.threads.filter(t => !q || (t.name || '').toLowerCase().includes(q) || String(t.phone || '').includes(q));
            return rows.map(t => {
                const unread = t.unread > 0;
                return '<button type="button" class="a-row ac-row' + (unread ? ' un' : '') + '" onclick="aChatOpen(' + t.userId + ')"><span class="au-av" style="background:' + avBg(t.name) + '">' + ((aC.av || {})[t.userId] ? '<img src="' + esc(aC.av[t.userId]) + '" alt="">' : esc(String(t.name || '?').trim().charAt(0).toUpperCase())) + (unread ? '<i class="au-dot un"></i>' : '') + '</span>'
                    + '<span class="a-mid"><div class="a-t">' + esc(t.name) + (t.blocked ? ' <span class="badge fail" style="font-size:.5rem">Amezuiwa</span>' : '') + '</div><div class="ac-pv">' + (t.lastSender === 'admin' ? '<em>Wewe:</em> ' : '') + esc(t.preview) + '</div></span>'
                    + '<span class="a-end"><span class="ac-time">' + esc(aShortTime(t.at)) + '</span>' + (unread ? '<span class="ac-un">' + t.unread + '</span>' : '') + '</span></button>';
            }).join('') || '<div class="a-empty au-empty">' + aIc('users', 34) + '<b>Hakuna mazungumzo</b><span>Wateja wakikuandikia, yataonekana hapa.</span></div>';
        }
        function aChatListDraw() {
            const h = $a('acHero'); if (!h) return;
            h.innerHTML = '<div><small>Msaada kwa wateja</small><h2>Chat</h2></div><div class="ac-3"><p><b>' + tzs(aC.total) + '</b><small>Hayajasomwa</small></p><p><b>' + tzs(aC.threads.length) + '</b><small>Mazungumzo</small></p></div>';
            $a('aList').innerHTML = aChatRows();
        }
        async function aChatLoadList() {
            const av = aC.av || (aC.av = {});
            const d = await adminApi('/support/threads?have=' + Object.keys(av).join(','));
            (d.threads || []).forEach(t => { if (t.avatar !== undefined) av[t.userId] = t.avatar; });
            if (aCur !== 'chat' || aC.uid) return;
            aC.threads = d.threads || []; aC.total = d.totalUnread || 0; aChatBadge(aC.total); aChatListDraw();
        }
        function aChatList() {
            $a('adminBody').innerHTML = '<section class="ac-hero" id="acHero"></section><div class="a-search au-search">' + aIc('search', 18) + '<input id="acq" placeholder="Tafuta jina au namba..." value="' + esc(aC.q) + '" oninput="aC.q=this.value;$a(\'aList\').innerHTML=aChatRows()"></div><div id="aList" class="a-list">' + (aC.threads.length ? '' : aSkel(5)) + '</div>';
            if (aC.threads.length) aChatListDraw();
            aRun(aChatLoadList);
            aC.listTimer = setInterval(() => { if (aCur !== 'chat' || aC.uid || document.hidden) return; aChatLoadList().catch(() => {}); }, 60000);
        }
        /* ----- mazungumzo na mtumiaji mmoja ----- */
        function aChatOpen(uid) { aC.uid = uid; aC.msgs = []; aC.pending = []; aC.user = null; aC.seen = 0; aC.img = null; adminShow('chat'); }
        function aChatBack() { aC.uid = null; clearInterval(aC.timer); aChat(); }
        function aChatLast() { return aC.msgs.reduce((m, x) => Math.max(m, x.id), 0); }
        function aChatMerge(list) { return chxMerge(aC.msgs, list); }
        const chxA = window.ChatX ? ChatX({
            side: 'admin', bodyId: 'acBody', inId: 'acIn',
            getMsgs: () => aC.msgs, setMsgs: a => { aC.msgs = a; },
            render: s => aChatRender(!!s),
            notify: (t, bad) => aToast(t, bad ? 1 : 0),
            del: (ids) => adminApi('/support/thread/' + aC.uid + '/messages/delete', 'POST', { ids }),
            edit: async (id, body) => { const d = await adminApi('/support/thread/' + aC.uid + '/messages/' + id + '/edit', 'POST', { body }); return d.message; }
        }) : null;
        function aChatHeader() {
            const u = aC.user; if (!u) return;
            (aC.av || (aC.av = {}))[aC.uid] = u.avatar || '';
            $a('acAv').innerHTML = u.avatar ? '<img src="' + u.avatar + '" alt="">' : esc(String(u.name || '?').trim().charAt(0).toUpperCase());
            $a('acName').textContent = u.name || 'Mteja';
            $a('acSub').textContent = [localPhone(u.phone), u.isUnlimited ? '∞ Unlimited' : u.coins + ' coins', u.blocked ? 'Amezuiwa' : ''].filter(Boolean).join(' · ');
            const tel = String(u.phone || '').replace(/[^\d+]/g, ''), wa = auWa({ phone: u.phone });
            const _i = p => '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
            $a('acLinks').innerHTML = '<button type="button" class="ch-grp" onclick="aChatGroup()" aria-label="Weka link ya group la WhatsApp" title="Weka link ya group">' + _i('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>') + '</button>'
                + (tel ? '<a href="tel:' + esc(tel) + '" aria-label="Piga simu">' + _i('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>') + '</a>' : '')
                + (wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + _i('<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z"/>') + '</a>' : '');
        }
        function aChatRender(stick) {
            const body = $a('acBody'); if (!body) return;
            const near = body.scrollHeight - body.scrollTop - body.clientHeight < 140, all = aC.msgs.concat(aC.pending);
            body.innerHTML = chBubbles(all, 'admin', aC.seen, 'aChatRetry', chxA ? chxA.opt() : null) || '<div class="ch-empty"><span class="ch-eic">👋</span><b>Anza mazungumzo</b><span>Mtumiaji huyu bado hajaandika. Ukimtumia ujumbe, atapata arifa.</span></div>';
            body.dataset.stick = (stick || near) ? '1' : '0';
            if (stick || near) body.scrollTop = body.scrollHeight;
            chHydrate(body);
            if (chxA) chxA.after();
        }
        async function aChatPoll(first) {
            if (aCur !== 'chat' || !aC.uid || (document.hidden && !first)) return;
            const uid = aC.uid, d = await adminApi('/support/thread/' + uid + '?after=' + (first ? 0 : aChatLast()) + '&since=' + (first ? 0 : chxSince(aC.msgs)));
            if (aC.uid !== uid || aCur !== 'chat') return;
            const before = aC.msgs.length, sb = aC.seen;
            if (first) aC.msgs = []; const chg = aChatMerge(d.messages || []); aC.seen = d.readUpTo || 0;
            if (d.user) { aC.user = d.user; aChatHeader(); }
            if (first || chg || aC.seen !== sb) aChatRender(first || aC.msgs.length > before);
            if (first || aC.msgs.length !== before) aChatBadgePoll();
        }
        function aChatThread() {
            if (typeof chxA !== 'undefined' && chxA) chxA.reset();
            $a('adminBody').innerHTML = '<div class="ch-wrap adm"><header class="ch-head"><button type="button" class="ch-back" aria-label="Rudi" onclick="aChatBack()">‹</button><span class="ch-hav" id="acAv">…</span><div class="ch-hd"><b id="acName">…</b><small id="acSub"></small></div><div class="ch-hl" id="acLinks"></div></header>'
                + '<div class="ch-body" id="acBody"><div class="ch-empty"><div class="a-spin"></div></div></div>'
                + '<div class="ch-quick" id="acQuick">' + A_CANNED.map((t, i) => '<button type="button" onclick="aChatCanned(' + i + ')">' + esc(t) + '</button>').join('') + '</div><div class="ch-prev" id="acPrev" style="display:none"></div>'
                + '<form class="ch-comp" onsubmit="return aChatSend(event)"><button type="button" class="ch-att" aria-label="Ambatisha picha" onclick="$a(\'acFile\').click()">' + aIc('plus', 20) + '</button><input type="file" id="acFile" accept="image/*" hidden onchange="aChatPick(this)">'
                + '<textarea id="acIn" rows="1" maxlength="2000" placeholder="Andika jibu..." oninput="chGrow(this)" onkeydown="aChatKey(event)"></textarea><button type="submit" class="ch-send" aria-label="Tuma"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12.9a1 1 0 0 0 0-1.8L3.4 3.6a1 1 0 0 0-1.4 1.2L4.2 11l9.3 1-9.3 1L2 19.2a1 1 0 0 0 1.4 1.2z"/></svg></button></form></div>';
            aRun(() => aChatPoll(true));
            aC.len = -1; aC.gap = 6000; aC.skip = 0; aC.timer = setInterval(() => { if (document.hidden) return; if (aC.msgs.length !== aC.len) { aC.len = aC.msgs.length; aC.gap = 6000; aC.skip = 0; } if (++aC.skip * 6000 < aC.gap) return; aC.skip = 0; aC.gap = Math.min(30000, aC.gap + 6000); aChatPoll(false).catch(() => {}); }, 6000);
        }
        function aChatGroup() {
            const l = (typeof _groupLink !== 'undefined' && _groupLink) || '';
            if (!l) { aToast('Link ya group haijawekwa (Admin → Mipangilio → CONTACT_WHATSAPP_GROUP).', 1); return; }
            const ta = $a('acIn'); if (!ta) return;
            const t = 'Karibu! Jiunge na group letu rasmi la WhatsApp upate msaada na offer mpya: ' + l;
            ta.value = ta.value.trim() ? ta.value.trim() + '\n' + t : t; chGrow(ta); ta.focus();
        }
        function aChatCanned(i) { const ta = $a('acIn'); ta.value = A_CANNED[i]; chGrow(ta); ta.focus(); }
        function aChatKey(e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); aChatSend(); } }
        async function aChatPick(inp) {
            const f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
            try { aC.img = await chImgToDataUrl(f, { maxDim: 1280, quality: .75, maxChars: 1000000 }); aChatPrev(); } catch (e) { aToast('Picha imeshindwa kusomwa au ni kubwa mno.', 1); }
        }
        function aChatPrev() {
            const p = $a('acPrev'); if (!p) return;
            p.style.display = aC.img ? 'flex' : 'none';
            p.innerHTML = aC.img ? '<div><img src="' + aC.img + '" alt=""><button type="button" aria-label="Ondoa picha" onclick="aC.img=null;aChatPrev()">&times;</button></div>' : '';
        }
        function aChatSend(e) {
            if (e) e.preventDefault();
            const ta = $a('acIn'), body = ta.value.trim(), image = aC.img;
            if (chxA && chxA.editing) { chxA.submitEdit(body); return false; }
            if (!body && !image) return false;
            const rp = chxA ? chxA.takeReply() : 0;
            const tmp = { id: 'p' + (++aC.pid), sender: 'admin', body, img: !!image, local: image, at: Date.now(), pending: true, rp };
            aC.pending.push(tmp); ta.value = ''; aC.img = null; chGrow(ta); aChatPrev(); aChatRender(true);
            aChatDeliver(tmp, aC.uid, body, image);
            return false;
        }
        async function aChatDeliver(tmp, uid, body, image) {
            try {
                const d = await adminApi('/support/thread/' + uid + '/send', 'POST', { body, image, replyTo: tmp.rp || 0 });
                aC.pending = aC.pending.filter(x => x !== tmp);
                if (aC.uid === uid) { aChatMerge([d.message]); aChatRender(true); }
            } catch (err) { tmp.pending = false; tmp.fail = true; aChatRender(true); aToast(err.message || 'Imeshindwa kutuma.', 1); }
        }
        function aChatRetry(id) { const t = aC.pending.find(x => x.id === id); if (!t) return; t.fail = false; t.pending = true; aChatRender(true); aChatDeliver(t, aC.uid, t.body, t.local); }

        /* ---------- Profile ya admin ---------- */
        function aMeAv(u, cls) {
            const ini = esc(String((u && u.fullName) || '?').trim().charAt(0).toUpperCase() || '?');
            return u && u.avatar ? '<img src="' + esc(u.avatar) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">' : ini;
        }
        function aMePaint() {
            const b = $a('aMeBtn'); if (!b || typeof currentUser === 'undefined' || !currentUser) return;
            b.innerHTML = aMeAv(currentUser); b.style.overflow = 'hidden'; b.style.padding = '0'; b.style.fontWeight = '900'; b.style.fontSize = '1rem';
        }
        function aMe() {
            const u = currentUser; if (!u) return;
            const st = aCache.stats || {}, row = (ic, t, s, go, tone) => '<button type="button" class="am-row' + (tone ? ' ' + tone : '') + '" onclick="' + go + '"><i>' + aIc(ic, 18) + '</i><span><b>' + t + '</b><small>' + s + '</small></span><em>›</em></button>';
            aOpen('<div class="a-sh-head am-head"><button class="a-sh-x" onclick="aClose()">&times;</button>'
                + '<button type="button" class="am-av" onclick="aClose();openAvatarEdit()" aria-label="Badili picha"><span>' + aMeAv(u) + '</span><i>' + aIc('plus', 14) + '</i></button>'
                + '<h3>' + esc(u.fullName || 'Admin') + '</h3><p><span class="au-adm">ADMIN</span></p></div>'
                + '<div class="a-sh-body am-body">'
                + '<div class="am-info"><div><small>Barua pepe</small><b>' + esc(u.email || '—') + '</b></div><div><small>Simu</small><b>' + esc(localPhone(u.phone) || '—') + '</b></div>'
                + '<div><small>Alijiunga</small><b>' + esc(u.createdAt ? fmtDate(u.createdAt) : '—') + '</b></div><div><small>ID</small><b>#' + Number(u.id || 0) + '</b></div></div>'
                + (st.users != null || st.revenue != null ? '<div class="am-kpi"><p><b>' + tzs(st.users || st.totalUsers || 0) + '</b><small>Watumiaji</small></p><p><b>' + tzs(st.revenue || 0) + '</b><small>Mapato (TZS)</small></p><p><b>' + tzs(aC.unread || 0) + '</b><small>Chat mpya</small></p></div>' : '')
                + row('users', 'Hariri taarifa', 'Jina na namba ya simu', 'aClose();openProfileEdit()')
                + row('plus', 'Badilisha picha', 'Piga au chagua picha mpya', 'aClose();openAvatarEdit()')
                + row('shield', 'Badili nenosiri', 'Linda akaunti yako ya admin', "aClose();openAcctModal('chpw')")
                + row('chat', 'Chat za wateja', aC.unread ? aC.unread + ' ujumbe mpya' : 'Hakuna ujumbe mpya', "aClose();adminShow('chat')")
                + row('power', 'Toka', 'Ondoka kwenye akaunti', 'aClose();logoutUser()', 'out')
                + '</div>');
        }
        /* ---------- Matukio (Christmas, Mwaka Mpya, Boxing Day na sikukuu zote) ---------- */
        let aSkData = [], aSkOpen = '', aSkPushInfo = { ready: false, cron: false };
        const SK_MON = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'];
        const SK_MODE = [['auto', 'Otomatiki'], ['on', 'Washa sasa'], ['off', 'Zima']];
        const SK_AUD = { paid: 'Waliowahi kununua', all: 'Wote waliosajiliwa', today: 'Wanunuzi wa leo tu' };
        const SK_GIFT = { free: 'Huduma BURE siku nzima', discount: 'Punguzo la %', bonus: 'Coin za ziada akinunua', none: 'Mapambo na ujumbe tu (bila zawadi)' };
        function aSkCss() {
            if ($a('aSkCss')) return;
            const st = document.createElement('style'); st.id = 'aSkCss';
            st.textContent = '.ask{display:grid;gap:12px}.ask-now{display:flex;gap:12px;align-items:center;padding:14px;border-radius:18px;background:#f1f5f9;color:#334155}.ask-now.on{background:linear-gradient(135deg,#059669,#10b981);color:#fff}'
                + '.ask-now i{font-style:normal;font-size:1.8rem}.ask-now b{display:block;font-size:.9rem}.ask-now small{font-size:.72rem;font-weight:700;opacity:.9}'
                + '.ask-card{background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:14px;display:grid;gap:10px}.ask-card.live{border-color:#10b981;box-shadow:0 0 0 3px rgba(16,185,129,.14)}.ask-card.off{opacity:.78}'
                + '.ask-top{display:flex;gap:11px;align-items:center}.ask-top>i{font-style:normal;font-size:1.7rem;line-height:1}.ask-top div{min-width:0;flex:1}.ask-top b{display:block;font-size:.92rem;color:#0f172a}.ask-top small{display:block;font-size:.7rem;font-weight:700;color:#64748b;margin-top:2px}'
                + '.ask-chip{flex:none;font-size:.64rem;font-weight:900;padding:4px 9px;border-radius:99px;background:#e2e8f0;color:#475569;white-space:nowrap}.ask-chip.live{background:#d1fae5;color:#047857}.ask-chip.up{background:#fef3c7;color:#b45309}.ask-chip.warn{background:#fee2e2;color:#b91c1c}'
                + '.ask-gift{font-size:.74rem;font-weight:800;color:#334155;display:flex;flex-wrap:wrap;gap:6px}.ask-gift span{background:#f1f5f9;padding:4px 9px;border-radius:9px}'
                + '.ask-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#f1f5f9;padding:4px;border-radius:13px}.ask-seg button{border:0;background:transparent;font:inherit;font-size:.74rem;font-weight:800;color:#64748b;padding:9px 4px;border-radius:10px;cursor:pointer}'
                + '.ask-seg button.on{background:#fff;color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,.12)}.ask-seg button.on.m-on{background:#10b981;color:#fff}.ask-seg button.on.m-off{background:#64748b;color:#fff}'
                + '.ask-acts{display:flex;gap:8px}.ask-acts .a-btn{flex:1;min-height:38px;font-size:.74rem}'
                + '.ask-form{display:grid;gap:2px;border-top:1px dashed #e2e8f0;padding-top:12px}.ask-form textarea{padding:11px 12px;border:1.5px solid #d6dee8;border-radius:12px;font:inherit;font-size:.85rem;outline:none;resize:vertical;width:100%;min-height:64px}'
                + '.ask-form .a-field input,.ask-form .a-field select{width:100%}.ask-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ask-note{font-size:.68rem;font-weight:700;color:#b45309;background:#fffbeb;border-radius:10px;padding:8px 10px;margin-bottom:10px}'
                + '.ask-push{font-size:.72rem;font-weight:800;border-radius:14px;padding:10px 12px;line-height:1.4}.ask-push.ok{background:#ecfdf5;color:#047857}.ask-push.warn{background:#fffbeb;color:#b45309}';
            document.head.appendChild(st);
        }
        const aSkDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? (Number(m[3]) + ' ' + SK_MON[Number(m[2]) - 1] + ' ' + m[1]) : ''; };
        const aSkRange = e => !e.startDate ? 'Hakuna tarehe bado' : (e.startDate === e.endDate ? aSkDate(e.startDate) : aSkDate(e.startDate) + ' – ' + aSkDate(e.endDate));
        const aSkGiftText = g => g.type === 'free' ? 'Huduma BURE' : g.type === 'discount' ? 'Punguzo la ' + g.value + '%' : g.type === 'bonus' ? 'Coin ' + g.value + ' za ziada akinunua' : 'Mapambo na ujumbe tu';

        async function aSkTab() {
            aSkCss();
            $a('adminBody').innerHTML = aLoader();
            await aRun(async () => {
                const d = await adminApi('/events');
                if (aCur !== 'events') return;
                aSkData = d.events || []; aSkPushInfo = d.push || aSkPushInfo;
                aSkDraw();
            });
        }
        function aSkChip(e) {
            if (e.state === 'off') return '<span class="ask-chip">Limezimwa</span>';
            if (e.state === 'live') return '<span class="ask-chip live">● Linawaka sasa</span>';
            if (e.needsDates) return '<span class="ask-chip warn">Weka tarehe</span>';
            if (e.state === 'upcoming') return '<span class="ask-chip up">Linakuja</span>';
            return '<span class="ask-chip">Linasubiri tarehe</span>';
        }
        const SK_FX = [['music', '🎵 Muziki wa tukio (huanza mtu akigusa app; ana kitufe cha kuzima)'], ['fire', '🎆 Vifataki (app nzima)'], ['fall', '❄️ Vitu vinavyoanguka (theluji, maua, confetti)'], ['top', '🎄 Taji ya taa/bendera juu'], ['side', '🎁 Emoji za pembeni chini'], ['pins', '✨ Alama ndogo kwenye vichwa na huduma']];
        const SK_TRACKS = [['/music/01-christmas-jingle-bells.mp3', '🎄 Jingle Bells'], ['/music/02-christmas-we-wish-you.mp3', '🎄 We Wish You a Merry Christmas'], ['/music/03-christmas-deck-the-halls.mp3', '🎄 Deck the Halls'], ['/music/04-christmas-joy-to-the-world.mp3', '🎄 Joy to the World'], ['/music/05-christmas-silent-night.mp3', '🎄 Silent Night'], ['/music/06-christmas-o-come-all-ye-faithful.mp3', '🎄 O Come All Ye Faithful'], ['/music/07-newyear-auld-lang-syne.mp3', '🎆 Auld Lang Syne'], ['/music/08-newyear-countdown-party.mp3', '🎆 Countdown Party'], ['/music/09-newyear-fireworks-night.mp3', '🎆 Fireworks Night'], ['/music/10-newyear-new-beginnings.mp3', '🎆 New Beginnings']];
        function aSkPlaylistUi(e) {
            const pl = (e && (e.playlist && e.playlist.length ? e.playlist : e.musicUrl ? [e.musicUrl] : [])) || [], known = SK_TRACKS.map(t => t[0]);
            const extra = pl.filter(u => !known.includes(u)).join('\n');
            return '<div class="a-field"><span>Orodha ya nyimbo (zinacheza moja baada ya nyingine kisha zinarudia). Usichague yoyote ukitaka wimbo wa ndani wa app.</span>'
                + SK_TRACKS.map(t => '<label style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:6px 0;font-weight:600;text-align:left"><input type="checkbox" class="skTrk" style="width:22px;height:22px;flex:0 0 auto;margin:0" value="' + t[0] + '"' + (pl.includes(t[0]) ? ' checked' : '') + '> ' + t[1] + '</label>').join('')
                + '</div><label class="a-field">Nyimbo zako nyingine (link moja kila mstari: /music/jina.mp3 au https://...)<textarea id="skTrkX" rows="3" placeholder="/music/wimbo-wangu.mp3">' + esc(extra) + '</textarea></label>'
                + '<label style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:6px 0;font-weight:700"><input type="checkbox" id="skShuf" style="width:22px;height:22px;margin:0"' + (e && e.shuffle ? ' checked' : '') + '> 🔀 Changanya mpangilio (shuffle)</label>';
        }
        function aSkPlaylistVal() {
            const a = [...document.querySelectorAll('.skTrk')].filter(c => c.checked).map(c => c.value);
            const x = ($a('skTrkX').value || '').split(/[\s,]+/).filter(Boolean);
            return [...a, ...x];
        }
        function aSkFx(e) {
            const f = (e && e.fx) || {}, cm = f.card || 'mini';
            const vv = e && e.volume != null ? e.volume : 70;
            return '<label class="a-field">Sauti ya muziki: <b id="skVolTxt">' + vv + '%</b> (inawahusu watumiaji wote)<input id="skVol" type="range" min="0" max="100" step="5" value="' + vv + '" oninput="document.getElementById(\'skVolTxt\').textContent=this.value+\'%\'" style="width:100%;accent-color:#7c3aed"></label>'
                + aSkPlaylistUi(e)
                + '<div class="a-field"><span>Vipande vya mapambo (washa/zima kimoja kimoja)</span>'
                + SK_FX.map(x => '<label style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:6px 0;font-weight:600;text-align:left"><input type="checkbox" style="width:22px;height:22px;flex:0 0 auto;margin:0" class="skFx" data-k="' + x[0] + '"' + ((x[0] === 'music' ? f.music === true : f[x[0]] !== false) ? ' checked' : '') + '> ' + x[1] + '</label>').join('')
                + '</div><label class="a-field">Kadi ya Home<select id="skCard"><option value="mini"' + (cm === 'mini' ? ' selected' : '') + '>Ndogo (mstari mmoja)</option><option value="big"' + (cm === 'big' ? ' selected' : '') + '>Kubwa (yenye picha)</option><option value="off"' + (cm === 'off' ? ' selected' : '') + '>Isionekane kabisa</option></select></label>';
        }
        function aSkFxVal() {
            const o = {}; document.querySelectorAll('.skFx').forEach(c => { o[c.dataset.k] = c.checked; }); o.card = $a('skCard').value; return o;
        }
        function aSkForm(e) {
            const n = !e, g = e ? e.gift : { type: 'discount', value: 20 }, au = e ? e.audience : 'all';
            const opt = (o, cur) => Object.keys(o).map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(o[k]) + '</option>').join('');
            return '<div class="ask-form">'
                + '<div class="ask-2"><label class="a-field">Jina<input id="skName" maxlength="40" value="' + esc(e ? e.name : '') + '" placeholder="Mfano: Siku ya Mama"></label>'
                + '<label class="a-field">Alama (emoji)<input id="skEmoji" maxlength="8" value="' + esc(e ? e.emoji : '🎉') + '"></label></div>'
                + '<div class="ask-2"><label class="a-field">Inaanza<input id="skStart" type="date" value="' + esc(e ? e.startDate : '') + '" data-o="' + esc(e ? e.startDate : '') + '"></label>'
                + '<label class="a-field">Inaisha<input id="skEnd" type="date" value="' + esc(e ? e.endDate : '') + '" data-o="' + esc(e ? e.endDate : '') + '"></label></div>'
                + '<label class="a-field">Mapambo yaanze siku ngapi kabla (0 hadi 30)<input id="skTd" type="number" inputmode="numeric" min="0" max="30" value="' + Number(e && e.teaserDays != null ? e.teaserDays : 2) + '"></label>'
                + '<label class="a-field">Ukumbusho wa push (siku moja kabla na siku yenyewe)<select id="skNotify"><option value="1"' + (!e || e.notify !== false ? ' selected' : '') + '>Tuma</option><option value="0"' + (e && e.notify === false ? ' selected' : '') + '>Usitume</option></select></label>'
                + (e && e.needsDates ? '<div class="ask-note">Tukio hili halina tarehe maalum kila mwaka. Weka tarehe ya mwaka huu ili liwake lenyewe.</div>' : '')
                + '<label class="a-field">Aina ya zawadi<select id="skGift" onchange="aSkGiftUi()">' + opt(SK_GIFT, g.type) + '</select></label>'
                + '<label class="a-field" id="skValWrap"><span id="skValLbl"></span><input id="skVal" type="number" inputmode="numeric" min="1" value="' + Number(g.value || 0 || 20) + '"></label>'
                + '<label class="a-field">Anayestahili<select id="skAud">' + opt(SK_AUD, au) + '</select></label>'
                + '<label class="a-field">Emoji zako za mapambo (acha tupu kutumia za kawaida)<input id="skDecor" maxlength="60" value="' + esc(e && e.decor ? e.decor.join(' ') : '') + '" placeholder="Mfano: 🎂 🎈 🎉 (tenganisha kwa nafasi)"></label>'
                + aSkFx(e)
                + '<label class="a-field">Ujumbe kwa watumiaji<textarea id="skMsg" maxlength="200" placeholder="Maandishi yatakayoonekana kwenye popup ya zawadi">' + esc(e ? e.message : '') + '</textarea></label>'
                + '<div class="ask-acts"><button type="button" class="a-btn s" onclick="aSkToggle(\'\')">Ghairi</button><button type="button" class="a-btn g" onclick="aSkSave(\'' + (n ? '' : esc(e.id)) + '\')">' + aIc('save', 16) + (n ? 'Ongeza tukio' : 'Hifadhi') + '</button></div></div>';
        }
        function aSkGiftUi() {
            const t = $a('skGift').value, w = $a('skValWrap');
            w.style.display = (t === 'discount' || t === 'bonus') ? '' : 'none';
            $a('skValLbl').textContent = t === 'discount' ? 'Asilimia ya punguzo (1 hadi 90)' : 'Idadi ya coin za ziada';
            if (t === 'discount' && Number($a('skVal').value) > 90) $a('skVal').value = 50;
        }
        function aSkDraw() {
            const live = aSkData.filter(e => e.state === 'live');
            const top = live.length ? live[0] : null;
            const now = '<section class="ask-now' + (top ? ' on' : '') + '"><i>' + (top ? top.emoji : '📅') + '</i><div><b>' + (top ? esc(top.name) + ' linawaka sasa' : 'Hakuna tukio linalowaka sasa') + '</b><small>'
                + (top ? aSkGiftText(top.gift) + ' · ' + SK_AUD[top.audience] : 'Matukio yatawaka yenyewe siku zake, au yawashe mwenyewe hapa chini.') + '</small></div></section>';
            const cards = aSkData.map(e => {
                const open = aSkOpen === e.id;
                const seg = SK_MODE.map(m => '<button type="button" class="' + (e.mode === m[0] ? 'on m-' + m[0] : '') + '" onclick="aSkMode(\'' + esc(e.id) + '\',\'' + m[0] + '\')">' + m[1] + '</button>').join('');
                return '<section class="ask-card ' + (e.state === 'live' ? 'live' : e.state === 'off' ? 'off' : '') + '"><div class="ask-top"><i>' + esc(e.emoji) + '</i><div><b>' + esc(e.name) + '</b><small>' + aSkRange(e) + '</small></div>' + aSkChip(e) + '</div>'
                    + '<div class="ask-gift"><span>🎁 ' + aSkGiftText(e.gift) + '</span><span>👤 ' + SK_AUD[e.audience] + '</span>' + (e.teaserDays ? '<span>✨ Mapambo siku ' + e.teaserDays + ' kabla</span>' : '') + (e.gift.type !== 'none' ? '<span>' + (e.notify === false ? '🔕 Bila push' : '🔔 Push') + '</span>' : '') + '</div>'
                    + '<div class="ask-seg" role="group" aria-label="Hali ya tukio">' + seg + '</div>'
                    + (open ? aSkForm(e) : aSkQuickRow(e) + '<div class="ask-acts"><button type="button" class="a-btn s" onclick="aSkToggle(\'' + esc(e.id) + '\')">Hariri</button><a class="a-btn s" style="text-decoration:none;display:flex;align-items:center;justify-content:center" href="/?ev=' + encodeURIComponent(e.theme) + '" target="_blank" rel="noopener">Hakiki</a>'
                        + (e.gift.type !== 'none' && (e.state === 'live' || e.state === 'upcoming') ? '<button type="button" class="a-btn s" onclick="aSkPush(\'' + esc(e.id) + '\',1)">Jaribu push</button><button type="button" class="a-btn s" onclick="aSkPush(\'' + esc(e.id) + '\',0)">Tuma push</button>' : '') + (e.custom ? '<button type="button" class="a-btn r" onclick="aSkDel(\'' + esc(e.id) + '\')">' + aIc('trash', 15) + 'Futa</button>' : (e.hasOverride ? '<button type="button" class="a-btn s" onclick="aSkDel(\'' + esc(e.id) + '\')">Rudisha ya awali</button>' : '')) + '</div>')
                    + '</section>';
            }).join('');
            const addCard = aSkOpen === 'new' ? '<section class="ask-card"><div class="ask-top"><i>➕</i><div><b>Tukio jipya</b><small>Weka jina, tarehe na zawadi</small></div></div>' + aSkForm(null) + '</section>'
                : '<button type="button" class="a-btn v full" onclick="aSkToggle(\'new\')">' + aIc('plus', 16) + 'Ongeza tukio jipya</button>';
            const pi = aSkPushInfo, pushBox = !pi.ready ? '<div class="ask-push warn">Push haijawekwa: weka VAPID keys (tab ya Push) ili ukumbusho utumwe.</div>'
                : !pi.cron ? '<div class="ask-push warn">Ukumbusho wa kiotomatiki bado umezimwa: weka CRON_SECRET kwenye Vercel Environment Variables, kisha deploy. Hadi hapo, tumia kitufe cha "Tuma push" kwa mkono.</div>'
                : '<div class="ask-push ok">Ukumbusho wa kiotomatiki umewashwa: unatumwa kila siku saa 2:00 asubuhi (siku moja kabla na siku ya tukio).</div>';
            $a('adminBody').innerHTML = '<div class="ask"><div class="a-subhead"><div><h2>Matukio</h2><p>Washa au zima sikukuu na zawadi zake bila kubadilisha code</p></div></div>' + now + pushBox + addCard + cards + '</div>';
            if ($a('skGift')) aSkGiftUi();
        }
        function aSkToggle(id) { aSkOpen = id; aSkDraw(); if (id) { const f = document.querySelector('.ask-form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
        /* Sauti na muziki papo hapo kwenye kadi ya tukio (bila kufungua Hariri) */
        function aSkQuickRow(e) {
            const on = !!(e.fx && e.fx.music), v = e.volume != null ? e.volume : 70, n = (e.playlist && e.playlist.length) || 0;
            return '<div style="display:grid;gap:8px;padding:10px 12px;border:1.5px solid #e2e8f0;border-radius:14px;background:#f8fafc">'
                + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b style="font-size:.82rem">🎵 Muziki wa tukio</b>'
                + '<button type="button" class="a-btn s" onclick="aSkMusic(\'' + esc(e.id) + '\')" style="min-width:96px">' + (on ? '✅ Umewashwa' : '⛔ Umezimwa') + '</button></div>'
                + '<div style="display:flex;align-items:center;gap:10px"><span>🔊</span><input type="range" min="0" max="100" step="5" value="' + v + '" style="flex:1;accent-color:#7c3aed" oninput="this.nextElementSibling.textContent=this.value+\'%\'" onchange="aSkVol(\'' + esc(e.id) + '\',this.value)"><b style="min-width:42px;text-align:right;font-size:.8rem">' + v + '%</b></div>'
                + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.74rem;font-weight:700;color:#64748b"><span>' + (n ? 'Nyimbo ' + n + (e.shuffle ? ' · shuffle' : ' · kwa mpangilio') : 'Wimbo wa ndani wa app') + '</span><button type="button" class="a-btn s" onclick="aSkToggle(\'' + esc(e.id) + '\')">Chagua nyimbo</button></div></div>';
        }
        async function aSkQuickSave(id, patch, msg) {
            await aRun(async () => {
                const d = await adminApi('/events', 'PUT', Object.assign({ id }, patch));
                aSkData = d.events || aSkData; aToast(msg); aSkDraw();
            });
        }
        function aSkMusic(id) { const e = aSkData.find(x => x.id === id); if (!e) return; const on = !(e.fx && e.fx.music); aSkQuickSave(id, { fx: Object.assign({}, e.fx || {}, { music: on }) }, on ? 'Muziki umewashwa.' : 'Muziki umezimwa.'); }
        function aSkVol(id, v) { aSkQuickSave(id, { volume: +v }, 'Sauti: ' + v + '%'); }
        async function aSkMode(id, mode) {
            const e = aSkData.find(x => x.id === id); if (!e || e.mode === mode) return;
            if (mode === 'on' && e.gift.type !== 'none' && !await aConfirm({ title: 'Washa ' + e.name + ' sasa?', msg: aSkGiftText(e.gift) + ' kwa ' + SK_AUD[e.audience].toLowerCase() + ' kuanzia sasa hadi utakapolizima, hata nje ya tarehe yake.', ok: 'Washa sasa', tone: 'orange', icon: 'gift' })) return;
            await aRun(async () => {
                const d = await adminApi('/events', 'PUT', { id, mode });
                aSkData = d.events || aSkData;
                aToast(mode === 'on' ? e.name + ' limewashwa.' : mode === 'off' ? e.name + ' limezimwa.' : e.name + ' litawaka lenyewe siku yake.');
                aSkDraw();
            });
        }
        async function aSkSave(id) {
            const e = id ? aSkData.find(x => x.id === id) : null;
            const gt = $a('skGift').value, body = { name: $a('skName').value.trim(), emoji: $a('skEmoji').value.trim(), message: $a('skMsg').value.trim(), audience: $a('skAud').value, teaserDays: Math.max(0, Math.min(30, Number($a('skTd').value) || 0)), notify: $a('skNotify').value === '1', fx: aSkFxVal(), decor: $a('skDecor').value.trim(), playlist: aSkPlaylistVal(), shuffle: $a('skShuf').checked, musicUrl: '', volume: +$a('skVol').value, gift: { type: gt, value: gt === 'discount' || gt === 'bonus' ? Number($a('skVal').value) : 0 } };
            if (!body.name) { aToast('Weka jina la tukio.', 1); return; }
            const s = $a('skStart'), n = $a('skEnd');
            if (!e || s.value !== s.dataset.o || n.value !== n.dataset.o) { body.startDate = s.value; body.endDate = n.value; }
            if (!e && !body.startDate) { aToast('Weka tarehe ya kuanza na ya kuisha.', 1); return; }
            await aRun(async () => {
                if (e) body.id = e.id;
                const d = await adminApi('/events', e ? 'PUT' : 'POST', body);
                aSkData = d.events || aSkData; aSkOpen = '';
                aToast(e ? 'Imehifadhiwa.' : 'Tukio jipya limeongezwa.');
                aSkDraw();
            });
        }
        async function aSkPush(id, test) {
            const e = aSkData.find(x => x.id === id); if (!e) return;
            const kind = e.state === 'upcoming' ? 'soon' : 'live';
            if (!test && !await aConfirm({ title: 'Tuma ukumbusho wa ' + e.name + '?', msg: 'Ujumbe wa push utatumwa sasa kwa ' + SK_AUD[e.audience].toLowerCase() + ' wenye arifa zimewashwa. Unaweza kujaribu kwanza kwenye kifaa chako kwa "Jaribu push".', ok: 'Tuma kwa wote', tone: 'orange', icon: 'gift' })) return;
            await aRun(async () => {
                let st = { after: 0, sent: 0, failed: 0, total: null, msgId: null }, d, n = 0;
                do {
                    d = await adminApi('/events/push', 'POST', { id, kind, test: !!test, after: st.after, sent: st.sent, failed: st.failed, total: st.total, msgId: st.msgId });
                    st = { after: d.after || st.after, sent: d.sent, failed: d.failed, total: d.total, msgId: d.msgId };
                    if (!test && d.nextAfterId && ++n % 2 === 0) aToast('Inatuma… ' + d.sent + (d.total ? ' / ' + d.total : ''));
                } while (d.nextAfterId && !test);
                aToast(test ? (d.sent ? 'Jaribio limetumwa kwenye vifaa vyako (' + d.sent + ').' : 'Hakuna kifaa chako chenye arifa zilizowashwa.') : 'Imetumwa kwa ' + d.sent + (d.failed ? ', imeshindwa ' + d.failed : '') + '.', test ? !d.sent : d.sent === 0);
            });
        }
        async function aSkDel(id) {
            const e = aSkData.find(x => x.id === id); if (!e) return;
            if (!await aConfirm({ title: e.custom ? 'Futa ' + e.name + '?' : 'Rudisha ' + e.name + ' kwenye mipangilio ya awali?', msg: e.custom ? 'Tukio hili litafutwa kabisa.' : 'Tarehe, zawadi na maandishi uliyobadilisha yatarudi kama yalivyokuwa mwanzo.', ok: e.custom ? 'Futa' : 'Rudisha', tone: e.custom ? 'red' : 'orange', icon: e.custom ? 'trash' : 'gift' })) return;
            await aRun(async () => {
                const d = await adminApi('/events', 'DELETE', { id });
                aSkData = d.events || aSkData; aSkOpen = '';
                aToast(e.custom ? 'Tukio limefutwa.' : 'Limerudishwa kwenye mipangilio ya awali.');
                aSkDraw();
            });
        }

        setTimeout(aMePaint, 300);
