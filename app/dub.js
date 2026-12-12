/* Насле́дие · the dubbing studio (teacher, 2026-12-11: «Yes, build it»; idea: you are the voice in a Russian film).
   #dub/<lesson>/<dialogue>: listen to a scene → give one character your own voice → watch the scene with your voice in it.
   Timing + melody of every line: data/dub/lNN.json (tools/dub_data.py). All sound goes through Web Audio, so the partner's
   lines and the student's takes stay exactly in time; the microphone is captured as plain samples (no codec trouble on iPhone).
   Nothing leaves the phone unless the student presses «ابعته للمدرس». The app never scores pronunciation here. */
(function () {
'use strict';
var A, HOME = { n: 2, id: 'd2' };
var PIC = { 'Ле́ра': 'lera', 'Ома́р': 'omar', 'О́льга Петро́вна': 'olga', 'О́льга П.': 'olga' }, BIG = { lera: 1 };   // BIG = portraits large enough for the full screen; a speaker with no portrait = the lesson's own photo
function woman(w) { return w !== 'Ома́р'; }   // every other part in the course has a woman's voice
function face() { var p = PIC[partner()]; return p && BIG[p] ? { bg: 'img/' + p + '.jpg' } : { bg: A.photo(D.n), fr: p ? 'img/' + p + '.jpg' : '' }; }
function clip(id) { return D.first ? 'audio/dub/' + id + '.mp3' : A.audioUrl(D.n, id); }
var PPS = 200, X0 = 84, VOW = 'аеёиоуыэюя';
var D = null, ctx = null, run = 0, live = [], stream = null, cap = null, tok = 0, wk = null;
function S() { return A.S(); }
function G(a, b) { return A.G(a, b); }
function $(q) { return A.view().querySelector(q); }
function aSes(t) { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} }   // iPhone: sound also with the silent switch on
function rec() { var d = S().dub = S().dub || {}; return d; }
function rows() { return D.d.lines; }
function mineIx() { return rows().map(function (l, i) { return l.who === D.role ? i : -1; }).filter(function (i) { return i >= 0; }); }
function lineWord() { return G(T('الأحمر كلامك. الحرف التقيل اضغط عليه، والخط اللي فوق هو النغمة.'), T('الأحمر كلامك. الحرف التقيل اضغطي عليه، والخط اللي فوق هو النغمة.')); }

/* ---------- doors into the studio ---------- */
function has(n, id) { return n >= 1 && n <= 30 && (id === 'd1' || id === 'd2'); }   // all 30 A1 lessons since 2026-12-12 (timing: tools/dub_data.py; paid lessons from R2 a1/dub/)
function mark() { return '<img class="db-mk" src="img/mark.png" alt="">'; }
function card(n, id, sub) {
  return '<a class="db-door" href="#dub/' + n + '/' + id + '">' + mark() + '<span class="tx"><b class="ar">' + T('استوديو الدبلجة') + '</b><small class="ar">' + sub + '</small></span>' + A.ico('back', 'end') + '</a>';
}
function door(n, id) { return has(n, id) ? card(n, id, G(T('خد دور في الحوار ده، وسجّله بصوتك'), T('خدي دور في الحوار ده، وسجّليه بصوتك'))) : ''; }
function slot(n) {   // home, «النهارده»: something to SAY = a scene not dubbed yet (the started lesson, then Lesson 2), else Лера
  var todo = []; if (A.levelNow() === 'a1') { [[n, 'd1'], [n, 'd2'], [HOME.n, HOME.id]].forEach(function (x) { if (has(x[0], x[1]) && A.canOpen(x[0]) && !rec()[x[0] + '/' + x[1]]) todo.push(x); }); if (!Object.keys(rec()).length && todo.length) todo = [[HOME.n, HOME.id]]; }
  if (todo.length) return card(todo[0][0], todo[0][1], G(T('مشهد من دقيقة. خد دور وادخل بصوتك'), T('مشهد من دقيقة. خدي دور وادخلي بصوتك')));
  return '<a class="db-door" href="#chat/' + n + '/f"><img class="db-fc" src="img/lera.jpg" alt=""><span class="tx"><b class="ar">' + G(T('ليرا مستنياك تتكلم'), T('ليرا مستنياكي تتكلمي')) + '</b><small class="ar">' +
    G(T('قول لها أول جملة من درسك'), T('قولي لها أول جملة من درسك')) + '</small></span>' + A.ico('mic', 'end') + '</a>';
}
function practice() {
  var k = S().spoke || 0, n = A.nextLesson(), o = A.levelNow() === 'a1' && has(n, 'd1') && A.canOpen(n) ? { n: n, id: rec()[n + '/d1'] ? 'd2' : 'd1' } : HOME;
  return '<section class="sec">' + (k ? '<p class="db-cnt ar">' + T('جمل قلتها بصوتك: ') + '<b>' + A.ad(k) + '</b></p>' : '') + card(o.n, o.id, G(T('إنت صوت الفيلم: مشهد روسي، ودور ليك'), T('إنتي صوت الفيلم: مشهد روسي، ودور ليكي'))) + '</section>';
}

/* ---------- the page ---------- */
function page(a) {
  stop(); var my = ++tok;
  if (!has(a.n, a.id)) return A.go('#lesson/' + a.n);
  if (!A.canOpen(a.n)) return A.go('#unlock/' + a.n);
  A.view().innerHTML = '<div class="db"><div class="db-top"><a class="back" href="#lesson/' + a.n + '" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a></div><p class="ar db-load">' + T('بنجهّز الاستوديو…') + '</p></div>';
  Promise.all([A.lesson(a.n), fetch(A.dubUrl(a.n), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })]).then(function (x) {
    if (my !== tok || A.route().name !== 'dub') return;
    var d = x[0].dialogues.filter(function (q) { return q.id === a.id; })[0];
    var who = []; d.lines.forEach(function (l) { if (who.indexOf(l.who) < 0) who.push(l.who); });
    D = { n: a.n, id: a.id, d: d, tm: x[1][a.id], who: who, role: (S().g === 'f' && who.indexOf('Ле́ра') >= 0 ? 'Ле́ра' : who.filter(function (w) { return woman(w) === (S().g === 'f'); })[0]) || who[1], slow: true, buf: {}, mine: {}, weak: {}, st: 'ready', take: 0 };
    draw(); if (document.fonts && document.fonts.load) document.fonts.load('900 33px "Roboto Flex"', 'ая').then(function () { if (D && my === tok && D.st === 'ready') band(); }).catch(function () {});
  }).catch(function () { if (my === tok && $('.db-load')) $('.db-load').textContent = T('الاستوديو مش متاح دلوقتي. محتاج نت أول مرة.'); });
}
function partner() { return D.who.filter(function (w) { return w !== D.role; })[0]; }
function scene() {
  var f = face();
  return '<div class="db-scr' + (f.fr ? ' sm' : '') + '"><img class="bgp" src="' + f.bg + '" alt="">' + (f.fr ? '<img class="fr" src="' + f.fr + '" alt="">' : '') +
    '<div class="db-cue"><span class="db-n"></span>' + mark() + '<b class="ar">' + G(T('دورك… اتكلم!'), T('دورك… اتكلمي!')) + '</b></div>' +
    '<div class="db-ttl"><span class="ru k">Премье́ра</span><span class="ru d-ru">' + A.esc(D.d.ru) + '</span><span class="ar d-ar">' + byLine() + '</span></div><div class="db-sub ar"></div></div>';
}
function byLine() { var nm = String(S().name || '').split(' ')[0]; return nm ? T('بصوت ') + '<bdi>' + A.esc(nm) + '</bdi>' : G(T('بصوتك إنت'), T('بصوتك إنتي')); }
function draw() {
  A.view().innerHTML = '<div class="db' + (D.first ? ' db-first' : '') + '" data-st="' + D.st + '"><div class="db-top">' + (D.first ? '<span></span>' : '<a class="back" href="#lesson/' + D.n + '" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a>') + '<span class="ru db-nm">' + A.esc(D.d.ru) + '</span><span class="ru db-tk"></span></div>' +
    scene() + '<div class="db-band" dir="ltr" aria-hidden="true"><div class="tr"></div><i></i></div><div class="db-ui"></div></div>';
  band(); ui(); if (D.st === 'ready') sub(D.d.scene || '');
}
function sub(t) { var e = $('.db-sub'); if (e) e.textContent = t || ''; }
function ui() {
  var e = $('.db-ui'), box = $('.db'); if (!e) return; box.dataset.st = D.st; var h = '';
  if (D.first && D.st !== 'run') h = firstUi();
  else if (D.st === 'ready') {
    h = '<div class="db-set"><span class="ar">' + T('دورك') + '</span><div class="db-opt">' + D.who.map(function (w, i) { return '<button class="ru' + (w === D.role ? ' on' : '') + '" data-db="role" data-v="' + i + '">' + A.esc(w) + '</button>'; }).join('') + '</div></div>' +
      '<div class="db-set"><span class="ar">' + T('السرعة') + '</span><div class="db-opt ar"><button class="' + (D.slow ? 'on' : '') + '" data-db="slow" data-v="1">' + T('بالراحة') + '</button><button class="' + (D.slow ? '' : 'on') + '" data-db="slow" data-v="0">' + T('عادي') + '</button></div></div>' +
      '<div class="db-go"><button class="btn db-red" data-db="dub">' + A.ico('mic') + G(T('ادبلج المشهد'), T('ادبلجي المشهد')) + '</button><button class="btn ghost" data-db="orig">' + A.ico('play') + G(T('اسمع الأول'), T('اسمعي الأول')) + '</button></div>' +
      '<p class="ar db-note">' + lineWord() + '</p>';
  } else if (D.st === 'run') {
    h = '<div class="db-go"><button class="btn ghost" data-db="stop">' + A.ico('stop') + T('وقّف') + '</button></div>';
  } else {
    var miss = mineIx().some(function (i) { return D.weak[i] || !D.mine[i]; }), share = (D.vid ? '<button class="btn db-gold" data-db="vshare">' + A.ico('out') + G(T('شارك الفيديو'), T('شاركي الفيديو')) + '</button>' : canVideo() ? '<button class="btn db-gold" data-db="video">' + A.ico('play') + G(T('اعمل فيديو وشاركه'), T('اعملي فيديو وشاركيه')) + '</button>' : '') + '<button class="btn ghost" data-db="poster">' + A.ico('out') + T('شارك البوستر') + '</button>';
    h = '<div class="db-go"><button class="btn db-red" data-db="show">' + A.ico('play') + G(T('اتفرج على مشهدك'), T('اتفرجي على مشهدك')) + '</button>' +
      (S().token ? '<button class="btn ghost" data-db="send"' + (D.sent ? ' disabled' : '') + '>' + A.ico('send') + (D.sent ? T('وصل للمدرس') : G(T('ابعته للمدرس'), T('ابعتيه للمدرس'))) + '</button>' : share) + '</div>' +
      (miss ? '<p class="ar db-note warn">' + G(T('في جمل صوتك فيها مش مسموع. عيدها وقرّب من الموبايل.'), T('في جمل صوتك فيها مش مسموع. عيديها وقرّبي من الموبايل.')) + '</p>' : '') +
      '<div class="db-list">' + mineIx().map(function (i) { var l = rows()[i];
        return '<div class="db-ln' + (D.weak[i] ? ' weak' : '') + '"><span class="ru">' + A.esc(l.ru) + '</span><span class="ar">' + A.esc(l.ar || '') + '</span><div class="db-b"><button class="chip2" data-db="one" data-v="' + i + '"' + (D.mine[i] ? '' : ' disabled') + '>' + A.ico('play') + T('صوتك') + '</button><button class="chip2" data-db="org1" data-v="' + i + '">' + A.ico('sound') + T('الأصل') + '</button><button class="chip2" data-db="redo" data-v="' + i + '">' + A.ico('mic') + G(T('عيد الجملة'), T('عيدي الجملة')) + '</button></div></div>'; }).join('') + '</div>' +
      '<div class="db-go"><button class="btn ghost" data-db="again">' + A.ico('repeat') + T('دبلجة من الأول') + '</button>' + (S().token ? share : '') + '</div>';
  }
  e.innerHTML = h;
}

