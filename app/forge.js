/* Two workshops, one engine (2026-12-01):
   «Ку́зница падеже́й · أنهي حالة؟» (cases) — the word lies as a red-hot ingot with its dictionary form; six anvils, one per case;
     a wrong anvil rings dull, the ingot cools and the next clue lights (question word → trigger → case); right anvil → three blows,
     the stem waits in gold, the student types the ending; right → welded in gold sparks; wrong → cracked, with «ليه؟».
   «Гжель · ورشة القواعد» (grammar; teacher: "go for it, perfect, clean and cinematic"; chose the Gzhel kiln) — the word is soft white
     clay; the decision of that sentence (tense, aspect, one-way / round trip, prefix, short / long, свой / его́, год / лет, the linking
     word…) is a set of painted Gzhel plates; a wrong plate cracks and goes grey; the right one glows cobalt, the clay is pressed onto it,
     then (typed items) the stem waits in cobalt and the student types the rest; right → fired in the kiln: the word turns to glazed
     porcelain and a cobalt flower blooms round it; wrong → the glaze crazes, with «ليه؟».
   Both: the lesson's own voice reads the sentence, missed sentences come back the next day (S.forge.due), daily 5 mixes both workshops.
   Data: /c/cases/forge.json · /c/grammar/kiln.json (?t=…, only the lessons this code opens) · free tasters data/cases/forge_free.json,
   data/grammar/kiln_free.json. Banks: tools/forge_bank.py, grammar/kiln/build_kiln.py.
   Routes: #forge/game|demo|t/<lv>/<k>|boss/<lv>|daily · #kiln/game|demo|t/<lv>/<k>|boss/<lv>.
   Rules kept: Arabic and Cyrillic never share an element (A.mix isolates «Russian» inside Arabic); no English. */
