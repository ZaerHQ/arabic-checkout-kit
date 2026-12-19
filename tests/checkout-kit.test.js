const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

const { toWesternDigits, normalisePhone, normaliseCode, orderTotal, formatMoney } = require("../checkout-kit.js");
const { PHONE_CASES, CODE_CASES } = require("../matrix.js");

describe("toWesternDigits", () => {
  it("turns both other sets of digits into Western ones", () => {
    assert.equal(toWesternDigits("٠١٢٣٤٥٦٧٨٩"), "0123456789");
    assert.equal(toWesternDigits("۰۱۲۳۴۵۶۷۸۹"), "0123456789");
  });

  it("leaves letters, signs and Western digits alone", () => {
    assert.equal(toWesternDigits("+971 abc رمز 5"), "+971 abc رمز 5");
  });
});

describe("normalisePhone, the test matrix", () => {
  for (const { input, expect, about } of PHONE_CASES) {
    it(`${about.en}: ${JSON.stringify(input)}`, () => {
      const { ok, e164, reason } = normalisePhone(input);
      assert.equal(ok, "e164" in expect);
      assert.equal(e164, expect.e164);
      assert.equal(reason, expect.reason);
    });
  }
});

describe("normalisePhone", () => {
  it("gives a spaced form to show to the person", () => {
    assert.equal(normalisePhone("0500000000").display, "+971 50 000 0000");
  });

  it("never doubles the country code", () => {
    assert.equal(normalisePhone(normalisePhone("+971500000000").e164).e164, "+971500000000");
  });

  it("refuses a number whose country code is already there twice", () => {
    assert.equal(normalisePhone("+971971500000000").ok, false);
  });

  it("refuses a plus in the middle, and an international number that starts with 0", () => {
    assert.equal(normalisePhone("050+0000000").reason, "not_digits");
    assert.equal(normalisePhone("+0500000000").reason, "check_country");
  });

  it("reads another country's rules when they are given", () => {
    const saudiArabia = { code: "966", trunkPrefix: "0", mobileStart: "5", nationalLength: 9 };
    assert.equal(normalisePhone("050 000 0000", saudiArabia).e164, "+966500000000");
  });

  it("takes a missing value as empty", () => {
    assert.equal(normalisePhone(undefined).reason, "empty");
  });
});

describe("normaliseCode, the test matrix", () => {
  for (const { input, expect, about } of CODE_CASES) {
    it(`${about.en}: ${JSON.stringify(input)}`, () => {
      const { ok, code, reason } = normaliseCode(input);
      assert.equal(ok, "code" in expect);
      assert.equal(code, expect.code);
      assert.equal(reason, expect.reason);
    });
  }
});

describe("normaliseCode", () => {
  it("takes another length", () => {
    assert.equal(normaliseCode("١٢٣٤", 4).code, "1234");
  });
});

describe("orderTotal and formatMoney", () => {
  it("adds every part", () => {
    assert.deepEqual(orderTotal([{ amount: 12000 }, { amount: 2000 }, { amount: 500 }]), { amount: 14500, isFinal: true });
  });

  it("is not final while a part is unknown", () => {
    assert.deepEqual(orderTotal([{ amount: 12000 }, { amount: null }]), { amount: 12000, isFinal: false });
  });

  it("counts free delivery as known", () => {
    assert.equal(orderTotal([{ amount: 12000 }, { amount: 0 }]).isFinal, true);
  });

  it("writes the amount in both languages", () => {
    assert.equal(formatMoney(14500, "en"), "AED 145.00");
    assert.equal(formatMoney(14500, "ar"), "145.00 درهم");
    assert.equal(formatMoney(123456700, "en"), "AED 1,234,567.00");
  });
});