/* ---------- the reading band: letters as wide and heavy as they sound, the real melody above ---------- */
function times() { var t = 1.1, o = []; rows().forEach(function (l, i) { o.push(t); t += D.tm[i].d + (l.who === D.role ? .95 : .55); }); D.t0 = o; D.end = t; }
function room(ws, txt) {   // a word Whisper timed too short gets the silence before it, then a bit of a longer neighbour, so letters never overlap
  var o = ws.map(function (w) { return w.slice(); }), need = txt.map(function (t) { return t.replace(/[^а-яё]/gi, '').length; }).map(function (n) { return n ? Math.max(.14, n * .092) : 0; });
  o.forEach(function (w, k) { if (!need[k]) return; var miss = need[k] - (w[1] - w[0]); if (miss <= 0) return;
    var free = w[0] - (k ? o[k - 1][1] + .08 : 0), g = Math.max(0, Math.min(free, miss)); w[0] -= g; miss -= g;
    var nx = o[k + 1]; if (miss > 0 && nx) { var sp = Math.max(0, nx[0] - w[1] - .08) + Math.max(0, (nx[1] - nx[0]) - need[k + 1]), t = Math.min(sp, miss); w[1] += t; }
    if (nx && nx[0] < w[1] + .08) nx[0] = Math.min(nx[1] - .12, w[1] + .08); });
  return o;
}
function band() {
  var tr = $('.db-band .tr'); if (!tr || !D) return; times();
  var c = document.createElement('canvas').getContext('2d'), h = '', youName = G(T('إنت'), T('إنتي'));
  rows().forEach(function (l, i) {
    var m = D.tm[i], mw = room(m.w, l.ru.split(' ')), x0 = D.t0[i] * PPS, you = l.who === D.role ? ' you' : '', p = '', pt = -9;
    h += '<span class="nm' + you + '" style="left:' + x0 + 'px">' + (you ? youName : A.esc(l.who)) + '</span>';
    m.f.forEach(function (q) { p += (q[0] - pt > .3 ? 'M' : 'L') + (x0 + q[0] * PPS).toFixed(1) + ' ' + Math.max(26, Math.min(74, 50 - q[1] * 2.2)).toFixed(1); pt = q[0]; });
    h += '<svg width="1" height="1"><path class="' + you + '" d="' + p + '"/></svg>';
    l.ru.split(' ').forEach(function (w, k) {
      var bare = w.toLowerCase().replace(/[^а-яё]/g, ''), gs = w.match(/[^́]́?/g) || [], isV = function (g) { return VOW.indexOf(g[0].toLowerCase()) >= 0; }, nv = gs.filter(isV).length;
      var bits = gs.map(function (g) {
        var v = isV(g), st = v && (g.length > 1 || g[0].toLowerCase() === 'ё' || (nv === 1 && !/^(а|на|что|ну|не|для|за|я)$/.test(bare)));
        return { g: g, v: v, st: st, w: st ? 2 : v ? .9 : /[а-яё]/i.test(g[0]) ? .95 : .4 }; });
      if (!mw[k]) return;
      var a = mw[k][0], nx = mw[k + 1], b = Math.max(a + .12, nx ? Math.min(mw[k][1], nx[0] - .07) : mw[k][1]), sum = 0, x = x0 + a * PPS;
      bits.forEach(function (q) { sum += q.w; });
      bits.forEach(function (q) {
        var sl = (b - a) * PPS * q.w / sum, wt = q.st ? 900 : q.v ? 330 : 560; c.font = wt + ' 32px "Roboto Flex",Arial';
        var n = c.measureText(q.g[0]).width || 8, z = Math.min(2.1, Math.max(.6, sl / n * .94));
        h += '<span class="l' + you + (q.v && !q.st ? ' wk' : q.g.length > 1 ? ' ac' : '') + '" style="left:' + x.toFixed(1) + 'px;font-weight:' + wt + ';transform:scaleX(' + z.toFixed(2) + ')">' + A.esc(q.g[0]) + '</span>'; x += sl; });
    });
  });
  tr.innerHTML = h; pos(.5);
}
function pos(t) { var tr = $('.db-band .tr'); if (tr) tr.style.transform = 'translateX(' + (X0 - t * PPS).toFixed(1) + 'px)'; }