(function () {
'use strict';
var A = null, BANKS = {}, BANKP = {}, FG = null, AU = null, AC = null;
var CASES = ['im', 'vin', 'pr', 'rod', 'dat', 'tv'];
var SER = ['gl', 'dv', 'nar', 'pril', 'mest', 'chis', 'sint', 'slov'];
var CN = { im: ['Им', T('الأولى'), 'Имени́тельный'], rod: ['Род', T('التانية'), 'Роди́тельный'], dat: ['Дат', T('التالتة'), 'Да́тельный'], vin: ['Вин', T('الرابعة'), 'Вини́тельный'],
  tv: ['Тв', T('الخامسة'), 'Твори́тельный'], pr: ['Пр', T('السادسة'), 'Предло́жный'] };
var SN = { gl: T('الفعل'), dv: T('الحركة'), nar: T('الظرف'), pril: T('الصفة'), mest: T('الضماير'), chis: T('الأرقام'), sint: T('الربط'), slov: T('بناء الكلمة') };
var LINE = { im: '#D6342B', vin: '#1F7FC4', pr: '#2E9A4E', rod: '#E07B1F', dat: '#8E3FA8', tv: '#8A5A33', buk: '#8D96A6' };   // Moscow metro colours
var LV = ['a1', 'a2', 'b1', 'b2'];
var KROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];
var SRC = { forge: { url: '/c/cases/forge.json', free: 'data/cases/forge_free.json', course: 'cases', freeL: ['buk00', 'im00'] },
            kiln: { url: '/c/grammar/kiln.json', free: 'data/grammar/kiln_free.json', course: 'grammar', freeL: ['gl00', 'nar00'] } };
function S() { return A.S(); }
function esc(s) { return A.esc(s); }
function view() { return document.getElementById('view'); }
function plain(t) { return String(t || '').replace(/́/g, ''); }
function nrm(t) { return plain(t).toLowerCase().replace(/ё/g, 'е').replace(/[^а-я ]/g, '').replace(/\s+/g, ' ').trim(); }
function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
function st() { var s = S(); return s.forge || (s.forge = { due: {}, tr: {}, boss: {}, best: 0 }); }
function rnd(a) { for (var k = a.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
function ru(t, cls) { return '<span class="ru' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>'; }
function trKey(kind, lv, k) { return (kind === 'kiln' ? 'g:' : '') + lv + '-' + k; }

/* ---------- data ---------- */
function loadBank(kind, demo) {
  var s = S(), C = SRC[kind];
  if (demo || !s.token) return fetch(C.free, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { j.demo = true; return norm(j, kind); });
  if (BANKS[kind]) return Promise.resolve(BANKS[kind]);
  if (!BANKP[kind]) BANKP[kind] = fetch(A.API + C.url + '?t=' + encodeURIComponent(s.token), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 'net'; return r.json(); })
    .then(function (j) { BANKS[kind] = norm(j, kind); return BANKS[kind]; }).catch(function (e) { BANKP[kind] = null; throw e; });
  return BANKP[kind];
}
function norm(j, kind) { (j.items || []).forEach(function (i) { i.k = kind; i.demo = !!j.demo; }); return j; }
function auUrl(it) {
  if (!it.au) return '';
  var C = SRC[it.k], free = it.demo || C.freeL.indexOf(it.l) >= 0;
  return free ? 'audio/' + C.course + '/' + it.l + '/' + it.au + '.mp3' : A.API + '/c/' + C.course + '/audio/' + it.l + '/' + it.au + '.mp3?t=' + encodeURIComponent(S().token || '');
}
/* which sentences: series / cases of the mode, levels up to the mode's, balanced, the due ones first */
function pick(items, groups, maxLv, n, preferLv) {
  var mi = LV.indexOf(maxLv), due = st().due, t = today();
  var pool = items.filter(function (i) { return groups.indexOf(i.c) >= 0 && LV.indexOf(i.lv) <= mi; });
  var dueI = rnd(pool.filter(function (i) { return due[i.id] && due[i.id] <= t; })).slice(0, Math.ceil(n / 2));
  var by = {}; groups.forEach(function (c) { by[c] = rnd(pool.filter(function (i) { return i.c === c && dueI.indexOf(i) < 0; })).sort(function (a, b) { return (b.lv === preferLv) - (a.lv === preferLv); }); });
  var out = dueI.slice(), k = 0;
  while (out.length < n && groups.some(function (c) { return by[c].length; })) { var c = groups[k++ % groups.length]; if (by[c].length) out.push(by[c].shift()); }
  return rnd(out);
}

/* ---------- sound (Web Audio, no files) ---------- */
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
function noise(c, t, dur, gain, hp) {
  var b = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
  for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = hp || 2600; g.gain.value = gain; s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
}
function tone(c, t, freqs, gain, dur, type) {
  var g = c.createGain(); g.connect(c.destination); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  freqs.forEach(function (f, i) { var o = c.createOscillator(); o.type = type || (i ? 'sine' : 'triangle'); o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + dur + .05); });
}
function clank(dull) { var c = ac(); if (!c) return; var t = c.currentTime; tone(c, t, dull ? [190, 310] : [1320, 2210, 3170], dull ? .16 : .22, dull ? .18 : .55); noise(c, t, .04, dull ? .12 : .2, 800); }
function hiss() { var c = ac(); if (c) noise(c, c.currentTime, .9, .13, 2600); }
function porcelain(ok) {   // a glaze bell: high, clean partials; a crack: dry crackle
  var c = ac(); if (!c) return; var t = c.currentTime;
  if (ok) { tone(c, t, [2093, 3136, 4186], .09, 1.4, 'sine'); tone(c, t + .09, [2637, 3951], .05, 1.1, 'sine'); }
  else { for (var k = 0; k < 6; k++) noise(c, t + k * .035, .02, .16, 3800); }
}
function kilnWhoosh() { var c = ac(); if (!c) return; var t = c.currentTime; noise(c, t, .7, .07, 400); tone(c, t, [110, 165], .04, .7, 'sine'); }
function sparks(el, n, up) { if (!el || !A.embers) return; var r = el.getBoundingClientRect(); A.embers(r.left + r.width / 2, r.top + r.height / 2, n || 26, 3.6, up || .7); }
function cobaltDust(el, n) {   // fine cobalt / white flakes for the kiln (canvas, runs only while flakes live)
  if (!el || A.RM) return; var r = el.getBoundingClientRect(), cv = document.createElement('canvas'), W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1);
  cv.className = 'kl-dust'; cv.width = W * d; cv.height = H * d; document.body.appendChild(cv); var cx = cv.getContext('2d'); cx.setTransform(d, 0, 0, d, 0, 0);
  var P = [], rx = r.width / 2 + 10, ry = r.height / 2 + 8; for (var i = 0; i < (n || 34); i++) { var a = Math.random() * 6.283, v = 1.2 + Math.random() * 2.6;   // born on the word's edge, flying outward: the word stays readable
    P.push({ x: r.left + r.width / 2 + Math.cos(a) * rx, y: r.top + r.height / 2 + Math.sin(a) * ry, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .8, l: 1, s: 1.2 + Math.random() * 2, c: Math.random() < .55 ? '#1E4FB8' : '#F4F7FF' }); }
  (function f() { cx.clearRect(0, 0, W, H); P = P.filter(function (p) { return p.l > 0; });
    P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .05; p.vx *= .98; p.l -= .022; cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.283); cx.fill(); });
    if (P.length) requestAnimationFrame(f); else cv.remove(); })();
}

