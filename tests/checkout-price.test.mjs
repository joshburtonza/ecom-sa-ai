// A buyer who arrived on a Black Friday link used to see the full price at the
// top of the checkout and the discounted total only far down the form, behind a
// button labelled "Continue to Stitch". These tests pin what replaced that: the
// headline shows the price this buyer pays, the button states the amount, and
// the page says what happens after paying.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script = readFileSync('revamp/storefront.js', 'utf8');
const pricing = script.slice(0, script.indexOf('function valueStack('));
const checkout = script.slice(script.indexOf('async function setupMemberCheckout('), script.indexOf('function storefrontHtml('));

function page({tier = 'community', search = '', phone = false, payLater = true, saleLater = false} = {}) {
  const node = (extra = {}) => ({dataset: {}, style: {}, children: [], textContent: '', get childNodes() { return this.children; },
    append(...nodes) { this.children.push(...nodes); }, prepend(child) { this.children.unshift(child); },
    after(...nodes) { (this.siblings ??= []).push(...nodes); }, before() {}, remove() { this.removed = true; },
    setAttribute(name, value) { this[name] = value; }, addEventListener() {}, ...extra});
  const notes = [];
  const box = node({
    querySelector() { return this.children.find(child => 'listPrice' in child.dataset && !child.removed); },
    after(note) { notes.push(note); },
    parentNode: {querySelector: () => notes.find(note => !note.removed)},
  });
  const headline = node({closest: () => box});
  const field = value => ({value, required: false, minLength: 2, validationMessage: '', setCustomValidity(message) { this.validationMessage = message; }, addEventListener() {}});
  const name = field('Test Buyer'), email = field('buyer@example.test'), whatsapp = field('');
  const hints = [], consent = {checked: false};
  const pay = node({disabled: true, before(hint) { hints.push(hint); }}), note = node(), total = node();
  const later = () => hints.find(hint => hint.className === 'pay-later-note');
  const fields = {'#member-pay': pay, '#payment-code': field(''), '[data-apply-code]': field(''), '#payment-message': {}, '[data-discount-status]': {}, '[data-checkout-total]': total, '[data-express]': null, '[data-provider-note]': note, '#purchase-consent': consent};
  const moved = [node(), node()], film = node();
  const form = node({dataset: {memberTier: tier}, isConnected: true, elements: {buyer_name: name, email, whatsapp},
    querySelector: selector => fields[selector], checkValidity: () => consent.checked && !name.validationMessage, reportValidity: () => true,
    addEventListener(type, handler) { (this.handlers ??= {})[type] = handler; },
    closest: selector => selector === '.member-checkout' ? {querySelector: () => film} : {querySelector: () => headline}});
  const context = {
    document: {querySelector: () => form, createElement: () => node(), querySelectorAll: () => moved},
    location: {search, hostname: 'ecomsa.store'}, URL, URLSearchParams, AbortSignal,
    window: {matchMedia: () => ({matches: phone}), location: {assign() {}}},
    async fetch(url) {
      const code = new URL(url).searchParams.get('code');
      return Response.json(code
        ? {amount: 180000, list_amount: 300000, pay_later: saleLater, discount: {code, label: '40% off'}}
        : {products: [{tier, provider: 'stitch', amount: 300000, pay_later: payLater}]});
    },
  };
  const ready = runInNewContext(pricing + checkout + ';setupMemberCheckout();', context);
  return {ready, box, headline, notes, pay, note, form, moved, film, consent, name, hints, later, code: fields['#payment-code']};
}

test('a discounted link shows the price to pay at the top, with the full price struck through', async () => {
  const f = page({search: '?code=YOURNEXT40'});
  await f.ready;
  assert.equal(f.headline.textContent, 'R1,800');
  assert.ok('quoted' in f.headline.dataset, 'the catalogue price must not overwrite the quote');
  const [was] = f.box.children;
  assert.equal(was.textContent, 'R3,000');
  assert.equal(f.notes.length, 1);
  assert.equal(f.notes[0].textContent, 'You save R1,200 (40% off). Black Friday price: pay in full by 30 November 2026.');
  assert.equal(f.pay.textContent, 'Pay R1,800 securely');
});

test('a full-price checkout shows one price and no saving', async () => {
  const f = page();
  await f.ready;
  assert.equal(f.headline.textContent, 'R3,000');
  assert.equal(f.box.children.length, 0);
  assert.equal(f.notes.length, 0);
  assert.equal(f.pay.textContent, 'Pay R3,000 securely');
});

