import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {goLiveAsset, goLiveResponse} from '../worker/golive-pages.ts';

const paths = ['/buy/', '/buy/course/', '/buy/mentorship-1/', '/buy/mentorship-2/',
  '/buy/mentorship-3/', '/buy/store/', '/buy/store-5000/', '/buy/launch/',
  '/buy/store-management/', '/buy/mentorship/', '/buy/community/', '/esa/cached/purchase-pay-later.js'];

test('only supplied go-live paths override the existing site routing', () => {
  for (const path of paths) {
    assert.equal(goLiveAsset(new URL(path, 'https://ecomsa.store')), path);
    if (path.endsWith('/')) assert.equal(goLiveAsset(new URL(path.slice(0,-1), 'https://ecomsa.store')), path);
    assert.equal(goLiveAsset(new URL(path, 'https://joinecomsa.co.za')), null);
  }
  for (const path of ['/', '/buy/store-review/', '/done-for-you/', '/checkout/community/', '/checkout/course/', '/buy/course/extra/', '/esa/cached/other.js']) {
    assert.equal(goLiveAsset(new URL(path, 'https://ecomsa.store')), null, path);
  }
});

test('go-live assets are served without changing HTML or script bytes', async () => {
  const assets = {async fetch(request) {
    let path = new URL(request.url).pathname;
    if (path.endsWith('/')) path += 'index.html';
    return new Response(await readFile('public' + path));
  }};
  for (const path of paths) {
    const response = await goLiveResponse(new Request('https://ecomsa.store'+path), path, assets);
    const source = await readFile('public'+path+(path.endsWith('/')?'index.html':''));
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), source, path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /must-revalidate/);
  }
});

test('HEAD and unsupported methods preserve safe static-page semantics', async () => {
  const assets = {async fetch() {return new Response('exact bytes');}};
  const head = await goLiveResponse(new Request('https://ecomsa.store/buy/', {method:'HEAD'}), '/buy/', assets);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const post = await goLiveResponse(new Request('https://ecomsa.store/buy/', {method:'POST'}), '/buy/', assets);
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});

test('supplied checkout script retains the members API as its purchase destination', async () => {
  const script = await readFile('public/esa/cached/purchase-pay-later.js', 'utf8');
  assert.ok(script.includes('https://members.joinecomsa.co.za/api/buy'));
  assert.match(script, /method:"POST"/);
  assert.match(script, /JSON.stringify\(\{tier:/);
  for (const path of ['/buy/mentorship/', '/buy/community/']) {
    const html = await readFile('public'+path+'index.html', 'utf8');
    assert.match(html, /http-equiv="refresh"/);
  }
});

test('store management displays R1,899 monthly on its listing and detail page', async () => {
  for (const path of ['public/buy/index.html', 'public/buy/store-management/index.html']) {
    const html = await readFile(path, 'utf8');
    assert.match(html, />R1,899<\//);
    assert.doesNotMatch(html, /R\[price to be confirmed\]|store-management-price/);
    assert.match(html, /a month/);
    assert.match(html, /Message us on WhatsApp/);
  }
});
