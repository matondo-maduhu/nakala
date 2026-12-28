// Matangazo yaliyopo (ya juu) yanaonyeshwa pia chini kama kadi
(function () {
    var track = document.getElementById('khTrack'), box = document.getElementById('nkPromos');
    if (!track || !box) return;
    function draw() {
        box.textContent = '';
        Array.prototype.slice.call(track.children, 1).forEach(function (slide) {
            if (slide.classList.contains('kh-ev')) return;
            var card = slide.cloneNode(true);
            card.removeAttribute('id');
            card.removeAttribute('aria-hidden');
            card.removeAttribute('inert');
            card.querySelectorAll('[tabindex]').forEach(function (e) { e.removeAttribute('tabindex'); });
            card.addEventListener('click', function (e) {
                e.preventDefault();
                var go = slide.querySelector('.kh-cta, .kh-hit');
                if (go) go.click();
            });
            box.appendChild(card);
        });
    }
    new MutationObserver(draw).observe(track, { childList: true });
    draw();
})();