/* ---------- sound ---------- */
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} } return ctx; }
function load() {   // every line of the scene at the chosen speed
  var key = D.slow ? 'slow' : 'a', d = D; ac();
  return Promise.all(rows().map(function (l, i) { var id = key + i; if (d.buf[id]) return d.buf[id];
    return fetch(clip(l[key])).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); }).then(function (b) { d.buf[id] = b; return b; }); }));
}
function rate() { return D.slow ? 1 : .8; }   // the normal clip is the slow one played at 1.25×
function src(buf, at) { var s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start(Math.max(ctx.currentTime, at)); live.push(s); return s; }
function beep(at, f) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, at); g.gain.exponentialRampToValueAtTime(.001, at + .16); o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + .18); live.push(o); }
function hush() { run++; live.forEach(function (s) { try { s.stop(); } catch (e) {} }); live = []; var c = $('.db-scr'); if (c) c.classList.remove('you', 'cnt'); }
function micOff() {
  if (cap) { try { cap.src.disconnect(); cap.node.disconnect(); cap.node.onaudioprocess = null; if (cap.node.port) cap.node.port.onmessage = null; } catch (e) {} cap = null; }
  if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
}
function stop() { tok++; if (D) { hush(); micOff(); aSes('auto'); } D = null; }
var WORKLET = 'class C extends AudioWorkletProcessor{process(i){const c=i[0][0];if(c)this.port.postMessage([currentTime,c.slice()]);return true}}registerProcessor("nas-cap",C)';
function micOn() {
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (st) {
    stream = st; var cx = ac(), s = cx.createMediaStreamSource(st), c = { src: s, b: [], node: null };
    var simple = function () { var n = cx.createScriptProcessor(2048, 1, 1); n.onaudioprocess = function (e) { c.b.push([(e.playbackTime || cx.currentTime) - 4096 / cx.sampleRate, new Float32Array(e.inputBuffer.getChannelData(0))]); }; return n; };
    if (cx.audioWorklet && !wk) wk = cx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
    var ready = wk ? wk.then(function () { var n = new AudioWorkletNode(cx, 'nas-cap'); n.port.onmessage = function (e) { c.b.push(e.data); }; return n; }).catch(simple) : Promise.resolve(simple());
    return ready.then(function (n) { c.node = n; s.connect(n); var z = cx.createGain(); z.gain.value = 0; n.connect(z); z.connect(cx.destination); cap = c; });
  });
}
function slice(blocks, t0, t1) {   // the samples heard between two moments: faded edges, comfortable loudness
  var sr = ctx.sampleRate, n = Math.max(1, Math.round((t1 - t0) * sr)), out = new Float32Array(n), k;
  blocks.forEach(function (b) { var o = Math.round((b[0] - t0) * sr); if (o > n || o + b[1].length < 0) return; for (var q = Math.max(0, -o); q < b[1].length && o + q < n; q++) out[o + q] = b[1][q]; });
  var fr = Math.round(sr * .03), loud = 0; for (k = 0; k + fr < n; k += fr) { var e = 0; for (var q = 0; q < fr; q++) e += out[k + q] * out[k + q]; loud = Math.max(loud, Math.sqrt(e / fr)); }
  var g = loud ? Math.min(6, .22 / loud) : 1, fd = Math.round(sr * .04);
  for (k = 0; k < n; k++) out[k] = Math.max(-1, Math.min(1, out[k] * g * Math.min(1, k / fd, (n - k) / fd)));
  var buf = ctx.createBuffer(1, n, sr); buf.getChannelData(0).set(out); return { buf: buf, loud: loud };
}

