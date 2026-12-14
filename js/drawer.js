/* Menyu: kadi ya salio inabofyeka, ukurasa uliopo unaonyeshwa, swipe kufunga */
(function () {
    const menu = document.querySelector('#drawerBackdrop .kp-menu');
    const box = document.getElementById('drawerUserBox');
    if (!menu || !box) return;
    const paintCard = () => {
        const card = box.querySelector('.kd-bal');
        if (!card || card.dataset.ready) return;
        card.dataset.ready = '1';
        card.setAttribute('role', 'button');
        card.tabIndex = 0;
        const tag = card.querySelector('em');
        if (tag && card.querySelector('.mcoin')) tag.textContent = '+ Ongeza';
        const open = () => { toggleDrawer(false); switchView('wallet'); };
        card.addEventListener('click', open);
        card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    };
    const paintMenu = () => {
        const view = document.body.getAttribute('data-v') || (document.querySelector('.panel.active') || {}).id || '';
        menu.querySelectorAll('.kp-tile').forEach(t => {
            const m = String(t.getAttribute('onclick')).match(/switchView\('(\w+)'\)/);
            t.classList.toggle('on', !!m && view.replace('-panel', '') === m[1]);
        });
        const rows = [...menu.querySelectorAll(':scope > .kp-row:not(#drawerFoot)')];
        rows.forEach(r => r.classList.remove('first', 'last'));
        const visible = rows.filter(r => r.style.display !== 'none');
        if (visible.length) { visible[0].classList.add('first'); visible[visible.length - 1].classList.add('last'); }
    };
    new MutationObserver(paintCard).observe(box, { childList: true, subtree: true });
    new MutationObserver(paintMenu).observe(document.getElementById('drawerBackdrop'), { attributes: true, attributeFilter: ['class', 'style'] });
    paintCard();
    paintMenu();
    let x = 0, y = 0;
    menu.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    menu.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
        if (dx > 70 && dx > Math.abs(dy) * 2) toggleDrawer(false);
    }, { passive: true });
})();
