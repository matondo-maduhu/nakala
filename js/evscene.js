/* Michoro ya SVG ya matukio (bango la Home). KP_SCENE.svg(theme) inarudisha picha moja iliyochorwa kwa kila tukio.
   Picha ni nyepesi (SVG), zinasogea kwa CSS, na zinakaa kwenye nusu ya kulia ili maandishi yasomeke upande wa kushoto. */
(function () {
    'use strict';
    function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
    function f(n) { return Math.round(n * 10) / 10; }
    function stars(n, seed, ymax, col) {
        var r = rng(seed), o = '';
        for (var i = 0; i < n; i++) o += '<circle class="sc-tw" cx="' + f(r() * 400) + '" cy="' + f(r() * ymax) + '" r="' + f(.5 + r() * 1.4) + '" fill="' + (col || '#fff') + '" style="animation-delay:' + f(r() * 3) + 's"/>';
        return o;
    }
    function gear(cx, cy, R, teeth, col, cls) {
        var pts = [], i, a, r1 = R, r0 = R * .78, step = Math.PI * 2 / (teeth * 2);
        for (i = 0; i < teeth * 2; i++) { a = i * step; var rr = i % 2 ? r0 : r1; pts.push(f(Math.cos(a - step / 2) * rr) + ',' + f(Math.sin(a - step / 2) * rr)); pts.push(f(Math.cos(a + step / 2) * rr) + ',' + f(Math.sin(a + step / 2) * rr)); }
        return '<g transform="translate(' + cx + ' ' + cy + ')"><g class="' + cls + '"><polygon points="' + pts.join(' ') + '" fill="' + col + '"/><circle r="' + f(R * .28) + '" fill="rgba(0,0,0,.35)"/></g></g>';
    }
    function palm(x, y, s, col) {
        var o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0 Q6 -40 -2 -78" stroke="' + col + '" stroke-width="6" fill="none" stroke-linecap="round"/><g transform="translate(-2 -78)"><g class="sc-sway">', a;
        for (a = -150; a <= 30; a += 36) o += '<path transform="rotate(' + a + ')" d="M0 0 Q22 -26 58 -6 Q26 -14 0 0Z" fill="' + col + '"/>';
        return o + '</g></g></g>';
    }
    function sunflower(x, y, s) {
        var o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-1.5" y="0" width="3" height="40" fill="#15803d"/><g class="sc-bob">', a;
        for (a = 0; a < 360; a += 30) o += '<ellipse transform="rotate(' + a + ')" cx="0" cy="-12" rx="4.5" ry="9" fill="#fbbf24"/>';
        return o + '<circle r="8" fill="#78350f"/></g></g>';
    }
    function egg(x, y, c1, c2, rot) {
        return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><ellipse rx="13" ry="17" fill="' + c1 + '"/><path d="M-12 -2 L-6 -7 L0 -2 L6 -7 L12 -2" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"/><path d="M-11 7 L-5 3 L0 7 L5 3 L11 7" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="2.4" stroke-linejoin="round"/></g>';
    }
    function pine(x, y, s, a, b) {
        return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-3" y="-4" width="6" height="12" fill="#5b3a1e"/><path d="M0 -62 L22 -28 L11 -28 L28 2 L-28 2 L-11 -28 L-22 -28Z" fill="' + a + '"/><path d="M0 -62 L9 -46 L-9 -46Z" fill="#fff" opacity=".9"/><circle cx="-10" cy="-14" r="2.6" fill="#fbbf24"/><circle cx="9" cy="-8" r="2.6" fill="#f87171"/><circle cx="2" cy="-30" r="2.4" fill="#60a5fa"/></g>';
    }
    function lantern(x, len, col, delay) {
        return '<g class="sc-sw" style="animation-delay:' + delay + 's;transform-origin:' + x + 'px 0"><line x1="' + x + '" y1="0" x2="' + x + '" y2="' + len + '" stroke="#e5e7eb" stroke-width="1"/><path d="M' + (x - 9) + ' ' + (len + 4) + ' h18 l-3 6 h-12z" fill="#f59e0b"/><ellipse cx="' + x + '" cy="' + (len + 20) + '" rx="11" ry="14" fill="' + col + '" opacity=".95"/><ellipse cx="' + x + '" cy="' + (len + 20) + '" rx="5" ry="10" fill="#fff7c2" opacity=".85"/><path d="M' + (x - 8) + ' ' + (len + 34) + ' h16 l-3 5 h-10z" fill="#f59e0b"/></g>';
    }
    function burst(x, y, col, delay, n, len) {
        var o = '<g transform="translate(' + x + ' ' + y + ')"><g class="sc-burst" style="animation-delay:' + delay + 's">', i;
        for (i = 0; i < n; i++) o += '<line x1="0" y1="' + -len * .35 + '" x2="0" y2="' + -len + '" transform="rotate(' + f(i * 360 / n) + ')" stroke="' + col + '" stroke-width="2.4" stroke-linecap="round"/>';
        for (i = 0; i < n; i++) o += '<circle cx="0" cy="' + f(-len * 1.12) + '" r="1.8" transform="rotate(' + f(i * 360 / n + 180 / n) + ')" fill="' + col + '"/>';
        return o + '</g></g>';
    }
    function tag(x, y, rot, col, txt) {
        return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><g class="sc-bob"><path d="M-30 0 L-18 -16 H30 V16 H-18Z" fill="' + col + '"/><circle cx="-18" cy="0" r="3.4" fill="rgba(0,0,0,.45)"/><text x="6" y="6" text-anchor="middle" font-size="17" font-weight="900" fill="#111827" font-family="system-ui,sans-serif">' + txt + '</text></g></g>';
    }
    function tzBase() { return '<rect width="400" height="240" fill="#00a3dd"/><polygon points="0,0 400,0 0,240" fill="#1eb53a"/><polygon points="0,240 400,0 400,58 66,240" fill="#fcd116"/><polygon points="0,240 400,12 400,46 78,240" fill="#111827" transform="translate(0 0)"/>'; }

    var S = {
        christmas: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1740"/><stop offset=".6" stop-color="#1e3a8a"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>' + stars(46, 7, 130);
            o += '<circle cx="318" cy="62" r="30" fill="#fef3c7"/><circle cx="328" cy="54" r="30" fill="#1e3a8a" opacity=".0"/><circle cx="318" cy="62" r="46" fill="#fde68a" opacity=".12"/>';
            o += '<path d="M0 190 Q80 160 170 186 T400 176 V240 H0Z" fill="#dbeafe"/><path d="M0 210 Q110 184 220 208 T400 200 V240 H0Z" fill="#fff"/>';
            o += pine(214, 196, 1.15, '#14532d') + pine(262, 204, .8, '#166534') + pine(340, 198, 1.3, '#14532d') + pine(386, 206, .75, '#166534');
            o += '<g class="sc-bob"><path d="M255 78 l4 -9 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4z" fill="#fde047"/></g>';
            return o;
        },
        newyear: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0a3c"/><stop offset=".7" stop-color="#4c1d95"/><stop offset="1" stop-color="#be185d"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>' + stars(34, 11, 120);
            o += burst(250, 78, '#fbbf24', 0, 14, 40) + burst(335, 60, '#f472b6', .9, 12, 32) + burst(185, 52, '#60a5fa', 1.7, 12, 28) + burst(300, 120, '#34d399', 2.4, 10, 24);
            var r = rng(5), x = 150, h, w;
            o += '<g fill="#12071f">';
            while (x < 410) { w = 18 + r() * 22; h = 40 + r() * 70; o += '<rect x="' + f(x) + '" y="' + f(240 - h) + '" width="' + f(w) + '" height="' + f(h) + '"/>'; x += w + 3; }
            o += '</g><g fill="#fde68a" opacity=".8">';
            r = rng(9); for (var i = 0; i < 40; i++) o += '<rect x="' + f(155 + r() * 245) + '" y="' + f(150 + r() * 80) + '" width="3" height="4"/>';
            return o + '</g>';
        },
        boxing: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f1d1d"/><stop offset=".6" stop-color="#dc2626"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            o += '<circle cx="300" cy="120" r="110" fill="#fff" opacity=".07"/><circle cx="300" cy="120" r="70" fill="#fff" opacity=".07"/>';
            o += '<g class="sc-bob"><rect x="232" y="132" width="70" height="70" rx="5" fill="#fbbf24"/><rect x="262" y="132" width="10" height="70" fill="#dc2626"/><rect x="232" y="158" width="70" height="10" fill="#dc2626"/></g>';
            o += '<g class="sc-bob" style="animation-delay:-1s"><rect x="305" y="90" width="64" height="64" rx="5" fill="#38bdf8"/><rect x="332" y="90" width="10" height="64" fill="#fff"/><rect x="305" y="114" width="64" height="10" fill="#fff"/><path d="M337 90 q-26 -26 -34 -4 q8 8 34 4z M337 90 q26 -26 34 -4 q-8 8 -34 4z" fill="#fff"/></g>';
            o += '<g class="sc-bob" style="animation-delay:-2s"><rect x="195" y="170" width="46" height="46" rx="4" fill="#a78bfa"/><rect x="214" y="170" width="8" height="46" fill="#fde047"/><rect x="195" y="188" width="46" height="8" fill="#fde047"/></g>';
            o += '<path d="M240 130 q-28 -30 -4 -42 q14 10 4 42z M240 130 q30 -26 12 -44 q-18 6 -12 44z" fill="#fde047" transform="translate(-4 4) scale(.8) translate(46 30)"/>';
            return o + stars(14, 3, 140, '#fde68a');
        },
        eid: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#042f2e"/><stop offset=".65" stop-color="#115e59"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>' + stars(44, 21, 150, '#fde68a');
            o += '<g class="sc-bob"><path d="M300 36 a40 40 0 1 0 28 70 a32 32 0 1 1 -28 -70z" fill="#fde68a"/><path d="M338 52 l3 8 l9 1 l-7 6 l2 9 l-7 -5 l-8 5 l3 -9 l-7 -6 l9 -1z" fill="#fde68a"/></g>';
            o += lantern(230, 8, '#f59e0b', 0) + lantern(268, 24, '#ef4444', .6) + lantern(372, 10, '#f59e0b', 1.1);
            o += '<g fill="#021b1a"><rect x="236" y="176" width="150" height="64"/><path d="M262 176 a26 26 0 0 1 52 0z"/><rect x="286" y="132" width="4" height="14"/><circle cx="288" cy="130" r="3"/><rect x="226" y="120" width="12" height="120"/><path d="M226 120 l6 -18 l6 18z"/><rect x="354" y="120" width="12" height="120"/><path d="M354 120 l6 -18 l6 18z"/><path d="M330 176 a18 18 0 0 1 36 0z"/></g>';
            o += '<g fill="#fde68a" opacity=".85"><rect x="276" y="196" width="6" height="12" rx="3"/><rect x="296" y="196" width="6" height="12" rx="3"/><rect x="338" y="200" width="6" height="12" rx="3"/></g>';
            return o;
        },
        easter: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbcfe8"/><stop offset=".6" stop-color="#e9d5ff"/><stop offset="1" stop-color="#bbf7d0"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            o += '<circle cx="330" cy="52" r="26" fill="#fde68a"/><circle cx="330" cy="52" r="40" fill="#fde68a" opacity=".3"/>';
            o += '<path d="M0 180 Q100 140 210 176 T400 160 V240 H0Z" fill="#86efac"/><path d="M0 206 Q120 178 240 204 T400 196 V240 H0Z" fill="#4ade80"/>';
            o += egg(232, 206, '#f472b6', '#fde047', -12) + egg(272, 214, '#60a5fa', '#fff', 10) + egg(318, 204, '#fbbf24', '#ef4444', -6) + egg(362, 212, '#a78bfa', '#34d399', 14);
            var r = rng(4), i, fx, fy; for (i = 0; i < 9; i++) { fx = 150 + r() * 240; fy = 190 + r() * 40; o += '<g transform="translate(' + f(fx) + ' ' + f(fy) + ')"><g class="sc-sway"><circle r="3" fill="#fef9c3"/><circle cx="0" cy="-5" r="3.2" fill="#f472b6"/><circle cx="5" cy="-1" r="3.2" fill="#f472b6"/><circle cx="-5" cy="-1" r="3.2" fill="#f472b6"/><circle cx="3" cy="4.5" r="3.2" fill="#f472b6"/><circle cx="-3" cy="4.5" r="3.2" fill="#f472b6"/><circle r="2.4" fill="#fde047"/></g></g>'; }
            return o;
        },
        sabasaba: function () {
            var o = tzBase();
            o += '<g class="sc-bob"><g class="sc-rot" style="transform-origin:318px 120px" fill="#fde047"><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(0 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(30 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(60 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(90 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(120 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(150 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(180 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(210 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(240 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(270 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(300 318 120)"/><rect x="316" y="76" width="4" height="12" rx="2" transform="rotate(330 318 120)"/></g><circle cx="318" cy="120" r="30" fill="#facc15"/><circle cx="318" cy="120" r="22" fill="#fde68a"/></g>';
            o += '<g transform="translate(236 240)"><path d="M-16 0 Q-9 -46 -20 -84 L20 -84 Q9 -46 16 0Z" fill="#3f2a14"/><g fill="#14532d" class="sc-sway"><circle cx="-26" cy="-96" r="22"/><circle cx="0" cy="-108" r="28"/><circle cx="28" cy="-96" r="22"/><ellipse cx="0" cy="-88" rx="46" ry="14"/></g></g>';
            return o + stars(10, 8, 100, '#fde68a');
        },
        nanenane: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".55" stop-color="#fdba74"/><stop offset="1" stop-color="#bef264"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            o += '<g class="sc-rot" style="transform-origin:320px 74px">' + (function () { var s = '', a; for (a = 0; a < 360; a += 30) s += '<rect x="318" y="20" width="4" height="22" rx="2" fill="#fff" opacity=".55" transform="rotate(' + a + ' 320 74)"/>'; return s; })() + '</g><circle cx="320" cy="74" r="26" fill="#fff7ed"/>';
            o += '<path d="M0 170 Q120 150 240 168 T400 160 V240 H0Z" fill="#a3e635"/>';
            var i; for (i = 0; i < 7; i++) o += '<path d="M' + (i * 70 - 40) + ' 240 L' + (150 + i * 28) + ' 176" stroke="#4d7c0f" stroke-width="5" opacity=".55"/>';
            o += sunflower(230, 170, 1) + sunflower(276, 176, 1.15) + sunflower(326, 168, .95) + sunflower(368, 178, 1.1);
            return o;
        },
        uhuru: function () {
            var o = tzBase();
            o += '<path d="M150 240 L252 96 L272 110 L300 88 L400 240Z" fill="#064e3b"/><path d="M252 96 L272 110 L300 88 L288 112 L276 122 L268 114 L258 126Z" fill="#fff"/>';
            o += '<g class="sc-bob"><path d="M330 40 l5 12 l13 1 l-10 8 l4 13 l-12 -7 l-12 7 l4 -13 l-10 -8 l13 -1z" fill="#fcd116"/></g>';
            return o + stars(10, 31, 90, '#fff');
        },
        mapinduzi: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".45" stop-color="#fde68a"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            o += '<circle cx="290" cy="92" r="30" fill="#fff7ed"/><circle cx="290" cy="92" r="46" fill="#fff" opacity=".25"/>';
            o += '<g class="sc-bob"><path d="M262 176 L262 112 Q300 128 324 168Z" fill="#fff"/><path d="M262 176 L262 128 Q238 142 226 168Z" fill="#fde68a"/><path d="M214 176 H340 L324 194 H232Z" fill="#7c2d12"/></g>';
            o += '<path d="M0 206 Q50 196 100 206 T200 206 T300 206 T400 206 V240 H0Z" fill="#0ea5e9" opacity=".8" class="sc-wave"/><path d="M0 222 Q50 212 100 222 T200 222 T300 222 T400 222 V240 H0Z" fill="#0369a1" class="sc-wave" style="animation-delay:-1.5s"/>';
            return o + palm(372, 214, 1.1, '#14532d') + palm(176, 216, .8, '#166534');
        },
        muungano: function () {
            var o = tzBase();
            o += '<g class="sc-bob"><circle cx="292" cy="124" r="34" fill="none" stroke="#fff" stroke-width="7"/><circle cx="338" cy="124" r="34" fill="none" stroke="#fcd116" stroke-width="7"/></g>';
            o += '<g class="sc-bob" style="animation-delay:-1.2s"><path d="M210 70 q22 -18 44 0 q-18 -4 -22 8 q-6 -10 -22 -8z" fill="#fff"/><path d="M232 78 q4 14 -6 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
            return o;
        },
        wafanyakazi: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset=".6" stop-color="#7f1d1d"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            o += gear(300, 120, 56, 12, '#fbbf24', 'sc-rot') + gear(228, 188, 34, 9, '#ef4444', 'sc-rot-r') + gear(366, 196, 30, 8, '#60a5fa', 'sc-rot-r') + gear(374, 50, 24, 8, '#fde68a', 'sc-rot');
            return o + stars(12, 17, 90, '#fde68a');
        },
        blackfriday: function () {
            var o = '<defs><radialGradient id="scg" cx=".75" cy=".45" r=".8"><stop offset="0" stop-color="#78350f"/><stop offset=".5" stop-color="#1c1917"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            var i; o += '<g class="sc-rot" style="transform-origin:310px 112px" opacity=".28">'; for (i = 0; i < 360; i += 15) o += '<polygon points="310,112 ' + f(310 + Math.cos(i * Math.PI / 180) * 230) + ',' + f(112 + Math.sin(i * Math.PI / 180) * 230) + ' ' + f(310 + Math.cos((i + 7) * Math.PI / 180) * 230) + ',' + f(112 + Math.sin((i + 7) * Math.PI / 180) * 230) + '" fill="#f59e0b"/>'; o += '</g>';
            o += tag(300, 80, -12, '#fbbf24', '-50%') + tag(352, 140, 10, '#ef4444', '-40%') + tag(268, 176, -6, '#fff', '-30%');
            return o + stars(22, 41, 140, '#fbbf24');
        },
        custom: function () {
            var o = '<defs><linearGradient id="scg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset=".55" stop-color="#9333ea"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><rect width="400" height="240" fill="url(#scg)"/>';
            var r = rng(77), cols = ['#fde047', '#34d399', '#60a5fa', '#fff', '#fb7185'], i;
            for (i = 0; i < 34; i++) o += '<rect class="sc-bob" style="animation-delay:' + f(r() * 3) + 's" x="' + f(140 + r() * 250) + '" y="' + f(r() * 230) + '" width="' + f(5 + r() * 6) + '" height="' + f(8 + r() * 8) + '" rx="1.5" fill="' + cols[i % 5] + '" transform="rotate(' + f(r() * 180) + ' 200 120)"/>';
            return o + '<circle cx="310" cy="120" r="64" fill="#fff" opacity=".12"/><circle cx="310" cy="120" r="40" fill="#fff" opacity=".14"/>';
        }
    };

    window.KP_SCENE = {
        has: function (theme) { return !!S[theme]; },
        svg: function (theme) {
            var fn = S[theme] || S.custom, body = '';
            try { body = fn(); } catch (e) { body = S.custom(); }
            body = body.replace(/scg/g, 'scg_' + theme);
            return '<svg class="xm-scene-svg" viewBox="0 0 400 240" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">' + body + '</svg>';
        }
    };
})();