/* ---------- one run of the scene: orig (listen) · dub (record) · show (premiere) ---------- */
function begin(mode, from, to) {
  if (!D || D.busy) return; A.stopMain(); hush(); micOff(); ac();
  var d = D, my = run, rc = mode === 'dub';
  if (rc && !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return A.toast(T('الموبايل ده مش بيسجل من التطبيق'));
  d.busy = true; aSes(rc ? 'play-and-record' : 'playback'); sub(T('لحظة واحدة…'));
  Promise.all([rc ? micOn().catch(function () { throw 'mic'; }) : null, load()]).then(function (x) {
    d.busy = false; if (D !== d || my !== run) { micOff(); return; }
    play(mode, x[1], from, to);
  }).catch(function (e) { d.busy = false; micOff(); if (D !== d) return; sub(d.st === 'ready' ? d.d.scene || '' : '');
    A.toast(e === 'mic' ? G(T('اسمح للتطبيق يستخدم المايك'), T('اسمحي للتطبيق يستخدم المايك')) : T('مفيش نت')); });
}
function rest() { D.st = Object.keys(D.mine).length ? 'done' : 'ready'; ui(); sub(D.st === 'ready' ? D.d.scene || '' : ''); pos(.5); }
function play(mode, bufs, from, to) {
  var my = run, d = D, k = rate(), rc = mode === 'dub', L = rows(), partial = from != null, me = {}, i;
  from = from || 0; to = to == null ? L.length - 1 : to; mineIx().forEach(function (q) { me[q] = 1; });
  if (rc) { D.sent = false; D.vid = null; if (!partial) { D.take++; D.mine = {}; D.weak = {}; } }
  var t0 = Math.max(0, D.t0[from] - 1), t1 = to + 1 < L.length ? D.t0[to + 1] : D.end, began = ctx.currentTime, base = began + (rc ? 2.7 : .15) - t0 * k;
  if (rc) [0, 1, 2].forEach(function (q) { beep(began + .05 + q * .85, q === 2 ? 1175 : 784); });
  for (i = from; i <= to; i++) { var at = base + D.t0[i] * k;
    if (rc && me[i]) continue;
    if (mode === 'show' && D.mine[i]) src(D.mine[i], at - .12); else src(bufs[i], at); }
  D.st = 'run'; ui(); $('.db-tk').textContent = rc ? 'Дубль ' + D.take : ''; window.scrollTo(0, 0);
  var cur = -2, scr = $('.db-scr'), num = $('.db-n'); sub(''); if (rc) scr.classList.add('cnt');
  (function step() {
    if (my !== run || D !== d) return;
    var now = ctx.currentTime, t = (now - base) / k, count = rc && now - began < 2.55;
    if (count) num.textContent = A.ad(3 - Math.min(2, Math.floor((now - began) / .85))); else scr.classList.remove('cnt');
    pos(t);
    var c = -1; for (var q = from; q <= to; q++) if (t >= D.t0[q] - .15 && t < D.t0[q] + D.tm[q].d + .2) c = q;
    if (c !== cur && !count) { cur = c; scr.classList.toggle('you', rc && !!me[c]); if (c >= 0) sub(L[c].ar || ''); }
    if (t < t1) return requestAnimationFrame(step);
    if (!rc) { hush(); aSes('auto'); if (D.first) D.seen = 1; return rest(); }
    var said = 0; for (var j = from; j <= to; j++) if (me[j]) { var z = slice(cap ? cap.b : [], base + D.t0[j] * k - .12, base + (D.t0[j] + D.tm[j].d) * k + .6); D.mine[j] = z.buf; D.weak[j] = z.loud < .012; if (!D.weak[j]) said++; }
    hush(); micOff(); aSes('playback'); rest();
    if (said && D.first) { A.store(); setTimeout(function () { if (D === d && D.st === 'done') begin('show'); }, 1100); }   // straight to the premiere
    if (said) { rec()[D.n + '/' + D.id] = D.take; A.spoke(said); A.save(); A.touchStreak(); A.chime(); A.buzz();
      if (!partial) { var r = scr.getBoundingClientRect(); A.embers(r.left + r.width / 2, r.top + r.height * .6, 40, 6, 2); } }
  })();
}
function one(buf) { if (!buf || D.busy) return; hush(); A.stopMain(); ac(); aSes('playback'); src(buf, ctx.currentTime + .03); }
function cancel() { hush(); micOff(); aSes('auto'); D.busy = false; if (D.take && !Object.keys(D.mine).length) D.take--; rest(); }

/* ---------- send the scene to the teacher, poster ---------- */
function wav() {   // the whole scene (partner + the student's voice) as a small 16 kHz WAV
  var k = rate(), sr = 16000, key = D.slow ? 'slow' : 'a', len = D.end * k + .4, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new OC(1, Math.ceil(len * sr), sr);
  rows().forEach(function (l, i) { var b = D.mine[i] || D.buf[key + i]; if (!b) return; var s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(Math.max(0, D.t0[i] * k - (D.mine[i] ? .12 : 0))); });
  return new Promise(function (ok, no) { o.oncomplete = function (e) { ok(e.renderedBuffer); }; var p = o.startRendering(); if (p && p.catch) p.catch(no); }).then(function (b) {
    var f = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + f.length * 2)), w = function (p, s) { for (var i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, f.length * 2, true);
    for (var i = 0; i < f.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 32767, true);
    return { blob: new Blob([v], { type: 'audio/wav' }), secs: Math.round(len) }; });
}
function send(btn) {
  var d = D; btn.disabled = true;
  load().then(wav).then(function (x) { return fetch(A.API + '/api/voice?t=' + encodeURIComponent(S().token) + '&lesson=' + d.n + '&kind=hw&secs=' + x.secs, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: x.blob }); }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok) { btn.disabled = false; return A.toast(j.reason === 'limit' ? T('وصلت لأقصى عدد فويسات النهارده') : T('المشهد ما وصلش، حاول تاني')); }
    d.sent = true; A.toast(T('المشهد وصل للمدرس')); if (D === d && D.st === 'done') ui();
  }).catch(function () { btn.disabled = false; A.toast(T('مفيش نت')); });
}
/* ---------- the scene as a vertical video for WhatsApp Status / Reels / TikTok (2026-12-11, teacher: "every student is an advert") ----------
   Recorded in real time from a canvas + the mixed sound (partner's real audio + the student's takes); ends on a card with the app's name. */
