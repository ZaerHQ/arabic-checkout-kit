// The test matrix. The page shows these rows and checks them, and tests/ runs the same ones in Node.
// Every number and code is an example. In "expect", a value means "accepted as", a reason means "refused because".

const PHONE_CASES = [
  { input: "050 000 0000", expect: { e164: "+971500000000" }, about: { en: "Local, with spaces", ar: "رقم محلي مع مسافات" } },
  { input: "0500000000", expect: { e164: "+971500000000" }, about: { en: "Local, no spaces", ar: "رقم محلي بدون مسافات" } },
  { input: "500000000", expect: { e164: "+971500000000" }, about: { en: "Local, without the first 0", ar: "رقم محلي بدون الصفر الأول" } },
  { input: "+971 50 000 0000", expect: { e164: "+971500000000" }, about: { en: "International, pasted", ar: "رقم دولي ملصوق" } },
  { input: "00971500000000", expect: { e164: "+971500000000" }, about: { en: "International, with 00", ar: "رقم دولي مع 00 في أوله" } },
  { input: "971500000000", expect: { e164: "+971500000000" }, about: { en: "International, no plus", ar: "رقم دولي بدون +" } },
  { input: "+971 (0)50-000-0000", expect: { e164: "+971500000000" }, about: { en: "With brackets and dashes", ar: "مع أقواس وشرطات" } },
  { input: "٠٥٠ ٠٠٠ ٠٠٠٠", expect: { e164: "+971500000000" }, about: { en: "Local, in ٠١٢٣ digits", ar: "رقم محلي بأرقام ٠١٢٣" } },
  { input: "+٩٧١ ٥٠ ٠٠٠ ٠٠٠٠", expect: { e164: "+971500000000" }, about: { en: "International, in ٠١٢٣ digits", ar: "رقم دولي بأرقام ٠١٢٣" } },
  { input: "۰۵۰ ۰۰۰ ۰۰۰۰", expect: { e164: "+971500000000" }, about: { en: "From a Persian or Urdu keyboard", ar: "من لوحة مفاتيح فارسية أو أردية" } },
  { input: "\u202A+971\u00A050\u00A0000\u00A00000\u202C", expect: { e164: "+971500000000" }, about: { en: "Pasted with hidden direction marks", ar: "ملصوق مع علامات اتجاه مخفية" } },
  { input: "971500000000+", expect: { e164: "+971500000000" }, about: { en: "The plus landed at the end", ar: "علامة + في آخر الرقم" } },
  { input: "+966 50 000 0000", expect: { e164: "+966500000000" }, about: { en: "Another country", ar: "رقم من دولة ثانية" } },
  { input: "", expect: { reason: "empty" }, about: { en: "Nothing typed", ar: "حقل فارغ" } },
  { input: "050 000", expect: { reason: "too_short" }, about: { en: "Too short", ar: "رقم ناقص" } },
  { input: "050 000 0000 00", expect: { reason: "too_long" }, about: { en: "Too long", ar: "رقم طويل" } },
  { input: "04 000 0000", expect: { reason: "not_mobile" }, about: { en: "A landline", ar: "رقم هاتف أرضي" } },
  { input: "050 abc", expect: { reason: "not_digits" }, about: { en: "Letters", ar: "حروف" } },
  { input: "+966 50", expect: { reason: "check_country" }, about: { en: "Another country, too short", ar: "رقم ناقص من دولة ثانية" } },
];

const CODE_CASES = [
  { input: "123456", expect: { code: "123456" }, about: { en: "Typed or pasted", ar: "بالكتابة أو اللصق" } },
  { input: "١٢٣٤٥٦", expect: { code: "123456" }, about: { en: "In ٠١٢٣ digits", ar: "بأرقام ٠١٢٣" } },
  { input: "۱۲۳۴۵۶", expect: { code: "123456" }, about: { en: "From a Persian or Urdu keyboard", ar: "من لوحة مفاتيح فارسية أو أردية" } },
  { input: "123 456", expect: { code: "123456" }, about: { en: "Pasted with a space", ar: "ملصوق مع مسافة" } },
  { input: "123-456", expect: { code: "123456" }, about: { en: "Pasted with a dash", ar: "ملصوق مع شرطة" } },
  { input: "\u200F123456\u200F", expect: { code: "123456" }, about: { en: "Pasted with hidden direction marks", ar: "ملصوق مع علامات اتجاه مخفية" } },
  { input: "012345", expect: { code: "012345" }, about: { en: "Starts with 0, and keeps it", ar: "يبدأ بصفر ويبقى الصفر" } },
  { input: "", expect: { reason: "empty" }, about: { en: "Nothing typed", ar: "حقل فارغ" } },
  { input: "12345", expect: { reason: "too_short" }, about: { en: "One digit missing", ar: "ينقصه رقم" } },
  { input: "1234567", expect: { reason: "too_long" }, about: { en: "One digit too many", ar: "فيه رقم زائد" } },
  { input: "12a456", expect: { reason: "not_digits" }, about: { en: "A letter inside", ar: "فيه حرف" } },
];

// Lets Node's tests load this file. A browser skips it.
if (typeof module !== "undefined") {
  module.exports = { PHONE_CASES, CODE_CASES };
}
