// The parts to copy into your own checkout. Plain functions: no page, no network, no dependencies.

// What tells two phone rules apart. Change these for another country.
const HOME_COUNTRY = { code: "971", trunkPrefix: "0", mobileStart: "5", nationalLength: 9 };

// An international number has at most 15 digits (ITU-T E.164). Shorter than 8 is almost surely a typo.
const INTERNATIONAL_LENGTH = { min: 8, max: 15 };

// Text direction marks, zero-width characters and the byte order mark. They come along with a paste and can't be seen.
const INVISIBLE = /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

// Spaces, brackets, dots, slashes and every common dash.
const SEPARATORS = /[\s().\/\-\u2010-\u2015\u2212]/g;

/** Turns ٠١٢٣٤٥٦٧٨٩ and ۰۱۲۳۴۵۶۷۸۹ into 0123456789. Everything else stays as it is. */
function toWesternDigits(text) {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
}

/** The text with Western digits only, and without separators or hidden characters. */
function clean(text) {
  return toWesternDigits(String(text ?? ""))
    .replace(INVISIBLE, "")
    .replace(SEPARATORS, "");
}

/**
 * Reads a mobile number however it was typed or pasted.
 *
 * Returns { ok: true, e164: "+971500000000", display: "+971 50 000 0000" },
 * or { ok: false, reason }, where reason is one of:
 * "empty", "not_digits", "too_short", "too_long", "not_mobile", "check_country".
 *
 * It checks the shape of the number only. Sending a code is what proves that the number works.
 */
function normalisePhone(text, home = HOME_COUNTRY) {
  const cleaned = clean(text);
  if (cleaned === "") return { ok: false, reason: "empty" };
  // A plus can land at the end when a number is copied out of a right-to-left page.
  if (!/^\+?\d+\+?$/.test(cleaned)) return { ok: false, reason: "not_digits" };

  let digits = cleaned.replaceAll("+", "");
  let isInternational = cleaned.includes("+");
  if (!isInternational && digits.startsWith("00")) {
    digits = digits.slice(2);
    isInternational = true;
  }

  if (digits.startsWith(home.code)) return readHomeNumber(digits.slice(home.code.length), home);
  if (isInternational) return readOtherCountry(digits);
  return readHomeNumber(digits, home);
}

function readHomeNumber(digits, home) {
  // Handles 050..., +971 50... and +971 (0)50...
  const national = digits.startsWith(home.trunkPrefix) ? digits.slice(home.trunkPrefix.length) : digits;
  if (national !== "" && !national.startsWith(home.mobileStart)) return { ok: false, reason: "not_mobile" };
  if (national.length < home.nationalLength) return { ok: false, reason: "too_short" };
  if (national.length > home.nationalLength) return { ok: false, reason: "too_long" };

  const groups = [national.slice(0, 2), national.slice(2, 5), national.slice(5)];
  return { ok: true, e164: `+${home.code}${national}`, display: `+${home.code} ${groups.join(" ")}` };
}

function readOtherCountry(digits) {
  const fits = digits.length >= INTERNATIONAL_LENGTH.min && digits.length <= INTERNATIONAL_LENGTH.max;
  // No country code starts with 0.
  if (!fits || digits.startsWith("0")) return { ok: false, reason: "check_country" };
  return { ok: true, e164: `+${digits}`, display: `+${digits}` };
}

/**
 * Reads a one-time code however it was typed or pasted.
 *
 * Returns { ok: true, code: "123456" }, or { ok: false, reason }, where reason is one of:
 * "empty", "not_digits", "too_short", "too_long".
 *
 * The code stays text: as a number, 012345 would lose its first 0.
 */
function normaliseCode(text, length = 6) {
  const code = clean(text);
  if (code === "") return { ok: false, reason: "empty" };
  if (!/^\d+$/.test(code)) return { ok: false, reason: "not_digits" };
  if (code.length < length) return { ok: false, reason: "too_short" };
  if (code.length > length) return { ok: false, reason: "too_long" };
  return { ok: true, code };
}

/**
 * Adds up what the person will pay. Amounts are whole fils (100 fils = 1 dirham), so no cent goes missing.
 *
 * A part that is not known yet has the amount null. Then isFinal is false: show what is missing,
 * and don't call the sum the total.
 */
function orderTotal(parts) {
  return {
    amount: parts.reduce((sum, part) => sum + (part.amount ?? 0), 0),
    isFinal: parts.every((part) => part.amount !== null),
  };
}

/** 14500 becomes "AED 145.00" in English and "145.00 درهم" in Arabic. */
function formatMoney(fils, language) {
  const amount = (fils / 100).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return language === "ar" ? `${amount} درهم` : `AED ${amount}`;
}

// Lets Node's tests load this file. A browser skips it.
if (typeof module !== "undefined") {
  module.exports = { toWesternDigits, normalisePhone, normaliseCode, orderTotal, formatMoney };
}
