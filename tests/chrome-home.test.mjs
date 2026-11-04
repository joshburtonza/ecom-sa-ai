import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {legacyHomeScript, shouldServeChromeHome} from '../worker/chrome-home.ts';

test('chrome design replaces only the existing ecomsa homepage', () => {
  assert.equal(shouldServeChromeHome(new URL('https://ecomsa.store/?utm_source=fb')),true);
  for(const url of ['https://ecomsa.store/?esa_legacy=1','https://joinecomsa.co.za/','https://members.joinecomsa.co.za/','https://www.ecomsa.store/','https://ecomsa.store/checkout/community/','https://ecomsa.store/api/payments/yoco-webhook']) {
    assert.equal(shouldServeChromeHome(new URL(url)),false,url);
  }
});

test('legacy hashes retain their origin, query, order and session', () => {
  for(const hash of ['#payment-return-11111111-1111-4111-8111-111111111111','#payment-cancelled-fixture','#payment-failed-fixture','#checkout-community','#community','#mastermind']) {
    let destination;
    runInNewContext(legacyHomeScript(),{URL,window:{location:{href:'https://ecomsa.store/?utm_source=fb&code=ESA799'+hash,replace(value){destination=value;}},addEventListener(){}}});
    const result=new URL(destination);
    assert.equal(result.origin,'https://ecomsa.store');
    assert.equal(result.pathname,'/');
    assert.equal(result.hash,hash);
    assert.equal(result.searchParams.get('esa_legacy'),'1');
    assert.equal(result.searchParams.get('utm_source'),'fb');
    assert.equal(result.searchParams.get('code'),'ESA799');
  }
});

test('new homepage anchors stay on the new design and hash changes preserve legacy links', () => {
  for(const hash of ['', '#', '#esa-offers-home', '#esa-results-home', '#esa-content-home']) {
    const location={href:'https://ecomsa.store/'+hash,replace(){throw Error('unexpected navigation');}};
    let onHash;
    runInNewContext(legacyHomeScript(),{URL,window:{location,addEventListener(name,fn){assert.equal(name,'hashchange');onHash=fn;}}});
    let target;
    location.href='https://ecomsa.store/#payment-return-fixture';
    location.replace=value=>{target=value;};
    onHash();
    assert.equal(target,'https://ecomsa.store/?esa_legacy=1#payment-return-fixture');
  }
});

test('homepage is self-contained, indexable and linked to existing sales systems', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  assert.match(html,/<h1 id="esa-title-home">You have always known\.<br><span>You deserve more\.<\/span><\/h1>/);
  assert.doesNotMatch(html,/Violence Is|Not against people|Not against yourself/);
  assert.match(html, /class="esa-hero-actions"><a class="esa-button" href="#esa-offers-home">I'm ready for more\./);
  assert.match(html,/You built the store\. It didn't sell\./);
  assert.match(html,/You've paid for promises before\./);
  assert.match(html,/Your name\. Your choices\. Your business\./);
  assert.match(html,/A Meta ads outage is outside your control/);
  assert.doesNotMatch(html,/Volume negates luck|Control the controllable/);
  assert.match(html,/rel="canonical" href="https:\/\/ecomsa.store\/"/);
  assert.doesNotMatch(html,/noindex|myshopify\.com|cdn\.shopify|\{%|href="\.\/|free webinar/i);
  for(const path of ['/checkout/community/','/done-for-you','/community/','/terms/','https://members.joinecomsa.co.za/']) assert.ok(html.includes(`href="${path}"`),path);
  assert.match(html,/\/esa\/track\.js/);
  assert.match(html,/storefront-traffic\.js/);
  assert.doesNotMatch(html,/src="\/esa\/app\.js/);
  const behaviour=html.match(/src="(\/esa\/cached\/esa-home-[a-f0-9]+\.js)"/);
  assert.ok(behaviour);
  assert.ok(html.indexOf('data-esa-legacy-routing')<html.indexOf(behaviour[1]));
  for(const [,asset] of html.matchAll(/(?:src|href|data-proof-url)="(\/esa\/(?:chrome|cached)\/[^"?]+)(?:\?[^" ]*)?"/g)) assert.ok(existsSync('public'+asset.replace('/esa/cached/','/esa/perf/')),asset);
  assert.equal((html.match(/data-proof-open/g)||[]).length,6);
  assert.match(html, /class="esa-whatsapp-float" href="https:\/\/wa\.me\/27812705358" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /aria-label="Chat with ESA on WhatsApp \(opens in a new tab\)"/);
});

test('homepage offers independent videos and keeps pricing before the long copy', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  const film='/esa/media/esa-build-something-worth-buying-20261031.mp4';
  assert.ok(html.includes(`data-video-url="${film}"`));
  assert.match(html,/data-video-url="\/esa\/media\/ecom-sa-intro-light.mp4"/);
  assert.match(html,/href="\/esa\/media\/ecom-sa-intro-light.mp4"/);
  assert.match(html,/data-video-url="\/esa\/media\/esa-johan-journey.mp4"/);
  assert.doesNotMatch(html,/data-video-next|Skip to the new video|2 videos|followed by/);
  assert.ok(statSync('public'+film).size<25*1024*1024);
  const pricing=html.indexOf('id="esa-offers-home"');
  assert.ok(html.indexOf('class="esa-hero"')<pricing);
  assert.ok(html.indexOf('class="esa-value-strip"')<pricing);
  assert.ok(pricing<html.indexOf('class="esa-section esa-recognition"'));
  assert.ok(pricing<html.indexOf('class="esa-section esa-principles"'));
  assert.match(html,/href="\/buy\/">See all packages/);
  assert.match(html,/<video controls="" playsinline="" preload="none"/);
});

async function quoteFixture(result, ok=true) {
  const nodes=['community','store'].map(tier=>({dataset:{tierPrice:tier},textContent:'initial',setAttribute(k,v){this[k]=v;}}));
  const fbq=()=>{};
  runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
    window:{fbq},document:{querySelectorAll(){return nodes;}},Intl,AbortSignal,
    fetch:async(url,options)=>{assert.equal(url,'https://members.joinecomsa.co.za/api/buy');assert.equal(options.credentials,'omit');return{ok,json:async()=>result};},
  });
  await new Promise(resolve=>setImmediate(resolve));
  return nodes;
}

test('live backend prices override the design snapshot', async () => {
  const nodes=await quoteFixture({available:true,products:[{tier:'community',amount:124900},{tier:'store',amount:250000}]});
  assert.equal(nodes[0].textContent.replace(/\D/g,''),'1249');
  assert.equal(nodes[1].textContent.replace(/\D/g,''),'2500');
});

test('unavailable or invalid quotes do not advertise stale prices',async()=>{
  for(const result of [{available:false},{products:[]},{products:[{tier:'community',amount:-1}]},{}]) {
    const nodes=await quoteFixture(result);
    for(const node of nodes) assert.equal(node.textContent,'See checkout');
  }
  const nodes=await quoteFixture({},false);
  assert.equal(nodes[0].textContent,'See checkout');
});
