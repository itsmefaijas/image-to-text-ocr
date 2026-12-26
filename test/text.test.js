const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../text.js');
test('languages and scaling', () => {
  assert.equal(O.langString(['eng', 'ara', 'xx']), 'eng+ara'); assert.equal(O.langString([]), 'eng');
  assert.equal(O.scaleFor(800, 600), 2.5); assert.equal(O.scaleFor(4000, 3000), 1); assert.equal(O.scaleFor(300, 200), 3);
});
test('image prep', () => {
  const px = new Uint8ClampedArray([10, 10, 10, 255, 240, 240, 240, 255, 20, 20, 20, 255, 230, 230, 230, 255]);
  const r = O.prep(px, { threshold: 'auto' }); assert.ok(r.threshold >= 20 && r.threshold < 230);
  assert.deepEqual([px[0], px[4], px[8], px[12]], [0, 255, 0, 255]);
  const q = new Uint8ClampedArray([255, 0, 0, 255]); O.prep(q, { invert: true }); assert.equal(q[0], 179);
});
test('tidy, extract, direction', () => {
  assert.equal(O.tidy('Hello  wor-\nld\nnext line\n\n\nPara two  '), 'Hello world\nnext line\n\nPara two');
  assert.equal(O.tidy('a\nb\n\nc', true), 'a b\n\nc');
  const card = 'Faijas T.\nSample Trading LLC\nM: +968 9123 4567  Tel 00971 4 123 4567\nfaijas@Example.com  www.example.com\nTotal OMR 12.500, invoice 2026';
  const e = O.extract(card);
  assert.deepEqual(e.emails, ['faijas@example.com']); assert.deepEqual(e.urls, ['www.example.com']);
  assert.deepEqual(e.phones, ['+96891234567', '+97141234567']); assert.deepEqual(e.amounts, ['OMR 12.500']);
  assert.equal(O.isRtl('فاتورة ضريبية رقم 12'), true); assert.equal(O.isRtl('Invoice'), false);
  assert.deepEqual(O.stats('a b\nc'), { chars: 5, words: 3, lines: 2 });
});
