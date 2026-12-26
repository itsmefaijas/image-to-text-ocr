/* OCR helpers: image clean-up, text tidy, contact extraction. Browser: window.OcrText. Node: require('./text.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OcrText = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LANGS = [['eng', 'English'], ['ara', 'Arabic'], ['mal', 'Malayalam'], ['hin', 'Hindi'], ['tam', 'Tamil'], ['urd', 'Urdu'], ['ben', 'Bengali'], ['fil', 'Filipino'], ['fra', 'French'], ['spa', 'Spanish'], ['deu', 'German'], ['rus', 'Russian'], ['chi_sim', 'Chinese (Simplified)']];
  function langString(codes) { var ok = LANGS.map(function (l) { return l[0]; }); var c = (codes || []).filter(function (x) { return ok.indexOf(x) >= 0; }); return (c.length ? c : ['eng']).join('+'); }
  /** in-place on RGBA bytes: grayscale, optional contrast threshold (0-255 or 'auto'), invert */
  function prep(px, o) {
    o = o || {}; var n = px.length / 4, g = new Uint8ClampedArray(n), hist = new Array(256).fill(0), i;
    for (i = 0; i < n; i++) { var v = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]); if (o.invert) v = 255 - v; g[i] = v; hist[v]++; }
    var t = o.threshold === 'auto' ? otsu(hist, n) : o.threshold;
    for (i = 0; i < n; i++) { var y = t == null ? g[i] : (g[i] > t ? 255 : 0); px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = y; }
    return { threshold: t == null ? null : t };
  }
  /** Otsu's method for a 256-bin histogram */
  function otsu(hist, total) {
    var sum = 0, i; for (i = 0; i < 256; i++) sum += i * hist[i];
    var sumB = 0, wB = 0, best = 0, t = 127;
    for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = total - wB; if (!wF) break; sumB += i * hist[i]; var mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF); if (between > best) { best = between; t = i; } }
    return t;
  }
  /** upscale factor so small text reaches roughly 2000 px on the long side (max 3x) */
  function scaleFor(w, h) { var m = Math.max(w, h); return m >= 1800 ? 1 : Math.min(3, Math.round(2000 / m * 10) / 10); }
  /** tidy OCR text: join hyphenated line ends, trim lines, keep paragraphs; join=true merges lines in a paragraph */
  function tidy(text, join) {
    var t = String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/(\w)-\n(\w)/g, '$1$2');
    var paras = t.split(/\n\s*\n/).map(function (p) { var lines = p.split('\n').map(function (l) { return l.trim(); }).filter(Boolean); return join ? lines.join(' ') : lines.join('\n'); }).filter(Boolean);
    return paras.join('\n\n');
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  /** pull emails, phone numbers, web addresses and amounts from text */
  function extract(text) {
    var t = String(text || '');
    var emails = uniq((t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map(function (e) { return e.toLowerCase(); }));
    var noMail = t.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, ' ');
    var urls = uniq((noMail.match(/\b(?:https?:\/\/|www\.)[^\s,;]+|\b[a-z0-9-]+\.(?:com|net|org|om|ae|in|sa|qa|io|co)(?:\/[^\s,;]*)?\b/gi) || []).map(function (u) { return u.replace(/[).]+$/, ''); }));
    var phones = uniq((t.match(/(?:\+|00)?\d[\d\s().-]{6,}\d/g) || []).map(function (p) { return p.replace(/[\s().-]/g, '').replace(/^00/, '+'); }).filter(function (p) { var d = p.replace(/\D/g, ''); return d.length >= 7 && d.length <= 15; }));
    var amounts = uniq(t.match(/(?:OMR|AED|SAR|QAR|BHD|KWD|INR|USD|Rs\.?|₹|\$|RO)\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:OMR|AED|SAR|QAR|BHD|KWD|INR|USD|RO)\b/g) || []);
    return { emails: emails, phones: phones, urls: urls, amounts: amounts };
  }
  function isRtl(text) { var t = String(text || ''); return (t.match(/[\u0600-\u06FF]/g) || []).length > (t.match(/[A-Za-z\u0D00-\u0D7F\u0900-\u097F]/g) || []).length; }
  function stats(text) { var t = String(text || '').trim(); return { chars: t.length, words: t ? t.split(/\s+/).length : 0, lines: t ? t.split('\n').length : 0 }; }
  return { LANGS: LANGS, langString: langString, prep: prep, otsu: otsu, scaleFor: scaleFor, tidy: tidy, extract: extract, isRtl: isRtl, stats: stats };
});
