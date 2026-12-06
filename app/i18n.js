/* Наследие · interface language (teacher, 2026-12-06: the whole app in Arabic · English · Russian).
   Every Arabic interface string in the code is wrapped in T('…'): Arabic mode returns it unchanged,
   English / Russian look it up in i18n/en.js / i18n/ru.js (window.NI18N, loaded before the app by index.html).
   A missing line falls back to English, then to the Arabic original, and is logged once for tools/i18n/check.py. */
(function () {
  var st = {}; try { st = JSON.parse(localStorage.getItem('nasledie.v1') || '{}'); } catch (e) {}
  var L = st.lang === 'en' || st.lang === 'ru' ? st.lang : 'ar';
  var D = window.NI18N || {}, miss = {};
  window.LANG = L;
  window.T = function (s) {
    if (L === 'ar' || s == null) return s;
    var t = D[L] && D[L][s]; if (t != null) return t;
    var e = D.en && D.en[s]; if (!miss[s]) { miss[s] = 1; (window.NI18N_MISS = window.NI18N_MISS || []).push(s); }
    return e != null ? e : s;
  };
  window.LDIR = L === 'ar' ? 'rtl' : 'ltr';
})();
