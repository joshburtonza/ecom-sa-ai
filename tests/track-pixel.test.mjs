// The offer and checkout pages load neither the homepage script nor the old SPA,
// so from 29 Oct to 10 Nov 2026 they had no Meta pixel and every funnel event
// track.js sent from them was dropped. These tests pin the three things that
// regression broke: the pixel exists on every page, it is never initialised
// twice, and a local preview never writes into the production dataset.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync('public/esa/track.js', 'utf8');
const PIXEL = '2082331702411905';

function page({ host = 'ecomsa.store', path = '/', tier = '', price = '', fbq = null } = {}) {
  const calls = [];
  const scripts = [];
  const form = tier ? { getAttribute: name => (name === 'data-member-tier' ? tier : null) } : null;
  const priceNode = tier ? { getAttribute: () => tier, textContent: price } : null;
  const element = () => ({ parentNode: { insertBefore() {} }, setAttribute() {} });
  const document = {
    head: { appendChild: node => scripts.push(node.src) },
    body: {},
    documentElement: { scrollHeight: 0 },
    visibilityState: 'visible',
    createElement: element,
    getElementsByTagName: () => [element()],
    addEventListener() {},
    querySelector: selector => (selector === 'form.member-payment-form' ? form : null),
    querySelectorAll: selector => (selector === '[data-tier-price]' && priceNode ? [priceNode] : []),
  };
  const window = {
    document,
    location: { hostname: host, pathname: path, hash: '', search: '' },
    addEventListener() {},
    innerHeight: 800,
    scrollY: 0,
  };
  if (fbq) window.fbq = (...args) => calls.push(args);
  const timers = [];
  const context = vm.createContext({
    window, document, location: window.location,
    setTimeout: (fn, ms) => { timers.push([fn, ms]); return timers.length; },
    clearTimeout() {}, setInterval() {}, Date, console,
  });
  vm.runInContext(source, context);
  // The bootstrap stub queues calls exactly as Meta's snippet does.
  const queued = !fbq && window.fbq ? window.fbq.queue.map(args => Array.from(args)) : calls;
  return { window, scripts, calls: queued, timers };
}

const named = (calls, name) => calls.filter(call => call[1] === name);

test('a checkout page with no pixel gets one, with a single PageView', () => {
  const { scripts, calls } = page({ path: '/checkout/community/', tier: 'community', price: 'R3,000' });
  assert.ok(scripts.includes('https://connect.facebook.net/en_US/fbevents.js'));
  assert.deepEqual(calls[0], ['init', PIXEL]);
  assert.equal(named(calls, 'PageView').length, 1);
});

test('the checkout reports the tier and the price the buyer is shown', () => {
  const { calls } = page({ path: '/buy/course/', tier: 'course', price: 'R 849' });
  const [view] = named(calls, 'ViewContent');
  assert.equal(view[2].content_name, 'course');
  assert.equal(view[2].value, 849);
  assert.equal(view[2].currency, 'ZAR');
  assert.equal(named(calls, 'CheckoutView')[0][2].content_name, 'course');
});

test('a checkout whose price has not loaded waits, then reports without a value', () => {
  const { calls, timers } = page({ path: '/checkout/community/', tier: 'community', price: 'Loading' });
  assert.equal(named(calls, 'ViewContent').length, 0);
  assert.equal(named(calls, 'CheckoutView').length, 1);
  assert.ok(timers.some(([, ms]) => ms > 0 && ms <= 3100));
});

test('the offer listing is an offer view', () => {
  const { calls } = page({ path: '/buy/' });
  assert.equal(named(calls, 'ViewContent')[0][2].content_name, 'buy');
});

test('a page that already has the pixel is never initialised twice', () => {
  const { scripts, calls } = page({ path: '/', fbq: true });
  assert.equal(scripts.filter(src => src.includes('fbevents')).length, 0);
  assert.equal(calls.filter(call => call[0] === 'init').length, 0);
  assert.equal(named(calls, 'PageView').length, 0);
});

test('local previews stay out of the production dataset', () => {
  for (const host of ['localhost', '127.0.0.1', 'esa.localhost', 'esa.test']) {
    const { window, scripts } = page({ host, path: '/checkout/community/', tier: 'community', price: 'R3,000' });
    assert.equal(window.fbq, undefined, host);
    assert.equal(scripts.length, 0, host);
  }
});
