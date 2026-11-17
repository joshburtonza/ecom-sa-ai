// The Mastermind's confirmation page (v2/booked.js) and what the tracking
// script (track.js) reports around it, the quiz and the free webinar. Both
// scripts are run against a small stand-in for the page, so the rules hold
// without a browser: a sale is only ever announced by the payment API, it is
// reported once, with the order id the members site also sends, and nothing
// the quiz or the webinar does is lost or counted twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const trackSource = readFileSync('public/esa/track.js', 'utf8');
const bookedSource = readFileSync('public/esa/v2/booked.js', 'utf8');
const ORDER = '0f3c2b1a-1111-4222-8333-444455556666';
// Values made inside the sandbox have the sandbox's own Object; compare them as plain data.
const plain = value => JSON.parse(JSON.stringify(value));

// ---------------------------------------------------------------- track.js
function track({path = '/', search = '', framed = false, query = {}, store = new Map()} = {}) {
  const meta = [], listeners = {document: {}, window: {}};
  const on = scope => (name, fn) => { (listeners[scope][name] ||= []).push(fn); };
  const element = () => ({parentNode: {insertBefore() {}}, setAttribute() {}, appendChild() {}});
  const document = {
    head: {appendChild() {}}, body: {}, documentElement: {scrollHeight: 0}, visibilityState: 'visible',
    createElement: element, getElementsByTagName: () => [element()], addEventListener: on('document'),
    querySelector: selector => query[selector] ?? null,
    querySelectorAll: selector => query[selector + '[]'] ?? [],
  };
  const ttq = [];
  const window = {
    document, location: {hostname: 'ecomsa.store', origin: 'https://ecomsa.store', pathname: path, hash: '', search},
    addEventListener: on('window'), innerHeight: 800, scrollY: 0, ttq,
    fbq: (...args) => meta.push(args),
  };
  window.top = framed ? {} : window;
  const localStorage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value))};
  runInNewContext(trackSource, {window, document, location: window.location, localStorage, URLSearchParams,
    setTimeout() {}, clearTimeout() {}, setInterval() {}, Date, console});
  const fire = (scope, name, event) => (listeners[scope][name] || []).forEach(fn => fn(event));
  const tiktok = () => ttq.filter(entry => Array.isArray(entry) && entry[0] === 'track').map(entry => entry.slice(1));
  return {window, meta, tiktok, fire, listeners, store};
}
const named = (calls, name) => calls.filter(call => call[1] === name);

test('the Mastermind checkout reports its view, the start of the form and the press of the pay button', () => {
  const button = {disabled: true, getAttribute: name => (name === 'data-yoco-product' ? 'mastermind' : null)};
  const row = {querySelectorAll: () => [{textContent: 'Mastermind'}, {textContent: 'R399'}]};
  const box = {matches: selector => selector === 'form', getAttribute: () => null};
  const page = track({path: '/checkout/mastermind/', query: {'[data-yoco-product]': button, '.checkout-box .summary-row': row}});
  const [view] = named(page.meta, 'ViewContent');
  assert.equal(view[2].content_name, 'mastermind');
  assert.equal(view[2].value, 399);
  assert.equal(view[2].currency, 'ZAR');
  assert.equal(named(page.meta, 'CheckoutView')[0][2].content_name, 'mastermind');
  // Typing in the form is the start of a checkout, for TikTok and as a custom event for Meta.
  page.fire('document', 'focusin', {target: {closest: () => box}});
  assert.equal(named(page.meta, 'CheckoutFormStart')[0][2].content_name, 'mastermind');
  assert.equal(page.tiktok().filter(call => call[0] === 'InitiateCheckout').length, 1);
  // A locked pay button is not a checkout; an unlocked one is, once.
  const click = {target: {closest: selector => (selector === '[data-yoco-product]' ? button : null)}};
  page.fire('document', 'click', click);
  assert.equal(named(page.meta, 'InitiateCheckout').length, 0);
  button.disabled = false;
  page.fire('document', 'click', click);
  page.fire('document', 'click', click);
  const checkouts = named(page.meta, 'InitiateCheckout');
  assert.equal(checkouts.length, 1);
  assert.deepEqual(plain(checkouts[0][2]), {content_name: 'Ecom SA mastermind', content_type: 'product', content_ids: ['mastermind'], num_items: 1, value: 399, currency: 'ZAR'});
});

