// Runs the demo page. To reuse the kit you need checkout-kit.js; this file shows how to wire it to a form.

const SAMPLE_PHONE = "050 000 0000";
const SAMPLE_CODE = "123456";

// Amounts are in fils.
const ITEMS = 12000;
const SERVICE_FEE = 500;
const DELIVERY = { dubai: 2000, sharjah: 2500, "abu-dhabi": 3000 };

const ERROR_STATES = {
  phone: [
    { reason: "empty", value: "" },
    { reason: "too_short", value: "050 000" },
    { reason: "too_long", value: "050 000 0000 00" },
    { reason: "not_digits", value: "050 abc" },
    { reason: "not_mobile", value: "04 000 0000" },
    { reason: "check_country", value: "+966 50" },
  ],
  code: [
    { reason: "empty", value: "" },
    { reason: "too_short", value: "12345" },
    { reason: "too_long", value: "1234567" },
    { reason: "not_digits", value: "12a456" },
    { reason: "wrong", value: "654321" },
    { reason: "expired", value: "123456" },
  ],
  total: [
    { reason: "no_place", place: "" },
    { reason: "delivery_failed", place: "dubai" },
  ],
};

const byId = (id) => document.getElementById(id);

let language = "en";
const words = () => MESSAGES[language];
const money = (fils) => formatMoney(fils, language);

/** An element with the given text or children. */
function make(tag, ...children) {
  const element = document.createElement(tag);
  element.append(...children);
  return element;
}

/** A phone number or a code. <bdo dir="ltr"> keeps its digits from left to right inside Arabic text. */
function number(text) {
  const element = make("bdo", text);
  element.dir = "ltr";
  return element;
}

/** Puts a message into an element, with its {placeholders} filled. No message empties it. */
function say(element, message = "", values = {}) {
  const pieces = message.split(/(\{\w+\})/).map((piece) => {
    const name = piece.match(/^\{(\w+)\}$/)?.[1];
    if (!name) return piece;
    return name === "number" ? number(values.number) : make("bdi", values[name]);
  });
  element.replaceChildren(...pieces);
}

function showResult(form, message, values, isWrong = false) {
  const result = form.querySelector(".result");
  result.classList.toggle("is-wrong", isWrong);
  say(result, message, values);
}

/** Shows an error under its field, and ties it to the field for screen readers. */
function showError(field, message, values) {
  const error = field.form.querySelector(".error");
  field.setAttribute("aria-invalid", "true");
  say(error, message, values);
}

function clearForm(form) {
  for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");
  say(form.querySelector(".error"));
  showResult(form);
}

/** Runs a form's check when it is sent, and forgets the old answer when the person types again. */
function wire(form, check) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!check()) form.querySelector("[aria-invalid]")?.focus();
  });
  form.addEventListener("input", () => clearForm(form));
}

// 1. Phone number

function checkPhoneBefore() {
  const form = byId("phone-before");
  const field = byId("phone-before-input");
  clearForm(form);
  // The mistake: every sign except 0 to 9 is dropped, and the picked country code goes in front of what is left.
  const digits = field.value.replace(/[^0-9]/g, "");
  if (!digits) {
    showError(field, words().phone.refused);
    return false;
  }
  const saved = byId("phone-before-country").value + digits;
  const isRight = saved === normalisePhone(field.value).e164;
  showResult(form, isRight ? words().phone.sent : words().phone.wrongNumber, { number: saved }, !isRight);
  return true;
}

function checkPhoneAfter() {
  const form = byId("phone-after");
  const field = byId("phone-after-input");
  clearForm(form);
  const phone = normalisePhone(field.value);
  if (!phone.ok) {
    showError(field, words().phone[phone.reason], { number: SAMPLE_PHONE });
    return false;
  }
  // Save phone.e164. Show phone.display, so the person can check it.
  showResult(form, words().phone.sent, { number: phone.display });
  return true;
}

// 2. One-time code

