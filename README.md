# Arabic and English checkout kit

Three parts of a checkout that work in Arabic and English, each shown before and after the fix, with its error messages:

1. **Phone number**: one field that takes `+971 50 000 0000`, `050 000 0000` and `٠٥٠ ٠٠٠ ٠٠٠٠`, typed or pasted, and saves the same number.
2. **One-time code**: `123456` and `١٢٣٤٥٦` both work, and so does pasting the whole code.
3. **Total to pay**: the full total sits above the pay button, with every part listed.

| English | العربية |
|---|---|
| ![The phone part in English, before and after](docs/screenshot-en.png) | ![The phone part in Arabic, before and after](docs/screenshot-ar.png) |

Plain HTML, CSS and JavaScript. No build step, no dependencies, and nothing is sent anywhere.
The shop, numbers, codes and prices are examples, not real ones.

## Try it

Download the folder and open `index.html`. The button at the top switches the language, and `index.html?lang=ar` opens in Arabic.

## Use it in your checkout

Copy `checkout-kit.js`. It holds five small functions and touches no page:

```js
normalisePhone("٠٥٠ ٠٠٠ ٠٠٠٠");
// { ok: true, e164: "+971500000000", display: "+971 50 000 0000" }

normalisePhone("050 000");
// { ok: false, reason: "too_short" }

normaliseCode("١٢٣ ٤٥٦");
// { ok: true, code: "123456" }

orderTotal([{ amount: 12000 }, { amount: null }]);
// { amount: 12000, isFinal: false }: delivery is not known yet, so don't call it the total
```

- Save `e164`, and show `display` so the person can check the number.
- Turn each `reason` into a message. `messages.js` has one for each, in both languages.
- Selling in another country? Give its rules as the second argument of `normalisePhone`, as `tests/checkout-kit.test.js` does. The rules in the kit are for mobile numbers in the United Arab Emirates. Numbers from other countries pass when they start with `+` or `00` and have 8 to 15 digits.
- The functions check the shape of a number, not whether it is in use. Run the same check on your server too.

For the fields, copy the HTML of an "After" card from `index.html` and the `.number-input` rule from `styles.css`.

**CodePen:** paste the body of `index.html` without its `<script>` lines, then `styles.css`, then `checkout-kit.js`, `matrix.js`, `messages.js` and `page.js` in that order, in the JS panel.

## What is easy to miss

- **`\d` and `Number()` don't read `١٢٣`.** In JavaScript, `/\d/` matches 0 to 9 only and `Number("١٢٣")` is `NaN`. Change the digits first.
- **There are two sets.** Arabic keyboards can type `٠١٢٣٤٥٦٧٨٩`, Persian and Urdu ones can type `۰۱۲۳۴۵۶۷۸۹`. Some look the same and are different characters.
- **`type="number"` is for amounts, not for codes and phone numbers.** Chrome and Safari drop `١٢٣` from it, and read as a number, `012345` loses its first 0. Use `type="tel"` for the phone, and `type="text"` with `inputmode="numeric"` for the code.
- **`maxlength="6"` cuts a pasted `123 456`.** Let the paste in, clean it, then count.
- **Numbers need their own direction.** On an Arabic page, `+971 50 000 0000` shows with its groups swapped and the plus on the wrong end. `dir="ltr"` fixes that, but not `٠٥٠ ٠٠٠ ٠٠٠٠`: in a sentence, and in a field in Chrome, its groups still swap around the spaces. `unicode-bidi: bidi-override` on the field, or `<bdo dir="ltr">` in a sentence, fixes both.
- **Pasted numbers can carry hidden characters**, such as direction marks and no-break spaces. The kit removes them.

## Test matrix

Try these in your own checkout, typed and pasted. `matrix.js` has the full list, the page shows it, and the tests run it.

| Part | Type or paste | What should happen |
|---|---|---|
| Phone | `050 000 0000` | Saved as +971500000000 |
| Phone | `+971 50 000 0000` | The same number, and 971 is there once |
| Phone | `00971500000000` | The same number |
| Phone | `٠٥٠ ٠٠٠ ٠٠٠٠` | The same number |
| Phone | `+966 50 000 0000` | Saved as +966500000000 |
| Phone | `050 000` | "This number is too short", and the text stays in the field |
| Phone | `04 000 0000` | It asks for a mobile number |
| Code | `123456` | Accepted |
| Code | `١٢٣٤٥٦` | Accepted |
| Code | `123 456` | Accepted |
| Code | `012345` | Read as 012345, with its 0 |
| Code | `12345` | It says that digits are missing |
| Total | Open the basket | The total, with delivery and fees, is in view before the pay button |
| Total | Change where it is delivered | The total and the amount on the pay button change together |
| Total | Leave the place empty | The page says what is missing, and does not call the sum a total |

To run the tests you need Node.js 20 or newer:

```bash
npm test
```

## Guidelines behind it

- Phone: "Let users enter phone numbers in whatever format is familiar to them." [GOV.UK Design System, Phone numbers](https://design-system.service.gov.uk/patterns/phone-numbers/)
- Code: "Let the user enter the code in whatever format is familiar to them." [GOV.UK Design System, Confirm a phone number](https://design-system.service.gov.uk/patterns/confirm-a-phone-number/)
- Code: "A service that requires manual transcription of a verification code is not compliant." [W3C, Understanding WCAG 2.2, Accessible Authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html)
- Digits: numbers are written from left to right inside Arabic text. [W3C, Arabic & Persian Layout Requirements](https://www.w3.org/TR/alreq/)
- Total: where a running total gives the price, it should be clearly visible and include the delivery charge that has to be paid. This is guidance for the United Kingdom, section 5.18. Check the rules where you sell. [Competition and Markets Authority, Price transparency (CMA209)](https://www.gov.uk/government/publications/price-transparency-cma209)
- The shape of a UAE mobile number: [ITU, national numbering plan of the United Arab Emirates](https://www.itu.int/oth/T02020000DC)

## بالعربية

ثلاثة أجزاء من صفحة الدفع تعمل بالعربية والإنجليزية، وكل جزء قبل الإصلاح وبعده، مع رسائل الخطأ:

- **رقم الهاتف:** حقل واحد يقبل الرقم مع رمز الدولة أو بدونه، بالكتابة أو اللصق، بأرقام 123 أو ١٢٣.
- **رمز التحقق:** يقبل الرمز بأرقام 123 أو ١٢٣، ويقبل لصقه كاملًا.
- **المبلغ الإجمالي:** يظهر كاملًا فوق زر الدفع، مع التوصيل والرسوم.

نزّل المجلد وافتح `index.html?lang=ar`. انسخ `checkout-kit.js` إلى مشروعك، ورسائل الخطأ بالعربية في `messages.js`. المتجر والأرقام والرموز والأسعار أمثلة غير حقيقية.

وجدت مشكلة؟ أرسلها من صفحة Issues، بدون أرقام هواتف أو رموز حقيقية.

## Found a problem?

Open an issue and say what you typed, what happened and what should have happened. Never post a real phone number or a live code.

## Licence

MIT, Zaer LLC. Copy it, change it, sell with it.

Made by [Zaer](https://zaer.ai), usability testing in Arabic and English.
