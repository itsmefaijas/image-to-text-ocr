(function () {
  'use strict';
  var O = window.OcrText, $ = function (id) { return document.getElementById(id); }, img = null, raw = '', name = 'image', KEY = 'ocr-langs';
  var chosen = ['eng']; try { chosen = JSON.parse(localStorage.getItem(KEY)) || chosen; } catch (e) {}
  O.LANGS.forEach(function (l) {
    var lab = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.value = l[0]; c.checked = chosen.indexOf(l[0]) >= 0;
    c.onchange = function () { chosen = Array.prototype.filter.call($('langs').querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }); try { localStorage.setItem(KEY, JSON.stringify(chosen)); } catch (e) {} };
    lab.appendChild(c); lab.appendChild(document.createTextNode(' ' + l[1])); $('langs').appendChild(lab);
  });
  function msg(t) { $('msg').textContent = t; }
  function paint() {
    if (!img) return;
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = $('gray').checked ? O.scaleFor(w, h) : 1, cv = $('view');
    cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.hidden = false;
    var g = cv.getContext('2d'); if (!g) return; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height);
    if ($('gray').checked || $('bw').checked || $('inv').checked) { var d = g.getImageData(0, 0, cv.width, cv.height); O.prep(d.data, { invert: $('inv').checked, threshold: $('bw').checked ? 'auto' : null }); g.putImageData(d, 0, 0); }
  }
  function load(file) {
    if (!file || !/^image\//.test(file.type)) { msg('Please choose an image.'); return; }
    name = (file.name || 'pasted').replace(/\.[^.]+$/, '');
    var i = new Image(); i.onload = function () { img = i; paint(); $('go').disabled = false; msg('Image ready. Tick the languages, then Read text.'); }; i.src = URL.createObjectURL(file);
  }
  function show() {
    var t = O.tidy(raw, $('join').checked); $('out').value = t; $('out').dir = O.isRtl(t) ? 'rtl' : 'ltr';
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
    var worker;
    try {
      worker = await window.Tesseract.createWorker(O.langString(chosen), 1, { logger: function (m) { if (typeof m.progress === 'number') $('prog').value = m.progress; if (m.status) msg(m.status.replace(/^./, function (c) { return c.toUpperCase(); }) + '…'); } });
      var r = await worker.recognize($('view'));
      raw = r.data.text || ''; show(); msg(raw.trim() ? 'Done. Accuracy estimate ' + Math.round(r.data.confidence || 0) + '%.' : 'No text found. Try another language or the black and white option.');
    } catch (e) { msg('Reading failed: ' + (e && e.message ? e.message : e)); }
    finally { if (worker) { try { await worker.terminate(); } catch (e) {} } $('go').disabled = false; $('prog').hidden = true; }
  };
  ['gray', 'bw', 'inv'].forEach(function (k) { $(k).addEventListener('change', paint); });
  $('join').addEventListener('change', show);
  $('file').addEventListener('change', function () { load($('file').files[0]); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); }); $('drop').addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer) load(e.dataTransfer.files[0]); });
  document.addEventListener('paste', function (e) { var items = (e.clipboardData && e.clipboardData.items) || []; for (var i = 0; i < items.length; i++) if (/^image\//.test(items[i].type)) { load(items[i].getAsFile()); break; } });
  $('copy').onclick = function () { navigator.clipboard.writeText($('out').value).then(function () { $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy'; }, 1200); }); };
  $('dl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('out').value], { type: 'text/plain;charset=utf-8' })); a.download = name + '.txt'; a.click(); };
})();
