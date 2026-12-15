/* Rangi za tangazo zinafuata picha yake; maandishi yanabaki yanasomeka (msingi mweusi, maandishi angavu) */
(function () {
    const track = document.getElementById('khTrack');
    if (!track) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    /* Rangi inayotawala: pikseli zenye rangi kali zina uzito zaidi kuliko nyeupe/nyeusi/kijivu */
    function mainColor(media) {
        ctx.drawImage(media, 0, 0, 32, 32);
        const d = ctx.getImageData(0, 0, 32, 32).data;
        const bins = Array.from({ length: 12 }, () => ({ w: 0, x: 0, y: 0, s: 0 }));
        for (let i = 0; i < d.length; i += 4) {
            const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
            const max = Math.max(r, g, b), c = max - Math.min(r, g, b);
            if (c < .18 || max < .2) continue;
            const h = ((max === r ? (g - b) / c : max === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60 + 360) % 360;
            const bin = bins[Math.floor(h / 30)], rad = h * Math.PI / 180;
            bin.w += c; bin.x += Math.cos(rad) * c; bin.y += Math.sin(rad) * c; bin.s += (c / max) * c;
        }
        const top = bins.reduce((a, b) => b.w > a.w ? b : a);
        if (top.w < 6) return null; /* picha isiyo na rangi: tumia rangi za kawaida */
        return { h: Math.round((Math.atan2(top.y, top.x) * 180 / Math.PI + 360) % 360), s: Math.round(Math.min(.85, top.s / top.w) * 100) };
    }
    function paint(slide, media) {
        const w = media.naturalWidth || media.videoWidth, h = media.naturalHeight || media.videoHeight;
        if (slide.dataset.type === 'image' && w && h && w / h < 1.25 && slide.querySelector('.kh-body')) slide.classList.add('kh-side');
        try {
            const c = mainColor(media);
            if (!c) return false;
            const set = (name, s, l) => slide.style.setProperty(name, 'hsl(' + c.h + ',' + s + '%,' + l + '%)');
            set('--ad-bg', c.s, 13);
            set('--ad-title', 95, 82);
            set('--ad-text', 35, 93);
            set('--ad-btn', 95, 78);
            return true;
        } catch (e) { /* picha ya tovuti nyingine isiyoruhusu kusomwa */ }
    }
    function scan() {
        track.querySelectorAll('.kh-slide.is-media').forEach(slide => {
            const m = slide.querySelector('.kh-media');
            if (!m || m.dataset.tinted) return;
            m.dataset.tinted = '1';
            if (m.tagName === 'IMG') {
                const go = () => paint(slide, m);
                if (m.complete && m.naturalWidth) go(); else m.addEventListener('load', go, { once: true });
            } else {
                if (m.poster) { const i = new Image(); i.onload = () => paint(slide, i); i.src = m.poster; return; }
                /* Fremu za mwanzo huwa nyeusi: jaribu tena video inapoendelea kucheza */
                let tries = 0, last = -1;
                const sample = () => {
                    if (m.readyState < 2 || Math.abs(m.currentTime - last) < 1) return;
                    last = m.currentTime;
                    if (paint(slide, m) || ++tries > 8) m.removeEventListener('timeupdate', sample);
                };
                m.addEventListener('timeupdate', sample);
            }
        });
    }
    new MutationObserver(scan).observe(track, { childList: true });
    scan();
})();
