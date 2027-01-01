
/* ===== KarataPro: Back ya simu (Android/iOS/browser) =====
   Kila "ngazi" ya app = nafasi moja kwenye history:
     - kubadilisha ukurasa (Home, TIN, Leseni, Sticker, NIDA, Wallet, Profile, Arifa)
     - hatua za ndani (TIN/Leseni: fomu -> matokeo, Sticker: aina -> mtandao -> fomu -> matokeo)
     - madirisha yote (login, akaunti, miamala, mawasiliano, offer, menyu, picker, download, admin sheet, confirm)
     - tabs za Admin
   Back inarudisha ngazi moja kila mara. Ukiwa Home bila kitu kilichofunguliwa, back inatoka kwenye app kama kawaida.
   Script hii haibadilishi mantiki ya app; inaisikiliza tu na kuipigia simu kazi zake za kawaida za kufunga/kurudi. */
(function () {
    'use strict';
    try {
        if (!window.history || !history.pushState || !window.MutationObserver) return;

        var SID = 'kp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        var OV_SEL = '.kb-read,.modal-backdrop,.drawer-backdrop,.a-sheet-bg,.a-cf-bg,.oe-sheet-bg,.pk-ov,.dl-bg,.netpick,.thm-bg,.kp-light,#ref';
        var layers = [];          // layers[i] <-> history entry yenye d = i + 1 (base ni d = 0)
        var silent = false, silentTok = 0, pruneTimer = null;

        function stateFor(d) { return { kp: SID, d: d }; }
        function armSilent() {
            silent = true;
            var t = ++silentTok;
            setTimeout(function () { if (silentTok === t) silent = false; }, 1500);
        }
        function push(layer) {
            layer.dead = false;
            layers.push(layer);
            try { history.pushState(stateFor(layers.length), ''); } catch (e) { layers.pop(); }
        }

        /* ---------- Ukurasa wa sasa ---------- */
        function curView() {
            var p = document.querySelector('.panel.active');
            return p && p.id ? p.id.replace(/-panel$/, '') : 'home';
        }
        var origSwitch = window.switchView;
        if (typeof origSwitch === 'function') {
            window.switchView = function (view) {
                var prev = curView(), y = window.pageYOffset || 0;
                var r = origSwitch.apply(this, arguments);
                try { if (curView() !== prev) push({ kind: 'view', prev: prev, view: curView(), y: y }); } catch (e) {}
                return r;
            };
        }
        var origAdmin = window.adminShow;
        if (typeof origAdmin === 'function') {
            window.adminShow = function (tab) {
                var prev = '';
                try { prev = (typeof aCur === 'string') ? aCur : ''; } catch (e) {}
                var r = origAdmin.apply(this, arguments);
                try { if (prev && tab !== prev) push({ kind: 'atab', prev: prev, tab: tab }); } catch (e) {}
                return r;
            };
        }

        /* ---------- Hatua za ndani (TIN / Leseni / Sticker) ---------- */
        function disp(id) { var e = document.getElementById(id); return !!e && e.style.display === 'block'; }
        var SUB = {
            tin: function () { return disp('tinResultSection') ? 1 : 0; },
            bl: function () { return disp('blResultSection') ? 1 : 0; },
            sticker: function () { return disp('stkResultSection') ? 3 : disp('stkStepForm') ? 2 : disp('stkStepNet') ? 1 : 0; }
        };
        var WATCH = { tinResultSection: 1, blResultSection: 1, stkResultSection: 1, stkStepForm: 1, stkStepNet: 1, stkStepType: 1 };
        var lastLvl = {};
        function snapLevels() { for (var v in SUB) lastLvl[v] = SUB[v](); }
        function setLevel(view, lvl) {
            if (view === 'sticker') {
                var steps = ['type', 'net', 'form', 'result'];
                if (typeof stkShow === 'function') stkShow(steps[lvl]);
            } else {
                var r = document.getElementById(view + 'ResultSection'), f = document.getElementById(view + 'FormSection');
                if (r && f) { r.style.display = lvl ? 'block' : 'none'; f.style.display = lvl ? 'none' : 'block'; }
                window.scrollTo(0, 0);
            }
        }
        function markDead(pred) {
            var any = false;
            for (var i = 0; i < layers.length; i++) if (!layers[i].dead && pred(layers[i])) { layers[i].dead = true; any = true; }
            if (any) schedulePrune();
        }
        function checkLevels() {
            Object.keys(SUB).forEach(function (v) {
                var n = SUB[v](), o = lastLvl[v];
                if (n === o) return;
                lastLvl[v] = n;
                if (n > o) { for (var L = o + 1; L <= n; L++) push({ kind: 'sub', view: v, level: L }); }
                else markDead(function (l) { return l.kind === 'sub' && l.view === v && l.level > n; });
            });
        }

        /* ---------- Madirisha (modals / sheets / menyu) ---------- */
        function isOpen(el) { return el.classList.contains('open'); }
        function findOv(el) {
            for (var i = layers.length - 1; i >= 0; i--) if (layers[i].kind === 'ov' && layers[i].el === el && !layers[i].dead) return layers[i];
            return null;
        }
        function anyOvOpen() {
            var els = document.querySelectorAll(OV_SEL);
            for (var i = 0; i < els.length; i++) if (isOpen(els[i])) return true;
            return false;
        }
        /* Inarudisha false tu pale dirisha halitakiwi kufungwa (download inaendelea). */
        function closeOverlay(el) {
            var id = el.id;
            if (id === 'dlBackdrop' && !el.classList.contains('done') && !el.classList.contains('fail')) return false;
            try {
                switch (id) {
                    case 'authModal': closeAuthModal(); break;
                    case 'acctModal': closeAcctModal(); break;
                    case 'txModal': closeTxModal(); break;
                    case 'contactModal': closeContactModal(); break;
                    case 'offerModal': closeOfferModal(); break;
                    case 'drawerBackdrop': toggleDrawer(false); break;
                    case 'aSheetBg': aClose(); break;
                    case 'aCfBg': aCfDone(false); break;
                    case 'oeSheetBg': oeCloseSheet(); break;
                    case 'pkOverlay': closePicker(); break;
                    case 'dlBackdrop': closeDl(); break;
                    case 'chLight': chLightClose(); break;
                    default:
                        var dim = el.querySelector && el.querySelector('.netpick-dim');
                        if (dim) dim.click();
                }
            } catch (e) {}
            if (isOpen(el)) {
                el.classList.remove('open');
                if (!anyOvOpen()) { try { document.body.style.overflow = ''; } catch (e) {} }
            }
            return true;
        }
        function syncOverlays() {
            var changed = false;
            var els = document.querySelectorAll(OV_SEL);
            for (var i = 0; i < els.length; i++) {
                var el = els[i], l = findOv(el);
                if (isOpen(el)) { if (!l) push({ kind: 'ov', el: el }); }
                else if (l) { l.dead = true; changed = true; }
            }
            layers.forEach(function (l) {
                if (l.kind === 'ov' && !l.dead && !document.documentElement.contains(l.el)) { l.dead = true; changed = true; }
            });
            if (changed) schedulePrune();
        }

        /* ---------- Kusafisha nafasi zilizokufa (dirisha lilifungwa kwa kitufe cha app) ---------- */
        function schedulePrune() { clearTimeout(pruneTimer); pruneTimer = setTimeout(prune, 90); }
        function prune() {
            var k = 0;
            while (k < layers.length && layers[layers.length - 1 - k].dead) k++;
            if (!k) return;
            layers.length -= k;
            armSilent();
            try { history.go(-k); } catch (e) { silent = false; }
        }

        /* ---------- Kusikiliza mabadiliko ya DOM ---------- */
        var mo = new MutationObserver(function (recs) {
            var ov = false, lv = false;
            for (var i = 0; i < recs.length; i++) {
                var r = recs[i], t = r.target;
                if (r.attributeName === 'class') { if (t.matches && t.matches(OV_SEL)) ov = true; }
                else if (t.id && WATCH[t.id]) lv = true;
            }
            if (ov) syncOverlays();
            if (lv) checkLevels();
        });
        function startObserver() {
            mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
        }
        function settle() { try { mo.takeRecords(); } catch (e) {} snapLevels(); syncOverlays(); }

        /* ---------- Kurudisha ngazi moja ---------- */
        function undo(l) {
            try {
                if (l.kind === 'ov') return closeOverlay(l.el) !== false;
                if (l.kind === 'view') {
                    origSwitch(l.prev);
                    var y = l.y || 0;
                    requestAnimationFrame(function () { try { window.scrollTo(0, y); } catch (e) {} });
                    return true;
                }
                if (l.kind === 'sub') { setLevel(l.view, l.level - 1); return true; }
                if (l.kind === 'atab') { origAdmin(l.prev); return true; }
            } catch (e) { try { console.warn('back-nav', e); } catch (_) {} }
            return true;
        }

        window.addEventListener('popstate', function (e) {
            try {
                if (silent) { silent = false; silentTok++; return; }
                var st = e.state;
                if (!st || typeof st !== 'object' || !st.kp) return;       // si yetu: browser iendelee kawaida
                if (st.kp !== SID) { history.back(); return; }             // masalio ya session ya zamani (baada ya reload)
                var target = st.d | 0;
                if (target > layers.length) {                              // forward: turudishe mahali tulipo
                    armSilent(); history.go(layers.length - target); return;
                }
                var popped = 0, visible = false, refused = false;
                while (layers.length > target) {
                    var l = layers.pop(); popped++;
                    if (l.dead) continue;
                    if (undo(l) === false) { layers.push(l); refused = true; break; }
                    visible = true;
                }
                if (!popped) return;
                if (refused) {                                             // mfano: download inaendelea, usifunge
                    var diff = layers.length - target;
                    if (diff > 0) { armSilent(); history.go(diff); }
                    settle();
                    return;
                }
                settle();
                if (!visible) { history.back(); return; }                  // hakuna kilichobadilika (nafasi zilikufa) -> endelea nyuma / toka app
                prune();                                                    // ruka nafasi zilizokufa zilizobaki juu
            } catch (err) { try { console.warn('back-nav', err); } catch (_) {} }
        });

        /* ---------- Kuanza ---------- */
        try { history.replaceState(stateFor(0), ''); } catch (e) {}
        snapLevels();
        var v0 = curView();
        if (v0 !== 'home') push({ kind: 'view', prev: 'home', view: v0, y: 0 });
        syncOverlays();
        startObserver();
    } catch (err) {
        try { console.warn('back-nav init failed', err); } catch (_) {}
    }
})();
