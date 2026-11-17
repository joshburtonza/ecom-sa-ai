import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const targets={home:'index.html',community:'community/index.html',mastermind:'mastermind/index.html','done-for-you':'done-for-you.html',contact:'contact/index.html',terms:'terms/index.html','checkout-community':'checkout/community/index.html','checkout-mastermind':'checkout/mastermind/index.html','checkout-mentorship':'checkout/mentorship/index.html','checkout-store':'checkout/store/index.html','checkout-complete':'checkout/complete/index.html','checkout-ads':'checkout/ads/index.html'};
test('all approved routes have direct asset copies, with tracking, prices and payment endpoints preserved',()=>{
 for(const [name,file] of Object.entries(targets)){
  const original=readFileSync('public/esa/'+name+'.txt','utf8'),fast=readFileSync('public/'+file,'utf8');
  if(['home','done-for-you'].includes(name)){
   assert.match(fast,/\/esa\/growth\/site.js\?v=20261002-enquiry/);
   assert.match(fast,/R15,000/);assert.match(fast,/\/webinar\//);
   assert.match(fast,/<script src="\/esa\/track.js\?v=20261117" defer>/);
   assert.doesNotMatch(fast,/<link rel="stylesheet"/);
   continue;
  }
  assert.match(fast,new RegExp(`data-static-route="${name}"`));
  assert.match(fast,/<style data-esa-critical>/);
  assert.doesNotMatch(fast,/<link rel="stylesheet"/);
  assert.match(fast,/<script src="\/esa\/track.js\?v=20261117" defer>/);
  assert.equal((fast.match(/\/esa\/track.js/g)||[]).length,1);
  for(const url of [...original.matchAll(/href="([^\"]+)"/g)].map(m=>m[1]).filter(p=>!p.startsWith('/esa/')&&p!=='/favicon.png'))assert.ok(fast.includes(`href="${url}"`),`${name}: ${url}`);
  assert.equal((fast.match(/data-tier-price=/g)||[]).length,(original.match(/data-tier-price=/g)||[]).length);
 }
});
test('fonts are compact, self hosted, and introduction makes no eager media request',()=>{
 for(const file of ['barlow-condensed-bold','manrope-regular','manrope-bold'])assert.ok(statSync('public/esa/assets/fonts/'+file+'.woff2').size<20000);
 assert.match(readFileSync('public/index.html','utf8'),/<video controls playsinline preload="none"[^>]*aria-label="Joshua introduces Ecom SA"/);
 assert.match(readFileSync('public/esa/app.js','utf8'),/if\(!initial\|\|main.dataset.staticRoute!==route\)main.innerHTML=/);
});
test('direct ad landing copy preserves canonical route and renders as HTML',()=>{
 assert.equal(readFileSync('public/esa/community-landing.htm','utf8'),readFileSync('public/community/index.html','utf8'));
 assert.match(readFileSync('revamp/production.js','utf8'),/location.pathname==='\/esa\/community-landing.htm'\)return 'community'/);
});