test('the Mastermind page reports its own price as the offer it is', () => {
  const price = {getAttribute: () => 'mastermind', textContent: 'R399'};
  const page = track({path: '/mastermind/', query: {'[data-tier-price][]': [price]}});
  const [view] = named(page.meta, 'ViewContent');
  assert.equal(view[2].content_name, 'mastermind');
  assert.equal(view[2].value, 399);
});

test('a live sale is reported once, with the order id as the event id on both platforms', () => {
  const store = new Map();
  const sale = {id: ORDER, product: 'mastermind', amount: 39900, mode: 'live'};
  const page = track({path: '/booked/', store});
  page.fire('document', 'esa:purchase', {detail: sale});
  page.fire('document', 'esa:purchase', {detail: sale});
  const purchases = named(page.meta, 'Purchase');
  assert.equal(purchases.length, 1);
  assert.equal(purchases[0][2].value, 399);
  assert.equal(purchases[0][2].currency, 'ZAR');
  assert.equal(purchases[0][2].content_name, 'Ecom SA mastermind'); // the name the members site sends server-side
  assert.deepEqual(plain(purchases[0][3]), {eventID: ORDER});
  const paid = page.tiktok().filter(call => call[0] === 'CompletePayment');
  assert.equal(paid.length, 1);
  assert.deepEqual(plain(paid[0][2]), {event_id: ORDER});
  // A reload of the page, in the same browser, reports nothing more.
  const again = track({path: '/booked/', store});
  again.window.esaPurchase = sale;
  again.fire('document', 'esa:purchase', {detail: sale});
  assert.equal(named(again.meta, 'Purchase').length, 0);
});

test('test payments and malformed sales are never reported', () => {
  for (const sale of [{id: ORDER, product: 'mastermind', amount: 39900, mode: 'test'}, {id: 'not-an-order', product: 'mastermind', amount: 39900, mode: 'live'}, null]) {
    const page = track({path: '/booked/'});
    page.fire('document', 'esa:purchase', {detail: sale});
    assert.equal(named(page.meta, 'Purchase').length, 0, JSON.stringify(sale));
    assert.equal(page.tiktok().filter(call => call[0] === 'CompletePayment').length, 0);
  }
});

test('the quiz in the popup reports through the page around it, without a second page view', () => {
  const frameWindow = {};
  const page = track({path: '/', query: {'[data-identity-frame]': {contentWindow: frameWindow}}});
  const message = (data, overrides = {}) => page.fire('window', 'message', {origin: 'https://ecomsa.store', source: frameWindow, data, ...overrides});
  message({type: 'esa:identity:event', name: 'PageView', detail: {funnel: 'esa_identity_v1', step: 1}});
  message({type: 'esa:identity:event', name: 'IdentityPick', detail: {identity: 'family', step: 1}});
  message({type: 'esa:identity:event', name: 'IdentityCheckoutClick', detail: {tier: 'community', value: 1800, currency: 'ZAR'}});
  // Not from the quiz frame, or not from this site: ignored.
  message({type: 'esa:identity:event', name: 'IdentityPick', detail: {}}, {source: {}});
  message({type: 'esa:identity:event', name: 'IdentityPick', detail: {}}, {origin: 'https://example.com'});
  assert.equal(named(page.meta, 'PageView').length, 0);
  assert.equal(named(page.meta, 'IdentityStep')[0][2].step, 1);
  assert.equal(named(page.meta, 'IdentityPick').length, 1);
  assert.equal(named(page.meta, 'IdentityPick')[0][2].identity, 'family');
  assert.equal(named(page.meta, 'IdentityCheckoutClick')[0][2].value, 1800);
  assert.equal(page.tiktok().filter(call => call[0] === 'ClickButton').length, 1);
  // Standalone (/start/), the quiz raises the same events on its own window.
  const start = track({path: '/start/'});
  start.fire('window', 'esa:identity', {detail: {event: 'IdentityOfferView', step: 3}});
  assert.equal(named(start.meta, 'IdentityOfferView').length, 1);
});

