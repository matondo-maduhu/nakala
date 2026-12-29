/* Streak ya kuingia kila siku: popup ya kusherehekea, kadi ya Profile, ngao, zawadi, kurudisha, kalenda na viongozi. */
(function () {
    'use strict';
    var DAYS = ['Jtt', 'Jnn', 'Jtn', 'Alh', 'Ijm', 'Jms', 'Jpl'];
    var MONTHS = ['Januari', 'Februari', 'Machi', 'Aprili', 'Mei', 'Juni', 'Julai', 'Agosti', 'Septemba', 'Oktoba', 'Novemba', 'Desemba'];
    var COLORS = { 3: '#10b981', 7: '#3b82f6', 14: '#8b5cf6', 30: '#f59e0b', 60: '#ec4899', 100: '#eab308' };
    var TIERS = {   // rangi ya moto inabadilika streak inavyokua
        o: ['#ff3d00', '#ff9100', '#ffd54a', '#ffb300', '#fff7c2'],
        b: ['#0066ff', '#18b4ff', '#b8f0ff', '#00d0ff', '#f2fdff'],
        v: ['#6d28d9', '#c026d3', '#ffd0ff', '#f472b6', '#fff0fb']
    };
    var S = null, A = null, ACT = 'streak', busy = false, doneFor = null, gid = 0, calOpen = false, lastAch = 0, Q = [], qrun = false, io = null;

    function me() { try { return (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null; } catch (e) { return null; } }
    function authed() { var u = me(); return !!(u && u.id && !u.isAdmin && typeof authToken !== 'undefined' && authToken); }
    function eatToday() { return new Date(Date.now() + 10800000).toISOString().slice(0, 10); }
    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function setCoins(n) { try { var u = me(); if (u && typeof n === 'number') { u.coins = n; if (typeof updateUserUI === 'function') updateUserUI(); } } catch (e) {} }
    function api(path, method) {
        return fetch(path, { method: method || 'GET', headers: authHeaders(method === 'POST' ? { 'Content-Type': 'application/json' } : {}), credentials: 'include', body: method === 'POST' ? '{}' : undefined })
            .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); });
    }

    /* ---------- Michoro ---------- */
    function flame(cls, count) {
        var t = TIERS[count >= 100 ? 'v' : (count >= 30 ? 'b' : 'o')], a = 'skf' + (++gid), b = 'skf' + (++gid);
        return '<svg class="' + cls + '" viewBox="0 0 64 80" aria-hidden="true"><defs>'
            + '<linearGradient id="' + a + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t[0] + '"/><stop offset=".55" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/></linearGradient>'
            + '<linearGradient id="' + b + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + t[3] + '"/><stop offset="1" stop-color="' + t[4] + '"/></linearGradient></defs>'
            + '<path d="M32 2C34 16 54 26 54 50A22 22 0 0 1 10 50C10 38 16 32 20 26C21 34 25 38 29 38C25 26 26 12 32 2Z" fill="url(#' + a + ')"/>'
            + '<path d="M32 44C35 52 44 55 44 63A12 12 0 0 1 20 63C20 57 24 54 26 51C27 56 29 58 31 58C29 52 29 48 32 44Z" fill="url(#' + b + ')"/></svg>';
    }
    function ico(p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
    function lock() { return ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 14); }
    function check() { return ico('<path d="m5 12 5 5L20 7"/>', 16); }
    function shield(s) { return ico('<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/>', s || 16); }
    function trophy() { return ico('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', 16); }
    function cal() { return ico('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>', 16); }
    function shareI() { return ico('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>', 16); }
    function rewardText(r) {
        var p = []; r = r || {};
        if (r.freeze) p.push('Ngao ' + r.freeze); if (r.coins) p.push('Karata ' + r.coins);
        return p.join(' + ');
    }

    /* ---------- Wiki, maendeleo, medali ---------- */
    function dateAdd(day, n) { return new Date(new Date(day + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10); }
    function statusOf(d, date, diff, has) {
        if (diff === 0) return 'today';
        if (diff > 0) return 'fut';
        if (has[date] === 2) return 'ice';
        if (has[date] === 1 || -diff <= d.count - 1) return 'done';
        return 'miss';
    }
    function logMap(d) { var m = {}; (d.log || []).forEach(function (x) { m[x.slice(0, 10)] = x.length > 10 ? 2 : 1; }); return m; }
    function week(d, small) {
        var idx = (new Date(d.today + 'T00:00:00Z').getUTCDay() + 6) % 7, has = logMap(d), h = '';
        for (var i = 0; i < 7; i++) {
            var diff = i - idx, st = statusOf(d, dateAdd(d.today, diff), diff, has);
            h += '<div class="sk-d ' + st + '"><i>' + (st === 'today' ? flame('sk-mf', d.count) : (st === 'done' ? check() : (st === 'ice' ? shield(16) : ''))) + '</i><span>' + DAYS[i] + '</span></div>';
        }
        return '<div class="sk-week' + (small ? ' sm' : '') + '">' + h + '</div>';
    }
    function nextBar(d) {
        if (!d.next) return '<p class="sk-hint">Umefika kileleni! Endelea kuingia kila siku kulinda rekodi yako.</p>';
        var from = d.next.from || 0, pc = Math.max(6, Math.min(100, Math.round((d.count - from) / (d.next.days - from) * 100))), rw = rewardText(d.next.reward);
        return '<div class="sk-bar"><i style="width:' + pc + '%"></i></div><p class="sk-hint">Siku <b>' + d.next.left + '</b> zaidi upate badge ya <b>' + esc(d.next.name) + '</b>' + (rw ? '<br><span class="sk-gift">Zawadi: ' + rw + '</span>' : '') + '</p>';
    }
    function medal(b, big) {
        var rw = rewardText(b.reward);
        return '<div class="sk-b ' + (b.earned ? 'on' : 'off') + (big ? ' big' : '') + '" style="--c:' + (COLORS[b.days] || '#6366f1') + '"><i>' + (b.earned ? b.days : lock()) + '</i><span>' + esc(b.name) + '</span>' + (!big && rw ? '<em>' + rw + '</em>' : '') + '</div>';
    }

    /* ---------- Badge za kisasa (SVG: ngazi, umbo, ring ya maendeleo, kung'aa) ---------- */
    var TIERC = { bronze: ['#ffd9b0', '#cd7f32', '#7a3f12'], silver: ['#ffffff', '#cbd5e1', '#64748b'], gold: ['#fff3a8', '#f5b301', '#b45309'], diamond: ['#e0f7ff', '#38bdf8', '#6d28d9'], legend: ['#ffe3ff', '#d946ef', '#4c1d95'] };
    var TNAME = { bronze: 'Shaba', silver: 'Fedha', gold: 'Dhahabu', diamond: 'Almasi', legend: 'Hadithi' };
    var CATS = [['streak', 'Streak'], ['malipo', 'Malipo'], ['hati', 'Hati'], ['maalum', 'Maalum']];
    var GLYPH = {
        flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 .5 2 1.5 2.5 2 2.5-1-3 0-5 1-7.5z"/>',
        coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M14.6 9.6c-.6-1.1-4.2-1.2-4.2.8 0 2.4 4.6 1.2 4.6 3.7 0 2-3.9 1.9-4.6.6"/>',
        doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 16h6"/>',
        gem: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4 7 9l5 11 5-11-2-5"/>',
        crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
        star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
        cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
        shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.2 10"/>'
    };
    function rosette() { var p = []; for (var i = 0; i < 24; i++) { var r = i % 2 ? 41 : 48, a = Math.PI * 2 * i / 24 - Math.PI / 2; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); }
    var SH = {
        streak: 'polygon points="50,3 91,26 91,74 50,97 9,74 9,26"', malipo: 'circle cx="50" cy="50" r="46"',
        hati: 'path d="M50 3 89 17v35c0 22-16 38-39 45C27 90 11 74 11 52V17Z"', maalum: 'polygon points="' + rosette() + '"'
    };
    function sh(cat, at) { return '<' + (SH[cat] || SH.malipo) + ' ' + (at || '') + '/>'; }
    function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function badgeSvg(it, size) {
        var t = TIERC[it.tier] || TIERC.bronze, a = 'skb' + (++gid), on = !!it.earned, pct = Math.max(0, Math.min(100, it.pct || 0));
        var h = '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true"><defs>'
            + '<linearGradient id="' + a + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset=".5" stop-color="' + t[1] + '"/><stop offset="1" stop-color="' + t[2] + '"/></linearGradient>'
            + '<clipPath id="' + a + 'c">' + sh(it.cat) + '</clipPath></defs>';
        if (on) {
            h += sh(it.cat, 'fill="url(#' + a + 'g)" stroke="' + t[2] + '" stroke-width="1.5"')
                + '<g transform="translate(50 50) scale(.76) translate(-50 -50)">' + sh(it.cat, 'fill="rgba(0,0,0,.16)" stroke="rgba(255,255,255,.6)" stroke-width="1.6"') + '</g>'
                + '<g clip-path="url(#' + a + 'c)"><g transform="rotate(22 50 50)"><rect x="-40" y="-10" width="14" height="120" fill="#fff" opacity=".5"><animate attributeName="x" values="-40;130" dur="3.8s" begin="-' + (Math.random() * 3).toFixed(1) + 's" repeatCount="indefinite"/></rect></g></g>';
        } else {
            h += '<circle cx="50" cy="50" r="47" fill="none" stroke="#e2e6f3" stroke-width="4"/>'
                + (pct > 0 ? '<circle cx="50" cy="50" r="47" fill="none" stroke="' + t[1] + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (pct * 2.953).toFixed(1) + ' 400" transform="rotate(-90 50 50)"/>' : '')
                + '<g transform="translate(50 50) scale(.8) translate(-50 -50)">' + sh(it.cat, 'fill="#eef0f8" stroke="#d5dae8" stroke-width="1.5"') + '</g>';
        }
        var ink = on ? '#fff' : '#a3acc4';
        h += it.cat === 'streak'
            ? '<text x="50" y="57" text-anchor="middle" font-size="30" font-weight="900" fill="' + ink + '" font-family="inherit">' + it.target + '</text><text x="50" y="71" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="1.5" fill="' + ink + '" font-family="inherit">SIKU</text>'
            : '<g transform="translate(30 30) scale(1.67)" fill="none" stroke="' + ink + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (GLYPH[it.glyph] || GLYPH.star) + '</g>';
        if (!on) h += '<g transform="translate(74 74)"><circle r="13" fill="#64748b" stroke="#fff" stroke-width="2"/><rect x="-5" y="-1" width="10" height="8" rx="1.6" fill="#fff"/><path d="M-3.2-1v-2.4a3.2 3.2 0 0 1 6.4 0V-1" stroke="#fff" stroke-width="1.8" fill="none"/></g>';
        return '<div class="sk-bd ' + (on ? 'on' : 'off') + '" style="--c:' + t[1] + ';width:' + size + 'px;height:' + size + 'px">' + h + '</svg></div>';
    }
    function tierOf(days) { return days >= 100 ? 'legend' : (days >= 30 ? 'diamond' : (days >= 14 ? 'gold' : (days >= 7 ? 'silver' : 'bronze'))); }
    function allItems() {
        var out = [];
        if (S && S.enabled) S.badges.forEach(function (b) {
            out.push({ id: 's' + b.days, cat: 'streak', tier: tierOf(b.days), glyph: 'flame', name: b.name, desc: 'Ingia kwa siku ' + b.days + ' mfululizo.', metric: 'streak', target: b.days,
                value: Math.min(S.count, b.days), earned: b.earned, pct: b.earned ? 100 : Math.min(100, Math.round(S.count * 100 / b.days)), reward: b.reward });
        });
        if (A && A.enabled) A.items.forEach(function (x) { out.push(x); });
        return out;
    }
    function progText(it) {
        var u = { spent: '', buys: ' ununuzi', docs: ' hati', types: ' huduma', age: ' siku', streak: ' siku' }[it.metric] || '';
        return it.metric === 'spent' ? 'Tsh ' + fmtN(it.value) + ' / ' + fmtN(it.target) : it.value + ' / ' + it.target + u;
    }
    function leftText(it) {
        var n = it.target - it.value;
        return it.metric === 'spent' ? 'Tsh ' + fmtN(n) : n + ({ buys: ' ununuzi', docs: ' hati', types: ' huduma', age: ' siku', streak: ' siku' }[it.metric] || '');
    }
    function achCell(it) {
        return '<button type="button" class="sk-ac ' + (it.earned ? 'on' : 'off') + '" onclick="kpSk.detail(\'' + it.id + '\')">' + badgeSvg(it, 76) + '<b>' + esc(it.name) + '</b>'
            + (it.earned ? '<em class="tn ' + it.tier + '">' + TNAME[it.tier] + '</em>' : '<em class="pg">' + progText(it) + '</em>') + '</button>';
    }
    function headline(d) {
        if (d.repaired) return 'Streak imerudishwa!';
        if (d.newBadge) return 'Hongera! Umepata badge mpya';
        if (d.broke) return d.repair ? 'Streak yako imekatika' : 'Anza upya leo, bado unaweza!';
        if (d.frozen) return 'Ngao imekuokoa!';
        if (d.count === 1) return 'Safari yako imeanza!';
        if (d.next && d.next.left === 1) return 'Umebakiza siku moja tu!';
        return 'Unaendelea vizuri!';
    }
    function subline(d) {
        if (d.repaired) return 'Siku ' + d.count + ' zimerudi. Sasa usikose tena!';
        if (d.newBadge) return 'Umefikisha siku ' + d.newBadge.days + ' mfululizo: <b>' + esc(d.newBadge.name) + '</b>.';
        if (d.broke) return 'Streak ya siku ' + d.broke + ' ilikatika. ' + (d.repair ? 'Bado unaweza kuirudisha leo.' : 'Rekodi yako bora ni siku ' + d.best + ', jaribu kuivunja.');
        if (d.frozen) return 'Ulikosa siku ' + d.frozen + ', ngao ilitumika na streak yako iko salama.';
        if (d.count === 1) return 'Ingia kila siku, kusanya badge na ujenge mnyororo wako.';
        return 'Rudi kesho usivunje mnyororo wako.';
    }

    /* ---------- Madirisha ---------- */
    function toast(t) {
        var e = document.createElement('div'); e.className = 'sk-toast'; e.textContent = t; document.body.appendChild(e);
        setTimeout(function () { e.classList.add('in'); }, 10); setTimeout(function () { e.classList.remove('in'); setTimeout(function () { e.remove(); }, 300); }, 2200);
    }
    function onKey(e) { if (e.key === 'Escape') closePop(); }
    function enqueue(fn, delay) { Q.push(fn); if (!qrun) { qrun = true; setTimeout(pump, delay || 1500); } }
    function pump() { var fn = Q.shift(); if (!fn) { qrun = false; return; } fn(); }
    function closePop(silent) {
        var o = $('skOv'); if (!o) { if (!silent && qrun) setTimeout(pump, 200); return; }
        o.classList.remove('in'); document.body.classList.remove('sk-open');
        setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 260);
        document.removeEventListener('keydown', onKey);
        if (silent !== true && qrun) setTimeout(pump, 380);
    }
    function confetti(box) {
        var cols = ['#fbbf24', '#f97316', '#ef4444', '#a855f7', '#3b82f6', '#10b981'], h = '';
        for (var i = 0; i < 30; i++) h += '<s style="left:' + Math.round(Math.random() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .6).toFixed(2) + 's;animation-duration:' + (1.8 + Math.random() * 1.4).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"></s>';
        box.innerHTML = h;
    }
    function open(inner, label, cls) {
        closePop(true);
        var o = document.createElement('div'); o.id = 'skOv'; o.className = 'sk-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', label);
        o.innerHTML = '<div class="sk-conf" id="skConf"></div><div class="sk-card ' + (cls || '') + '"><button type="button" class="sk-x" aria-label="Funga">&times;</button>' + inner + '</div>';
        document.body.appendChild(o); document.body.classList.add('sk-open');
        o.querySelector('.sk-x').onclick = function () { closePop(); };
        document.addEventListener('keydown', onKey);
        requestAnimationFrame(function () { o.classList.add('in'); });
        return o;
    }
    function notes(d) {
        var h = '';
        if (d.frozen) h += '<div class="sk-note ice">' + shield(20) + '<span><b>Ngao ' + d.frozen + ' imetumika.</b> Streak yako ililindwa ulipokosa siku.</span></div>';
        if (d.reward && (d.reward.coins || d.reward.freeze)) {
            h += '<div class="sk-rw">' + (d.reward.coins ? '<span class="sk-chip coin"><i>K</i>+' + d.reward.coins + ' Karata</span>' : '') + (d.reward.freeze ? '<span class="sk-chip ice">' + shield(14) + '+' + d.reward.freeze + ' Ngao</span>' : '') + '</div>';
        }
        if (d.repair && !d.repaired) {
            h += '<div class="sk-rep"><b>Rudisha streak ya siku ' + d.repair.lost + '</b><p>Lipa Karata ' + d.repair.cost + ' uendelee ulipoishia, kabla siku haijaisha.</p>'
                + '<button type="button" class="sk-rb" id="skRb">Rudisha streak (Karata ' + d.repair.cost + ')</button><small id="skRm"></small></div>';
        }
        return h;
    }
    function showPop(d) {
        var nb = d.newBadge ? '<div class="sk-nb">' + medal({ days: d.newBadge.days, name: d.newBadge.name, earned: true, reward: null }, true) + '</div>' : '';
        var o = open('<div class="sk-fl">' + flame('sk-bigf', d.count) + '<div class="sk-glow"></div></div>'
            + '<div class="sk-num"><b id="skN">' + Math.max(0, d.count - 1) + '</b><span>siku mfululizo</span></div>'
            + '<h2>' + headline(d) + '</h2><p class="sk-sub">' + subline(d) + '</p>' + nb + notes(d) + week(d, false) + nextBar(d)
            + '<button type="button" class="sk-go">' + (d.newBadge ? 'Sawa, nimeipenda!' : 'Endelea') + '</button>'
            + '<small class="sk-foot">Rekodi yako bora: siku ' + d.best + (d.freezes ? ' · Ngao ' + d.freezes : '') + '</small>', 'Streak yako', d.count >= 30 ? (d.count >= 100 ? 'tv' : 'tb') : '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
        var rb = $('skRb'); if (rb) rb.onclick = repair;
        var n = $('skN'), to = d.count;
        setTimeout(function () { if (n) { n.textContent = to; n.classList.add('pop'); } }, 650);
        if (d.newBadge) { confetti($('skConf')); if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} } }
        else if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
    }
    function repair() {
        var b = $('skRb'), m = $('skRm'); if (!b || b.disabled) return;
        b.disabled = true; b.textContent = 'Inarudisha...';
        api('/api/streak/repair', 'POST').then(function (j) {
            if (j && j.enabled) {
                S = j; if (typeof j.coins === 'number') setCoins(j.coins);
                renderCard(); closePop(true); setTimeout(function () { showPop(S); }, 320);
            } else {
                b.disabled = false; b.textContent = 'Rudisha streak (Karata ' + (S && S.repair ? S.repair.cost : '') + ')';
                if (m) m.textContent = (j && j.error) || 'Imeshindwa. Jaribu tena.';
            }
        }).catch(function () { b.disabled = false; b.textContent = 'Jaribu tena'; if (m) m.textContent = 'Hakuna mtandao.'; });
    }
    function detail(id) {
        var it = allItems().filter(function (x) { return x.id === id; })[0]; if (!it) return;
        var rw = it.reward ? rewardText(it.reward) : '';
        var o = open('<div class="sk-dt">' + badgeSvg(it, 150) + '<em class="tn ' + it.tier + '">' + TNAME[it.tier] + '</em><h2>' + esc(it.name) + '</h2><p class="sk-sub">' + esc(it.desc) + '</p>'
            + (it.earned ? '<div class="sk-ok">' + check() + 'Umeipata!</div>' : '<div class="sk-bar"><i style="width:' + Math.max(4, it.pct || 0) + '%"></i></div><p class="sk-hint">' + progText(it) + ' · imebaki ' + leftText(it) + '</p>')
            + (rw ? '<p class="sk-hint"><span class="sk-gift">Zawadi: ' + rw + '</span></p>' : '')
            + '<button type="button" class="sk-go">Sawa</button></div>', it.name, '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
    }
    function showAchPop(ids) {
        var its = allItems().filter(function (x) { return ids.indexOf(x.id) > -1; }); if (!its.length) return pump();
        var shown = its.slice(0, 6), big = shown.length === 1;
        var o = open('<h2 class="sk-th">Umefungua badge mpya!</h2><p class="sk-sub">' + (big ? esc(its[0].name) : 'Umepata badge ' + its.length + (its.length > 6 ? ' (zinaonyeshwa 6)' : '')) + '</p>'
            + '<div class="sk-new">' + shown.map(function (it) { return '<div class="sk-nw">' + badgeSvg(it, big ? 140 : 84) + '<b>' + esc(it.name) + '</b></div>'; }).join('') + '</div>'
            + '<button type="button" class="sk-go">Safi!</button>', 'Badge mpya', '');
        o.querySelector('.sk-go').onclick = function () { closePop(); };
        confetti($('skConf')); if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} }
    }
    function top() {
        var o = open('<h2 class="sk-th">Wanaoongoza</h2><p class="sk-sub">Streak ndefu zaidi zinazoendelea sasa</p><ol class="sk-top" id="skTop"><li class="ld">Inapakia...</li></ol>', 'Wanaoongoza', 'sk-list');
        api('/api/streak/top').then(function (j) {
            var ul = $('skTop'); if (!ul) return;
            var rows = (j && j.top) || [];
            ul.innerHTML = rows.length ? rows.map(function (r) {
                return '<li class="' + (r.me ? 'me' : '') + '"><em class="r' + (r.rank <= 3 ? r.rank : '') + '">' + r.rank + '</em><b>' + esc(r.name) + (r.me ? ' (wewe)' : '') + '</b><span>' + flame('sk-mf', r.days) + r.days + '</span></li>';
            }).join('') : '<li class="ld">Bado hakuna wa kuonyesha. Kuwa wa kwanza!</li>';
        }).catch(function () { var ul = $('skTop'); if (ul) ul.innerHTML = '<li class="ld">Imeshindwa kupakia.</li>'; });
        return o;
    }
    function share() {
        if (!S) return;
        var t = 'Nina streak ya siku ' + S.count + ' kwenye KarataPro! Ingia kila siku ukusanye badge.', u = location.origin;
        if (navigator.share) { navigator.share({ title: 'KarataPro', text: t, url: u }).catch(function () {}); }
        else if (navigator.clipboard) { navigator.clipboard.writeText(t + ' ' + u).then(function () { toast('Imenakiliwa. Isambaze kwa marafiki!'); }, function () { toast(t); }); }
        else toast(t);
    }

    /* ---------- Kalenda ya mwezi ---------- */
    function calendar(d) {
        var t = new Date(d.today + 'T00:00:00Z'), y = t.getUTCFullYear(), m = t.getUTCMonth(), has = logMap(d);
        var first = new Date(Date.UTC(y, m, 1)), lead = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), h = '';
        DAYS.forEach(function (x) { h += '<span class="hd">' + x + '</span>'; });
        for (var i = 0; i < lead; i++) h += '<span></span>';
        for (var k = 1; k <= days; k++) {
            var date = y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + k).slice(-2), diff = Math.round((new Date(date + 'T00:00:00Z') - t) / 86400000), st = statusOf(d, date, diff, has);
            h += '<span class="c ' + st + '">' + (st === 'ice' ? shield(14) : k) + '</span>';
        }
        return '<div class="sk-cal"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="sk-cg">' + h + '</div><p class="sk-key"><i class="d"></i>Umeingia <i class="f"></i>Ngao <i class="t"></i>Leo</p></div>';
    }

    /* ---------- Kadi ya Profile ---------- */
    function renderCard() {
        var el = $('pfStreak'); if (!el) return;
        var hasS = !!(S && S.enabled), hasA = !!(A && A.enabled);
        if (!hasS && !hasA) { el.hidden = true; el.innerHTML = ''; return; }
        el.hidden = false;
        var items = allItems(), earnedAll = items.filter(function (x) { return x.earned; }).length, h = '<div class="sk-pc">';
        if (hasS) {
            var d = S;
            h += '<div class="sk-pc-h"><span class="sk-pc-ic">' + flame('sk-pf', d.count) + '</span><div><b>Siku ' + d.count + ' mfululizo</b><small>Rekodi yako bora: siku ' + d.best + '</small></div><em class="ck" title="Leo umeingia">' + check() + '</em></div>'
                + week(d, true) + nextBar(d)
                + '<div class="sk-st"><div class="ice">' + shield(18) + '<b>' + d.freezes + '/' + d.maxFreezes + '</b><small>Ngao</small></div><div class="gold">' + trophy() + '<b>' + d.best + '</b><small>Rekodi</small></div><div class="vio">' + ico('<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>', 18) + '<b>' + earnedAll + '/' + items.length + '</b><small>Badge</small></div></div>'
                + '<p class="sk-fz">' + shield(14) + (d.freezes ? 'Ngao inakulinda ukikosa siku moja.' : 'Huna ngao. Pata moja kwa kufikisha siku 3.') + '</p>'
                + (d.repair ? '<div class="sk-rep"><b>Streak ya siku ' + d.repair.lost + ' ilikatika leo</b><p>Irudishe kwa Karata ' + d.repair.cost + ' kabla siku haijaisha.</p><button type="button" class="sk-rb" onclick="kpSk.repairCard(this)">Rudisha streak (Karata ' + d.repair.cost + ')</button><small></small></div>' : '');
        }
        h += '<div class="sk-sec"><h3>Mafanikio</h3><span>' + earnedAll + '/' + items.length + '</span></div>';
        if (hasA) {
            var m = A.metrics;
            h += '<div class="sk-money"><div><b>Tsh ' + fmtN(m.spent) + '</b><small>Umetumia jumla</small></div><div><b>' + m.docs + '</b><small>Hati</small></div><div><b>' + m.age + '</b><small>Siku nasi</small></div></div>';
        }
        var tabs = CATS.filter(function (c) { return items.some(function (x) { return x.cat === c[0]; }); });
        if (!tabs.some(function (c) { return c[0] === ACT; }) && tabs.length) ACT = tabs[0][0];
        h += '<div class="sk-tabs">' + tabs.map(function (c) {
            var all = items.filter(function (x) { return x.cat === c[0]; }), n = all.filter(function (x) { return x.earned; }).length;
            return '<button type="button" class="' + (c[0] === ACT ? 'on' : '') + '" onclick="kpSk.tab(\'' + c[0] + '\')">' + c[1] + '<i>' + n + '/' + all.length + '</i></button>';
        }).join('') + '</div>'
            + '<div class="sk-grid">' + items.filter(function (x) { return x.cat === ACT; }).map(achCell).join('') + '</div>';
        h += '<div class="sk-act">' + (hasS ? '<button type="button" onclick="kpSk.cal()">' + cal() + 'Kalenda</button><button type="button" onclick="kpSk.share()">' + shareI() + 'Shiriki</button><button type="button" onclick="kpSk.top()">' + trophy() + 'Wanaoongoza</button>' : '') + '</div>'
            + (hasS && calOpen ? calendar(S) : '') + (hasS ? '<p class="sk-tip">Ingia kila siku usivunje mnyororo. Ukikosa siku moja bila ngao, unaanza upya.</p>' : '') + '</div>';
        el.innerHTML = h; watch();
    }
    window.kpSk = {
        cal: function () { calOpen = !calOpen; renderCard(); },
        tab: function (c) { ACT = c; renderCard(); },
        detail: detail, share: share, top: top,
        repairCard: function (btn) {
            var m = btn.parentNode.querySelector('small'); btn.disabled = true; btn.textContent = 'Inarudisha...';
            api('/api/streak/repair', 'POST').then(function (j) {
                if (j && j.enabled) { S = j; if (typeof j.coins === 'number') setCoins(j.coins); renderCard(); showPop(S); }
                else { btn.disabled = false; btn.textContent = 'Rudisha streak (Karata ' + (S && S.repair ? S.repair.cost : '') + ')'; if (m) m.textContent = (j && j.error) || 'Imeshindwa.'; }
            }).catch(function () { btn.disabled = false; btn.textContent = 'Jaribu tena'; });
        }
    };

    /* ---------- Mtiririko ---------- */
    function run() {
        var u = me(); if (!u) return;
        busy = true; var id = u.id;
        api('/api/streak/checkin', 'POST').then(function (d) {
            busy = false; doneFor = id; S = d && d.enabled ? d : null;
            if (S && typeof S.coins === 'number') setCoins(S.coins);
            renderCard();
            if (S) {
                var key = 'kp_sk_' + id, seen = ''; try { seen = localStorage.getItem(key) || ''; } catch (e) {}
                if (S.new || seen !== S.today) {
                    try { localStorage.setItem(key, S.today); } catch (e) {}
                    enqueue(function () { showPop(S); }, 1500);
                }
            }
            fetchAch();
        }).catch(function () { busy = false; doneFor = null; });
    }
    function fetchAch() {
        return api('/api/achievements').then(function (j) {
            lastAch = Date.now();
            if (!j || !j.enabled) return;
            A = j; renderCard();
            if (j.new && j.new.length) enqueue(function () { showAchPop(j.new); }, 900);
        }).catch(function () {});
    }
    function watch() {
        var el = $('pfStreak');
        if (!el || el._w || !('IntersectionObserver' in window)) return;
        el._w = 1;
        io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting && authed() && doneFor !== null && Date.now() - lastAch > 30000) fetchAch(); });
        });
        io.observe(el);
    }
    function tick() {
        if (!authed()) { if (doneFor !== null) { doneFor = null; S = null; A = null; renderCard(); } return; }
        if (busy) return;
        if (doneFor !== me().id) run();
    }
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden && S && S.today !== eatToday()) doneFor = null;   // siku mpya wakati app ilikuwa wazi
    });
    setInterval(tick, 3000); setTimeout(tick, 800);
    window.kpStreakRender = renderCard;
})();
