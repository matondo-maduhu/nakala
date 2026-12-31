// Vitabu vya maelekezo kwenye Home (havihusu TIN, Leseni wala NIDA). Kitabu kikibonyezwa kinafunguka uwanja mzima.
(function () {
    var box = document.getElementById('nkBooks');
    if (!box) return;

    // Maelezo yanayofanana kwenye huduma zote zenye "Fungua & Pakua"
    function lipa(extra) {
        return ['Fungua na upakue',
            'Ukiridhika na mwonekano, bonyeza "Fungua & Pakua". Kama hujajisajili, app itakuomba ufungue akaunti kwanza. Hapo ndipo Karata zinakatwa na alama ya "Hakiki" inaondoka. Kisha chagua aina ya faili unayotaka: ' + extra + '.'];
    }
    var SHARED_TIPS = ['Kuhakiki ni bure. Rekebisha kila kitu kabla ya kubonyeza "Fungua & Pakua".',
        'Pakua faili zako zote kabla ya kubonyeza "Mpya" au kufunga app. Ukifanya hivyo, itabidi ufungue tena.'];
    var SHARED_QA = [
        ['Nimepakua, faili iko wapi?', 'Angalia folda ya "Downloads" kwenye simu au kompyuta. Kama hulioni, bonyeza "Pakua tena". Kwa picha, unaweza pia kuishikilia kisha uchague "Save image".'],
        ['Karata hazitoshi, nifanyeje?', 'Funga kitabu hiki, bonyeza "Karata" kwenye menyu, kisha nunua kifurushi. Kitabu cha "Kulipia" kinaeleza kila hatua.']];

    var B = [
    { k: 'pay', t: 'Kulipia: kununua Karata', c: '#4635d6',
      intro: 'Karata ndizo unazotumia kufungua na kupakua hati. Hapa utajifunza kuzinunua kwa simu yako, na cha kufanya malipo yakichelewa.',
      need: ['Simu yenye pesa ya kutosha kwenye M-Pesa, Mixx, Airtel Money, HaloPesa au AzamPesa', 'PIN yako ya pesa mtandao', 'Intaneti inayofanya kazi'],
      s: [
        ['Ingia kwenye akaunti', 'Bonyeza "Ingia" kama tayari una akaunti. Kama ni mara ya kwanza, chagua "Jisajili": namba ya simu ni lazima, na nenosiri liwe na herufi 8 au zaidi. Jina na barua pepe unaweza kuacha. Karata unazonunua zinahifadhiwa kwenye akaunti hii.'],
        ['Fungua ukurasa wa Karata', 'Kwenye menyu ya chini bonyeza "Karata". Utaona salio lako la sasa na orodha ya vifurushi.'],
        ['Chagua kifurushi', 'Vifurushi vya Karata vinakupa idadi fulani ya Karata. Vifurushi vya Unlimited vinakuruhusu kutengeneza hati bila kukatwa Karata kwa siku ulizolipia. Bonyeza unachotaka; bei inaonekana hapo hapo.'],
        ['Andika namba itakayolipa', 'Andika namba ya simu yenye pesa, kwa mfano 0754123456. Si lazima iwe namba uliyojisajili nayo. Mtandao unaweza kuuacha "Otomatiki" au ukauchagua mwenyewe.'],
        ['Bonyeza "Lipa Sasa" na uweke PIN', 'Ujumbe wa malipo utatokea kwenye simu uliyoiandika. Hakikisha kiasi ni sahihi, kisha weka PIN mara moja tu.'],
        ['Subiri salio lisasishwe', 'Baki kwenye ukurasa huu. App inasubiri uthibitisho kwa takribani dakika moja, kisha salio linaongezeka lenyewe. Muda ukiisha bila uthibitisho, bonyeza "Hakiki malipo sasa".']],
      tips: ['Ukishaweka PIN, usilipe tena. Malipo yakichelewa, Karata zitaingia zenyewe yakithibitishwa.', 'Hakikisha simu inayolipa iko karibu na imewashwa.'],
      qa: [
        ['Ujumbe wa PIN haukuja', 'Hakikisha namba na mtandao ni sahihi na simu ina mtandao. Kama hukupata ujumbe wowote, unaweza kujaribu tena.'],
        ['Pesa imekatwa lakini Karata sijaziona', 'Usilipe tena. Fungua ukurasa wa Karata, subiri kidogo, kisha bonyeza kuhakiki. Zisipoingia, wasiliana nasi ukiwa na ujumbe wa muamala.'],
        ['Nimesahau nenosiri', 'Wasiliana na admin kupitia Group la WhatsApp au namba iliyo kwenye ukurasa wa kuingia. Atakupa nenosiri la muda; ukiingia, weka jipya.']],
      go: 'Nunua Karata' },
    { k: 'sticker', t: 'Sticker', c: '#d9467a',
      intro: 'Tengeneza sticker ya Lipa Namba, Uwakala au Lipa Benki ya kubandika dukani au kwenye biashara yako.',
      need: ['Lipa Namba, namba ya uwakala au namba ya akaunti ya benki', 'Jina la biashara au mmiliki, kama lilivyosajiliwa', 'Karata za kutosha: Sticker inakatwa unapobonyeza "Generate Sticker"'],
      s: [
        ['Chagua aina na mtandao', 'Chagua "Lipa Namba" kwa wateja wanaolipia bidhaa, "Uwakala" kwa namba ya wakala, au "Lipa Benki" kwa akaunti ya benki. Kisha chagua mtandao au benki husika.'],
        ['Jaza taarifa', 'Andika namba (tarakimu tu) na jina la biashara au mmiliki. Mji au wilaya si lazima. Bonyeza "Futa" ukitaka kuanza upya.'],
        ['Hakiki kisha "Generate Sticker"', 'Soma namba tarakimu moja moja na uangalie jina. Kosa moja linaweza kupeleka pesa kwa mtu mwingine. Ukishahakikisha, bonyeza "Generate Sticker"; Karata inakatwa hapa.'],
        ['Pakua', 'Chagua "Download PNG" kwa picha, au "Download PDF" kwa kuchapisha. "Sticker Mpya" inaanza sticker nyingine.']],
      tips: ['Kwenye Sticker, kubonyeza "Hariri" kisha kutengeneza tena kunakata Karata tena. Hakiki vizuri mapema.', 'Kabla ya kubandika, jaribu namba kwa kutuma kiasi kidogo.'],
      qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'cardcopy', t: 'Nakala ya Kadi', c: '#0b7fc4',
      intro: 'Piga picha kadi yako mbele na nyuma, app iinyooshe na kuisafisha, kisha upate nakala iliyopangwa kwenye karatasi ya A4 tayari kuchapisha.',
      need: ['Kadi halisi: Mpiga Kura, NHIF, Leseni, Gari, Kliniki au nyingine', 'Mahali penye mwanga mzuri na meza yenye rangi tofauti na kadi'],
      s: [
        ['Chagua aina ya kadi', 'Bonyeza aina inayolingana na kadi yako. Kama haimo, chagua "Nyingine".'],
        ['Pakia picha ya mbele na ya nyuma', 'Gusa kisanduku cha "MBELE" upige au uchague picha, kisha "NYUMA". Weka kadi juu ya meza, piga ukiwa juu yake moja kwa moja, bila kivuli wala mng\u2019ao. Kama umezibadilisha, bonyeza "Badilishana".'],
        ['Nyoosha kadi', 'Bonyeza "Nyoosha" na uhakikishe alama nne ziko kwenye pembe nne za kadi. Kitufe cha kuzungusha kinageuza picha iliyolala upande.'],
        ['Chagua usafi na mpangilio', '"Rangi Safi" inabakiza rangi, "Mashine Copy" na "Nyeusi Safi" zinatoa nakala kama ya mashine, "Asili" haibadilishi picha. Chagua mpangilio wa A4 (juu na chini, pembeni, nakala 2 au 4). Unaweza kuongeza muhuri wa maandishi kama "NAKALA".'],
        lipa('A4 PDF, A4 PNG au Kadi Tu PNG')],
      tips: SHARED_TIPS.concat(['Unapochapisha, chagua ukubwa halisi (100%) ili kadi isikue wala kupungua.']),
      qa: [['Maandishi hayasomeki', 'Piga picha upya kwenye mwanga mzuri, kisha ongeza kidogo "Ukali" kwenye "Marekebisho ya Mwanga & Ukali".']].concat(SHARED_QA), go: 'Anza sasa' },
    { k: 'wakala', t: 'Bango la Wakala', c: '#7c3aed',
      intro: 'Tengeneza bango moja linaloonyesha mitandao na namba zote unazohudumia, pamoja na jina la duka lako.',
      need: ['Jina la duka, simu, mahali na saa za kazi', 'Namba zako za uwakala au lipa namba za kila mtandao unaotaka kuonyesha'],
      s: [
        ['Chagua mpangilio na rangi', '"Bango Ukutani" ni la kubandika, "Standee Mezani" ni la kusimamisha mezani, "Dirishani" ni pana kwa dirisha. Kisha chagua rangi unayopenda.'],
        ['Jaza taarifa za duka', 'Andika jina la duka, ujumbe wa kuvutia wateja (unaweza kuchagua uliotayari), simu, mahali na saa za kazi.'],
        ['Weka tiki kwenye mitandao', 'Weka tiki kwa kila huduma unayotoa na uandike namba yake na jina. "Simu Pekee", "Benki Pekee", "Zote" na "Ondoa Zote" zinachagua kwa haraka.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Hakiki kila namba kwenye bango kabla ya kuchapisha.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'nauli', t: 'Stika ya Nauli', c: '#dc4c3f',
      intro: 'Stika ya "Lipa Nauli Hapa" kwa Bodaboda, Bajaji, Taxi au Daladala, ili abiria walipe kwa simu.',
      need: ['Lipa Namba yako', 'Namba ya usajili ya chombo', 'Jina na simu ya dereva au biashara'],
      s: [
        ['Chagua chombo', 'Chagua Bodaboda, Bajaji, Taxi/Bolt au Daladala.'],
        ['Chagua mtandao na idadi', 'Chagua mtandao au benki ya Lipa Namba yako. Kisha chagua stika ngapi kwenye karatasi ya A4: 1 kubwa, 2 au 4.'],
        ['Jaza taarifa', 'Andika kichwa cha stika, Lipa Namba, namba ya chombo, aina ya mmiliki (Dereva au Biashara), jina, simu na mji.'],
        ['Hakiki Lipa Namba', 'Linganisha Lipa Namba kwenye mwonekano na ile halisi, tarakimu kwa tarakimu.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Chapisha kwenye karatasi ya sticker na uikate kwenye mistari.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'tozo', t: 'Bango la Tozo', c: '#0d9488',
      intro: 'Bango linaloonyesha tozo za kutoa na kutuma pesa, ili wateja wako waone viwango kwa urahisi.',
      need: ['Viwango vya tozo vya sasa kutoka kwa mtandao au benki husika', 'Jina la duka, simu na mahali'],
      s: [
        ['Chagua mtandao na mkao', 'Chagua mtandao mmoja, au "Zote Pamoja". Chagua karatasi Wima au Ulalo.'],
        ['Jaza taarifa za duka', 'Andika jina la duka, simu, tarehe ya sasisho, mahali na maelezo ya chini.'],
        ['Rekebisha jedwali la tozo', 'Gusa namba yoyote kwenye jedwali uibadilishe. "+ Ongeza Mstari" unaongeza kiwango, alama ya × inaondoa mstari, na "Rudisha Viwango vya Awali" inarudisha jedwali la mwanzo.'],
        lipa('PNG au A4 PDF')],
      tips: SHARED_TIPS.concat(['Viwango vilivyomo ni vya kuanzia tu. Vilinganishe na vya sasa kabla ya kuchapisha.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'passport', t: 'Passport Size', c: '#4635d6',
      intro: 'Geuza picha ya kawaida kuwa picha ya passport: background inaondolewa, unaweza kuweka suti, na unapata ukubwa wa kutuma mtandaoni au wa kuchapisha.',
      need: ['Picha ya uso iliyo wazi, ukiangalia mbele', 'Mwanga wa kutosha, bila kofia wala miwani ya jua'],
      s: [
        ['Pakia picha ya uso', 'Gusa "Pakia Picha ya Uso". Picha ionyeshe kichwa na mabega, na ukuta nyuma usio na vitu vingi.'],
        ['Ondoa background na chagua suti', 'Background inaondolewa; chagua rangi mpya ya nyuma. "Rudisha Asili" inarudisha picha ya mwanzo. Suti ni hiari.'],
        ['Chagua matumizi na karatasi', 'Chagua unakoipeleka (Passport TZ, Ajira, HESLB, TCU, NACTVET au e-Visa); kila moja ina ukubwa wake. Kwa kuchapisha chagua 4×6" au A4.'],
        ['Kaza uso katikati', 'Fungua "Marekebisho ya Picha & Suti" utumie Zoom na Sogeza mpaka uso ukae katikati. Rekebisha mwangaza na ukubwa wa suti ikihitajika.'],
        lipa('Portal JPEG ya kutuma mtandaoni, au Print Sheet (PDF au PNG) ya kuchapisha')],
      tips: SHARED_TIPS.concat(['Hakikisha masharti ya picha ya mahali unapoipeleka kabla ya kutuma.']),
      qa: [['Kingo za nywele hazikukatwa vizuri', 'Tumia picha yenye ukuta mmoja wa rangi tofauti na nywele, kisha pakia upya.']].concat(SHARED_QA), go: 'Anza sasa' },
    { k: 'sigstamp', t: 'Sahihi & Muhuri', c: '#d97706',
      intro: 'Toa karatasi na vivuli kwenye picha ya sahihi au muhuri, upate picha safi isiyo na background ya kuweka kwenye nyaraka.',
      need: ['Sahihi au muhuri WAKO mwenyewe (au ulioruhusiwa kuutumia)', 'Karatasi nyeupe isiyo na mistari'],
      s: [
        ['Andaa karatasi', 'Saini au gonga muhuri kwenye karatasi nyeupe, kisha piga picha kwenye mwanga mzuri bila kivuli cha simu.'],
        ['Pakia na uikate', 'Gusa "Pakia Sahihi / Muhuri". "Zungusha 90°" inageuza picha, na "Kata pembe tupu" inaondoa nafasi iliyobaki.'],
        ['Safisha', 'Chagua preset au rangi ya wino. Sogeza "Usafi wa Karatasi" mpaka karatasi ipotee bila kufuta wino, na "Uzito wa Wino" kuukoleza.'],
        lipa('Transparent PNG (bila background), PNG yenye nyeupe au PDF')],
      tips: SHARED_TIPS.concat(['Usitumie sahihi wala muhuri wa mtu au taasisi bila ruhusa. Ni kosa kisheria.']), qa: SHARED_QA, go: 'Anza sasa' },
    { k: 'idcard', t: 'Kadi ya Kazi / VICOBA', c: '#0e8f6e',
      intro: 'Tengeneza kitambulisho cha mwanachama au mfanyakazi, chenye upande wa mbele na nyuma, kwa ukubwa wa kadi ya kawaida.',
      need: ['Picha ya mwenye kadi', 'Nembo ya kikundi au taasisi na sahihi', 'Ruhusa ya kikundi au taasisi husika'],
      s: [
        ['Chagua upande', 'Chagua "Mbele & Nyuma", "Mbele Tu" au "Nyuma Tu". Akaunti yako ina muonekano wake wa kadi.'],
        ['Pakia picha, nembo na sahihi', '"Picha" inaondoa background yenyewe. "Nembo" ni alama ya kikundi. "Sahihi" unaweza kupakia. "Ondoa nembo" na "Ondoa sahihi" zinazifuta.'],
        ['Jaza taarifa', 'Andika jina la taasisi, aina ya kadi, jina kamili, cheo, namba ya kadi (au bonyeza "Auto"), tarehe ya mwisho, simu na anuani.'],
        ['Andika masharti ya nyuma', 'Haya yanakaa upande wa nyuma wa kadi, kwa mfano cha kufanya kadi ikipotea.'],
        lipa('A4 PDF, PNG za mbele na nyuma, au karatasi ya A4 yenye kadi 8')],
      tips: SHARED_TIPS.concat(['Chapisha kwa ukubwa halisi (100%) ili kadi ilingane na kadi za kawaida.']), qa: SHARED_QA, go: 'Anza sasa' }
    ];

    var XSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    }
    function list(cls, items) {
        var u = el('ul', cls);
        items.forEach(function (t) { u.appendChild(el('li', '', t)); });
        return u;
    }

    var reader = el('div', 'kb-read');
    reader.setAttribute('role', 'dialog');
    reader.setAttribute('aria-modal', 'true');
    reader.innerHTML = '<div class="kb-top"><button type="button" class="kb-x" aria-label="Rudi">' + XSVG + '</button><b></b><i class="kb-bar"></i></div><div class="kb-scroll"></div><div class="kb-foot"><button type="button" class="kb-go"></button></div>';
    document.body.appendChild(reader);
    var scroll = reader.querySelector('.kb-scroll'), bar = reader.querySelector('.kb-bar'), go = reader.querySelector('.kb-go'), current = null;

    function close() {
        reader.classList.remove('open');
        document.body.style.overflow = '';
    }
    reader.querySelector('.kb-x').onclick = close;
    go.onclick = function () {
        var k = current;
        close();
        setTimeout(function () { switchView(k === 'pay' ? 'wallet' : k); }, 150);
    };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && reader.classList.contains('open')) close(); });
    scroll.addEventListener('scroll', function () {
        var max = scroll.scrollHeight - scroll.clientHeight;
        bar.style.width = (max > 0 ? Math.min(100, scroll.scrollTop / max * 100) : 0) + '%';
    });

    function open(b) {
        current = b.k;
        reader.style.setProperty('--c', b.c);
        reader.setAttribute('aria-label', b.t);
        reader.querySelector('.kb-top b').textContent = b.t;
        scroll.textContent = '';
        var page = el('div', 'kb-page');
        var head = el('header', 'kb-head');
        head.appendChild(el('h2', '', b.t));
        head.appendChild(el('p', '', b.intro));
        // bei inaonyeshwa kwa walioingia tu, na inasomwa kwenye bei za sasa
        if (b.k !== 'pay' && typeof kpGuest === 'function' && !kpGuest() && typeof kpCoins === 'function') head.appendChild(el('span', 'kb-cost', 'Gharama: ' + kpCoins(b.k)));
        page.appendChild(head);

        var need = el('section', 'kb-card');
        need.appendChild(el('h3', '', 'Andaa kabla ya kuanza'));
        need.appendChild(list('kb-check', b.need));
        page.appendChild(need);

        page.appendChild(el('h3', 'kb-title', 'Hatua kwa hatua'));
        b.s.forEach(function (st, i) {
            var c = el('section', 'kb-card kb-step'), h = el('h4');
            h.appendChild(el('em', '', String(i + 1)));
            h.appendChild(el('span', '', st[0]));
            c.appendChild(h);
            c.appendChild(el('p', '', st[1]));
            if (!(b.k === 'sticker' && i === 3)) { // hatua ya kupakua haina picha
                var img = el('img', 'kb-shot');
                img.loading = 'lazy';
                img.width = 390;
                img.height = 420;
                img.alt = 'Picha ya hatua ' + (i + 1) + ': ' + st[0];
                img.onerror = function () { this.remove(); };
                img.src = '/js/guides/' + b.k + '-' + (i + 1) + '.jpg';
                c.appendChild(img);
            }
            page.appendChild(c);
        });

        var tips = el('section', 'kb-card kb-warn');
        tips.appendChild(el('h3', '', 'Zingatia'));
        tips.appendChild(list('kb-dots', b.tips));
        page.appendChild(tips);

        page.appendChild(el('h3', 'kb-title', 'Maswali ya mara kwa mara'));
        b.qa.forEach(function (q) {
            var d = el('details', 'kb-qa');
            d.appendChild(el('summary', '', q[0]));
            d.appendChild(el('p', '', q[1]));
            page.appendChild(d);
        });

        scroll.appendChild(page);
        go.textContent = b.go;
        bar.style.width = '0';
        reader.classList.add('open');
        document.body.style.overflow = 'hidden';
        scroll.scrollTop = 0;
    }

    B.forEach(function (b) {
        var d = el('details', 'nk-book'), s = el('summary');
        d.style.setProperty('--c', b.c);
        var cover = el('span', 'nk-cover'), ic = document.querySelector('.oe-home .nk-t[onclick*="\'' + b.k + '\'"] svg');
        if (ic) cover.appendChild(ic.cloneNode(true));
        else cover.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/></svg>';
        s.appendChild(cover);
        var tx = el('span', 'nk-tx');
        tx.appendChild(el('b', '', b.t));
        tx.appendChild(el('small', '', 'Hatua ' + b.s.length));
        s.appendChild(tx);
        s.addEventListener('click', function (e) { e.preventDefault(); open(b); });
        d.appendChild(s);
        box.appendChild(d);
    });
})();
