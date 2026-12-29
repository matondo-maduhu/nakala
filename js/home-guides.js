// Vitabu vya maelekezo kwenye Home (havihusu TIN, Leseni wala NIDA)
(function () {
    var box = document.getElementById('nkBooks');
    if (!box) return;
    var P = 'Angalia kila kitu kwenye mwonekano, kisha bonyeza "Fungua & Pakua". Karata zinakatwa hapo; kama huna za kutosha, soma kitabu cha Kulipia.';
    var B = [
    ['pay', 'Kulipia: kununua Karata', '#4635d6', [
        'Ingia kwenye akaunti yako, au jisajili kama huna.',
        'Bonyeza "Karata" kwenye menyu ya chini.',
        'Chagua kifurushi cha Karata au cha Unlimited.',
        'Andika namba ya simu itakayolipa na uchague mtandao: M-Pesa, Mixx, Airtel, Halo au Azam.',
        'Bonyeza "Lipa Sasa". Ujumbe utakuja kwenye simu hiyo; weka PIN yako mara moja.',
        'Baki kwenye ukurasa mpaka salio lisasishwe. Ukishaweka PIN usilipe tena; tumia kitufe cha kuhakiki.']],
    ['sticker', 'Sticker', '#d9467a', [
        'Chagua aina: Lipa Namba, Uwakala au Lipa Benki, kisha mtandao.',
        'Jaza namba, jina, na mji au wilaya (mji si lazima).',
        'Hakiki namba na jina, kisha bonyeza "Generate Sticker". Karata inakatwa hapa.',
        'Pakua kama PNG au PDF. Kumbuka "Hariri" nayo inakata Karata.']],
    ['cardcopy', 'Nakala ya Kadi', '#0b7fc4', [
        'Chagua aina ya kadi: Mpiga Kura, NHIF, Leseni, Gari, Kliniki au Nyingine.',
        'Pakia picha ya MBELE na ya NYUMA. Piga kwenye mwanga mzuri.',
        'Tumia "Nyoosha" na kuzungusha mpaka kadi ikae sawa.',
        'Chagua rangi, mpangilio, idadi ya nakala na muhuri wa nakala ukihitaji.', P]],
    ['wakala', 'Bango la Wakala', '#7c3aed', [
        'Chagua aina (ukutani, mezani au dirishani) na rangi.',
        'Andika jina la duka, ujumbe, simu, mahali na saa za kazi.',
        'Weka alama kwenye huduma unazotoa.', P]],
    ['nauli', 'Stika ya Nauli', '#dc4c3f', [
        'Chagua chombo: Bodaboda, Bajaji, Taxi au Daladala.',
        'Chagua mtandao au benki, na idadi ya stika kwenye karatasi.',
        'Andika Lipa Namba, namba ya chombo, jina na simu ya dereva, na mji.',
        'Hakiki Lipa Namba mara mbili ili pesa zisiende kwa mtu mwingine.', P]],
    ['tozo', 'Bango la Tozo', '#0d9488', [
        'Chagua mtandao au benki, na mkao wa Wima au Ulalo.',
        'Andika jina la duka, simu, tarehe, mahali na maelezo ya chini.',
        'Hakiki viwango vya tozo na uvirekebishe. Unaweza kuongeza mstari.', P]],
    ['passport', 'Passport Size', '#4635d6', [
        'Pakia picha ya uso inayoonekana vizuri, ukiangalia mbele.',
        'Ondoa background, na chagua suti ukihitaji.',
        'Chagua matumizi (Passport TZ, Ajira, HESLB, TCU, NACTVET au e-Visa) na karatasi ya print.',
        'Sogeza au kuza picha mpaka uso ukae katikati.', P]],
    ['sigstamp', 'Sahihi & Muhuri', '#d97706', [
        'Saini au gonga muhuri wako mwenyewe kwenye karatasi nyeupe, kisha piga picha.',
        'Pakia picha, izungushe na ukate pembe tupu.',
        'Chagua preset au rangi, na rekebisha mpaka iwe safi.', P]],
    ['idcard', 'Kadi ya Kazi / VICOBA', '#0e8f6e', [
        'Chagua upande: Mbele & Nyuma, Mbele tu au Nyuma tu.',
        'Pakia picha, nembo na sahihi.',
        'Andika jina la kikundi, jina kamili, cheo, tarehe ya mwisho, simu na anuani.',
        'Andika masharti ya nyuma ya kadi.', P]]
    ];
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    B.forEach(function (b) {
        var d = el('details', 'nk-book'), s = el('summary'), ol = el('ol');
        d.style.setProperty('--c', b[2]);
        var cover = el('span', 'nk-cover'), ic = document.querySelector('.oe-home .nk-t[onclick*="\'' + b[0] + '\'"] svg');
        if (ic) cover.appendChild(ic.cloneNode(true));
        else cover.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/></svg>';
        s.appendChild(cover);
        var tx = el('span', 'nk-tx');
        tx.appendChild(el('b', '', b[1]));
        tx.appendChild(el('small', '', 'Hatua ' + b[3].length));
        s.appendChild(tx);
        d.appendChild(s);
        b[3].forEach(function (t, i) {
            var li = el('li'), img = el('img', 'nk-shot');
            li.appendChild(el('p', '', t));
            img.loading = 'lazy';
            img.width = 390;
            img.height = 420;
            img.alt = 'Hatua ' + (i + 1) + ': ' + b[1];
            img.onerror = function () { this.remove(); };
            if (!(b[0] === 'sticker' && i === 3)) { // hatua ya kupakua haina picha
                img.src = '/js/guides/' + b[0] + '-' + (i + 1) + '.jpg';
                li.appendChild(img);
            }
            ol.appendChild(li);
        });
        d.name = 'nk-book'; // kitabu kimoja tu hufunguka kwa wakati
        d.appendChild(ol);
        var go = el('button', '', b[0] === 'pay' ? 'Nunua Karata' : 'Anza sasa');
        go.type = 'button';
        go.onclick = function () { switchView(b[0] === 'pay' ? 'wallet' : b[0]); };
        d.appendChild(go);
        box.appendChild(d);
    });
})();
