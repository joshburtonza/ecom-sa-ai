// A TikTok ad click has to survive from the landing page to the order, or the
// sale reaches TikTok credited to no ad. TikTok puts ttclid in the landing URL
// only. track.js (every page) keeps it; the checkout sends it with the order.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const CLICK = 'E.C.P.CtkBabcDEF_123-xyz';
const storefront = readFileSync('revamp/storefront.js', 'utf8').replace(/\r\n/g, '\n');
const fn = storefront.match(/function tiktokSignals\(\) \{[\s\S]*?\n\}\n/);
assert.ok(fn, 'tiktokSignals is defined in revamp/storefront.js');

function signals({ search = '', cookie = '', stored = null, now = 1_800_000_000_000 } = {}) {
  const store = new Map(stored ? [['esa_ttclid', JSON.stringify(stored)]] : []);
  const context = vm.createContext({
    document: { cookie }, location: { search }, URLSearchParams, RegExp, JSON,
    localStorage: { getItem: key => store.get(key) ?? null },
    Date: { now: () => now },
  });
  return JSON.parse(JSON.stringify(vm.runInContext(fn[0] + ';tiktokSignals()', context)));
}

test('the order carries the click id from the URL, the pixel cookie or the kept copy', () => {
  assert.deepEqual(signals({ search: '?ttclid=' + CLICK, cookie: '_ttp=2abcDEF123_xyz-456' }), { ttclid: CLICK, ttp: '2abcDEF123_xyz-456' });
  assert.deepEqual(signals({ cookie: 'a=1; ttclid=' + CLICK }), { ttclid: CLICK });
  // The forms the live pixel cookies take (seen on a test order, 10 Nov 2026).
  const PIXEL = 'ttclid=' + CLICK + '.1794329041333; _ttp=01ABCDEFGHJKMNPQRSTVWXYZ12_.tt.1.1794329041333';
  assert.deepEqual(signals({ cookie: PIXEL }), { ttclid: CLICK, ttp: '01ABCDEFGHJKMNPQRSTVWXYZ12_.tt.1.1794329041333' });
  // The copy kept from the landing URL is the click id itself, so it wins over the cookie.
  assert.equal(signals({ cookie: 'ttclid=other-click-id-000.1794329041333', stored: { id: CLICK, at: 1_800_000_000_000 - 1000 } }).ttclid, CLICK);
  assert.deepEqual(signals({ stored: { id: CLICK, at: 1_800_000_000_000 - 3 * 24 * 3600 * 1000 } }), { ttclid: CLICK });
});

test('an old, missing or malformed click id is left out, and nothing throws', () => {
  assert.deepEqual(signals({ stored: { id: CLICK, at: 1_800_000_000_000 - 8 * 24 * 3600 * 1000 } }), {});
  assert.deepEqual(signals({ search: '?ttclid=%3Cscript%3E', cookie: '_ttp=<x>' }), {});
  assert.deepEqual(signals(), {});
  const broken = vm.createContext({ document: {}, location: {}, URLSearchParams });
  assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext(fn[0] + ';tiktokSignals()', broken))), {});
});

test('the order request sends both platforms’ signals', () => {
  assert.match(storefront, /\.\.\.metaSignals\(\),\n\s+\.\.\.tiktokSignals\(\),/);
});

test('every page keeps a TikTok click id from its landing URL for the checkout', () => {
  const source = readFileSync('public/esa/track.js', 'utf8');
  const run = search => {
    const saved = new Map();
    const element = () => ({ parentNode: { insertBefore() {} }, setAttribute() {} });
    const document = {
      head: { appendChild() {} }, body: {}, documentElement: { scrollHeight: 0 }, visibilityState: 'visible',
      createElement: element, getElementsByTagName: () => [element()], addEventListener() {},
      querySelector: () => null, querySelectorAll: () => [],
    };
    const window = { document, location: { hostname: 'ecomsa.store', pathname: '/', hash: '', search }, addEventListener() {}, innerHeight: 800, scrollY: 0 };
    vm.runInContext(source, vm.createContext({
      window, document, location: window.location, URLSearchParams, JSON,
      localStorage: { setItem: (key, value) => saved.set(key, value) },
      setTimeout: () => 0, clearTimeout() {}, setInterval() {}, Date, console,
    }));
    return saved.has('esa_ttclid') ? JSON.parse(saved.get('esa_ttclid')).id : null;
  };
  assert.equal(run('?utm_source=tiktok&ttclid=' + CLICK), CLICK);
  assert.equal(run('?utm_source=tiktok'), null);
  assert.equal(run('?ttclid=%3Cscript%3E'), null);
});
