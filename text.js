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
    var amounts = uniq(t.match(/(?:RO|OMR|AED|SAR|QAR|BHD|KWD|USD|\$)\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:RO|OMR|AED|SAR|QAR|BHD|KWD|USD)\b/g) || []);
    return { emails: emails, phones: phones, urls: urls, amounts: amounts };
  }
  function isRtl(text) { var t = String(text || ''); return (t.match(/[\u0600-\u06FF]/g) || []).length > (t.match(/[A-Za-z\u0D00-\u0D7F\u0900-\u097F]/g) || []).length; }
  function stats(text) { var t = String(text || '').trim(); return { chars: t.length, words: t ? t.split(/\s+/).length : 0, lines: t ? t.split('\n').length : 0 }; }
  /** Selection box from two corner points, kept inside a w x h image. Null when smaller than 8 px. */
  function cropBox(x0, y0, x1, y1, w, h) {
    var a = Math.max(0, Math.min(x0, x1)), b = Math.max(0, Math.min(y0, y1)), c = Math.min(w, Math.max(x0, x1)), d = Math.min(h, Math.max(y0, y1));
    return c - a < 8 || d - b < 8 ? null : { x: Math.round(a), y: Math.round(b), w: Math.round(c - a), h: Math.round(d - b) };
  }
  /** Arabic-Indic and Persian digits to 0-9, Arabic comma and decimal sign to Latin. */
  function latinDigits(text) {
    return String(text || '').replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x660); }).replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x6F0); }).replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  }
  /** Lines with columns split by 2+ spaces or tabs as CSV. */
  function tableCsv(text) {
    var q = function (v) { return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return l.split(/\t| {2,}/).map(function (c) { return q(c.trim()); }).join(','); }).join('\n') + '\n';
  }
  /** Receipt facts: total (the "total" line, else the largest amount), VAT and date. */
  function receipt(text) {
    var t = latinDigits(text), lines = t.split('\n'), num = /(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)/g, total = null, vat = null, best = 0;
    lines.forEach(function (l) {
      var bare = l.replace(/\b\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}\b/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ').replace(/\b(vatin|trn|vat\s*(no|number|reg)\w*|tel|phone|mob|cr)\b.*$/i, ' ');
      var ns = (bare.match(num) || []).map(function (x) { return +x.replace(/,/g, ''); }).filter(function (x) { return !isNaN(x); });
      if (!ns.length) return;
      var last = ns[ns.length - 1];
      if (/\b(grand\s*total|total\s*(amount|due|payable)?|net\s*amount|amount\s*due|الإجمالي|المجموع)\b/i.test(l) && !/sub\s*-?\s*total/i.test(l)) total = last;
      else if (/\b(vat|tax)\b|ضريبة/i.test(l) && !/\b(vat\s*(no|number|reg)|trn|vatin)\b/i.test(l)) vat = last;
      ns.forEach(function (x) { if (x > best && x < 1e7 && String(x).replace('.', '').length < 9) best = x; });
    });
    var dm = t.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/) || t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    var date = null;
    if (dm) date = dm[1].length === 4 ? dm[1] + '-' + dm[2] + '-' + dm[3] : (dm[3].length === 2 ? '20' + dm[3] : dm[3]) + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[1]).slice(-2);
    return { total: total != null ? total : (best || null), totalFromLabel: total != null, vat: vat, date: date };
  }
  /** A contact card (.vcf) from business-card text. */
  function toVCard(text) {
    var e = extract(text), lines = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var isContact = function (l) { return /@|www\.|https?:|\d{6,}|\+\d/.test(l.replace(/\s/g, '')); };
    var plain = lines.filter(function (l) { return !isContact(l); });
    var name = plain[0] || '', org = plain.filter(function (l) { return /\b(LLC|L\.L\.C|SAOC|SAOG|Ltd|Limited|Inc|Trading|Group|Company|Co\.|Est\.?|Enterprises|Solutions|Services|Studio)\b/i.test(l); })[0] || plain[1] || '';
    var title = plain.filter(function (l) { return l !== name && l !== org && /\b(manager|director|engineer|founder|ceo|cto|owner|sales|executive|officer|consultant|designer|developer|accountant|partner)\b/i.test(l); })[0] || '';
    var esc = function (v) { return String(v).replace(/([,;\\])/g, '\\$1'); };
    var L = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + esc(name), 'N:' + esc(name.split(' ').slice(1).join(' ')) + ';' + esc(name.split(' ')[0] || '') + ';;;'];
    if (org) L.push('ORG:' + esc(org)); if (title) L.push('TITLE:' + esc(title));
    e.phones.forEach(function (p) { L.push('TEL;TYPE=CELL:' + p); });
    e.emails.forEach(function (m) { L.push('EMAIL:' + m); });
    e.urls.forEach(function (u) { L.push('URL:' + (/^https?:/i.test(u) ? u : 'https://' + u)); });
    L.push('END:VCARD');
    return { name: name, org: org, title: title, vcf: L.join('\r\n') + '\r\n' };
  }
  /** Words the engine was unsure of: [{ text, confidence }] below `min` (default 60). */
  function unsure(words, min) {
    var m = min == null ? 60 : min;
    return (words || []).filter(function (w) { return w && w.text && /[\p{L}\p{N}]/u.test(w.text) && w.confidence < m; }).map(function (w) { return { text: w.text, confidence: Math.round(w.confidence) }; });
  }
  /** Word list from a Tesseract.js result: data.words (v5) or the words inside data.blocks (v6+). */
  function wordsFrom(data) {
    if (!data) return [];
    if (Array.isArray(data.words)) return data.words;
    var out = [];
    (data.blocks || []).forEach(function (b) { (b && b.paragraphs || []).forEach(function (p) { (p && p.lines || []).forEach(function (l) { (l && l.words || []).forEach(function (w) { out.push(w); }); }); }); });
    return out;
  }
  return { wordsFrom: wordsFrom, cropBox: cropBox, latinDigits: latinDigits, tableCsv: tableCsv, receipt: receipt, toVCard: toVCard, unsure: unsure, LANGS: LANGS, langString: langString, prep: prep, otsu: otsu, scaleFor: scaleFor, tidy: tidy, extract: extract, isRtl: isRtl, stats: stats };
});
