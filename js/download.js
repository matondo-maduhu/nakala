
    const DL_PDF_WIDTH = 1654;   // A4 ~200dpi
    const DL_PNG_WIDTH = 1400;
    const DL_JPEG_Q = 0.82;
    function scaledCanvas(src, w) {
        const h = Math.round(src.height * w / src.width);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
        x.drawImage(src, 0, 0, w, h);
        return c;
    }
    const mbText = b => (b / 1048576).toFixed(2) + ' MB';
    function openDl() {
        const bg = document.getElementById('dlBackdrop');
        dlClearPreview();
        bg.classList.remove('done', 'fail'); bg.classList.add('open');
        document.getElementById('dlTitle').textContent = 'Inaandaa faili...';
        document.getElementById('dlBar').classList.add('busy');
        document.getElementById('dlFill').style.width = '';
        document.getElementById('dlMb').textContent = '0.00 MB';
        document.getElementById('dlPct').textContent = '0%';
        document.getElementById('dlNote').textContent = '';
    }
    let dlPrevUrl = null;
    function dlClearPreview() {
        const im = document.getElementById('dlPreview');
        if (im) { im.style.display = 'none'; im.removeAttribute('src'); }
        if (dlPrevUrl) { try { URL.revokeObjectURL(dlPrevUrl); } catch (e) {} dlPrevUrl = null; }
    }
    function dlShowActions(blob, fname) {
        const isImg = /^image\//.test(blob.type || '');
        dlClearPreview();
        if (isImg) {
            const im = document.getElementById('dlPreview');
            dlPrevUrl = URL.createObjectURL(blob); im.src = dlPrevUrl; im.style.display = 'block';
        }
        document.getElementById('dlOpen').style.display = isImg ? 'none' : '';
        let canShare = false;
        try { const f = new File([blob], fname, { type: blob.type }); canShare = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
        document.getElementById('dlShare').style.display = canShare ? '' : 'none';
    }
    function openDlFile() {
        if (!lastDl.blob) return;
        const url = URL.createObjectURL(lastDl.blob);
        if (!window.open(url, '_blank')) location.href = url;
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 120000);
    }
    function shareDl() { if (lastDl.blob) shareFile(lastDl.blob, lastDl.fname); }
    function closeDl() { dlClearPreview(); document.getElementById('dlBackdrop').classList.remove('open'); }
    function animateDl(total) {
        return new Promise(resolve => {
            const bar = document.getElementById('dlBar'), fill = document.getElementById('dlFill');
            bar.classList.remove('busy');
            document.getElementById('dlTitle').textContent = 'Inapakua...';
            const dur = Math.min(2600, Math.max(800, (total / 1048576) * 900));
            const t0 = performance.now();
            (function step(now) {
                const p = Math.min(1, (now - t0) / dur);
                const cur = total * p;
                fill.style.width = (p * 100).toFixed(1) + '%';
                document.getElementById('dlMb').textContent = mbText(cur) + ' / ' + mbText(total);
                document.getElementById('dlPct').textContent = Math.round(p * 100) + '%';
                if (p < 1) requestAnimationFrame(step); else resolve();
            })(t0);
        });
    }
    let lastDl = { blob: null, fname: '' };
    const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const IS_STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

    function directDownload(blob, fname) {
        try {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fname;
            a.rel = 'noopener';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 60000);
            return true;
        } catch (e) { return false; }
    }
    async function shareFile(blob, fname) {
        try {
            const file = new File([blob], fname, { type: blob.type || 'application/octet-stream' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: fname });
                return 'shared';
            }
        } catch (e) {
            if (e && (e.name === 'AbortError' || e.name === 'NotAllowedError')) return 'cancelled';
        }
        return null;
    }
    async function saveBlob(blob, fname) {
        lastDl = { blob, fname };
        const canAnchor = 'download' in HTMLAnchorElement.prototype;

        if (IS_IOS && IS_STANDALONE) {
            const r = await shareFile(blob, fname);
            if (r) return r;
        }
        if (canAnchor && directDownload(blob, fname)) return 'download';

        const r = await shareFile(blob, fname);
        if (r) return r;

        try {
            const url = URL.createObjectURL(blob);
            const w = window.open(url, '_blank');
            if (!w) location.href = url;
            setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 120000);
            return 'open';
        } catch (e) {}
        return 'fail';
    }
    function retryDl() {
        if (!lastDl.blob) return;
        directDownload(lastDl.blob, lastDl.fname) || shareFile(lastDl.blob, lastDl.fname);
    }
    async function exportDoc(srcCanvas, type, base, opts) {
        opts = opts || {};
        openDl();
        try {
            let blob, fname, mime;
            if (type === 'png') {
                const c = scaledCanvas(srcCanvas, opts.pngWidth || DL_PNG_WIDTH);
                blob = await new Promise(r => c.toBlob(r, 'image/png'));
                fname = base + '.png';
                mime = 'image/png';
            } else {
                const c = scaledCanvas(srcCanvas, opts.pdfWidth || DL_PDF_WIDTH);
                const jpg = c.toDataURL('image/jpeg', opts.pdfQuality || DL_JPEG_Q);
                await window.kpLoadJsPdf();
                const { jsPDF } = window.jspdf;
                const pm = opts.pdfMm;
                const pdf = new jsPDF(pm
                    ? { orientation: pm[0] > pm[1] ? 'landscape' : 'portrait', unit: 'mm', format: [Math.min(pm[0], pm[1]), Math.max(pm[0], pm[1])], compress: true }
                    : { orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
                pdf.addImage(jpg, 'JPEG', 0, 0, pm ? pm[0] : 210, pm ? pm[1] : 297, undefined, opts.pdfQuality ? 'MEDIUM' : 'FAST');
                blob = pdf.output('blob');
                fname = base + '.pdf';
                mime = 'application/pdf';
            }
            if (!blob || !blob.size) throw new Error('empty');
            if (!blob.type && mime) blob = new Blob([blob], { type: mime });

            const how = await saveBlob(blob, fname);

            animateDl(blob.size).then(() => {
                const bg = document.getElementById('dlBackdrop');
                if (how === 'cancelled') {
                    dlShowActions(blob, fname);
                    bg.classList.add('fail');
                    document.getElementById('dlBar').classList.remove('busy');
                    document.getElementById('dlTitle').textContent = 'Imeghairiwa';
                    document.getElementById('dlNote').textContent = 'Bonyeza Download tena ukitaka kuhifadhi.';
                    return;
                }
                if (how === 'fail') {
                    bg.classList.add('fail');
                    document.getElementById('dlBar').classList.remove('busy');
                    document.getElementById('dlTitle').textContent = 'Imeshindwa kuhifadhi';
                    document.getElementById('dlNote').textContent = 'Jaribu browser nyingine au Share.';
                    return;
                }
                dlShowActions(blob, fname);
                bg.classList.add('done');
                document.getElementById('dlTitle').textContent = how === 'shared' ? 'Imehifadhiwa' : 'Imepakuliwa';
                document.getElementById('dlNote').textContent = fname + ' (' + mbText(blob.size) + ')' +
                    (how === 'download' ? ' — angalia folda ya Downloads. Isipoonekana, bonyeza "Pakua tena"' + (blob.type.indexOf('image') === 0 ? ' au shikilia picha kisha chagua Save/Download image.' : '.') : '') +
                    (how === 'open' ? ' — bonyeza Share → Save Image/File' : '');
            });
        } catch (e) {
            const bg = document.getElementById('dlBackdrop');
            bg.classList.add('fail');
            document.getElementById('dlBar').classList.remove('busy');
            document.getElementById('dlTitle').textContent = 'Imeshindwa kuandaa faili';
            document.getElementById('dlNote').textContent = 'Jaribu tena.';
        }
    }
    