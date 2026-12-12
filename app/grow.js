/* Growth hooks (teacher, 2026-12-11: "a marketing tool … addicted to it, all from creativity"):
   1. «Ле́ра бتتصل» — the reminder can arrive as an incoming call (#incall) → one minute with Лера on the current lesson
   2. «تحدي النهارده» (#daily) — the same 5 questions for everyone today, a Wordle-style grid to share
   3. «الحلقة الجاية» — every A1 lesson ends on a hook for the next one (data/episodes.json) */
(function () {
var A, EP = null, POOL = null, DQ = null, ring = null;
function S() { return A.S(); }
function G(a, b) { return A.G(a, b); }
function L() { return window.LANG || 'ar'; }
function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dayNo() { return Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 11, 10)) / 864e5)); }
function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function shuf(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ---------- 3. episodes ---------- */
function eps() { return EP ? Promise.resolve(EP) : fetch('data/episodes.json').then(function (r) { return r.json(); }).then(function (d) { EP = d; return d; }).catch(function () { return {}; }); }
eps();
function hook(n) { var e = EP && EP[n]; return e ? (e[L()] || e.ar) : ''; }
function epHero(n) {   // home hero: what happens in this lesson (the hook the last lesson ended on)
  if (!(n > 1 && n <= 30) || !hook(n - 1)) return '';
  return '<p class="ep-line"><b>' + T('في الحلقة دي') + '</b><span class="' + (L() === 'ru' ? 'ru' : 'ar') + '">' + A.esc(hook(n - 1)) + '</span></p>';
}
function epDone(n) {   // the lesson-finished moment: the cliffhanger + a button to the next episode
  if (!(n >= 1 && n <= 30) || !hook(n)) return '';
  var nx = n < 30 ? n + 1 : 0;
  return '<div class="ep-next"><span class="k">' + (nx ? T('الحلقة الجاية') : T('آخر الموسم')) + '</span><p class="' + (L() === 'ru' ? 'ru' : 'ar') + '">' + A.esc(hook(n)) + '</p>' +
    (nx ? '<a class="btn ghost" data-close href="' + (A.canOpen(nx) ? '#lesson/' + nx : '#unlock/' + nx) + '">' + A.ico('play') + G(T('شوف الحلقة الجاية'), T('شوفي الحلقة الجاية')) + '</a>' : '') + '</div>';
}

/* ---------- 1. Лера calls ---------- */
function tone() {   // a soft two-note ring, 4 times; quiet if the phone does not allow sound yet
  try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), t = c.currentTime + .05;
    for (var k = 0; k < 4; k++) [0, .22].forEach(function (d, i) { var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = i ? 784 : 988;
      g.gain.setValueAtTime(0, t + k * 2 + d); g.gain.linearRampToValueAtTime(.12, t + k * 2 + d + .03); g.gain.exponentialRampToValueAtTime(.001, t + k * 2 + d + .5); o.connect(g); g.connect(c.destination); o.start(t + k * 2 + d); o.stop(t + k * 2 + d + .55); });
    ring = c; } catch (e) {}
}
function hush() { try { if (ring) ring.close(); } catch (e) {} ring = null; if (navigator.vibrate) try { navigator.vibrate(0); } catch (e) {} }
function incall() {
  var n = A.nextLesson(), l = A.LES(n) || {};
  A.view().innerHTML = '<div class="ic"><img class="ic-bg" src="img/lera.jpg" alt=""><div class="ic-in">' +
    '<span class="ic-k ar">' + T('مكالمة صوتية · Насле́дие') + '</span><div class="ic-ph"><i></i><i></i><img src="img/lera.jpg" alt=""></div>' +
    '<b class="ic-nm ru">Ле́ра</b><span class="ic-st ar">' + G(T('بتتصل بيك…'), T('بتتصل بيكي…')) + '</span>' +
    '<span class="ic-tp"><span class="ar">' + T('عايزة تتكلم معاك دقيقة عن:') + '</span><span class="ru">' + A.esc(l.ru || '') + '</span></span>' +
    '<div class="ic-bt"><button data-ic="no" aria-label="' + T('بعدين') + '"><span class="r">' + A.ico('phone') + '</span><small class="ar">' + T('بعدين') + '</small></button>' +
    '<button data-ic="yes" aria-label="' + T('رد') + '"><span class="g">' + A.ico('phone') + '</span><small class="ar">' + T('رد') + '</small></button></div></div></div>';
  tone(); if (navigator.vibrate) try { navigator.vibrate([400, 200, 400, 1200, 400, 200, 400]); } catch (e) {}
  S().calls = S().calls || {}; S().calls[today()] = 'ring'; A.store();
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-ic]'); if (!b) return; hush();
  var n = A.nextLesson(); S().calls = S().calls || {}; S().calls[today()] = b.dataset.ic; A.store();
  if (b.dataset.ic === 'no') { A.toast(G(T('ماشي، ليرا هتستناك'), T('ماشي، ليرا هتستناكي'))); return A.go('#home'); }
  A.go((A.callOk() ? '#call/' : '#chat/') + n + '/f');
});

