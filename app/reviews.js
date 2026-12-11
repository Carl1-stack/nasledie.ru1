/* «آراء الطلاب» · student reviews (teacher, 2026-12-04)
   - who is asked: a code, or a phone with ≥ 2 finished lessons («طالب موثّق» = a code)
   - when: once on the next open (campaign), «بعدين» brings it back once after 3 days;
     later only at good moments (3-star lesson, finished unit, 7-day streak), at most every 7 days, 4 asks in all
   - the form: overall stars → teaching / material / app + words (+ an optional voice review) → name or «طالبة من …» + consent
   - a low rating also opens a private «إيه اللي نحسّنه؟» (only the teacher sees it)
   - thanks: a Palekh scroll with the student's words, a gold seal, Лера's «Спаси́бо!», the «سفير» badge, one streak freeze; share card
   - the wall: #reviews (full page) + a teaser on the welcome screen, the code screen and the library; only reviews the teacher approved
   Bridge: NREV.init(A) from app.js. */
(function () {
  'use strict';
  var A = null, WALL = null, WALL_T = 0, CACHE_KEY = 'nasledie.rvwall', REC = {}, DAY = 864e5;
  var STAR = 'M29 4 L36.5 20.5 L54 22.5 L41 34.5 L44.5 52 L29 43.2 L13.5 52 L17 34.5 L4 22.5 L21.5 20.5 Z';
  var CITIES = [T('القاهرة'), T('الجيزة'), T('الإسكندرية'), T('المنصورة'), T('طنطا'), T('الزقازيق'), T('أسيوط'), T('سوهاج'), T('المنيا'), T('الأقصر'), T('أسوان'), T('الإسماعيلية'), T('بورسعيد'), T('السويس'), T('دمياط'), T('الفيوم'), T('بني سويف'), T('قنا'), T('كفر الشيخ'), T('دمنهور'), T('شبين الكوم'), T('بنها'), T('الغردقة'), T('مرسى مطروح'), T('العريش'), T('خارج مصر')];
  var LV = { a1: 'А1', a2: 'А2', b1: 'В1', b2: 'В2', cases: T('الحالات'), grammar: T('القواعد'), pdd: 'ПДД' };
  var WORDS = ['', T('محتاجين نتحسن'), T('مش قد كده'), T('كويس'), T('حلو أوي'), T('ممتاز!')];

  function S() { return A.S(); }
  function st() { var s = S(); if (!s.rv) s.rv = { asks: 0, last: 0, later: 0, done: 0 }; return s.rv; }
  function G(m, f) { return A.G(m, f); }
  function esc(x) { return A.esc(x); }
  function ad(x) { return A.ad(x); }
  function stars(n, cls) { var h = '<span class="rv-st' + (cls ? ' ' + cls : '') + '" aria-label="' + n + T(' من ٥">'); for (var i = 1; i <= 5; i++) h += '<svg viewBox="0 0 58 58" class="' + (i <= Math.round(n) ? 'on' : '') + '"><path d="' + STAR + '"/></svg>'; return h + '</span>'; }

  /* ---------- who and when ---------- */
  function eligible() { return !!(S().token || A.doneCount() >= 1); }   // a code, or the first finished lesson (teacher, 2026-12-04)
  function busy() { return !!document.querySelector('.moment, .sheetwrap') || (window.NTOUR && NTOUR.on && NTOUR.on()); }
  function shouldAsk(kind) {
    var r = st(), now = Date.now();
    if (!eligible() || r.done || !A.API) return false;
    return !r.last || new Date(r.last).toDateString() !== new Date(now).toDateString();   // until sent: once a day, on the first open or good moment (teacher, 2026-12-04)   // good moments come after the campaign ask
  }
  function maybe(kind, delay) {
    if (window.NASK || !shouldAsk(kind)) return false;
    var tries = 0;
    (function wait() { setTimeout(function () {   // another sheet open (reminder, celebration, tour)? wait for it, up to a minute
      if (window.NASK || !shouldAsk(kind)) return; if (busy()) { if (++tries < 30) wait(); return; } window.NASK = 'review'; open(kind); }, tries ? 2000 : (delay == null ? 1600 : delay)); })();
    return true;
  }

  /* ---------- the form ---------- */
  var F = null;
  function open(kind, force) {
    if (!force && !eligible()) { A.toast(G(T('بعد أول درس هنستنى رأيك'), T('بعد أول درس هنستنى رأيك'))); return; }
    var r = st();   // it counts as «asked today» only once the student closes it (a reload while it is open shows it again)
    var old = r.mine || {};
    F = { force: !!force, step: 0, stars: old.stars || 0, teach: old.teach || 0, material: old.material || 0, app: old.app || 0, body: old.body || '', priv: '', anon: !!old.anon, city: old.city || '', pub: true, kind: kind || 'open' };
    var o = A.overlay(T('<div class="rv-sheet" role="dialog" aria-label="رأيك"><i class="rv-c tl"></i><i class="rv-c tr"></i><i class="rv-c bl"></i><i class="rv-c br"></i><div class="rv-body"></div></div>'), 'm-review');
    o.addEventListener('click', function (e) { if (e.target === o) skipped(); });
    o.addEventListener('click', onClick); o.addEventListener('input', onInput); o.addEventListener('change', onInput);
    F.o = o; draw();
  }
  function seal() {   // the gold medallion on top of the sheet: an eight-petal rosette around «Н»
    var p = ''; for (var i = 0; i < 8; i++) p += '<path d="M40 6 C47 16 47 24 40 30 C33 24 33 16 40 6 Z" transform="rotate(' + i * 45 + ' 40 40)"/>';
    return '<svg class="rv-seal" viewBox="0 0 80 80" aria-hidden="true"><g class="pet">' + p + '</g><circle cx="40" cy="40" r="17"/><text x="40" y="47.5" text-anchor="middle">Н</text></svg>';
  }
  function dots() { return '<div class="rv-dots">' + [0, 1, 2].map(function (i) { return '<i class="' + (i === F.step ? 'on' : i < F.step ? 'done' : '') + '"></i>'; }).join('') + '</div>'; }
  function rowStars(k, label) {
    var v = F[k], h = '<div class="rv-row"><span class="ar">' + label + '</span><span class="rv-st sm" role="radiogroup" aria-label="' + label + '">';
    for (var i = 1; i <= 5; i++) h += '<button type="button" data-part="' + k + '" data-v="' + i + '" class="' + (i <= v ? 'on' : '') + '" aria-label="' + i + '"><svg viewBox="0 0 58 58"><path d="' + STAR + '"/></svg></button>';
    return h + '</span></div>';
  }
  function draw() {
    var b = F.o.querySelector('.rv-body'), s = S(), first = (s.name || '').split(' ')[0], h = '';
    if (F.step === 0) {
      h = seal() + T('<span class="ru rv-ru">Ва́ше мне́ние</span><h3 class="d-ar">رأيك يهمنا</h3>') +
        '<p class="ar">' + (first ? esc(first) + T('، ') : '') + G(T('رأيك'), T('رأيك')) + T(' في الدروس والشرح هيساعد طالب جديد يختار، وهيساعدنا نبقى أحسن. دقيقة واحدة.</p>') +
        T('<div class="rv-big" role="radiogroup" aria-label="كام نجمة">') + [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" data-star="' + i + '" class="' + (i <= F.stars ? 'on' : '') + '" aria-label="' + i + T(' نجوم"><svg viewBox="0 0 58 58"><path d="') + STAR + '"/></svg></button>'; }).join('') + '</div>' +
        '<b class="ar rv-word">' + (F.stars ? WORDS[F.stars] : G(T('دوس على النجوم'), T('دوسي على النجوم'))) + '</b>' +
        T('<button class="btn ghost sm" data-rv="later">بعدين</button>');
    } else if (F.step === 1) {
      h = '<h3 class="d-ar sm">' + G(T('قولنا أكتر'), T('قوليلنا أكتر')) + '</h3>' +
        '<div class="rv-parts">' + rowStars('teach', T('طريقة الشرح')) + rowStars('material', T('المادة والدروس')) + rowStars('app', T('التطبيق')) + '</div>' +
        '<div class="rv-chips">' + [T('أكتر حاجة عجبتني'), T('الدروس فادتني في'), G(T('أنصح بيه أي حد'), T('أنصح بيه أي حد'))].map(function (c) { return '<button type="button" data-chip="' + esc(c) + '">' + esc(c) + '…</button>'; }).join('') + '</div>' +
        '<textarea class="f rv-txt" maxlength="600" rows="4" placeholder="' + G(T('اكتب رأيك هنا (اختياري)'), T('اكتبي رأيك هنا (اختياري)')) + T('" aria-label="رأيك">') + esc(F.body) + '</textarea>' +
        voiceBox() +
        (F.stars <= 3 ? T('<div class="rv-priv"><label class="ar" for="rvpriv">إيه اللي نحسّنه؟ <small>(للمدرس بس، مش هيتنشر)</small></label><textarea class="f" id="rvpriv" maxlength="1000" rows="3">') + esc(F.priv) + '</textarea></div>' : '') +
        '<div class="row2"><button class="btn" data-rv="next">' + G(T('كمّل'), T('كمّلي')) + T('</button><button class="btn ghost" data-rv="back">رجوع</button></div>');
    } else {
      var lv = LV[level()] || 'А1', fem = s.g === 'f';
      h = T('<h3 class="d-ar sm">رأيك يظهر إزاي؟</h3>') +
        '<div class="rv-who">' +
          '<button type="button" data-anon="0" class="' + (F.anon ? '' : 'on') + '"><b class="ar">' + (first ? esc(first) : G(T('اسمك'), T('اسمك'))) + '</b><small><span class="ru">' + esc(lv) + '</span></small></button>' +
          '<button type="button" data-anon="1" class="' + (F.anon ? 'on' : '') + '"><b class="ar">' + (fem ? T('طالبة') : T('طالب')) + T(' من ') + esc(F.city || '…') + T('</b><small class="ar">من غير اسم</small></button>') +
        '</div>' +
        (F.anon ? T('<select class="f rv-city" aria-label="المدينة"><option value="">') + G(T('اختار مدينتك'), T('اختاري مدينتك')) + '</option>' + CITIES.map(function (c) { return '<option' + (c === F.city ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '') +
        '<label class="rv-ok"><input type="checkbox" class="rv-pub"' + (F.pub ? ' checked' : '') + '><span class="ar">' + G(T('موافق'), T('موافقة')) + T(' إن رأيي يظهر للطلاب الجداد في التطبيق والموقع، بعد ما المدرس يشوفه</span></label>') +
        '<div class="row2"><button class="btn" data-rv="send">' + G(T('ابعت رأيي'), T('ابعتي رأيي')) + T('</button><button class="btn ghost" data-rv="back">رجوع</button></div>');
    }
    b.innerHTML = dots() + h;
    b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap');
  }
  function level() { return A.pddOnly() ? 'pdd' : (A.levelNow() || 'a1'); }
  function voiceBox() {
    if (!window.MediaRecorder || !navigator.mediaDevices) return '';
    var has = REC.blob;
    return '<div class="rv-voice"><button type="button" class="rbtn' + (REC.mr && REC.mr.state === 'recording' ? ' on' : '') + T('" data-rv="rec" aria-label="سجّل">') + A.ico(REC.mr && REC.mr.state === 'recording' ? 'stop' : 'mic') + '</button>' +
      '<span class="ar">' + (has ? T('رأيك بصوتك جاهز ✓ ') + T('<button type="button" class="lnk" data-rv="recplay">اسمعه</button> · <button type="button" class="lnk" data-rv="recdel">امسحه</button>') : G(T('أو قول رأيك بصوتك (لحد دقيقة)'), T('أو قولي رأيك بصوتك (لحد دقيقة)'))) + '</span></div>';
  }
  function recToggle() {
    if (REC.mr && REC.mr.state === 'recording') { REC.mr.stop(); return; }
    var mime = A.pickMime(); if (mime === null) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      REC.chunks = []; REC.blob = null;
      var mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); REC.mr = mr;
      mr.ondataavailable = function (e) { if (e.data && e.data.size) REC.chunks.push(e.data); };
      mr.onstop = function () { stream.getTracks().forEach(function (t) { t.stop(); }); clearTimeout(REC.tt);
        REC.secs = Math.round((Date.now() - REC.t0) / 1000); REC.mime = (mr.mimeType || mime || 'audio/webm').split(';')[0];
        REC.blob = REC.secs >= 2 ? new Blob(REC.chunks, { type: REC.mime }) : null; if (F && F.step === 1) redrawVoice(); };
      mr.start(); REC.t0 = Date.now(); REC.tt = setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 60000);
      redrawVoice();
    }).catch(function () { A.toast(G(T('اسمح للتطبيق يستخدم المايك'), T('اسمحي للتطبيق يستخدم المايك'))); });
  }
  function redrawVoice() { var v = F && F.o.querySelector('.rv-voice'); if (v) v.outerHTML = voiceBox(); }

  function onInput(e) {
    var t = e.target;
    if (t.classList.contains('rv-txt')) F.body = t.value;
    else if (t.id === 'rvpriv') F.priv = t.value;
    else if (t.classList.contains('rv-city')) { F.city = t.value; var w = F.o.querySelector('[data-anon="1"] b'); if (w) w.textContent = (S().g === 'f' ? T('طالبة') : T('طالب')) + T(' من ') + (F.city || '…'); }
    else if (t.classList.contains('rv-pub')) F.pub = t.checked;
  }
  function onClick(e) {
    var t = e.target.closest('[data-star],[data-part],[data-chip],[data-anon],[data-rv]'); if (!t) return;
    if (t.dataset.star) return pickStar(+t.dataset.star);
    if (t.dataset.part) { F[t.dataset.part] = +t.dataset.v; t.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.v <= +t.dataset.v); }); A.chime([880 + 110 * +t.dataset.v]); return; }
    if (t.dataset.chip) { var ta = F.o.querySelector('.rv-txt'); ta.value = (ta.value ? ta.value.replace(/\s*$/, '\n') : '') + t.dataset.chip + ' '; F.body = ta.value; ta.focus(); return; }
    if (t.dataset.anon != null) { F.anon = t.dataset.anon === '1'; draw(); return; }
    var a = t.dataset.rv;
    if (a === 'later') { skipped(); close(); return; }
    if (a === 'back') { F.step = Math.max(0, F.step - 1); draw(); return; }
    if (a === 'next') { if (!F.body.trim() && !REC.blob && F.step === 1 && !F.nudged) { F.nudged = 1; A.toast(G(T('جملة واحدة منك تفرق جدًا، ولو مش عايز اضغط «كمّل» تاني'), T('جملة واحدة منك تفرق جدًا، ولو مش عايزة اضغطي «كمّلي» تاني'))); return; } F.step = 2; draw(); return; }
    if (a === 'rec') return recToggle();
    if (a === 'recplay' && REC.blob) { new Audio(URL.createObjectURL(REC.blob)).play().catch(function () {}); return; }
    if (a === 'recdel') { REC.blob = null; redrawVoice(); return; }
    if (a === 'send') return send(t);
  }
  function skipped() { var r = st(); r.asks = (r.asks || 0) + 1; r.last = r.later = Date.now(); A.store(); }
  function pickStar(n) {
    F.stars = n; ['teach', 'material', 'app'].forEach(function (k) { if (!F[k]) F[k] = n; });
    var bs = F.o.querySelectorAll('[data-star]'), shoot = A.burstCanvas(F.o.querySelector('canvas'));
    bs.forEach(function (b, i) {
      b.classList.remove('on', 'pop');
      if (i < n) setTimeout(function () { b.classList.add('on', 'pop'); A.chime([660 * Math.pow(1.122, i)]); if (i === n - 1) { var r = b.getBoundingClientRect(); shoot(r.left + r.width / 2, r.top + r.height / 2); } }, 80 + i * 90);
    });
    A.buzz([10]);
    F.o.querySelector('.rv-word').textContent = WORDS[n];
    clearTimeout(F.adv); F.adv = setTimeout(function () { if (F && F.step === 0) { F.step = 1; draw(); } }, 650 + n * 90);
  }
  function close() { if (!F) return; var o = F.o; F = null; if (REC.mr && REC.mr.state === 'recording') REC.mr.stop(); o.classList.remove('in'); setTimeout(function () { o.remove(); }, 350); }
  function send(btn) {
    if (F.anon && !F.city) { A.toast(G(T('اختار مدينتك'), T('اختاري مدينتك'))); return; }
    btn.disabled = true; var s = S();
    var body = { device: s.device, name: (s.name || '').split(' ')[0], anon: F.anon, city: F.city, g: s.g || 'm', level: level(), stars: F.stars, teach: F.teach, material: F.material, app: F.app,
      body: F.body.trim(), private: F.priv.trim(), lessons: A.doneCount(), pub: F.pub, via: F.force ? 'push' : '' };
    fetch(A.API + '/api/review' + (s.token ? '?t=' + encodeURIComponent(s.token) : ''), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { btn.disabled = false; A.toast(j.reason === 'limit' ? T('محاولات كتير النهارده، ') + G(T('جرب'), T('جربي')) + T(' بكره') : T('متبعتش، ') + G(T('جرب'), T('جربي')) + T(' تاني')); return; }
        var r = st(), first = !r.done; r.done = Date.now(); r.id = j.id; r.mine = { stars: F.stars, teach: F.teach, material: F.material, app: F.app, body: body.body, anon: F.anon, city: F.city }; A.store();
        var reward = first && reward1();
        if (REC.blob) fetch(A.API + '/api/review/voice?vk=' + encodeURIComponent(j.vk) + '&secs=' + REC.secs, { method: 'POST', headers: { 'content-type': REC.mime }, body: REC.blob }).catch(function () {});
        REC.blob = null; var snap = { stars: F.stars, body: body.body, pub: F.pub };
        close(); setTimeout(function () { thanks(snap, reward); }, 380);
      }).catch(function () { btn.disabled = false; A.toast(T('مفيش نت، ') + G(T('جرب'), T('جربي')) + T(' تاني')); });
  }
  function reward1() {   // once: one streak freeze (the streak keeps at most 2)
    var s = S(), had = s.freezes || 0; s.freezes = Math.min(2, had + 1); A.save(); return s.freezes > had ? 'freeze' : 'full';
  }

  /* ---------- the thank-you moment: Palekh scroll + gold seal + «Спаси́бо!» ---------- */
  function thanks(r, reward) {
    var s = S(), first = (s.name || '').split(' ')[0];
    var words = r.body ? '«' + esc(r.body.length > 150 ? r.body.slice(0, 148) + '…' : r.body) + '»' : '<span class="ar">' + WORDS[r.stars] + '</span>';
    var o = A.overlay('<div class="rv-scroll"><i class="rl top"></i><div class="sh"><div class="pp">' + stars(r.stars) + '<p class="ar q">' + words + '</p>' +
        '<small class="ar">' + esc(first || '') + '</small></div></div><i class="rl bot"></i>' + seal() + '</div>' +
      '<span class="ru rv-thx">Спаси́бо!</span>' +
      '<p class="ar">' + (first ? T('شكرًا يا ') + esc(first) + '! ' : T('شكرًا! ')) + (r.pub ? T('رأيك وصل للمدرس، ولما ينشره هيساعد طالب جديد يختار') : T('رأيك وصل للمدرس، وهيفضل بينك وبينه')) + '</p>' +
      '<div class="rv-gifts"><span class="ar">' + A.ico('star') + T(' وسام سفير <span class="ru">Насле́дие</span></span>') +
        (reward === 'freeze' ? '<span class="ar">' + A.ico('check') + T(' حماية للسلسلة +١</span>') : reward === 'full' ? '<span class="ar">' + A.ico('check') + T(' سلسلتك محمية بالكامل</span>') : '') + '</div>' +
      (r.pub && r.stars >= 4 ? '<button class="btn ghost" data-rvshare>' + G(T('شارك رأيك'), T('شاركي رأيك')) + '</button>' : '') +
      T('<button class="btn" data-close>تمام</button>'), 'm-thanks');
    o.addEventListener('click', function (e) { if (e.target.closest('[data-rvshare]')) shareReview(r); });
    var shoot = A.burstCanvas(o.querySelector('canvas'));
    setTimeout(function () { o.classList.add('unroll'); }, 250);
    setTimeout(function () { o.classList.add('sealed'); var sl = o.querySelector('.rv-seal'), b = sl.getBoundingClientRect(); shoot(b.left + b.width / 2, b.top + b.height / 2); A.buzz([30, 40, 20]); A.chime([523.25, 659.25, 784, 1046.5]); }, 1350);
    setTimeout(function () { var s2 = S(); if (!s2.noHello) { var au = new Audio('audio/hello/thanks.mp3'); au.play().catch(function () {}); } }, 1700);
  }

  /* ---------- share card (canvas PNG, same family as the streak cards) ---------- */
  function wrap(x, text, maxW) { var ws = text.split(/\s+/), lines = [], cur = ''; ws.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function shareReview(r) {
    var c = document.createElement('canvas'), W = 1080, H = 1350; c.width = W; c.height = H; var x = c.getContext('2d');
    Promise.all(['700 80px "Aref Ruqaa"', '400 120px Oranienbaum', '700 54px Cairo'].map(function (f) { return document.fonts ? document.fonts.load(f) : 0; })).catch(function () {}).then(function () {
      var g = x.createRadialGradient(W / 2, H * .3, 40, W / 2, H / 2, W); g.addColorStop(0, '#2A1C12'); g.addColorStop(1, '#0B0705'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#D6A85A'; x.lineWidth = 5; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 2; x.strokeRect(58, 58, W - 116, H - 116);
      var t = function (s, f, col, y, rtl) { x.font = f; x.fillStyle = col; x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(s, W / 2, y); };
      t('Насле́дие', '400 104px Oranienbaum', '#F0D49B', 210);
      var p = new Path2D(STAR);
      for (var i = 0; i < 5; i++) { x.save(); x.translate(W / 2 + 2.5 * 110 - (i + 1) * 110 + 6, 290); x.scale(1.7, 1.7); x.fillStyle = i < r.stars ? '#E8B860' : 'rgba(240,212,155,.18)'; x.fill(p); x.restore(); }
      x.font = '700 54px Cairo'; x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#F2ECE1';
      var lines = wrap(x, '«' + (r.body || WORDS[r.stars]).replace(/\s+/g, ' ').slice(0, 220) + '»', W - 260).slice(0, 7);
      var y0 = 560 + (7 - lines.length) * 34; lines.forEach(function (l, i) { x.fillText(l, W / 2, y0 + i * 82); });
      t((S().name || '').split(' ')[0], '700 52px Cairo', '#D6A85A', 1130, true);
      t(T('رأيي في كورس الروسي · Heritage'), '600 38px Cairo', '#B9A890', 1210, true);
      c.toBlob(function (b) { A.shareBlob(b, T('رأيي في كورس الروسي «Насле́дие»')); }, 'image/png');
    });
  }

  /* ---------- the wall ---------- */
  function load(force) {
    if (WALL && !force && Date.now() - WALL_T < 5 * 60000) return Promise.resolve(WALL);
    if (!WALL) { try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (c && c.stats) WALL = c; } catch (e) {} }
    if (!A.API) return Promise.resolve(WALL);
    return fetch(A.API + '/api/reviews').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) { WALL = { stats: j.stats, reviews: j.reviews }; WALL_T = Date.now(); try { localStorage.setItem(CACHE_KEY, JSON.stringify(WALL)); } catch (e) {} }
      return WALL;
    }).catch(function () { return WALL; });
  }
  function who(r) {
    var fem = r.g === 'f';
    return (r.name ? '<b class="ar">' + esc(r.name) + '</b>' : '<b class="ar">' + (fem ? T('طالبة') : T('طالب')) + (r.city ? T(' من ') + esc(r.city) : '') + '</b>') +
      '<span class="rv-lv">' + (LV[r.level] && /[А-я]/.test(LV[r.level]) ? '<span class="ru">' + LV[r.level] + '</span>' : esc(LV[r.level] || '')) + '</span>' +
      (r.verified ? '<span class="rv-ver ar">' + A.ico('check') + (fem ? T('طالبة موثّقة') : T('طالب موثّق')) + '</span>' : '');
  }
  function when(ms) { var d = Math.round((Date.now() - ms) / DAY); return d < 1 ? T('النهارده') : d < 2 ? T('امبارح') : d < 30 ? T('من ') + ad(d) + T(' يوم') : d < 365 ? T('من ') + ad(Math.round(d / 30)) + T(' شهر') : T('من سنة'); }
  function card(r) {
    return '<article class="rv-card' + (r.pinned ? ' pin' : '') + '">' + (r.pinned ? T('<span class="rv-pin ar">مختار</span>') : '') +
      '<div class="rv-top">' + stars(r.stars) + '<small class="ar">' + when(r.at) + '</small></div>' +
      (r.body ? '<p class="ar">' + A.mix(r.body) + '</p>' : '') +
      (r.voice ? '<button class="rv-play" data-rvplay="' + (+r.id) + T('" aria-label="اسمع رأيه بصوته">') + A.ico('play') + '<span class="ar">' + (r.g === 'f' ? T('اسمع رأيها بصوتها') : T('اسمع رأيه بصوته')) + (r.secs ? ' · ' + ad(r.secs) + T(' ث') : '') + '</span></button>' : '') +
      '<div class="rv-who2">' + who(r) + '</div>' +
      (r.reply ? T('<div class="rv-reply"><small class="ar">رد المدرس</small><p class="ar">') + A.mix(r.reply) + '</p></div>' : '') + '</article>';
  }
  function bars(st) {
    return '<div class="rv-sum"><div class="rv-avg"><b>' + (st.avg ? st.avg.toFixed(1).replace(/\d/g, function (d) { return LANG !== 'ar' ? d : '٠١٢٣٤٥٦٧٨٩'[d]; }).replace('.', LANG !== 'ar' ? '.' : '٫') : '—') + '</b>' + stars(st.avg) + '<small class="ar">' + ad(st.n) + ' ' + (st.n === 1 ? T('رأي') : st.n <= 10 ? T('آراء') : T('رأي')) + '</small></div>' +
      '<div class="rv-dist">' + [5, 4, 3, 2, 1].map(function (k) { var n = st.dist[k - 1] || 0; return '<div><span class="ar">' + ad(k) + '</span><i><em style="transform:scaleX(' + (st.n ? n / st.n : 0).toFixed(3) + ')"></em></i><small class="ar">' + ad(n) + '</small></div>'; }).join('') + '</div></div>' +
      '<div class="rv-parts2">' + [['teach', T('الشرح')], ['material', T('المادة')], ['app', T('التطبيق')]].map(function (p) { return '<div><b class="ar">' + (st[p[0]] ? avgTxt(st[p[0]]) : '—') + '</b><small class="ar">' + p[1] + '</small></div>'; }).join('') + '</div>';
  }
  var FILTER = 'all';
  function page() {
    var h = '<div class="page pad rv-page"><div class="rv-back"><a class="back" href="' + (S().onboarded ? '#library' : '#welcome') + T('" aria-label="رجوع">') + A.ico('back') + '</a></div>' +
      T('<div class="ph1"><h1 class="ar">آراء الطلاب</h1><span class="ru">О́тзывы</span></div><div id="rvwall"><p class="note ar">بيحمّل…</p></div>') + mineBtn() + '</div>';
    A.view().innerHTML = h;
    load().then(fill); load(true).then(fill);
  }
  function mineBtn() {
    var r = st();
    if (!eligible()) return '<p class="note ar rv-hint">' + G(T('بعد ما تخلص أول درس، أو بكود، تقدر تكتب رأيك هنا'), T('بعد ما تخلصي أول درس، أو بكود، تقدري تكتبي رأيك هنا')) + '</p>';
    return '<button class="btn block rv-write" data-rvopen>' + (r.done ? G(T('عدّل رأيك'), T('عدّلي رأيك')) : G(T('اكتب رأيك'), T('اكتبي رأيك'))) + '</button>';
  }
  function fill(w) {
    var el = document.getElementById('rvwall'); if (!el) return;
    if (!w || !w.stats) { el.innerHTML = T('<p class="note ar">مفيش نت دلوقتي</p>'); return; }
    if (!w.stats.n) { el.innerHTML = '<div class="rv-empty">' + seal() + T('<p class="ar">لسه مفيش آراء منشورة. ') + (eligible() ? G(T('كن أول واحد يكتب رأيه!'), T('كوني أول واحدة تكتب رأيها!')) : T('قريب هتلاقي هنا آراء الطلاب')) + '</p></div>'; return; }
    var lvls = {}; w.reviews.forEach(function (r) { lvls[r.level === 'grammar' ? 'cases' : r.level] = 1; });
    var tabs = Object.keys(lvls).length > 1 ? '<div class="rv-filter">' + [['all', T('الكل')]].concat(Object.keys(lvls).map(function (k) { return [k, k === 'cases' ? T('الحالات والقواعد') : LV[k]]; })).map(function (t) {
      return '<button data-rvf="' + t[0] + '" class="' + (FILTER === t[0] ? 'on' : '') + '">' + (/[А-я]/.test(t[1]) ? '<span class="ru">' + t[1] + '</span>' : '<span class="ar">' + t[1] + '</span>') + '</button>'; }).join('') + '</div>' : '';
    var list = w.reviews.filter(function (r) { var k = r.level === 'grammar' ? 'cases' : r.level; return FILTER === 'all' || k === FILTER; });
    el.innerHTML = bars(w.stats) + tabs + '<div class="rv-list">' + list.map(card).join('') + '</div>';
  }
  function tease(el) {   // a short strip: average + count + one rotating quote → #reviews
    if (!el) return;
    load().then(function (w) {
      if (!w || !w.stats || !w.stats.n || !document.body.contains(el)) { el.hidden = true; return; }
      var q = w.reviews.filter(function (r) { return r.body && r.stars >= 4; }).slice(0, 5), i = 0;
      el.hidden = false;
      el.innerHTML = '<a class="rv-tease" href="#reviews"><span class="rv-tavg"><b>' + w.stats.avg.toFixed(1).replace(/\d/g, function (d) { return LANG !== 'ar' ? d : '٠١٢٣٤٥٦٧٨٩'[d]; }).replace('.', LANG !== 'ar' ? '.' : '٫') + '</b>' + stars(w.stats.avg, 'sm') + '<small class="ar">' + ad(w.stats.n) + ' ' + (w.stats.n <= 10 && w.stats.n > 1 ? T('آراء') : T('رأي')) + T(' من طلابنا</small></span>') +
        (q.length ? '<span class="rv-tq ar">«' + A.mix(q[0].body.length > 90 ? q[0].body.slice(0, 88) + '…' : q[0].body) + '»</span>' : '') + T('<span class="rv-tmore ar">شوف كل الآراء</span></a>');
      if (q.length > 1 && !A.RM) {
        var tq = el.querySelector('.rv-tq'), iv = setInterval(function () {
          if (!document.body.contains(tq)) return clearInterval(iv);
          tq.classList.add('out'); setTimeout(function () { i = (i + 1) % q.length; var b = q[i].body; tq.innerHTML = '«' + A.mix(b.length > 90 ? b.slice(0, 88) + '…' : b) + '»'; tq.classList.remove('out'); }, 420);
        }, 5200);
      }
    });
  }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-rvf]'); if (f) { FILTER = f.dataset.rvf; fill(WALL); return; }
    if (e.target.closest('[data-rvopen]')) { open('manual'); return; }
    var p = e.target.closest('[data-rvplay]');
    if (p) { var id = p.dataset.rvplay; if (REC.play) { REC.play.pause(); if (REC.playId === id) { REC.play = null; REC.playId = null; p.classList.remove('on'); return; } }
      document.querySelectorAll('.rv-play.on').forEach(function (b) { b.classList.remove('on'); });
      REC.play = new Audio(A.API + '/api/review/voice/' + id); REC.playId = id; p.classList.add('on'); REC.play.onended = function () { p.classList.remove('on'); REC.play = null; }; REC.play.play().catch(function () { p.classList.remove('on'); }); }
  });

  /* fetch the phone's own review once (status + text), so «عدّل رأيك» knows it across reinstalls of the same code */
  function syncMine() {
    var s = S(); if (!A.API || st().synced) return;
    fetch(A.API + '/api/review/mine?device=' + encodeURIComponent(s.device || '') + (s.token ? '&t=' + encodeURIComponent(s.token) : '')).then(function (r) { return r.json(); }).then(function (j) {
      st().synced = 1; if (j && j.review) { var r = st(); r.done = r.done || j.review.at; r.id = j.review.id; r.mine = r.mine || { stars: j.review.stars, teach: j.review.teach, material: j.review.material, app: j.review.app, body: j.review.body }; }
      A.store();
    }).catch(function () {});
  }

  /* ---------- social proof on the main window (teacher, 2026-12-04: «show credibility to new students automatically») ----------
     pill  = rating next to the main button (Airbnb / Trustpilot pattern)
     row   = swipeable real quotes with name · city · level · verified · voice · the teacher's reply (Preply / Babbel)
     toast = a small card that slides in when a NEW review is published (ProveSource pattern; only real, approved reviews)
     cards = two full cards on the code screen, where the student decides to pay */
  function avgTxt(v) { return (v || 0).toFixed(1).replace(/\d/g, function (d) { return LANG !== 'ar' ? d : '٠١٢٣٤٥٦٧٨٩'[d]; }).replace('.', LANG !== 'ar' ? '.' : '٫'); }
  function nTxt(n) { return ad(n) + ' ' + (n > 1 && n <= 10 ? T('آراء') : T('رأي')); }
  function best(w, k) { return w.reviews.filter(function (r) { return r.body && r.stars >= 4; }).sort(function (a, b) { return (b.pinned - a.pinned) || ((b.voice ? 1 : 0) - (a.voice ? 1 : 0)) || (b.at - a.at); }).slice(0, k); }
  function mini(r) {
    var b = r.body.length > 220 ? r.body.slice(0, 218) + '…' : r.body;
    return '<article class="rv-mini">' + '<div class="rv-top">' + stars(r.stars) + (r.verified ? '<span class="rv-ver ar">' + A.ico('check') + (r.g === 'f' ? T('موثّقة') : T('موثّق')) + '</span>' : '') + '</div>' +
      '<p class="ar">«' + A.mix(b) + '»</p>' +
      (r.voice ? '<button class="rv-play" data-rvplay="' + (+r.id) + '">' + A.ico('play') + '<span class="ar">' + (r.g === 'f' ? T('اسمع صوتها') : T('اسمع صوته')) + '</span></button>' : '') +
      '<div class="rv-who2">' + who(r) + '</div>' + (r.reply ? T('<small class="rv-mreply ar">رد المدرس: ') + A.mix(r.reply.length > 80 ? r.reply.slice(0, 78) + '…' : r.reply) + '</small>' : '') + '</article>';
  }
  function fillProof(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-rvpill],[data-rvhome],[data-rvcards]'); if (!els.length) return;
    load().then(function (w) {
      els.forEach(function (el) {
        if (!document.body.contains(el)) return;
        if (!w || !w.stats || !w.stats.n) { el.hidden = true; return; }
        var st = w.stats, top = best(w, 8);
        if (el.hasAttribute('data-rvpill')) {
          el.innerHTML = stars(st.avg, 'sm') + '<b>' + avgTxt(st.avg) + '</b><span class="ar">' + nTxt(st.n) + T(' من طلابنا</span>'); el.hidden = false; return;
        }
        if (!top.length) { el.hidden = true; return; }
        if (el.hasAttribute('data-rvcards')) { el.innerHTML = T('<h3 class="ar rv-h">طلابنا بيقولوا</h3>') + top.slice(0, 2).map(mini).join('') + T('<a class="rv-tmore ar" href="#reviews">كل الآراء (') + ad(st.n) + ')</a>'; el.hidden = false; return; }
        el.innerHTML = T('<h2><span>طلابنا بيقولوا</span><a class="rv-hsum" href="#reviews">') + stars(st.avg, 'sm') + '<b>' + avgTxt(st.avg) + '</b><small class="ar">' + nTxt(st.n) + '</small></a></h2>' +
          '<div class="rv-row2">' + top.map(mini).join('') + T('<a class="rv-mini rv-all" href="#reviews"><b class="ar">شوف كل الآراء</b><small class="ar">بالنجوم والصوت وردود المدرس</small></a></div>');
        el.hidden = false; autoSlide(el.querySelector('.rv-row2'));
      });
    });
  }
  function autoSlide(row) {   // glides to the next quote every 6 s until the student touches it
    if (!row || A.RM || row.children.length < 3) return;
    var stop = false; ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) { row.addEventListener(ev, function () { stop = true; }, { passive: true }); });
    var iv = setInterval(function () {
      if (!document.body.contains(row)) return clearInterval(iv); if (stop || document.hidden) return;
      var w = row.children[0].getBoundingClientRect().width + 12, max = row.scrollWidth - row.clientWidth;
      var at = Math.abs(row.scrollLeft); row.scrollTo({ left: (at + w > max + 4 ? 0 : at + w) * (getComputedStyle(row).direction === 'rtl' ? -1 : 1), behavior: 'smooth' });
    }, 6000);
  }
  function proofToast() {   // a new published review slides in on the main window (once a session); free visitors also see one top review a day
    if (A.RM === 'x' || window.__rvToast) return;
    load(true).then(function (w) {
      if (!w || !w.stats || !w.stats.n || window.__rvToast) return;
      var s = S(), seen = s.rvSeen || [], fresh = w.reviews.filter(function (r) { return seen.indexOf(r.id) < 0 && r.stars >= 4; }).sort(function (a, b) { return b.at - a.at; });
      var r = fresh[0], tag = T('رأي جديد');
      if (!r && !s.token && s.rvDay !== new Date().toDateString()) { r = best(w, 3)[Math.floor(Math.random() * Math.min(3, best(w, 3).length))]; tag = T('من آراء طلابنا'); }
      if (!r) return;
      setTimeout(function () {
        if (window.__rvToast || busy() || !/^#?(home)?$/.test(location.hash)) return; window.__rvToast = 1;
        s.rvSeen = seen.concat(w.reviews.map(function (x) { return x.id; })).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(-300); s.rvDay = new Date().toDateString(); A.store();
        var name = r.name || ((r.g === 'f' ? T('طالبة') : T('طالب')) + (r.city ? T(' من ') + r.city : '')), b = r.body ? (r.body.length > 90 ? r.body.slice(0, 88) + '…' : r.body) : WORDS[r.stars];
        var t = document.createElement('a'); t.className = 'rv-toast'; t.href = '#reviews'; t.setAttribute('role', 'status');
        t.innerHTML = '<span class="rv-tseal">' + esc((r.name || name).charAt(0)) + '</span><span class="rv-ttx"><small class="ar">' + tag + ' · ' + stars(r.stars, 'sm') + '</small><b class="ar">' + esc(name) + (r.verified ? ' <span class="rv-ver">' + A.ico('check') + '</span>' : '') + '</b><span class="ar">«' + A.mix(b) + T('»</span></span><button class="rv-tx" aria-label="اقفل">×</button>');
        document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('in'); });
        var gone = function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 500); };
        t.querySelector('.rv-tx').addEventListener('click', function (e) { e.preventDefault(); gone(); });
        t.addEventListener('click', function () { setTimeout(gone, 50); });
        setTimeout(gone, 9000);
      }, 3500);
    });
  }

  document.addEventListener('visibilitychange', function () {   // back from the background counts as an open too (the daily gate keeps it to once a day)
    if (document.visibilityState !== 'visible' || !A || !S().onboarded) return;
    if (/^#?(home|library|unit\/\d+|profile|practice|cases.*|grammar.*|pdd.*|inbox.*|reviews)?$/.test(location.hash)) maybe('open', 1800);
  });
  window.NREV = {
    init: function (a) { A = a; setTimeout(syncMine, 4000); },
    due: function () { return shouldAsk('open'); }, maybe: maybe, open: open, page: page, tease: tease, eligible: eligible, proof: fillProof, toast: proofToast,
    done: function () { return !!st().done; },
    route: function () {   // #review (the teacher's notification): open the form for anyone, as soon as the screen is free
      if (st().done) { A.toast(G(T('رأيك وصلنا، شكرًا! تقدر تعدّله من «حسابي»'), T('رأيك وصلنا، شكرًا! تقدري تعدّليه من «حسابي»'))); return; }
      var tries = 0; (function w() { setTimeout(function () { if (document.querySelector('.m-review')) return; if (busy() && ++tries < 30) return w(); open('push', true); }, tries ? 1500 : 600); })();
    }
  };
})();