test('the page says what happens after paying, in words that fit the product', async () => {
  const journey = f => { const [title, list, ask] = f.note.siblings; return {title: title.textContent, steps: list.children.map(step => step.textContent), ask}; };
  const membership = page();
  await membership.ready;
  const member = journey(membership);
  assert.equal(member.title, 'What happens next');
  assert.equal(member.steps.length, 4);
  assert.match(member.steps[1], /sign-in code arrive.*Nothing within the hour\? Message us\./);
  assert.match(member.steps[2], /My Courses.*one lesson/);
  assert.match(member.steps[3], /Discord and WhatsApp groups when you are stuck\. We reply in about 15 minutes on average\./);
  // Josh is one tap away from the pay button.
  assert.equal(member.ask.children[0].href, 'https://wa.me/27812705358');
  const review = page({tier: 'store-review'});
  await review.ready;
  const reviewSteps = journey(review).steps;
  assert.doesNotMatch(reviewSteps.join(' '), /sign-in code/);
  assert.match(reviewSteps[1], /WhatsApp link/);
  const build = page({tier: 'store'});
  await build.ready;
  const buildSteps = journey(build).steps;
  assert.match(buildSteps[2], /brief and Shopify collaborator access\. Never a password\./);
  assert.match(buildSteps[3], /5 to 7 days from your complete brief \(6 hours with express delivery\), with an update every 2 to 3 days\./);
  assert.match(buildSteps[4], /handover\. The store stays yours\./);
  // The build time is promised for We Build It only, not for every service.
  const other = page({tier: 'store-5000'});
  await other.ready;
  assert.doesNotMatch(journey(other).steps.join(' '), /5 to 7 days/);
});

test('on a phone the long copy moves after the form; on a desktop nothing moves', async () => {
  const phone = page({phone: true});
  await phone.ready;
  assert.equal(phone.form.siblings.length, 1);
  const after = phone.form.siblings[0].children;
  assert.equal(after.length, phone.moved.length + 1);
  assert.equal(after[0], phone.film, 'the film leads what follows the form');
  const desktop = page();
  await desktop.ready;
  assert.equal(desktop.form.siblings, undefined);
});

test('a greyed-out pay button says what it is waiting for, once the buyer has started', async () => {
  const f = page();
  await f.ready;
  const hint = f.hints.find(item => item.className === 'pay-hint');
  assert.equal(f.pay.disabled, true);
  assert.equal(hint.hidden, true, 'no nagging before the buyer touches the form');
  f.form.handlers.focusin();
  assert.equal(hint.hidden, false);
  assert.equal(hint.textContent, 'Tick the box to accept the Terms & Conditions.');
  f.name.value = ' ';
  f.form.handlers.input({});
  assert.match(hint.textContent, /full name/);
  f.name.value = 'Test Buyer'; f.consent.checked = true;
  f.form.handlers.change();
  assert.equal(f.pay.disabled, false);
  assert.equal(hint.hidden, true);
});

test('Pay Later is offered at the full price, with an example from the live total', async () => {
  const f = page();
  await f.ready;
  const note = f.later(), [text, change] = note.children;
  assert.equal(note.hidden, false);
  assert.match(text.textContent, /up to 6 interest-free payments from R500 a month\. Subject to approval by Stitch\./);
  assert.equal(change.hidden, true);
});

test('a discounted total says Pay Later is off, and offers the full price over time', async () => {
  const f = page({search: '?code=YOURNEXT40'});
  await f.ready;
  await new Promise(resolve => setImmediate(resolve));
  const note = f.later(), [text, change] = note.children;
  assert.equal(note.hidden, false);
  assert.match(text.textContent, /not available with this discount\. At the full price of R3,000/);
  assert.equal(change.hidden, false);
});

test('a sale price the members site lets buyers pay over time is offered that way', async () => {
  const f = page({search: '?code=YOURNEXT40', saleLater: true});
  await f.ready;
  // "Pay in full" is not the condition here, so the deadline does not say it.
  assert.equal(f.notes[0].textContent, 'You save R1,200 (40% off). Black Friday price: order by 30 November 2026.');
  const note = f.later(), [text, change] = note.children;
  assert.equal(note.hidden, false);
  assert.match(text.textContent, /^Want to pay over time\? Choose Pay Later on the Stitch page: up to 6 interest-free payments from R300 a month\./);
  assert.equal(change.hidden, true);
});

test('a Pay Later link gets the sale price where both are allowed, and the full price where not', async () => {
  const both = page({search: '?payment=pay-later', saleLater: true});
  await both.ready;
  assert.equal(both.code.value, 'YOURNEXT40');
  assert.equal(both.pay.textContent, 'Pay R1,800 securely');
  assert.equal(both.later().hidden, false);
  const fullPrice = page({search: '?payment=pay-later'});
  await fullPrice.ready;
  assert.equal(fullPrice.code.value, '');
  assert.equal(fullPrice.pay.textContent, 'Pay R3,000 securely');
  // A buyer who did not ask to pay over time is never given a code they did not bring.
  const plain = page({saleLater: true});
  await plain.ready;
  assert.equal(plain.code.value, '');
});

test('a package that cannot be paid over time shows no Pay Later note', async () => {
  const f = page({payLater: false});
  await f.ready;
  assert.equal(f.later().hidden, true);
});
