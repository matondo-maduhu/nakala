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