test('inside the quiz frame the tracking script does nothing at all', () => {
  const page = track({path: '/esa/identity/', search: '?embed=1&step=1', framed: true});
  assert.equal(page.meta.length, 0);
  assert.equal(page.ttq, undefined);
  assert.deepEqual(page.listeners, {document: {}, window: {}});
});

test('a finished webinar sign-up is a registration and a lead; a ready one is also a qualified lead', () => {
  const page = track({path: '/webinar/'});
  assert.equal(named(page.meta, 'ViewContent')[0][2].content_name, 'webinar');
  page.fire('document', 'esa:lead-step', {detail: {kind: 'webinar', step: 2}});
  assert.equal(named(page.meta, 'WebinarDetails').length, 1);
  page.fire('document', 'esa:lead', {detail: {kind: 'webinar', id: ORDER, qualified: true}});
  page.fire('document', 'esa:lead', {detail: {kind: 'webinar', id: ORDER, qualified: true}});
  assert.deepEqual(plain(named(page.meta, 'CompleteRegistration').map(call => call[3])), [{eventID: 'reg-' + ORDER}]);
  assert.deepEqual(plain(named(page.meta, 'Lead').map(call => call[3])), [{eventID: 'lead-' + ORDER}]);
  assert.deepEqual(plain(named(page.meta, 'QualifiedLead').map(call => call[3])), [{eventID: 'ql-' + ORDER}]);
  assert.equal(page.tiktok().filter(call => call[0] === 'CompleteRegistration').length, 1);
  const unsure = track({path: '/webinar/'});
  unsure.fire('document', 'esa:lead', {detail: {kind: 'webinar', id: ORDER, qualified: false}});
  assert.equal(named(unsure.meta, 'Lead').length, 1);
  assert.equal(named(unsure.meta, 'QualifiedLead').length, 0);
});

// ---------------------------------------------------------------- booked.js
function booked({hash, reply}) {
  const blocks = ['checking', 'paid review', 'paid', 'review', 'other', 'unpaid', 'unknown'].map(when => ({dataset: {when}, hidden: false}));
  const make = () => ({hidden: true, textContent: '', href: '', firstChild: {textContent: ''}, addEventListener() {}});
  const nodes = {
    '[data-when]': blocks, '[data-booked-ref]': [make()], '[data-booked-date]': [make(), make()], '[data-booked-amount]': [make()],
    '[data-booked-whatsapp]': [make(), make()], '[data-booked-no-group]': [make()], '[data-booked-google]': [make()], '[data-booked-ics]': [make()],
    '[data-booked-test]': [make()], '[data-booked-wa-ref]': [make()], '[data-booked-retry]': [], '[data-booked-retry-link]': [make()],
    '[data-booked-access-whatsapp]': [make()], '[data-booked-access-discord]': [make()],
  };
  const root = {dataset: {}, querySelectorAll: selector => nodes[selector] || []};
  const announced = [], visited = [];
  const window = {};
  const context = {
    window, document: {querySelector: selector => (selector === '[data-booked]' ? root : null), dispatchEvent: event => announced.push(event.detail)},
    location: {hash, replace: url => visited.push(url), reload() {}},
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } },
    fetch: async url => { visited.push(url); return reply(); },
    setTimeout() {}, clearTimeout() {}, addEventListener() {}, URL, URLSearchParams, Intl, Date, encodeURIComponent,
  };
  runInNewContext(bookedSource, context);
  const visible = () => blocks.filter(block => !block.hidden).map(block => block.dataset.when);
  return {root, nodes, announced, visited, window, visible};
}
const respond = (status, body) => () => ({status, ok: status >= 200 && status < 300, json: async () => body});
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test('a paid Mastermind booking shows its date, its group link and announces the sale', async () => {
  const page = booked({hash: '#payment-return-' + ORDER, reply: respond(200, {product: 'mastermind', state: 'paid', amount: 39900, mode: 'live', fulfilment: 'pending', session: '2026-11-17T22:00:00.000Z', bookingWhatsApp: 'https://chat.whatsapp.com/AbCdEf'})});
  await settle();
  assert.equal(page.visited[0], '/api/payments/status?order=' + ORDER);
  assert.equal(page.root.dataset.state, 'paid');
  assert.deepEqual(page.visible(), ['paid review', 'paid']);
  assert.match(page.nodes['[data-booked-date]'][0].textContent, /Wednesday, 18 November 2026/);
  assert.equal(page.nodes['[data-booked-amount]'][0].textContent, 'R399');
  assert.equal(page.nodes['[data-booked-ref]'][0].textContent, ORDER);
  assert.ok(page.nodes['[data-booked-whatsapp]'].every(link => !link.hidden && link.href === 'https://chat.whatsapp.com/AbCdEf'));
  assert.match(page.nodes['[data-booked-google]'][0].href, /dates=20261118T170000Z%2F20261118T190000Z/);
  assert.deepEqual(plain(page.announced), [{id: ORDER, product: 'mastermind', amount: 39900, mode: 'live'}]);
  assert.equal(page.window.esaPurchase, page.announced[0]);
});

