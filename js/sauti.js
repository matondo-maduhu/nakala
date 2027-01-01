/* Sauti za KarataPro: injini moja kwa kila kinachobonyezwa, hata kilichoongezwa baadaye. */
(function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx, out, noise, last = 0, off = true; /* kwa kawaida kimya; mtumiaji anawasha kwenye Settings */
    try { off = localStorage.getItem('kp_sauti') !== '1'; } catch (e) {}

    function init() {
        if (!ctx) {
            ctx = new AC();
            out = ctx.createDynamicsCompressor();
            var g = ctx.createGain(); g.gain.value = 0.7;
            out.connect(g); g.connect(ctx.destination);
            noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
            var d = noise.getChannelData(0);
            for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state !== 'running') ctx.resume();
    }
    function env(vol, t, dur) {
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.connect(out);
        return g;
    }
    function tone(f, at, dur, vol, type, to) {
        var t = ctx.currentTime + at, o = ctx.createOscillator();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f, t);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
        o.connect(env(vol, t, dur)); o.start(t); o.stop(t + dur + 0.02);
    }
    function swish(at, dur, vol, from, to) {
        var t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
        s.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(from, t);
        f.frequency.exponentialRampToValueAtTime(to, t + dur);
        s.connect(f); f.connect(env(vol, t, dur)); s.start(t); s.stop(t + dur + 0.02);
    }

    var S = {
        gusa:    function () { tone(660, 0, 0.07, 0.16, 'sine', 520); swish(0, 0.03, 0.08, 3500, 2500); },
        kadi:    function () { swish(0, 0.09, 0.22, 900, 4200); tone(784, 0.03, 0.16, 0.12); tone(1175, 0.06, 0.18, 0.07); },
        nunua:   function () { swish(0, 0.06, 0.12, 2000, 6000); [1047, 1319, 1568].forEach(function (f, i) { tone(f, i * 0.055, 0.22, 0.13, 'triangle'); }); },
        funga:   function () { tone(540, 0, 0.11, 0.14, 'sine', 300); },
        futa:    function () { swish(0, 0.14, 0.18, 2600, 300); tone(220, 0, 0.14, 0.14, 'triangle', 120); },
        tab:     function () { tone(988, 0, 0.05, 0.1); tone(1319, 0.035, 0.06, 0.08); },
        swichi:  function () { tone(440, 0, 0.05, 0.12, 'triangle'); tone(880, 0.045, 0.07, 0.12, 'triangle'); },
        mafanikio: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.08, 0.3, 0.14, 'triangle'); }); swish(0.24, 0.2, 0.07, 5000, 9000); },
        kosa:    function () { tone(196, 0, 0.12, 0.18, 'triangle'); tone(156, 0.11, 0.18, 0.18, 'triangle'); }
    };
    function play(name) {
        if (off) return;
        try { init(); (S[name] || S.gusa)(); } catch (e) {}
    }

    var SEL = 'button,a[href],[onclick],[role="button"],[role="tab"],[role="switch"],[role="menuitem"],summary,label,select,input[type="checkbox"],input[type="radio"],input[type="submit"],input[type="button"],input[type="file"],[data-sauti]';
    function find(el) {
        if (!el || !el.closest) return null;
        var hit = el.closest(SEL);
        if (hit) return hit;
        /* div/li zenye addEventListener: tunazitambua kwa cursor:pointer */
        for (var n = el; n && n !== document.body; n = n.parentElement) {
            if (getComputedStyle(n).cursor === 'pointer') return n;
        }
        return null;
    }
    function kind(el) {
        var own = el.getAttribute('data-sauti');
        if (own) return own;
        var attr = [el.id, el.getAttribute('class'), el.getAttribute('onclick'), el.getAttribute('aria-label')].join(' ').toLowerCase();
        var text = (el.textContent || '').trim().toLowerCase();
        var all = attr + ' ' + (text.length < 30 ? text : '');
        if (el.matches('input[type="checkbox"],input[type="radio"],[role="switch"]') || /toggle|switch/.test(attr)) return 'swichi';
        if (/\bfuta\b|\bondoa\b|delete|remove/.test(all)) return 'futa';
        if (/funga|ghairi|\brudi\b|close|cancel|\bback\b|^[×✕x] /.test(all) || /^[×✕]$/.test(text)) return 'funga';
        if (el.matches('[role="tab"],[data-atab],nav *')) return 'tab';
        if (/nunua|\blipa|agiza|\bbuy\b|checkout|payment|thibitisha|\border\b/.test(all)) return 'nunua';
        if (/card|kadi|tile|item|template|sticker/.test(attr)) return 'kadi';
        return 'gusa';
    }
    document.addEventListener('click', function (e) {
        if (!e.isTrusted) return;
        var el = find(e.target);
        if (!el || el.id === 'kpSautiRow') return;
        var now = Date.now();
        if (now - last < 60) return;
        last = now;
        play(el.disabled || el.getAttribute('aria-disabled') === 'true' ? 'kosa' : kind(el));
    }, true);

    function start() {
        /* Ujumbe (toast) ukitokea: sauti ya mafanikio au kosa */
        new MutationObserver(function (list) {
            list.forEach(function (m) {
                m.addedNodes.forEach(function (n) {
                    if (n.nodeType !== 1 || !/toast/i.test(n.getAttribute('class') || '') || !ctx) return;
                    var t = n.getAttribute('class') + ' ' + n.textContent;
                    var bad = /\bbad\b|err|fail|imeshindikana|hitilafu|kosa|haikufaulu|haiwezekani/i.test(t);
                    var good = /success|\bok\b|imefanikiwa|umefanikiwa|imehifadhiwa|imetumwa|imekamilika|hongera/i.test(t);
                    if (bad || good) setTimeout(function () { play(bad ? 'kosa' : 'mafanikio'); }, 140);
                });
            });
        }).observe(document.body, { childList: true, subtree: true });

        paint();
    }
    function paint() {
        var s = document.getElementById('kpSautiHali'), em = document.getElementById('kpSautiEm'), r = document.getElementById('kpSautiRow');
        if (!r) return;
        s.textContent = off ? 'Zimezimwa' : 'Zimewashwa';
        em.textContent = off ? 'Washa' : 'Zima';
        r.setAttribute('aria-checked', String(!off));
    }
    function toggle() {
        off = !off;
        try { localStorage.setItem('kp_sauti', off ? '0' : '1'); } catch (e) {}
        paint(); play('swichi');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    window.addEventListener('storage', function (e) { if (e.key === 'kp_sauti') { off = e.newValue !== '1'; paint(); } });
    window.Sauti = { play: play, toggle: toggle };
})();
