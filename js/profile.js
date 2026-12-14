/* Tabs za Profile: Muhtasari, Akaunti, Historia */
(function () {
    const root = document.getElementById('profileAuthed');
    const hero = root && root.querySelector('.pf-hero');
    if (!hero) return;
    const bar = document.createElement('div');
    bar.className = 'pf-tabs';
    bar.setAttribute('role', 'tablist');
    const pick = k => {
        root.dataset.pt = k;
        bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k)));
    };
    [['home', 'Muhtasari'], ['acct', 'Akaunti'], ['hist', 'Historia']].forEach(([k, label]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.dataset.k = k;
        b.setAttribute('role', 'tab');
        b.addEventListener('click', () => pick(k));
        bar.appendChild(b);
    });
    hero.after(bar);
    const titles = root.querySelectorAll(':scope > .pf-title');
    if (titles.length) titles[titles.length - 1].classList.add('hist');
    pick('home');
})();

/* Kadi hai: tilt, mng'ao, pete ya ukamilifu, salio linalohesabu, vitufe vya haraka, swipe */
(function () {
    const root = document.getElementById('profileAuthed');
    const hero = root && root.querySelector('.pf-hero');
    const bar = root && root.querySelector('.pf-tabs');
    if (!hero || !bar) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tabs = [...bar.querySelectorAll('button')];
    const slide = () => bar.style.setProperty('--n', tabs.findIndex(t => t.dataset.k === root.dataset.pt));
    new MutationObserver(slide).observe(root, { attributes: true, attributeFilter: ['data-pt'] });
    slide();

    const quick = document.createElement('div');
    quick.className = 'pf-quick';
    [['Ongeza coin', '<path d="M12 5v14M5 12h14"/>', () => switchView('wallet')],
     ['Ongea nasi', '<path d="M21 12a8 8 0 0 1-12 7l-5 2 2-5a8 8 0 1 1 15-4z"/>', () => switchView('chat')],
     ['Arifa', '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>', () => switchView('notif')],
     ['Hariri', '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', () => openProfileEdit()]
    ].forEach(([label, d, run]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg></i>' + label;
        b.addEventListener('click', run);
        quick.appendChild(b);
    });
    hero.after(quick);

    if (!calm) {
        const tilt = (x, y) => { hero.style.setProperty('--x', x); hero.style.setProperty('--y', y); };
        hero.addEventListener('pointermove', e => {
            const r = hero.getBoundingClientRect();
            tilt((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
        });
        ['pointerleave', 'pointerup', 'pointercancel'].forEach(ev => hero.addEventListener(ev, () => tilt(0, 0)));
    }

    const done = document.getElementById('pfDone'), avw = hero.querySelector('.pf-avw');
    const ring = () => {
        const m = done && done.textContent.match(/(\d+)\s*%/);
        if (avw) avw.style.setProperty('--p', m ? Math.min(100, +m[1]) : 100);
    };
    if (done) new MutationObserver(ring).observe(done, { childList: true, subtree: true });
    ring();

    /* Salio: linahesabu kutoka 0 kila Profile inapofunguliwa */
    const bal = document.getElementById('profBalance');
    if (bal && !calm && 'IntersectionObserver' in window) {
        let raf = 0, target = null, wrote = null;
        const stop = () => { cancelAnimationFrame(raf); if (target !== null && bal.textContent === wrote) bal.textContent = target; target = null; };
        new IntersectionObserver(es => {
            stop();
            if (!es[0].isIntersecting || !/^[\d,]+$/.test(bal.textContent.trim())) return;
            target = wrote = bal.textContent;
            const end = +target.replace(/,/g, ''), t0 = performance.now();
            const step = now => {
                if (bal.textContent !== wrote) { target = null; return; } /* salio limebadilika: usiliguse */
                const k = Math.min(1, (now - t0) / 900);
                wrote = k < 1 ? Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US') : target;
                bal.textContent = wrote;
                if (k < 1) raf = requestAnimationFrame(step); else target = null;
            };
            raf = requestAnimationFrame(step);
        }).observe(hero);
    }

    let sx = 0, sy = 0;
    root.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchend', e => {
        if (e.target.closest('.pf-hero,.table-wrap')) return;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
        const next = tabs[tabs.findIndex(t => t.dataset.k === root.dataset.pt) + (dx < 0 ? 1 : -1)];
        if (next) next.click();
    }, { passive: true });
})();