/* ---------- 2. the daily challenge ---------- */
function pool() {   // free files only, so everyone (free or paid) gets the very same 5 questions
  if (POOL) return Promise.resolve(POOL);
  return Promise.all([A.lesson(1), A.lesson(2), A.endings()]).then(function (x) {
    var m = [];
    [1, 2].forEach(function (n, k) { var d = x[k] || {};
      (d.vocab || []).forEach(function (b) { (b.rows || []).forEach(function (r) { if (r.a && r.ar && /\s/.test(r.ru)) m.push({ n: n, ru: r.ru, ar: r.ar, a: r.a }); }); });
      (d.summary || []).forEach(function (r) { if (r.a && r.ar) m.push({ n: n, ru: r.ru, ar: r.ar, a: r.a }); });
      (d.dialogues || []).forEach(function (dl) { (dl.lines || []).forEach(function (r) { if (r.a && r.ar && r.ru.length < 40) m.push({ n: n, ru: r.ru, ar: r.ar, a: r.a }); }); }); });
    var seen = {}; m = m.filter(function (q) { if (seen[q.ar]) return false; seen[q.ar] = 1; return true; });
    POOL = { mean: m, end: (x[2] || []).filter(function (q) { return q.n <= 12; }) }; return POOL;
  });
}
function build(P) {   // today's 5: 3 «what does it mean?» + 2 «which ending?», same seed for everyone
  var r = rnd(dayNo() * 7919), q = [], m = shuf(P.mean, r), e = shuf(P.end, r);
  m.slice(0, 3).forEach(function (x, i) { var wrong = shuf(m.slice(3).filter(function (y) { return y.ar !== x.ar; }), r).slice(0, 3).map(function (y) { return y.ar; });
    q.push({ k: 'mean', src: A.audioUrl(x.n, x.a), ru: x.ru, ok: x.ar, opts: shuf([x.ar].concat(wrong), r) }); });
  e.slice(0, 2).forEach(function (x) { q.push({ k: 'end', src: 'audio/endings/' + x.a + '.mp3', pre: x.pre, post: x.post, ok: x.ans, ar: x.ar, ru: x.ru, opts: shuf([x.ans].concat(x.wrong), r) }); });
  return shuf(q, r);
}
function rec() { var d = S().daily; return d && d.day === today() ? d : null; }
function grid(res) { return res.map(function (v) { return v ? '🟩' : '🟥'; }).join(''); }
function card() {   // the home card: today's challenge, or today's grid to share
  var d = rec(), ok = d ? d.res.filter(Boolean).length : 0;
  return '<a class="dy' + (d ? ' done' : '') + '" href="#daily"><span class="dy-n"><b>' + A.ad(dayNo()) + '</b><small class="ar">' + T('يوم') + '</small></span>' +
    '<span class="tx"><b class="ar">' + (d ? T('تحدي النهارده: ') + A.ad(ok) + '/' + A.ad(5) : T('تحدي النهارده · ٥ أسئلة')) + '</b><small class="ar">' +
    (d ? grid(d.res) + ' · ' + G(T('شارك النتيجة واتحدى صحابك'), T('شاركي النتيجة واتحدي صحابك')) : T('نفس الأسئلة لكل الطلاب النهارده. قدامك دقيقة.')) + '</small></span></a>';
}
function page() {
  var v = A.view(); v.innerHTML = A.skel ? A.skel() : '';
  if (rec()) return result();
  pool().then(function (P) { if (!P.mean.length) { A.toast(T('مفيش نت')); return A.go('#home'); } DQ = { q: build(P), i: 0, res: [], t0: Date.now() }; ask(); });
}
var au = new Audio();
function play(src) { try { au.pause(); au.src = src; au.play().catch(function () {}); } catch (e) {} }
function ask() {
  var q = DQ.q[DQ.i], v = A.view();
  v.innerHTML = '<div class="dq pad"><div class="dq-top"><a class="back" href="#home" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a><span class="ar">' + T('تحدي النهارده') + ' · ' + A.ad(dayNo()) + '</span>' +
    '<span class="dq-dots">' + DQ.q.map(function (x, i) { return '<i class="' + (i < DQ.i ? (DQ.res[i] ? 'y' : 'n') : i === DQ.i ? 'c' : '') + '"></i>'; }).join('') + '</span></div>' +
    '<button class="dq-play" data-dq="play" aria-label="' + T('اسمع') + '">' + A.ico('sound') + '</button>' +
    (q.k === 'mean' ? '<p class="dq-q ar">' + G(T('اسمع: يعني إيه؟'), T('اسمعي: يعني إيه؟')) + '</p>'
      : '<p class="dq-q ar">' + G(T('كمّل الجملة بالنهاية الصح'), T('كمّلي الجملة بالنهاية الصح')) + '</p><p class="dq-s ru">' + A.esc(q.pre) + '<u>…</u>' + A.esc(q.post) + '</p><p class="dq-tr ar">' + A.esc(q.ar) + '</p>') +
    '<div class="dq-op">' + q.opts.map(function (o, i) { return '<button class="' + (q.k === 'mean' ? 'ar' : 'ru') + '" data-dq="pick" data-v="' + i + '">' + A.esc(o) + '</button>'; }).join('') + '</div></div>';
  play(q.src);
}
A_click();
function A_click() {
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dq]'); if (!b) return;
    if (b.dataset.dq === 'play') { var q0 = DQ && DQ.q[DQ.i]; if (q0) play(q0.src); return; }
    if (b.dataset.dq === 'share') return share();
    if (b.dataset.dq !== 'pick' || !DQ || DQ.lock) return;
    var q = DQ.q[DQ.i], pick = q.opts[+b.dataset.v], ok = pick === q.ok; DQ.lock = true; DQ.res.push(ok ? 1 : 0);
    b.classList.add(ok ? 'y' : 'n'); if (!ok) A.view().querySelectorAll('[data-dq="pick"]').forEach(function (x) { if (q.opts[+x.dataset.v] === q.ok) x.classList.add('y'); });
    if (ok) { A.chime([880, 1175]); A.buzz(); } else if (navigator.vibrate) try { navigator.vibrate(60); } catch (e2) {}
    if (q.k === 'mean') { var s = document.createElement('p'); s.className = 'dq-s ru'; s.textContent = q.ru; A.view().querySelector('.dq-op').before(s); }
    setTimeout(function () { DQ.lock = false; DQ.i++; if (DQ.i < DQ.q.length) ask(); else finish(); }, ok ? 900 : 1700);
  });
}
function finish() {
  S().daily = { day: today(), no: dayNo(), res: DQ.res, secs: Math.round((Date.now() - DQ.t0) / 1000) }; S().dailyN = (S().dailyN || 0) + 1;
  A.store(); A.save(); A.touchStreak(); result(true);
}
function result(fresh) {
  var d = rec(), ok = d.res.filter(Boolean).length, v = A.view();
  var msg = ok === 5 ? G(T('كامل! إنت نجم النهارده'), T('كامل! إنتي نجمة النهارده')) : ok >= 3 ? T('حلو جدًا! بكرة تحدي جديد') : T('بكرة تعوّضها! التحدي بيتجدد كل يوم');
  v.innerHTML = '<div class="dq pad dq-end"><div class="dq-top"><a class="back" href="#home" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a><span class="ar">' + T('تحدي النهارده') + ' · ' + A.ad(d.no) + '</span><span></span></div>' +
    '<span class="dq-big">' + A.ad(ok) + '<small>/' + A.ad(5) + '</small></span><div class="dq-grid">' + d.res.map(function (x, i) { return '<i class="' + (x ? 'y' : 'n') + '" style="--i:' + i + '"></i>'; }).join('') + '</div>' +
    '<p class="ar dq-msg">' + msg + '</p><button class="btn" data-dq="share">' + A.ico('out') + G(T('شارك واتحدى صحابك'), T('شاركي واتحدي صحابك')) + '</button>' +
    '<p class="ar dq-next">' + T('التحدي الجاي بعد نص الليل') + '</p><a class="btn ghost" href="#home">' + T('الرئيسية') + '</a></div>';
  if (fresh && ok >= 3) { var g = v.querySelector('.dq-grid').getBoundingClientRect(); A.embers(g.left + g.width / 2, g.top, 30 + ok * 6, 5, 2); }
}
function share() {
  var d = rec(); if (!d) return; var ok = d.res.filter(Boolean).length;
  var txt = 'Насле́дие · ' + T('تحدي اليوم') + ' ' + A.ad(d.no) + ': ' + A.ad(ok) + '/' + A.ad(5) + '\n' + grid(d.res) + '\n' + T('تقدر تغلبني؟');
  var url = 'https://carl1-stack.github.io/nasledie.ru1/app/#daily';
  if (navigator.share) return navigator.share({ text: txt, url: url }).catch(function () {});
  try { navigator.clipboard.writeText(txt + '\n' + url); A.toast(T('اتنسخت! الزقها في الواتساب')); } catch (e) {}
}

window.NGROW = { init: function (a) { A = a; }, incall: incall, daily: page, dailyCard: card, dailyDone: function () { return !!rec(); }, epHero: epHero, epDone: epDone, hush: hush };
})();
