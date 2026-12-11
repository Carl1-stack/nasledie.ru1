/* Насле́дие · the dubbing studio (teacher, 2026-12-11: «Yes, build it»; idea: you are the voice in a Russian film).
   #dub/<lesson>/<dialogue>: listen to a scene → give one character your own voice → watch the scene with your voice in it.
   Timing + melody of every line: data/dub/lNN.json (tools/dub_data.py). All sound goes through Web Audio, so the partner's
   lines and the student's takes stay exactly in time; the microphone is captured as plain samples (no codec trouble on iPhone).
   Nothing leaves the phone unless the student presses «ابعته للمدرس». The app never scores pronunciation here. */
(function () {
'use strict';
var A, HAS = { 2: ['d1', 'd2'] }, HOME = { n: 2, id: 'd2' };
var PIC = { 'Ле́ра': 'lera', 'Ома́р': 'omar', 'О́льга Петро́вна': 'olga' }, BIG = { lera: 1 }, WOMAN = { 'Ле́ра': 1, 'О́льга Петро́вна': 1 };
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
function has(n, id) { return !!(HAS[n] && (!id || HAS[n].indexOf(id) >= 0)); }
function mark() { return '<img class="db-mk" src="img/mark.png" alt="">'; }
function card(n, id, sub) {
  return '<a class="db-door" href="#dub/' + n + '/' + id + '">' + mark() + '<span class="tx"><b class="ar">' + T('استوديو الدبلجة') + '</b><small class="ar">' + sub + '</small></span>' + A.ico('back', 'end') + '</a>';
}
function door(n, id) { return has(n, id) ? card(n, id, G(T('خد دور في الحوار ده، وسجّله بصوتك'), T('خدي دور في الحوار ده، وسجّليه بصوتك'))) : ''; }
function home(n) {   // home: the first thing under the photo is something to SAY
  if (A.levelNow() === 'a1' && !rec()[HOME.n + '/' + HOME.id] && A.canOpen(HOME.n))
    return '<section class="shelf pad">' + card(HOME.n, HOME.id, G(T('مشهد في المطبخ مع ليرا. ادخل بصوتك'), T('مشهد في المطبخ مع ليرا. ادخلي بصوتك'))) + '</section>';
  return '<section class="shelf pad"><a class="db-door" href="#chat/' + n + '/f"><img class="db-fc" src="img/lera.jpg" alt=""><span class="tx"><b class="ar">' + G(T('ليرا مستنياك تتكلم'), T('ليرا مستنياكي تتكلمي')) + '</b><small class="ar">' +
    G(T('قول لها أول جملة من درسك'), T('قولي لها أول جملة من درسك')) + '</small></span>' + A.ico('mic', 'end') + '</a></section>';
}
function practice() {
  var k = S().spoke || 0;
  return '<section class="sec">' + (k ? '<p class="db-cnt ar">' + T('جمل قلتها بصوتك: ') + '<b>' + A.ad(k) + '</b></p>' : '') + card(HOME.n, HOME.id, G(T('إنت صوت الفيلم: مشهد روسي، ودور ليك'), T('إنتي صوت الفيلم: مشهد روسي، ودور ليكي'))) + '</section>';
}

/* ---------- the page ---------- */
function page(a) {
  stop(); var my = ++tok;
  if (!has(a.n, a.id)) return A.go('#lesson/' + a.n);
  if (!A.canOpen(a.n)) return A.go('#unlock/' + a.n);
  A.view().innerHTML = '<div class="db"><div class="db-top"><a class="back" href="#lesson/' + a.n + '" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a></div><p class="ar db-load">' + T('بنجهّز الاستوديو…') + '</p></div>';
  Promise.all([A.lesson(a.n), fetch('data/dub/l' + (a.n < 10 ? '0' : '') + a.n + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })]).then(function (x) {
    if (my !== tok || A.route().name !== 'dub') return;
    var d = x[0].dialogues.filter(function (q) { return q.id === a.id; })[0];
    var who = []; d.lines.forEach(function (l) { if (who.indexOf(l.who) < 0) who.push(l.who); });
    D = { n: a.n, id: a.id, d: d, tm: x[1][a.id], who: who, role: who.filter(function (w) { return !!WOMAN[w] === (S().g === 'f'); })[0] || who[1], slow: true, buf: {}, mine: {}, weak: {}, st: 'ready', take: 0 };
    draw(); if (document.fonts && document.fonts.load) document.fonts.load('900 33px "Roboto Flex"', 'ая').then(function () { if (D && my === tok && D.st === 'ready') band(); }).catch(function () {});
  }).catch(function () { if (my === tok && $('.db-load')) $('.db-load').textContent = T('الاستوديو مش متاح دلوقتي. محتاج نت أول مرة.'); });
}
function partner() { return D.who.filter(function (w) { return w !== D.role; })[0]; }
function scene() {
  var p = PIC[partner()] || 'lera', big = BIG[p];
  return '<div class="db-scr' + (big ? '' : ' sm') + '"><img class="bgp" src="img/' + (big ? p : 'u2') + '.jpg" alt="">' + (big ? '' : '<img class="fr" src="img/' + p + '.jpg" alt="">') +
    '<div class="db-cue"><span class="db-n"></span>' + mark() + '<b class="ar">' + G(T('دورك… اتكلم!'), T('دورك… اتكلمي!')) + '</b></div>' +
    '<div class="db-ttl"><span class="ru k">Премье́ра</span><span class="ru d-ru">' + A.esc(D.d.ru) + '</span><span class="ar d-ar">' + byLine() + '</span></div><div class="db-sub ar"></div></div>';
}
function byLine() { var nm = String(S().name || '').split(' ')[0]; return nm ? T('بصوت ') + '<bdi>' + A.esc(nm) + '</bdi>' : G(T('بصوتك إنت'), T('بصوتك إنتي')); }
function draw() {
  A.view().innerHTML = '<div class="db" data-st="' + D.st + '"><div class="db-top"><a class="back" href="#lesson/' + D.n + '" aria-label="' + T('رجوع') + '">' + A.ico('back') + '</a><span class="ru db-nm">' + A.esc(D.d.ru) + '</span><span class="ru db-tk"></span></div>' +
    scene() + '<div class="db-band" dir="ltr" aria-hidden="true"><div class="tr"></div><i></i></div><div class="db-ui"></div></div>';
  band(); ui(); if (D.st === 'ready') sub(D.d.scene || '');
}
function sub(t) { var e = $('.db-sub'); if (e) e.textContent = t || ''; }
function ui() {
  var e = $('.db-ui'), box = $('.db'); if (!e) return; box.dataset.st = D.st; var h = '';
  if (D.st === 'ready') {
    h = '<div class="db-set"><span class="ar">' + T('دورك') + '</span><div class="db-opt">' + D.who.map(function (w, i) { return '<button class="ru' + (w === D.role ? ' on' : '') + '" data-db="role" data-v="' + i + '">' + A.esc(w) + '</button>'; }).join('') + '</div></div>' +
      '<div class="db-set"><span class="ar">' + T('السرعة') + '</span><div class="db-opt ar"><button class="' + (D.slow ? 'on' : '') + '" data-db="slow" data-v="1">' + T('بالراحة') + '</button><button class="' + (D.slow ? '' : 'on') + '" data-db="slow" data-v="0">' + T('عادي') + '</button></div></div>' +
      '<div class="db-go"><button class="btn db-red" data-db="dub">' + A.ico('mic') + G(T('ادبلج المشهد'), T('ادبلجي المشهد')) + '</button><button class="btn ghost" data-db="orig">' + A.ico('play') + G(T('اسمع الأول'), T('اسمعي الأول')) + '</button></div>' +
      '<p class="ar db-note">' + lineWord() + '</p>';
  } else if (D.st === 'run') {
    h = '<div class="db-go"><button class="btn ghost" data-db="stop">' + A.ico('stop') + T('وقّف') + '</button></div>';
  } else {
    var miss = mineIx().some(function (i) { return D.weak[i] || !D.mine[i]; }), share = '<button class="btn ghost" data-db="poster">' + A.ico('out') + T('شارك البوستر') + '</button>';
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
function band() {
  var tr = $('.db-band .tr'); if (!tr || !D) return; times();
  var c = document.createElement('canvas').getContext('2d'), h = '', youName = G(T('إنت'), T('إنتي'));
  rows().forEach(function (l, i) {
    var m = D.tm[i], x0 = D.t0[i] * PPS, you = l.who === D.role ? ' you' : '', p = '', pt = -9;
    h += '<span class="nm' + you + '" style="left:' + x0 + 'px">' + (you ? youName : A.esc(l.who)) + '</span>';
    m.f.forEach(function (q) { p += (q[0] - pt > .3 ? 'M' : 'L') + (x0 + q[0] * PPS).toFixed(1) + ' ' + Math.max(26, Math.min(74, 50 - q[1] * 2.2)).toFixed(1); pt = q[0]; });
    h += '<svg width="1" height="1"><path class="' + you + '" d="' + p + '"/></svg>';
    l.ru.split(' ').forEach(function (w, k) {
      var bare = w.toLowerCase().replace(/[^а-яё]/g, ''), gs = w.match(/[^́]́?/g) || [], isV = function (g) { return VOW.indexOf(g[0].toLowerCase()) >= 0; }, nv = gs.filter(isV).length;
      var bits = gs.map(function (g) {
        var v = isV(g), st = v && (g.length > 1 || g[0].toLowerCase() === 'ё' || (nv === 1 && !/^(а|на|что|ну|не|для|за|я)$/.test(bare)));
        return { g: g, v: v, st: st, w: st ? 2 : v ? .9 : /[а-яё]/i.test(g[0]) ? .95 : .4 }; });
      if (!m.w[k]) return;
      var a = m.w[k][0], nx = m.w[k + 1], b = Math.max(a + .12, nx ? Math.min(m.w[k][1], nx[0] - .07) : m.w[k][1]), sum = 0, x = x0 + a * PPS;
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
    return fetch(A.audioUrl(d.n, l[key])).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); }).then(function (b) { d.buf[id] = b; return b; }); }));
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
  if (rc) { D.sent = false; if (!partial) { D.take++; D.mine = {}; D.weak = {}; } }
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
    if (!rc) { hush(); aSes('auto'); return rest(); }
    var said = 0; for (var j = from; j <= to; j++) if (me[j]) { var z = slice(cap ? cap.b : [], base + D.t0[j] * k - .12, base + (D.t0[j] + D.tm[j].d) * k + .6); D.mine[j] = z.buf; D.weak[j] = z.loud < .012; if (!D.weak[j]) said++; }
    hush(); micOff(); aSes('playback'); rest();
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
function poster() {
  var d = D, im = new Image(), p = PIC[partner()]; im.src = 'img/' + (BIG[p] ? p : 'u2') + '.jpg';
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
});
document.addEventListener('visibilitychange', function () { if (document.hidden && D && D.st === 'run') cancel(); });
window.NDUB = { init: function (a) { A = a; }, page: page, stop: stop, door: door, home: home, practice: practice };
})();