const codeBoxes = Array.from({ length: SAMPLE_CODE.length }, () => {
  const box = document.createElement("input");
  box.type = "text";
  box.maxLength = 1;
  box.autocomplete = "off";
  box.setAttribute("aria-describedby", "code-before-error");
  return box;
});

/** The mistake: each box takes one sign, and only 0 to 9. */
function fillBox(box, text) {
  box.value = text.slice(0, 1).replace(/[^0-9]/, "");
  if (!box.value && text) showError(box, words().code.refused);
  if (box.value && document.activeElement === box) codeBoxes[codeBoxes.indexOf(box) + 1]?.focus();
}

function checkCodeBefore() {
  clearForm(byId("code-before"));
  if (codeBoxes.map((box) => box.value).join("") !== SAMPLE_CODE) {
    showError(codeBoxes.find((box) => !box.value) ?? codeBoxes[0], words().code.refused);
    return false;
  }
  showResult(byId("code-before"), words().code.confirmed);
  return true;
}

function checkCodeAfter() {
  const form = byId("code-after");
  const field = byId("code-after-input");
  clearForm(form);
  const entered = normaliseCode(field.value, SAMPLE_CODE.length);
  // In a real checkout your server compares the code.
  const problem = entered.ok ? entered.code !== SAMPLE_CODE && "wrong" : entered.reason;
  if (problem) {
    showError(field, words().code[problem]);
    return false;
  }
  showResult(form, words().code.confirmed);
  return true;
}

// 3. Total to pay

/** Fills a list of parts. An amount of null reads as "not known yet". */
function showParts(list, parts, totalLabel, total) {
  const rows = parts.map(({ label, amount }) => {
    return make("div", make("dt", label), make("dd", amount === null ? words().total.unknown : money(amount)));
  });
  const totalRow = make("div", make("dt", totalLabel), make("dd", money(total)));
  totalRow.className = "total-row";
  list.replaceChildren(...rows, totalRow);
}

function partsFor(place) {
  const text = words().total;
  return [
    { label: text.items, amount: ITEMS },
    { label: text.delivery, amount: DELIVERY[place] ?? null },
    { label: text.fee, amount: SERVICE_FEE },
  ];
}

function showTotalBefore() {
  const text = words().total;
  const parts = partsFor("dubai");
  const total = orderTotal(parts).amount;
  showParts(byId("total-before-basket"), [parts[0]], text.basketTotal, ITEMS);
  showParts(byId("total-before-parts"), parts, text.total, total);
  say(byId("total-before-surprise"), text.surprise, { money: money(total - ITEMS) });
}

function showTotalAfter() {
  const text = words().total;
  const parts = partsFor(byId("total-after-place").value);
  const total = orderTotal(parts);
  showParts(byId("total-after-parts"), parts, total.isFinal ? text.total : text.soFar, total.amount);
  const button = byId("total-after").querySelector(".pay-button");
  say(button, total.isFinal ? text.pay : text.payUnknown, { money: money(total.amount) });
  return total;
}

function changePlace() {
  const place = byId("total-after-place");
  const total = showTotalAfter();
  if (!total.isFinal) return;
  const name = place.selectedOptions[0].textContent;
  showResult(byId("total-after"), words().total.changed, { place: name, money: money(total.amount) });
}

function checkTotalAfter() {
  clearForm(byId("total-after"));
  if (!showTotalAfter().isFinal) {
    showError(byId("total-after-place"), words().total.no_place);
    return false;
  }
  showResult(byId("total-after"), words().total.paid);
  return true;
}

// Error states and the test matrix

function showErrorStates(part) {
  const items = ERROR_STATES[part].map(({ reason, value, place }) => {
    const label = make("span", words().states.field[part]);
    label.className = "state-label";
    const option = place !== undefined && byId("total-after-place").querySelector(`[value="${place}"]`).textContent;
    const box = make("span", option || number(value));
    box.className = "state-value";
    const error = make("span");
    error.className = "error";
    say(error, words()[part][reason], { number: SAMPLE_PHONE });
    return make("li", label, box, error);
  });
  const list = make("ul", ...items);
  list.className = "state-list";
  document.querySelector(`[data-states="${part}"]`).replaceChildren(make("h3", words().states.title), list);
}