test('a paid booking is confirmed even when its calendar links cannot be made', async () => {
  const page = booked({hash: '#payment-return-' + ORDER, reply: respond(200, {product: 'mastermind', state: 'paid', amount: 39900, mode: 'live', session: 'not a date'})});
  await settle();
  assert.equal(page.root.dataset.state, 'paid');
  assert.equal(page.announced.length, 1);
});

test('only an exact WhatsApp group link is ever shown', async () => {
  const page = booked({hash: '#payment-return-' + ORDER, reply: respond(200, {product: 'mastermind', state: 'paid', amount: 39900, mode: 'live', session: '2026-11-17T22:00:00.000Z', bookingWhatsApp: 'https://evil.example/chat.whatsapp.com'})});
  await settle();
  assert.ok(page.nodes['[data-booked-whatsapp]'].every(link => link.hidden));
  assert.equal(page.nodes['[data-booked-no-group]'][0].hidden, false);
});

test('a payment after the cutoff is paid, and the date is left to the team', async () => {
  const page = booked({hash: '#payment-return-' + ORDER, reply: respond(200, {product: 'mastermind', state: 'paid', amount: 39900, mode: 'live', fulfilment: 'review-session', session: '2026-11-24T22:00:00.000Z'})});
  await settle();
  assert.deepEqual(page.visible(), ['paid review', 'review']);
  assert.equal(page.announced.length, 1);
});

test('a cancelled payment is not booked, says so, and announces nothing', async () => {
  const page = booked({hash: '#payment-cancelled-' + ORDER, reply: respond(200, {product: 'mastermind', state: 'pending'})});
  await settle();
  assert.deepEqual(page.visible(), ['unpaid']);
  assert.equal(page.nodes['[data-booked-retry-link]'][0].href, '/checkout/mastermind/');
  assert.equal(page.announced.length, 0);
});

test('an order this browser did not make, or an unreachable check, is never shown as paid', async () => {
  for (const reply of [respond(401, {error: 'Checkout session expired'}), respond(404, {error: 'Order not found'}), () => { throw new Error('offline'); }]) {
    const page = booked({hash: '#payment-return-' + ORDER, reply});
    await settle();
    assert.deepEqual(page.visible(), ['unknown']);
    assert.equal(page.announced.length, 0);
  }
});

test('an older paid community order gets its own confirmation, not the Mastermind one', async () => {
  const page = booked({hash: '#payment-return-' + ORDER, reply: respond(200, {product: 'community', state: 'paid', amount: 84900, mode: 'live', access: {whatsapp: 'https://chat.whatsapp.com/Group', discord: 'https://discord.gg/Invite'}})});
  await settle();
  assert.deepEqual(page.visible(), ['other']);
  assert.equal(page.nodes['[data-booked-access-discord]'][0].href, 'https://discord.gg/Invite');
  assert.equal(page.announced[0].product, 'community');
});

test('the page opened without a payment reference goes to the Mastermind', () => {
  const page = booked({hash: '', reply: respond(200, {})});
  assert.deepEqual(plain(page.visited), ['/mastermind/']);
});
