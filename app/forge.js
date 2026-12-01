/* «Ку́зница падеже́й · أنهي حالة؟» (teacher, 2026-12-01: "how will point 2 look on the app? very niche animation, decent cinematic way";
   chose: the ending forge, pick the case then type the ending, as a transfer station after each case line of the metro map,
   a level boss, a daily 5 on the home screen and a card in the games).
   One sentence of a case lesson at a time: the word lies on top as a red-hot ingot with its dictionary form. Six anvils, one per case.
   The student picks the anvil (wrong → it rings dull, the ingot cools a little and the next clue — question word → trigger → case —
   lights up with a hammer blow). Right anvil → the ingot flies onto it, three blows, then the stem waits in gold and the student types
   the ending on the Russian keyboard (hint = 3 forms). Right → welded in gold sparks, the lesson's own voice reads the sentence.
   Wrong → the ingot cracks and cools grey, with «ليه؟». Missed sentences come back the next day (S.forge.due).
   Data: /c/cases/forge.json?t=… (only the lessons this code opens; tools/forge_bank.py) · free taster data/cases/forge_free.json.
   Routes: #forge/game · #forge/daily · #forge/t/<level>/<k> (transfer after line k) · #forge/boss/<level> · #forge/demo.
   Rules kept: Arabic and Cyrillic never share an element (A.mix isolates «Russian» inside Arabic); no English. */
