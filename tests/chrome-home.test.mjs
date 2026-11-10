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
  // The owner's headline keeps the feeling; the line under it names the buyer who tried before.
  assert.match(html,/<h1 id="esa-title-home">You have always known\.<br><span>You deserve more\.<\/span><\/h1>/);
  assert.match(html,/You tried a course or a store and got nowhere\. This time, build it properly, with the help you were promised\./);
  assert.doesNotMatch(html,/habits holding you back/);
  assert.doesNotMatch(html,/Violence Is|Not against people|Not against yourself/);
  // The hero button lands on the recommended package, with its price and button on screen.
  assert.match(html, /class="esa-hero-actions"><a class="esa-button" href="#esa-unlock-home">I'm ready for more\./);
  assert.match(html, /<article class="esa-offer esa-offer-featured" id="esa-unlock-home">/);
  // One buyer button in the hero: the affiliate programme lives in the footer.
  assert.doesNotMatch(html,/esa-creator-hero|esa-creator-invite/);
  assert.match(html,/<a href="https:\/\/members\.joinecomsa\.co\.za\/creators">Creator Program<\/a>/);
  // One buyer, three reasons: family, something of their own, freedom. Each
  // card opens the quiz at that reason, and is a plain link without it.
  assert.match(html,/The store was<br>never the point\./);
  for(const identity of ['family','career','freedom']) assert.ok(html.includes(`<a class="esa-path-card" href="#esa-unlock-home" data-identity-open="" data-identity="${identity}">`),identity);
  assert.match(html,/I want to leave them something I built\./);
  for(const film of ['/esa/media/esa-omri-story.mp4','/esa/media/esa-kaylan-story.mp4']) assert.ok(html.includes(`class="esa-story-link" type="button" data-video-open="" data-video-url="${film}"`),film);
  // The six mixed "Sound familiar?" cards and the lecture section are gone.
  assert.doesNotMatch(html,/esa-recognition|You built the store\. It didn't sell\.|A Meta ads outage is outside your control|esa-principles/);
  assert.doesNotMatch(html,/Volume negates luck|Control the controllable/);
  assert.match(html,/rel="canonical" href="https:\/\/ecomsa.store\/"/);
  assert.doesNotMatch(html,/noindex|myshopify\.com|cdn\.shopify|\{%|href="\.\/|free webinar/i);
  for(const path of ['/checkout/community/','/done-for-you','/terms/','https://members.joinecomsa.co.za/']) assert.ok(html.includes(`href="${path}"`),path);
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

test('homepage reads who it is for, proof, the price, then how it works', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  // Who it is for and the proof come before the price; how it works follows.
  const at=name=>{const index=html.indexOf(name);assert.ok(index>=0,name);return index;};
  const order=['class="esa-value-strip"','id="esa-path-home"','id="esa-offers-home"','id="esa-results-home"','id="esa-learning-home"','class="refund-band"','class="esa-last"'].map(at);
  assert.deepEqual(order,[...order].sort((a,b)=>a-b));
  // The strip under the hero is three plain benefits, not a price list.
  assert.doesNotMatch(html.slice(at('class="esa-value-strip"'),at('id="esa-path-home"')),/R\d/);
  // While the sale runs the homepage buttons carry the Black Friday codes.
  assert.match(html,/href="\/checkout\/community\/" data-sale-href="\/checkout\/community\/\?code=YOURNEXT40" data-sale-label="Pay in full · 40% off"/);
  // The sale is a button label and one line, not a separate coloured box.
  assert.doesNotMatch(html,/esa-sale-tag/);
  assert.equal((html.match(/class="esa-sale-note"/g)||[]).length,3);
  // The card's default is the cautious one. It names the package and code the
  // page script asks the members site about before saying anything more.
  assert.match(html,/<p class="esa-sale-note" data-sale-end="\d+" data-sale-tier="store" data-sale-code="BUILDFOR60" data-sale-later-text="60% off ends 30 November 2026\. Pay in full or over time\." data-sale-later-label="Pay over time · 60% off" hidden="">60% off ends 30 November 2026 when you pay in full\. Pay Later is at the full price\.<\/p>/);
  // Three packages on the homepage; the course-only Playbook stays on /buy/.
  assert.doesNotMatch(html,/esa-course-offer|data-tier-price="course"/);
  for(const tier of ['community','store','store-review']) assert.ok(html.includes(`data-tier-price="${tier}"`),tier);
  // Pay Later sits beside the price, in Stitch's own wording, hidden until the price service confirms it.
  assert.equal((html.match(/class="esa-pay-later" data-pay-later="(?:community|store)" hidden=""/g)||[]).length,2);
  assert.match(html,/Split your purchase with interest-free payments from <strong><span data-pay-later-example="community"><\/span>\/m<\/strong>/);
  // The journey after paying, for each way of joining, in the site's own post-payment steps.
  assert.match(html,/What happens<br>after you pay\./);
  assert.equal((html.match(/class="esa-journey-card"/g)||[]).length,2);
  assert.match(html,/six-digit code we send you\. No password to remember\./);
  assert.match(html,/Shopify collaborator access\. Never a password\./);
  // The owner's three time commitments, stated where the buyer decides.
  assert.match(html,/We reply in about 15 minutes on average\./);
  assert.match(html,/We build it in 5 to 7 days/);
  assert.match(html,/You hear from us every 2 to 3 days while we build\./);
  assert.match(html,/a check-in every Saturday/);
  // Said once per page: the Pay Later terms, and the member board. Not a banner
  // on every page or a result line under every package.
  assert.equal((html.match(/class="esa-pay-later-terms"/g)||[]).length,1);
  assert.match(html,/Payments stay due whether or not your store makes sales\./);
  assert.doesNotMatch(html,/esa-split-banner|esa-card-win/);
  assert.equal((html.match(/class="esa-proof-board"/g)||[]).length,1);
  assert.match(html,/href="\/checkout\/community\/\?payment=pay-later">Pay over time/);
});

test('homepage offers independent videos', () => {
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

// The members site decides whether a sale price can be paid over time. The
// card repeats its answer and never says more than it was told.
async function saleCard(payLater) {
  const note={dataset:{saleTier:'store',saleCode:'BUILDFOR60',saleEnd:String(Date.now()+86400000),saleLaterText:'60% off ends 30 November 2026. Pay in full or over time.',saleLaterLabel:'Pay over time · 60% off'},textContent:'default'};
  const example={dataset:{payLaterExample:'store'},textContent:''};
  const label={nodeType:3,textContent:'Pay over time '};
  const link={dataset:{payLater:'store'},hidden:true,childNodes:[label],href:'/buy/store/?payment=pay-later',getAttribute(){return '/buy/store/?payment=pay-later';}};
  const asked=[];
  runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
    window:{fbq(){}},location:{hostname:'ecomsa.store',href:'https://ecomsa.store/'},URL,AbortSignal,
    document:{querySelectorAll(selector){
      if(selector==='[data-sale-later-text]')return[note];
      if(selector==='[data-pay-later],[data-pay-later-example]')return[example,link];
      if(selector==='[data-pay-later-example="store"]')return[example];
      if(selector==='a.esa-pay-later-button[data-pay-later="store"]')return[link];
      return[];
    }},
    fetch:async url=>{asked.push(url);return{ok:true,json:async()=>new URL(url).searchParams.has('code')
      ?{tier:'store',amount:350000,list_amount:875000,pay_later:payLater,discount:{code:'BUILDFOR60',label:'60% off'}}
      :{available:true,products:[{tier:'store',amount:875000,pay_later:true}]}};},
  });
  await new Promise(resolve=>setTimeout(resolve,20));
  return {note,example,label,link,asked};
}

test('the hero names the live price, and keeps its general line without one',async()=>{
  const run=async products=>{
    const text={textContent:'general'},line={dataset:{heroPrice:'community'},querySelector:()=>text};
    runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
      window:{fbq(){}},location:{hostname:'ecomsa.store',href:'https://ecomsa.store/'},URL,AbortSignal,
      document:{querySelectorAll:selector=>selector==='[data-hero-price]'?[line]:[]},
      fetch:async()=>({ok:true,json:async()=>({available:true,products})}),
    });
    await new Promise(resolve=>setTimeout(resolve,20));
    return text.textContent;
  };
  assert.equal(await run([{tier:'community',amount:300000,pay_later:true}]),'From R500 a month through Stitch, subject to approval. Or R3,000 once off.');
  assert.equal(await run([{tier:'community',amount:300000,pay_later:false}]),'From R3,000 once off.');
  assert.equal(await run([{tier:'store',amount:875000,pay_later:true}]),'general');
});

test('a sale price that can be paid over time is shown that way on the card',async()=>{
  const card=await saleCard(true);
  assert.equal(card.asked[1],'https://members.joinecomsa.co.za/api/buy?tier=store&code=BUILDFOR60');
  assert.equal(card.note.textContent,'60% off ends 30 November 2026. Pay in full or over time.');
  assert.equal(card.example.textContent,'R583.34');
  assert.equal(card.link.href,'/buy/store/?payment=pay-later&code=BUILDFOR60');
  assert.equal(card.label.textContent,'Pay over time · 60% off ');
});

test('a sale price that must be paid in full keeps the cautious card',async()=>{
  const card=await saleCard(false);
  assert.equal(card.note.textContent,'default');
  assert.equal(card.example.textContent,'R1,458.34');
  assert.equal(card.link.href,'/buy/store/?payment=pay-later');
  assert.equal(card.label.textContent,'Pay over time ');
});

test('unavailable or invalid quotes do not advertise stale prices',async()=>{
  for(const result of [{available:false},{products:[]},{products:[{tier:'community',amount:-1}]},{}]) {
    const nodes=await quoteFixture(result);
    for(const node of nodes) assert.equal(node.textContent,'See checkout');
  }
  const nodes=await quoteFixture({},false);
  assert.equal(nodes[0].textContent,'See checkout');
});
