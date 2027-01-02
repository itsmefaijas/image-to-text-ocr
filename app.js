(function () {
  'use strict';
  var O = window.OcrText, $ = function (id) { return document.getElementById(id); }, img = null, raw = '', name = 'image', KEY = 'ocr-langs';
  var queue = [], cur = 0, rot = 0, box = null, words = [], HKEY = 'ocr-history';
  var chosen = ['eng']; try { chosen = JSON.parse(localStorage.getItem(KEY)) || chosen; } catch (e) {}
  O.LANGS.forEach(function (l) {
    var lab = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.value = l[0]; c.checked = chosen.indexOf(l[0]) >= 0;
    c.onchange = function () { chosen = Array.prototype.filter.call($('langs').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }); try { localStorage.setItem(KEY, JSON.stringify(chosen)); } catch (e) {} };
    lab.appendChild(c); lab.appendChild(document.createTextNode(' ' + l[1])); $('langs').appendChild(lab);
  });
  function msg(t) { $('msg').textContent = t; }
  function paint() {
    if (!img) return;
    var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, side = rot % 180 !== 0, w = side ? h0 : w0, h = side ? w0 : h0, k = $('gray').checked ? O.scaleFor(w, h) : 1, cv = $('view');
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.hidden = false; $('tools').hidden = false;
    var g = cv.getContext('2d'); if (!g) return; g.imageSmoothingQuality = 'high';
    g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(img, -w0 * k / 2, -h0 * k / 2, w0 * k, h0 * k); g.restore();
    if ($('gray').checked || $('bw').checked || $('inv').checked) { var d = g.getImageData(0, 0, cv.width, cv.height); O.prep(d.data, { invert: $('inv').checked, threshold: $('bw').checked ? 'auto' : null }); g.putImageData(d, 0, 0); }
  }
  function load(files) {
    files = Array.prototype.filter.call(files || [], function (f) { return f && /^image\//.test(f.type); });
    if (!files.length) { msg('Please choose an image.'); return; }
    var left = files.length, added = [];
    files.forEach(function (file, n) {
      var i = new Image(); i.onload = function () { added[n] = { img: i, name: (file.name || 'pasted').replace(/\.[^.]+$/, ''), rot: 0, box: null, src: i.src }; if (--left === 0) { queue = added.filter(Boolean); pick(0); thumbs(); msg(queue.length > 1 ? queue.length + ' images ready. Tick the languages, then Read text.' : 'Image ready. Tick the languages, then Read text.'); } };
      i.src = URL.createObjectURL(file);
    });
  }
  function pick(n) { if (queue[cur]) { queue[cur].rot = rot; queue[cur].box = box; } cur = n; var q = queue[n]; img = q.img; name = q.name; rot = q.rot; box = q.box; paint(); drawSel(); $('go').disabled = false; thumbs(); }
  function thumbs() {
    var t = $('thumbs'); t.innerHTML = ''; $('allWrap').hidden = queue.length < 2; $('allN').textContent = queue.length;
    if (queue.length < 2) return;
    queue.forEach(function (q, n) { var b = document.createElement('button'); b.type = 'button'; b.className = 'th' + (n === cur ? ' on' : ''); var im = document.createElement('img'); im.src = q.src; im.alt = q.name; b.appendChild(im); b.title = q.name; b.onclick = function () { pick(n); }; t.appendChild(b); });
  }
  function drawSel() {
    var s = $('sel'), cv = $('view'); $('selClear').hidden = !box;
    if (!box || !cv.clientWidth) { s.hidden = true; return; }
    var k = cv.clientWidth / cv.width; s.hidden = false; s.style.left = (cv.offsetLeft + box.x * k) + 'px'; s.style.top = (cv.offsetTop + box.y * k) + 'px'; s.style.width = box.w * k + 'px'; s.style.height = box.h * k + 'px';
  }
  (function () {
    var cv = $('view'), start = null;
    function pt(e) { var r = cv.getBoundingClientRect(), k = cv.width / (r.width || cv.width); return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
    cv.addEventListener('pointerdown', function (e) { start = pt(e); if (cv.setPointerCapture && e.pointerId != null) try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', function (e) { if (!start) return; var p = pt(e); box = O.cropBox(start[0], start[1], p[0], p[1], cv.width, cv.height); drawSel(); });
    cv.addEventListener('pointerup', function (e) { if (!start) return; var p = pt(e); box = O.cropBox(start[0], start[1], p[0], p[1], cv.width, cv.height); start = null; drawSel(); if (box) msg('Only the selected area will be read.'); });
    window.addEventListener('resize', drawSel);
  })();
  function show() {
    var t = O.tidy(raw, $('join').checked); if ($('digits').checked) t = O.latinDigits(t); $('out').value = t; $('out').dir = O.isRtl(t) ? 'rtl' : 'ltr';
    var rc = O.receipt(t); $('rcpt').hidden = !(rc.totalFromLabel || rc.vat != null);
    $('rcpt').textContent = 'Looks like a receipt: total ' + rc.total + (rc.vat != null ? ' · VAT ' + rc.vat : '') + (rc.date ? ' · date ' + rc.date : '') + '. Check against the paper before you rely on it.';
    var un = O.unsure(words, 60); $('unsure').hidden = !un.length;
    $('unsure').textContent = un.length ? (un.length > 1 ? 'Check these ' + un.length + ' words' : 'Check this word') + ', the engine was not sure: ' + un.slice(0, 15).map(function (w) { return w.text; }).join(', ') + (un.length > 15 ? '…' : '') : '';
    var fx = O.extract(t); $('vcf').hidden = !(fx.phones.length || fx.emails.length);
    var s = O.stats(t); $('stats').textContent = s.words + ' words · ' + s.lines + ' lines';
    var f = O.extract(t), box = $('found'); box.textContent = '';
    [['Emails', f.emails], ['Phone numbers', f.phones], ['Websites', f.urls], ['Amounts', f.amounts]].forEach(function (g) {
      if (!g[1].length) return; var h = document.createElement('h3'); h.textContent = g[0]; var c = document.createElement('div'); c.className = 'chips';
      g[1].forEach(function (x) { var sp = document.createElement('span'); sp.textContent = x; c.appendChild(sp); }); box.appendChild(h); box.appendChild(c);
    });
    $('result').hidden = false;
  }
  $('go').onclick = async function () {
    if (!window.Tesseract) { msg('The OCR engine could not load. Check your internet connection and try again.'); return; }
    $('go').disabled = true; $('prog').hidden = false; $('prog').value = 0; msg('Starting…');
    var worker, which = queue.length > 1 && $('all').checked ? queue.map(function (_, n) { return n; }) : [cur], parts = [], allWords = [], confs = [], stage = '';
    try {
      worker = await window.Tesseract.createWorker(O.langString(chosen), 1, { logger: function (m) { if (typeof m.progress === 'number') $('prog').value = m.progress; if (m.status) msg(stage + m.status.replace(/^./, function (c) { return c.toUpperCase(); }) + '…'); } });
      for (var k = 0; k < which.length; k++) {
        if (which.length > 1) { pick(which[k]); stage = 'Image ' + (k + 1) + ' of ' + which.length + ': '; }
        var r = await worker.recognize($('view'), box ? { rectangle: { left: box.x, top: box.y, width: box.w, height: box.h } } : {}, { text: true, blocks: true });
        parts.push(which.length > 1 ? '--- ' + name + ' ---\n' + (r.data.text || '') : (r.data.text || ''));
        allWords = allWords.concat(O.wordsFrom(r.data)); confs.push(r.data.confidence || 0);
      }
      raw = parts.join('\n\n'); words = allWords; show();
      var avg = confs.reduce(function (a, b) { return a + b; }, 0) / (confs.length || 1);
      msg(raw.replace(/--- .* ---/g, '').trim() ? 'Done. Accuracy estimate ' + Math.round(avg) + '%.' : 'No text found. Try another language or the black and white option.');
      if (raw.trim()) remember(name + (which.length > 1 ? ' and ' + (which.length - 1) + ' more' : ''), $('out').value);
    } catch (e) { msg('Reading failed: ' + (e && e.message ? e.message : e)); }
    finally { if (worker) { try { await worker.terminate(); } catch (e) {} } $('go').disabled = false; $('prog').hidden = true; }
  };
  function hist() { try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch (e) { return []; } }
  function remember(n, text) { var h = hist(); h.unshift({ name: n, text: text, at: new Date().toISOString() }); try { localStorage.setItem(HKEY, JSON.stringify(h.slice(0, 10))); } catch (e) {} renderHist(); }
  function renderHist() {
    var h = hist(), ul = $('hist'); ul.innerHTML = ''; $('histCard').hidden = !h.length;
    h.forEach(function (x) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.textContent = x.name; b.onclick = function () { raw = x.text; words = []; show(); window.scrollTo(0, $('result').offsetTop); };
      var sm = document.createElement('small'); sm.textContent = ' · ' + new Date(x.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + O.stats(x.text).words + ' words'; li.appendChild(b); li.appendChild(sm); ul.appendChild(li); });
  }
  function save(n, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = n; document.body.appendChild(a); a.click(); a.remove(); }
  ['gray', 'bw', 'inv'].forEach(function (k) { $(k).addEventListener('change', function () { box = null; paint(); drawSel(); }); });
  $('join').addEventListener('change', show); $('digits').addEventListener('change', show);
  $('rotL').onclick = function () { rot = (rot + 270) % 360; box = null; paint(); drawSel(); };
  $('rotR').onclick = function () { rot = (rot + 90) % 360; box = null; paint(); drawSel(); };
  $('selClear').onclick = function () { box = null; drawSel(); msg('The whole image will be read.'); };
  $('file').addEventListener('change', function () { load($('file').files); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); }); $('drop').addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer) load(e.dataTransfer.files); });
  document.addEventListener('paste', function (e) { var items = (e.clipboardData && e.clipboardData.items) || []; for (var i = 0; i < items.length; i++) if (/^image\//.test(items[i].type)) { load([items[i].getAsFile()]); break; } });
  $('csv').onclick = function () { save(name + '.csv', O.tableCsv($('out').value), 'text/csv;charset=utf-8'); };
  $('vcf').onclick = function () { var c = O.toVCard($('out').value); save((c.name || name).replace(/[^\w\u0600-\u06FF -]+/g, '').trim().replace(/\s+/g, '-') + '.vcf', c.vcf, 'text/vcard'); };
  $('say').onclick = function () {
    if (!window.speechSynthesis) { msg('This browser cannot read text aloud.'); return; }
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); $('say').textContent = 'Read aloud'; return; }
    var u = new SpeechSynthesisUtterance($('out').value); u.lang = O.isRtl($('out').value) ? 'ar' : (chosen[0] === 'mal' ? 'ml-IN' : chosen[0] === 'hin' ? 'hi-IN' : 'en'); u.onend = function () { $('say').textContent = 'Read aloud'; };
    speechSynthesis.speak(u); $('say').textContent = 'Stop reading';
  };
  $('histClear').onclick = function () { try { localStorage.removeItem(HKEY); } catch (e) {} renderHist(); };
  renderHist();
  $('copy').onclick = function () { navigator.clipboard.writeText($('out').value).then(function () { $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy'; }, 1200); }); };
  $('dl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('out').value], { type: 'text/plain;charset=utf-8' })); a.download = name + '.txt'; a.click(); };
})();
