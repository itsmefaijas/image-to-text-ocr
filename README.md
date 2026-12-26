# Image to Text (OCR)

Copy text out of photos, screenshots, receipts, ID-free documents and business cards, right in the browser. Works for English, Arabic, Malayalam, Hindi, Tamil, Urdu, Bengali, Filipino and more, and you can mix languages in one image.

**Live demo:** https://itsmefaijas.github.io/image-to-text-ocr/

## Features

- Choose, drag in or paste (Ctrl+V) a screenshot
- Pick one or more languages; Arabic results switch to right-to-left
- Clean-up options: grayscale and upscale small text, black and white for faded receipts (Otsu threshold), invert for dark-mode screenshots
- Tidy output (joins words broken across lines), optional paragraph mode, copy or download as `.txt`
- Finds emails, phone numbers, websites and amounts (OMR, AED, SAR, INR…) in the text

## Privacy

The image is processed on your device. The OCR engine ([Tesseract.js](https://github.com/naptha/tesseract.js) 5.1.1, Apache-2.0) and the language files load from the jsDelivr CDN the first time and are cached by the browser.

## Use the helpers

```js
const OcrText = require('./text.js');
OcrText.extract('Call +968 9123 4567, mail a@b.om'); // { phones: ['+96891234567'], emails: ['a@b.om'], ... }
```

## Run locally

Open `index.html` (internet needed the first time for the OCR engine). Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