/** One table of the matrix. read() is the kit's function, and key names what it gives back: e164 or code. */
function showMatrix(table, cases, read, key, messages) {
  const text = words().matrix;
  const heads = [text.about, text.input, text.expected, text.result].map((head) => {
    const cell = make("th", head);
    cell.scope = "col";
    return cell;
  });
  const rows = cases.map(({ input, expect, about }) => {
    const answer = read(input);
    const works = answer[key] === expect[key] && answer.reason === expect.reason;
    const name = make("th", about[language]);
    name.scope = "row";
    const expected = make("td");
    if (expect[key]) expected.append(`${text.accepted} `, number(expect[key]));
    else say(expected, messages[expect.reason], { number: SAMPLE_PHONE });
    const result = make("td", works ? text.works : text.broken);
    result.className = works ? "is-right" : "is-broken";
    return make("tr", name, make("td", input ? number(input) : text.nothing), expected, result);
  });
  table.replaceChildren(make("thead", make("tr", ...heads)), make("tbody", ...rows));
}

// Language

function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
  for (const element of document.querySelectorAll("[data-ar]")) {
    element.dataset.en ??= element.textContent;
    element.textContent = element.dataset[next];
  }
  for (const element of document.querySelectorAll("[data-ar-label]")) {
    element.dataset.enLabel ??= element.getAttribute("aria-label");
    element.setAttribute("aria-label", element.dataset[`${next}Label`]);
  }
  for (const button of document.querySelectorAll("[data-language]")) {
    button.setAttribute("aria-pressed", String(button.dataset.language === next));
  }
  document.title = document.querySelector(".kit-name").textContent;

  codeBoxes.forEach((box, index) => {
    box.setAttribute("aria-label", words().code.box.replace("{code}", index + 1));
  });
  document.querySelectorAll("form").forEach(clearForm);
  showTotalBefore();
  showTotalAfter();
  Object.keys(ERROR_STATES).forEach(showErrorStates);
  showMatrix(byId("matrix-phone"), PHONE_CASES, normalisePhone, "e164", words().phone);
  showMatrix(byId("matrix-code"), CODE_CASES, normaliseCode, "code", words().code);
}

// Start

document.querySelector(".boxes").append(...codeBoxes);
for (const box of codeBoxes) box.addEventListener("input", () => fillBox(box, box.value));

wire(byId("phone-before"), checkPhoneBefore);
wire(byId("phone-after"), checkPhoneAfter);
wire(byId("code-before"), checkCodeBefore);
wire(byId("code-after"), checkCodeAfter);
wire(byId("total-after"), checkTotalAfter);
byId("total-after-place").addEventListener("change", changePlace);

byId("code-resend").addEventListener("click", () => {
  clearForm(byId("code-after"));
  byId("code-after-input").value = "";
  showResult(byId("code-after"), words().code.resent);
});

byId("total-before-continue").addEventListener("click", (event) => {
  const last = byId("total-before-last");
  last.hidden = !last.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!last.hidden));
});

for (const button of document.querySelectorAll("[data-phone-sample]")) {
  button.addEventListener("click", () => {
    byId("phone-before-input").value = button.dataset.phoneSample;
    byId("phone-after-input").value = button.dataset.phoneSample;
    checkPhoneBefore();
    checkPhoneAfter();
  });
}

for (const button of document.querySelectorAll("[data-code-sample]")) {
  button.addEventListener("click", () => {
    codeBoxes.forEach((box) => (box.value = ""));
    fillBox(codeBoxes[0], button.dataset.codeSample);
    byId("code-after-input").value = button.dataset.codeSample;
    checkCodeBefore();
    checkCodeAfter();
  });
}

for (const button of document.querySelectorAll("[data-language]")) {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
}

// index.html?lang=ar opens in Arabic.
setLanguage(new URLSearchParams(location.search).get("lang") === "ar" ? "ar" : "en");
