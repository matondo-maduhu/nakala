/* Mandhari za matukio: Christmas, Mwaka Mpya, Boxing Day, Eid, Pasaka, sikukuu za taifa na matukio ya admin.
   Tukio linalowaka linatoka server (/api/events). Mapambo ni ya kuonekana tu: zawadi inaamuliwa na server.
   Hakiki bila kuwasha tukio: fungua /?ev=newyear (au eid, easter, nanenane...), na /?ev=off kuondoa. */
(function () {
    'use strict';

    var TZ = ['#1eb53a', '#fcd116', '#111827', '#00a3dd'];
    var T = {
        christmas: { a: '#b91c1c', b: '#15803d', c: '#fbbf24', emoji: '🎄', greet: 'Krismasi Njema! 🎄',
            layers: [{ k: 'snow', n: 48 }, { k: 'twinkle', n: 14, items: ['✨'], size: [10, 16] }, { k: 'fall', n: 6, items: ['⭐', '🎁'], size: [13, 19], speed: [.3, .65] }],
            top: { type: 'bulbs', colors: ['#ef4444', '#22c55e', '#fbbf24', '#3b82f6'] }, corners: ['🎄', '🎁'] },
        newyear: { a: '#7c3aed', b: '#f59e0b', c: '#ec4899', emoji: '🎆', greet: 'Heri ya Mwaka Mpya! 🎆',
            layers: [{ k: 'firework', palette: ['#fbbf24', '#f472b6', '#60a5fa', '#34d399', '#f87171', '#fff'] }, { k: 'confetti', n: 22, palette: ['#fbbf24', '#f472b6', '#60a5fa', '#a78bfa', '#34d399'] }],
            top: { type: 'emoji', items: ['🎆', '✨', '🥂', '🎉'] }, corners: ['🎆', '🥂'] },
        boxing: { a: '#dc2626', b: '#0ea5e9', c: '#f59e0b', emoji: '🎁', greet: 'Boxing Day njema! 🎁',
            layers: [{ k: 'confetti', n: 28, palette: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'] }, { k: 'fall', n: 7, items: ['🎁', '🎀'], size: [15, 22], speed: [.35, .8] }],
            top: { type: 'emoji', items: ['🎁', '🎀', '🎁', '🎊'] }, corners: ['🎁', '🎀'] },
        eid: { a: '#0f766e', b: '#fbbf24', c: '#6366f1', emoji: '🌙', greet: 'Eid Mubarak! 🌙',
            layers: [{ k: 'twinkle', n: 20, items: ['✦', '✧'], size: [9, 15], color: '#fde68a' }, { k: 'rise', n: 4, items: ['🏮'], size: [22, 30], speed: [.25, .45] }],
            top: { type: 'emoji', items: ['🌙', '⭐', '🏮', '⭐'] }, corners: ['🌙', '🕌'] },
        easter: { a: '#db2777', b: '#16a34a', c: '#f59e0b', emoji: '🐣', greet: 'Heri ya Pasaka! 🐣',
            layers: [{ k: 'fall', n: 10, items: ['🌸', '🌼', '🌷'], size: [14, 22], speed: [.3, .7] }, { k: 'fall', n: 4, items: ['🥚', '🐣'], size: [16, 22], speed: [.3, .55] }, { k: 'fly', n: 4, items: ['🦋', '🐝'], size: [18, 26] }],
            top: { type: 'emoji', items: ['🌷', '🥚', '🌼', '🐣'] }, corners: ['🐰', '🌷'] },
        sabasaba: { a: '#15803d', b: '#ca8a04', c: '#0284c7', emoji: '🇹🇿', greet: 'Heri ya Sabasaba! 🇹🇿',
            layers: [{ k: 'confetti', n: 26, palette: TZ }, { k: 'fall', n: 5, items: ['⭐', '🥁'], size: [14, 20], speed: [.3, .6] }],
            top: { type: 'bunting', colors: TZ }, corners: ['🥁', '⭐'] },
        nanenane: { a: '#65a30d', b: '#ca8a04', c: '#16a34a', emoji: '🌾', greet: 'Heri ya Nane Nane! 🌾',
            layers: [{ k: 'fall', n: 10, items: ['🌾', '🍃', '🌻'], size: [14, 22], speed: [.3, .65] }, { k: 'fly', n: 5, items: ['🐝', '🦋'], size: [18, 26] }],
            top: { type: 'emoji', items: ['🌻', '🌾', '🌽', '🌻'] }, corners: ['🌻', '🌾'] },
        uhuru: { a: '#15803d', b: '#ca8a04', c: '#0284c7', emoji: '🇹🇿', greet: 'Heri ya Siku ya Uhuru! 🇹🇿',
            layers: [{ k: 'confetti', n: 28, palette: TZ }, { k: 'fall', n: 4, items: ['⭐'], size: [14, 20], speed: [.3, .6] }],
            top: { type: 'bunting', colors: TZ }, corners: ['🦒', '🌍'] },
        mapinduzi: { a: '#0d9488', b: '#16a34a', c: '#f59e0b', emoji: '🌴', greet: 'Heri ya Mapinduzi! 🌴',
            layers: [{ k: 'fall', n: 9, items: ['🌺', '🌴', '🌸'], size: [14, 22], speed: [.3, .65] }, { k: 'fly', n: 4, items: ['🦋'], size: [18, 26] }],
            top: { type: 'emoji', items: ['🌴', '🌺', '🌴', '🌸'] }, corners: ['🌴', '🌺'] },
        muungano: { a: '#15803d', b: '#0284c7', c: '#ca8a04', emoji: '🤝', greet: 'Heri ya Siku ya Muungano! 🤝',
            layers: [{ k: 'confetti', n: 24, palette: TZ }, { k: 'rise', n: 3, items: ['🕊️'], size: [22, 30], speed: [.25, .45] }],
            top: { type: 'bunting', colors: TZ }, corners: ['🤝', '🕊️'] },
        wafanyakazi: { a: '#b91c1c', b: '#ca8a04', c: '#1d4ed8', emoji: '⚒️', greet: 'Heri ya Siku ya Wafanyakazi! ⚒️',
            layers: [{ k: 'confetti', n: 20, palette: ['#ef4444', '#fbbf24', '#1d4ed8'] }, { k: 'fall', n: 7, items: ['⚙️', '🔧', '⭐'], size: [14, 20], speed: [.3, .6] }],
            top: { type: 'bunting', colors: ['#ef4444', '#fbbf24', '#1d4ed8'] }, corners: ['⚒️', '🏗️'] },
        blackfriday: { a: '#111827', b: '#f59e0b', c: '#dc2626', emoji: '🛍️', greet: 'Black Friday! 🛍️',
            layers: [{ k: 'confetti', n: 24, palette: ['#111827', '#f59e0b', '#dc2626', '#fff'] }, { k: 'fall', n: 8, items: ['🏷️', '💥', '⭐'], size: [14, 20], speed: [.35, .75] }, { k: 'twinkle', n: 10, items: ['✦'], size: [9, 14], color: '#fbbf24' }],
            top: { type: 'bulbs', colors: ['#f59e0b', '#dc2626', '#fbbf24'] }, corners: ['🛍️', '🏷️'] }
    };
    var BADGE = { christmas: '🎄', newyear: '🥂', boxing: '🎀', eid: '⭐', easter: '🐰', sabasaba: '⭐', nanenane: '🐝', uhuru: '🦒', mapinduzi: '🌺', muungano: '🕊️', wafanyakazi: '⚙️', blackfriday: '🏷️' };
    function customTheme(ev) {
        var e = ev.emoji || '🎉';
        return { a: '#7c3aed', b: '#ec4899', c: '#f59e0b', emoji: e, greet: (ev.name || '') + ' ' + e,
            layers: [{ k: 'confetti', n: 24, palette: ['#7c3aed', '#ec4899', '#f59e0b', '#22c55e', '#3b82f6'] }, { k: 'fall', n: 7, items: [e], size: [15, 22], speed: [.3, .65] }],
            top: { type: 'emoji', items: [e, '✨', e, '✨'] }, corners: [e, '✨'] };
    }

    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var curPreview = null, data = null, skew = 0, lastUid = null, curKey = '', fx = null, lastFetch = 0;
    var els = {};
    function $(id) { return document.getElementById(id); }
    function uid() { try { return (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0; } catch (e) { return 0; } }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
    function ssSet(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }

    /* ---------- Hakiki (preview): /?ev=<mandhari> au /?ev=off ---------- */
    function previewKey() {
        var q = ''; try { q = new URLSearchParams(location.search).get('ev') || ''; } catch (e) {}
        if (q) ssSet('kp_ev_preview', q === 'off' ? null : q);
        var k = ssGet('kp_ev_preview') || '';
        return k && (T[k] || k === 'custom') ? k : '';
    }

    /* ---------- Chembe zinazoanguka / kuruka (canvas) ---------- */
    function Fx(th, dens) {
        var c = document.createElement('canvas'); c.id = 'evFx'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
        var ctx = c.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), raf = 0, last = 0, t = 0;
        var parts = [], sparks = [], nextBurst = 0, sprites = {}, dead = false;
        function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
        function sprite(ch, sz, color) {
            var key = ch + '|' + sz + '|' + (color || ''), s = sprites[key];
            if (s) return s;
            var px = Math.ceil(sz * 1.5 * dpr), cv = document.createElement('canvas'), x;
            cv.width = cv.height = px; x = cv.getContext('2d');
            x.font = Math.round(sz * dpr) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
            x.textAlign = 'center'; x.textBaseline = 'middle';
            if (color) x.fillStyle = color;
            x.fillText(ch, px / 2, px / 2);
            return (sprites[key] = { c: cv, w: sz * 1.5 });
        }
        function make(L, first) {
            var sz = L.size ? rnd(L.size[0], L.size[1]) : 12, sp = L.speed || [.4, .9], p = { k: L.k, sz: sz, ph: rnd(0, 6.28), L: L };
            if (L.k === 'fall' || L.k === 'confetti') {
                p.x = rnd(0, W); p.y = first ? rnd(-20, H) : rnd(-60, -10); p.vy = rnd(sp[0], sp[1]) * (L.k === 'confetti' ? 1.5 : 1);
                p.sw = rnd(10, 34); p.sf = rnd(.6, 1.6); p.rot = rnd(0, 6.28); p.vr = rnd(-.04, .04); p.vx = rnd(-.15, .15);
                if (L.k === 'confetti') { p.col = pick(L.palette); p.w = rnd(5, 9); p.h = rnd(8, 14); p.vr = rnd(.05, .12); }
                else p.ch = pick(L.items);
            } else if (L.k === 'rise') {
                p.x = rnd(.05 * W, .95 * W); p.y = first ? rnd(0, H) : H + rnd(20, 120); p.vy = -rnd(sp[0], sp[1]); p.sw = rnd(8, 20); p.sf = rnd(.5, 1.1); p.ch = pick(L.items);
            } else if (L.k === 'fly') {
                p.dir = Math.random() < .5 ? 1 : -1; p.x = first ? rnd(0, W) : (p.dir > 0 ? -40 : W + 40); p.by = rnd(.12 * H, .78 * H); p.vx = rnd(.5, 1.1) * p.dir; p.amp = rnd(14, 34); p.sf = rnd(.7, 1.4); p.ch = pick(L.items);
            } else if (L.k === 'twinkle') {
                p.x = rnd(0, W); p.y = rnd(0, H); p.sf = rnd(.8, 2.2); p.ch = pick(L.items);
            } else if (L.k === 'snow') {
                p.x = rnd(0, W); p.y = first ? rnd(0, H) : -6; p.r = rnd(1, 3.4); p.vy = rnd(.35, 1.1); p.ph = rnd(0, 6.28); p.sf = rnd(.5, 1.4);
            }
            return p;
        }
        function build() {
            parts = []; var sc = (W < 500 ? .6 : 1) * (dens || 1);
            th.layers.forEach(function (L) { if (L.k === 'firework') return; var n = Math.max(2, Math.round((L.n || 8) * sc)); for (var i = 0; i < n; i++) parts.push(make(L, true)); });
        }
        function burst(L) {
            var cx = rnd(.15 * W, .85 * W), cy = rnd(.1 * H, .5 * H), col = pick(L.palette), n = W < 500 ? 22 : 32;
            for (var i = 0; i < n; i++) { var a = i / n * 6.283 + rnd(-.1, .1), v = rnd(1.2, 3.1); sparks.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(55, 90), col: col }); }
        }
        function step(dt) {
            var i, p;
            for (i = 0; i < parts.length; i++) {
                p = parts[i];
                    if (p.k === 'snow') {
                    p.y += p.vy * dt; p.x += Math.sin(t * p.sf * 3 + p.ph) * .5 * dt; if (p.y > H + 6) parts[i] = make(p.L, false);
                } else if (p.k === 'fall' || p.k === 'confetti') {
                    p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * p.sf + p.ph) * .35) * dt; p.rot += p.vr * dt;
                    if (p.y > H + 30) parts[i] = make(p.L, false);
                } else if (p.k === 'rise') {
                    p.y += p.vy * dt; if (p.y < -50) parts[i] = make(p.L, false);
                } else if (p.k === 'fly') {
                    p.x += p.vx * dt; if ((p.dir > 0 && p.x > W + 50) || (p.dir < 0 && p.x < -50)) parts[i] = make(p.L, false);
                }
            }
            for (i = sparks.length - 1; i >= 0; i--) {
                p = sparks[i]; p.px = p.x; p.py = p.y; p.vy += .035 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt;
                if (p.life > p.max) sparks.splice(i, 1);
            }
        }
        function draw() {
            var i, p, s, a;
            ctx.clearRect(0, 0, W, H);
            for (i = 0; i < parts.length; i++) {
                p = parts[i];
                if (p.k === 'snow') {
                    ctx.globalAlpha = .95; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(96,130,220,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.stroke();
                } else if (p.k === 'confetti') {
                    ctx.save(); ctx.translate(p.x + Math.sin(t * p.sf + p.ph) * p.sw, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.7)); ctx.fillStyle = p.col; ctx.globalAlpha = .9; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
                } else if (p.k === 'twinkle') {
                    a = .2 + .8 * Math.abs(Math.sin(t * p.sf + p.ph)); s = sprite(p.ch, p.sz, p.L.color);
                    ctx.globalAlpha = a; ctx.drawImage(s.c, p.x - s.w / 2, p.y - s.w / 2, s.w, s.w);
                } else if (p.k === 'fly') {
                    s = sprite(p.ch, p.sz); var y = p.by + Math.sin(t * p.sf + p.ph) * p.amp, fl = .55 + .45 * Math.abs(Math.sin(t * 9 + p.ph));
                    ctx.save(); ctx.globalAlpha = .95; ctx.translate(p.x, y); ctx.scale(p.dir * fl, 1); ctx.rotate(Math.sin(t * p.sf + p.ph) * .25); ctx.drawImage(s.c, -s.w / 2, -s.w / 2, s.w, s.w); ctx.restore();
                } else {
                    s = sprite(p.ch, p.sz);
                    ctx.save(); ctx.globalAlpha = .92; ctx.translate(p.x + Math.sin(t * p.sf + p.ph) * p.sw, p.y); if (p.k === 'fall') ctx.rotate(Math.sin(t * p.sf + p.ph) * .5 + p.rot * .15); ctx.drawImage(s.c, -s.w / 2, -s.w / 2, s.w, s.w); ctx.restore();
                }
            }
            ctx.globalAlpha = 1;
            for (i = 0; i < sparks.length; i++) {
                p = sparks[i]; a = 1 - p.life / p.max;
                ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
        function tick(now) {
            raf = 0; if (dead) return;
            if (document.hidden) { last = 0; return; }
            var dt = last ? Math.min(2.2, (now - last) / 16.7) : 1; last = now; t += dt / 60;
            var fw = th.layers.filter(function (L) { return L.k === 'firework'; })[0];
            if (fw && now > nextBurst) { burst(fw); nextBurst = now + rnd(900, 1900); }
            step(dt); draw(); raf = requestAnimationFrame(tick);
        }
        function kick() { if (!raf && !dead) raf = requestAnimationFrame(tick); }
        function onVis() { if (!document.hidden) { last = 0; kick(); } }
        function onResize() { size(); build(); }
        size(); build(); kick();
        addEventListener('resize', onResize); document.addEventListener('visibilitychange', onVis);
        return {
            stop: function () {
                dead = true; if (raf) cancelAnimationFrame(raf);
                removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVis);
                if (c.parentNode) c.parentNode.removeChild(c);
            }
        };
    }

    /* ---------- Garland juu, mapambo ya pembeni, na alama kwenye logo ---------- */
    function swag(th) {
        var W = Math.max(280, innerWidth), n = Math.max(5, Math.min(22, Math.round(W / 70))), seg = W / n, sag = 9, i, j, x0, t, x, y, h = '', ov = '';
        var path = '', top = th.top || {}, pal = top.colors || [th.a, th.b, th.c];
        for (i = 0; i < n; i++) {
            x0 = i * seg; path += 'M' + x0.toFixed(1) + ' 1Q' + (x0 + seg / 2).toFixed(1) + ' ' + (1 + sag * 2) + ' ' + (x0 + seg).toFixed(1) + ' 1';
            if (top.type === 'bunting') {
                for (j = 1; j <= 4; j++) {
                    t = j / 5; x = x0 + seg * t; y = (1 - t) * (1 - t) + 2 * (1 - t) * t * (1 + sag * 2) + t * t;
                    h += '<polygon points="' + (x - 6).toFixed(1) + ',' + y.toFixed(1) + ' ' + (x + 6).toFixed(1) + ',' + y.toFixed(1) + ' ' + x.toFixed(1) + ',' + (y + 13).toFixed(1) + '" fill="' + pal[(i * 4 + j) % pal.length] + '" opacity=".95"/>';
                }
            } else if (top.type === 'bulbs') {
                [.25, .5, .75].forEach(function (tt, k) {
                    var bx = x0 + seg * tt, by = (1 - tt) * (1 - tt) + 2 * (1 - tt) * tt * (1 + sag * 2) + tt * tt, col = pal[(i * 3 + k) % pal.length];
                    ov += '<i class="ev-bulb" style="left:' + (bx - 4.5).toFixed(1) + 'px;top:' + (by + 1).toFixed(1) + 'px;--c:' + col + ';animation-delay:' + (((i * 3 + k) % 7) * .27).toFixed(2) + 's"></i>';
                });
            } else {
                ov += '<b class="ev-em" style="left:' + (x0 + seg / 2 - 10).toFixed(1) + 'px;top:' + (1 + sag) + 'px;animation-delay:' + ((i % 5) * .4).toFixed(1) + 's">' + esc(top.items[i % top.items.length]) + '</b>';
            }
        }
        return '<div class="ev-sw" style="width:' + W + 'px"><svg width="' + W + '" height="34" viewBox="0 0 ' + W + ' 34" aria-hidden="true"><path d="' + path + '" fill="none" stroke="' + (top.type === 'bulbs' ? '#475569' : 'rgba(71,85,105,.55)') + '" stroke-width="1.3"/>' + h + '</svg>' + ov + '</div>';
    }
    function placeLogo() {
        var lg = $('evLogo'), logo = document.querySelector('.oe-logo');
        if (!lg) return;
        var r = logo && logo.getBoundingClientRect();
        if (!r || !r.width || !r.height || r.bottom < 0) { lg.style.display = 'none'; return; }
        lg.style.display = ''; lg.style.left = (r.right - 12) + 'px'; lg.style.top = (r.top - 9) + 'px';
    }
    var onResizeT = 0;
    function onResize() { clearTimeout(onResizeT); onResizeT = setTimeout(function () { if (els.top) els.top.innerHTML = swag(els.th); placeLogo(); }, 220); }
    var logoTimer = 0;

    function addPins(emoji) {
        Array.prototype.forEach.call(document.querySelectorAll('.kp-c'), function (b) {
            if (b.querySelector('.ev-pin')) return;
            var i = document.createElement('i'); i.className = 'ev-pin'; i.setAttribute('aria-hidden', 'true'); i.textContent = emoji; b.appendChild(i);
        });
    }
    function clearPins() { Array.prototype.forEach.call(document.querySelectorAll('.ev-pin'), function (n) { n.parentNode.removeChild(n); }); }

    function brand(on, text) {
        var s = document.querySelector('.oe-brand-s'); if (!s) return;
        if (on && text) { if (!s.dataset.evo) s.dataset.evo = s.textContent; s.textContent = text; }
        else if (s.dataset.evo) { s.textContent = s.dataset.evo; delete s.dataset.evo; }
    }

    function clear() {
        if (fx) { fx.stop(); fx = null; }
        ['evTop', 'evSide', 'evLogo', 'evPrev'].forEach(function (id) { var n = $(id); if (n && n.parentNode) n.parentNode.removeChild(n); });
        clearPins(); brand(false);
        var cl = document.body.classList; Array.prototype.slice.call(cl).forEach(function (c) { if (c.indexOf('ev-') === 0) cl.remove(c); });
        document.body.style.removeProperty('--ev-a'); document.body.style.removeProperty('--ev-b'); document.body.style.removeProperty('--ev-emoji');
        removeEventListener('resize', onResize); clearInterval(logoTimer); els = {}; curKey = '';
        delete document.body.dataset.evprev;
    }

    function apply(ev, previewing, teaser) {
        var key = ev ? (ev.id + '|' + ev.theme + '|' + ev.emoji + '|' + (previewing ? 'p' : '') + (teaser ? 't' : '') + JSON.stringify(ev.fx || {}) + (ev.musicUrl || '') + (ev.playlist || []).join('|') + (ev.shuffle ? 's' : '') + (ev.volume != null ? 'v' : '') + (ev.decor || []).join('')) : '';
        if (key === curKey) return;
        clear();
        if (!ev) { if (window.KP_MUSIC) KP_MUSIC.set(null); return; }
        var th = T[ev.theme] || customTheme(ev);
        if (!T[ev.theme]) th = customTheme(ev);
        var dc = (ev.decor && ev.decor.length) ? ev.decor : null;
        if (dc) {          // emoji alizochaguliwa na admin zinachukua nafasi ya zile za kawaida
            var t2 = {}, k2, hasFall = false; for (k2 in th) t2[k2] = th[k2];
            t2.layers = th.layers.map(function (L) {
                if (L.k === 'fall' || L.k === 'rise' || L.k === 'fly') { hasFall = hasFall || L.k === 'fall'; var c = {}; for (var q in L) c[q] = L[q]; c.items = dc; return c; }
                return L;
            });
            if (!hasFall) t2.layers.push({ k: 'fall', n: 10, items: dc, size: [15, 22], speed: [.3, .65] });
            t2.emoji = dc[0]; t2.corners = [dc[0], dc[1] || dc[0]]; t2.top = { type: 'emoji', items: dc.length > 1 ? dc : [dc[0], '✨'] };
            th = t2;
        }
        curKey = key; els.th = th;
        var body = document.body, F = ev.fx || {};
        body.classList.add('ev-on', 'ev-' + (T[ev.theme] ? ev.theme : 'custom'));
        if (teaser) body.classList.add('ev-teaser');
        body.style.setProperty('--ev-a', th.a); body.style.setProperty('--ev-b', th.b);
        body.style.setProperty('--ev-emoji', '"' + th.emoji.replace(/"/g, '') + '"');
        if (previewing) body.dataset.evprev = '1';
        if (window.KP_MUSIC) KP_MUSIC.set(ev);
        if (F.pins !== false) body.classList.add('ev-pins');
        if (F.top !== false) { var top = document.createElement('div'); top.id = 'evTop'; top.setAttribute('aria-hidden', 'true'); top.innerHTML = swag(th); body.appendChild(top); els.top = top; }
        if (F.side !== false) { var side = document.createElement('div'); side.id = 'evSide'; side.setAttribute('aria-hidden', 'true');
        side.innerHTML = '<span class="l">' + esc(th.corners[0]) + '</span><span class="r">' + esc(th.corners[1]) + '</span>'; body.appendChild(side); }
        if (F.pins !== false) { var lg = document.createElement('span'); lg.id = 'evLogo'; lg.setAttribute('aria-hidden', 'true'); lg.textContent = dc ? dc[0] : (BADGE[ev.theme] || '✨'); body.appendChild(lg);
        addPins(th.emoji); placeLogo(); logoTimer = setInterval(function () { placeLogo(); addPins(th.emoji); }, 1500); }
        if (teaser) brand(true, (ev.name || '') + ' inakuja! ' + th.emoji); else if (th.greet) brand(true, th.greet);
        var th2 = { layers: th.layers.filter(function (L) { return L.k === 'firework' ? F.fire !== false : F.fall !== false; }) };
        for (var kk in th) if (kk !== 'layers') th2[kk] = th[kk];
        if (!reduce && th2.layers.length) fx = Fx(th2, teaser ? .6 : 1);
        addEventListener('resize', onResize);
        if (previewing) {
            var chip = document.createElement('button'); chip.id = 'evPrev'; chip.type = 'button';
            chip.textContent = 'Hakiki ya mandhari: ' + (ev.name || ev.theme) + ' · Toka ✕';
            chip.onclick = function () { ssSet('kp_ev_preview', null); try { var u = new URL(location.href); u.searchParams.delete('ev'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {} show(); };
            body.appendChild(chip);
        }
    }

    function show() {
        var pk = previewKey();
        curPreview = null;
        if (pk) {
            var th = T[pk], nowMs = Date.now() + skew, nm = ({ christmas: 'Christmas', newyear: 'Mwaka Mpya', boxing: 'Boxing Day', eid: 'Eid Mubarak', easter: 'Pasaka', sabasaba: 'Sabasaba', nanenane: 'Nane Nane', uhuru: 'Siku ya Uhuru', mapinduzi: 'Mapinduzi', muungano: 'Muungano', wafanyakazi: 'Siku ya Wafanyakazi', blackfriday: 'Black Friday' })[pk] || 'Tukio';
            curPreview = { id: 'preview', theme: pk, name: nm, emoji: th ? th.emoji : '🎉', message: 'Hii ni hakiki ya mandhari. Zawadi halisi inaamuliwa na server.', state: 'live', startMs: nowMs - 600000, endMs: nowMs + 3 * 3600000, gift: { type: 'discount', value: 20 }, audience: 'all', teaserDays: 0 };
            apply(curPreview, true);
            return;
        }
        if (data && data.active) apply(data.active, false, false);
        else if (data && data.teaser) apply(data.teaser, false, true);     // mapambo siku chache kabla ya tukio
        else apply(null, false, false);
    }

    function hdr() { var h = {}; try { h = authHeaders ? authHeaders() : {}; } catch (e) {} return h; }
    function refresh() {
        var t0 = Date.now();
        if (t0 - lastFetch < 30000) return Promise.resolve();
        lastFetch = t0;
        return fetch('/api/events', { cache: 'no-store', credentials: 'include', headers: hdr() })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) {
                if (!d) return;
                skew = d.now - (t0 + Date.now()) / 2; data = d; lastUid = uid();
                window.KP_EVENTS = d; show();
                try { document.dispatchEvent(new CustomEvent('kp:events', { detail: d })); } catch (e) {}
            }).catch(function () {});
    }

    window.KP_EV = { previewEv: function () { return curPreview; }, theme: function (id) { return T[id] || null; }, refresh: refresh, get: function () { return data; }, now: function () { return Date.now() + skew; }, themes: Object.keys(T) };
    var prevHook = window.onUserUiUpdated;
    window.onUserUiUpdated = function () { try { if (prevHook) prevHook.apply(this, arguments); } catch (e) {} if (uid() !== lastUid) { lastFetch = 0; refresh(); } };
    setInterval(function () { if (!document.hidden) { lastFetch = 0; refresh(); } }, 900000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    function boot() { show(); refresh(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