/* ---------- modes ---------- */
var MODES = {
  game: { forge: [T('أنهي حالة؟'), 'Ку́зница падеже́й'], kiln: [T('ورشة القواعد'), 'Гжель · мастерска́я'], n: 10 },
  demo: { forge: [T('جرّب الحدّادة'), 'Ку́зница падеже́й'], kiln: [T('جرّب ورشة القواعد'), 'Гжель · мастерска́я'], n: 5 },
  t: { forge: [T('محطة تحويل: أنهي حالة؟'), 'Переса́дка'], kiln: [T('محطة تحويل: ورشة القواعد'), 'Переса́дка'], n: 10 },
  boss: { forge: [T('زعيم المستوى'), 'Босс у́ровня'], kiln: [T('زعيم القواعد'), 'Босс у́ровня'], n: 15 },
  daily: { forge: [T('خمسة النهارده'), 'Пять в день'], n: 5 }
};
function start(kind, arg) {
  var p = String(arg || 'game').split('/'), mode = MODES[p[0]] ? p[0] : 'game', lv = p[1] || A.levelNow(), k = +p[2] || 0;
  if (LV.indexOf(lv) < 0) lv = 'a1';
  if (mode === 'daily') kind = 'forge';
  view().innerHTML = '<div class="page pad fg ' + (kind === 'kiln' ? 'kl' : '') + '"><p class="ar" style="color:var(--dim)">' + (kind === 'kiln' ? T('الفرن بيسخن للخزف…') : T('الفرن بيسخن…')) + '</p></div>';
  var jobs = mode === 'daily' ? [loadBank('forge').catch(function () { return { items: [] }; }), loadBank('kiln').catch(function () { return { items: [] }; })] : [loadBank(kind, mode === 'demo')];
  Promise.all(jobs).then(function (banks) {
    var n = MODES[mode].n, items, maxLv = mode === 'game' || mode === 'daily' || mode === 'demo' ? A.levelNow() : lv;
    if (mode === 'daily') {   // 3 cases + 2 grammar (whatever this code opens), the due ones first
      var a = pick(banks[0].items || [], CASES, maxLv, 3, maxLv), b = pick(banks[1].items || [], SER, maxLv, 2, maxLv);
      items = rnd(a.concat(b)); if (items.length < 5) items = items.concat(pick((banks[0].items || []).concat(banks[1].items || []), CASES.concat(SER), maxLv, 5 - items.length, maxLv)).slice(0, 5);
    } else {
      var groups = kind === 'kiln' ? SER : CASES;
      if (mode === 't') groups = groups.slice(0, Math.max(2, k));
      items = pick(banks[0].items || [], groups, maxLv, n, lv);
    }
    if (items.length < 3) { view().innerHTML = '<div class="page pad fg"><p class="ar">' + A.G(T('افتح'), T('افتحي')) + T(' دروس ') + (kind === 'kiln' ? T('القواعد') : T('الحالات')) + T(' الأول، وبعدين الورشة هتلاقي جمل.</p><a class="btn" href="#') + SRC[kind].course + T('">رجوع</a></div>'); return; }
    FG = { kind: kind, mode: mode, lv: lv, k: k, demo: !!banks[0].demo, items: items, i: 0, combo: 0, bestc: 0, score: 0, ok: 0, per: {}, wrong: [], res: [] };
    shell(); show();
  }).catch(function () { view().innerHTML = T('<div class="page pad fg"><p class="ar">الورشة محتاجة نت. جرّب تاني.</p><a class="btn" href="#') + SRC[kind].course + T('">رجوع</a></div>'); });
}
function backHref() { return FG.mode === 't' || FG.mode === 'boss' ? '#' + SRC[FG.kind].course : FG.mode === 'daily' ? '#home' : '#games'; }
function shell() {
  var M = MODES[FG.mode][FG.kind] || MODES[FG.mode].forge;
  view().innerHTML = '<div class="page fg" id="fgroot"><div class="fg-smoke" aria-hidden="true"></div><div class="kl-sky" aria-hidden="true"></div><div class="pad fg-top"><a class="back" href="' + backHref() + T('" aria-label="رجوع">') + A.ico('back') + '</a>' +
    '<div class="fg-ttl"><b class="ar">' + esc(M[0]) + '</b>' + ru(M[1], 'fg-tru') + '</div><span class="fg-combo" id="fgc" aria-live="polite"></span></div>' +
    '<div class="kl-oven" id="kloven" aria-hidden="true"><svg viewBox="0 0 320 150"><defs><radialGradient id="klf" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#FFE2A8"/><stop offset=".45" stop-color="#FF9A4A"/><stop offset="1" stop-color="#B8401A" stop-opacity="0"/></radialGradient></defs>' +
      '<path class="body" d="M20 150V86C20 38 84 8 160 8s140 30 140 78v64z"/><path class="tile" d="M34 150V88c0-40 56-66 126-66s126 26 126 66v62"/><path class="mouth" d="M108 150v-38c0-26 24-44 52-44s52 18 52 44v38z"/><ellipse class="fire" cx="160" cy="136" rx="46" ry="26" fill="url(#klf)"/>' +
      '<g class="orn"><path d="M70 70c-8 8-8 16 0 22 8-6 8-14 0-22zM250 70c-8 8-8 16 0 22 8-6 8-14 0-22zM160 26c-7 7-7 14 0 19 7-5 7-12 0-19z"/><circle cx="110" cy="46" r="4"/><circle cx="210" cy="46" r="4"/></g></svg></div>' +
    '<div class="fg-prog pad" aria-hidden="true">' + FG.items.map(function () { return '<i></i>'; }).join('') + '</div><div id="fgb" class="pad"></div></div>';
}
function kilnFlare(ok) { var o = document.getElementById('kloven'); if (!o || !FG || FG.items[FG.i].k !== 'kiln') return; o.classList.remove('flare', 'dim'); void o.offsetWidth; o.classList.add(ok ? 'flare' : 'dim'); }
function skin(it) { var r = document.getElementById('fgroot'); if (r) { r.classList.toggle('kl', it.k === 'kiln'); } }
function progress() {
  document.querySelectorAll('.fg-prog i').forEach(function (x, j) { x.className = j < FG.i ? (FG.res[j] ? 'ok' : 'no') : j === FG.i ? 'cur' : ''; });
  var c = document.getElementById('fgc'); if (c) c.innerHTML = FG.combo > 1 ? T('<span class="ar">كومبو</span> <b>') + A.ad(FG.combo) + '</b>' : '';
}

