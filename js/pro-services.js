/* KarataPro — Studio Pro Engine (Huduma 7 Mpya za Kulipia — 300 DPI Ultra-Sharp)
 * 1. cardcopy  — Nakala ya Kadi (300 DPI A4)
 * 2. wakala    — Bango la Wakala All-in-One (300 DPI + Persuasive Copy + 6 Luxury Themes)
 * 3. nauli     — Stika ya Nauli (300 DPI A4 + TIPS QR)
 * 4. tozo      — Bango la Tozo (300 DPI A4 Editable Table)
 * 5. passport  — Passport Size (TZ Portals + AI/Fast BG Remove + Suits + 300 DPI Print Sheet)
 * 6. sigstamp  — Sahihi & Muhuri (2000px Ultra-Sharp Transparent PNG)
 * 7. idcard    — Kadi ya Kazi / VICOBA (Exclusive Locked Per-Account Design · 600 DPI CR80 & 300 DPI A4 Duplex)
 */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const val = (id, fb) => { const e = $(id); return e ? e.value : (fb || ''); };
    const chk = id => { const e = $(id); return !!(e && e.checked); };
    const safeName = s => String(s || 'KARATAPRO').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'KARATAPRO';
    const FONT = '"Open Sans", system-ui, -apple-system, sans-serif';
    const MONO = '"IBM Plex Mono", ui-monospace, monospace';

    const SVC_NAMES = {
        cardcopy: 'Nakala ya Kadi',
        wakala: 'Bango la Wakala',
        nauli: 'Stika ya Nauli',
        tozo: 'Bango la Tozo',
        passport: 'Passport Size',
        sigstamp: 'Sahihi & Muhuri',
        idcard: 'Kadi ya Kazi'
    };

    const FREE_PREVIEW = () => !!window.KP_FREE_PREVIEW;
    const PAID = {
        cardcopy: FREE_PREVIEW(), wakala: FREE_PREVIEW(), nauli: FREE_PREVIEW(), tozo: FREE_PREVIEW(),
        passport: FREE_PREVIEW(), sigstamp: FREE_PREVIEW(), idcard: FREE_PREVIEW()
    };

    const timers = {};
    function debounce(key, fn, ms) {
        clearTimeout(timers[key]);
        timers[key] = setTimeout(() => { try { fn(); } catch (e) { console.error(key, e); } }, ms || 120);
    }

    function notice(msg, type) {
        if (typeof showNotice === 'function') showNotice(msg, type || 'info');
    }

    function enableHD(ctx) {
        if (!ctx) return ctx;
        ctx.imageSmoothingEnabled = true;
        try { ctx.imageSmoothingQuality = 'high'; } catch (e) {}
        return ctx;
    }

    /* ==================== HELPERS: IMAGE, ROUNDED RECT, QR, WATERMARK ==================== */
    function loadFileImg(file) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('Hakuna faili'));
            const url = URL.createObjectURL(file);
            const im = new Image();
            im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
            im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Picha haisomeki')); };
            im.src = url;
        });
    }

    function roundRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function drawCoverImg(ctx, im, x, y, w, h, zoom, ox, oy) {
        const z = zoom || 1;
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        const scale = Math.max(w / iw, h / ih) * z;
        const dw = iw * scale, dh = ih * scale;
        const dx = x + (w - dw) / 2 + (ox || 0) * w;
        const dy = y + (h - dh) / 2 + (oy || 0) * h;
        enableHD(ctx);
        ctx.drawImage(im, dx, dy, dw, dh);
    }

    function drawContainImg(ctx, im, x, y, w, h) {
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        if (!iw || !ih) return;
        const scale = Math.min(w / iw, h / ih);
        const dw = iw * scale, dh = ih * scale;
        enableHD(ctx);
        ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }

    const PROV_LOGOS = {
        mpesa: '/Logo/mpesa.png',
        mixx: '/Logo/mixx.png',
        airtel: '/Logo/airtel.png',
        halopesa: '/Logo/halopesa.png',
        crdb: '/Logo/crdb.png',
        nmb: '/Logo/nmb.png',
        nbc: '/Logo/nbc.svg',
        azampesa: '/Logo/azampesa.svg',
        selcom: '/Logo/selcom.png'
    };
    const LOGO_META = {
        mpesa:    { ratio: 1.25, pad: 0.10, full: false },
        mixx:     { ratio: 1.32, pad: 0.03, full: true },
        airtel:   { ratio: 2.08, pad: 0.12, full: false },
        halopesa: { ratio: 3.15, pad: 0.14, full: false },
        crdb:     { ratio: 2.08, pad: 0.11, full: false },
        nmb:      { ratio: 1.82, pad: 0.03, full: true },
        nbc:      { ratio: 1.20, pad: 0.12, full: false },
        azampesa: { ratio: 3.25, pad: 0.12, full: false },
        selcom:   { ratio: 2.18, pad: 0.12, full: false }
    };
    function logoPillWidth(key, h, maxW) {
        const m = LOGO_META[key] || { ratio: 1.9, pad: 0.12 };
        const ideal = Math.round(h * m.ratio);
        const minW = Math.round(h * 1.15);
        return Math.max(minW, Math.min(maxW || 9999, ideal));
    }
    const logoCache = {};
    function loadLogoImg(key) {
        const src = PROV_LOGOS[key];
        if (!src) return Promise.resolve(null);
        if (logoCache[key]) return logoCache[key];
        logoCache[key] = new Promise(resolve => {
            const im = new Image();
            im.decoding = 'async';
            im.onload = () => {
                const nw = im.naturalWidth || im.width;
                const nh = im.naturalHeight || im.height;
                if (!nw || !nh) { delete logoCache[key]; return resolve(null); }
                // Pre-rasterize SVG logos cleanly at high resolution so 300 DPI canvas exports stay razor-sharp
                if (/\.svg(\?|$)/i.test(src)) {
                    try {
                        const targetW = 960;
                        const targetH = Math.max(64, Math.round(targetW * (nh / nw)));
                        const c = document.createElement('canvas');
                        c.width = targetW;
                        c.height = targetH;
                        const x = enableHD(c.getContext('2d'));
                        x.drawImage(im, 0, 0, targetW, targetH);
                        return resolve(c);
                    } catch (e) {}
                }
                resolve(im);
            };
            im.onerror = () => { delete logoCache[key]; resolve(null); };
            im.src = src;
        });
        return logoCache[key];
    }
    function preloadAllLogos() {
        Object.keys(PROV_LOGOS).forEach(k => loadLogoImg(k));
    }
    function drawLogoPill(ctx, img, x, y, w, h, r, pad, bg, bd, key) {
        if (!img) return false;
        const meta = key ? LOGO_META[key] : null;
        const p = pad == null ? Math.round(Math.min(w, h) * (meta ? meta.pad : 0.11)) : (meta && meta.full ? Math.round(Math.min(w, h) * 0.025) : pad);
        const rad = r == null ? Math.round(h * 0.24) : r;
        // Soft ambient studio shadow + crisp pill surface
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.22)';
        ctx.shadowBlur = Math.max(8, Math.round(h * 0.18));
        ctx.shadowOffsetY = Math.max(2, Math.round(h * 0.05));
        ctx.fillStyle = bg || '#ffffff';
        roundRect(ctx, x, y, w, h, rad);
        ctx.fill();
        ctx.restore();
        if (meta && meta.full) {
            ctx.save();
            roundRect(ctx, x + p, y + p, w - p * 2, h - p * 2, Math.max(4, rad - p));
            ctx.clip();
            drawContainImg(ctx, img, x + p, y + p, w - p * 2, h - p * 2);
            ctx.restore();
        } else {
            drawContainImg(ctx, img, x + p, y + p, w - p * 2, h - p * 2);
        }
        // Subtle crisp sticker edge so every logo pops cleanly on both dark & light themes
        ctx.save();
        ctx.strokeStyle = typeof bd === 'string' ? bd : 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(2, Math.round(h * 0.028));
        roundRect(ctx, x, y, w, h, rad);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        ctx.lineWidth = Math.max(1, Math.round(h * 0.012));
        roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(2, rad - 1));
        ctx.stroke();
        ctx.restore();
        return true;
    }

    function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
        const words = String(text || '').split(/\s+/);
        let line = '', row = 0;
        for (let i = 0; i < words.length; i++) {
            const test = line ? line + ' ' + words[i] : words[i];
            if (ctx.measureText(test).width > maxW && line) {
                ctx.fillText(line, x, y + row * lineH);
                row++;
                line = words[i];
                if (maxLines && row >= maxLines - 1) break;
            } else line = test;
        }
        if (line && (!maxLines || row < maxLines)) ctx.fillText(line, x, y + row * lineH);
    }

    function fitText(ctx, text, x, y, maxW, baseSize, weight, family, minSize) {
        const s = String(text || '');
        let sz = baseSize;
        const min = minSize || Math.max(12, baseSize * 0.45);
        while (sz > min) {
            ctx.font = weight + ' ' + sz + 'px ' + (family || FONT);
            if (ctx.measureText(s).width <= maxW) break;
            sz -= 1;
        }
        ctx.font = weight + ' ' + sz + 'px ' + (family || FONT);
        ctx.fillText(s, x, y, maxW);
        return sz;
    }

    function drawWatermark(ctx, w, h) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-0.42);
        const sz = Math.max(24, Math.round(Math.min(w, h) * 0.058));
        ctx.font = '800 ' + sz + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = 'KARATAPRO • HAKIKI TU';
        const stepX = sz * 10.2, stepY = sz * 3.4;
        // Dual-tone halo ensures watermark stays unmistakably visible on BOTH dark & light designs
        for (let y = -h * 1.15; y <= h * 1.15; y += stepY) {
            for (let x = -w * 1.15; x <= w * 1.15; x += stepX) {
                const ox = (Math.round(y / stepY) % 2) ? stepX * 0.5 : 0;
                ctx.lineWidth = Math.max(2, Math.round(sz * 0.09));
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
                ctx.strokeText(label, x + ox, y);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
                ctx.fillText(label, x + ox, y);
            }
        }
        ctx.restore();
    }

    async function renderQrCanvas(payload, size, dark, ecc) {
        const c = document.createElement('canvas');
        if (!window.QRCode || !window.QRCode.toCanvas) return null;
        try {
            await window.QRCode.toCanvas(c, payload, {
                width: Math.max(480, Math.round(size * 2.2)),
                margin: 2,
                errorCorrectionLevel: ecc || 'Q',
                color: { dark: dark || '#0f172a', light: '#ffffff' }
            });
            return c;
        } catch (e) {
            return null;
        }
    }

    function drawQrFrame(ctx, qrCv, x, y, size, accentColor, label) {
        const pad = Math.max(10, Math.round(size * 0.055));
        const lblH = label ? Math.max(22, Math.round(size * 0.13)) : 0;
        const fx = x - pad, fy = y - pad, fw = size + pad * 2, fh = size + pad * 2 + lblH;
        const br = Math.max(14, Math.round(size * 0.075));

        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.12)';
        ctx.shadowBlur = Math.max(10, size * 0.05);
        ctx.shadowOffsetY = Math.max(4, size * 0.02);
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, fx, fy, fw, fh, br); ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = Math.max(2, Math.round(size * 0.008));
        roundRect(ctx, fx, fy, fw, fh, br); ctx.stroke();

        // Corner scan brackets
        const bl = Math.max(16, Math.round(size * 0.11));
        const lw = Math.max(3, Math.round(size * 0.017));
        const bx = x - Math.round(pad * 0.45), by = y - Math.round(pad * 0.45);
        const bw = size + Math.round(pad * 0.9), bh = size + Math.round(pad * 0.9);
        ctx.save();
        ctx.strokeStyle = accentColor || '#0f766e';
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        // TL
        ctx.moveTo(bx, by + bl); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by);
        // TR
        ctx.moveTo(bx + bw - bl, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bl);
        // BL
        ctx.moveTo(bx, by + bh - bl); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bl, by + bh);
        // BR
        ctx.moveTo(bx + bw - bl, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - bl);
        ctx.stroke();
        ctx.restore();

        if (qrCv) {
            enableHD(ctx);
            ctx.drawImage(qrCv, x, y, size, size);
        }
        if (label) {
            ctx.fillStyle = accentColor || '#0f172a';
            ctx.font = '800 ' + Math.max(11, Math.round(lblH * 0.52)) + 'px ' + FONT;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, fx + fw / 2, y + size + pad * 0.6 + lblH * 0.45);
        }
    }

    function buildPaymentQr(net, num, name, city) {
        const cleanNum = String(num || '').replace(/\D/g, '');
        if (!cleanNum) return 'KARATAPRO:' + net;
        if (typeof stkTipsPayload === 'function' && typeof STK_TIPS !== 'undefined' && STK_TIPS[net]) {
            try { return stkTipsPayload(net, cleanNum, name || 'WAKALA', { city: city || 'TANZANIA' }); }
            catch (e) {}
        }
        return net.toUpperCase() + ' | ' + cleanNum + ' | ' + String(name || 'WAKALA').toUpperCase();
    }

    /* Download blob helper reusing existing download modal */
    async function saveCustomBlob(blob, fname) {
        if (typeof openDl === 'function' && typeof saveBlob === 'function') {
            openDl();
            try {
                const how = await saveBlob(blob, fname);
                if (typeof animateDl === 'function') await animateDl(blob.size);
                const bg = $('dlBackdrop');
                if (how === 'cancelled') {
                    if (typeof dlShowActions === 'function') dlShowActions(blob, fname);
                    bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                    $('dlTitle').textContent = 'Imeghairiwa';
                    $('dlNote').textContent = 'Bonyeza Download tena ukitaka kuhifadhi.';
                } else if (how === 'fail') {
                    bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                    $('dlTitle').textContent = 'Imeshindwa kuhifadhi';
                } else {
                    if (typeof dlShowActions === 'function') dlShowActions(blob, fname);
                    bg.classList.add('done');
                    $('dlTitle').textContent = how === 'shared' ? 'Imehifadhiwa' : 'Imepakuliwa';
                    $('dlNote').textContent = fname + ' (' + (blob.size / 1024).toFixed(1) + ' KB)';
                }
            } catch (e) {
                const bg = $('dlBackdrop');
                bg.classList.add('fail'); $('dlBar').classList.remove('busy');
                $('dlTitle').textContent = 'Imeshindwa kupakua';
            }
            return;
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
    }

    function drawCutBox(ctx, x, y, w, h, col) {
        ctx.save();
        ctx.strokeStyle = col || '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
    }

    /* ==================== COIN GATE / UNLOCK ==================== */
    function costText(k) {
        if (FREE_PREVIEW()) return 'Bure';
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin) return 'Bure';
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.isUnlimited) return 'Unlimited';
        return (typeof kpMinus === 'function') ? kpMinus(k) : '-2 Karata';
    }

    function syncSvcUI(k) {
        const genBtn = $(k + '_gen_btn');
        const dlBar = $(k + '_dl_bar');
        const lockNote = $(k + '_lock_note');
        const unlocked = FREE_PREVIEW() || !!PAID[k];
        if (genBtn) {
            genBtn.style.display = unlocked ? 'none' : '';
            genBtn.textContent = 'Fungua & Pakua ' + SVC_NAMES[k] + (typeof kpGuest === 'function' && kpGuest() ? '' : ' (' + costText(k) + ')');
        }
        if (dlBar) dlBar.style.display = unlocked ? 'flex' : 'none';
        if (lockNote) lockNote.style.display = unlocked ? 'none' : 'block';
        const stage = $(k + '-panel') && $(k + '-panel').querySelector('.sp-preview-stage');
        if (stage) stage.classList.toggle('is-locked', !unlocked);
    }

    let lastAcctKey = null;
    window.spRefreshBtnLabels = function () {
        if (FREE_PREVIEW()) Object.keys(SVC_NAMES).forEach(k => { PAID[k] = true; });
        Object.keys(SVC_NAMES).forEach(syncSvcUI);
        const curKey = (typeof currentUser !== 'undefined' && currentUser && currentUser.id != null)
            ? String(currentUser.id) : '__guest__';
        if (curKey !== lastAcctKey) {
            lastAcctKey = curKey;
            idUpdateAcctBadge();
            idRender(!PAID.idcard);
        }
    };

    async function unlockSvc(k, label, rerenderFn) {
        if (FREE_PREVIEW()) {
            PAID[k] = true;
            syncSvcUI(k);
            if (rerenderFn) await rerenderFn();
            return true;
        }
        if (typeof currentUser === 'undefined' || !currentUser) {
            if (typeof openAuthModal === 'function') openAuthModal('register');
            return false;
        }
        if (PAID[k]) return true;
        const btn = $(k + '_gen_btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Inachakata...'; }
        try {
            const res = await fetch('/api/documents/generate', {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                credentials: 'include',
                body: JSON.stringify({ docType: k, docLabel: label || SVC_NAMES[k] })
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.maintenance && typeof kpMaintCheck === 'function') kpMaintCheck();
                notice(data.error || 'Salio halitoshi.', 'error');
                if (res.status === 402 && typeof switchView === 'function') switchView('wallet');
                return false;
            }
            if (data.user) {
                currentUser = data.user;
                if (typeof cacheUser === 'function') cacheUser(currentUser);
                if (typeof updateUserUI === 'function') updateUserUI();
                if (typeof refreshProfile === 'function') refreshProfile();
            }
            PAID[k] = true;
            syncSvcUI(k);
            if (rerenderFn) await rerenderFn();
            notice(data.message || (SVC_NAMES[k] + ' imefunguliwa! Pakua sasa.'), 'success');
            return true;
        } catch (e) {
            notice('Mtandao umekataa. Jaribu tena.', 'error');
            return false;
        } finally {
            if (btn) { btn.disabled = false; syncSvcUI(k); }
        }
    }

    function resetPaid(k, rerenderFn) {
        PAID[k] = FREE_PREVIEW();
        syncSvcUI(k);
        if (rerenderFn) rerenderFn();
    }

    function setSeg(container, attr, value) {
        if (!container) return;
        container.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.getAttribute(attr) === value));
    }

    /* =====================================================================
       1. NAKALA YA KADI PRO (cardcopy) — Auto-Detect, 4-Corner Perspective Warp,
          Adaptive Shadow Removal, Sharpening, Exact CR80 & 4-Up A4 Print Studio
       ===================================================================== */
    const CC_DEFAULT_CORNERS = () => [[0.03, 0.03], [0.97, 0.03], [0.97, 0.97], [0.03, 0.97]];
    const CC_FULL_CORNERS = () => [[0, 0], [1, 0], [1, 1], [0, 1]];
    const CC = {
        type: 'Mpiga Kura', layout: 'stack', filter: 'magic', scale: 1,
        front: null, back: null,
        idF: 0, idB: 0,
        rotF: 0, rotB: 0,
        cornersF: CC_DEFAULT_CORNERS(),
        cornersB: CC_DEFAULT_CORNERS(),
        cacheF: { key: '', cv: null },
        cacheB: { key: '', cv: null },
        stamp: ''
    };

    function ccCloneCorners(c) { return c.map(p => [p[0], p[1]]); }
    function ccCornersKey(c) { return c.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join('|'); }

    function ccRotateCanvas(im, rot, maxSide) {
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const swap = (rot % 180) !== 0;
        const rw = swap ? ih : iw, rh = swap ? iw : ih;
        const sc = maxSide ? Math.min(1, maxSide / Math.max(rw, rh)) : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(rw * sc));
        c.height = Math.max(1, Math.round(rh * sc));
        const x = enableHD(c.getContext('2d'));
        x.translate(c.width / 2, c.height / 2);
        x.rotate(rot * Math.PI / 180);
        x.drawImage(im, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc);
        return c;
    }

    /* Order 4 arbitrary points uniquely into [TL, TR, BR, BL] clockwise */
    function ccOrderQuad(pts) {
        const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) * 0.25;
        const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
        const sorted = pts.slice().sort((a, b) =>
            Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)
        );
        // Find top-left index (minimum x + y) and rotate array so it is index 0
        let tlIdx = 0, minSum = Infinity;
        for (let i = 0; i < 4; i++) {
            const s = sorted[i][0] + sorted[i][1];
            if (s < minSum) { minSum = s; tlIdx = i; }
        }
        return [
            sorted[tlIdx],
            sorted[(tlIdx + 1) % 4],
            sorted[(tlIdx + 2) % 4],
            sorted[(tlIdx + 3) % 4]
        ];
    }

    function ccQuadArea(q) {
        let a = 0;
        for (let i = 0; i < 4; i++) {
            const p = q[i], n = q[(i + 1) % 4];
            a += p[0] * n[1] - n[0] * p[1];
        }
        return Math.abs(a) * 0.5;
    }

    function ccIsConvexQuad(q) {
        let sign = 0;
        for (let i = 0; i < 4; i++) {
            const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
            const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
            if (Math.abs(cross) < 1e-6) return false;
            const s = cross > 0 ? 1 : -1;
            if (sign === 0) sign = s;
            else if (sign !== s) return false;
        }
        return true;
    }

    /* Smart card edge detector: combines border background color delta + luminance gradient */
    function ccDetectCardCorners(im, rot) {
        try {
            const work = ccRotateCanvas(im, rot, 320);
            const W = work.width, H = work.height;
            const ctx = work.getContext('2d', { willReadFrequently: true });
            const d = ctx.getImageData(0, 0, W, H).data;

            // Sample outer border pixels to estimate tabletop/background color
            const rs = [], gs = [], bs = [];
            const add = (px, py) => {
                const i = (py * W + px) * 4;
                rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]);
            };
            const strip = Math.max(3, Math.round(Math.min(W, H) * 0.03));
            for (let x = 0; x < W; x += 2) { add(x, strip); add(x, H - 1 - strip); }
            for (let y = 0; y < H; y += 2) { add(strip, y); add(W - 1 - strip, y); }
            rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
            const mid = rs.length >> 1;
            const bgR = rs[mid], bgG = gs[mid], bgB = bs[mid];

            // Build foreground probability mask based on color difference from border
            const fg = new Uint8Array(W * H);
            const diffs = [];
            for (let i = 0; i < W * H; i += 4) {
                const p = i * 4;
                diffs.push(Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB));
            }
            diffs.sort((a, b) => a - b);
            const p75 = diffs[Math.floor(diffs.length * 0.72)] || 24;
            const thr = Math.max(22, Math.min(72, p75 * 0.62));
            let count = 0;
            for (let i = 0; i < W * H; i++) {
                const p = i * 4;
                const dd = Math.hypot(d[p] - bgR, d[p + 1] - bgG, d[p + 2] - bgB);
                if (dd >= thr) { fg[i] = 1; count++; }
            }

            // If mask covers too little or almost everything, try Sobel edge fallback
            let bestTL = null, bestTR = null, bestBR = null, bestBL = null;
            const useColor = count > W * H * 0.12 && count < W * H * 0.90;

            if (useColor) {
                // Find largest 4-connected foreground component
                const vis = new Uint8Array(W * H);
                const queue = new Int32Array(W * H);
                let bestSize = 0, bestPts = null;
                for (let i = 0; i < W * H; i++) {
                    if (!fg[i] || vis[i]) continue;
                    let head = 0, tail = 0;
                    queue[tail++] = i; vis[i] = 1;
                    while (head < tail) {
                        const idx = queue[head++];
                        const x = idx % W, y = (idx - x) / W;
                        if (x > 0 && fg[idx - 1] && !vis[idx - 1]) { vis[idx - 1] = 1; queue[tail++] = idx - 1; }
                        if (x < W - 1 && fg[idx + 1] && !vis[idx + 1]) { vis[idx + 1] = 1; queue[tail++] = idx + 1; }
                        if (y > 0 && fg[idx - W] && !vis[idx - W]) { vis[idx - W] = 1; queue[tail++] = idx - W; }
                        if (y < H - 1 && fg[idx + W] && !vis[idx + W]) { vis[idx + W] = 1; queue[tail++] = idx + W; }
                    }
                    if (tail > bestSize) {
                        bestSize = tail;
                        bestPts = queue.slice(0, tail);
                    }
                }
                if (bestPts && bestSize > W * H * 0.13 && bestSize < W * H * 0.92) {
                    let minSum = Infinity, maxSum = -Infinity, minDiff = Infinity, maxDiff = -Infinity;
                    for (let k = 0; k < bestPts.length; k++) {
                        const idx = bestPts[k];
                        const x = idx % W, y = (idx - x) / W;
                        const s = x + y, df = x - y;
                        if (s < minSum) { minSum = s; bestTL = [x / W, y / H]; }
                        if (s > maxSum) { maxSum = s; bestBR = [x / W, y / H]; }
                        if (df < minDiff) { minDiff = df; bestBL = [x / W, y / H]; }
                        if (df > maxDiff) { maxDiff = df; bestTR = [x / W, y / H]; }
                    }
                }
            }

            if (bestTL && bestTR && bestBR && bestBL) {
                const q = ccOrderQuad([bestTL, bestTR, bestBR, bestBL]);
                const area = ccQuadArea(q);
                if (ccIsConvexQuad(q) && area >= 0.16 && area <= 0.94) {
                    // Tiny gentle outward breathing room (1%) so rounded edges never clip text
                    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) * 0.25;
                    const cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) * 0.25;
                    return q.map(p => [
                        Math.max(0, Math.min(1, cx + (p[0] - cx) * 1.015)),
                        Math.max(0, Math.min(1, cy + (p[1] - cy) * 1.015))
                    ]);
                }
            }
        } catch (e) {}
        return CC_DEFAULT_CORNERS();
    }

    /* Solve 8x8 homography matrix mapping dst quad -> src quad via Gaussian elimination */
    function ccSolveHomography(dst, src) {
        const A = [];
        const b = [];
        for (let i = 0; i < 4; i++) {
            const x = dst[i][0], y = dst[i][1];
            const u = src[i][0], v = src[i][1];
            A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
            b.push(u);
            A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
            b.push(v);
        }
        const n = 8;
        for (let i = 0; i < n; i++) {
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
            }
            const tmp = A[i]; A[i] = A[maxRow]; A[maxRow] = tmp;
            const tb = b[i]; b[i] = b[maxRow]; b[maxRow] = tb;
            const piv = A[i][i];
            if (Math.abs(piv) < 1e-10) return null;
            for (let k = i + 1; k < n; k++) {
                const f = A[k][i] / piv;
                for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
                b[k] -= f * b[i];
            }
        }
        const h = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            let sum = b[i];
            for (let j = i + 1; j < n; j++) sum -= A[i][j] * h[j];
            h[i] = sum / A[i][i];
        }
        return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
    }

    /* Projective inverse warp with bilinear sampling -> ultra-crisp flat CR80 rectangle */
    function ccWarpPerspective(srcCv, corners, outW, outH) {
        const sw = srcCv.width, sh = srcCv.height;
        const sctx = srcCv.getContext('2d', { willReadFrequently: true });
        const sd = sctx.getImageData(0, 0, sw, sh).data;
        const srcPts = corners.map(p => [p[0] * (sw - 1), p[1] * (sh - 1)]);
        const dstPts = [[0, 0], [outW - 1, 0], [outW - 1, outH - 1], [0, outH - 1]];
        const H = ccSolveHomography(dstPts, srcPts);

        const out = document.createElement('canvas');
        out.width = outW; out.height = outH;
        const ox = enableHD(out.getContext('2d'));
        if (!H) {
            ox.fillStyle = '#fff'; ox.fillRect(0, 0, outW, outH);
            drawContainImg(ox, srcCv, 0, 0, outW, outH);
            return out;
        }
        const img = ox.createImageData(outW, outH);
        const od = img.data;
        const h0 = H[0], h1 = H[1], h2 = H[2], h3 = H[3], h4 = H[4], h5 = H[5], h6 = H[6], h7 = H[7];
        const maxX = sw - 1.001, maxY = sh - 1.001;

        for (let y = 0; y < outH; y++) {
            const ry1 = h1 * y + h2, ry4 = h4 * y + h5, ry7 = h7 * y + 1;
            let op = y * outW * 4;
            for (let x = 0; x < outW; x++) {
                const denom = h6 * x + ry7;
                let u = (h0 * x + ry1) / denom;
                let v = (h3 * x + ry4) / denom;
                if (u < 0) u = 0; else if (u > maxX) u = maxX;
                if (v < 0) v = 0; else if (v > maxY) v = maxY;
                const x0 = u | 0, y0 = v | 0;
                const fx = u - x0, fy = v - y0;
                const ifx = 1 - fx, ify = 1 - fy;
                const w00 = ifx * ify, w10 = fx * ify, w01 = ifx * fy, w11 = fx * fy;
                const i00 = (y0 * sw + x0) * 4;
                const i10 = i00 + 4;
                const i01 = i00 + sw * 4;
                const i11 = i01 + 4;
                od[op]     = sd[i00]     * w00 + sd[i10]     * w10 + sd[i01]     * w01 + sd[i11]     * w11;
                od[op + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
                od[op + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
                od[op + 3] = 255;
                op += 4;
            }
        }
        ox.putImageData(img, 0, 0);
        return out;
    }

    /* Balanced local illumination map — ignores dark portrait pixels so no bright glare halo appears! */
    function ccBuildIllumMap(d, W, H) {
        const bw = Math.max(24, Math.round(W / 6));
        const bh = Math.max(16, Math.round(H / 6));
        const lum = new Float32Array(bw * bh);
        let sum = 0, cnt = 0;
        for (let y = 0; y < bh; y++) {
            const sy = Math.min(H - 1, Math.floor(y * H / bh));
            for (let x = 0; x < bw; x++) {
                const sx = Math.min(W - 1, Math.floor(x * W / bw));
                const p = (sy * W + sx) * 4;
                const l = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
                lum[y * bw + x] = l;
                if (l > 110) { sum += l; cnt++; }
            }
        }
        const globalAvg = cnt > 0 ? Math.max(155, sum / cnt) : 190;
        // Replace dark portrait/suit pixels with global card brightness before blurring so faces don't trigger white glare!
        for (let i = 0; i < lum.length; i++) {
            if (lum[i] < globalAvg * 0.72) lum[i] = globalAvg;
        }
        const blur = (src, r) => {
            const tmp = new Float32Array(bw * bh);
            const dst = new Float32Array(bw * bh);
            for (let y = 0; y < bh; y++) {
                let s = 0, c = 0;
                const row = y * bw;
                for (let x = 0; x <= Math.min(bw - 1, r); x++) { s += src[row + x]; c++; }
                for (let x = 0; x < bw; x++) {
                    tmp[row + x] = s / c;
                    const xAdd = x + r + 1, xSub = x - r;
                    if (xAdd < bw) { s += src[row + xAdd]; c++; }
                    if (xSub >= 0) { s -= src[row + xSub]; c--; }
                }
            }
            for (let x = 0; x < bw; x++) {
                let s = 0, c = 0;
                for (let y = 0; y <= Math.min(bh - 1, r); y++) { s += tmp[y * bw + x]; c++; }
                for (let y = 0; y < bh; y++) {
                    dst[y * bw + x] = s / c;
                    const yAdd = y + r + 1, ySub = y - r;
                    if (yAdd < bh) { s += tmp[yAdd * bw + x]; c++; }
                    if (ySub >= 0) { s -= tmp[ySub * bw + x]; c--; }
                }
            }
            return dst;
        };
        const r = Math.max(8, Math.round(Math.min(bw, bh) * 0.28));
        return { map: blur(blur(lum, r), Math.max(5, r >> 1)), bw, bh, globalAvg };
    }

    function ccUnsharpMask(d, W, H, amount) {
        if (amount <= 0) return;
        const k = amount * 0.0085; // crisp yet natural (zero halo)
        const src = new Uint8ClampedArray(d);
        for (let y = 1; y < H - 1; y++) {
            const row = y * W * 4;
            for (let x = 1; x < W - 1; x++) {
                const i = row + x * 4;
                for (let c = 0; c < 3; c++) {
                    const center = src[i + c];
                    const avg = (src[i - 4 + c] + src[i + 4 + c] + src[i - W * 4 + c] + src[i + W * 4 + c]) * 0.25;
                    const v = center + (center - avg) * k;
                    d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
                }
            }
        }
    }

    function ccEnhanceCard(cv, filter, br, ct, sharp) {
        const W = cv.width, H = cv.height;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, W, H);
        const d = img.data;
        const cFac = (259 * (ct + 255)) / (255 * (259 - ct));
        const brAdd = br * 1.6;

        if (filter === 'magic' || filter === 'bw' || filter === 'copy') {
            const { map, bw, bh } = ccBuildIllumMap(d, W, H);
            const blend = filter === 'magic' ? 0.38 : filter === 'bw' ? 0.72 : 0.62;
            const targetW = filter === 'magic' ? 224 : 234;
            const maxGain = filter === 'magic' ? 1.24 : 1.42;
            const minGain = 0.90;
            for (let y = 0; y < H; y++) {
                const by = Math.min(bh - 1, Math.floor(y * bh / H));
                const bRow = by * bw;
                for (let x = 0; x < W; x++) {
                    const bx = Math.min(bw - 1, Math.floor(x * bw / W));
                    const localBg = Math.max(158, map[bRow + bx]);
                    const p = (y * W + x) * 4;
                    const rawGain = Math.max(minGain, Math.min(maxGain, targetW / localBg));
                    const gain = 1 - blend + blend * rawGain;
                    let r = d[p] * gain + brAdd;
                    let g = d[p + 1] * gain + brAdd;
                    let b = d[p + 2] * gain + brAdd;
                    r = cFac * (r - 128) + 128;
                    g = cFac * (g - 128) + 128;
                    b = cFac * (b - 128) + 128;

                    if (filter === 'magic') {
                        // Balanced studio color — zero blown-out highlights, preserves portraits & holograms!
                        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        r = lum + (r - lum) * 1.08;
                        g = lum + (g - lum) * 1.08;
                        b = lum + (b - lum) * 1.08;
                        // Gentle highlight protection so white doesn't blind
                        if (r > 246) r = 246 + (r - 246) * 0.25;
                        if (g > 246) g = 246 + (g - 246) * 0.25;
                        if (b > 246) b = 246 + (b - 246) * 0.25;
                    } else if (filter === 'bw') {
                        // Smooth S-curve monochrome scanner preserving facial midtones cleanly
                        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        if (lum > 228) lum = 252;
                        else if (lum < 56) lum = lum * 0.65;
                        else {
                            const t = (lum - 56) / (228 - 56);
                            lum = Math.round(36 + (t * t * (3 - 2 * t)) * 216);
                        }
                        r = g = b = lum;
                    } else {
                        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
                        lum = (lum - 128) * 1.12 + 132;
                        r = g = b = lum;
                    }
                    d[p]     = r < 0 ? 0 : r > 255 ? 255 : r;
                    d[p + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
                    d[p + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
                }
            }
        } else if (br !== 0 || ct !== 0) {
            for (let i = 0; i < d.length; i += 4) {
                let r = cFac * (d[i] + brAdd - 128) + 128;
                let g = cFac * (d[i + 1] + brAdd - 128) + 128;
                let b = cFac * (d[i + 2] + brAdd - 128) + 128;
                d[i]     = r < 0 ? 0 : r > 255 ? 255 : r;
                d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
                d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
            }
        }

        ccUnsharpMask(d, W, H, sharp);
        ctx.putImageData(img, 0, 0);
        return cv;
    }

    function ccGetProcessed(side, br, ct, sharp) {
        const im = side === 'f' ? CC.front : CC.back;
        if (!im) return null;
        const id = side === 'f' ? CC.idF : CC.idB;
        const rot = side === 'f' ? CC.rotF : CC.rotB;
        const corners = side === 'f' ? CC.cornersF : CC.cornersB;
        const key = [id, rot, ccCornersKey(corners), CC.filter, br, ct, sharp].join('#');
        const slot = side === 'f' ? CC.cacheF : CC.cacheB;
        if (slot.cv && slot.key === key) return slot.cv;

        const rotCv = ccRotateCanvas(im, rot, 2000);
        const warped = ccWarpPerspective(rotCv, corners, 1600, 1010); // Ultra-sharp supersampled CR80!
        ccEnhanceCard(warped, CC.filter, br, ct, sharp);
        slot.key = key;
        slot.cv = warped;
        return warped;
    }

    function ccDrawStamp(ctx, x, y, w, h, stampText) {
        const txt = String(stampText || '').trim().toUpperCase();
        if (!txt) return;
        ctx.save();
        roundRect(ctx, x, y, w, h, Math.round(h * 0.052));
        ctx.clip();
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(-0.34);
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(3, w * 0.004);
        const fSz = Math.max(22, Math.min(54, Math.round(w * 0.044)));
        ctx.font = '900 ' + fSz + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = Math.min(w * 0.92, ctx.measureText(txt).width + 38);
        roundRect(ctx, -tw / 2, -fSz * 0.85, tw, fSz * 1.7, 10);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillText(txt, 0, 1, w * 0.86);
        ctx.restore();
    }

    function ccSyncSlots() {
        const br = Number(val('cc_br', 0));
        const ct = Number(val('cc_ct', 8));
        const sh = Number(val('cc_sh', 28));
        ['f', 'b'].forEach(side => {
            const im = side === 'f' ? CC.front : CC.back;
            const slot = $('cc_slot_' + side);
            const thumb = $('cc_thumb_' + side);
            const has = !!im;
            if (slot) slot.classList.toggle('has-img', has);
            ['cc_crop_btn_', 'cc_rot_btn_', 'cc_clr_btn_'].forEach(pre => {
                const b = $(pre + side);
                if (b) b.disabled = !has;
            });
            if (has && thumb) {
                const p = ccGetProcessed(side, br, ct, sh);
                if (p) thumb.src = p.toDataURL('image/jpeg', 0.84);
            } else if (thumb) {
                thumb.removeAttribute('src');
            }
        });
    }

    function ccRender(withWm) {
        const cv = $('cc_canvas'); if (!cv) return;
        const W = 2480, H = 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        const br = Number(val('cc_br', 0));
        const ct = Number(val('cc_ct', 8));
        const sh = Number(val('cc_sh', 28));
        const showCut = chk('cc_cut');
        const showLbl = chk('cc_lbl');
        const useRound = $('cc_round') ? chk('cc_round') : true;
        const useBorder = $('cc_border') ? chk('cc_border') : true;
        const stampTxt = val('cc_stamp', '');
        const label = CC.type || 'KADI';
        const reqScale = Number(CC.scale) || 1;

        const pF = ccGetProcessed('f', br, ct, sh);
        const pB = ccGetProcessed('b', br, ct, sh);

        if (showLbl) {
            ctx.fillStyle = '#0f172a';
            ctx.font = '800 44px ' + FONT;
            ctx.textAlign = 'center';
            ctx.fillText('NAKALA YA ' + label.toUpperCase(), W / 2, 148);
            ctx.fillStyle = '#64748b';
            ctx.font = '600 24px ' + FONT;
            ctx.fillText('300 DPI A4 Ready  •  ' + ({ magic: 'Rangi Safi', bw: 'Nyeusi Safi', copy: 'Mashine Copy', orig: 'Asili' }[CC.filter] || ''), W / 2, 198);
        }

        const drawSlot = (proc, x, y, w, h, title) => {
            const rad = useRound ? Math.round(h * 0.052) : 0;
            if (showCut) drawCutBox(ctx, x - 12, y - 12, w + 24, h + 24, '#64748b');
            if (proc) {
                ctx.save();
                roundRect(ctx, x, y, w, h, rad);
                ctx.clip();
                ctx.fillStyle = '#fff';
                ctx.fillRect(x, y, w, h);
                ctx.drawImage(proc, x, y, w, h);
                ctx.restore();
                if (useBorder) {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
                    ctx.lineWidth = 3;
                    roundRect(ctx, x, y, w, h, rad);
                    ctx.stroke();
                    ctx.restore();
                }
                if (stampTxt) ccDrawStamp(ctx, x, y, w, h, stampTxt);
            } else {
                ctx.save();
                ctx.fillStyle = '#f8fafc';
                roundRect(ctx, x, y, w, h, rad); ctx.fill();
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]);
                roundRect(ctx, x + 2, y + 2, w - 4, h - 4, rad); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 ' + Math.max(26, Math.round(w * 0.036)) + 'px ' + FONT;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(title, x + w / 2, y + h / 2 - 18);
                ctx.font = '600 ' + Math.max(18, Math.round(w * 0.024)) + 'px ' + FONT;
                ctx.fillText('Pakia picha hapa', x + w / 2, y + h / 2 + 28);
                ctx.restore();
            }
        };

        const BASE_W = 1011, BASE_H = 638;
        let usedDesc = '';

        if (CC.layout === 'stack') {
            const cw = 1920;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const x = Math.round((W - cw) / 2);
            const gapY = showLbl ? 200 : 140;
            const totalH = ch * 2 + gapY;
            const startY = Math.max(showLbl ? 340 : 140, Math.round((H - totalH) / 2) + (showLbl ? 35 : 0));
            if (showLbl) {
                ctx.fillStyle = '#334155'; ctx.font = '800 32px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('MBELE (FRONT)', W / 2, startY - 42);
                ctx.fillText('NYUMA (BACK)', W / 2, startY + ch + gapY - 42);
            }
            drawSlot(pF, x, startY, cw, ch, 'MBELE (FRONT)');
            drawSlot(pB, x, startY + ch + gapY, cw, ch, 'NYUMA (BACK)');
            usedDesc = 'Juu / Chini · Kubwa (190% CR80)';
        } else if (CC.layout === 'side') {
            const cw = 1120;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 80;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const y = Math.round((H - ch) / 2);
            if (showLbl) {
                ctx.fillStyle = '#334155'; ctx.font = '800 30px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('MBELE (FRONT)', startX + cw / 2, y - 40);
                ctx.fillText('NYUMA (BACK)', startX + cw + gapX + cw / 2, y - 40);
            }
            drawSlot(pF, startX, y, cw, ch, 'MBELE');
            drawSlot(pB, startX + cw + gapX, y, cw, ch, 'NYUMA');
            usedDesc = 'Pembeni · Kubwa';
        } else if (CC.layout === 'double') {
            const cw = 1110;
            const ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 90;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const y1 = Math.round(H * 0.285 - ch / 2);
            const y2 = Math.round(H * 0.725 - ch / 2);
            if (showLbl) {
                ctx.fillStyle = '#475569'; ctx.font = '800 26px ' + FONT; ctx.textAlign = 'center';
                ctx.fillText('NAKALA 1 · MBELE', startX + cw / 2, y1 - 34);
                ctx.fillText('NAKALA 1 · NYUMA', startX + cw + gapX + cw / 2, y1 - 34);
                ctx.fillText('NAKALA 2 · MBELE', startX + cw / 2, y2 - 34);
                ctx.fillText('NAKALA 2 · NYUMA', startX + cw + gapX + cw / 2, y2 - 34);
            }
            drawSlot(pF, startX, y1, cw, ch, 'MBELE 1');
            drawSlot(pB, startX + cw + gapX, y1, cw, ch, 'NYUMA 1');
            drawSlot(pF, startX, y2, cw, ch, 'MBELE 2');
            drawSlot(pB, startX + cw + gapX, y2, cw, ch, 'NYUMA 2');
            if (showCut) {
                ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.setLineDash([22, 16]);
                ctx.beginPath(); ctx.moveTo(90, H / 2); ctx.lineTo(W - 90, H / 2); ctx.stroke(); ctx.restore();
            }
            usedDesc = 'Nakala 2 · Kubwa';
        } else {
            // QUAD: 4 complete Front+Back sets filling A4 cleanly!
            const cw = 1090, ch = Math.round(cw * BASE_H / BASE_W);
            const gapX = 90, gapY = 86;
            const startX = Math.round((W - (cw * 2 + gapX)) / 2);
            const totalH = ch * 4 + gapY * 3;
            const startY = Math.max(showLbl ? 250 : 90, Math.round((H - totalH) / 2) + (showLbl ? 42 : 0));
            for (let r = 0; r < 4; r++) {
                const ry = startY + r * (ch + gapY);
                drawSlot(pF, startX, ry, cw, ch, 'MBELE ' + (r + 1));
                drawSlot(pB, startX + cw + gapX, ry, cw, ch, 'NYUMA ' + (r + 1));
                if (showCut && r < 3) {
                    const midY = ry + ch + gapY / 2;
                    ctx.save(); ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5; ctx.setLineDash([18, 14]);
                    ctx.beginPath(); ctx.moveTo(90, midY); ctx.lineTo(W - 90, midY); ctx.stroke(); ctx.restore();
                }
            }
            usedDesc = 'Nakala 4 (A4 Kubwa)';
        }

        if (showLbl) {
            ctx.fillStyle = '#94a3b8'; ctx.font = '600 24px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('A4 Ready · 210 × 297 mm · Kata kwenye mistari ya nukta', W / 2, H - 88);
        }
        if ($('cc_meta')) $('cc_meta').textContent = 'A4 Portrait · 210 × 297 mm · ' + usedDesc;

        if (withWm && !PAID.cardcopy) drawWatermark(ctx, W, H);
    }

    /* -------- 4-Corner Perspective Cropper Modal Logic -------- */
    const CROP = { side: 'f', rot: 0, workCv: null, corners: CC_DEFAULT_CORNERS(), dragIdx: -1 };

    function ccCropUpdateOverlay() {
        const cv = $('cc_crop_cv');
        const stage = $('cc_stage');
        const svg = $('cc_quad_svg');
        const poly = $('cc_quad_poly');
        const mask = $('cc_quad_mask');
        if (!cv || !stage || !svg || !poly || !mask) return;
        const w = cv.clientWidth || cv.width;
        const h = cv.clientHeight || cv.height;
        svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        const pts = CROP.corners.map(p => [p[0] * w, p[1] * h]);
        poly.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
        const outer = 'M0,0 H' + w + ' V' + h + ' H0 Z ';
        const inner = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1) +
                      ' L' + pts[1][0].toFixed(1) + ',' + pts[1][1].toFixed(1) +
                      ' L' + pts[2][0].toFixed(1) + ',' + pts[2][1].toFixed(1) +
                      ' L' + pts[3][0].toFixed(1) + ',' + pts[3][1].toFixed(1) + ' Z';
        mask.setAttribute('d', outer + inner);
        stage.querySelectorAll('.cc-handle').forEach(el => {
            const idx = Number(el.dataset.i);
            el.style.left = pts[idx][0] + 'px';
            el.style.top = pts[idx][1] + 'px';
        });
    }

    function ccCropDrawLoupe(nx, ny) {
        const loupe = $('cc_loupe');
        const cv = $('cc_crop_cv');
        if (!loupe || !cv || !CROP.workCv) return;
        loupe.style.display = 'block';
        const lx = $('cc_loupe').getContext('2d');
        const S = loupe.width, srcR = Math.round(Math.min(CROP.workCv.width, CROP.workCv.height) * 0.11);
        const cx = nx * CROP.workCv.width, cy = ny * CROP.workCv.height;
        lx.fillStyle = '#020617';
        lx.fillRect(0, 0, S, S);
        lx.drawImage(CROP.workCv, cx - srcR, cy - srcR, srcR * 2, srcR * 2, 0, 0, S, S);
        // Crosshair inside loupe
        lx.strokeStyle = '#2dd4bf';
        lx.lineWidth = 2;
        lx.beginPath();
        lx.moveTo(S / 2 - 18, S / 2); lx.lineTo(S / 2 + 18, S / 2);
        lx.moveTo(S / 2, S / 2 - 18); lx.lineTo(S / 2, S / 2 + 18);
        lx.stroke();
        // Position loupe cleanly above dragged corner (or below if near top edge)
        const w = cv.clientWidth || cv.width;
        const h = cv.clientHeight || cv.height;
        let px = nx * w - 48;
        let py = ny * h - 126;
        if (py < 4) py = ny * h + 32;
        px = Math.max(2, Math.min(w - 98, px));
        loupe.style.left = px + 'px';
        loupe.style.top = py + 'px';
    }

    function ccCropLoadWork() {
        const im = CROP.side === 'f' ? CC.front : CC.back;
        if (!im) return;
        CROP.workCv = ccRotateCanvas(im, CROP.rot, 960);
        const cv = $('cc_crop_cv');
        if (!cv) return;
        cv.width = CROP.workCv.width;
        cv.height = CROP.workCv.height;
        cv.getContext('2d').drawImage(CROP.workCv, 0, 0);
        requestAnimationFrame(ccCropUpdateOverlay);
    }

    window.spCCOpenCrop = side => {
        const im = side === 'f' ? CC.front : CC.back;
        if (!im) { notice('Pakia picha kwanza.', 'error'); return; }
        CROP.side = side;
        CROP.rot = side === 'f' ? CC.rotF : CC.rotB;
        CROP.corners = ccCloneCorners(side === 'f' ? CC.cornersF : CC.cornersB);
        const ttl = $('cc_crop_title');
        if (ttl) ttl.textContent = side === 'f' ? 'Nyoosha & Kata — MBELE' : 'Nyoosha & Kata — NYUMA';
        const modal = $('cc_crop_modal');
        if (modal) modal.classList.add('open');
        ccCropLoadWork();
        setTimeout(ccCropUpdateOverlay, 60);
    };

    window.spCCCloseCrop = () => {
        CROP.dragIdx = -1;
        const loupe = $('cc_loupe'); if (loupe) loupe.style.display = 'none';
        const modal = $('cc_crop_modal'); if (modal) modal.classList.remove('open');
    };

    window.spCCCropAuto = () => {
        const im = CROP.side === 'f' ? CC.front : CC.back;
        if (!im) return;
        CROP.corners = ccDetectCardCorners(im, CROP.rot);
        ccCropUpdateOverlay();
    };

    window.spCCCropFull = () => {
        CROP.corners = CC_FULL_CORNERS();
        ccCropUpdateOverlay();
    };

    window.spCCCropRotate = () => {
        CROP.rot = (CROP.rot + 90) % 360;
        // Rotate normalized corners 90° CW: (x, y) -> (1 - y, x)
        CROP.corners = ccOrderQuad(CROP.corners.map(p => [1 - p[1], p[0]]));
        ccCropLoadWork();
    };

    window.spCCApplyCrop = () => {
        const q = ccOrderQuad(CROP.corners);
        if (!ccIsConvexQuad(q) || ccQuadArea(q) < 0.04) {
            notice('Pembe hazijapangika vizuri. Hakikisha haziingiliani.', 'error');
            return;
        }
        if (CROP.side === 'f') {
            CC.rotF = CROP.rot;
            CC.cornersF = q;
            CC.cacheF.key = '';
        } else {
            CC.rotB = CROP.rot;
            CC.cornersB = q;
            CC.cacheB.key = '';
        }
        spCCCloseCrop();
        ccSyncSlots();
        ccRender(true);
        notice('Kadi imenyoshwa vizuri!', 'success');
    };

    function ccBindCropper() {
        const stage = $('cc_stage');
        const cv = $('cc_crop_cv');
        if (!stage || !cv || stage.dataset.bound) return;
        stage.dataset.bound = '1';

        const moveTo = e => {
            if (CROP.dragIdx < 0) return;
            const rect = cv.getBoundingClientRect();
            const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
            CROP.corners[CROP.dragIdx] = [nx, ny];
            ccCropUpdateOverlay();
            ccCropDrawLoupe(nx, ny);
        };

        stage.querySelectorAll('.cc-handle').forEach(h => {
            h.addEventListener('pointerdown', e => {
                e.preventDefault();
                CROP.dragIdx = Number(h.dataset.i);
                h.classList.add('active');
                try { h.setPointerCapture(e.pointerId); } catch (err) {}
                moveTo(e);
            });
            h.addEventListener('pointermove', moveTo);
            const end = () => {
                if (CROP.dragIdx >= 0) h.classList.remove('active');
                CROP.dragIdx = -1;
                const loupe = $('cc_loupe'); if (loupe) loupe.style.display = 'none';
            };
            h.addEventListener('pointerup', end);
            h.addEventListener('pointercancel', end);
        });
        window.addEventListener('resize', () => {
            const m = $('cc_crop_modal');
            if (m && m.classList.contains('open')) ccCropUpdateOverlay();
        });
    }

    function ccHandleUpload(side, file) {
        return loadFileImg(file).then(im => {
            const detected = ccDetectCardCorners(im, 0);
            if (side === 'f') {
                CC.front = im; CC.idF++; CC.rotF = 0; CC.cornersF = detected; CC.cacheF.key = '';
            } else {
                CC.back = im; CC.idB++; CC.rotB = 0; CC.cornersB = detected; CC.cacheB.key = '';
            }
            ccSyncSlots();
            ccRender(true);
            notice('Picha imepakiwa na kunyoshwa! Gusa "Nyoosha" kurekebisha pembe ikihitajika.', 'success');
        }).catch(err => notice(err.message, 'error'));
    }

    function ccBind() {
        ccBindCropper();
        const upF = $('cc_file_f'), upB = $('cc_file_b');
        if (upF) upF.onchange = e => { const f = e.target.files && e.target.files[0]; if (f) ccHandleUpload('f', f); };
        if (upB) upB.onchange = e => { const f = e.target.files && e.target.files[0]; if (f) ccHandleUpload('b', f); };

        const segType = $('cc_types');
        if (segType) segType.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.type = b.dataset.v; setSeg(segType, 'data-v', CC.type); ccRender(true);
        };
        const segLay = $('cc_layouts');
        if (segLay) segLay.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.layout = b.dataset.v; setSeg(segLay, 'data-v', CC.layout); ccRender(true);
        };
        const segSc = $('cc_scales');
        if (segSc) segSc.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.scale = Number(b.dataset.v) || 1; setSeg(segSc, 'data-v', b.dataset.v); ccRender(true);
        };
        const segFil = $('cc_filters');
        if (segFil) segFil.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            CC.filter = b.dataset.v; setSeg(segFil, 'data-v', CC.filter);
            ccSyncSlots(); ccRender(true);
        };
        ['cc_br', 'cc_ct', 'cc_sh'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => {
                $(id + '_v').textContent = el.value;
                debounce('cc', () => { ccSyncSlots(); ccRender(true); }, 90);
            };
        });
        const stamp = $('cc_stamp');
        if (stamp) stamp.oninput = () => debounce('cc_st', () => ccRender(true), 110);
        ['cc_cut', 'cc_lbl', 'cc_round', 'cc_border'].forEach(id => {
            const el = $(id); if (el) el.onchange = () => ccRender(true);
        });
        ccSyncSlots();
        ccRender(true);
    }

    window.spCCRotate = side => {
        if (side === 'f') {
            if (!CC.front) return;
            CC.rotF = (CC.rotF + 90) % 360;
            CC.cornersF = ccOrderQuad(CC.cornersF.map(p => [1 - p[1], p[0]]));
            CC.cacheF.key = '';
        } else {
            if (!CC.back) return;
            CC.rotB = (CC.rotB + 90) % 360;
            CC.cornersB = ccOrderQuad(CC.cornersB.map(p => [1 - p[1], p[0]]));
            CC.cacheB.key = '';
        }
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCClearSide = side => {
        if (side === 'f') {
            CC.front = null; CC.rotF = 0; CC.cornersF = CC_DEFAULT_CORNERS(); CC.cacheF.key = '';
            if ($('cc_file_f')) $('cc_file_f').value = '';
        } else {
            CC.back = null; CC.rotB = 0; CC.cornersB = CC_DEFAULT_CORNERS(); CC.cacheB.key = '';
            if ($('cc_file_b')) $('cc_file_b').value = '';
        }
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCSwap = () => {
        if (!CC.front && !CC.back) return;
        const tIm = CC.front; CC.front = CC.back; CC.back = tIm;
        const tId = CC.idF; CC.idF = CC.idB; CC.idB = tId;
        const tRot = CC.rotF; CC.rotF = CC.rotB; CC.rotB = tRot;
        const tCor = CC.cornersF; CC.cornersF = CC.cornersB; CC.cornersB = tCor;
        CC.cacheF.key = ''; CC.cacheB.key = '';
        ccSyncSlots();
        ccRender(true);
    };

    window.spCCAutoAll = () => {
        if (!CC.front && !CC.back) { notice('Pakia angalau picha moja kwanza.', 'error'); return; }
        if (CC.front) { CC.cornersF = ccDetectCardCorners(CC.front, CC.rotF); CC.cacheF.key = ''; }
        if (CC.back) { CC.cornersB = ccDetectCardCorners(CC.back, CC.rotB); CC.cacheB.key = ''; }
        ccSyncSlots();
        ccRender(true);
        notice('Kadi zote zimetambuliwa na kunyoshwa!', 'success');
    };

    window.spCCSetStamp = txt => {
        if ($('cc_stamp')) $('cc_stamp').value = txt;
        ccRender(true);
    };

    window.spCCUnlock = () => {
        if (!CC.front && !CC.back) { notice('Pakia angalau picha moja (Mbele au Nyuma).', 'error'); return; }
        unlockSvc('cardcopy', 'Nakala ya Kadi · ' + CC.type, () => ccRender(false));
    };

    window.spCCDownload = async fmt => {
        if (!PAID.cardcopy) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        ccRender(false);
        await exportDoc($('cc_canvas'), fmt, 'NAKALA_KADI_' + safeName(CC.type), { pngWidth: 2480, pdfWidth: 2480, pdfQuality: 0.98 });
    };

    window.spCCDownloadCardOnly = async () => {
        if (!PAID.cardcopy) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const br = Number(val('cc_br', 0)), ct = Number(val('cc_ct', 8)), sh = Number(val('cc_sh', 28));
        const pF = ccGetProcessed('f', br, ct, sh);
        const pB = ccGetProcessed('b', br, ct, sh);
        if (!pF && !pB) { notice('Pakia angalau picha moja kwanza.', 'error'); return; }
        const cw = 1600, ch = Math.round(cw * 638 / 1011), pad = 40, gap = 60;
        const count = (pF ? 1 : 0) + (pB ? 1 : 0);
        const c = document.createElement('canvas');
        c.width = cw + pad * 2;
        c.height = ch * count + gap * Math.max(0, count - 1) + pad * 2;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        const rad = ($('cc_round') ? chk('cc_round') : true) ? Math.round(ch * 0.052) : 0;
        const useBorder = $('cc_border') ? chk('cc_border') : true;
        const stampTxt = val('cc_stamp', '');
        const drawOne = (im, y) => {
            ctx.save(); roundRect(ctx, pad, y, cw, ch, rad); ctx.clip();
            ctx.drawImage(im, pad, y, cw, ch); ctx.restore();
            if (useBorder) { ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 3; roundRect(ctx, pad, y, cw, ch, rad); ctx.stroke(); }
            if (stampTxt) ccDrawStamp(ctx, pad, y, cw, ch, stampTxt);
        };
        let cy = pad;
        if (pF) { drawOne(pF, cy); cy += ch + gap; }
        if (pB) { drawOne(pB, cy); }
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'KADI_TU_' + safeName(CC.type) + '.png');
    };

    window.spCCReset = () => {
        CC.front = null; CC.back = null;
        CC.rotF = 0; CC.rotB = 0;
        CC.cornersF = CC_DEFAULT_CORNERS(); CC.cornersB = CC_DEFAULT_CORNERS();
        CC.cacheF.key = ''; CC.cacheB.key = '';
        if ($('cc_file_f')) $('cc_file_f').value = '';
        if ($('cc_file_b')) $('cc_file_b').value = '';
        if ($('cc_stamp')) $('cc_stamp').value = '';
        ccSyncSlots();
        resetPaid('cardcopy', () => ccRender(true));
    };

    /* =====================================================================
       2. BANGO LA WAKALA ALL-IN-ONE (wakala) — Agency-Grade 300 DPI
       ===================================================================== */
    const WK_PROVS = [
        { k: 'mpesa', n: 'M-Pesa', mono: 'M', col: '#dc2626', col2: '#991b1b', on: true, num: '551234', name: 'JINA LA WAKALA' },
        { k: 'mixx', n: 'Mixx by Yas', mono: 'Mx', col: '#0284c7', col2: '#075985', on: true, num: '661234', name: 'JINA LA WAKALA' },
        { k: 'airtel', n: 'Airtel Money', mono: 'A', col: '#e11d48', col2: '#9f1239', on: true, num: '771234', name: 'JINA LA WAKALA' },
        { k: 'halopesa', n: 'HaloPesa', mono: 'H', col: '#ea580c', col2: '#9a3412', on: true, num: '881234', name: 'JINA LA WAKALA' },
        { k: 'crdb', n: 'CRDB Wakala', mono: 'C', col: '#15803d', col2: '#14532d', on: false, num: '900123', name: 'JINA LA WAKALA' },
        { k: 'nmb', n: 'NMB Wakala', mono: 'N', col: '#0369a1', col2: '#0c4a6e', on: false, num: '900456', name: 'JINA LA WAKALA' },
        { k: 'nbc', n: 'NBC Wakala', mono: 'NB', col: '#1d4ed8', col2: '#1e3a8a', on: false, num: '900789', name: 'JINA LA WAKALA' },
        { k: 'azampesa', n: 'AzamPesa', mono: 'Az', col: '#0e7490', col2: '#164e63', on: false, num: '441234', name: 'JINA LA WAKALA' },
        { k: 'selcom', n: 'Selcom', mono: 'S', col: '#0f766e', col2: '#134e4a', on: false, num: '601234', name: 'JINA LA WAKALA' }
    ];
    const WK_THEMES = {
        emerald:    { bg: '#042f2e', bg2: '#065f46', bg3: '#0f766e', glow: 'rgba(251,191,36,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#fbbf24', accentInk: '#0f172a', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        royal_gold: { bg: '#090d24', bg2: '#172554', bg3: '#312e81', glow: 'rgba(250,204,21,0.34)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: '#e2e8f0', accent: '#facc15', accentInk: '#090d24', pillBg: 'rgba(250,204,21,0.14)', pillBd: 'rgba(250,204,21,0.4)', light: false },
        navy:       { bg: '#0b1220', bg2: '#1e3a8a', bg3: '#0284c7', glow: 'rgba(56,189,248,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#38bdf8', accentInk: '#0b1220', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        crimson:    { bg: '#3b0712', bg2: '#881337', bg3: '#be123c', glow: 'rgba(253,224,71,0.28)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.92)', accent: '#fde047', accentInk: '#3b0712', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        plum:       { bg: '#2e1065', bg2: '#581c87', bg3: '#a21caf', glow: 'rgba(251,191,36,0.32)', card: '#ffffff', ink: '#0f172a', topTxt: '#ffffff', subTxt: 'rgba(255,255,255,0.9)', accent: '#fcd34d', accentInk: '#2e1065', pillBg: 'rgba(255,255,255,0.14)', pillBd: 'rgba(255,255,255,0.28)', light: false },
        light:      { bg: '#f8fafc', bg2: '#eef2f6', bg3: '#e2e8f0', glow: 'rgba(15,118,110,0.14)', card: '#ffffff', ink: '#0f172a', topTxt: '#0f172a', subTxt: '#334155', accent: '#0f766e', accentInk: '#ffffff', pillBg: '#ffffff', pillBd: '#cbd5e1', light: true }
    };
    const WK = { layout: 'wall', theme: 'emerald' };

    function escAttr(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function wkBuildList() {
        const box = $('wk_prov_list'); if (!box) return;
        box.innerHTML = '';
        WK_PROVS.forEach((p, idx) => {
            const meta = LOGO_META[p.k] || {};
            const row = document.createElement('div');
            row.className = 'wk-prov' + (p.on ? ' on' : '');
            row.innerHTML =
                '<label class="wk-prov-top"><input type="checkbox" ' + (p.on ? 'checked' : '') + ' data-i="' + idx + '">' +
                (PROV_LOGOS[p.k]
                    ? '<span class="wk-logo-pill' + (meta.full ? ' is-full' : '') + '"><img src="' + PROV_LOGOS[p.k] + '" alt="' + escAttr(p.n) + '"></span>'
                    : '<span class="wk-dot" style="background:' + p.col + '"></span>') +
                '<span>' + escAttr(p.n) + '</span></label>' +
                '<div class="wk-prov-fields">' +
                '<input type="text" placeholder="Namba ya Wakala/Lipa" value="' + escAttr(p.num) + '" data-f="num" data-i="' + idx + '">' +
                '<input type="text" placeholder="Jina la Wakala" value="' + escAttr(p.name) + '" data-f="name" data-i="' + idx + '">' +
                '</div>';
            const cb = row.querySelector('input[type="checkbox"]');
            cb.onchange = () => { p.on = cb.checked; row.classList.toggle('on', p.on); debounce('wk', () => wkRender(true), 120); };
            row.querySelectorAll('input[type="text"]').forEach(inp => {
                inp.oninput = () => { p[inp.dataset.f] = inp.value; debounce('wk', () => wkRender(true), 200); };
            });
            box.appendChild(row);
        });
    }

    window.spWKQuick = mode => {
        const mobile = new Set(['mpesa', 'mixx', 'airtel', 'halopesa', 'azampesa']);
        const banks = new Set(['crdb', 'nmb', 'nbc', 'selcom']);
        WK_PROVS.forEach(p => {
            if (mode === 'all') p.on = true;
            else if (mode === 'mobile') p.on = mobile.has(p.k);
            else if (mode === 'banks') p.on = p.on || banks.has(p.k);
            else if (mode === 'none') p.on = false;
        });
        if (!WK_PROVS.some(p => p.on)) WK_PROVS[0].on = true;
        wkBuildList();
        wkRender(true);
    };

    async function wkDrawBoard(ctx, x, y, W, H, isTentHalf) {
        const T = WK_THEMES[WK.theme] || WK_THEMES.emerald;
        const shop = (val('wk_shop') || 'DUKA LA WAKALA').toUpperCase();
        const tagline = val('wk_tagline') || 'Miamala ya Haraka, Salama & Bila Foleni — Karibu Tukuhudumie!';
        const phone = val('wk_phone') || '07XX XXX XXX';
        const loc = val('wk_loc') || 'Tanzania';
        const hours = val('wk_hours') || '07:00 – 21:00';
        const svcs = val('wk_svcs') || 'Kutoa & Kuweka Pesa · LUKU · Maji · AzamTV/DSTV · Vifurushi · Benki';
        const active = WK_PROVS.filter(p => p.on);
        if (!active.length) return;

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);

        // Rich multi-stop gradient background
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, T.bg);
        grad.addColorStop(0.55, T.bg2);
        grad.addColorStop(1, T.bg3);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Ambient radial spotlights
        const rg1 = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, Math.max(W, H) * 0.55);
        rg1.addColorStop(0, T.glow);
        rg1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg1;
        ctx.fillRect(0, 0, W, H);

        const rg2 = ctx.createRadialGradient(W * 0.1, H * 0.92, 0, W * 0.1, H * 0.92, Math.max(W, H) * 0.45);
        rg2.addColorStop(0, T.light ? 'rgba(15,23,42,0.05)' : 'rgba(255,255,255,0.08)');
        rg2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg2;
        ctx.fillRect(0, 0, W, H);

        // Subtle geometric diagonal sheen
        ctx.fillStyle = T.light ? 'rgba(15,118,110,0.04)' : 'rgba(255,255,255,0.045)';
        ctx.beginPath(); ctx.moveTo(W * 0.58, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.34); ctx.lineTo(W * 0.72, H * 0.34); ctx.closePath(); ctx.fill();

        // Crisp decorative outer frame border
        const borderInset = Math.round(Math.min(W, H) * 0.016);
        ctx.strokeStyle = T.light ? 'rgba(15,118,110,0.22)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = Math.max(3, Math.round(Math.min(W, H) * 0.002));
        roundRect(ctx, borderInset, borderInset, W - borderInset * 2, H - borderInset * 2, Math.round(Math.min(W, H) * 0.022));
        ctx.stroke();

        const isLand = W > H;
        const pad = Math.round(Math.min(W, H) * (isTentHalf ? 0.042 : 0.045));
        const innerW = W - pad * 2;
        const headH = Math.round(H * (isTentHalf ? 0.24 : isLand ? 0.24 : 0.185));

        // 1. HERO HEADER
        const badgeH = Math.round(headH * (isTentHalf ? 0.2 : 0.168));
        const badgeTxt = '★  WAKALA RASMI ALIYESAJILIWA  ★';
        const badgeFontSz = Math.round(badgeH * 0.44);
        ctx.font = '800 ' + badgeFontSz + 'px ' + FONT;
        const badgeW = Math.min(innerW, Math.max(Math.round(badgeH * 7.6), Math.round(ctx.measureText(badgeTxt).width + badgeH * 1.6)));
        const badgeY = pad * (isTentHalf ? 0.58 : 0.85);
        ctx.fillStyle = T.accent;
        roundRect(ctx, (W - badgeW) / 2, badgeY, badgeW, badgeH, badgeH / 2); ctx.fill();
        ctx.fillStyle = T.accentInk;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, badgeTxt, W / 2, badgeY + badgeH / 2, badgeW - 44, badgeFontSz, '800', FONT, 14);

        const titleY = badgeY + badgeH + headH * (isTentHalf ? 0.31 : 0.28);
        ctx.fillStyle = T.topTxt;
        if (!T.light) { ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5; }
        fitText(ctx, shop, W / 2, titleY, innerW * 0.96, Math.round(headH * (isTentHalf ? 0.38 : 0.34)), '800', FONT, 36);
        ctx.shadowColor = 'transparent';

        // Persuasive Tagline
        const tagY = titleY + headH * (isTentHalf ? 0.27 : 0.24);
        ctx.fillStyle = T.light ? '#0f766e' : T.accent;
        fitText(ctx, '“' + tagline + '”', W / 2, tagY, innerW * 0.94, Math.round(headH * (isTentHalf ? 0.14 : 0.115)), 'italic 700', FONT, 18);

        // Info pills strip (Location, Phone, Hours)
        if (!isTentHalf) {
            const infoItems = [
                '📍 ' + loc,
                '☎ ' + phone,
                '🕒 ' + hours
            ];
            const infoY = tagY + headH * 0.21;
            const infoText = infoItems.join('   •   ');
            const ipH = Math.round(headH * 0.145);
            const infoFontSz = Math.round(ipH * 0.46);
            ctx.font = '700 ' + infoFontSz + 'px ' + FONT;
            const finalW = Math.min(innerW, Math.max(Math.round(innerW * 0.62), Math.round(ctx.measureText(infoText).width + ipH * 2.0)));
            ctx.fillStyle = T.pillBg;
            ctx.strokeStyle = T.pillBd;
            ctx.lineWidth = 2.5;
            roundRect(ctx, (W - finalW) / 2, infoY - ipH / 2, finalW, ipH, ipH / 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = T.subTxt;
            fitText(ctx, infoText, W / 2, infoY, finalW - 56, infoFontSz, '700', FONT, 15);
        }

        // 2. VALUE PROPOSITION / TRUST STRIP
        const trustH = isTentHalf ? 0 : Math.round(H * (isLand ? 0.068 : 0.052));
        const trustY = badgeY + headH + (isTentHalf ? pad * 0.2 : Math.round(pad * 0.18));
        if (trustH > 0) {
            const props = [
                { t: 'HUDUMA YA HARAKA', s: 'Bila Foleni · Dakika 1' },
                { t: 'SALAMA & UHAKIKA', s: 'Hakiki Jina Kabla ya Kutuma' },
                { t: 'MITANDAO YOTE', s: 'Lipa · Toa · Weka Mahali Pamoja' }
            ];
            const pGap = Math.round(innerW * 0.02);
            const pw = (innerW - pGap * 2) / 3;
            props.forEach((pr, idx) => {
                const px = pad + idx * (pw + pGap);
                ctx.fillStyle = T.light ? '#ffffff' : 'rgba(255,255,255,0.1)';
                ctx.strokeStyle = T.light ? '#cbd5e1' : 'rgba(255,255,255,0.22)';
                ctx.lineWidth = 2.5;
                roundRect(ctx, px, trustY, pw, trustH, 20); ctx.fill(); ctx.stroke();
                ctx.fillStyle = T.accent;
                ctx.font = '800 ' + Math.round(trustH * 0.28) + 'px ' + FONT;
                ctx.textAlign = 'center';
                fitText(ctx, pr.t, px + pw / 2, trustY + trustH * 0.36, pw - 28, Math.round(trustH * 0.28), '800', FONT, 14);
                ctx.fillStyle = T.subTxt;
                fitText(ctx, pr.s, px + pw / 2, trustY + trustH * 0.7, pw - 28, Math.round(trustH * 0.22), '600', FONT, 12);
            });
        }

        // 3. PROVIDER CARDS GRID
        const guideH = isTentHalf ? 0 : Math.round(H * (isLand ? 0.068 : 0.058));
        const footH = Math.round(H * (isTentHalf ? 0.115 : isLand ? 0.095 : 0.088));
        const gridY = (trustH > 0 ? trustY + trustH : badgeY + headH) + Math.round(pad * (isTentHalf ? 0.35 : 0.45));
        const gridBottom = H - footH - (guideH > 0 ? guideH + Math.round(pad * 0.32) : 0) - Math.round(pad * 0.35);
        const gridH = Math.max(200, gridBottom - gridY);
        const n = active.length;
        const cols = isLand
            ? (n <= 2 ? n : n <= 4 ? n : n <= 6 ? 3 : 4)
            : (n === 1 ? 1 : n <= 4 ? 2 : 2);
        const rows = Math.ceil(n / cols);
        const gap = Math.round(Math.min(innerW, gridH) * (isTentHalf ? 0.032 : 0.03));
        const cw = (innerW - gap * (cols - 1)) / cols;
        const ch = (gridH - gap * (rows - 1)) / rows;

        for (let i = 0; i < n; i++) {
            const p = active[i];
            const col = i % cols, row = Math.floor(i / cols);
            const cx = pad + col * (cw + gap), cy = gridY + row * (ch + gap);
            const rCard = Math.max(24, Math.round(Math.min(cw, ch) * 0.055));

            // Card container with crisp shadow
            ctx.save();
            ctx.shadowColor = T.light ? 'rgba(15,23,42,0.12)' : 'rgba(0,0,0,0.34)';
            ctx.shadowBlur = 32;
            ctx.shadowOffsetY = 12;
            ctx.fillStyle = T.card;
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.fill();
            ctx.restore();

            ctx.strokeStyle = T.light ? '#cbd5e1' : 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 3;
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.stroke();

            // Provider glossy header ribbon (slimmer so white body gets max space for QR + Number)
            const bh = Math.min(Math.round(ch * (isTentHalf ? 0.22 : 0.195)), 142);
            ctx.save();
            roundRect(ctx, cx, cy, cw, ch, rCard); ctx.clip();
            const hg = ctx.createLinearGradient(cx, cy, cx + cw, cy + bh);
            hg.addColorStop(0, p.col2 || p.col);
            hg.addColorStop(1, p.col);
            ctx.fillStyle = hg;
            ctx.fillRect(cx, cy, cw, bh);
            // Gloss curve
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.beginPath(); ctx.ellipse(cx + cw * 0.85, cy + bh * 0.2, cw * 0.38, bh * 0.9, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            // Real official logo pill inside header (with monogram fallback)
            const pLogo = await loadLogoImg(p.k);
            if (pLogo) {
                const lpH = Math.round(bh * 0.72);
                const lpW = logoPillWidth(p.k, lpH, Math.round(cw * 0.36));
                const lpX = cx + Math.round(cw * 0.036);
                const lpY = cy + (bh - lpH) / 2;
                drawLogoPill(ctx, pLogo, lpX, lpY, lpW, lpH, Math.round(lpH * 0.22), Math.round(lpH * 0.11), '#ffffff', false, p.k);
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                fitText(ctx, p.n.toUpperCase(), lpX + lpW + Math.round(cw * 0.028), cy + bh / 2, cw - (lpW + cw * 0.10), Math.round(bh * 0.40), '800', FONT, 18);
            } else {
                const mr = Math.round(bh * 0.35);
                const mx = cx + mr + Math.round(cw * 0.042);
                const my = cy + bh / 2;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = p.col;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.font = '800 ' + Math.round(mr * 0.95) + 'px ' + FONT;
                ctx.fillText(p.mono || p.n.charAt(0), mx, my + 1);
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                fitText(ctx, p.n.toUpperCase(), mx + mr + Math.round(cw * 0.03), my, cw - (mr * 2 + cw * 0.11), Math.round(bh * 0.44), '800', FONT, 18);
            }

            // Body layout: automatically choose bold 2-column HORIZONTAL split on wide cards (massive QR + giant Lipa Namba!)
            const bodyH = ch - bh;
            const useHoriz = cw > bodyH * 1.28;
            const payload = buildPaymentQr(p.k, p.num, p.name || shop, loc);

            if (useHoriz) {
                const padX = Math.round(cw * 0.04);
                const padY = Math.round(bodyH * 0.065);
                const leftZoneW = Math.round(cw * 0.40);
                const frameFactorH = isTentHalf ? 1.13 : 1.245;
                const availH = Math.max(100, bodyH - padY * 2);
                const qrSize = Math.max(120, Math.floor(Math.min((leftZoneW - padX * 0.8) / 1.12, availH / frameFactorH)));
                const qrPad = Math.max(10, Math.round(qrSize * 0.055));
                const qrLblH = isTentHalf ? 0 : Math.max(22, Math.round(qrSize * 0.13));
                const qrTotalH = qrSize + qrPad * 2 + qrLblH;
                const qrX = cx + padX + Math.round((leftZoneW - (qrSize + qrPad * 2)) / 2) + qrPad;
                const qrY = cy + bh + Math.round((bodyH - qrTotalH) / 2) + qrPad;

                const qrCv = await renderQrCanvas(payload, qrSize, '#0f172a', 'Q');
                drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, p.col, isTentHalf ? '' : 'SCAN KULIPA');

                // Vertical subtle divider between QR and details
                const divX = cx + padX + leftZoneW + Math.round(cw * 0.01);
                ctx.save();
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(divX, cy + bh + padY); ctx.lineTo(divX, cy + ch - padY); ctx.stroke();
                ctx.restore();

                // Right column: HUGE, bold, readable from across the street!
                const rx = divX + Math.round(cw * 0.032);
                const rw = cx + cw - rx - padX;
                const rMidX = rx + rw / 2;
                const rCenterY = cy + bh + bodyH / 2;

                const lblSize = Math.max(20, Math.round(Math.min(bodyH * 0.068, rw * 0.056)));
                const numBoxH = Math.min(Math.round(bodyH * 0.34), 165);
                const nameSize = Math.max(24, Math.round(Math.min(bodyH * 0.095, rw * 0.08)));
                const subSize = Math.max(17, Math.round(Math.min(bodyH * 0.052, rw * 0.045)));
                const g1 = Math.round(bodyH * 0.032);
                const g2 = Math.round(bodyH * 0.048);
                const g3 = isTentHalf ? 0 : Math.round(bodyH * 0.025);
                const totalStack = lblSize + g1 + numBoxH + g2 + nameSize + (isTentHalf ? 0 : g3 + subSize);
                const stackTop = rCenterY - totalStack / 2;

                // 1. Clear bold label
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#475569';
                fitText(ctx, 'NAMBA YA WAKALA / LIPA', rMidX, stackTop + lblSize * 0.5, rw, lblSize, '800', FONT, 16);

                // 2. Massive tinted pill with GIGANTIC digits
                const boxTop = stackTop + lblSize + g1;
                ctx.save();
                ctx.fillStyle = p.col + '14';
                roundRect(ctx, rx, boxTop, rw, numBoxH, Math.round(numBoxH * 0.2));
                ctx.fill();
                ctx.strokeStyle = p.col + '55';
                ctx.lineWidth = Math.max(3, Math.round(numBoxH * 0.03));
                roundRect(ctx, rx, boxTop, rw, numBoxH, Math.round(numBoxH * 0.2));
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = p.col;
                fitText(ctx, p.num || '—', rMidX, boxTop + numBoxH * 0.52, rw - 32, Math.round(numBoxH * 0.68), '800', MONO, 30);

                // 3. Bold agent name
                const nameY = boxTop + numBoxH + g2 + nameSize * 0.45;
                ctx.fillStyle = '#0f172a';
                fitText(ctx, String(p.name || shop).toUpperCase(), rMidX, nameY, rw, nameSize, '800', FONT, 18);

                // 4. Micro services tag
                if (!isTentHalf) {
                    ctx.fillStyle = '#64748b';
                    fitText(ctx, 'Kutoa  •  Kuweka  •  Lipa Hapa', rMidX, nameY + nameSize * 0.55 + g3 + subSize * 0.4, rw, subSize, '700', FONT, 14);
                }
            } else {
                // Tall / square card stacked layout with HUGE QR & bold Lipa Namba
                const padTop = bodyH * 0.045;
                const padBot = bodyH * 0.035;
                const subFootH = isTentHalf ? 0 : bodyH * 0.055;
                const nameH = bodyH * 0.082;
                const gapName = bodyH * 0.016;
                const numBoxH = bodyH * 0.155;
                const gapNum = bodyH * 0.014;
                const numLblH = bodyH * 0.056;
                const gapAfterQr = bodyH * 0.036;

                const reservedBelow = gapAfterQr + numLblH + gapNum + numBoxH + gapName + nameH + subFootH + padBot;
                const availQrH = Math.max(110, bodyH - padTop - reservedBelow);
                const frameFactor = isTentHalf ? 1.13 : 1.25;
                const qrSize = Math.max(110, Math.floor(Math.min(cw * 0.58, availQrH / frameFactor)));
                const qrPad = Math.max(10, Math.round(qrSize * 0.055));
                const qrLblH = isTentHalf ? 0 : Math.max(22, Math.round(qrSize * 0.13));
                const qrTotalH = qrSize + qrPad * 2 + qrLblH;
                const qrFrameTop = cy + bh + padTop + Math.max(0, (availQrH - qrTotalH) / 2);
                const qrY = qrFrameTop + qrPad;
                const qrX = cx + (cw - qrSize) / 2;
                const qrFrameBottom = qrFrameTop + qrTotalH;

                const qrCv = await renderQrCanvas(payload, qrSize, '#0f172a', 'Q');
                drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, p.col, isTentHalf ? '' : 'SCAN KUFANYA MALIPO');

                const lblY = qrFrameBottom + gapAfterQr + numLblH * 0.5;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = '#475569';
                fitText(ctx, 'NAMBA YA WAKALA / LIPA', cx + cw / 2, lblY, cw - 48, Math.max(18, Math.round(numLblH * 0.64)), '800', FONT, 14);

                const boxTop = qrFrameBottom + gapAfterQr + numLblH + gapNum;
                const boxW = Math.min(cw - Math.round(cw * 0.09), Math.round(cw * 0.88));
                const boxX = cx + (cw - boxW) / 2;
                ctx.save();
                ctx.fillStyle = p.col + '14';
                roundRect(ctx, boxX, boxTop, boxW, numBoxH, Math.round(numBoxH * 0.22));
                ctx.fill();
                ctx.strokeStyle = p.col + '55';
                ctx.lineWidth = Math.max(3, Math.round(numBoxH * 0.03));
                roundRect(ctx, boxX, boxTop, boxW, numBoxH, Math.round(numBoxH * 0.22));
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = p.col;
                fitText(ctx, p.num || '—', cx + cw / 2, boxTop + numBoxH * 0.52, boxW - 36, Math.round(numBoxH * 0.7), '800', MONO, 26);

                const nameY = boxTop + numBoxH + gapName + nameH * 0.5;
                ctx.fillStyle = '#0f172a';
                fitText(ctx, String(p.name || shop).toUpperCase(), cx + cw / 2, nameY, cw - 48, Math.round(nameH * 0.68), '800', FONT, 18);

                if (!isTentHalf) {
                    const subY = cy + ch - padBot - subFootH * 0.45;
                    ctx.fillStyle = '#64748b';
                    fitText(ctx, 'Kutoa  •  Kuweka  •  Lipa Hapa', cx + cw / 2, subY, cw - 48, Math.round(subFootH * 0.6), '700', FONT, 14);
                }
            }
        }

        // 4. STEP-BY-STEP CUSTOMER GUIDE STRIP
        if (guideH > 0) {
            const gy = H - footH - guideH - Math.round(pad * 0.22);
            ctx.fillStyle = T.light ? '#0f172a' : 'rgba(255,255,255,0.12)';
            ctx.strokeStyle = T.light ? '#0f172a' : 'rgba(255,255,255,0.24)';
            ctx.lineWidth = 2.5;
            roundRect(ctx, pad, gy, innerW, guideH, 22); ctx.fill(); ctx.stroke();

            const steps = [
                '1. CHAGUA MTANDAO',
                '2. SCAN QR / WEKA NAMBA',
                '3. HAKIKI JINA LA WAKALA',
                '4. KAMILISHA MUAMALA'
            ];
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const sw = innerW / 4;
            steps.forEach((st, idx) => {
                ctx.fillStyle = idx % 2 === 0 ? T.accent : '#ffffff';
                fitText(ctx, st, pad + sw * idx + sw / 2, gy + guideH / 2, sw - 68, Math.round(guideH * 0.225), '800', FONT, 12);
                if (idx < 3) {
                    ctx.fillStyle = 'rgba(255,255,255,0.48)';
                    ctx.font = '800 ' + Math.round(guideH * 0.3) + 'px ' + FONT;
                    ctx.fillText('›', pad + sw * (idx + 1), gy + guideH / 2 - 2);
                }
            });
        }

        // 5. FOOTER SERVICES & WELCOME BAR
        const fy = H - footH;
        ctx.fillStyle = T.light ? '#0f172a' : 'rgba(0,0,0,0.34)';
        ctx.fillRect(0, fy, W, footH);
        ctx.fillStyle = T.accent;
        ctx.fillRect(0, fy, W, Math.max(5, Math.round(footH * 0.04)));

        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = T.light ? '#fbbf24' : T.accent;
        fitText(ctx, svcs.toUpperCase(), W / 2, fy + footH * 0.36, W - pad * 2.2, Math.round(footH * 0.185), '800', FONT, 13);
        ctx.fillStyle = '#ffffff';
        fitText(ctx, (isTentHalf ? ('☎ ' + phone + '  •  ' + loc + '  •  ') : '') + 'Karibu Sana — Huduma ya Haraka, Salama & Uhakika Kila Siku!', W / 2, fy + footH * 0.72, W - pad * 2.2, Math.round(footH * 0.175), '600', FONT, 12);
        ctx.restore();
    }

    let wkBusy = 0;
    async function wkRender(withWm) {
        const cv = $('wk_canvas'); if (!cv) return;
        const tok = ++wkBusy;
        const isLand = WK.layout === 'window';
        const W = isLand ? 3508 : 2480, H = isLand ? 2480 : 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        if (WK.layout === 'tent') {
            const half = Math.floor(H / 2);
            const sub = document.createElement('canvas');
            sub.width = W; sub.height = half;
            await wkDrawBoard(sub.getContext('2d'), 0, 0, W, half, true);
            if (tok !== wkBusy) return;
            ctx.save();
            ctx.translate(W, half);
            ctx.rotate(Math.PI);
            ctx.drawImage(sub, 0, 0);
            ctx.restore();
            ctx.drawImage(sub, 0, half);
            ctx.save();
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.setLineDash([30, 20]);
            ctx.beginPath(); ctx.moveTo(0, half); ctx.lineTo(W, half); ctx.stroke();
            ctx.restore();
            ctx.fillStyle = '#0f172a';
            roundRect(ctx, W / 2 - 260, half - 32, 520, 64, 32); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.font = '800 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('✂ KUNJA HAPA — STANDEE YA MEZANI', W / 2, half);
        } else {
            await wkDrawBoard(ctx, 0, 0, W, H, false);
            if (tok !== wkBusy) return;
        }
        if (withWm && !PAID.wakala) drawWatermark(ctx, W, H);
    }

    function wkBind() {
        wkBuildList();
        const segL = $('wk_layouts');
        if (segL) segL.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            WK.layout = b.dataset.v; setSeg(segL, 'data-v', WK.layout); wkRender(true);
        };
        const segT = $('wk_themes');
        if (segT) segT.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            WK.theme = b.dataset.v; setSeg(segT, 'data-v', WK.theme); wkRender(true);
        };
        const presets = $('wk_presets');
        if (presets) presets.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            const inp = $('wk_tagline');
            if (inp) { inp.value = b.dataset.t || ''; wkRender(true); }
        };
        ['wk_shop', 'wk_tagline', 'wk_phone', 'wk_loc', 'wk_hours', 'wk_svcs'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('wk', () => wkRender(true), 180);
        });
        wkRender(true);
    }

    window.spWKUnlock = () => {
        if (!WK_PROVS.some(p => p.on)) { notice('Chagua angalau mtandao mmoja.', 'error'); return; }
        unlockSvc('wakala', 'Bango la Wakala · ' + (val('wk_shop') || 'Wakala'), () => wkRender(false));
    };
    window.spWKDownload = async fmt => {
        if (!PAID.wakala) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await wkRender(false);
        const isLand = WK.layout === 'window';
        await exportDoc($('wk_canvas'), fmt, 'WAKALA_' + safeName(val('wk_shop')), {
            pngWidth: isLand ? 3508 : 2480,
            pdfWidth: isLand ? 3508 : 2480,
            pdfQuality: 0.98,
            pdfMm: isLand ? [297, 210] : [210, 297]
        });
    };
    window.spWKReset = () => resetPaid('wakala', () => wkRender(true));

    /* =====================================================================
       3. STIKA YA NAULI (nauli) — 300 DPI A4
       ===================================================================== */
    const NL_PROVS = {
        mpesa:    { n: 'M-PESA', bg: '#991b1b', bg2: '#ef4444', ac: '#fde047', tx: '#fff' },
        mixx:     { n: 'MIXX BY YAS', bg: '#075985', bg2: '#0284c7', ac: '#facc15', tx: '#fff' },
        airtel:   { n: 'AIRTEL MONEY', bg: '#881337', bg2: '#e11d48', ac: '#fff', tx: '#fff' },
        halopesa: { n: 'HALOPESA', bg: '#9a3412', bg2: '#f97316', ac: '#fef08a', tx: '#fff' },
        azampesa: { n: 'AZAMPESA', bg: '#083344', bg2: '#0e7490', ac: '#fde047', tx: '#fff' },
        nmb:      { n: 'NMB', bg: '#0c4a6e', bg2: '#0369a1', ac: '#fb923c', tx: '#fff' },
        crdb:     { n: 'CRDB', bg: '#14532d', bg2: '#16a34a', ac: '#fde047', tx: '#fff' },
        nbc:      { n: 'NBC', bg: '#1e3a8a', bg2: '#1d4ed8', ac: '#fb7185', tx: '#fff' },
        selcom:   { n: 'SELCOM', bg: '#134e4a', bg2: '#0f766e', ac: '#fde047', tx: '#fff' }
    };
    const NL_VEHICLES = {
        bodaboda: 'BODABODA',
        bajaji: 'BAJAJI',
        taxi: 'TAXI / BOLT / UBER',
        daladala: 'DALADALA / COASTER'
    };
    const NL = { veh: 'bodaboda', prov: 'mpesa', count: '2', owner: 'dereva' };

    function nlDrawVehicleIcon(ctx, type, cx, cy, r, col) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (type === 'bodaboda') {
            ctx.beginPath(); ctx.arc(-r * 0.52, r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(r * 0.52, r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.52, r * 0.3); ctx.lineTo(-r * 0.08, -r * 0.16); ctx.lineTo(r * 0.32, -r * 0.16); ctx.lineTo(r * 0.52, r * 0.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.42); ctx.lineTo(r * 0.42, -r * 0.42); ctx.lineTo(r * 0.32, -r * 0.16); ctx.stroke();
        } else if (type === 'bajaji') {
            ctx.beginPath(); ctx.arc(-r * 0.45, r * 0.34, r * 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.48, r * 0.34, r * 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-r * 0.65, r * 0.26); ctx.lineTo(-r * 0.58, -r * 0.36); ctx.lineTo(r * 0.22, -r * 0.36); ctx.lineTo(r * 0.56, r * 0.02); ctx.lineTo(r * 0.62, r * 0.26); ctx.closePath(); ctx.stroke();
        } else if (type === 'taxi') {
            roundRect(ctx, -r * 0.72, -r * 0.05, r * 1.44, r * 0.38, r * 0.1); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.48, -r * 0.05); ctx.lineTo(-r * 0.28, -r * 0.42); ctx.lineTo(r * 0.28, -r * 0.42); ctx.lineTo(r * 0.48, -r * 0.05); ctx.stroke();
            ctx.fillRect(-r * 0.16, -r * 0.56, r * 0.32, r * 0.14);
            ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
        } else {
            roundRect(ctx, -r * 0.72, -r * 0.45, r * 1.44, r * 0.78, r * 0.12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0); ctx.stroke();
            ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(r * 0.42, r * 0.36, r * 0.16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    async function nlDrawCard(ctx, x, y, w, h) {
        const P = NL_PROVS[NL.prov] || NL_PROVS.mpesa;
        const isBiz = NL.owner === 'biashara';
        const ownerTag = isBiz ? 'BIASHARA' : 'DEREVA';
        const head = (val('nl_head') || 'LIPA NAULI HAPA').toUpperCase();
        const num = val('nl_num') || '5512345';
        const name = (val('nl_name') || (isBiz ? 'JINA LA BIASHARA' : 'JINA LA DEREVA')).toUpperCase();
        const phone = val('nl_phone') || '';
        const plate = (val('nl_plate') || '').toUpperCase();
        const city = (val('nl_city') || 'TANZANIA').toUpperCase();

        ctx.save();
        ctx.translate(x, y);
        roundRect(ctx, 0, 0, w, h, Math.round(Math.min(w, h) * 0.042));
        ctx.clip();

        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, P.bg); g.addColorStop(1, P.bg2);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        // Ambient diagonal shine
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.moveTo(w * 0.6, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * 0.6); ctx.closePath(); ctx.fill();

        const topH = h * 0.21;
        ctx.fillStyle = 'rgba(0,0,0,0.24)';
        ctx.fillRect(0, 0, w, topH);
        ctx.fillStyle = P.ac;
        ctx.fillRect(0, topH - 6, w, 6);

        const vr = topH * 0.36;
        ctx.fillStyle = P.ac;
        ctx.beginPath(); ctx.arc(vr * 1.45, topH / 2, vr * 0.94, 0, Math.PI * 2); ctx.fill();
        nlDrawVehicleIcon(ctx, NL.veh, vr * 1.45, topH / 2, vr * 0.66, P.bg);

        const nlLogo = await loadLogoImg(NL.prov);
        const nlBadgeH = Math.round(topH * 0.64);
        const nlBadgeW = logoPillWidth(NL.prov, nlBadgeH, Math.round(w * 0.28));
        const nlBadgeX = w - nlBadgeW - Math.round(w * 0.038);
        const nlBadgeY = (topH - nlBadgeH) / 2;
        const titleMaxW = nlLogo ? (nlBadgeX - vr * 2.8 - Math.round(w * 0.025)) : (w - vr * 3.5);

        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        fitText(ctx, head, vr * 2.8, topH * 0.4, titleMaxW, Math.round(topH * 0.36), '800', FONT, 22);
        ctx.fillStyle = P.ac;
        fitText(ctx, P.n + '  •  ' + NL_VEHICLES[NL.veh] + '  •  HARAKA & SALAMA', vr * 2.8, topH * 0.72, titleMaxW, Math.round(topH * 0.19), '800', FONT, 14);
        if (nlLogo) {
            drawLogoPill(ctx, nlLogo, nlBadgeX, nlBadgeY, nlBadgeW, nlBadgeH, Math.round(nlBadgeH * 0.24), Math.round(nlBadgeH * 0.11), '#ffffff', false, NL.prov);
        }

        const footH = Math.round(h * 0.065);
        const wide = w > h * 1.15;
        if (wide) {
            const qrS = Math.round(Math.min(h * 0.56, w * 0.34));
            const qx = w * 0.065, qy = topH + (h - topH - footH - qrS) / 2 - h * 0.015;
            const qrCv = await renderQrCanvas(buildPaymentQr(NL.prov, num, name, city), qrS, '#0f172a', 'Q');
            drawQrFrame(ctx, qrCv, qx, qy, qrS, P.bg, 'SCAN KULIPA NAULI');

            const txX = qx + qrS + w * 0.085;
            const txW = w - txX - w * 0.05;
            ctx.textAlign = 'left';
            ctx.fillStyle = 'rgba(255,255,255,0.86)';
            ctx.font = '800 ' + Math.round(h * 0.038) + 'px ' + FONT;
            ctx.fillText('LIPA NAMBA · ' + P.n, txX, topH + h * 0.13);
            ctx.fillStyle = P.ac;
            fitText(ctx, num, txX, topH + h * 0.27, txW, Math.round(h * 0.145), '800', MONO, 34);

            ctx.fillStyle = '#fff';
            fitText(ctx, ownerTag + ': ' + name, txX, topH + h * 0.42, txW, Math.round(h * 0.062), '800', FONT, 20);

            if (plate) {
                const pw = Math.min(txW, Math.round(h * 0.48)), ph = Math.round(h * 0.115);
                ctx.fillStyle = '#facc15';
                roundRect(ctx, txX, topH + h * 0.495, pw, ph, 14); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
                roundRect(ctx, txX, topH + h * 0.495, pw, ph, 14); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
                fitText(ctx, plate, txX + pw / 2, topH + h * 0.495 + ph / 2, pw - 26, Math.round(ph * 0.56), '800', MONO, 22);
                ctx.textAlign = 'left';
            }
            if (phone) {
                ctx.fillStyle = 'rgba(255,255,255,0.94)';
                ctx.font = '700 ' + Math.round(h * 0.048) + 'px ' + MONO;
                ctx.fillText('☎ ' + phone, txX, h - footH - h * 0.055);
            }
        } else {
            const qrS = Math.round(Math.min(w * 0.56, h * 0.36));
            const qx = (w - qrS) / 2, qy = topH + h * 0.055;
            const qrCv = await renderQrCanvas(buildPaymentQr(NL.prov, num, name, city), qrS, '#0f172a', 'Q');
            drawQrFrame(ctx, qrCv, qx, qy, qrS, P.bg, 'SCAN KULIPA NAULI');

            ctx.textAlign = 'center';
            const bY = qy + qrS + h * 0.115;
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.font = '800 ' + Math.round(h * 0.028) + 'px ' + FONT;
            ctx.fillText('LIPA NAMBA', w / 2, bY);
            ctx.fillStyle = P.ac;
            fitText(ctx, num, w / 2, bY + h * 0.072, w - 70, Math.round(w * 0.13), '800', MONO, 30);
            ctx.fillStyle = '#fff';
            fitText(ctx, ownerTag + ': ' + name, w / 2, bY + h * 0.14, w - 70, Math.round(w * 0.056), '800', FONT, 18);
            if (plate) {
                const pw = Math.min(w * 0.68, 560), ph = Math.round(h * 0.07);
                ctx.fillStyle = '#facc15';
                roundRect(ctx, (w - pw) / 2, bY + h * 0.18, pw, ph, 12); ctx.fill();
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
                roundRect(ctx, (w - pw) / 2, bY + h * 0.18, pw, ph, 12); ctx.stroke();
                ctx.fillStyle = '#0f172a';
                fitText(ctx, plate, w / 2, bY + h * 0.18 + ph / 2, pw - 26, Math.round(ph * 0.56), '800', MONO, 20);
            }
            if (phone) {
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                ctx.font = '700 ' + Math.round(w * 0.045) + 'px ' + MONO;
                ctx.fillText('☎ ' + phone, w / 2, h - footH - h * 0.04);
            }
        }

        // Trust footer bar
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, h - footH, w, footH);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, 'LIPA KWA USALAMA · HAKIKI JINA KABLA YA KUTUMA · ASANTE KWA SAFARI!', w / 2, h - footH / 2, w - 50, Math.round(footH * 0.34), '700', FONT, 12);
        ctx.restore();
    }

    let nlBusy = 0;
    async function nlRender(withWm) {
        const cv = $('nl_canvas'); if (!cv) return;
        const tok = ++nlBusy;
        const W = 2480, H = 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

        const pad = 96, gap = 68;
        if (NL.count === '1') {
            drawCutBox(ctx, pad - 10, pad - 10, W - pad * 2 + 20, H - pad * 2 + 20);
            await nlDrawCard(ctx, pad, pad, W - pad * 2, H - pad * 2);
        } else if (NL.count === '2') {
            const ch = Math.floor((H - pad * 2 - gap) / 2);
            drawCutBox(ctx, pad - 10, pad - 10, W - pad * 2 + 20, ch + 20);
            await nlDrawCard(ctx, pad, pad, W - pad * 2, ch);
            if (tok !== nlBusy) return;
            drawCutBox(ctx, pad - 10, pad + ch + gap - 10, W - pad * 2 + 20, ch + 20);
            await nlDrawCard(ctx, pad, pad + ch + gap, W - pad * 2, ch);
        } else {
            const cw = Math.floor((W - pad * 2 - gap) / 2);
            const ch = Math.floor((H - pad * 2 - gap) / 2);
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 2; c++) {
                    const cx = pad + c * (cw + gap), cy = pad + r * (ch + gap);
                    drawCutBox(ctx, cx - 8, cy - 8, cw + 16, ch + 16);
                    await nlDrawCard(ctx, cx, cy, cw, ch);
                    if (tok !== nlBusy) return;
                }
            }
        }
        if (tok !== nlBusy) return;
        if (withWm && !PAID.nauli) drawWatermark(ctx, W, H);
    }

    function nlSyncOwnerUI() {
        const isBiz = NL.owner === 'biashara';
        const lbl = $('nl_name_lbl');
        const inp = $('nl_name');
        const plbl = $('nl_phone_lbl');
        if (lbl) lbl.textContent = isBiz ? 'Jina la Biashara' : 'Jina la Dereva';
        if (inp) inp.placeholder = isBiz ? 'Mfano: BARAKA TRANSPORT LTD' : 'Mfano: JUMA HASSAN';
        if (plbl) plbl.textContent = isBiz ? 'Simu ya Biashara' : 'Simu ya Dereva';
    }

    function nlBind() {
        const sV = $('nl_vehs');
        if (sV) sV.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.veh = b.dataset.v; setSeg(sV, 'data-v', NL.veh); nlRender(true); };
        const sP = $('nl_provs');
        if (sP) sP.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.prov = b.dataset.v; setSeg(sP, 'data-v', NL.prov); nlRender(true); };
        const sC = $('nl_counts');
        if (sC) sC.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.count = b.dataset.v; setSeg(sC, 'data-v', NL.count); nlRender(true); };
        const sO = $('nl_owners');
        if (sO) sO.onclick = e => { const b = e.target.closest('button'); if (!b) return; NL.owner = b.dataset.v; setSeg(sO, 'data-v', NL.owner); nlSyncOwnerUI(); nlRender(true); };
        ['nl_head', 'nl_num', 'nl_name', 'nl_phone', 'nl_plate', 'nl_city'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('nl', () => nlRender(true), 180);
        });
        nlSyncOwnerUI();
        nlRender(true);
    }

    window.spNLUnlock = () => unlockSvc('nauli', 'Stika ya Nauli · ' + (val('nl_num') || NL.veh), () => nlRender(false));
    window.spNLDownload = async fmt => {
        if (!PAID.nauli) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await nlRender(false);
        await exportDoc($('nl_canvas'), fmt, 'STIKA_NAULI_' + safeName(val('nl_plate') || val('nl_num')), { pngWidth: 2480, pdfWidth: 2480, pdfQuality: 0.98 });
    };
    window.spNLReset = () => resetPaid('nauli', () => nlRender(true));

    /* =====================================================================
       4. BANGO LA TOZO (tozo) — 300 DPI A4 Editable Table
       ===================================================================== */
    const TZ_THEMES = {
        all:      { t: 'MITANDAO YOTE (M-Pesa / Mixx / Airtel / Halo / Azam)', h1: '#0f172a', h2: '#0f766e', stripe: '#f0fdfa', ac: '#0f766e', gold: '#fbbf24' },
        mpesa:    { t: 'M-PESA', h1: '#7f1d1d', h2: '#dc2626', stripe: '#fef2f2', ac: '#dc2626', gold: '#fde047' },
        mixx:     { t: 'MIXX BY YAS', h1: '#0c4a6e', h2: '#0284c7', stripe: '#f0f9ff', ac: '#0284c7', gold: '#facc15' },
        airtel:   { t: 'AIRTEL MONEY', h1: '#881337', h2: '#e11d48', stripe: '#fff1f2', ac: '#e11d48', gold: '#fde047' },
        halopesa: { t: 'HALOPESA', h1: '#9a3412', h2: '#ea580c', stripe: '#fff7ed', ac: '#ea580c', gold: '#fef08a' },
        azampesa: { t: 'AZAMPESA', h1: '#083344', h2: '#0e7490', stripe: '#ecfeff', ac: '#0e7490', gold: '#fde047' },
        crdb:     { t: 'CRDB WAKALA', h1: '#14532d', h2: '#15803d', stripe: '#f0fdf4', ac: '#15803d', gold: '#fde047' },
        nmb:      { t: 'NMB WAKALA', h1: '#0c4a6e', h2: '#0369a1', stripe: '#f0f9ff', ac: '#0369a1', gold: '#fb923c' },
        nbc:      { t: 'NBC WAKALA', h1: '#1e3a8a', h2: '#1d4ed8', stripe: '#eff6ff', ac: '#1d4ed8', gold: '#fb7185' },
        selcom:   { t: 'SELCOM', h1: '#134e4a', h2: '#0f766e', stripe: '#f0fdfa', ac: '#0f766e', gold: '#fde047' }
    };
    const TZ_STARTER = [
        ['1,000', '1,999', '350', '50'],
        ['2,000', '2,999', '500', '60'],
        ['3,000', '4,999', '700', '100'],
        ['5,000', '9,999', '1,100', '150'],
        ['10,000', '19,999', '1,700', '250'],
        ['20,000', '29,999', '2,300', '350'],
        ['30,000', '49,999', '2,800', '450'],
        ['50,000', '99,999', '3,500', '600'],
        ['100,000', '199,999', '4,500', '900'],
        ['200,000', '299,999', '5,600', '1,200'],
        ['300,000', '499,999', '6,800', '1,600'],
        ['500,000', '999,999', '8,500', '2,200'],
        ['1,000,000', '3,000,000', '10,000', '3,000']
    ];
    const TZ = { prov: 'all', orient: 'portrait', rows: TZ_STARTER.map(r => r.slice()) };

    function tzBuildTable() {
        const tb = $('tz_tbody'); if (!tb) return;
        tb.innerHTML = '';
        TZ.rows.forEach((r, i) => {
            const tr = document.createElement('tr');
            for (let c = 0; c < 4; c++) {
                const td = document.createElement('td');
                const inp = document.createElement('input');
                inp.value = r[c];
                inp.oninput = () => { TZ.rows[i][c] = inp.value; debounce('tz', () => tzRender(true), 150); };
                td.appendChild(inp); tr.appendChild(td);
            }
            const tdd = document.createElement('td');
            const del = document.createElement('button');
            del.type = 'button'; del.className = 'tz-del'; del.textContent = '×';
            del.onclick = () => { TZ.rows.splice(i, 1); tzBuildTable(); tzRender(true); };
            tdd.appendChild(del); tr.appendChild(tdd);
            tb.appendChild(tr);
        });
    }

    let tzBusy = 0;
    async function tzRender(withWm) {
        const cv = $('tz_canvas'); if (!cv) return;
        const tok = ++tzBusy;
        const isLand = TZ.orient === 'landscape';
        const provKeys = TZ.prov === 'all' ? ['mpesa', 'mixx', 'airtel', 'halopesa', 'azampesa'] : [TZ.prov];
        const loadedPairs = (await Promise.all(provKeys.map(async k => ({ k, im: await loadLogoImg(k) })))).filter(x => x.im);
        if (tok !== tzBusy) return;

        const W = isLand ? 3508 : 2480, H = isLand ? 2480 : 3508; // True 300 DPI A4
        cv.width = W; cv.height = H;
        const ctx = enableHD(cv.getContext('2d'));
        const T = TZ_THEMES[TZ.prov] || TZ_THEMES.all;

        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        const pad = 100;

        // Top hero header banner
        const hasLogos = loadedPairs.length > 0;
        const hH = hasLogos ? (isLand ? 420 : 500) : (isLand ? 360 : 420);
        const g = ctx.createLinearGradient(0, 0, W, hH);
        g.addColorStop(0, T.h1); g.addColorStop(1, T.h2);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, hH);

        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath(); ctx.moveTo(W * 0.65, 0); ctx.lineTo(W, 0); ctx.lineTo(W, hH); ctx.lineTo(W * 0.8, hH); ctx.closePath(); ctx.fill();

        ctx.fillStyle = T.gold;
        ctx.fillRect(0, hH - 12, W, 12);

        const pillW = Math.min(W - pad * 2, isLand ? 1480 : 1540), pillH = isLand ? 50 : 54;
        const pillY = isLand ? 34 : 46;
        ctx.fillStyle = T.gold;
        roundRect(ctx, (W - pillW) / 2, pillY, pillW, pillH, pillH / 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        fitText(ctx, 'ORODHA RASMI YA VIWANGO VYA TOZO  •  ' + T.t, W / 2, pillY + pillH / 2, pillW - 44, isLand ? 24 : 26, '800', FONT, 17);

        let logoBottom = pillY + pillH;
        if (hasLogos) {
            const lpH = isLand ? 78 : 88;
            const lpGap = isLand ? 24 : 26;
            const maxSingleW = loadedPairs.length > 1 ? (isLand ? 280 : 280) : (isLand ? 340 : 360);
            const widths = loadedPairs.map(x => logoPillWidth(x.k, lpH, maxSingleW));
            const rowW = widths.reduce((a, b) => a + b, 0) + (loadedPairs.length - 1) * lpGap;
            let curX = (W - rowW) / 2;
            const lpY = pillY + pillH + (isLand ? 22 : 26);
            loadedPairs.forEach((x, idx) => {
                const pw = widths[idx];
                drawLogoPill(ctx, x.im, curX, lpY, pw, lpH, Math.round(lpH * 0.24), Math.round(lpH * 0.12), '#ffffff', false, x.k);
                curX += pw + lpGap;
            });
            logoBottom = lpY + lpH;
        }

        const shop = (val('tz_shop') || 'WAKALA WAKO').toUpperCase();
        ctx.fillStyle = '#fff';
        const shopY = hasLogos ? (logoBottom + (isLand ? 76 : 92)) : (isLand ? 196 : 232);
        fitText(ctx, shop, W / 2, shopY, W - pad * 2, isLand ? 92 : 104, '800', FONT, 44);

        const meta = [val('tz_loc') ? '📍 ' + val('tz_loc') : '', val('tz_phone') ? '☎ ' + val('tz_phone') : '', val('tz_date') ? 'Imesasishwa: ' + val('tz_date') : ''].filter(Boolean).join('   •   ');
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const metaY = hasLogos ? (shopY + (isLand ? 82 : 96)) : (isLand ? 292 : 340);
        fitText(ctx, meta || 'HUDUMA YA HARAKA, SALAMA & YA UHAKIKA', W / 2, metaY, W - pad * 2, isLand ? 34 : 36, '700', FONT, 20);

        // Table
        const tTop = hH + 68;
        const footH = 160;
        const tH = H - tTop - footH - 54;
        const tW = W - pad * 2;
        const colW = [tW * 0.27, tW * 0.27, tW * 0.23, tW * 0.23];
        const colX = [pad, pad + colW[0], pad + colW[0] + colW[1], pad + colW[0] + colW[1] + colW[2]];
        const rowCount = Math.max(1, TZ.rows.length);
        const headRowH = 104;
        const rowH = Math.min(176, Math.max(68, Math.floor((tH - headRowH) / rowCount)));

        ctx.fillStyle = T.ac;
        roundRect(ctx, pad, tTop, tW, headRowH, 20); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 ' + (isLand ? 36 : 38) + 'px ' + FONT;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ['KUTOKA (TZS)', 'HADI (TZS)', 'KUTOA (TZS)', 'KUTUMA (TZS)'].forEach((h, i) => {
            ctx.fillText(h, colX[i] + colW[i] / 2, tTop + headRowH / 2);
        });

        const fSz = Math.min(52, Math.max(30, Math.round(rowH * 0.42)));
        TZ.rows.forEach((r, i) => {
            const ry = tTop + headRowH + i * rowH;
            ctx.fillStyle = i % 2 === 1 ? T.stripe : '#ffffff';
            ctx.fillRect(pad, ry, tW, rowH);
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(pad, ry + rowH); ctx.lineTo(pad + tW, ry + rowH); ctx.stroke();

            // subtle vertical column lines
            for (let c = 1; c < 4; c++) {
                ctx.beginPath(); ctx.moveTo(colX[c], ry); ctx.lineTo(colX[c], ry + rowH); ctx.stroke();
            }

            ctx.font = '700 ' + fSz + 'px ' + MONO;
            for (let c = 0; c < 4; c++) {
                ctx.fillStyle = c === 2 ? T.h1 : '#0f172a';
                ctx.fillText(String(r[c] || '—'), colX[c] + colW[c] / 2, ry + rowH / 2);
            }
        });

        ctx.strokeStyle = T.ac; ctx.lineWidth = 5;
        roundRect(ctx, pad, tTop, tW, headRowH + rowCount * rowH, 20); ctx.stroke();

        // Footer trust bar
        const note = val('tz_note') || 'Tozo zinaweza kubadilika kulingana na mtoa huduma. Tafadhali hakiki kabla ya muamala.';
        ctx.fillStyle = '#f8fafc';
        roundRect(ctx, pad, H - footH, tW, 112, 20); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
        roundRect(ctx, pad, H - footH, tW, 112, 20); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
        fitText(ctx, note, W / 2, H - footH + 42, tW - 60, 32, '700', FONT, 18);
        ctx.fillStyle = T.ac;
        ctx.font = '800 24px ' + FONT;
        ctx.fillText('KARIBU SANA  •  MUAMALA WAKO NI SALAMA HAPA', W / 2, H - footH + 82);

        if (withWm && !PAID.tozo) drawWatermark(ctx, W, H);
    }

    function tzBind() {
        tzBuildTable();
        const sP = $('tz_provs');
        if (sP) sP.onclick = e => { const b = e.target.closest('button'); if (!b) return; TZ.prov = b.dataset.v; setSeg(sP, 'data-v', TZ.prov); tzRender(true); };
        const sO = $('tz_orient');
        if (sO) sO.onclick = e => { const b = e.target.closest('button'); if (!b) return; TZ.orient = b.dataset.v; setSeg(sO, 'data-v', TZ.orient); tzRender(true); };
        ['tz_shop', 'tz_phone', 'tz_loc', 'tz_date', 'tz_note'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('tz', () => tzRender(true), 160);
        });
        const dEl = $('tz_date'); if (dEl && !dEl.value) dEl.value = new Date().toISOString().slice(0, 10);
        tzRender(true);
    }

    window.spTZAddRow = () => { TZ.rows.push(['', '', '', '']); tzBuildTable(); tzRender(true); };
    window.spTZResetRows = () => { TZ.rows = TZ_STARTER.map(r => r.slice()); tzBuildTable(); tzRender(true); };
    window.spTZUnlock = () => unlockSvc('tozo', 'Bango la Tozo · ' + (val('tz_shop') || TZ.prov), () => tzRender(false));
    window.spTZDownload = async fmt => {
        if (!PAID.tozo) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await tzRender(false);
        const isLand = TZ.orient === 'landscape';
        await exportDoc($('tz_canvas'), fmt, 'TOZO_' + safeName(val('tz_shop')), {
            pngWidth: isLand ? 3508 : 2480,
            pdfWidth: isLand ? 3508 : 2480,
            pdfQuality: 0.98,
            pdfMm: isLand ? [297, 210] : [210, 297]
        });
    };
    window.spTZReset = () => resetPaid('tozo', () => tzRender(true));

    /* =====================================================================
       5. PASSPORT SIZE (passport) — Suits + AI/Fast BG Remove + TZ Portals + 300 DPI Sheet
       ===================================================================== */
    const PP_PORTALS = {
        tz_passport: { n: 'Passport TZ', w: 413, h: 531, kb: 100 },
        ajira: { n: 'Ajira Portal', w: 300, h: 300, kb: 50 },
        heslb: { n: 'HESLB', w: 300, h: 360, kb: 80 },
        tcu: { n: 'TCU', w: 240, h: 300, kb: 60 },
        nactvet: { n: 'NACTVET', w: 300, h: 300, kb: 100 },
        evisa: { n: 'e-Visa TZ', w: 350, h: 450, kb: 200 }
    };
    const PP_SHEETS = {
        '4x6_4': { n: '4×6" (Picha 4)', mm: [152.4, 101.6], cols: 2, rows: 2, pw: 1800, ph: 1200 },
        '4x6_6': { n: '4×6" (Picha 6)', mm: [152.4, 101.6], cols: 3, rows: 2, pw: 1800, ph: 1200 },
        'a4_8':  { n: 'A4 (Picha 8)', mm: [210, 297], cols: 2, rows: 4, pw: 2480, ph: 3508 },
        'a4_16': { n: 'A4 (Picha 16)', mm: [210, 297], cols: 4, rows: 4, pw: 2480, ph: 3508 }
    };
    const PP = {
        rawImg: null, cutout: null, bgColor: '#1D63DC', suit: 'none',
        portal: 'tz_passport', sheet: '4x6_6', view: 'single'
    };

    function ppFastMatte(im, tol) {
        const W = Math.min(1100, im.naturalWidth || im.width);
        const sc = W / (im.naturalWidth || im.width);
        const H = Math.max(1, Math.round((im.naturalHeight || im.height) * sc));
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = enableHD(c.getContext('2d')); x.drawImage(im, 0, 0, W, H);
        const img = x.getImageData(0, 0, W, H), d = img.data;

        let sr = 0, sg = 0, sb = 0, sn = 0;
        const samplePx = (px, py) => {
            const i = (py * W + px) * 4;
            sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; sn++;
        };
        for (let px = 0; px < W; px += Math.max(1, Math.floor(W / 30))) { samplePx(px, 2); samplePx(px, 6); }
        for (let py = 0; py < Math.floor(H * 0.55); py += Math.max(1, Math.floor(H / 25))) { samplePx(2, py); samplePx(W - 3, py); }
        const br = sr / sn, bg = sg / sn, bb = sb / sn;

        const dist = (px, py) => {
            const i = (py * W + px) * 4;
            const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
            return Math.sqrt(dr * dr + dg * dg + db * db);
        };
        const thr = tol * 2.15;
        const vis = new Uint8Array(W * H);
        const q = [];
        for (let px = 0; px < W; px++) { q.push(px); vis[px] = 1; }
        for (let py = 1; py < Math.floor(H * 0.92); py++) {
            const l = py * W, r = py * W + W - 1;
            q.push(l, r); vis[l] = 1; vis[r] = 1;
        }
        let head = 0;
        while (head < q.length) {
            const idx = q[head++];
            const px = idx % W, py = (idx - px) / W;
            const dd = dist(px, py);
            if (dd > thr) continue;
            const a = dd > thr * 0.72 ? Math.round(((dd - thr * 0.72) / (thr * 0.28)) * 255) : 0;
            d[idx * 4 + 3] = Math.min(d[idx * 4 + 3], a);
            const nbs = [];
            if (px > 0) nbs.push(idx - 1);
            if (px < W - 1) nbs.push(idx + 1);
            if (py > 0) nbs.push(idx - W);
            if (py < H - 1) nbs.push(idx + W);
            for (const nb of nbs) {
                if (!vis[nb]) { vis[nb] = 1; q.push(nb); }
            }
        }
        x.putImageData(img, 0, 0);
        return c;
    }

    /* ==================== SHARED AI AUTO-BG REMOVAL (Reuses cached U²-Net-P from /nida/ai-matte.js) ==================== */
    let aiMatteModP = null;
    function loadAiMatteMod() {
        if (!aiMatteModP) {
            aiMatteModP = import('/nida/ai-matte.js?v=2').catch(err => {
                aiMatteModP = null;
                throw err;
            });
        }
        return aiMatteModP;
    }
    function warmAiMatte() {
        loadAiMatteMod().then(m => { if (m && typeof m.warm === 'function') m.warm(); }).catch(() => {});
    }

    function hasTransparentBorder(d, W, H) {
        let tr = 0, tb = 0;
        for (let x = 0; x < W; x += 3) {
            tb += 2;
            if (d[x * 4 + 3] < 200) tr++;
            if (d[((H - 1) * W + x) * 4 + 3] < 200) tr++;
        }
        for (let y = 0; y < H; y += 3) {
            tb += 2;
            if (d[(y * W) * 4 + 3] < 200) tr++;
            if (d[(y * W + W - 1) * 4 + 3] < 200) tr++;
        }
        return tr / Math.max(1, tb) >= 0.12;
    }

    /* Edge de-fringing / color decontamination modeled on NIDA Studio for clean hair & shoulder edges */
    function defringeCutout(d, mask, W, H) {
        const smoothstep = (e0, e1, v) => {
            const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
            return t * t * (3 - 2 * t);
        };
        let bR = 0, bG = 0, bB = 0, bN = 0;
        for (let i = 0; i < W * H; i++) {
            if (mask[i] < 0.08) {
                const p = i * 4;
                bR += d[p]; bG += d[p + 1]; bB += d[p + 2]; bN++;
            }
        }
        if (bN > 0) { bR /= bN; bG /= bN; bB /= bN; }
        const sm = new Float32Array(mask);
        for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
                const i = y * W + x, a = mask[i];
                if (a > 0.04 && a < 0.96) {
                    sm[i] = mask[i - W - 1] * 0.075 + mask[i - W] * 0.125 + mask[i - W + 1] * 0.075 +
                            mask[i - 1] * 0.125 + a * 0.2 + mask[i + 1] * 0.125 +
                            mask[i + W - 1] * 0.075 + mask[i + W] * 0.125 + mask[i + W + 1] * 0.075;
                }
            }
        }
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const i = y * W + x, u = sm[i], p = i * 4;
                if (u < 0.08) {
                    d[p + 3] = 0;
                } else {
                    if (u < 0.9 && bN > 0) {
                        let lr = 0, lg = 0, lb = 0, ln = 0;
                        const y0 = Math.max(0, y - 4), y1 = Math.min(H - 1, y + 4);
                        const x0 = Math.max(0, x - 4), x1 = Math.min(W - 1, x + 4);
                        for (let yy = y0; yy <= y1; yy += 2) {
                            for (let xx = x0; xx <= x1; xx += 2) {
                                const ni = yy * W + xx;
                                if (sm[ni] < 0.08) {
                                    const np = ni * 4;
                                    lr += d[np]; lg += d[np + 1]; lb += d[np + 2]; ln++;
                                }
                            }
                        }
                        const br = ln ? lr / ln : bR, bg = ln ? lg / ln : bG, bb = ln ? lb / ln : bB;
                        const dn = Math.max(0.3, u);
                        const nr = (d[p] - br * (1 - dn)) / dn;
                        const ng = (d[p + 1] - bg * (1 - dn)) / dn;
                        const nb = (d[p + 2] - bb * (1 - dn)) / dn;
                        const mix = smoothstep(0.2, 0.85, u);
                        d[p] = Math.max(0, Math.min(255, d[p] * mix + nr * (1 - mix)));
                        d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * mix + ng * (1 - mix)));
                        d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * mix + nb * (1 - mix)));
                    }
                    d[p + 3] = Math.round(Math.max(0, Math.min(1, u)) * 255);
                }
            }
        }
    }

    async function runAutoAiCutout(im) {
        const iw = im.naturalWidth || im.width;
        const ih = im.naturalHeight || im.height;
        const maxSide = 900;
        const sc = Math.min(1, maxSide / Math.max(iw, ih));
        const W = Math.max(1, Math.round(iw * sc));
        const H = Math.max(1, Math.round(ih * sc));
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        enableHD(ctx);
        ctx.drawImage(im, 0, 0, W, H);
        const img = ctx.getImageData(0, 0, W, H);
        if (hasTransparentBorder(img.data, W, H)) {
            return { canvas: cv, method: 'alpha' };
        }
        try {
            const mod = await loadAiMatteMod();
            const mask = await mod.matte(cv, 0);
            if (!mask) throw new Error('empty mask');
            defringeCutout(img.data, mask, W, H);
            ctx.putImageData(img, 0, 0);
            return { canvas: cv, method: 'ai' };
        } catch (err) {
            return { canvas: ppFastMatte(im, 32), method: 'fallback' };
        }
    }

    function setAiStatusBar(elId, txt, cls, undoLabel, onUndo) {
        const el = $(elId); if (!el) return;
        el.innerHTML = '';
        el.className = 'sp-ai-status' + (cls ? ' ' + cls : '');
        if (!txt) return;
        const sp = document.createElement('span');
        sp.textContent = txt;
        el.appendChild(sp);
        if (undoLabel && typeof onUndo === 'function') {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'sp-ai-undo';
            b.textContent = undoLabel;
            b.onclick = onUndo;
            el.appendChild(b);
        }
    }

    function ppDrawSuit(ctx, suit, W, H, sy, ss) {
        if (!suit || suit === 'none') return;
        ctx.save();
        const cx = W / 2;
        const topY = H * (0.64 + sy);
        const sc = 1 + ss;
        ctx.translate(cx, topY);
        ctx.scale(sc, sc);
        const sw = W * 0.56, sh = H * 0.48;

        const isWomen = suit === 'women_black';
        const jacket = suit === 'men_navy' ? '#172554' : '#111827';
        const lapel = suit === 'men_navy' ? '#1e3a8a' : '#1f2937';
        const tie = suit === 'men_navy' ? '#1d4ed8' : '#b91c1c';

        ctx.fillStyle = jacket;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.3, 0);
        ctx.quadraticCurveTo(-sw * 0.85, sh * 0.08, -sw * 1.05, sh * 0.46);
        ctx.lineTo(-sw * 1.15, sh * 1.35);
        ctx.lineTo(sw * 1.15, sh * 1.35);
        ctx.lineTo(sw * 1.05, sh * 0.46);
        ctx.quadraticCurveTo(sw * 0.85, sh * 0.08, sw * 0.3, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-sw * 0.24, -sh * 0.02);
        ctx.lineTo(sw * 0.24, -sh * 0.02);
        ctx.lineTo(0, isWomen ? sh * 0.58 : sh * 0.68);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = Math.max(2, W * 0.004);
        ctx.beginPath();
        ctx.moveTo(-sw * 0.22, 0); ctx.lineTo(-sw * 0.04, sh * 0.22); ctx.lineTo(0, sh * 0.14);
        ctx.moveTo(sw * 0.22, 0); ctx.lineTo(sw * 0.04, sh * 0.22); ctx.lineTo(0, sh * 0.14);
        ctx.stroke();

        if (!isWomen) {
            ctx.fillStyle = tie;
            ctx.beginPath();
            ctx.moveTo(-sw * 0.06, sh * 0.14); ctx.lineTo(sw * 0.06, sh * 0.14);
            ctx.lineTo(sw * 0.04, sh * 0.25); ctx.lineTo(-sw * 0.04, sh * 0.25);
            ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-sw * 0.04, sh * 0.25); ctx.lineTo(sw * 0.04, sh * 0.25);
            ctx.lineTo(sw * 0.085, sh * 0.72); ctx.lineTo(0, sh * 0.85); ctx.lineTo(-sw * 0.085, sh * 0.72);
            ctx.closePath(); ctx.fill();
        }

        ctx.fillStyle = lapel;
        ctx.beginPath();
        ctx.moveTo(-sw * 0.25, -sh * 0.02); ctx.lineTo(-sw * 0.42, sh * 0.24); ctx.lineTo(-sw * 0.3, sh * 0.34); ctx.lineTo(0, isWomen ? sh * 0.62 : sh * 0.74);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sw * 0.25, -sh * 0.02); ctx.lineTo(sw * 0.42, sh * 0.24); ctx.lineTo(sw * 0.3, sh * 0.34); ctx.lineTo(0, isWomen ? sh * 0.62 : sh * 0.74);
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    function ppRenderSingle(W, H) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = PP.bgColor; ctx.fillRect(0, 0, W, H);
        const src = PP.cutout || PP.rawImg;
        if (src) {
            const zoom = Number(val('pp_zoom', 100)) / 100;
            const ox = Number(val('pp_ox', 0)) / 100;
            const oy = Number(val('pp_oy', 0)) / 100;
            const br = Number(val('pp_br', 100));
            const ct = Number(val('pp_ct', 100));
            ctx.save();
            ctx.filter = 'brightness(' + br + '%) contrast(' + ct + '%)';
            drawCoverImg(ctx, src, 0, 0, W, H, zoom, ox, oy);
            ctx.restore();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath(); ctx.arc(W / 2, H * 0.37, W * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(W / 2, H * 0.86, W * 0.36, H * 0.28, 0, Math.PI, Math.PI * 2); ctx.fill();
            ctx.fillStyle = PP.bgColor === '#FFFFFF' ? '#475569' : '#fff';
            ctx.font = '700 ' + Math.round(W * 0.068) + 'px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('Pakia Picha', W / 2, H * 0.92);
        }
        ppDrawSuit(ctx, PP.suit, W, H, Number(val('pp_sy', 0)) / 100, Number(val('pp_ss', 0)) / 100);
        return c;
    }

    function ppRender(withWm) {
        const cv = $('pp_canvas'); if (!cv) return;
        const P = PP_PORTALS[PP.portal] || PP_PORTALS.tz_passport;
        if (PP.view === 'sheet') {
            const S = PP_SHEETS[PP.sheet] || PP_SHEETS['4x6_6'];
            cv.width = S.pw; cv.height = S.ph;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S.pw, S.ph);
            const pad = Math.round(S.pw * 0.025), gap = Math.round(S.pw * 0.018);
            const cellW = (S.pw - pad * 2 - gap * (S.cols - 1)) / S.cols;
            const cellH = (S.ph - pad * 2 - gap * (S.rows - 1)) / S.rows;
            const ratio = P.w / P.h;
            let dw = cellW, dh = dw / ratio;
            if (dh > cellH) { dh = cellH; dw = dh * ratio; }
            const single = ppRenderSingle(Math.max(820, P.w * 3), Math.max(820, P.h * 3));
            for (let r = 0; r < S.rows; r++) {
                for (let c = 0; c < S.cols; c++) {
                    const x = pad + c * (cellW + gap) + (cellW - dw) / 2;
                    const y = pad + r * (cellH + gap) + (cellH - dh) / 2;
                    ctx.drawImage(single, x, y, dw, dh);
                    drawCutBox(ctx, x, y, dw, dh, '#94a3b8');
                }
            }
            if ($('pp_meta')) $('pp_meta').textContent = S.n + ' · 300 DPI · ' + P.n + ' (' + P.w + '×' + P.h + 'px)';
            if (withWm && !PAID.passport) drawWatermark(ctx, S.pw, S.ph);
        } else {
            const single = ppRenderSingle(P.w * 3, P.h * 3);
            cv.width = single.width; cv.height = single.height;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.drawImage(single, 0, 0);
            if ($('pp_meta')) $('pp_meta').textContent = P.n + ' · ' + P.w + '×' + P.h + 'px · Max ' + P.kb + ' KB JPEG';
            if (withWm && !PAID.passport) drawWatermark(ctx, cv.width, cv.height);
        }
    }

    async function ppExportPortalJpeg() {
        const P = PP_PORTALS[PP.portal] || PP_PORTALS.tz_passport;
        const single = ppRenderSingle(P.w, P.h);
        const maxBytes = P.kb * 1024;
        let lo = 0.25, hi = 0.96, best = null;
        for (let step = 0; step < 8; step++) {
            const mid = (lo + hi) / 2;
            const blob = await new Promise(r => single.toBlob(r, 'image/jpeg', mid));
            if (!blob) break;
            if (blob.size <= maxBytes) { best = blob; lo = mid; }
            else hi = mid;
        }
        if (!best) best = await new Promise(r => single.toBlob(r, 'image/jpeg', 0.25));
        await saveCustomBlob(best, 'PASSPORT_' + PP.portal.toUpperCase() + '_' + P.w + 'x' + P.h + '.jpg');
    }

    let ppBgTok = 0;
    function ppSetAiStatus(txt, cls, undoLabel, onUndo) {
        setAiStatusBar('pp_ai_status', txt, cls, undoLabel, onUndo);
    }

    async function ppRunAutoBg(im) {
        const tok = ++ppBgTok;
        ppSetAiStatus('AI inaondoa background...', 'loading');
        const res = await runAutoAiCutout(im);
        if (tok !== ppBgTok) return;
        PP.cutout = res.canvas;
        if (res.method === 'ai') {
            ppSetAiStatus('✓ Background imeondolewa kwa AI', 'ok', 'Rudisha asili', () => window.spPPRestoreBg());
        } else if (res.method === 'alpha') {
            ppSetAiStatus('✓ Picha haina background tayari', 'ok');
        } else {
            ppSetAiStatus('✓ Background imeondolewa (hali ya haraka)', 'err', 'Rudisha asili', () => window.spPPRestoreBg());
        }
        ppRender(true);
    }

    function ppBind() {
        const upLabel = $('pp_up');
        if (upLabel) upLabel.addEventListener('pointerdown', warmAiMatte, { once: true });
        const up = $('pp_file');
        if (up) up.onchange = async e => {
            const f = e.target.files && e.target.files[0]; if (!f) return;
            try {
                PP.rawImg = await loadFileImg(f);
                PP.cutout = null;
                $('pp_up').classList.add('has-img'); $('pp_up_lbl').textContent = '✓ ' + f.name;
                ppRender(true);
                ppRunAutoBg(PP.rawImg);
            } catch (err) { notice(err.message, 'error'); }
        };
        const sw = $('pp_swatches');
        if (sw) sw.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            PP.bgColor = b.dataset.c; setSeg(sw, 'data-c', PP.bgColor); ppRender(true);
        };
        const sSuit = $('pp_suits');
        if (sSuit) sSuit.onclick = e => {
            const b = e.target.closest('button'); if (!b) return;
            PP.suit = b.dataset.v || 'none'; setSeg(sSuit, 'data-v', PP.suit);
            const box = $('pp_suit_adj'); if (box) box.style.display = PP.suit === 'none' ? 'none' : '';
            ppRender(true);
        };
        ['pp_zoom', 'pp_ox', 'pp_oy', 'pp_br', 'pp_ct', 'pp_sy', 'pp_ss'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => {
                const vEl = $(id + '_v');
                if (vEl) vEl.textContent = el.value + (['pp_zoom', 'pp_br', 'pp_ct'].includes(id) ? '%' : '');
                debounce('pp', () => ppRender(true), 60);
            };
        });
        const sPort = $('pp_portals');
        if (sPort) sPort.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.portal = b.dataset.v; setSeg(sPort, 'data-v', PP.portal); ppRender(true); };
        const sSh = $('pp_sheets');
        if (sSh) sSh.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.sheet = b.dataset.v; PP.view = 'sheet'; setSeg(sSh, 'data-v', PP.sheet); if ($('pp_views')) setSeg($('pp_views'), 'data-v', 'sheet'); ppRender(true); };
        const sVw = $('pp_views');
        if (sVw) sVw.onclick = e => { const b = e.target.closest('button'); if (!b) return; PP.view = b.dataset.v; setSeg(sVw, 'data-v', PP.view); ppRender(true); };
        ppRender(true);
    }

    window.spPPResetAdj = () => {
        const defaults = { pp_zoom: 100, pp_ox: 0, pp_oy: 0, pp_br: 100, pp_ct: 100, pp_sy: 0, pp_ss: 0 };
        Object.keys(defaults).forEach(id => {
            const el = $(id); if (el) el.value = String(defaults[id]);
            const vEl = $(id + '_v');
            if (vEl) vEl.textContent = defaults[id] + (['pp_zoom', 'pp_br', 'pp_ct'].includes(id) ? '%' : '');
        });
        ppRender(true);
    };

    window.spPPFastBg = () => {
        if (!PP.rawImg) { notice('Pakia picha ya uso kwanza.', 'error'); return; }
        PP.cutout = ppFastMatte(PP.rawImg, 32);
        ppSetAiStatus('✓ Background imeondolewa (haraka)', 'ok', 'Rudisha asili', () => window.spPPRestoreBg());
        ppRender(true);
    };
    window.spPPAiBg = async () => {
        if (!PP.rawImg) { notice('Pakia picha ya uso kwanza.', 'error'); return; }
        await ppRunAutoBg(PP.rawImg);
    };
    window.spPPRestoreBg = () => {
        ppBgTok++;
        PP.cutout = null;
        ppSetAiStatus('Picha ya asili imerudishwa', '', 'Ondoa BG kwa AI', () => window.spPPAiBg());
        ppRender(true);
    };
    window.spPPUnlock = () => {
        if (!PP.rawImg) { notice('Pakia picha ya passport kwanza.', 'error'); return; }
        unlockSvc('passport', 'Passport Size · ' + PP_PORTALS[PP.portal].n, () => ppRender(false));
    };
    window.spPPDownloadPortal = async () => {
        if (!PAID.passport) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ppExportPortalJpeg();
    };
    window.spPPDownloadSheet = async fmt => {
        if (!PAID.passport) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const old = PP.view; PP.view = 'sheet'; ppRender(false);
        const S = PP_SHEETS[PP.sheet] || PP_SHEETS['4x6_6'];
        await exportDoc($('pp_canvas'), fmt, 'PASSPORT_SHEET_' + PP.sheet.toUpperCase(), { pngWidth: S.pw, pdfWidth: S.pw, pdfQuality: 0.98, pdfMm: S.mm });
        PP.view = old; ppRender(false);
    };
    window.spPPReset = () => {
        ppBgTok++;
        PP.rawImg = null; PP.cutout = null;
        if ($('pp_up')) { $('pp_up').classList.remove('has-img'); $('pp_up_lbl').textContent = 'Pakia Picha ya Uso'; }
        if ($('pp_file')) $('pp_file').value = '';
        ppSetAiStatus('');
        resetPaid('passport', () => ppRender(true));
    };

    /* =====================================================================
       6. SAHIHI & MUHURI (sigstamp) — 2000px Ultra-Sharp Transparent PNG
       ===================================================================== */
    const SS = { img: null, rot: 0, ink: 'stamp_blue', trim: true };
    const SS_INKS = {
        orig: null,
        black: [15, 23, 42],
        pen_blue: [29, 78, 216],
        stamp_blue: [30, 58, 138],
        red: [185, 28, 28],
        green: [4, 120, 87]
    };

    function ssProcess(transparent) {
        if (!SS.img) return null;
        const iw = SS.img.naturalWidth || SS.img.width, ih = SS.img.naturalHeight || SS.img.height;
        const swap = (SS.rot % 180) !== 0;
        const rw = swap ? ih : iw, rh = swap ? iw : ih;
        const sc = Math.min(1, 2000 / Math.max(rw, rh));
        const W = Math.max(1, Math.round(rw * sc)), H = Math.max(1, Math.round(rh * sc));
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(SS.rot * Math.PI / 180);
        ctx.drawImage(SS.img, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc); ctx.restore();

        const img = ctx.getImageData(0, 0, W, H), d = img.data;
        const thr = Number(val('ss_thr', 42));
        const strength = Number(val('ss_str', 140)) / 100;

        const gw = 16, gh = 16;
        const bgLum = new Float32Array(gw * gh);
        for (let gy = 0; gy < gh; gy++) {
            for (let gx = 0; gx < gw; gx++) {
                const x0 = Math.floor(gx * W / gw), x1 = Math.floor((gx + 1) * W / gw);
                const y0 = Math.floor(gy * H / gh), y1 = Math.floor((gy + 1) * H / gh);
                let mx = 128;
                const hist = [];
                for (let py = y0; py < y1; py += 4) {
                    for (let px = x0; px < x1; px += 4) {
                        const i = (py * W + px) * 4;
                        hist.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
                    }
                }
                if (hist.length) { hist.sort((a, b) => a - b); mx = hist[Math.floor(hist.length * 0.85)]; }
                bgLum[gy * gw + gx] = mx;
            }
        }

        const inkRGB = SS_INKS[SS.ink];
        let minX = W, minY = H, maxX = 0, maxY = 0, found = false;

        for (let py = 0; py < H; py++) {
            const gy = Math.min(gh - 1, Math.floor(py * gh / H));
            for (let px = 0; px < W; px++) {
                const gx = Math.min(gw - 1, Math.floor(px * gw / W));
                const idx = (py * W + px) * 4;
                const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
                const diff = bgLum[gy * gw + gx] - lum;
                if (diff <= thr * 0.55) {
                    d[idx + 3] = 0;
                } else {
                    let a = Math.min(1, ((diff - thr * 0.55) / Math.max(12, thr * 1.15)) * strength);
                    if (a > 0.12) {
                        found = true;
                        if (px < minX) minX = px; if (px > maxX) maxX = px;
                        if (py < minY) minY = py; if (py > maxY) maxY = py;
                    }
                    if (inkRGB) { d[idx] = inkRGB[0]; d[idx + 1] = inkRGB[1]; d[idx + 2] = inkRGB[2]; }
                    d[idx + 3] = Math.round(a * 255);
                }
            }
        }
        ctx.putImageData(img, 0, 0);

        let sx = 0, sy = 0, sw = W, sh = H;
        if (SS.trim && found) {
            const pad = 28;
            sx = Math.max(0, minX - pad); sy = Math.max(0, minY - pad);
            sw = Math.min(W - sx, maxX - minX + pad * 2);
            sh = Math.min(H - sy, maxY - minY + pad * 2);
        }
        const out = document.createElement('canvas'); out.width = Math.max(1, sw); out.height = Math.max(1, sh);
        const ox = enableHD(out.getContext('2d'));
        if (!transparent) { ox.fillStyle = '#fff'; ox.fillRect(0, 0, out.width, out.height); }
        ox.drawImage(c, sx, sy, sw, sh, 0, 0, out.width, out.height);
        return out;
    }

    function ssRender(withWm) {
        const cv = $('ss_canvas'); if (!cv) return;
        const proc = ssProcess(true);
        if (!proc) {
            cv.width = 900; cv.height = 460;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.clearRect(0, 0, 900, 460);
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
            ctx.strokeRect(20, 20, 860, 420); ctx.setLineDash([]);
            ctx.fillStyle = '#475569'; ctx.font = '700 32px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('Pakia Picha ya Sahihi au Muhuri', 450, 220);
            ctx.font = '500 22px ' + FONT;
            ctx.fillText('Matokeo yatatoka PNG bila background (Transparent)', 450, 268);
            if ($('ss_meta')) $('ss_meta').textContent = 'Transparent PNG Ready · Max 2000px';
            return;
        }
        cv.width = proc.width; cv.height = proc.height;
        const ctx = enableHD(cv.getContext('2d'));
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(proc, 0, 0);
        if ($('ss_meta')) $('ss_meta').textContent = proc.width + '×' + proc.height + 'px · Ultra-Sharp Transparent PNG';
        if (withWm && !PAID.sigstamp) drawWatermark(ctx, cv.width, cv.height);
    }

    function ssBind() {
        const up = $('ss_file');
        if (up) up.onchange = async e => {
            const f = e.target.files && e.target.files[0]; if (!f) return;
            try { SS.img = await loadFileImg(f); $('ss_up').classList.add('has-img'); $('ss_up_lbl').textContent = '✓ ' + f.name; ssRender(true); }
            catch (err) { notice(err.message, 'error'); }
        };
        const segInk = $('ss_inks');
        if (segInk) segInk.onclick = e => { const b = e.target.closest('button'); if (!b) return; SS.ink = b.dataset.v; setSeg(segInk, 'data-v', SS.ink); ssRender(true); };
        ['ss_thr', 'ss_str'].forEach(id => {
            const el = $(id); if (!el) return;
            el.oninput = () => { $(id + '_v').textContent = el.value; debounce('ss', () => ssRender(true), 80); };
        });
        const tr = $('ss_trim'); if (tr) tr.onchange = () => { SS.trim = tr.checked; ssRender(true); };
        ssRender(true);
    }

    window.spSSRotate = () => { SS.rot = (SS.rot + 90) % 360; ssRender(true); };
    window.spSSPreset = mode => {
        const set = (id, v) => { const el = $(id); if (el) el.value = String(v); const ve = $(id + '_v'); if (ve) ve.textContent = String(v); };
        if (mode === 'stamp') { SS.ink = 'stamp_blue'; set('ss_thr', 42); set('ss_str', 155); }
        else if (mode === 'pen') { SS.ink = 'pen_blue'; set('ss_thr', 34); set('ss_str', 180); }
        else if (mode === 'black') { SS.ink = 'black'; set('ss_thr', 38); set('ss_str', 190); }
        if ($('ss_inks')) setSeg($('ss_inks'), 'data-v', SS.ink);
        ssRender(true);
    };
    window.spSSUnlock = () => {
        if (!SS.img) { notice('Pakia picha ya sahihi au muhuri kwanza.', 'error'); return; }
        unlockSvc('sigstamp', 'Sahihi & Muhuri · ' + SS.ink, () => ssRender(false));
    };
    window.spSSDownload = async mode => {
        if (!PAID.sigstamp) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        if (mode === 'trans') {
            const clean = ssProcess(true);
            if (!clean) return;
            const blob = await new Promise(r => clean.toBlob(r, 'image/png'));
            await saveCustomBlob(blob, 'SAHIHI_MUHURI_TRANSPARENT.png');
        } else {
            const white = ssProcess(false);
            if (!white) return;
            await exportDoc(white, mode === 'pdf' ? 'pdf' : 'png', 'SAHIHI_MUHURI', { pngWidth: Math.min(2000, white.width), pdfWidth: 2480, pdfQuality: 0.98 });
        }
    };
    window.spSSReset = () => {
        SS.img = null; SS.rot = 0;
        if ($('ss_up')) { $('ss_up').classList.remove('has-img'); $('ss_up_lbl').textContent = 'Pakia Sahihi / Muhuri'; }
        if ($('ss_file')) $('ss_file').value = '';
        resetPaid('sigstamp', () => ssRender(true));
    };

    /* =====================================================================
       7. KADI YA KAZI / VICOBA (idcard) — EXCLUSIVE LOCKED PER-ACCOUNT DESIGN
       12 palettes × 6 headers × 6 security patterns × 3 photo frames × 4 backs = 5,184 unique looks
       Strict: ONE immutable design bound to currentUser.id — no switching allowed!
       ===================================================================== */
    const ID_PALETTES = [
        { name: 'Sovereign Navy',   p1: '#0a1d4a', p2: '#1d4ed8', ac: '#f5b700', bg: '#f4f8ff', soft: '#dbeafe' },
        { name: 'Emerald Heritage', p1: '#064e3b', p2: '#059669', ac: '#fbbf24', bg: '#f0fdf8', soft: '#d1fae5' },
        { name: 'Royal Indigo',     p1: '#1e1b4b', p2: '#4f46e5', ac: '#38bdf8', bg: '#f4f5ff', soft: '#e0e7ff' },
        { name: 'Crimson Crest',    p1: '#7f1d1d', p2: '#dc2626', ac: '#fde047', bg: '#fff5f5', soft: '#fee2e2' },
        { name: 'Teal Executive',   p1: '#0f4c5c', p2: '#0d9488', ac: '#fcd34d', bg: '#f0fdfa', soft: '#ccfbf1' },
        { name: 'Royal Amber',      p1: '#451a03', p2: '#b45309', ac: '#fde68a', bg: '#fffbeb', soft: '#fef3c7' },
        { name: 'Sapphire Pearl',   p1: '#0c4a6e', p2: '#0284c7', ac: '#facc15', bg: '#f0f9ff', soft: '#e0f2fe' },
        { name: 'Forest Gold',      p1: '#14532d', p2: '#16a34a', ac: '#fde047', bg: '#f2fcf4', soft: '#dcfce7' },
        { name: 'Plum Imperial',    p1: '#4a044e', p2: '#9333ea', ac: '#fcd34d', bg: '#faf5ff', soft: '#f3e8ff' },
        { name: 'Cobalt Luxe',      p1: '#172554', p2: '#2563eb', ac: '#fbbf24', bg: '#f3f7ff', soft: '#dbeafe' },
        { name: 'Maroon Gold',      p1: '#500724', p2: '#be123c', ac: '#facc15', bg: '#fff1f4', soft: '#ffe4e6' },
        { name: 'Oceanic Emerald',  p1: '#083344', p2: '#0891b2', ac: '#fde047', bg: '#eefcff', soft: '#cffafe' }
    ];
    const ID_HEADERS = ['arch', 'diagonal', 'pillar', 'ribbon', 'split', 'wave'];
    const ID_HEADER_LABELS = {
        arch: 'Tao la Kifahari', diagonal: 'Mstari wa Mshazari', pillar: 'Nguzo ya Upande',
        ribbon: 'Ukanda wa Juu', split: 'Mgawanyo wa Kisasa', wave: 'Wimbi la Usalama'
    };
    const ID_PATTERNS = ['waves', 'dots', 'grid', 'hex', 'arcs', 'lines'];
    const ID_FRAMES = ['roundrect', 'arch', 'shield'];
    const ID_BACKS = ['magstripe', 'sideband', 'framed', 'splitband'];

    function mix32(str) {
        // FNV-1a 32-bit followed by Murmur3/SplitMix32 avalanche so sequential IDs diverge strongly
        let h = 2166136261 >>> 0;
        const s = String(str);
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        h = (h ^ (h >>> 16)) >>> 0;
        h = Math.imul(h, 0x85ebca6b) >>> 0;
        h = (h ^ (h >>> 13)) >>> 0;
        h = Math.imul(h, 0xc2b2ae35) >>> 0;
        h = (h ^ (h >>> 16)) >>> 0;
        return h >>> 0;
    }

    function getAccountIdTheme(user) {
        const isGuest = !(user && user.id != null && String(user.id).trim() !== '');
        if (isGuest) {
            return {
                isGuest: true,
                code: 'OFFICIAL',
                palette: { name: 'Emerald Heritage', p1: '#064e3b', p2: '#059669', ac: '#fbbf24', bg: '#f0fdf8', soft: '#d1fae5' },
                header: 'wave',
                headerLabel: 'Wimbi la Usalama',
                pattern: 'waves',
                frame: 'roundrect',
                back: 'splitband'
            };
        }
        const key = 'KP-ID-V1:' + String(user.id).trim();
        const h1 = mix32(key);
        const h2 = mix32(key + ':hdr');
        const h3 = mix32(key + ':pat');
        const h4 = mix32(key + ':frm');
        const h5 = mix32(key + ':bck');
        const palette = ID_PALETTES[h1 % ID_PALETTES.length];
        const header = ID_HEADERS[h2 % ID_HEADERS.length];
        const pattern = ID_PATTERNS[h3 % ID_PATTERNS.length];
        const frame = ID_FRAMES[h4 % ID_FRAMES.length];
        const back = ID_BACKS[h5 % ID_BACKS.length];
        const codeNum = String((h1 % 9000) + 1000);
        return {
            isGuest: false,
            code: 'STD-' + codeNum,
            palette,
            header,
            headerLabel: ID_HEADER_LABELS[header] || header,
            pattern,
            frame,
            back
        };
    }

    // Export deterministic helper cleanly for quick audits
    window.kpGetAccountIdTheme = getAccountIdTheme;

    function currentIdTheme() {
        return getAccountIdTheme(typeof currentUser !== 'undefined' ? currentUser : null);
    }

    function idUpdateAcctBadge() {
        const card = $('id_acct_badge'); if (!card) return;
        const T = currentIdTheme();
        const P = T.palette;
        card.style.background = 'linear-gradient(135deg,' + P.p1 + ',' + P.p2 + ')';
        card.style.borderColor = P.ac;
        const codeEl = $('id_acct_code');
        const nameEl = $('id_acct_name');
        const descEl = $('id_acct_desc');
        const swEl = $('id_acct_swatches');
        if (codeEl) codeEl.textContent = T.isGuest ? (FREE_PREVIEW() ? 'OFFICIAL' : 'INGIA KWANZA') : T.code;
        if (nameEl) nameEl.textContent = T.isGuest
            ? (FREE_PREVIEW() ? P.name + ' · ' + T.headerLabel : 'Ingia Kuona Muonekano Wako')
            : P.name + ' · ' + T.headerLabel;
        if (descEl) descEl.textContent = T.isGuest
            ? (FREE_PREVIEW()
                ? 'Hali ya majaribio: Rangi rasmi ya kifahari imewashwa. Sahihi ya mkono ya kiofisi inatolewa yenyewe (au pakia yako).'
                : 'Kila akaunti ya KarataPro inapewa muonekano wake mmoja wa kipekee uliolindwa. Akaunti moja haiwezi kuwa na muonekano zaidi ya mmoja.')
            : 'Muonekano huu ni wa akaunti yako pekee na hauwezi kubadilishwa.';
        if (swEl) {
            swEl.innerHTML =
                '<i style="background:' + P.p1 + '"></i>' +
                '<i style="background:' + P.p2 + '"></i>' +
                '<i style="background:' + P.ac + '"></i>' +
                '<span>' + (T.isGuest ? (FREE_PREVIEW() ? 'EMERALD GOLD' : 'PREVIEW') : '1 OF 5,184 LOOKS') + '</span>';
        }
        let loginBtn = card.querySelector('.id-acct-btn');
        if (T.isGuest && !FREE_PREVIEW()) {
            if (!loginBtn) {
                loginBtn = document.createElement('button');
                loginBtn.type = 'button';
                loginBtn.className = 'id-acct-btn';
                loginBtn.textContent = 'Ingia Kuona Muonekano Wako';
                loginBtn.onclick = () => { if (typeof openAuthModal === 'function') openAuthModal('login'); };
                card.appendChild(loginBtn);
            }
        } else if (loginBtn) {
            loginBtn.remove();
        }
    }

    const IDC = { view: 'both', photo: null, rawPhoto: null, logo: null, sig: null };
    let idBgTok = 0;
    function idSetAiStatus(txt, cls, undoLabel, onUndo) {
        setAiStatusBar('id_ai_status', txt, cls, undoLabel, onUndo);
    }

    /* Real calligraphic cursive signature powered by local Allura-Regular.ttf + subtle fountain-pen underline flourish */
    let sigFontPromise = null;
    function ensureSigFont() {
        if (sigFontPromise) return sigFontPromise;
        if (typeof FontFace !== 'undefined' && document.fonts) {
            const ff = new FontFace('AlluraSig', 'url(/fonts/Allura-Regular.ttf)');
            sigFontPromise = ff.load().then(loaded => {
                document.fonts.add(loaded);
                return true;
            }).catch(() => false);
        } else {
            sigFontPromise = Promise.resolve(false);
        }
        return sigFontPromise;
    }

    function toTitleCase(w) {
        if (!w) return '';
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }

    function formatSigName(raw, isOrg) {
        const clean = String(raw || '').replace(/[^a-zA-Z\s'-]/g, ' ').trim();
        const words = clean.split(/\s+/).filter(Boolean);
        if (!words.length) return isOrg ? 'Official' : 'Signature';
        if (isOrg) {
            if (words.length === 1) return toTitleCase(words[0]);
            const second = words[1].toUpperCase();
            if (second === 'COMPANY' || second === 'LTD' || second === 'LIMITED' || second === 'GROUP') {
                return toTitleCase(words[0]) + ' Co.';
            }
            return toTitleCase(words[0]) + ' ' + words[1].charAt(0).toUpperCase() + '.';
        }
        if (words.length === 1) return toTitleCase(words[0]);
        if (words.length === 2) return toTitleCase(words[0]) + ' ' + toTitleCase(words[1]);
        // 3+ words e.g. "AMOSI SAMWELI JOSEPH" -> "Amosi S. Joseph"
        return toTitleCase(words[0]) + ' ' + words[1].charAt(0).toUpperCase() + '. ' + toTitleCase(words[words.length - 1]);
    }

    function drawOfficialSignature(ctx, name, x, y, w, h, inkColor, isOrg) {
        const sigText = formatSigName(name, isOrg);
        const ink = inkColor || '#0b2663';
        const baseY = y + h * 0.66;

        ctx.save();
        ctx.translate(x + w * 0.5, baseY);
        ctx.rotate(-0.055); // slight natural executive upward slant

        // Measure & fit real cursive name using local AlluraSig font
        const maxTxtW = w * 0.94;
        let sz = Math.round(h * 0.86);
        const minSz = 24;
        const sigFontStack = '"AlluraSig", "Brush Script MT", "Apple Chancery", "Segoe Script", cursive';
        while (sz > minSz) {
            ctx.font = '400 ' + sz + 'px ' + sigFontStack;
            if (ctx.measureText(sigText).width <= maxTxtW) break;
            sz -= 1;
        }
        ctx.font = '400 ' + sz + 'px ' + sigFontStack;
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const drawnW = Math.min(maxTxtW, ctx.measureText(sigText).width);

        // Crisp double-pass ink richness (like a wet fountain pen nib!)
        ctx.fillText(sigText, 0, 0, maxTxtW);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillText(sigText, 0.7, 0.3, maxTxtW);
        ctx.restore();

        // Subtle official tapering ink underline swoosh right beneath the name
        const swW = Math.max(w * 0.58, drawnW * 0.86);
        const swY = h * 0.14;
        ctx.strokeStyle = ink;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = Math.max(1.6, h * 0.025);
        ctx.beginPath();
        ctx.moveTo(-swW * 0.48, swY + 2);
        ctx.quadraticCurveTo(-swW * 0.06, swY - 5, swW * 0.48, swY - 1);
        ctx.stroke();

        ctx.restore();
    }

    function idDrawPattern(ctx, W, H, pattern, col) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.085;
        ctx.lineWidth = 1.6;
        if (pattern === 'waves') {
            for (let y = 170; y < H; y += 28) {
                ctx.beginPath();
                for (let x = 0; x <= W; x += 24) {
                    const yy = y + Math.sin(x * 0.018 + y * 0.05) * 9;
                    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
                }
                ctx.stroke();
            }
        } else if (pattern === 'dots') {
            for (let y = 190; y < H - 50; y += 26) {
                for (let x = 22; x < W; x += 26) {
                    ctx.beginPath(); ctx.arc(x + ((y / 26) % 2 ? 13 : 0), y, 2.5, 0, Math.PI * 2); ctx.fill();
                }
            }
        } else if (pattern === 'grid') {
            for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        } else if (pattern === 'hex') {
            const s = 26;
            for (let y = 150; y < H + s; y += s * 1.5) {
                for (let x = 0; x < W + s; x += s * 1.732) {
                    const ox = (Math.round(y / (s * 1.5)) % 2) * (s * 0.866);
                    ctx.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = Math.PI / 3 * k + Math.PI / 6;
                        const px = x + ox + Math.cos(a) * s * 0.65;
                        const py = y + Math.sin(a) * s * 0.65;
                        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.closePath(); ctx.stroke();
                }
            }
        } else if (pattern === 'arcs') {
            for (let r = 80; r < 980; r += 44) {
                ctx.beginPath(); ctx.arc(W - 80, H - 40, r, Math.PI, Math.PI * 1.75); ctx.stroke();
            }
        } else {
            for (let x = -H; x < W + H; x += 28) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * 0.55, H); ctx.stroke();
            }
        }
        ctx.restore();
    }

    function idClipPhotoFrame(ctx, px, py, pw, ph, frame) {
        if (frame === 'arch') {
            const r = pw / 2;
            ctx.beginPath();
            ctx.moveTo(px, py + ph - 18);
            ctx.lineTo(px, py + r);
            ctx.arc(px + r, py + r, r, Math.PI, 0, false);
            ctx.lineTo(px + pw, py + ph - 18);
            ctx.quadraticCurveTo(px + pw, py + ph, px + pw - 18, py + ph);
            ctx.lineTo(px + 18, py + ph);
            ctx.quadraticCurveTo(px, py + ph, px, py + ph - 18);
            ctx.closePath();
        } else if (frame === 'shield') {
            ctx.beginPath();
            ctx.moveTo(px + 18, py);
            ctx.lineTo(px + pw - 18, py);
            ctx.quadraticCurveTo(px + pw, py, px + pw, py + 18);
            ctx.lineTo(px + pw, py + ph * 0.72);
            ctx.quadraticCurveTo(px + pw, py + ph * 0.9, px + pw / 2, py + ph);
            ctx.quadraticCurveTo(px, py + ph * 0.9, px, py + ph * 0.72);
            ctx.lineTo(px, py + 18);
            ctx.quadraticCurveTo(px, py, px + 18, py);
            ctx.closePath();
        } else {
            roundRect(ctx, px, py, pw, ph, 18);
        }
    }

    async function idDrawFront(ctx, x, y, W, H) {
        const T = currentIdTheme();
        const P = T.palette;
        const org = (val('id_org') || 'TAASISI / KIKUNDI').toUpperCase();
        const tag = (val('id_tag') || 'KITAMBULISHO CHA MWANACHAMA').toUpperCase();
        const name = (val('id_name') || 'JINA KAMILI').toUpperCase();
        const role = (val('id_role') || 'MWANACHAMA / MFANYAKAZI').toUpperCase();
        const idno = (val('id_no') || 'KP-2026-001').toUpperCase();
        const phone = val('id_phone') || '07XX XXX XXX';
        const valid = val('id_valid') || '12/2027';

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);
        roundRect(ctx, 0, 0, W, H, 28); ctx.clip();

        // Card base + subtle security guilloche pattern
        ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
        idDrawPattern(ctx, W, H, T.pattern, P.p2);

        // Watermark emblem on right side
        ctx.save();
        ctx.globalAlpha = 0.055;
        ctx.fillStyle = P.p1;
        ctx.beginPath(); ctx.arc(W - 140, H * 0.56, 175, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = '#fff';
        ctx.font = '900 130px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(org.slice(0, 2), W - 140, H * 0.56);
        ctx.restore();

        // Header geometry unique to this account
        const g = ctx.createLinearGradient(0, 0, W, 200);
        g.addColorStop(0, P.p1); g.addColorStop(1, P.p2);
        const isPillar = T.header === 'pillar';

        ctx.fillStyle = g;
        if (isPillar) {
            ctx.fillRect(0, 0, 34, H);
            ctx.fillStyle = P.ac; ctx.fillRect(34, 0, 9, H);
            ctx.fillStyle = g;
            ctx.fillRect(34, 0, W - 34, 162);
            ctx.fillStyle = P.ac;
            ctx.fillRect(34, 158, W - 34, 9);
        } else if (T.header === 'diagonal') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 138); ctx.lineTo(0, 192); ctx.closePath(); ctx.fill();
            ctx.fillStyle = P.ac;
            ctx.beginPath(); ctx.moveTo(0, 188); ctx.lineTo(W, 134); ctx.lineTo(W, 146); ctx.lineTo(0, 200); ctx.closePath(); ctx.fill();
        } else if (T.header === 'arch') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 142); ctx.quadraticCurveTo(W * 0.5, 212, 0, 142); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(0, 145); ctx.quadraticCurveTo(W * 0.5, 215, W, 145); ctx.stroke();
        } else if (T.header === 'wave') {
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 168);
            ctx.bezierCurveTo(W * 0.72, 118, W * 0.34, 218, 0, 152); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(0, 155); ctx.bezierCurveTo(W * 0.34, 221, W * 0.72, 121, W, 171); ctx.stroke();
        } else if (T.header === 'split') {
            ctx.fillRect(0, 0, W, 158);
            ctx.fillStyle = P.ac;
            ctx.beginPath(); ctx.moveTo(W * 0.72, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 158); ctx.lineTo(W * 0.65, 158); ctx.closePath(); ctx.fill();
            ctx.fillStyle = P.ac; ctx.fillRect(0, 156, W, 8);
        } else {
            ctx.fillRect(0, 0, W, 162);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 158, W, 10);
        }

        // Logo circle
        const lx = isPillar ? 114 : 92, ly = 80;
        if (IDC.logo) {
            ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, 48, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
            drawContainImg(ctx, IDC.logo, lx - 42, ly - 42, 84, 84); ctx.restore();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(lx, ly, 48, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(lx, ly, 45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(org.slice(0, 2), lx, ly + 1);
        }

        const txLeft = isPillar ? 182 : 158;
        const txMaxW = T.header === 'split' ? W * 0.64 - txLeft : W - txLeft - 38;
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        fitText(ctx, org, txLeft, 66, txMaxW, 42, '800', FONT, 22);
        ctx.fillStyle = T.header === 'split' ? '#fff' : P.ac;
        fitText(ctx, tag, txLeft, 114, txMaxW, 21, '700', FONT, 13);

        // Unique Account Series Badge in top-right header
        if (T.header !== 'split') {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            roundRect(ctx, W - 152, 24, 124, 34, 17); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '700 15px ' + MONO; ctx.textAlign = 'center';
            ctx.fillText(T.code, W - 90, 42);
        } else {
            ctx.fillStyle = P.p1; ctx.font = '800 22px ' + MONO; ctx.textAlign = 'center';
            ctx.fillText(T.code, W * 0.84, 78);
            ctx.font = '700 14px ' + FONT;
            ctx.fillText('OFFICIAL ID', W * 0.84, 108);
        }

        // Photo frame (unique shape per account + clean studio portrait gradient for AI cutouts!)
        const px = isPillar ? 74 : 46, py = 208, pw = 248, ph = 306;
        const pbg = ctx.createLinearGradient(px, py, px, py + ph);
        pbg.addColorStop(0, '#ffffff');
        pbg.addColorStop(1, P.soft || '#dbeafe');
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
        ctx.fillStyle = pbg;
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.fill();
        ctx.restore();

        ctx.save();
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.clip();
        if (IDC.photo) drawCoverImg(ctx, IDC.photo, px, py, pw, ph, 1, 0, 0);
        else {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.arc(px + pw / 2, py + ph * 0.38, 52, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(px + pw / 2, py + ph * 0.88, 92, 82, 0, Math.PI, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = P.p2; ctx.lineWidth = 6;
        idClipPhotoFrame(ctx, px, py, pw, ph, T.frame); ctx.stroke();

        // Holographic mini foil chip accent beside ID details
        const dx = isPillar ? 356 : 330, dw = W - dx - 38;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b'; ctx.font = '700 17px ' + FONT; ctx.fillText('JINA KAMILI', dx, 232);
        ctx.fillStyle = '#0f172a'; fitText(ctx, name, dx, 270, dw, 40, '800', FONT, 20);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('CHEO / WADHIFA', dx, 326);
        ctx.fillStyle = P.p2; fitText(ctx, role, dx, 358, dw, 28, '800', FONT, 16);

        // Divider rule
        ctx.fillStyle = P.ac;
        ctx.fillRect(dx, 386, 92, 4);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('NAMBA YA KADI', dx, 418);
        ctx.fillStyle = '#0f172a'; ctx.font = '800 30px ' + MONO; ctx.fillText(idno, dx, 452);

        ctx.fillStyle = '#64748b'; ctx.font = '700 16px ' + FONT; ctx.fillText('SIMU', dx, 502);
        ctx.fillStyle = '#0f172a'; ctx.font = '700 24px ' + MONO; ctx.fillText(phone, dx + 68, 502);

        // Signature bottom right (uploaded image OR automatic official handwritten name signature)
        await ensureSigFont();
        const sigX = W - 294, sigW = 248, sigH = 78;
        const sigLineY = H - 88;
        if (IDC.sig) {
            drawContainImg(ctx, IDC.sig, sigX, sigLineY - sigH - 2, sigW, sigH);
        } else {
            drawOfficialSignature(ctx, name, sigX, sigLineY - sigH + 4, sigW, sigH, '#0b2663', false);
        }
        ctx.strokeStyle = P.p2; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(sigX, sigLineY); ctx.lineTo(sigX + sigW, sigLineY); ctx.stroke();
        ctx.fillStyle = P.p1; ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SAHIHI YA MWENYE KADI', sigX + sigW / 2, sigLineY + 13);

        // Bottom strip
        ctx.fillStyle = P.p1; ctx.fillRect(0, H - 62, W, 62);
        ctx.fillStyle = P.ac; ctx.fillRect(0, H - 62, W, 4);
        ctx.fillStyle = '#fff'; ctx.font = '700 20px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('MWISHO WA MATUMIZI: ' + valid, isPillar ? 74 : 46, H - 30);
        ctx.fillStyle = P.ac; ctx.textAlign = 'right';
        ctx.font = '800 20px ' + MONO;
        ctx.fillText('ID #' + idno, W - 44, H - 30);

        // Subtle outer card border
        ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 3;
        roundRect(ctx, 1.5, 1.5, W - 3, H - 3, 28); ctx.stroke();
        ctx.restore();
    }

    async function idDrawBack(ctx, x, y, W, H) {
        const T = currentIdTheme();
        const P = T.palette;
        const org = (val('id_org') || 'TAASISI / KIKUNDI').toUpperCase();
        const name = (val('id_name') || 'JINA KAMILI').toUpperCase();
        const idno = (val('id_no') || 'KP-2026-001').toUpperCase();
        const phone = val('id_phone') || '07XX XXX XXX';
        const addr = val('id_addr') || 'Dar es Salaam, Tanzania';
        const terms = val('id_terms') || 'Kadi hii ni mali ya taasisi tajwa. Ikipatikana tafadhali irudishe kwenye ofisi au piga namba ya simu iliyoandikwa.';

        ctx.save();
        ctx.translate(x, y);
        enableHD(ctx);
        roundRect(ctx, 0, 0, W, H, 28); ctx.clip();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        idDrawPattern(ctx, W, H, T.pattern, P.p2);

        // Unique back layout style per account
        if (T.back === 'sideband') {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 0, 40, H);
            ctx.fillStyle = P.ac; ctx.fillRect(40, 0, 10, H);
        } else if (T.back === 'framed') {
            ctx.strokeStyle = P.p1; ctx.lineWidth = 10;
            roundRect(ctx, 20, 20, W - 40, H - 40, 20); ctx.stroke();
            ctx.strokeStyle = P.ac; ctx.lineWidth = 3;
            roundRect(ctx, 32, 32, W - 64, H - 64, 14); ctx.stroke();
        } else if (T.back === 'splitband') {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 0, W, 94);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 94, W, 8);
            ctx.fillStyle = '#fff'; ctx.font = '800 28px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            fitText(ctx, org, 50, 47, W - 260, 28, '800', FONT, 18);
            ctx.fillStyle = P.ac; ctx.font = '800 20px ' + MONO; ctx.textAlign = 'right';
            ctx.fillText(T.code, W - 48, 47);
        } else {
            ctx.fillStyle = P.p1; ctx.fillRect(0, 52, W, 74);
            ctx.fillStyle = P.ac; ctx.fillRect(0, 126, W, 8);
        }

        const leftX = T.back === 'sideband' ? 78 : T.back === 'framed' ? 62 : 52;
        const bodyTop = T.back === 'splitband' ? 148 : T.back === 'framed' ? 78 : 190;

        ctx.fillStyle = P.p1; ctx.font = '800 23px ' + FONT; ctx.textAlign = 'left';
        ctx.fillText('MASHARTI & MAELEZO', leftX, bodyTop);
        ctx.fillStyle = '#334155'; ctx.font = '500 20px ' + FONT;
        wrapText(ctx, terms, leftX, bodyTop + 34, W - leftX - 310, 29, 5);

        ctx.fillStyle = '#0f172a'; ctx.font = '700 20px ' + FONT;
        ctx.fillText('Anuani: ' + addr, leftX, bodyTop + 196);
        ctx.fillText('Mawasiliano: ' + phone, leftX, bodyTop + 228);
        ctx.fillStyle = '#64748b'; ctx.font = '700 15px ' + MONO;
        ctx.fillText('DESIGN SERIES: ' + T.code + ' · ' + P.name.toUpperCase(), leftX, bodyTop + 258);

        // Official Issuing Authority automatic handwritten signature on back bottom-left
        await ensureSigFont();
        const authSigX = leftX, authSigW = 248, authSigH = 62;
        const authLineY = H - 84;
        drawOfficialSignature(ctx, org, authSigX, authLineY - authSigH + 4, authSigW, authSigH, '#0b2663', true);
        ctx.strokeStyle = P.p2; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(authSigX, authLineY); ctx.lineTo(authSigX + authSigW, authLineY); ctx.stroke();
        ctx.fillStyle = P.p1; ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('SAHIHI YA MAMLAKA', authSigX + authSigW / 2, authLineY + 13);

        // QR Code verification box
        const qrSize = 204;
        const qrX = W - 266, qrY = bodyTop + 8;
        const qrCv = await renderQrCanvas(org + ' | ID:' + idno + ' | ' + name + ' | ' + phone + ' | ' + T.code, qrSize, P.p1, 'Q');
        drawQrFrame(ctx, qrCv, qrX, qrY, qrSize, P.p2, 'SCAN VERIFY');

        ctx.fillStyle = P.p2; ctx.fillRect(0, H - 56, W, 56);
        ctx.fillStyle = P.ac; ctx.fillRect(0, H - 56, W, 4);
        ctx.fillStyle = '#fff'; ctx.font = '800 20px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(org + '  •  ' + T.code, W / 2, H - 27);

        ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 3;
        roundRect(ctx, 1.5, 1.5, W - 3, H - 3, 28); ctx.stroke();
        ctx.restore();
    }

    async function idBuildSheet(side) {
        const W = 2480, H = 3508; // True 300 DPI A4
        const cw = 1011, ch = 638; // Exact 85.6x54mm CR80 @ 300 DPI
        const gapX = 110, gapY = 92;
        const startX = Math.round((W - (cw * 2 + gapX)) / 2);
        const startY = Math.round((H - (ch * 4 + gapY * 3)) / 2);
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#475569'; ctx.font = '800 28px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(side === 'front' ? 'A4 8-UP · MBELE (FRONT) · 300 DPI CR80' : 'A4 8-UP · NYUMA (MIRRORED DUPLEX BACK) · 300 DPI CR80', W / 2, 120);

        for (let r = 0; r < 4; r++) {
            for (let col = 0; col < 2; col++) {
                const drawCol = side === 'back' ? (1 - col) : col;
                const x = startX + drawCol * (cw + gapX);
                const y = startY + r * (ch + gapY);
                drawCutBox(ctx, x - 6, y - 6, cw + 12, ch + 12, '#64748b');
                if (side === 'front') await idDrawFront(ctx, x, y, cw, ch);
                else await idDrawBack(ctx, x, y, cw, ch);
            }
        }
        return c;
    }

    let idBusy = 0;
    async function idRender(withWm) {
        const cv = $('id_canvas'); if (!cv) return;
        const tok = ++idBusy;
        const cw = 1011, ch = 638, scale = 2; // 2x Retina supersampled preview
        if (IDC.view === 'both') {
            const logicalH = ch * 2 + 54;
            cv.width = cw * scale; cv.height = logicalH * scale;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.scale(scale, scale);
            ctx.fillStyle = '#eef2f7'; ctx.fillRect(0, 0, cw, logicalH);
            await idDrawFront(ctx, 0, 0, cw, ch);
            if (tok !== idBusy) return;
            await idDrawBack(ctx, 0, ch + 54, cw, ch);
            if (tok !== idBusy) return;
            ctx.fillStyle = '#334155'; ctx.font = '800 21px ' + FONT; ctx.textAlign = 'center';
            ctx.fillText('▲ MBELE  •  ▼ NYUMA (CR80: 85.6 × 54 mm · ' + currentIdTheme().code + ')', cw / 2, ch + 30);
            if (withWm && !PAID.idcard) drawWatermark(ctx, cw, logicalH);
        } else {
            cv.width = cw * scale; cv.height = ch * scale;
            const ctx = enableHD(cv.getContext('2d'));
            ctx.scale(scale, scale);
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
            if (IDC.view === 'front') await idDrawFront(ctx, 0, 0, cw, ch);
            else await idDrawBack(ctx, 0, 0, cw, ch);
            if (tok !== idBusy) return;
            if (withWm && !PAID.idcard) drawWatermark(ctx, cw, ch);
        }
    }

    async function idRunAutoBg(im) {
        const tok = ++idBgTok;
        idSetAiStatus('AI inaondoa background ya picha...', 'loading');
        const res = await runAutoAiCutout(im);
        if (tok !== idBgTok) return;
        IDC.photo = res.canvas;
        if (res.method === 'ai') {
            idSetAiStatus('✓ Background imeondolewa kwa AI', 'ok', 'Rudisha asili', () => window.spIDRestorePhoto());
        } else if (res.method === 'alpha') {
            idSetAiStatus('✓ Picha haina background tayari', 'ok');
        } else {
            idSetAiStatus('✓ Background imeondolewa (hali ya haraka)', 'err', 'Rudisha asili', () => window.spIDRestorePhoto());
        }
        idRender(true);
    }

    window.spIDRestorePhoto = () => {
        if (!IDC.rawPhoto) return;
        idBgTok++;
        IDC.photo = IDC.rawPhoto;
        idSetAiStatus('Picha ya asili imerudishwa', '', 'Ondoa BG kwa AI', () => { if (IDC.rawPhoto) idRunAutoBg(IDC.rawPhoto); });
        idRender(true);
    };

    function idBind() {
        idUpdateAcctBadge();
        const photoUp = $('id_photo_up');
        if (photoUp) photoUp.addEventListener('pointerdown', warmAiMatte, { once: true });
        const sV = $('id_views');
        if (sV) sV.onclick = e => { const b = e.target.closest('button'); if (!b) return; IDC.view = b.dataset.v; setSeg(sV, 'data-v', IDC.view); idRender(true); };
        ['id_photo', 'id_logo', 'id_sig'].forEach(key => {
            const inp = $(key + '_file'); if (!inp) return;
            inp.onchange = async e => {
                const f = e.target.files && e.target.files[0]; if (!f) return;
                try {
                    const im = await loadFileImg(f);
                    $(key + '_up').classList.add('has-img');
                    $(key + '_lbl').textContent = '✓ ' + f.name;
                    if (key === 'id_photo') {
                        IDC.rawPhoto = im;
                        IDC.photo = im;
                        idRender(true);
                        idRunAutoBg(im);
                    } else {
                        IDC[key.replace('id_', '')] = im;
                        idRender(true);
                    }
                } catch (err) { notice(err.message, 'error'); }
            };
        });
        ['id_org', 'id_tag', 'id_name', 'id_role', 'id_no', 'id_phone', 'id_valid', 'id_addr', 'id_terms'].forEach(id => {
            const el = $(id); if (el) el.oninput = () => debounce('id', () => idRender(true), 180);
        });
        idRender(true);
    }

    window.spIDGenNo = () => {
        const yr = new Date().getFullYear();
        const r = Math.floor(1000 + Math.random() * 9000);
        if ($('id_no')) $('id_no').value = 'KP-' + yr + '-' + r;
        idRender(true);
    };
    window.spIDUnlock = () => unlockSvc('idcard', 'Kadi ya Kazi · ' + (val('id_name') || val('id_org') || currentIdTheme().code), () => idRender(false));
    /* Single-card NIDA-style A4 sheet: 1 Front + 1 Back cleanly stacked with dashed cut guides */
    async function idBuildNidaA4() {
        await ensureSigFont();
        const W = 2480, H = 3508; // True 300 DPI A4
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = enableHD(c.getContext('2d'));
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

        const cw = 1660, ch = Math.round(cw * 638 / 1011);
        const x = Math.round((W - cw) / 2);
        const topY = 470, botY = 1830;

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 44px ' + FONT; ctx.textAlign = 'center';
        ctx.fillText(String(val('id_org') || 'KITAMBULISHO CHA MWANACHAMA').toUpperCase(), W / 2, 170);
        ctx.fillStyle = '#64748b';
        ctx.font = '600 26px ' + FONT;
        ctx.fillText(String(val('id_name') || 'KADI MOJA').toUpperCase() + '  •  MBELE & NYUMA  •  300 DPI A4', W / 2, 224);

        ctx.fillStyle = '#475569'; ctx.font = '800 30px ' + FONT;
        ctx.fillText('MBELE (FRONT)', W / 2, topY - 40);
        drawCutBox(ctx, x - 12, topY - 12, cw + 24, ch + 24, '#64748b');
        {
            const fCv = document.createElement('canvas'); fCv.width = 2022; fCv.height = 1276;
            const fx = enableHD(fCv.getContext('2d')); fx.scale(2, 2);
            await idDrawFront(fx, 0, 0, 1011, 638);
            ctx.drawImage(fCv, x, topY, cw, ch);
        }

        ctx.fillStyle = '#475569'; ctx.font = '800 30px ' + FONT;
        ctx.fillText('NYUMA (BACK)', W / 2, botY - 40);
        drawCutBox(ctx, x - 12, botY - 12, cw + 24, ch + 24, '#64748b');
        {
            const bCv = document.createElement('canvas'); bCv.width = 2022; bCv.height = 1276;
            const bx = enableHD(bCv.getContext('2d')); bx.scale(2, 2);
            await idDrawBack(bx, 0, 0, 1011, 638);
            ctx.drawImage(bCv, x, botY, cw, ch);
        }

        ctx.fillStyle = '#94a3b8'; ctx.font = '600 24px ' + FONT;
        ctx.fillText('A4 Ready · 210 × 297 mm · Kata kwenye mistari ya nukta', W / 2, H - 110);
        return c;
    }

    window.spIDDownloadA4Pdf = async () => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        const sheet = await idBuildNidaA4();
        await exportDoc(sheet, 'pdf', 'KADI_' + safeName(val('id_name') || val('id_org')), {
            pdfWidth: 2480, pdfQuality: 0.98, pdfMm: [210, 297]
        });
    };
    window.spIDDownloadBothPng = async () => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        const scale = 2, cw = 1011, ch = 638, pad = 42, gap = 74;
        const c = document.createElement('canvas');
        c.width = (cw + pad * 2) * scale;
        c.height = (ch * 2 + gap + pad * 2) * scale;
        const ctx = enableHD(c.getContext('2d'));
        ctx.scale(scale, scale);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, c.width / scale, c.height / scale);
        await idDrawFront(ctx, pad, pad, cw, ch);
        ctx.fillStyle = '#334155'; ctx.font = '800 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('▲ MBELE  •  ▼ NYUMA', cw / 2 + pad, pad + ch + gap / 2);
        await idDrawBack(ctx, pad, pad + ch + gap, cw, ch);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'KADI_MBELE_NYUMA_' + safeName(val('id_name') || val('id_org')) + '.png');
    };
    window.spIDDownloadSingle = async side => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        // 2x Retina supersampled CR80 PNG (2022×1276 = 600 DPI equivalent)
        const scale = 2;
        const c = document.createElement('canvas'); c.width = 1011 * scale; c.height = 638 * scale;
        const ctx = enableHD(c.getContext('2d'));
        ctx.scale(scale, scale);
        if (side === 'front') await idDrawFront(ctx, 0, 0, 1011, 638);
        else await idDrawBack(ctx, 0, 0, 1011, 638);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        await saveCustomBlob(blob, 'ID_' + side.toUpperCase() + '_' + safeName(val('id_name')) + '.png');
    };
    window.spIDDownload8Up = async side => {
        if (!PAID.idcard) { notice('Fungua huduma kwanza kabla ya kupakua.', 'error'); return; }
        await ensureSigFont();
        const sheet = await idBuildSheet(side === 'back' ? 'back' : 'front');
        await exportDoc(sheet, 'pdf', 'KADI_8UP_' + (side === 'back' ? 'NYUMA' : 'MBELE') + '_' + safeName(val('id_name') || val('id_org')), {
            pdfWidth: 2480, pdfQuality: 0.98, pdfMm: [210, 297]
        });
    };
    window.spIDClearAsset = key => {
        if (key === 'logo') {
            IDC.logo = null;
            if ($('id_logo_up')) { $('id_logo_up').classList.remove('has-img'); $('id_logo_lbl').textContent = 'Nembo'; }
            if ($('id_logo_file')) $('id_logo_file').value = '';
        } else if (key === 'sig') {
            IDC.sig = null;
            if ($('id_sig_up')) { $('id_sig_up').classList.remove('has-img'); $('id_sig_lbl').textContent = 'Sahihi'; }
            if ($('id_sig_file')) $('id_sig_file').value = '';
        }
        idRender(true);
    };
    window.spIDDownloadSheet = window.spIDDownloadA4Pdf;
    window.spIDDownloadDuplexPdf = window.spIDDownloadA4Pdf;
    window.spIDReset = () => {
        idBgTok++;
        IDC.photo = null; IDC.rawPhoto = null; IDC.logo = null; IDC.sig = null;
        if ($('id_photo_up')) { $('id_photo_up').classList.remove('has-img'); $('id_photo_lbl').textContent = 'Picha'; }
        if ($('id_photo_file')) $('id_photo_file').value = '';
        if ($('id_logo_up')) { $('id_logo_up').classList.remove('has-img'); $('id_logo_lbl').textContent = 'Nembo'; }
        if ($('id_logo_file')) $('id_logo_file').value = '';
        if ($('id_sig_up')) { $('id_sig_up').classList.remove('has-img'); $('id_sig_lbl').textContent = 'Sahihi'; }
        if ($('id_sig_file')) $('id_sig_file').value = '';
        idSetAiStatus('');
        resetPaid('idcard', () => idRender(true));
    };

    /* ==================== ANTI-LONG-PRESS / ANTI-COPY SHIELD ==================== */
    function blockEvt(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }
    function protectPreviewStages() {
        document.querySelectorAll('.sp-preview-stage, .preview-box').forEach(stage => {
            if (stage.dataset.kpShield === '1') return;
            stage.dataset.kpShield = '1';
            stage.classList.add('kp-protected');
            const shield = document.createElement('div');
            shield.className = 'kp-copy-shield';
            shield.setAttribute('aria-hidden', 'true');
            stage.appendChild(shield);
            if (stage.classList.contains('sp-preview-stage')) {
                const badge = document.createElement('span');
                badge.className = 'kp-lock-pill';
                badge.setAttribute('aria-hidden', 'true');
                badge.textContent = '🔒 Hakiki Tu · Lipia Kupakua HD';
                stage.appendChild(badge);
            }
            ['contextmenu', 'dragstart', 'selectstart', 'copy', 'cut'].forEach(ev => {
                stage.addEventListener(ev, blockEvt, { passive: false, capture: true });
            });
            stage.querySelectorAll('canvas, img').forEach(el => {
                el.setAttribute('draggable', 'false');
                ['contextmenu', 'dragstart', 'selectstart'].forEach(ev => {
                    el.addEventListener(ev, blockEvt, { passive: false, capture: true });
                });
            });
        });
        // Prevent long-press Save Image on provider logo thumbnails anywhere in the UI
        ['contextmenu', 'dragstart'].forEach(ev => {
            document.addEventListener(ev, e => {
                const t = e.target;
                if (t && t.closest && t.closest('.sp-preview-stage, .preview-box, .wk-logo-pill, .kp-btn-logo, .net-ico, .kp-protected')) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }, { passive: false, capture: true });
        });
    }

    /* ==================== INIT ALL 7 STUDIOS ==================== */
    function initAll() {
        preloadAllLogos();
        protectPreviewStages();
        ensureSigFont().then(() => { try { idRender(!PAID.idcard); } catch (e) {} });
        ccBind();
        wkBind();
        nlBind();
        tzBind();
        ppBind();
        ssBind();
        idBind();
        // Gently pre-warm AI background removal only when opening Passport or Kadi ya Kazi
        if (typeof window.switchView === 'function' && !window._spWarmHooked) {
            window._spWarmHooked = true;
            const _origSwitch = window.switchView;
            window.switchView = function (view) {
                const r = _origSwitch.apply(this, arguments);
                if (view === 'passport' || view === 'idcard') warmAiMatte();
                return r;
            };
        }
        window.spRefreshBtnLabels();
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                try { wkRender(!PAID.wakala); } catch (e) {}
                try { nlRender(!PAID.nauli); } catch (e) {}
                try { tzRender(!PAID.tozo); } catch (e) {}
                try { idRender(!PAID.idcard); } catch (e) {}
            }).catch(() => {});
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
    else initAll();
})();