(function () {
'use strict';
var A = null, BANK = null, BANKP = null, FG = null, AU = null, AC = null;
var CASES = ['im', 'vin', 'pr', 'rod', 'dat', 'tv'];
var CN = { im: ['Им', 'الأولى', 'Имени́тельный'], rod: ['Род', 'التانية', 'Роди́тельный'], dat: ['Дат', 'التالتة', 'Да́тельный'], vin: ['Вин', 'الرابعة', 'Вини́тельный'],
  tv: ['Тв', 'الخامسة', 'Твори́тельный'], pr: ['Пр', 'السادسة', 'Предло́жный'] };
var LINE = { im: '#D6342B', vin: '#1F7FC4', pr: '#2E9A4E', rod: '#E07B1F', dat: '#8E3FA8', tv: '#8A5A33', buk: '#8D96A6' };   // Moscow metro colours
var LV = ['a1', 'a2', 'b1', 'b2'];
var KROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
function S() { return A.S(); }
function esc(s) { return A.esc(s); }
function view() { return document.getElementById('view'); }
function plain(t) { return String(t || '').replace(/́/g, ''); }
function nrm(t) { return plain(t).toLowerCase().replace(/ё/g, 'е').replace(/[^а-я ]/g, '').replace(/\s+/g, ' ').trim(); }
function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
function st() { var s = S(); return s.forge || (s.forge = { due: {}, tr: {}, boss: {}, best: 0 }); }
function rnd(a) { for (var k = a.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
function ru(t, cls) { return '<span class="ru' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>'; }

/* ---------- data ---------- */
function loadBank(demo) {
  var s = S();
  if (demo || !s.token) return fetch('data/cases/forge_free.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { j.demo = true; return j; });
  if (BANK) return Promise.resolve(BANK);
  if (!BANKP) BANKP = fetch(A.API + '/c/cases/forge.json?t=' + encodeURIComponent(s.token), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 'net'; return r.json(); })
    .then(function (j) { BANK = j; return j; }).catch(function (e) { BANKP = null; throw e; });
  return BANKP;
}
function auUrl(it, demo) {
  if (!it.au) return '';
  var free = demo || ['buk00', 'im00'].indexOf(it.l) >= 0;
  return free ? 'audio/cases/' + it.l + '/' + it.au + '.mp3' : A.API + '/c/cases/audio/' + it.l + '/' + it.au + '.mp3?t=' + encodeURIComponent(S().token || '');
}
/* which sentences: cases + levels of the mode, balanced across cases, the due ones first */
function pick(items, cases, maxLv, n, preferLv) {
  var mi = LV.indexOf(maxLv), due = st().due, t = today();
  var pool = items.filter(function (i) { return cases.indexOf(i.c) >= 0 && LV.indexOf(i.lv) <= mi; });
  var dueI = rnd(pool.filter(function (i) { return due[i.id] && due[i.id] <= t; })).slice(0, Math.ceil(n / 2));
  var by = {}; cases.forEach(function (c) { by[c] = rnd(pool.filter(function (i) { return i.c === c && dueI.indexOf(i) < 0; })).sort(function (a, b) { return (b.lv === preferLv) - (a.lv === preferLv); }); });
  var out = dueI.slice(), k = 0;
  while (out.length < n && cases.some(function (c) { return by[c].length; })) { var c = cases[k++ % cases.length]; if (by[c].length) out.push(by[c].shift()); }
  return rnd(out);
}

/* ---------- sound: a hammer on an anvil (Web Audio, no files) ---------- */
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
function clank(dull) {
  var c = ac(); if (!c) return; var t = c.currentTime, g = c.createGain(); g.connect(c.destination);
  g.gain.setValueAtTime(dull ? .16 : .22, t); g.gain.exponentialRampToValueAtTime(.0008, t + (dull ? .18 : .55));
  (dull ? [190, 310] : [1320, 2210, 3170]).forEach(function (f, i) { var o = c.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .985, t + .5); o.connect(g); o.start(t); o.stop(t + .6); });
  var b = c.createBuffer(1, c.sampleRate * .04, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  var ns = c.createBufferSource(), ng = c.createGain(); ns.buffer = b; ng.gain.value = dull ? .12 : .2; ns.connect(ng); ng.connect(c.destination); ns.start(t);
}
function hiss() {
  var c = ac(); if (!c) return; var t = c.currentTime, b = c.createBuffer(1, c.sampleRate * .9, c.sampleRate), d = b.getChannelData(0);
  for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = 2600; g.gain.value = .13; s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
}
function sparks(el, n, up) { if (!el || !A.embers) return; var r = el.getBoundingClientRect(); A.embers(r.left + r.width / 2, r.top + r.height / 2, n || 26, 3.6, up || .7); }

/* ---------- the game ---------- */
var MODES = {
  game: { title: 'أنهي حالة؟', ru: 'Ку́зница падеже́й', n: 10 },
  daily: { title: 'خمسة النهارده', ru: 'Пять в день', n: 5 },
  demo: { title: 'جرّب الحدّادة', ru: 'Ку́зница падеже́й', n: 5 },
  t: { title: 'محطة تحويل: أنهي حالة؟', ru: 'Переса́дка', n: 10 },
  boss: { title: 'زعيم المستوى', ru: 'Босс у́ровня', n: 15 }
};
function start(arg) {
  var p = String(arg || 'game').split('/'), mode = MODES[p[0]] ? p[0] : 'game', lv = p[1] || A.levelNow(), k = +p[2] || 0;
  if (LV.indexOf(lv) < 0) lv = 'a1';
  view().innerHTML = '<div class="page pad fg"><p class="ar" style="color:var(--dim)">الفرن بيسخن…</p></div>';
  loadBank(mode === 'demo').then(function (bank) {
    var cases = CASES, n = MODES[mode].n;
    if (mode === 't') cases = CASES.slice(0, Math.max(2, k));
    var items = pick(bank.items || [], cases, mode === 'daily' || mode === 'game' ? A.levelNow() : lv, n, lv);
    if (items.length < 3) { view().innerHTML = '<div class="page pad fg"><p class="ar">' + A.G('افتح', 'افتحي') + ' دروس الحالات الأول، وبعدين الحدّادة هتلاقي جمل.</p><a class="btn" href="#cases">الحالات</a></div>'; return; }
    FG = { mode: mode, lv: lv, k: k, demo: !!bank.demo, items: items, i: 0, combo: 0, bestc: 0, score: 0, ok: 0, per: {}, wrong: [], clues: 0, phase: 'pick', typed: '' };
    shell(); show();
  }).catch(function () { view().innerHTML = '<div class="page pad fg"><p class="ar">الحدّادة محتاجة نت. جرّب تاني.</p><a class="btn" href="#cases">رجوع</a></div>'; });
}
function shell() {
  var M = MODES[FG.mode];
  view().innerHTML = '<div class="page fg"><div class="fg-smoke" aria-hidden="true"></div><div class="pad fg-top"><a class="back" href="' + (FG.mode === 't' || FG.mode === 'boss' ? '#cases' : '#games') + '" aria-label="رجوع">' + A.ico('back') + '</a>' +
    '<div class="fg-ttl"><b class="ar">' + esc(M.title) + '</b>' + ru(M.ru, 'fg-tru') + '</div><span class="fg-combo" id="fgc" aria-live="polite"></span></div>' +
    '<div class="fg-prog pad" aria-hidden="true">' + FG.items.map(function () { return '<i></i>'; }).join('') + '</div><div id="fgb" class="pad"></div></div>';
}
function clueHtml(it) {
  var c = [ru(it.q, 'fg-cq'), it.trig ? ru(it.trig, 'fg-ct') : '<span class="ar fg-ct">' + (it.c === 'im' ? 'الفاعل' : 'المعنى') + '</span>', '<span class="ar fg-cc">' + esc(CN[it.c][1]) + '</span>'];
  var lab = ['السؤال', 'اللي بيحدد', 'الحالة'];
  return '<div class="fg-clues">' + c.map(function (h, j) { return '<div class="fg-clue' + (j < FG.clues ? ' on' : '') + '" style="--d:' + j * 90 + 'ms"><small class="ar">' + lab[j] + '</small>' + (j < FG.clues ? h : '<span class="fg-q">؟</span>') + '</div>'; }).join('') + '</div>';
}
function sentHtml(it, state) {
  var s = it.s, a = s.indexOf('[['), b = s.indexOf(']]');
  var pre = s.slice(0, a), post = s.slice(b + 2), w;
  if (state === 'done') w = '<span class="fg-gold">' + esc(it.ans) + '</span>';
  else if (state === 'bad') w = '<span class="fg-gold fg-fix">' + esc(it.ans) + '</span>';
  else w = '<span class="fg-ingot' + (state === 'cool' ? ' cool' : '') + '" id="fgi"><span class="ru">' + esc(it.lem) + '</span>' + (it.pl ? '<small class="ar">جمع</small>' : '') + '</span>';
  return '<div class="fg-sent" dir="ltr"><span class="ru">' + esc(pre) + '</span>' + w + '<span class="ru">' + esc(post) + '</span></div>';
}
function anvils(it) {
  return '<div class="fg-anv">' + CASES.map(function (c) {
    return '<button class="fg-a" data-fga="' + c + '" style="--lc:' + LINE[c] + '"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M8 14h86c10 0 18-6 22-10v10c-4 10-14 16-26 16H82v10c0 6 6 10 12 12v6H26v-6c6-2 12-6 12-12V30H30C18 30 8 22 8 14z"/></svg>' +
      ru(CN[c][0], 'fg-an') + '<span class="ar fg-ao">' + esc(CN[c][1]) + '</span></button>';
  }).join('') + '</div>';
}
function show() {
  var it = FG.items[FG.i]; FG.phase = 'pick'; FG.clues = 0; FG.typed = ''; FG.miss = 0; FG.hint = false;
  progress();
  document.getElementById('fgb').innerHTML = '<div class="fg-card">' + (it.ctx ? '<div class="fg-ctx">' + ru(it.ctx) + '</div>' : '') + sentHtml(it, 'hot') +
    (it.ar ? '<p class="ar fg-ar">' + A.mix(it.ar) + '</p>' : '') + '</div>' + clueHtml(it) +
    '<p class="ar fg-ask">' + A.G('الكلمة السخنة دي في أنهي حالة؟ حطها على السندان الصح.', 'الكلمة السخنة دي في أنهي حالة؟ حطيها على السندان الصح.') + '</p>' + anvils(it) +
    '<button class="btn ghost sm fg-hint" data-fgact="clue">' + A.ico('spark') + 'اضرب: لمحة</button>';
}
function progress() {
  var b = document.querySelectorAll('.fg-prog i'); b.forEach(function (x, j) { x.className = j < FG.i ? (FG.res && FG.res[j] ? 'ok' : 'no') : j === FG.i ? 'cur' : ''; });
  var c = document.getElementById('fgc'); if (c) c.innerHTML = FG.combo > 1 ? '<span class="ar">كومبو</span> <b>' + A.ad(FG.combo) + '</b>' : '';
}
function revealClue() {
  var it = FG.items[FG.i]; if (FG.clues >= 3) return; FG.clues++;
  var box = document.querySelector('.fg-clues'); if (box) box.outerHTML = clueHtml(it);
  var el = document.querySelectorAll('.fg-clue')[FG.clues - 1]; if (el) { el.classList.add('hit'); sparks(el, 10, .4); }
  clank(false);
}
function pickCase(c, btn) {
  if (FG.phase !== 'pick') return;
  var it = FG.items[FG.i];
  if (c !== it.c) {
    FG.miss++; FG.combo = 0; btn.classList.add('dull'); setTimeout(function () { btn.classList.remove('dull'); }, 500); clank(true); A.buzz([20]);
    var ing = document.getElementById('fgi'); if (ing) ing.classList.add('cool' + Math.min(2, FG.miss));
    if (FG.clues < 3) setTimeout(revealClue, 260);
    progress(); return;
  }
  FG.phase = 'forge';
  var ing = document.getElementById('fgi'), r0 = ing.getBoundingClientRect(), r1 = btn.getBoundingClientRect();
  var fly = ing.cloneNode(true); fly.removeAttribute('id'); fly.className += ' fg-fly'; document.body.appendChild(fly);
  fly.style.left = r0.left + 'px'; fly.style.top = r0.top + 'px'; fly.style.width = r0.width + 'px';
  var dx = r1.left + r1.width / 2 - (r0.left + r0.width / 2), dy = r1.top + r1.height * .28 - (r0.top + r0.height / 2);
  var anim = fly.animate([{ transform: 'none' }, { transform: 'translate(' + dx * .55 + 'px,' + (dy * .55 - 60) + 'px) rotate(-8deg) scale(1.05)', offset: .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.78)' }],
    { duration: A.RM ? 1 : 620, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  btn.classList.add('hot');
  anim.onfinish = function () {
    var k = 0; (function blow() {
      if (!FG || FG.phase !== 'forge') { fly.remove(); return; }
      btn.classList.remove('blow'); void btn.offsetWidth; btn.classList.add('blow'); clank(false); sparks(btn, 14 + k * 6, .5);
      if (++k < 3) setTimeout(blow, A.RM ? 1 : 260); else setTimeout(function () { fly.remove(); typePanel(); }, A.RM ? 1 : 300);
    })();
  };
}
function ending(it) { return it.stem ? it.ans.slice(it.stem.length) : it.ans; }
function typePanel() {
  var it = FG.items[FG.i]; FG.phase = 'type';
  while (FG.clues < 3) { FG.clues++; } var box = document.querySelector('.fg-clues'); if (box) box.outerHTML = clueHtml(it);
  var same = it.stem && !ending(it);
  var pane = document.createElement('div'); pane.className = 'fg-type'; pane.id = 'fgt';
  pane.innerHTML = '<p class="ar fg-tq">' + (it.stem ? A.G('اكتب آخر الكلمة', 'اكتبي آخر الكلمة') + (same ? ' (أو سيبها زي ما هي)' : '') : A.G('اكتب الكلمة كلها في الحالة دي', 'اكتبي الكلمة كلها في الحالة دي')) + '</p>' +
    '<div class="fg-word" dir="ltr">' + (it.stem ? '<span class="ru fg-stem">' + esc(it.stem) + '</span>' : '') + '<span class="ru fg-typed" id="fgty"><span class="cur"></span></span></div>' +
    '<div class="fg-opts" id="fgo"></div>' + kbd() +
    '<div class="row2 fg-tb">' + (same ? '<button class="btn ghost sm" data-fgact="same">زي ما هي</button>' : '') + '<button class="btn ghost sm" data-fgact="hint">مساعدة: ٣ اختيارات</button></div>';
  document.getElementById('fgb').appendChild(pane);
  document.querySelector('.fg-anv').classList.add('away'); var h = document.querySelector('.fg-hint'); if (h) h.remove(); var q = document.querySelector('.fg-ask'); if (q) q.remove();
  pane.scrollIntoView({ block: 'nearest', behavior: A.RM ? 'auto' : 'smooth' });
}
function kbd() {
  return '<div class="kbd ru fg-kbd">' + KROWS.map(function (r, i) { return '<div class="kr">' + r.split('').map(function (c) { return '<button data-fgk="' + c + '">' + c + '</button>'; }).join('') +
    (i === 2 ? '<button data-fgk="bs" class="wide" aria-label="امسح">⌫</button>' : '') + '</div>'; }).join('') +
    '<div class="kr"><button data-fgk=" " class="space" aria-label="مسافة">␣</button><button data-fgk="ok" class="go">' + A.ico('check') + '</button></div></div>';
}
function key(k) {
  if (!FG || FG.phase !== 'type') return;
  if (k === 'bs') FG.typed = FG.typed.slice(0, -1);
  else if (k === 'ok') { answer(FG.typed, false); return; }
  else if (FG.typed.length < 30) FG.typed += k;
  var t = document.getElementById('fgty'); if (t) t.innerHTML = esc(FG.typed) + '<span class="cur"></span>';
}
function hint() {
  var it = FG.items[FG.i]; if (FG.hint || !it.alts || !it.alts.length) return; FG.hint = true;
  var o = rnd([it.ans].concat(it.alts.slice(0, 2)));
  document.getElementById('fgo').innerHTML = o.map(function (x) { return '<button class="qopt" data-fgopt="' + esc(x) + '"><span class="ru">' + esc(x) + '</span></button>'; }).join('');
}
function answer(txt, full) {
  var it = FG.items[FG.i]; if (FG.phase !== 'type') return; FG.phase = 'end';
  var want = full ? it.ans : ending(it), ok = nrm(txt) === nrm(want), cl = it.c;
  FG.res = FG.res || []; FG.res[FG.i] = ok && !FG.miss;
  FG.per[cl] = FG.per[cl] || [0, 0]; FG.per[cl][1]++;
  var due = st().due;
  if (ok && !FG.miss) { FG.ok++; FG.per[cl][0]++; FG.combo++; FG.bestc = Math.max(FG.bestc, FG.combo); FG.score += 10 + Math.min(FG.combo, 10) * 2 - (FG.hint ? 6 : 0) - FG.clues * 0; delete due[it.id]; }
  else { FG.combo = 0; due[it.id] = today() + (due[it.id] ? 2 : 1); FG.wrong.push(plain(it.s.replace(/\[\[|\]\]/g, '')) + ' ← ' + plain(it.ans) + (ok ? '' : ' (كتب: ' + (it.stem ? plain(it.stem) : '') + txt + ')')); }
  A.save();
  var pane = document.getElementById('fgt'); if (pane) pane.classList.add('done');
  var card = document.querySelector('.fg-card .fg-sent');
  if (card) card.outerHTML = sentHtml(it, ok ? 'done' : 'bad');
  var w = document.querySelector('.fg-gold');
  if (ok) { hiss(); sparks(w, 46, .9); A.chime([880, 1318.5]); if (A.bird && A.bird.here && A.bird.here() && w) { var r = w.getBoundingClientRect(); A.bird.to(r.left + r.width / 2, r.top - 18, function () { A.bird.st('joy'); setTimeout(function () { A.bird.st(null); A.bird.home(); }, 900); }); } }
  else { clank(true); A.buzz([40]); if (w) w.classList.add('crack'); }
  var url = auUrl(it, FG.demo); if (url) { try { if (AU) AU.pause(); AU = new Audio(url); setTimeout(function () { AU.play().catch(function () {}); }, ok ? 450 : 200); } catch (e) {} }
  var fb = document.createElement('div'); fb.className = 'fg-fb ' + (ok ? 'ok' : 'no');
  fb.innerHTML = '<b class="ar">' + (ok ? (FG.miss ? A.G('صح! بس المرة الجاية من أول ضربة', 'صح! بس المرة الجاية من أول ضربة') : ['برافو!', 'اتلحمت!', 'حدّاد شاطر!', 'دهب!'][FG.ok % 4]) : A.G('اتشرخت… الصح:', 'اتشرخت… الصح:')) + '</b>' +
    (ok ? '' : '<div class="fg-right" dir="ltr">' + ru(it.ans) + '</div>') +
    '<p class="ar fg-why"><span class="ar">ليه؟</span> ' + A.mix(it.why) + '</p>' +
    (url ? '<button class="btn ghost sm" data-fgact="hear">' + A.ico('play') + 'اسمع الجملة</button>' : '') +
    '<button class="btn" data-fgact="next">' + (FG.i + 1 < FG.items.length ? A.G('اللي بعدها', 'اللي بعدها') : 'النتيجة') + '</button>';
  (pane || document.getElementById('fgb')).appendChild(fb);
  fb.scrollIntoView({ block: 'nearest', behavior: A.RM ? 'auto' : 'smooth' });
  progress();
}
function next() { FG.i++; if (FG.i < FG.items.length) { show(); window.scrollTo(0, 0); } else end(); }
function end() {
  var n = FG.items.length, pct = Math.round(FG.ok * 100 / n), s = st(), M = MODES[FG.mode], pass = pct >= 70;
  if (A.touchStreak) A.touchStreak();
  s.best = Math.max(s.best || 0, FG.score);
  if (FG.mode === 'daily') s.day = today();
  var tk = FG.lv + '-' + FG.k;
  if (FG.mode === 't') s.tr[tk] = Math.max(s.tr[tk] || 0, pct);
  if (FG.mode === 'boss') s.boss[FG.lv] = Math.max(s.boss[FG.lv] || 0, pct);
  A.save();
  var per = Object.keys(FG.per).map(function (c) { var p = FG.per[c]; return '<span class="fg-pc" style="--lc:' + LINE[c] + '">' + ru(CN[c][0]) + '<b class="ru">' + p[0] + '/' + p[1] + '</b></span>'; }).join('');
  document.getElementById('fgb').innerHTML = '<div class="fg-end"><div class="fg-ring" style="--p:' + pct + '"><b class="ru">' + pct + '%</b></div>' +
    '<h2 class="ar">' + (pct >= 90 ? 'حدّاد أسطورة!' : pass ? 'شغل نضيف!' : A.G('محتاج تسخين كمان', 'محتاجة تسخين كمان')) + '</h2>' +
    '<p class="ar">' + A.ad(FG.ok) + ' من ' + A.ad(n) + ' صح من أول ضربة · أعلى كومبو ' + A.ad(FG.bestc) + '</p><div class="fg-per">' + per + '</div>' +
    (FG.wrong.length ? '<p class="ar fg-back">' + A.ad(FG.wrong.length) + ' جملة هترجعلك بكرة عشان تثبت.</p>' : '') +
    ((FG.mode === 't' || FG.mode === 'boss') ? '<p class="ar fg-pass">' + (pass ? (FG.mode === 'boss' ? 'المستوى اتقفل بالدهب!' : 'المحطة نورت على الخريطة.') : 'محتاج ٧٠٪ عشان المحطة تنور. جرّب تاني.') + '</p>' : '') +
    (FG.demo ? '<p class="ar fg-back">دي نسخة تجربة. بالكود الحدّادة بتاخد جمل كل الدروس اللي فتحتها.</p>' : '') +
    '<div class="row2"><button class="btn" data-fgact="again">' + A.G('العب تاني', 'العبي تاني') + '</button><a class="btn ghost" href="' + (FG.mode === 't' || FG.mode === 'boss' ? '#cases' : '#games') + '">رجوع</a></div></div>';
  A.chime(pass ? [659.3, 880, 1174.7] : [523.3, 659.3]);
  if (pass && (FG.mode === 'boss' || pct >= 90) && A.celebrate) setTimeout(function () { A.celebrate('<h3 class="d-ar">' + (FG.mode === 'boss' ? 'زعيم المستوى اتغلب!' : 'حدّاد أسطورة!') + '</h3><span class="ru msub">' + esc(M.ru) + ' · ' + pct + '%</span>'); }, 500);
  send(pct, n);
}
function send(pct, n) {
  var s = S(); if (!s.token || !A.API || FG.demo) return;
  var key = 'f-' + FG.mode + (FG.mode === 't' ? '-' + FG.lv + '-' + FG.k : FG.mode === 'boss' ? '-' + FG.lv : '');
  fetch(A.API + '/api/quiz?t=' + encodeURIComponent(s.token), { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: key, pct: pct, score: FG.ok, total: n, cur: [FG.ok, n], rev: [0, 0], mistakes: FG.wrong.slice(0, 40) }) }).catch(function () {});
}

/* ---------- clicks + keys ---------- */
document.addEventListener('click', function (e) {
  if (!FG || !document.querySelector('.fg')) return;
  var t = e.target.closest('[data-fga],[data-fgact],[data-fgk],[data-fgopt]'); if (!t) return;
  ac();
  if (t.dataset.fga) { pickCase(t.dataset.fga, t); return; }
  if (t.dataset.fgk !== undefined) { key(t.dataset.fgk); return; }
  if (t.dataset.fgopt !== undefined) { answer(t.dataset.fgopt, true); return; }
  var a = t.dataset.fgact;
  if (a === 'clue') revealClue();
  else if (a === 'hint') hint();
  else if (a === 'same') answer('', false);
  else if (a === 'hear') { var u = auUrl(FG.items[FG.i], FG.demo); if (u) { if (AU) AU.pause(); AU = new Audio(u); AU.play().catch(function () {}); } }
  else if (a === 'next') next();
  else if (a === 'again') start(location.hash.replace(/^#forge\/?/, ''));
});
document.addEventListener('keydown', function (e) {
  if (!FG || FG.phase !== 'type' || !document.querySelector('.fg') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace') { key('bs'); e.preventDefault(); } else if (e.key === 'Enter') { key('ok'); e.preventDefault(); }
  else if (/^[а-яёА-ЯЁ ]$/.test(e.key)) { key(e.key.toLowerCase()); e.preventDefault(); }
});
window.addEventListener('hashchange', function () { if (!/^#forge/.test(location.hash)) { FG = null; if (AU) AU.pause(); } });

/* ---------- for the map and the home screen ---------- */
function trState(lv, k) { var s = st(); return s.tr[lv + '-' + k] || 0; }
window.NFORGE = {
  init: function (bridge) { A = bridge; },
  view: function (arg) { start(arg); },
  LINE: LINE, CN: CN,
  tr: trState,
  boss: function (lv) { return st().boss[lv] || 0; },
  dailyDone: function () { return st().day === today(); },
  dueCount: function () { var d = st().due, t = today(); return Object.keys(d).filter(function (k) { return d[k] <= t; }).length; }
};
})();
