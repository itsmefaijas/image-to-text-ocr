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
  assert.deepEqual(O.extract('Paid RO 5.250 and 3.000 RO, not Rs 50 or ₹40').amounts, ['RO 5.250', '3.000 RO']);
  assert.equal(O.isRtl('فاتورة ضريبية رقم 12'), true); assert.equal(O.isRtl('Invoice'), false);
  assert.deepEqual(O.stats('a b\nc'), { chars: 5, words: 3, lines: 2 });
});

test('crop box and digits', () => {
  assert.deepEqual(O.cropBox(120, 80, 20, 10, 100, 100), { x: 20, y: 10, w: 80, h: 70 });
  assert.equal(O.cropBox(5, 5, 9, 9, 100, 100), null);
  assert.equal(O.latinDigits('المبلغ ١٢٫٥٠٠ ر.ع ۴۵'), 'المبلغ 12.500 ر.ع 45');
});

test('table to CSV', () => {
  assert.equal(O.tableCsv('Item   Qty  Price\nKarak tea  2  0.400\nCake, slice\t1\t1.000'), 'Item,Qty,Price\nKarak tea,2,0.400\n"Cake, slice",1,1.000\n');
});

test('receipt facts', () => {
  const r = O.receipt('LULU HYPERMARKET\nVATIN OM1100012345\n27/12/2026 18:42\nMilk 1L   0.650\nBread   0.300\nSub Total   0.905\nVAT 5%   0.045\nTOTAL   0.950\nCash  1.000');
  assert.equal(r.total, 0.95); assert.equal(r.totalFromLabel, true); assert.equal(r.vat, 0.045); assert.equal(r.date, '2026-12-27');
  const n = O.receipt('Shop\nA 2.000\nB 13.500\n2027-01-05'); assert.equal(n.total, 13.5); assert.equal(n.totalFromLabel, false); assert.equal(n.date, '2027-01-05');
  assert.equal(O.receipt('الإجمالي ١٫٢٥٠').total, 1.25);
});

test('business card to vCard', () => {
  const c = O.toVCard('Faijas Thacharakkal\nFounder\nSample Trading LLC\n+968 9123 4567\nfaijas@example.com\nwww.example.com');
  assert.equal(c.name, 'Faijas Thacharakkal'); assert.equal(c.org, 'Sample Trading LLC'); assert.equal(c.title, 'Founder');
  assert.match(c.vcf, /^BEGIN:VCARD\r\nVERSION:3\.0\r\nFN:Faijas Thacharakkal\r\nN:Thacharakkal;Faijas;;;\r\n/);
  assert.match(c.vcf, /TEL;TYPE=CELL:\+96891234567/); assert.match(c.vcf, /URL:https:\/\/www\.example\.com/);
});

test('unsure words', () => {
  assert.deepEqual(O.unsure([{ text: 'Hello', confidence: 95 }, { text: 'Wor1d', confidence: 41.4 }, { text: '—', confidence: 10 }]), [{ text: 'Wor1d', confidence: 41 }]);
});
test('words from v5 and v6+ results', () => {
  const w = { text: 'Hi', confidence: 40 };
  assert.deepEqual(O.wordsFrom({ words: [w] }), [w]);
  assert.deepEqual(O.wordsFrom({ blocks: [{ paragraphs: [{ lines: [{ words: [w, w] }] }] }] }), [w, w]);
  assert.deepEqual(O.wordsFrom({ blocks: null }), []); assert.deepEqual(O.wordsFrom(null), []);
});
