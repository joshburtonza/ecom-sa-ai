import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {homepageBridgeScript, shouldBridgeShopifyHome, withShopifyHomepageBridge} from '../worker/shopify-home.ts';

test('homepage cutover is disabled unless explicitly enabled', () => {
  const request = new Request('https://ecomsa.store/');
  for (const flag of [undefined, '', 'false']) assert.equal(shouldBridgeShopifyHome(request, flag), false);
  assert.equal(shouldBridgeShopifyHome(request, 'true'), true);
  assert.equal(shouldBridgeShopifyHome(new Request(request, {method:'HEAD'}), 'true'), true);
});

test('checkout, callbacks, premium site, member routes and media never redirect', () => {
  for (const path of ['/checkout/community/', '/checkout/store/', '/community/', '/done-for-you', '/api/payments/yoco-webhook', '/api/payments/status', '/esa/media/ecom-sa-intro-light.mp4', '/terms/']) {
    assert.equal(shouldBridgeShopifyHome(new Request('https://ecomsa.store' + path), 'true'), false, path);
  }
  for (const origin of ['https://joinecomsa.co.za', 'https://members.joinecomsa.co.za', 'https://www.ecomsa.store', 'https://attacker.example']) {
    assert.equal(shouldBridgeShopifyHome(new Request(origin), 'true'), false, origin);
  }
  assert.equal(shouldBridgeShopifyHome(new Request('https://ecomsa.store/', {method:'POST'}), 'true'), false);
});

test('campaign parameters and new homepage anchors survive without allowing an open redirect', () => {
  const search = '?utm_source=facebook&fbclid=test&code=ESA799&next=https://attacker.example';
  let destination;
  runInNewContext(homepageBridgeScript(), {URL, window:{location:{search, hash:'#esa-offers-preview', replace(value){destination=value;}}}});
  const target = new URL(destination);
  assert.equal(target.origin, 'https://www.ecomsa.store');
  assert.equal(target.search, search);
  assert.equal(target.hash, '#esa-offers-preview');
});

test('all legacy fragments retain the page and its payment session', () => {
  for (const hash of ['#payment-return-11111111-1111-4111-8111-111111111111', '#payment-cancelled-fixture', '#payment-failed-fixture', '#checkout-community', '#community', '#mastermind']) {
    let redirected = false;
    runInNewContext(homepageBridgeScript(), {URL, window:{location:{search:'',hash,replace(){redirected=true;}}}});
    assert.equal(redirected,false,hash);
  }
});

test('bridge runs before checkout scripts while keeping a no-JS destination', () => {
  const original = '<html><head><title>ESA</title><script src="/esa/app.js" defer></script></head><body class="site"><main>Original payment UI</main></body></html>';
  const html = withShopifyHomepageBridge(original);
  assert.ok(html.indexOf('data-esa-shopify-home') < html.indexOf('/esa/app.js'));
  assert.match(html, /<noscript>.*https:\/\/www.ecomsa.store\//);
  assert.ok(html.includes('<main>Original payment UI</main>'));
});
