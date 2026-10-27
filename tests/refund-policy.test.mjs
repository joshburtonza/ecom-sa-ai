import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'parse5';
import {purchaseAsset} from '../worker/purchase-routes.ts';
import {refundSummary, refundPolicySummary, refundScope} from '../revamp/chrome/refund-policy.mjs';
import worker from '../dist/server/index.js';

const read = path => readFileSync(path,'utf8');
const walk = node => [node,...(node.childNodes || []).flatMap(walk)];
const attr = (node,key) => node.attrs?.find(a=>a.name===key)?.value;
const assets = {async fetch(request) {
  try {return new Response(read('public'+new URL(request.url).pathname));}
  catch {return new Response('Not found',{status:404});}
}};

test('dated refund policy is a real ecomsa-only route, without affecting receipts',async()=>{
  for (const path of ['/refund-policy','/refund-policy/']) {
    assert.equal(purchaseAsset(new URL('https://ecomsa.store'+path)),'/esa/chrome/refund-policy.txt');
    const response = await worker.fetch(new Request('https://ecomsa.store'+path),{ASSETS:assets,ESA_REVAMP_ENABLED:'true'},{});
    assert.equal(response.status,200);
    const html = await response.text();
    assert.ok(html.includes(refundPolicySummary));
    assert.ok(html.includes(refundScope));
    assert.match(html,/statutory cancellation, cooling-off and refund rights/);
    assert.match(html,/defective, not as described, or not delivered as agreed/);
    assert.match(html,/https:\/\/ecomsa\.store\/refund-policy\//);
  }
  assert.equal(purchaseAsset(new URL('https://joinecomsa.co.za/refund-policy/')),null);
  assert.equal(purchaseAsset(new URL('https://ecomsa.store/buy/course/done')),null);
});

test('short notice uses approved wording and remains separate from the full policy',()=>{
  assert.equal(refundSummary,'ESA does not offer discretionary refunds on digital products or services. Please review your package and its inclusions before purchasing.');
  assert.match(refundPolicySummary,/statutory cooling-off rights or refunds where we don't deliver as agreed/);
});

test('home and catalog expose the same short notice and a working policy link',()=>{
  for (const page of ['home','buy']) {
    const html = read(`public/esa/chrome/${page}.txt`);
    assert.ok(html.includes(refundSummary));
    assert.match(html,/href="\/refund-policy\/"/);
  }
});

test('every modern checkout shows the notice before the unchanged required consent',()=>{
  for (const page of ['checkout-community','checkout-store','checkout-complete','checkout-ads','buy-mentorship','buy-course','buy-store','buy-store-5000','buy-launch']) {
    const html = read(`public/esa/chrome/${page}.txt`);
    assert.ok(html.includes(refundSummary),page);
    const document = parse(html);
    const form = walk(document).find(n=>attr(n,'data-member-tier'));
    assert.ok(form,page);
    const nodes = walk(form);
    const notice = nodes.findIndex(n=>attr(n,'class')==='refund-notice');
    const consent = nodes.findIndex(n=>attr(n,'id')==='purchase-consent');
    const pay = nodes.findIndex(n=>attr(n,'id')==='member-pay');
    assert.ok(notice>=0 && notice<consent && consent<pay,page);
    assert.equal(attr(nodes[consent],'required'),'');
    assert.equal(attr(nodes[consent],'checked'),undefined);
    assert.ok(nodes.some(n=>attr(n,'href')==='/refund-policy/'),page);
    assert.ok(nodes.some(n=>attr(n,'id')==='payment-code'),page);
    assert.equal(attr(form,'data-provider'),'stitch');
  }
});