function vMime() { if (!window.MediaRecorder) return ''; var m = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']; for (var i = 0; i < m.length; i++) if (MediaRecorder.isTypeSupported(m[i])) return m[i]; return ''; }
function canVideo() { return !!(vMime() && HTMLCanvasElement.prototype.captureStream); }
function wrap(x, t, max) { var w = t.split(' '), o = [], l = ''; w.forEach(function (s) { var z = l ? l + ' ' + s : s; if (x.measureText(z).width > max && l) { o.push(l); l = s; } else l = z; }); if (l) o.push(l); return o; }
function video(btn) {
  if (!D || D.busy || btn.disabled) return; var d = D, mime = vMime(); btn.disabled = true; hush(); A.stopMain(); ac();
  var lab = btn.innerHTML; btn.textContent = T('بنجهز الفيديو…');
  var im = new Image(), tune = null; im.src = face().bg; var mk = new Image(); mk.src = 'img/mark_ivory.png';
  var fonts = document.fonts ? ['400 120px Oranienbaum', '700 60px "Aref Ruqaa"', '700 40px Cairo', '600 40px Montserrat'].map(function (f) { return document.fonts.load(f).catch(function () {}); }) : [];
  var sg = fetch('audio/hello/sign.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); }).then(function (b) { tune = b; }).catch(function () {});
  Promise.all([load(), sg, new Promise(function (ok) { im.onload = im.onerror = ok; }), new Promise(function (ok) { mk.onload = mk.onerror = ok; })].concat(fonts)).then(function () {
    var c = document.createElement('canvas'), W = c.width = 720, H = c.height = 1280, x = c.getContext('2d'), k = rate(), L = rows(), key = d.slow ? 'slow' : 'a';
    var dest = ctx.createMediaStreamDestination(), st = c.captureStream(30); dest.stream.getAudioTracks().forEach(function (t) { st.addTrack(t); });
    var mr = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 2500000 }), parts = [], nm = String(S().name || '').split(' ')[0], tail = 3.2;
    mr.ondataavailable = function (e) { if (e.data && e.data.size) parts.push(e.data); };
    var t0 = ctx.currentTime + .35, total = d.end * k + tail, my = ++run;
    L.forEach(function (l, i) { var b = d.mine[i] || d.buf[key + i]; if (!b) return; var s = ctx.createBufferSource(); s.buffer = b; s.connect(dest); s.start(t0 + d.t0[i] * k - (d.mine[i] ? .12 : 0)); live.push(s); });
    if (tune) { var sn = ctx.createBufferSource(); sn.buffer = tune; sn.connect(dest); sn.start(t0 + d.end * k + .15); live.push(sn); }   // the app's own tune on the end card (tools/app_sign.py)
    function frame() {
      var t = ctx.currentTime - t0, u = Math.max(0, t) / k;
      x.fillStyle = '#05080F'; x.fillRect(0, 0, W, H);
      if (im.width) { var z = Math.max(W / im.width, H * .78 / im.height) * (1.08 - .06 * Math.min(1, t / total)); x.globalAlpha = .92; x.drawImage(im, (W - im.width * z) / 2, H * .02, im.width * z, im.height * z); x.globalAlpha = 1; }
      var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(5,8,15,.7)'); g.addColorStop(.16, 'rgba(5,8,15,0)'); g.addColorStop(.5, 'rgba(5,8,15,.15)'); g.addColorStop(.7, 'rgba(5,8,15,.92)'); g.addColorStop(1, '#05080F'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.direction = 'ltr';
      if (mk.width) x.drawImage(mk, 36, 34, 36, 57); x.textAlign = 'left'; x.fillStyle = '#FBF3E2'; x.font = '400 40px Oranienbaum'; x.fillText('Насле́дие', 84, 78);
      x.textAlign = 'right'; x.fillStyle = 'rgba(251,243,226,.8)'; x.font = '600 24px Montserrat'; x.fillText('@nasledie.ru1', W - 36, 74); x.textAlign = 'center';
      var cur = -1; for (var q = 0; q < L.length; q++) if (u >= d.t0[q] - .1 && u < d.t0[q] + d.tm[q].d + .35) cur = q;
      if (t < d.end * k) {
        x.fillStyle = '#F0D49B'; x.font = '600 28px Montserrat'; x.fillText('Премье́ра · ' + d.d.ru, W / 2, H * .7);
        if (cur >= 0) { var l = L[cur], mine = l.who === d.role;
          x.font = '700 26px Montserrat'; x.fillStyle = mine ? '#FF8F7A' : 'rgba(251,243,226,.7)'; x.fillText(mine ? '●  ' + l.who + '  ●' : l.who, W / 2, H * .755);   // one script per line: no Arabic + Cyrillic in one run
          x.fillStyle = mine ? '#FFFFFF' : '#FBF3E2'; x.font = '400 56px Oranienbaum'; wrap(x, l.ru, W - 90).slice(0, 3).forEach(function (s, j) { x.fillText(s, W / 2, H * .815 + j * 62); });
          if (l.ar) { x.direction = 'rtl'; x.fillStyle = 'rgba(251,243,226,.82)'; x.font = '700 30px Cairo'; wrap(x, l.ar, W - 110).slice(0, 2).forEach(function (s, j) { x.fillText(s, W / 2, H * .955 + j * 40 - (wrap(x, l.ar, W - 110).length > 1 ? 30 : 0)); }); x.direction = 'ltr'; } }
      } else {   // the end card
        var a = Math.min(1, (t - d.end * k) / .6); x.globalAlpha = a; x.fillStyle = 'rgba(5,8,15,.82)'; x.fillRect(0, 0, W, H);
        if (mk.width) x.drawImage(mk, W / 2 - 60, H * .27, 120, 190);
        x.fillStyle = '#FBF3E2'; x.font = '400 92px Oranienbaum'; x.fillText('Насле́дие', W / 2, H * .55);
        x.direction = 'rtl'; x.font = '700 30px Cairo'; x.fillStyle = '#F0D49B'; x.fillText(nm ? T('دبلجة') : T('دبلجت المشهد بصوتي'), W / 2, H * .605);
        if (nm) { x.direction = /[\u0600-\u06FF]/.test(nm) ? 'rtl' : 'ltr'; x.font = '700 54px "Aref Ruqaa",Oranienbaum'; x.fillStyle = '#FBF3E2'; x.fillText(nm, W / 2, H * .655); x.direction = 'rtl'; }
        x.font = '700 32px Cairo'; x.fillStyle = 'rgba(251,243,226,.9)'; x.fillText(T('اتعلم روسي من أول كلمة'), W / 2, H * .71); x.direction = 'ltr';
        x.font = '600 28px Montserrat'; x.fillStyle = 'rgba(251,243,226,.85)'; x.fillText('@nasledie.ru1', W / 2, H * .765); x.globalAlpha = 1;
      }
      if (t >= 0) btn.textContent = T('بنجهز الفيديو… ') + A.ad(Math.min(99, Math.round(t / total * 100))) + '٪';
      if (t < total && my === run) return requestAnimationFrame(frame);
      try { mr.stop(); } catch (e) {}
    }
    mr.onstop = function () { st.getTracks().forEach(function (tr) { tr.stop(); }); btn.disabled = false; btn.innerHTML = lab; if (my !== run || !parts.length) return;
      // the recording took longer than the tap's permission to share lasts, so the student taps once more to share
      d.vid = { b: new Blob(parts, { type: mime.split(';')[0] }), name: 'Nasledie_dub.' + (/mp4/.test(mime) ? 'mp4' : 'webm') }; A.chime(); if (D === d && d.st === 'done') ui(); };
    mr.start(500); frame();
  }).catch(function () { btn.disabled = false; btn.innerHTML = lab; A.toast(T('مفيش نت')); });
}
function poster() {
  var d = D, im = new Image(); im.src = face().bg;
  var ready = new Promise(function (ok) { im.onload = ok; im.onerror = ok; });
  Promise.all([ready].concat(document.fonts ? ['400 150px Oranienbaum', '700 90px "Aref Ruqaa"', '600 44px Montserrat'].map(function (f) { return document.fonts.load(f).catch(function () {}); }) : [])).then(function () {
    var c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d');
    x.fillStyle = '#080D18'; x.fillRect(0, 0, W, H);
    if (im.width) { var z = Math.max(W / im.width, H / im.height); x.filter = 'sepia(.45) contrast(1.08)'; x.drawImage(im, (W - im.width * z) / 2, (H - im.height * z) * .2, im.width * z, im.height * z); x.filter = 'none'; }
    var g = x.createLinearGradient(0, 480, 0, H); g.addColorStop(0, 'rgba(8,13,24,0)'); g.addColorStop(.62, 'rgba(8,13,24,.93)'); g.addColorStop(1, '#080D18'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#D6A85A'; x.lineWidth = 4; x.strokeRect(36, 36, W - 72, H - 72); x.textAlign = 'center';
    x.fillStyle = '#F0D49B'; x.font = '600 44px Montserrat'; x.fillText('Премье́ра', W / 2, 880);
    x.fillStyle = '#F2ECE1'; var fs = 156; do { fs -= 6; x.font = '400 ' + fs + 'px Oranienbaum'; } while (x.measureText(d.d.ru).width > 900 && fs > 60); x.fillText(d.d.ru, W / 2, 1030);
    var nm = String(S().name || '').split(' ')[0]; x.direction = document.documentElement.dir || 'rtl'; x.font = '700 92px "Aref Ruqaa",Oranienbaum'; x.fillText(nm ? T('بصوت ') + nm : G(T('بصوتك إنت'), T('بصوتك إنتي')), W / 2, 1160);
    x.direction = 'ltr'; x.fillStyle = '#F0D49B'; x.font = '400 50px Oranienbaum'; x.fillText('Насле́дие', W / 2, 1270);
    c.toBlob(function (b) { if (b) A.shareBlob(b, T('دبلجت مشهد روسي بصوتي مع تطبيق «Насле́дие»')); }, 'image/png');
  });
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-db]'); if (!b || !D) return; var k = b.dataset.db, v = +b.dataset.v, d = D;
  if (k === 'role') { D.role = D.who[v]; D.mine = {}; D.weak = {}; D.take = 0; draw(); }
  else if (k === 'slow') { D.slow = !!v; ui(); }
  else if (k === 'dub') begin('dub');
  else if (k === 'orig') begin('orig');
  else if (k === 'show') begin('show');
  else if (k === 'stop') cancel();
  else if (k === 'one') one(D.mine[v]);
  else if (k === 'org1') load().then(function (x) { if (D === d) one(x[v]); }).catch(function () { A.toast(T('مفيش نت')); });
  else if (k === 'redo') begin('dub', v > 0 && rows()[v - 1].who !== D.role ? v - 1 : v, v);
  else if (k === 'again') { hush(); D.mine = {}; D.weak = {}; rest(); }
  else if (k === 'send') send(b);
  else if (k === 'poster') poster();
  else if (k === 'next') { var nx = D.next; stop(); nx(); }
  else if (k === 'video') video(b);
  else if (k === 'vshare' && D.vid) A.shareBlob(D.vid.b, T('دبلجت مشهد روسي بصوتي مع تطبيق «Насле́дие»'), D.vid.name);
});
/* ---------- the first minute (2026-12-12): right after the name, one line in a film with Лера and a first video to share ---------- */
function firstUi() {
  var l = rows()[1], i = 1, go = function (t, cls) { return '<button class="btn ' + cls + '" data-db="next">' + t + '</button>'; };
  if (D.st === 'ready') return '<h1 class="ar db-f1">' + G(T('أول جملة روسي ليك… في فيلم'), T('أول جملة روسي ليكي… في فيلم')) + '</h1><p class="ar db-note">' + G(T('ليرا هتسألك: عامل إيه؟ رد عليها:'), T('ليرا هتسألك: عاملة إيه؟ ردي عليها:')) + '</p>' +
    '<button class="db-say" data-db="org1" data-v="' + i + '">' + A.ico('sound') + '<span class="ru">' + A.esc(l.ru) + '</span>' + (window.LANG === 'ar' || !window.LANG ? '<small class="ar">پريڤيت! فسيو خاراشو!</small>' : '') + '<small class="ar">' + A.esc(l.ar) + '</small></button>' +
    '<div class="db-go"><button class="btn db-red" data-db="dub">' + A.ico('mic') + T('أكشن!') + '</button></div><div class="db-go">' + go(T('مش دلوقتي'), 'ghost') + '</div>';
  var ok = D.mine[i] && !D.weak[i];
  return '<h1 class="ar db-f1">' + (ok ? G(T('إنت لسه متكلم روسي!'), T('إنتي لسه متكلمة روسي!')) : T('صوتك ما وصلش كويس')) + '</h1><p class="ar db-note">' + (ok ? T('دقيقة واحدة، وعندك أول مشهد بصوتك.') : G(T('قرّب من الموبايل وجرّب تاني.'), T('قرّبي من الموبايل وجرّبي تاني.'))) + '</p><div class="db-go">' +
    (ok ? (D.vid ? '<button class="btn db-red" data-db="vshare">' + A.ico('out') + G(T('شارك الفيديو'), T('شاركي الفيديو')) + '</button>' : canVideo() ? '<button class="btn db-red" data-db="video">' + A.ico('play') + G(T('اعمل فيديو وشاركه'), T('اعملي فيديو وشاركيه')) + '</button>' : '<button class="btn db-red" data-db="poster">' + A.ico('out') + T('شارك البوستر') + '</button>')
      : '<button class="btn db-red" data-db="dub">' + A.ico('mic') + T('تاني') + '</button>') + '</div><div class="db-go">' +
    (ok ? '<button class="btn ghost" data-db="show">' + A.ico('repeat') + G(T('شوفه تاني'), T('شوفيه تاني')) + '</button>' : '') + go(T('كمّل'), 'ghost') + '</div>';
}
function first(next) {
  stop(); var my = ++tok; A.view().innerHTML = '<div class="db"><p class="ar db-load">' + T('بنجهّز الاستوديو…') + '</p></div>';
  fetch('data/dub/first.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (x) {
    if (my !== tok) return; var f = S().g === 'f', L = [{ who: 'Ле́ра', ru: 'Приве́т! Я Ле́ра. Как дела́?', ar: G(T('أهلًا! أنا ليرا. عامل إيه؟'), T('أهلًا! أنا ليرا. عاملة إيه؟')), a: 'f1' }, { who: 'Ты', ru: 'Приве́т! Всё хорошо́!', ar: T('أهلًا! كله تمام!'), a: f ? 'f2f' : 'f2m' }, { who: 'Ле́ра', ru: 'Класс! Ты уже́ говори́шь по-ру́сски!', ar: G(T('جامد! إنت بتتكلم روسي خلاص!'), T('جامد! إنتي بتتكلمي روسي خلاص!')), a: 'f3' }];
    L.forEach(function (l) { l.slow = l.a + 's'; });
    D = { n: 0, id: 'first', first: 1, next: next, d: { id: 'first', ru: 'Пе́рвая роль', scene: '', lines: L }, tm: x[f ? 'f' : 'm'], who: ['Ле́ра', 'Ты'], role: 'Ты', slow: true, buf: {}, mine: {}, weak: {}, st: 'ready', take: 0 };
    draw(); window.scrollTo(0, 0); if (document.fonts && document.fonts.load) document.fonts.load('900 33px "Roboto Flex"', 'ая').then(function () { if (D && my === tok && D.st === 'ready') band(); }).catch(function () {});
  }).catch(function () { if (my === tok) next(); });
}
document.addEventListener('visibilitychange', function () { if (document.hidden && D && D.st === 'run') cancel(); });
window.NDUB = { init: function (a) { A = a; }, page: page, stop: stop, door: door, slot: slot, first: first, practice: practice };
})();