/* ---------- one sentence ---------- */
function sentHtml(it, state) {
  var s = it.s, a = s.indexOf('[['), b = s.indexOf(']]'), pre = s.slice(0, a), post = s.slice(b + 2), w;
  if (state === 'done' || state === 'bad') w = it.k === 'kiln'
    ? '<span class="kl-glaze' + (state === 'bad' ? ' craze' : '') + '" id="fgw"><svg class="kl-bloom" viewBox="0 0 140 70" preserveAspectRatio="none" aria-hidden="true"><path d="M14 35c-6-7-12-7-12 0 0 7 6 7 12 0zM14 35c-7-6-7-12 0-14 7 2 7 8 0 14zM14 35c-7 6-7 12 0 14 7-2 7-8 0-14zM126 35c6-7 12-7 12 0 0 7-6 7-12 0zM126 35c7-6 7-12 0-14-7 2-7 8 0 14zM126 35c7 6 7 12 0 14-7-2-7-8 0-14zM52 7c6-5 12-5 18 0M70 7c6-5 12-5 18 0M52 63c6 5 12 5 18 0M70 63c6 5 12 5 18 0"/></svg><span class="ru">' + esc(it.ans) + '</span></span>'
    : '<span class="fg-gold' + (state === 'bad' ? ' fg-fix' : '') + '" id="fgw">' + esc(it.ans) + '</span>';
  else if (it.k === 'kiln') w = '<span class="kl-clay" id="fgi">' + (it.lem ? '<span class="ru">' + esc(it.lem) + '</span>' : T('<span class="ar kl-gap">؟</span>')) + '</span>';
  else w = '<span class="fg-ingot" id="fgi"><span class="ru">' + esc(it.lem) + '</span>' + (it.pl ? T('<small class="ar">جمع</small>') : '') + '</span>';
  return '<div class="fg-sent" dir="ltr"><span class="ru">' + esc(pre) + '</span>' + w + '<span class="ru">' + esc(post) + '</span></div>';
}
function clueHtml(it) {
  var c = [ru(it.q, 'fg-cq'), it.trig ? ru(it.trig, 'fg-ct') : '<span class="ar fg-ct">' + (it.c === 'im' ? T('الفاعل') : T('المعنى')) + '</span>', '<span class="ar fg-cc">' + esc(CN[it.c][1]) + '</span>'];
  var lab = [T('السؤال'), T('اللي بيحدد'), T('الحالة')];
  return '<div class="fg-clues">' + c.map(function (h, j) { return '<div class="fg-clue' + (j < FG.clues ? ' on' : '') + '"><small class="ar">' + lab[j] + '</small>' + (j < FG.clues ? h : T('<span class="fg-q">؟</span>')) + '</div>'; }).join('') + '</div>';
}
function anvils() {
  return '<div class="fg-anv">' + CASES.map(function (c) {
    return '<button class="fg-a" data-fga="' + c + '" style="--lc:' + LINE[c] + '"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M8 14h86c10 0 18-6 22-10v10c-4 10-14 16-26 16H82v10c0 6 6 10 12 12v6H26v-6c6-2 12-6 12-12V30H30C18 30 8 22 8 14z"/></svg>' +
      ru(CN[c][0], 'fg-an') + '<span class="ar fg-ao">' + esc(CN[c][1]) + '</span></button>';
  }).join('') + '</div>';
}
var GZ = '<svg class="kl-paint" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="rim"/><circle cx="50" cy="50" r="39" class="rim2"/>' +
  '<path class="fl" d="M50 22c-7 9-7 17 0 23 7-6 7-14 0-23zM50 78c-7-9-7-17 0-23 7 6 7 14 0 23zM22 50c9-7 17-7 23 0-6 7-14 7-23 0zM78 50c-9-7-17-7-23 0 6 7 14 7 23 0z"/>' +
  '<path class="lv" d="M30 30c6 0 10 4 10 10-6 0-10-4-10-10zM70 30c-6 0-10 4-10 10 6 0 10-4 10-10zM30 70c6 0 10-4 10-10-6 0-10 4-10 10zM70 70c-6 0-10-4-10-10 6 0 10 4 10 10z"/></svg>';
