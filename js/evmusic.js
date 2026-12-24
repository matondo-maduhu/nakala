/* Muziki wa matukio: nyimbo fupi zinazozalishwa ndani ya app (WebAudio), au mp3 ya admin.
   Simu hazikubali sauti kuanza zenyewe, kwa hiyo huanza mtu anapogusa app mara ya kwanza.
   Kitufe kidogo cha 🔊/🔇 humruhusu kila mtu kuzima, na chaguo lake hukumbukwa. */
(function () {
    'use strict';
    var N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, R: 0 };
    function seq(str, beat) { return str.split(' ').map(function (t) { var p = t.split(':'); return [N[p[0]] || 0, (+p[1] || 1) * beat]; }); }
    var TUNES = {
        christmas: seq('E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 R:2', .26),
        newyear: seq('G4:1 C5:1.5 C5:.5 C5:1 E5:1 D5:1.5 C5:.5 D5:1 E5:.5 D5:.5 C5:1.5 C5:.5 E5:1 G5:2 A5:2 A5:1.5 G5:.5 E5:1 E5:1 C5:1.5 D5:.5 C5:1 D5:1 E5:1 C5:1 A4:1 A4:1 G4:3 R:1', .3),
        boxing: seq('D5:1 G4:1.5 G4:.5 A4:.5 G4:.5 Fs4:.5 E4:1 E4:1 E4:1 A4:1.5 A4:.5 B4:.5 A4:.5 G4:.5 Fs4:1 D4:1 D4:1 B4:1.5 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 Fs4:1 G4:3 R:1', .27),
        party: seq('C5:.5 E5:.5 G5:.5 E5:.5 A5:.5 G5:.5 E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 G5:.5 A5:1 G5:1 E5:.5 D5:.5 C5:1 R:.5 D5:.5 E5:.5 G5:.5 E5:.5 D5:.5 C5:1 R:1', .22)
    };
    var MAP = { christmas: 'christmas', newyear: 'newyear', boxing: 'boxing' };
    var cur = null, want = false, vol = .7, url = '', list = [], shuf = false, pos = 0, fails = 0, ctx = null, timer = 0, idx = 0, audio = null, started = false, btn = null, armed = false;

    function muted() { try { return localStorage.getItem('kp_ev_mute') === '1'; } catch (e) { return false; } }
    function setMuted(v) { try { localStorage.setItem('kp_ev_mute', v ? '1' : '0'); } catch (e) {} }

    function note(f, dur) {
        if (!ctx || !f) return;
        var t = ctx.currentTime;
        if (!ctx.kpOut) { ctx.kpOut = ctx.createDynamicsCompressor(); ctx.kpOut.connect(ctx.destination); }   // sauti kubwa bila kukwaruza
        [[1, 'triangle', 1], [2, 'square', .18], [.5, 'sine', .5]].forEach(function (p) {
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = p[1]; o.frequency.value = f * p[0];
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(1, 1.3 * vol) * p[2], t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + dur * .95);
            o.connect(g); g.connect(ctx.kpOut); o.start(t); o.stop(t + dur);
        });
    }
    function loop() {
        if (!started || document.hidden) { timer = 0; return; }
        var tune = TUNES[MAP[cur] || 'party'], n = tune[idx % tune.length]; idx++;
        note(n[0], n[1]); timer = setTimeout(loop, n[1] * 1000);
    }
    function play() {
        if (started || !want || muted()) return;
        started = true;
        if (list.length) { pos = shuf ? Math.floor(Math.random() * list.length) : 0; fails = 0; track(); return; }
        try {
            var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            ctx = ctx || new AC();
            var go = function () { if (ctx.state !== 'running') { started = false; arm(); return; } idx = 0; loop(); };
            if (ctx.state === 'suspended') ctx.resume().then(go, function () { started = false; arm(); }); else go();
        } catch (e) { started = false; }
    }
    /* Orodha ya nyimbo: inacheza moja baada ya nyingine na kurudia kutoka mwanzo */
    function track() {
        if (!started || !list.length) return;
        if (fails >= list.length) return;          // zote zimeshindwa (link mbovu): acha kimya
        try {
            if (audio) { audio.onended = audio.onerror = null; audio.pause(); }
            audio = new Audio(list[pos % list.length]); audio.volume = vol; audio.preload = 'metadata';
            audio.onended = function () { fails = 0; next(); };
            audio.onerror = function () { fails++; next(); };
            audio.oncanplay = function () { fails = 0; };
            var p = audio.play();
            if (p && p.catch) p.catch(function (err) { if (err && err.name === 'NotAllowedError') { started = false; audio = null; arm(); } });
        } catch (e) { fails++; next(); }
    }
    function next() {
        if (shuf && list.length > 1) { var n; do { n = Math.floor(Math.random() * list.length); } while (n === pos % list.length); pos = n; }
        else pos = (pos + 1) % list.length;
        track();
    }
    function halt() {
        started = false; clearTimeout(timer); timer = 0;
        if (audio) { try { audio.onended = audio.onerror = null; audio.pause(); } catch (e) {} audio = null; }
    }
    var EVS = ['pointerup', 'touchend', 'click', 'keydown'];
    function arm() {
        if (armed) return; armed = true;
        var go = function () { EVS.forEach(function (e) { removeEventListener(e, go, true); }); armed = false; play(); };
        EVS.forEach(function (e) { addEventListener(e, go, true); });
    }
    function drawBtn() {
        if (!want) { if (btn && btn.parentNode) btn.parentNode.removeChild(btn); btn = null; return; }
        if (!btn) {
            btn = document.createElement('button'); btn.id = 'evMusic'; btn.type = 'button';
            btn.onclick = function () { var m = !muted(); setMuted(m); if (m) halt(); else play(); drawBtn(); };
            document.body.appendChild(btn);
        }
        var m = muted(); btn.textContent = m ? '🔇' : '🔊'; btn.setAttribute('aria-label', m ? 'Washa muziki' : 'Zima muziki');
    }
    /* Mtu akitoka kwenye app (au akizima skrini) muziki husimama; akirudi unaendelea. Hakuna matumizi ya data wala betri nyuma ya pazia. */
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { if (audio) { try { audio.pause(); } catch (e) {} } return; }
        if (!started) return;
        if (audio) { try { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
        else if (!timer) loop();
    });

    /* events.js huita hii kila mapambo yanapobadilika */
    window.KP_MUSIC = {
        set: function (ev) {
            var on = !!(ev && ev.fx && ev.fx.music), th = ev ? ev.theme : null, pl = on ? (Array.isArray(ev.playlist) && ev.playlist.length ? ev.playlist : (ev.musicUrl ? [ev.musicUrl] : [])) : [], u = pl.join('|') + (ev && ev.shuffle ? '~' : '');
            var v = ev && ev.volume != null ? Math.max(0, Math.min(100, +ev.volume)) / 100 : .7;
            if (on === want && th === cur && u === url) { vol = v; if (audio) audio.volume = vol; return; }
            vol = v;
            halt(); want = on; cur = th; url = u; list = pl.map(String).filter(function (x) { return !/(^|\/)music\//.test(x); });   // mp3 za folder music/ hazitumiki tena: muziki wa ndani unacheza shuf = !!(ev && ev.shuffle); drawBtn();
            if (want && !muted()) { arm(); }
        }
    };
})();