function plates(it) {
  return '<div class="kl-plates n' + it.plates.length + '">' + it.plates.map(function (p, j) {
    return '<button class="kl-plate" data-klp="' + j + '" style="--d:' + j * 70 + 'ms">' + GZ + '<span class="kl-pt">' + ru(p[0], 'kl-pru' + (plain(p[0]).length > 14 ? ' xl' : plain(p[0]).length > 8 ? ' lg' : '')) + '<span class="ar kl-par">' + A.mix(p[1]) + '</span></span></button>';
  }).join('') + '</div>';
}
function show() {
  var it = FG.items[FG.i]; FG.phase = 'pick'; FG.clues = 0; FG.typed = ''; FG.miss = 0; FG.hint = false; FG.seen = false;
  skin(it); progress();
  var kiln = it.k === 'kiln';
  var tag = FG.mode === 'daily' ? '<span class="kl-tag ar">' + (kiln ? T('ورشة القواعد · ') + esc(SN[it.c] || '') : T('الحدّادة · أنهي حالة؟')) + '</span>' : (kiln ? '<span class="kl-tag ar">' + esc(SN[it.c] || '') + '</span>' : '');
  document.getElementById('fgb').innerHTML = tag + '<div class="fg-card' + (kiln ? ' kl-card' : '') + '">' + (it.ctx ? '<div class="fg-ctx">' + ru(it.ctx) + '</div>' : '') + sentHtml(it, 'hot') +
    (it.ar && (!kiln) ? '<p class="ar fg-ar">' + A.mix(it.ar) + '</p>' : kiln ? '<p class="ar fg-ar kl-ar" id="klar" hidden>' + A.mix(it.ar) + '</p>' : '') + '</div>' +
    (kiln ? '' : clueHtml(it)) +
    '<p class="ar fg-ask">' + (kiln ? (it.lem ? A.G(T('الكلمة دي محتاجة قرار: اختار الطبق الصح.'), T('الكلمة دي محتاجة قرار: اختاري الطبق الصح.')) : A.G(T('أنهي كلمة تكمّل الجملة؟ اختار الطبق.'), T('أنهي كلمة تكمّل الجملة؟ اختاري الطبق.')))
      : A.G(T('الكلمة السخنة دي في أنهي حالة؟ حطها على السندان الصح.'), T('الكلمة السخنة دي في أنهي حالة؟ حطيها على السندان الصح.'))) + '</p>' +
    (kiln ? plates(it) : anvils()) +
    '<button class="btn ghost sm fg-hint" data-fgact="clue">' + A.ico('spark') + (kiln ? T('لمحة: المعنى') : T('اضرب: لمحة')) + '</button>';
}
function revealClue() {
  var it = FG.items[FG.i];
  if (it.k === 'kiln') { var a = document.getElementById('klar'); if (a && a.hidden) { a.hidden = false; a.classList.add('hit'); FG.seen = true; porcelain(true); } var h = document.querySelector('.fg-hint'); if (h) h.remove(); return; }
  if (FG.clues >= 3) return; FG.clues++;
  var box = document.querySelector('.fg-clues'); if (box) box.outerHTML = clueHtml(it);
  var el = document.querySelectorAll('.fg-clue')[FG.clues - 1]; if (el) { el.classList.add('hit'); sparks(el, 10, .4); }
  clank(false);
}
function miss(btn) {
  var it = FG.items[FG.i]; FG.miss++; FG.combo = 0; A.buzz([20]);
  if (it.k === 'kiln') { btn.classList.add('crack'); btn.disabled = true; porcelain(false); var a = document.getElementById('klar'); if (a && a.hidden) { a.hidden = false; a.classList.add('hit'); } }
  else { btn.classList.add('dull'); setTimeout(function () { btn.classList.remove('dull'); }, 500); clank(true); var ing = document.getElementById('fgi'); if (ing) ing.classList.add('cool' + Math.min(2, FG.miss)); if (FG.clues < 3) setTimeout(revealClue, 260); }
  progress();
}
function flyTo(btn, done) {   // the ingot / clay leaves the sentence for the anvil / plate
  var ing = document.getElementById('fgi'); if (!ing || A.RM) { done(); return; }
  var r0 = ing.getBoundingClientRect(), r1 = btn.getBoundingClientRect(), fly = ing.cloneNode(true); fly.removeAttribute('id'); fly.className += ' fg-fly'; document.body.appendChild(fly);
  fly.style.left = r0.left + 'px'; fly.style.top = r0.top + 'px'; fly.style.width = r0.width + 'px';
  var dx = r1.left + r1.width / 2 - (r0.left + r0.width / 2), dy = r1.top + r1.height * (FG.items[FG.i].k === 'kiln' ? .5 : .28) - (r0.top + r0.height / 2);
  var an = fly.animate([{ transform: 'none' }, { transform: 'translate(' + dx * .55 + 'px,' + (dy * .55 - 60) + 'px) rotate(-8deg) scale(1.05)', offset: .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.78)' }],
    { duration: 620, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  an.onfinish = function () { done(fly); };
}
function pickCase(c, btn) {
  if (FG.phase !== 'pick') return;
  var it = FG.items[FG.i]; if (c !== it.c) { miss(btn); return; }
  FG.phase = 'forge'; btn.classList.add('hot');
  flyTo(btn, function (fly) {
    var k = 0; (function blow() {
      if (!FG || FG.phase !== 'forge') { if (fly) fly.remove(); return; }
      btn.classList.remove('blow'); void btn.offsetWidth; btn.classList.add('blow'); clank(false); sparks(btn, 14 + k * 6, .5);
      if (++k < 3) setTimeout(blow, A.RM ? 1 : 260); else setTimeout(function () { if (fly) fly.remove(); typePanel(); }, A.RM ? 1 : 300);
    })();
  });
}
function pickPlate(j, btn) {
  if (FG.phase !== 'pick') return;
  var it = FG.items[FG.i]; if (j !== it.ok) { miss(btn); return; }
  FG.phase = 'forge'; btn.classList.add('glow'); kilnWhoosh();
  document.querySelectorAll('.kl-plate').forEach(function (b) { if (b !== btn) b.classList.add('fade'); });
  flyTo(btn, function (fly) {
    btn.classList.add('press'); cobaltDust(btn, 18);
    setTimeout(function () { if (fly) fly.remove(); if (it.typ) typePanel(); else { FG.phase = 'type'; answer(it.ans, true); } }, A.RM ? 1 : 380);
  });
}
function ending(it) { return it.stem ? it.ans.slice(it.stem.length) : it.ans; }
function typePanel() {
  var it = FG.items[FG.i]; FG.phase = 'type';
  if (it.k !== 'kiln') { FG.clues = 3; var box = document.querySelector('.fg-clues'); if (box) box.outerHTML = clueHtml(it); }
  var same = it.stem && !ending(it);
  var pane = document.createElement('div'); pane.className = 'fg-type' + (it.k === 'kiln' ? ' kl-type' : ''); pane.id = 'fgt';
  pane.innerHTML = '<p class="ar fg-tq">' + (it.stem ? A.G(T('اكتب آخر الكلمة'), T('اكتبي آخر الكلمة')) + (same ? T(' (أو سيبها زي ما هي)') : '') : A.G(T('اكتب الكلمة كلها'), T('اكتبي الكلمة كلها'))) + '</p>' +
    '<div class="fg-word" dir="ltr">' + (it.stem ? '<span class="ru fg-stem">' + esc(it.stem) + '</span>' : '') + '<span class="ru fg-typed" id="fgty"><span class="cur"></span></span></div>' +
    '<div class="fg-opts" id="fgo"></div>' + kbd() +
    '<div class="row2 fg-tb">' + (same ? T('<button class="btn ghost sm" data-fgact="same">زي ما هي</button>') : '') + ((it.alts || []).length ? T('<button class="btn ghost sm" data-fgact="hint">مساعدة: ٣ اختيارات</button>') : '') + '</div>';
  document.getElementById('fgb').appendChild(pane);
  var g = document.querySelector('.fg-anv,.kl-plates'); if (g) g.classList.add('away');
  var h = document.querySelector('.fg-hint'); if (h) h.remove(); var q = document.querySelector('.fg-ask'); if (q) q.remove();
  pane.scrollIntoView({ block: 'nearest', behavior: A.RM ? 'auto' : 'smooth' });
}
function kbd() {
  return '<div class="kbd ru fg-kbd">' + KROWS.map(function (r, i) { return '<div class="kr">' + r.split('').map(function (c) { return '<button data-fgk="' + c + '">' + c + '</button>'; }).join('') +
    (i === 2 ? T('<button data-fgk="bs" class="wide" aria-label="امسح">⌫</button>') : '') + '</div>'; }).join('') +
    T('<div class="kr"><button data-fgk=" " class="space" aria-label="مسافة">␣</button><button data-fgk="ok" class="go">') + A.ico('check') + '</button></div></div>';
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
  var want = full ? it.ans : ending(it), ok = nrm(txt) === nrm(want), cl = it.c, first = ok && !FG.miss;
  FG.res[FG.i] = first; FG.per[cl] = FG.per[cl] || [0, 0]; FG.per[cl][1]++;
  var due = st().due;
  if (first) { FG.ok++; FG.per[cl][0]++; FG.combo++; FG.bestc = Math.max(FG.bestc, FG.combo); FG.score += 10 + Math.min(FG.combo, 10) * 2 - (FG.hint ? 6 : 0); delete due[it.id]; }
  else { FG.combo = 0; due[it.id] = today() + (due[it.id] ? 2 : 1); FG.wrong.push(plain(it.s.replace(/\[\[|\]\]/g, '')) + ' ← ' + plain(it.ans) + (ok ? '' : txt ? T(' (كتب: ') + (full ? '' : plain(it.stem || '')) + txt + ')' : '')); }
  A.save();
  var pane = document.getElementById('fgt'); if (pane) pane.classList.add('done');
  var g = document.querySelector('.fg-anv,.kl-plates'); if (g) g.classList.add('away');
  ['.fg-hint', '.fg-ask'].forEach(function (q) { var e = document.querySelector(q); if (e) e.remove(); });
  var kar = document.getElementById('klar'); if (kar) kar.hidden = false;
  kilnFlare(ok);
  var card = document.querySelector('.fg-card .fg-sent'); if (card) card.outerHTML = sentHtml(it, ok ? 'done' : 'bad');
  var w = document.getElementById('fgw'), kiln = it.k === 'kiln';
  if (ok) {
    if (kiln) { porcelain(true); cobaltDust(w, 40); } else { hiss(); sparks(w, 46, .9); }
    A.chime(kiln ? [1046.5, 1568] : [880, 1318.5]);
    if (A.bird && A.bird.here && A.bird.here() && w) { var r = w.getBoundingClientRect(); A.bird.to(r.left + r.width / 2, r.top - 18, function () { A.bird.st('joy'); setTimeout(function () { A.bird.st(null); A.bird.home(); }, 900); }); }
  } else { if (kiln) porcelain(false); else clank(true); A.buzz([40]); if (w) w.classList.add('crack'); }
  var url = auUrl(it); if (url) { try { if (AU) AU.pause(); AU = new Audio(url); setTimeout(function () { AU.play().catch(function () {}); }, ok ? 450 : 200); } catch (e) {} }
  var fb = document.createElement('div'); fb.className = 'fg-fb ' + (ok ? 'ok' : 'no') + (kiln ? ' kl-fb' : '');
  var cheer = kiln ? [T('اتشوى خزف!'), T('جيجيل أصلي!'), T('برافو!'), T('تحفة!')] : [T('برافو!'), T('اتلحمت!'), T('حدّاد شاطر!'), T('دهب!')];
  fb.innerHTML = '<b class="ar">' + (ok ? (FG.miss ? T('صح! بس المرة الجاية من أول مرة') : cheer[FG.ok % 4]) : (kiln ? T('الطلا اتشرخ… الصح:') : T('اتشرخت… الصح:'))) + '</b>' +
    (ok ? '' : '<div class="fg-right" dir="ltr">' + ru(it.ans) + '</div>') +
    T('<p class="ar fg-why"><span class="ar">ليه؟</span> ') + A.mix(it.why) + '</p>' +
    (url ? '<button class="btn ghost sm" data-fgact="hear">' + A.ico('play') + T('اسمع الجملة</button>') : '') +
    '<button class="btn" data-fgact="next">' + (FG.i + 1 < FG.items.length ? T('اللي بعدها') : T('النتيجة')) + '</button>';
  (pane || document.getElementById('fgb')).appendChild(fb);
  fb.scrollIntoView({ block: 'nearest', behavior: A.RM ? 'auto' : 'smooth' });
  progress();
}
function next() { FG.i++; if (FG.i < FG.items.length) { show(); window.scrollTo(0, 0); } else end(); }
function end() {
  var n = FG.items.length, pct = Math.round(FG.ok * 100 / n), s = st(), M = MODES[FG.mode][FG.kind] || MODES[FG.mode].forge, pass = pct >= 70, kiln = FG.kind === 'kiln';
  if (A.touchStreak) A.touchStreak();
  s.best = Math.max(s.best || 0, FG.score);
  if (FG.mode === 'daily') s.day = today();
  if (FG.mode === 't') s.tr[trKey(FG.kind, FG.lv, FG.k)] = Math.max(s.tr[trKey(FG.kind, FG.lv, FG.k)] || 0, pct);
  if (FG.mode === 'boss') { var bk = (kiln ? 'g:' : '') + FG.lv; s.boss[bk] = Math.max(s.boss[bk] || 0, pct); }
  A.save();
  skin({ k: FG.mode === 'daily' ? 'forge' : FG.kind });
  var per = Object.keys(FG.per).map(function (c) { var p = FG.per[c], nm = CN[c] ? CN[c][0] : SN[c]; return '<span class="fg-pc" style="--lc:' + (LINE[c] || '#2B5FC9') + '">' + (CN[c] ? ru(nm) : '<span class="ar">' + esc(nm) + '</span>') + '<b class="ru">' + p[0] + '/' + p[1] + '</b></span>'; }).join('');
  document.getElementById('fgb').innerHTML = '<div class="fg-end"><div class="fg-ring" style="--p:' + pct + '"><b class="ru">' + pct + '%</b></div>' +
    '<h2 class="ar">' + (pct >= 90 ? (kiln ? T('خزّاف أسطورة!') : T('حدّاد أسطورة!')) : pass ? T('شغل نضيف!') : A.G(T('محتاج تسخين كمان'), T('محتاجة تسخين كمان'))) + '</h2>' +
    '<p class="ar">' + A.ad(FG.ok) + T(' من ') + A.ad(n) + T(' صح من أول مرة · أعلى كومبو ') + A.ad(FG.bestc) + '</p><div class="fg-per">' + per + '</div>' +
    (FG.wrong.length ? '<p class="ar fg-back">' + A.ad(FG.wrong.length) + T(' جملة هترجعلك بكرة عشان تثبت.</p>') : '') +
    ((FG.mode === 't' || FG.mode === 'boss') ? '<p class="ar fg-pass">' + (pass ? (FG.mode === 'boss' ? T('المستوى اتقفل بالدهب!') : T('المحطة نورت على الخريطة.')) : T('محتاج ٧٠٪ عشان المحطة تنور. جرّب تاني.')) + '</p>' : '') +
    (FG.demo ? T('<p class="ar fg-back">دي نسخة تجربة. بالكود الورشة بتاخد جمل كل الدروس اللي فتحتها.</p>') : '') +
    '<div class="row2"><button class="btn" data-fgact="again">' + A.G(T('العب تاني'), T('العبي تاني')) + '</button><a class="btn ghost" href="' + backHref() + T('">رجوع</a></div></div>');
  A.chime(pass ? [659.3, 880, 1174.7] : [523.3, 659.3]);
  if (pass && (FG.mode === 'boss' || pct >= 90) && A.celebrate) setTimeout(function () { A.celebrate('<h3 class="d-ar">' + (FG.mode === 'boss' ? T('زعيم المستوى اتغلب!') : kiln ? T('خزّاف أسطورة!') : T('حدّاد أسطورة!')) + '</h3><span class="ru msub">' + esc(M[1]) + ' · ' + pct + '%</span>'); }, 500);
  send(pct, n);
}
function send(pct, n) {
  var s = S(); if (!s.token || !A.API || FG.demo) return;
  var p = FG.mode === 'daily' ? 'f' : FG.kind === 'kiln' ? 'k' : 'f';
  var key = p + '-' + FG.mode + (FG.mode === 't' ? '-' + FG.lv + '-' + FG.k : FG.mode === 'boss' ? '-' + FG.lv : '');
  fetch(A.API + '/api/quiz?t=' + encodeURIComponent(s.token), { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: key, pct: pct, score: FG.ok, total: n, cur: [FG.ok, n], rev: [0, 0], mistakes: FG.wrong.slice(0, 40) }) }).catch(function () {});
}

/* ---------- clicks + keys ---------- */
document.addEventListener('click', function (e) {
  if (!FG || !document.getElementById('fgroot')) return;
  var t = e.target.closest('[data-fga],[data-klp],[data-fgact],[data-fgk],[data-fgopt]'); if (!t) return;
  ac();
  if (t.dataset.fga) { pickCase(t.dataset.fga, t); return; }
  if (t.dataset.klp !== undefined) { pickPlate(+t.dataset.klp, t); return; }
  if (t.dataset.fgk !== undefined) { key(t.dataset.fgk); return; }
  if (t.dataset.fgopt !== undefined) { answer(t.dataset.fgopt, true); return; }
  var a = t.dataset.fgact;
  if (a === 'clue') revealClue();
  else if (a === 'hint') hint();
  else if (a === 'same') answer('', false);
  else if (a === 'hear') { var u = auUrl(FG.items[FG.i]); if (u) { if (AU) AU.pause(); AU = new Audio(u); AU.play().catch(function () {}); } }
  else if (a === 'next') next();
  else if (a === 'again') { var m = location.hash.match(/^#(forge|kiln)\/?(.*)$/); start(m ? m[1] : FG.kind, m ? m[2] : 'game'); }
});
document.addEventListener('keydown', function (e) {
  if (!FG || FG.phase !== 'type' || !document.getElementById('fgroot') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace') { key('bs'); e.preventDefault(); } else if (e.key === 'Enter') { key('ok'); e.preventDefault(); }
  else if (/^[а-яёА-ЯЁ ]$/.test(e.key)) { key(e.key.toLowerCase()); e.preventDefault(); }
});
window.addEventListener('hashchange', function () { if (!/^#(forge|kiln)/.test(location.hash)) { FG = null; if (AU) AU.pause(); } });

/* ---------- for the maps and the home screen ---------- */
window.NFORGE = {
  init: function (bridge) { A = bridge; },
  view: function (arg) { start('forge', arg); },
  kiln: function (arg) { start('kiln', arg); },
  LINE: LINE, CN: CN,
  tr: function (lv, k, kind) { return st().tr[trKey(kind || 'forge', lv, k)] || 0; },
  boss: function (lv, kind) { return st().boss[(kind === 'kiln' ? 'g:' : '') + lv] || 0; },
  dailyDone: function () { return st().day === today(); },
  dueCount: function () { var d = st().due, t = today(); return Object.keys(d).filter(function (k) { return d[k] <= t; }).length; }
};
})();
